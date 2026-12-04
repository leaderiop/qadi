/**
 * Decides what a provider's `instrument` prop does: which writer its guards register
 * through, and which of its two instrumentation signals it tells.
 *
 * These three decisions sat inline in `QadiProvider`, testable only by rendering
 * (carried from v1.12). As pure functions a unit table pins each and the mutation run
 * reaches them; the provider keeps only the React parts, the memo, the effects that
 * call them and the ref that latches `InstrumentedInProduction` once per mount.
 *
 * Out of the barrel (AGENTS.md §9): `QadiProvider.tsx` is its one caller, and the
 * package's own tests reach it directly.
 */
import type { GateWriter } from "./GateWriter.ts";
import { gateWriterFor } from "./GateWriter.ts";

/**
 * The writer guards register through: none when instrumentation is off, or when `gates`
 * is a registry this package did not build, and then nothing registers and no marker
 * renders.
 */
export const instrumentedWriter = (instrument: boolean, gates: object): GateWriter | undefined =>
  instrument ? gateWriterFor(gates) : undefined;

/**
 * Whether to tell `InstrumentedInProduction`: instrumented, in an environment where the
 * signal's row says the situation exists, and not yet told in this mount.
 */
export const tellsInstrumentedInProduction = (instrument: boolean, holdsHere: boolean, told: boolean): boolean =>
  instrument && holdsHere && !told;

/** Whether to tell `UnwritableGateRegistry`: instrumentation asked for, and no writer for the registry handed. */
export const tellsUnwritableGateRegistry = (instrument: boolean, writer: GateWriter | undefined): boolean =>
  instrument && writer === undefined;
