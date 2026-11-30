/**
 * Answers "which signatures does this subject/resource have on file?" — the
 * port `PortAccess.ts`'s signature read (`LEAF_READS.HasSignature`, through
 * `readLeaf`) reads from to answer a `hasSignature` policy node.
 *
 * Wayfinder ticket #14 (`hasSignature`) is implemented end to end
 * (ADR-QD-057, ADR-QD-058): this was once the port declared ahead of that
 * leaf, but that gap closed when `HasSignature` shipped.
 *
 * A **port**, not a store, exactly as `DecisionHistory.ts` and
 * `RelationshipResolver.ts` are — the signatures themselves live wherever the
 * caller's capture flow (typically `@qadi/audit`'s `SignatureCapturePort`)
 * persisted them.
 *
 * Data-fetching, not a yes/no query: `signaturesFor` returns the raw
 * {@link Signature} list, and matching a `meaning`/`signerRole` requirement
 * against it is `hasSignature`'s own evaluation logic, not this port's — the
 * same "centralize the match rule once" reasoning `CustomPredicate.ts`
 * documents for its own registry lookup.
 *
 * One method, not two: `resourceId` is optional on the query exactly as
 * `DecisionHistory.ActedQuery`'s is — its presence or absence *is* the
 * `scope: "resource" | "subject"` split, mirrored from `HasActed`/
 * `HasNotActed` rather than inventing a second concept.
 */
import * as Context from "effect/Context";
import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import type * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import { SignatureHistoryUnavailable } from "./Errors.ts";
import type { InvalidBoundedPermits, MissingResourceId } from "./Errors.ts";
import { makeResourceId, makeSubjectId, ResourceIdSchema, SubjectIdSchema } from "./Identity.ts";
import type { ResourceId, SubjectId } from "./Identity.ts";
import {
  boundedPort,
  makePortDescription,
  nonePort,
  retryingPort,
  timingOutPort,
} from "./PortDerivation.ts";
import { describeKeyRefusal } from "./PortDescription.ts";
import type { KeyRefusal, LeafOf, PortDescription, ReadSite, ScopedName } from "./PortDescription.ts";
import { readGuarded, readRows } from "./PortKey.ts";
import type { GuardedMembers } from "./PortKey.ts";
import {
  portSpan,
  sharedQuestionFields,
  sharedQuestionKeys,
  spanStruct,
} from "./PortSpanEncode.ts";
import type { PortServingFacet } from "./PortServing.ts";
import { sameAnswer } from "./PortWireEncode.ts";
import { requireResourceId, scopedResourceIdOf } from "./ScopedLeaf.ts";
import { Signature } from "./Signature.ts";
import { signatureMatches, signatureOutcomeOf } from "./SignatureMatch.ts";
import type { SignatureOutcome } from "./SignatureMatch.ts";

export interface SignatureQuery {
  readonly subjectId: SubjectId;
  /** The resource the question is scoped to. Absent for a subject-global question. */
  readonly resourceId: ResourceId | undefined;
  /**
   * The meaning the asker will match the answer against (`"approved"`).
   *
   * Context, not a filter: a store answers with **every** signature on file for
   * `subjectId`/`resourceId`, whatever this says. It is carried so that the
   * port's span, local or served, says what was asked (BEH-QD-227, ADR-QD-109).
   */
  readonly meaning?: string | undefined;
  /** The signer role the asker will match the answer against. Context, like `meaning`. */
  readonly signerRole?: string | undefined;
}

export interface SignatureHistoryShape {
  /** Which implementation this is. A label only — see `AttributeResolverShape`. */
  readonly name?: string | undefined;
  /**
   * Returns every signature on file matching the query.
   *
   * An implementation is not required to fail cleanly. `PortAccess.ts`'s
   * signature read (`LEAF_READS.HasSignature`) catches a defect from this call
   * and converts it into this same `SignatureHistoryUnavailable`, matching
   * `AttributeResolverShape.resolve`'s own contract — see its doc comment for
   * why (issue #100).
   */
  readonly signaturesFor: (
    query: SignatureQuery,
  ) => Effect.Effect<ReadonlyArray<Signature>, SignatureHistoryUnavailable>;
}

export class SignatureHistory extends Context.Service<
  SignatureHistory,
  SignatureHistoryShape
>()("qadi/SignatureHistory") {
  static readonly signaturesFor = (query: SignatureQuery) =>
    SignatureHistory.use((h) => h.signaturesFor(query));
}

/**
 * The fail-closed answer: no signatures. Frozen, because one array is shared
 * by every call that gets it — a caller pushing onto the answer must not
 * change what the next caller is told.
 */
const NO_SIGNATURES: ReadonlyArray<Signature> = Object.freeze([]);

/**
 * What the signature span says (BEH-QD-227). `qadi.matched` rather than a
 * three-valued answer: a signature either matches or it does not.
 *
 * `pose` projects the request, requirement included, so a served read says the
 * `meaning` and `signerRole` it was asked about as a local one does. `disclose`
 * says nothing when the request carries no `meaning`: with no requirement there
 * is nothing to have matched. How many signatures are on file stays off the span
 * (ARCH-21's non-goals, and BEH-QD-227 does not list it): a count is a disclosure
 * decision of its own, recorded as ADR-QD-109's choice.
 */
const signatureQuestion = spanStruct(
  {
    meaning: Schema.optionalKey(Schema.String),
    scope: Schema.optionalKey(Schema.Literals(["Any", "Resource"])),
    signerRole: Schema.optionalKey(Schema.String),
    resourceId: Schema.optionalKey(Schema.String),
    ...sharedQuestionFields,
  },
  {
    meaning: "qadi.meaning",
    scope: "qadi.scope",
    signerRole: "qadi.signer_role",
    resourceId: "qadi.resource_id",
    ...sharedQuestionKeys,
  },
);

const signatureSpan = portSpan({
  question: signatureQuestion,
  answer: spanStruct({ matched: Schema.optionalKey(Schema.Boolean) }, { matched: "qadi.matched" }),
  pose: ([query]: [query: SignatureQuery]) => ({
    subjectId: query.subjectId,
    scope: query.resourceId === undefined ? "Any" : "Resource",
    resourceId: query.resourceId,
    meaning: query.meaning,
    signerRole: query.signerRole,
  }),
  disclose: (
    signatures: ReadonlyArray<Signature>,
    [query]: [query: SignatureQuery],
  ): { readonly matched?: boolean } =>
    query.meaning === undefined
      ? {}
      : { matched: signatureMatches(signatures, query.meaning, query.signerRole) },
});

/**
 * The request `HasSignature` puts to this port: the subject's id, the
 * requirement the leaf states (`meaning`, `signerRole`), and the site's
 * resource when the leaf is `Resource`-scoped, none when it is `Any`.
 *
 * The requirement is context, not a filter (`SignatureQuery`): the store answers
 * with every signature on file and the read matches them. A `Resource`-scoped
 * leaf at a site with no usable resource id is a request with no `resourceId`,
 * which the read refuses (`readScoped`, `PortAccess.ts`). The only place this
 * leaf becomes a request (ARCH-70, ADR-QD-134).
 *
 * It takes the leaf's members the fixture judgement reads guarded, `meaning`,
 * `signerRole` and `scope`, so the judgement asks with its guarded read. A
 * whole leaf held as a value is still such a value; an object literal that
 * names another member, `_tag` included, is refused as an excess property. A
 * member read here outside the `Pick` does not compile in this body, and
 * widening the `Pick` to admit it is then a compile error at the judgement's
 * guarded read until that member is guarded too, an optional one included,
 * because that read's record `satisfies` `GuardedMembers` of this parameter.
 */
const signatureAsks = {
  HasSignature: (
    leaf: Pick<LeafOf["HasSignature"], "meaning" | "signerRole" | "scope">,
    site: ReadSite,
  ): [query: SignatureQuery] => [
    {
      subjectId: site.subject.id,
      resourceId: scopedResourceIdOf(leaf, site.resource),
      meaning: leaf.meaning,
      signerRole: leaf.signerRole,
    },
  ],
};

/**
 * A host serves signature records only when it opts in.
 *
 * The port answers full `Signature` records, more than evaluation reads, so
 * serving it is an explicit one-member declaration with no names to list: a
 * request asks none, and once the port is declared every request is admitted.
 * `HasSignature` reads this port, and `servingFor` declares it for a policy set
 * that has one.
 */
const signatureServing: PortServingFacet<"SignatureHistory", [query: SignatureQuery]> = {
  allowlist: "opt-in",
  asked: () => undefined,
  admitted: () => undefined,
  declare: ({ asked }) => (asked ? { SignatureHistory: { signatures: "own-records" } } : {}),
};

const isSubjectId = Schema.is(SubjectIdSchema);
const isResourceId = Schema.is(ResourceIdSchema);

/**
 * Resolves against a static signature list.
 *
 * A closed world: a `(subjectId, resourceId)` pair not listed answers `[]`,
 * because this layer *is* the store and it does know — the same distinction
 * `decisionHistoryFromEvents` draws. A resource-scoped query only ever sees
 * rows stored with that same `resourceId`, and a subject-global query
 * (`resourceId` absent) only ever sees rows stored with none. Both fixtures key
 * a pair or a request by their port's key text; this one groups a list per pair
 * because its answer is a list of signatures rather than one membership bit.
 *
 * A pair with no key fails closed: a refused fixture entry fails every read,
 * and a refused query fails its own, with `SignatureHistoryUnavailable` carrying
 * the refusal's sentence, never an empty list, which would grant under
 * `not(hasSignature(...))`. No typed `SubjectId`/`ResourceId` pair is refused
 * (both are strings), so that branch is reached only by an untyped caller. The
 * error carries the request's subject id and resource id only where they are a
 * `SubjectId` and a `ResourceId`.
 */
export const signatureHistoryFromSignatures = (
  signatures: ReadonlyArray<SignatureInput>,
): Layer.Layer<SignatureHistory> => {
  const lookup = signatureLookup(signatures);
  return Layer.succeed(SignatureHistory, {
    name: "signatureHistoryFromSignatures",
    // A copy per query, not the live array `groups` holds: handing out the
    // internal reference would let a caller's push/splice on the returned
    // list corrupt every future answer for that same key.
    signaturesFor: (query) =>
      Result.match(lookup(query), {
        onSuccess: Effect.succeed,
        onFailure: (refusal) =>
          Effect.fail(signatureHistoryPort.failure([query], describeKeyRefusal(refusal))),
      }),
  });
};

/** The span a read of this port opens; `PortSpanOf` (`Ports.ts`) reads it back. */
const signatureSpanName = "qadi.hasSignature";

/**
 * The signature-history port, described once (`PortDescription.ts`).
 *
 * A request is keyed as its wire question, `{ subjectId, resourceId, meaning,
 * signerRole }`; an absent member is dropped from it, so it is distinct from
 * every present value and equal to a member stated `undefined`
 * (`makePortDescription`, ADR-QD-133). The key is injective over the question,
 * so two requests share one exactly when they ask the same question
 * (ADR-QD-094, INV-QD-043), and the requirement is part of the question. Over-keying
 * does not replay a stale answer, but it is not "only deny" either: a capture
 * keyed per requirement answers a requirement it never saw with the port's
 * `none` value, an empty list, which `hasSignature` denies and `not(hasSignature)`
 * grants, so a what-if that edits a policy's `meaning` or `signerRole` can read a
 * miss as an allow the real store would not give (devtools' replay only).
 * `signatureHistoryFromSignatures` groups by this key's requirement-free
 * projection: a query with no requirement, keyed as its wire question
 * (`key([{ subjectId, resourceId }])`), because the store answers every
 * signature on file whatever the requirement says.
 */
export const signatureHistoryPort: PortDescription<
  "SignatureHistory",
  SignatureHistory,
  SignatureHistoryShape,
  [query: SignatureQuery],
  ReadonlyArray<Signature>,
  SignatureHistoryUnavailable,
  [query: SignatureQuery],
  typeof signatureSpan,
  typeof signatureAsks,
  typeof signatureSpanName,
  ReadonlyArray<SignatureInput>
> &
  ScopedName<Pick<LeafOf["HasSignature"], "meaning" | "signerRole" | "scope">> = {
  ...makePortDescription({
    port: "SignatureHistory",
    method: "signaturesFor",
    span: signatureSpanName,
    attributes: signatureSpan,
    asks: signatureAsks,
    /**
     * What the signature question and answer look like on a wire (ARCH-31).
     *
     * The answer is the **full `Signature` records** — more than the signature
     * read (`LEAF_READS.HasSignature`) uses (`meaning`, `signerRole`) — because redacting them would fabricate a
     * `signerId` and `signedAt` the client would then read as real (D-31-e). The
     * query is scoped to the asking subject, so these are the subject's own
     * records; a host opts in to serving them (`signatureServing`, below).
     *
     * The question carries the asker's requirement, `meaning` and `signerRole`,
     * as optional keys, so the served span can say what was asked and whether the
     * records matched it, as the local span does (ADR-QD-109). They are strings
     * the span records and no store filters by, and a question without them
     * still decodes, so an older client's question is read as before. The decode
     * stays strict: any other key is refused.
     */
    wire: {
      question: Schema.Struct({
        subjectId: SubjectIdSchema,
        resourceId: Schema.optionalKey(ResourceIdSchema),
        meaning: Schema.optionalKey(Schema.String),
        signerRole: Schema.optionalKey(Schema.String),
      }),
      answer: Schema.Array(Signature),
      toQuestion: ([query]) => ({
        subjectId: query.subjectId,
        resourceId: query.resourceId,
        meaning: query.meaning,
        signerRole: query.signerRole,
      }),
      fromQuestion: (question, subject): [query: SignatureQuery] => [
        {
          subjectId: subject.id,
          resourceId: question.resourceId,
          ...(question.meaning === undefined ? {} : { meaning: question.meaning }),
          ...(question.signerRole === undefined ? {} : { signerRole: question.signerRole }),
        },
      ],
      ...sameAnswer<ReadonlyArray<Signature>>(),
    },
    serving: signatureServing,
    service: SignatureHistory,
    invoke: (shape) => (query) => shape.signaturesFor(query),
    make: (name, call) => ({ name, signaturesFor: call }),
    // Each member is set only when its schema admits the request's value, so a
    // refused request fails as this error and never as a defect.
    failure: ([query], cause) =>
      new SignatureHistoryUnavailable({
        ...(isSubjectId(query.subjectId) ? { subjectId: query.subjectId } : {}),
        ...(isResourceId(query.resourceId) ? { resourceId: query.resourceId } : {}),
        cause,
      }),
    none: { name: "SignatureHistoryNone", answer: NO_SIGNATURES },
    fixture: signatureHistoryFromSignatures,
  }),
  /**
   * The meaning a leaf of this port asks about: the name `MissingResourceId`
   * carries, read from the leaf's members the fixture judgement reads guarded.
   */
  leafName: (leaf) => leaf.meaning,
};

/**
 * Knows of no signatures, so every `hasSignature` policy denies.
 *
 * The default. `hasSignature` has no `hasNotSigned` counterpart the way
 * `HasActed`/`HasNotActed` do, so the un-negated leaf denies on an empty list
 * (INV-QD-007: defaults fail closed). `not(hasSignature(...))` grants on it, as
 * `not` of any denying leaf does, so a deployment that negates a signature
 * requirement must wire the port. `@qadi/devtools`' replay does not use this
 * answer for a request it never captured: that fails with
 * `SignatureHistoryUnavailable` (INV-QD-043). Derived from
 * {@link signatureHistoryPort}'s `none` (ADR-QD-040).
 */
export const SignatureHistoryNone: Layer.Layer<SignatureHistory> = nonePort(signatureHistoryPort);

/**
 * One fixture signature, in the form a form or a test literal produces.
 *
 * `signedAt` defaults to `0` — `hasSignature`'s trust-on-presence semantics
 * (wayfinder ticket #14) never compare it to anything, so a fixture author
 * should not have to invent a timestamp to describe "this subject signed
 * this". The same is true of `algorithm` and `keyId` below: the signature
 * read (`PortAccess.ts`'s `LEAF_READS.HasSignature`) matches only on `meaning` and, when given, `signerRole` — an
 * on-file signature with an unrecognized `algorithm` or a stale `keyId` still
 * matches, and no expiry is derived from `signedAt` either. `Signature`'s doc
 * comment on the type itself carries the full statement of this limitation;
 * this fixture just needs no value for either to build a matching row.
 */
export interface SignatureInput {
  readonly subjectId: string;
  /** Absent means this row only answers a subject-global (`resourceId` absent) query. */
  readonly resourceId?: string;
  readonly meaning: string;
  readonly signerRole?: string;
  readonly signedAt?: number;
  readonly algorithm?: string;
  readonly keyId?: string;
}

/**
 * The rows of the one `(subjectId, resourceId)` pair a query names, or the refusal
 * of a row or of the query's key.
 *
 * `signatureHistoryFromSignatures` and `signatureOutcomeFromSignatures` both read
 * it, so the layer and the judgement cannot answer differently. A refused entry
 * fails every query, a refused query fails its own, and each answer is a fresh
 * copy.
 *
 * Grouped by {@link signatureHistoryPort}'s own `key` over the pair alone, the
 * requirement-free projection: a query's `meaning` and `signerRole` are context,
 * not a filter, so they must not split one pair's rows. The group is the key's
 * text, which is injective over the pair (`PortKey.ts`), so `["a:b", "c"]` and
 * `["a", "b:c"]` never share one. The fixture and the port spell the pair once.
 *
 * The list and every field of a row are read through `readGuarded`, so a list that
 * is a revoked proxy or whose `length` throws, and a row that is `null` or
 * `undefined` or whose property read throws, are a refusal like one the key makes
 * and not a throw.
 */
const signatureLookup = (
  signatures: ReadonlyArray<SignatureInput>,
): ((query: SignatureQuery) => Result.Result<Array<Signature>, KeyRefusal>) => {
  const pairKey = (subjectId: SubjectId, resourceId?: ResourceId) =>
    signatureHistoryPort.key([{ subjectId, resourceId }]);
  const keyed = Result.flatMap(readRows(["signatures"], signatures), (rows) =>
    Result.all(
      rows.map((input) =>
        Result.flatMap(
          Result.all({
            subjectId: readGuarded(["subjectId"], () => input.subjectId),
            resourceId: readGuarded(["resourceId"], () => input.resourceId),
            meaning: readGuarded(["meaning"], () => input.meaning),
            signerRole: readGuarded(["signerRole"], () => input.signerRole),
            signedAt: readGuarded(["signedAt"], () => input.signedAt),
            algorithm: readGuarded(["algorithm"], () => input.algorithm),
            keyId: readGuarded(["keyId"], () => input.keyId),
          }),
          (row) =>
            Result.map(
              pairKey(
                makeSubjectId(row.subjectId),
                row.resourceId === undefined ? undefined : makeResourceId(row.resourceId),
              ),
              (key): [string, Signature] => [
                key,
                {
                  signerId: makeSubjectId(row.subjectId),
                  meaning: row.meaning,
                  signedAt: row.signedAt ?? 0,
                  ...(row.signerRole === undefined ? {} : { signerRole: row.signerRole }),
                  ...(row.algorithm === undefined ? {} : { algorithm: row.algorithm }),
                  ...(row.keyId === undefined ? {} : { keyId: row.keyId }),
                },
              ],
            ),
        ),
      ),
    ),
  );
  const grouped = Result.map(keyed, (entries) => {
    const groups = new Map<string, Array<Signature>>();
    for (const [key, signature] of entries) {
      const existing = groups.get(key);
      if (existing === undefined) groups.set(key, [signature]);
      else existing.push(signature);
    }
    return groups;
  });

  return (query) =>
    Result.flatMap(grouped, (groups) =>
      Result.map(pairKey(query.subjectId, query.resourceId), (key) => [
        ...(groups.get(key) ?? []),
      ]),
    );
};

/**
 * The outcome the signature port, read for `leaf` at `site` over these fixture
 * rows, gives that leaf's row, with no Effect.
 *
 * It asks the description's own request (`signatureHistoryPort.asks`). A
 * resource-scoped leaf at a site with no usable resource id fails with
 * `MissingResourceId`, before any row is read (`requireResourceId`). Otherwise it
 * reads the lookup `signatureHistoryFromSignatures` reads and applies the leaf's
 * row to the list (`signatureOutcomeOf`), the row the walk applies to what
 * the signature read (`LEAF_READS.HasSignature`) returns. A row or a request the key refuses fails with
 * `SignatureHistoryUnavailable` carrying `describeKeyRefusal`'s sentence, never
 * `NoneOnFile`, which would deny `hasSignature` and grant `not(hasSignature(…))`
 * (INV-QD-007).
 *
 * It never throws, whatever a row, the site's subject or the site's resource holds
 * (BEH-QD-410): a `null` row, a getter or a proxy that throws is a refusal. A row's
 * is the lookup's, naming the field. The leaf is read first, once, each member
 * through its own `readGuarded`, so a `meaning`, a `signerRole` or a
 * `scope` an untyped caller's getter cannot give fails naming that member of the
 * leaf, and the site is then never read. The request is built from those
 * members, so the site's guard covers the site alone: a subject or resource
 * that throws fails naming the site. Either fails with no `subjectId` and no
 * `resourceId`, as no request exists to name them from. The
 * agreement with the signature read over the fixture layer is pinned by
 * `SignatureHistory.test.ts`.
 */
export const signatureOutcomeFromSignatures = (
  signatures: ReadonlyArray<SignatureInput>,
  leaf: LeafOf["HasSignature"],
  site: ReadSite,
): Result.Result<SignatureOutcome, MissingResourceId | SignatureHistoryUnavailable> =>
  Result.gen(function* () {
    const unavailable = (refusal: KeyRefusal) =>
      new SignatureHistoryUnavailable({ cause: describeKeyRefusal(refusal) });
    const members = yield* Result.mapError(
      Result.all({
        meaning: readGuarded(["leaf", "meaning"], () => leaf.meaning),
        signerRole: readGuarded(["leaf", "signerRole"], () => leaf.signerRole),
        scope: readGuarded(["leaf", "scope"], () => leaf.scope),
      } satisfies GuardedMembers<Parameters<typeof signatureAsks.HasSignature>[0]>),
      unavailable,
    );
    const [query] = yield* Result.mapError(
      readGuarded(["site"], () => signatureHistoryPort.asks.HasSignature(members, site)),
      unavailable,
    );
    yield* requireResourceId(members, query.resourceId, signatureHistoryPort, members);
    const rows = yield* Result.mapError(signatureLookup(signatures)(query), (refusal) =>
      signatureHistoryPort.failure([query], describeKeyRefusal(refusal)),
    );
    return signatureOutcomeOf(members, rows);
  });

/**
 * Wraps a signature-history layer so every `signaturesFor` call retries on
 * `SignatureHistoryUnavailable` under the given schedule before surfacing it —
 * `attributeResolverRetrying` for this port: it annotates `qadi.attempts` on
 * the caller's span and counts failed attempts in `portRetriesTotal`. Derived
 * from {@link signatureHistoryPort} by `PortDerivation.ts`'s `retryingPort`.
 */
export const signatureHistoryRetrying: (
  schedule: Schedule.Schedule<unknown, SignatureHistoryUnavailable>,
) => (layer: Layer.Layer<SignatureHistory>) => Layer.Layer<SignatureHistory> =
  retryingPort(signatureHistoryPort);

/**
 * Wraps a signature-history layer so no more than `permits` calls to
 * `signaturesFor` run at once, queuing the rest — `attributeResolverBounded`
 * for this port. `permits` that is not a positive integer fails construction
 * with `InvalidBoundedPermits`.
 */
export const signatureHistoryBounded: (
  permits: number,
) => (
  layer: Layer.Layer<SignatureHistory>,
) => Layer.Layer<SignatureHistory, InvalidBoundedPermits> = boundedPort(signatureHistoryPort);

/**
 * Wraps a signature-history layer so a `signaturesFor` call that does not
 * settle within `duration` fails with a typed `SignatureHistoryUnavailable`
 * instead of holding its caller open — `attributeResolverTimingOut` for this
 * port (see its doc comment for the composition order) — and counts in
 * `portTimeoutsTotal`.
 */
export const signatureHistoryTimingOut: (
  duration: Duration.Input,
) => (layer: Layer.Layer<SignatureHistory>) => Layer.Layer<SignatureHistory> =
  timingOutPort(signatureHistoryPort);
