/**
 * The Sandbox tab as a pure view (DVEXR-03, DVEXR-04, BEH-QD-1038, INV-QD-478): which card the state section shows, why a start
 * is refused, which segment button is pressed, which questions get a hold row and in what order, and what each refusal says.
 * Words are the model's, so the tests read them from `dockText` and `sandboxText` and pin only what the view decides.
 */
import * as HashMap from "effect/HashMap";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import { describe, expect, it } from "vitest";
import { GatePolicy, gateKeyOf, hasRole, makeSubject } from "@qadi/core";
import type { Resource } from "@qadi/core";
import { CandidateSubject, Hold, dockText, faultsText, sandboxText } from "@qadi/devtools";
import type { CapturedAnswers, GateGroup, Sandbox, SandboxSource } from "@qadi/devtools";
import type { SandboxRefusal, SandboxState } from "../../src/sandbox/Sandbox.ts";
import { holdOf, questionOf, refusalLine, sandboxTabView, sourceChosen } from "../../src/state/SandboxView.ts";
import type { HoldsSection, SandboxViewInput } from "../../src/state/SandboxView.ts";

const own = makeSubject({ id: "u1" });
const capture: CapturedAnswers = Object.create(null);

const sandbox = (over: Partial<Sandbox> = {}): Sandbox => ({
  subject: CandidateSubject.Typed({ subject: own }),
  asYourself: true,
  source: { _tag: "Fixtures" },
  faults: HashMap.empty(),
  holds: HashMap.empty(),
  activatedAt: 0,
  ...over,
});

const off: SandboxState = { sandbox: undefined, capturedAt: undefined };
const on = (over: Partial<Sandbox> = {}, capturedAt: number | undefined = undefined): SandboxState => ({ sandbox: sandbox(over), capturedAt });

const doc: Resource = { id: "doc-1" };

/** A group of guards asking `role` of `doc`, as the registry's join leaves it. */
const group = (role: string, over: Partial<GateGroup> = {}): GateGroup => {
  const policy = GatePolicy.Body({ policy: hasRole(role) });
  return {
    key: gateKeyOf(policy, doc),
    policy,
    resource: doc,
    label: `hasRole ${role}`,
    instances: [],
    counts: [{ state: "Denied", count: 1 }],
    locatable: 0,
    collided: false,
    ...over,
  };
};

const keyOf = (role: string): string => Option.getOrThrow(gateKeyOf(GatePolicy.Body({ policy: hasRole(role) }), doc));

const input = (over: Partial<SandboxViewInput> = {}): SandboxViewInput => ({
  state: off,
  yourself: Result.succeed(own),
  paused: false,
  capture: undefined,
  startSource: "Fixtures",
  groups: [],
  laneCount: 0,
  ...over,
});

const holdsOf = (view: ReturnType<typeof sandboxTabView>): Extract<HoldsSection, { _tag: "Rows" }> => {
  if (view.holds._tag !== "Rows") throw new Error("the holds section holds no rows");
  return view.holds;
};

describe("the state section", () => {
  it("is the off card with `Start sandbox` and no refusal while nothing stops a start", () => {
    expect(sandboxTabView(input()).state).toEqual({
      _tag: "Off",
      title: sandboxText.tab.offTitle,
      body: sandboxText.tab.offBody,
      start: dockText.sandbox.start,
      refusal: undefined,
    });
  });

  it("refuses a start on a paused page with the model's sentence", () => {
    expect(sandboxTabView(input({ paused: true })).state).toMatchObject({ _tag: "Off", refusal: sandboxText.tab.startRefusedPaused });
  });

  it.each(["SubjectUnknown", "KeyOnly"] as const)("refuses a start when the page's own subject is %s, naming the subject to choose", (failure) => {
    expect(sandboxTabView(input({ yourself: Result.fail(failure) })).state).toMatchObject({
      _tag: "Off",
      refusal: sandboxText.tab.startRefusedNoSubject,
    });
  });

  it("refuses a start on a page with no binding before it says the page is paused or has no subject", () => {
    const view = sandboxTabView(input({ yourself: Result.fail("NoBinding"), paused: true }));

    expect(view.state).toMatchObject({ _tag: "Off", refusal: sandboxText.tab.startRefusedNoBinding });
  });

  it("says a paused page before a missing subject", () => {
    expect(sandboxTabView(input({ yourself: Result.fail("SubjectUnknown"), paused: true })).state).toMatchObject({
      refusal: sandboxText.tab.startRefusedPaused,
    });
  });

  it("is the on heading, the detail the banner reads and `Reset sandbox` while a sandbox is on, whatever else holds", () => {
    const state = on({ faults: HashMap.empty() });

    expect(sandboxTabView(input({ state, paused: true, yourself: Result.fail("NoBinding") })).state).toEqual({
      _tag: "On",
      heading: sandboxText.tab.onHeading,
      detail: sandboxText.tab.onDetail(state.sandbox ?? sandbox(), undefined),
      reset: dockText.sandbox.reset,
    });
  });

  it("names the snapshot's time in the detail when the sandbox answers from a snapshot", () => {
    const state = on({ source: { _tag: "Snapshot", answers: capture } }, 7_200_000);
    const card = sandboxTabView(input({ state, capture })).state;

    expect(card).toMatchObject({ _tag: "On", detail: sandboxText.tab.onDetail(state.sandbox ?? sandbox(), 7_200_000) });
    expect(card._tag === "On" ? card.detail : "").not.toBe(sandboxText.tab.onDetail(state.sandbox ?? sandbox(), undefined));
  });
});

describe("the Decide as section", () => {
  it("presses `Yourself` and reads its line, before a start and while on as yourself", () => {
    for (const state of [off, on()]) {
      const { decide } = sandboxTabView(input({ state }));

      expect(decide.group).toBe(dockText.sandbox.decideAs);
      expect(decide.yourself).toEqual({ id: "Yourself", text: dockText.sandbox.yourself, pressed: true, enabled: true, why: undefined });
      expect(decide.line).toBe(sandboxText.tab.yourselfLine("u1", { _tag: "Fixtures" }, undefined));
    }
  });

  it("reads the source the viewer chose in the line before a start", () => {
    const { decide } = sandboxTabView(input({ capture, startSource: "Snapshot" }));

    expect(decide.line).toBe(sandboxText.tab.yourselfLine("u1", { _tag: "Snapshot", answers: capture }, undefined));
  });

  it("does not press `Yourself` while the sandbox decides as another subject", () => {
    const state = on({ asYourself: false, subject: CandidateSubject.NoRole() });

    expect(sandboxTabView(input({ state })).decide.yourself).toMatchObject({ pressed: false, enabled: true });
  });

  it("disables `Yourself` and says why for a shared subject that is a key only", () => {
    const { decide } = sandboxTabView(input({ yourself: Result.fail("KeyOnly") }));

    expect(decide.yourself).toMatchObject({ pressed: false, enabled: false, why: sandboxText.tab.yourselfUnavailable });
    expect(decide.line).toBe(sandboxText.tab.yourselfUnavailable);
  });

  it("disables `Yourself` and says the subject is not known when the dock has none, or no sandbox to enter", () => {
    expect(sandboxTabView(input({ yourself: Result.fail("SubjectUnknown") })).decide.yourself).toMatchObject({
      enabled: false,
      why: sandboxText.tab.startRefusedNoSubject,
    });
    expect(sandboxTabView(input({ yourself: Result.fail("NoBinding") })).decide.yourself).toMatchObject({
      enabled: false,
      why: sandboxText.tab.startRefusedNoBinding,
    });
  });
});

describe("the Source section", () => {
  it("has `Fixtures` and `Snapshot` and no third button, and the no-live note", () => {
    const { source } = sandboxTabView(input({ capture }));

    expect(source.group).toBe(dockText.sandbox.source);
    expect(source.buttons.map(({ id, text }) => [id, text])).toEqual([
      ["Fixtures", dockText.sandbox.fixtures],
      ["Snapshot", dockText.sandbox.snapshot],
    ]);
    expect(source.note).toBe(sandboxText.tab.noLive);
  });

  it("disables `Snapshot` with its reason until the Simulator holds a capture, and enables it with none", () => {
    expect(sandboxTabView(input()).source.buttons[1]).toMatchObject({ enabled: false, why: sandboxText.tab.snapshotUnavailable });
    expect(sandboxTabView(input({ capture })).source.buttons[1]).toMatchObject({ enabled: true, why: undefined });
    expect(sandboxTabView(input()).source.buttons[0]).toMatchObject({ enabled: true, why: undefined });
  });

  it("presses the chosen start source before a start, and falls back to fixtures when its capture is gone", () => {
    const pressed = (view: ReturnType<typeof sandboxTabView>) => view.source.buttons.filter((button) => button.pressed).map(({ id }) => id);

    expect(pressed(sandboxTabView(input()))).toEqual(["Fixtures"]);
    expect(pressed(sandboxTabView(input({ capture, startSource: "Snapshot" })))).toEqual(["Snapshot"]);
    expect(pressed(sandboxTabView(input({ startSource: "Snapshot" })))).toEqual(["Fixtures"]);
  });

  it("presses the sandbox's own source while on, whatever the start choice was", () => {
    const state = on({ source: { _tag: "Snapshot", answers: capture } });

    expect(sandboxTabView(input({ state, capture, startSource: "Fixtures" })).source.buttons.filter((button) => button.pressed)).toMatchObject([
      { id: "Snapshot" },
    ]);
  });

  it("chooses a source from a button: fixtures always, a snapshot only over a capture", () => {
    expect(sourceChosen("Fixtures", undefined)).toEqual({ _tag: "Fixtures" });
    expect(sourceChosen("Snapshot", undefined)).toBeUndefined();
    expect(sourceChosen("Snapshot", capture)).toEqual({ _tag: "Snapshot", answers: capture } satisfies SandboxSource);
  });
});

describe("the held questions section", () => {
  it("is the muted `while off` line before a start, whatever guards are registered", () => {
    const { holds } = sandboxTabView(input({ groups: [group("editor")] }));

    expect(holds).toEqual({
      _tag: "Line",
      heading: sandboxText.tab.heldHeading,
      lead: sandboxText.tab.holdsLead,
      text: sandboxText.tab.holdsWhileOff,
    });
  });

  it("is the no-guard line while on with no registered question, and for a guard whose question has no key", () => {
    expect(sandboxTabView(input({ state: on() })).holds).toMatchObject({ _tag: "Line", text: sandboxText.tab.noGuard });
    expect(sandboxTabView(input({ state: on(), groups: [group("editor", { key: Option.none() })] })).holds).toMatchObject({
      _tag: "Line",
      text: sandboxText.tab.noGuard,
    });
  });

  it("lists one row per question in registration order, naming the question as the Guards tab does", () => {
    const groups = [group("editor"), group("admin"), group("owner")];
    const { rows } = holdsOf(sandboxTabView(input({ state: on(), groups })));

    expect(rows.map(({ key }) => key)).toEqual([keyOf("editor"), keyOf("admin"), keyOf("owner")]);
    expect(rows.map(({ question }) => question)).toEqual(["hasRole editor · doc-1", "hasRole admin · doc-1", "hasRole owner · doc-1"]);
    expect(rows[0]?.group).toBe(dockText.sandbox.holdGroup("hasRole editor · doc-1"));
    expect(rows[0]?.buttons.map(({ id, text }) => [id, text])).toEqual([
      ["NotHeld", dockText.sandbox.notHeld],
      ["Pending", dockText.sandbox.pending],
      ["Rechecking", dockText.sandbox.rechecking],
    ]);
  });

  it("is one row for every guard that asks the same question", () => {
    const { rows } = holdsOf(sandboxTabView(input({ state: on(), groups: [group("editor"), group("editor"), group("admin")] })));

    expect(rows.map(({ key }) => key)).toEqual([keyOf("editor"), keyOf("admin")]);
  });

  it("names a question that has no resource by its policy alone", () => {
    const { rows } = holdsOf(sandboxTabView(input({ state: on(), groups: [group("editor", { resource: undefined })] })));

    expect(rows[0]?.question).toBe("hasRole editor");
  });

  it("presses `Not held` by default, and the way a question is held", () => {
    const holds = HashMap.make([keyOf("editor"), Hold.Pending()], [keyOf("admin"), Hold.Rechecking()]);
    const { rows } = holdsOf(sandboxTabView(input({ state: on({ holds }), groups: [group("editor"), group("admin"), group("owner")] })));

    const pressed = rows.map((row) => row.buttons.filter((button) => button.pressed).map(({ id }) => id));
    expect(pressed).toEqual([["Pending"], ["Rechecking"], ["NotHeld"]]);
  });

  it("keeps a held question no guard registers any more, after the registered ones, so a hold is never lost", () => {
    const holds = HashMap.make(["gone-question", Hold.Pending()]);
    const { rows } = holdsOf(sandboxTabView(input({ state: on({ holds }), groups: [group("editor")] })));

    expect(rows.map(({ key }) => key)).toEqual([keyOf("editor"), "gone-question"]);
    expect(rows[1]).toMatchObject({ question: "gone-question", tag: undefined });
    expect(rows[1]?.buttons.filter((button) => button.pressed).map(({ id }) => id)).toEqual(["Pending"]);
  });

  it("tags a row with its worst guard's state, in that state's own treatment", () => {
    const denied = group("editor", { counts: [{ state: "Denied", count: 1 }, { state: "Allowed", count: 2 }] });
    const pending = group("admin", { counts: [{ state: "Pending", count: 1 }] });
    const { rows } = holdsOf(sandboxTabView(input({ state: on(), groups: [denied, pending] })));

    expect(rows.map(({ tag }) => tag)).toEqual([
      { label: "DENY", tone: "deny" },
      { label: "PENDING", tone: "none" },
    ]);
  });

  it("answers the question at a key from its group, or the key itself for one nothing registers", () => {
    const groups = [group("editor")];

    expect(questionOf(groups, keyOf("editor"))).toBe("hasRole editor · doc-1");
    expect(questionOf(groups, "unknown")).toBe("unknown");
  });

  it("turns a segment choice into the hold it sets, `Not held` releasing", () => {
    expect(holdOf("NotHeld")).toBeUndefined();
    expect(holdOf("Pending")).toEqual(Hold.Pending());
    expect(holdOf("Rechecking")).toEqual(Hold.Rechecking());
  });
});

describe("the lane line", () => {
  it("is absent while the lane is empty and counts its decisions otherwise", () => {
    expect(sandboxTabView(input()).lane).toBeUndefined();
    expect(sandboxTabView(input({ laneCount: 1 })).lane).toEqual({ text: "1 decision in the sandbox lane.", show: dockText.sandbox.showLane });
    expect(sandboxTabView(input({ laneCount: 12 })).lane?.text).toBe("12 decisions in the sandbox lane.");
  });
});

describe("what a refused command says", () => {
  const REASONS: ReadonlyArray<SandboxRefusal> = [
    "NotDevelopment",
    "NoBinding",
    "NotStarted",
    "SubjectUnknown",
    "KeyOnly",
    "SubjectRefused",
    "KeyNotMinted",
    "FaultsRefused",
    "DirectoryNotGranted",
  ];

  it("says a sentence for every refusal the viewer can cause, and nothing for the two the screen already shows", () => {
    expect(REASONS.map((reason) => [reason, refusalLine(reason)])).toEqual([
      ["NotDevelopment", undefined],
      ["NoBinding", sandboxText.tab.startRefusedNoBinding],
      ["NotStarted", undefined],
      ["SubjectUnknown", sandboxText.tab.startRefusedNoSubject],
      ["KeyOnly", sandboxText.tab.yourselfUnavailable],
      ["SubjectRefused", sandboxText.tab.subjectRefused],
      ["KeyNotMinted", sandboxText.tab.keyNotMinted],
      ["FaultsRefused", faultsText.slowLive],
      ["DirectoryNotGranted", sandboxText.tab.directoryNotGranted],
    ]);
  });
});
