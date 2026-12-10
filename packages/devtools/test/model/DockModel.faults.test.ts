/**
 * The faults as a member of the dock model (ADR-QD-248, BEH-QD-1031, BEH-QD-1032, INV-QD-500, INV-QD-504, DVEXR-04): one store
 * that the matrix, who-can and the Simulator read and record, and that no evidence run reads.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as HashMap from "effect/HashMap";
import * as Layer from "effect/Layer";
import * as Scope from "effect/Scope";
import {
  allOf,
  anyOf,
  attributeResolverPort,
  currentSubjectLayer,
  Decided,
  eq,
  evaluate,
  EvaluationServicesNone,
  hasAttribute,
  hasRole,
  literal,
  makeSubject,
  PortReply,
  portsLayer,
  recordingPort,
  scriptedPort,
  toJson,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { makeDockModel } from "../../src/model/DockModel.ts";
import type { DockModel } from "../../src/model/DockModel.ts";
import { exportTest, ExportSource } from "../../src/model/ExportTest.ts";
import { faultsText } from "../../src/model/FaultsText.ts";
import { Grant, grantsOf } from "../../src/model/Grants.ts";
import { matrixText } from "../../src/model/MatrixText.ts";
import { InjectedFault, PortFault } from "../../src/model/PortFaults.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { sourceFromRecords } from "../../src/model/Source.ts";
import { entryKey } from "../../src/model/Timeline.ts";
import { WhoCanState } from "../../src/model/WhoCanSession.ts";
import { whoCanText } from "../../src/model/WhoCanText.ts";
import { dockModelOf } from "../builtFeeds.ts";
import { decisionRecord, settleTurns } from "../helpers.ts";
import { askEdit, editCatalogue, needsClearance, untilMatrix, untilWhoCan } from "../matrixFixtures.ts";
import { recorded } from "../replayFixtures.ts";
import { ran } from "../simulationFixtures.ts";
import type { Catalogue } from "../../src/model/Catalogue.ts";
import type { MatrixState } from "../../src/model/MatrixSession.ts";

const clearanceCatalogue: Catalogue = { policies: { clearance: needsClearance } };
const askAlice = { ...askEdit, typed: [makeSubject({ id: "alice" })], actions: ["read"] };

const held = (model: { readonly matrix: { readonly getSnapshot: () => { readonly state: MatrixState } } }) => {
  const { state } = model.matrix.getSnapshot();
  if (state._tag !== "Held") throw new Error(`expected Held, read ${state._tag}`);
  return state;
};

const grantedBoth = grantsOf((capability) => (capability === "whoCan" || capability === "remedies" ? Grant.Granted() : Grant.NotGranted()));

/** The injected fault a failed cell or outcome was raised by, whether the port failed with it or died with it. */
const injectedIn = (error: unknown): unknown => {
  const cause = typeof error === "object" && error !== null && "cause" in error ? error.cause : undefined;
  return Cause.isCause(cause) ? Cause.squash(cause) : cause;
};

/** A host whose attribute port answers a clearance of 5, counting every call it is asked. */
const hostPorts = () => {
  const attributes = recordingPort(attributeResolverPort, scriptedPort(attributeResolverPort, () => PortReply.answer(5), "host").layer);
  return { attributes, ports: portsLayer({ AttributeResolver: attributes.layer }) };
};

/** One fault for each port, of each kind, so arming them all covers every port and every fault. */
const ALL_FAULTS = [
  ["AttributeResolver", PortFault.Fail()],
  ["RelationshipResolver", PortFault.Kill()],
  ["DecisionHistory", PortFault.Timeout({ after: Duration.seconds(5) })],
  ["SignatureHistory", PortFault.Slow({ by: Duration.seconds(2) })],
  ["CustomPredicate", PortFault.Fail()],
] as const;

const armAll = (model: DockModel): void => {
  for (const [port, fault] of ALL_FAULTS) model.faults.arm(port, fault);
};

describe("a dock model's faults", () => {
  // The tracer: one armed fault reaches a matrix run through the one store, and the result says it ran under it.
  it.effect("a fault armed in the model fails the matrix's cells with the injected cause, and the result says it was measured under it", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: clearanceCatalogue });
      assert.isTrue(HashMap.isEmpty(model.faults.getSnapshot()));
      model.faults.arm("AttributeResolver", PortFault.Fail());
      model.matrix.setQuestion(askAlice);
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held");

      const state = held(model);
      const [entry] = state.result.entries;
      assert.strictEqual(entry?.cell._tag, "Failed");
      assert.instanceOf(injectedIn(entry?.cell._tag === "Failed" ? entry.cell.error : undefined), InjectedFault);
      assert.isTrue(HashMap.has(state.result.measured.faults, "AttributeResolver"));
      assert.match(matrixText.measuredUnder(state.result.measured), /, faults: AttributeResolver fails\.$/);
      assert.deepStrictEqual(state.stale, []);
      // The row the bounds report: one fixed row, never a collection.
      assert.deepStrictEqual(model.bounds.getSnapshot().faults, { _tag: "Fixed" });
    }));
});

describe("the matrix plan under faults", () => {
  it.effect("a faulted plan says so, and a Slow under Live is refused with the model's sentence and runs nothing", () =>
    Effect.gen(function* () {
      const host = hostPorts();
      const model = yield* dockModelOf({ catalogue: clearanceCatalogue, ports: host.ports });
      model.matrix.setQuestion(askAlice);
      model.faults.arm("AttributeResolver", PortFault.Fail());
      const { plan, about } = model.matrix.getSnapshot();
      if (plan?._tag !== "Ready") throw new Error(`expected a Ready plan, read ${plan?._tag}`);
      assert.isTrue(matrixText.plan(plan, about).endsWith(" Under faults: AttributeResolver fails."));

      model.faults.arm("AttributeResolver", PortFault.Slow({ by: Duration.seconds(2) }));
      model.matrix.chooseSource("Live");
      const refused = model.matrix.getSnapshot().plan;
      if (refused?._tag !== "Refused") throw new Error(`expected Refused, read ${refused?._tag}`);
      assert.strictEqual(
        matrixText.refused(refused),
        "Slow replays an answer the dock holds: take a snapshot first, or disarm Slow on AttributeResolver.",
      );
      model.matrix.run();
      yield* settleTurns;
      assert.strictEqual(model.matrix.getSnapshot().state._tag, "Idle");
      assert.strictEqual(host.attributes.calls.length, 0);
    }));
});

describe("who can under faults", () => {
  it.effect("a Slow under Live is refused with the model's sentence and no candidate is evaluated", () =>
    Effect.gen(function* () {
      const host = hostPorts();
      const model = yield* dockModelOf({ catalogue: editCatalogue, ports: host.ports, grants: grantedBoth });
      model.matrix.setQuestion(askEdit);
      model.matrix.chooseSource("Live");
      model.faults.arm("AttributeResolver", PortFault.Slow({ by: Duration.seconds(2) }));

      const { plan } = model.whoCan.getSnapshot();
      if (plan?._tag !== "Refused") throw new Error(`expected Refused, read ${plan?._tag}`);
      assert.strictEqual(whoCanText.refused(plan), "Slow replays an answer the dock holds: take a snapshot first, or disarm Slow on AttributeResolver.");
      model.whoCan.run();
      yield* settleTurns;
      assert.strictEqual(model.whoCan.getSnapshot().state._tag, "Idle");
      assert.strictEqual(host.attributes.calls.length, 0);
    }));
});

describe("what changing the faults does to a held result", () => {
  it.effect("a matrix held under no faults is stale for port faults once one is armed, and current again when it is disarmed", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: clearanceCatalogue });
      model.matrix.setQuestion(askAlice);
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held");
      assert.deepStrictEqual(held(model).stale, []);

      model.faults.arm("AttributeResolver", PortFault.Fail());
      assert.deepStrictEqual(held(model).stale, ["faults"]);
      assert.include(matrixText.stale(held(model).stale), "port faults");

      model.faults.disarm("AttributeResolver");
      assert.deepStrictEqual(held(model).stale, []);
    }));

  it.effect("a matrix held under a fault is stale after a reset, told in one update, and keeps the faults it was measured under", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: clearanceCatalogue });
      model.faults.arm("AttributeResolver", PortFault.Fail());
      model.matrix.setQuestion(askAlice);
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held");
      assert.deepStrictEqual(held(model).stale, []);

      let heard = 0;
      model.matrix.subscribe(() => {
        heard += 1;
      });
      model.faults.reset();
      assert.deepStrictEqual(held(model).stale, ["faults"]);
      assert.strictEqual(heard, 1);
      assert.isTrue(HashMap.has(held(model).result.measured.faults, "AttributeResolver"));
    }));

  it.effect("who can runs under the armed faults, says so in its limits, and is stale once they change", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: editCatalogue, grants: grantedBoth });
      model.faults.arm("AttributeResolver", PortFault.Fail());
      model.matrix.setQuestion(askEdit);
      model.whoCan.run();
      yield* untilWhoCan(model, ({ state }) => state._tag === "Held");

      const { state } = model.whoCan.getSnapshot();
      if (!WhoCanState.$is("Held")(state)) throw new Error(`expected Held, read ${state._tag}`);
      assert.isTrue(HashMap.has(state.answer.measured.faults, "AttributeResolver"));
      const lines = state.answer.limits.flatMap((limit) => whoCanText.limitLines(limit)).map(({ text }) => text);
      assert.include(lines, "Measured under port faults: AttributeResolver fails. These answers are not what the live page would give.");
      const tags = state.answer.limits.map(({ _tag }) => _tag);
      assert.isAbove(tags.indexOf("FaultsActive"), tags.indexOf("CandidatesOnly"));
      assert.deepStrictEqual(state.stale, []);

      model.faults.reset();
      const after = model.whoCan.getSnapshot().state;
      assert.deepStrictEqual(WhoCanState.$is("Held")(after) ? after.stale : undefined, ["faults"]);
    }));

  it.effect("a who-can answer under no fault carries no FaultsActive limit", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: editCatalogue, grants: grantedBoth });
      model.matrix.setQuestion(askEdit);
      model.whoCan.run();
      yield* untilWhoCan(model, ({ state }) => state._tag === "Held");
      const { state } = model.whoCan.getSnapshot();
      if (!WhoCanState.$is("Held")(state)) throw new Error(`expected Held, read ${state._tag}`);
      assert.isFalse(state.answer.limits.some(({ _tag }) => _tag === "FaultsActive"));
    }));

  it.effect("the Simulator is asked under the armed faults, its result records them, and a change marks it stale", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: clearanceCatalogue });
      model.simulation.choosePolicy(needsClearance);
      // The clearance is the resolver's answer, asked for only on a subject miss, so a faulted resolver is what the run reads it through.
      const input: SimulationInput = { subject: { id: "alice" }, attributes: { clearance: 3 }, action: "read", resource: { id: "doc-1" } };
      model.simulation.edit(input);
      yield* ran(model.simulation);
      const plain = model.simulation.getSnapshot();
      assert.strictEqual(plain.run._tag === "Ran" ? plain.run.outcome._tag : undefined, "Decided");
      assert.isFalse(plain.stale);

      model.faults.arm("AttributeResolver", PortFault.Fail());
      assert.isTrue(model.simulation.getSnapshot().stale);
      yield* ran(model.simulation);
      const faulted = model.simulation.getSnapshot();
      if (faulted.run._tag !== "Ran") throw new Error(`expected Ran, read ${faulted.run._tag}`);
      assert.strictEqual(faulted.run.outcome._tag, "Failed");
      assert.instanceOf(injectedIn(faulted.run.outcome._tag === "Failed" ? faulted.run.outcome.error : undefined), InjectedFault);
      assert.isFalse(faulted.stale);
      assert.strictEqual(faultsText.underFaults(faulted.run.question.faults), "Under faults: AttributeResolver fails.");

      model.faults.reset();
      assert.isTrue(model.simulation.getSnapshot().stale);
    }));

  it.effect("a Slow under a Live Simulator source refuses the run, naming the port, and the host's port is never asked", () =>
    Effect.gen(function* () {
      const host = hostPorts();
      const model = yield* dockModelOf({ catalogue: clearanceCatalogue, ports: host.ports });
      model.simulation.choosePolicy(needsClearance);
      model.simulation.chooseSource("Live");
      model.faults.arm("AttributeResolver", PortFault.Slow({ by: Duration.seconds(2) }));
      model.simulation.run("Run");
      yield* settleTurns;

      const { run } = model.simulation.getSnapshot();
      if (run._tag !== "Refused") throw new Error(`expected Refused, read ${run._tag}`);
      assert.deepStrictEqual(
        [run.refusal._tag, run.refusal.reason],
        ["SlowNeedsAnAnswer", "Slow replays an answer the dock holds: take a snapshot first, or disarm Slow on AttributeResolver"],
      );
      assert.strictEqual(host.attributes.calls.length, 0);
    }));
});

describe("what empties the faults", () => {
  it.effect("closing the model's scope empties the store, and a model built next starts with none", () =>
    Effect.gen(function* () {
      const scope = yield* Scope.make();
      const model = yield* makeDockModel().pipe(Scope.provide(scope));
      armAll(model);
      assert.strictEqual(HashMap.size(model.faults.getSnapshot()), 5);

      yield* Scope.close(scope, Exit.void);
      assert.isTrue(HashMap.isEmpty(model.faults.getSnapshot()));

      // A new `subjectKey` and a reload each build a new model: the faults are the old model's, never the new one's.
      const next = yield* makeDockModel();
      assert.isTrue(HashMap.isEmpty(next.faults.getSnapshot()));
    }));
});

// The evidence runs. Each is the answer of an entry point that takes no fault set by type, run on a model with every fault armed
// in its store and on its twin with none, from the same setup.
const policy: Policy = anyOf([hasRole("admin"), allOf([hasRole("editor"), hasAttribute("dept", eq(literal("news")))])]);
const narrowed: Policy = hasRole("admin");
// The department is the resolver's answer, so every run below asks the attribute port, the first one a leaked fault would break.
const asked: SimulationInput = {
  subject: { id: "alice", roles: ["editor"] },
  attributes: { dept: "news" },
  action: "read",
  resource: { id: "doc-1" },
};

const deniedRecord = (evaluationId: string) =>
  evaluate(policy, {}).pipe(
    Effect.provide(Layer.mergeAll(currentSubjectLayer(makeSubject({ id: "bob", attributes: { dept: "sports" } })), EvaluationServicesNone)),
    Effect.map((decision) => decisionRecord({ evaluationId, policy, outcome: new Decided({ decision }) })),
  );

/** Resumes once `store` satisfies `done`: at once when it does, else on the notification that makes it so. */
const until = <A>(store: { readonly subscribe: (listener: () => void) => () => void; readonly getSnapshot: () => A }, done: (value: A) => boolean) =>
  Effect.callback<void>((resume) => {
    if (done(store.getSnapshot())) {
      resume(Effect.void);
      return;
    }
    const off = store.subscribe(() => {
      if (!done(store.getSnapshot())) return;
      off();
      resume(Effect.void);
    });
    return Effect.sync(off);
  });

/** The six evidence answers of one model, with every fault armed in its store when `armed`. */
const evidenceOf = (armed: boolean) =>
  Effect.gen(function* () {
    const allowed = yield* recorded(policy, asked, { evaluationId: "ev-allowed", at: 1_000 });
    const model = yield* dockModelOf({
      catalogue: { policies: { docs: policy } },
      source: sourceFromRecords([allowed]),
      grants: grantedBoth,
    });
    yield* settleTurns;
    if (armed) armAll(model);

    // 1. A pin's run.
    model.simulation.choosePolicy(policy);
    model.simulation.edit(asked);
    const pinned = model.pins.pinSimulator();
    yield* settleTurns;
    const rows = model.pins.getSnapshot().rows;

    // 2. The policy diff, and 3. the impact replay, over one draft.
    model.explorer.choose(policy);
    model.explorer.editJson(Effect.runSync(toJson(narrowed)));
    model.explorer.load();
    model.explorer.setView("Diff");
    model.policyDiff.run();
    yield* until(model.policyDiff, (state) => state._tag === "Done");
    model.impactReplay.run();
    yield* until(model.impactReplay, (state) => state._tag === "Done");

    // 4. An exported test's text.
    const [row] = rows;
    const exported = row === undefined ? undefined : yield* exportTest(ExportSource.Pin({ pin: row.pin }), { declared: { docs: policy } });

    // 5. Why-not's evaluate-all, and 6. a remedy verification, on a denial.
    model.timeline.accept(yield* deniedRecord("ev-denied"));
    const entry = model.timeline.getSnapshot().entries.find((candidate) => candidate.evaluationId === "ev-denied");
    if (entry === undefined) throw new Error("expected the denied row");
    model.dock.select(entryKey(entry));
    model.whyNot.evaluateAll();
    yield* until(model.whyNot, (state) => state._tag !== "Running");
    model.whyNot.verifyRemedies();
    yield* until(model.whyNot, (state) => state._tag !== "Running");
    const why = model.whyNot.getSnapshot();
    if (why._tag !== "Ready") throw new Error(`expected Ready, read ${why._tag}`);

    return {
      model,
      pinned: pinned?._tag,
      pin: rows.map(({ badge }) => badge),
      diff: model.policyDiff.getSnapshot(),
      replay: model.impactReplay.getSnapshot(),
      exported,
      evaluateAll: why.evaluated,
      remedies: why.report,
    };
  });

describe("evidence is unchanged with every fault armed in the store", () => {
  it.effect("a pin's run, the policy diff, impact replay, an exported test, why-not's evaluate-all and a remedy verification each equal the run with none", () =>
    Effect.gen(function* () {
      const plain = yield* evidenceOf(false);
      const faulted = yield* evidenceOf(true);

      assert.strictEqual(HashMap.size(faulted.model.faults.getSnapshot()), 5);
      assert.isTrue(HashMap.isEmpty(plain.model.faults.getSnapshot()));

      assert.strictEqual(plain.pinned, "Pinned");
      assert.deepStrictEqual(plain.pin.map(({ _tag }) => _tag), ["Allowed"]);
      assert.deepStrictEqual(faulted.pin, plain.pin, "a pin's run");

      assert.strictEqual(plain.diff._tag, "Done");
      assert.deepStrictEqual(faulted.diff, plain.diff, "the policy diff");

      assert.strictEqual(plain.replay._tag, "Done");
      assert.deepStrictEqual(faulted.replay, plain.replay, "impact replay");

      assert.strictEqual(plain.exported?._tag, "Exported");
      assert.deepStrictEqual(faulted.exported, plain.exported, "an exported test's text");

      assert.strictEqual(plain.evaluateAll?._tag, "Evaluated");
      assert.deepStrictEqual(faulted.evaluateAll, plain.evaluateAll, "why-not's evaluate-all");

      assert.strictEqual(plain.remedies?._tag, "Verified");
      // A remedy's edits are class values, so the comparison reads each remedy by what it says and what it ran.
      const remedySummary = (report: typeof plain.remedies) =>
        report?._tag === "Verified"
          ? { remedies: report.remedies.map(({ kind, branchRank, label, result, edits }) => ({ kind, branchRank, label, result, edits: edits.map((edit) => edit.label) })), skipped: report.skipped }
          : report;
      assert.deepStrictEqual(remedySummary(faulted.remedies), remedySummary(plain.remedies), "a remedy verification");

      // The same faulted model's own Simulator is changed by them: the comparisons above are not between runs that could not differ.
      yield* ran(faulted.model.simulation);
      const run = faulted.model.simulation.getSnapshot().run;
      assert.strictEqual(run._tag === "Ran" ? run.outcome._tag : undefined, "Failed");
    }));
});
