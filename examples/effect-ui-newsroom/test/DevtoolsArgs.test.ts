/**
 * The dock's mount args: a registry handed in is carried as `gates`, and none handed in leaves no `gates` key, so a
 * production page (which makes no registry) states that to the Guards tab. The browser entry hands the registry only
 * when `import.meta.env.DEV`; `e2e/dev/guards.spec.ts` proves that half in a development build.
 */
import { makeGateRegistry } from "@qadi/core";
import { assert, describe, it } from "@effect/vitest";
import { devtoolsArgsOf } from "../src/client/devtools.ts";

describe("the dock's mount args", () => {
  it("carry the gate registry it is given, by identity", () => {
    const gates = makeGateRegistry();
    assert.strictEqual(devtoolsArgsOf(gates).gates, gates);
  });

  it("have no gates key when no registry is given", () => {
    const args = devtoolsArgsOf(undefined);
    assert.isFalse("gates" in args);
    assert.strictEqual(args.url, "/");
  });
});
