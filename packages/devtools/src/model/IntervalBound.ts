/**
 * The bounds on the two polling intervals, and the one check that enforces them (DVMOD-07).
 *
 * The gates feed reads the host's questions thunk every `questionsIntervalMillis` and the diagnostics
 * poll samples every `intervalMillis`, each on a repeating fiber. An interval of 0 is a hot loop, and
 * `Infinity`, `NaN` or ten hours is a poll that never fires, and both used to pass silently. The floor
 * is 1 and not a frame because the danger being closed is a hot loop or a poll that never fires, not a
 * fast one: tests pace the feeds at 5 to 20 ms under `TestClock`, and a 16 ms floor would only churn them.
 *
 * `checkedIntervalMillis` throws, like `checkedReadBounds` and `effectiveCapacity` (ADR-QD-191), because
 * a configure is a synchronous `void` command, so a typed refusal has nowhere to go. Each site calls it
 * from its normaliser, so a refused interval throws before anything moves: no store publishes and no
 * read starts. Package-private except the two bounds, which the devtools root exports (ADR-QD-241).
 */

/** The smallest interval a poll accepts, in milliseconds. */
export const MIN_INTERVAL_MILLIS = 1;

/** The largest interval a poll accepts, in milliseconds: ten minutes. */
export const MAX_INTERVAL_MILLIS = 600_000;

/**
 * `value` as a whole number of milliseconds in `[MIN_INTERVAL_MILLIS, MAX_INTERVAL_MILLIS]`, or
 * `fallback` when it is absent; throws for anything else.
 *
 * `who` names the entry point and `option` the field in the message, so a host reading it knows which
 * input to fix.
 */
export const checkedIntervalMillis = (
  who: string,
  option: string,
  value: number | undefined,
  fallback: number,
): number => {
  if (value === undefined) return fallback;
  if (!(Number.isInteger(value) && value >= MIN_INTERVAL_MILLIS && value <= MAX_INTERVAL_MILLIS)) {
    throw new Error(
      `${who}: ${option} must be an integer number of milliseconds in [${MIN_INTERVAL_MILLIS}, ${MAX_INTERVAL_MILLIS}], got ${value} — ` +
        "zero would poll in a hot loop, and a fraction, a non-finite value or one over ten minutes " +
        "would be refused by the timer or never fire",
    );
  }
  return value;
};
