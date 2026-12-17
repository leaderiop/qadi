/**
 * What the two Effect UI tests share: a page whose one element carries a mount, mounted on the real
 * browser host of the test's happy-dom page, and the scope that ends it.
 *
 * `TestHost` never runs a mount's body, so the wrapper is driven here through `BrowserHost`, which does.
 * The mount is the page's one prop, so a test moves a mount's args by giving the page a new mount.
 */
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as Scope from "effect/Scope";
import { Mount } from "effect/ui";
import type { Component } from "effect/ui";
import * as EffectHtml from "effect/ui/html";

/** What a mount must be to sit on the page's one `div`: it needs no service and ends with nothing to report. */
export type DivMount = Mount.Issued<Component.Noop, never, HTMLElement>;

const MountPage = EffectHtml.Html.component({
  name: "MountPage",
  props: Schema.Struct({ mount: Schema.declare((u): u is DivMount => Mount.isMount(u)) }),
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: ($) => $.set({}),
  update: ($) => $.model,
  view: (h) => h.div.onMount(h.props.mount),
});

/** Lets the render flush and the mount's fibers run, which both wait on a microtask or a yield. */
export const settle: Effect.Effect<void> = Effect.gen(function* () {
  for (let i = 0; i < 20; i++) yield* Effect.yieldNow;
});

/** A mounted page: its container, a way to move its mount, and the end of its scope. */
export interface MountedPage {
  readonly container: HTMLElement;
  readonly setMount: (next: DivMount) => Effect.Effect<void>;
  readonly end: Effect.Effect<void>;
}

/**
 * Mounts a page carrying `mount` into a fresh container of the document; `end` closes the page's scope.
 *
 * `extra` is what the page's context holds besides the browser host, for a mount body that reads a service.
 */
export const mountPage = (mount: DivMount, extra: Layer.Layer<never> = Layer.empty): Effect.Effect<MountedPage, never, Scope.Scope> =>
  Effect.gen(function* () {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const scope = yield* Scope.make();
    const root = yield* EffectHtml.BrowserHost.mountEffect(MountPage, { mount }, container).pipe(
      Effect.provide(Layer.merge(EffectHtml.BrowserHost.layer(), extra)),
      Scope.provide(scope),
    );
    yield* settle;
    const end = Effect.andThen(Scope.close(scope, Exit.void), settle).pipe(Effect.ensuring(Effect.sync(() => container.remove())));
    // The test's own scope ends the page too, so a failed assertion leaves no mounted dock behind; ending twice is a no-op.
    yield* Effect.addFinalizer(() => end);
    return {
      container,
      setMount: (next) => Effect.andThen(Effect.sync(() => root.setProps({ mount: next })), settle),
      end,
    };
  });
