/**
 * The permissions matrix (BEH-QD-1022, BEH-QD-1023, BEH-QD-1024, DVEXR-01).
 *
 * A cell is a decision core made, so the tracer's claim is checked against core's own `evaluate` under the same subject and
 * the same sealed environment, and not against an expectation its author wrote down. The rest pins the closed cell, the plan
 * before the run, the order, the chunking and the two projections.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as HashMap from "effect/HashMap";
import * as Layer from "effect/Layer";
import * as Predicate from "effect/Predicate";
import {
  allOf,
  attributeResolverPort,
  currentSubjectLayer,
  evaluate,
  evaluationEnvironment,
  fixturePortsLayer,
  gte,
  hasAttribute,
  hasPermission,
  hasRelationship,
  makeSubject,
  obligation,
  obliged,
  permission,
  PortReply,
  portsLayer,
  recordingPort,
  role,
  scriptedPort,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { emptyAnswers } from "../../src/model/Capture.ts";
import { CandidateSubject, subjectOf } from "../../src/model/Candidates.ts";
import { Grant } from "../../src/model/Grants.ts";
import {
  accessMatrix,
  FieldCell,
  fieldsBySubjects,
  MATRIX_CELL_BOUND,
  MatrixCell,
  matrixPlan,
  subjectsByActions,
} from "../../src/model/Matrix.ts";
import type { MatrixOptions, MatrixQuestion, MatrixResult } from "../../src/model/Matrix.ts";
import { fixtures, live, prepareSource, snapshot } from "../../src/model/SimulationSource.ts";

const editorRole = role({ name: "editor", permissions: [permission("docs", "edit"), permission("docs", "read")] });
const readerRole = role({ name: "reader", permissions: [permission("docs", "read")] });
const mayEdit: Policy = hasPermission(permission("docs", "edit"));
const needsClearance: Policy = hasAttribute("clearance", gte(1));
const options: MatrixOptions = {
  catalogue: { roles: [editorRole, readerRole] },
  grants: { remedies: Grant.NotGranted(), whoCan: Grant.NotGranted(), whyNot: Grant.NotGranted() },
};

const typed = (id: string) => CandidateSubject.Typed({ subject: makeSubject({ id }) });
const doc = (id: string) => ({ id });

const questionOf = (parts: Partial<MatrixQuestion>): MatrixQuestion => ({
  policy: mayEdit,
  candidates: [typed("alice")],
  actions: ["edit"],
  resources: [doc("doc-1")],
  source: fixtures,
  faults: HashMap.empty(),
  ...parts,
});

/** The one cell of a one-candidate, one-action, one-resource matrix. */
const onlyCell = (result: MatrixResult): MatrixCell => {
  const entry = result.entries[0];
  if (entry === undefined || result.entries.length !== 1) throw new Error("the matrix did not answer exactly one entry");
  return entry.cell;
};

/** A live source whose attribute port answers `reply`, counting its calls. */
const countingLive = (reply: PortReply<unknown>) => {
  const attributes = recordingPort(attributeResolverPort, scriptedPort(attributeResolverPort, () => reply, "live").layer);
  return { attributes, source: live(portsLayer({ AttributeResolver: attributes.layer })) };
};

describe("one cell end to end", () => {
  it.effect("is the decision core's evaluate makes for that candidate, action and resource, under the same seal", () =>
    Effect.gen(function* () {
      const candidate = CandidateSubject.Role({ role: editorRole });
      const resource = doc("doc-1");

      const result = yield* accessMatrix(questionOf({ candidates: [candidate], resources: [resource] }), options);
      const cell = onlyCell(result);
      if (cell._tag !== "Allow") return assert.fail(`the cell was ${cell._tag}, not an allow`);

      // The reference: `evaluate` for the same subject, action and resource, in an environment sealed the same way.
      const reference = yield* evaluate(mayEdit, { action: "edit", resource }).pipe(
        Effect.provide(
          Layer.merge(
            currentSubjectLayer(subjectOf(candidate)),
            evaluationEnvironment({ ports: fixturePortsLayer({}), idPrefix: "ref", clock: Layer.empty, shadow: "sealed" }),
          ),
        ),
      );
      assert.strictEqual(cell.decision._tag, reference._tag);
      assert.deepStrictEqual(cell.decision.trace, reference.trace);
      assert.deepStrictEqual(cell.fields, reference._tag === "Allow" ? reference.visibleFields : "denied");
      assert.isTrue(result.completed);
    }),
  );
});

describe("each cell state", () => {
  it.effect("a denial is Deny and holds its decision", () =>
    Effect.gen(function* () {
      const cell = onlyCell(yield* accessMatrix(questionOf({ candidates: [typed("alice")] }), options));
      if (cell._tag !== "Deny") return assert.fail(`the cell was ${cell._tag}`);
      assert.strictEqual(cell.decision._tag, "Deny");
      assert.strictEqual(cell.evaluationId, cell.decision.evaluationId);
    }),
  );

  it.effect("an allow with a duty is AllowWithObligation and names the duty", () =>
    Effect.gen(function* () {
      const audited = obligation("audit-edit");
      const result = yield* accessMatrix(
        questionOf({ policy: obliged(audited, mayEdit), candidates: [CandidateSubject.Role({ role: editorRole })] }),
        options,
      );
      const cell = onlyCell(result);
      if (cell._tag !== "AllowWithObligation") return assert.fail(`the cell was ${cell._tag}`);
      assert.deepStrictEqual(
        cell.obligations.map((duty) => duty.id),
        ["audit-edit"],
      );
      assert.isTrue(result.completed);
    }),
  );

  it.effect("a port that fails is Failed with its error, never a deny, and the matrix is not completed", () =>
    Effect.gen(function* () {
      const down = countingLive(PortReply.fail("down"));
      const result = yield* accessMatrix(
        questionOf({ policy: needsClearance, source: down.source, actions: ["read"] }),
        options,
      );
      const cell = onlyCell(result);
      if (cell._tag !== "Failed") return assert.fail(`the cell was ${cell._tag}`);
      assert.isTrue(Predicate.isTagged(cell.error, "AttributeResolveError"));
      assert.isFalse(result.completed);
      // The control: the failing port was reached, so the failure above is the port's and not the matrix's.
      assert.isAbove(down.attributes.calls.length, 0);
    }),
  );

  it.effect("a request the snapshot never saw is NotCaptured with its port, kept apart from Failed", () =>
    Effect.gen(function* () {
      const result = yield* accessMatrix(
        questionOf({ policy: needsClearance, source: snapshot(emptyAnswers), actions: ["read"] }),
        options,
      );
      const cell = onlyCell(result);
      if (cell._tag !== "NotCaptured") return assert.fail(`the cell was ${cell._tag}`);
      assert.strictEqual(cell.port, "AttributeResolver");
      assert.isFalse(result.completed);
    }),
  );

  it.effect("an outage the snapshot captured replays as Failed, and only a request it never saw is NotCaptured", () =>
    Effect.gen(function* () {
      const down = countingLive(PortReply.fail("down"));
      const prepared = prepareSource("Live", {
        ports: portsLayer({ AttributeResolver: down.attributes.layer }),
        capture: undefined,
      });
      if (prepared._tag !== "Ready" || prepared.captured === undefined) return assert.fail("the live source was not ready");
      const ask: MatrixQuestion = questionOf({ policy: needsClearance, actions: ["read"], source: prepared.source });
      yield* accessMatrix(ask, options);
      const answers = yield* prepared.captured;

      const replayed = onlyCell(yield* accessMatrix({ ...ask, source: snapshot(answers) }, options));
      assert.strictEqual(replayed._tag, "Failed");
      const stranger = onlyCell(yield* accessMatrix({ ...ask, candidates: [typed("bob")], source: snapshot(answers) }, options));
      assert.strictEqual(stranger._tag, "NotCaptured");
    }),
  );
});

describe("matrixPlan", () => {
  it("names each part the question lacks and nothing runs", () => {
    const nothing = matrixPlan(questionOf({ candidates: [], actions: [], resources: [] }));
    assert.deepStrictEqual(nothing, { _tag: "NotReady", missing: ["candidate", "action", "resource"] });
    assert.deepStrictEqual(matrixPlan(questionOf({ candidates: [] })), { _tag: "NotReady", missing: ["candidate"] });
    assert.deepStrictEqual(matrixPlan(questionOf({ actions: [] })), { _tag: "NotReady", missing: ["action"] });
    assert.deepStrictEqual(matrixPlan(questionOf({ resources: [] })), { _tag: "NotReady", missing: ["resource"] });
  });

  it.effect("refuses 201 candidates by 10 actions with the size it would need, and the run never enters", () =>
    Effect.gen(function* () {
      const watched = countingLive(PortReply.answer(5));
      const big = questionOf({
        policy: needsClearance,
        candidates: Array.from({ length: 201 }, (_, index) => typed(`u${String(index)}`)),
        actions: Array.from({ length: 10 }, (_, index) => `act-${String(index)}`),
        source: watched.source,
      });

      const plan = matrixPlan(big);
      assert.strictEqual(plan._tag, "TooLarge");
      if (plan._tag === "TooLarge") {
        assert.strictEqual(plan.cells, 2010);
        assert.strictEqual(plan.bound, MATRIX_CELL_BOUND);
      }

      const refused = yield* accessMatrix(big, options);
      assert.deepStrictEqual(refused.entries, []);
      assert.isFalse(refused.completed);
      assert.strictEqual(watched.attributes.calls.length, 0);

      // The bound is exact: 2,000 cells is a ready question, one more is not, and the same run does reach the port.
      const atBound = questionOf({ ...big, candidates: big.candidates.slice(0, 200) });
      assert.strictEqual(matrixPlan(atBound)._tag, "Ready");
      const ran = yield* accessMatrix(atBound, options);
      assert.strictEqual(ran.entries.length, 2000);
      assert.isAbove(watched.attributes.calls.length, 0);
    }),
  );

  it("states no I/O under fixtures and at most cells times ports under live", () => {
    const reads: Policy = allOf([needsClearance, hasRelationship("owner"), mayEdit]);
    const base = questionOf({
      policy: reads,
      candidates: [typed("a"), typed("b"), typed("c")],
      actions: ["edit", "read"],
      resources: [doc("doc-1"), doc("doc-2")],
    });

    const offline = matrixPlan(base);
    assert.deepStrictEqual(offline, {
      _tag: "Ready",
      candidates: 3,
      actions: 2,
      resources: 2,
      cells: 12,
      causesIO: false,
      ports: 2,
      maxPortCalls: 24,
    });

    const online = matrixPlan({ ...base, source: countingLive(PortReply.answer(1)).source });
    assert.strictEqual(online._tag, "Ready");
    if (online._tag === "Ready") {
      assert.isTrue(online.causesIO);
      assert.strictEqual(online.maxPortCalls, online.cells * online.ports);
    }

    // A policy that asks no port states none.
    const noPorts = matrixPlan(questionOf({}));
    assert.strictEqual(noPorts._tag === "Ready" ? noPorts.ports : -1, 0);
  });
});

describe("a run", () => {
  it.effect("answers entries by candidate, then action, then resource, in question order", () =>
    Effect.gen(function* () {
      const result = yield* accessMatrix(
        questionOf({
          candidates: [typed("alice"), typed("bob")],
          actions: ["edit", "read"],
          resources: [doc("doc-1"), doc("doc-2")],
        }),
        options,
      );
      assert.deepStrictEqual(
        result.entries.map((entry) => [subjectOf(entry.candidate).id, entry.action, entry.resource.id]),
        [
          ["alice", "edit", "doc-1"],
          ["alice", "edit", "doc-2"],
          ["alice", "read", "doc-1"],
          ["alice", "read", "doc-2"],
          ["bob", "edit", "doc-1"],
          ["bob", "edit", "doc-2"],
          ["bob", "read", "doc-1"],
          ["bob", "read", "doc-2"],
        ],
      );
      // Each cell is a row of its own: no two share an evaluation id.
      const ids = result.entries.flatMap((entry) => (entry.cell._tag === "Failed" || entry.cell._tag === "NotCaptured" ? [] : [entry.cell.evaluationId]));
      assert.strictEqual(new Set(ids).size, 8);
    }),
  );

  it.effect("gives the frame back and reports cells after every chunk of 50 candidates", () =>
    Effect.gen(function* () {
      const progress: Array<readonly [number, number]> = [];
      let frames = 0;
      const result = yield* accessMatrix(
        questionOf({
          candidates: Array.from({ length: 120 }, (_, index) => typed(`u${String(index)}`)),
          actions: ["edit", "read"],
        }),
        {
          ...options,
          frame: Effect.sync(() => {
            frames += 1;
          }),
          progress: (done, total) => progress.push([done, total]),
        },
      );
      assert.strictEqual(result.entries.length, 240);
      assert.deepStrictEqual(progress, [
        [100, 240],
        [200, 240],
        [240, 240],
      ]);
      assert.strictEqual(frames, 3);
    }),
  );

  it.effect("keeps no cell when interrupted between chunks", () =>
    Effect.gen(function* () {
      const atFrame = yield* Deferred.make<void>();
      const run = yield* Effect.forkChild(
        accessMatrix(questionOf({ candidates: Array.from({ length: 120 }, (_, index) => typed(`u${String(index)}`)) }), {
          ...options,
          frame: Deferred.succeed(atFrame, undefined).pipe(Effect.andThen(Effect.never)),
        }),
      );
      yield* Deferred.await(atFrame);
      const exit = yield* Fiber.interrupt(run).pipe(Effect.andThen(Fiber.await(run)));
      assert.isTrue(Exit.isFailure(exit));
    }),
  );

  it.effect("states what it was measured under: its question, source, grants and when", () =>
    Effect.gen(function* () {
      const question = questionOf({});
      const result = yield* accessMatrix(question, { ...options, capturedAt: 7 });
      assert.strictEqual(result.measured.question, question);
      assert.strictEqual(result.measured.source._tag, "Fixtures");
      assert.isFalse(result.measured.withDirectory);

      const held = yield* accessMatrix({ ...question, source: snapshot(emptyAnswers) }, { ...options, capturedAt: 7 });
      assert.deepStrictEqual(held.measured.source, { _tag: "Snapshot", capturedAt: 7 });
      const withDirectory = yield* accessMatrix(
        questionOf({ candidates: [CandidateSubject.Directory({ subject: makeSubject({ id: "d" }), seenInLog: false })] }),
        options,
      );
      assert.isTrue(withDirectory.measured.withDirectory);
    }),
  );
});

describe("the projections", () => {
  const hasFields = (...fields: ReadonlyArray<string>): Policy => hasPermission(permission("docs", "read"), { fields });

  const askedOf = (policy: Policy) =>
    accessMatrix(
      questionOf({
        policy,
        candidates: [
          CandidateSubject.Role({ role: editorRole }),
          CandidateSubject.Role({ role: readerRole }),
          CandidateSubject.NoRole(),
        ],
        actions: ["read", "edit"],
        resources: [doc("doc-1"), doc("doc-2")],
      }),
      options,
    );

  it.effect("subjectsByActions is one row per candidate and one cell per action for the chosen resource", () =>
    Effect.gen(function* () {
      const result = yield* askedOf(hasFields("title", "id"));
      const [first, second] = result.measured.question.resources;
      if (first === undefined || second === undefined) return assert.fail("the question lost its resources");

      const view = subjectsByActions(result, second);
      assert.deepStrictEqual(view.actions, ["read", "edit"]);
      assert.strictEqual(view.rows.length, 3);
      assert.deepStrictEqual(
        view.rows.map((row) => row.cells.map((cell) => cell._tag)),
        [
          ["Allow", "Allow"],
          ["Allow", "Allow"],
          ["Deny", "Deny"],
        ],
      );
      // Each cell is the entry the matrix answered for that resource.
      for (const row of view.rows) {
        for (const [at, cell] of row.cells.entries()) {
          const entry = result.entries.find(
            (e) => e.candidate === row.candidate && e.action === view.actions[at] && e.resource === second,
          );
          assert.strictEqual(entry?.cell, cell);
        }
      }
      assert.deepStrictEqual(subjectsByActions(result, doc("not-asked")).rows, []);
      assert.strictEqual(subjectsByActions(result, first).rows.length, 3);
    }),
  );

  it.effect("a stopped result draws its whole grid: the finished candidates as measured and every other cell as not run (WR-A-01)", () =>
    Effect.gen(function* () {
      const full = yield* askedOf(hasFields("title", "id"));
      const [first, second] = full.measured.question.resources;
      if (first === undefined || second === undefined) return assert.fail("the question lost its resources");
      // One candidate of three finished: four entries (two actions by two resources), as `onEntries` delivers them.
      const stopped: MatrixResult = { ...full, entries: full.entries.slice(0, 4), completed: false };

      const view = subjectsByActions(stopped, second);
      assert.strictEqual(view.rows.length, 3);
      assert.deepStrictEqual(
        view.rows.map((row) => row.cells.map((cell) => cell._tag)),
        [
          ["Allow", "Allow"],
          ["NotRun", "NotRun"],
          ["NotRun", "NotRun"],
        ],
      );
      // The finished cell is the entry the run measured, never a copy.
      assert.strictEqual(view.rows[0]?.cells[0], full.entries.find((e) => e.action === "read" && e.resource === second && e.candidate === view.rows[0]?.candidate)?.cell);

      const fields = fieldsBySubjects(stopped, "read", second);
      assert.deepStrictEqual(fields.fields, ["title", "id"]);
      assert.deepStrictEqual(
        fields.rows.map((row) => row.cells.map((cell) => cell._tag)),
        [
          ["Visible", "Visible"],
          ["NotRun", "NotRun"],
          ["NotRun", "NotRun"],
        ],
      );

      // Nothing finished: the grid is all not run. An entry count that is not whole candidates is a hand-built result and reads as empty.
      assert.deepStrictEqual(subjectsByActions({ ...full, entries: [], completed: false }, second).rows.map((row) => row.cells.map((cell) => cell._tag)), [
        ["NotRun", "NotRun"],
        ["NotRun", "NotRun"],
        ["NotRun", "NotRun"],
      ]);
      assert.deepStrictEqual(subjectsByActions({ ...full, entries: full.entries.slice(0, 3) }, second).rows, []);
      assert.deepStrictEqual(subjectsByActions({ ...full, entries: [...full.entries, ...full.entries.slice(0, 4)] }, second).rows, []);
    }),
  );

  it.effect("fieldsBySubjects orders columns by the policy's field order, then by name, and reads each cell", () =>
    Effect.gen(function* () {
      const result = yield* askedOf(hasFields("title", "id"));
      const [resource] = result.measured.question.resources;
      if (resource === undefined) return assert.fail("the question lost its resource");

      // Doctor one allow to show a name the policy never declared, and one to show nothing the others do, so every
      // ordering rule and every cell state is in one view of one action.
      const [editorEntry, readerEntry, noRoleEntry] = result.entries.filter((e) => e.action === "read" && e.resource === resource);
      if (editorEntry === undefined || readerEntry === undefined || noRoleEntry === undefined) return assert.fail("entries missing");
      const asAllow = (fields: ReadonlyArray<string> | undefined) =>
        editorEntry.cell._tag === "Allow"
          ? MatrixCell.Allow({ fields, evaluationId: editorEntry.cell.evaluationId, decision: editorEntry.cell.decision })
          : editorEntry.cell;
      const doctored: MatrixResult = {
        ...result,
        entries: result.entries.map((entry) =>
          entry === editorEntry
            ? { ...entry, cell: asAllow(["zulu", "title", "alpha"]) }
            : entry === readerEntry
              ? { ...entry, cell: asAllow(["id"]) }
              : entry === noRoleEntry
                ? { ...entry, cell: MatrixCell.NotCaptured({ port: "AttributeResolver" }) }
                : entry,
        ),
      };

      const view = fieldsBySubjects(doctored, "read", resource);
      assert.deepStrictEqual(view.fields, ["title", "id", "alpha", "zulu"]);
      assert.deepStrictEqual(
        view.rows.map((row) => row.cells.map((cell) => cell._tag)),
        [
          ["Visible", "Hidden", "Visible", "Visible"],
          ["Hidden", "Visible", "Hidden", "Hidden"],
          ["Unanswered", "Unanswered", "Unanswered", "Unanswered"],
        ],
      );
    }),
  );

  it.effect("a denial is NotAllowed, and an allow that shows every field is Visible in each declared column", () =>
    Effect.gen(function* () {
      const everything = yield* accessMatrix(
        questionOf({
          policy: allOf([hasFields("title", "id"), mayEdit]),
          candidates: [CandidateSubject.Role({ role: editorRole }), CandidateSubject.Role({ role: readerRole })],
          actions: ["read"],
        }),
        options,
      );
      const [resource] = everything.measured.question.resources;
      if (resource === undefined) return assert.fail("the question lost its resource");
      const view = fieldsBySubjects(everything, "read", resource);
      assert.deepStrictEqual(view.fields, ["title", "id"]);
      assert.deepStrictEqual(
        view.rows.map((row) => row.cells.map((cell) => cell._tag)),
        [
          ["Visible", "Visible"],
          ["NotAllowed", "NotAllowed"],
        ],
      );
      assert.isTrue(FieldCell.$is("NotAllowed")(view.rows[1]?.cells[0] ?? FieldCell.Visible()));
    }),
  );

  it.effect("no allowed candidate gives no columns, and an unknown action or resource gives nothing", () =>
    Effect.gen(function* () {
      const result = yield* askedOf(hasFields("title", "id"));
      const [resource] = result.measured.question.resources;
      if (resource === undefined) return assert.fail("the question lost its resource");

      const nobody = yield* accessMatrix(
        questionOf({ policy: mayEdit, candidates: [typed("alice")], actions: ["edit"] }),
        options,
      );
      const [asked] = nobody.measured.question.resources;
      if (asked === undefined) return assert.fail("the question lost its resource");
      assert.deepStrictEqual(fieldsBySubjects(nobody, "edit", asked).fields, []);

      assert.deepStrictEqual(fieldsBySubjects(result, "delete", resource), { fields: [], rows: [] });
      assert.deepStrictEqual(fieldsBySubjects(result, "read", doc("not-asked")), { fields: [], rows: [] });
    }),
  );
});
