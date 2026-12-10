import { describe, expect, it } from "vitest";
import { emptyTimeline, ingestAll } from "@qadi/devtools";
import type { TimelineEntry } from "@qadi/devtools";
import { IDS_SEPARATOR, SUB_VIEW_LABELS, COPY_VIEWS, defaultLaneSubView, defaultSubView, headerLines, laneSubViews, notEncodableText, originLineOf, subViewIds, subViewKey, subViewPanelId, subViewsOf } from "../../src/state/InspectorView.ts";
import type { SubView } from "../../src/state/InspectorView.ts";
import { deniedRecord } from "../support/denials.ts";
import { decisionRecord, failedRecord, obligationRecord } from "../support/records.ts";
import { originOf } from "../support/laneEntries.ts";
import type { PortName } from "@qadi/core";
import { PortFault } from "@qadi/devtools";
import * as HashMap from "effect/HashMap";

const entryOf = (...records: Parameters<typeof ingestAll>[1]): TimelineEntry => {
  const [entry] = ingestAll(emptyTimeline({ capacity: 10 }), records).entries;
  if (entry === undefined) throw new Error("expected an entry");
  return entry;
};

/** What an allow, a failure and an orphan have: Why not is absent. */
const WITHOUT_WHY_NOT: ReadonlyArray<SubView> = ["explanation", "trace", "rawJson", "test"];

/** A tablist the key tests move in; it names views and does not depend on which views an entry has. */
const BOTH: ReadonlyArray<SubView> = ["explanation", "rawJson"];

describe("the sub-views an entry has (DVEXP-07)", () => {
  it("are Explanation, Trace, Raw JSON, then Test for an allow, a failure and an orphan, and the first is the default; Why not is absent, not disabled", () => {
    for (const entry of [entryOf(decisionRecord()), entryOf(failedRecord()), entryOf(obligationRecord())]) {
      expect(subViewsOf(entry)).toEqual(WITHOUT_WHY_NOT);
      expect(defaultSubView(entry)).toBe("explanation");
    }
  });

  it("are Why not, Explanation, Trace, Raw JSON, then Test for a recorded denial, and Why not is the default", async () => {
    const entry = entryOf(await deniedRecord());
    expect(subViewsOf(entry)).toEqual(["whyNot", "explanation", "trace", "rawJson", "test"]);
    expect(defaultSubView(entry)).toBe("whyNot");
  });

  it("never opens on Test, for any entry (UI-SPEC: Test is the fifth sub-view and is never the default)", async () => {
    for (const entry of [entryOf(decisionRecord()), entryOf(failedRecord()), entryOf(obligationRecord()), entryOf(await deniedRecord())]) {
      expect(defaultSubView(entry)).not.toBe("test");
      expect(subViewsOf(entry).at(-1)).toBe("test");
    }
  });

  it("each has a label, and tabs derive distinct ids from the dock's panel id", () => {
    expect(SUB_VIEW_LABELS).toEqual({ whyNot: "Why not", explanation: "Explanation", trace: "Trace", rawJson: "Raw JSON", test: "Test" });
    expect(
      new Set([subViewIds("panel-3", "whyNot"), subViewIds("panel-3", "explanation"), subViewIds("panel-3", "trace"), subViewIds("panel-3", "rawJson"), subViewIds("panel-3", "test"), subViewPanelId("panel-3")]).size,
    ).toBe(6);
  });
});

describe("subViewKey (DVEXP-07)", () => {
  it("moves to the next on ArrowRight and the previous on ArrowLeft, wrapping at both ends", () => {
    expect(subViewKey("ArrowRight", "explanation", BOTH)).toBe("rawJson");
    expect(subViewKey("ArrowRight", "rawJson", BOTH)).toBe("explanation");
    expect(subViewKey("ArrowLeft", "rawJson", BOTH)).toBe("explanation");
    expect(subViewKey("ArrowLeft", "explanation", BOTH)).toBe("rawJson");
  });

  it("goes to the first on Home and the last on End from anywhere", () => {
    for (const current of BOTH) {
      expect(subViewKey("Home", current, BOTH)).toBe("explanation");
      expect(subViewKey("End", current, BOTH)).toBe("rawJson");
    }
  });

  it("answers undefined for any other key, and for an arrow from a view that is not available", () => {
    for (const key of ["ArrowUp", "ArrowDown", "Tab", "Enter", " ", "a"]) expect(subViewKey(key, "explanation", BOTH)).toBeUndefined();
    expect(subViewKey("ArrowRight", "rawJson", ["explanation"])).toBeUndefined();
    expect(subViewKey("ArrowLeft", "rawJson", ["explanation"])).toBeUndefined();
  });

  it("stays on the one view that exists", () => {
    expect(subViewKey("ArrowRight", "explanation", ["explanation"])).toBe("explanation");
    expect(subViewKey("ArrowLeft", "explanation", ["explanation"])).toBe("explanation");
  });
});

describe("headerLines (DVEXP-07)", () => {
  it("names the policy ref, every id and what was erased when the record carries them", () => {
    const lines = headerLines(
      entryOf(
        decisionRecord({
          evaluationId: "ev-9",
          policyRef: "documents#abc123",
          traceId: "trace-1",
          spanId: "span-1",
          erased: { text: 2, paths: ["a.b"] },
        }),
      ),
    );
    expect(lines.policy).toBe("policy documents#abc123");
    expect(lines.ids.map((part) => `${part.label} ${part.value}`).join(IDS_SEPARATOR)).toBe("evaluation ev-9 · trace trace-1 · span span-1");
    expect(lines.erased).toContain("2 text values");
    expect(lines.erased).toContain("a.b");
  });

  it("omits the trace and span parts when absent, reads inline policy without a ref and has no erased line without erased", () => {
    const lines = headerLines(entryOf(decisionRecord({ evaluationId: "ev-2" })));
    expect(lines.policy).toBe("inline policy");
    expect(lines.ids.map((part) => part.label)).toEqual(["evaluation"]);
    expect(lines.erased).toBeUndefined();
  });

  it("omits only the part that is absent", () => {
    expect(headerLines(entryOf(decisionRecord({ traceId: "t" }))).ids.map((part) => part.label)).toEqual(["evaluation", "trace"]);
    expect(headerLines(entryOf(decisionRecord({ spanId: "s" }))).ids.map((part) => part.label)).toEqual(["evaluation", "span"]);
  });

  it("gives an orphan no policy line and its own id", () => {
    const lines = headerLines(entryOf(obligationRecord({ evaluationId: "ev-7" })));
    expect(lines.policy).toBeUndefined();
    expect(lines.ids.map((part) => part.value)).toEqual(["ev-7"]);
  });
});

describe("the Raw JSON words (DVEXP-07)", () => {
  it("say each copy result and draw a failure in warn ink", () => {
    expect(COPY_VIEWS.Copied).toEqual({ sentence: "Raw JSON copied.", tone: "muted" });
    expect(COPY_VIEWS.Unavailable.tone).toBe("warn");
    expect(COPY_VIEWS.Unavailable.sentence).toBe("Copying is not available on this page. Select JSON, then copy it with your keyboard or menu.");
    expect(COPY_VIEWS.Refused.tone).toBe("warn");
    expect(COPY_VIEWS.Refused.sentence).toBe("The browser refused the copy. Select JSON, then copy it with your keyboard or menu.");
    expect(notEncodableText("Circular")).toBe("This record cannot be encoded: Circular.");
  });
});

describe("a sandbox lane entry's sub-views and origin line (BEH-QD-1035, INV-QD-502)", () => {
  it("has Explanation, Trace and Raw JSON only, opening on Explanation: no Why not and no Test, which take a decision into a run or into evidence", () => {
    expect(laneSubViews()).toEqual(["explanation", "trace", "rawJson"]);
    expect(defaultLaneSubView()).toBe("explanation");
  });

  it("reads the SANDBOX tag, then `devtools sandbox · as {candidate phrase} · {fault phrases} · operator: {operator}`", () => {
    const origin = originOf({ faults: HashMap.fromIterable<PortName, PortFault>([["AttributeResolver", PortFault.Fail()]]), operator: "staging-tab" });
    expect(originLineOf(origin)).toEqual({
      tag: "SANDBOX",
      text: "devtools sandbox · as any subject holding role editor · AttributeResolver fails · operator: staging-tab",
    });
  });

  it("leaves the fault part out when none is armed, and reads `operator: this page` when no subject key was given", () => {
    expect(originLineOf(originOf()).text).toBe("devtools sandbox · as any subject holding role editor · operator: this page");
  });
});
