/**
 * What the Diff view shows for each state of the diff session (ADR-QD-247, DVPOL-03, BEH-QD-1009, INV-QD-494).
 *
 * A row is a witnessed pair of evaluations that only `policyDiff` can build, so every result here is a real run of it
 * over a few questions; the states around a result are built directly.
 */
import * as Effect from "effect/Effect";
import { describe, expect, it } from "vitest";
import { anyOf, hasRelationship, hasRole, labeled, obligation, obliged } from "@qadi/core";
import type { Policy } from "@qadi/core";
import { DiffBase, DiffLimit, FAILURE_IS_NOT_A_DENIAL, PolicyDiff, PolicyDiffState, dockText, policyDiff, policyDiffPlan, policyDiffText } from "@qadi/devtools";
import type { DiffQuestion, DiffResult, QuestionSources } from "@qadi/devtools";
import { Explanation } from "../../src/state/ChangesSession.ts";
import { diffAnnouncement, diffView, noDiffViewState, toggled } from "../../src/state/DiffView.ts";
import type { DiffContext, DiffViewState, RowView } from "../../src/state/DiffView.ts";

const loaded: Policy = labeled("docs.edit", hasRole("editor"));
const widened: Policy = labeled("docs.edit", anyOf([hasRole("editor"), hasRole("contractor")]));
const narrowed: Policy = labeled("docs.edit", hasRole("owner"));

const asking = (subjectId: string, role: string, from: "Pin" | "Simulator" = "Pin"): DiffQuestion => ({
  from,
  subjectId,
  input: { subject: { id: subjectId, roles: [role] }, action: "read" },
});

const diffOf = (loadedPolicy: Policy, draft: Policy, questions: ReadonlyArray<DiffQuestion>): Promise<DiffResult> =>
  Effect.runPromise(policyDiff(loadedPolicy, draft, questions)).then((diff) => {
    if (diff._tag !== "Diffed") throw new Error("expected a diff");
    return diff;
  });

const draftBase = DiffBase.Draft({ name: "docs.edit", hash: "abc12345", how: "Pasted" });
const sources: QuestionSources = { simulator: 1, pins: 2, recorded: 0, synthesised: true };
const context: DiffContext = { compared: { loaded, draft: widened }, granted: true };

const view = (state: PolicyDiffState, open: DiffViewState = noDiffViewState, using: DiffContext = context) => diffView(state, open, using);

describe("each state of the session has its own layout", () => {
  it("Unavailable shows nothing at all", () => {
    expect(view(PolicyDiffState.Unavailable())).toEqual({
      base: undefined,
      compare: undefined,
      identical: undefined,
      run: undefined,
      result: undefined,
    });
  });

  it("Identical states the base and that there is nothing to compare, and offers no run", () => {
    const layout = view(PolicyDiffState.Identical({ base: draftBase }));
    expect(layout.base).toBe(policyDiffText.base(draftBase));
    expect(layout.identical).toBe(policyDiffText.identical);
    expect(layout.run).toBeUndefined();
    expect(layout.result).toBeUndefined();
  });

  it("Planned states the plan and where the questions come from before the run, with the run enabled and no stop", () => {
    const plan = policyDiffPlan([asking("a", "contractor"), asking("b", "editor")]);
    const layout = view(PolicyDiffState.Planned({ base: draftBase, plan, questions: sources }));
    expect(layout.run).toEqual({
      plan: policyDiffText.plan(plan),
      source: policyDiffText.questionsSource(sources),
      run: { text: dockText.diff.run, disabled: false },
      stop: undefined,
      status: undefined,
    });
    expect(layout.result).toBeUndefined();
  });

  it("Running says how far it got, disables the run, offers the stop, and no longer says the plan", () => {
    const plan = policyDiffPlan([asking("a", "contractor")]);
    const layout = view(PolicyDiffState.Running({ base: draftBase, plan, done: 50, total: 120 }));
    expect(layout.run).toEqual({
      plan: undefined,
      source: undefined,
      run: { text: dockText.diff.run, disabled: true },
      stop: dockText.diff.stop,
      status: { text: policyDiffText.running(50, 120), warn: false },
    });
    expect(layout.result).toBeUndefined();
  });

  it("Cancelled with no rows read yet states the counts and shows no list, never empty lists", () => {
    const layout = view(PolicyDiffState.Cancelled({ base: draftBase, partial: undefined, done: 50, total: 120, stale: 0 }));
    expect(layout.run?.status).toEqual({ text: policyDiffText.cancelled(50, 120), warn: false });
    expect(layout.run?.run.disabled).toBe(false);
    expect(layout.result).toBeUndefined();
  });

  it("Cancelled with its rows tags every list heading partial", async () => {
    const partial = await diffOf(loaded, widened, [asking("carol", "contractor")]);
    const layout = view(PolicyDiffState.Cancelled({ base: draftBase, partial, done: 1, total: 120, stale: 0 }));
    expect(layout.result?.sections.map(({ partial: tag }) => tag)).toEqual(["partial", "partial", "partial"]);
  });

  it("RunFailed words the failure as a warning, shows no result, and leaves the run enabled", () => {
    const layout = view(PolicyDiffState.RunFailed({ base: draftBase, error: "Defect" }));
    expect(layout.run?.status).toEqual({ text: policyDiffText.runFailed("Defect"), warn: true });
    expect(layout.run?.run.disabled).toBe(false);
    expect(layout.result).toBeUndefined();
  });
});

describe("a result", () => {
  it("Done counts the lists in the summary, names the widening's lead and affected line, and always carries the limits", async () => {
    const diff = await diffOf(loaded, widened, [asking("carol", "contractor"), asking("erin", "editor")]);
    const layout = view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 }));
    const result = layout.result;
    expect(result?.summary).toBe("1 widening, 0 narrowings and 0 failures among 2 questions.");
    expect(result?.sections.map(({ id, heading }) => [id, heading])).toEqual([
      ["widenings", "Widenings (1)"],
      ["narrowings", "Narrowings (0)"],
      ["failures", "Failures (0)"],
    ]);
    const [row] = result?.sections[0]?.rows ?? [];
    expect(row?.lead).toBe("Newly allowed: read on no resource, through contractor.");
    expect(row?.affected?.text).toBe("Reaches carol (pin).");
    expect(row?.witness).toBe(
      "Witness: carol · read · no resource: denied under the loaded policy, allowed under the draft.",
    );
    expect(result?.limits.heading).toBe(policyDiffText.limitsHeading);
    expect(result?.limits.lines.map(({ text }) => text)).toEqual(diff.limits.map(policyDiffText.limit));
  });

  it("an empty list says so, and a diff with no widening says none was found among the questions and still shows the limits", async () => {
    const diff = await diffOf(loaded, widened, [asking("erin", "editor")]);
    const result = view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 })).result;
    expect(result?.summary).toBe("No widening found among 1 question.");
    expect(result?.sections.map(({ empty }) => empty)).toEqual([policyDiffText.empty, policyDiffText.empty, policyDiffText.empty]);
    expect(result?.sections.every(({ rows }) => rows.length === 0)).toBe(true);
    expect(result?.limits.lines.length).toBeGreaterThanOrEqual(2);
    expect(result?.summary).not.toContain("no new access");
  });

  it("a narrowing is led by the mirrored words", async () => {
    const diff = await diffOf(loaded, narrowed, [asking("erin", "editor")]);
    const [row] = view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 }), noDiffViewState, {
      compared: { loaded, draft: narrowed },
      granted: true,
    }).result?.sections[1]?.rows ?? [];
    expect(row?.lead).toMatch(/^No longer allowed: read on no resource, through /);
  });

  it("names eight subjects and how many more, and every one once the row's subjects are open", async () => {
    const questions = Array.from({ length: 10 }, (_, index) => asking(`s${String(index)}`, "contractor"));
    const diff = await diffOf(loaded, widened, questions);
    const closed = view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 })).result?.sections[0]?.rows[0];
    expect(closed?.affected?.text).toBe("Reaches s0 (pin), s1 (pin), s2 (pin), s3 (pin), s4 (pin), s5 (pin), s6 (pin), s7 (pin) and 2 more.");
    expect(closed?.affected?.toggle).toEqual({ text: "Show all 10 subjects", expanded: false });

    const open = view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 }), { ...noDiffViewState, subjects: [closed?.key ?? ""] }).result?.sections[0]?.rows[0];
    expect(open?.affected?.text).toContain("s8 (pin) and s9 (pin)");
    expect(open?.affected?.toggle).toEqual({ text: dockText.diff.subjects(true, 10), expanded: true });
  });

  it("opens both explanations as two columns headed Loaded and Draft, and two revisions are headed by their hashes", async () => {
    const diff = await diffOf(loaded, widened, [asking("carol", "contractor")]);
    const row = view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 })).result?.sections[0]?.rows[0];
    expect(row?.explanations).toMatchObject({ button: "Show both explanations", open: false, columns: undefined });

    const open = view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 }), { ...noDiffViewState, explanations: [row?.key ?? ""] }).result?.sections[0]?.rows[0];
    expect(open?.explanations.button).toBe("Hide both explanations");
    expect(open?.explanations.columns?.map(({ heading }) => heading)).toEqual(["Loaded", "Draft"]);

    const revisions = DiffBase.Revisions({ name: "docs.edit", older: "aaaa1111", newer: "bbbb2222", earlier: ["aaaa1111"] });
    const second = view(PolicyDiffState.Done({ base: revisions, diff, stale: 0 }), { ...noDiffViewState, explanations: [row?.key ?? ""] }).result?.sections[0]?.rows[0];
    expect(second?.explanations.columns?.map(({ heading }) => heading)).toEqual(["aaaa1111", "bbbb2222"]);
  });

  it("lists a failure as a warning with its own disclosure, counts an allow where the loaded policy failed, and says a failure is not a denial", async () => {
    // No resource: a relationship lookup fails with MissingResourceId on the loaded side while the draft allows.
    const failing: Policy = labeled("docs.edit", hasRelationship("blocked"));
    const diff = await diffOf(failing, widened, [asking("carol", "contractor")]);
    const result = view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 })).result;

    expect(result?.summary).toBe("No widening found among 1 question.");
    expect(result?.sections[0]?.extra).toBe(policyDiffText.allowedWhereLoadedFailed(1));
    const [failure] = result?.sections[2]?.rows ?? [];
    expect(failure?.lead).toContain("the loaded policy failed (MissingResourceId), the other side allowed.");
    expect(failure?.lead).toContain("A failure is not a denial.");
    expect(failure?.warn).toBe(true);
    expect(failure?.affected).toBeUndefined();
    expect(failure?.explanations.button).toBe("Show both explanations");
  });

  it("changed nodes read their count behind a disclosure and list their lines only once open, with the note", async () => {
    const diff = { ...(await diffOf(loaded, widened, [asking("carol", "contractor")])) };
    expect(diff.structural.length).toBeGreaterThan(0);
    const closed = view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 })).result?.changedNodes;
    expect(closed).toEqual({
      button: dockText.diff.changedNodes(false, diff.structural.length),
      open: false,
      lines: [],
      note: policyDiffText.changedNodesNote,
    });
    const open = view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 }), { ...noDiffViewState, changedNodes: true }).result?.changedNodes;
    expect(open?.button).toBe("Hide changed nodes");
    expect(open?.lines.length).toBe(diff.structural.length);
    expect(open?.lines.every((line) => /^(changed|added|removed) node at /.test(line))).toBe(true);
  });

  it("a diff with no changed node offers no disclosure", async () => {
    const diff = { ...(await diffOf(loaded, widened, [asking("carol", "contractor")])), structural: [] };
    expect(view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 })).result?.changedNodes).toBeUndefined();
  });

  it("warns on the two limits that shrink what was looked at and on no other", () => {
    const diff = PolicyDiff.Diffed({
      widenings: [],
      narrowings: [],
      failures: [],
      allowedWhereLoadedFailed: 0,
      structural: [],
      evaluated: 3,
      limits: [
        DiffLimit.QuestionsOnly({ evaluated: 3, candidates: 5 }),
        DiffLimit.Omitted({ omitted: 2, bound: 500 }),
        DiffLimit.StrengtheningWithheld(),
        DiffLimit.ClockFixed(),
      ],
    });
    const lines = view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 })).result?.limits.lines;
    expect(lines?.map(({ warn }) => warn)).toEqual([false, true, true, false]);
  });

  it("the widenings heading carries the count of allows where the loaded policy failed, only when there are some", () => {
    const base = PolicyDiff.Diffed({
      widenings: [],
      narrowings: [],
      failures: [],
      allowedWhereLoadedFailed: 0,
      structural: [],
      evaluated: 1,
      limits: [DiffLimit.ClockFixed()],
    });
    expect(view(PolicyDiffState.Done({ base: draftBase, diff: base, stale: 0 })).result?.sections[0]?.extra).toBeUndefined();
    expect(view(PolicyDiffState.Done({ base: draftBase, diff: { ...base, allowedWhereLoadedFailed: 2 }, stale: 0 })).result?.sections[0]?.extra).toBe(
      policyDiffText.allowedWhereLoadedFailed(2),
    );
  });
});

describe("a witness names its subject by what its question did to it", () => {
  const contractor = { roles: ["contractor"] };
  const witnessOf = async (question: DiffQuestion): Promise<string | undefined> => {
    const diff = await diffOf(loaded, widened, [question]);
    const layout = view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 }));
    return layout.result?.sections[0]?.rows[0]?.witness;
  };

  it("a weakening is the subject without the grant it dropped, never the subject itself", async () => {
    const question: DiffQuestion = {
      from: "Weakening",
      of: "Pin",
      edit: "without role editor",
      subjectId: "omar",
      input: { subject: { id: "omar", ...contractor }, action: "read" },
    };
    expect(await witnessOf(question)).toBe(
      "Witness: omar without role editor · read · no resource: denied under the loaded policy, allowed under the draft.",
    );
  });

  it("a synthesised question built on a known subject names it with the grants added, and an empty one names none", async () => {
    const onKnown: DiffQuestion = {
      from: "Synthesised",
      of: "Pin",
      grants: ["with role contractor"],
      subjectId: "omar",
      input: { subject: { id: "omar", ...contractor }, action: "read" },
    };
    expect(await witnessOf(onKnown)).toContain("Witness: omar with role contractor · read");
    const onEmpty: DiffQuestion = { ...onKnown, of: undefined, subjectId: "synthesised" };
    expect(await witnessOf(onEmpty)).toContain("Witness: any subject holding role contractor · read");
  });

  it("the affected line names the same phrase", async () => {
    const question: DiffQuestion = {
      from: "Weakening",
      of: "Pin",
      edit: "without role editor",
      subjectId: "omar",
      input: { subject: { id: "omar", ...contractor }, action: "read" },
    };
    const diff = await diffOf(loaded, widened, [question]);
    const row = view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 })).result?.sections[0]?.rows[0];
    expect(row?.affected?.text).toBe("Reaches omar without role editor (pin).");
  });
});

describe("a viewer without the remedies grant is shown no synthesised subject and no synthesised clause", () => {
  it("the questions line drops its clause, and a synthesised subject is not named", async () => {
    const synthesised: DiffQuestion = {
      from: "Synthesised",
      subjectId: "synthesised",
      grants: ["with role contractor"],
      of: undefined,
      input: { subject: { id: "synthesised", roles: ["contractor"] }, action: "read" },
    };
    const diff = await diffOf(loaded, widened, [asking("carol", "contractor"), synthesised]);
    const plan = policyDiffPlan([]);

    const granted = view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 }), noDiffViewState, { ...context, granted: true });
    expect(granted.result?.sections[0]?.rows[0]?.affected?.text).toBe("Reaches carol (pin) and any subject holding role contractor.");
    expect(view(PolicyDiffState.Planned({ base: draftBase, plan, questions: sources }), noDiffViewState, { ...context, granted: true }).run?.source).toContain(
      "synthesised",
    );

    const refused = { ...context, granted: false };
    expect(view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 }), noDiffViewState, refused).result?.sections[0]?.rows[0]?.affected?.text).toBe(
      "Reaches carol (pin).",
    );
    expect(view(PolicyDiffState.Planned({ base: draftBase, plan, questions: sources }), noDiffViewState, refused).run?.source).not.toContain("synthesised");
  });
});

describe("the revision choice", () => {
  const plan = policyDiffPlan([asking("a", "contractor")]);
  const planned = (base: DiffBase) => view(PolicyDiffState.Planned({ base, plan, questions: sources })).compare;

  it("lists the earlier revisions newest first with the chosen one selected, and only when there is more than one", () => {
    const revisions = DiffBase.Revisions({ name: "docs.edit", older: "bbbb2222", newer: "cccc3333", earlier: ["bbbb2222", "aaaa1111"] });
    expect(planned(revisions)).toEqual({
      label: dockText.diff.compareWith,
      selected: "bbbb2222",
      options: [
        { value: "bbbb2222", text: "docs.edit#bbbb2222" },
        { value: "aaaa1111", text: "docs.edit#aaaa1111" },
      ],
    });
    expect(planned(DiffBase.Revisions({ name: "docs.edit", older: "bbbb2222", newer: "cccc3333", earlier: ["bbbb2222"] }))).toBeUndefined();
    expect(planned(draftBase)).toBeUndefined();
  });
});

describe("toggled", () => {
  it("adds a key that was absent and removes one that was there", () => {
    expect(toggled(["a"], "b")).toEqual(["a", "b"]);
    expect(toggled(["a", "b"], "a")).toEqual(["b"]);
  });
});

describe("a row of the field and duty classes is led by what changed, and a pair listed twice says so", () => {
  const seeing = (fields: ReadonlyArray<string>): Policy => hasRole("editor", { fields });
  const erin = asking("erin", "editor");
  const rowsOf = async (from: Policy, to: Policy, direction: 0 | 1) => {
    const diff = await diffOf(from, to, [erin]);
    return view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 }), noDiffViewState, { compared: { loaded: from, draft: to }, granted: true }).result?.sections[direction]?.rows ?? [];
  };

  it("a draft that shows more fields names the fields it shows, and one that shows fewer names the fields left", async () => {
    const [more] = await rowsOf(seeing(["title"]), seeing(["title", "body"]), 0);
    expect(more?.lead).toContain("title, body");
    const [fewer] = await rowsOf(seeing(["title", "body"]), seeing(["title"]), 1);
    expect(fewer?.lead).toContain("title");
    expect(fewer?.lead).not.toContain("body");
  });

  it("a draft that shows nothing and one that shows everything are worded as no fields and all fields", async () => {
    const [none] = await rowsOf(seeing(["title"]), seeing([]), 1);
    expect(none?.lead).toContain("no fields");
    const [all] = await rowsOf(seeing(["title"]), hasRole("editor"), 0);
    expect(all?.lead).toContain("all fields");
  });

  it("a duty that was dropped is named in the widening and one that was added in the narrowing", async () => {
    const owing = obliged(obligation("audit", { level: 1 }), hasRole("editor"));
    const [dropped] = await rowsOf(owing, hasRole("editor"), 0);
    expect(dropped?.lead).toContain("audit");
    const [added] = await rowsOf(hasRole("editor"), owing, 1);
    expect(added?.lead).toContain("audit");
  });

  it("a pair with incomparable fields is listed in both lists and each row says the other list holds it too", async () => {
    const [widening] = await rowsOf(seeing(["a", "b"]), seeing(["b", "c"]), 0);
    const [narrowing] = await rowsOf(seeing(["a", "b"]), seeing(["b", "c"]), 1);
    expect(widening?.note).toBe(policyDiffText.incomparable);
    expect(narrowing?.note).toBe(policyDiffText.incomparable);
    const [plain] = await rowsOf(seeing(["title"]), seeing(["title", "body"]), 0);
    expect(plain?.note).toBeUndefined();
  });

  it("a failed side opens to the sentence that a failure is not a denial, not to a tree", async () => {
    const failing: Policy = labeled("docs.edit", hasRelationship("blocked"));
    const diff = await diffOf(failing, widened, [asking("carol", "contractor")]);
    const closed = view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 })).result?.sections[2]?.rows[0];
    const open = view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 }), { ...noDiffViewState, explanations: [closed?.key ?? ""] }).result?.sections[2]?.rows[0];
    expect(open?.explanations.columns?.[0]?.explanation).toEqual(Explanation.Note({ text: FAILURE_IS_NOT_A_DENIAL }));
  });
});

describe("a held result that went stale says so and stays re-runnable (WR-B2-03)", () => {
  const diff = PolicyDiff.Diffed({
    widenings: [],
    narrowings: [],
    failures: [],
    allowedWhereLoadedFailed: 0,
    structural: [],
    evaluated: 1,
    limits: [DiffLimit.ClockFixed()],
  });

  it("a finished or stopped result with moved questions carries the model's stale line, with the run enabled", () => {
    expect(view(PolicyDiffState.Done({ base: draftBase, diff, stale: 3 })).run?.stale).toBe(policyDiffText.stale(3));
    expect(view(PolicyDiffState.Done({ base: draftBase, diff, stale: 3 })).run?.run.disabled).toBe(false);
    expect(view(PolicyDiffState.Cancelled({ base: draftBase, partial: diff, done: 1, total: 5, stale: 1 })).run?.stale).toBe(policyDiffText.stale(1));
    expect(view(PolicyDiffState.Cancelled({ base: draftBase, partial: diff, done: 1, total: 5, stale: 1 })).run?.run.disabled).toBe(false);
  });

  it("a result whose questions did not move, and every state that holds no result, carries none", () => {
    const plan = policyDiffPlan([asking("a", "contractor")]);
    expect(view(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 })).run?.stale).toBeUndefined();
    expect(view(PolicyDiffState.Cancelled({ base: draftBase, partial: diff, done: 1, total: 5, stale: 0 })).run?.stale).toBeUndefined();
    expect(view(PolicyDiffState.Planned({ base: draftBase, plan, questions: sources })).run?.stale).toBeUndefined();
    expect(view(PolicyDiffState.Running({ base: draftBase, plan, done: 1, total: 5 })).run?.stale).toBeUndefined();
    expect(view(PolicyDiffState.RunFailed({ base: draftBase, error: "Defect" })).run?.stale).toBeUndefined();
  });
});

describe("what the polite region says when a run ends", () => {
  const diff = PolicyDiff.Diffed({
    widenings: [],
    narrowings: [],
    failures: [],
    allowedWhereLoadedFailed: 0,
    structural: [],
    evaluated: 4,
    limits: [DiffLimit.ClockFixed()],
  });
  const plan = policyDiffPlan([asking("a", "contractor")]);

  it("is the summary of a finished run, the cancel sentence of a stopped one and the failure of one that could not finish", () => {
    expect(diffAnnouncement(PolicyDiffState.Done({ base: draftBase, diff, stale: 0 }))).toBe(
      policyDiffText.summary({ widenings: 0, narrowings: 0, failures: 0, evaluated: 4 }),
    );
    expect(diffAnnouncement(PolicyDiffState.Cancelled({ base: draftBase, partial: undefined, done: 1, total: 5, stale: 0 }))).toBe(
      policyDiffText.cancelledAnnouncement,
    );
    expect(diffAnnouncement(PolicyDiffState.RunFailed({ base: draftBase, error: "Defect" }))).toBe(policyDiffText.runFailed("Defect"));
  });

  it("is nothing for a state that is no end", () => {
    expect(diffAnnouncement(PolicyDiffState.Unavailable())).toBeUndefined();
    expect(diffAnnouncement(PolicyDiffState.Identical({ base: draftBase }))).toBeUndefined();
    expect(diffAnnouncement(PolicyDiffState.Planned({ base: draftBase, plan, questions: sources }))).toBeUndefined();
    expect(diffAnnouncement(PolicyDiffState.Running({ base: draftBase, plan, done: 1, total: 5 }))).toBeUndefined();
  });
});

describe("what a result must not say (WR-A-08)", () => {
  const using = (from: Policy, to: Policy, granted = true): DiffContext => ({ compared: { loaded: from, draft: to }, granted });
  /** The layout of a finished diff of `from` to `to` over `questions`, read with `open` disclosures. */
  const resultFor = async (
    from: Policy,
    to: Policy,
    questions: ReadonlyArray<DiffQuestion>,
    context: DiffContext = using(from, to),
    open: DiffViewState = noDiffViewState,
  ) => view(PolicyDiffState.Done({ base: draftBase, diff: await diffOf(from, to, questions), stale: 0 }), open, context);
  const rowsIn = (layout: ReturnType<typeof view>, section: 0 | 1 | 2): ReadonlyArray<RowView> => layout.result?.sections[section]?.rows ?? [];

  it("a finished run is never marked partial, a run is never disabled after it, and no row is a warning", async () => {
    const layout = await resultFor(loaded, widened, [asking("carol", "contractor")]);

    expect(layout.result?.sections.map(({ partial }) => partial)).toEqual([undefined, undefined, undefined]);
    expect(layout.run?.run.disabled).toBe(false);
    expect(rowsIn(layout, 0).map(({ warn }) => warn)).toEqual([false]);
  });

  it("an empty list says so, and a list with a row does not", async () => {
    const layout = await resultFor(loaded, widened, [asking("carol", "contractor")]);

    expect(layout.result?.sections.map(({ id, empty }) => [id, empty])).toEqual([
      ["widenings", undefined],
      ["narrowings", policyDiffText.empty],
      ["failures", policyDiffText.empty],
    ]);
  });

  it("a question names the resource it asked about, and says no action when it asked for none", async () => {
    const withResource: DiffQuestion = {
      from: "Pin",
      subjectId: "carol",
      input: { subject: { id: "carol", roles: ["contractor"] }, action: "read", resource: { id: "doc-7" } },
    };
    const noAction: DiffQuestion = { from: "Pin", subjectId: "dora", input: { subject: { id: "dora", roles: ["contractor"] } } };
    const [first] = rowsIn(await resultFor(loaded, widened, [withResource]), 0);
    const [second] = rowsIn(await resultFor(loaded, widened, [noAction]), 0);

    expect(first?.lead).toContain("read on doc-7");
    expect(first?.lead).not.toContain("no resource");
    expect(second?.lead).toContain("no action on no resource");
  });

  describe("the obligation a widening or a narrowing names", () => {
    const duty = (id: string, level = 1) => obligation(id, { level });
    const owing = (duties: ReadonlyArray<ReturnType<typeof duty>>): Policy =>
      duties.reduceRight((policy: Policy, one) => obliged(one, policy), hasRole("editor"));
    const leadsOf = async (from: Policy, to: Policy, section: 0 | 1) => rowsIn(await resultFor(from, to, [asking("erin", "editor")]), section).map(({ lead }) => lead);

    it("names the duty that was dropped and not the one that stays, when the loaded allow owes several", async () => {
      expect(await leadsOf(owing([duty("audit"), duty("notify")]), owing([duty("audit")]), 0)).toEqual([
        "Drops an obligation: read on no resource no longer requires notify.",
      ]);
    });

    it("names a duty id once when the draft holds one of two duties that share it, and every id when none can be told apart", async () => {
      expect(await leadsOf(owing([duty("audit", 1), duty("audit", 2)]), owing([duty("audit", 2)]), 0)).toEqual([
        "Drops an obligation: read on no resource no longer requires audit.",
      ]);
    });

    it("names a duty whose details alone differ, and the duty a narrowing adds", async () => {
      expect(await leadsOf(owing([duty("audit", 1)]), owing([duty("audit", 2)]), 0)).toEqual([
        "Drops an obligation: read on no resource no longer requires audit.",
      ]);
      expect(await leadsOf(owing([duty("audit")]), owing([duty("audit"), duty("notify")]), 1)).toEqual([
        "Adds an obligation: read on no resource now requires notify.",
      ]);
    });
  });

  describe("a row's disclosures are its own", () => {
    const viewer: Policy = hasRole("viewer");
    const wider: Policy = anyOf([hasRole("editor"), hasRole("contractor"), hasRole("viewer")]);
    const questions = [asking("carol", "contractor"), asking("vic", "viewer")];

    it("a closed row has no columns, opening one row opens only that row, and opening its subjects opens only its own", async () => {
      const closed = await resultFor(loaded, wider, questions);
      const [first, second] = rowsIn(closed, 0);
      expect(first?.key).not.toBe(second?.key);
      expect([first, second].map((row) => row?.explanations.columns)).toEqual([undefined, undefined]);

      const opened = await resultFor(loaded, wider, questions, using(loaded, wider), { ...noDiffViewState, explanations: [first?.key ?? ""] });
      expect(rowsIn(opened, 0).map(({ explanations }) => [explanations.open, explanations.columns !== undefined])).toEqual([
        [true, true],
        [false, false],
      ]);
    });

    it("opens the subjects of one row and leaves the other's shortened", async () => {
      const many = [
        ...Array.from({ length: 9 }, (_, index) => asking(`c${String(index)}`, "contractor")),
        ...Array.from({ length: 9 }, (_, index) => asking(`v${String(index)}`, "viewer")),
      ];
      const [first, second] = rowsIn(await resultFor(loaded, wider, many), 0);
      const opened = rowsIn(await resultFor(loaded, wider, many, using(loaded, wider), { ...noDiffViewState, subjects: [first?.key ?? ""] }), 0);

      expect(opened.map(({ affected }) => affected?.toggle?.expanded)).toEqual([true, false]);
      expect(second?.affected?.toggle?.expanded).toBe(false);
    });

    it("a failure's disclosure is its own too", async () => {
      const failing: Policy = labeled("docs.edit", hasRelationship("blocked"));
      const two = [asking("carol", "contractor"), asking("vic", "viewer")];
      const layout = await resultFor(failing, wider, two);
      const [first] = rowsIn(layout, 2);
      expect(rowsIn(layout, 2)).toHaveLength(2);
      const opened = rowsIn(await resultFor(failing, wider, two, using(failing, wider), { ...noDiffViewState, explanations: [first?.key ?? ""] }), 2);

      expect(opened.map(({ explanations }) => explanations.open)).toEqual([true, false]);
    });

    it("without the two policies an opened row has no columns, and its branch is its path", async () => {
      const [row] = rowsIn(await resultFor(loaded, widened, [asking("carol", "contractor")], { compared: undefined, granted: true }), 0);
      expect(row?.lead).toMatch(/^Newly allowed: read on no resource, through \$[.\d]*\.$/);
      const [opened] = rowsIn(
        await resultFor(loaded, widened, [asking("carol", "contractor")], { compared: undefined, granted: true }, { ...noDiffViewState, explanations: [row?.key ?? ""] }),
        0,
      );
      expect(opened?.explanations).toMatchObject({ open: true, columns: undefined });
      void viewer;
    });
  });

  describe("the subjects a row names", () => {
    const many = (count: number) => Array.from({ length: count }, (_, index) => asking(`s${String(index)}`, "contractor"));

    it("shows the whole list at exactly eight subjects and the disclosure from nine", async () => {
      const [eight] = rowsIn(await resultFor(loaded, widened, many(8)), 0);
      const [nine] = rowsIn(await resultFor(loaded, widened, many(9)), 0);

      expect(eight?.affected?.toggle).toBeUndefined();
      expect(eight?.affected?.text).not.toContain("more");
      expect(nine?.affected?.toggle).toEqual({ text: dockText.diff.subjects(false, 9), expanded: false });
    });

    it("a row whose only subjects are synthesised names none to a viewer without the grant, and some with it", async () => {
      const synthesised: DiffQuestion = {
        from: "Synthesised",
        subjectId: "synthesised",
        grants: ["with role contractor"],
        of: undefined,
        input: { subject: { id: "synthesised", roles: ["contractor"] }, action: "read" },
      };
      const [refused] = rowsIn(await resultFor(loaded, widened, [synthesised], { ...using(loaded, widened), granted: false }), 0);
      const [granted] = rowsIn(await resultFor(loaded, widened, [synthesised]), 0);

      expect(refused?.affected).toBeUndefined();
      expect(granted?.affected?.text).toBe("Reaches any subject holding role contractor.");
    });
  });

  describe("a pair listed in both lists says so only for the same witness and kind", () => {
    const loadedFields: Policy = hasRole("editor", { fields: ["a", "b"] });
    const draftFields: Policy = hasRole("editor", { fields: ["b", "c"] });

    it("two different witnesses in opposite directions carry no note", async () => {
      const layout = await resultFor(loaded, hasRole("owner"), [asking("erin", "editor"), asking("olga", "owner")]);

      expect(rowsIn(layout, 0).map(({ note }) => note)).toEqual([undefined]);
      expect(rowsIn(layout, 1).map(({ note }) => note)).toEqual([undefined]);
    });

    it("a duty dropped and a field set that differs both ways for one witness: only the pair of one kind says so", async () => {
      const from = obliged(obligation("audit", { level: 1 }), loadedFields);
      const layout = await resultFor(from, draftFields, [asking("erin", "editor")]);
      const widenings = rowsIn(layout, 0);

      expect(widenings.map(({ lead }) => lead.split(":")[0])).toEqual(["Sees more fields", "Drops an obligation"]);
      expect(widenings.map(({ note }) => note)).toEqual([policyDiffText.incomparable, undefined]);
    });
  });

  describe("a narrowing's branch is the loaded policy's, and a widening's the draft's", () => {
    const editors: Policy = anyOf([hasRole("editor"), hasRole("owner")]);
    const viewers: Policy = anyOf([hasRole("viewer"), hasRole("owner")]);

    it("names the branch of the policy the allow came through", async () => {
      const [narrowing] = rowsIn(await resultFor(editors, viewers, [asking("erin", "editor")]), 1);
      const [widening] = rowsIn(await resultFor(editors, viewers, [asking("vic", "viewer")]), 0);

      expect(narrowing?.lead).toContain("editor");
      expect(narrowing?.lead).not.toContain("viewer");
      expect(widening?.lead).toContain("viewer");
      expect(widening?.lead).not.toContain("editor");
    });
  });

  describe("the changed nodes", () => {
    it("name the node a draft removed by the loaded policy's label, and one it added by the draft's", async () => {
      const from: Policy = anyOf([hasRole("editor"), hasRole("owner")]);
      const to: Policy = anyOf([hasRole("editor")]);
      const questions = [asking("carol", "owner")];
      const opened = { ...noDiffViewState, changedNodes: true };

      const removed = (await resultFor(from, to, questions, using(from, to), opened)).result?.changedNodes?.lines ?? [];
      expect(removed.some((line) => /^removed node at \$\.1: .*owner/.test(line))).toBe(true);
      const added = (await resultFor(to, from, questions, using(to, from), opened)).result?.changedNodes?.lines ?? [];
      expect(added.some((line) => /^added node at \$\.1: .*owner/.test(line))).toBe(true);
    });

    it("carry their before and after labels once open, and none without the policies to read them from", async () => {
      const from: Policy = anyOf([hasRole("editor"), hasRole("owner")]);
      const to: Policy = anyOf([hasRole("editor"), hasRole("contractor")]);
      const questions = [asking("carol", "contractor")];
      const opened = { ...noDiffViewState, changedNodes: true };

      const withLabels = (await resultFor(from, to, questions, using(from, to), opened)).result?.changedNodes;
      expect(withLabels?.lines.some((line) => line.includes("owner") && line.includes("contractor"))).toBe(true);

      const without = (await resultFor(from, to, questions, { compared: undefined, granted: true }, opened)).result?.changedNodes;
      expect(without?.open).toBe(true);
      expect(without?.lines.length).toBe(withLabels?.lines.length);
      expect(without?.lines.some((line) => line.includes("owner") || line.includes("contractor"))).toBe(false);
    });
  });
});
