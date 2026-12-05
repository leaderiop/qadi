/**
 * Re-checking decisions: the start-up re-check a hydrated page runs once, from a component.
 *
 * A server seed is a projection, never this client's answer (BEH-QD-895). `decisionLayer` cannot
 * re-check one by itself: a layer's build has no query cache and runs before the page adopts its
 * server render, and the only public edges after adoption are component-issued. So every `Can` and
 * `Cannot`, and {@link RecheckOnAdoption} for a page with no gate, issue {@link StartupRecheck} from
 * `init`; the first to run after adoption invalidates `QadiDecision` by query, which refetches every
 * watched hydrated entry and flags every other shipped one, so a gate mounted later refetches on its
 * first watch. A latch the layer owns makes the rest no-ops, so a page of many gates re-checks once
 * (AR-118-01, CCR-QD-524). A page with neither re-checks a held seed only when something else asks,
 * and the fetcher warns once when it does.
 *
 * It must invalidate only on a hydrated page: on a fresh one an invalidation restarts the fetches
 * already in flight and doubles them. A page knows it was hydrated from a marker query the server
 * answered, {@link HydrationMarker}: the server role answers `"server"`, the client role
 * `"client"`, and the entry travels in page state. The Command reads the marker without fetching,
 * so a hydrated page reads the server's answer and a fresh one reads none or its own.
 *
 * No `"use client"`: a server render builds it too.
 */
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as Ref from "effect/Ref";
import * as Schema from "effect/Schema";
import { Command, Component, Query, UiSchema } from "effect/ui";
import { QadiDecision } from "./DecisionQuery.ts";

/**
 * The role that answered the marker: where a hydrated page's seeds came from.
 *
 * Its class stays out of the root and its type is exported type-only: the layer `decisionLayer`
 * returns and every gate name it in their requirements, so a consumer's own declarations must be
 * able to name it too (TS2883, AGENTS.md section 9). The marker holds nothing secret, so it may be
 * dehydrated with the page; `staleTime` never expires it, because the Command reads it once at adoption.
 */
export class HydrationMarker extends Query.Service<HydrationMarker>()("qadi/HydrationMarker", {
  args: {},
  success: Schema.Literals(["server", "client"]),
  error: Schema.Never,
  staleTime: "Infinity",
}) {}

/**
 * Re-checks every watched decision on demand, and flags the rest to re-check on their next watch.
 *
 * Its run does nothing: the `invalidates` it lists is the whole command. It is the on-demand path.
 * The primary one is every mutation `Command.Service` that can change a decision, which lists
 * `QadiDecision` in its own `invalidates` (`Query.invalidatesEntry` is the cheap test that it does);
 * `reactivityKeys` are not used, because no `effect/ui` host provides `Reactivity`. `invalidates` is
 * a function of the args, so this one is `() => [QadiDecision]`. Provided by `decisionLayer`.
 */
export class RecheckDecisions extends Command.Service<RecheckDecisions>()("qadi/RecheckDecisions", {
  args: {},
  invalidates: () => [QadiDecision],
}) {}

/** What the startup Command sends once it has decided: it changes nothing in the component. Package-private. */
export const Checked = UiSchema.TaggedEnum({ Checked: {} });

/** The marker query entry every component that issues {@link StartupRecheck} declares, so the server ships the marker. */
export const markerEntry = { query: HydrationMarker, args: () => ({}) };

/**
 * Invalidates `QadiDecision` by query once, if the page was hydrated. Its class stays out of the
 * root; its type is exported type-only, as {@link HydrationMarker}'s is.
 */
export class StartupRecheck extends Command.Service<StartupRecheck>()("qadi/StartupRecheck", {
  args: {},
  success: Checked,
}) {}

/** Whether the marker holds the server's answer: a settled entry that says `"server"`. */
const servedByServer: Effect.Effect<boolean, never, Query.Cache> = Effect.map(
  HydrationMarker.peek({}),
  Match.type<Effect.Success<ReturnType<typeof HydrationMarker.peek>>>().pipe(
    Match.tag("Success", (marker) => marker.value === "server"),
    Match.orElse(() => false),
  ),
);

/**
 * The marker and the startup Command, per role.
 *
 * The server role never invalidates: it renders the seeds, it does not re-check them. The client
 * role decides once per layer build, on the first run, and sets `started` before it invalidates: it
 * invalidates when the marker says the page came from a server, and every later run does nothing.
 */
export const recheckLayer = (
  role: "server" | "client",
  started: Ref.Ref<boolean>,
): Layer.Layer<HydrationMarker | StartupRecheck | RecheckDecisions> =>
  Layer.mergeAll(
    RecheckDecisions.toLayer(() => Effect.void),
    HydrationMarker.toLayer(() => Effect.succeed(role)),
    StartupRecheck.toLayer(() =>
      role === "server"
        ? Effect.succeed(Checked.Checked())
        : Effect.gen(function* () {
            if (!(yield* Ref.getAndSet(started, true)) && (yield* servedByServer)) yield* QadiDecision.invalidate();
            return Checked.Checked();
          }),
    ),
  );

/**
 * Re-checks every hydrated decision once after the page adopts its server render.
 *
 * A page that places a `Can` or a `Cannot` needs none: each gate runs the same re-check. Place it
 * under the root of a page that asks decisions only through `decision` or `decisions` in its own
 * components: `RecheckOnAdoption(h, { props: {} })`. It renders an empty
 * text node and holds no state. Its marker query is shipped with the page, so a page whose state
 * is refused and rendered fresh does not re-check, and a page with no seeds issues no fetch.
 */
export const RecheckOnAdoption = Component.define({
  name: "qadi/RecheckOnAdoption",
  model: Schema.Struct({}),
  message: Checked,
  props: Schema.Struct({}),
  queries: { marker: markerEntry },
}).make({
  init: ($) => $.set({}).run(StartupRecheck.make({})),
  update: { Checked: ($) => $.model },
  view: (h) => h.text(""),
});
