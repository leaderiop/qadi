/**
 * The diff's sentences (ADR-QD-247, BEH-QD-1007, BEH-QD-1009, DVPOL-03): UI-SPEC's Diff view table, verbatim, for
 * representative values in the singular and the plural, and none of them says `no new access`.
 */
import { assert, describe, it } from "@effect/vitest";
import { Decided, Failed, MissingResource, PolicyTooDeep, obligation } from "@qadi/core";
import type { Decision } from "@qadi/core";
import { dockText } from "../../src/model/DockText.ts";
import { DIFF_QUESTION_BOUND, DiffLimit } from "../../src/model/PolicyDiff.ts";
import type { AffectedSubject } from "../../src/model/PolicyDiff.ts";
import { AffectedSubject as Subjects } from "../../src/model/PolicyDiff.ts";
import { DiffBase } from "../../src/model/PolicyDiffSession.ts";
import { policyDiffText } from "../../src/model/PolicyDiffText.ts";
import { allow, deny } from "../helpers.ts";

const text = policyDiffText;

const decided = (decision: Decision) => new Decided({ decision });
const missing = new Failed({ error: new MissingResource({ attribute: "owner" }) });
const tooDeep = new Failed({ error: new PolicyTooDeep({ maxDepth: 3 }) });

describe("the base line names what is compared", () => {
  it("a draft names the policy it was made from by name and hash, an inline one without either", () => {
    assert.strictEqual(
      text.base(DiffBase.Draft({ name: "docs.edit", hash: "3fa2c1d0", how: "Pasted" })),
      "Comparing the draft (pasted) with docs.edit#3fa2c1d0.",
    );
    assert.strictEqual(
      text.base(DiffBase.Draft({ name: "docs.edit", hash: undefined, how: "Simplified" })),
      "Comparing the draft (simplified) with docs.edit.",
    );
    assert.strictEqual(
      text.base(DiffBase.Draft({ name: undefined, hash: "3fa2c1d0", how: "Pasted" })),
      "Comparing the draft (pasted) with the inline policy it was made from.",
    );
  });

  it("two revisions name the newer first and the earlier one after it, and head their columns by hash", () => {
    const revisions = DiffBase.Revisions({ name: "docs.edit", newer: "bbbb", older: "aaaa", earlier: ["aaaa"] });
    assert.strictEqual(text.base(revisions), "Comparing docs.edit#bbbb with the earlier revision docs.edit#aaaa.");
    assert.deepStrictEqual(text.columns(revisions), ["aaaa", "bbbb"]);
    assert.deepStrictEqual(text.columns(DiffBase.Draft({ name: undefined, hash: undefined, how: "Pasted" })), [
      dockText.diff.loaded,
      dockText.diff.draft,
    ]);
  });
});

describe("the plan and the run", () => {
  it("the plan says its questions, its evaluations and that there is no I/O, and what was left out", () => {
    const plan = { candidates: 12, evaluations: 24, omitted: 0, causesIO: false } as const;
    assert.strictEqual(text.plan(plan), "The diff runs 12 questions through both policies: 24 evaluations, no I/O.");
    assert.strictEqual(
      text.plan({ candidates: 1, evaluations: 2, omitted: 0, causesIO: false }),
      "The diff runs 1 question through both policies: 2 evaluations, no I/O.",
    );
    assert.strictEqual(
      text.plan({ candidates: DIFF_QUESTION_BOUND, evaluations: 1000, omitted: 1200, causesIO: false }),
      "The diff runs 500 questions through both policies: 1,000 evaluations, no I/O. 1,200 more candidate questions were left out; the diff is bounded at 500.",
    );
    assert.strictEqual(
      text.plan({ candidates: 500, evaluations: 1000, omitted: 1, causesIO: false }),
      "The diff runs 500 questions through both policies: 1,000 evaluations, no I/O. 1 more candidate question was left out; the diff is bounded at 500.",
    );
  });

  it("the questions-source line omits zero parts and drops the synthesised clause without the grant", () => {
    assert.strictEqual(
      text.questionsSource({ simulator: 1, pins: 3, recorded: 40, synthesised: true }),
      "From 1 Simulator, 3 pin and 40 recorded questions, their weakenings, and questions synthesised from both policies.",
    );
    assert.strictEqual(
      text.questionsSource({ simulator: 0, pins: 3, recorded: 0, synthesised: false }),
      "From 3 pin questions, their weakenings.",
    );
    assert.strictEqual(
      text.questionsSource({ simulator: 1, pins: 0, recorded: 2, synthesised: false }),
      "From 1 Simulator and 2 recorded questions, their weakenings.",
    );
    assert.strictEqual(
      text.questionsSource({ simulator: 0, pins: 1, recorded: 0, synthesised: false }),
      "From 1 pin question, their weakenings.",
    );
    assert.strictEqual(
      text.questionsSource({ simulator: 0, pins: 0, recorded: 0, synthesised: true }),
      "From no known questions, and questions synthesised from both policies.",
    );
  });

  it("running, cancelled and failed say how far the run got and that a cancelled run's lists are partial", () => {
    assert.strictEqual(text.running(50, 120), "Compared 50 of 120 questions.");
    assert.strictEqual(text.running(0, 1), "Compared 0 of 1 question.");
    assert.strictEqual(
      text.cancelled(50, 1200),
      "Cancelled after 50 of 1,200 questions. The lists below are partial.",
    );
    assert.strictEqual(text.partial, "partial");
    assert.strictEqual(text.cancelledAnnouncement, "Diff cancelled. The lists are partial.");
    assert.strictEqual(text.stale(1), "1 question changed since this ran. Run the diff again to read the current one.");
    assert.strictEqual(text.stale(30), "30 questions changed since this ran. Run the diff again to read the current ones.");
    assert.strictEqual(text.runFailed("Defect"), "The diff could not finish: Defect. Nothing above was changed.");
  });
});

describe("the summary and the lists", () => {
  it("the summary counts each list with its singular, and a diff with no widening says so without the limits' absence", () => {
    assert.strictEqual(
      text.summary({ widenings: 3, narrowings: 2, failures: 1, evaluated: 12 }),
      "3 widenings, 2 narrowings and 1 failure among 12 questions.",
    );
    assert.strictEqual(
      text.summary({ widenings: 1, narrowings: 1, failures: 2, evaluated: 1 }),
      "1 widening, 1 narrowing and 2 failures among 1 question.",
    );
    assert.strictEqual(
      text.summary({ widenings: 0, narrowings: 4, failures: 0, evaluated: 1200 }),
      "No widening found among 1,200 questions. 4 narrowings.",
    );
    // A narrowing is the one finding a diff with no widening has, so it is never left out of the heading.
    assert.strictEqual(
      text.summary({ widenings: 0, narrowings: 1, failures: 0, evaluated: 62 }),
      "No widening found among 62 questions. 1 narrowing.",
    );
    assert.strictEqual(
      text.summary({ widenings: 0, narrowings: 0, failures: 0, evaluated: 1 }),
      "No widening found among 1 question.",
    );
  });

  it("the list headings carry their counts, and the widenings header says how many were allowed where the loaded policy failed", () => {
    assert.deepStrictEqual(
      [text.heading.widenings(1200), text.heading.narrowings(0), text.heading.failures(2)],
      ["Widenings (1,200)", "Narrowings (0)", "Failures (2)"],
    );
    assert.strictEqual(
      text.allowedWhereLoadedFailed(2),
      "2 allowed where the loaded policy failed; listed under Failures.",
    );
    assert.strictEqual(text.empty, "None among these questions.");
  });

  it("each row's lead words its class and direction, a widening and its mirror", () => {
    const parts = { action: "read", resource: "doc-1", branch: "editor", fields: "title, body", obligation: "audit" };
    assert.deepStrictEqual(
      [
        text.lead("Widening", "verdict", parts),
        text.lead("Widening", "visibleFields", parts),
        text.lead("Widening", "obligations", parts),
        text.lead("Narrowing", "verdict", parts),
        text.lead("Narrowing", "visibleFields", parts),
        text.lead("Narrowing", "obligations", parts),
      ],
      [
        "Newly allowed: read on doc-1, through editor.",
        "Sees more fields: read on doc-1 now exposes title, body.",
        "Drops an obligation: read on doc-1 no longer requires audit.",
        "No longer allowed: read on doc-1, through editor.",
        "Sees fewer fields: read on doc-1 now exposes only title, body.",
        "Adds an obligation: read on doc-1 now requires audit.",
      ],
    );
    assert.strictEqual(
      text.incomparable,
      "The field sets differ both ways, so this is listed as a widening and a narrowing.",
    );
  });

  it("the witness line states each side's verdict, and a failure row states which side failed and that it is not a denial", () => {
    const parts = { subject: "carol", action: "read", resource: "doc-1" };
    assert.strictEqual(
      text.witness(parts, decided(deny()), decided(allow())),
      "Witness: carol · read · doc-1: denied under the loaded policy, allowed under the draft.",
    );
    const question = { from: "Pin", subjectId: "carol", input: { subject: { id: "carol" } } } as const;
    assert.strictEqual(
      text.failure(parts, { question, loaded: missing, draft: decided(allow()) }),
      "carol · read · doc-1: the loaded policy failed (MissingResource), the other side allowed. A failure is not a denial.",
    );
    assert.strictEqual(
      text.failure(parts, { question, loaded: decided(deny()), draft: tooDeep }),
      "carol · read · doc-1: the draft failed (PolicyTooDeep), the other side denied. A failure is not a denial.",
    );
    assert.strictEqual(
      text.failure(parts, { question, loaded: tooDeep, draft: missing }),
      "carol · read · doc-1: both sides failed (loaded: PolicyTooDeep, draft: MissingResource). A failure is not a denial.",
    );
  });
});

describe("who a row reaches", () => {
  const known = (index: number): AffectedSubject => Subjects.Known({ subjectId: `user-${index}`, from: "Pin" });

  it("names known subjects first with where each came from, then the grants of a synthesised one", () => {
    assert.strictEqual(
      text.affected([
        Subjects.Synthesised({ grants: ["with role contractor"] }),
        Subjects.Known({ subjectId: "alice", from: "Pin" }),
        Subjects.Known({ subjectId: "bob", from: "Simulator" }),
        Subjects.Known({ subjectId: "carol", from: "Recorded" }),
      ]),
      "Reaches alice (pin), bob (Simulator), carol (recorded) and any subject holding role contractor.",
    );
    assert.strictEqual(text.affected([known(1)]), "Reaches user-1 (pin).");
    assert.strictEqual(
      text.affected([Subjects.Synthesised({ grants: ["with role a", "with role b"] })]),
      "Reaches any subject holding role a and role b.",
    );
  });

  it("names eight of ten subjects and the other two as `and 2 more`, and all of them once expanded", () => {
    const ten = Array.from({ length: 10 }, (_, index) => known(index));
    const line = text.affected(ten);
    assert.isTrue(line.startsWith("Reaches user-0 (pin), user-1 (pin)"));
    assert.isTrue(line.includes("user-7 (pin)"));
    assert.isFalse(line.includes("user-8"));
    assert.isTrue(line.endsWith(" and 2 more."));
    const expanded = text.affected(ten, true);
    assert.isTrue(expanded.endsWith("user-8 (pin) and user-9 (pin)."));
    assert.strictEqual(text.affected(ten.slice(0, 8)).includes("more"), false);
    assert.strictEqual(text.affected(ten.slice(0, 9)).endsWith(" and 1 more."), true);
  });
});

describe("who a question is, in one phrase", () => {
  const input = { subject: { id: "omar" } };

  it("names a known question by its subject's id, and a weakening by the grant it dropped", () => {
    for (const from of ["Pin", "Simulator", "Recorded"] as const) {
      assert.strictEqual(text.subject({ from, subjectId: "omar", input }), "omar");
    }
    assert.strictEqual(
      text.subject({ from: "Weakening", of: "Pin", edit: "without role editor", subjectId: "omar", input }),
      "omar without role editor",
    );
  });

  it("names a record's question with no calibrated seed as holding nothing the record could show, never as the recorded subject", () => {
    assert.strictEqual(
      text.subject({ from: "Synthesised", of: "Recorded", grants: [], subjectId: "omar", input }),
      "omar, holding nothing the record could show",
    );
  });

  it("names a synthesised question by the subject it was built on and the grants it added, or by the grants alone", () => {
    assert.strictEqual(
      text.subject({ from: "Synthesised", of: "Recorded", grants: ["with role reader"], subjectId: "omar", input }),
      "omar with role reader",
    );
    assert.strictEqual(
      text.subject({ from: "Synthesised", of: undefined, grants: ["with role reader", "with permission doc:read"], subjectId: "synthesised", input }),
      "any subject holding role reader and permission doc:read",
    );
  });

  it("is the phrase the affected line names a weakened or built-on subject by, with where a known one came from", () => {
    assert.strictEqual(
      text.affected([
        Subjects.Known({ subjectId: "omar", from: "Pin", edit: "without role editor" }),
        Subjects.Synthesised({ grants: ["with role reader"], subjectId: "omar" }),
      ]),
      "Reaches omar without role editor (pin) and omar with role reader.",
    );
  });
});

describe("the words a row's lead is built from", () => {
  const input = { subject: { id: "omar" }, action: "read", resource: { id: "doc-1" } };

  it("a question's parts are its subject phrase, its action and its resource, with a word for each that is absent", () => {
    assert.deepStrictEqual(text.questionParts({ from: "Pin", subjectId: "omar", input }), {
      subject: "omar",
      action: "read",
      resource: "doc-1",
    });
    assert.deepStrictEqual(text.questionParts({ from: "Pin", subjectId: "omar", input: { subject: { id: "omar" } } }), {
      subject: "omar",
      action: "no action",
      resource: "no resource",
    });
  });

  it("an allow's fields are listed, every field when it names none, and none for a denial or a failure", () => {
    assert.strictEqual(text.fieldsWords(decided(allow({ visibleFields: ["title", "body"] }))), "title, body");
    assert.strictEqual(text.fieldsWords(decided(allow({ visibleFields: undefined }))), "all fields");
    assert.strictEqual(text.fieldsWords(decided(allow({ visibleFields: [] }))), "no fields");
    assert.strictEqual(text.fieldsWords(decided(deny())), "no fields");
    assert.strictEqual(text.fieldsWords(missing), "no fields");
  });

  it("the duties are those `from` owes more often than `to`, every one of `from` when only their details differ, else `a duty`", () => {
    const owing = (...ids: ReadonlyArray<string>) => decided(allow({ obligations: ids.map((id) => obligation(id)) }));
    assert.strictEqual(text.obligationWords(owing("audit", "notify"), owing("notify")), "audit");
    assert.strictEqual(text.obligationWords(owing("audit", "audit"), owing("audit")), "audit");
    assert.strictEqual(text.obligationWords(owing("audit", "notify"), owing("notify", "audit")), "audit, notify");
    assert.strictEqual(text.obligationWords(owing(), owing("audit")), "a duty");
    assert.strictEqual(text.obligationWords(decided(deny()), owing("audit")), "a duty");
    assert.strictEqual(text.obligationWords(missing, owing("audit")), "a duty");
    assert.strictEqual(text.obligationWords(owing("audit"), missing), "audit");
  });
});

describe("the changed nodes and the limits", () => {
  it("a changed, added or removed node is worded as text of the policies, at the root or at a path", () => {
    assert.deepStrictEqual(
      [
        text.changedNode({ path: "$.2", change: "Changed" }),
        text.changedNode({ path: "$", change: "Changed" }),
        text.changedNode({ path: "$.1", change: "Added" }),
        text.changedNode({ path: "$.1", change: "Removed" }),
        text.changedNode({ path: "$.2", change: "Changed" }, { before: "role editor", after: "role admin" }),
        text.changedNode({ path: "$.1", change: "Added" }, { before: undefined, after: "role contractor" }),
        text.changedNode({ path: "$.1", change: "Removed" }, { before: "role contractor", after: undefined }),
      ],
      [
        "changed node at $.2",
        "changed node at the root",
        "added node at $.1",
        "removed node at $.1",
        "changed node at $.2: role editor → role admin",
        "added node at $.1: role contractor",
        "removed node at $.1: role contractor",
      ],
    );
    assert.strictEqual(
      text.changedNodesNote,
      "Changed nodes describe the text of the two policies. They are not verdicts: only the evaluated questions above say what is allowed.",
    );
  });

  it("every limit has its line, one member at a time, with the singulars", () => {
    assert.strictEqual(text.limitsHeading, "limits of this diff");
    assert.strictEqual(
      text.limit(DiffLimit.QuestionsOnly({ evaluated: 500, candidates: 1700 })),
      "Only these 500 questions were evaluated, out of 1,700 candidates. A widening that none of them reaches is not found.",
    );
    assert.strictEqual(
      text.limit(DiffLimit.QuestionsOnly({ evaluated: 1, candidates: 1 })),
      "Only this 1 question was evaluated, out of 1 candidate. A widening that it does not reach is not found.",
    );
    assert.strictEqual(
      text.limit(DiffLimit.Omitted({ omitted: 1200, bound: 500 })),
      "1,200 candidate questions were left out: the diff is bounded at 500.",
    );
    assert.strictEqual(
      text.limit(DiffLimit.Omitted({ omitted: 1, bound: 500 })),
      "1 candidate question was left out: the diff is bounded at 500.",
    );
    assert.strictEqual(
      text.limit(DiffLimit.StrengtheningWithheld()),
      "No question was synthesised to reach new branches: that needs the remedies permission, which this viewer does not have. Only known questions and their weakenings were compared.",
    );
    assert.strictEqual(
      text.limit(
        DiffLimit.Unsynthesisable({
          skipped: [
            { requirement: "custom a", reason: "a custom predicate" },
            { requirement: "custom b", reason: "a custom predicate" },
            { requirement: "not c", reason: "under a negation" },
          ],
        }),
      ),
      "3 requirements could not be turned into a question: a custom predicate, under a negation.",
    );
    assert.strictEqual(
      text.limit(DiffLimit.Unsynthesisable({ skipped: [{ requirement: "custom a", reason: "a custom predicate" }] })),
      "1 requirement could not be turned into a question: a custom predicate.",
    );
    assert.strictEqual(
      text.limit(DiffLimit.CustomAnsweredByDefault()),
      "Custom predicates answered their fail-closed default, so a change only a custom predicate decides is not seen here.",
    );
    assert.strictEqual(text.limit(DiffLimit.ClockFixed()), "Time and history checks were answered at a fixed clock.");
    assert.strictEqual(
      text.limit(DiffLimit.NoBase()),
      "No known question asked about this policy. Only synthesised questions were compared.",
    );
  });
});

describe("the phrase `no new access` appears in no word of the dock", () => {
  const everySentence = (): ReadonlyArray<string> => {
    const parts = { action: "read", resource: "doc-1", branch: "editor", fields: "title", obligation: "audit" };
    const who = { subject: "carol", action: "read", resource: "doc-1" };
    const counts = [
      { widenings: 0, narrowings: 0, failures: 0, evaluated: 0 },
      { widenings: 0, narrowings: 3, failures: 1, evaluated: 1 },
      { widenings: 1, narrowings: 0, failures: 0, evaluated: 12 },
      { widenings: 5, narrowings: 5, failures: 5, evaluated: 1200 },
    ];
    const plans = [0, 1, 500].flatMap((candidates) =>
      [0, 1, 700].map((omitted) => ({ candidates, evaluations: 2 * candidates, omitted, causesIO: false }) as const),
    );
    const sources = [0, 1, 4].flatMap((n) =>
      [true, false].map((synthesised) => ({ simulator: n, pins: 4 - n, recorded: n, synthesised })),
    );
    const bases = [
      DiffBase.Draft({ name: "n", hash: "h", how: "Pasted" }),
      DiffBase.Draft({ name: undefined, hash: undefined, how: "Simplified" }),
      DiffBase.Revisions({ name: "n", newer: "b", older: "a", earlier: ["a"] }),
    ];
    const limits = [
      DiffLimit.QuestionsOnly({ evaluated: 0, candidates: 0 }),
      DiffLimit.QuestionsOnly({ evaluated: 5, candidates: 9 }),
      DiffLimit.Omitted({ omitted: 3, bound: 500 }),
      DiffLimit.StrengtheningWithheld(),
      DiffLimit.Unsynthesisable({ skipped: [] }),
      DiffLimit.Unsynthesisable({ skipped: [{ requirement: "r", reason: "why" }] }),
      DiffLimit.CustomAnsweredByDefault(),
      DiffLimit.ClockFixed(),
      DiffLimit.NoBase(),
    ];
    const outcomes = [decided(allow()), decided(deny()), missing, tooDeep];
    const question = { from: "Pin", subjectId: "carol", input: { subject: { id: "carol" } } } as const;
    return [
      text.identical,
      text.partial,
      text.cancelledAnnouncement,
      text.empty,
      text.incomparable,
      text.changedNodesNote,
      text.limitsHeading,
      text.runFailed("Defect"),
      ...bases.flatMap((base) => [text.base(base), ...text.columns(base)]),
      ...plans.map(text.plan),
      ...sources.map(text.questionsSource),
      ...[0, 1, 120].flatMap((total) => [text.running(0, total), text.running(total, total), text.cancelled(0, total)]),
      ...counts.map(text.summary),
      ...[0, 1, 1200].flatMap((n) => [
        text.heading.widenings(n),
        text.heading.narrowings(n),
        text.heading.failures(n),
        text.allowedWhereLoadedFailed(n),
      ]),
      ...(["Widening", "Narrowing"] as const).flatMap((direction) =>
        (["verdict", "visibleFields", "obligations"] as const).map((kind) => text.lead(direction, kind, parts)),
      ),
      ...outcomes.flatMap((loaded) => outcomes.map((draft) => text.witness(who, loaded, draft))),
      ...outcomes.flatMap((loaded) => outcomes.map((draft) => text.failure(who, { question, loaded, draft }))),
      text.affected([]),
      text.affected([Subjects.Synthesised({ grants: ["g"] }), Subjects.Known({ subjectId: "s", from: "Recorded" })]),
      ...(["Changed", "Added", "Removed"] as const).flatMap((change) => [
        text.changedNode({ path: "$", change }),
        text.changedNode({ path: "$.1", change }, { before: "a", after: "b" }),
      ]),
      ...limits.map(text.limit),
    ];
  };

  it("holds over every member of policyDiffText for a fixed set of inputs", () => {
    const sentences = everySentence();
    assert.isAbove(sentences.length, 100);
    assert.deepStrictEqual(
      sentences.filter((sentence) => /no new access/i.test(sentence)),
      [],
    );
  });
});
