/**
 * The tracer for DVEXP-06 (BEH-QD-992): an Effect UI host with time travel, a reviewer who selects an earlier log
 * row and presses `Pause page here`, a page that paints that row's count, and `Resume page` that restores the
 * live one. The dock reads the pause with `Effect.serviceOption` in the mount's own context (ADR-QD-246).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Queue from "effect/Queue";
import * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import * as UiHtml from "effect/ui/html";
import { NO_DROPS } from "@qadi/core";
import type { Source } from "@qadi/devtools";
import { devtoolsMount } from "../../src/effect-ui/DevtoolsMount.ts";
import { DevtoolsTimeTravel } from "../../src/effect-ui/TimeTravelService.ts";
import { devtoolsTimeTravel } from "../../src/effect-ui/TimeTravelLive.ts";
import { decisionRecord } from "../support/records.ts";
import { within } from "../support/within.ts";
import { Counter } from "./counter.ts";
import { mountPage, settle } from "./support.ts";

/** The buttons the page shows: pausing hides the live container and paints the copy beside it. */
const shown = (): ReadonlyArray<HTMLButtonElement> =>
  [...document.body.children]
    .filter((el): el is HTMLElement => el instanceof HTMLElement && el.style.display !== "none")
    .flatMap((el) => [...el.querySelectorAll("button")]);

const counts = (): ReadonlyArray<string | null> => shown().map((button) => button.textContent);

/** Waits on the real clock until `ready` holds, so a failure names what was read. */
const until = (ready: () => boolean) =>
  Effect.gen(function* () {
    for (let i = 0; i < 100 && !ready(); i++) {
      yield* Effect.promise(() => new Promise<void>((resolve) => setTimeout(resolve, 10)));
    }
    yield* settle;
    assert.isTrue(ready());
  });

describe("devtoolsMount pauses an Effect UI page (DVEXP-06, BEH-QD-992)", () => {
  it.effect("paints the page at an earlier row from the Inspector, and Resume page restores it", () =>
    Effect.gen(function* () {
      const box = document.createElement("div");
      document.body.appendChild(box);
      const scope = yield* Scope.make();
      yield* Effect.addFinalizer(() => Effect.andThen(Scope.close(scope, Exit.void), Effect.sync(() => box.remove())));
      yield* UiHtml.BrowserHost.mountEffect(Counter, {}, box).pipe(Scope.provide(scope));
      const service = Option.getOrThrow(yield* Effect.serviceOption(DevtoolsTimeTravel));

      const arrivals = yield* Queue.unbounded<ReturnType<typeof decisionRecord>>();
      const source: Source = { read: Effect.succeed({ backlog: [], live: Stream.fromQueue(arrivals), dropped: Effect.succeed(NO_DROPS) }) };
      // The dock sits in a page of its own: it is a root the time travel does not register, so pausing the counter leaves it drawn.
      const dock = yield* mountPage(devtoolsMount({ source }), Layer.succeed(DevtoolsTimeTravel, service));
      const host = [...dock.container.querySelectorAll("div")].find((element) => element.shadowRoot !== null);
      const root = host?.shadowRoot;
      if (root === null || root === undefined) return yield* Effect.die(new Error("no island host with an open root"));
      const queries = within(root);

      const rows = () => queries.queryAllByRole("row").filter((row) => row.getAttribute("aria-rowindex") !== "1");
      const click = Effect.andThen(
        Effect.sync(() => document.body.querySelector<HTMLButtonElement>("button")?.click()),
        settle,
      );
      yield* click;
      yield* Queue.offer(arrivals, decisionRecord({ evaluationId: "first", at: 100 }));
      yield* Effect.sync(() => queries.getByRole("button", /^Qadi devtools/).click());
      yield* until(() => rows().length === 1);
      yield* click;
      yield* Queue.offer(arrivals, decisionRecord({ evaluationId: "second", at: 200 }));
      yield* until(() => rows().length === 2);
      assert.deepStrictEqual(counts(), ["count 2"]);

      // Select the first row: the Inspector opens on it, and its actions row offers the pause.
      yield* Effect.sync(() => rows()[0]?.click());
      yield* settle;
      yield* Effect.sync(() => queries.getByRole("button", "Pause page here").click());
      yield* until(() => counts().join() === "count 1");
      // The strip says so with a Resume of its own, beside the Inspector's.
      assert.strictEqual(queries.queryAllByRole("button", "Resume page").length, 2);

      yield* Effect.sync(() => root.querySelector<HTMLElement>("[data-testid=qadi-strip-resume]")?.click());
      yield* until(() => counts().join() === "count 2");
      assert.isNull(queries.queryByRole("button", "Resume page"));
      assert.isNotNull(queries.queryByRole("button", "Pause page here"));
    }).pipe(Effect.provide(Layer.mergeAll(UiHtml.BrowserHost.layer(), devtoolsTimeTravel()))),
  );
});
