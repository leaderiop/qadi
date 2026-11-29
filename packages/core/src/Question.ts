/**
 * The question: the one value a decision is asked, cached and recorded under.
 *
 * Public because a hand-written `DecisionCacheShape` is handed it in place of
 * any computation, so such a cache must answer with a trace for exactly that
 * question; wrapping `decisionCacheLayer()` is the supported way to write one
 * (ADR-QD-174). Everything that builds a question goes through
 * {@link questionOf}, so the defaults live in one place. Sits below
 * `Evaluate.ts` and `Walk.ts` in the import graph (ADR-QD-037): it imports no
 * evaluation code.
 *
 * Also declares {@link EvaluateOptions} beside {@link QuestionOptions}, so
 * `Evaluate.ts` and `Lifecycle.ts` both read the options from below them.
 */
import * as Result from "effect/Result";
import type { Concurrency } from "effect/Types";
import type { AuthSubject } from "./AuthSubject.ts";
import type { WirePath } from "./JsonRefusal.ts";
import { DEFAULT_MAX_DEPTH } from "./Policy.ts";
import type { Policy } from "./Policy.ts";
import { KeyRefusal } from "./PortDescription.ts";
import { decimalLongerThan, walkKey } from "./PortKey.ts";
import type { Resource } from "./Resource.ts";

/**
 * The options that are part of the {@link Question}.
 *
 * Every field here can change the answer, and so is part of the `Question`; a
 * field that cannot belongs on {@link EvaluateOptions} instead (`concurrency`,
 * `evaluationId`). `Question.test.ts` holds that classification as a type and
 * a differential test.
 */
export interface QuestionOptions {
  /** The resource under consideration, if any. */
  readonly resource?: Resource;
  /**
   * What the caller is doing — `"read"`, `"write"`, an OrBAC activity name.
   *
   * A property of the request, never a grant the subject holds (ADR-QD-018).
   */
  readonly action?: string;
  /**
   * Maximum policy tree depth. Bounds recursion on hostile decoded input.
   * Defaults to 64.
   */
  readonly maxDepth?: number;
}

/**
 * What `evaluate` is asked with: the {@link QuestionOptions} that can change
 * the answer, plus two fields that cannot.
 */
export interface EvaluateOptions extends QuestionOptions {
  /**
   * Evaluate the children of `allOf`, `anyOf` and `rules` concurrently.
   *
   * Absent — the default — evaluation is sequential and short-circuits, so a
   * branch that is never reached performs no lookup
   * ([INV-QD-005](../../../spec/invariants.md#inv-qd-005-short-circuit-preservation)).
   * Supplying this **forfeits that** in exchange for latency: every child of a
   * composite is evaluated, so a caller pays for speculative attribute,
   * relationship, decision-history and custom-predicate lookups against their
   * own stores — this option changes what a caller's resolvers get asked, not
   * only how long the call takes.
   *
   * What it does *not* change is the answer. The decision and its trace are
   * identical either way, because both paths drive the same fold over children in
   * declaration order — including discarding the trace of a child evaluated after
   * the decisive one ([ADR-QD-026](../../../spec/decisions/026-concurrent-evaluation.md)).
   *
   * Not part of the `Question`: it does not change the answer (ADR-QD-026).
   * It reaches the walk directly, or through `DecisionCacheShape.getOrCompute`'s
   * second parameter when a cache is wired, and never the key (ADR-QD-174).
   */
  readonly concurrency?: Concurrency;
  /**
   * Correlate this evaluation with one already made elsewhere.
   *
   * Absent — the default, and unchanged — every call mints a fresh id, hit or
   * miss, for the reason stated where `decideQuestion` reads the cache
   * (`Lifecycle.ts`): two log lines claiming to be the same event would break
   * the one thing the identifier exists for.
   *
   * That default is right for a *repeat* of a question and wrong for a
   * *continuation* of one. A decision made on the server, dehydrated, and
   * re-checked on the client is one story told in two places; with a fresh id
   * at each end there is nothing to join them by, and the re-check appears as
   * an unrelated evaluation. Supplying the server's id makes the pair
   * expressible without any new correlation protocol.
   *
   * Opt-in, so it can only ever be a caller stating a relationship it knows
   * about. Qadi cannot infer one — see
   * [ADR-QD-012](../../../spec/decisions/012-deterministic-time-and-ids.md).
   *
   * Not part of the `Question`: it does not change the answer (ADR-QD-012).
   */
  readonly evaluationId?: string;
}

/**
 * The question a decision answers: subject, policy, resource, action and the
 * depth limit — everything that can change the answer, built once by
 * {@link questionOf}.
 *
 * It is what the decision cache's key is taken from and the request half of a `DecisionRecord`.
 * Before it existed those facts were restated from `EvaluateOptions` in six
 * places inside `evaluate`, each reading `options?.…` independently, and
 * nothing made them agree (ARCH-16, ADR-QD-100). ADR-QD-043's principle — a
 * decision is computed from the inputs it claims to be about — is now a type.
 *
 * **The whole subject is in it, and that is a security boundary.** A cache keyed
 * on the policy alone would serve one subject's allow to another — the same
 * class of defect as an unbound hydration payload, and worth stating twice: a
 * decision is *about* a subject, so any structure holding decisions holds the
 * subject too.
 *
 * The **subject**, not the subject's id, and the difference is a privilege
 * escalation. An id was enough only if it determined the subject's grants, and
 * it does not: `@qadi/http`'s `SubjectExtractor` rebuilds an `AuthSubject` per
 * request from a token, so a scoped token and a full token for one user share
 * an id and hold different permissions. Under an application-scoped cache —
 * which this module documents as a supported choice — the first verdict for a
 * given id won, permanently, in whichever direction it happened to be asked
 * first ([INV-QD-033](../../../spec/invariants.md#inv-qd-033-a-cached-decision-belongs-to-the-grants-that-earned-it)).
 * `AuthSubject` compares structurally, grants included, so the key now covers
 * everything a decision can depend on.
 *
 * That structural comparison is exported by name as `subjectEquivalence`
 * (`AuthSubject.ts`), so `@qadi/react`'s `subject` atom decides "same subject"
 * by the same rule rather than by a second, shallower one.
 *
 * **The cache key is a snapshot of it** ([INV-QD-030](../../../spec/invariants.md#inv-qd-030-cache-key-uniqueness),
 * [ADR-QD-216](../../../spec/decisions/216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md)):
 * {@link questionKey} writes the subject, policy, resource, action and depth limit
 * to text when the lookup runs, through `canonicalKey`, and the cache compares that
 * text. Two equal questions key alike however their properties were ordered, and
 * two different ones cannot share a key. The snapshot is taken when the lookup
 * runs, so an object changed in place is a new question at its next lookup, and
 * changing an object while its evaluation is running is out of contract. A question
 * the key refuses, or whose key would pass {@link QUESTION_KEY_BOUND}, is not cached.
 *
 * `AuthSubject.roles`/`.permissions` are `ReadonlySet<RoleName>` /
 * `ReadonlySet<PermissionKey>` — the built-in JS `Set`, not `effect/HashSet` — and
 * `canonicalKey` writes a `Set`'s members sorted, so two subjects whose grants are
 * equal in content but held in two different `Set` objects — the common case, since
 * `makeSubject`/`fromRoles` each build a fresh `Set` — key alike and this cache
 * hits. The key agrees with `subjectEquivalence` on every subject it can read, and
 * refuses the rest (pinned by a property in `Question.test.ts`).
 *
 * The predecessor of this was `JSON.stringify`, whose own doc comment claimed
 * property-order misses were the price of having "no chance of colliding". It
 * had that backwards. `stringify` maps a `Date` onto its ISO string, drops
 * `undefined`-valued and function-valued properties, and renders `NaN` as
 * `null` — so `{d: new Date(0)}` and `{d: "1970-01-01T00:00:00.000Z"}` produced
 * one key for two questions, and the second caller received the first's verdict.
 *
 * **`maxDepth` is in the key for the same reason `action` is.** It is an
 * `evaluate` option, not part of the `Policy` or the subject, but it can still
 * change the answer: the same subject asking the same policy with a shallower
 * `maxDepth` can turn an `Allow`/`Deny` into `PolicyTooDeep`. Omitting it would
 * let a shallow-limited caller's ask hit an entry a deeper-limited caller left
 * behind and be served that caller's verdict instead of its own
 * `PolicyTooDeep` — the same class of cross-question collision `resource` and
 * `action` are already here to prevent.
 */
export interface Question {
  readonly subject: AuthSubject;
  readonly policy: Policy;
  readonly resource: Resource | undefined;
  readonly action: string | undefined;
  readonly maxDepth: number;
}

/**
 * Builds the {@link Question} for a subject, a policy and the options that
 * can change the answer.
 *
 * All five keys are always present (`undefined`, not absent), so two questions
 * built by different callers key alike: an `undefined` keys as `u`, an absent key as
 * nothing. The only place `maxDepth` defaults: `toPredicate` asks through it too (ARCH-41).
 */
export const questionOf = (
  subject: AuthSubject,
  policy: Policy,
  options?: QuestionOptions,
): Question => ({
  subject,
  policy,
  resource: options?.resource,
  action: options?.action,
  maxDepth: options?.maxDepth ?? DEFAULT_MAX_DEPTH,
});

/**
 * The most UTF-16 code units a {@link questionKey} may have; a question whose key
 * would be longer is refused and runs uncached (ADR-QD-216).
 *
 * Not a setting. `canonicalKey` keys a shared sub-tree at each place it occurs, so
 * a key can be exponentially longer than its question; the bound is what turns that
 * into a refusal after O(bound) work. Chosen by a fixed rule from the phase's
 * measurement, ten times the larger of the largest cached test question (348) and
 * the largest bench question (4,689), rounded up to a power of two, and so
 * 14 times the largest bench question.
 *
 * It is a limit on the whole subject, policy, resource, action and depth limit
 * together, so a subject holding about two thousand permission strings of thirty
 * characters each is over it. A question over the bound is not cached, and it is
 * not shared either: concurrent identical asks each run the walk and each lookup
 * is reported as `miss`, the same as a cold cache. The bound is the one place a
 * large but legitimate subject quietly stops being cached.
 */
export const QUESTION_KEY_BOUND = 65536;

/**
 * The key result of each policy object that was asked.
 *
 * A policy is an immutable value (the rule `policyDepth`'s memo also rests on), so
 * its key is read once per object, a refusal included, and a fresh but equal object
 * is read again. A policy changed in place after it was first asked is out of
 * contract. Only the root policy is remembered: the subject and the resource are
 * **never** remembered, by identity or otherwise, because an object changed in place
 * answering with its old key is the defect this key exists to remove.
 */
const policyKeys = new WeakMap<Policy, Result.Result<string, KeyRefusal>>();

const tooLarge = (path: WirePath): KeyRefusal => KeyRefusal.TooLarge({ path, limit: QUESTION_KEY_BOUND });

/** `value`, the tuple's part at `index`, keyed in at most `limit` code units. */
const keyPart = (value: unknown, index: number, limit: number) =>
  walkKey<KeyRefusal>(value, [index], { limit, overflow: tooLarge });

/** The tuple's `[`, its `]` and its four `,`. */
const TUPLE_OVERHEAD = 6;

/** The policy's token, read once per policy object, a refusal included. */
const policyKeyOf = (policy: Policy): Result.Result<string, KeyRefusal> => {
  const remembered = policyKeys.get(policy);
  if (remembered !== undefined) return remembered;
  const key = keyPart(policy, 0, QUESTION_KEY_BOUND - TUPLE_OVERHEAD);
  policyKeys.set(policy, key);
  return key;
};

/** The subject, resource, action and depth limit, each walked with what the policy's token left of the bound. */
const walkRest = (question: Question, policyLength: number): Result.Result<string, KeyRefusal> => {
  const tokens: Array<string> = [];
  let remaining = QUESTION_KEY_BOUND - TUPLE_OVERHEAD - policyLength;
  for (const [offset, part] of [question.subject, question.resource, question.action, question.maxDepth].entries()) {
    const key = keyPart(part, offset + 1, remaining);
    if (Result.isFailure(key)) return key;
    tokens.push(key.success);
    remaining -= key.success.length;
  }
  return Result.succeed(tokens.join(","));
};

/**
 * `value` handed to the plain walk in at most `limit` code units, or `undefined` when it has no such key.
 *
 * The refusal is dropped, because a caller that gets `undefined` runs the plain walk over the whole
 * rest and reads the refusal there, so the index names no slot a reader can see.
 */
const walked = (value: unknown, limit: number): string | undefined => {
  const key = keyPart(value, 0, limit);
  return Result.isSuccess(key) ? key.success : undefined;
};

/**
 * A primitive's token, written as the walk writes it, when it fits `limit` code units.
 *
 * `undefined` for any other value, and for a token that does not fit. A string is
 * measured before it is written, so one far longer than `limit` is never serialised.
 */
const leafToken = (value: unknown, limit: number): string | undefined => {
  const token =
    value === undefined
      ? "u"
      : value === null
        ? "n"
        : typeof value === "boolean"
          ? value
            ? "t"
            : "f"
          : typeof value === "number"
            ? `d${String(value)};`
            : typeof value === "bigint"
              ? // A bigint longer than the whole limit cannot fit, so its text is not written.
                decimalLongerThan(value, limit)
                ? undefined
                : `b${String(value)};`
              : typeof value === "string" && value.length + 3 <= limit
                ? `s${JSON.stringify(value)}`
                : undefined;
  return token !== undefined && token.length <= limit ? token : undefined;
};

/**
 * How many containers deep the encoder writes before it hands a value to the plain
 * walk, which has no depth limit: the text is the same either way, and the cap only
 * keeps the encoder's own recursion small however deep a value is nested.
 */
const ENCODED_DEPTH = 32;

/** The plain walk of one value, in at most `limit` code units, or `undefined` when it has no such key. */
export type PlainWalk = (value: unknown, limit: number) => string | undefined;

/** What {@link questionEncoder} writes: one value, or the four parts of a question after its policy. */
export interface QuestionEncoder {
  /** `value` in at most `limit` code units, or `undefined`; not read by the question's own key, which goes through `rest`, so it is the seam a test drives one value through. */
  readonly value: (value: unknown, limit: number) => string | undefined;
  /**
   * The subject, the resource, the action and the depth limit, joined by commas, or `undefined`.
   *
   * `limit` bounds the four tokens together; the three joining commas are not counted, so the
   * returned text is up to three code units longer than `limit`.
   */
  readonly rest: (question: Question, limit: number) => string | undefined;
}

/**
 * The encoder that writes a question's parts without the walk's frames, handing every
 * shape it does not own to `plain`.
 *
 * It owns a primitive, a `Set` of primitives, a dense array and a plain object, the last
 * two to {@link ENCODED_DEPTH}. Its answer is a text of at most the limit it was given, and
 * it answers whenever such a text exists for a shape it owns, or `undefined`, which sends the
 * caller to the plain walk for the reason the value has none: a refusal, a cycle, a throwing
 * read, a text over the limit. A value holding an `Equal` implementation or a symbol key is
 * not written here, and nothing is remembered: every read is of the value as it stands now.
 *
 * Each container hands a child exactly the room left for it, so no guard has to check a
 * text after the fact, and a value that does not fit stops the work at its first element
 * past the limit.
 *
 * `plain` is a parameter so a test can name where the encoder hands a value over: the
 * text is the same whichever writes it, and without a stand-in nothing else shows who did.
 * So is the refusal: where the budgeted walk would refuse a value, even a container whose
 * claimed length or size is over the limit though its members would fit, the encoder
 * answers `undefined` or hands the value over, never a text. The question's own encoder is
 * `questionEncoder(walked)`.
 */
export const questionEncoder = (plain: PlainWalk): QuestionEncoder => {
  /**
   * A `Set` of primitives as the walk writes it: the sorted multiset of its members' tokens.
   *
   * Only a `Set` of its own prototype with no own key at all is written here, so none
   * carries an `Equal` implementation of its own; any other goes to the plain walk.
   */
  const setToken = (set: ReadonlySet<unknown>, limit: number): string | undefined => {
    if (Object.getPrototypeOf(set) !== Set.prototype || Reflect.ownKeys(set).length > 0) return plain(set, limit);
    if (limit < 3) return undefined;
    // Read once, before the members, as the walk reads it: a `size` that throws is the caller's catch, and one that is not
    // a number, or that claims more than the limit holds, is the plain walk's to refuse.
    const size: unknown = set.size;
    if (typeof size !== "number" || 2 + size > limit) return plain(set, limit);
    const tokens: Array<string> = [];
    let used = 2;
    for (const member of set) {
      const token = leafToken(member, limit - used - 1);
      if (token === undefined) return plain(set, limit);
      used += token.length + 1;
      tokens.push(token);
    }
    // `Equal` compares `size` first: members that are not that many are the walk's to refuse.
    if (tokens.length !== size) return plain(set, limit);
    return `S{${tokens.toSorted().join(",")}}`;
  };

  /** An own-string-keyed plain object as the walk writes it: `"k":v` entries, sorted. */
  const recordToken = (record: object, limit: number, depth: number): string | undefined => {
    const keys = Reflect.ownKeys(record);
    if (keys.length + 2 > limit) return undefined;
    const entries: Array<string> = [];
    let used = 1;
    for (const key of keys) {
      if (typeof key !== "string" || key.length + 5 > limit - used) return undefined;
      const name = JSON.stringify(key);
      const token = encodedToken(Reflect.get(record, key), limit - used - name.length - 2, depth + 1);
      if (token === undefined) return undefined;
      const entry = `${name}:${token}`;
      used += entry.length + 1;
      entries.push(entry);
    }
    return `{${entries.toSorted().join(",")}}`;
  };

  /**
   * A dense array of its own prototype as the walk writes it: its indices in order.
   *
   * An array with a hole or an own key beyond its indices (where an `Equal`
   * implementation could sit) or a subclass goes to the plain walk, and one too long
   * for `limit` is refused before its keys are listed.
   */
  const arrayToken = (array: ReadonlyArray<unknown>, limit: number, depth: number): string | undefined => {
    // Unary plus is `ToNumber`, as the walk's `ToLength` reads it: a bigint `length` throws, and the plain walk refuses it.
    const length = +array.length;
    if (length + 2 > limit) return undefined;
    if (Object.getPrototypeOf(array) !== Array.prototype || Reflect.ownKeys(array).length !== length + 1) {
      return plain(array, limit);
    }
    const tokens: Array<string> = [];
    let used = 1;
    for (let index = 0; index < length; index++) {
      if (!Object.hasOwn(array, index)) return plain(array, limit);
      const token = encodedToken(array[index], limit - used - 1, depth + 1);
      if (token === undefined) return undefined;
      used += token.length + 1;
      tokens.push(token);
    }
    return `[${tokens.join(",")}]`;
  };

  /** `value` in at most `limit` code units, written here where its shape is one the encoder owns. */
  const encodedToken = (value: unknown, limit: number, depth: number): string | undefined => {
    const leaf = leafToken(value, limit);
    if (leaf !== undefined) return leaf;
    if (typeof value !== "object" || value === null) return undefined;
    if (value instanceof Set) return setToken(value, limit);
    if (depth >= ENCODED_DEPTH) return plain(value, limit);
    if (Array.isArray(value)) return arrayToken(value, limit, depth);
    const proto: unknown = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null ? recordToken(value, limit, depth) : plain(value, limit);
  };

  return {
    value: (value, limit) => encodedToken(value, limit, 0),
    rest: (question, limit) => {
      const tokens: Array<string> = [];
      let used = 0;
      for (const part of [question.subject, question.resource, question.action, question.maxDepth]) {
        const token = encodedToken(part, limit - used, 0);
        if (token === undefined) return undefined;
        used += token.length;
        tokens.push(token);
      }
      return tokens.join(",");
    },
  };
};

/** The question's own encoder: what it does not own goes to the plain walk. */
const encoder = questionEncoder(walked);

/**
 * The rest of the tuple: the encoder's text when it owns every part's shape, the
 * plain walk otherwise, which is also where every refusal comes from.
 */
const restKeyOf = (question: Question, policyLength: number): Result.Result<string, KeyRefusal> => {
  const encoded = Result.getOrUndefined(
    Result.try({
      try: () => encoder.rest(question, QUESTION_KEY_BOUND - TUPLE_OVERHEAD - policyLength),
      catch: () => undefined,
    }),
  );
  return encoded === undefined ? walkRest(question, policyLength) : Result.succeed(encoded);
};

/** The tuple's text: the policy's token and the rest, inside the brackets. */
const joinKey = (policy: string, rest: string): string => `[${policy},${rest}]`;

/**
 * A question's key in two pieces: the policy's token, and the rest of the tuple.
 *
 * `key` is the whole {@link questionKey}, `[policy,rest]`, built by the same
 * assembly, so the two cannot disagree. The policy's token is read once per policy
 * object, so it is one string object per policy and the engine hashes it once; a
 * store that keeps a policy's answers under it never hashes the whole key to find
 * them (ADR-QD-216).
 */
export interface QuestionKeyParts {
  readonly policy: string;
  readonly rest: string;
  readonly key: string;
}

/**
 * {@link questionKey} in {@link QuestionKeyParts}, or why the question has no key.
 *
 * A question whose key would pass {@link QUESTION_KEY_BOUND} has none, so the cache
 * runs it uncached, uncoalesced and reported as `miss`. Never throws.
 */
export const questionKeyParts = (
  question: Question,
): Result.Result<QuestionKeyParts, KeyRefusal> => {
  const policyKey = policyKeyOf(question.policy);
  if (Result.isFailure(policyKey)) return Result.fail(policyKey.failure);
  const policy = policyKey.success;
  return Result.map(restKeyOf(question, policy.length), (rest) => ({
    policy,
    rest,
    key: joinKey(policy, rest),
  }));
};

/**
 * The key of `question`, taken from the question as it stands now, or why it has none.
 *
 * It is `canonicalKey` of the tuple policy, subject, resource, action and `maxDepth`,
 * in that order, so whatever `canonicalKey` refuses it refuses and whatever it keys
 * within {@link QUESTION_KEY_BOUND} it keys to the same text, except a container whose
 * claimed length or size is over the bound though its members would fit, which it refuses.
 * Each part is walked with what the earlier parts left of the bound, and the policy's
 * part is read once per policy object. Never throws.
 */
export const questionKey = (question: Question): Result.Result<string, KeyRefusal> => {
  // The remembered refusal itself, not a copy: its identity is what the memo's tests pin.
  const policyKey = policyKeyOf(question.policy);
  return Result.isFailure(policyKey) ? policyKey : Result.map(questionKeyParts(question), (parts) => parts.key);
};
