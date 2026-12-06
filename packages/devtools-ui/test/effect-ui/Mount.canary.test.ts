/**
 * Pins the `effect/ui` `Mount` behaviour `devtoolsMount` relies on (BEH-QD-956, DVISL-08).
 *
 * Three facts, each one a line of the wrapper: the body runs after the element is committed, on the
 * client; the body is interrupted, so a scope it opened releases, when the mount's scope closes; and `changes` carries an argument change, after
 * starting with the args of now. A framework upgrade that moved any of them would break the wrapper
 * without a type error, so this fails first.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { Component, Mount } from "effect/ui";
import { mountPage } from "./support.ts";

/** What one body saw, in order. */
const seen: Array<string> = [];

const Probe = Mount.make("Probe", { args: { n: Schema.Number } }, (node: HTMLElement, { n }, changes) =>
  Effect.gen(function* () {
    seen.push(`body n=${n} connected=${node.isConnected}`);
    yield* Effect.addFinalizer(() => Effect.sync(() => void seen.push("release")));
    yield* Stream.runForEach(changes, (next) => Effect.sync(() => void seen.push(`changes n=${next.n}`)));
    return Component.noop;
  }).pipe(Effect.scoped),
);

describe("the Mount behaviour devtoolsMount relies on", () => {
  it.effect("runs its body once the element is in the document, hands `changes` an argument change, and releases on scope close", () =>
    Effect.gen(function* () {
      seen.length = 0;
      const page = yield* mountPage(Probe({ n: 1 }));

      assert.deepStrictEqual(seen, ["body n=1 connected=true", "changes n=1"]);

      yield* page.setMount(Probe({ n: 2 }));
      assert.deepStrictEqual(seen, ["body n=1 connected=true", "changes n=1", "changes n=2"]);

      yield* page.end;
      assert.deepStrictEqual(seen.slice(-1), ["release"]);
    }),
  );
});
