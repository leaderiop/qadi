/**
 * The time-travel layer through a mounted page (BEH-QD-991, BEH-QD-992, INV-QD-489): one root recorded,
 * painted at an earlier log position and restored, read the way the dock reads it (`Effect.serviceOption`).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Scope from "effect/Scope";
import * as UiHtml from "effect/ui/html";
import { devtoolsTimeTravel } from "../../src/effect-ui/TimeTravelLive.ts";
import { DevtoolsTimeTravel } from "../../src/effect-ui/TimeTravelService.ts";
import { Counter } from "./counter.ts";
import { settle } from "./support.ts";

/** The buttons the page shows: pausing hides the live container and paints the copy beside it. */
const shown = (): ReadonlyArray<HTMLButtonElement> =>
  [...document.body.children]
    .filter((el): el is HTMLElement => el instanceof HTMLElement && el.style.display !== "none")
    .flatMap((el) => [...el.querySelectorAll("button")]);

describe("devtoolsTimeTravel mounted under a page", () => {
  it.effect("paints the page at an earlier log position, inert, and restores it", () =>
    Effect.gen(function* () {
      const container = document.createElement("div");
      document.body.appendChild(container);
      const scope = yield* Scope.make();
      yield* Effect.addFinalizer(() => Effect.andThen(Scope.close(scope, Exit.void), Effect.sync(() => container.remove())));
      const service = yield* Effect.gen(function* () {
        yield* UiHtml.BrowserHost.mountEffect(Counter, {}, container).pipe(Scope.provide(scope));
        return yield* Effect.serviceOption(DevtoolsTimeTravel);
      }).pipe(Effect.provide(Layer.mergeAll(UiHtml.BrowserHost.layer(), devtoolsTimeTravel())));
      yield* settle;
      const page = Option.getOrThrow(service).page;
      assert.isDefined(page.latest());

      const click = Effect.andThen(
        Effect.sync(() => shown()[0]?.click()),
        settle,
      );
      yield* click;
      const afterFirst = page.latest();
      yield* click;
      assert.deepStrictEqual(
        shown().map((b) => b.textContent),
        ["count 2"],
      );

      const report = yield* page.pauseAt(afterFirst ?? -1);
      assert.deepStrictEqual(report, { unshown: 0, topLayer: false });
      assert.deepStrictEqual(
        shown().map((b) => b.textContent),
        ["count 1"],
      );

      // The copy takes no events: a click on it changes nothing once the page is restored.
      yield* click;
      yield* page.resume;
      yield* settle;
      assert.deepStrictEqual(
        shown().map((b) => b.textContent),
        ["count 2"],
      );
    }),
  );

  it.effect("offers no position before anything was recorded", () =>
    Effect.gen(function* () {
      const service = yield* Effect.serviceOption(DevtoolsTimeTravel).pipe(Effect.provide(devtoolsTimeTravel()));
      assert.isUndefined(Option.getOrThrow(service).page.latest());
    }),
  );
});
