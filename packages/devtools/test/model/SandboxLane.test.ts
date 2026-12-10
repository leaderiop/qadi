/**
 * The sandbox lane keeps what the sandbox decided, bounded and apart from the host's traffic (ADR-QD-248, BEH-QD-1035,
 * INV-QD-502, T-126-80): after a sandbox session the host timeline, coverage, the replay's and the diff's recorded questions and
 * the drop ledger are what they were before it.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import * as Fiber from "effect/Fiber";
import * as Latch from "effect/Latch";
import { anyOf, evaluate, hasAttribute, hasRole, gte, GatePolicy, gateKeyOf, makeSubject } from "@qadi/core";
import type { Policy } from "@qadi/core";
import { CandidateSubject } from "../../src/model/Candidates.ts";
import { NO_FAULTS, PortFault } from "../../src/model/PortFaults.ts";
import { sandboxLayer } from "../../src/model/Sandbox.ts";
import type { Sandbox } from "../../src/model/Sandbox.ts";
import { Hold } from "../../src/model/SandboxHolds.ts";
import { SANDBOX_LANE_BOUND, SandboxOrigin, makeSandboxLane, sandboxLaneSink } from "../../src/model/SandboxLane.ts";
import { sourceFromRecords } from "../../src/model/Source.ts";
import { fixtures } from "../../src/model/SimulationSource.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { dockModelOf } from "../builtFeeds.ts";
import { decisionRecord, obligationRecord, settleTurns } from "../helpers.ts";
import { entriesOf, recorded } from "../replayFixtures.ts";

const origin = new SandboxOrigin({
  subjectPhrase: "any subject holding role editor",
  faults: NO_FAULTS,
  holds: HashMap.empty(),
  activatedAt: 1,
  operator: "this page",
});

const policy: Policy = anyOf([hasRole("admin"), hasAttribute("dept", gte(1))]);
const doc = { id: "doc-1" };
const asked: SimulationInput = { subject: { id: "alice", roles: ["admin"] }, action: "read", resource: doc };

describe("the lane", () => {
  it("is bounded at its constant, oldest first, and clear empties it once", () => {
    const lane = makeSandboxLane();
    let heard = 0;
    lane.subscribe(() => {
      heard += 1;
    });
    for (let at = 0; at < SANDBOX_LANE_BOUND + 3; at += 1) {
      const [entry] = entriesOf([decisionRecord({ evaluationId: `e${at}`, at })]);
      if (entry === undefined) throw new Error("expected an entry");
      lane.append({ entry, origin });
    }

    const rows = lane.getSnapshot();
    assert.strictEqual(rows.length, SANDBOX_LANE_BOUND);
    assert.strictEqual(rows[0]?.entry.evaluationId, "e3");
    assert.strictEqual(rows[rows.length - 1]?.entry.evaluationId, `e${SANDBOX_LANE_BOUND + 2}`);

    const before = heard;
    lane.clear();
    lane.clear();
    assert.strictEqual(lane.getSnapshot().length, 0);
    assert.strictEqual(heard, before + 1, "clearing an empty lane notified");
  });

  it.effect("keeps the origin each row was decided under after the sandbox changes", () =>
    Effect.gen(function* () {
      const lane = makeSandboxLane();
      const sandbox: Sandbox = {
        subject: CandidateSubject.Typed({ subject: makeSubject({ id: "alice", roles: ["admin"] }) }),
        asYourself: false,
        source: fixtures,
        faults: NO_FAULTS,
        holds: HashMap.empty(),
        activatedAt: 5,
      };
      const run = (next: Sandbox) =>
        evaluate(hasRole("admin"), { resource: doc, action: "read" }).pipe(
          Effect.provide(sandboxLayer(next, { lane, latches: new Map<string, Latch.Latch>(), operator: "a test" })),
        );
      yield* run(sandbox);
      yield* run({ ...sandbox, faults: HashMap.make(["AttributeResolver", PortFault.Fail()] as const), activatedAt: 9 });

      const [first, second] = lane.getSnapshot();
      assert.strictEqual(first?.origin.subjectPhrase, "alice (typed)");
      assert.strictEqual(first?.origin.activatedAt, 5);
      assert.strictEqual(HashMap.size(first?.origin.faults ?? HashMap.empty()), 0);
      assert.strictEqual(second?.origin.activatedAt, 9);
      assert.strictEqual(HashMap.size(second?.origin.faults ?? HashMap.empty()), 1);
      assert.strictEqual(second?.origin.operator, "a test");
    }),
  );
});

describe("the lane's sink", () => {
  it.effect("is named for the lane and puts a decision record in as a decision and an obligation outcome in as an orphan, each under the origin", () =>
    Effect.gen(function* () {
      const lane = makeSandboxLane();
      const sink = sandboxLaneSink(lane, origin);
      const decided = decisionRecord({ evaluationId: "d1", at: 11 }).record;
      const outcome = obligationRecord({ evaluationId: "o1", at: 22 }).record;

      assert.strictEqual(sink.name, "devtools.sandboxLane");
      yield* sink.record(decided);
      yield* sink.record(outcome);

      const [first, second] = lane.getSnapshot();
      assert.strictEqual(first?.entry._tag, "TimelineDecision");
      assert.strictEqual(first?.entry.evaluationId, "d1");
      assert.strictEqual(first?.entry.at, 11);
      assert.strictEqual(first?.entry.environment, "devtools sandbox");
      assert.strictEqual(second?.entry._tag, "TimelineOrphan");
      assert.strictEqual(second?.entry.evaluationId, "o1");
      assert.strictEqual(second?.entry.at, 22);
      assert.strictEqual(second?.entry.environment, "devtools sandbox");
      assert.strictEqual(second?.entry._tag === "TimelineOrphan" ? second.entry.obligations : undefined, outcome);
      assert.strictEqual(first?.origin, origin);
      assert.strictEqual(second?.origin, origin);
    }),
  );
});

describe("a sandbox session leaves the host's traffic as it was", () => {
  it.effect("the timeline, coverage, the replay and diff drafts and the drop ledger are the same after a session with a denial, a fault and a hold", () =>
    Effect.gen(function* () {
      const allowed = yield* recorded(policy, asked, { evaluationId: "ev-1", at: 1_000 });
      const model = yield* dockModelOf({ catalogue: { policies: { docs: policy } }, source: sourceFromRecords([allowed]) });
      yield* settleTurns;
      model.explorer.choose(policy);
      model.explorer.setView("Diff");
      yield* settleTurns;

      const read = () => ({
        timeline: model.timeline.getSnapshot(),
        coverage: model.coverage.getSnapshot(),
        policyDiff: model.policyDiff.getSnapshot(),
        impactReplay: model.impactReplay.getSnapshot(),
        drops: model.drops.getSnapshot(),
        questions: model.questions.getSnapshot(),
      });
      const before = read();
      let heard = 0;
      for (const store of [model.timeline, model.coverage, model.policyDiff, model.impactReplay, model.drops]) {
        store.subscribe(() => {
          heard += 1;
        });
      }

      const heldKey = gateKeyOf(GatePolicy.Body({ policy: hasRole("editor") }), doc);
      assert.isTrue(heldKey._tag === "Some");
      const latches = new Map<string, Latch.Latch>();
      const sandbox: Sandbox = {
        subject: CandidateSubject.Typed({ subject: makeSubject({ id: "bob" }) }),
        asYourself: false,
        source: fixtures,
        faults: HashMap.make(["AttributeResolver", PortFault.Fail()] as const),
        holds: heldKey._tag === "Some" ? HashMap.make([heldKey.value, Hold.Pending()] as const) : HashMap.empty(),
        activatedAt: 0,
      };
      const ask = (p: Policy) =>
        evaluate(p, { resource: doc, action: "read" }).pipe(
          Effect.provide(sandboxLayer(sandbox, { lane: model.sandboxLane, latches })),
          Effect.result,
        );

      const denied = yield* ask(hasRole("admin"));
      const failed = yield* ask(hasAttribute("dept", gte(1)));
      const holding = yield* Effect.forkChild(ask(hasRole("editor")));
      yield* settleTurns;
      latches.forEach((latch) => latch.openUnsafe());
      yield* Fiber.await(holding);
      yield* settleTurns;

      assert.strictEqual(denied._tag, "Success");
      assert.strictEqual(failed._tag, "Failure");
      assert.strictEqual(model.sandboxLane.getSnapshot().length, 3, "the denial, the failure and the released question each reached the lane");
      assert.deepStrictEqual(read(), before);
      assert.strictEqual(read().timeline, before.timeline);
      assert.strictEqual(heard, 0, "a host store heard a sandbox decision");
    }),
  );
});
