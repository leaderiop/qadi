/**
 * The why-not session (BEH-QD-972, BEH-QD-973, DVEXP-01, DVEXP-02, ADR-QD-246): the selected denial as one
 * store of the dock model, with the cost of each run said before it, one run at a time, interruptible, and
 * the remedy runner gated by the grant.
 *
 * Every denial is recorded from a real `evaluate`, so calibration compares the simulator with the evaluator.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as TestClock from "effect/testing/TestClock";
import { vi } from "vitest";
import {
  allOf,
  anyOf,
  currentSubjectLayer,
  Decided,
  eq,
  evaluate,
  EvaluationServicesNone,
  hasAttribute,
  hasRole,
  literal,
  makeSubject,
} from "@qadi/core";
import type { AuthSubject, Policy, StoredRecord } from "@qadi/core";
import { makeDockModel } from "../../src/model/DockModel.ts";
import type { DockModel } from "../../src/model/DockModel.ts";
import { entryKey } from "../../src/model/Timeline.ts";
import { WhyNotState } from "../../src/model/WhyNotSession.ts";
import { allow, decisionRecord, failedRecord, obligationRecord, settleTurns } from "../helpers.ts";
import { slow } from "../simulationFixtures.ts";

// The remedy runner, counted: `verifyRemedies` is the one function that runs a remedy.
const remedyRuns = vi.hoisted(() => ({ calls: 0 }));
vi.mock("../../src/model/WhyNotRun.ts", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../src/model/WhyNotRun.ts")>();
  return {
    ...original,
    verifyRemedies: (...args: Parameters<typeof original.verifyRemedies>) => {
      remedyRuns.calls += 1;
      return original.verifyRemedies(...args);
    },
  };
});

const policy: Policy = anyOf([
  hasRole("admin"),
  allOf([hasRole("editor"), hasAttribute("dept", eq(literal("news")))]),
]);

const subject = (dept: string): AuthSubject =>
  makeSubject({ id: "alice", roles: [], permissions: [], attributes: { dept } });

/** The record of one real evaluation of `policy` for alice, who denies: she holds no role. */
const deniedRecord = (evaluationId: string, who: AuthSubject = subject("sports")) =>
  evaluate(policy, {}).pipe(
    Effect.provide(Layer.mergeAll(currentSubjectLayer(who), EvaluationServicesNone)),
    Effect.map((decision) => decisionRecord({ evaluationId, policy, outcome: new Decided({ decision }) })),
  );

/** Accepts `record` into the model's timeline and selects its row. */
const selecting = (model: DockModel, record: StoredRecord): string => {
  model.timeline.accept(record);
  const entry = model.timeline.getSnapshot().entries.find((candidate) => candidate.evaluationId === record.record.evaluationId);
  if (entry === undefined) throw new Error("expected the record's row");
  const key = entryKey(entry);
  model.dock.select(key);
  return key;
};

/** What each notification of the store showed, by tag and progress. */
const watched = (model: DockModel) => {
  const seen: Array<string> = [];
  model.whyNot.subscribe(() => {
    const state = model.whyNot.getSnapshot();
    seen.push(state._tag === "Running" ? `Running ${state.run} ${state.done}/${state.total}` : state._tag);
  });
  return seen;
};

/** Resumes once the store is not `Running`: at once when it is not, else on the notification that ends it. */
const settledWhyNot = (model: DockModel) =>
  Effect.callback<void>((resume) => {
    const idle = () => model.whyNot.getSnapshot()._tag !== "Running";
    if (idle()) {
      resume(Effect.void);
      return;
    }
    const off = model.whyNot.subscribe(() => {
      if (!idle()) return;
      off();
      resume(Effect.void);
    });
    return Effect.sync(off);
  });

const readyOf = (model: DockModel) => {
  const state = model.whyNot.getSnapshot();
  if (state._tag !== "Ready") throw new Error(`expected Ready, read ${state._tag}`);
  return state;
};

describe("the why-not session reads the selected denial and runs evaluate-all through the stated run", () => {
  it.effect("W1 a selected denial is Ready with its two branches and the plan said before the run", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      assert.deepStrictEqual(model.whyNot.getSnapshot(), WhyNotState.NoDenial());

      selecting(model, yield* deniedRecord("ev-denied"));

      const ready = readyOf(model);
      assert.strictEqual(ready.whyNot._tag, "Denied");
      assert.deepStrictEqual(ready.whyNot._tag === "Denied" ? ready.whyNot.branches.length : -1, 2);
      assert.deepStrictEqual(ready.evaluateAll, { runs: 2, causesIO: false });
      assert.isUndefined(ready.remedies);
      assert.isUndefined(ready.evaluated);
      assert.isUndefined(ready.report);
      assert.isUndefined(ready.stopped);
    }));

  it.effect("W2 evaluateAll moves the store to Running with the count at each run, then Ready with the evaluated reading", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      const key = selecting(model, yield* deniedRecord("ev-denied"));
      const seen = watched(model);

      model.whyNot.evaluateAll();
      yield* settledWhyNot(model);

      assert.deepStrictEqual(seen, [
        "Running evaluateAll 0/2",
        "Running evaluateAll 1/2",
        "Running evaluateAll 2/2",
        "Ready",
      ]);
      const ready = readyOf(model);
      assert.strictEqual(ready.entryKey, key);
      if (ready.evaluated?._tag !== "Evaluated") return assert.fail(`expected Evaluated, read ${ready.evaluated?._tag}`);
      assert.deepStrictEqual(
        ready.evaluated.whyNot.branches.map((branch) => branch.evaluatedOnRequest),
        [false, true],
      );
    }));
});

describe("the why-not session is inert off a denial, and a second command cannot start a second run", () => {
  it.effect("W3 an allow, an orphan and a failed record give NoDenial", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      for (const record of [
        decisionRecord({ evaluationId: "ev-allow", outcome: new Decided({ decision: allow({ evaluationId: "ev-allow" }) }) }),
        obligationRecord({ evaluationId: "ev-orphan" }),
        failedRecord({ evaluationId: "ev-failed" }),
      ]) {
        selecting(model, record);
        assert.deepStrictEqual(model.whyNot.getSnapshot(), WhyNotState.NoDenial(), record.record._tag);
      }
      model.whyNot.evaluateAll();
      model.whyNot.verifyRemedies();
      assert.deepStrictEqual(model.whyNot.getSnapshot(), WhyNotState.NoDenial());
    }));

  it.effect("W4 a command during a run starts nothing and the run lands once", () =>
    Effect.gen(function* () {
      const { ports } = slow();
      const model = yield* makeDockModel();
      model.configure({ ports });
      model.simulation.chooseSource("Live");
      selecting(model, yield* deniedRecord("ev-denied"));
      const seen = watched(model);

      model.whyNot.evaluateAll();
      yield* settleTurns;
      model.whyNot.evaluateAll();
      yield* TestClock.adjust("2 seconds");
      yield* settledWhyNot(model);

      assert.strictEqual(seen.filter((state) => state === "Running evaluateAll 0/2").length, 1);
      assert.strictEqual(seen.filter((state) => state === "Ready").length, 1);
    }));
});
