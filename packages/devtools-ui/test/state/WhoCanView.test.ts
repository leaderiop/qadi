/**
 * What the Who can view draws, as pure functions of the session's snapshot (ADR-QD-248, BEH-QD-1027, BEH-QD-1030, INV-QD-478,
 * INV-QD-499): the limits of the answer before the lists, a failure kept out of the denials, a row's disclosure keyed by its
 * candidate, remedies only where the model holds a plan, and the sentences a run's end and a withdrawal owe.
 */
import { describe, expect, it } from "vitest";
import * as HashMap from "effect/HashMap";
import { FAILURE_IS_NOT_A_DENIAL, MatrixCell, PortFault, WhoCan, WhoCanState, dockText, faultsText, matrixText, whoCanText } from "@qadi/devtools";
import type { CapturedAnswers } from "@qadi/devtools";
import { DetailBody } from "../../src/state/MatrixGrid.ts";
import { actionAt, resourceAt, toggleRow, whoCanAnnouncement, whoCanLayout, withdrawalAnnouncement } from "../../src/state/WhoCanView.ts";
import type { OpenRows, RemedyReaders, WhoCanSnapshot } from "../../src/state/WhoCanView.ts";
import { snapshotOf } from "../support/matrixSnapshot.ts";
import { answerOf, heldAnswer, whoCanSnapshot } from "../support/whoCanSnapshot.ts";
import { aliceCandidate, doc1 } from "../support/matrixGrid.ts";

const none: RemedyReaders = { plan: () => undefined, held: () => undefined };
const ready: WhoCanSnapshot["plan"] = { _tag: "Ready", candidates: 3, evaluations: 3, causesIO: false, ports: 0, maxPortCalls: 0 };
const noneOpen: OpenRows = new Set();
const candidatesOf = ({ allowed, denied, failed }: ReturnType<typeof answerOf>) => [...allowed, ...denied, ...failed].map((row) => row.candidate);
const layoutOf = (change: Partial<WhoCanSnapshot> = {}, opened: OpenRows = noneOpen, readers = none) => whoCanLayout(whoCanSnapshot(change), snapshotOf(), opened, readers);

describe("the run row", () => {
  it("offers the question's actions and resources valued by position, with the picked ones in effect", () => {
    const { action, resource } = layoutOf({ actions: ["read", "edit"], action: "edit", resources: [doc1, { id: "doc-2" }], resource: { id: "doc-2" } });
    expect([action.label, action.value, action.options.map(({ text }) => text)]).toEqual([dockText.whoCan.action, "1", ["read", "edit"]]);
    expect([resource.label, resource.value, resource.options.map(({ text }) => text)]).toEqual([dockText.whoCan.resource, "0", ["doc-1", "doc-2"]]);
  });

  it("reads a select's value back as the action or resource it names, and as nothing when it names none", () => {
    const who = whoCanSnapshot({ actions: ["read", "edit"], resources: [doc1] });
    expect([actionAt(who, "1"), actionAt(who, "5"), actionAt(who, "-1"), resourceAt(who, "0"), resourceAt(who, "")]).toEqual(["edit", undefined, undefined, doc1, undefined]);
  });

  it("is disabled and described by the not-ready sentence until the plan is ready", () => {
    const { run } = layoutOf({ plan: undefined, missing: ["action"] });
    expect([run.run.disabled, run.run.describedBy, run.plan.text]).toEqual([true, "plan", whoCanText.notReady(["action"])]);
    expect(run.noResult).toBe(whoCanText.noResult);
  });

  it("is enabled and states its cost when the plan is ready, and warns when the question is too large", () => {
    expect(layoutOf({ plan: ready }).run.run).toEqual({ text: dockText.whoCan.run(false), disabled: false, describedBy: undefined });
    const tooLarge: WhoCanSnapshot["plan"] = { _tag: "TooLarge", candidates: 300, bound: 200 };
    expect(layoutOf({ plan: tooLarge }).run.plan).toEqual({ text: whoCanText.tooLarge({ candidates: 300, bound: 200 }), warn: true });
  });

  it("holds the run button while a run is in flight and offers its progress and the stop beside it", () => {
    const { run } = layoutOf({ plan: ready, state: WhoCanState.Running({ done: 1, total: 3 }) });
    expect([run.run.disabled, run.run.describedBy, run.progress, run.stop]).toEqual([true, "progress", whoCanText.running({ done: 1, total: 3 }), dockText.whoCan.stop]);
  });

  it("says a run that could not finish in the failure's words, and keeps the no-result sentence", () => {
    const { run } = layoutOf({ plan: ready, state: WhoCanState.RunFailed({ error: "Defect" }) });
    expect(run.outcome).toEqual({ text: whoCanText.runFailed("Defect"), warn: true });
    expect(run.noResult).toBe(whoCanText.noResult);
  });

  it("says how many candidates a stopped run covered of how many it meant to", () => {
    const answer = answerOf();
    const { run } = layoutOf({ plan: ready, state: WhoCanState.Held({ answer, stale: [], partial: { of: 9 } }) });
    expect(run.outcome).toEqual({ text: whoCanText.stopped({ done: 3, total: 9 }), warn: false });
  });
});

describe("a plan that cannot run (WR-B-06)", () => {
  const tooLarge: WhoCanSnapshot["plan"] = { _tag: "TooLarge", candidates: 300, bound: 200 };
  const refused: WhoCanSnapshot["plan"] = { _tag: "Refused", reason: { _tag: "LiveWithoutPorts", reason: "The host gave no ports" } };

  it("says a refused plan in the refusal's own words, in warn, and holds the run button disabled and described by the plan", () => {
    const { run } = layoutOf({ plan: refused });
    expect(run.plan).toEqual({ text: whoCanText.refused({ reason: { _tag: "LiveWithoutPorts", reason: "The host gave no ports" } }), warn: true });
    expect(run.plan.text).toBe("The host gave no ports.");
    expect(run.run).toEqual({ text: dockText.whoCan.run(false), disabled: true, describedBy: "plan" });
  });

  it("holds the run button disabled for a question that is too large, and for none that is not ready", () => {
    expect(layoutOf({ plan: tooLarge }).run.run).toEqual({ text: dockText.whoCan.run(false), disabled: true, describedBy: "plan" });
    expect(layoutOf({ plan: undefined }).run.run.disabled).toBe(true);
    expect(layoutOf({ plan: { _tag: "NotReady", missing: ["candidate"] } }).run.run.disabled).toBe(true);
    expect(layoutOf({ plan: ready }).run.run.disabled).toBe(false);
  });
});

describe("the result", () => {
  const head = (change: Partial<WhoCanSnapshot> = {}, opened: OpenRows = noneOpen, readers = none) => {
    const layout = layoutOf({ state: heldAnswer(), ...change }, opened, readers);
    if (layout.head === undefined) throw new Error("expected a result");
    return layout.head;
  };

  it("has no result until a run holds one", () => {
    expect(layoutOf().head).toBeUndefined();
  });

  it("says the limits of the answer in its own panel, with three lists after it in the model's order", () => {
    const answer = answerOf();
    const { summary, limits, lists } = head({ state: heldAnswer(answer) });
    expect(summary).toBe(whoCanText.summary(answer));
    expect(limits.heading).toBe(whoCanText.limitsHeading);
    expect(lists.map(({ id }) => id)).toEqual(["allowed", "denied", "failed"]);
    expect(lists.map(({ heading }) => heading)).toEqual([
      whoCanText.allowedHeading(answer, false),
      whoCanText.deniedHeading(answer, false),
      whoCanText.failedHeading(answer, false),
    ]);
  });

  it("measures under what the answer says, and tags a stale answer with the stale sentence", () => {
    const answer = answerOf();
    const fresh = head({ state: heldAnswer(answer) });
    expect(fresh.tags).toEqual([]);
    expect(fresh.lines.map(({ text }) => text)).toContain(matrixText.measuredUnder(answer.measured));
    const stale = head({ state: WhoCanState.Held({ answer, stale: ["source"], partial: undefined }) });
    expect(stale.tags).toEqual([dockText.matrix.stale]);
    expect(stale.lines).toContainEqual({ text: whoCanText.stale(["source"]), warn: true });
  });

  it("takes the warn treatment for a failure or a miss, listed apart from the denials and never as one", () => {
    const [allowed, denied, failed] = head().lists;
    expect([allowed?.rows[0]?.tone, denied?.rows[0]?.tone, failed?.rows[0]?.tone]).toEqual(["allow", "deny", "error"]);
    expect([allowed?.rows[0]?.unanswered, denied?.rows[0]?.unanswered, failed?.rows[0]?.unanswered]).toEqual([false, false, true]);
  });

  it("states an empty list in the model's muted sentence, which claims no total", () => {
    const answer = answerOf({ allowed: [], denied: [], failed: [] });
    const [allowed, denied, failed] = head({ state: heldAnswer(answer) }).lists;
    expect([allowed?.empty, denied?.empty, failed?.empty]).toEqual([whoCanText.emptyAllowed(answer), whoCanText.emptyDenied, whoCanText.emptyFailed]);
    expect([allowed?.rows.length, denied?.rows.length, failed?.rows.length]).toEqual([0, 0, 0]);
  });
});

describe("a result that holds failures, a stop or a fault (WR-B-06, INV-QD-499)", () => {
  const failedRow = WhoCan.Failed({ candidate: aliceCandidate, error: { _tag: "AttributeResolveError" } });
  const withFailure = answerOf({ failed: [failedRow, WhoCan.NotCaptured({ candidate: aliceCandidate, port: "AttributeResolver" })] });
  const headOf = (state: WhoCanSnapshot["state"], opened: OpenRows = noneOpen) => {
    const { head } = whoCanLayout(whoCanSnapshot({ state }), snapshotOf(), opened, none);
    if (head === undefined) throw new Error("expected a result");
    return head;
  };

  it("says that candidates could not be answered, that a failure is not a denial, and warns", () => {
    const { lines } = headOf(heldAnswer(withFailure));
    expect(lines).toContainEqual({ text: whoCanText.failureLine(withFailure), warn: true });
    expect(whoCanText.failureLine(withFailure)).toBe("2 candidates could not be answered. A failure is not a denial.");
  });

  it("says nothing of a failure when none failed", () => {
    const { lines } = headOf(heldAnswer(answerOf({ failed: [] })));
    expect(lines.map(({ text }) => text)).not.toContain(whoCanText.failureLine(answerOf({ failed: [] })));
    expect(lines.every(({ text }) => !text.includes("could not be answered"))).toBe(true);
  });

  it("discloses a Failed row with the model's sentence and the note that a failure is not a denial, and a missed one as not captured", () => {
    const [, , failed] = headOf(heldAnswer(withFailure), new Set(withFailure.failed.map(({ candidate }) => candidate))).lists;
    const [failedBody, missedBody] = failed?.rows.map((row) => row.body) ?? [];
    expect(failedBody?._tag).toBe("Failed");
    expect(DetailBody.$is("Failed")(failedBody) ? [failedBody.sentence, failedBody.note] : []).toEqual([
      matrixText.cellName({ candidate: aliceCandidate, action: "edit", cell: MatrixCell.Failed({ error: { _tag: "AttributeResolveError" } }) }),
      FAILURE_IS_NOT_A_DENIAL,
    ]);
    expect(missedBody?._tag).toBe("NotCaptured");
  });

  it("marks a Failed row unanswered, in the warn treatment, and offers it no remedies", () => {
    const [, , failed] = headOf(heldAnswer(withFailure), new Set(withFailure.failed.map(({ candidate }) => candidate))).lists;
    expect(failed?.rows.map((row) => [row.tone, row.unanswered, row.remedies])).toEqual([["error", true, undefined], ["error", true, undefined]]);
  });

  it("heads each list as partial after a stop, and not otherwise", () => {
    const answer = answerOf();
    const stopped = headOf(WhoCanState.Held({ answer, stale: [], partial: { of: 9 } }));
    expect(stopped.lists.map(({ heading }) => heading)).toEqual([
      whoCanText.allowedHeading(answer, true),
      whoCanText.deniedHeading(answer, true),
      whoCanText.failedHeading(answer, true),
    ]);
    expect(stopped.lists.every(({ heading }) => heading.endsWith(", partial"))).toBe(true);
    expect(headOf(heldAnswer(answer)).lists.some(({ heading }) => heading.includes("partial"))).toBe(false);
  });

  it("states the faults the answer was measured under, from the answer and not from what is armed now", () => {
    const faults = HashMap.fromIterable([["AttributeResolver", PortFault.Fail()]] as const);
    const answer = answerOf({ measured: { ...answerOf().measured, faults } });
    expect(headOf(heldAnswer(answer)).lines[0]).toEqual({ text: faultsText.underFaults(faults), warn: true });
  });

  it("holds exactly the measured-under line for an answer with no faults, no failure and nothing stale", () => {
    const answer = answerOf({ failed: [] });
    expect(headOf(heldAnswer(answer)).lines).toEqual([{ text: matrixText.measuredUnder(answer.measured), warn: false }]);
  });
});

describe("a row's disclosure", () => {
  const answer = answerOf();
  const rowsOf = (opened: OpenRows, readers = none) => {
    const layout = whoCanLayout(whoCanSnapshot({ state: heldAnswer(answer) }), snapshotOf(), opened, readers);
    return layout.head?.lists.flatMap(({ rows }) => rows) ?? [];
  };

  it("is shut by default, with the show label and nothing under it", () => {
    for (const row of rowsOf(new Set())) {
      expect([row.open, row.disclosure, row.body, row.remedies]).toEqual([false, whoCanText.disclosure.show, undefined, undefined]);
      expect(row.openInSimulator).toBe(whoCanText.openInSimulator);
    }
  });

  it("opens the rows whose candidates the viewer opened, and explains the decision each already holds", () => {
    const [allowed, denied, failed] = candidatesOf(answer);
    if (allowed === undefined || denied === undefined || failed === undefined) throw new Error("expected three candidates");
    const [first, second, third] = rowsOf(new Set([allowed, denied, failed]));
    expect([first?.open, second?.open, third?.open]).toEqual([true, true, true]);
    expect(first?.disclosure).toBe(whoCanText.disclosure.hide);
    expect([first?.body?._tag, second?.body?._tag, third?.body?._tag]).toEqual(["Explained", "Explained", "NotCaptured"]);
    expect(DetailBody.$is("NotCaptured")(third?.body) ? third.body.sentence : undefined).toBe(matrixText.detail.notCaptured("AttributeResolver"));
  });

  it("seeds the Simulator with the candidate, the view's action and resource and the source that answered", () => {
    const [first] = rowsOf(new Set());
    expect(first?.seed).toEqual({
      policy: answer.measured.question.policy,
      candidate: answer.allowed[0]?.candidate,
      action: "edit",
      resource: doc1,
      source: "Fixtures",
    });
  });

  it("hands the Simulator the answers a snapshot row was measured on (WR-A-04)", () => {
    const answers: CapturedAnswers = Object.create(null);
    const taken = answerOf({ measured: { ...answer.measured, question: { ...answer.measured.question, source: { _tag: "Snapshot", answers } } } });
    const layout = whoCanLayout(whoCanSnapshot({ state: heldAnswer(taken) }), snapshotOf(), new Set(), none);
    const rows = layout.head?.lists.flatMap((list) => list.rows) ?? [];
    expect(rows.map((row) => row.seed.capture === answers)).toEqual([true, true, true]);
    expect(rowsOf(new Set()).map((row) => row.seed.capture)).toEqual([undefined, undefined, undefined]);
  });

  it("holds remedies for a denied row only, and only where the model holds a plan for it", () => {
    const candidates = candidatesOf(answer);
    const readers: RemedyReaders = {
      plan: () => ({ runs: 2, causesIO: false }),
      held: () => undefined,
    };
    const opened: OpenRows = new Set(candidates);
    const [first, second, third] = rowsOf(opened, readers);
    expect([first?.remedies, third?.remedies]).toEqual([undefined, undefined]);
    expect(second?.remedies?.button?.disabled).toBe(false);
    expect(rowsOf(opened, none)[1]?.remedies).toBeUndefined();
  });
});

describe("the row toggle", () => {
  it("opens a shut row, shuts an open one, and leaves the set it was given alone", () => {
    const candidate = answerOf().allowed[0]?.candidate;
    if (candidate === undefined) throw new Error("expected a candidate");
    const empty: OpenRows = new Set();
    const opened = toggleRow(empty, candidate);
    expect([opened.has(candidate), empty.size, toggleRow(opened, candidate).has(candidate)]).toEqual([true, 0, false]);
  });
});

describe("what a run's end and a withdrawal owe", () => {
  it("announces a finished run's summary, a stopped run's sentence and a failure, and nothing for a run in flight", () => {
    const answer = answerOf();
    expect(whoCanAnnouncement(WhoCanState.Idle())).toBeUndefined();
    expect(whoCanAnnouncement(WhoCanState.Running({ done: 0, total: 1 }))).toBeUndefined();
    expect(whoCanAnnouncement(WhoCanState.Held({ answer, stale: [], partial: undefined }))).toBe(whoCanText.finishedAnnounced(answer));
    expect(whoCanAnnouncement(WhoCanState.Held({ answer, stale: [], partial: { of: 4 } }))).toBe(whoCanText.stoppedAnnounced);
    expect(whoCanAnnouncement(WhoCanState.RunFailed({ error: "Defect" }))).toBe(whoCanText.runFailed("Defect"));
  });

  it("owes the cleared sentence only when a held result was dropped by the grant going", () => {
    const held = whoCanSnapshot({ state: heldAnswer() });
    const gone = whoCanSnapshot({ offered: false, state: WhoCanState.Idle() });
    expect(withdrawalAnnouncement(held, gone)).toBe(whoCanText.clearedAnnounced);
    expect(withdrawalAnnouncement(whoCanSnapshot(), gone)).toBeUndefined();
    expect(withdrawalAnnouncement(held, held)).toBeUndefined();
    expect(withdrawalAnnouncement(gone, gone)).toBeUndefined();
  });
});
