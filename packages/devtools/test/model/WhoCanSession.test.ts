/**
 * The who-can session (ADR-QD-248, BEH-QD-1026, BEH-QD-1028, BEH-QD-1030, INV-QD-498, INV-QD-504, DVEXR-02): the question it
 * borrows from the matrix and the action and resource it adds, the grant it reads before anything, what a withdrawal takes away,
 * what a held answer says was measured under it, the remedies only a second grant allows, and a stopped run's partial rows.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as TestClock from "effect/testing/TestClock";
import * as Latch from "effect/Latch";
import { afterEach, vi } from "vitest";
import { attributeResolverPort, makeSubject, PortReply, portsLayer, scriptedPort } from "@qadi/core";
import { NO_FAULTS, PortFault } from "../../src/model/PortFaults.ts";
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
import { askEdit, editCatalogue, mayEdit, needsClearance, readerRole, untilMatrix, untilWhoCan } from "../matrixFixtures.ts";
import { onlyWhoCan } from "../onlyWhoCan.ts";

// The remedy reader, counted: both of why-not's remedy functions, delegating to the real ones. A test may hold a verification
// before it reads (`hold`), make it die (`die`), count how many it saw interrupted, and make why-not read a trace as undisclosed.
const reader = vi.hoisted(() => {
  const state: {
    planned: number;
    verified: number;
    interrupted: number;
    environments: Array<string>;
    die: boolean;
    undisclosed: boolean;
    hold: (() => Effect.Effect<void>) | undefined;
  } = { planned: 0, verified: 0, interrupted: 0, environments: [], die: false, undisclosed: false, hold: undefined };
  return state;
});
vi.mock("../../src/model/WhyNotRun.ts", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../src/model/WhyNotRun.ts")>();
  return {
    ...original,
    planRemedies: (...args: Parameters<typeof original.planRemedies>) => {
      reader.planned += 1;
      reader.environments.push(args[0].environment);
      return original.planRemedies(...args);
    },
    verifyRemedies: (...args: Parameters<typeof original.verifyRemedies>) =>
      Effect.suspend(() => {
        reader.verified += 1;
        reader.environments.push(args[0].environment);
        return (reader.hold?.() ?? Effect.void).pipe(
          Effect.andThen(Effect.suspend(() => (reader.die ? Effect.die("the remedy reader died") : original.verifyRemedies(...args)))),
          Effect.onInterrupt(() => Effect.sync(() => void (reader.interrupted += 1))),
        );
      }),
  };
});
vi.mock("../../src/model/WhyNot.ts", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../src/model/WhyNot.ts")>();
  return {
    ...original,
    whyNotOf: (...args: Parameters<typeof original.whyNotOf>) => (reader.undisclosed ? original.WhyNot.Undisclosed() : original.whyNotOf(...args)),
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

afterEach(() => {
  reader.planned = 0;
  reader.verified = 0;
  reader.hold = undefined;
  reader.die = false;
  reader.undisclosed = false;
  reader.interrupted = 0;
  reader.environments.length = 0;
});

/** A verification that waits on the latch before it reads, until the test opens it. */
const holdVerifications = (): Latch.Latch => {
  const latch = Latch.makeUnsafe(false);
  reader.hold = () => latch.await;
  return latch;
};

const noRole = CandidateSubject.NoRole();
/** The editor role, the reader role and no role: the reader and no role are denied `edit`. */
const askThree: MatrixDraft = { ...askEdit };
const heldThree = (inputs: DockModelInputs = { catalogue: editCatalogue, grants: both }) =>
  Effect.gen(function* () {
    const model = yield* dockModelOf(inputs);
    model.matrix.setQuestion(askThree);
    model.whoCan.run();
    yield* untilWhoCan(model, ({ state }) => state._tag === "Held");
    return model;
  });
const remediesDone = (model: DockModel, count: number) =>
  untilWhoCan(model, ({ remedies }) => remedies !== undefined && remedies.length === count && remedies.every((row) => row.report !== undefined));

describe("a run that ends on a defect", () => {
  it.effect("WCS13 is RunFailed with the one word Defect, holds no rows, and stopping it does nothing", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel({ nextFrame: Effect.die("the frame died") });
      const typed = Array.from({ length: 120 }, (_, index) => makeSubject({ id: `u${String(index)}` }));
      model.configure({ ...reading, catalogue: { policies: { docsEdit: mayEdit } } });
      model.matrix.setQuestion({ ...askEdit, typed });
      model.whoCan.run();
      yield* untilWhoCan(model, ({ state }) => state._tag === "RunFailed");

      assert.deepStrictEqual(model.whoCan.getSnapshot().state, WhoCanState.RunFailed({ error: "Defect" }));
      assert.deepStrictEqual(model.bounds.getSnapshot().whoCan, { _tag: "Ring", capacity: 200, occupancy: 0 });
      const snapshot = model.whoCan.getSnapshot();
      model.whoCan.stop();
      assert.strictEqual(model.whoCan.getSnapshot(), snapshot);
    }),
  );
});

describe("a question that is not whole", () => {
  const asked = (draft: Partial<MatrixDraft>, catalogue = editCatalogue) =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue, grants: onlyWhoCan(Grant.Granted()) });
      model.matrix.setQuestion({ ...askEdit, typed: [dora], ...draft });
      model.whoCan.run();
      yield* settleTurns;
      return model;
    });

  it.effect("WCS14 with no policy, no action or no resource has no plan, says which part is missing, and runs nothing", () =>
    Effect.gen(function* () {
      const noPolicy = yield* asked({}, { roles: [] });
      assert.deepStrictEqual(noPolicy.whoCan.getSnapshot().missing, []);
      assert.isUndefined(noPolicy.whoCan.getSnapshot().plan);
      assert.strictEqual(noPolicy.whoCan.getSnapshot().state._tag, "Idle");

      const noAction = yield* asked({ actions: [] });
      assert.deepStrictEqual(noAction.whoCan.getSnapshot().missing, ["action"]);
      assert.isUndefined(noAction.whoCan.getSnapshot().plan);
      assert.strictEqual(noAction.whoCan.getSnapshot().state._tag, "Idle");

      const noResource = yield* asked({ resources: [] });
      assert.deepStrictEqual(noResource.whoCan.getSnapshot().missing, ["resource"]);
      assert.isUndefined(noResource.whoCan.getSnapshot().plan);
      assert.strictEqual(noResource.whoCan.getSnapshot().state._tag, "Idle");

      const whole = yield* asked({});
      assert.deepStrictEqual(whole.whoCan.getSnapshot().missing, []);
      assert.strictEqual(whole.whoCan.getSnapshot().plan?._tag, "Ready");
      assert.strictEqual(whole.whoCan.getSnapshot().state._tag, "Held");
    }),
  );

  it.effect("WCS15 a refused choice is forgotten: an action or resource the question later names is not the viewer's choice", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf(reading);
      const docOne = { id: "doc-1" };
      const later = { id: "doc-2" };
      model.matrix.setQuestion({ ...askTwo, actions: ["edit"], resources: [docOne] });
      model.whoCan.chooseAction("read");
      model.whoCan.chooseResource(later);

      model.matrix.setQuestion({ ...askTwo, actions: ["edit", "read"], resources: [docOne, later] });
      assert.strictEqual(model.whoCan.getSnapshot().action, "edit");
      assert.strictEqual(model.whoCan.getSnapshot().resource, docOne);
    }),
  );

  it.effect("WCS16 an unrelated change of the matrix moves nothing the who-can snapshot holds, so it is the same value and tells no one", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf(reading);
      model.matrix.setQuestion(askTwo);
      const before = model.whoCan.getSnapshot();
      let heard = 0;
      model.whoCan.subscribe(() => {
        heard += 1;
      });

      model.matrix.chooseSource("Fixtures");
      assert.strictEqual(model.whoCan.getSnapshot(), before);
      assert.strictEqual(heard, 0);
    }),
  );
});

describe("what a held answer says besides its rows", () => {
  it.effect("WCS17 states the directory limit the draft and the host's directory give, and counts a failed row among the rows held", () =>
    Effect.gen(function* () {
      const none = yield* heldModel();
      assert.deepStrictEqual(
        held(none).answer.limits.map((limit) => limit._tag),
        ["CandidatesOnly", "DirectoryNotRead"],
      );
      const limit = held(none).answer.limits[1];
      assert.strictEqual(limit?._tag === "DirectoryNotRead" ? limit.why : undefined, "NoDirectory");

      const directory: SubjectDirectory = { list: () => Effect.succeed([dora]) };
      const given = yield* dockModelOf({ ...reading, subjects: directory });
      given.matrix.loadDirectory();
      yield* settleTurns;
      given.matrix.setQuestion(askTwo);
      given.whoCan.run();
      yield* untilWhoCan(given, ({ state }) => state._tag === "Held");
      assert.deepStrictEqual(
        held(given).answer.limits.map((one) => one._tag),
        ["CandidatesOnly"],
      );

      // A candidate whose evaluation failed is a row too: the bounds count every list.
      const failing = yield* dockModelOf({ catalogue: { policies: { clearance: needsClearance } }, grants: onlyWhoCan(Grant.Granted()) });
      failing.faults.arm("AttributeResolver", PortFault.Fail());
      failing.matrix.setQuestion({ ...askEdit, typed: [dora, makeSubject({ id: "eve" })] });
      failing.whoCan.run();
      yield* untilWhoCan(failing, ({ state }) => state._tag === "Held");
      assert.strictEqual(held(failing).answer.failed.length, 2);
      assert.deepStrictEqual(failing.bounds.getSnapshot().whoCan, { _tag: "Ring", capacity: 200, occupancy: 2 });
    }),
  );

  it.effect("WCS18 a stopped run states what it was measured under, and is not stale for the question it was asked", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      const directory: SubjectDirectory = { list: () => Effect.succeed([dora]) };
      const typed = Array.from({ length: 120 }, (_, index) => makeSubject({ id: `u${String(index)}` }));
      model.configure({ ...reading, catalogue: editCatalogue, subjects: directory });
      model.matrix.loadDirectory();
      yield* settleTurns;
      model.matrix.setQuestion({ ...askEdit, typed });
      yield* TestClock.adjust("7 seconds");
      model.whoCan.run();
      yield* untilWhoCan(model, ({ state }) => state._tag === "Running" && state.done === 50);
      model.whoCan.stop();

      const { answer, stale } = held(model);
      assert.deepStrictEqual(stale, []);
      assert.strictEqual(answer.measured.ranAt, 7_000);
      assert.strictEqual(answer.measured.source._tag, "Fixtures");
      assert.strictEqual(answer.measured.grants.whoCan._tag, "Granted");
      assert.strictEqual(answer.measured.faults, NO_FAULTS);
      assert.strictEqual(answer.measured.catalogue, editCatalogue);
      assert.strictEqual(answer.measured.question.action, "edit");
      assert.isTrue(answer.measured.withDirectory);

      // The same stopped run with no directory subject among its candidates says so.
      const plain = yield* makeDockModel({ nextFrame: frame.nextFrame });
      plain.configure({ ...reading, catalogue: editCatalogue });
      plain.matrix.setQuestion({ ...askEdit, typed });
      plain.whoCan.run();
      yield* untilWhoCan(plain, ({ state }) => state._tag === "Running" && state.done === 50);
      plain.whoCan.stop();
      assert.isFalse(held(plain).answer.measured.withDirectory);
    }),
  );

  it.effect("WCS19 a second run asked while one is in flight changes nothing and starts nothing", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      const typed = Array.from({ length: 120 }, (_, index) => makeSubject({ id: `u${String(index)}` }));
      model.configure({ ...reading, catalogue: { policies: { docsEdit: mayEdit } } });
      model.matrix.setQuestion({ ...askEdit, typed });
      model.whoCan.run();
      yield* untilWhoCan(model, ({ state }) => state._tag === "Running" && state.done === 50);

      model.whoCan.run();
      assert.deepStrictEqual(model.whoCan.getSnapshot().state, WhoCanState.Running({ done: 50, total: 120 }));
    }),
  );

  it.effect("WCS20 a question that changes marks the answer stale: one candidate fewer, another candidate, no question, another action, another policy", () =>
    Effect.gen(function* () {
      const other = { ...editCatalogue, policies: { ...editCatalogue.policies, docsRead: needsClearance } };
      const model = yield* heldModel({ catalogue: other, grants: onlyWhoCan(Grant.Granted()) });
      assert.deepStrictEqual(held(model).stale, []);
      const readerKey = candidateKeyOf(reader1);
      const noRoleKey = candidateKeyOf(noRole);

      // One candidate fewer: the held list is a prefix of the first run's.
      model.matrix.setQuestion({ ...askTwo, off: [noRoleKey, readerKey] });
      assert.deepStrictEqual(held(model).stale, ["question"]);

      // The same number of candidates, the first the same and the second another.
      model.matrix.setQuestion({ ...askTwo, off: [readerKey] });
      assert.deepStrictEqual(held(model).stale, ["question"]);

      model.matrix.setQuestion(askTwo);
      assert.deepStrictEqual(held(model).stale, []);

      // No question at all.
      model.matrix.setQuestion({ ...askTwo, actions: [] });
      assert.deepStrictEqual(held(model).stale, ["question"]);

      model.matrix.setQuestion({ ...askTwo, actions: ["edit", "read"] });
      assert.deepStrictEqual(held(model).stale, []);
      model.whoCan.chooseAction("read");
      assert.deepStrictEqual(held(model).stale, ["question"]);
      model.whoCan.chooseAction("edit");
      assert.deepStrictEqual(held(model).stale, []);

      model.matrix.setQuestion({ ...askTwo, policy: "docsRead" });
      assert.deepStrictEqual(held(model).stale, ["question"]);
    }),
  );
});

describe("a typed subject edited after a run", () => {
  it.effect("WCS20b is stale for the question when a typed subject keeps its id and changes its roles", () =>
    Effect.gen(function* () {
      const asked: MatrixDraft = { ...askTwo, typed: [makeSubject({ id: "alice" })] };
      const model = yield* dockModelOf(reading);
      model.matrix.setQuestion(asked);
      model.whoCan.run();
      yield* untilWhoCan(model, ({ state }) => state._tag === "Held");
      assert.deepStrictEqual(held(model).stale, []);

      model.matrix.addSubjectChip(0, "roles", "editor");
      assert.deepStrictEqual(held(model).stale, ["question"]);

      model.matrix.setQuestion(asked);
      assert.deepStrictEqual(held(model).stale, []);
    }),
  );
});

describe("a stopped Live run", () => {
  it.effect("WCS20c is not stale for the source it ran on, as a finished Live run is not", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      const ports = portsLayer({ AttributeResolver: scriptedPort(attributeResolverPort, () => PortReply.answer(5), "host").layer });
      const typed = Array.from({ length: 120 }, (_, index) => makeSubject({ id: `u${String(index)}` }));
      model.configure({ ...reading, catalogue: editCatalogue, ports });
      model.matrix.chooseSource("Live");
      model.matrix.setQuestion({ ...askEdit, typed });
      model.whoCan.run();
      yield* untilWhoCan(model, ({ state }) => state._tag === "Running" && state.done === 50);
      model.whoCan.stop();

      const { answer, stale } = held(model);
      assert.strictEqual(answer.measured.source._tag, "Live");
      assert.deepStrictEqual(stale, []);
    }),
  );
});

describe("the remedies a denied row holds", () => {
  it.effect("WCS21 hold nothing before a run, and offer a plan, a verification and a reading for no row while no answer is held", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: editCatalogue, grants: both });
      model.matrix.setQuestion(askThree);
      assert.deepStrictEqual(model.whoCan.getSnapshot().remedies, []);
      assert.isUndefined(model.whoCan.remedyPlan(reader1));
      assert.isUndefined(model.whoCan.remediesOf(reader1));
      model.whoCan.verifyRemedies(reader1);
      yield* settleTurns;
      assert.strictEqual(reader.verified, 0);
    }),
  );

  it.effect("WCS22 offer nothing while the run is in flight", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      const typed = Array.from({ length: 120 }, (_, index) => makeSubject({ id: `u${String(index)}` }));
      model.configure({ catalogue: editCatalogue, grants: both });
      model.matrix.setQuestion({ ...askEdit, typed });
      model.whoCan.run();
      yield* untilWhoCan(model, ({ state }) => state._tag === "Running" && state.done === 50);

      const [first] = typed;
      if (first === undefined) throw new Error("expected a typed subject");
      const candidate = CandidateSubject.Typed({ subject: first });
      assert.isUndefined(model.whoCan.remedyPlan(candidate));
      assert.isUndefined(model.whoCan.remediesOf(candidate));
      model.whoCan.verifyRemedies(candidate);
      assert.strictEqual(reader.verified, 0);
    }),
  );

  it.effect("WCS23 are read for the row they were verified for only: the plan and the verification are why-not's over a log entry of the dock's own", () =>
    Effect.gen(function* () {
      const model = yield* heldThree();
      assert.strictEqual(model.whoCan.remedyPlan(reader1) !== undefined, true);
      assert.deepStrictEqual(reader.environments, ["devtools who-can"]);
      assert.isUndefined(model.whoCan.remediesOf(reader1));

      model.whoCan.verifyRemedies(reader1);
      assert.deepStrictEqual(model.whoCan.remediesOf(reader1)?.progress, { done: 0, total: 0 });
      yield* remediesDone(model, 1);
      assert.deepStrictEqual(reader.environments, ["devtools who-can", "devtools who-can"]);

      const verified = model.whoCan.remediesOf(reader1);
      assert.strictEqual(verified?.key, candidateKeyOf(reader1));
      assert.isUndefined(verified?.progress);
      assert.strictEqual(verified?.report?._tag, "Verified");
      assert.isUndefined(model.whoCan.remediesOf(noRole));
    }),
  );

  it.effect("WCS24 each verified row keeps its own report, progress is only ever the row being verified, and a row verified again is held once", () =>
    Effect.gen(function* () {
      const model = yield* heldThree();
      const seen: Array<ReadonlyArray<{ readonly key: string; readonly progress: { readonly done: number; readonly total: number } | undefined }>> = [];
      model.whoCan.subscribe(() => {
        seen.push((model.whoCan.getSnapshot().remedies ?? []).map(({ key, progress }) => ({ key, progress })));
      });

      model.whoCan.verifyRemedies(reader1);
      yield* remediesDone(model, 1);
      const firstReport = model.whoCan.remediesOf(reader1)?.report;
      seen.length = 0;

      model.whoCan.verifyRemedies(noRole);
      yield* remediesDone(model, 2);

      // While the second row was verified the first was never given its progress, and the second was.
      const readerKey = candidateKeyOf(reader1);
      const noRoleKey = candidateKeyOf(noRole);
      assert.isTrue(seen.every((rows) => rows.find((row) => row.key === readerKey)?.progress === undefined));
      assert.isTrue(seen.some((rows) => (rows.find((row) => row.key === noRoleKey)?.progress?.total ?? 0) > 0));
      assert.strictEqual(model.whoCan.remediesOf(reader1)?.report, firstReport);
      assert.strictEqual(model.whoCan.remediesOf(noRole)?.key, noRoleKey);
      assert.isDefined(model.whoCan.remediesOf(noRole)?.report);
      assert.isUndefined(model.whoCan.remediesOf(noRole)?.progress);
      assert.isUndefined(model.whoCan.remediesOf(reader1)?.progress);

      model.whoCan.verifyRemedies(reader1);
      yield* remediesDone(model, 2);
      assert.deepStrictEqual(model.whoCan.getSnapshot().remedies?.map((row) => row.key).sort(), [noRoleKey, readerKey].sort());
    }),
  );

  it.effect("WCS25 a verification that dies leaves its row with neither progress nor report", () =>
    Effect.gen(function* () {
      const model = yield* heldThree();
      reader.die = true;
      model.whoCan.verifyRemedies(reader1);
      yield* untilWhoCan(model, ({ remedies }) => remedies?.[0]?.progress === undefined && remedies?.length === 1);
      assert.deepStrictEqual(model.whoCan.getSnapshot().remedies, [{ key: candidateKeyOf(reader1), progress: undefined, report: undefined }]);
    }),
  );

  it.effect("WCS26 a stop takes the verification in flight with nothing held for its row, keeps a finished one, and the late report writes nothing", () =>
    Effect.gen(function* () {
      const model = yield* heldThree();
      model.whoCan.verifyRemedies(reader1);
      yield* remediesDone(model, 1);

      const latch = holdVerifications();
      model.whoCan.verifyRemedies(noRole);
      yield* settleTurns;
      assert.deepStrictEqual(model.whoCan.remediesOf(noRole)?.progress, { done: 0, total: 0 });

      model.whoCan.stop();
      assert.strictEqual(reader.interrupted, 1);
      assert.deepStrictEqual(model.whoCan.getSnapshot().remedies?.map((row) => row.key), [candidateKeyOf(reader1)]);
      assert.isUndefined(model.whoCan.remediesOf(noRole));

      latch.openUnsafe();
      yield* settleTurns;
      assert.deepStrictEqual(model.whoCan.getSnapshot().remedies?.map((row) => row.key), [candidateKeyOf(reader1)]);
      assert.strictEqual(held(model).answer.denied.length, 2);
    }),
  );

  it.effect("WCS27 a stop with only a finished verification held keeps it", () =>
    Effect.gen(function* () {
      const model = yield* heldThree();
      model.whoCan.verifyRemedies(reader1);
      yield* remediesDone(model, 1);
      const snapshot = model.whoCan.getSnapshot();
      model.whoCan.stop();
      assert.strictEqual(model.whoCan.getSnapshot(), snapshot);
      assert.strictEqual(reader.interrupted, 0);
    }),
  );

  it.effect("WCS28 a new run takes the remedies of the rows it replaces, and the verification still in flight", () =>
    Effect.gen(function* () {
      const model = yield* heldThree();
      model.whoCan.verifyRemedies(reader1);
      yield* remediesDone(model, 1);
      const latch = holdVerifications();
      model.whoCan.verifyRemedies(noRole);
      yield* settleTurns;

      model.whoCan.run();
      assert.strictEqual(model.whoCan.getSnapshot().state._tag, "Running");
      assert.deepStrictEqual(model.whoCan.getSnapshot().remedies, []);
      assert.strictEqual(reader.interrupted, 1);
      assert.deepStrictEqual(model.bounds.getSnapshot().whoCan, { _tag: "Ring", capacity: 200, occupancy: 0 });
      latch.openUnsafe();
      yield* untilWhoCan(model, ({ state }) => state._tag === "Held");
      assert.deepStrictEqual(model.whoCan.getSnapshot().remedies, []);
    }),
  );

  it.effect("WCS29 a trace that was not disclosed below its root states why no remedy can be built, and verifies nothing", () =>
    Effect.gen(function* () {
      const model = yield* heldThree();
      reader.undisclosed = true;
      assert.deepStrictEqual(model.whoCan.remedyPlan(reader1), {
        refused: "the trace of this decision was not disclosed below its root, so no branch can be run",
      });
      model.whoCan.verifyRemedies(reader1);
      yield* settleTurns;
      assert.strictEqual(reader.verified, 0);
      assert.deepStrictEqual(model.whoCan.getSnapshot().remedies, []);
    }),
  );
});

describe("a withdrawn grant and the remedies in flight", () => {
  it.effect("WCS30 the remedies grant's withdrawal takes the verification in flight and what was verified, and a grant given back finds none", () =>
    Effect.gen(function* () {
      const model = yield* heldThree();
      model.whoCan.verifyRemedies(reader1);
      yield* remediesDone(model, 1);
      const latch = holdVerifications();
      model.whoCan.verifyRemedies(noRole);
      yield* settleTurns;

      model.configure({ catalogue: editCatalogue, grants: onlyWhoCan(Grant.Granted()) });
      assert.isUndefined(model.whoCan.getSnapshot().remedies);
      assert.strictEqual(reader.interrupted, 1);
      assert.isUndefined(model.whoCan.remediesOf(reader1));

      latch.openUnsafe();
      yield* settleTurns;
      model.configure({ catalogue: editCatalogue, grants: both });
      assert.deepStrictEqual(model.whoCan.getSnapshot().remedies, []);
      assert.isUndefined(model.whoCan.remediesOf(noRole));
    }),
  );

  it.effect("WCS31 the who-can grant's withdrawal takes the run, the verification in flight and the verified rows, and a grant given back finds none", () =>
    Effect.gen(function* () {
      const model = yield* heldThree();
      model.whoCan.verifyRemedies(reader1);
      yield* remediesDone(model, 1);
      const latch = holdVerifications();
      model.whoCan.verifyRemedies(noRole);
      yield* settleTurns;

      model.configure({ catalogue: editCatalogue, grants: grantsOf((capability) => (capability === "remedies" ? Grant.Granted() : Grant.NotGranted())) });
      assert.strictEqual(reader.interrupted, 1);
      latch.openUnsafe();
      yield* settleTurns;

      model.configure({ catalogue: editCatalogue, grants: both });
      assert.strictEqual(model.whoCan.getSnapshot().state._tag, "Idle");
      assert.deepStrictEqual(model.whoCan.getSnapshot().remedies, []);
      assert.isUndefined(model.whoCan.remediesOf(reader1));
      assert.isUndefined(model.whoCan.remediesOf(noRole));
    }),
  );

  it.effect("WCS32 a run in flight when the who-can grant is withdrawn never lands, even after the grant is given back", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      const typed = Array.from({ length: 120 }, (_, index) => makeSubject({ id: `u${String(index)}` }));
      model.configure({ ...reading, catalogue: { policies: { docsEdit: mayEdit } } });
      model.matrix.setQuestion({ ...askEdit, typed });
      model.whoCan.run();
      yield* untilWhoCan(model, ({ state }) => state._tag === "Running" && state.done === 50);

      model.configure({ catalogue: { policies: { docsEdit: mayEdit } }, grants: onlyWhoCan(Grant.NotGranted()) });
      model.configure({ ...reading, catalogue: { policies: { docsEdit: mayEdit } } });
      for (let turn = 0; turn < 4; turn += 1) {
        yield* settleTurns;
        yield* frame.fire;
      }
      yield* settleTurns;

      assert.strictEqual(model.whoCan.getSnapshot().state._tag, "Idle");
      assert.deepStrictEqual(model.bounds.getSnapshot().whoCan, { _tag: "Ring", capacity: 200, occupancy: 0 });
    }),
  );

  it.effect("WCS33 a grants change that withdraws neither keeps the remedies verified", () =>
    Effect.gen(function* () {
      const model = yield* heldThree();
      model.whoCan.verifyRemedies(reader1);
      yield* remediesDone(model, 1);
      const report = model.whoCan.remediesOf(reader1)?.report;

      model.configure({ catalogue: editCatalogue, grants: grantsOf(() => Grant.Granted()) });
      assert.strictEqual(model.whoCan.remediesOf(reader1)?.report, report);
      assert.strictEqual(held(model).answer.denied.length, 2);
    }),
  );
});
