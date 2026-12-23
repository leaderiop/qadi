/**
 * The Simulator under the deterministic clock with a fault armed (ADR-QD-248, BEH-QD-505, BEH-QD-1031).
 *
 * The run ends through the mounted dock: the duration line names a virtual figure, a timed out port shows its error,
 * and `Run` is usable again.
 */
import { beforeEach, describe, expect, it } from "vitest";
import * as Duration from "effect/Duration";
import * as HashMap from "effect/HashMap";
import { gte, hasAttribute } from "@qadi/core";
import { PortFault } from "@qadi/devtools";
import { inAct } from "./act.ts";
import { chip, click, maybe, mountSimulator, one, run, sighting } from "../support/simulation.ts";

beforeEach(() => localStorage.clear());

/** A simulator over one resolver attribute, on the deterministic clock, with `fault` armed on its port, run once. */
const ranUnder = async (fault: PortFault) => {
  const { dock, session } = await mountSimulator({ sightings: [sighting(hasAttribute("clearance", gte(1)))] });
  await chip(dock, "resolver attributes", "clearance:3");
  await click(dock.within.getByRole("button", "Deterministic clock"));
  await inAct(() => session.setFaults(HashMap.make(["AttributeResolver" as const, fault])));
  await run(dock);
  expect(session.getSnapshot().run._tag).toBe("Ran");
  expect(one(dock, "qadi-simulator-run").getAttribute("aria-disabled")).not.toBe("true");
  return dock;
};

describe("an armed delay under the deterministic clock", () => {
  it("shows the virtual duration of a Slow port and leaves Run usable", async () => {
    const dock = await ranUnder(PortFault.Slow({ by: Duration.minutes(10) }));

    expect(one(dock, "qadi-simulator-result").textContent).toContain("ALLOW");
    expect(one(dock, "qadi-simulator-duration").textContent).toContain("600000 virtual ms");
  });

  it("shows the port's error for a Timeout and leaves Run usable", async () => {
    const dock = await ranUnder(PortFault.Timeout({ after: Duration.minutes(10) }));

    expect(one(dock, "qadi-simulator-error").textContent).toContain("AttributeResolveError");
    expect(maybe(dock, "qadi-simulator-duration")).toBeNull();
  });
});
