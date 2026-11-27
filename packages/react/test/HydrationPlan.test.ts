/**
 * Pins every exit of the two hydration planners as a value: the payload or the seeds,
 * the events, and their order.
 *
 * Written against the planners as they stand, and held byte for byte: the expected
 * table below the adapter is never edited, so the planners can be reshaped and the
 * plan they return judged against the same rows. Only the imports and the adapter
 * between its two marker lines may follow a change of the planners' own types.
 *
 * Each row's expected value is a literal. Nothing here reads a metric or passes a
 * reporter; what one event counts or says is asserted per event in
 * `HydrationEvent.test.ts`, and how an entry point wires a plan is asserted in
 * `HydrationConformance.test.ts`.
 */
import { assert, describe, it } from "@effect/vitest";
import { gte, hasAttribute, hasPermission, hasRelationship, hasRole, permission } from "@qadi/core";
import type { DecisionEntry } from "../src/HydrationEngine.ts";
import { planDehydration, planHydration } from "../src/HydrationEngine.ts";
import {
  alice,
  entriesOf,
  envelope,
  good,
  malformed,
  nested,
  OVER,
  planRecord,
  recordingLookup,
  serverAllow,
  tooDeep,
  undecodable,
} from "./support/hydrationPlan.ts";
import type { DehydrationRecord, HydrationRecord } from "./support/hydrationPlan.ts";
// ---- adapter ----
const dehydrate = (entries: ReadonlyArray<DecisionEntry>, includeTrace: boolean): DehydrationRecord =>
  planRecord.dehydration(planDehydration(entries, includeTrace), entries);

const hydrate = (payload: unknown): HydrationRecord => {
  const { seen, lookup } = recordingLookup();
  return planRecord.hydration(planHydration(lookup, payload, alice), entriesOf(payload), seen);
};

/** An entry whose disclosed trace is rooted at `HasPermission` on a `HasRole` policy, as JSON. */
const disagreeing: unknown = JSON.parse(
  JSON.stringify(
    planDehydration([{ policy: hasRole("admin"), decision: serverAllow("u1", "e-disagree") }], true)
      .payload.entries[0],
  ),
);
// ---- end adapter ----

const read = hasPermission(permission("doc", "read"));
const own1: DecisionEntry = { policy: read, decision: serverAllow("u1", "e1") };
const own2: DecisionEntry = { policy: read, decision: serverAllow("u1", "e2") };
const foreign1: DecisionEntry = { policy: read, decision: serverAllow("u2", "e3") };

// Three policies the public constructors accept and the policy schema does not.
const unencodables = [
  ["a non-finite lower bound", hasAttribute("age", gte(Number.NEGATIVE_INFINITY))],
  ["a not-a-number bound", hasAttribute("age", gte(Number.NaN))],
  ["a fractional relationship depth", hasRelationship("owner", { depth: 1.5 })],
] as const;
const unenc1: DecisionEntry = { policy: unencodables[1][1], decision: serverAllow("u1", "e4") };
const foreignUnenc: DecisionEntry = {
  policy: unencodables[1][1],
  decision: serverAllow("u2", "e5"),
};

interface DehydrateRow {
  readonly title: string;
  readonly entries: ReadonlyArray<DecisionEntry>;
  readonly includeTrace: boolean;
  readonly expected: DehydrationRecord;
}

const leaveOutBoth: DehydrateRow = {
  title: "ForeignSubject is listed before UnencodablePolicy when the foreign entry comes last",
  entries: [own1, unenc1, foreign1],
  includeTrace: false,
  expected: {
    version: 2,
    subjectId: "u1",
    written: [{ from: 0, disclosure: "Withheld" }],
    events: [
      { _tag: "LeftOut", reason: "ForeignSubject", entries: [2] },
      { _tag: "LeftOut", reason: "UnencodablePolicy", entries: [1] },
      { _tag: "Dehydrated", count: 1 },
    ],
  },
};
const leaveOutUnencodable: DehydrateRow = {
  title: "an entry whose policy does not encode is one UnencodablePolicy event",
  entries: [own1, unenc1],
  includeTrace: false,
  expected: {
    version: 2,
    subjectId: "u1",
    written: [{ from: 0, disclosure: "Withheld" }],
    events: [
      { _tag: "LeftOut", reason: "UnencodablePolicy", entries: [1] },
      { _tag: "Dehydrated", count: 1 },
    ],
  },
};

const dehydrateRows: ReadonlyArray<DehydrateRow> = [
  {
    title: "no entries is an empty payload naming no subject and one Dehydrated event of zero",
    entries: [],
    includeTrace: false,
    expected: {
      version: 2,
      subjectId: undefined,
      written: [],
      events: [{ _tag: "Dehydrated", count: 0 }],
    },
  },
  {
    title: "entries of one subject that all encode are all written under one Dehydrated event",
    entries: [own1, own2],
    includeTrace: false,
    expected: {
      version: 2,
      subjectId: "u1",
      written: [
        { from: 0, disclosure: "Withheld" },
        { from: 1, disclosure: "Withheld" },
      ],
      events: [{ _tag: "Dehydrated", count: 2 }],
    },
  },
  {
    title: "an entry for another subject is one ForeignSubject event",
    entries: [own1, foreign1],
    includeTrace: false,
    expected: {
      version: 2,
      subjectId: "u1",
      written: [{ from: 0, disclosure: "Withheld" }],
      events: [
        { _tag: "LeftOut", reason: "ForeignSubject", entries: [1] },
        { _tag: "Dehydrated", count: 1 },
      ],
    },
  },
  ...unencodables.map(
    ([name, policy]): DehydrateRow => ({
      title: `${name} is one UnencodablePolicy event beside a written entry`,
      entries: [own1, { policy, decision: serverAllow("u1", "e9") }],
      includeTrace: false,
      expected: {
        version: 2,
        subjectId: "u1",
        written: [{ from: 0, disclosure: "Withheld" }],
        events: [
          { _tag: "LeftOut", reason: "UnencodablePolicy", entries: [1] },
          { _tag: "Dehydrated", count: 1 },
        ],
      },
    }),
  ),
  leaveOutUnencodable,
  leaveOutBoth,
  {
    title: "ForeignSubject is listed before UnencodablePolicy when the foreign entry comes first",
    entries: [own1, foreign1, unenc1],
    includeTrace: false,
    expected: {
      version: 2,
      subjectId: "u1",
      written: [{ from: 0, disclosure: "Withheld" }],
      events: [
        { _tag: "LeftOut", reason: "ForeignSubject", entries: [1] },
        { _tag: "LeftOut", reason: "UnencodablePolicy", entries: [2] },
        { _tag: "Dehydrated", count: 1 },
      ],
    },
  },
  {
    title: "an entry both foreign and unencodable is ForeignSubject only",
    entries: [own1, foreignUnenc],
    includeTrace: false,
    expected: {
      version: 2,
      subjectId: "u1",
      written: [{ from: 0, disclosure: "Withheld" }],
      events: [
        { _tag: "LeftOut", reason: "ForeignSubject", entries: [1] },
        { _tag: "Dehydrated", count: 1 },
      ],
    },
  },
  {
    title: "an unencodable first entry still names the subject",
    entries: [unenc1, foreign1, own1],
    includeTrace: false,
    expected: {
      version: 2,
      subjectId: "u1",
      written: [{ from: 2, disclosure: "Withheld" }],
      events: [
        { _tag: "LeftOut", reason: "ForeignSubject", entries: [1] },
        { _tag: "LeftOut", reason: "UnencodablePolicy", entries: [0] },
        { _tag: "Dehydrated", count: 1 },
      ],
    },
  },
  {
    title: "a single foreign-looking entry names its own subject and is written",
    entries: [foreign1],
    includeTrace: false,
    expected: {
      version: 2,
      subjectId: "u2",
      written: [{ from: 0, disclosure: "Withheld" }],
      events: [{ _tag: "Dehydrated", count: 1 }],
    },
  },
  {
    title: "includeTrace discloses the trace of every written entry",
    entries: [own1, own2],
    includeTrace: true,
    expected: {
      version: 2,
      subjectId: "u1",
      written: [
        { from: 0, disclosure: "Disclosed" },
        { from: 1, disclosure: "Disclosed" },
      ],
      events: [{ _tag: "Dehydrated", count: 2 }],
    },
  },
  {
    title: "without includeTrace every written entry withholds its trace",
    entries: [own1, own2],
    includeTrace: false,
    expected: {
      version: 2,
      subjectId: "u1",
      written: [
        { from: 0, disclosure: "Withheld" },
        { from: 1, disclosure: "Withheld" },
      ],
      events: [{ _tag: "Dehydrated", count: 2 }],
    },
  },
];

describe("planDehydration returns the payload and each left-out entry once, in declared order", () => {
  for (const row of dehydrateRows) {
    it(row.title, () => assert.deepStrictEqual(dehydrate(row.entries, row.includeTrace), row.expected));
  }
});

interface HydrateRow {
  readonly title: string;
  readonly payload: unknown;
  readonly expected: HydrationRecord;
}

const t1 = tooDeep("t1");
const t2 = tooDeep("t2");
const m1 = malformed("m1");
const m2 = malformed("m2");
const u1 = undecodable("u1");
const g1 = good("g1");
const g2 = good("g2");
const withResource = { ...good("r1"), resource: { id: "d1" } };

const rowH9: HydrateRow = {
  title: "all three entry reasons beside a good entry are three events in the declared order",
  payload: envelope([u1, m1, g1, t1]),
  expected: {
    seeded: [{ from: 2, tag: "SeededAllow", subjectId: "u1", policyTag: "HasRole" }],
    events: [
      { _tag: "EntriesDropped", reason: "EntryTooDeep", entries: [3] },
      { _tag: "EntriesDropped", reason: "MalformedEntry", entries: [1] },
      { _tag: "EntriesDropped", reason: "UndecodablePolicy", entries: [0] },
      { _tag: "Seeded", count: 1 },
    ],
  },
};
const rowH3: HydrateRow = {
  title: "a malformed entry alone is one MalformedEntry event",
  payload: envelope([m1]),
  expected: {
    seeded: [],
    events: [
      { _tag: "EntriesDropped", reason: "MalformedEntry", entries: [0] },
      { _tag: "Seeded", count: 0 },
    ],
  },
};

const entryRows: ReadonlyArray<HydrateRow> = [
  {
    title: "a payload with nothing to drop seeds every entry under one Seeded event",
    payload: envelope([g1, g2]),
    expected: {
      seeded: [
        { from: 0, tag: "SeededAllow", subjectId: "u1", policyTag: "HasRole" },
        { from: 1, tag: "SeededAllow", subjectId: "u1", policyTag: "HasRole" },
      ],
      events: [{ _tag: "Seeded", count: 2 }],
    },
  },
  {
    title: "an entry's resource is handed to the seed lookup with its policy",
    payload: envelope([withResource]),
    expected: {
      seeded: [
        {
          from: 0,
          tag: "SeededAllow",
          subjectId: "u1",
          policyTag: "HasRole",
          resource: { id: "d1" },
        },
      ],
      events: [{ _tag: "Seeded", count: 1 }],
    },
  },
  {
    title: "an entry nested past the bound alone is one EntryTooDeep event",
    payload: envelope([t1]),
    expected: {
      seeded: [],
      events: [
        { _tag: "EntriesDropped", reason: "EntryTooDeep", entries: [0] },
        { _tag: "Seeded", count: 0 },
      ],
    },
  },
  rowH3,
  {
    title: "an undecodable policy alone is one UndecodablePolicy event",
    payload: envelope([u1]),
    expected: {
      seeded: [],
      events: [
        { _tag: "EntriesDropped", reason: "UndecodablePolicy", entries: [0] },
        { _tag: "Seeded", count: 0 },
      ],
    },
  },
  {
    title: "an entry whose trace disagrees with its policy alone is one MalformedEntry event",
    payload: envelope([disagreeing]),
    expected: {
      seeded: [],
      events: [
        { _tag: "EntriesDropped", reason: "MalformedEntry", entries: [0] },
        { _tag: "Seeded", count: 0 },
      ],
    },
  },
  {
    title: "EntryTooDeep precedes UndecodablePolicy when the input lists UndecodablePolicy first",
    payload: envelope([u1, t1]),
    expected: {
      seeded: [],
      events: [
        { _tag: "EntriesDropped", reason: "EntryTooDeep", entries: [1] },
        { _tag: "EntriesDropped", reason: "UndecodablePolicy", entries: [0] },
        { _tag: "Seeded", count: 0 },
      ],
    },
  },
  {
    title: "EntryTooDeep precedes UndecodablePolicy when the input lists EntryTooDeep first",
    payload: envelope([t1, u1]),
    expected: {
      seeded: [],
      events: [
        { _tag: "EntriesDropped", reason: "EntryTooDeep", entries: [0] },
        { _tag: "EntriesDropped", reason: "UndecodablePolicy", entries: [1] },
        { _tag: "Seeded", count: 0 },
      ],
    },
  },
  {
    title: "MalformedEntry precedes UndecodablePolicy when the input lists UndecodablePolicy first",
    payload: envelope([u1, m1]),
    expected: {
      seeded: [],
      events: [
        { _tag: "EntriesDropped", reason: "MalformedEntry", entries: [1] },
        { _tag: "EntriesDropped", reason: "UndecodablePolicy", entries: [0] },
        { _tag: "Seeded", count: 0 },
      ],
    },
  },
  {
    title: "MalformedEntry precedes UndecodablePolicy when the input lists MalformedEntry first",
    payload: envelope([m1, u1]),
    expected: {
      seeded: [],
      events: [
        { _tag: "EntriesDropped", reason: "MalformedEntry", entries: [0] },
        { _tag: "EntriesDropped", reason: "UndecodablePolicy", entries: [1] },
        { _tag: "Seeded", count: 0 },
      ],
    },
  },
  {
    title: "EntryTooDeep precedes MalformedEntry when the input lists MalformedEntry first",
    payload: envelope([m1, t1]),
    expected: {
      seeded: [],
      events: [
        { _tag: "EntriesDropped", reason: "EntryTooDeep", entries: [1] },
        { _tag: "EntriesDropped", reason: "MalformedEntry", entries: [0] },
        { _tag: "Seeded", count: 0 },
      ],
    },
  },
  {
    title: "EntryTooDeep precedes MalformedEntry when the input lists EntryTooDeep first",
    payload: envelope([t1, m1]),
    expected: {
      seeded: [],
      events: [
        { _tag: "EntriesDropped", reason: "EntryTooDeep", entries: [0] },
        { _tag: "EntriesDropped", reason: "MalformedEntry", entries: [1] },
        { _tag: "Seeded", count: 0 },
      ],
    },
  },
  rowH9,
  {
    title: "a malformed and a disagreeing entry share one MalformedEntry event in input order",
    payload: envelope([m1, disagreeing, m2]),
    expected: {
      seeded: [],
      events: [
        { _tag: "EntriesDropped", reason: "MalformedEntry", entries: [0, 1, 2] },
        { _tag: "Seeded", count: 0 },
      ],
    },
  },
  {
    title: "a disagreeing entry before a malformed one keeps input order in their shared event",
    payload: envelope([disagreeing, m1]),
    expected: {
      seeded: [],
      events: [
        { _tag: "EntriesDropped", reason: "MalformedEntry", entries: [0, 1] },
        { _tag: "Seeded", count: 0 },
      ],
    },
  },
  {
    title: "two entries nested past the bound share one EntryTooDeep event",
    payload: envelope([t1, g1, t2]),
    expected: {
      seeded: [{ from: 1, tag: "SeededAllow", subjectId: "u1", policyTag: "HasRole" }],
      events: [
        { _tag: "EntriesDropped", reason: "EntryTooDeep", entries: [0, 2] },
        { _tag: "Seeded", count: 1 },
      ],
    },
  },
];

const payloadRows: ReadonlyArray<HydrateRow> = [
  {
    title: "a value that is not an envelope is one MalformedPayload event with no entries",
    payload: 42,
    expected: {
      seeded: [],
      events: [{ _tag: "PayloadRefused", reason: "MalformedPayload", entries: [] }],
    },
  },
  {
    title: "an envelope whose entries is not an array is one MalformedPayload event with no entries",
    payload: { version: 2, subjectId: "u1", entries: "none" },
    expected: {
      seeded: [],
      events: [{ _tag: "PayloadRefused", reason: "MalformedPayload", entries: [] }],
    },
  },
  {
    title: "an envelope with an excess key is MalformedPayload with the entries it showed",
    payload: { ...envelope([g1]), extra: true },
    expected: {
      seeded: [],
      events: [{ _tag: "PayloadRefused", reason: "MalformedPayload", entries: [0] }],
    },
  },
  {
    title: "version 3 is UnsupportedPayloadVersion with every entry it carried",
    payload: { version: 3, subjectId: "u1", entries: [g1, g2] },
    expected: {
      seeded: [],
      events: [{ _tag: "PayloadRefused", reason: "UnsupportedPayloadVersion", entries: [0, 1] }],
    },
  },
  {
    title: "a payload with no version is UnsupportedPayloadVersion",
    payload: { subjectId: "u1", entries: [g1] },
    expected: {
      seeded: [],
      events: [{ _tag: "PayloadRefused", reason: "UnsupportedPayloadVersion", entries: [0] }],
    },
  },
  {
    title: "a subjectId nested past the bound is PayloadTooDeep",
    payload: { version: 2, subjectId: nested(OVER), entries: [g1] },
    expected: {
      seeded: [],
      events: [{ _tag: "PayloadRefused", reason: "PayloadTooDeep", entries: [0] }],
    },
  },
  {
    title: "another subject is PayloadSubjectMismatch with every entry, malformed ones included",
    payload: { version: 2, subjectId: "u2", entries: [g1, m1] },
    expected: {
      seeded: [],
      events: [{ _tag: "PayloadRefused", reason: "PayloadSubjectMismatch", entries: [0, 1] }],
    },
  },
  {
    title: "another subject with no entries is one PayloadSubjectMismatch event with no entries",
    payload: { version: 2, subjectId: "u2", entries: [] },
    expected: {
      seeded: [],
      events: [{ _tag: "PayloadRefused", reason: "PayloadSubjectMismatch", entries: [] }],
    },
  },
  {
    title: "entries with no subject are PayloadSubjectMismatch",
    payload: { version: 2, entries: [g1] },
    expected: {
      seeded: [],
      events: [{ _tag: "PayloadRefused", reason: "PayloadSubjectMismatch", entries: [0] }],
    },
  },
  {
    title: "an empty payload with no subject has no event at all",
    payload: { version: 2, entries: [] },
    expected: { seeded: [], events: [] },
  },
  {
    title: "an empty payload for this subject is one Seeded event of zero",
    payload: envelope([]),
    expected: { seeded: [], events: [{ _tag: "Seeded", count: 0 }] },
  },
];

describe("planHydration returns each entry drop once, in declared order, and the seeds", () => {
  for (const row of entryRows) {
    it(row.title, () => assert.deepStrictEqual(hydrate(row.payload), row.expected));
  }
});

describe("planHydration refuses a payload whole with exactly one event and no seeds", () => {
  for (const row of payloadRows) {
    it(row.title, () => assert.deepStrictEqual(hydrate(row.payload), row.expected));
  }
});

describe("each plan collects into its own buckets", () => {
  it("a second hydration plan names only its own entries", () => {
    hydrate(rowH9.payload);
    assert.deepStrictEqual(hydrate(rowH3.payload), rowH3.expected);
  });

  it("a second dehydration plan names only what it left out", () => {
    dehydrate(leaveOutBoth.entries, leaveOutBoth.includeTrace);
    assert.deepStrictEqual(
      dehydrate(leaveOutUnencodable.entries, leaveOutUnencodable.includeTrace),
      leaveOutUnencodable.expected,
    );
  });
});
