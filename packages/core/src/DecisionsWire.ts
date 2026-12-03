/**
 * Answering a decisions request for another process, and reading the answer: the two
 * transport-free halves of remote decisions (ADR-QD-228, after `PortRemote.ts`, ADR-QD-107).
 *
 * A client that shows what a policy allows asks a server to evaluate it, by reference, for
 * the signed-in subject, and gets decisions it can seed a UI with. Core owns the codec and
 * the answer; `@qadi/http` carries the bytes, so a route and a client are two adapters at
 * one seam, as the port routes are (ADR-QD-036).
 *
 * - {@link answerDecisions} decodes a request, **refuses one for any subject but the
 *   session's**, resolves each row's policy ref through a catalog, evaluates the rows that
 *   share a policy through one `decideEach`, and replies with a closed {@link DecisionsAnswer}.
 *   It never fails.
 * - {@link decodeDecisionsAnswer} reads the reply back through `untrustedDecoder`.
 *
 * In order, every refusal is decided before anything is evaluated or any port is asked: the
 * body decodes (`Malformed`, or `TooDeep` past the decode bound); it holds at most
 * {@link DECISIONS_MAX_ROWS} rows (`TooManyRows`, checked before the rows are decoded); its
 * row ids are unique (`DuplicateId`); and it names the session's own subject key
 * (`SubjectMismatch`). The evaluated subject is `CurrentSubject`, never a subject read from
 * the body. Only then is a row resolved (`DecisionUnavailable("UnknownPolicy")` for a ref the
 * catalog refuses, with no evaluation) and evaluated (`DecisionUnavailable("Evaluation")` for
 * a row whose evaluation failed). A transport refuses a body over its byte cap as `TooLarge`
 * before the body reaches {@link answerDecisions}.
 *
 * A reply row is a keyless seed with its trace withheld, and the session key travels once
 * beside the rows. An allow here is presentation: what a UI shows. Enforcement stays
 * `guard` and `enforce` on the server.
 */
import type * as CryptoError from "effect/crypto/CryptoError";
import type * as Digest from "effect/crypto/Digest";
import type * as Mac from "effect/crypto/Mac";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Predicate from "effect/Predicate";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type { AuthSubject } from "./AuthSubject.ts";
import { ClientDecisionWireKeyless, encodeKeylessDecision } from "./ClientDecisionWire.ts";
import { CurrentSubject } from "./CurrentSubject.ts";
import type { Decision } from "./Decision.ts";
import { encodeDecision } from "./DecisionWire.ts";
import { DecisionUnavailable } from "./Errors.ts";
import type { EvaluationError } from "./Errors.ts";
import type { EvaluationServices } from "./EvaluationServices.ts";
import type { Policy } from "./Policy.ts";
import type { KeyRefusal } from "./PortDescription.ts";
import { PolicyRefWire } from "./PolicyCatalog.ts";
import type { PolicyCatalog } from "./PolicyCatalog.ts";
import { decideEach } from "./Qadi.ts";
import type { DecideEachOptions } from "./Qadi.ts";
import { ResourceWire } from "./ResourceWire.ts";
import { seedEntryOf, seededDecisionOf } from "./SeededDecision.ts";
import { SubjectKey, subjectKeyOf } from "./SubjectKey.ts";
import { untrustedDecoder } from "./UntrustedDecode.ts";
import type { UntrustedValueRefusal } from "./UntrustedDecode.ts";

/**
 * The path a decisions route is served at.
 *
 * Beside `PORT_ROUTE_PREFIX` (`"/__ports"`), and not `"/__decisions"`, which the decision
 * log's SSE route already serves.
 */
export const DECISIONS_ROUTE_PATH = "/__decide";

/**
 * The most rows one decisions request may carry; the schema enforces it, and `prepare` refuses more before decoding them.
 *
 * `RESOURCE_WIRE_MAX_DEPTH` is the request's other per-row bound, the depth of a row's resource.
 */
export const DECISIONS_MAX_ROWS = 100;

const RequestRow = Schema.Struct({
  id: Schema.String,
  policy: PolicyRefWire,
  resource: Schema.optionalKey(ResourceWire),
});

/**
 * What a client asks: the subject key it believes it is, and rows of `id`, policy ref and resource.
 *
 * The ids are the client's own and unique within a request; the answer's rows carry them back, so
 * a client never joins by position. At most {@link DECISIONS_MAX_ROWS} rows.
 */
export const DecisionsRequest = Schema.Struct({
  subject: SubjectKey,
  rows: Schema.Array(RequestRow).check(Schema.isMaxLength(DECISIONS_MAX_ROWS)),
});
export type DecisionsRequest = typeof DecisionsRequest.Type;

/**
 * Why a request was not answered at all, before anything was evaluated.
 *
 * Closed, so a status table over it is a compile error away from a new reason.
 *
 * - `TooDeep`: the body nests past the decode bound.
 * - `Malformed`: the body does not decode (a non-object, a missing field, an undeclared key, a bad ref or key).
 * - `TooManyRows`: more than {@link DECISIONS_MAX_ROWS} rows.
 * - `DuplicateId`: two rows share an id.
 * - `SubjectMismatch`: the request names a subject key other than the session's.
 * - `TooLarge`: the body was over a transport's byte cap and was refused before it was parsed;
 *   a route answers it, {@link answerDecisions} never does, because it takes a value already parsed.
 */
export const DecisionsRefusal = Schema.Literals([
  "TooDeep",
  "Malformed",
  "TooManyRows",
  "DuplicateId",
  "SubjectMismatch",
  "TooLarge",
]);
export type DecisionsRefusal = typeof DecisionsRefusal.Type;

/**
 * What the answering side says, as JSON.
 *
 * `Answered` carries the session's subject key once and one row per request row, in request
 * order, each with the request's id: a keyless, trace-free decision or a
 * {@link DecisionUnavailable} that carries only its reason. `Refused` is a request that was not
 * evaluated.
 *
 * A row decodes through `ClientDecisionWireKeyless`, so a row carrying a subject key is `Malformed`
 * on every reading side and a fetched answer is never read as a covering seed (INV-QD-463).
 */
export const DecisionsAnswer = Schema.Union([
  Schema.TaggedStruct("Answered", {
    subject: SubjectKey,
    rows: Schema.Array(
      Schema.Struct({ id: Schema.String, answer: Schema.Union([ClientDecisionWireKeyless, DecisionUnavailable]) }),
    ),
  }),
  Schema.TaggedStruct("Refused", { reason: DecisionsRefusal }),
]);
export type DecisionsAnswer = typeof DecisionsAnswer.Type;

/** A reply as `answerDecisions` builds it: plain JSON, ready for a transport. */
type DecisionsReply = typeof DecisionsAnswer.Encoded;

/** What a decisions request's `prepare` says when it holds more rows than the cap. */
interface TooManyRows {
  readonly _tag: "TooManyRows";
}

/** Refuses an own `rows` array longer than the cap, before its rows are decoded. */
const refuseTooManyRows = (input: unknown): Result.Result<unknown, TooManyRows> =>
  Predicate.hasProperty(input, "rows") &&
  Object.hasOwn(input, "rows") &&
  Array.isArray(input.rows) &&
  input.rows.length > DECISIONS_MAX_ROWS
    ? Result.fail({ _tag: "TooManyRows" })
    : Result.succeed(input);

const requestDecoder = untrustedDecoder(DecisionsRequest, { unknownKeys: "refuse", prepare: refuseTooManyRows });

/** A request decoder's refusal as the reason a client reads. */
const refusalOf: (refusal: UntrustedValueRefusal | TooManyRows) => DecisionsRefusal = Match.type<
  UntrustedValueRefusal | TooManyRows
>().pipe(
  Match.tagsExhaustive({
    TooDeep: (): DecisionsRefusal => "TooDeep",
    Malformed: (): DecisionsRefusal => "Malformed",
    TooManyRows: (): DecisionsRefusal => "TooManyRows",
  }),
);

const refused = (reason: DecisionsRefusal): DecisionsReply => ({ _tag: "Refused", reason });

/**
 * Why a session subject has no key, as the one tag a log line carries: a {@link KeyRefusal}'s own
 * tag, or a `CryptoError`'s reason tag, because the error's own tag is the same for every crypto failure.
 */
const unkeyedReason: (failure: KeyRefusal | CryptoError.CryptoError) => string = Match.type<
  KeyRefusal | CryptoError.CryptoError
>().pipe(
  Match.tagsExhaustive({
    Circular: (refusal) => refusal._tag,
    Unkeyable: (refusal) => refusal._tag,
    Unreadable: (refusal) => refusal._tag,
    TooLarge: (refusal) => refusal._tag,
    CryptoError: (error) => error.reason._tag,
  }),
);

/**
 * A reply, read back as the answer it carries or the reason it is not one.
 *
 * Decoded only through `untrustedDecoder`, so a client's read shares the depth guard and the
 * strict decode with every other seam: an undeclared key, a malformed subject key and a
 * disclosed trace that disagrees with its entry are `Malformed`. Never throws.
 */
export const decodeDecisionsAnswer = untrustedDecoder(DecisionsAnswer, { unknownKeys: "refuse" }).decode;

/** What {@link answerDecisions} is asked with: how many rows of one policy are decided at once (default 1). */
export interface AnswerDecisionsOptions {
  readonly resourceConcurrency?: number;
}

type ReplyAnswer = Extract<DecisionsReply, { readonly _tag: "Answered" }>["rows"][number]["answer"];

const unavailable = (reason: DecisionUnavailable["reason"]): ReplyAnswer => ({
  _tag: "DecisionUnavailable",
  reason,
});

/**
 * One evaluated row as its reply: the seed a client holds, by allow-list, with the trace withheld.
 *
 * A seed the classes accept always encodes, so a failure here is the same row with no decision
 * (`Evaluation`) and never a throw.
 */
const answerOf = (row: Result.Result<Decision, EvaluationError>): ReplyAnswer => {
  if (Result.isFailure(row)) return unavailable("Evaluation");
  const decision = row.success;
  const seed = seededDecisionOf(seedEntryOf(encodeDecision(decision), false), decision.subjectId);
  const encoded = encodeKeylessDecision(seed);
  return Result.isSuccess(encoded) ? encoded.success : unavailable("Evaluation");
};

/** The rows of one resolved policy: the policy, and the request rows (by index) that name it. */
interface Group {
  readonly policy: Policy;
  readonly indices: Array<number>;
}

const answering = <KeyServices>(
  catalog: Pick<PolicyCatalog<Readonly<Record<string, Policy>>>, "resolve">,
  resourceConcurrency: number | undefined,
  keyOf: (subject: AuthSubject) => Effect.Effect<SubjectKey, KeyRefusal | CryptoError.CryptoError, KeyServices>,
) => {
  const each: DecideEachOptions = resourceConcurrency === undefined ? {} : { resourceConcurrency };
  return Effect.fn("qadi.answerDecisions")(function* (
    body: unknown,
  ): Effect.fn.Return<DecisionsReply, never, EvaluationServices | KeyServices> {
    const subject = yield* CurrentSubject;
    const decoded = requestDecoder.decode(body);
    if (Result.isFailure(decoded)) return refused(refusalOf(decoded.failure));
    const { subject: claimed, rows } = decoded.success;
    if (new Set(rows.map((row) => row.id)).size !== rows.length) return refused("DuplicateId");
    const session = yield* Effect.result(keyOf(subject));
    if (Result.isFailure(session)) {
      // The comparison cannot be established, so it fails closed; the log carries only the refusal's
      // tag, as an annotation: no subject, key, path, message or cause.
      yield* Effect.logWarning("qadi: a decisions request's session subject has no key").pipe(
        Effect.annotateLogs({ "qadi.key_refusal": unkeyedReason(session.failure) }),
      );
      return refused("SubjectMismatch");
    }
    if (session.success !== claimed) return refused("SubjectMismatch");

    const answers = new Map<string, ReplyAnswer>();
    const groups = new Map<string, Group>();
    rows.forEach((row, index) => {
      const policy = catalog.resolve(row.policy);
      if (Option.isNone(policy)) {
        answers.set(row.id, unavailable("UnknownPolicy"));
        return;
      }
      const group = groups.get(row.policy);
      if (group === undefined) groups.set(row.policy, { policy: policy.value, indices: [index] });
      else group.indices.push(index);
    });
    for (const { policy, indices } of groups.values()) {
      const decided = yield* decideEach(
        policy,
        indices.map((index) => rows[index]?.resource),
        each,
      );
      indices.forEach((index, position) => {
        const row = rows[index];
        const result = decided[position];
        if (row !== undefined && result !== undefined) answers.set(row.id, answerOf(result));
      });
    }
    return {
      _tag: "Answered",
      subject: session.success,
      rows: rows.map((row) => ({ id: row.id, answer: answers.get(row.id) ?? unavailable("Evaluation") })),
    };
  });
};

/**
 * Answers a decisions request for the session's own subject, as JSON.
 *
 * `catalog` resolves each row's policy ref; the unkeyed form compares the request's subject key
 * with `subjectKeyOf(CurrentSubject)` and needs `Digest.Digest`, and the keyed form (`options.key`
 * from `Mac.key(Mac.hmacSha256, bytes)`) compares with the keyed key and needs `Mac.Mac`, so a
 * deployment that keys its subject keys is asked for the keyed one. Keys are compared with `===`.
 * `options.resourceConcurrency` bounds how many rows of one policy are decided at once.
 *
 * **Never fails**, whatever the body, the catalog or the stores do, and puts nothing server-side
 * on the reply: no `EvaluationError`, cause, trace, subject or key but the session's own. A
 * session subject that cannot be keyed reads as `SubjectMismatch`, with one warning whose only
 * detail is the refusal's tag (for example `Unkeyable`, or `InvalidKey` for a keyed deployment whose
 * key is not HMAC-SHA-256).
 */
export function answerDecisions<R extends Readonly<Record<string, Policy>>>(
  catalog: PolicyCatalog<R>,
  // `key?: undefined` so an options value that holds a key, however it was built, is not typed as unkeyed.
  options?: AnswerDecisionsOptions & { readonly key?: undefined },
): (body: unknown) => Effect.Effect<DecisionsReply, never, EvaluationServices | Digest.Digest>;
export function answerDecisions<R extends Readonly<Record<string, Policy>>>(
  catalog: PolicyCatalog<R>,
  options: AnswerDecisionsOptions & { readonly key: Mac.Key },
): (body: unknown) => Effect.Effect<DecisionsReply, never, EvaluationServices | Mac.Mac>;
export function answerDecisions<R extends Readonly<Record<string, Policy>>>(
  catalog: PolicyCatalog<R>,
  options?: AnswerDecisionsOptions & { readonly key?: Mac.Key | undefined },
) {
  const key = options?.key;
  return key === undefined
    ? answering(catalog, options?.resourceConcurrency, (subject) => subjectKeyOf(subject))
    : answering(catalog, options?.resourceConcurrency, (subject) => subjectKeyOf(subject, key));
}
