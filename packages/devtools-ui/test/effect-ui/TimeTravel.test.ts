/**
 * The time-travel layer through a mounted page (BEH-QD-991, BEH-QD-992, INV-QD-489): one root recorded,
 * painted at an earlier log position and restored, read the way the dock reads it (`Effect.serviceOption`).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import { MessageLog } from "effect/ui";
import * as Option from "effect/Option";
import * as Scope from "effect/Scope";
import * as UiHtml from "effect/ui/html";
import { devtoolsTimeTravel } from "../../src/effect-ui/TimeTravelLive.ts";
import { devtoolsTimeTravel as devtoolsTimeTravelOff } from "../../src/effect-ui/TimeTravelOff.ts";
import { devtoolsTimeTravel as resolved } from "../../src/effect-ui/TimeTravel.ts";
import { PauseFailed } from "../../src/PagePause.ts";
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

  it.effect("offers nothing and installs no log under the off layer", () =>
    Effect.gen(function* () {
      const service = yield* Effect.serviceOption(DevtoolsTimeTravel);
      assert.isTrue(Option.isNone(service));
      const log = yield* MessageLog.MessageLog;
      assert.isFalse(log.enabled);
    }).pipe(Effect.provide(devtoolsTimeTravelOff({ size: 5 }))),
  );

  it("resolves `#timeTravel` to the real layer under this suite, with the off layer's type", () => {
    assert.strictEqual(resolved, devtoolsTimeTravel);
  });

  it.effect("resumes the roots already paused and fails with PauseFailed when a root fails", () =>
    Effect.gen(function* () {
      const calls: Array<string> = [];
      const root = (name: string, pause: Effect.Effect<UiHtml.BrowserHost.Painted>): UiHtml.BrowserHost.Controllable => ({
        session: name,
        path: "/" + name,
        pause: () => Effect.tap(pause, () => Effect.sync(() => void calls.push(`pause ${name}`))),
        resume: Effect.sync(() => void calls.push(`resume ${name}`)),
        instance: () => undefined,
      });
      const painted: UiHtml.BrowserHost.Painted = { fellBack: ["/a"], fallbacks: ["/a", "/b"], skipped: [], topLayer: true };
      const controllables = yield* UiHtml.BrowserHost.Controllables;
      controllables.register(root("ok", Effect.succeed(painted)));
      controllables.register(root("bad", Effect.die("boom")));
      const page = Option.getOrThrow(yield* Effect.serviceOption(DevtoolsTimeTravel)).page;

      const result = yield* Effect.result(page.pauseAt(1));
      assert.isTrue(Result.isFailure(result));
      if (Result.isFailure(result)) {
        assert.instanceOf(result.failure, PauseFailed);
        assert.include(result.failure.reason, "boom");
      }
      assert.deepStrictEqual(calls, ["pause ok", "resume ok"]);
    }).pipe(Effect.provide(devtoolsTimeTravel())),
  );

  it.effect("counts each unshown path once across the three lists and resumes each paused root once", () =>
    Effect.gen(function* () {
      const calls: Array<string> = [];
      const painted: UiHtml.BrowserHost.Painted = { fellBack: ["/a"], fallbacks: ["/a", "/b"], skipped: ["/c"], topLayer: true };
      const controllables = yield* UiHtml.BrowserHost.Controllables;
      const unregister = controllables.register({
        session: "s",
        path: "/r",
        pause: () => Effect.succeed(painted),
        resume: Effect.sync(() => void calls.push("resume")),
        instance: () => undefined,
      });
      const page = Option.getOrThrow(yield* Effect.serviceOption(DevtoolsTimeTravel)).page;
      assert.deepStrictEqual(yield* page.pauseAt(0), { unshown: 3, topLayer: true });
      yield* page.resume;
      yield* page.resume;
      assert.deepStrictEqual(calls, ["resume"]);

      // A root that unmounted while paused is not resumed: its copy went with it.
      yield* page.pauseAt(0);
      unregister();
      yield* page.resume;
      assert.deepStrictEqual(calls, ["resume"]);
    }).pipe(Effect.provide(devtoolsTimeTravel())),
  );
});
