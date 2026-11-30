/**
 * What a hydration plan holds, as plain records a test compares with literals.
 *
 * It reports what it sees and decides nothing. A dehydration is reported as the
 * payload's version and subject, each written entry as the input index it came from
 * and its disclosure tag, and its events. A hydration is reported as each seed a
 * recording {@link HydrationSeedLookup} captured, and its events. An event is its
 * tag and every field it holds, with each entry replaced by its index in the input
 * the caller handed over, after checking that the entry is that very object.
 *
 * Two things are asserted while reporting, because a record cannot show them:
 * that an event lists the caller's own entry objects and not copies, and that an
 * event's own key set is exactly its tag's, so a field added to an event fails the
 * row that meets it instead of passing unseen.
 *
 * Test-only: nothing under `src` imports this module, and it reads no metric and
 * calls no reporter.
 */
import { assert } from "@effect/vitest";
import * as Predicate from "effect/Predicate";
import * as Atom from "effect/reactivity/Atom";
import { Allow, MAX_DECODE_DEPTH, makeSubject, makeSubjectId } from "@qadi/core";
import type { Policy, Resource } from "@qadi/core";
import type { DehydrationPlan, HydrationPlan } from "../../src/HydrationEngine.ts";
import type { DecisionEntry, HydrationEvent } from "../../src/HydrationEvent.ts";
import type { SeededDecision } from "../../src/SeededDecision.ts";
import type { HydrationSeedLookup } from "../../src/SeededQuestion.ts";

// ---------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------

/** How far past the structural bound a deep value is built. */
export const OVER = MAX_DECODE_DEPTH + 10;

/** The subject a hydration is for. */
export const alice = makeSubject({ id: "u1" });

/** A server's allow for `subject`, as a dehydration is handed it. */
export const serverAllow = (subject: string, evaluationId: string): Allow =>
  new Allow({
    evaluationId,
    subjectId: makeSubjectId(subject),
    durationMillis: 3,
    trace: {
      policyTag: "HasPermission",
      allowed: true,
      children: [],
      visibleFields: undefined,
      obligations: [],
    },
  });

/** An object `levels` deep, built iteratively so the builder itself cannot overflow the stack. */
export const nested = (levels: number): unknown => {
  let value: unknown = { leaf: true };
  for (let i = 0; i < levels; i++) value = { inner: value };
  return value;
};

/** A `Not` chain `levels` deep around a leaf policy. */
export const deepPolicy = (levels: number): unknown => {
  let value: unknown = { _tag: "HasRole", role: "x" };
  for (let i = 0; i < levels; i++) value = { _tag: "Not", policy: value };
  return value;
};

/** An entry as a page's payload carries it: plain JSON values, each call a distinct object. */
export const good = (evaluationId: string) => ({
  policy: { _tag: "HasRole", role: "admin" },
  decision: {
    _tag: "Allow",
    evaluationId,
    durationMillis: 0,
    obligations: [],
    disclosure: { _tag: "Withheld" },
  },
});

/** An entry with a key the payload entry does not declare. */
export const malformed = (evaluationId: string) => ({ ...good(evaluationId), extra: true });

/** An entry whose policy names no policy tag. */
export const undecodable = (evaluationId: string) => ({
  ...good(evaluationId),
  policy: { _tag: "NotAPolicy" },
});

/**
 * An entry that decodes and disagrees with itself: its disclosed trace is rooted at `HasPermission` on a `HasRole` policy.
 *
 * Written out as a literal, so the row that uses it does not depend on what `planDehydration` writes.
 */
export const disagreeing = {
  policy: { _tag: "HasRole", role: "admin" },
  decision: {
    _tag: "Allow",
    evaluationId: "e-disagree",
    durationMillis: 3,
    obligations: [],
    disclosure: {
      _tag: "Disclosed",
      trace: { policyTag: "HasPermission", allowed: true, children: [], obligations: [] },
    },
  },
};

/** An entry whose policy is nested past the structural bound. */
export const tooDeep = (evaluationId: string) => ({ ...good(evaluationId), policy: deepPolicy(OVER) });

/** A version-3 payload for the subject `u1`. */
export const envelope = (entries: ReadonlyArray<unknown>) => ({ version: 3, subjectId: "u1", entries });

/** The entries a payload carries, as the caller handed them: none unless `entries` is an array. */
export const entriesOf = (payload: unknown): ReadonlyArray<unknown> =>
  Predicate.isObject(payload) && Array.isArray(payload["entries"]) ? payload["entries"] : [];

// ---------------------------------------------------------------------------
// The recording lookup
// ---------------------------------------------------------------------------

/** One question a planner put to the lookup, the decision it then held there, and the fresh seed atom the lookup handed back. */
export interface SeedCall {
  readonly policy: Policy;
  readonly resource: Resource | undefined;
  readonly held: SeededDecision;
  readonly atom: Atom.Writable<SeededDecision | undefined>;
}

/**
 * A seed lookup that records each decision held through it.
 *
 * Its slot's `hold` records the call and returns a pair as the real slot does.
 */
export const recordingLookup = (): {
  readonly seen: Array<SeedCall>;
  readonly lookup: HydrationSeedLookup;
} => {
  const seen: Array<SeedCall> = [];
  const lookup: HydrationSeedLookup = (policy, resource) => {
    const atom = Atom.make<SeededDecision | undefined>(undefined);
    return {
      hold: (decision) => {
        seen.push({ policy, resource, held: decision, atom });
        return [atom, decision];
      },
    };
  };
  return { seen, lookup };
};

// ---------------------------------------------------------------------------
// The records
// ---------------------------------------------------------------------------

/** One event: its tag, every field it holds, and each entry as an index into the input. */
export interface EventRecord {
  readonly _tag: string;
  readonly count?: number;
  readonly reason?: string;
  readonly entries?: ReadonlyArray<number>;
  readonly mismatch?: unknown;
}

/** What a dehydration wrote and said. */
export interface DehydrationRecord {
  readonly version: number;
  readonly subjectId: string | undefined;
  readonly written: ReadonlyArray<{ readonly from: number; readonly disclosure: string }>;
  readonly events: ReadonlyArray<EventRecord>;
}

/** What a hydration seeded and said. */
export interface HydrationRecord {
  readonly seeded: ReadonlyArray<{
    readonly from: number;
    readonly tag: string;
    readonly subjectId: string;
    readonly policyTag: string;
    readonly resource?: Resource;
  }>;
  readonly events: ReadonlyArray<EventRecord>;
}

/** Each tag's own keys, sorted: the exact set an event of that tag holds. */
const EVENT_KEYS: { readonly [T in HydrationEvent["_tag"]]: ReadonlyArray<string> } = {
  Dehydrated: ["_tag", "count"],
  LeftOut: ["_tag", "entries", "reason"],
  PayloadRefused: ["_tag", "entries", "reason"],
  EntriesDropped: ["_tag", "entries", "reason"],
  Seeded: ["_tag", "count"],
  Rechecked: ["_tag", "mismatch"],
};

/** The index of `item` in `input`, after asserting it is that very object. */
const indexIn = (input: ReadonlyArray<unknown>, item: unknown): number => {
  const at = input.indexOf(item);
  assert.isTrue(at >= 0, "an event lists an object that is not one of the input's");
  assert.strictEqual(input[at], item);
  return at;
};

const eventRecord = (event: HydrationEvent, input: ReadonlyArray<unknown>): EventRecord => {
  assert.isTrue(Object.hasOwn(EVENT_KEYS, event._tag), `no key set is stated for ${event._tag}`);
  assert.deepStrictEqual(Object.keys(event).sort(), EVENT_KEYS[event._tag]);
  return {
    _tag: event._tag,
    ...("count" in event ? { count: event.count } : {}),
    ...("reason" in event ? { reason: event.reason } : {}),
    ...("entries" in event
      ? { entries: Array.from(event.entries, (entry): number => indexIn(input, entry)) }
      : {}),
    ...("mismatch" in event ? { mismatch: event.mismatch } : {}),
  };
};

const dehydration = (
  plan: DehydrationPlan,
  entries: ReadonlyArray<DecisionEntry>,
): DehydrationRecord => ({
  version: plan.payload.version,
  subjectId: plan.payload.subjectId,
  written: plan.payload.entries.map((written) => {
    const from = entries.findIndex(
      (entry) => entry.decision.evaluationId === written.decision.evaluationId,
    );
    assert.isTrue(from >= 0, "a written entry matches no input entry");
    return { from, disclosure: written.decision.disclosure._tag };
  }),
  events: plan.events.map((event) => eventRecord(event, entries)),
});

const evaluationIdOf = (entry: unknown): unknown =>
  Predicate.isObject(entry) && Predicate.isObject(entry["decision"])
    ? entry["decision"]["evaluationId"]
    : undefined;

const hydration = (
  plan: HydrationPlan,
  entries: ReadonlyArray<unknown>,
  seen: ReadonlyArray<SeedCall>,
): HydrationRecord => {
  const values = [...plan.initialValues];
  assert.strictEqual(values.length, seen.length);
  values.forEach((pair, at) => assert.strictEqual(pair[1], seen[at]?.held));
  return {
    seeded: seen.map((call) => {
      const from = entries.findIndex(
        (entry) => evaluationIdOf(entry) === call.held.evaluationId,
      );
      assert.isTrue(from >= 0, "a seed matches no payload entry");
      return {
        from,
        tag: call.held._tag,
        subjectId: call.held.subjectId,
        policyTag: call.policy._tag,
        ...(call.resource === undefined ? {} : { resource: call.resource }),
      };
    }),
    events: plan.events.map((event) => eventRecord(event, entries)),
  };
};

/** A plan as a plain record: `dehydration` over the entries it was given, `hydration` over the payload's entries and the seeds the lookup saw. */
export const planRecord = { dehydration, hydration };
