/**
 * The sandbox decides a guard's question from fixtures, in a sealed environment, and the decision reaches the lane and nothing
 * else (ADR-QD-248, BEH-QD-1033 to BEH-QD-1035, INV-QD-505, T-126-80).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as HashMap from "effect/HashMap";
import * as Latch from "effect/Latch";
import * as Option from "effect/Option";
import * as TestClock from "effect/testing/TestClock";
import {
  definePolicies,
  evaluate,
  GatePolicy,
  gateKeyOf,
  gte,
  hasAttribute,
  hasRole,
  makeDecisionLog,
  makeSubject,
  permission,
  role,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { CandidateSubject } from "../../src/model/Candidates.ts";
import { InjectedFault, NO_FAULTS, PortFault } from "../../src/model/PortFaults.ts";
import { sandboxLayer, subjectPhraseOf } from "../../src/model/Sandbox.ts";
import { Hold, listHolds } from "../../src/model/SandboxHolds.ts";
import type { Holds } from "../../src/model/SandboxHolds.ts";
import type { Sandbox } from "../../src/model/Sandbox.ts";
import { makeSandboxLane } from "../../src/model/SandboxLane.ts";
import { fixtures } from "../../src/model/SimulationSource.ts";

const editor = role({ name: "editor", permissions: [permission("docs", "edit")] });

const editorSandbox: Sandbox = {
  subject: CandidateSubject.Role({ role: editor }),
  asYourself: false,
  source: fixtures,
  faults: NO_FAULTS,
  holds: HashMap.empty(),
  activatedAt: 1_000,
};

describe("one guard question decided in a sandbox, end to end", () => {
  it.effect("a role subject on fixtures is allowed, the lane holds the decision with its origin and the host's sink holds none", () =>
    Effect.gen(function* () {
      const hostLog = yield* makeDecisionLog({ environment: "Server" });
      const lane = makeSandboxLane();

      const decision = yield* Effect.gen(function* () {
        return yield* evaluate(hasRole("editor"), { resource: { id: "doc-1" }, action: "edit" }).pipe(
          Effect.provide(sandboxLayer(editorSandbox, { lane, latches: new Map() })),
        );
      }).pipe(Effect.provide(hostLog.layer));

      assert.strictEqual(decision._tag, "Allow");
      const rows = lane.getSnapshot();
      assert.strictEqual(rows.length, 1);
      assert.strictEqual(rows[0]?.entry._tag, "TimelineDecision");
      assert.strictEqual(rows[0]?.entry.environment, "devtools sandbox");
      assert.strictEqual(rows[0]?.origin.subjectPhrase, "any subject holding role editor");
      assert.strictEqual(rows[0]?.origin.operator, "this page");
      assert.strictEqual(rows[0]?.origin.activatedAt, 1_000);
      assert.strictEqual((yield* hostLog.snapshot).length, 0);
    }),
  );

  it("a sandbox as yourself says so in its phrase", () => {
    const yourself: Sandbox = { ...editorSandbox, subject: CandidateSubject.Role({ role: editor }), asYourself: true };
    assert.strictEqual(subjectPhraseOf(yourself), "yourself (role:editor)");
  });
});

const editPolicy: Policy = hasRole("editor");
const doc = { id: "doc-1" };
const keyOf = (policy: GatePolicy) => Option.getOrThrow(gateKeyOf(policy, doc));
const bodyKey = keyOf(GatePolicy.Body({ policy: editPolicy }));

const asked = (
  sandbox: Sandbox,
  lane = makeSandboxLane(),
  latches = new Map<string, Latch.Latch>(),
  answered = new Set<string>(),
) => evaluate(editPolicy, { resource: doc, action: "edit" }).pipe(Effect.provide(sandboxLayer(sandbox, { lane, latches, answered })));

const heldWith = (holds: Holds): Sandbox => ({ ...editorSandbox, holds });

describe("holds are latches in the sandbox's cache", () => {
  it.effect("a Pending question does not settle under any clock, and releasing it settles it with the sandbox's verdict", () =>
    Effect.gen(function* () {
      const latches = new Map<string, Latch.Latch>();
      const lane = makeSandboxLane();
      const fiber = yield* Effect.forkChild(asked(heldWith(HashMap.make([bodyKey, Hold.Pending()])), lane, latches));

      yield* TestClock.adjust("1 hour");
      assert.isUndefined(fiber.pollUnsafe(), "a held question settled");
      assert.strictEqual(lane.getSnapshot().length, 0, "a held question left a record");

      latches.get(bodyKey)?.openUnsafe();
      const decision = yield* Fiber.join(fiber);
      assert.strictEqual(decision._tag, "Allow");
      assert.strictEqual(lane.getSnapshot().length, 1);
    }),
  );

  it.effect("a Rechecking question answers its first ask and holds the second until release", () =>
    Effect.gen(function* () {
      const latches = new Map<string, Latch.Latch>();
      const lane = makeSandboxLane();
      // What outlives a rebuilt layer is the caller's: the latches and the record of which held questions were answered.
      const answered = new Set<string>();
      const sandbox = heldWith(HashMap.make([bodyKey, Hold.Rechecking()]));

      const first = yield* asked(sandbox, lane, latches, answered);
      assert.strictEqual(first._tag, "Allow");

      const second = yield* Effect.forkChild(asked(sandbox, lane, latches, answered));
      yield* TestClock.adjust("1 hour");
      assert.isUndefined(second.pollUnsafe(), "the second ask of a Rechecking question settled");

      latches.get(bodyKey)?.openUnsafe();
      assert.strictEqual((yield* Fiber.join(second))._tag, "Allow");
    }),
  );

  it.effect("a hold set on a Ref guard's key holds the question whose policy is that catalogue entry's body", () =>
    Effect.gen(function* () {
      const catalogue = definePolicies({ edit: editPolicy });
      const refKey = keyOf(GatePolicy.Ref({ ref: catalogue.ref("edit") }));
      assert.strictEqual(refKey, bodyKey);

      const latches = new Map<string, Latch.Latch>();
      const fiber = yield* Effect.forkChild(asked(heldWith(HashMap.make([refKey, Hold.Pending()])), makeSandboxLane(), latches));
      yield* TestClock.adjust("1 hour");
      assert.isUndefined(fiber.pollUnsafe());

      latches.get(refKey)?.openUnsafe();
      assert.strictEqual((yield* Fiber.join(fiber))._tag, "Allow");
    }),
  );

  it.effect("a question that is not held is decided at once, whatever else is held", () =>
    Effect.gen(function* () {
      const holds = HashMap.make(["other:key", Hold.Pending()] as const);
      const decision = yield* asked(heldWith(holds));
      assert.strictEqual(decision._tag, "Allow");
    }),
  );

  it("holds are listed in registration order, then any unregistered hold by key", () => {
    const holds: Holds = HashMap.make(["b", Hold.Pending()] as const, ["a", Hold.Rechecking()] as const, ["z", Hold.Pending()] as const, ["m", Hold.Pending()] as const);
    assert.deepStrictEqual(listHolds(holds, ["m", "b", "x", "a", "b"]), ["m", "b", "a", "z"]);
    assert.deepStrictEqual(listHolds(HashMap.empty(), ["m"]), []);
  });
});

describe("faults armed in the sandbox", () => {
  const clearancePolicy: Policy = hasAttribute("clearance", gte(1));
  const cleared = CandidateSubject.Typed({ subject: makeSubject({ id: "alice" }) });
  const withFault = (faults: Sandbox["faults"]): Sandbox => ({ ...editorSandbox, subject: cleared, faults });
  const run = (sandbox: Sandbox) =>
    evaluate(clearancePolicy, { resource: doc, action: "read" }).pipe(
      Effect.provide(sandboxLayer(sandbox, { lane: makeSandboxLane(), latches: new Map() })),
      Effect.result,
    );

  it.effect("a fail on the attribute port makes a guarded attribute check fail with the injected cause, and only in the sandbox", () =>
    Effect.gen(function* () {
      const faulted = yield* run(withFault(HashMap.make(["AttributeResolver", PortFault.Fail()] as const)));
      assert.strictEqual(faulted._tag, "Failure");
      if (faulted._tag === "Failure") {
        assert.strictEqual(faulted.failure._tag, "AttributeResolveError");
        const cause: unknown = faulted.failure.cause;
        assert.isTrue(cause instanceof InjectedFault || (Cause.isCause(cause) && Cause.squash(cause) instanceof InjectedFault));
      }

      // With no fault the same sandbox reads the port and decides (the fixtures hold no clearance, so a denial, not a failure).
      assert.strictEqual((yield* run(withFault(NO_FAULTS)))._tag, "Success");
    }),
  );
});
