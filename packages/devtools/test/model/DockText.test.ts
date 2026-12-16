/**
 * The dock's own words (DVEXP-05, DVEXP-06, DVEXP-07, ADR-QD-246, DVPOL-01, ADR-QD-247).
 *
 * The island's tests pin what the panels paint; these pin the sentences that are built from a value, so a plural,
 * a first line or a disclosure's two states cannot drift where only a CLI or an MCP server would read them.
 */
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { CausedBy } from "../../src/model/CommandIndex.ts";
import { dockText } from "../../src/model/DockText.ts";

describe("the dock's own words are built from the values they are given", () => {
  it("a pause says how many components fell back, in the singular for one and with a thousands separator above it", () => {
    expect(dockText.page.paused("12:00:00.000", 0)).toBe("Page paused at 12:00:00.000.");
    expect(dockText.page.paused("12:00:00.000", 1)).toBe(
      "Page paused at 12:00:00.000; 1 component could not be shown as it was.",
    );
    expect(dockText.page.fallback(1200)).toBe("1,200 components could not be shown as they were");
  });

  it("the Guards tab's highlight button is counted in sentence case, and its reason when it is disabled is the dock's (L-122)", () => {
    expect([dockText.guards.highlight(0), dockText.guards.highlight(2), dockText.guards.highlight(1234)]).toEqual([
      "Highlight 0",
      "Highlight 2",
      "Highlight 1,234",
    ]);
    expect(dockText.guards.highlightNone).toBe("none of these guards has an element to point at");
  });

  it("every dock button word is sentence case, as the review's button-case finding asks (L-122)", () => {
    const words = [
      ...Object.values(dockText.log),
      dockText.inspector.replayInSimulator,
      ...Object.values(dockText.simulator.clocks),
      dockText.simulator.pairs,
      dockText.simulator.run,
      dockText.simulator.whatIf,
      dockText.simulator.onlyChanged,
      ...Object.values(dockText.explorer),
      dockText.guards.invalidateAll,
      dockText.access.form.noRole,
    ];
    expect(words).toEqual([
      "Live",
      "Paused",
      "Clear view",
      "Replay in simulator",
      "Live clock",
      "Deterministic clock",
      "Pairs",
      "Run",
      "What if",
      "Only what changed",
      "Simplify",
      "Cancel",
      "Apply",
      "Load",
      "Invalidate all",
      "No role",
    ]);
    for (const word of words) expect(word, word).toMatch(/^[A-Z][^A-Z]*$/);
  });

  it("the Log toolbar's toggle and clear, the Inspector's replay and the strip's stream item are worded here, as the panels paint them", () => {
    expect(dockText.log).toEqual({ live: "Live", paused: "Paused", clearView: "Clear view" });
    expect(dockText.inspector.replayInSimulator).toBe("Replay in simulator");
    const { stream } = dockText.strip;
    expect([stream.connecting, stream.connected, stream.refused(403), stream.reconnecting]).toEqual([
      "stream · connecting",
      "stream · connected",
      "stream · refused 403",
      "stream · reconnecting",
    ]);
  });

  it("a failed pause keeps only the first line of its reason", () => {
    expect(dockText.page.failed("the page moved\n  at somewhere")).toBe("The page could not be paused: the page moved.");
  });

  it("a changed question's disclosure names what its button will do", () => {
    expect(dockText.changes.disclosure(false)).toBe("Show both explanations");
    expect(dockText.changes.disclosure(true)).toBe("Hide both explanations");
    expect(dockText.changes.openInInspector("B")).toBe("Open B in inspector");
    expect(dockText.changes.at("A")).toBe("At A");
  });

  it("the marked card names its row and evaluation, and the mark button names what it does to point A", () => {
    expect(dockText.changes.marked("alice · read · doc", "e1").body).toBe("Point A is alice · read · doc, evaluation e1.");
    expect(dockText.points.markLabel(true)).toBe("Clear point A");
    expect(dockText.points.markLabel(false)).toBe("Mark as point A");
  });

  it("a chip editor's input and remove button are named for their field and their chip (WR-B-07)", () => {
    expect([dockText.fields.add("roles"), dockText.fields.remove("editor")]).toEqual(["Add roles", "Remove editor"]);
  });

  it("a record with no encoding says why, and the trace columns keep traceText's row order", () => {
    expect(dockText.rawJson.notEncodable("a cycle")).toBe("This record cannot be encoded: a cycle.");
    expect(dockText.trace.columns).toEqual(["step", "starts", "takes", "outcome"]);
  });

  it("the Pins tab's labels are the UI-SPEC's words, verbs and nouns, and a pin's label is the only thing it builds", () => {
    const { pins } = dockText;
    expect([
      pins.tab,
      pins.pinQuestion,
      pins.updatePin,
      pins.openInSimulator,
      pins.copyAsTest,
      pins.renamePin,
      pins.removePin,
      pins.pinLabel,
      pins.saveLabel,
      pins.keepOldLabel,
      pins.expectation,
      pins.none,
      pins.allow,
      pins.deny,
      pins.exportPins,
      pins.clearStored,
      pins.keepStored,
    ]).toEqual([
      "Pins",
      "Pin question",
      "Update pin",
      "Open in Simulator",
      "Copy as test",
      "Rename pin",
      "Remove pin",
      "Pin label",
      "Save label",
      "Keep old label",
      "Expectation",
      "None",
      "Allow",
      "Deny",
      "Export pins",
      "Clear stored pins",
      "Keep stored pins",
    ]);
    expect(pins.editing("alice · read · doc-1")).toBe("Editing pin: alice · read · doc-1");
  });

  it("the Pins tab's confirm sentence and disabled reasons are the UI-SPEC's", () => {
    const { pins } = dockText;
    expect(pins.clearConfirm).toBe("Clear the stored pins? This deletes them from this browser and cannot be undone.");
    expect(pins.reasons.exportDisabled).toBe("No pin has an expectation yet. Set one to Allow or Deny to export it.");
    expect(pins.reasons.blankLabel).toBe("A pin needs a label.");
    expect(pins.reasons.notExportable).toBe("This pin cannot be exported: its policy is not resolved.");
  });

  it("the export block's labels are the UI-SPEC's", () => {
    const { exportTest } = dockText;
    expect([exportTest.tab, exportTest.copy, exportTest.select, exportTest.hide]).toEqual([
      "Test",
      "Copy as test",
      "Select test",
      "Hide test",
    ]);
  });

  it("says how to make Diff available, after the reason, as the Diff button's second description (P-IN-05)", () => {
    expect(dockText.diff.unavailable.remedy).toBe("Load or simplify a draft to compare it.");
  });

  it("the Diff view's labels are the UI-SPEC's, and say `no new access` nowhere", () => {
    const { diff } = dockText;
    const labels = [
      diff.policyView,
      diff.tree,
      diff.json,
      diff.diff,
      diff.unavailable.visible,
      diff.run,
      diff.stop,
      diff.compareWith,
      diff.explanations(false),
      diff.explanations(true),
      diff.subjects(false, 10),
      diff.subjects(true, 10),
      diff.changedNodes(false, 3),
      diff.changedNodes(true, 3),
      diff.loaded,
      diff.draft,
    ];
    expect(labels).toEqual([
      "Policy view",
      "Tree",
      "JSON",
      "Diff",
      "Needs a draft or a second revision.",
      "Run the diff",
      "Stop the diff",
      "Compare with",
      "Show both explanations",
      "Hide both explanations",
      "Show all 10 subjects",
      "Hide subjects",
      "Show changed nodes (3)",
      "Hide changed nodes",
      "Loaded",
      "Draft",
    ]);
    expect(labels.filter((label) => /no new access/i.test(label))).toEqual([]);
    expect(diff.subjects(false, 1200)).toBe("Show all 1,200 subjects");
    expect(diff.explanations(false)).toBe(dockText.changes.disclosure(false));
  });

  it("the coverage labels are the UI-SPEC's, and the word `unused` is nowhere in them", () => {
    const { coverage } = dockText;
    const labels = [
      coverage.toggle,
      coverage.sourceGroup,
      coverage.recorded,
      coverage.pins,
      coverage.reset,
      coverage.keep,
      coverage.neverAsked,
    ];
    expect(labels).toEqual([
      "Coverage",
      "Coverage from",
      "Recorded decisions",
      "Asserted pins",
      "Reset coverage",
      "Keep coverage counts",
      "Never asked this session",
    ]);
    expect(labels.filter((label) => /unused/i.test(label))).toEqual([]);
  });

  it("the replay labels are the UI-SPEC's, and its disclosure is the Changes tab's", () => {
    const { replay } = dockText;
    expect([replay.run, replay.stop, replay.covers, replay.recorded, replay.draft]).toEqual([
      "Replay decisions",
      "Stop replay",
      "what this covers",
      "Recorded",
      "Draft",
    ]);
    expect(replay.explanations(false)).toBe(dockText.changes.disclosure(false));
    expect(replay.explanations(true)).toBe("Hide both explanations");
  });
});

describe("the Access tab's labels are the UI-SPEC's (ADR-QD-248, BEH-QD-1022)", () => {
  it("the tab, the view segment and the question form say what the spec says", () => {
    const { access } = dockText;
    expect([access.tab, access.viewGroup, access.matrixView, access.whoCanView]).toEqual(["Access", "Access view", "Matrix", "Who can"]);
    expect([access.editQuestion(false), access.editQuestion(true)]).toEqual(["Edit question", "Hide question"]);
    const { form } = access;
    expect([
      form.policy,
      form.inlinePolicy,
      form.candidates,
      form.declaredRoles,
      form.noRole,
      form.typedSubjects,
      form.addSubject,
      form.addSimulatorSubject,
      form.removeSubject,
      form.directoryHeading,
      form.directoryToggle,
      form.actions,
      form.addAction,
      form.resources,
      form.addResource,
      form.observedResources,
    ]).toEqual([
      "Policy",
      "The Simulator's policy (inline)",
      "candidates",
      "Declared roles",
      "No role",
      "Typed subjects",
      "Add subject",
      "Add the Simulator's subject",
      "Remove subject",
      "Directory subjects",
      "Directory subjects",
      "Actions",
      "Add action",
      "Resources",
      "Add resource",
      "Observed resources",
    ]);
    expect([form.loadDirectory(false), form.loadDirectory(true)]).toEqual(["Load directory subjects", "Reload directory subjects"]);
    expect([form.subjectHeading, form.subjectId, form.removeItem("read")]).toEqual(["subject", "id", "Remove read"]);
  });

  it("the source line and the fault summary name what they will do", () => {
    const { source, faults } = dockText.access;
    expect([source.group, source.fixtures, source.snapshot, source.live]).toEqual(["Source", "Fixtures", "Snapshot", "Live"]);
    expect([faults.summary(0), faults.summary(1), faults.summary(1234)]).toEqual(["no faults", "1 port fault", "1,234 port faults"]);
    expect([faults.toggle(false), faults.toggle(true)]).toEqual(["Show port faults", "Hide port faults"]);
  });

  it("the matrix view's buttons, axes and grid names are the UI-SPEC's", () => {
    const { matrix, whoCan } = dockText;
    expect([matrix.run(false), matrix.run(true), matrix.stop]).toEqual(["Run matrix", "Run matrix live", "Stop matrix"]);
    expect([matrix.partial, matrix.stale, matrix.axesGroup, matrix.actionsAxis, matrix.fieldsAxis]).toEqual([
      "partial",
      "stale",
      "Matrix axes",
      "Actions",
      "Fields",
    ]);
    expect([matrix.resource, matrix.action, matrix.corner]).toEqual(["Resource", "Action", "subject"]);
    expect(matrix.gridName("docs.edit", "doc-1")).toBe("Permissions of docs.edit on doc-1, by subject and action");
    expect(matrix.fieldsGridName("edit", "doc-1")).toBe("Fields of edit on doc-1, by subject");
    expect([whoCan.run(false), whoCan.run(true), whoCan.stop, whoCan.action, whoCan.resource]).toEqual([
      "Run who can",
      "Run who can live",
      "Stop who can",
      "Action",
      "Resource",
    ]);
  });

  it("the fault list's labels and the strip's button are the UI-SPEC's", () => {
    const { faults } = dockText;
    expect([faults.reset, faults.group("AttributeResolver")]).toEqual(["Reset faults", "Fault for AttributeResolver"]);
    expect([faults.none, faults.fail, faults.kill, faults.timeout, faults.slow]).toEqual(["None", "Fail", "Kill", "Timeout", "Slow"]);
    expect([faults.after, faults.by]).toEqual(["after", "by"]);
  });

  it("the Sandbox tab's labels are the UI-SPEC's", () => {
    const { sandbox } = dockText;
    expect([sandbox.tab, sandbox.start, sandbox.reset, sandbox.decideAs, sandbox.yourself]).toEqual([
      "Sandbox",
      "Start sandbox",
      "Reset sandbox",
      "Decide as",
      "Yourself",
    ]);
    expect(sandbox.bannerRegion).toBe("Devtools sandbox");
    expect([sandbox.source, sandbox.fixtures, sandbox.snapshot, sandbox.showLane]).toEqual(["Source", "Fixtures", "Snapshot", "Show sandbox lane"]);
    expect([sandbox.holdGroup("hasRole editor · doc-1"), sandbox.notHeld, sandbox.pending, sandbox.rechecking]).toEqual([
      "Hold for hasRole editor · doc-1",
      "Not held",
      "Pending",
      "Rechecking",
    ]);
  });

  it("the lens popover's hold labels and the Log's source labels are the UI-SPEC's", () => {
    const { sandbox, lane } = dockText;
    expect([sandbox.tag, sandbox.holdPending, sandbox.holdRechecking, sandbox.releaseHold]).toEqual([
      "SANDBOX",
      "Hold Pending",
      "Hold Rechecking",
      "Release hold",
    ]);
    expect([lane.group, lane.page, lane.lane]).toEqual(["Log source", "Page", "Sandbox lane"]);
  });
});

describe("a row's verdict labels and ids words (DVCLI-01, ADR-QD-246)", () => {
  it("shows each verdict as its word, and an outcome with no decision as NO DECISION rather than UNKNOWN", () => {
    expect(dockText.verdicts).toEqual({ Allow: "ALLOW", Deny: "DENY", Error: "ERROR", Unknown: "NO DECISION" });
  });

  it("shows a policy node's status as the verdict word it shares, and a node never reached as NOT REACHED, not a denial (DVCLI-02, INV-QD-005)", () => {
    expect(dockText.nodeStates).toEqual({ Allowed: "ALLOW", Denied: "DENY", NeverResolved: "NOT REACHED" });
    expect(dockText.nodeStates.Allowed).toBe(dockText.verdicts.Allow);
    expect(dockText.nodeStates.Denied).toBe(dockText.verdicts.Deny);
  });

  it("names a resource by its string id, else by its field names", () => {
    expect([{ id: "doc-1", owner: "x" }, { owner: "x", tenant: 3 }, { id: 7 }].map(dockText.resourceText)).toEqual([
      "doc-1",
      "owner, tenant",
      "id",
    ]);
  });

  it("words the ids line and the erased prefix once", () => {
    expect(dockText.ids).toEqual({ evaluation: "evaluation", trace: "trace", span: "span", separator: " · ", erased: "erased:" });
  });

  it("words the Inspector's sub-view labels once, in the model", () => {
    expect(dockText.subViews).toEqual({ whyNot: "Why not", explanation: "Explanation", trace: "Trace", rawJson: "Raw JSON" });
  });
});

describe("the joins' words are the UI-SPEC's (DVJOIN-01, DVJOIN-02, INV-QD-516)", () => {
  const { joins } = dockText;

  it("the trace chip's action, description, three results and fallback say that it copies and never that it opens", () => {
    expect(joins.copyTrace).toBe("Copy for Effect DevTools");
    expect(joins.copyTraceDescription).toBe(
      "Effect DevTools receives this trace when the app that made the decision provides Effect's DevTools layer.",
    );
    expect(joins.copy).toEqual({
      copied: "Trace id copied. In Effect DevTools, open the Tracer and find the trace with this id.",
      unavailable: "Copying is not available on this page. Select the trace id, then copy it with your keyboard or menu.",
      refused: "The browser refused the copy. Select the trace id, then copy it with your keyboard or menu.",
    });
    expect(joins.selectTrace).toBe("Select trace id");
    // The only `open` is the reader's own step in Effect DevTools, never the chip's.
    for (const word of [joins.copyTrace, joins.copyTraceDescription, joins.selectTrace]) expect(word).not.toMatch(/open/i);
  });

  it("the column header is `cause`, and each state's cell and description are the UI-SPEC's", () => {
    expect(joins.cause).toBe("cause");
    const command = CausedBy.Command({ name: "Publish", path: "Article/editor" });
    expect(joins.cell(command)).toBe("Publish (Article/editor)");
    expect(joins.description(command)).toBe("caused by Command Publish (Article/editor)");
    expect(joins.cell(CausedBy.NoCommandRecorded())).toBe("none recorded");
    expect(joins.description(CausedBy.NoCommandRecorded())).toBe("no recorded command began this trace");
    expect(joins.cell(CausedBy.NotRecording())).toBe("not covered");
    expect(joins.description(CausedBy.NotRecording())).toBe(
      "the command index does not cover this decision: it started after it, or dropped its oldest entries to make room",
    );
    expect(joins.cell(CausedBy.Untraced())).toBe("no trace");
    expect(joins.description(CausedBy.Untraced())).toBe("this decision carries no trace id, so no command can be joined to it");
  });

  it("no output of any joins word is blank or says `no cause`, in any case, over names and paths of any text", () => {
    const outputs = (name: string, path: string): ReadonlyArray<string> => {
      const states = [CausedBy.Command({ name, path }), CausedBy.NoCommandRecorded(), CausedBy.NotRecording(), CausedBy.Untraced()];
      return [
        joins.cause,
        joins.copyTrace,
        joins.copyTraceDescription,
        ...Object.values(joins.copy),
        joins.selectTrace,
        ...states.flatMap((state) => [joins.cell(state), joins.description(state)]),
      ];
    };
    fc.assert(
      fc.property(fc.string(), fc.string(), (name, path) => {
        // A name that itself spells the phrase is the host's text, not a word of the join.
        const hostText = `${name} ${path}`.toLowerCase().includes("no cause");
        for (const output of outputs(name, path)) {
          expect(output).not.toBe("");
          if (!hostText) expect(output.toLowerCase()).not.toContain("no cause");
        }
      }),
      { numRuns: 500 },
    );
  }, 60_000);
});
