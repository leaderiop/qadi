import { describe, expect, it } from "vitest";
import { MatrixState, dockText, matrixText } from "@qadi/devtools";
import {
  accessLayout,
  addAction,
  addObserved,
  addResource,
  addTypedSubject,
  blankSubject,
  choosePolicy,
  disclosureAfterPress,
  focusAfterRun,
  formOpen,
  matrixAnnouncement,
  removeAction,
  removeResource,
  removeTypedSubject,
  renameTypedSubject,
  simulatorSubject,
  toggleCandidate,
} from "../../src/state/AccessView.ts";
import type { MatrixDraft } from "../../src/state/AccessView.ts";
import { alice, allow, draft, failed, held, mayRead, options, resultOf, snapshotOf, uncaptured } from "../support/matrixSnapshot.ts";

describe("accessLayout's empty card (ADR-QD-248, BEH-QD-1022, INV-QD-478)", () => {
  it("is the model's empty card alone while the question resolves to no policy", () => {
    const layout = accessLayout(snapshotOf({ policy: undefined, plan: undefined }), undefined);
    expect(layout.empty).toBe(matrixText.empty);
    expect([layout.toolbar, layout.form, layout.run, layout.head]).toEqual([undefined, undefined, undefined, undefined]);
  });

  it("holds no empty card once a policy is there to ask about", () => {
    expect(accessLayout(snapshotOf(), undefined).empty).toBeUndefined();
  });
});

describe("the toolbar", () => {
  it("has the view group, the source group with each source's reason, and the question line with its disclosure", () => {
    const { toolbar } = accessLayout(snapshotOf(), undefined);
    expect(toolbar?.views).toEqual({ group: "Access view", buttons: [{ id: "matrix", text: "Matrix", pressed: true }] });
    expect(toolbar?.source.group).toBe("Source");
    expect(toolbar?.source.buttons.map(({ text, pressed, enabled }) => [text, pressed, enabled])).toEqual([
      ["Fixtures", true, true],
      ["Snapshot", false, false],
      ["Live", false, false],
    ]);
    expect(toolbar?.source.buttons.every((button) => button.why !== "")).toBe(true);
    expect(toolbar?.question.line).toBe("Matrix for docsRead on doc-1");
    // The form is open while no result is held, so the button offers to hide it.
    expect(toolbar?.question).toMatchObject({ open: true, toggle: "Hide question" });
  });

  it("names an inline policy by its label and the Live button as pressed only when it is the source in effect", () => {
    const { toolbar } = accessLayout(
      snapshotOf({
        draft: { ...draft, policy: mayRead },
        form: { policies: [], inline: mayRead, typedFields: [], choices: [] },
        source: { choice: "Live", chosen: "Live", options: options(true, true), capturedAt: undefined },
      }),
      undefined,
    );
    expect(toolbar?.question.line).toMatch(/^Matrix for .+ on doc-1$/);
    expect(toolbar?.source.buttons.filter((button) => button.pressed).map(({ text }) => text)).toEqual(["Live"]);
  });
});

describe("the form's open rule", () => {
  it("is open while no result is held, closes when a run starts and when a result is held, and the viewer's choice holds for its phase only", () => {
    expect(["Idle", "RunFailed"].map((phase) => formOpen(phase as "Idle", undefined))).toEqual([true, true]);
    expect(["Running", "Held"].map((phase) => formOpen(phase as "Held", undefined))).toEqual([false, false]);

    // `Edit question` after a result is held opens it, and the next run's phases return it to the default.
    const reopened = disclosureAfterPress("Held", false);
    expect(reopened).toEqual({ open: true, at: "Held" });
    expect(formOpen("Held", reopened)).toBe(true);
    expect(formOpen("Running", reopened)).toBe(false);
    expect(formOpen("Idle", disclosureAfterPress("Idle", true))).toBe(false);
  });

  it("draws the form only while it is open", () => {
    expect(accessLayout(snapshotOf(), undefined).form).toBeDefined();
    expect(accessLayout(snapshotOf({ state: held(resultOf(allow)) }), undefined).form).toBeUndefined();
    expect(accessLayout(snapshotOf({ state: held(resultOf(allow)) }), disclosureAfterPress("Held", false)).form).toBeDefined();
  });

  it("lists the policy options, the role toggles with no typed subject among them, the chips and the typed subjects", () => {
    const { form } = accessLayout(
      snapshotOf({
        draft: { ...draft, typed: [alice] },
        form: { policies: ["docsRead", "docsEdit"], inline: mayRead, typedFields: [], choices: snapshotOf().form.choices },
      }),
      undefined,
    );
    expect(form?.policy.options.map(({ text }) => text)).toEqual(["docsRead", "docsEdit", "The Simulator's policy (inline)"]);
    expect(form?.policy.selected).toBe("0");
    expect(form?.candidates.roles).toEqual([
      { key: "Role:role:editor", text: "editor", on: true },
      { key: "NoRole:no-role", text: "no role", on: false },
    ]);
    expect(form?.candidates.typed.subjects).toEqual([{ id: "alice", fields: [] }]);
    expect(form?.actions.chips).toEqual([{ text: "read", remove: "Remove read" }]);
    expect(form?.resources.chips).toEqual([{ text: "doc-1", remove: "Remove doc-1" }]);
  });

  it("selects the named policy, the inline option for a body, and nothing for a name the catalogue no longer holds", () => {
    const form = { policies: ["a", "b"], inline: mayRead, typedFields: [], choices: [] };
    const selected = (policy: MatrixDraft["policy"]) => accessLayout(snapshotOf({ draft: { ...draft, policy }, form }), undefined).form?.policy.selected;
    expect([selected("b"), selected(mayRead), selected(undefined), selected("gone")]).toEqual(["1", "2", "0", undefined]);
  });
});

describe("the run row", () => {
  it("states a fixtures plan first, then offers `Run matrix` enabled and described by nothing", () => {
    const { run } = accessLayout(snapshotOf(), undefined);
    expect(run?.plan).toEqual({
      text: "Run: 2 candidates × 1 action × 1 resource = 2 evaluations, no I/O. Source: fixtures, because no snapshot is held.",
      warn: false,
    });
    expect(run?.run).toEqual({ text: "Run matrix", disabled: false, describedBy: undefined });
    expect([run?.progress, run?.stop, run?.outcome]).toEqual([undefined, undefined, undefined]);
    expect(run?.noResult).toBe(matrixText.noResult);
  });

  it("is disabled and described by the not-ready sentence, which names what is missing", () => {
    const { run } = accessLayout(snapshotOf({ plan: { _tag: "NotReady", missing: ["action", "resource"] } }), undefined);
    expect(run?.plan).toEqual({ text: "Add an action and a resource to run the matrix.", warn: false });
    expect(run?.run).toEqual({ text: "Run matrix", disabled: true, describedBy: "plan" });
  });

  it("is disabled and described by the too-large sentence, in warn", () => {
    const { run } = accessLayout(snapshotOf({ plan: { _tag: "TooLarge", cells: 2001, bound: 2000 } }), undefined);
    expect(run?.plan).toEqual({ text: matrixText.tooLarge({ cells: 2001, bound: 2000 }), warn: true });
    expect(run?.run.disabled).toBe(true);
    expect(run?.run.describedBy).toBe("plan");
  });

  it("says `Run matrix live` and the live plan with its port calls, and the real-data sentence with directory subjects", () => {
    const plan = { _tag: "Ready", candidates: 2, actions: 1, resources: 1, cells: 2, causesIO: true, ports: 2, maxPortCalls: 4 } as const;
    const live = { choice: "Live", chosen: "Live", options: options(true, false), capturedAt: undefined } as const;
    const plain = accessLayout(snapshotOf({ plan, source: live, about: { source: { _tag: "Live" }, chosen: true, withDirectory: false } }), undefined).run;
    expect(plain?.run.text).toBe("Run matrix live");
    expect(plain?.plan.text).toBe("Run live: 2 candidates × 1 action × 1 resource = 2 evaluations. It reaches the host's ports: at most 4 port calls.");

    const real = accessLayout(snapshotOf({ plan, source: live, about: { source: { _tag: "Live" }, chosen: true, withDirectory: true } }), undefined).run;
    expect(real?.plan.text).toMatch(/ These read real data about real subjects\.$/);
  });

  it("shows the progress beside `Stop matrix` while running, with `Run matrix` disabled and described by the progress", () => {
    const { run } = accessLayout(snapshotOf({ state: MatrixState.Running({ done: 3, total: 10 }) }), undefined);
    expect(run?.progress).toBe("Evaluated 3 of 10.");
    expect(run?.stop).toBe("Stop matrix");
    expect(run?.run).toEqual({ text: "Run matrix", disabled: true, describedBy: "progress" });
    expect(run?.noResult).toBeUndefined();
  });

  it("says a stopped run's sentence and a failed run's, in warn, and offers `Run matrix` again after a failure", () => {
    const stopped = accessLayout(snapshotOf({ state: MatrixState.Held({ result: resultOf(allow), stale: [], partial: { of: 4 } }) }), undefined).run;
    expect(stopped?.outcome).toEqual({ text: "Stopped after 1 of 4 evaluations. The grid is partial.", warn: false });
    expect(stopped?.noResult).toBeUndefined();

    const failedRun = accessLayout(snapshotOf({ state: MatrixState.RunFailed({ error: "Defect" }) }), undefined).run;
    expect(failedRun?.outcome).toEqual({ text: "The matrix could not finish: Defect. Nothing above was changed.", warn: true });
    expect(failedRun?.run.disabled).toBe(false);
    expect(failedRun?.noResult).toBe(matrixText.noResult);
  });
});

describe("the result head", () => {
  it("holds nothing until a result is held", () => {
    expect(accessLayout(snapshotOf(), undefined).head).toBeUndefined();
    expect(accessLayout(snapshotOf({ state: MatrixState.Running({ done: 0, total: 2 }) }), undefined).head).toBeUndefined();
  });

  it("is the summary and the measured-under line for a fully answered result, with no incomplete line and no tag", () => {
    const { head } = accessLayout(snapshotOf({ state: held(resultOf(allow, allow)) }), undefined);
    expect(head?.summary).toBe("2 cells: 2 allowed, 0 denied.");
    expect(head?.tags).toEqual([]);
    expect(head?.lines.map(({ text }) => text)).toEqual([matrixText.measuredUnder(resultOf(allow).measured)]);
  });

  it("carries the incomplete line exactly when a cell is unanswered, and the not-captured fix only when one is not captured", () => {
    const withFailure = accessLayout(snapshotOf({ state: held(resultOf(allow, failed)) }), undefined).head;
    expect(withFailure?.lines[0]).toEqual({ text: "1 cell could not be answered: 1 failed. This matrix is incomplete.", warn: true });
    expect(withFailure?.lines.map(({ text }) => text)).not.toContain(matrixText.notCapturedFix(false));

    const withMiss = accessLayout(snapshotOf({ state: held(resultOf(allow, uncaptured)) }), undefined).head;
    expect(withMiss?.lines.map(({ text }) => text)).toEqual([
      "1 cell could not be answered: 1 not captured. This matrix is incomplete.",
      "Take a new snapshot with a live run in the Simulator.",
      matrixText.measuredUnder(resultOf(allow).measured),
    ]);
  });

  it("offers the live fix once Live can be had", () => {
    const live = { choice: undefined, chosen: "Fixtures", options: options(true, false), capturedAt: undefined } as const;
    const { head } = accessLayout(snapshotOf({ source: live, state: held(resultOf(uncaptured)) }), undefined);
    expect(head?.lines.map(({ text }) => text)).toContain("Run the matrix live once to capture them.");
  });

  it("tags a stopped run `partial` and a result the question moved on from `stale`, with the stale line in warn", () => {
    const stopped = accessLayout(snapshotOf({ state: MatrixState.Held({ result: resultOf(allow), stale: [], partial: { of: 4 } }) }), undefined).head;
    expect(stopped?.tags).toEqual(["partial"]);

    const stale = accessLayout(snapshotOf({ state: MatrixState.Held({ result: resultOf(allow), stale: ["question", "source"], partial: undefined }) }), undefined).head;
    expect(stale?.tags).toEqual([dockText.matrix.stale]);
    expect(stale?.lines.at(-1)).toEqual({ text: matrixText.stale(["question", "source"]), warn: true });
  });
});

describe("what a run's end announces", () => {
  it("is the summary of a finished run, the stopped sentence of a stopped one and the failure of a failed one", () => {
    const result = resultOf(allow, failed);
    expect(matrixAnnouncement(MatrixState.Held({ result, stale: [], partial: undefined }))).toBe(matrixText.finishedAnnounced(result));
    expect(matrixAnnouncement(MatrixState.Held({ result, stale: [], partial: undefined }))).toBe("2 cells: 1 allowed, 0 denied. 1 cell could not be answered.");
    expect(matrixAnnouncement(MatrixState.Held({ result, stale: [], partial: { of: 9 } }))).toBe("Matrix stopped. The grid is partial.");
    expect(matrixAnnouncement(MatrixState.RunFailed({ error: "Defect" }))).toBe(matrixText.runFailed("Defect"));
    expect([MatrixState.Idle(), MatrixState.Running({ done: 1, total: 2 })].map(matrixAnnouncement)).toEqual([undefined, undefined]);
  });
});

describe("where focus goes when a run ends (rule F1)", () => {
  it("lands on the summary when the run button still holds focus, or the stop button that held it was removed", () => {
    expect(focusAfterRun({ pressed: "run", held: undefined, now: "run" })).toBe("summary");
    expect(focusAfterRun({ pressed: undefined, held: undefined, now: "run" })).toBe("summary");
    expect(focusAfterRun({ pressed: "run", held: "stop", now: "lost" })).toBe("summary");
  });

  it("returns to the run button after `Stop matrix`", () => {
    expect(focusAfterRun({ pressed: "stop", held: "stop", now: "lost" })).toBe("run");
    expect(focusAfterRun({ pressed: "stop", held: undefined, now: "run" })).toBe("run");
  });

  it("moves nowhere when focus is on the host or on another control, whoever pressed what", () => {
    for (const pressed of ["run", "stop", undefined] as const) {
      for (const held of ["stop", undefined] as const) {
        expect(focusAfterRun({ pressed, held, now: "elsewhere" })).toBeUndefined();
      }
    }
    // Nothing in the dock held focus and nothing of the dock's own was removed: the page's focus is not ours to take.
    expect(focusAfterRun({ pressed: "run", held: undefined, now: "lost" })).toBeUndefined();
  });
});

describe("the draft's edits", () => {
  it("adds an action once, trimmed, and a blank or repeated one changes nothing", () => {
    expect(addAction(draft, " edit ").actions).toEqual(["read", "edit"]);
    expect(addAction(draft, "read")).toBe(draft);
    expect(addAction(draft, "   ")).toBe(draft);
    expect(removeAction(addAction(draft, "edit"), 0).actions).toEqual(["edit"]);
  });

  it("adds a resource by its id once, and removes one by its place", () => {
    expect(addResource(draft, "doc-2").resources).toEqual([{ id: "doc-1" }, { id: "doc-2" }]);
    expect(addResource(draft, "doc-1")).toBe(draft);
    expect(addResource(draft, "")).toBe(draft);
    expect(removeResource(draft, 0).resources).toEqual([]);
  });

  it("switches a candidate off and on again by its key", () => {
    const off = toggleCandidate(draft, "NoRole:no-role");
    expect(off.off).toEqual(["NoRole:no-role"]);
    expect(toggleCandidate(off, "NoRole:no-role").off).toEqual([]);
  });

  it("asks about the policy at the chosen option: a name, or the Simulator's inline body", () => {
    const form = { policies: ["a", "b"], inline: mayRead, typedFields: [], choices: [] };
    expect(choosePolicy(draft, form, "1").policy).toBe("b");
    expect(choosePolicy(draft, form, "2").policy).toBe(mayRead);
    expect(choosePolicy(draft, { ...form, inline: undefined }, "2")).toBe(draft);
  });

  it("adds a typed subject with the first unused id, the Simulator's subject as it is, renames and removes by place", () => {
    const first = addTypedSubject(draft, blankSubject(draft));
    expect(first.typed.map(({ id }) => id)).toEqual(["subject-1"]);
    expect(blankSubject(first).id).toBe("subject-2");

    const copied = simulatorSubject({ id: "carol", roles: ["editor"], permissions: ["doc:read"], attributes: { team: "a" } });
    expect([copied.id, [...copied.roles], [...copied.permissions], copied.attributes]).toEqual(["carol", ["editor"], ["doc:read"], { team: "a" }]);

    const renamed = renameTypedSubject(addTypedSubject(draft, copied), 0, "carla");
    expect(renamed.typed.map(({ id }) => id)).toEqual(["carla"]);
    expect([...(renamed.typed[0]?.roles ?? [])]).toEqual(["editor"]);
    expect(removeTypedSubject(renamed, 0).typed).toEqual([]);
  });
});

describe("addObserved keeps the resource the log recorded (CR-B-01)", () => {
  const seen = { resources: [{ id: "doc-1", type: "doc", ownerId: "alice" }, { id: 7, tags: ["a"] }], omitted: 0 };

  it("adds the observed resource with every field and its real id, not an id made of its display text", () => {
    const first = addObserved(draft, seen, "0");
    expect(first.resources).toEqual([{ id: "doc-1" }, { id: "doc-1", type: "doc", ownerId: "alice" }]);
    expect(addObserved(draft, seen, "1").resources[1]).toEqual({ id: 7, tags: ["a"] });
  });

  it("de-duplicates by the whole resource, so a second pick of it changes nothing and a different resource with its id is another", () => {
    const once = addObserved(draft, seen, "1");
    expect(addObserved(once, seen, "1")).toBe(once);
    expect(addObserved(once, { resources: [{ id: 7, tags: ["b"] }], omitted: 0 }, "0").resources).toHaveLength(3);
  });

  it("answers the draft it was given for an index the reading does not list", () => {
    expect(addObserved(draft, seen, "9")).toBe(draft);
  });
});
