/**
 * The deterministic clock finishes (ADR-QD-248, BEH-QD-505, BEH-QD-1031).
 *
 * A sealed run under the deterministic clock sleeps on a `TestClock` that no test advances here: the sleep itself has to
 * move it. Every case runs under `it.live` and bounds its wait with a real deadline, so a run that does not end fails
 * instead of hanging.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Clock from "effect/Clock";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as HashMap from "effect/HashMap";
import * as Layer from "effect/Layer";
import * as Schedule from "effect/Schedule";
import {
  allOf,
  AttributeResolver,
  attributeResolverPort,
  attributeResolverRetrying,
  attributeResolverTimingOut,
  gte,
  hasAttribute,
  hasCustom,
  hasNotActed,
  hasRelationship,
  hasSignature,
  makeSubject,
  PORT_NAMES,
  PortReply,
  portsLayer,
  scriptedPort,
} from "@qadi/core";
import type { EvaluationOutcome, Policy, PortName } from "@qadi/core";
import { advancingClockLayer, inVirtualTime } from "../../src/model/AdvancingClock.ts";
import { CandidateSubject } from "../../src/model/Candidates.ts";
import { Grant } from "../../src/model/Grants.ts";
import { accessMatrix } from "../../src/model/Matrix.ts";
import { InjectedFault, PortFault } from "../../src/model/PortFaults.ts";
import type { FaultSet } from "../../src/model/PortFaults.ts";
import { simulate } from "../../src/model/Simulation.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { fixtures, live } from "../../src/model/SimulationSource.ts";
import { whoCan } from "../../src/model/WhoCan.ts";

const SLOW = PortFault.Slow({ by: Duration.minutes(10) });
const TIMEOUT = PortFault.Timeout({ after: Duration.minutes(10) });
const TEN_MINUTES = Duration.toMillis(Duration.minutes(10));

const armed = (...entries: ReadonlyArray<readonly [PortName, PortFault]>): FaultSet =>
  entries.reduce((set, [port, fault]) => HashMap.set(set, port, fault), HashMap.empty<PortName, PortFault>());

const cleared: SimulationInput = { subject: { id: "alice" }, attributes: { clearance: 3 } };
const needsClearance = hasAttribute("clearance", gte(1));

/** A real-time bound on a wait, so a run that never ends is a failure and not a hung suite. */
const ends = <A, E, R>(effect: Effect.Effect<A, E, R>) => effect.pipe(Effect.timeout("2 seconds"));

const decisionOf = (outcome: EvaluationOutcome) =>
  outcome._tag === "Decided" ? outcome.decision : assert.fail(`expected a decision, got ${outcome._tag}`);

describe("an injected delay moves the deterministic clock", () => {
  it.live("Slow on the attribute port decides at once, with the fault's exact virtual duration", () =>
    Effect.gen(function* () {
      const slowed = decisionOf(
        yield* ends(
          simulate(needsClearance, cleared, { clock: "deterministic", faults: armed(["AttributeResolver", SLOW]) }),
        ),
      );
      assert.strictEqual(slowed._tag, "Allow");
      assert.strictEqual(slowed.durationMillis, TEN_MINUTES);
    }),
  );

  it.live("with no fault armed the same run reads virtual time zero", () =>
    Effect.gen(function* () {
      const plain = decisionOf(yield* ends(simulate(needsClearance, cleared, { clock: "deterministic" })));
      assert.strictEqual(plain._tag, "Allow");
      assert.strictEqual(plain.durationMillis, 0);
    }),
  );
});

describe("the clock under two sleeps, and under one with no end", () => {
  it.live("a real wait that ends after a longer jump leaves the clock where the jump put it", () =>
    Effect.gen(function* () {
      const waiting = yield* Effect.forkChild(Effect.sleep("200 millis"), { startImmediately: true });
      yield* inVirtualTime(Effect.sleep(Duration.minutes(10)));
      assert.isUndefined(waiting.pollUnsafe(), "the real wait ended before the jump");
      yield* Fiber.join(waiting);
      assert.strictEqual(yield* Clock.currentTimeMillis, TEN_MINUTES);
    }).pipe(Effect.provide(advancingClockLayer), ends),
  );

  it.live("a marked sleep with no end does not finish and moves no time", () =>
    Effect.gen(function* () {
      const endless = yield* Effect.forkChild(inVirtualTime(Effect.sleep(Duration.infinity)), { startImmediately: true });
      yield* Effect.sleep("20 millis");
      assert.isUndefined(endless.pollUnsafe());
      assert.strictEqual(yield* Clock.currentTimeMillis, 20);
      yield* Fiber.interrupt(endless);
    }).pipe(Effect.provide(advancingClockLayer), ends),
  );
});

const owned: SimulationInput = {
  ...cleared,
  resource: { id: "doc-1" },
  relationships: [{ subjectId: "alice", relation: "owner", resourceId: "doc-1" }],
};
const isOwner = hasRelationship("owner");

/** One policy that consults each port, so a sixth port does not compile until it has a row. */
const CONSULTS: Readonly<Record<PortName, Policy>> = {
  AttributeResolver: needsClearance,
  DecisionHistory: hasNotActed("approved"),
  RelationshipResolver: isOwner,
  CustomPredicate: hasCustom("on-call"),
  SignatureHistory: hasSignature("approved"),
};

const deterministic = (policy: Policy, faults: FaultSet, input: SimulationInput = owned) =>
  ends(simulate(policy, input, { clock: "deterministic", faults }));

/** `CustomPredicateError` has no `cause` field: its `reason` is the cause rendered, so the fault is read from its words. */
const injectedIn = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  (("cause" in error && error.cause instanceof InjectedFault) ||
    ("reason" in error && String(error.reason).startsWith("injected by devtools: CustomPredicate times out")));

describe("every port finishes under the deterministic clock", () => {
  for (const port of PORT_NAMES) {
    it.live(`Slow on ${port} gives the unfaulted verdict after exactly ten virtual minutes`, () =>
      Effect.gen(function* () {
        const plain = decisionOf(yield* deterministic(CONSULTS[port], armed()));
        const slowed = decisionOf(yield* deterministic(CONSULTS[port], armed([port, SLOW])));
        assert.strictEqual(slowed._tag, plain._tag);
        assert.strictEqual(slowed.durationMillis, TEN_MINUTES);
      }),
    );

    it.live(`Timeout on ${port} fails with the port's typed error, its cause an InjectedFault`, () =>
      Effect.gen(function* () {
        const outcome = yield* deterministic(CONSULTS[port], armed([port, TIMEOUT]));
        assert.strictEqual(outcome._tag, "Failed");
        assert.isTrue(outcome._tag === "Failed" && injectedIn(outcome.error));
      }),
    );
  }

  it.live("two delayed ports add their delays", () =>
    Effect.gen(function* () {
      const faults = armed(
        ["AttributeResolver", SLOW],
        ["RelationshipResolver", PortFault.Slow({ by: Duration.minutes(3) })],
      );
      const slowed = decisionOf(yield* deterministic(allOf([needsClearance, isOwner]), faults));
      assert.strictEqual(slowed.durationMillis, Duration.toMillis(Duration.minutes(13)));
    }),
  );
});

const candidates = ["alice", "bob"].map((id) =>
  CandidateSubject.Typed({ subject: makeSubject({ id, attributes: {} }) }),
);
const options = {
  catalogue: {},
  grants: { remedies: Grant.NotGranted(), whoCan: Grant.NotGranted(), whyNot: Grant.NotGranted() },
  clock: "deterministic",
} as const;

describe("the matrix and who-can finish as simulate does", () => {
  for (const fault of [SLOW, TIMEOUT]) {
    const faults = armed(["AttributeResolver", fault]);
    const alone = deterministic(needsClearance, faults, { subject: { id: "alice" } });

    it.live(`accessMatrix under ${fault._tag}`, () =>
      Effect.gen(function* () {
        const expected = yield* alone;
        const result = yield* ends(
          accessMatrix(
            {
              policy: needsClearance,
              candidates,
              actions: ["read", "write"],
              resources: [{ id: "doc-1" }],
              source: fixtures,
              faults,
            },
            options,
          ),
        );
        assert.strictEqual(result.entries.length, 4);
        for (const { cell } of result.entries) {
          if (expected._tag === "Decided") {
            assert.strictEqual(cell._tag, "Deny");
            assert.strictEqual(cell._tag === "Deny" && cell.decision.durationMillis, expected.decision.durationMillis);
          } else {
            assert.isTrue(cell._tag === "Failed" && injectedIn(cell.error));
          }
        }
      }),
    );

    it.live(`whoCan under ${fault._tag}`, () =>
      Effect.gen(function* () {
        const expected = yield* alone;
        const result = yield* ends(
          whoCan(
            { policy: needsClearance, action: "read", resource: { id: "doc-1" }, candidates, source: fixtures, faults },
            options,
          ),
        );
        if (expected._tag === "Decided") {
          assert.deepStrictEqual(
            result.denied.map((row) => row.decision.durationMillis),
            [expected.decision.durationMillis, expected.decision.durationMillis],
          );
        } else {
          assert.strictEqual(result.failed.length, 2);
          assert.isTrue(result.failed.every((row) => row._tag === "Failed" && injectedIn(row.error)));
        }
      }),
    );
  }
});

/** A live run under the deterministic clock, with no fault armed. */
const hostRun = (attributes: Layer.Layer<AttributeResolver>) =>
  ends(
    simulate(needsClearance, cleared, {
      clock: "deterministic",
      source: live(portsLayer({ AttributeResolver: attributes })),
    }),
  );

describe("a host port's own timer waits in real time (T-137-01)", () => {
  it.live("a timing-out wrapper does not time out a healthy port that answers after a real macrotask", () =>
    Effect.gen(function* () {
      const host = Layer.succeed(AttributeResolver, {
        name: "asynchronous",
        resolve: () =>
          Effect.callback<number>((resume) => {
            setTimeout(() => resume(Effect.succeed(3)), 5);
          }),
      });
      const outcome = yield* hostRun(attributeResolverTimingOut("1 second")(host));
      assert.strictEqual(decisionOf(outcome)._tag, "Allow");
    }),
  );

  it.live("a retrying wrapper's real backoff ends, and the second answer is read", () =>
    Effect.gen(function* () {
      let calls = 0;
      const host = scriptedPort(attributeResolverPort, () =>
        ++calls === 1 ? PortReply.fail("once") : PortReply.answer(3),
      ).layer;
      const outcome = yield* hostRun(attributeResolverRetrying(Schedule.spaced("5 millis"))(host));
      assert.strictEqual(decisionOf(outcome)._tag, "Allow");
      assert.strictEqual(calls, 2);
    }),
  );
});
