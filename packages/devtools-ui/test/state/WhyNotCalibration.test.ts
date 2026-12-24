import { describe, expect, it } from "vitest";
import {
  EvaluateAllOutcome,
  RemedyReport,
  WhyNotState,
  emptyTimeline,
  ingestAll,
  whyNot,
  whyNotText,
} from "@qadi/devtools";
import type { CalibrationRefusal } from "@qadi/devtools";
import { whyNotLayout } from "../../src/state/WhyNotView.ts";
import { deniedRecord } from "../support/denials.ts";

/** Both refusal cards of the Why not layout word a same-verdict refusal with what differs (BEH-QD-975). */
const REFUSAL: CalibrationRefusal = { simulated: "Deny", recorded: "Deny", unseeded: ["roles"] };
const DIFFERENCE = {
  _tag: "Differs",
  sentence: "a at $.0 was allowed in the record and is denied in the replay; 1 more differs",
} as const;
const NOT_COMPARED = {
  _tag: "NotCompared",
  sentence: "the logged record had 1 resource field erased by its sink's redaction, so nothing was compared",
} as const;

const layoutOf = async (difference: typeof DIFFERENCE | typeof NOT_COMPARED) => {
    const [entry] = ingestAll(emptyTimeline({ capacity: 10 }), [await deniedRecord()]).entries;
    const reading = entry === undefined ? undefined : whyNot(entry);
    if (reading?._tag !== "Denied") throw new Error("expected a recorded denial");
  return whyNotLayout(
      WhyNotState.Ready({
        entryKey: "k",
        whyNot: reading,
        evaluateAll: { runs: 2, causesIO: false },
        remedies: { runs: 2, causesIO: false },
        evaluated: EvaluateAllOutcome.NotCalibrated({ refusal: REFUSAL, difference }),
        report: RemedyReport.NotCalibrated({ refusal: REFUSAL, difference }),
        stopped: undefined,
      }),
    );
};

describe("the refusal cards of a same-verdict calibration", () => {
  it("show the worded body, with the same title, fix and action", async () => {
    const layout = await layoutOf(DIFFERENCE);
    const plain = whyNotText.calibrationRefusal(REFUSAL);
    const worded = whyNotText.calibrationRefusal(REFUSAL, DIFFERENCE);
    expect(worded.body).toContain(`but not in the same way: ${DIFFERENCE.sentence}.`);
    for (const card of [layout?.evaluateAll?.card, layout?.remedies?.card]) {
      expect(card).toEqual({ title: plain.title, body: worded.body, fix: plain.fix, action: "Open in Simulator" });
    }
  });

  it("of a redacted record say it was not compared, and ask for a record that kept the resource", async () => {
    const layout = await layoutOf(NOT_COMPARED);
    for (const card of [layout?.evaluateAll?.card, layout?.remedies?.card]) {
      expect(card).toEqual({
        title: whyNotText.calibrationRefusal(REFUSAL).title,
        body: `This record was redacted, so it was not compared: ${NOT_COMPARED.sentence}. A branch result or remedy measured against it could be wrong.`,
        fix: "Fix: ask for a record whose resource was kept.",
        action: "Open in Simulator",
      });
    }
  });
});
