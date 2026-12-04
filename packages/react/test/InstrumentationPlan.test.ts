/**
 * The provider's three instrumentation decisions, with no React: the writer guards
 * register through, and whether each of the two instrumentation signals is told.
 * `QadiProvider.signals.test.tsx` keeps the rendered check of the same three.
 */
import { describe, expect, it } from "vitest";
import { gateWriterFor, makeGateRegistry } from "../src/GateWriter.ts";
import {
  instrumentedWriter,
  tellsInstrumentedInProduction,
  tellsUnwritableGateRegistry,
} from "../src/InstrumentationPlan.ts";

describe("the provider's instrumentation decisions", () => {
  it("the writer is this package's registry's own writer only when instrumented", () => {
    const gates = makeGateRegistry();
    expect(instrumentedWriter(true, gates)).toBe(gateWriterFor(gates));
    expect(instrumentedWriter(true, gates)).toBeDefined();
    expect(instrumentedWriter(false, gates)).toBeUndefined();
  });

  it("a registry this package did not build has no writer, instrumented or not", () => {
    const foreign = { ...makeGateRegistry() };
    expect(instrumentedWriter(true, foreign)).toBeUndefined();
    expect(instrumentedWriter(false, foreign)).toBeUndefined();
  });

  // instrument, holds here, already told -> tells
  const instrumentedRows: ReadonlyArray<readonly [boolean, boolean, boolean, boolean]> = [
    [true, true, false, true],
    [true, true, true, false],
    [true, false, false, false],
    [true, false, true, false],
    [false, true, false, false],
    [false, true, true, false],
    [false, false, false, false],
    [false, false, true, false],
  ];
  for (const [instrument, holdsHere, told, tells] of instrumentedRows) {
    it(`InstrumentedInProduction: instrument ${instrument}, holds here ${holdsHere}, told ${told} -> ${tells}`, () => {
      expect(tellsInstrumentedInProduction(instrument, holdsHere, told)).toBe(tells);
    });
  }

  it("UnwritableGateRegistry is told only when instrumented with no writer", () => {
    const writer = gateWriterFor(makeGateRegistry());
    expect(writer).toBeDefined();
    expect(tellsUnwritableGateRegistry(true, undefined)).toBe(true);
    expect(tellsUnwritableGateRegistry(true, writer)).toBe(false);
    expect(tellsUnwritableGateRegistry(false, undefined)).toBe(false);
    expect(tellsUnwritableGateRegistry(false, writer)).toBe(false);
  });
});
