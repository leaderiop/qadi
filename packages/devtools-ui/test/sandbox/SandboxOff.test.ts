/**
 * The sandbox outside development: every command refused and nothing held (ADR-QD-248, BEH-QD-1033, INV-QD-501).
 */
import { CandidateSubject, Hold } from "@qadi/devtools";
import type { SandboxSource } from "@qadi/devtools";
import { describe, expect, it } from "vitest";
import { sandboxController } from "../../src/sandbox/SandboxOff.ts";

/** Typed fixtures, the one source with no payload. */
const fixtures: SandboxSource = { _tag: "Fixtures" };

describe("the off sandbox controller (INV-QD-501)", () => {
  it("is marked off and answers every command Refused NotDevelopment", () => {
    const controller = sandboxController();
    const refused = { _tag: "Refused", reason: "NotDevelopment" };
    expect(controller.build).toBe("off");
    expect(controller.start()).toEqual(refused);
    expect(controller.reset()).toEqual(refused);
    expect(controller.setSubject(CandidateSubject.NoRole())).toEqual(refused);
    expect(controller.setSource(fixtures)).toEqual(refused);
    expect(controller.hold("question", Hold.Pending())).toEqual(refused);
    expect(controller.release("question")).toEqual(refused);
  });

  it("answers the same after a start, because it holds no state", () => {
    const controller = sandboxController();
    controller.start();
    expect(controller.reset()).toEqual({ _tag: "Refused", reason: "NotDevelopment" });
    expect(Object.keys(controller).sort()).toEqual(["build", "hold", "release", "reset", "setSource", "setSubject", "start"]);
  });
});
