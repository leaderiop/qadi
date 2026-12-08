/**
 * Every question whose decision changed between two log points (DVEXP-05, ADR-QD-246).
 *
 * A reviewer marks two rows of the log and asks what changed in between, including an allow that
 * newly exposes a field. This module answers from the timeline alone and runs nothing: it reads
 * the records the timeline already holds, so it states what that is (`firstAskedAfter`,
 * `unkeyable`, `dropped`, `omitted`) rather than letting a short list read as a whole one.
 *
 * **A question is keyed by what the reviewer would call one question**: the record's environment,
 * its subject id, its policy's identity, its action and its resource. The policy's identity is the
 * name of its declared ref when it has one, so a redeploy that changes the policy under that name
 * is still the question the diff exists to find, and the content hash only when it has none. Core's
 * own `questionKey` is not used: it keys on the whole subject, which a record does not carry, and
 * the full `policyRef` would make a redeploy two questions. The environment is in the key so a
 * server origin and its client continuation are never compared as one question.
 *
 * **A record whose resource was erased is not keyed, and is counted.** Two erased resources look
 * alike, so matching them would show one's decision as the other's change (T-124-15). Such a
 * record is never matched to another and never read as a first ask; the diff counts it instead.
 *
 * Package-private except the names the barrel lists (ADR-QD-099).
 */
import * as Arr from "effect/Array";
import * as Data from "effect/Data";
import * as Equivalence from "effect/Equivalence";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Order from "effect/Order";
import * as Result from "effect/Result";
import {
  flippedAt,
  isAllowed,
  policyHashOf,
  resourceIdOf,
  sameVisibleFields,
  sinkRecordOrder,
  tracePathKey,
} from "@qadi/core";
import type { Allow, DecisionRecord, DecisionRecordOutcome, Obligation, SinkRecord } from "@qadi/core";
import { DropTotal } from "./DropLedger.ts";
import { flattenTree, inspect } from "./Inspect.ts";
import { entryKey } from "./Timeline.ts";
import type { Timeline, TimelineDecision, TimelineEntry } from "./Timeline.ts";

/** What a decision record says, in the four classes a change can run between (INV-QD-006). */
export type DiffVerdict = "Allow" | "Deny" | "Error" | "Withheld";

/** What differs: the verdict, or, for two allows, the fields a caller may see or the duties it owes. */
export type ChangeKind = "verdict" | "visibleFields" | "obligations";

/**
 * How the two policies of a changed question compare.
 *
 * `SamePolicy` when both hash equal: `flipped` is then the node whose verdict turned, as the path
 * of the `InspectNode` that names it and that node's label, so the island marks the same node in
 * both trees. `PolicyChanged` otherwise, with the two refs (`inline#` and the hash for a policy no
 * declared catalog names): the explanations are of two different policies.
 */
export type PolicyComparison = Data.TaggedEnum<{
  SamePolicy: {
    readonly flipped: { readonly path: string; readonly label: string } | undefined;
  };
  PolicyChanged: { readonly from: string; readonly to: string };
}>;

/** Constructors, guards and `$match` for {@link PolicyComparison}. */
export const PolicyComparison = Data.taggedEnum<PolicyComparison>();

/** One question whose decision differs between the two points, with both entries. */
export interface ChangedQuestion {
  readonly key: string;
  readonly environment: string;
  readonly subjectId: string;
  readonly action: string | undefined;
  /** The resource's id, else its canonical text, else `none`. */
  readonly resource: string;
  /** The declared policy's name, or `inline` for one no catalog names. */
  readonly policyName: string;
  readonly atEarlier: TimelineDecision;
  readonly atLater: TimelineDecision;
  readonly before: DiffVerdict;
  readonly after: DiffVerdict;
  readonly kind: ChangeKind;
  readonly comparison: PolicyComparison;
}

/**
 * What comparing two points answers.
 *
 * `PointEvicted` and `SamePoint` are answers, never an empty diff: an empty `Diff` says nothing
 * changed, which a reviewer may not read from a comparison that could not be made.
 */
export type TimelineDiff = Data.TaggedEnum<{
  Diff: {
    /** Which of the two marked points is earlier in timeline order. */
    readonly earlier: "A" | "B";
    readonly changed: ReadonlyArray<ChangedQuestion>;
    /** Questions decided at the later point and not at the earlier one: nothing to compare against. */
    readonly firstAskedAfter: number;
    /** Decision records between the points that could not be keyed; counted, never matched. */
    readonly unkeyable: number;
    /**
     * The environments of the two marked points, when they are one question asked in two of them.
     * The key keeps environments apart, so nothing is compared and the diff would otherwise read
     * "no change" beside a log that marks the pair as differing.
     */
    readonly crossEnvironment: { readonly a: string; readonly b: string } | undefined;
    /** What the log dropped between the points, as the caller measured it (see {@link dropsBetween}). */
    readonly dropped: DropTotal;
    /** Changed questions beyond {@link TIMELINE_DIFF_BOUND}, which `changed` leaves out. */
    readonly omitted: number;
    readonly bound: number;
  };
  SamePoint: {};
  PointEvicted: { readonly point: "A" | "B" };
}>;

/** Constructors, guards and `$match` for {@link TimelineDiff}. */
export const TimelineDiff = Data.taggedEnum<TimelineDiff>();

/**
 * How many changed questions a diff lists; the rest are counted in `omitted`.
 *
 * A card per row with two explanations behind it is the island's cost, and a reviewer reads the
 * first screenfuls, so the list is bounded and says what it left out (ADR-QD-246).
 */
export const TIMELINE_DIFF_BOUND = 200;

/**
 * What the log dropped between two readings of its drop total, the earlier taken when point A was
 * marked and the later when B is compared.
 *
 * `Exact` only when both readings are exact; an unknown stage in either makes the gap a lower
 * bound, never a zero (INV-QD-470). Never negative: a reading that went down is read as nothing
 * learned, not as records un-dropped.
 */
export const dropsBetween = (earlier: DropTotal, later: DropTotal): DropTotal => {
  const count = Math.max(0, later.count - earlier.count);
  return earlier._tag === "Exact" && later._tag === "Exact"
    ? DropTotal.Exact({ count })
    : DropTotal.AtLeast({ count });
};

/**
 * Text that is the same for two values a reader would call equal: object keys sorted, `undefined`
 * members left out, numbers finite. Throws for what has no such text (a cycle, a function, a
 * bigint, a non-finite number, a class instance), and its callers read that as "no key".
 *
 * Local rather than core's `canonicalKey`, which is package-private to `@qadi/core`: a resource
 * and an obligation here are wire data, so JSON's own shapes are all it has to read.
 */
const canonicalText = (value: unknown): string => {
  if (value === null || typeof value === "string" || typeof value === "boolean") {
    return JSON.stringify(value);
  }
  if (typeof value === "number" && Number.isFinite(value)) return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalText).join(",")}]`;
  if (typeof value === "object") {
    const prototype = Object.getPrototypeOf(value);
    if (prototype === Object.prototype || prototype === null) {
      const members = Arr.sort(
        Object.entries(value).filter(([, member]) => member !== undefined),
        Order.mapInput(Order.String, ([name]: readonly [string, unknown]) => name),
      );
      return `{${members.map(([name, member]) => `${JSON.stringify(name)}:${canonicalText(member)}`).join(",")}}`;
    }
  }
  throw new Error("no canonical text");
};

const canonical = (value: unknown): Result.Result<string, "Unkeyable"> =>
  Result.try({ try: () => canonicalText(value), catch: () => "Unkeyable" as const });

/** What a question's key and its words are made of. */
interface QuestionKey {
  readonly key: string;
  /** What the key holds but the environment: the same for one question asked in two environments. */
  readonly beyondEnvironment: string;
  readonly resource: string;
  readonly policyName: string;
}

/** The part of a ref before its last `#`, the name a declared policy was given. */
const policyNameOf = (record: DecisionRecord): string | undefined => {
  const ref = record.policyRef;
  if (ref === undefined) return undefined;
  const at = ref.lastIndexOf("#");
  return at === -1 ? ref : ref.slice(0, at);
};

/** A record's policy as the diff reads it: its declared name, else its content hash. */
const policyPart = (record: DecisionRecord): Result.Result<readonly [string, string], "Unkeyable"> => {
  const name = policyNameOf(record);
  if (name !== undefined) return Result.succeed(["name", name] as const);
  const hash = policyHashOf(record.policy);
  return Option.isSome(hash) ? Result.succeed(["hash", hash.value] as const) : Result.fail("Unkeyable");
};

/**
 * A record's resource as the diff reads it: its id, else its canonical text, else none.
 *
 * Refuses when the record's redaction took the resource's identity out (`erased.resourceId`,
 * `erased.total`), and when it removed fields or text from a resource that has no id to key by,
 * because what is left no longer says which resource it was.
 */
const resourcePart = (record: DecisionRecord): Result.Result<readonly [string, string], "Unkeyable"> => {
  const erased = record.erased;
  if (erased?.total === true || (erased?.resourceId ?? 0) > 0) return Result.fail("Unkeyable");
  const id = resourceIdOf(record.resource);
  if (id !== undefined) return Result.succeed(["id", id] as const);
  if (record.resource === undefined) return Result.succeed(["none", "none"] as const);
  if ((erased?.resourceFields ?? 0) > 0 || (erased?.text ?? 0) > 0) return Result.fail("Unkeyable");
  return Result.map(canonical(record.resource), (text) => ["key", text] as const);
};

/**
 * A decision record's question key, or `Unkeyable`.
 *
 * Each part is a tagged pair inside one `JSON.stringify` of a tuple, so no separator can occur
 * in one part and read as the boundary of another. The action is `null` when the record names
 * none, which no action string can equal.
 */
const questionKeyOf = (entry: TimelineDecision): Result.Result<QuestionKey, "Unkeyable"> => {
  const record = entry.decision;
  return Result.flatMap(policyPart(record), (policy) =>
    Result.map(resourcePart(record), (resource) => {
      const beyond = [record.subjectId, policy, record.action ?? null, resource];
      return {
        key: JSON.stringify([entry.environment, ...beyond]),
        beyondEnvironment: JSON.stringify(beyond),
        resource: resource[1],
        policyName: policyNameOf(record) ?? "inline",
      };
    }),
  );
};

const diffVerdictOfOutcome: (outcome: DecisionRecordOutcome) => DiffVerdict = Match.type<
  DecisionRecordOutcome
>().pipe(
  Match.tagsExhaustive({
    Decided: ({ decision }) => (isAllowed(decision) ? ("Allow" as const) : ("Deny" as const)),
    Failed: () => "Error" as const,
    Withheld: () => "Withheld" as const,
  }),
);

/** The decision at a point, when it is an allow whose fields and duties are held. */
const allowOf = (entry: TimelineDecision): Allow | undefined => {
  const outcome = entry.decision.outcome;
  return outcome._tag === "Decided" && isAllowed(outcome.decision) ? outcome.decision : undefined;
};

const sameKeys = Equivalence.Array(Equivalence.String);

/** An allow's duties as sorted canonical texts, or `undefined` when one has none. */
const obligationKeys = (obligations: ReadonlyArray<Obligation>): ReadonlyArray<string> | undefined => {
  const keys = obligations.map(canonical);
  return keys.every(Result.isSuccess)
    ? Arr.sort(
        keys.map((key) => key.success),
        Order.String,
      )
    : undefined;
};

/**
 * Whether two duty sets are the same, in any order.
 *
 * A duty that has no canonical text cannot be shown equal to anything, so a set holding one reads
 * as changed: a change that cannot be ruled out is shown, never dropped.
 */
const sameObligations = (a: ReadonlyArray<Obligation>, b: ReadonlyArray<Obligation>): boolean => {
  const keysA = obligationKeys(a);
  const keysB = obligationKeys(b);
  return keysA !== undefined && keysB !== undefined && sameKeys(keysA, keysB);
};

/** How two decisions of one question differ, or `undefined` when they do not. */
const changeOf = (earlier: TimelineDecision, later: TimelineDecision): ChangeKind | undefined => {
  if (diffVerdictOfOutcome(earlier.decision.outcome) !== diffVerdictOfOutcome(later.decision.outcome)) {
    return "verdict";
  }
  const before = allowOf(earlier);
  const after = allowOf(later);
  if (before === undefined || after === undefined) return undefined;
  if (!sameVisibleFields(before.visibleFields, after.visibleFields)) return "visibleFields";
  return sameObligations(before.obligations, after.obligations) ? undefined : "obligations";
};

/** The ref a record's policy has, or `inline#` and its hash when no declared catalog names it. */
const refOf = (record: DecisionRecord): string => {
  if (record.policyRef !== undefined) return record.policyRef;
  const hash = policyHashOf(record.policy);
  return Option.isSome(hash) ? `inline#${hash.value}` : "inline";
};

/** The node whose verdict turned between two decisions of one policy, as the tree names it. */
const flippedOf = (
  earlier: TimelineDecision,
  later: TimelineDecision,
): { readonly path: string; readonly label: string } | undefined => {
  const before = earlier.decision.outcome;
  const after = later.decision.outcome;
  if (before._tag !== "Decided" || after._tag !== "Decided") return undefined;
  const flipped = flippedAt(before.decision.trace, after.decision.trace);
  if (flipped === undefined) return undefined;
  const path = tracePathKey(flipped.path);
  const node = flattenTree(inspect(later.decision.policy, after.decision.trace)).find(
    (candidate) => candidate.path === path,
  );
  return { path, label: node?.label ?? flipped.label ?? flipped.policyTag };
};

const comparisonOf = (earlier: TimelineDecision, later: TimelineDecision): PolicyComparison => {
  const hashes = [policyHashOf(earlier.decision.policy), policyHashOf(later.decision.policy)] as const;
  return Option.isSome(hashes[0]) && Option.isSome(hashes[1]) && hashes[0].value === hashes[1].value
    ? PolicyComparison.SamePolicy({ flipped: flippedOf(earlier, later) })
    : PolicyComparison.PolicyChanged({ from: refOf(earlier.decision), to: refOf(later.decision) });
};

/** The environments of two marked entries when they are one question asked in two environments. */
const crossEnvironmentOf = (
  a: TimelineEntry,
  b: TimelineEntry,
): { readonly a: string; readonly b: string } | undefined => {
  if (a._tag !== "TimelineDecision" || b._tag !== "TimelineDecision" || a.environment === b.environment) {
    return undefined;
  }
  const keyA = questionKeyOf(a);
  const keyB = questionKeyOf(b);
  return Result.isSuccess(keyA) && Result.isSuccess(keyB) && keyA.success.beyondEnvironment === keyB.success.beyondEnvironment
    ? { a: a.environment, b: b.environment }
    : undefined;
};

/** A decision in effect at a point, with where it sits in the timeline and what keyed it. */
interface Held {
  readonly entry: TimelineDecision;
  readonly index: number;
  readonly question: QuestionKey;
}

interface Point {
  readonly index: number;
  readonly entry: TimelineEntry;
}

const recordOf = (entry: TimelineEntry): SinkRecord =>
  entry._tag === "TimelineDecision" ? entry.decision : entry.obligations;

/**
 * Timeline order: core's `sinkRecordOrder` over the record each point holds, then the entry's
 * place in the timeline, which is how the timeline broke a tie in arrival order.
 *
 * Not `at` alone: two records may share an `at`, and an unknown time sorts last in the timeline,
 * which a bare comparison of two numbers would not say.
 */
const pointOrder: Order.Order<Point> = Order.combine(
  Order.mapInput(sinkRecordOrder, (point: Point) => recordOf(point.entry)),
  Order.mapInput(Order.Number, (point: Point) => point.index),
);

/**
 * Every question whose decision differs between two points of a timeline.
 *
 * `a` and `b` are `entryKey`s of the entries the reviewer marked, in the order they marked them;
 * the points are then ordered by timeline order, and `earlier` says which mark is the earlier
 * one. The decision in effect for a question at a point is the latest keyed decision record at or
 * before it. A question is listed when both points have one and they differ in verdict (an `Error`
 * against a `Deny` is a change, INV-QD-006), or are both allows with different visible fields or
 * duties. `dropped` is what the caller measured between the points; it is carried, not derived.
 */
export const timelineDiff = (
  timeline: Timeline,
  a: string,
  b: string,
  dropped: DropTotal,
): TimelineDiff => {
  const indexA = timeline.entries.findIndex((entry) => entryKey(entry) === a);
  if (indexA === -1) return TimelineDiff.PointEvicted({ point: "A" });
  const indexB = timeline.entries.findIndex((entry) => entryKey(entry) === b);
  if (indexB === -1) return TimelineDiff.PointEvicted({ point: "B" });
  const pointA = timeline.entries[indexA];
  const pointB = timeline.entries[indexB];
  if (indexA === indexB || pointA === undefined || pointB === undefined) return TimelineDiff.SamePoint();

  const aIsEarlier = pointOrder({ index: indexA, entry: pointA }, { index: indexB, entry: pointB }) <= 0;
  const earlierIndex = aIsEarlier ? indexA : indexB;
  const laterIndex = aIsEarlier ? indexB : indexA;
  const last = Math.max(earlierIndex, laterIndex);
  const first = Math.min(earlierIndex, laterIndex);

  const inEffect = new Map<string, Held>();
  let atEarlier: ReadonlyMap<string, Held> = new Map();
  let atLater: ReadonlyMap<string, Held> = new Map();
  let unkeyable = 0;
  for (let index = 0; index <= last; index += 1) {
    const entry = timeline.entries[index];
    if (entry?._tag === "TimelineDecision") {
      const keyed = questionKeyOf(entry);
      if (Result.isSuccess(keyed)) {
        inEffect.set(keyed.success.key, { entry, index, question: keyed.success });
      } else if (index >= first) {
        unkeyable += 1;
      }
    }
    if (index === earlierIndex) atEarlier = new Map(inEffect);
    if (index === laterIndex) atLater = new Map(inEffect);
  }

  let firstAskedAfter = 0;
  const differing: Array<{
    readonly key: string;
    readonly earlier: Held;
    readonly later: Held;
    readonly kind: ChangeKind;
  }> = [];
  for (const [key, later] of atLater) {
    const earlier = atEarlier.get(key);
    if (earlier === undefined) {
      firstAskedAfter += 1;
    } else if (earlier.entry !== later.entry) {
      const kind = changeOf(earlier.entry, later.entry);
      if (kind !== undefined) differing.push({ key, earlier, later, kind });
    }
  }

  const listed = Arr.sort(
    differing,
    Order.mapInput(Order.Number, (row: (typeof differing)[number]) => row.later.index),
  ).slice(0, TIMELINE_DIFF_BOUND);
  return TimelineDiff.Diff({
    earlier: aIsEarlier ? "A" : "B",
    changed: listed.map(({ key, earlier, later, kind }) => ({
      key,
      environment: later.entry.environment,
      subjectId: later.entry.decision.subjectId,
      action: later.entry.decision.action,
      resource: later.question.resource,
      policyName: later.question.policyName,
      atEarlier: earlier.entry,
      atLater: later.entry,
      before: diffVerdictOfOutcome(earlier.entry.decision.outcome),
      after: diffVerdictOfOutcome(later.entry.decision.outcome),
      kind,
      comparison: comparisonOf(earlier.entry, later.entry),
    })),
    firstAskedAfter,
    unkeyable,
    crossEnvironment: crossEnvironmentOf(pointA, pointB),
    dropped,
    omitted: differing.length - listed.length,
    bound: TIMELINE_DIFF_BOUND,
  });
};
