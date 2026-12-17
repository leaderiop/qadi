/**
 * A count of the evaluations a devtools run started, read from `simulate` itself.
 *
 * The seal turns tracing off inside `simulate` (INV-QD-497), so a `qadi.evaluate` span can no longer
 * say how many evaluations ran, and a test asserting "none ran" off such a span passes whatever ran.
 * A test counts through this module instead: its `vi.mock` factory wraps the module's `simulate`
 * with {@link countingSimulate}, and the test reads {@link evaluationRuns} before and after a run.
 */
import * as Effect from "effect/Effect";
import type { simulate } from "../src/model/Simulation.ts";

/** The number of `simulate` runs started since the test file loaded. */
export const evaluationRuns = { count: 0 };

/** `original`, counting one run each time its returned effect is run. */
export const countingSimulate =
  (original: typeof simulate): typeof simulate =>
  (policy, input, options) =>
    Effect.suspend(() => {
      evaluationRuns.count += 1;
      return original(policy, input, options);
    });
