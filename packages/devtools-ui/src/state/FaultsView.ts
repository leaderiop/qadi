/**
 * The port-fault list as a pure view of the model's one faults store (ADR-QD-248, BEH-QD-1032, DVEXR-04, INV-QD-478).
 *
 * One list is drawn in three places (the Simulator's and the Access tab's disclosures, and later the Sandbox tab), so
 * what a row holds, which segment is pressed, which duration is selected and what the row says are decided here, once.
 * Every word is `dockText.faults`' or `faultsText`'s, and nothing is kept: a segment press is a command on the model's
 * store (`setFault`), and the next render reads the store again, so no component holds a fault list of its own (T-126-10).
 *
 * A segment carries the fault it arms, ready made, so the panel parses nothing: `Timeout` and `Slow` arm the duration the
 * row already holds, or the model's default for that kind. A duration select does the same with each listed duration.
 */
import * as Duration from "effect/Duration";
import * as HashMap from "effect/HashMap";
import * as Option from "effect/Option";
import { PORT_NAMES } from "@qadi/core";
import type { PortName } from "@qadi/core";
import { PortFault, dockText, faultsText } from "@qadi/devtools";
import type { FaultSet, FaultsSession } from "@qadi/devtools";

type FaultTag = PortFault["_tag"];

/** One segment of a row: its label, whether it is the pressed one, and the fault a press arms (`undefined` disarms the port). */
export interface FaultButton {
  readonly text: string;
  readonly pressed: boolean;
  readonly fault: PortFault | undefined;
}

/** One option of a duration select, and the fault choosing it arms. */
export interface DurationOption {
  readonly label: string;
  readonly selected: boolean;
  readonly fault: PortFault;
}

/** A row's duration select, present only while its armed fault takes one (`Timeout` and `Slow`). */
export interface DurationView {
  /** The visible label, `after` or `by`. */
  readonly label: string;
  /** The select's accessible name: the row's group label and the visible label, so two rows' selects differ. */
  readonly name: string;
  readonly options: ReadonlyArray<DurationOption>;
}

export interface FaultRowView {
  readonly port: PortName;
  /** The segment's group label, `Fault for {port}`. */
  readonly group: string;
  readonly armed: boolean;
  readonly buttons: ReadonlyArray<FaultButton>;
  readonly duration: DurationView | undefined;
  /** What the row's fault does, or `answers normally`; warn while armed. */
  readonly description: string;
  /** Muted, under the row: a `Slow` armed where the run's source is `Live`, which that run refuses. */
  readonly slowLive: string | undefined;
}

export interface FaultListView {
  readonly heading: string;
  readonly lead: string;
  /** All five ports in `PORT_NAMES` order, armed or not. */
  readonly rows: ReadonlyArray<FaultRowView>;
}

/** The label each kind's button carries, closed over the faults: a fault added without one does not compile. */
const KIND_TEXT: { readonly [T in FaultTag]: string } = {
  Fail: dockText.faults.fail,
  Kill: dockText.faults.kill,
  Timeout: dockText.faults.timeout,
  Slow: dockText.faults.slow,
};

/** The fault a kind's button arms when the row holds no fault of that kind, with the model's default duration. */
const FRESH: { readonly [T in FaultTag]: PortFault } = {
  Fail: PortFault.Fail(),
  Kill: PortFault.Kill(),
  Timeout: PortFault.Timeout({ after: faultsText.defaultDuration.Timeout }),
  Slow: PortFault.Slow({ by: faultsText.defaultDuration.Slow }),
};

/** The kinds in the order their buttons stand, after `None`. */
const KINDS: ReadonlyArray<FaultTag> = ["Fail", "Kill", "Timeout", "Slow"];

const buttonsOf = (held: PortFault | undefined): ReadonlyArray<FaultButton> => [
  { text: dockText.faults.none, pressed: held === undefined, fault: undefined },
  ...KINDS.map((kind) => ({
    text: KIND_TEXT[kind],
    pressed: held?._tag === kind,
    fault: held?._tag === kind ? held : FRESH[kind],
  })),
];

/**
 * The duration select of a `Timeout` or a `Slow`, over the model's closed list.
 *
 * shortcut: a duration outside the closed list (only a caller other than this list can arm one) selects no option, and the
 * select reads as unset; upgrade when a surface arms a free duration.
 */
const durationOf = (port: PortName, held: PortFault | undefined): DurationView | undefined => {
  if (held === undefined || (held._tag !== "Timeout" && held._tag !== "Slow")) return undefined;
  const label = held._tag === "Timeout" ? dockText.faults.after : dockText.faults.by;
  const current = held._tag === "Timeout" ? held.after : held.by;
  return {
    label,
    name: `${dockText.faults.group(port)}: ${label}`,
    options: faultsText.durations.map((entry) => ({
      label: entry.label,
      selected: Duration.equals(entry.duration, current),
      fault: held._tag === "Timeout" ? PortFault.Timeout({ after: entry.duration }) : PortFault.Slow({ by: entry.duration }),
    })),
  };
};

const rowOf = (faults: FaultSet, port: PortName, live: boolean): FaultRowView => {
  const fault = Option.getOrUndefined(HashMap.get(faults, port));
  return {
    port,
    group: dockText.faults.group(port),
    armed: fault !== undefined,
    buttons: buttonsOf(fault),
    duration: durationOf(port, fault),
    description: faultsText.row(fault),
    slowLive: live && fault?._tag === "Slow" ? faultsText.slowLive : undefined,
  };
};

/**
 * The list: every port in `PORT_NAMES` order, so the set is visible at a glance.
 *
 * `live` is whether the run the list sits beside takes its answers from `Live`, where `Slow` stays pressable and the run
 * is refused with the model's sentence (BEH-QD-1031).
 */
export const faultListView = (faults: FaultSet, live: boolean): FaultListView => ({
  heading: faultsText.heading,
  lead: faultsText.lead,
  rows: PORT_NAMES.map((port) => rowOf(faults, port, live)),
});

/** The toolbar's faults group: the summary (warn while any is armed) and the disclosure button. */
export interface FaultsToolbarView {
  readonly summary: string;
  readonly warn: boolean;
  readonly toggle: string;
  readonly open: boolean;
}

export const faultsToolbar = (faults: FaultSet, open: boolean): FaultsToolbarView => {
  const armed = HashMap.size(faults);
  return { summary: dockText.access.faults.summary(armed), warn: armed > 0, toggle: dockText.access.faults.toggle(open), open };
};

/** Arms `fault` on `port`, or disarms the port when `fault` is `undefined`: the one command a segment or a select makes. */
export const setFault = (session: Pick<FaultsSession, "arm" | "disarm">, port: PortName, fault: PortFault | undefined): void => {
  if (fault === undefined) session.disarm(port);
  else session.arm(port, fault);
};

/**
 * Disarms every fault in one press, and says so once.
 *
 * Nothing is said for a reset of an empty set, which changes nothing and marks nothing stale. The sentence goes to the
 * mount's polite region, so it is heard whichever tab is open (UI-SPEC announcements).
 */
export const resetFaults = (session: Pick<FaultsSession, "getSnapshot" | "reset">, announce: (text: string) => void): void => {
  if (HashMap.isEmpty(session.getSnapshot())) return;
  session.reset();
  announce(faultsText.resetAnnounced);
};
