/**
 * Who-can's sentences (ADR-QD-248, BEH-QD-1029, INV-QD-478, INV-QD-499): UI-SPEC's "Who can view" and "Who-can limits" tables,
 * verbatim, for representative values in the singular and the plural, and none of them claims a total.
 */
import { assert, describe, it } from "@effect/vitest";
import * as HashMap from "effect/HashMap";
import { hasPermission, makeSubject, obligation, permission, role } from "@qadi/core";
import { CANDIDATE_BOUND, CandidateSubject } from "../../src/model/Candidates.ts";
import { inspect } from "../../src/model/Inspect.ts";
import { NO_FAULTS, PortFault } from "../../src/model/PortFaults.ts";
import { MeasuredSource } from "../../src/model/MeasuredUnder.ts";
import { matrixText } from "../../src/model/MatrixText.ts";
import type { PlanAbout } from "../../src/model/MatrixText.ts";
import { WhoCan, WhoCanLimit, WhoCanPlan } from "../../src/model/WhoCan.ts";
import type { WhyNotBranch } from "../../src/model/WhyNot.ts";
import { whoCanText } from "../../src/model/WhoCanText.ts";
import type { WhoCanLists, WhoCanReadyPlan } from "../../src/model/WhoCanText.ts";
import { allow, deny, denyTrace } from "../helpers.ts";

const text = whoCanText;

const editor = role({ name: "editor" });
const alice = CandidateSubject.Typed({ subject: makeSubject({ id: "alice" }) });
const bob = CandidateSubject.Typed({ subject: makeSubject({ id: "bob" }) });
const carol = CandidateSubject.Role({ role: editor });

const branch = (parts: Partial<WhyNotBranch> = {}): WhyNotBranch => ({
  rank: 1,
  path: "$.anyOf[1]",
  label: "hasRelationship author-of",
  measured: false,
  denied: [],
  neverAsked: [],
  undetermined: [],
  blockedBy: [],
  evaluatedOnRequest: false,
  ...parts,
});
// A leaf is one node of a trace; the sentence counts them and reads no field of one.
const node = inspect(hasPermission(permission("docs", "edit")), denyTrace);
const leaf = (count: number) => Array.from({ length: count }, () => node);

const rows = {
  allowed: WhoCan.Allowed({
    candidate: alice,
    decision: allow(),
    fields: undefined,
    obligations: [],
    path: ["anyOf", "hasRole editor"],
  }),
  allowedExposing: WhoCan.Allowed({
    candidate: alice,
    decision: allow(),
    fields: ["title", "owner"],
    obligations: [obligation("audit-edit"), obligation("notify-owner"), obligation("audit-edit")],
    path: ["hasRole editor"],
  }),
  allowedNoPath: WhoCan.Allowed({ candidate: carol, decision: allow(), fields: [], obligations: [], path: [] }),
  denied: WhoCan.Denied({ candidate: bob, decision: deny(), closest: branch({ neverAsked: leaf(1) }) }),
  deniedTwo: WhoCan.Denied({ candidate: bob, decision: deny(), closest: branch({ denied: leaf(2), undetermined: leaf(1) }) }),
  deniedNone: WhoCan.Denied({ candidate: bob, decision: deny(), closest: undefined }),
  failed: WhoCan.Failed({ candidate: carol, error: { _tag: "AttributeResolveError" } }),
  untagged: WhoCan.Failed({ candidate: carol, error: "boom" }),
  notCaptured: WhoCan.NotCaptured({ candidate: carol, port: "AttributeResolver" }),
};

const lists = (parts: Partial<WhoCanLists> = {}): WhoCanLists => ({ allowed: [], denied: [], failed: [], ...parts });
const six = lists({
  allowed: [rows.allowed, rows.allowedExposing],
  denied: [rows.denied, rows.denied, rows.denied],
  failed: [rows.failed],
});

const ready = (parts: Partial<Omit<WhoCanReadyPlan, "_tag">> = {}): WhoCanReadyPlan =>
  WhoCanPlan.Ready({ candidates: 6, evaluations: 6, causesIO: false, ports: 2, maxPortCalls: 12, ...parts });

const about = (parts: Partial<PlanAbout> = {}): PlanAbout => ({ source: MeasuredSource.Fixtures(), chosen: false, withDirectory: false, ...parts });

describe("the list headings and the summary", () => {
  it("WCT1 the first list is headed Allowed among {n} candidates ({a}), never a bare who can", () => {
    // Six candidates, two of them allowed.
    assert.strictEqual(text.allowedHeading(six, false), "Allowed among 6 candidates (2)");
    assert.strictEqual(text.deniedHeading(six, false), "Denied (3)");
    assert.strictEqual(text.failedHeading(six, false), "Failed (1)");
    assert.strictEqual(text.allowedHeading(lists({ allowed: [rows.allowed] }), false), "Allowed among 1 candidate (1)");
  });

  it("WCT2 a stopped run's headings each carry partial", () => {
    assert.strictEqual(text.allowedHeading(six, true), "Allowed among 6 candidates (2), partial");
    assert.strictEqual(text.deniedHeading(six, true), "Denied (3), partial");
    assert.strictEqual(text.failedHeading(six, true), "Failed (1), partial");
  });

  it("WCT3 the summary counts from the three lists, so allowed, denied and failed add up to the candidates it names", () => {
    assert.strictEqual(text.summary(six), "2 of 6 candidates allowed, 3 denied.");
    assert.strictEqual(text.summary(lists({ allowed: [rows.allowed] })), "1 of 1 candidate allowed, 0 denied.");
    assert.strictEqual(text.summary(lists()), "0 of 0 candidates allowed, 0 denied.");
    const many = lists({ denied: Array.from({ length: 1200 }, () => rows.denied) });
    assert.strictEqual(text.summary(many), "0 of 1,200 candidates allowed, 1,200 denied.");
    // The failed list is in the candidates the summary names: 2 + 3 + 1 = 6.
    assert.strictEqual(text.summary(six).includes("of 6 candidates"), true);
  });

  it("WCT4 the failure line appears only with a failed row, and says a failure is not a denial", () => {
    assert.strictEqual(text.failureLine(lists()), undefined);
    assert.strictEqual(text.failureLine(six), "1 candidate could not be answered. A failure is not a denial.");
    assert.strictEqual(
      text.failureLine(lists({ failed: [rows.failed, rows.notCaptured] })),
      "2 candidates could not be answered. A failure is not a denial.",
    );
  });

  it("WCT5 an empty list is one sentence that names what was asked and claims no total", () => {
    assert.strictEqual(text.emptyAllowed(lists({ denied: [rows.denied, rows.denied] })), "No candidate among these 2 is allowed.");
    assert.strictEqual(text.emptyDenied, "No candidate among these is denied.");
    assert.strictEqual(text.emptyFailed, "No candidate failed.");
  });
});

describe("the rows", () => {
  it("WCT6 an allowed row names the way in, and says what it exposes and owes when it does", () => {
    assert.deepStrictEqual(text.allowedRow(rows.allowed), {
      tag: "ALLOW",
      candidate: "alice (typed)",
      rest: " — via anyOf › hasRole editor",
      detail: undefined,
    });
    assert.deepStrictEqual(text.allowedRow(rows.allowedExposing), {
      tag: "ALLOW",
      candidate: "alice (typed)",
      rest: " — via hasRole editor",
      detail: "exposing only title, owner · owes audit-edit, notify-owner",
    });
    assert.strictEqual(text.allowedRow(rows.allowedNoPath).rest, " — the way in is not disclosed.");
    assert.strictEqual(text.allowedRow(rows.allowedNoPath).detail, "exposing only no field");
  });

  it("WCT7 a denied row names the closest branch in why-not's words, or says the trace ranks none", () => {
    assert.deepStrictEqual(text.deniedRow(rows.denied), {
      tag: "DENY",
      candidate: "bob (typed)",
      rest: " — closest: hasRelationship author-of (never asked)",
    });
    assert.strictEqual(text.deniedRow(rows.deniedTwo).rest, " — closest: hasRelationship author-of (2 denied, could not be established)");
    assert.strictEqual(text.deniedRow(rows.deniedNone).rest, " — no closer branch: the trace ranks none.");
  });

  it("WCT8 a failed row says a failure is not a denial, and a missing capture names the port", () => {
    assert.deepStrictEqual(text.failedRow(rows.failed), {
      tag: "ERROR",
      candidate: "any subject holding role editor",
      rest: " — failed: AttributeResolveError. A failure is not a denial.",
    });
    assert.strictEqual(text.failedRow(rows.untagged).rest, " — failed: Defect. A failure is not a denial.");
    assert.deepStrictEqual(text.failedRow(rows.notCaptured), {
      tag: "NOT CAPTURED",
      candidate: "any subject holding role editor",
      rest: " — not captured: the snapshot holds no answer from AttributeResolver.",
    });
  });

  it("WCT9 a row's two controls read Show explanation and Hide explanation, and Open in Simulator", () => {
    assert.deepStrictEqual(text.disclosure, { show: "Show explanation", hide: "Hide explanation" });
    assert.strictEqual(text.openInSimulator, "Open in Simulator");
  });
});

describe("the limits", () => {
  it("WCT10 every limit has its line, a warning only where the table says so", () => {
    const lines = (limit: WhoCanLimit) => text.limitLines(limit);
    assert.deepStrictEqual(lines(WhoCanLimit.CandidatesOnly({ evaluated: 4, omitted: 0 })), [
      { text: "The dock evaluated 4 candidates. A subject not among them is not answered here.", warn: false },
    ]);
    assert.deepStrictEqual(lines(WhoCanLimit.CandidatesOnly({ evaluated: 1, omitted: 3 })), [
      { text: "The dock evaluated 1 candidate. A subject not among them is not answered here.", warn: false },
      { text: `3 more candidates were left out: the dock evaluates at most ${CANDIDATE_BOUND}.`, warn: true },
    ]);
    assert.strictEqual(lines(WhoCanLimit.CandidatesOnly({ evaluated: 1, omitted: 1 }))[1]?.text.startsWith("1 more candidate was left out"), true);
    assert.deepStrictEqual(lines(WhoCanLimit.DirectoryNotRead({ why: "NotAsked" })), [
      { text: "Directory subjects were not read. Load them in the question to include the host's real subjects.", warn: false },
    ]);
    assert.deepStrictEqual(lines(WhoCanLimit.DirectoryNotRead({ why: "NoDirectory" })), [
      { text: "The host gave no subject directory, so declared roles and typed subjects were evaluated instead.", warn: false },
    ]);
    assert.deepStrictEqual(lines(WhoCanLimit.DirectoryFailed({ cause: { _tag: "DirectoryDown" } })), [
      { text: "The host's directory could not be read (DirectoryDown), so its subjects were not evaluated.", warn: true },
    ]);
    assert.deepStrictEqual(lines(WhoCanLimit.CustomAnsweredByDefault()), [
      {
        text: "Custom predicates answered their fail-closed default, so access only a custom predicate grants is not seen here.",
        warn: false,
      },
    ]);
    assert.deepStrictEqual(lines(WhoCanLimit.ClockFixed()), [{ text: "Time and history checks were answered at a fixed clock.", warn: false }]);
    assert.deepStrictEqual(lines(WhoCanLimit.FaultsActive({ faults: HashMap.set(NO_FAULTS, "AttributeResolver", PortFault.Fail()) })), [
      {
        text: "Measured under port faults: AttributeResolver fails. These answers are not what the live page would give.",
        warn: true,
      },
    ]);
    assert.deepStrictEqual(lines(WhoCanLimit.NotCaptured({ count: 2 })), [
      { text: "2 candidates were not captured by the snapshot; they are listed under Failed.", warn: true },
    ]);
    assert.deepStrictEqual(lines(WhoCanLimit.NotCaptured({ count: 1 })), [
      { text: "1 candidate was not captured by the snapshot; it is listed under Failed.", warn: true },
    ]);
    assert.strictEqual(text.limitsHeading, "limits of this answer");
  });

  it("WCT11 a stale result names what changed, joined with and, and gives the one fix", () => {
    assert.strictEqual(text.stale(["faults"]), "The port faults changed since this ran. Run who can again to read the current answer.");
    assert.strictEqual(text.stale(["question"]), "The question changed since this ran. Run who can again to read the current answer.");
    assert.strictEqual(
      text.stale(["question", "source", "catalogue"]),
      "The question, source and catalogue changed since this ran. Run who can again to read the current answer.",
    );
  });
});

describe("the plan and the run row", () => {
  it("WCT12 a fixtures plan states the cost and no I/O, and gives its reason until the viewer chose it", () => {
    assert.strictEqual(text.plan(ready(), about()), "Run: 6 candidates = 6 evaluations, no I/O. Source: fixtures, because no snapshot is held.");
    assert.strictEqual(text.plan(ready(), about({ chosen: true })), "Run: 6 candidates = 6 evaluations, no I/O.");
    assert.strictEqual(text.plan(ready({ candidates: 1, evaluations: 1 }), about({ chosen: true })), "Run: 1 candidate = 1 evaluation, no I/O.");
  });

  it("WCT13 a snapshot plan names its capture time and a live plan states the most it can ask of the host's ports", () => {
    const snapshot = text.plan(ready(), about({ source: MeasuredSource.Snapshot({ capturedAt: 1_700_000_000_000 }), chosen: true }));
    assert.match(snapshot, /^Run: 6 candidates = 6 evaluations, no I\/O: answers come from the snapshot of \d\d:\d\d\.$/);
    assert.include(text.plan(ready(), about({ source: MeasuredSource.Snapshot({ capturedAt: 0 }) })), " Source: snapshot, because the Simulator holds one.");
    assert.strictEqual(
      text.plan(ready({ causesIO: true }), about({ source: MeasuredSource.Live(), chosen: true })),
      "Run live: 6 candidates = 6 evaluations. It reaches the host's ports: at most 12 port calls.",
    );
    assert.strictEqual(
      text.plan(ready({ causesIO: true, maxPortCalls: 1 }), about({ source: MeasuredSource.Live(), withDirectory: true })),
      "Run live: 6 candidates = 6 evaluations. It reaches the host's ports: at most 1 port call. These read real data about real subjects.",
    );
  });

  it("WCT14 a question that cannot run says what to add, or what the bound is", () => {
    assert.strictEqual(text.notReady(["candidate"]), "Add a candidate to run who can.");
    assert.strictEqual(text.notReady(["candidate", "action", "resource"]), "Add a candidate, an action and a resource to run who can.");
    assert.strictEqual(
      text.tooLarge({ candidates: 201, bound: CANDIDATE_BOUND }),
      "This who-can question needs 201 evaluations; the dock runs at most 200. Remove candidates.",
    );
    assert.strictEqual(text.noResult, "Run who can to fill the lists. Nothing is evaluated until you press Run who can.");
  });

  it("WCT15 running, stopped and failed read in candidates, and the announcements are the table's", () => {
    assert.strictEqual(text.running({ done: 50, total: 120 }), "Evaluated 50 of 120 candidates.");
    assert.strictEqual(text.running({ done: 0, total: 1 }), "Evaluated 0 of 1 candidate.");
    assert.strictEqual(text.stopped({ done: 50, total: 120 }), "Stopped after 50 of 120 candidates. The lists are partial.");
    assert.strictEqual(text.runFailed("PolicyEvaluationError"), "Who can could not finish: PolicyEvaluationError. Nothing above was changed.");
    assert.strictEqual(text.finishedAnnounced(lists({ allowed: [rows.allowed] })), "1 of 1 candidate allowed, 0 denied.");
    assert.strictEqual(text.finishedAnnounced(six), "2 of 6 candidates allowed, 3 denied. 1 could not be answered.");
    assert.strictEqual(text.stoppedAnnounced, "Who can stopped. The lists are partial.");
    assert.strictEqual(text.clearedAnnounced, "Who-can results were cleared: the who-can permission was withdrawn.");
  });
});

describe("no sentence claims a total", () => {
  const refused = ["nobody else", "only these", "everyone", "complete"];

  /** Every output of every member, over every state a member can be given, with the matrix's words it shares. */
  const outputs = (): ReadonlyArray<string> => {
    const sources = [MeasuredSource.Fixtures(), MeasuredSource.Snapshot({ capturedAt: 1_700_000_000_000 }), MeasuredSource.Live()];
    const plans = sources.flatMap((source) =>
      [true, false].flatMap((chosen) =>
        [true, false].map((withDirectory) => text.plan(ready({ causesIO: source._tag === "Live" }), { source, chosen, withDirectory })),
      ),
    );
    const limits = [
      WhoCanLimit.CandidatesOnly({ evaluated: 3, omitted: 0 }),
      WhoCanLimit.CandidatesOnly({ evaluated: 1, omitted: 1 }),
      WhoCanLimit.CandidatesOnly({ evaluated: 3, omitted: 7 }),
      WhoCanLimit.DirectoryNotRead({ why: "NotAsked" }),
      WhoCanLimit.DirectoryNotRead({ why: "NoDirectory" }),
      WhoCanLimit.DirectoryFailed({ cause: { _tag: "Down" } }),
      WhoCanLimit.DirectoryFailed({ cause: new Error("down") }),
      WhoCanLimit.CustomAnsweredByDefault(),
      WhoCanLimit.ClockFixed(),
      WhoCanLimit.FaultsActive({ faults: HashMap.set(NO_FAULTS, "AttributeResolver", PortFault.Kill()) }),
      WhoCanLimit.NotCaptured({ count: 1 }),
      WhoCanLimit.NotCaptured({ count: 4 }),
    ];
    const everyList = [lists(), six, lists({ allowed: [rows.allowed] })];
    const everyRow = [
      ...[rows.allowed, rows.allowedExposing, rows.allowedNoPath].flatMap((row) => Object.values(text.allowedRow(row))),
      ...[rows.denied, rows.deniedTwo, rows.deniedNone].flatMap((row) => Object.values(text.deniedRow(row))),
      ...[rows.failed, rows.untagged, rows.notCaptured].flatMap((row) => Object.values(text.failedRow(row))),
    ];
    return [
      ...plans,
      ...everyRow.filter((part): part is string => part !== undefined),
      ...limits.flatMap((limit) => text.limitLines(limit).map((line) => line.text)),
      ...everyList.flatMap((some) => [
        text.summary(some),
        text.failureLine(some) ?? "",
        text.allowedHeading(some, false),
        text.allowedHeading(some, true),
        text.deniedHeading(some, false),
        text.failedHeading(some, true),
        text.emptyAllowed(some),
        text.finishedAnnounced(some),
      ]),
      text.notReady(["candidate"]),
      text.notReady(["candidate", "action", "resource"]),
      text.tooLarge({ candidates: 500, bound: CANDIDATE_BOUND }),
      text.noResult,
      text.running({ done: 1, total: 2 }),
      text.stopped({ done: 1, total: 2 }),
      text.runFailed("Defect"),
      text.stale(["question", "source", "faults", "catalogue"]),
      text.limitsHeading,
      text.emptyDenied,
      text.emptyFailed,
      text.disclosure.show,
      text.disclosure.hide,
      text.openInSimulator,
      text.stoppedAnnounced,
      text.clearedAnnounced,
      // The candidate phrase and the measured-under line are the matrix's, and read here too.
      matrixText.candidate(alice),
    ];
  };

  it("WCT16 no output says nobody else, only these, everyone or complete, whatever the case, outside the word incomplete", () => {
    const all = outputs();
    assert.isAbove(all.length, 70);
    for (const sentence of all) {
      const lowered = sentence.toLowerCase().replaceAll("incomplete", "");
      for (const word of refused) assert.notInclude(lowered, word, sentence);
    }
  });

  it("WCT17 a list of every candidate allowed is never shortened to an everyone statement", () => {
    const all = lists({ allowed: [rows.allowed, rows.allowed, rows.allowed] });
    assert.strictEqual(text.summary(all), "3 of 3 candidates allowed, 0 denied.");
    assert.strictEqual(text.allowedHeading(all, false), "Allowed among 3 candidates (3)");
  });

  it("WCT18 the refused-word check refuses a sentence that holds one, so a pass is not an empty search", () => {
    for (const word of refused) {
      const lowered = `This holds ${word.toUpperCase()}.`.toLowerCase().replaceAll("incomplete", "");
      assert.include(lowered, word);
    }
    assert.notInclude("this is incomplete.".replaceAll("incomplete", ""), "complete");
  });
});

describe("the question line (ADR-QD-248, BEH-QD-1030)", () => {
  it("WT1 reads the question back as who can {action} {resource} under {policy}", () => {
    assert.strictEqual(text.question({ policy: "docs.edit", action: "edit", resource: { id: "doc-1" } }), "Who can edit doc-1 under docs.edit");
  });

  it("WT2 leaves out a part the question does not hold yet, and reads a resource with no id as its JSON", () => {
    assert.strictEqual(text.question({ policy: "docs.edit", action: undefined, resource: undefined }), "Who can under docs.edit");
    assert.strictEqual(text.question({ policy: "docs.edit", action: "edit", resource: { owner: "x" } }), 'Who can edit {"owner":"x"} under docs.edit');
  });
});
