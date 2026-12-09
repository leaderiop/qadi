/**
 * The replay seed upgrades the three features that read records (ADR-QD-247, BEH-QD-1010, INV-QD-495): a pin
 * made from a log row takes the seeded input when the seed reproduces the record, an export of that row
 * writes the seeded input with no stand-in for what the seed supplied, and the diff asks a recorded
 * question on the seeded input. A record whose seed does not reproduce it keeps the replay's own input and
 * its stand-ins in all three, and an erased value is never restored.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { allOf, anyOf, gte, hasAction, hasAttribute, hasNotActed, hasRole, not } from "@qadi/core";
import type { Policy } from "@qadi/core";
import { diffQuestions } from "../../src/model/DiffQuestions.ts";
import { makeExplorerSession } from "../../src/model/ExplorerSession.ts";
import { makeExternalStore } from "../../src/model/ExternalStore.ts";
import { exportTest, ExportSource } from "../../src/model/ExportTest.ts";
import { makePinSession } from "../../src/model/PinSession.ts";
import { policyDiff } from "../../src/model/PolicyDiff.ts";
import { policyDiffText } from "../../src/model/PolicyDiffText.ts";
import { replayInput } from "../../src/model/Replay.ts";
import { replaySeed } from "../../src/model/ReplaySeed.ts";
import { RemediesGrant } from "../../src/model/RemediesGrant.ts";
import { makeSimulationSession } from "../../src/model/SimulationSession.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { editorReads } from "../coverageFixtures.ts";
import { settleTurns } from "../helpers.ts";
import { memoryStorage } from "../pinSessionFixtures.ts";
import { decisionOf, recorded } from "../replayFixtures.ts";

const sessionOver = Effect.gen(function* () {
  const sightings = makeExternalStore([]);
  const { storage } = memoryStorage();
  const simulation = yield* makeSimulationSession({ sightings: [] });
  return yield* makePinSession({ storage, sightings, explorer: makeExplorerSession({ sightings: [] }), simulation });
});

/** Allowed because the attribute read 1, below 5; a seed holds no attributes, so it cannot reproduce the record. */
const clearanceBelow: Policy = not(hasAttribute("clearance", gte(5)));
const clearanceRead: SimulationInput = {
  subject: { id: "alice", attributes: { clearance: 1 } },
  action: "read",
};

describe("a pin from a log row", () => {
  it.effect("is pinned at once, then takes the seeded input under the same id, with no unseeded list", () =>
    Effect.gen(function* () {
      const session = yield* sessionOver;
      const entry = decisionOf(yield* recorded(hasRole("editor"), editorReads, { evaluationId: "ev-pin" }));

      const made = session.pinEntry(entry);
      if (made?._tag !== "Pinned") throw new Error("expected Pinned");
      // What the command answers is the replay's own pin: the role is a field the record does not carry.
      assert.isUndefined(made.pin.input.subject.roles);
      assert.isTrue(made.pin.unseeded?.includes("roles"));
      // The command has answered; the seed has not landed yet.
      assert.isUndefined(session.getSnapshot().rows[0]?.pin.input.subject.roles);
      yield* settleTurns;

      const [row] = session.getSnapshot().rows;
      assert.strictEqual(session.getSnapshot().rows.length, 1);
      assert.strictEqual(row?.pin.id, made.pin.id);
      assert.strictEqual(row?.pin.label, made.pin.label);
      assert.deepStrictEqual(row?.pin.origin, made.pin.origin);
      assert.deepStrictEqual(row?.pin.input.subject.roles, ["editor"]);
      assert.isUndefined(row?.pin.unseeded);
      assert.strictEqual(row?.badge._tag, "Allowed");
    }));

  it.effect("keeps the replay's input and its unseeded list when the seed does not reproduce the record", () =>
    Effect.gen(function* () {
      const session = yield* sessionOver;
      const entry = decisionOf(yield* recorded(clearanceBelow, clearanceRead, { evaluationId: "ev-keep" }));
      const replay = replayInput(entry);
      if (replay._tag !== "Replayable") throw new Error("expected Replayable");

      const made = session.pinEntry(entry);
      if (made?._tag !== "Pinned") throw new Error("expected Pinned");
      yield* settleTurns;

      const [row] = session.getSnapshot().rows;
      assert.deepStrictEqual(row?.pin.input, replay.input);
      assert.deepStrictEqual(row?.pin.unseeded, replay.unseeded.map(({ key }) => key));
    }));

  it.effect("leaves a pin the viewer edited to the viewer, and one removed removed", () =>
    Effect.gen(function* () {
      const session = yield* sessionOver;
      const first = decisionOf(yield* recorded(hasRole("editor"), editorReads, { evaluationId: "ev-a" }));
      const second = decisionOf(yield* recorded(hasRole("editor"), editorReads, { evaluationId: "ev-b" }));
      // No suspension between the commands and the edits: the seeds have not landed when the viewer acts.
      const edited = session.pinEntry(first);
      const removed = session.pinGate(second, "d-1");
      if (edited?._tag !== "Pinned" || removed?._tag !== "Pinned") throw new Error("expected Pinned");
      const typed: SimulationInput = { subject: { id: "alice", roles: ["viewer"] }, action: "read" };
      session.update(edited.pin.id, {
        policy: hasRole("editor"),
        input: typed,
        source: "Fixtures",
        name: undefined,
        origin: edited.pin.origin,
        unseeded: undefined,
      });
      session.unpin(removed.pin.id);
      yield* settleTurns;

      const rows = session.getSnapshot().rows;
      assert.deepStrictEqual(rows.map(({ pin }) => pin.id), [edited.pin.id]);
      assert.deepStrictEqual(rows[0]?.pin.input.subject.roles, ["viewer"]);
    }));
});

describe("an export of a log row", () => {
  it.effect("writes the seeded input, with no Unseeded placeholder, and reproduces the record", () =>
    Effect.gen(function* () {
      const entry = decisionOf(yield* recorded(hasRole("editor"), editorReads));
      const answer = yield* exportTest(ExportSource.Decision({ entry }));

      assert.strictEqual(answer._tag, "Exported");
      if (answer._tag !== "Exported") return;
      assert.deepStrictEqual(answer.placeholders, []);
      assert.isTrue(answer.reproduces);
      assert.match(answer.text, /roles: \[\s+"editor",?\s+\]/);
      assert.notInclude(answer.text, "Unseeded");
      assert.notInclude(answer.text, "it.effect.skip(");
    }));

  it.effect("keeps the placeholders of a record whose seed does not reproduce it", () =>
    Effect.gen(function* () {
      const entry = decisionOf(yield* recorded(clearanceBelow, clearanceRead));
      const answer = yield* exportTest(ExportSource.Decision({ entry }));

      assert.strictEqual(answer._tag, "Exported");
      if (answer._tag !== "Exported") return;
      assert.deepStrictEqual(
        answer.placeholders.map(({ kind }) => kind),
        Array(7).fill("Unseeded"),
      );
    }));

  it.effect("still writes a stand-in for a value the redaction erased (INV-QD-493)", () =>
    Effect.gen(function* () {
      const entry = decisionOf(
        yield* recorded(hasRole("editor"), { ...editorReads, resource: { id: "doc-1" } }, { erased: { text: 2, paths: ["note"] } }),
      );
      const answer = yield* exportTest(ExportSource.Decision({ entry }));

      assert.strictEqual(answer._tag, "Exported");
      if (answer._tag !== "Exported") return;
      assert.deepStrictEqual(
        answer.placeholders.map(({ name, path, kind }) => `${name} ${path} ${kind}`),
        ["stand_in_1 resource.note Erased"],
      );
    }));
});

describe("the diff's recorded questions", () => {
  const loaded: Policy = hasRole("editor");
  // A draft that drops the role requirement: it allows whoever asks to read.
  const draft: Policy = hasAction("read");

  const recordedQuestions = Effect.gen(function* () {
    const seeded = decisionOf(yield* recorded(loaded, editorReads, { evaluationId: "ev-seeded" }));
    const unseeded = decisionOf(yield* recorded(clearanceBelow, clearanceRead, { evaluationId: "ev-unseeded" }));
    return { seeded, unseeded };
  });

  it.effect("asks a seeded one as it was answered, so a draft that drops the requirement is no widening", () =>
    Effect.gen(function* () {
      const { seeded } = yield* recordedQuestions;
      const seed = yield* replaySeed(seeded);
      if (seed._tag !== "Calibrated") throw new Error("expected a Calibrated seed");
      const on = (seedOf?: () => SimulationInput) =>
        diffQuestions({ simulator: undefined, pins: [], records: [seeded], loaded, draft, grant: RemediesGrant.NotGranted(), seedOf }).questions.filter(
          ({ from }) => from === "Recorded",
        );

      // Without its seed the record is not a recorded question at all: asked bare, its subject would hold no role and the
      // draft would appear to widen for a subject the record shows already allowed.
      assert.deepStrictEqual(on(), []);

      // The question is built on the seed, so the question run is the question the row would name.
      const asked = on(() => seed.input);
      assert.strictEqual(asked.length, 1);
      assert.deepStrictEqual(asked[0]?.input, seed.input);
      const result = yield* policyDiff(loaded, draft, asked);
      if (result._tag !== "Diffed") throw new Error(`expected Diffed, got ${result._tag}`);
      assert.deepStrictEqual(result.widenings, []);
      assert.deepStrictEqual(result.narrowings, []);
      assert.strictEqual(result.evaluated, asked.length);
    }));

  it.effect("asks an unseeded one, behind the grant, as a synthesised question on the replay's input, and counts the same questions", () =>
    Effect.gen(function* () {
      const { unseeded } = yield* recordedQuestions;
      const set = diffQuestions({ simulator: undefined, pins: [], records: [unseeded], loaded: clearanceBelow, draft: hasAction("read"), grant: RemediesGrant.Granted() });
      const question = set.questions.find((one) => one.from === "Synthesised" && one.grants.length === 0);
      if (question === undefined) throw new Error("expected the bare synthesised question");
      const replay = replayInput(unseeded);
      if (replay._tag !== "Replayable") throw new Error("expected Replayable");
      assert.deepStrictEqual(question.input, replay.input);
      assert.isFalse(set.questions.some(({ from }) => from === "Recorded"));

      const result = yield* policyDiff(clearanceBelow, hasAction("read"), set.questions);
      if (result._tag !== "Diffed") throw new Error(`expected Diffed, got ${result._tag}`);
      assert.strictEqual(result.evaluated, set.questions.length);
    }));
});

describe("a record whose seed does not calibrate is never named as the recorded subject", () => {
  it.effect("an allowed record the source cannot reproduce reads as the subject holding nothing the record could show", () =>
    Effect.gen(function* () {
      const loaded: Policy = allOf([hasRole("editor"), hasNotActed("approve")]);
      const draft: Policy = anyOf([loaded, hasAction("read")]);
      const entry = decisionOf(
        yield* recorded(loaded, { subject: { id: "omar", roles: ["editor"] }, action: "read", resource: { id: "doc-1" }, history: [] }, { evaluationId: "ev-omar" }),
      );
      assert.strictEqual((yield* replaySeed(entry))._tag, "Unreplayable");

      const set = diffQuestions({ simulator: undefined, pins: [], records: [entry], loaded, draft, grant: RemediesGrant.Granted(), seedOf: () => undefined });
      const result = yield* policyDiff(loaded, draft, set.questions, { limits: set.limits });
      if (result._tag !== "Diffed") throw new Error(`expected Diffed, got ${result._tag}`);

      const words = result.widenings.map((row) => policyDiffText.subject(row.witness));
      // The row never says omar, who the record shows already allowed, gains access.
      assert.isFalse(words.includes("omar"));
      assert.isTrue(words.includes("omar, holding nothing the record could show"));
      assert.isFalse(result.widenings.some((row) => row.affected.some((one) => one._tag === "Known" && one.subjectId === "omar")));
    }));
});

describe("the diff's derived questions are built from a recorded question's seed", () => {
  // The newsroom setup: omar, an editor, published once; the draft also lets a reader publish.
  const loaded: Policy = hasRole("editor");
  const draft: Policy = anyOf([hasRole("editor"), hasRole("reader")]);
  const omar: SimulationInput = { subject: { id: "omar", roles: ["editor"] } };

  const seededSet = Effect.gen(function* () {
    const entry = decisionOf(yield* recorded(loaded, omar, { evaluationId: "ev-omar" }));
    const seed = yield* replaySeed(entry);
    if (seed._tag !== "Calibrated") throw new Error("expected a Calibrated seed");
    const set = diffQuestions({
      simulator: undefined,
      pins: [],
      records: [entry],
      loaded,
      draft,
      grant: RemediesGrant.Granted(),
      seedOf: () => seed.input,
    });
    return { set, seed };
  });

  it.effect("asks no strengthening of a subject the seed shows holding the editor role", () =>
    Effect.gen(function* () {
      const { set } = yield* seededSet;
      const readerOnly = set.questions.filter(
        ({ input }) => input.subject.id === "omar" && input.subject.roles?.length === 1 && input.subject.roles[0] === "reader",
      );
      assert.deepStrictEqual(readerOnly, []);
    }));

  it.effect("builds a weakening of the seeded subject, which holds the role it drops", () =>
    Effect.gen(function* () {
      const { set } = yield* seededSet;
      const weakened = set.questions.filter(({ from }) => from === "Weakening");
      assert.deepStrictEqual(
        weakened.map(({ input }) => [input.subject.id, input.subject.roles]),
        [["omar", []]],
      );
    }));

  it.effect("so the one widening's witness is the question with no subject behind it", () =>
    Effect.gen(function* () {
      const { set } = yield* seededSet;
      const result = yield* policyDiff(loaded, draft, set.questions);
      if (result._tag !== "Diffed") throw new Error(`expected Diffed, got ${result._tag}`);
      assert.deepStrictEqual(
        result.widenings.map(({ witness }) => [witness.from, witness.subjectId]),
        [["Synthesised", "synthesised"]],
      );
    }));
});
