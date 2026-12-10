/**
 * The live sandbox controller and the entry that resolves to it under this suite (ADR-QD-248, BEH-QD-1033, INV-QD-501).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { makeDockModel } from "@qadi/devtools";
import { sandboxController as entry } from "../../src/sandbox/Sandbox.ts";
import { sandboxController } from "../../src/sandbox/SandboxLive.ts";
import { stubSeam } from "../support/stubSeam.ts";

describe("the live sandbox controller (INV-QD-501)", () => {
  it.effect("carries the build sentinel as a value and acts on the seam it is handed", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const controller = yield* sandboxController({ model: yield* makeDockModel(), seam: stub.seam });

      assert.strictEqual(controller.build, "qadi-sandbox-live");
      assert.deepStrictEqual(yield* controller.start(), { _tag: "Done" });
      assert.strictEqual(stub.entries.length, 1);
    }),
  );

  it.effect("is what the entry builds when the suite resolves the development condition", () =>
    Effect.gen(function* () {
      const built = yield* entry({ model: yield* makeDockModel(), seam: undefined });
      assert.strictEqual(built.build, "qadi-sandbox-live");
    }),
  );
});
