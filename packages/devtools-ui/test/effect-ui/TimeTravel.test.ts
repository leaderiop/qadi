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
      assert.isAbove(page.latest().size, 0);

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

      const report = yield* page.pauseAt(afterFirst);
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

  /** One recorded root in its own container, and the scope that ends it. */
  const counterRoot = Effect.gen(function* () {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const scope = yield* Scope.make();
    yield* Effect.addFinalizer(() => Effect.andThen(Scope.close(scope, Exit.void), Effect.sync(() => container.remove())));
    yield* UiHtml.BrowserHost.mountEffect(Counter, {}, container).pipe(Scope.provide(scope));
    yield* settle;
    const click = Effect.andThen(
      Effect.sync(() => container.querySelector("button")?.click()),
      settle,
    );
    const end = Effect.andThen(Scope.close(scope, Exit.void), Effect.sync(() => container.remove()));
    return { container, click, end };
  });

  const pageOf = Effect.map(Effect.serviceOption(DevtoolsTimeTravel), (service) => Option.getOrThrow(service).page);

  it.effect("paints each root at its own session's position, never at another root's number (CR-01)", () =>
    Effect.gen(function* () {
      const page = yield* pageOf;
      const first = yield* counterRoot;
      const second = yield* counterRoot;
      // The second root logs far more entries than the first, so one shared number cannot be right for both.
      yield* first.click;
      yield* second.click;
      yield* second.click;
      yield* second.click;
      const stamp = page.latest();
      assert.strictEqual(stamp.size, 2);
      yield* first.click;
      yield* first.click;
      yield* second.click;

      yield* page.pauseAt(stamp);
      const texts = (container: HTMLElement) =>
        [...document.body.children]
          .filter((el): el is HTMLElement => el instanceof HTMLElement && el !== container && el.style.display !== "none")
          .flatMap((el) => [...el.querySelectorAll("button")].map((b) => b.textContent));
      assert.deepStrictEqual(texts(first.container).sort(), ["count 1", "count 3"]);
      yield* page.resume;
    }).pipe(Effect.provide(Layer.mergeAll(UiHtml.BrowserHost.layer(), devtoolsTimeTravel()))),
  );

  it.effect("paints a root born after the stamp with nothing recorded, not at its newest state (CR-01, a remount)", () =>
    Effect.gen(function* () {
      const page = yield* pageOf;
      const before = yield* counterRoot;
      yield* before.click;
      yield* before.click;
      const stamp = page.latest();
      yield* before.end;
      // The same component mounted again is a new session: its entries run from 1 again.
      const after = yield* counterRoot;
      yield* after.click;
      yield* after.click;
      yield* after.click;
      yield* after.click;

      const report = yield* page.pauseAt(stamp);

      assert.deepStrictEqual(report.unshown, 1);
      assert.notInclude(
        [...document.body.children].flatMap((el) => [...el.querySelectorAll("button")].map((b) => b.textContent)),
        "count 2",
      );
      yield* page.resume;
    }).pipe(Effect.provide(Layer.mergeAll(UiHtml.BrowserHost.layer(), devtoolsTimeTravel()))),
  );

  it.effect("offers no position before anything was recorded", () =>
    Effect.gen(function* () {
      const service = yield* Effect.serviceOption(DevtoolsTimeTravel).pipe(Effect.provide(devtoolsTimeTravel()));
      assert.strictEqual(Option.getOrThrow(service).page.latest().size, 0);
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

      const result = yield* Effect.result(page.pauseAt(new Map([["ok", 1], ["bad", 1]])));
      assert.isTrue(Result.isFailure(result));
      if (Result.isFailure(result)) {
        assert.instanceOf(result.failure, PauseFailed);
        assert.include(result.failure.reason, "boom");
      }
      assert.deepStrictEqual(calls, ["pause ok", "resume ok"]);
    }).pipe(Effect.provide(devtoolsTimeTravel())),
  );

  it.effect("leaves the page live when a move fails: the roots it repainted and the ones it had paused are resumed (WR-12)", () =>
    Effect.gen(function* () {
      const calls: Array<string> = [];
      let failNext = false;
      const painted: UiHtml.BrowserHost.Painted = { fellBack: [], fallbacks: [], skipped: [], topLayer: false };
      const root = (name: string): UiHtml.BrowserHost.Controllable => ({
        session: name,
        path: "/" + name,
        pause: () =>
          Effect.suspend(() => {
            calls.push(`pause ${name}`);
            return failNext && name === "b" ? Effect.die("boom") : Effect.succeed(painted);
          }),
        resume: Effect.sync(() => void calls.push(`resume ${name}`)),
        instance: () => undefined,
      });
      const controllables = yield* UiHtml.BrowserHost.Controllables;
      controllables.register(root("a"));
      controllables.register(root("b"));
      const page = Option.getOrThrow(yield* Effect.serviceOption(DevtoolsTimeTravel)).page;
      const at = new Map([["a", 1], ["b", 1]]);

      yield* page.pauseAt(at);
      failNext = true;
      const result = yield* Effect.result(page.pauseAt(at));
      assert.isTrue(Result.isFailure(result));
      assert.deepStrictEqual(calls, ["pause a", "pause b", "pause a", "pause b", "resume a", "resume b"]);

      // Nothing is left to resume: the page is live.
      yield* page.resume;
      assert.strictEqual(calls.length, 6);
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
      assert.deepStrictEqual(yield* page.pauseAt(new Map([["s", 0]])), { unshown: 3, topLayer: true });
      yield* page.resume;
      yield* page.resume;
      assert.deepStrictEqual(calls, ["resume"]);

      // A root that unmounted while paused is not resumed: its copy went with it.
      yield* page.pauseAt(new Map([["s", 0]]));
      unregister();
      yield* page.resume;
      assert.deepStrictEqual(calls, ["resume"]);
    }).pipe(Effect.provide(devtoolsTimeTravel())),
  );
});

/** One recorded root in its own container, and the scope that ends it. */
const counterRoot = Effect.gen(function* () {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const scope = yield* Scope.make();
  yield* Effect.addFinalizer(() => Effect.andThen(Scope.close(scope, Exit.void), Effect.sync(() => container.remove())));
  yield* UiHtml.BrowserHost.mountEffect(Counter, {}, container).pipe(Scope.provide(scope));
  yield* settle;
  const click = Effect.andThen(
    Effect.sync(() => container.querySelector("button")?.click()),
    settle,
  );
  return { container, click };
});

/** The entries of the layer's log, which is a memory log. */
const entriesOf = Effect.gen(function* () {
  const log = yield* MessageLog.MessageLog;
  if (!("entries" in log) || typeof log.entries !== "function") return assert.fail("the log is not a memory log");
  const entries: unknown = log.entries();
  return Array.isArray(entries) ? entries.length : assert.fail("entries did not answer a list");
});

describe("devtoolsTimeTravel's own records", () => {
  const painted: UiHtml.BrowserHost.Painted = { fellBack: [], fallbacks: [], skipped: [], topLayer: false };
  const fake = (name: string, calls: Array<string>, session = name): UiHtml.BrowserHost.Controllable => ({
    session,
    path: "/" + name,
    pause: () => Effect.sync(() => (calls.push(`pause ${name}`), painted)),
    resume: Effect.sync(() => void calls.push(`resume ${name}`)),
    instance: () => undefined,
  });

  it.effect("keeps the last `size` entries of the log, and a log of the default size when none is given", () =>
    Effect.gen(function* () {
      const root = yield* counterRoot;
      for (let click = 0; click < 6; click += 1) yield* root.click;
      assert.strictEqual(yield* entriesOf, 3);
    }).pipe(Effect.provide(Layer.mergeAll(UiHtml.BrowserHost.layer(), devtoolsTimeTravel({ size: 3 })))),
  );

  it.effect("holds a log larger than the size of a test when none is asked", () =>
    Effect.gen(function* () {
      const root = yield* counterRoot;
      for (let click = 0; click < 6; click += 1) yield* root.click;
      assert.isAbove(yield* entriesOf, 6);
    }).pipe(Effect.provide(Layer.mergeAll(UiHtml.BrowserHost.layer(), devtoolsTimeTravel()))),
  );

  it.effect("resumes with nothing to say, and a root that unmounted is neither paused again nor resumed", () =>
    Effect.gen(function* () {
      const calls: Array<string> = [];
      const controllables = yield* UiHtml.BrowserHost.Controllables;
      const releaseA = controllables.register(fake("a", calls));
      controllables.register(fake("b", calls));
      const page = Option.getOrThrow(yield* Effect.serviceOption(DevtoolsTimeTravel)).page;
      const at = new Map([["a", 1], ["b", 1]]);

      yield* page.pauseAt(at);
      releaseA();
      assert.isUndefined(yield* page.resume);
      assert.deepStrictEqual(calls, ["pause a", "pause b", "resume b"]);

      yield* page.pauseAt(at);
      assert.deepStrictEqual(calls, ["pause a", "pause b", "resume b", "pause b"]);
    }).pipe(Effect.provide(devtoolsTimeTravel())),
  );

  it.effect("hands a root the entries of its own session only", () =>
    Effect.gen(function* () {
      const page = Option.getOrThrow(yield* Effect.serviceOption(DevtoolsTimeTravel)).page;
      const first = yield* counterRoot;
      yield* first.click;
      const second = yield* counterRoot;
      yield* second.click;
      yield* second.click;
      const stamp = page.latest();
      const [sessionOfFirst] = [...stamp.keys()];
      if (sessionOfFirst === undefined) return assert.fail("no session was recorded");

      let seen: unknown = "unread";
      const controllables = yield* UiHtml.BrowserHost.Controllables;
      controllables.register({
        session: sessionOfFirst,
        path: "/Counter",
        pause: (state) => Effect.sync(() => ((seen = state("/Counter")?.model), painted)),
        resume: Effect.void,
        instance: () => undefined,
      });
      yield* page.pauseAt(stamp);
      yield* page.resume;

      assert.deepStrictEqual(seen, { count: 1 });
    }).pipe(Effect.provide(Layer.mergeAll(UiHtml.BrowserHost.layer(), devtoolsTimeTravel()))),
  );
});

