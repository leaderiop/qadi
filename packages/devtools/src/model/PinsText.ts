/**
 * The sentences of the Pins tab, beside the model that holds their values.
 *
 * Words are UI-SPEC's Pins tab, status strip and polite announcement tables, verbatim, so the
 * island, the CLI and the MCP server read one set (ADR-QD-247, BEH-QD-996, BEH-QD-999). Labels are
 * `dockText.pins`, not here. A sentence is built from the value it is given and nothing else, and none
 * is decided here: whether a line shows is the view's question, answered by the value.
 */
import type { PinTally } from "./Pins.ts";

export interface PinsText {
  /**
   * The tally heading: `{p} ok · {f} fail`, then each other non-zero count in the order pending,
   * unresolved, not asserted; with no pin asserted, how many pins there are and that none is.
   */
  readonly tally: (tally: PinTally) => string;
}

/** `1 pin`, `2 pins`, `1,200 pins`: a count fixed to en-US, so a host's locale never moves it. */
const counted = (count: number, one: string, many: string): string =>
  `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;

const SEPARATOR = " · ";

/** Whether any pin holds or fails its expectation: the line that states `ok` and `fail`. */
const asserted = (tally: PinTally): boolean => tally.passed + tally.failed > 0;

const tally = (counts: PinTally): string => {
  if (!asserted(counts)) {
    const pins = counts.passed + counts.failed + counts.pending + counts.unresolved + counts.unasserted;
    return `${counted(pins, "pin", "pins")}, none asserted.`;
  }
  return [
    `${counts.passed.toLocaleString("en-US")} ok`,
    `${counts.failed.toLocaleString("en-US")} fail`,
    ...(counts.pending > 0 ? [`${counts.pending.toLocaleString("en-US")} pending`] : []),
    ...(counts.unresolved > 0 ? [`${counts.unresolved.toLocaleString("en-US")} unresolved`] : []),
    ...(counts.unasserted > 0 ? [`${counts.unasserted.toLocaleString("en-US")} not asserted`] : []),
  ].join(SEPARATOR);
};

export const pinsText: PinsText = { tally };
