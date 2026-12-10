/**
 * The matrix session (ADR-QD-248, BEH-QD-1021, BEH-QD-1022, BEH-QD-1024, BEH-QD-1025, INV-QD-504, DVEXR-01): the source it
 * defaults to and never remembers, the directory it reads only under the who-can grant, what it says was measured under and
 * when that changed, the grant a withdrawal takes away, a stopped run's partial cells and an exact occupancy.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Clock from "effect/Clock";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as TestClock from "effect/testing/TestClock";
import { attributeResolverPort, makeSubject, PortReply, portsLayer, recordingPort, scriptedPort } from "@qadi/core";
import { NO_FAULTS } from "../../src/model/PortFaults.ts";
import { CANDIDATE_BOUND, CandidateSubject } from "../../src/model/Candidates.ts";
import type { SubjectDirectory } from "../../src/model/Candidates.ts";
import type { Catalogue } from "../../src/model/Catalogue.ts";
import { makeDockModel } from "../../src/model/DockModel.ts";
import { Grant } from "../../src/model/Grants.ts";
import { MatrixState as MatrixStates } from "../../src/model/MatrixSession.ts";
import { EMPTY_DRAFT, candidateKeyOf } from "../../src/model/MatrixSession.ts";
import type { MatrixDraft, MatrixSession, MatrixState } from "../../src/model/MatrixSession.ts";
import { MATRIX_CELL_BOUND } from "../../src/model/Matrix.ts";
import { matrixText } from "../../src/model/MatrixText.ts";
import { OBSERVED_RESOURCE_BOUND } from "../../src/model/ObservedResources.ts";
import { sourceFromRecords } from "../../src/model/Source.ts";
import { dockModelOf } from "../builtFeeds.ts";
import { decisionRecord, settleTurns } from "../helpers.ts";
import { askEdit, editCatalogue, mayEdit, needsClearance, untilMatrix, untilWhoCan } from "../matrixFixtures.ts";
import { onlyWhoCan } from "../onlyWhoCan.ts";
import { ran, slow } from "../simulationFixtures.ts";

const alice = makeSubject({ id: "alice" });
const dora = makeSubject({ id: "dora" });

/** A host whose attribute port answers a clearance of 5, counting every call it is asked. */
const hostPorts = () => {
  const attributes = recordingPort(attributeResolverPort, scriptedPort(attributeResolverPort, () => PortReply.answer(5), "host").layer);
  return { attributes, ports: portsLayer({ AttributeResolver: attributes.layer }) };
};

/** A directory that counts the limits it is asked for and answers `subjects`. */
const directoryOf = (subjects: ReadonlyArray<ReturnType<typeof makeSubject>>) => {
  const limits: Array<number> = [];
  const directory: SubjectDirectory = {
    list: (limit) =>
      Effect.sync(() => {
        limits.push(limit);
        return subjects;
      }),
  };
  return { limits, directory };
};

const clearanceCatalogue: Catalogue = { policies: { clearance: needsClearance } };
const askAlice: MatrixDraft = { ...askEdit, typed: [alice], actions: ["read"] };

const held = (model: { readonly matrix: { readonly getSnapshot: () => { readonly state: MatrixState } } }) => {
  const { state } = model.matrix.getSnapshot();
  if (state._tag !== "Held") throw new Error(`expected Held, read ${state._tag}`);
  return state;
};

describe("the source", () => {
  it.effect("MS1 defaults to fixtures with no snapshot held, offers Snapshot and Live disabled with their reasons, and refuses both", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: clearanceCatalogue });
      const { source } = model.matrix.getSnapshot();

      assert.strictEqual(source.chosen, "Fixtures");
      assert.isUndefined(source.choice);
      assert.isUndefined(source.capturedAt);
      assert.deepStrictEqual(
        source.options.map(({ id, enabled }) => [id, enabled]),
        [["Fixtures", true], ["Snapshot", false], ["Live", false]],
      );
      assert.isTrue(source.options.every((option) => option.why !== ""));

      model.matrix.chooseSource("Live");
      model.matrix.chooseSource("Snapshot");
      assert.isUndefined(model.matrix.getSnapshot().source.choice);
      assert.strictEqual(model.matrix.getSnapshot().source.chosen, "Fixtures");

      // A refusal is not held back: the ports arriving later do not turn the refused choice into one.
      model.matrix.chooseSource("Live");
      model.configure({ catalogue: clearanceCatalogue, ports: hostPorts().ports });
      assert.isUndefined(model.matrix.getSnapshot().source.choice);
      assert.strictEqual(model.matrix.getSnapshot().source.chosen, "Fixtures");
    }),
  );

  it.effect("MS2 defaults to the Simulator's snapshot once it holds one, dated by when the matrix first saw it, and a chosen source drops the default", () =>
    Effect.gen(function* () {
      const host = hostPorts();
      const model = yield* dockModelOf({ catalogue: clearanceCatalogue, ports: host.ports });
      yield* TestClock.adjust("5 seconds");
      model.simulation.choosePolicy(needsClearance);
      model.simulation.chooseSource("Live");
      yield* ran(model.simulation);
      const seenAt = yield* Clock.currentTimeMillis;

      const { source } = model.matrix.getSnapshot();
      assert.strictEqual(source.chosen, "Snapshot");
      assert.isUndefined(source.choice);
      assert.strictEqual(source.capturedAt, seenAt);
      assert.strictEqual(seenAt, 5_000);
      assert.isTrue(source.options.every((option) => option.enabled));

      // The stamp is kept while the capture is the same one, so a later change elsewhere does not re-date it.
      yield* TestClock.adjust("3 seconds");
      model.matrix.setQuestion(askAlice);
      assert.strictEqual(model.matrix.getSnapshot().source.capturedAt, 5_000);

      model.matrix.chooseSource("Fixtures");
      assert.strictEqual(model.matrix.getSnapshot().source.choice, "Fixtures");
      assert.strictEqual(model.matrix.getSnapshot().source.chosen, "Fixtures");
    }),
  );

  it.effect("MS3 a default snapshot answers a request the capture never saw as not captured, and the result says it is incomplete", () =>
    Effect.gen(function* () {
      const host = hostPorts();
      const model = yield* dockModelOf({ catalogue: clearanceCatalogue, ports: host.ports });
      model.simulation.choosePolicy(needsClearance);
      model.simulation.chooseSource("Live");
      yield* ran(model.simulation);
      // The capture holds the Simulator's subject, so alice's request was never seen.
      model.matrix.setQuestion(askAlice);
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held");

      const state = held(model);
      assert.deepStrictEqual(state.result.entries.map((entry) => entry.cell._tag), ["NotCaptured"]);
      assert.isFalse(state.result.completed);
      assert.strictEqual(state.result.measured.source._tag, "Snapshot");
      assert.include(matrixText.incomplete(state.result) ?? "", "not captured");
      assert.deepStrictEqual(state.stale, []);
    }),
  );

  it.effect("MS4 Live is chosen once, reaches the host's ports only then, and the choice goes back to the default whichever run follows", () =>
    Effect.gen(function* () {
      const host = hostPorts();
      const model = yield* dockModelOf({ catalogue: clearanceCatalogue, ports: host.ports });
      model.matrix.setQuestion(askAlice);

      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held");
      assert.strictEqual(host.attributes.calls.length, 0);

      model.matrix.chooseSource("Live");
      assert.strictEqual(model.matrix.getSnapshot().source.choice, "Live");
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held" && state.result.measured.source._tag === "Live");
      const afterLive = host.attributes.calls.length;
      assert.isAbove(afterLive, 0);

      // Not remembered: the choice is the default again, and the live result is not stale for it.
      const view = model.matrix.getSnapshot().source;
      assert.isUndefined(view.choice);
      assert.strictEqual(view.chosen, "Fixtures");
      assert.deepStrictEqual(held(model).stale, []);
      // Its capture is the matrix's next snapshot.
      assert.isTrue(view.options.find((option) => option.id === "Snapshot")?.enabled);

      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held" && state.result.measured.source._tag === "Fixtures");
      assert.strictEqual(host.attributes.calls.length, afterLive);
    }),
  );
});

describe("the directory", () => {
  it.effect("MS5 without the who-can grant a load calls nothing and the directory stays not loaded", () =>
    Effect.gen(function* () {
      const read = directoryOf([dora]);
      const model = yield* dockModelOf({ catalogue: editCatalogue, subjects: read.directory });
      model.matrix.loadDirectory();
      yield* settleTurns;

      assert.deepStrictEqual(read.limits, []);
      const snapshot = model.matrix.getSnapshot();
      assert.strictEqual(snapshot.directory._tag, "NotLoaded");
      assert.isFalse(snapshot.directoryOffered);
      assert.isFalse(snapshot.candidates.candidates.some((candidate) => candidate._tag === "Directory"));
    }),
  );

  it.effect("MS6 under the grant a load reads the directory once at the bound plus one, marks a subject the log holds, and joins the question", () =>
    Effect.gen(function* () {
      const read = directoryOf([dora, alice]);
      const model = yield* dockModelOf({
        catalogue: editCatalogue,
        subjects: read.directory,
        grants: onlyWhoCan(Grant.Granted()),
        source: sourceFromRecords([decisionRecord({ evaluationId: "r1", subjectId: "dora" })]),
      });
      yield* settleTurns;
      assert.isTrue(model.matrix.getSnapshot().directoryOffered);
      const states: Array<string> = [];
      model.matrix.subscribe(() => {
        const tag = model.matrix.getSnapshot().directory._tag;
        if (states[states.length - 1] !== tag) states.push(tag);
      });

      model.matrix.loadDirectory();
      yield* settleTurns;

      assert.deepStrictEqual(states, ["Loading", "Loaded"]);
      assert.deepStrictEqual(read.limits, [CANDIDATE_BOUND + 1]);
      const directory = model.matrix
        .getSnapshot()
        .candidates.candidates.flatMap((candidate): Array<[string, boolean]> =>
          candidate._tag === "Directory" ? [[String(candidate.subject.id), candidate.seenInLog]] : [],
        );
      assert.deepStrictEqual(directory, [["dora", true], ["alice", false]]);
      assert.strictEqual(matrixText.directory(model.matrix.getSnapshot().directory), "2 directory subjects loaded.");

      // Switched off in the draft, the loaded subjects are not asked.
      model.matrix.setQuestion({ ...askEdit, directory: false });
      assert.isFalse(model.matrix.getSnapshot().candidates.candidates.some((candidate) => candidate._tag === "Directory"));
    }),
  );

  it.effect("MS7 under the grant a host with no directory reads as having none before any press, and a load calls nothing", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: editCatalogue, grants: onlyWhoCan(Grant.Granted()) });
      assert.strictEqual(model.matrix.getSnapshot().directory._tag, "NoDirectory");
      model.matrix.loadDirectory();
      yield* settleTurns;
      assert.strictEqual(model.matrix.getSnapshot().directory._tag, "NoDirectory");
    }),
  );

  it.effect("MS8 a directory that fails is stated, its subjects are left out and a retry can load it", () =>
    Effect.gen(function* () {
      let working = false;
      const directory: SubjectDirectory = { list: () => (working ? Effect.succeed([dora]) : Effect.fail({ _tag: "StoreDown" })) };
      const model = yield* dockModelOf({ catalogue: editCatalogue, subjects: directory, grants: onlyWhoCan(Grant.Granted()) });

      model.matrix.loadDirectory();
      yield* settleTurns;
      assert.strictEqual(
        matrixText.directory(model.matrix.getSnapshot().directory),
        "The host's directory could not be read: StoreDown. Its subjects are left out.",
      );
      assert.isFalse(model.matrix.getSnapshot().candidates.candidates.some((candidate) => candidate._tag === "Directory"));

      working = true;
      model.matrix.loadDirectory();
      yield* settleTurns;
      assert.strictEqual(model.matrix.getSnapshot().directory._tag, "Loaded");
    }),
  );
});

describe("what a held result was measured under", () => {
  const withPorts = (ports = hostPorts().ports) => dockModelOf({ catalogue: editCatalogue, ports });
  const askTwo: MatrixDraft = { ...askEdit, off: [candidateKeyOf(CandidateSubject.NoRole())] };

  it.effect("MS9 a changed question, source or catalogue marks the result stale with that reason, in order, and the summary is unchanged", () =>
    Effect.gen(function* () {
      const model = yield* withPorts();
      model.matrix.setQuestion(askTwo);
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held");
      const summary = matrixText.summary(held(model).result);
      assert.strictEqual(summary, "2 cells: 1 allowed, 1 denied.");
      assert.deepStrictEqual(held(model).stale, []);

      model.matrix.setQuestion({ ...askTwo, actions: ["edit", "read"] });
      assert.deepStrictEqual(held(model).stale, ["question"]);
      assert.strictEqual(matrixText.summary(held(model).result), summary);

      // The same question again is not stale: it is compared by what it asks.
      model.matrix.setQuestion({ ...askTwo });
      assert.deepStrictEqual(held(model).stale, []);

      model.matrix.chooseSource("Live");
      assert.deepStrictEqual(held(model).stale, ["source"]);

      model.configure({ catalogue: { ...editCatalogue, policies: { ...editCatalogue.policies, docsRead: needsClearance } }, ports: undefined });
      // Without ports the Live choice cannot be had, so the source the dock would use is the default again.
      assert.deepStrictEqual(held(model).stale, ["catalogue"]);
    }),
  );

  it.effect("MS10 all three reasons come in the order question, source, catalogue", () =>
    Effect.gen(function* () {
      const host = hostPorts();
      const model = yield* dockModelOf({ catalogue: editCatalogue, ports: host.ports });
      model.matrix.setQuestion(askTwo);
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held");

      model.matrix.chooseSource("Live");
      model.configure({
        ports: host.ports,
        catalogue: { ...editCatalogue, policies: { ...editCatalogue.policies, docsRead: needsClearance } },
      });
      model.matrix.setQuestion({ ...askTwo, resources: [{ id: "doc-2" }] });

      assert.deepStrictEqual(held(model).stale, ["question", "source", "catalogue"]);
      assert.strictEqual(
        matrixText.stale(held(model).stale),
        "The question, source and catalogue changed since this ran. Run the matrix again to read the current answer.",
      );
    }),
  );
});

describe("a withdrawn grant", () => {
  /** A model holding a who-can grant, a loaded directory and a question over it. */
  const withDirectory = (draft: MatrixDraft) =>
    Effect.gen(function* () {
      const read = directoryOf([dora]);
      const inputs = { catalogue: editCatalogue, subjects: read.directory, grants: onlyWhoCan(Grant.Granted()) };
      const model = yield* dockModelOf(inputs);
      model.matrix.loadDirectory();
      yield* settleTurns;
      model.matrix.setQuestion(draft);
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held");
      return { model, inputs, read };
    });

  it.effect("MS11 drops a result that holds directory rows and forgets the directory in the same update, before a later listener reads", () =>
    Effect.gen(function* () {
      const { model, inputs } = yield* withDirectory({ ...askEdit, off: [candidateKeyOf(CandidateSubject.NoRole())] });
      assert.isTrue(held(model).result.entries.some((entry) => entry.candidate._tag === "Directory"));
      assert.strictEqual(model.bounds.getSnapshot().matrix._tag, "Ring");

      // A listener of the grants store, subscribed after the session's: it reads the matrix as the withdrawal left it.
      const read: Array<[string, string]> = [];
      model.grants.subscribe(() => {
        const { state, directory } = model.matrix.getSnapshot();
        read.push([state._tag, directory._tag]);
      });
      model.configure({ ...inputs, grants: onlyWhoCan(Grant.NotGranted()) });

      assert.deepStrictEqual(read, [["Idle", "NotLoaded"]]);
      assert.deepStrictEqual(model.bounds.getSnapshot().matrix, { _tag: "Ring", capacity: 2000, occupancy: 0 });
    }),
  );

  it.effect("MS11b a configure that changes the catalogue and withdraws the grant publishes no snapshot that holds directory rows", () =>
    Effect.gen(function* () {
      const { model, inputs } = yield* withDirectory({ ...askEdit, off: [candidateKeyOf(CandidateSubject.NoRole())] });
      assert.isTrue(held(model).result.entries.some((entry) => entry.candidate._tag === "Directory"));

      const heard: Array<[string, string]> = [];
      model.matrix.subscribe(() => {
        const { state, directory } = model.matrix.getSnapshot();
        heard.push([state._tag, directory._tag]);
      });
      model.configure({ ...inputs, catalogue: clearanceCatalogue, grants: onlyWhoCan(Grant.NotGranted()) });

      assert.isAbove(heard.length, 0);
      assert.deepStrictEqual(heard.filter(([state, directory]) => state === "Held" || directory === "Loaded"), []);
    }),
  );

  it.effect("MS12 keeps a result that holds no directory row and still forgets the directory", () =>
    Effect.gen(function* () {
      const { model, inputs } = yield* withDirectory({ ...askEdit, directory: false });
      const before = held(model);
      assert.isFalse(before.result.entries.some((entry) => entry.candidate._tag === "Directory"));

      model.configure({ ...inputs, grants: onlyWhoCan(Grant.NotGranted()) });

      assert.strictEqual(held(model).result, before.result);
      assert.strictEqual(model.matrix.getSnapshot().directory._tag, "NotLoaded");
    }),
  );

  it.effect("MS13 a directory read in flight when the grant is withdrawn never lands", () =>
    Effect.gen(function* () {
      const directory: SubjectDirectory = { list: () => Effect.sleep("1 second").pipe(Effect.as([dora])) };
      const inputs = { catalogue: editCatalogue, subjects: directory, grants: onlyWhoCan(Grant.Granted()) };
      const model = yield* dockModelOf(inputs);
      model.matrix.loadDirectory();
      yield* settleTurns;
      assert.strictEqual(model.matrix.getSnapshot().directory._tag, "Loading");

      model.configure({ ...inputs, grants: onlyWhoCan(Grant.NotGranted()) });
      yield* TestClock.adjust("2 seconds");
      yield* settleTurns;

      assert.strictEqual(model.matrix.getSnapshot().directory._tag, "NotLoaded");
      assert.isFalse(model.matrix.getSnapshot().candidates.candidates.some((candidate) => candidate._tag === "Directory"));
    }),
  );
});

describe("a stopped run", () => {
  const askThree: MatrixDraft = { ...askEdit, typed: [makeSubject({ id: "a" }), makeSubject({ id: "b" }), makeSubject({ id: "c" })], actions: ["read"] };

  it.effect("MS14 holds the cells it finished with the count it was meant to cover, counts them exactly and is never written over by the run it replaced", () =>
    Effect.gen(function* () {
      const { ports } = slow();
      const model = yield* dockModelOf({ catalogue: clearanceCatalogue, ports });
      model.matrix.setQuestion(askThree);
      model.matrix.chooseSource("Live");
      model.matrix.run();
      yield* settleTurns;
      yield* TestClock.adjust("1500 millis");
      yield* settleTurns;

      // One candidate is done and the second is in flight: the bounds report the cells held, not the plan's three.
      assert.strictEqual(model.matrix.getSnapshot().state._tag, "Running");
      assert.deepStrictEqual(model.bounds.getSnapshot().matrix, { _tag: "Ring", capacity: 2000, occupancy: 1 });

      model.matrix.stop();
      const stopped = held(model);
      assert.strictEqual(stopped.result.entries.length, 1);
      assert.deepStrictEqual(stopped.partial, { of: 3 });
      assert.isFalse(stopped.result.completed);
      assert.strictEqual(
        matrixText.stopped({ done: stopped.result.entries.length, total: 3 }),
        "Stopped after 1 of 3 evaluations. The grid is partial.",
      );
      assert.deepStrictEqual(model.bounds.getSnapshot().matrix, { _tag: "Ring", capacity: 2000, occupancy: 1 });
      // The choice of Live was for that run.
      assert.isUndefined(model.matrix.getSnapshot().source.choice);

      // The replaced run's answer never lands, whatever the clock does after.
      const snapshot = model.matrix.getSnapshot();
      yield* TestClock.adjust("10 seconds");
      yield* settleTurns;
      assert.strictEqual(model.matrix.getSnapshot(), snapshot);

      // A new run holds a whole result, and the stopped one cannot overwrite it.
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held" && state.partial === undefined);
      const whole = held(model);
      assert.strictEqual(whole.result.entries.length, 3);
      yield* TestClock.adjust("10 seconds");
      yield* settleTurns;
      assert.strictEqual(held(model), whole);
      assert.deepStrictEqual(model.bounds.getSnapshot().matrix, { _tag: "Ring", capacity: 2000, occupancy: 3 });
    }),
  );

  it.effect("MS15 stopping nothing in flight does nothing", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: editCatalogue });
      const snapshot = model.matrix.getSnapshot();
      model.matrix.stop();
      assert.strictEqual(model.matrix.getSnapshot(), snapshot);
    }),
  );
});

describe("what the question form offers", () => {
  it.effect("MS16 lists the catalogue's names, its roles and no role with their switches, and the Simulator's policy only when no name stands for it", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: editCatalogue });
      const { form } = model.matrix.getSnapshot();
      assert.deepStrictEqual(form.policies, ["docsEdit"]);
      assert.deepStrictEqual(
        form.choices.map(({ candidate, on }) => [matrixText.candidate(candidate), on]),
        [["any subject holding role editor", true], ["any subject holding role reader", true], ["a subject with no role", true]],
      );
      // A catalogue policy the Simulator holds is already a name; it is no second, inline option.
      model.simulation.choosePolicy(editCatalogue.policies?.["docsEdit"] ?? needsClearance);
      assert.isUndefined(model.matrix.getSnapshot().form.inline);

      model.simulation.choosePolicy(needsClearance);
      assert.strictEqual(model.matrix.getSnapshot().form.inline, needsClearance);
    }),
  );

  it.effect("MS17 a switch is the draft's own off key, a typed subject joins the choices, and a draft that moves nothing keeps the form", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: editCatalogue });
      const [first] = model.matrix.getSnapshot().form.choices;
      if (first === undefined) throw new Error("the catalogue's role is a choice");
      model.matrix.setQuestion({ ...EMPTY_DRAFT, off: [first.key], typed: [alice] });

      const { form } = model.matrix.getSnapshot();
      assert.deepStrictEqual(
        form.choices.map(({ key, on }) => [key, on]),
        [[first.key, false], [candidateKeyOf(form.choices[1]?.candidate ?? first.candidate), true], [candidateKeyOf(form.choices[2]?.candidate ?? first.candidate), true], ["Typed:alice", true]],
      );
      // The directory's subjects are one toggle of their own, never a choice.
      assert.isTrue(form.choices.every(({ candidate }) => candidate._tag !== "Directory"));
    }),
  );

  it.effect("MS18 states what the plan says besides the counts: the source the next run uses, whether the viewer chose it, and the directory", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: editCatalogue });
      assert.deepStrictEqual(model.matrix.getSnapshot().about, { source: { _tag: "Fixtures" }, chosen: false, withDirectory: false, faults: NO_FAULTS });

      model.matrix.chooseSource("Fixtures");
      assert.isTrue(model.matrix.getSnapshot().about.chosen);

      // A directory subject among the candidates is stated as real data about real subjects.
      const directory = directoryOf([dora]);
      const granted = yield* dockModelOf({ catalogue: editCatalogue, subjects: directory.directory, grants: onlyWhoCan(Grant.Granted()) });
      granted.matrix.loadDirectory();
      yield* untilMatrix(granted, ({ directory: state }) => state._tag === "Loaded");
      assert.isTrue(granted.matrix.getSnapshot().about.withDirectory);
    }),
  );
});

describe("the typed subject's card and the observed resources", () => {
  const roleChips = (model: { readonly matrix: Pick<MatrixSession, "getSnapshot"> }, at: number, key: string) =>
    model.matrix.getSnapshot().form.typedFields[at]?.find((field) => field.key === key)?.chips.map(({ text }) => text);

  it.effect("MS19 a typed subject's card holds the Simulator's three subject fields, and a chip goes through the Simulator's own codec", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: editCatalogue });
      model.matrix.setQuestion({ ...EMPTY_DRAFT, typed: [alice] });

      assert.deepStrictEqual(model.matrix.getSnapshot().form.typedFields[0]?.map(({ key }) => key), ["roles", "permissions", "subjectAttributes"]);

      assert.deepStrictEqual(model.matrix.addSubjectChip(0, "roles", "editor"), { _tag: "Ok" });
      assert.deepStrictEqual(model.matrix.addSubjectChip(0, "permissions", "docs:edit"), { _tag: "Ok" });
      assert.deepStrictEqual(model.matrix.addSubjectChip(0, "subjectAttributes", "clearance:5"), { _tag: "Ok" });

      const [typed] = model.matrix.getSnapshot().draft.typed;
      assert.deepStrictEqual([...(typed?.roles ?? [])], ["editor"]);
      assert.deepStrictEqual([...(typed?.permissions ?? [])], ["docs:edit"]);
      assert.deepStrictEqual(typed?.attributes, { clearance: 5 });
      assert.strictEqual(typed?.id, "alice");
      assert.deepStrictEqual(roleChips(model, 0, "roles"), ["editor"]);
      assert.deepStrictEqual(roleChips(model, 0, "subjectAttributes"), ["clearance=5"]);
    }),
  );

  it.effect("MS20 a chip the codec refuses, or one for a subject the draft does not hold, changes nothing and says why; removing a chip drops that one", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: editCatalogue });
      model.matrix.setQuestion({ ...EMPTY_DRAFT, typed: [alice] });
      model.matrix.addSubjectChip(0, "roles", "editor");
      model.matrix.addSubjectChip(0, "roles", "reader");
      const before = model.matrix.getSnapshot();

      const blank = model.matrix.addSubjectChip(0, "roles", "  ");
      const twice = model.matrix.addSubjectChip(0, "roles", "editor");
      const nobody = model.matrix.addSubjectChip(3, "roles", "editor");
      for (const answer of [blank, twice, nobody]) assert.strictEqual(answer._tag, "Refused");
      assert.strictEqual(model.matrix.getSnapshot(), before);

      model.matrix.removeSubjectChip(0, "roles", 9);
      model.matrix.removeSubjectChip(3, "roles", 0);
      assert.strictEqual(model.matrix.getSnapshot(), before);

      model.matrix.removeSubjectChip(0, "roles", 0);
      assert.deepStrictEqual([...(model.matrix.getSnapshot().draft.typed[0]?.roles ?? [])], ["reader"]);
    }),
  );

  it.effect("MS21 the observed resources are the log's distinct ids, the most recently logged first, and a resource whose id was withheld is not one", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({
        catalogue: editCatalogue,
        source: sourceFromRecords([
          decisionRecord({ evaluationId: "r1", at: 1_000, resource: { id: "doc-1" } }),
          decisionRecord({ evaluationId: "r2", at: 3_000, resource: { id: "doc-2" } }),
          decisionRecord({ evaluationId: "r3", at: 2_000, resource: { id: "doc-1" } }),
          decisionRecord({ evaluationId: "r4", at: 4_000, resource: { owner: "someone" } }),
          decisionRecord({ evaluationId: "r5", at: 5_000 }),
        ]),
      });
      yield* settleTurns;

      assert.deepStrictEqual(model.matrix.observed(), { resources: [{ id: "doc-2" }, { id: "doc-1" }], omitted: 0 });
    }),
  );

  it.effect("MS22 a log that names more resources than the bound lists the bound and counts the rest", () =>
    Effect.gen(function* () {
      const count = OBSERVED_RESOURCE_BOUND + 3;
      const model = yield* dockModelOf({
        catalogue: editCatalogue,
        source: sourceFromRecords(
          Array.from({ length: count }, (_, at) => decisionRecord({ evaluationId: `r${String(at)}`, at: at + 1, resource: { id: `doc-${String(at)}` } })),
        ),
      });
      yield* settleTurns;

      const { resources, omitted } = model.matrix.observed();
      assert.strictEqual(resources.length, OBSERVED_RESOURCE_BOUND);
      assert.strictEqual(omitted, 3);
      // The three oldest are the ones left out.
      assert.deepStrictEqual(resources[0], { id: `doc-${String(count - 1)}` });
      assert.isFalse(resources.some((resource) => resource["id"] === "doc-0"));
    }),
  );

  it.effect("MS23 a model with no log reads no observed resource", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: editCatalogue });
      assert.deepStrictEqual(model.matrix.observed(), { resources: [], omitted: 0 });
    }),
  );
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

const many = (count: number) => Array.from({ length: count }, (_, index) => makeSubject({ id: `u${String(index)}` }));
const grantedWhoCan = onlyWhoCan(Grant.Granted());
const snapshotOffered = (model: { readonly matrix: Pick<MatrixSession, "getSnapshot"> }) =>
  model.matrix.getSnapshot().source.options.find((option) => option.id === "Snapshot")?.enabled;

describe("a run in flight", () => {
  it.effect("MS24 shows its progress and the cells it has, and a second press changes nothing", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      model.configure({ catalogue: editCatalogue });
      model.matrix.setQuestion({ ...askEdit, typed: many(120) });
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Running" && state.done === 50);

      assert.deepStrictEqual(model.matrix.getSnapshot().state, MatrixStates.Running({ done: 50, total: 123 }));
      model.matrix.run();
      assert.deepStrictEqual(model.matrix.getSnapshot().state, MatrixStates.Running({ done: 50, total: 123 }));
      assert.deepStrictEqual(model.bounds.getSnapshot().matrix, { _tag: "Ring", capacity: MATRIX_CELL_BOUND, occupancy: 50 });
    }),
  );

  it.effect("MS25 ends on a defect as RunFailed with the one word Defect, and a stop then does nothing", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel({ nextFrame: Effect.die("the frame died") });
      model.configure({ catalogue: editCatalogue });
      model.matrix.setQuestion({ ...askEdit, typed: many(120) });
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "RunFailed");

      assert.deepStrictEqual(model.matrix.getSnapshot().state, MatrixStates.RunFailed({ error: "Defect" }));
      const snapshot = model.matrix.getSnapshot();
      model.matrix.stop();
      assert.strictEqual(model.matrix.getSnapshot(), snapshot);
    }),
  );

  it.effect("MS26 a stop keeps the cells it finished, and nothing is stale for the question it was asked", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      model.configure({ catalogue: editCatalogue });
      model.matrix.setQuestion({ ...askEdit, typed: many(120) });
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Running" && state.done === 50);
      model.matrix.stop();

      const state = held(model);
      assert.strictEqual(state.result.entries.length, 50);
      assert.deepStrictEqual(state.partial, { of: 123 });
      assert.deepStrictEqual(state.stale, []);
      assert.isFalse(state.result.completed);
    }),
  );
});

describe("opening a cell in the Simulator hands it the snapshot the cell was measured on (WR-A-04)", () => {
  it.effect("MS26c a cell measured on the matrix's own capture re-runs in the Simulator from that capture, not from the Simulator's older one", () =>
    Effect.gen(function* () {
      let level = 5;
      const ports = portsLayer({ AttributeResolver: scriptedPort(attributeResolverPort, () => PortReply.answer(level), "host").layer });
      const model = yield* dockModelOf({ catalogue: clearanceCatalogue, ports });
      const cell = { action: "read", resource: { id: "doc-1" } };

      // The Simulator captures alice's answer at clearance 5, then the host's answer moves to 0.
      model.simulation.seedFrom({ policy: needsClearance, candidate: CandidateSubject.Typed({ subject: alice }), ...cell, source: "Live" });
      yield* ran(model.simulation);
      level = 0;

      // The matrix reads alice live (its own capture, at 0), then asks again on its default, the snapshot of that capture.
      model.matrix.setQuestion({ ...askAlice, resources: [cell.resource] });
      model.matrix.chooseSource("Live");
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held" && state.result.measured.source._tag === "Live");
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held" && state.result.measured.source._tag === "Snapshot");
      const { result } = held(model);
      assert.deepStrictEqual(result.entries.map((entry) => entry.cell._tag), ["Deny"]);

      const { source } = result.measured.question;
      assert.strictEqual(source._tag, "Snapshot");
      model.simulation.seedFrom({
        policy: result.measured.question.policy,
        candidate: CandidateSubject.Typed({ subject: alice }),
        ...cell,
        source: "Snapshot",
        capture: source._tag === "Snapshot" ? source.answers : undefined,
      });
      const outcome = yield* ran(model.simulation).pipe(Effect.map(() => model.simulation.getSnapshot().run));
      assert.strictEqual(outcome._tag === "Ran" && outcome.outcome._tag === "Decided" ? outcome.outcome.decision._tag : outcome._tag, "Deny");
    }),
  );
});

describe("a stopped Live run", () => {
  it.effect("MS26b is not stale for the source it ran on, as a finished Live run is not", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      model.configure({ catalogue: editCatalogue, ports: hostPorts().ports });
      model.matrix.chooseSource("Live");
      model.matrix.setQuestion({ ...askEdit, typed: many(120) });
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Running" && state.done === 50);
      model.matrix.stop();

      const state = held(model);
      assert.strictEqual(state.result.measured.source._tag, "Live");
      assert.deepStrictEqual(state.stale, []);
    }),
  );
});

describe("what a result says it was measured under", () => {
  it.effect("MS27 states the question, the grants, the faults, the catalogue, the directory and when it ran", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: clearanceCatalogue });
      yield* TestClock.adjust("9 seconds");
      model.matrix.setQuestion(askAlice);
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held");

      const { measured } = held(model).result;
      assert.strictEqual(measured.ranAt, 9_000);
      assert.strictEqual(measured.catalogue, clearanceCatalogue);
      assert.strictEqual(measured.source._tag, "Fixtures");
      assert.strictEqual(measured.faults, NO_FAULTS);
      assert.deepStrictEqual(measured.question.actions, ["read"]);
      assert.deepStrictEqual(measured.question.candidates.map(candidateKeyOf), ["Typed:alice"]);
      assert.isFalse(measured.withDirectory);
      assert.strictEqual(measured.grants.whoCan._tag, "NotGranted");
    }),
  );

  it.effect("MS28 a snapshot run is dated by when the capture was made, not by when it ran", () =>
    Effect.gen(function* () {
      const host = hostPorts();
      const model = yield* dockModelOf({ catalogue: clearanceCatalogue, ports: host.ports });
      yield* TestClock.adjust("5 seconds");
      model.simulation.choosePolicy(needsClearance);
      model.simulation.chooseSource("Live");
      yield* ran(model.simulation);
      yield* TestClock.adjust("4 seconds");
      model.matrix.setQuestion(askAlice);
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held");

      const { measured } = held(model).result;
      assert.strictEqual(measured.ranAt, 9_000);
      assert.deepStrictEqual(measured.source, { _tag: "Snapshot", capturedAt: 5_000 });
    }),
  );
});

describe("when a held result no longer answers the question", () => {
  const ask = (draft: MatrixDraft) =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: { policies: { docsEdit: mayEdit, clearance: needsClearance } } });
      model.matrix.setQuestion(draft);
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held");
      return model;
    });
  const eve = makeSubject({ id: "eve" });

  it.effect("MS29 is stale for the question when a candidate, an action, a resource or the policy differs, and when there is none", () =>
    Effect.gen(function* () {
      const base: MatrixDraft = { ...askEdit, typed: [alice, dora], actions: ["edit", "read"], resources: [{ id: "doc-1" }, { id: "doc-2" }], policy: "docsEdit" };
      const model = yield* ask(base);
      assert.deepStrictEqual(held(model).stale, []);

      // A candidate fewer; another candidate in the same place; the same candidates in another order.
      model.matrix.setQuestion({ ...base, typed: [alice] });
      assert.deepStrictEqual(held(model).stale, ["question"]);
      model.matrix.setQuestion({ ...base, typed: [alice, eve] });
      assert.deepStrictEqual(held(model).stale, ["question"]);
      model.matrix.setQuestion({ ...base, typed: [dora, alice] });
      assert.deepStrictEqual(held(model).stale, ["question"]);
      model.matrix.setQuestion(base);
      assert.deepStrictEqual(held(model).stale, []);

      model.matrix.setQuestion({ ...base, actions: ["edit"] });
      assert.deepStrictEqual(held(model).stale, ["question"]);
      model.matrix.setQuestion({ ...base, actions: ["edit", "write"] });
      assert.deepStrictEqual(held(model).stale, ["question"]);
      model.matrix.setQuestion({ ...base, resources: [{ id: "doc-1" }] });
      assert.deepStrictEqual(held(model).stale, ["question"]);
      model.matrix.setQuestion({ ...base, resources: [{ id: "doc-1" }, { id: "doc-3" }] });
      assert.deepStrictEqual(held(model).stale, ["question"]);

      // Only the policy differs: the candidates, actions and resources are the same.
      model.matrix.setQuestion({ ...base, policy: "clearance" });
      assert.deepStrictEqual(held(model).stale, ["question"]);

      // No policy names any: there is no question, and the held result answers none.
      model.matrix.setQuestion({ ...base, policy: "nothing" });
      assert.deepStrictEqual(held(model).stale, ["question"]);
      model.matrix.setQuestion(base);
      assert.deepStrictEqual(held(model).stale, []);
    }),
  );

  it.effect("MS29b is stale for the question when a typed subject keeps its id and changes its roles, permissions or attributes", () =>
    Effect.gen(function* () {
      const typedAlice = (config: Parameters<typeof makeSubject>[0]): MatrixDraft => ({ ...askEdit, typed: [makeSubject(config)], actions: ["edit"] });
      const base = typedAlice({ id: "alice" });
      const model = yield* dockModelOf({ catalogue: { policies: { docsEdit: mayEdit } } });
      model.matrix.setQuestion(base);
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held");
      assert.deepStrictEqual(held(model).stale, []);

      // The same id, another role, another permission, another attribute: each is another subject.
      model.matrix.setQuestion(typedAlice({ id: "alice", roles: ["editor"] }));
      assert.deepStrictEqual(held(model).stale, ["question"]);
      model.matrix.setQuestion(typedAlice({ id: "alice", permissions: ["docs:edit"] }));
      assert.deepStrictEqual(held(model).stale, ["question"]);
      model.matrix.setQuestion(typedAlice({ id: "alice", attributes: { clearance: 5 } }));
      assert.deepStrictEqual(held(model).stale, ["question"]);
      // An equal subject built again is the same question.
      model.matrix.setQuestion(typedAlice({ id: "alice" }));
      assert.deepStrictEqual(held(model).stale, []);

      // The chip edit the card makes rewrites the subject under its id.
      model.matrix.addSubjectChip(0, "roles", "editor");
      assert.deepStrictEqual(held(model).stale, ["question"]);
    }),
  );

  it.effect("MS29c a directory reloaded with the same ids and other roles marks the held result stale, and the same rows again do not", () =>
    Effect.gen(function* () {
      let rows = [makeSubject({ id: "dora" })];
      const directory: SubjectDirectory = { list: () => Effect.sync(() => rows) };
      const model = yield* dockModelOf({ catalogue: editCatalogue, subjects: directory, grants: onlyWhoCan(Grant.Granted()) });
      model.matrix.loadDirectory();
      yield* settleTurns;
      model.matrix.setQuestion({ ...askEdit, off: [candidateKeyOf(CandidateSubject.NoRole())] });
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held");
      assert.deepStrictEqual(held(model).stale, []);

      rows = [makeSubject({ id: "dora", roles: ["editor"] })];
      model.matrix.loadDirectory();
      yield* settleTurns;
      assert.deepStrictEqual(held(model).stale, ["question"]);

      rows = [makeSubject({ id: "dora" })];
      model.matrix.loadDirectory();
      yield* settleTurns;
      assert.deepStrictEqual(held(model).stale, []);
    }),
  );

  it.effect("MS30 a policy the catalogue does not name by default is the Simulator's, and a draft's own policy comes first", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: { policies: { docsEdit: mayEdit } } });
      model.simulation.choosePolicy(needsClearance);
      model.matrix.setQuestion(askEdit);
      assert.strictEqual(model.matrix.getSnapshot().policy, mayEdit);
      assert.strictEqual(model.matrix.getSnapshot().form.inline, needsClearance);

      model.matrix.setQuestion({ ...askEdit, policy: needsClearance });
      assert.strictEqual(model.matrix.getSnapshot().policy, needsClearance);

      const bare = yield* dockModelOf({});
      bare.simulation.choosePolicy(needsClearance);
      bare.matrix.setQuestion(askEdit);
      assert.strictEqual(bare.matrix.getSnapshot().policy, needsClearance);
      assert.strictEqual(bare.matrix.getSnapshot().form.inline, needsClearance);
      assert.isUndefined(model.matrix.getSnapshot().form.inline === mayEdit ? mayEdit : undefined);
    }),
  );
});

describe("a withdrawn who-can grant", () => {
  const directoryRows = (model: { readonly matrix: Pick<MatrixSession, "getSnapshot"> }) =>
    model.matrix.getSnapshot().candidates.candidates.filter((candidate) => candidate._tag === "Directory").length;
  const withdrawn = { catalogue: editCatalogue, grants: onlyWhoCan(Grant.NotGranted()) };

  it.effect("MS31 takes the loaded directory and a result that holds its rows, and a grant given back finds neither", () =>
    Effect.gen(function* () {
      const read = directoryOf([dora]);
      const model = yield* makeDockModel();
      model.configure({ catalogue: editCatalogue, grants: grantedWhoCan, subjects: read.directory });
      model.matrix.loadDirectory();
      yield* untilMatrix(model, ({ directory }) => directory._tag === "Loaded");
      model.matrix.setQuestion(askEdit);
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held");
      assert.isTrue(held(model).result.measured.withDirectory);

      model.configure({ ...withdrawn, subjects: read.directory });
      assert.strictEqual(model.matrix.getSnapshot().directory._tag, "NotLoaded");
      assert.strictEqual(model.matrix.getSnapshot().state._tag, "Idle");
      assert.strictEqual(directoryRows(model), 0);

      model.configure({ catalogue: editCatalogue, grants: grantedWhoCan, subjects: read.directory });
      assert.strictEqual(model.matrix.getSnapshot().directory._tag, "NotLoaded");
      assert.strictEqual(model.matrix.getSnapshot().state._tag, "Idle");
    }),
  );

  it.effect("MS32 keeps a result that holds none of its rows", () =>
    Effect.gen(function* () {
      const read = directoryOf([dora]);
      const model = yield* makeDockModel();
      model.configure({ catalogue: editCatalogue, grants: grantedWhoCan, subjects: read.directory });
      model.matrix.loadDirectory();
      yield* untilMatrix(model, ({ directory }) => directory._tag === "Loaded");
      model.matrix.setQuestion({ ...askEdit, directory: false });
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held");

      model.configure({ ...withdrawn, subjects: read.directory });
      assert.strictEqual(model.matrix.getSnapshot().directory._tag, "NotLoaded");
      assert.strictEqual(model.matrix.getSnapshot().state._tag, "Held");
    }),
  );

  it.effect("MS33 stops a run in flight that asks for its rows, which then never lands", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      model.configure({ catalogue: editCatalogue, grants: grantedWhoCan, subjects: { list: () => Effect.succeed(many(100)) } });
      model.matrix.loadDirectory();
      yield* untilMatrix(model, ({ directory }) => directory._tag === "Loaded");
      model.matrix.setQuestion(askEdit);
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Running" && state.done === 50);

      model.configure({ ...withdrawn, subjects: model.matrix.getSnapshot().directory._tag === "Loaded" ? { list: () => Effect.succeed(many(100)) } : undefined });
      assert.strictEqual(model.matrix.getSnapshot().state._tag, "Idle");
      for (let turn = 0; turn < 4; turn += 1) {
        yield* settleTurns;
        yield* frame.fire;
      }
      yield* settleTurns;
      assert.strictEqual(model.matrix.getSnapshot().state._tag, "Idle");
    }),
  );

  it.effect("MS34 stops a directory read in flight, which never lands after the grant is given back", () =>
    Effect.gen(function* () {
      const gate = Deferred.makeUnsafe<void>();
      const subjects: SubjectDirectory = { list: () => Deferred.await(gate).pipe(Effect.as([dora])) };
      const model = yield* makeDockModel();
      model.configure({ catalogue: editCatalogue, grants: grantedWhoCan, subjects });
      model.matrix.loadDirectory();
      assert.strictEqual(model.matrix.getSnapshot().directory._tag, "Loading");

      model.configure({ ...withdrawn, subjects });
      assert.strictEqual(model.matrix.getSnapshot().directory._tag, "NotLoaded");
      model.configure({ catalogue: editCatalogue, grants: grantedWhoCan, subjects });
      yield* Deferred.succeed(gate, undefined);
      yield* settleTurns;
      assert.strictEqual(model.matrix.getSnapshot().directory._tag, "NotLoaded");
    }),
  );
});

describe("the inputs and the question a session holds", () => {
  it.effect("MS35 an input set equal to the one held tells no one, a new subjects value forgets the directory and a new ports value the capture", () =>
    Effect.gen(function* () {
      const host = hostPorts();
      const read = directoryOf([dora]);
      const model = yield* makeDockModel();
      model.configure({ catalogue: clearanceCatalogue, ports: host.ports, grants: grantedWhoCan, subjects: read.directory });
      model.matrix.loadDirectory();
      yield* untilMatrix(model, ({ directory }) => directory._tag === "Loaded");
      model.matrix.chooseSource("Live");
      model.matrix.setQuestion({ ...askAlice, directory: false });
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held");
      assert.isTrue(snapshotOffered(model));

      let heard = 0;
      model.matrix.subscribe(() => {
        heard += 1;
      });
      model.configure({ catalogue: clearanceCatalogue, ports: host.ports, grants: grantedWhoCan, subjects: read.directory });
      assert.strictEqual(heard, 0);

      // A catalogue alone keeps the capture and the directory.
      model.configure({ catalogue: { policies: { clearance: needsClearance, other: mayEdit } }, ports: host.ports, grants: grantedWhoCan, subjects: read.directory });
      assert.isTrue(snapshotOffered(model));
      assert.strictEqual(model.matrix.getSnapshot().directory._tag, "Loaded");

      // Another subjects value is another host's directory.
      const another = directoryOf([alice]);
      model.configure({ catalogue: { policies: { clearance: needsClearance, other: mayEdit } }, ports: host.ports, grants: grantedWhoCan, subjects: another.directory });
      assert.strictEqual(model.matrix.getSnapshot().directory._tag, "NotLoaded");
      assert.isTrue(snapshotOffered(model));

      // Other ports are another environment: what was captured from the first is no longer held.
      model.configure({ catalogue: { policies: { clearance: needsClearance, other: mayEdit } }, ports: hostPorts().ports, grants: grantedWhoCan, subjects: another.directory });
      assert.isFalse(snapshotOffered(model));
    }),
  );

  it.effect("MS36 a draft or a source choice that is the one held tells no one", () =>
    Effect.gen(function* () {
      const host = hostPorts();
      const model = yield* dockModelOf({ catalogue: clearanceCatalogue, ports: host.ports });
      model.matrix.setQuestion(askAlice);
      model.matrix.chooseSource("Live");
      let heard = 0;
      model.matrix.subscribe(() => {
        heard += 1;
      });
      model.matrix.setQuestion(model.matrix.getSnapshot().draft);
      model.matrix.chooseSource("Live");
      assert.strictEqual(heard, 0);
      model.matrix.chooseSource("Fixtures");
      assert.strictEqual(heard, 1);
    }),
  );

  it.effect("MS37 a chip changes the subject it is for and no other, and a missing subject is refused with its reason", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: editCatalogue });
      model.matrix.setQuestion({ ...EMPTY_DRAFT, typed: [alice, dora] });
      const [first, second] = model.matrix.getSnapshot().draft.typed;

      assert.deepStrictEqual(model.matrix.addSubjectChip(1, "roles", "editor"), { _tag: "Ok" });
      assert.strictEqual(model.matrix.getSnapshot().draft.typed[0], first);
      assert.notStrictEqual(model.matrix.getSnapshot().draft.typed[1], second);
      const nobody = model.matrix.addSubjectChip(2, "roles", "editor");
      assert.deepStrictEqual(nobody, { _tag: "Refused", reason: "there is no such subject" });

      model.matrix.removeSubjectChip(1, "roles", 0);
      assert.strictEqual(model.matrix.getSnapshot().draft.typed[0], first);
      assert.deepStrictEqual([...(model.matrix.getSnapshot().draft.typed[1]?.roles ?? [])], []);
    }),
  );

  it.effect("MS38 a stop on a run after a Live one leaves the result current for the source it ran on", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const host = hostPorts();
      const model = yield* makeDockModel({ nextFrame: frame.nextFrame });
      model.configure({ catalogue: clearanceCatalogue, ports: host.ports });
      model.matrix.chooseSource("Live");
      model.matrix.setQuestion(askAlice);
      model.matrix.run();
      for (let turn = 0; turn < 6 && model.matrix.getSnapshot().state._tag !== "Held"; turn += 1) {
        yield* settleTurns;
        yield* frame.fire;
      }
      assert.strictEqual(held(model).result.measured.source._tag, "Live");
      assert.deepStrictEqual(held(model).stale, []);

      model.matrix.setQuestion({ ...askAlice, typed: [alice, ...many(120)] });
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Running" && state.done === 50);
      model.matrix.stop();
      assert.deepStrictEqual(held(model).stale, []);
      assert.strictEqual(held(model).result.measured.source._tag, "Fixtures");
    }),
  );

  it.effect("MS39 a who-can run on Live reaches the host's ports, and what it captured is the matrix's next snapshot", () =>
    Effect.gen(function* () {
      const host = hostPorts();
      const model = yield* dockModelOf({ catalogue: clearanceCatalogue, ports: host.ports, grants: grantedWhoCan });
      yield* TestClock.adjust("6 seconds");
      model.matrix.setQuestion(askAlice);
      model.matrix.chooseSource("Live");
      model.whoCan.run();
      yield* untilWhoCan(model, ({ state }) => state._tag === "Held");

      assert.isAbove(host.attributes.calls.length, 0);
      assert.isTrue(snapshotOffered(model));
      model.matrix.chooseSource("Snapshot");
      assert.strictEqual(model.matrix.getSnapshot().source.capturedAt, 6_000);
    }),
  );
});
