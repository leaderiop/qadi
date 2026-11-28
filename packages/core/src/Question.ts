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
import * as Data from "effect/Data";
import * as Result from "effect/Result";
import type { Concurrency } from "effect/Types";
import type { AuthSubject } from "./AuthSubject.ts";
import type { WirePath } from "./JsonRefusal.ts";
import { DEFAULT_MAX_DEPTH } from "./Policy.ts";
import type { Policy } from "./Policy.ts";
import type { KeyRefusal } from "./PortDescription.ts";
import { walkKey } from "./PortKey.ts";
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
 * It is the decision cache's key and the request half of a `DecisionRecord`.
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
 * As the cache key it is used in a `HashMap` **directly**, with no serialization step
 * ([INV-QD-030](../../../spec/invariants.md#inv-qd-030-cache-key-uniqueness)).
 * Effect's `Equal`/`Hash` compare plain objects structurally, nested included —
 * the same property `Atom.family` relies on in `@qadi/react` — so two equal
 * questions hit however their properties were ordered, and two different ones
 * cannot collide. `AuthSubject.roles`/`.permissions` are `ReadonlySet<RoleName>`
 * / `ReadonlySet<PermissionKey>` — the built-in JS `Set`, not `effect/HashSet`
 * — but that is not a gap: the installed `effect@4.0.0`'s
 * `Equal.equals`/`Hash.hash` special-case `self instanceof Set` (and `Map`)
 * and fold over their elements order-independently, the same way they fold
 * over an array's, so two subjects whose grants are equal in content but held
 * in two different `Set` objects — the common case, since `makeSubject`/
 * `fromRoles` each build a fresh `Set` — are equal keys and this cache hits.
 * Verified empirically against the installed `effect` build (checked
 * 2026-09-19; re-check on the next `effect` bump), not assumed from the
 * `Equal`/`Hash` docs, since a prior version of this comment called the field
 * `HashSet` and asserted the same property for the wrong reason;
 * `DecisionCache.test.ts`'s "equal grants, different Set identity, still a
 * hit" pins the actual mechanism.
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
 * built by different callers hash alike. The only place `maxDepth` defaults:
 * `toPredicate` asks through it too (ARCH-41).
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
 */
export const QUESTION_KEY_BOUND = 65536;

/** A question's key would pass {@link QUESTION_KEY_BOUND}; `path` is where the walk was. */
export type QuestionKeyTooLarge = Data.TaggedEnum<{
  TooLarge: { readonly path: WirePath; readonly limit: number };
}>;

/** Constructors and guards for {@link QuestionKeyTooLarge}. */
export const QuestionKeyTooLarge = Data.taggedEnum<QuestionKeyTooLarge>();

/**
 * Why a question has no key: the public {@link KeyRefusal}, or the question is too
 * large.
 *
 * Closed and package-private, so the public refusal, `describeKeyRefusal` and
 * `canonicalKey`'s signature stay as they are and no export changes (ADR-QD-216).
 */
export type QuestionKeyRefusal = KeyRefusal | QuestionKeyTooLarge;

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
const policyKeys = new WeakMap<Policy, Result.Result<string, QuestionKeyRefusal>>();

const tooLarge = (path: WirePath): QuestionKeyTooLarge =>
  QuestionKeyTooLarge.TooLarge({ path, limit: QUESTION_KEY_BOUND });

/** `value`, the tuple's part at `index`, keyed in at most `limit` code units. */
const keyPart = (value: unknown, index: number, limit: number) =>
  walkKey<QuestionKeyTooLarge>(value, [index], { limit, overflow: tooLarge });

/** The tuple's `[`, its `]` and its four `,`. */
const TUPLE_OVERHEAD = 6;

/**
 * The key of `question`, taken from the question as it stands now, or why it has none.
 *
 * It is `canonicalKey` of the tuple policy, subject, resource, action and `maxDepth`,
 * in that order, so whatever `canonicalKey` refuses it refuses and whatever it keys
 * within {@link QUESTION_KEY_BOUND} it keys to the same text. Each part is walked with
 * what the earlier parts left of the bound, and the policy's part is read once per
 * policy object. Never throws.
 */
export const questionKey = (question: Question): Result.Result<string, QuestionKeyRefusal> => {
  const remembered = policyKeys.get(question.policy);
  const policyKey = remembered ?? keyPart(question.policy, 0, QUESTION_KEY_BOUND - TUPLE_OVERHEAD);
  if (remembered === undefined) policyKeys.set(question.policy, policyKey);
  if (Result.isFailure(policyKey)) return policyKey;
  const tokens = [policyKey.success];
  let remaining = QUESTION_KEY_BOUND - TUPLE_OVERHEAD - policyKey.success.length;
  for (const [offset, part] of [question.subject, question.resource, question.action, question.maxDepth].entries()) {
    const key = keyPart(part, offset + 1, remaining);
    if (Result.isFailure(key)) return key;
    tokens.push(key.success);
    remaining -= key.success.length;
  }
  return Result.succeed(`[${tokens.join(",")}]`);
};
