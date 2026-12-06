/**
 * Runs a step the way React's own testing guide does, so every render it causes has committed
 * when it returns.
 *
 * Lives under `test/dock/` because the import rule holds a test to the row of the source
 * directory it sits beside, and only the renderer's row reaches `react`.
 */
import { act } from "react";

// React reads this flag to decide whether an update outside `act` is worth a warning.
Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

/** Runs `step`, then flushes the renders and effects it scheduled; resolves with what `step` returned, awaited. */
export const inAct = async <A>(step: () => A): Promise<Awaited<A>> => await act(async () => await step());
