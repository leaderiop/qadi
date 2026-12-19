/**
 * The matrix's sentences (ADR-QD-248, BEH-QD-1022, BEH-QD-1024, BEH-QD-1025, INV-QD-478): UI-SPEC's Access tables, verbatim,
 * for representative values in the singular and the plural, and none of them claims a total.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Duration from "effect/Duration";
import * as HashMap from "effect/HashMap";
import { makeSubject, obligation, role } from "@qadi/core";
import { NO_FAULTS, PortFault } from "../../src/model/PortFaults.ts";
import { CANDIDATE_BOUND, CandidateSubject, DirectoryState } from "../../src/model/Candidates.ts";
import { FieldCell, MatrixCell, MatrixPlan } from "../../src/model/Matrix.ts";
import type { MatrixEntry } from "../../src/model/Matrix.ts";
import { Grant, grantsOf } from "../../src/model/Grants.ts";
import { MeasuredSource } from "../../src/model/MeasuredUnder.ts";
import { matrixText } from "../../src/model/MatrixText.ts";
import type { PlanAbout, ReadyPlan } from "../../src/model/MatrixText.ts";
import { allow, deny } from "../helpers.ts";

const text = matrixText;

const editor = role({ name: "editor" });
const alice = makeSubject({ id: "alice" });
const candidates = {
  role: CandidateSubject.Role({ role: editor }),
  noRole: CandidateSubject.NoRole(),
  typed: CandidateSubject.Typed({ subject: alice }),
  directory: CandidateSubject.Directory({ subject: makeSubject({ id: "dora" }), seenInLog: true }),
};
const doc = { id: "doc-1" };

const cells = {
  allow: MatrixCell.Allow({ fields: undefined, evaluationId: "e1", decision: allow() }),
  owing: MatrixCell.AllowWithObligation({
    fields: undefined,
    obligations: [obligation("audit-edit"), obligation("notify-owner"), obligation("audit-edit")],
    evaluationId: "e2",
    decision: allow(),
  }),
  deny: MatrixCell.Deny({ evaluationId: "e3", decision: deny() }),
  failed: MatrixCell.Failed({ error: { _tag: "AttributeResolveError" } }),
  untagged: MatrixCell.Failed({ error: "boom" }),
  notCaptured: MatrixCell.NotCaptured({ port: "AttributeResolver" }),
};

const entry = (cell: MatrixCell, who = candidates.role): MatrixEntry => ({ candidate: who, action: "edit", resource: doc, cell });
const entriesOf = (...list: ReadonlyArray<MatrixCell>): ReadonlyArray<MatrixEntry> => list.map((cell) => entry(cell));

const ready = (parts: Partial<Omit<ReadyPlan, "_tag">> = {}): ReadyPlan =>
  MatrixPlan.Ready({ candidates: 3, actions: 2, resources: 4, cells: 24, causesIO: false, ports: 2, maxPortCalls: 48, ...parts });

const grants = grantsOf(() => Grant.NotGranted());

describe("the candidate phrase and the measured-under line", () => {
  it("MT1 each candidate reads as one phrase, and a directory subject's seen-in-the-log tag is its own text", () => {
    assert.strictEqual(text.candidate(candidates.role), "any subject holding role editor");
    assert.strictEqual(text.candidate(candidates.noRole), "a subject with no role");
    assert.strictEqual(text.candidate(candidates.typed), "alice (typed)");
    assert.strictEqual(text.candidate(candidates.directory), "dora (directory)");
    assert.strictEqual(text.seenInLog, "seen in the log");
  });

  it("MT2 a run reads in the page's zone to the second, a snapshot to the minute, and a directory question says so", () => {
    const base = { question: undefined, faults: NO_FAULTS, grants, catalogue: {}, withDirectory: false, ranAt: 1_700_000_000_000 };
    const fixturesLine = text.measuredUnder({ ...base, source: MeasuredSource.Fixtures() });
    assert.match(fixturesLine, /^Measured under: fixtures, run at \d\d:\d\d:\d\d, no faults\.$/);
    const liveLine = text.measuredUnder({ ...base, source: MeasuredSource.Live(), withDirectory: true });
    assert.match(liveLine, /^Measured under: live ports, read at \d\d:\d\d:\d\d, no faults, with directory subjects\.$/);
    const snapshotLine = text.measuredUnder({ ...base, source: MeasuredSource.Snapshot({ capturedAt: 1_700_000_000_000 }), ranAt: 1_800_000_000_000 });
    assert.match(snapshotLine, /^Measured under: the snapshot of \d\d:\d\d, no faults\.$/);
    // The snapshot is dated by its capture and a fixtures run by its read: the minute is the same instant's.
    const minute = /(\d\d:\d\d)/.exec(snapshotLine)?.[1];
    assert.strictEqual(/run at (\d\d:\d\d):\d\d/.exec(fixturesLine)?.[1], minute);
  });
});

describe("the question line", () => {
  it("MT1b reads the asked question back: the policy, then up to three resources by id, then how many more", () => {
    const docs = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `doc-${String(index + 1)}` }));
    assert.strictEqual(text.question({ policy: "docs.edit", resources: [doc] }), "Matrix for docs.edit on doc-1");
    assert.strictEqual(text.question({ policy: "docs.edit", resources: docs(2) }), "Matrix for docs.edit on doc-1 and doc-2");
    assert.strictEqual(text.question({ policy: "docs.edit", resources: docs(3) }), "Matrix for docs.edit on doc-1, doc-2 and doc-3");
    assert.strictEqual(text.question({ policy: "docs.edit", resources: docs(4) }), "Matrix for docs.edit on doc-1, doc-2, doc-3 and 1 more");
    assert.strictEqual(text.question({ policy: "docs.edit", resources: docs(1200) }), "Matrix for docs.edit on doc-1, doc-2, doc-3 and 1,197 more");
    assert.strictEqual(text.question({ policy: "docs.edit", resources: [] }), "Matrix for docs.edit");
    assert.strictEqual(text.question({ policy: "p", resources: [{ id: 7 }] }), 'Matrix for p on {"id":7}');
  });
});

describe("the result head", () => {
  it("MT3 the summary counts allowed and denied cells and keeps the singular", () => {
    assert.strictEqual(text.summary({ entries: entriesOf(cells.allow) }), "1 cell: 1 allowed, 0 denied.");
    assert.strictEqual(text.summary({ entries: entriesOf(cells.allow, cells.owing, cells.deny) }), "3 cells: 2 allowed, 1 denied.");
    assert.strictEqual(text.summary({ entries: [] }), "0 cells: 0 allowed, 0 denied.");
    const many = Array.from({ length: 1200 }, () => entry(cells.deny));
    assert.strictEqual(text.summary({ entries: many }), "1,200 cells: 0 allowed, 1,200 denied.");
  });

  it("MT4 the incomplete line appears with any unanswered cell, omits a part at zero and names the one tally the summary reads", () => {
    assert.strictEqual(text.incomplete({ entries: entriesOf(cells.allow, cells.deny) }), undefined);
    assert.strictEqual(
      text.incomplete({ entries: entriesOf(cells.allow, cells.failed) }),
      "1 cell could not be answered: 1 failed. This matrix is incomplete.",
    );
    assert.strictEqual(
      text.incomplete({ entries: entriesOf(cells.notCaptured, cells.notCaptured) }),
      "2 cells could not be answered: 2 not captured. This matrix is incomplete.",
    );
    assert.strictEqual(
      text.incomplete({ entries: entriesOf(cells.failed, cells.notCaptured, cells.notCaptured, cells.allow) }),
      "3 cells could not be answered: 1 failed, 2 not captured. This matrix is incomplete.",
    );
  });

  it("MT5 the not-captured fix depends on whether a live run can be made", () => {
    assert.strictEqual(text.notCapturedFix(true), "Run the matrix live once to capture them.");
    assert.strictEqual(text.notCapturedFix(false), "Take a new snapshot with a live run in the Simulator.");
  });

  it("MT2b a faulted run's line lists the faults in port order after the source, and a faulted plan ends with the Under faults line", () => {
    const faults = HashMap.set(
      HashMap.set(NO_FAULTS, "SignatureHistory", PortFault.Slow({ by: Duration.seconds(2) })),
      "AttributeResolver",
      PortFault.Fail(),
    );
    const base = { question: undefined, faults, grants, catalogue: {}, withDirectory: false, ranAt: 1_700_000_000_000, source: MeasuredSource.Fixtures() };
    assert.match(text.measuredUnder(base), /^Measured under: fixtures, run at \d\d:\d\d:\d\d, faults: AttributeResolver fails, SignatureHistory slow 2 s\.$/);
    const about: PlanAbout = { source: MeasuredSource.Fixtures(), chosen: false, withDirectory: false, faults };
    assert.isTrue(text.plan(ready({ causesIO: false }), about).endsWith(" Under faults: AttributeResolver fails, SignatureHistory slow 2 s."));
    assert.isFalse(text.plan(ready({ causesIO: false }), { ...about, faults: NO_FAULTS }).includes("Under faults"));
  });

  it("MT6 a stale result names what changed, joined with and, and gives the one fix", () => {
    assert.strictEqual(
      text.stale(["faults"]),
      "The port faults changed since this ran. Run the matrix again to read the current answer.",
    );
    assert.strictEqual(text.stale(["question"]), "The question changed since this ran. Run the matrix again to read the current answer.");
    assert.strictEqual(
      text.stale(["question", "source"]),
      "The question and source changed since this ran. Run the matrix again to read the current answer.",
    );
    assert.strictEqual(
      text.stale(["question", "source", "catalogue"]),
      "The question, source and catalogue changed since this ran. Run the matrix again to read the current answer.",
    );
  });

  it("MT7 a finished run is announced by its summary and the first sentence of the incomplete line, and a stop by its own", () => {
    assert.strictEqual(text.finishedAnnounced({ entries: entriesOf(cells.allow, cells.deny) }), "2 cells: 1 allowed, 1 denied.");
    assert.strictEqual(
      text.finishedAnnounced({ entries: entriesOf(cells.allow, cells.deny, cells.failed, cells.notCaptured) }),
      "4 cells: 1 allowed, 1 denied. 2 cells could not be answered.",
    );
    assert.strictEqual(text.finishedAnnounced({ entries: entriesOf(cells.failed) }), "1 cell: 0 allowed, 0 denied. 1 cell could not be answered.");
    assert.strictEqual(text.stoppedAnnounced, "Matrix stopped. The grid is partial.");
  });
});

describe("the plan and the run row", () => {
  const about = (parts: Partial<PlanAbout> = {}): PlanAbout => ({
    source: MeasuredSource.Fixtures(),
    chosen: false,
    withDirectory: false,
    ...parts,
  });

  it("MT8 a fixtures plan states the cost and no I/O, and gives its reason until the viewer chose it", () => {
    assert.strictEqual(
      text.plan(ready(), about()),
      "Run: 3 candidates × 2 actions × 4 resources = 24 evaluations, no I/O. Source: fixtures, because no snapshot is held.",
    );
    assert.strictEqual(
      text.plan(ready(), about({ chosen: true })),
      "Run: 3 candidates × 2 actions × 4 resources = 24 evaluations, no I/O.",
    );
    assert.strictEqual(
      text.plan(ready({ candidates: 1, actions: 1, resources: 1, cells: 1 }), about({ chosen: true })),
      "Run: 1 candidate × 1 action × 1 resource = 1 evaluation, no I/O.",
    );
  });

  it("MT9 a snapshot plan names the capture's minute, and its reason until the viewer chose it", () => {
    const snapshot = MeasuredSource.Snapshot({ capturedAt: 1_700_000_000_000 });
    assert.match(
      text.plan(ready(), about({ source: snapshot })),
      /^Run: 3 candidates × 2 actions × 4 resources = 24 evaluations, no I\/O: answers come from the snapshot of \d\d:\d\d\. Source: snapshot, because the Simulator holds one\.$/,
    );
    assert.match(
      text.plan(ready(), about({ source: snapshot, chosen: true })),
      /^Run: 3 candidates × 2 actions × 4 resources = 24 evaluations, no I\/O: answers come from the snapshot of \d\d:\d\d\.$/,
    );
  });

  it("MT10 a live plan states the port calls first, and the real data of real subjects when the directory is asked", () => {
    assert.strictEqual(
      text.plan(ready({ causesIO: true }), about({ source: MeasuredSource.Live(), chosen: true })),
      "Run live: 3 candidates × 2 actions × 4 resources = 24 evaluations. It reaches the host's ports: at most 48 port calls.",
    );
    assert.strictEqual(
      text.plan(ready({ causesIO: true, candidates: 1, actions: 1, resources: 1, cells: 1, maxPortCalls: 1 }), about({ source: MeasuredSource.Live(), withDirectory: true })),
      "Run live: 1 candidate × 1 action × 1 resource = 1 evaluation. It reaches the host's ports: at most 1 port call. These read real data about real subjects.",
    );
  });

  it("MT11 a question that is not ready names what to add, and a question past the bound names the count", () => {
    assert.strictEqual(text.notReady(["action", "resource"]), "Add an action and a resource to run the matrix.");
    assert.strictEqual(text.notReady(["candidate"]), "Add a candidate to run the matrix.");
    assert.strictEqual(text.notReady(["candidate", "action", "resource"]), "Add a candidate, an action and a resource to run the matrix.");
    assert.strictEqual(
      text.tooLarge({ cells: 2400, bound: 2000 }),
      "This matrix needs 2,400 evaluations; the dock runs at most 2,000. Remove candidates, actions or resources.",
    );
  });

  it("MT12 before, during and after a run the row says so, and a failure names its tag and that nothing changed", () => {
    assert.strictEqual(text.noResult, "Run the matrix to fill the grid. Nothing is evaluated until you press Run matrix.");
    assert.strictEqual(text.running({ done: 12, total: 24 }), "Evaluated 12 of 24.");
    assert.strictEqual(text.stopped({ done: 12, total: 24 }), "Stopped after 12 of 24 evaluations. The grid is partial.");
    assert.strictEqual(text.stopped({ done: 0, total: 1 }), "Stopped after 0 of 1 evaluation. The grid is partial.");
    assert.strictEqual(text.runFailed("Defect"), "The matrix could not finish: Defect. Nothing above was changed.");
  });
});

describe("the cells", () => {
  it("MT13 each cell's visible words are its tag, and an allow with a duty adds what it owes once for each kind", () => {
    assert.deepStrictEqual(text.cell(cells.allow), { tag: "ALLOW", owes: undefined });
    assert.deepStrictEqual(text.cell(cells.owing), { tag: "ALLOW", owes: "owes audit-edit, notify-owner" });
    assert.deepStrictEqual(text.cell(cells.deny), { tag: "DENY", owes: undefined });
    assert.deepStrictEqual(text.cell(cells.failed), { tag: "ERROR", owes: undefined });
    assert.deepStrictEqual(text.cell(cells.notCaptured), { tag: "NOT CAPTURED", owes: undefined });
  });

  it("MT14 each cell's accessible name states the candidate, the action, the cell's visible words first and the one outcome", () => {
    const named = (cell: MatrixCell) => text.cellName({ candidate: candidates.role, action: "edit", cell });
    assert.strictEqual(named(cells.allow), "any subject holding role editor, edit: ALLOW, allowed.");
    assert.strictEqual(named(cells.owing), "any subject holding role editor, edit: ALLOW, owes audit-edit, notify-owner, allowed.");
    assert.strictEqual(named(cells.deny), "any subject holding role editor, edit: DENY, denied.");
    assert.strictEqual(named(cells.failed), "any subject holding role editor, edit: ERROR, could not be answered, AttributeResolveError failed.");
    assert.strictEqual(named(cells.untagged), "any subject holding role editor, edit: ERROR, could not be answered, Defect failed.");
    assert.strictEqual(
      named(cells.notCaptured),
      "any subject holding role editor, edit: NOT CAPTURED, not captured, the snapshot holds no answer from AttributeResolver.",
    );
  });

  it("MT15 each field cell reads its glyph and word, and its accessible name says why a field is not shown", () => {
    assert.strictEqual(text.fieldCell(FieldCell.Visible()), "✓ visible");
    assert.strictEqual(text.fieldCell(FieldCell.Hidden()), "○ hidden");
    assert.strictEqual(text.fieldCell(FieldCell.NotAllowed()), "✕ not allowed");
    assert.strictEqual(text.fieldCell(FieldCell.Unanswered()), "! unanswered");
    const named = (cell: FieldCell) => text.fieldCellName({ candidate: candidates.typed, field: "title", cell });
    assert.strictEqual(named(FieldCell.Visible()), "alice (typed), field title: visible.");
    assert.strictEqual(named(FieldCell.Hidden()), "alice (typed), field title: hidden.");
    assert.strictEqual(named(FieldCell.NotAllowed()), "alice (typed), field title: not allowed, the action is denied.");
    assert.strictEqual(named(FieldCell.Unanswered()), "alice (typed), field title: unanswered, the decision failed or was not captured.");
  });

  it("MT16 the detail pane titles the selected cell and says what a miss in the snapshot means", () => {
    assert.strictEqual(text.detail.heading, "cell");
    assert.strictEqual(
      text.detail.title({ candidate: candidates.directory, action: "edit", resource: doc }),
      "dora (directory) · edit · doc-1",
    );
    assert.strictEqual(text.detail.title({ candidate: candidates.noRole, action: "read", resource: { name: "x" } }), 'a subject with no role · read · {"name":"x"}');
    assert.strictEqual(
      text.detail.notCaptured("AttributeResolver"),
      "Not captured: the snapshot holds no answer from AttributeResolver for this question. Run the matrix live once, or answer it with fixtures.",
    );
    assert.strictEqual(text.detail.open, "Open in Simulator");
    assert.strictEqual(text.detail.none, "Select a cell to see its explanation.");
  });

  it("MT16a the fields axis says in one sentence why it has no column: no candidate is allowed, or the allow narrows no field", () => {
    assert.strictEqual(text.noFields("edit", doc), "No candidate is allowed edit on doc-1, so there are no fields to show.");
    assert.strictEqual(
      text.allFields("edit", doc),
      "The policy narrows no field of doc-1 for edit: a candidate that is allowed sees every field.",
    );
    assert.strictEqual(text.noFields("read", { name: "x" }), 'No candidate is allowed read on {"name":"x"}, so there are no fields to show.');
  });

  it("MT17 the empty card names the missing policy and its one fix", () => {
    assert.deepStrictEqual(text.empty, {
      title: "No policy to ask about.",
      body: "The matrix asks one policy about subjects, actions and resources. The host's catalogue names no policy, and the Simulator holds none.",
      fix: "Fix: pass a catalogue to the dock's mount, or write a policy in the Simulator.",
    });
  });
});

describe("the directory", () => {
  const dora = makeSubject({ id: "dora" });

  it("MT18 each state of the host's directory has its sentence, the bound wording and the singular", () => {
    assert.strictEqual(text.directory(DirectoryState.NotLoaded()), "Directory subjects are not loaded.");
    assert.strictEqual(text.directory(DirectoryState.Loading()), "Loading directory subjects.");
    assert.strictEqual(text.directory(DirectoryState.Loaded({ subjects: [dora], omitted: 0 })), "1 directory subject loaded.");
    assert.strictEqual(text.directory(DirectoryState.Loaded({ subjects: [dora, dora, dora], omitted: 0 })), "3 directory subjects loaded.");
    assert.strictEqual(
      text.directory(DirectoryState.Loaded({ subjects: Array.from({ length: CANDIDATE_BOUND }, () => dora), omitted: 5 })),
      `${CANDIDATE_BOUND} of at least ${CANDIDATE_BOUND + 5} directory subjects loaded: the dock reads at most ${CANDIDATE_BOUND}.`,
    );
    assert.strictEqual(text.directory(DirectoryState.NoDirectory()), "The host gave no subject directory.");
  });

  it("MT19 a failed directory names its cause by tag, message or text, and says its subjects are left out", () => {
    const failed = (cause: unknown) => text.directory(DirectoryState.DirectoryFailed({ cause }));
    assert.strictEqual(failed({ _tag: "StoreDown" }), "The host's directory could not be read: StoreDown. Its subjects are left out.");
    assert.strictEqual(failed(new Error("timed out")), "The host's directory could not be read: timed out. Its subjects are left out.");
    assert.strictEqual(failed("Defect"), "The host's directory could not be read: Defect. Its subjects are left out.");
  });
});

const faulted = HashMap.set(NO_FAULTS, "AttributeResolver", PortFault.Timeout({ after: Duration.seconds(5) }));

describe("no sentence claims a total", () => {
  const refused = ["nobody else", "only these", "everyone", "complete"];

  /** Every output of every member, over every state a member can be given. */
  const outputs = (): ReadonlyArray<string> => {
    const everyCell = Object.values(cells);
    const sources = [MeasuredSource.Fixtures(), MeasuredSource.Snapshot({ capturedAt: 1_700_000_000_000 }), MeasuredSource.Live()];
    const plans = sources.flatMap((source) =>
      [true, false].flatMap((chosen) =>
        [true, false].map((withDirectory) => text.plan(ready({ causesIO: source._tag === "Live" }), { source, chosen, withDirectory })),
      ),
    );
    const dora = makeSubject({ id: "dora" });
    return [
      ...Object.values(candidates).map((who) => text.candidate(who)),
      text.seenInLog,
      text.question({ policy: "docs.edit", resources: [doc] }),
      text.question({ policy: "docs.edit", resources: [] }),
      ...sources.flatMap((source) =>
        [true, false].map((withDirectory) => text.measuredUnder({ question: undefined, source, faults: NO_FAULTS, grants, catalogue: {}, withDirectory, ranAt: 0 })),
      ),
      text.summary({ entries: entriesOf(...everyCell) }),
      text.summary({ entries: [] }),
      text.incomplete({ entries: entriesOf(...everyCell) }) ?? "",
      text.incomplete({ entries: entriesOf(cells.failed) }) ?? "",
      text.incomplete({ entries: entriesOf(cells.notCaptured) }) ?? "",
      text.notCapturedFix(true),
      text.notCapturedFix(false),
      text.stale(["question", "source", "faults", "catalogue"]),
      ...plans,
      ...sources.map((source) => text.plan(ready({ causesIO: source._tag === "Live" }), { source, chosen: false, withDirectory: false, faults: faulted })),
      text.measuredUnder({ question: undefined, source: MeasuredSource.Fixtures(), faults: faulted, grants, catalogue: {}, withDirectory: false, ranAt: 0 }),
      text.notReady(["candidate", "action", "resource"]),
      text.tooLarge({ cells: 2001, bound: 2000 }),
      text.noResult,
      text.running({ done: 1, total: 2 }),
      text.stopped({ done: 1, total: 2 }),
      text.runFailed("Defect"),
      ...everyCell.flatMap((cell) => [text.cell(cell).tag, text.cell(cell).owes ?? "", text.cellName({ candidate: candidates.typed, action: "edit", cell })]),
      ...[FieldCell.Visible(), FieldCell.Hidden(), FieldCell.NotAllowed(), FieldCell.Unanswered()].flatMap((cell) => [
        text.fieldCell(cell),
        text.fieldCellName({ candidate: candidates.typed, field: "title", cell }),
      ]),
      text.noFields("edit", doc),
      text.allFields("edit", doc),
      text.detail.heading,
      text.detail.title({ candidate: candidates.typed, action: "edit", resource: doc }),
      text.detail.notCaptured("AttributeResolver"),
      text.detail.open,
      text.detail.none,
      text.empty.title,
      text.empty.body,
      text.empty.fix,
      text.directory(DirectoryState.NotLoaded()),
      text.directory(DirectoryState.Loading()),
      text.directory(DirectoryState.Loaded({ subjects: [dora], omitted: 0 })),
      text.directory(DirectoryState.Loaded({ subjects: [dora], omitted: 3 })),
      text.directory(DirectoryState.DirectoryFailed({ cause: "x" })),
      text.directory(DirectoryState.NoDirectory()),
      text.finishedAnnounced({ entries: entriesOf(...everyCell) }),
      text.stoppedAnnounced,
    ];
  };

  it("MT20 no output says nobody else, only these, everyone or complete, whatever the case, outside the incomplete line's own word", () => {
    const all = outputs();
    assert.isAbove(all.length, 50);
    for (const sentence of all) {
      // `incomplete` is the one word that holds `complete`, and it says the opposite.
      const lowered = sentence.toLowerCase().replaceAll("incomplete", "");
      for (const word of refused) assert.notInclude(lowered, word, sentence);
    }
  });

  it("MT21 a matrix with an unanswered cell never reads whole: its incomplete line says so and the summary counts only answers", () => {
    const entries = entriesOf(cells.allow, cells.failed, cells.notCaptured);
    assert.strictEqual(text.summary({ entries }), "3 cells: 1 allowed, 0 denied.");
    assert.include(text.incomplete({ entries }) ?? "", "This matrix is incomplete.");
  });

  it("MT22 the refused-word check refuses a sentence that holds one, so a pass is not an empty search", () => {
    for (const word of refused) {
      const lowered = `This holds ${word.toUpperCase()}.`.toLowerCase().replaceAll("incomplete", "");
      assert.include(lowered, word);
    }
    // The one word that survives the strip is `complete` on its own, and `incomplete` does not.
    assert.notInclude("this matrix is incomplete.".replaceAll("incomplete", ""), "complete");
  });
});

describe("the observed resources' sentences (ADR-QD-248, BEH-QD-1030)", () => {
  it("MT30 states that the log named none, and counts what the select leaves out against its bound", () => {
    assert.strictEqual(matrixText.observed.none, "The log has named no resource with an id.");
    assert.strictEqual(matrixText.observed.omitted(1), "1 more resource is in the log: the dock lists at most 50.");
    assert.strictEqual(matrixText.observed.omitted(3), "3 more resources are in the log: the dock lists at most 50.");
  });
});
