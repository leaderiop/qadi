import { GapCount } from "@qadi/core";
import type { DecisionRecord, PortName } from "@qadi/core";
import {
  ConnectionView,
  DiagnosticsStatus,
  DisconnectCause,
  GatesView,
  SourceState,
  TimelineStatus,
  WiringRead,
  describeDrops,
  emptyTimeline,
  ingestAll,
} from "@qadi/devtools";
import { CandidateSubject, PinBadge, PinUnresolvedReason, PortFault, faultsText, pinsText, sandboxText } from "@qadi/devtools";
import type { Diagnostics, DropLedger, FaultSet, PinRow, PinTally, PinsSnapshot, PortReport, Sandbox, WiringReport } from "@qadi/devtools";
import { aPin } from "../support/pinFixtures.ts";
import { decisionRecord } from "../support/records.ts";
import * as DateTime from "effect/DateTime";
import * as Duration from "effect/Duration";
import * as HashMap from "effect/HashMap";
import { describe, expect, it } from "vitest";
import { makeSubject } from "@qadi/core";
import type { SandboxState } from "../../src/sandbox/Sandbox.ts";
import { LIVE, PauseState } from "../../src/state/PageSession.ts";
import { stripInputOf, stripItems } from "../../src/state/StatusStrip.ts";
import type { StripInput, StripItem } from "../../src/state/StatusStrip.ts";

const NO_DROPS: DropLedger = {
  serverQueue: GapCount.Exact({ count: 0 }),
  disconnectGap: GapCount.Exact({ count: 0 }),
  clientRing: GapCount.Exact({ count: 0 }),
  backgrounded: GapCount.Exact({ count: 0 }),
};

const sinkRow = (present: boolean): PortReport => ({
  port: "DecisionSink",
  name: undefined,
  required: false,
  present,
  defaulted: undefined,
  consequence: "decisions are made and not observed",
});

const wiring = (sink: boolean): WiringReport => ({ ports: [sinkRow(sink)], cache: { present: false, size: undefined } });

const base: StripInput = {
  connection: ConnectionView.Stream({ state: SourceState.Connected() }),
  timeline: TimelineStatus.Reading(),
  wiring: wiring(true),
  portCallsCollected: true,
  guards: 4,
  erased: undefined,
  drops: NO_DROPS,
};

const item = (input: StripInput, id: StripItem["id"]): StripItem => {
  const found = stripItems(input).find((candidate) => candidate.id === id);
  if (found === undefined) throw new Error(`no ${id} item`);
  return found;
};

describe("stripItems: the source item (DVISL-06, ADR-QD-242)", () => {
  it.each([
    [ConnectionView.NoSource(), "no source", "NotHanded"],
    [ConnectionView.InProcess(), "in-process", "Healthy"],
    [ConnectionView.Stream({ state: SourceState.Connecting() }), "stream · connecting", "Warn"],
    [ConnectionView.Stream({ state: SourceState.Connected() }), "stream · connected", "Healthy"],
    [ConnectionView.Stream({ state: SourceState.Refused({ status: 403 }) }), "stream · refused 403", "Absent"],
    [
      ConnectionView.Stream({ state: SourceState.Disconnected({ cause: DisconnectCause.Transport() }) }),
      "stream · reconnecting",
      "Warn",
    ],
  ] as const)("reads %j as %s with tone %s", (connection, text, tone) => {
    expect(item({ ...base, connection }, "source")).toEqual({ id: "source", text, tone });
  });

  it("states a stopped timeline over a state that reads as live", () => {
    const stopped = TimelineStatus.Stopped({ reason: "boom" });

    expect(item({ ...base, timeline: stopped }, "source")).toEqual({ id: "source", text: "stream · stopped", tone: "Absent" });
    expect(item({ ...base, timeline: stopped, connection: ConnectionView.InProcess() }, "source")).toEqual({
      id: "source",
      text: "in-process · stopped",
      tone: "Absent",
    });
  });

  it("keeps a refusal's own words when the timeline has also stopped, and says no source for a stopped nothing", () => {
    const stopped = TimelineStatus.Stopped({ reason: "boom" });
    const refused = ConnectionView.Stream({ state: SourceState.Refused({ status: 401 }) });

    expect(item({ ...base, timeline: stopped, connection: refused }, "source").text).toBe("stream · refused 401");
    expect(item({ ...base, timeline: stopped, connection: ConnectionView.NoSource() }, "source").text).toBe("no source");
  });
});

describe("stripItems: the wiring items (DVISL-06)", () => {
  it("states a present and an absent sink in words", () => {
    expect(item(base, "sink")).toEqual({ id: "sink", text: "sink present", tone: "Healthy" });
    expect(item({ ...base, wiring: wiring(false) }, "sink")).toEqual({ id: "sink", text: "sink absent", tone: "Absent" });
  });

  it("leaves the sink out, rather than calling it absent, for a wiring that was never handed or states no sink", () => {
    expect(stripItems({ ...base, wiring: undefined }).some(({ id }) => id === "sink")).toBe(false);
    expect(stripItems({ ...base, wiring: { ports: [], cache: { present: false, size: undefined } } }).some(({ id }) => id === "sink")).toBe(false);
  });

  it("states port calls collected and not collected, and says nothing when nothing was handed", () => {
    expect(item(base, "portCalls")).toEqual({ id: "portCalls", text: "port calls collected", tone: "Healthy" });
    expect(item({ ...base, portCallsCollected: false }, "portCalls")).toEqual({
      id: "portCalls",
      text: "port calls not collected",
      tone: "Absent",
    });
    expect(stripItems({ ...base, portCallsCollected: undefined }).some(({ id }) => id === "portCalls")).toBe(false);
  });

  it("counts the guards, and says there is no registry when there is none", () => {
    expect(item(base, "guards")).toEqual({ id: "guards", text: "guards 4", tone: "Healthy" });
    expect(item({ ...base, guards: 0 }, "guards").text).toBe("guards 0");
    expect(item({ ...base, guards: undefined }, "guards")).toEqual({ id: "guards", text: "no guard registry", tone: "Absent" });
  });
});

describe("stripItems: erases and drops (DVISL-06)", () => {
  const erased = (value: DecisionRecord["erased"]): StripInput => ({ ...base, erased: value });

  it("says no redaction stated when the latest record erased nothing, or there is none", () => {
    const stated = { id: "erases", text: "no redaction stated", tone: "Muted" };

    expect(item(base, "erases")).toEqual(stated);
    expect(item(erased({}), "erases")).toEqual(stated);
    expect(item(erased({ resourceFields: 0, resourceId: 0, text: 0 }), "erases")).toEqual(stated);
  });

  it("names each class the record erased, in a fixed order, with a warning tone", () => {
    expect(item(erased({ resourceFields: 2, resourceId: 1, text: 3 }), "erases")).toEqual({
      id: "erases",
      text: "erases: resource fields, resource id, text",
      tone: "Warn",
    });
    expect(item(erased({ total: true }), "erases").text).toBe("erases: whole record");
  });

  it("reads the drops item as describeDrops says it, muted for nothing lost and warning otherwise", () => {
    const lost: DropLedger = { ...NO_DROPS, clientRing: GapCount.Exact({ count: 12 }) };
    const unknown: DropLedger = { ...NO_DROPS, disconnectGap: GapCount.Unknown() };

    expect(item(base, "drops")).toEqual({ id: "drops", text: describeDrops(NO_DROPS), tone: "Muted" });
    expect(item({ ...base, drops: lost }, "drops")).toEqual({ id: "drops", text: describeDrops(lost), tone: "Warn" });
    expect(item({ ...base, drops: unknown }, "drops")).toEqual({ id: "drops", text: describeDrops(unknown), tone: "Warn" });
    expect(describeDrops(NO_DROPS)).toBe("no records lost");
  });
});

describe("stripItems: order and disclosure (T-122-25)", () => {
  it("is one ordered list of six items, four when no wiring and no port-call flag were handed", () => {
    expect(stripItems(base).map(({ id }) => id)).toEqual(["source", "sink", "portCalls", "guards", "erases", "drops"]);
    expect(stripItems({ ...base, wiring: undefined, portCallsCollected: undefined }).map(({ id }) => id)).toEqual([
      "source",
      "guards",
      "erases",
      "drops",
    ]);
  });

  it("carries no subject id, resource or cause text planted in the inputs", () => {
    const planted: StripInput = {
      ...base,
      connection: ConnectionView.Stream({ state: SourceState.Disconnected({ cause: DisconnectCause.Status({ status: 502 }) }) }),
      timeline: TimelineStatus.Stopped({ reason: "subject-secret-42 resource-secret-7" }),
      wiring: {
        ports: [{ ...sinkRow(true), name: "subject-secret-42", consequence: "resource-secret-7" }],
        cache: { present: true, size: 3 },
      },
      erased: { paths: ["subject-secret-42", "resource-secret-7"], text: 1 },
    };

    const text = stripItems(planted).map((entry) => entry.text).join(" | ");

    expect(text).not.toContain("secret");
    expect(text).toContain("erases: text");
  });
});

describe("stripInputOf: what the model hands the strip (DVISL-06, BEH-QD-948)", () => {
  const reading = (fields: Partial<Diagnostics>): Diagnostics => ({
    wiring: WiringRead.NotHanded(),
    activity: [],
    hydration: undefined,
    portCalls: undefined,
    ...fields,
  });
  const sources = (diagnostics: Parameters<typeof stripInputOf>[0]["diagnostics"], entries: Parameters<typeof stripInputOf>[0]["entries"] = []) => ({
    connection: base.connection,
    timeline: base.timeline,
    drops: NO_DROPS,
    gates: GatesView.Listed(),
    guardCount: 3,
    diagnostics,
    entries,
  });

  it("states the redaction of the newest decision record, so a row's erased mark and the strip agree", () => {
    const entries = ingestAll(emptyTimeline({ capacity: 10 }), [
      decisionRecord({ evaluationId: "old", at: 1, erased: { resourceId: 1 } }),
      decisionRecord({ evaluationId: "new", at: 2, erased: { text: 2 } }),
    ]).entries;

    const input = stripInputOf(sources({ status: DiagnosticsStatus.Off(), reading: reading({}) }, entries));

    expect(input.erased).toEqual({ text: 2 });
    expect(item(input, "erases").text).toBe("erases: text");
  });

  it("reads the sink from a handed wiring report and the port-call flag from a live sample", () => {
    const live = { status: DiagnosticsStatus.Live(), reading: reading({ wiring: WiringRead.Read({ report: wiring(false) }), portCalls: undefined }) };

    const input = stripInputOf(sources(live));

    expect(item(input, "sink").text).toBe("sink absent");
    expect(item(input, "portCalls").text).toBe("port calls not collected");
    expect(item(stripInputOf(sources({ ...live, reading: reading({ portCalls: { calls: [], dropped: 0, capacity: 1 } }) })), "portCalls").text).toBe(
      "port calls collected",
    );
  });

  it("leaves the sink and the port calls unread when nothing was sampled or handed, and counts guards only for a readable registry", () => {
    const off = stripInputOf(sources({ status: DiagnosticsStatus.Off(), reading: reading({}) }));

    expect(off).toMatchObject({ wiring: undefined, portCallsCollected: undefined, guards: 3, erased: undefined });
    expect(stripInputOf({ ...sources({ status: DiagnosticsStatus.Off(), reading: reading({}) }), gates: GatesView.Failed({ reason: "x" }) }).guards).toBeUndefined();
    expect(stripInputOf({ ...sources({ status: DiagnosticsStatus.Off(), reading: reading({}) }), gates: GatesView.Absent() }).guards).toBeUndefined();
  });
});

describe("stripItems: a paused page leads the strip (DVEXP-06, BEH-QD-992, ADR-QD-246)", () => {
  // The page's own zone reads 14:03:07.120 at this instant, whatever zone the suite runs in.
  const at = DateTime.toEpochMillis(
    DateTime.makeZonedUnsafe(
      { year: 2026, month: 1, day: 15, hour: 14, minute: 3, second: 7, millisecond: 120 },
      { timeZone: DateTime.zoneMakeLocal(), adjustForTimeZone: true },
    ),
  );
  const paused = (unshown: number): StripInput => ({ ...base, page: PauseState.Paused({ entryKey: "k", at, unshown }) });
  const live = stripItems(base).map(({ id }) => id);

  it("leads with `page paused at {time}` in the warn tone, and nothing else is added when no component fell back", () => {
    const items = stripItems(paused(0));

    expect(items[0]).toEqual({ id: "pause", text: "page paused at 14:03:07.120", tone: "Warn" });
    expect(items.slice(1).map(({ id }) => id)).toEqual(live);
  });

  it("adds the fallback item second, only when a component fell back, agreeing in number", () => {
    expect(stripItems(paused(1)).slice(0, 2)).toEqual([
      { id: "pause", text: "page paused at 14:03:07.120", tone: "Warn" },
      { id: "pauseFallbacks", text: "1 component could not be shown as it was", tone: "Warn" },
    ]);
    expect(item(paused(3), "pauseFallbacks").text).toBe("3 components could not be shown as they were");
    expect(stripItems(paused(0)).some(({ id }) => id === "pauseFallbacks")).toBe(false);
  });

  it("leaves the live order untouched for a live page, one being paused, one that failed, and a dock with no page", () => {
    for (const page of [undefined, LIVE, PauseState.Pausing({ entryKey: "k" }), PauseState.Failed({ entryKey: "k", reason: "boom" })]) {
      expect(stripItems({ ...base, page }).map(({ id }) => id)).toEqual(live);
    }
  });

  it("carries the page's state from the model's sources into the strip's input", () => {
    const state = PauseState.Paused({ entryKey: "k", at, unshown: 0 });
    const sources = {
      connection: base.connection,
      timeline: base.timeline,
      drops: base.drops,
      gates: GatesView.Listed(),
      guardCount: 0,
      diagnostics: {
        status: DiagnosticsStatus.Off(),
        reading: { wiring: WiringRead.NotHanded(), activity: [], hydration: undefined, portCalls: undefined },
      },
      entries: [],
    };

    expect(stripInputOf({ ...sources, page: state }).page).toBe(state);
    expect(stripInputOf(sources).page).toBeUndefined();
  });
});

describe("the pins item (DVPOL-01, ADR-QD-247)", () => {
  const tally = (counts: Partial<PinTally>): PinTally => ({ passed: 0, failed: 0, pending: 0, unresolved: 0, unasserted: 0, ...counts });
  const withPins = (counts: Partial<PinTally>, draft?: Partial<PinTally>, unresolvedAsserted = false): StripInput => ({
    ...base,
    pins: { tally: tally(counts), draftTally: draft === undefined ? undefined : tally(draft), unresolvedAsserted },
  });
  const tone = (input: StripInput) => item(input, "pins").tone;

  it("is absent with no asserted pin, and last in the strip, after the drops item, when there is one", () => {
    expect(stripItems(base).some(({ id }) => id === "pins")).toBe(false);
    expect(stripItems({ ...base, pins: undefined }).some(({ id }) => id === "pins")).toBe(false);
    expect(stripItems(withPins({ passed: 1 })).map(({ id }) => id)).toEqual(["source", "sink", "portCalls", "guards", "erases", "drops", "pins"]);
  });

  it("says the model's sentence for the tally, and for the draft tally while a draft badge exists", () => {
    expect(item(withPins({ passed: 2, failed: 1 }), "pins").text).toBe(pinsText.strip(tally({ passed: 2, failed: 1 }), undefined));
    expect(item(withPins({ passed: 2, failed: 1 }, { passed: 3 }), "pins").text).toBe(
      pinsText.strip(tally({ passed: 2, failed: 1 }), tally({ passed: 3 })),
    );
  });

  it("is a warning for any current or draft fail, whatever else passes", () => {
    expect(tone(withPins({ passed: 2, failed: 1 }))).toBe("Warn");
    expect(tone(withPins({ passed: 2 }, { failed: 1 }))).toBe("Warn");
    expect(tone(withPins({ failed: 1 }))).toBe("Warn");
  });

  it("is healthy when everything asserted is ok, pending pins aside", () => {
    expect(tone(withPins({ passed: 2 }))).toBe("Healthy");
    expect(tone(withPins({ passed: 2, pending: 1 }))).toBe("Healthy");
    expect(tone(withPins({ passed: 2 }, { passed: 2 }))).toBe("Healthy");
  });

  it("is not healthy while an asserted pin is unresolved, though others pass, and a fail still wins", () => {
    expect(tone(withPins({ passed: 2, unresolved: 1 }, undefined, true))).toBe("Muted");
    expect(tone(withPins({ passed: 2, failed: 1, unresolved: 1 }, undefined, true))).toBe("Warn");
  });

  it("is muted while nothing asserted has settled", () => {
    expect(tone(withPins({ pending: 2 }))).toBe("Muted");
    expect(tone(withPins({ unresolved: 1 }))).toBe("Muted");
    expect(tone(withPins({}))).toBe("Muted");
  });

  describe("what the model hands the strip", () => {
    const row = (expectation: "Allow" | "Deny" | undefined): PinRow => ({
      pin: { ...aPin(), ...(expectation === undefined ? {} : { expectation }) },
      badge: PinBadge.Pending(),
    });
    const pinsSnapshot = (rows: ReadonlyArray<PinRow>, draftTally?: PinTally): PinsSnapshot => ({
      rows,
      tally: tally({ passed: 1 }),
      ...(draftTally === undefined ? {} : { draftTally }),
      storage: { _tag: "Empty" },
      mode: "Tab",
    });
    const sources = (pins: PinsSnapshot | undefined) => ({
      connection: base.connection,
      timeline: base.timeline,
      drops: NO_DROPS,
      gates: GatesView.Listed(),
      guardCount: 3,
      diagnostics: {
        status: DiagnosticsStatus.Off(),
        reading: { wiring: WiringRead.NotHanded(), activity: [], hydration: undefined, portCalls: undefined },
      },
      entries: [],
      pins,
    });

    it("is no pins part with no snapshot, no pin, or no pin that has an expectation", () => {
      expect(stripInputOf(sources(undefined)).pins).toBeUndefined();
      expect(stripInputOf(sources(pinsSnapshot([]))).pins).toBeUndefined();
      expect(stripInputOf(sources(pinsSnapshot([row(undefined), row(undefined)]))).pins).toBeUndefined();
    });

    it("is the tally and the draft tally once any pin has an expectation", () => {
      const draft = tally({ failed: 1 });

      expect(stripInputOf(sources(pinsSnapshot([row(undefined), row("Deny")]))).pins).toEqual({
        tally: tally({ passed: 1 }),
        draftTally: undefined,
        unresolvedAsserted: false,
      });
      expect(stripInputOf(sources(pinsSnapshot([row("Allow")], draft))).pins).toEqual({
        tally: tally({ passed: 1 }),
        draftTally: draft,
        unresolvedAsserted: false,
      });
    });

    it("reads an unresolved pin as unresolved only when it asserts something, current or draft", () => {
      const unresolved = PinBadge.Unresolved({ reason: PinUnresolvedReason.UnknownName({ name: "ghost" }) });
      const asserted = (expectation: "Allow" | undefined, badge: PinBadge, draftBadge?: PinBadge): PinRow => ({
        pin: { ...aPin(), ...(expectation === undefined ? {} : { expectation }) },
        badge,
        ...(draftBadge === undefined ? {} : { draft: { badge: draftBadge } }),
      });
      const read = (...rows: ReadonlyArray<PinRow>) => stripInputOf(sources(pinsSnapshot(rows))).pins?.unresolvedAsserted;

      expect(read(asserted("Allow", PinBadge.Allowed({ fields: undefined, obligations: [] })), asserted(undefined, unresolved))).toBe(false);
      expect(read(asserted("Allow", unresolved))).toBe(true);
      expect(read(asserted("Allow", PinBadge.Allowed({ fields: undefined, obligations: [] }), unresolved))).toBe(true);
    });
  });
});

describe("the faults item (DVEXR-04, ADR-QD-248, T-126-10)", () => {
  const armed = (...entries: ReadonlyArray<readonly [PortName, PortFault]>): FaultSet =>
    HashMap.fromIterable(entries);
  const one = armed(["AttributeResolver", PortFault.Fail()]);
  const live = stripItems(base).map(({ id }) => id);

  it("is absent while no fault is armed, and absent when the dock hands none", () => {
    expect(stripItems({ ...base, faults: HashMap.empty() }).map(({ id }) => id)).toEqual(live);
    expect(stripItems(base).map(({ id }) => id)).toEqual(live);
  });

  it("is the model's sentence in the warn tone, and never the healthy one", () => {
    expect(item({ ...base, faults: one }, "faults")).toEqual({ id: "faults", text: "1 port fault: AttributeResolver fails", tone: "Warn" });
    const two = armed(["RelationshipResolver", PortFault.Kill()], ["AttributeResolver", PortFault.Timeout({ after: Duration.seconds(5) })]);
    expect(item({ ...base, faults: two }, "faults")).toEqual({
      id: "faults",
      text: faultsText.strip(two),
      tone: "Warn",
    });
  });

  it("leads the whole strip, a paused page's items included, and moves no other item", () => {
    const at = 1_000;
    const paused = PauseState.Paused({ entryKey: "k", at, unshown: 1 });

    expect(stripItems({ ...base, faults: one }).map(({ id }) => id)).toEqual(["faults", ...live]);
    expect(stripItems({ ...base, faults: one, page: paused }).map(({ id }) => id)).toEqual(["faults", "pause", "pauseFallbacks", ...live]);
  });

  it("leaves every other item its own tone, because they state the host's wiring", () => {
    const withFault = stripItems({ ...base, faults: one }).filter(({ id }) => id !== "faults");

    expect(withFault).toEqual(stripItems(base));
  });

  it("reads the armed faults from the model's sources", () => {
    const sources = {
      connection: base.connection,
      timeline: base.timeline,
      drops: base.drops,
      gates: GatesView.Listed(),
      guardCount: 0,
      diagnostics: {
        status: DiagnosticsStatus.Off(),
        reading: { wiring: WiringRead.NotHanded(), activity: [], hydration: undefined, portCalls: undefined },
      },
      entries: [],
    };

    expect(stripInputOf({ ...sources, faults: one }).faults).toBe(one);
    expect(stripInputOf(sources).faults).toBeUndefined();
  });
});

describe("the sandbox item (DVEXR-03, ADR-QD-248, T-126-96)", () => {
  const sandbox: Sandbox = {
    subject: CandidateSubject.Typed({ subject: makeSubject({ id: "u1" }) }),
    asYourself: true,
    source: { _tag: "Fixtures" },
    faults: HashMap.empty(),
    holds: HashMap.empty(),
    activatedAt: 0,
  };
  const on: SandboxState = { sandbox, capturedAt: undefined };
  const off: SandboxState = { sandbox: undefined, capturedAt: undefined };
  const fault: FaultSet = HashMap.fromIterable([["AttributeResolver", PortFault.Fail()] as const]);
  const live = stripItems(base).map(({ id }) => id);

  it("is the model's sentence in the warn tone while a sandbox is on, and absent while it is off or not handed", () => {
    expect(item({ ...base, sandbox: on }, "sandbox")).toEqual({
      id: "sandbox",
      text: "sandbox · as yourself (u1), on fixtures",
      tone: "Warn",
    });
    expect(item({ ...base, sandbox: on }, "sandbox").text).toBe(sandboxText.strip(sandbox, undefined));
    expect(stripItems({ ...base, sandbox: off }).map(({ id }) => id)).toEqual(live);
    expect(stripItems(base).map(({ id }) => id)).toEqual(live);
  });

  it("names the snapshot's time when it answers from a snapshot", () => {
    const snapshot: SandboxState = { sandbox: { ...sandbox, source: { _tag: "Snapshot", answers: Object.create(null) } }, capturedAt: 7_200_000 };

    expect(item({ ...base, sandbox: snapshot }, "sandbox").text).toBe(sandboxText.strip(snapshot.sandbox ?? sandbox, 7_200_000));
  });

  it("leads the whole strip, before the faults and a paused page's items, and moves no other item", () => {
    const paused = PauseState.Paused({ entryKey: "k", at: 1_000, unshown: 0 });

    expect(stripItems({ ...base, sandbox: on }).map(({ id }) => id)).toEqual(["sandbox", ...live]);
    expect(stripItems({ ...base, sandbox: on, faults: fault }).map(({ id }) => id)).toEqual(["sandbox", "faults", ...live]);
    expect(stripItems({ ...base, sandbox: on, faults: fault, page: paused }).map(({ id }) => id)).toEqual(["sandbox", "faults", "pause", ...live]);
    expect(stripItems({ ...base, sandbox: on }).filter(({ id }) => id !== "sandbox")).toEqual(stripItems(base));
  });

  it("leaves the strip on every end: the item is a function of the state handed, so an off state has none", () => {
    expect(stripItems({ ...base, sandbox: on, faults: fault }).map(({ id }) => id)).toContain("sandbox");
    expect(stripItems({ ...base, sandbox: off, faults: fault }).map(({ id }) => id)).toEqual(["faults", ...live]);
  });

  it("reads the sandbox from the model's sources", () => {
    const sources = {
      connection: base.connection,
      timeline: base.timeline,
      drops: base.drops,
      gates: GatesView.Listed(),
      guardCount: 0,
      diagnostics: {
        status: DiagnosticsStatus.Off(),
        reading: { wiring: WiringRead.NotHanded(), activity: [], hydration: undefined, portCalls: undefined },
      },
      entries: [],
    };

    expect(stripInputOf({ ...sources, sandbox: on }).sandbox).toBe(on);
    expect(stripInputOf(sources).sandbox).toBeUndefined();
  });
});

describe("stripItems: the upstreams item (DVCLI-03, ADR-QD-249)", () => {
  const ids = (input: StripInput): ReadonlyArray<StripItem["id"]> => stripItems(input).map(({ id }) => id);
  const today = ["source", "sink", "portCalls", "guards", "erases", "drops"];

  it("leaves the strip as it is today for no upstreams, an empty list and one upstream", () => {
    expect(ids(base)).toEqual(today);
    expect(ids({ ...base, upstreams: undefined })).toEqual(today);
    expect(ids({ ...base, upstreams: [] })).toEqual(today);
    expect(ids({ ...base, upstreams: ["https://a.example.test"] })).toEqual(today);
  });

  it.each([
    [["https://a.example.test", "https://b.example.test"], "2 upstreams · grants from upstream 1 of 2"],
    [["https://a.example.test", "https://b.example.test", "https://c.example.test/qadi"], "3 upstreams · grants from upstream 1 of 3"],
  ])("reads %j as %s, muted, directly after source", (upstreams, text) => {
    expect(ids({ ...base, upstreams })).toEqual(["source", "upstreams", "sink", "portCalls", "guards", "erases", "drops"]);
    expect(item({ ...base, upstreams }, "upstreams")).toMatchObject({ id: "upstreams", text, tone: "Muted" });
  });

  it("describes the labels as `upstream n: label` parts joined by a middle dot", () => {
    const upstreams = ["https://a.example.test", "https://b.example.test/qadi", "https://c.example.test"];

    expect(item({ ...base, upstreams }, "upstreams").description).toBe(
      "upstream 1: https://a.example.test · upstream 2: https://b.example.test/qadi · upstream 3: https://c.example.test",
    );
  });

  it("gives no other item a description", () => {
    const withDescription = stripItems({ ...base, upstreams: ["https://a.example.test", "https://b.example.test"] }).filter(
      ({ description }) => description !== undefined,
    );

    expect(withDescription.map(({ id }) => id)).toEqual(["upstreams"]);
  });

  it("keeps the item directly after source while the page is paused, which leads the strip", () => {
    const paused: StripInput = {
      ...base,
      page: PauseState.Paused({ entryKey: "k", at: 0, unshown: 0 }),
      upstreams: ["https://a.example.test", "https://b.example.test"],
    };
    const order = ids(paused);

    expect(order.indexOf("upstreams")).toBe(order.indexOf("source") + 1);
    expect(order[0]).toBe("pause");
  });

  it("carries the handed labels from the model's sources into the strip's input", () => {
    const upstreams = ["https://a.example.test", "https://b.example.test"];
    const fromSources = (given: ReadonlyArray<string> | undefined) =>
      stripInputOf({
        connection: ConnectionView.NoSource(),
        timeline: TimelineStatus.Reading(),
        drops: NO_DROPS,
        gates: GatesView.Listed(),
        guardCount: 0,
        diagnostics: {
          status: DiagnosticsStatus.Off(),
          reading: { wiring: WiringRead.NotHanded(), activity: [], hydration: undefined, portCalls: undefined },
        },
        entries: [],
        upstreams: given,
      }).upstreams;

    expect(fromSources(upstreams)).toBe(upstreams);
    expect(fromSources(undefined)).toBeUndefined();
  });
});
