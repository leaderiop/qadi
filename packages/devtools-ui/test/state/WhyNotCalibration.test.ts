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
const DIFFERENCE = "differs at 2 nodes, with the same verdict";

describe("the refusal cards of a same-verdict calibration", () => {
  it("show the worded body, with the same title, fix and action", async () => {
    const [entry] = ingestAll(emptyTimeline({ capacity: 10 }), [await deniedRecord()]).entries;
    const reading = entry === undefined ? undefined : whyNot(entry);
    if (reading?._tag !== "Denied") throw new Error("expected a recorded denial");
    const layout = whyNotLayout(
      WhyNotState.Ready({
        entryKey: "k",
        whyNot: reading,
        evaluateAll: { runs: 2, causesIO: false },
        remedies: { runs: 2, causesIO: false },
        evaluated: EvaluateAllOutcome.NotCalibrated({ refusal: REFUSAL, difference: DIFFERENCE }),
        report: RemedyReport.NotCalibrated({ refusal: REFUSAL, difference: DIFFERENCE }),
        stopped: undefined,
      }),
    );
    const plain = whyNotText.calibrationRefusal(REFUSAL);
    const worded = whyNotText.calibrationRefusal(REFUSAL, DIFFERENCE);
    expect(worded.body).toContain(`but not in the same way: ${DIFFERENCE}.`);
    for (const card of [layout?.evaluateAll?.card, layout?.remedies?.card]) {
      expect(card).toEqual({ title: plain.title, body: worded.body, fix: plain.fix, action: "Open in Simulator" });
    }
  });
});
