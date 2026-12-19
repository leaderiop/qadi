/**
 * The sentences of the port faults, beside the store that holds them.
 *
 * Words are UI-SPEC's "Port faults" table, verbatim, so the island, the CLI and the MCP server read one set (ADR-QD-248,
 * BEH-QD-1031, BEH-QD-1032, INV-QD-478). Labels (`None`, `Fail`, `Reset faults`) are `dockText.faults`, not here. A sentence is
 * built from the value it is given and nothing else, and none is decided here: whether a line shows is the view's question,
 * answered by the value. A list of faults is always worded in `PORT_NAMES` order, whatever order they were armed in, so two
 * sets that are equal read alike (the specless ordering edge of DVEXR-04).
 *
 * The phrase here is the viewer's ("AttributeResolver fails"); the cause a faulted port raises is `InjectedFault`'s own
 * message ("injected by devtools: AttributeResolver fails"), which the failure shows and no store imitates (T-126-26).
 */
import * as Duration from "effect/Duration";
import * as HashMap from "effect/HashMap";
import * as Option from "effect/Option";
import { PORT_NAMES } from "@qadi/core";
import type { PortName } from "@qadi/core";
import { PortFault, durationText } from "./PortFaults.ts";
import type { FaultSet } from "./PortFaults.ts";

/** One option of a duration select: the value armed and the words on it. */
export interface FaultDuration {
  readonly duration: Duration.Duration;
  readonly label: string;
}

export interface FaultsText {
  /** The section heading, `port faults`. */
  readonly heading: string;
  /** The muted lead of the list: what a fault does, where it applies and where it never does. */
  readonly lead: string;
  /** `{port} fails`, `{port} dies`, `{port} times out after {d}`, `{port} slow {d}`: the one phrase for a fault. */
  readonly phrase: (port: PortName, fault: PortFault) => string;
  /** The phrases of every armed fault, joined with `, ` in `PORT_NAMES` order; empty when none is armed. */
  readonly phrases: (faults: FaultSet) => string;
  /** The faults part of the measured-under line: `no faults`, or `faults: {fault phrases}`. */
  readonly clause: (faults: FaultSet) => string;
  /** The warn header of a result run under faults, `Under faults: {fault phrases}.`, or nothing when none is armed. */
  readonly underFaults: (faults: FaultSet) => string | undefined;
  /** One port row's description: `answers normally` for no fault, else what the fault does. */
  readonly row: (fault: PortFault | undefined) => string;
  /** The status strip's item, `{n} port faults: {fault phrases}`, or nothing when none is armed. */
  readonly strip: (faults: FaultSet) => string | undefined;
  /** The muted line under a `Slow` row where the run's source is `Live`. */
  readonly slowLive: string;
  /** The polite announcement of a reset. */
  readonly resetAnnounced: string;
  /** The closed list of durations a `Timeout` or a `Slow` can be armed with. */
  readonly durations: ReadonlyArray<FaultDuration>;
  /** The duration a select starts on for each fault that takes one. */
  readonly defaultDuration: { readonly Timeout: Duration.Duration; readonly Slow: Duration.Duration };
}

const phrase: (port: PortName, fault: PortFault) => string = (port, fault) =>
  `${port} ${PortFault.$match(fault, {
    Fail: () => "fails",
    Kill: () => "dies",
    Timeout: ({ after }) => `times out after ${durationText(after)}`,
    Slow: ({ by }) => `slow ${durationText(by)}`,
  })}`;

/** The armed faults as `[port, fault]` pairs in `PORT_NAMES` order. */
const armedOf = (faults: FaultSet): ReadonlyArray<readonly [PortName, PortFault]> =>
  PORT_NAMES.flatMap((port) =>
    Option.match(HashMap.get(faults, port), {
      onNone: () => [],
      onSome: (fault): ReadonlyArray<readonly [PortName, PortFault]> => [[port, fault]],
    }),
  );

const phrases = (faults: FaultSet): string => armedOf(faults).map(([port, fault]) => phrase(port, fault)).join(", ");

export const faultsText: FaultsText = {
  heading: "port faults",
  lead: "A fault makes one port fail, die, time out or answer late in the dock's own runs: the Simulator, the matrix, who can and the sandbox. Pins, the diff, replay, exported tests and why-not are never faulted, and the page's real ports are never touched.",
  phrase,
  phrases,
  clause: (faults) => (HashMap.isEmpty(faults) ? "no faults" : `faults: ${phrases(faults)}`),
  underFaults: (faults) => (HashMap.isEmpty(faults) ? undefined : `Under faults: ${phrases(faults)}.`),
  row: (fault) =>
    fault === undefined
      ? "answers normally"
      : PortFault.$match(fault, {
          Fail: () => "fails at once",
          Kill: () => "dies with a defect",
          Timeout: ({ after }) => `times out after ${durationText(after)}`,
          Slow: ({ by }) => `answers ${durationText(by)} late`,
        }),
  strip: (faults) => {
    const armed = HashMap.size(faults);
    return armed === 0
      ? undefined
      : `${armed.toLocaleString("en-US")} ${armed === 1 ? "port fault" : "port faults"}: ${phrases(faults)}`;
  },
  slowLive: "Slow needs an answer the dock holds; a Live run refuses it.",
  resetAnnounced: "Port faults reset. Results measured under them are now stale.",
  durations: [Duration.millis(500), Duration.seconds(1), Duration.seconds(2), Duration.seconds(5), Duration.seconds(10)].map(
    (duration) => ({ duration, label: durationText(duration) }),
  ),
  defaultDuration: { Timeout: Duration.seconds(5), Slow: Duration.seconds(2) },
};
