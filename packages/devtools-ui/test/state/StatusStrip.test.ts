import { GapCount } from "@qadi/core";
import type { DecisionRecord } from "@qadi/core";
import {
  ConnectionView,
  DisconnectCause,
  SourceState,
  TimelineStatus,
  describeDrops,
} from "@qadi/devtools";
import type { DropLedger, PortReport, WiringReport } from "@qadi/devtools";
import { describe, expect, it } from "vitest";
import { stripItems } from "../../src/state/StatusStrip.ts";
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

  it("says unknown, not absent, for a wiring that was never handed", () => {
    expect(item({ ...base, wiring: undefined }, "sink")).toEqual({ id: "sink", text: "sink unknown", tone: "NotHanded" });
    expect(item({ ...base, wiring: { ports: [], cache: { present: false, size: undefined } } }, "sink").tone).toBe("NotHanded");
  });

  it("states port calls collected, not collected and unknown", () => {
    expect(item(base, "portCalls")).toEqual({ id: "portCalls", text: "port calls collected", tone: "Healthy" });
    expect(item({ ...base, portCallsCollected: false }, "portCalls")).toEqual({
      id: "portCalls",
      text: "port calls not collected",
      tone: "Absent",
    });
    expect(item({ ...base, portCallsCollected: undefined }, "portCalls")).toEqual({
      id: "portCalls",
      text: "port calls unknown",
      tone: "NotHanded",
    });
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
  it("is one ordered list of six items", () => {
    expect(stripItems(base).map(({ id }) => id)).toEqual(["source", "sink", "portCalls", "guards", "erases", "drops"]);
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
