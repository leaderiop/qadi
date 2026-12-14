/**
 * The tracer for DVJOIN-02 (BEH-QD-1074): an Effect UI host with time travel runs a Command, the Command's handler
 * makes the decision record the dock receives with the run's own trace id, and the Log's `cause` column names the
 * Command and the path it ran at. The dock reads the recorder's Command index with `Effect.serviceOption` in the
 * mount's own context (ADR-QD-249), and nothing is added to the page's tracer.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import { Command, MessageLog, UiSchema } from "effect/ui";
import * as UiHtml from "effect/ui/html";
import { NO_DROPS } from "@qadi/core";
import type { Source } from "@qadi/devtools";
import { devtoolsMount } from "../../src/effect-ui/DevtoolsMount.ts";
import { devtoolsTimeTravel } from "../../src/effect-ui/TimeTravelLive.ts";
import { DevtoolsTimeTravel } from "../../src/effect-ui/TimeTravelService.ts";
import { decisionRecord } from "../support/records.ts";
import { within } from "../support/within.ts";
import { mountPage, settle } from "./support.ts";

/** The Command under test: its handler is what a server round trip would be, a decision made under the run's trace. */
class Publish extends Command.Service<Publish>()("test/Publish", { args: {} }) {}

const ArticleMessage = UiSchema.TaggedEnum({ Published: {} });

/** A page whose one button runs `Publish`, at the path `Article`. */
const Article = UiHtml.Html.component({
  name: "Article",
  props: Schema.Struct({}),
  model: Schema.Struct({}),
  message: ArticleMessage,
}).make({
  init: ($) => $.set({}),
  update: { Published: ($) => $.run(Publish.make({})) },
  view: (h) => h.button.on("click", ArticleMessage.Published()).children("publish"),
});

/** Waits on the real clock until `ready` holds, so a failure names what was read. */
const until = (ready: () => boolean) =>
  Effect.gen(function* () {
    for (let i = 0; i < 100 && !ready(); i++) {
      yield* Effect.promise(() => new Promise<void>((resolve) => setTimeout(resolve, 10)));
    }
    yield* settle;
    assert.isTrue(ready());
  });

describe("the Log joins a decision to the Command that caused it (DVJOIN-02, BEH-QD-1074)", () => {
  it.effect("a record made under a Command's trace shows the Command's name and its path in the cause column", () =>
    Effect.gen(function* () {
      const arrivals = yield* Queue.unbounded<ReturnType<typeof decisionRecord>>();
      const publish = Publish.toLayer(() =>
        Effect.gen(function* () {
          // A Command's handler runs inside the run's own span, so there is always one to read.
          const span = yield* Effect.currentSpan.pipe(Effect.orDie);
          const at = yield* Clock.currentTimeMillis;
          yield* Queue.offer(arrivals, decisionRecord({ evaluationId: "publish", at, traceId: span.traceId }));
        }),
      );
      return yield* Effect.gen(function* () {
        const box = document.createElement("div");
        document.body.appendChild(box);
        const scope = yield* Scope.make();
        yield* Effect.addFinalizer(() => Effect.andThen(Scope.close(scope, Exit.void), Effect.sync(() => box.remove())));
        yield* UiHtml.BrowserHost.mountEffect(Article, {}, box).pipe(Scope.provide(scope));
        const service = Option.getOrThrow(yield* Effect.serviceOption(DevtoolsTimeTravel));

        const source: Source = { read: Effect.succeed({ backlog: [], live: Stream.fromQueue(arrivals), dropped: Effect.succeed(NO_DROPS) }) };
        // The dock sits in a root of its own, which records nothing, so only the page's Command is in the index.
        const apart = Layer.mergeAll(
          Layer.succeed(DevtoolsTimeTravel, service),
          Layer.succeed(UiHtml.BrowserHost.Controllables, { register: () => () => undefined }),
          Layer.succeed(MessageLog.MessageLog, MessageLog.noop),
        );
        const dock = yield* mountPage(devtoolsMount({ source }), apart);
        const host = [...dock.container.querySelectorAll("div")].find((element) => element.shadowRoot !== null);
        const root = host?.shadowRoot;
        if (root === null || root === undefined) return yield* Effect.die(new Error("no island host with an open root"));
        const queries = within(root);
        yield* Effect.sync(() => queries.getByRole("button", /^Qadi devtools/).click());
        yield* settle;

        yield* Effect.sync(() => box.querySelector("button")?.click());
        yield* until(() => queries.queryAllByRole("row").length === 2);
        const headers = queries.queryAllByRole("columnheader").map((cell) => cell.textContent);
        assert.strictEqual(headers.at(-1), "cause");
        const cells = queries.queryAllByRole("gridcell");
        // The Command's registered name and the path it ran at, as the recorder saw them.
        assert.strictEqual(cells.at(-1)?.textContent?.startsWith("test/Publish (/Article)"), true);
        assert.strictEqual(cells.at(-1)?.hasAttribute("title"), false);
        assert.strictEqual(
          root.getElementById(cells.at(-1)?.getAttribute("aria-describedby") ?? "")?.textContent,
          "caused by Command test/Publish (/Article)",
        );

        // A paused page keeps its join: the index is the recorder's, and pausing paints the page and runs no Command.
        const rows = () => queries.queryAllByRole("row").filter((row) => row.getAttribute("aria-rowindex") !== "1");
        yield* Effect.sync(() => rows()[0]?.click());
        yield* settle;
        yield* Effect.sync(() => queries.getByRole("button", "Pause page here").click());
        yield* until(() => queries.queryByRole("button", "Resume page") !== null);
        assert.strictEqual(
          root.querySelector("[data-testid=qadi-inspector-cause]")?.textContent,
          "caused by Command test/Publish (/Article)",
        );
        yield* Effect.sync(() => root.querySelector<HTMLElement>("[data-testid=qadi-strip-resume]")?.click());
        yield* until(() => queries.queryByRole("button", "Resume page") === null);
        assert.strictEqual(
          root.querySelector("[data-testid=qadi-inspector-cause]")?.textContent,
          "caused by Command test/Publish (/Article)",
        );
      }).pipe(Effect.provide(Layer.mergeAll(UiHtml.BrowserHost.layer(), devtoolsTimeTravel(), publish)));
    }),
  );
});
