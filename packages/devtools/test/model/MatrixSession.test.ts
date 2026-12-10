/**
 * The matrix session (ADR-QD-248, BEH-QD-1021, BEH-QD-1022, BEH-QD-1024, BEH-QD-1025, INV-QD-504, DVEXR-01): the source it
 * defaults to and never remembers, the directory it reads only under the who-can grant, what it says was measured under and
 * when that changed, the grant a withdrawal takes away, a stopped run's partial cells and an exact occupancy.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as TestClock from "effect/testing/TestClock";
import { attributeResolverPort, makeSubject, PortReply, portsLayer, recordingPort, scriptedPort } from "@qadi/core";
import { NO_FAULTS } from "../../src/model/PortFaults.ts";
import { CANDIDATE_BOUND, CandidateSubject } from "../../src/model/Candidates.ts";
import type { SubjectDirectory } from "../../src/model/Candidates.ts";
import type { Catalogue } from "../../src/model/Catalogue.ts";
import { Grant } from "../../src/model/Grants.ts";
import { EMPTY_DRAFT, candidateKeyOf } from "../../src/model/MatrixSession.ts";
import type { MatrixDraft, MatrixSession, MatrixState } from "../../src/model/MatrixSession.ts";
import { matrixText } from "../../src/model/MatrixText.ts";
import { OBSERVED_RESOURCE_BOUND } from "../../src/model/ObservedResources.ts";
import { sourceFromRecords } from "../../src/model/Source.ts";
import { dockModelOf } from "../builtFeeds.ts";
import { decisionRecord, settleTurns } from "../helpers.ts";
import { askEdit, editCatalogue, needsClearance, untilMatrix } from "../matrixFixtures.ts";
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
