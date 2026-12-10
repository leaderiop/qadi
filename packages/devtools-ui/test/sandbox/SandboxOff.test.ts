/**
 * The sandbox outside development: every command refused, no seam touched and nothing held (ADR-QD-248, BEH-QD-1033, INV-QD-501).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import { CandidateSubject, Hold, makeDockModel } from "@qadi/devtools";
import type { SandboxSource } from "@qadi/devtools";
import type { SandboxCommandResult } from "../../src/sandbox/Sandbox.ts";
import { sandboxController } from "../../src/sandbox/SandboxOff.ts";
import { stubSeam } from "../support/stubSeam.ts";

/** Typed fixtures, the one source with no payload. */
const fixtures: SandboxSource = { _tag: "Fixtures" };
const refused: SandboxCommandResult = { _tag: "Refused", reason: "NotDevelopment" };

describe("the off sandbox controller (INV-QD-501)", () => {
  it.effect("is marked off and answers every command Refused NotDevelopment, never calling the seam", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const controller = yield* sandboxController({ model: yield* makeDockModel(), seam: stub.seam });

      assert.strictEqual(controller.build, "off");
      assert.deepStrictEqual(controller.faults, { _tag: "Refused", reason: "NotDevelopment" });
      assert.deepStrictEqual(yield* controller.start(), refused);
      assert.deepStrictEqual(yield* controller.reset(), refused);
      assert.deepStrictEqual(yield* controller.setSubject(CandidateSubject.NoRole()), refused);
      assert.deepStrictEqual(yield* controller.decideAsYourself(), refused);
      assert.deepStrictEqual(yield* controller.setSource(fixtures), refused);
      assert.deepStrictEqual(yield* controller.hold("question", Hold.Pending()), refused);
      assert.deepStrictEqual(yield* controller.release("question"), refused);
      assert.deepStrictEqual([stub.entries.length, stub.leaves(), stub.reads(), stub.reasks.length], [0, 0, 0, 0]);
    }),
  );

  it.effect("answers the same after a start, because it holds no state, and has exactly the commands", () =>
    Effect.gen(function* () {
      const controller = yield* sandboxController({ model: yield* makeDockModel(), seam: undefined });
      yield* controller.start();

      assert.deepStrictEqual(yield* controller.reset(), refused);
      assert.deepStrictEqual(Object.keys(controller).sort(), [
        "build",
        "decideAsYourself",
        "events",
        "faults",
        "hold",
        "release",
        "reset",
        "setSource",
        "setSubject",
        "start",
        "state",
        "yourself",
      ]);
      // It holds no sandbox to show, tells no listener anything and knows no page to be.
      assert.deepStrictEqual(controller.state.getSnapshot(), { sandbox: undefined, capturedAt: undefined });
      assert.strictEqual(controller.state.getSnapshot(), controller.state.getSnapshot());
      controller.events(() => assert.fail("the off controller told a listener something"))();
      assert.deepStrictEqual(controller.yourself(), Result.fail("NoBinding"));
    }),
  );
});
