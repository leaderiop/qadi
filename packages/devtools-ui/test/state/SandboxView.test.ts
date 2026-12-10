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
import { CandidateSubject, DirectoryState, Hold, PinBadge, dockText, faultsText, sandboxText } from "@qadi/devtools";
import type { CapturedAnswers, GateGroup, Sandbox, SandboxSource } from "@qadi/devtools";
import type { SandboxRefusal, SandboxState } from "../../src/sandbox/Sandbox.ts";
import { TYPE_SUBJECT_KEY, choiceOfKey, holdOf, questionOf, refusalLine, sandboxTabView, sourceChosen } from "../../src/state/SandboxView.ts";
import type { HoldsSection, SandboxViewInput } from "../../src/state/SandboxView.ts";
import { editor, snapshotOf } from "../support/matrixSnapshot.ts";
import { aPin } from "../support/pinFixtures.ts";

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
  mode: undefined,
  startSubject: undefined,
  matrix: snapshotOf(),
  pins: [],
  whoCanGranted: false,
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
      decide: "Yourself",
      refusal: undefined,
    });
  });

  it("refuses a start under `Another subject` with no subject chosen, in the one sentence, and sends the mode with the start", () => {
    const card = sandboxTabView(input({ mode: "Another" })).state;

    expect(card).toMatchObject({ _tag: "Off", decide: "Another", refusal: sandboxText.tab.startRefusedNoChoice });
    expect(sandboxText.tab.startRefusedNoChoice).toBe("Choose a subject to decide as.");
  });

  it("starts under `Another subject` once a subject is chosen, and under `Yourself` with none", () => {
    const chosen = { candidate: CandidateSubject.NoRole() };

    expect(sandboxTabView(input({ mode: "Another", startSubject: chosen })).state).toMatchObject({ decide: "Another", refusal: undefined });
    expect(sandboxTabView(input({ mode: "Yourself" })).state).toMatchObject({ decide: "Yourself", refusal: undefined });
  });

  it("keeps a missing page subject's own sentence under `Another subject`, and says a paused page first", () => {
    expect(sandboxTabView(input({ mode: "Another", yourself: Result.fail("KeyOnly") })).state).toMatchObject({
      refusal: sandboxText.tab.startRefusedNoSubject,
    });
    expect(sandboxTabView(input({ mode: "Another", paused: true })).state).toMatchObject({ refusal: sandboxText.tab.startRefusedPaused });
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

describe("the Another subject choice", () => {
  const pinned = { pin: aPin(), badge: PinBadge.Pending() };
  const typed = makeSubject({ id: "carol" });
  const matrixWith = (directory: DirectoryState) =>
    snapshotOf({
      form: {
        policies: [],
        inline: undefined,
        typedFields: [],
        choices: [
          { key: "Role:role:editor", candidate: CandidateSubject.Role({ role: editor }), on: false },
          { key: "NoRole:no-role", candidate: CandidateSubject.NoRole(), on: false },
          { key: "Typed:carol", candidate: CandidateSubject.Typed({ subject: typed }), on: true },
        ],
      },
      directory,
    });
  const loaded = DirectoryState.Loaded({ subjects: [makeSubject({ id: "dana" })], omitted: 0 });
  const select = (over: Partial<SandboxViewInput>) => sandboxTabView(input({ mode: "Another", ...over })).decide.select;

  it("presses `Another subject` and draws the select only when the viewer asked for it, or the page's own subject is unknown", () => {
    expect(sandboxTabView(input()).decide.another).toEqual({ id: "Another", text: dockText.sandbox.anotherSubject, pressed: false, enabled: true, why: undefined });
    expect(sandboxTabView(input()).decide.select).toBeUndefined();
    expect(sandboxTabView(input({ mode: "Another" })).decide).toMatchObject({ another: { pressed: true }, yourself: { pressed: false } });
    expect(sandboxTabView(input({ yourself: Result.fail("KeyOnly") })).decide.select).toBeDefined();
    expect(sandboxTabView(input({ state: on({ asYourself: false, subject: CandidateSubject.NoRole() }) })).decide.another.pressed).toBe(true);
  });

  it("drops the yourself line while another subject is pressed and `Yourself` is available, and keeps the reason when it is not", () => {
    expect(sandboxTabView(input({ mode: "Another" })).decide.line).toBeUndefined();
    expect(sandboxTabView(input({ yourself: Result.fail("KeyOnly") })).decide.line).toBe(sandboxText.tab.yourselfUnavailable);
  });

  it("lists the groups in the stated order, members in the model's order, and leaves out an empty group", () => {
    const groups = select({ matrix: matrixWith(loaded), pins: [pinned], whoCanGranted: true })?.groups ?? [];

    expect(groups.map((group) => group.label)).toEqual([
      dockText.sandbox.declaredRoles,
      dockText.sandbox.typedSubjects,
      dockText.sandbox.pinnedSubjects,
      dockText.sandbox.directorySubjects,
    ]);
    expect(groups[0]?.options.map((option) => option.text)).toEqual(["any subject holding role editor", "a subject with no role"]);
    expect(groups[1]?.options.map((option) => option.text)).toEqual(["carol (typed)"]);
    expect(groups[3]?.options.map((option) => option.text)).toEqual(["dana (directory)"]);
    expect(select({ matrix: snapshotOf({ form: { policies: [], inline: undefined, typedFields: [], choices: [] } }) })?.groups).toEqual([]);
    expect(select({ matrix: matrixWith(DirectoryState.NotLoaded()) })?.groups.map((group) => group.id)).toEqual(["roles", "typed"]);
  });

  it("offers every declared role whether or not the Access question has it switched on", () => {
    expect(select({ matrix: matrixWith(DirectoryState.NotLoaded()) })?.groups[0]?.options.length).toBe(2);
  });

  it("words a pinned subject as the banner does, `{id} (pin: {label})`, and chooses it with its label", () => {
    const [option] = select({ pins: [pinned] })?.groups.find((group) => group.id === "pinned")?.options ?? [];
    const subject = makeSubject({ id: pinned.pin.input.subject.id });
    const asBanner = sandboxText.banner(sandbox({ subject: CandidateSubject.Typed({ subject }), asYourself: false, pin: pinned.pin.label }), undefined).detail;

    expect(option?.text).toBe(dockText.sandbox.pinned(subject.id, pinned.pin.label));
    expect(asBanner).toContain(`as ${option?.text ?? ""},`);
    expect(option?.choice.pin).toBe(pinned.pin.label);
  });

  it("offers no directory subject without the who-can grant, whatever directory the model holds", () => {
    const refused = select({ matrix: matrixWith(loaded), whoCanGranted: false });

    expect(refused?.groups.map((group) => group.id)).not.toContain("directory");
    expect(JSON.stringify(refused)).not.toMatch(/directory/i);
    expect(select({ matrix: matrixWith(loaded), whoCanGranted: true })?.groups.map((group) => group.id)).toContain("directory");
  });

  it("leaves the directory group out while the directory is not loaded, even under the grant", () => {
    for (const directory of [DirectoryState.NotLoaded(), DirectoryState.Loading(), DirectoryState.NoDirectory(), DirectoryState.DirectoryFailed({ cause: "no" })]) {
      expect(select({ matrix: matrixWith(directory), whoCanGranted: true })?.groups.map((group) => group.id)).not.toContain("directory");
    }
  });

  it("selects the option the sandbox decides as, or the one a start would, and none while the page's own subject decides", () => {
    const matrix = matrixWith(loaded);
    const chosen = select({ matrix, whoCanGranted: true, state: on({ asYourself: false, subject: CandidateSubject.Directory({ subject: makeSubject({ id: "dana" }), seenInLog: false }) }) });
    const before = select({ matrix, startSubject: { candidate: CandidateSubject.Typed({ subject: typed }) } });

    expect(chosen?.value).toBe("directory:0");
    expect(before?.value).toBe("typed:0");
    expect(select({ matrix })?.value).toBe("");
    expect(select({ matrix, pins: [pinned], startSubject: { candidate: CandidateSubject.Typed({ subject: makeSubject({ id: pinned.pin.input.subject.id }) }) } })?.value).toBe("");
  });

  it("tells two typed subjects that share an id apart: choosing the second shows the second as selected (WR-B-04)", () => {
    const first = CandidateSubject.Typed({ subject: makeSubject({ id: "carol", roles: ["editor"] }) });
    const second = CandidateSubject.Typed({ subject: makeSubject({ id: "carol", roles: ["reader"] }), ordinal: 1 });
    const matrix = snapshotOf({
      form: {
        policies: [],
        inline: undefined,
        typedFields: [],
        choices: [
          { key: "Typed:carol", candidate: first, on: true },
          { key: "Typed:carol#1", candidate: second, on: true },
        ],
      },
    });

    expect(select({ matrix, startSubject: { candidate: first } })?.value).toBe("typed:0");
    expect(select({ matrix, startSubject: { candidate: second } })?.value).toBe("typed:1");
  });

  it("maps a value back to its choice, and ends the select with `Type a subject`, which chooses nothing", () => {
    const view = select({ matrix: matrixWith(DirectoryState.NotLoaded()), pins: [pinned] });

    expect(view?.type).toEqual({ key: TYPE_SUBJECT_KEY, text: dockText.sandbox.typeSubject });
    expect(view === undefined ? undefined : choiceOfKey(view, "typed:0")?.candidate).toEqual(CandidateSubject.Typed({ subject: typed }));
    expect(view === undefined ? undefined : choiceOfKey(view, "pinned:0")?.pin).toBe(pinned.pin.label);
    expect(view === undefined ? undefined : choiceOfKey(view, TYPE_SUBJECT_KEY)).toBeUndefined();
    expect(view === undefined ? undefined : choiceOfKey(view, "roles:9")).toBeUndefined();
  });

  it("lifts the no-subject refusal of a start once a subject is chosen", () => {
    const startSubject = { candidate: CandidateSubject.NoRole() };

    expect(sandboxTabView(input({ yourself: Result.fail("KeyOnly") })).state).toMatchObject({ refusal: sandboxText.tab.startRefusedNoSubject });
    expect(sandboxTabView(input({ yourself: Result.fail("KeyOnly"), startSubject })).state).toMatchObject({ refusal: undefined });
    expect(sandboxTabView(input({ yourself: Result.fail("NoBinding"), startSubject })).state).toMatchObject({ refusal: sandboxText.tab.startRefusedNoBinding });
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
    "NoSubjectChosen",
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
      ["NoSubjectChosen", sandboxText.tab.startRefusedNoChoice],
    ]);
  });
});
