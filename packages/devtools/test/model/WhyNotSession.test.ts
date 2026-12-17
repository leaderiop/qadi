/**
 * The why-not session (BEH-QD-974 to BEH-QD-978, DVEXP-01, DVEXP-02, ADR-QD-246): the selected denial as one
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
import { StoreBound } from "../../src/model/ModelBounds.ts";
import { Grant } from "../../src/model/Grants.ts";
import { entryKey } from "../../src/model/Timeline.ts";
import { WHY_NOT_BRANCH_BOUND } from "../../src/model/WhyNot.ts";
import { WhyNotState } from "../../src/model/WhyNotSession.ts";
import { allow, decisionRecord, deny, failedRecord, obligationRecord, settleTurns } from "../helpers.ts";
import { slow } from "../simulationFixtures.ts";
import { onlyRemedies } from "../onlyRemedies.ts";

// The remedy runner, counted: `verifyRemedies` is the one function that runs a remedy.
const remedyRuns = vi.hoisted(() => ({ calls: 0, explode: false }));
vi.mock("../../src/model/WhyNotRun.ts", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../src/model/WhyNotRun.ts")>();
  return {
    ...original,
    verifyRemedies: (...args: Parameters<typeof original.verifyRemedies>) => {
      remedyRuns.calls += 1;
      // An engine that throws as it is built is a defect of the run (`StatedRun`).
      if (remedyRuns.explode) throw new Error("the remedy engine could not be built");
      return original.verifyRemedies(...args);
    },
  };
});

// The recorder a `Live` run wraps its ports in, counted: stating a plan builds none.
const recorders = vi.hoisted(() => ({ made: 0 }));
vi.mock("../../src/model/Capture.ts", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../src/model/Capture.ts")>();
  return {
    ...original,
    capturing: (...args: Parameters<typeof original.capturing>) => {
      recorders.made += 1;
      return original.capturing(...args);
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

describe("a stop, a selection change and a failed run leave no partial answer and no superseded write", () => {
  it.effect("S1 stop during evaluate-all returns to Ready with the run named and the results as they were before it", () =>
    Effect.gen(function* () {
      const { ports, tally } = slow();
      const model = yield* makeDockModel();
      model.configure({ ports });
      selecting(model, yield* deniedRecord("ev-denied"));
      // Both runs are under `Live`: a result is dropped when the source it was measured under changes (INV-QD-488).
      model.simulation.chooseSource("Live");
      model.whyNot.evaluateAll();
      yield* settleTurns;
      yield* TestClock.adjust("10 seconds");
      yield* settledWhyNot(model);
      const before = readyOf(model).evaluated;
      assert.strictEqual(before?._tag, "Evaluated");
      const finished = tally.finished;

      model.whyNot.evaluateAll();
      yield* settleTurns;
      assert.strictEqual(model.whyNot.getSnapshot()._tag, "Running");
      model.whyNot.stop();

      const ready = readyOf(model);
      assert.strictEqual(ready.stopped, "evaluateAll");
      assert.strictEqual(ready.evaluated, before);
      yield* TestClock.adjust("10 seconds");
      assert.deepStrictEqual(
        { finished: tally.finished - finished, interrupted: tally.interrupted },
        { finished: 0, interrupted: 1 },
      );
      assert.strictEqual(readyOf(model).evaluated, before);
    }));

  it.effect("S2 a stop with no run in flight changes nothing", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      selecting(model, yield* deniedRecord("ev-denied"));
      const before = model.whyNot.getSnapshot();
      let heard = 0;
      model.whyNot.subscribe(() => {
        heard += 1;
      });

      model.whyNot.stop();

      assert.strictEqual(model.whyNot.getSnapshot(), before);
      assert.strictEqual(heard, 0);
    }));

  it.effect("S3 a selection change during a run interrupts it, and the new entry starts with no result", () =>
    Effect.gen(function* () {
      const { ports, tally } = slow();
      const model = yield* makeDockModel();
      model.configure({ ports });
      const first = selecting(model, yield* deniedRecord("ev-first"));
      model.whyNot.evaluateAll();
      yield* settledWhyNot(model);
      assert.strictEqual(readyOf(model).evaluated?._tag, "Evaluated");

      model.simulation.chooseSource("Live");
      model.whyNot.evaluateAll();
      yield* settleTurns;
      assert.strictEqual(model.whyNot.getSnapshot()._tag, "Running");
      const second = selecting(model, yield* deniedRecord("ev-second"));

      const ready = readyOf(model);
      assert.strictEqual(ready.entryKey, second);
      assert.deepStrictEqual([ready.evaluated, ready.report, ready.stopped], [undefined, undefined, undefined]);
      yield* TestClock.adjust("2 seconds");
      assert.deepStrictEqual({ finished: tally.finished, interrupted: tally.interrupted }, { finished: 0, interrupted: 1 });
      assert.strictEqual(readyOf(model).evaluated, undefined);

      model.dock.select(first);
      assert.isUndefined(readyOf(model).evaluated);
    }));
});

describe("the run's input is the form's for the row it was replayed from, and a replay's for any other", () => {
  /** A subject who holds the admin role: the form says so, and the record's replay does not. */
  const admin = { subject: { id: "alice", roles: ["admin"] } };

  it.effect("I1 replayed from this entry with its form edited, the run reads the form: the calibration differs from the record", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      const record = yield* deniedRecord("ev-denied");
      selecting(model, record);
      const entry = model.timeline.getSnapshot().entries[0];
      if (entry === undefined) throw new Error("expected the row");
      model.simulation.replay(entry);
      model.simulation.edit(admin);

      model.whyNot.evaluateAll();
      yield* settledWhyNot(model);

      assert.strictEqual(readyOf(model).evaluated?._tag, "NotCalibrated");
    }));

  it.effect("I2 replayed from another entry, the run reads a replay of this one and calibrates", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.timeline.accept(decisionRecord({ evaluationId: "ev-other", outcome: new Decided({ decision: allow({ evaluationId: "ev-other" }) }) }));
      const other = model.timeline.getSnapshot().entries.find((candidate) => candidate.evaluationId === "ev-other");
      if (other === undefined) throw new Error("expected the other row");
      selecting(model, yield* deniedRecord("ev-denied"));
      model.simulation.replay(other);
      model.simulation.edit(admin);

      model.whyNot.evaluateAll();
      yield* settledWhyNot(model);

      assert.strictEqual(readyOf(model).evaluated?._tag, "Evaluated");
    }));
});

describe("a source that cannot be had is a refusal in the state, and no run starts", () => {
  it.effect("R1 a Live source without ports gives evaluateAll the simulator's reason, and the command starts nothing", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      selecting(model, yield* deniedRecord("ev-denied"));
      model.simulation.chooseSource("Live");
      const refusal = model.simulation.getSnapshot().refusal;
      if (refusal === undefined) throw new Error("expected the simulator to refuse Live");
      const seen = watched(model);

      assert.deepStrictEqual(readyOf(model).evaluateAll, { refused: refusal.reason });
      model.whyNot.evaluateAll();

      assert.deepStrictEqual(seen, []);
      assert.strictEqual(model.whyNot.getSnapshot()._tag, "Ready");
    }));

  it.effect("R2 a trace not disclosed below its root is Ready with a refusal for both plans, and no command starts a run", () =>
    Effect.gen(function* () {
      remedyRuns.calls = 0;
      const model = yield* makeDockModel();
      model.configure({ grants: onlyRemedies(Grant.Granted()) });
      selecting(
        model,
        decisionRecord({
          evaluationId: "ev-hydrated",
          policy: anyOf([hasRole("a"), hasRole("b")]),
          outcome: new Decided({
            decision: deny({
              trace: { policyTag: "AnyOf", allowed: false, reason: "no part allowed", children: [], obligations: [] },
            }),
          }),
        }),
      );
      const seen = watched(model);

      const ready = readyOf(model);
      assert.deepStrictEqual(ready.whyNot, { _tag: "Undisclosed" });
      assert.isTrue("refused" in ready.evaluateAll);
      assert.isTrue(ready.remedies !== undefined && "refused" in ready.remedies);
      model.whyNot.evaluateAll();
      model.whyNot.verifyRemedies();

      assert.deepStrictEqual(seen, []);
      assert.strictEqual(remedyRuns.calls, 0);
    }));
});

describe("the remedy runner is reached only while the grant reads Granted", () => {
  it.effect("G1 not granted, remedies are absent, verifyRemedies changes nothing and the runner is never called", () =>
    Effect.gen(function* () {
      remedyRuns.calls = 0;
      const model = yield* makeDockModel();
      selecting(model, yield* deniedRecord("ev-denied"));
      const before = model.whyNot.getSnapshot();
      const seen = watched(model);

      model.whyNot.verifyRemedies();

      assert.isUndefined(readyOf(model).remedies);
      assert.strictEqual(model.whyNot.getSnapshot(), before);
      assert.deepStrictEqual(seen, []);
      assert.strictEqual(remedyRuns.calls, 0);
    }));

  it.effect("G1b a remedies run in flight keeps the evaluate-all plan and its last result beside it", () =>
    Effect.gen(function* () {
      remedyRuns.calls = 0;
      const model = yield* makeDockModel();
      model.configure({ grants: onlyRemedies(Grant.Granted()) });
      selecting(model, yield* deniedRecord("ev-denied"));
      model.whyNot.evaluateAll();
      yield* settledWhyNot(model);
      const evaluated = readyOf(model).evaluated;
      assert.strictEqual(evaluated?._tag, "Evaluated");
      const running: Array<WhyNotState> = [];
      model.whyNot.subscribe(() => {
        const state = model.whyNot.getSnapshot();
        if (state._tag === "Running") running.push(state);
      });

      model.whyNot.verifyRemedies();
      yield* settledWhyNot(model);

      const [first] = running;
      assert.strictEqual(first?._tag === "Running" ? first.run : undefined, "remedies");
      assert.strictEqual(first?._tag === "Running" ? first.evaluated : undefined, evaluated);
      assert.deepStrictEqual(first?._tag === "Running" ? first.evaluateAll : undefined, { runs: 2, causesIO: false });
    }));

  it.effect("G2 granted, the remedies are planned and verifyRemedies ends with a Verified report", () =>
    Effect.gen(function* () {
      remedyRuns.calls = 0;
      const model = yield* makeDockModel();
      model.configure({ grants: onlyRemedies(Grant.Granted()) });
      selecting(model, yield* deniedRecord("ev-denied"));
      const planned = readyOf(model).remedies;
      if (planned === undefined || "refused" in planned) return assert.fail("expected a remedy plan");
      const seen = watched(model);

      model.whyNot.verifyRemedies();
      yield* settledWhyNot(model);

      assert.strictEqual(remedyRuns.calls, 1);
      assert.strictEqual(seen[0], `Running remedies 0/${planned.runs}`);
      assert.strictEqual(seen[seen.length - 2], `Running remedies ${planned.runs}/${planned.runs}`);
      assert.strictEqual(seen[seen.length - 1], "Ready");
      assert.strictEqual(readyOf(model).report?._tag, "Verified");
    }));

  it.effect("G3 a grant withdrawn drops the plan and the report, and a verification in flight is interrupted", () =>
    Effect.gen(function* () {
      const { ports, tally } = slow();
      const model = yield* makeDockModel();
      model.configure({ ports, grants: onlyRemedies(Grant.Granted()) });
      selecting(model, yield* deniedRecord("ev-denied"));
      model.whyNot.verifyRemedies();
      yield* settledWhyNot(model);
      assert.strictEqual(readyOf(model).report?._tag, "Verified");

      model.configure({ ports });
      const ready = readyOf(model);
      assert.deepStrictEqual([ready.remedies, ready.report, ready.stopped], [undefined, undefined, undefined]);

      model.configure({ ports, grants: onlyRemedies(Grant.Granted()) });
      model.simulation.chooseSource("Live");
      model.whyNot.verifyRemedies();
      yield* settleTurns;
      assert.strictEqual(model.whyNot.getSnapshot()._tag, "Running");
      model.configure({ ports });

      const after = readyOf(model);
      assert.deepStrictEqual([after.remedies, after.report, after.stopped], [undefined, undefined, undefined]);
      yield* TestClock.adjust("2 seconds");
      assert.strictEqual(tally.finished, 0);
      assert.strictEqual(readyOf(model).report, undefined);
    }));
});

describe("a selection store that republishes, a withdrawn grant and a run that dies leave the right state", () => {
  /** A model granted remedies over a slow `Live` source, with a denied row selected. */
  const grantedLive = Effect.gen(function* () {
    const { ports, tally } = slow();
    const model = yield* makeDockModel();
    model.configure({ ports, grants: onlyRemedies(Grant.Granted()) });
    selecting(model, yield* deniedRecord("ev-denied"));
    model.simulation.chooseSource("Live");
    return { model, ports, tally };
  });

  it.effect("K1 a tab change and back keeps the granted report and interrupts nothing", () =>
    Effect.gen(function* () {
      const { model, tally } = yield* grantedLive;
      model.whyNot.verifyRemedies();
      yield* settleTurns;
      yield* TestClock.adjust("60 seconds");
      yield* settledWhyNot(model);
      const report = readyOf(model).report;
      assert.strictEqual(report?._tag, "Verified");

      model.dock.setTab("log");
      model.dock.setTab("inspector");

      const ready = readyOf(model);
      assert.strictEqual(ready.report, report);
      assert.isUndefined(ready.stopped);
      assert.strictEqual(tally.interrupted, 0);
    }));

  it.effect("K2 a tab change during a verification keeps it running, and it lands", () =>
    Effect.gen(function* () {
      const { model, tally } = yield* grantedLive;
      model.whyNot.verifyRemedies();
      yield* settleTurns;
      assert.strictEqual(model.whyNot.getSnapshot()._tag, "Running");

      model.dock.setTab("log");
      model.dock.setTab("inspector");

      assert.strictEqual(model.whyNot.getSnapshot()._tag, "Running");
      yield* TestClock.adjust("60 seconds");
      yield* settledWhyNot(model);
      assert.strictEqual(tally.interrupted, 0);
      assert.strictEqual(readyOf(model).report?._tag, "Verified");
    }));

  it.effect("K3 a withdrawn grant drops the report and keeps a stop of the other run", () =>
    Effect.gen(function* () {
      const { model, ports } = yield* grantedLive;
      model.whyNot.verifyRemedies();
      yield* settleTurns;
      yield* TestClock.adjust("60 seconds");
      yield* settledWhyNot(model);
      model.whyNot.evaluateAll();
      yield* settleTurns;
      assert.strictEqual(model.whyNot.getSnapshot()._tag, "Running");
      model.whyNot.stop();
      assert.strictEqual(readyOf(model).stopped, "evaluateAll");
      assert.strictEqual(readyOf(model).report?._tag, "Verified");

      model.configure({ ports });

      const ready = readyOf(model);
      assert.deepStrictEqual([ready.report, ready.remedies, ready.stopped], [undefined, undefined, "evaluateAll"]);
    }));

  it.effect("K3b a withdrawn grant leaves an evaluate-all run in flight running", () =>
    Effect.gen(function* () {
      const { model, ports, tally } = yield* grantedLive;
      model.whyNot.verifyRemedies();
      yield* settleTurns;
      yield* TestClock.adjust("60 seconds");
      yield* settledWhyNot(model);
      model.whyNot.evaluateAll();
      yield* settleTurns;
      assert.strictEqual(model.whyNot.getSnapshot()._tag, "Running");

      model.configure({ ports });

      const state = model.whyNot.getSnapshot();
      assert.deepStrictEqual([state._tag, state._tag === "Running" ? state.run : undefined], ["Running", "evaluateAll"]);
      yield* TestClock.adjust("60 seconds");
      yield* settledWhyNot(model);
      assert.strictEqual(tally.interrupted, 0);
      assert.strictEqual(readyOf(model).evaluated?._tag, "Evaluated");
      assert.isUndefined(readyOf(model).report);
    }));

  it.effect("K4 a stop of the remedies run is cleared with the grant", () =>
    Effect.gen(function* () {
      const { model, ports } = yield* grantedLive;
      model.whyNot.verifyRemedies();
      yield* settleTurns;
      model.whyNot.stop();
      assert.strictEqual(readyOf(model).stopped, "remedies");

      model.configure({ ports });

      assert.isUndefined(readyOf(model).stopped);
    }));

  it.effect("K5 a run whose engine dies returns the state to Ready with that run stopped", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.configure({ grants: onlyRemedies(Grant.Granted()) });
      selecting(model, yield* deniedRecord("ev-denied"));

      remedyRuns.explode = true;
      model.whyNot.verifyRemedies();
      yield* settleTurns;
      remedyRuns.explode = false;

      const ready = readyOf(model);
      assert.deepStrictEqual([ready.stopped, ready.report], ["remedies", undefined]);
    }));
});

describe("stating a plan reads the source without preparing it", () => {
  it.effect("P1 a keystroke in the form builds no recorder, and only a run does", () =>
    Effect.gen(function* () {
      const { ports } = slow();
      const model = yield* makeDockModel();
      model.configure({ ports });
      selecting(model, yield* deniedRecord("ev-denied"));
      const entry = model.timeline.getSnapshot().entries[0];
      if (entry === undefined) throw new Error("expected the row");
      model.simulation.replay(entry);
      model.simulation.chooseSource("Live");
      recorders.made = 0;

      model.simulation.edit({ subject: { id: "alice", roles: ["a"] } });
      model.simulation.edit({ subject: { id: "alice", roles: ["a", "b"] } });

      assert.deepStrictEqual(readyOf(model).evaluateAll, { runs: 2, causesIO: true });
      assert.strictEqual(recorders.made, 0);

      model.whyNot.evaluateAll();
      yield* settleTurns;
      assert.isAbove(recorders.made, 0);
    }));
});

describe("a result is shown only under the input and the source it was measured under (INV-QD-488)", () => {
  /** A subject who holds the admin role: the form says so, and the record's replay does not. */
  const admin = { subject: { id: "alice", roles: ["admin"] } };

  /** A model whose Simulator was replayed from the selected denial, so the form's input is the run's. */
  const replayedModel = (options: { readonly granted: boolean }) =>
    Effect.gen(function* () {
      const { ports, tally } = slow();
      const model = yield* makeDockModel();
      model.configure({ ports, ...(options.granted ? { grants: onlyRemedies(Grant.Granted()) } : {}) });
      selecting(model, yield* deniedRecord("ev-denied"));
      const entry = model.timeline.getSnapshot().entries[0];
      if (entry === undefined) throw new Error("expected the row");
      model.simulation.replay(entry);
      return { model, ports, tally };
    });

  it.effect("M1 editing the form drops the evaluate-all result and the verified remedies measured under the old input", () =>
    Effect.gen(function* () {
      const { model } = yield* replayedModel({ granted: true });
      model.whyNot.evaluateAll();
      yield* settledWhyNot(model);
      model.whyNot.verifyRemedies();
      yield* settledWhyNot(model);
      assert.strictEqual(readyOf(model).evaluated?._tag, "Evaluated");
      assert.strictEqual(readyOf(model).report?._tag, "Verified");

      model.simulation.edit(admin);

      const ready = readyOf(model);
      assert.deepStrictEqual([ready.evaluated, ready.report, ready.stopped], [undefined, undefined, undefined]);
    }));

  it.effect("M2 choosing another source drops the results, and the next run is measured under the new one", () =>
    Effect.gen(function* () {
      const { model } = yield* replayedModel({ granted: false });
      model.whyNot.evaluateAll();
      yield* settledWhyNot(model);
      assert.strictEqual(readyOf(model).evaluated?._tag, "Evaluated");

      model.simulation.chooseSource("Live");

      assert.isUndefined(readyOf(model).evaluated);
      assert.deepStrictEqual(readyOf(model).evaluateAll, { runs: 2, causesIO: true });
    }));

  it.effect("M3 a Simulator change that moves neither the input nor the source keeps the result", () =>
    Effect.gen(function* () {
      const { model } = yield* replayedModel({ granted: false });
      model.whyNot.evaluateAll();
      yield* settledWhyNot(model);
      const before = readyOf(model).evaluated;

      model.simulation.setPairs(true);
      model.simulation.setClock("live");

      assert.strictEqual(readyOf(model).evaluated, before);
    }));

  it.effect("M4 a run in flight is interrupted when the form it started under is edited, and states which run stopped", () =>
    Effect.gen(function* () {
      const { model, tally } = yield* replayedModel({ granted: false });
      model.simulation.chooseSource("Live");
      model.whyNot.evaluateAll();
      yield* settleTurns;
      assert.strictEqual(model.whyNot.getSnapshot()._tag, "Running");

      model.simulation.edit(admin);

      const ready = readyOf(model);
      assert.deepStrictEqual([ready.evaluated, ready.stopped], [undefined, "evaluateAll"]);
      yield* TestClock.adjust("10 seconds");
      assert.strictEqual(tally.finished, 0);
      assert.isUndefined(readyOf(model).evaluated);
    }));
});

describe("the model's bounds state the branches the why-not session lists", () => {
  it.effect("B1 the whyNot row is a ring of the branch bound, holding the branches of the selected denial", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      assert.deepStrictEqual(model.bounds.getSnapshot().whyNot, StoreBound.Ring({ capacity: WHY_NOT_BRANCH_BOUND, occupancy: 0 }));

      selecting(model, yield* deniedRecord("ev-denied"));
      assert.deepStrictEqual(model.bounds.getSnapshot().whyNot, StoreBound.Ring({ capacity: WHY_NOT_BRANCH_BOUND, occupancy: 2 }));

      selecting(model, decisionRecord({ evaluationId: "ev-allow", outcome: new Decided({ decision: allow({ evaluationId: "ev-allow" }) }) }));
      assert.deepStrictEqual(model.bounds.getSnapshot().whyNot, StoreBound.Ring({ capacity: WHY_NOT_BRANCH_BOUND, occupancy: 0 }));
    }));
});
