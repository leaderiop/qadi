/**
 * The who-can session (ADR-QD-248, BEH-QD-1026, BEH-QD-1028, BEH-QD-1030, INV-QD-498, INV-QD-504, DVEXR-02): the question it
 * borrows from the matrix and the action and resource it adds, the grant it reads before anything, what a withdrawal takes away,
 * what a held answer says was measured under it, the remedies only a second grant allows, and a stopped run's partial rows.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as TestClock from "effect/testing/TestClock";
import { vi } from "vitest";
import { makeSubject } from "@qadi/core";
import { CandidateSubject } from "../../src/model/Candidates.ts";
import type { SubjectDirectory } from "../../src/model/Candidates.ts";
import { makeDockModel } from "../../src/model/DockModel.ts";
import type { DockModel, DockModelInputs } from "../../src/model/DockModel.ts";
import { Grant, grantsOf } from "../../src/model/Grants.ts";
import { candidateKeyOf } from "../../src/model/MatrixSession.ts";
import type { MatrixDraft } from "../../src/model/MatrixSession.ts";
import { WhoCanState } from "../../src/model/WhoCanSession.ts";
import { whoCanText } from "../../src/model/WhoCanText.ts";
import { dockModelOf } from "../builtFeeds.ts";
import { settleTurns } from "../helpers.ts";
import { askEdit, editCatalogue, mayEdit, readerRole, untilMatrix, untilWhoCan } from "../matrixFixtures.ts";
import { onlyWhoCan } from "../onlyWhoCan.ts";

// The remedy reader, counted: both of why-not's remedy functions, delegating to the real ones.
const reader = vi.hoisted(() => ({ planned: 0, verified: 0 }));
vi.mock("../../src/model/WhyNotRun.ts", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../src/model/WhyNotRun.ts")>();
  return {
    ...original,
    planRemedies: (...args: Parameters<typeof original.planRemedies>) => {
      reader.planned += 1;
      return original.planRemedies(...args);
    },
    verifyRemedies: (...args: Parameters<typeof original.verifyRemedies>) =>
      Effect.suspend(() => {
        reader.verified += 1;
        return original.verifyRemedies(...args);
      }),
  };
});

const dora = makeSubject({ id: "dora" });
const both = grantsOf(() => Grant.Granted());
const reading = { catalogue: editCatalogue, grants: onlyWhoCan(Grant.Granted()) };

/** The question of the matrix tests with the no-role subject left out: the editor role and the reader role. */
const askTwo: MatrixDraft = { ...askEdit, off: [candidateKeyOf(CandidateSubject.NoRole())] };
const reader1 = CandidateSubject.Role({ role: readerRole });

const held = (model: DockModel) => {
  const { state } = model.whoCan.getSnapshot();
  if (!WhoCanState.$is("Held")(state)) throw new Error(`expected Held, read ${state._tag}`);
  return state;
};

/** A model whose question is `askTwo` and whose who-can answer is held. */
const heldModel = (inputs: DockModelInputs = reading) =>
  Effect.gen(function* () {
    const model = yield* dockModelOf(inputs);
    model.matrix.setQuestion(askTwo);
    model.whoCan.run();
    yield* untilWhoCan(model, ({ state }) => state._tag === "Held");
    return model;
  });

/** Frames the test completes one at a time: each `nextFrame` waits on its own deferred, and `fire` completes the oldest. */
const controlledFrame = () => {
  const waiting: Array<Deferred.Deferred<void>> = [];
  const nextFrame = Effect.suspend(() => {
    const frame = Deferred.makeUnsafe<void>();
    waiting.push(frame);
    return Deferred.await(frame);
  });
  const fire = Effect.suspend(() => {
    const frame = waiting.shift();
    return frame === undefined ? Effect.void : Deferred.succeed(frame, undefined);
  });
  return { nextFrame, fire };
};

describe("the question it borrows", () => {
  it.effect("WCS1 asks the first action and the first resource until the viewer chooses another the question names", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf(reading);
      const docOne = { id: "doc-1" };
      const docTwo = { id: "doc-2" };
      model.matrix.setQuestion({ ...askTwo, actions: ["edit", "read"], resources: [docOne, docTwo] });
      assert.strictEqual(model.whoCan.getSnapshot().action, "edit");
      assert.strictEqual(model.whoCan.getSnapshot().resource, docOne);

      model.whoCan.chooseAction("read");
      model.whoCan.chooseResource(docTwo);
      assert.strictEqual(model.whoCan.getSnapshot().action, "read");
      assert.strictEqual(model.whoCan.getSnapshot().resource, docTwo);

      // An action the question does not name, and a resource that is a copy and not the question's own, change nothing.
      const snapshot = model.whoCan.getSnapshot();
      model.whoCan.chooseAction("delete");
      model.whoCan.chooseResource({ id: "doc-2" });
      assert.strictEqual(model.whoCan.getSnapshot(), snapshot);

      // The viewer's choice stands only while the question still names it: the first is the default again once it does not.
      model.matrix.setQuestion({ ...askTwo, actions: ["edit"], resources: [docOne] });
      assert.strictEqual(model.whoCan.getSnapshot().action, "edit");
      assert.strictEqual(model.whoCan.getSnapshot().resource, docOne);
    }),
  );

  it.effect("WCS2 a question that lacks a candidate, an action or a resource says what, plans nothing and runs nothing", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ grants: onlyWhoCan(Grant.Granted()), catalogue: { policies: { docsEdit: mayEdit } } });
      assert.deepStrictEqual(model.whoCan.getSnapshot().missing, ["candidate", "action", "resource"]);
      assert.isUndefined(model.whoCan.getSnapshot().plan);
      assert.strictEqual(whoCanText.notReady(model.whoCan.getSnapshot().missing), "Add a candidate, an action and a resource to run who can.");

      model.matrix.setQuestion({ ...askEdit });
      assert.deepStrictEqual(model.whoCan.getSnapshot().missing, ["candidate"]);
      assert.strictEqual(model.whoCan.getSnapshot().plan?._tag, "NotReady");
      const snapshot = model.whoCan.getSnapshot();
      model.whoCan.run();
      yield* settleTurns;
      assert.strictEqual(model.whoCan.getSnapshot(), snapshot);
    }),
  );
});

describe("what a held answer was measured under", () => {
  it.effect("WCS3 a changed question or catalogue marks the answer stale with that reason, and the same question again does not", () =>
    Effect.gen(function* () {
      const model = yield* heldModel();
      assert.deepStrictEqual(held(model).stale, []);
      const summary = whoCanText.summary(held(model).answer);
      assert.strictEqual(summary, "1 of 2 candidates allowed, 1 denied.");

      model.matrix.setQuestion({ ...askTwo, actions: ["edit", "read"], resources: [{ id: "doc-2" }] });
      // The first action is still `edit`, but the resource it is asked of is another.
      assert.deepStrictEqual(held(model).stale, ["question"]);
      assert.strictEqual(whoCanText.summary(held(model).answer), summary);

      model.matrix.setQuestion({ ...askTwo });
      assert.deepStrictEqual(held(model).stale, []);

      model.configure({ ...reading, catalogue: { ...editCatalogue, policies: { ...editCatalogue.policies, other: mayEdit } } });
      assert.deepStrictEqual(held(model).stale, ["catalogue"]);
      assert.strictEqual(
        whoCanText.stale(held(model).stale),
        "The catalogue changed since this ran. Run who can again to read the current answer.",
      );
    }),
  );

  it.effect("WCS4 the answer states what it was measured under, and each list's count is the length of its list", () =>
    Effect.gen(function* () {
      const model = yield* heldModel();
      const { answer } = held(model);
      assert.strictEqual(answer.measured.source._tag, "Fixtures");
      assert.strictEqual(answer.measured.grants.whoCan._tag, "Granted");
      assert.strictEqual(answer.allowed.length + answer.denied.length + answer.failed.length, 2);
      assert.deepStrictEqual(model.bounds.getSnapshot().whoCan, { _tag: "Ring", capacity: 200, occupancy: 2 });
    }),
  );
});

describe("a withdrawn grant", () => {
  it.effect("WCS5 drops the answer and the matrix's directory rows in the same update, before a later listener reads", () =>
    Effect.gen(function* () {
      const directory: SubjectDirectory = { list: () => Effect.succeed([dora]) };
      const inputs = { ...reading, subjects: directory };
      const model = yield* dockModelOf(inputs);
      model.matrix.loadDirectory();
      yield* settleTurns;
      model.matrix.setQuestion(askTwo);
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held");
      model.whoCan.run();
      yield* untilWhoCan(model, ({ state }) => state._tag === "Held");
      assert.isTrue([...held(model).answer.allowed, ...held(model).answer.denied].some((row) => row.candidate._tag === "Directory"));
      assert.strictEqual(model.matrix.getSnapshot().state._tag, "Held");

      // A listener of the grants store, subscribed after both sessions: it reads each as the withdrawal left it.
      const read: Array<[string, string, string]> = [];
      model.grants.subscribe(() => {
        read.push([model.whoCan.getSnapshot().state._tag, model.matrix.getSnapshot().state._tag, model.matrix.getSnapshot().directory._tag]);
      });
      model.configure({ ...inputs, grants: onlyWhoCan(Grant.NotGranted()) });

      assert.deepStrictEqual(read, [["Idle", "Idle", "NotLoaded"]]);
      assert.isFalse(model.whoCan.getSnapshot().offered);
      assert.deepStrictEqual(model.bounds.getSnapshot().whoCan, { _tag: "Ring", capacity: 200, occupancy: 0 });
      assert.strictEqual(whoCanText.clearedAnnounced, "Who-can results were cleared: the who-can permission was withdrawn.");

      // Granting again does not bring the answer back: it was dropped, not hidden.
      model.configure({ ...inputs, grants: onlyWhoCan(Grant.Granted()) });
      assert.strictEqual(model.whoCan.getSnapshot().state._tag, "Idle");
    }),
  );

  it.effect("WCS6 a run in flight when the grant is withdrawn never lands", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      const typed = Array.from({ length: 120 }, (_, index) => makeSubject({ id: `u${String(index)}` }));
      model.configure({ ...reading, catalogue: { policies: { docsEdit: mayEdit } } });
      model.matrix.setQuestion({ ...askEdit, typed });
      model.whoCan.run();
      yield* untilWhoCan(model, ({ state }) => state._tag === "Running" && state.done === 50);

      model.configure({ catalogue: { policies: { docsEdit: mayEdit } }, grants: onlyWhoCan(Grant.NotGranted()) });
      yield* frame.fire;
      yield* settleTurns;
      yield* TestClock.adjust("2 seconds");

      assert.isFalse(model.whoCan.getSnapshot().offered);
      assert.strictEqual(model.whoCan.getSnapshot().state._tag, "Idle");
      assert.deepStrictEqual(model.bounds.getSnapshot().whoCan, { _tag: "Ring", capacity: 200, occupancy: 0 });
    }),
  );
});

describe("a denied row's remedies", () => {
  it.effect("WCS7 are planned and verified through why-not's path under both grants, and the report states what the row can do", () =>
    Effect.gen(function* () {
      reader.planned = 0;
      reader.verified = 0;
      const model = yield* heldModel({ catalogue: editCatalogue, grants: both });
      assert.deepStrictEqual(model.whoCan.getSnapshot().remedies, []);
      const plan = model.whoCan.remedyPlan(reader1);
      assert.isDefined(plan);
      assert.isTrue(plan !== undefined && !("refused" in plan) && plan.runs > 0 && !plan.causesIO);

      model.whoCan.verifyRemedies(reader1);
      yield* untilWhoCan(model, ({ remedies }) => remedies?.[0]?.report !== undefined);
      const report = model.whoCan.getSnapshot().remedies?.[0]?.report;
      assert.strictEqual(report?._tag, "Verified");
      if (report?._tag !== "Verified") throw new Error("expected Verified");
      assert.isTrue(report.remedies.some((remedy) => remedy.result._tag === "VerifiedAllow"));
      assert.strictEqual(reader.verified, 1);
    }),
  );

  it.effect("WCS8 never reach the reader, state a plan or offer a control without the remedies grant", () =>
    Effect.gen(function* () {
      reader.planned = 0;
      reader.verified = 0;
      const model = yield* heldModel({ catalogue: editCatalogue, grants: onlyWhoCan(Grant.Granted()) });
      assert.isUndefined(model.whoCan.getSnapshot().remedies);
      assert.isUndefined(model.whoCan.remedyPlan(reader1));
      model.whoCan.verifyRemedies(reader1);
      yield* settleTurns;
      assert.strictEqual(reader.planned, 0);
      assert.strictEqual(reader.verified, 0);
      assert.isUndefined(model.whoCan.getSnapshot().remedies);
    }),
  );

  it.effect("WCS9 are offered for a denied row only: an allowed row and a candidate that was not asked have none", () =>
    Effect.gen(function* () {
      reader.planned = 0;
      reader.verified = 0;
      const model = yield* heldModel({ catalogue: editCatalogue, grants: both });
      const editor = held(model).answer.allowed[0]?.candidate;
      if (editor === undefined) throw new Error("expected an allowed row");
      assert.isUndefined(model.whoCan.remedyPlan(editor));
      model.whoCan.verifyRemedies(editor);
      model.whoCan.verifyRemedies(CandidateSubject.NoRole());
      yield* settleTurns;
      assert.strictEqual(reader.verified, 0);
    }),
  );

  it.effect("WCS10 are dropped, with the run they came from, when the remedies grant is withdrawn", () =>
    Effect.gen(function* () {
      const model = yield* heldModel({ catalogue: editCatalogue, grants: both });
      model.whoCan.verifyRemedies(reader1);
      yield* untilWhoCan(model, ({ remedies }) => remedies?.[0]?.report !== undefined);

      model.configure({ catalogue: editCatalogue, grants: onlyWhoCan(Grant.Granted()) });
      assert.isUndefined(model.whoCan.getSnapshot().remedies);
      // The answer is the who-can grant's, so it stays.
      assert.strictEqual(held(model).answer.denied.length, 1);

      // A grant given back finds none: the report was dropped, not hidden.
      model.configure({ catalogue: editCatalogue, grants: both });
      assert.deepStrictEqual(model.whoCan.getSnapshot().remedies, []);
    }),
  );
});

describe("a stopped run", () => {
  it.effect("WCS11 holds the rows it finished with the count it was meant to cover, counts them exactly and is never written over by the run it replaced", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      const typed = Array.from({ length: 120 }, (_, index) => makeSubject({ id: `u${String(index)}` }));
      model.configure({ ...reading, catalogue: { policies: { docsEdit: mayEdit } } });
      model.matrix.setQuestion({ ...askEdit, typed });
      model.whoCan.run();
      yield* untilWhoCan(model, ({ state }) => state._tag === "Running" && state.done === 50);

      // One chunk of 50 is done and the next waits for its frame: the bounds report the rows held, not the plan's 120.
      assert.deepStrictEqual(model.whoCan.getSnapshot().state, WhoCanState.Running({ done: 50, total: 120 }));
      assert.deepStrictEqual(model.bounds.getSnapshot().whoCan, { _tag: "Ring", capacity: 200, occupancy: 50 });

      model.whoCan.stop();
      const stopped = held(model);
      assert.deepStrictEqual(stopped.partial, { of: 120 });
      assert.isFalse(stopped.answer.completed);
      assert.strictEqual(stopped.answer.denied.length, 50);
      assert.deepStrictEqual(stopped.answer.limits[0], { _tag: "CandidatesOnly", evaluated: 50, omitted: 0 });
      assert.strictEqual(whoCanText.allowedHeading(stopped.answer, true), "Allowed among 50 candidates (0), partial");
      assert.deepStrictEqual(model.bounds.getSnapshot().whoCan, { _tag: "Ring", capacity: 200, occupancy: 50 });

      // The replaced run's frame arriving later writes nothing.
      const snapshot = model.whoCan.getSnapshot();
      yield* frame.fire;
      yield* settleTurns;
      assert.strictEqual(model.whoCan.getSnapshot(), snapshot);

      // A new run holds a whole answer, and the stopped one cannot overwrite it.
      model.whoCan.run();
      yield* untilWhoCan(model, ({ state }) => state._tag === "Running" && state.done === 50);
      // A frame is awaited a turn after the progress that precedes it, so each is let to arrive before it is completed.
      yield* settleTurns;
      yield* frame.fire;
      yield* untilWhoCan(model, ({ state }) => state._tag === "Running" && state.done === 100);
      yield* settleTurns;
      yield* frame.fire;
      // The last chunk gives its frame too, so a third one ends the run.
      yield* untilWhoCan(model, ({ state }) => state._tag === "Running" && state.done === 120);
      yield* settleTurns;
      yield* frame.fire;
      yield* untilWhoCan(model, ({ state }) => state._tag === "Held");
      const whole = held(model);
      assert.isUndefined(whole.partial);
      assert.isTrue(whole.answer.completed);
      assert.strictEqual(whole.answer.denied.length, 120);
      assert.deepStrictEqual(model.bounds.getSnapshot().whoCan, { _tag: "Ring", capacity: 200, occupancy: 120 });
    }),
  );

  it.effect("WCS12 stopping nothing in flight does nothing", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf(reading);
      const snapshot = model.whoCan.getSnapshot();
      model.whoCan.stop();
      assert.strictEqual(model.whoCan.getSnapshot(), snapshot);
    }),
  );
});
