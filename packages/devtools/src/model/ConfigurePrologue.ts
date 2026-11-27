/**
 * The one configure order the timeline feed, the diagnostics feed and the gates feed share, and
 * the inputs each of them holds.
 *
 * Each feed took its inputs only through `configure` (ADR-QD-192) and each restated the same
 * lines around it: a held value, a reader of it, a setter and a closed guard. A feed supplies
 * what differs, as a rule of three facts, and the steps it runs when an input moved; this
 * module owns the order and the cell the order writes, and each step is there for a reason.
 *
 * The closed guard comes first, so a configure after the scope closed reads and publishes
 * nothing, even for input the normaliser would refuse (BEH-QD-636). The owner's `closed` is the
 * run's, so what has closed stays the run's fact and the guard over it is the prologue's. The
 * normaliser comes second, so a refused capacity throws before anything moves (ADR-QD-191). The
 * identity gate is a rule's fact: the diagnostics feed compares absent options, and the gates
 * feed also retries a failed watch, so each states what "the same" means for it. The held value
 * is written before the steps run, and the steps read it when they run, so a configure nested in
 * a step (a listener that configures again) decides, as ADR-QD-192 requires.
 *
 * The cell is the prologue's: only `configure` writes it, between the gate and the steps, and a
 * feed reads it only through `held()`, so a feed cannot hold an input its prologue did not
 * compare. The rule holds the three facts a feed varies, and no more.
 *
 * ADR-QD-208 gives the prologue the cell, beside ADR-QD-200, which gives the three feeds this one
 * prologue, and ADR-QD-192, whose order it keeps. Package-private (ADR-QD-099).
 */

/** What owns a configure: whether its scope has closed. */
export interface ConfigureOwner {
  /** Whether the owning scope has closed; a configure after it does nothing. */
  readonly closed: () => boolean;
}

/** What differs between the feeds' configures: the inputs held at first, how they are normalised and when they are the same. */
export interface ConfigureRule<Raw, Held> {
  /** The inputs held before any configure. */
  readonly initial: Held;
  /** The one normaliser: it throws a refused input before anything moves. */
  readonly complete: (raw: Raw) => Held;
  /** Whether the wanted inputs change nothing; it receives the held inputs first and the wanted ones second. */
  readonly same: (held: Held, wanted: Held) => boolean;
}

/** A feed's `configure` and the one reader of the inputs it holds. */
export interface Configured<Raw, Held> {
  /** Takes the inputs a host hands over; the steps run only when they moved. */
  readonly configure: (raw: Raw) => void;
  /** The inputs held now: what `rule.initial` was before any configure, the last one held after. */
  readonly held: () => Held;
}

/**
 * Builds a feed's `configure` and its reader of the held inputs from its owner, its rule and the
 * steps that run when an input moved.
 *
 * The steps receive the wanted inputs and the ones held before.
 */
export const makeConfigure = <Raw, Held>(
  owner: ConfigureOwner,
  rule: ConfigureRule<Raw, Held>,
  steps: (wanted: Held, before: Held) => void,
): Configured<Raw, Held> => {
  let held = rule.initial;
  const configure = (raw: Raw): void => {
    if (owner.closed()) return;
    const wanted = rule.complete(raw);
    const before = held;
    if (rule.same(before, wanted)) return;
    held = wanted;
    steps(wanted, before);
  };
  return { configure, held: () => held };
};
