/**
 * The live sandbox controller and the entry that resolves to it under this suite (ADR-QD-248, BEH-QD-1033, INV-QD-501).
 */
import { CandidateSubject, Hold } from "@qadi/devtools";
import type { SandboxSource } from "@qadi/devtools";
import { describe, expect, it } from "vitest";
import { sandboxController as entry } from "../../src/sandbox/Sandbox.ts";
import { sandboxController } from "../../src/sandbox/SandboxLive.ts";

/** Typed fixtures, the one source with no payload. */
const fixtures: SandboxSource = { _tag: "Fixtures" };

describe("the live sandbox controller (INV-QD-501)", () => {
  it("carries the build sentinel as a value and answers every command Done", () => {
    const controller = sandboxController();
    expect(controller.build).toBe("qadi-sandbox-live");
    for (const answer of [
      controller.start(),
      controller.reset(),
      controller.setSubject(CandidateSubject.NoRole()),
      controller.setSource(fixtures),
      controller.hold("question", Hold.Rechecking()),
      controller.release("question"),
    ]) {
      expect(answer).toEqual({ _tag: "Done" });
    }
  });

  it("is what the entry builds when the suite resolves the development condition", () => {
    expect(entry().build).toBe(sandboxController().build);
  });
});
