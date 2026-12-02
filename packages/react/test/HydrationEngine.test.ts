import type { DehydrationDropReason, DenyingTrace, Policy } from "@qadi/core";
import {
  CurrentSubject,
  Deny,
  EvaluationServicesNone,
  denyWhen,
  evaluate,
  gte,
  hasAttribute,
  hasPermission,
  hasRelationship,
  hasRole,
  hydrationDehydratedTotal,
  hydrationDroppedTotal,
  hydrationSeededTotal,
  makeSubject,
  makeSubjectId,
  permission,
  rules,
} from "@qadi/core";
import { assert, describe, it } from "@effect/vitest";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type { DecisionEntry, HydrationDrop } from "../src/HydrationEvent.ts";
import { dehydrateDecisions, hydrateDecisions, planHydration } from "../src/HydrationEngine.ts";
import { makeQadiAtoms } from "../src/QadiAtoms.ts";
import { SeededAllow, SeededDeny } from "../src/SeededDecision.ts";
import { serverAllow } from "./support/hydrationPlan.ts";
import { saying } from "./support/saying.ts";

const denyTrace: DenyingTrace = {
  policyTag: "HasRole",
  allowed: false,
  reason: "no",
  children: [],
  obligations: [],
};

// The default registry, which a test cannot scope: every count read is a delta.
const registry = Context.empty();

const serverDeny = (subject: string, evaluationId: string): Deny =>
  new Deny({
    evaluationId,
    subjectId: makeSubjectId(subject),
    durationMillis: 4,
    trace: denyTrace,
  });

describe("dehydrateDecisions and hydrateWith: both directions through the engine (ARCH-51)", () => {
  const read = hasPermission(permission("doc", "read"));
  const own: DecisionEntry = { policy: read, decision: serverAllow("u1", "e1") };
  const ownDeny: DecisionEntry = {
    policy: hasRole("admin"),
    resource: { id: "doc-1" },
    decision: serverDeny("u1", "e2"),
  };
  const foreign: DecisionEntry = { policy: read, decision: serverAllow("u2", "e3") };
  const alice = makeSubject({ id: "u1" });

  const dehydratedCount = () => hydrationDehydratedTotal.valueUnsafe(registry).count;
  const seededCount = () => hydrationSeededTotal.valueUnsafe(registry).count;
  const foreignCount = () =>
    hydrationDroppedTotal.valueUnsafe(registry).occurrences.get("ForeignSubject") ?? 0;

  it("keeps the first subject's entries, counts and reports the rest, and round-trips", () => {
    const reported: Array<HydrationDrop<DecisionEntry, DehydrationDropReason>> = [];
    const foreignBefore = foreignCount();
    const dehydratedBefore = dehydratedCount();

    const payload = dehydrateDecisions([own, ownDeny, foreign], {
      onDropped: (drop) => reported.push(drop),
    });

    assert.strictEqual(foreignCount() - foreignBefore, 1);
    assert.strictEqual(dehydratedCount() - dehydratedBefore, 2);
    assert.strictEqual(reported.length, 1);
    assert.strictEqual(reported[0]?.reason, "ForeignSubject");
    assert.strictEqual(reported[0]?.wholePayload, false);
    assert.strictEqual(reported[0]?.entries.length, 1);
    assert.strictEqual(reported[0]?.entries[0], foreign);
    assert.strictEqual(payload.version, 3);
    assert.strictEqual(payload.subjectId, "u1");
    assert.strictEqual(payload.entries.length, 2);

    const roundTrip = JSON.parse(JSON.stringify(payload));
    const { seeds } = planHydration(roundTrip, alice);
    const [first, second] = seeds;
    assert.isTrue(first?.[1] instanceof SeededAllow);
    assert.isTrue(second?.[1] instanceof SeededDeny);
    assert.strictEqual(first?.[1].evaluationId, "e1");
    assert.strictEqual(second?.[1].evaluationId, "e2");
    assert.strictEqual(first?.[1].disclosure._tag, "Withheld");
    assert.strictEqual(second?.[1].disclosure._tag, "Withheld");
    assert.deepStrictEqual(
      [first?.[0].policy._tag, second?.[0].policy._tag],
      ["HasPermission", "HasRole"],
    );
    assert.strictEqual(first?.[0].resource, undefined);
    assert.deepStrictEqual(second?.[0].resource, { id: "doc-1" });
    assert.isFalse(seeds.some(([, seed]) => seed.evaluationId === "e3"));

    const atoms = makeQadiAtoms(EvaluationServicesNone);
    const drops: Array<unknown> = [];
    const seededBefore = seededCount();
    const pairs = [
      ...hydrateDecisions(atoms, roundTrip, alice, { onDropped: (drop) => drops.push(drop) }),
    ];

    assert.strictEqual(seededCount() - seededBefore, 2);
    assert.strictEqual(drops.length, 0);
    assert.strictEqual(pairs.length, 2);
    assert.deepStrictEqual(
      atoms.asked().map(({ policy, resource }) => ({
        policyTag: policy._tag,
        ...(resource === undefined ? {} : { resource }),
      })),
      [{ policyTag: "HasPermission" }, { policyTag: "HasRole", resource: { id: "doc-1" } }],
    );
  });

  it("discloses only when the engine is told to include the trace", () => {
    const payload = dehydrateDecisions([own], { includeTrace: true });
    const { seeds } = planHydration(JSON.parse(JSON.stringify(payload)), alice);

    assert.strictEqual(seeds.length, 1);
    const seed = seeds[0]?.[1];
    assert.isTrue(seed instanceof SeededAllow);
    if (!(seed instanceof SeededAllow)) return;
    assert.strictEqual(seed.disclosure._tag, "Disclosed");
  });
});

describe("a refused payload is always counted (INV-QD-045, ARCH-60)", () => {
  const mismatchCount = () =>
    hydrationDroppedTotal.valueUnsafe(registry).occurrences.get("PayloadSubjectMismatch") ?? 0;

  it("a payload naming no subject yet carrying entries is refused whole, its entries handed back", () => {
    const own: DecisionEntry = {
      policy: hasPermission(permission("doc", "read")),
      decision: serverAllow("u1", "e1"),
    };
    const { subjectId: _named, ...nameless } = JSON.parse(JSON.stringify(dehydrateDecisions([own])));
    const drops: Array<unknown> = [];
    const before = mismatchCount();
    const pairs = [
      ...hydrateDecisions(makeQadiAtoms(EvaluationServicesNone), nameless, makeSubject({ id: "u1" }), {
        onDropped: (drop) => drops.push(drop),
      }),
    ];
    assert.strictEqual(mismatchCount() - before, 1);
    assert.strictEqual(pairs.length, 0);
    assert.deepStrictEqual(drops, [
      { reason: "PayloadSubjectMismatch", entries: nameless.entries, wholePayload: true },
    ]);
  });
});

describe("dehydrate never throws (INT-03)", () => {
  // Three policies the public constructors accept and the policy schema does not:
  // a non-finite matcher bound and a fractional relationship depth. Each used to
  // throw `SchemaError` out of `dehydrateDecisions` on a server's render path.
  const unencodable: ReadonlyArray<readonly [string, Policy]> = [
    ["gte(-Infinity)", hasAttribute("age", gte(Number.NEGATIVE_INFINITY))],
    ["gte(NaN)", hasAttribute("age", gte(Number.NaN))],
    ["hasRelationship(…, { depth: 1.5 })", hasRelationship("owner", { depth: 1.5 })],
  ];
  const read = hasPermission(permission("doc", "read"));
  const own: DecisionEntry = { policy: read, decision: serverAllow("u1", "e1") };
  const foreign: DecisionEntry = { policy: read, decision: serverAllow("u2", "e3") };

  for (const [name, policy] of unencodable) {
    it(`${name} is left out as UnencodablePolicy and reported once; the rest is written`, () => {
      const expected = dehydrateDecisions([own]).entries;
      const bad: DecisionEntry = { policy, decision: serverAllow("u1", "e9") };
      const drops: Array<HydrationDrop<DecisionEntry, DehydrationDropReason>> = [];
      const payload = dehydrateDecisions([own, bad], { onDropped: (drop) => drops.push(drop) });

      assert.deepStrictEqual(payload.entries, expected);
      assert.strictEqual(payload.subjectId, "u1");
      assert.deepStrictEqual(drops, [{ reason: "UnencodablePolicy", entries: [bad], wholePayload: false }]);
    });
  }

  it("the default names the reason's remedy, never the policy", () => {
    const bad: DecisionEntry = { policy: hasRelationship("owner", { depth: 1.5 }), decision: serverAllow("u1", "e9") };
    const { lines } = saying(() => dehydrateDecisions([own, bad]));
    assert.deepStrictEqual(lines, [
      "[qadi] dehydrateDecisions dropped 1 decision(s): a policy built in code does not satisfy " +
        "the policy schema — a matcher bound that is not finite, or a relationship depth that is " +
        "not an integer — so it cannot cross the network. The entry was left out and the client " +
        "will ask the question itself; fix the policy.",
    ]);
  });

  it("a foreign and an unencodable entry: onDropped is called once per reason", () => {
    const bad: DecisionEntry = { policy: hasAttribute("age", gte(Number.NaN)), decision: serverAllow("u1", "e9") };
    const drops: Array<HydrationDrop<DecisionEntry, DehydrationDropReason>> = [];
    const payload = dehydrateDecisions([own, foreign, bad], { onDropped: (drop) => drops.push(drop) });

    assert.strictEqual(payload.entries.length, 1);
    assert.deepStrictEqual(drops, [
      { reason: "ForeignSubject", entries: [foreign], wholePayload: false },
      { reason: "UnencodablePolicy", entries: [bad], wholePayload: false },
    ]);
  });
});

describe("a disclosed trace keeps the undetermined mark (ADR-QD-214)", () => {
  const alice = makeSubject({ id: "u1" });
  // The deny row's relationship has no resolver under the default ports, so the row cannot be
  // asked and the denial is marked; running it through `evaluate` keeps the case on the real walk.
  const unanswerable = rules([denyWhen(hasRelationship("blocked"))]);
  const resource = { id: "doc-1" };

  const markedDeny = Effect.runPromise(
    evaluate(unanswerable, { resource }).pipe(
      Effect.provideService(CurrentSubject, alice),
      Effect.provide(EvaluationServicesNone),
    ),
  );

  const hydrated = async (includeTrace: boolean) => {
    const decision = await markedDeny;
    const payload = dehydrateDecisions([{ policy: unanswerable, resource, decision }], { includeTrace });
    const text = JSON.stringify(payload);
    const drops: Array<unknown> = [];
    const seeds = planHydration(JSON.parse(text), alice).seeds;
    const pairs = [
      ...hydrateDecisions(makeQadiAtoms(EvaluationServicesNone), JSON.parse(text), alice, {
        onDropped: (drop) => drops.push(drop),
      }),
    ];
    return { decision, payload, text, seeds, pairs, drops };
  };

  it("carries the mark through a payload of version 3 and hydrates it", async () => {
    const { decision, payload, seeds, drops } = await hydrated(true);
    assert.strictEqual(decision._tag, "Deny");
    assert.strictEqual(decision.trace.undetermined, true);
    assert.strictEqual(payload.version, 3);
    assert.deepStrictEqual(drops, []);
    const seed = seeds[0]?.[1];
    assert.isTrue(seed instanceof SeededDeny);
    if (!(seed instanceof SeededDeny) || seed.disclosure._tag !== "Disclosed") return;
    assert.strictEqual(seed.disclosure.trace.undetermined, true);
  });

  it("writes no mark when the trace is withheld", async () => {
    const { text, seeds } = await hydrated(false);
    assert.isFalse(text.includes("undetermined"));
    const seed = seeds[0]?.[1];
    assert.isTrue(seed instanceof SeededDeny);
    if (!(seed instanceof SeededDeny)) return;
    assert.strictEqual(seed.disclosure._tag, "Withheld");
  });

  it("refuses a payload of version 2, 4 or none, whole", async () => {
    const { payload } = await hydrated(true);
    for (const stale of [
      { ...payload, version: 2 },
      { ...payload, version: 4 },
      { ...payload, version: undefined },
    ]) {
      const drops: Array<HydrationDrop<unknown>> = [];
      const pairs = [
        ...hydrateDecisions(makeQadiAtoms(EvaluationServicesNone), JSON.parse(JSON.stringify(stale)), alice, {
          onDropped: (drop) => drops.push(drop),
        }),
      ];
      assert.strictEqual(pairs.length, 0);
      assert.deepStrictEqual(
        drops.map((d) => d.reason),
        ["UnsupportedPayloadVersion"],
      );
    }
  });
});
