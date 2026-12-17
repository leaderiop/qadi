/**
 * Pins that a fault reaches a simulation and nothing that reads evidence (INV-QD-500, ADR-QD-248, T-126-73).
 *
 * `faults` is a property of `SimulationOptions` alone, so the option and input types of pins, the policy diff,
 * impact replay, the test export, why-not's evaluate-all and remedy verification have no such property and a caller
 * cannot arm one there. Each negative pin has a positive twin on a property the same type does hold, so the pin is
 * seen to fail for the reason it names, and a `Live` source cannot take a `Slow` fault by type.
 */
import { expect, test } from "tstyche";
import type { Duration } from "effect/Duration";
import type { ExportTestOptions } from "../../src/model/ExportTest.ts";
import type { ImpactReplayOptions } from "../../src/model/ImpactReplay.ts";
import type { PinDeps } from "../../src/model/PinSession.ts";
import type { PolicyDiffOptions } from "../../src/model/PolicyDiff.ts";
import { evaluateAllBranches, verifyRemedies } from "../../src/model/WhyNotRun.ts";
import type { SimulationOptions } from "../../src/model/Simulation.ts";
import type { FaultSet, PortFault } from "../../src/model/PortFaults.ts";
import type { LiveSource } from "../../src/model/SimulationSource.ts";

test("a simulation takes faults", () => {
  expect<SimulationOptions>().type.toHaveProperty("faults");
  expect<SimulationOptions>().type.toHaveProperty("source");
});

test("a pin's dependencies hold no faults", () => {
  expect<PinDeps>().type.not.toHaveProperty("faults");
  expect<PinDeps>().type.toHaveProperty("storage");
});

test("the policy diff's options hold no faults", () => {
  expect<PolicyDiffOptions>().type.not.toHaveProperty("faults");
  expect<PolicyDiffOptions>().type.toHaveProperty("chunk");
});

test("impact replay's options hold no faults", () => {
  expect<ImpactReplayOptions>().type.not.toHaveProperty("faults");
  expect<ImpactReplayOptions>().type.toHaveProperty("chunk");
});

test("the test export's options hold no faults", () => {
  expect<ExportTestOptions>().type.not.toHaveProperty("faults");
  expect<ExportTestOptions>().type.toHaveProperty("catalog");
});

test("the source why-not's evaluate-all runs against holds no faults", () => {
  expect<Parameters<typeof evaluateAllBranches>[3]>().type.not.toHaveProperty("faults");
  expect<Extract<Parameters<typeof evaluateAllBranches>[3], { readonly _tag: "Ready" }>>().type.toHaveProperty("source");
});

test("the source why-not's remedy verification runs against holds no faults", () => {
  expect<Parameters<typeof verifyRemedies>[3]>().type.not.toHaveProperty("faults");
  expect<Extract<Parameters<typeof verifyRemedies>[3], { readonly _tag: "Ready" }>>().type.toHaveProperty("source");
});

declare const live: LiveSource;
declare const timeout: Extract<PortFault, { readonly _tag: "Timeout" }>;
declare const slow: { readonly _tag: "Slow"; readonly by: Duration };

test("a live source takes a fault set without Slow, and a set that can hold Slow is refused", () => {
  expect<{ readonly source: typeof live; readonly faults: FaultSet<typeof timeout> }>().type.toBeAssignableTo<SimulationOptions>();
  expect<{ readonly source: typeof live; readonly faults: FaultSet<typeof slow> }>().type.not.toBeAssignableTo<SimulationOptions>();
});
