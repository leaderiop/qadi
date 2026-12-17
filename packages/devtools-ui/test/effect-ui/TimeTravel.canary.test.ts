/**
 * Pins the `effect/ui` and `effect/ui/html` shapes the time-travel layer relies on (BEH-QD-991, ADR-QD-246).
 *
 * Both modules are `@stability unstable`: a framework upgrade that moved any shape below would break the
 * layer without a type error, so this fails first. When it fails the time-travel unit is deferred as a
 * whole (ADR-QD-246's deferral addendum).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Scope from "effect/Scope";
import { MessageLog } from "effect/ui";
import * as UiHtml from "effect/ui/html";
import { Counter } from "./counter.ts";
import { settle } from "./support.ts";

describe("the Effect UI shapes the time-travel layer relies on", () => {
  it("exports the log and registry constructors", () => {
    assert.strictEqual(typeof MessageLog.makeMemory, "function");
    assert.strictEqual(typeof MessageLog.fanout, "function");
    assert.isDefined(UiHtml.BrowserHost.Controllables);
  });

  it.effect("records entries with a seq and pauses a registered root with the four painted fields", () =>
    Effect.gen(function* () {
      const memory = MessageLog.makeMemory({ size: 50 });
      const roots: Array<UiHtml.BrowserHost.Controllable> = [];
      const controllables: UiHtml.BrowserHost.Controllables = {
        register: (root) => {
          roots.push(root);
          return () => void roots.splice(roots.indexOf(root), 1);
        },
      };
      const layer = Layer.mergeAll(
        Layer.succeed(MessageLog.MessageLog, memory),
        Layer.succeed(UiHtml.BrowserHost.Controllables, controllables),
      );
      const container = document.createElement("div");
      document.body.appendChild(container);
      const scope = yield* Scope.make();
      yield* UiHtml.BrowserHost.mountEffect(Counter, {}, container).pipe(
        Effect.provide(Layer.mergeAll(UiHtml.BrowserHost.layer(), layer)),
        Scope.provide(scope),
      );
      yield* settle;

      const button = container.querySelector("button");
      assert.isNotNull(button);
      button?.click();
      yield* settle;

      const entries = memory.entries();
      const tags = new Set(entries.map((entry) => entry._tag));
      assert.isTrue(tags.has("Mounted"));
      assert.isTrue(tags.has("Update"));
      for (const entry of entries) assert.strictEqual(typeof entry.seq, "number");
      const mounted = entries.find((entry) => entry._tag === "Mounted");
      assert.strictEqual(mounted?._tag, "Mounted");
      if (mounted?._tag === "Mounted") assert.strictEqual(typeof mounted.instance, "number");

      assert.strictEqual(roots.length, 1);
      const root = roots[0];
      assert.isDefined(root);
      if (root === undefined) return;
      assert.strictEqual(typeof root.path, "string");
      assert.strictEqual(typeof root.session, "string");
      const recorded: UiHtml.BrowserHost.Recorded = { model: { count: 0 } };
      const painted = yield* root.pause((path) => (path === root.path ? recorded : undefined));
      assert.deepStrictEqual(Object.keys(painted).sort(), ["fallbacks", "fellBack", "skipped", "topLayer"]);
      assert.isArray(painted.fellBack);
      assert.isArray(painted.fallbacks);
      assert.isArray(painted.skipped);
      assert.strictEqual(typeof painted.topLayer, "boolean");
      yield* root.resume;

      yield* Scope.close(scope, Exit.void);
      container.remove();
      assert.strictEqual(roots.length, 0);
    }),
  );
});
