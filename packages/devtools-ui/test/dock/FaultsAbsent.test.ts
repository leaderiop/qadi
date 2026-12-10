/**
 * A dock built over the off sandbox controller arms no port fault and draws no fault control.
 *
 * The off module is what every non-development condition resolves through `#sandbox`, and `Mount.ts` builds each run's
 * controller from `Sandbox.ts`, so mocking that one module gives the dock a production build draws (ADR-QD-248,
 * INV-QD-501, BEH-QD-1033, DVEXR-04).
 */
import * as HashMap from "effect/HashMap";
import { describe, expect, it, vi } from "vitest";
import { accessDock, one } from "../support/accessFixtures.ts";
import { goTo } from "../support/fixtures.ts";
import { inAct } from "./act.ts";
import type { MountedDock } from "../support/mountDock.ts";

vi.mock("../../src/sandbox/Sandbox.ts", async () => {
  const off = await import("../../src/sandbox/SandboxOff.ts");
  return { sandboxController: off.sandboxController };
});

const FAULT_TESTIDS = ["qadi-faults-toggle", "qadi-faults-summary", "qadi-faults", "qadi-fault-row"] as const;

const faultControls = (dock: MountedDock): ReadonlyArray<string> =>
  [...FAULT_TESTIDS, "qadi-strip-reset-faults"].filter((testId) => one(dock, testId) !== null);

describe("a dock over the off sandbox controller", () => {
  it("draws no port-fault control on the Simulator, beside the control it is read against", async () => {
    const dock = await accessDock();
    expect(dock.sessions.sandbox.build).toBe("off");
    expect(dock.sessions.sandbox.faults).toEqual({ _tag: "Refused", reason: "NotDevelopment" });

    await goTo(dock, /^Simulator/);

    expect(one(dock, "qadi-simulator-policy")).not.toBeNull();
    expect(faultControls(dock)).toEqual([]);
  });

  it("draws none on the Access tab, the Sandbox tab or any other, and arms nothing", async () => {
    const dock = await accessDock();

    expect(one(dock, "qadi-access-toolbar")).not.toBeNull();
    expect(faultControls(dock)).toEqual([]);

    const tabs = Array.from(dock.root.querySelectorAll<HTMLElement>("[role=tab]"));
    expect(tabs.length).toBeGreaterThan(1);
    for (const tab of tabs) {
      await inAct(() => tab.click());
      expect(faultControls(dock)).toEqual([]);
    }
    await goTo(dock, /^Sandbox/);

    expect(one(dock, "qadi-sandbox-production")).not.toBeNull();
    expect(HashMap.size(dock.model.faults.getSnapshot())).toBe(0);
  });
});
