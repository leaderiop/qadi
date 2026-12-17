/**
 * How a hydration plan becomes counts and reports, one table per side, each driven
 * through that side's real entry point.
 *
 * The dehydrate side goes through `dehydrateDecisions`, the hydrate side through
 * `hydrateDecisions` on a real atom set, which reaches `hydrateWith`, with the seeds each
 * row expects read from the plan and the seed a registry then serves read back, and the
 * re-check side through a question read from a real atom set that was built with
 * `onHydrationMismatch`. Each row states, in order, the events the planner returns
 * for its input (the re-check side has no plan, and states the one hook call it
 * implies instead), the exact delta on all five metrics, and the exact hook calls:
 * a tag that announces reaches its slot once with its exact argument, `wholePayload`
 * included, and a tag that does not announce calls nothing.
 *
 * Every table is this file's own literal, keyed by its side's tags so that a tag
 * with no row does not compile, and none is built from a table of the code under
 * test. Every count is a **delta** of the default registry, which an off-fiber write
 * always uses whatever registry a test supplies, so no row builds a registry, and
 * no metric is declared or named here: each is read through its export.
 *
 * What one event counts or says is pinned arm by arm in `HydrationEvent.test.ts`,
 * and what an input implies in `HydrationPlan.test.ts`. What these tables hold is
 * the wiring between them: a plan emitted after it is built, in order, counted
 * before it is announced, a supplied reporter replacing the default, and a
 * throwing reporter contained.
 */
import { assert, describe, it } from "@effect/vitest";
import {
  EvaluationIdLive,
  EvaluationServicesNone,
  PortReply,
  attributeResolverPort,
  eq,
  gte,
  hasAttribute,
  hasPermission,
  hasRole,
  hydrationDehydratedTotal,
  hydrationDroppedTotal,
  hydrationMismatchesTotal,
  hydrationRechecksTotal,
  hydrationSeededTotal,
  literal,
  makeSubject,
  permission,
  portsLayer,
  scriptedPort,
} from "@qadi/core";
import type { HydrationDropReason, Policy } from "@qadi/core";
import * as Context from "effect/Context";
import * as Layer from "effect/Layer";
import * as MutableHashMap from "effect/MutableHashMap";
import * as Record from "effect/Record";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { currentDecision, outcomeOf } from "@qadi/core";
import type { DecisionEntry, HydrationDrop, HydrationMismatch } from "../src/HydrationEvent.ts";
import {
  dehydrateDecisions,
  hydrateDecisions,
  planDehydration,
  planHydration,
} from "../src/HydrationEngine.ts";
import type { HydrationPlan, InitialValues } from "../src/HydrationEngine.ts";
import type { DehydrateEvent, HydrateEvent, RecheckEvent } from "../src/HydrationEvent.ts";
import { makeQadiAtoms } from "../src/QadiAtoms.ts";
import type { AskedQuestion } from "../src/QadiAtoms.ts";
import {
  alice,
  entriesOf,
  envelope,
  good,
  malformed,
  nested,
  OVER,
  planRecord,
  serverAllow,
  tooDeep,
  undecodable,
} from "./support/hydrationPlan.ts";
import type { EventRecord } from "./support/hydrationPlan.ts";
import { threw } from "./support/reporterThrew.ts";
import { saying } from "./support/saying.ts";

// ---------------------------------------------------------------------------
// The sides, and the metrics
// ---------------------------------------------------------------------------

const registry = Context.empty();

/**
 * Every drop reason, written out and total by type: a reason added to core's table is a compile error here until it
 * is named, so no row moves one that a snapshot cannot see.
 */
const REASON_SET: { readonly [R in HydrationDropReason]: true } = {
  ForeignSubject: true,
  UnencodablePolicy: true,
  PayloadSubjectMismatch: true,
  MalformedEntry: true,
  UndecodablePolicy: true,
  EntryTooDeep: true,
  UnsupportedPayloadVersion: true,
  MalformedPayload: true,
  PayloadTooDeep: true,
  StaticPayload: true,
  PayloadWithFailure: true,
};
const REASONS: ReadonlyArray<HydrationDropReason> = Record.keys(REASON_SET);

interface Counts {
  readonly dehydrated: number;
  readonly seeded: number;
  readonly rechecks: number;
  readonly mismatches: number;
  readonly dropped: { readonly [reason: string]: number };
}

const snapshot = (): Counts => ({
  dehydrated: hydrationDehydratedTotal.valueUnsafe(registry).count,
  seeded: hydrationSeededTotal.valueUnsafe(registry).count,
  rechecks: hydrationRechecksTotal.valueUnsafe(registry).count,
  mismatches: hydrationMismatchesTotal.valueUnsafe(registry).count,
  dropped: Object.fromEntries(
    REASONS.map((reason) => [
      reason,
      hydrationDroppedTotal.valueUnsafe(registry).occurrences.get(reason) ?? 0,
    ]),
  ),
});

/** What moved between two snapshots; a drop reason appears only where it moved. */
const difference = (before: Counts, after: Counts): Counts => ({
  dehydrated: after.dehydrated - before.dehydrated,
  seeded: after.seeded - before.seeded,
  rechecks: after.rechecks - before.rechecks,
  mismatches: after.mismatches - before.mismatches,
  dropped: Object.fromEntries(
    REASONS.flatMap((reason) => {
      const by = (after.dropped[reason] ?? 0) - (before.dropped[reason] ?? 0);
      return by === 0 ? [] : [[reason, by]];
    }),
  ),
});

/** A delta that is zero everywhere but where named. */
const only = (counts: Partial<Counts>): Counts => ({
  dehydrated: 0,
  seeded: 0,
  rechecks: 0,
  mismatches: 0,
  dropped: {},
  ...counts,
});

/** What `act` returned, and what it moved. */
const measured = <A>(act: () => A): { readonly value: A; readonly moved: Counts } => {
  const before = snapshot();
  const value = act();
  return { value, moved: difference(before, snapshot()) };
};

const boom = (): never => {
  throw new Error("host boom");
};

// ---------------------------------------------------------------------------
// Dehydrate: `dehydrateDecisions`
// ---------------------------------------------------------------------------

const read = hasPermission(permission("doc", "read"));
const own1: DecisionEntry = { policy: read, decision: serverAllow("u1", "d1") };
const own2: DecisionEntry = { policy: read, decision: serverAllow("u1", "d2") };
const foreignA: DecisionEntry = { policy: read, decision: serverAllow("u2", "d3") };
const foreignB: DecisionEntry = { policy: read, decision: serverAllow("u2", "d4") };
// A policy the public constructors accept and the policy schema does not.
const notANumber = hasAttribute("age", gte(Number.NaN));
const unencA: DecisionEntry = { policy: notANumber, decision: serverAllow("u1", "d5") };
const unencB: DecisionEntry = { policy: notANumber, decision: serverAllow("u1", "d6") };

type LeftOutCall = HydrationDrop<DecisionEntry, "ForeignSubject" | "UnencodablePolicy">;

interface DehydrateRow {
  readonly title: string;
  readonly entries: ReadonlyArray<DecisionEntry>;
  readonly events: ReadonlyArray<EventRecord>;
  readonly moved: Counts;
  readonly calls: ReadonlyArray<LeftOutCall>;
}

const DEHYDRATE: { readonly [T in DehydrateEvent["_tag"]]: ReadonlyArray<DehydrateRow> } = {
  Dehydrated: [
    {
      title: "the entries written are counted as dehydrated and nothing is announced",
      entries: [own1, own2],
      events: [{ _tag: "Dehydrated", count: 2 }],
      moved: only({ dehydrated: 2 }),
      calls: [],
    },
  ],
  LeftOut: [
    {
      title: "entries of another subject are counted per entry and announced once with those entries",
      entries: [own1, foreignA, foreignB],
      events: [
        { _tag: "LeftOut", reason: "ForeignSubject", entries: [1, 2] },
        { _tag: "Dehydrated", count: 1 },
      ],
      moved: only({ dehydrated: 1, dropped: { ForeignSubject: 2 } }),
      calls: [{ reason: "ForeignSubject", entries: [foreignA, foreignB], wholePayload: false }],
    },
    {
      title: "entries whose policy does not encode are counted per entry and announced once with those entries",
      entries: [own1, unencA, unencB],
      events: [
        { _tag: "LeftOut", reason: "UnencodablePolicy", entries: [1, 2] },
        { _tag: "Dehydrated", count: 1 },
      ],
      moved: only({ dehydrated: 1, dropped: { UnencodablePolicy: 2 } }),
      calls: [{ reason: "UnencodablePolicy", entries: [unencA, unencB], wholePayload: false }],
    },
  ],
};

describe("dehydrateDecisions: a plan becomes counts and reports", () => {
  for (const [tag, rows] of Object.entries(DEHYDRATE)) {
    describe(tag, () => {
      for (const row of rows) {
        it(row.title, () => {
          const calls: Array<LeftOutCall> = [];
          const run = measured(() =>
            dehydrateDecisions(row.entries, { onDropped: (drop) => calls.push(drop) }),
          );

          assert.deepStrictEqual(
            planRecord.dehydration(planDehydration(row.entries, false), row.entries).events,
            row.events,
          );
          assert.deepStrictEqual(run.moved, row.moved);
          assert.deepStrictEqual(calls, row.calls);
        });
      }
    });
  }

  it("inside each report its reason and every earlier one are counted and the written entries are not yet", () => {
    const entries = [own1, foreignA, foreignB, unencA];
    const inside: Array<Counts> = [];
    const start = snapshot();
    const written = dehydrateDecisions(entries, {
      onDropped: () => {
        inside.push(difference(start, snapshot()));
      },
    });

    assert.deepStrictEqual(inside, [
      only({ dropped: { ForeignSubject: 2 } }),
      only({ dropped: { ForeignSubject: 2, UnencodablePolicy: 1 } }),
    ]);
    assert.deepStrictEqual(difference(start, snapshot()), {
      ...only({ dropped: { ForeignSubject: 2, UnencodablePolicy: 1 } }),
      dehydrated: 1,
    });
    assert.strictEqual(written.entries.length, 1);
  });

  it("a throwing reporter changes neither the payload nor a count, and is named under onDropped once", () => {
    const entries = [own1, foreignA];
    const quiet = measured(() => dehydrateDecisions(entries, { onDropped: () => {} }));
    const loud = saying(() => measured(() => dehydrateDecisions(entries, { onDropped: boom })));

    assert.deepStrictEqual(loud.value.value, quiet.value);
    assert.deepStrictEqual(loud.value.moved, quiet.moved);
    assert.deepStrictEqual(quiet.moved, only({ dehydrated: 1, dropped: { ForeignSubject: 1 } }));
    assert.deepStrictEqual(loud.lines, [threw("onDropped", "Error: host boom")]);
  });
});

// ---------------------------------------------------------------------------
// Hydrate: `hydrateWith`
// ---------------------------------------------------------------------------

type DroppedCall = HydrationDrop<unknown>;

interface HydrateRow {
  readonly title: string;
  readonly payload: unknown;
  readonly events: ReadonlyArray<EventRecord>;
  readonly moved: Counts;
  readonly calls: ReadonlyArray<DroppedCall>;
  /** The evaluation id of each seed the plan returns, in order. */
  readonly seeds: ReadonlyArray<string>;
}

const elsewhere = (entries: ReadonlyArray<unknown>) => ({ version: 3, subjectId: "u2", entries });

const refusedOne = [good("r1")];
const refusedMany = [good("r2"), good("r3"), good("r4")];
const mixedMalformed = [good("m1"), malformed("m2"), malformed("m3")];
const mixedUndecodable = [undecodable("n1"), good("n2"), undecodable("n3")];
const tooDeepBoth = [tooDeep("t1"), tooDeep("t2")];
const seededBoth = [good("s1"), good("s2")];

const HYDRATE: { readonly [T in HydrateEvent["_tag"]]: ReadonlyArray<HydrateRow> } = {
  PayloadRefused: [
    {
      title: "a payload that is not an envelope still counts one drop, with no entries",
      payload: 42,
      events: [{ _tag: "PayloadRefused", reason: "MalformedPayload", entries: [] }],
      moved: only({ dropped: { MalformedPayload: 1 } }),
      calls: [{ reason: "MalformedPayload", entries: [], wholePayload: true }],
      seeds: [],
    },
    {
      title: "a payload of another subject with no entries still counts one drop",
      payload: elsewhere([]),
      events: [{ _tag: "PayloadRefused", reason: "PayloadSubjectMismatch", entries: [] }],
      moved: only({ dropped: { PayloadSubjectMismatch: 1 } }),
      calls: [{ reason: "PayloadSubjectMismatch", entries: [], wholePayload: true }],
      seeds: [],
    },
    {
      title: "a payload of another subject with one entry counts one drop and hands the entry back",
      payload: elsewhere(refusedOne),
      events: [{ _tag: "PayloadRefused", reason: "PayloadSubjectMismatch", entries: [0] }],
      moved: only({ dropped: { PayloadSubjectMismatch: 1 } }),
      calls: [{ reason: "PayloadSubjectMismatch", entries: refusedOne, wholePayload: true }],
      seeds: [],
    },
    {
      title: "a payload of another subject with many entries counts one drop per entry and hands them all back",
      payload: elsewhere(refusedMany),
      events: [{ _tag: "PayloadRefused", reason: "PayloadSubjectMismatch", entries: [0, 1, 2] }],
      moved: only({ dropped: { PayloadSubjectMismatch: 3 } }),
      calls: [{ reason: "PayloadSubjectMismatch", entries: refusedMany, wholePayload: true }],
      seeds: [],
    },
    {
      title: "a payload whose subject is nested past the bound counts one drop and hands the entry back",
      payload: { version: 3, subjectId: nested(OVER), entries: refusedOne },
      events: [{ _tag: "PayloadRefused", reason: "PayloadTooDeep", entries: [0] }],
      moved: only({ dropped: { PayloadTooDeep: 1 } }),
      calls: [{ reason: "PayloadTooDeep", entries: refusedOne, wholePayload: true }],
      seeds: [],
    },
  ],
  EntriesDropped: [
    {
      title: "malformed entries are counted per entry, announced once, and the good entry is still seeded",
      payload: envelope(mixedMalformed),
      events: [
        { _tag: "EntriesDropped", reason: "MalformedEntry", entries: [1, 2] },
        { _tag: "Seeded", count: 1 },
      ],
      moved: only({ seeded: 1, dropped: { MalformedEntry: 2 } }),
      calls: [
        { reason: "MalformedEntry", entries: [mixedMalformed[1], mixedMalformed[2]], wholePayload: false },
      ],
      seeds: ["m1"],
    },
    {
      title: "entries with an undecodable policy are counted per entry, announced once, and the good entry is still seeded",
      payload: envelope(mixedUndecodable),
      events: [
        { _tag: "EntriesDropped", reason: "UndecodablePolicy", entries: [0, 2] },
        { _tag: "Seeded", count: 1 },
      ],
      moved: only({ seeded: 1, dropped: { UndecodablePolicy: 2 } }),
      calls: [
        {
          reason: "UndecodablePolicy",
          entries: [mixedUndecodable[0], mixedUndecodable[2]],
          wholePayload: false,
        },
      ],
      seeds: ["n2"],
    },
    {
      title: "entries nested past the bound are counted per entry and announced once, with nothing seeded",
      payload: envelope(tooDeepBoth),
      events: [
        { _tag: "EntriesDropped", reason: "EntryTooDeep", entries: [0, 1] },
        { _tag: "Seeded", count: 0 },
      ],
      moved: only({ dropped: { EntryTooDeep: 2 } }),
      calls: [{ reason: "EntryTooDeep", entries: tooDeepBoth, wholePayload: false }],
      seeds: [],
    },
  ],
  Seeded: [
    {
      title: "the entries seeded are counted as seeded and nothing is announced",
      payload: envelope(seededBoth),
      events: [{ _tag: "Seeded", count: 2 }],
      moved: only({ seeded: 2 }),
      calls: [],
      seeds: ["s1", "s2"],
    },
  ],
};

/** A question as a row states it: the policy's tag and the resource, or `undefined` when none is in scope. */
const projected = (question: AskedQuestion) => ({
  policyTag: question.policy._tag,
  resource: question.resource,
});

/**
 * The plan's distinct questions in first-seen order, each with the last seed planned for it:
 * the seed a registry that holds every pair serves.
 */
const lastSeedPerQuestion = (plan: HydrationPlan) => {
  // Keyed the way the question book keys: structurally, on the whole policy and the resource.
  const last = MutableHashMap.empty<
    { readonly policy: Policy; readonly resource: AskedQuestion["resource"] },
    { question: AskedQuestion; evaluationId: string }
  >();
  for (const [question, seed] of plan.seeds) {
    MutableHashMap.set(
      last,
      { policy: question.policy, resource: question.resource },
      { question, evaluationId: seed.evaluationId },
    );
  }
  return [...MutableHashMap.values(last)];
};

/**
 * `hydrateDecisions` over `payload` on a fresh atom set, as one value: the pairs, what moved and what was told,
 * the questions the atom set was asked, and the seed a registry holding the pairs serves for each, with no subject.
 */
const hydrated = (payload: unknown, onDropped: (drop: DroppedCall) => void) => {
  const atoms = makeQadiAtoms(EvaluationServicesNone);
  const run = measured(() => [
    ...hydrateDecisions(atoms, JSON.parse(JSON.stringify(payload)), alice, { onDropped }),
  ]);
  const initialValues: InitialValues = [[atoms.subject, undefined], ...run.value];
  const served = AtomRegistry.make({ initialValues });
  const asked = atoms.asked();
  const seeds = asked.map(
    (question) =>
      currentDecision(served.get(atoms.decision(question.policy, question.resource)))?.evaluationId,
  );
  served.dispose();
  return { pairs: run.value, moved: run.moved, asked: asked.map(projected), seeds };
};

describe("hydrateWith: a plan becomes counts and reports", () => {
  for (const [tag, rows] of Object.entries(HYDRATE)) {
    describe(tag, () => {
      for (const row of rows) {
        it(row.title, () => {
          const calls: Array<DroppedCall> = [];
          const run = hydrated(row.payload, (drop) => calls.push(drop));
          const plan = planHydration(row.payload, alice);
          const questions = lastSeedPerQuestion(plan);

          assert.deepStrictEqual(planRecord.hydration(plan, entriesOf(row.payload)).events, row.events);
          assert.deepStrictEqual(run.moved, row.moved);
          assert.deepStrictEqual(calls, row.calls);
          assert.deepStrictEqual(
            plan.seeds.map(([, seed]) => seed.evaluationId),
            row.seeds,
          );
          assert.strictEqual(run.pairs.length, row.seeds.length);
          assert.deepStrictEqual(
            run.asked,
            questions.map(({ question }) => projected(question)),
          );
          assert.deepStrictEqual(
            run.seeds,
            questions.map(({ evaluationId }) => evaluationId),
          );
        });
      }
    });
  }

  it("inside each report its reason and every earlier one are counted and the seeded entries are not yet", () => {
    const payload = envelope([good("o1"), malformed("o2"), undecodable("o3"), undecodable("o4")]);
    const inside: Array<Counts> = [];
    const start = snapshot();
    const run = hydrated(payload, () => {
      inside.push(difference(start, snapshot()));
    });

    assert.deepStrictEqual(inside, [
      only({ dropped: { MalformedEntry: 1 } }),
      only({ dropped: { MalformedEntry: 1, UndecodablePolicy: 2 } }),
    ]);
    assert.deepStrictEqual(run.moved, only({ seeded: 1, dropped: { MalformedEntry: 1, UndecodablePolicy: 2 } }));
  });

  it("a throwing reporter changes neither the seeds nor a count, and is named under onDropped once", () => {
    const payload = envelope([good("x1"), undecodable("x2")]);
    const quiet = hydrated(payload, () => {});
    const loud = saying(() => hydrated(payload, boom));

    assert.deepStrictEqual(loud.value.asked, quiet.asked);
    assert.deepStrictEqual(loud.value.seeds, quiet.seeds);
    assert.deepStrictEqual(loud.value.seeds, ["x1"]);
    assert.strictEqual(loud.value.pairs.length, quiet.pairs.length);
    assert.deepStrictEqual(loud.value.moved, quiet.moved);
    assert.deepStrictEqual(quiet.moved, only({ seeded: 1, dropped: { UndecodablePolicy: 1 } }));
    assert.deepStrictEqual(loud.lines, [threw("onDropped", "Error: host boom")]);
  });
});

// ---------------------------------------------------------------------------
// Re-check: a seeded question read through a real atom set
// ---------------------------------------------------------------------------

/** What a mismatch hook was told, as plain values. */
interface Told {
  readonly policy: Policy;
  readonly resource: HydrationMismatch["resource"];
  readonly seeded: string;
  readonly seededId: string;
  readonly decided: string;
  readonly decidedId: string;
}

const toldOf = (mismatch: HydrationMismatch): Told => ({
  policy: mismatch.policy,
  resource: mismatch.resource,
  seeded: mismatch.seeded._tag,
  seededId: mismatch.seeded.evaluationId,
  decided: mismatch.decided._tag,
  decidedId: mismatch.decided.evaluationId,
});

interface RecheckRow {
  readonly title: string;
  readonly policy: Policy;
  readonly services: Parameters<typeof makeQadiAtoms>[0];
  /** What the client's own answer is, once it has asked. */
  readonly outcome: "Allowed" | "Denied" | "Failed";
  readonly moved: Counts;
  readonly told: ReadonlyArray<Told>;
}

/** This client's subject: it holds `doc:read` and no role. */
const reader = makeSubject({ id: "u1", permissions: ["doc:read"] });
const isAdmin = hasRole("admin");
const needsDepartment = hasAttribute("dept", eq(literal("legal")));
/** An attribute store that is down, so the client cannot answer. */
const storeDown = Layer.mergeAll(
  portsLayer({
    AttributeResolver: scriptedPort(attributeResolverPort, () => PortReply.fail("down")).layer,
  }),
  EvaluationIdLive,
);

const agreeing: RecheckRow = {
  title: "an agreeing re-check moves the re-check counter, not the mismatch counter, and tells nothing",
  policy: read,
  services: EvaluationServicesNone,
  outcome: "Allowed",
  moved: only({ rechecks: 1 }),
  told: [],
};

const disagreeing: RecheckRow = {
  title: "a disagreeing re-check moves both counters and tells the hook once with both decisions",
  policy: isAdmin,
  services: EvaluationServicesNone,
  outcome: "Denied",
  moved: only({ rechecks: 1, mismatches: 1 }),
  told: [
    {
      policy: isAdmin,
      resource: undefined,
      seeded: "SeededAllow",
      seededId: "k1",
      decided: "Deny",
      decidedId: "k1",
    },
  ],
};

const failed: RecheckRow = {
  title: "a failed re-check moves the re-check counter, not the mismatch counter, and tells nothing",
  policy: needsDepartment,
  services: storeDown,
  outcome: "Failed",
  moved: only({ rechecks: 1 }),
  told: [],
};

const RECHECK: { readonly [T in RecheckEvent["_tag"]]: ReadonlyArray<RecheckRow> } = {
  Rechecked: [agreeing, disagreeing, failed],
};

/**
 * Seeds one question from a server's allow, reads it as the client, and says what the read
 * moved. `report` is the atom set's `onHydrationMismatch`, and is handed a way to read what
 * has moved since the read began.
 */
const rechecked = (
  row: RecheckRow,
  report: (mismatch: HydrationMismatch, since: () => Counts) => void,
) => {
  const atoms = makeQadiAtoms(row.services, {
    onHydrationMismatch: (mismatch) => report(mismatch, () => difference(start, snapshot())),
  });
  const payload = dehydrateDecisions([{ policy: row.policy, decision: serverAllow("u1", "k1") }]);
  const opened = AtomRegistry.make({
    initialValues: [[atoms.subject, reader] as const, ...hydrateDecisions(atoms, payload, reader)],
  });
  const start = snapshot();
  const result = opened.get(atoms.decision(row.policy));
  const outcome = outcomeOf(result)._tag;
  const moved = difference(start, snapshot());
  opened.dispose();
  return { outcome, moved };
};

describe("a seeded question read by the client: a re-check becomes counts and a report", () => {
  for (const [tag, rows] of Object.entries(RECHECK)) {
    describe(tag, () => {
      for (const row of rows) {
        it(row.title, () => {
          const calls: Array<HydrationMismatch> = [];
          const run = rechecked(row, (mismatch) => calls.push(mismatch));

          assert.deepStrictEqual(calls.map(toldOf), row.told);
          assert.strictEqual(run.outcome, row.outcome);
          assert.deepStrictEqual(run.moved, row.moved);
        });
      }
    });
  }

  it("inside the report both re-check counters have already moved", () => {
    const inside: Array<Counts> = [];
    rechecked(disagreeing, (_mismatch, since) => {
      inside.push(since());
    });

    assert.deepStrictEqual(inside, [only({ rechecks: 1, mismatches: 1 })]);
  });

  it("a throwing reporter changes neither the client's answer nor a count, and is named under onHydrationMismatch once", () => {
    const quiet = rechecked(disagreeing, () => {});
    const loud = saying(() => rechecked(disagreeing, boom));

    assert.strictEqual(loud.value.outcome, quiet.outcome);
    assert.strictEqual(loud.value.outcome, "Denied");
    assert.deepStrictEqual(loud.value.moved, quiet.moved);
    assert.deepStrictEqual(quiet.moved, only({ rechecks: 1, mismatches: 1 }));
    assert.deepStrictEqual(loud.lines, [threw("onHydrationMismatch", "Error: host boom")]);
  });
});
