/**
 * Port faults (ADR-QD-248, BEH-QD-1031, INV-QD-500, T-126-73).
 *
 * A fault is a `scriptedPort` double that replaces one port inside the dock's own sealed run. Each case here asks one
 * question twice, once with the fault and once without, and requires the answers to differ, so a test cannot pass
 * because the fault never applied. Every timing is driven by `TestClock.adjust`; nothing sleeps.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as HashMap from "effect/HashMap";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as TestClock from "effect/testing/TestClock";
import {
  attributeResolverPort,
  gte,
  hasAttribute,
  hasRelationship,
  hasRole,
  PortReply,
  portsLayer,
  relationshipResolverPort,
  scriptedPort,
} from "@qadi/core";
import type { EvaluationOutcome, Policy, PortName } from "@qadi/core";
import { CandidateSubject } from "../../src/model/Candidates.ts";
import { Grant } from "../../src/model/Grants.ts";
import { accessMatrix, matrixPlan } from "../../src/model/Matrix.ts";
import { matrixText } from "../../src/model/MatrixText.ts";
import { whoCanText } from "../../src/model/WhoCanText.ts";
import type { MatrixQuestion } from "../../src/model/Matrix.ts";
import { applyFaults, faultApplies, InjectedFault, PortFault, SlowNeedsAnAnswer } from "../../src/model/PortFaults.ts";
import type { FaultSet } from "../../src/model/PortFaults.ts";
import { simulate } from "../../src/model/Simulation.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { fixtures, live, prepareSource, snapshot } from "../../src/model/SimulationSource.ts";
import type { SourceChoice } from "../../src/model/SimulationSource.ts";
import { whoCan, whoCanPlan } from "../../src/model/WhoCan.ts";
import type { WhoCanQuestion } from "../../src/model/WhoCan.ts";
import { makeSubject } from "@qadi/core";
import { CORPUS } from "../agreement/corpus.ts";
import { verdictOf } from "../agreement/runners.ts";

/** The faults a `Live` source can take: every fault but `Slow`. */
type LiveFault = Exclude<PortFault, { readonly _tag: "Slow" }>;

/** A set of faults from its entries, the later entry for a port winning, as arming does. */
const armed = (...entries: ReadonlyArray<readonly [PortName, PortFault]>): FaultSet =>
  entries.reduce((set, [port, fault]) => HashMap.set(set, port, fault), HashMap.empty<PortName, PortFault>());

/** The same, for the faults a `Live` source can take: `Slow` is not accepted by type. */
const armedLive = (...entries: ReadonlyArray<readonly [PortName, LiveFault]>): FaultSet<LiveFault> =>
  entries.reduce((set, [port, fault]) => HashMap.set(set, port, fault), HashMap.empty<PortName, LiveFault>());

const FAIL: LiveFault = PortFault.Fail();
const KILL: LiveFault = PortFault.Kill();
const TIMEOUT: LiveFault = PortFault.Timeout({ after: Duration.seconds(5) });
const SLOW = PortFault.Slow({ by: Duration.seconds(2) });

const cleared: SimulationInput = {
  subject: { id: "alice" },
  attributes: { clearance: 3 },
  resource: { id: "doc-1" },
  relationships: [{ subjectId: "alice", relation: "owner", resourceId: "doc-1" }],
};
const needsClearance = hasAttribute("clearance", gte(1));
const isOwner = hasRelationship("owner");

/** The cause a failed outcome carries, which is an `InjectedFault` when a fault raised it. */
const causeOf = (outcome: EvaluationOutcome): unknown => {
  if (outcome._tag !== "Failed") return assert.fail(`expected a failure, got ${outcome._tag}`);
  return "cause" in outcome.error ? outcome.error.cause : undefined;
};

/** The injected fault a failed outcome was raised by, whether the port failed with it or died with it. */
const injectedIn = (outcome: EvaluationOutcome): InjectedFault | undefined => {
  const cause = causeOf(outcome);
  const inner = Cause.isCause(cause) ? Cause.squash(cause) : cause;
  return inner instanceof InjectedFault ? inner : undefined;
};

const allows = (outcome: EvaluationOutcome): boolean => outcome._tag === "Decided" && outcome.decision._tag === "Allow";

/** A counting live host: each port answers as a healthy store would and logs what it is asked. */
const liveHost = () => {
  const attributes = scriptedPort(attributeResolverPort, () => PortReply.answer(3), "live");
  const relationships = scriptedPort(relationshipResolverPort, () => PortReply.answer("Related"), "live");
  return {
    attributes,
    relationships,
    ports: portsLayer({ AttributeResolver: attributes.layer, RelationshipResolver: relationships.layer }),
  };
};

/** What the capture of one healthy live run holds, as a snapshot source. */
const capturedSnapshot = Effect.gen(function* () {
  const host = liveHost();
  const prepared = prepareSource("Live", { ports: host.ports, capture: undefined });
  if (prepared._tag !== "Ready" || prepared.captured === undefined) return assert.fail("the live source was not ready");
  yield* simulate(needsClearance, cleared, { source: prepared.source });
  yield* simulate(isOwner, cleared, { source: prepared.source });
  return snapshot(yield* prepared.captured);
});

/**
 * Runs `effect` on its own fiber, lets `millis` of test time pass and answers whether it has settled by then.
 *
 * The fiber is returned with the answer so a case can go on to the next instant.
 */
const settlesBy = <A>(effect: Effect.Effect<A>, millis: number) =>
  Effect.gen(function* () {
    const fiber = yield* Effect.forkChild(effect);
    yield* TestClock.adjust(millis);
    return fiber;
  });

describe("faultApplies", () => {
  it("applies every fault under fixtures and a snapshot, and all but Slow under live", () => {
    for (const choice of ["Fixtures", "Snapshot"] as const) {
      for (const fault of [FAIL, KILL, TIMEOUT, SLOW]) assert.isTrue(faultApplies[fault._tag][choice], `${fault._tag} ${choice}`);
    }
    for (const fault of [FAIL, KILL, TIMEOUT]) assert.isTrue(faultApplies[fault._tag].Live, `${fault._tag} Live`);
    assert.isFalse(faultApplies.Slow.Live);
  });

  it("applyFaults refuses Slow under live, naming the first such port in port order, and keeps every other set", () => {
    const set = armed(["SignatureHistory", SLOW], ["AttributeResolver", FAIL], ["RelationshipResolver", SLOW]);
    const refused = applyFaults("Live", set);
    assert.isTrue(Result.isFailure(refused));
    if (Result.isFailure(refused)) {
      assert.isTrue(refused.failure instanceof SlowNeedsAnAnswer);
      assert.strictEqual(refused.failure.port, "RelationshipResolver");
      assert.strictEqual(
        refused.failure.message,
        "Slow replays an answer the dock holds: take a snapshot first, or disarm Slow on RelationshipResolver",
      );
    }
    for (const choice of ["Fixtures", "Snapshot"] as const) {
      const kept = applyFaults(choice, set);
      assert.isTrue(Result.isSuccess(kept) && kept.success === set);
    }
    const liveSafe = armed(["AttributeResolver", FAIL], ["DecisionHistory", TIMEOUT]);
    const kept = applyFaults("Live", liveSafe);
    assert.isTrue(Result.isSuccess(kept) && kept.success === liveSafe);
  });
});

describe("InjectedFault", () => {
  it("is worded as devtools' own and names the port and what it does", () => {
    const words = (fault: PortFault) => new InjectedFault({ port: "AttributeResolver", fault }).message;
    assert.strictEqual(words(FAIL), "injected by devtools: AttributeResolver fails");
    assert.strictEqual(words(KILL), "injected by devtools: AttributeResolver dies");
    assert.strictEqual(words(TIMEOUT), "injected by devtools: AttributeResolver times out after 5 s");
    assert.strictEqual(words(PortFault.Timeout({ after: Duration.millis(500) })), "injected by devtools: AttributeResolver times out after 500 ms");
    assert.strictEqual(words(SLOW), "injected by devtools: AttributeResolver answers 2 s late");
  });
});

/** Asks one question of a source under any fault a `Live` source can take. */
type Ask = (policy: Policy, faults: FaultSet<LiveFault>) => Effect.Effect<EvaluationOutcome>;

/**
 * One source. `setup` builds what the source needs (a snapshot needs a capture) before the case forks, so that a
 * `TestClock.adjust` never races the work of building it.
 */
interface Driver {
  readonly choice: SourceChoice;
  readonly setup: Effect.Effect<Ask>;
}

/** The sources that hold an answer, which are the ones that can take `Slow`. */
const ANSWERED: ReadonlyArray<{ readonly choice: SourceChoice; readonly setup: Effect.Effect<(policy: Policy, faults: FaultSet) => Effect.Effect<EvaluationOutcome>> }> = [
  { choice: "Fixtures", setup: Effect.succeed((policy, faults) => simulate(policy, cleared, { source: fixtures, faults })) },
  {
    choice: "Snapshot",
    setup: capturedSnapshot.pipe(Effect.map((source) => (policy: Policy, faults: FaultSet) => simulate(policy, cleared, { source, faults }))),
  },
];

const DRIVERS: ReadonlyArray<Driver> = [
  ...ANSWERED,
  {
    choice: "Live",
    setup: Effect.sync((): Ask => (policy, faults) => simulate(policy, cleared, { source: live(liveHost().ports), faults })),
  },
];

describe("each fault under each source where it applies differs from the unfaulted answer", () => {
  for (const driver of DRIVERS) {
    describe(driver.choice, () => {
      it.effect("unfaulted, the attribute check allows", () =>
        Effect.gen(function* () {
          const ask = yield* driver.setup;
          assert.isTrue(allows(yield* ask(needsClearance, armedLive())));
        }),
      );

      it.effect("Fail makes the check Failed with an injected cause, and a port left alone is unchanged", () =>
        Effect.gen(function* () {
          const ask = yield* driver.setup;
          const faulted = yield* ask(needsClearance, armedLive(["AttributeResolver", FAIL]));
          assert.strictEqual(faulted._tag, "Failed");
          assert.strictEqual(injectedIn(faulted)?.port, "AttributeResolver");
          assert.deepStrictEqual(injectedIn(faulted)?.fault, FAIL);
          assert.isTrue(allows(yield* ask(isOwner, armedLive(["AttributeResolver", FAIL]))));
        }),
      );

      it.effect("Kill makes the check Failed, and the defect it died with is the injected fault", () =>
        Effect.gen(function* () {
          const ask = yield* driver.setup;
          const faulted = yield* ask(needsClearance, armedLive(["AttributeResolver", KILL]));
          assert.strictEqual(faulted._tag, "Failed");
          assert.deepStrictEqual(injectedIn(faulted)?.fault, KILL);
          assert.isTrue(allows(yield* ask(isOwner, armedLive(["AttributeResolver", KILL]))));
        }),
      );

      it.effect("Timeout does not settle at 4.999 s and fails with the injected fault at 5 s", () =>
        Effect.gen(function* () {
          const ask = yield* driver.setup;
          const fiber = yield* settlesBy(ask(needsClearance, armedLive(["AttributeResolver", TIMEOUT])), 4999);
          assert.isUndefined(fiber.pollUnsafe());
          yield* TestClock.adjust(1);
          const faulted = yield* Fiber.join(fiber);
          assert.strictEqual(faulted._tag, "Failed");
          assert.deepStrictEqual(injectedIn(faulted)?.fault, TIMEOUT);
          // The unfaulted twin settles with no time passing at all.
          const twin = yield* Effect.forkChild(ask(needsClearance, armedLive()));
          yield* Effect.yieldNow;
          assert.isTrue(allows(yield* Fiber.join(twin)));
        }),
      );
    });
  }

  for (const driver of ANSWERED) {
    it.effect(`Slow answers the ${driver.choice}'s own reply only after 2 s, and the answer is the unfaulted one`, () =>
      Effect.gen(function* () {
        const ask = yield* driver.setup;
        const unfaulted = yield* ask(needsClearance, armedLive());
        const fiber = yield* settlesBy(ask(needsClearance, armed(["AttributeResolver", SLOW])), 1999);
        assert.isUndefined(fiber.pollUnsafe());
        yield* TestClock.adjust(1);
        const slowed = yield* Fiber.join(fiber);
        assert.isTrue(allows(slowed));
        assert.deepStrictEqual(verdictOf(slowed), verdictOf(unfaulted));
      }),
    );
  }

  it.effect("Slow over a snapshot's miss is still a miss once it arrives", () =>
    Effect.gen(function* () {
      const strangers: SimulationInput = { subject: { id: "bob" }, attributes: { clearance: 3 } };
      const source = yield* capturedSnapshot;
      const fiber = yield* settlesBy(simulate(needsClearance, strangers, { source, faults: armed(["AttributeResolver", SLOW]) }), 2000);
      const slowed = yield* Fiber.join(fiber);
      const unfaulted = yield* simulate(needsClearance, strangers, { source });
      assert.strictEqual(slowed._tag, "Failed");
      assert.deepStrictEqual(verdictOf(slowed), verdictOf(unfaulted));
      assert.isUndefined(injectedIn(slowed));
    }),
  );
});

describe("under live a faulted port is replaced, and the others are still called", () => {
  for (const fault of [FAIL, KILL]) {
    it.effect(`${fault._tag} on the attribute port: its live double is called zero times, the relationship port's is called`, () =>
      Effect.gen(function* () {
        const host = liveHost();
        const faults = armedLive(["AttributeResolver", fault]);
        const attribute = yield* simulate(needsClearance, cleared, { source: live(host.ports), faults });
        const owner = yield* simulate(isOwner, cleared, { source: live(host.ports), faults });
        assert.strictEqual(attribute._tag, "Failed");
        assert.isTrue(allows(owner));
        assert.strictEqual(host.attributes.calls.length, 0);
        assert.strictEqual(host.relationships.calls.length, 1);
      }),
    );
  }

  it.effect("Timeout on the attribute port never reaches its live double either", () =>
    Effect.gen(function* () {
      const host = liveHost();
      const fiber = yield* settlesBy(
        simulate(needsClearance, cleared, { source: live(host.ports), faults: armedLive(["AttributeResolver", TIMEOUT]) }),
        5000,
      );
      assert.strictEqual((yield* Fiber.join(fiber))._tag, "Failed");
      assert.strictEqual(host.attributes.calls.length, 0);
    }),
  );

  it.effect("with no fault the same live double is called, so zero above is a finding", () =>
    Effect.gen(function* () {
      const host = liveHost();
      yield* simulate(needsClearance, cleared, { source: live(host.ports) });
      assert.strictEqual(host.attributes.calls.length, 1);
    }),
  );
});

describe("a FaultSet holds one fault per port", () => {
  it("arming a second fault on a port replaces the first", () => {
    const set = armed(["AttributeResolver", FAIL], ["AttributeResolver", TIMEOUT], ["DecisionHistory", KILL]);
    assert.strictEqual(HashMap.size(set), 2);
    assert.deepStrictEqual(HashMap.get(set, "AttributeResolver"), Option.some(TIMEOUT));
  });

  it.effect("and a run behaves as the later fault: a Timeout waits, where the Fail it replaced would not", () =>
    Effect.gen(function* () {
      const fiber = yield* settlesBy(
        simulate(needsClearance, cleared, { faults: armed(["AttributeResolver", FAIL], ["AttributeResolver", TIMEOUT]) }),
        100,
      );
      assert.isUndefined(fiber.pollUnsafe());
      yield* TestClock.adjust(4900);
      assert.strictEqual((yield* Fiber.join(fiber))._tag, "Failed");
    }),
  );
});

describe("an empty fault set", () => {
  it.effect("leaves every corpus answer equal to the unfaulted answer", () =>
    Effect.gen(function* () {
      for (const question of CORPUS) {
        const source = question.ports === undefined ? undefined : live(question.ports);
        const plain = yield* simulate(question.policy, question.input, source === undefined ? undefined : { source });
        const empty = yield* simulate(
          question.policy,
          question.input,
          source === undefined ? { faults: HashMap.empty() } : { source, faults: armedLive() },
        );
        assert.deepStrictEqual(verdictOf(empty), verdictOf(plain), question.name);
      }
    }),
  );
});

const candidate = CandidateSubject.Typed({ subject: makeSubject({ id: "alice", attributes: {} }) });

describe("a matrix and who-can under faults", () => {
  const matrixQuestion = (faults: FaultSet, source: MatrixQuestion["source"] = fixtures): MatrixQuestion => ({
    policy: hasRole("editor"),
    candidates: [candidate],
    actions: ["read"],
    resources: [{ id: "doc-1" }],
    source,
    faults,
  });
  const whoCanQuestion = (faults: FaultSet, source: WhoCanQuestion["source"] = fixtures): WhoCanQuestion => ({
    policy: hasRole("editor"),
    action: "read",
    resource: { id: "doc-1" },
    candidates: [candidate],
    source,
    faults,
  });
  const matrixOptions = { catalogue: {}, grants: { remedies: Grant.NotGranted(), whoCan: Grant.NotGranted(), whyNot: Grant.NotGranted() } };

  it.effect("a Fail on the attribute port makes a matrix cell Failed with the injected cause, where the unfaulted run denies", () =>
    Effect.gen(function* () {
      const attributeAsk: MatrixQuestion = { ...matrixQuestion(armed()), policy: needsClearance };
      const plain = yield* accessMatrix(attributeAsk, matrixOptions);
      const faulted = yield* accessMatrix({ ...attributeAsk, faults: armed(["AttributeResolver", FAIL]) }, matrixOptions);
      assert.deepStrictEqual(plain.entries.map((entry) => entry.cell._tag), ["Deny"]);
      assert.deepStrictEqual(faulted.entries.map((entry) => entry.cell._tag), ["Failed"]);
      const cell = faulted.entries[0]?.cell;
      assert.isTrue(cell?._tag === "Failed" && "cause" in Object(cell.error) && Reflect.get(Object(cell.error), "cause") instanceof InjectedFault);
      assert.isFalse(faulted.completed);
    }),
  );

  it.effect("a Fail on the attribute port makes a who-can row Failed, where the unfaulted run denies", () =>
    Effect.gen(function* () {
      const attributeAsk: WhoCanQuestion = { ...whoCanQuestion(armed()), policy: needsClearance };
      const plain = yield* whoCan(attributeAsk, matrixOptions);
      const faulted = yield* whoCan({ ...attributeAsk, faults: armed(["AttributeResolver", FAIL]) }, matrixOptions);
      assert.deepStrictEqual([plain.denied.length, plain.failed.length], [1, 0]);
      assert.deepStrictEqual([faulted.denied.length, faulted.failed.length], [0, 1]);
      assert.isFalse(faulted.completed);
    }),
  );

  it.effect("Slow under live is refused by both plans, and neither runs a thing nor calls a live port", () =>
    Effect.gen(function* () {
      const host = liveHost();
      const slow = armed(["AttributeResolver", SLOW]);
      const matrix = matrixQuestion(slow, live(host.ports));
      const who = whoCanQuestion(slow, live(host.ports));
      for (const plan of [matrixPlan(matrix), whoCanPlan(who)]) {
        assert.strictEqual(plan._tag, "Refused");
        if (plan._tag === "Refused") {
          assert.strictEqual(plan.reason._tag, "SlowNeedsAnAnswer");
          assert.strictEqual(plan.reason._tag === "SlowNeedsAnAnswer" && plan.reason.port, "AttributeResolver");
          assert.include(plan.reason.reason, "take a snapshot first, or disarm Slow on AttributeResolver");
        }
      }
      const ran = yield* accessMatrix(matrix, matrixOptions);
      const asked = yield* whoCan(who, matrixOptions);
      assert.deepStrictEqual([ran.entries.length, ran.completed], [0, false]);
      assert.deepStrictEqual([asked.allowed.length + asked.denied.length + asked.failed.length, asked.completed], [0, false]);
      assert.strictEqual(host.attributes.calls.length + host.relationships.calls.length, 0);
    }),
  );

  it("the same Slow is ready under fixtures, and so is any fault under live but Slow", () => {
    assert.strictEqual(matrixPlan(matrixQuestion(armed(["AttributeResolver", SLOW])))._tag, "Ready");
    assert.strictEqual(whoCanPlan(whoCanQuestion(armed(["AttributeResolver", SLOW])))._tag, "Ready");
    const live2 = live(liveHost().ports);
    assert.strictEqual(matrixPlan(matrixQuestion(armed(["AttributeResolver", TIMEOUT], ["DecisionHistory", KILL]), live2))._tag, "Ready");
  });

  it.effect("under a snapshot, Slow delays a matrix cell without turning a miss into a verdict", () =>
    Effect.gen(function* () {
      const source = yield* capturedSnapshot;
      const stranger = CandidateSubject.Typed({ subject: makeSubject({ id: "bob", attributes: {} }) });
      const question = { ...matrixQuestion(armed(["AttributeResolver", SLOW]), source), policy: needsClearance, candidates: [stranger] };
      const fiber = yield* settlesBy(accessMatrix(question, matrixOptions), 2000);
      const result = yield* Fiber.join(fiber);
      // The capture holds only alice's reads, so bob's request is a miss that the delay does not turn into a verdict.
      assert.deepStrictEqual(result.entries.map((entry) => entry.cell._tag), ["NotCaptured"]);
    }),
  );

  it("a refused plan reads as the sentence the refusal carries, in both texts", () => {
    const plan = whoCanPlan(whoCanQuestion(armed(["DecisionHistory", SLOW]), live(liveHost().ports)));
    assert.strictEqual(plan._tag, "Refused");
    if (plan._tag !== "Refused") return;
    const sentence = "Slow replays an answer the dock holds: take a snapshot first, or disarm Slow on DecisionHistory.";
    assert.strictEqual(whoCanText.refused(plan), sentence);
    assert.strictEqual(matrixText.refused(plan), sentence);
  });
});
