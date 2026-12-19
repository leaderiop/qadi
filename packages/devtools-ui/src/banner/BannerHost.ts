/**
 * The sandbox banner's host: one element on `<body>` in its own shadow root, on the top layer.
 *
 * The banner says the page is decided by devtools, so it must never be subject to the sandbox, to a fault or to the host
 * page's styles (ADR-QD-248, BEH-QD-1038, T-126-19). Like the lens overlay's host it is a second island host outside the dock's
 * root, with its own open root, the island's adopted stylesheet and the dock's `data-theme`. Where the platform has the
 * Popover API the host is shown with `popover="manual"` and `showPopover()`, which puts it in the top layer above any `z-index`
 * the page uses; elsewhere its class adds the maximum `z-index`. The host is the banner's box: the geometry and the
 * `!important` declarations that no host rule can undo are the `:host` rule's (`Stylesheet.ts`), and nothing here writes a
 * `style` attribute or `cssText` (INV-QD-477).
 *
 * It owns the element, the popover calls, one `ResizeObserver` and one `toggle` listener. The observer writes the banner's block
 * size as `--qd-banner-block` on the dock's host and the lens overlay's host, so both yield the top edge, and removes it with the
 * banner. The listener re-shows the banner when another element enters the top layer, so a host modal does not cover it. The
 * banner's content is the renderer's: `draw` is handed the root and answers how to take its drawing down.
 *
 * Imported only by the live sandbox module, so a production build holds no banner host (INV-QD-501).
 */
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Predicate from "effect/Predicate";
import * as Scope from "effect/Scope";
import type { ReadableStore } from "@qadi/devtools";
import { BANNER_BLOCK_PROPERTY } from "../lens/Geometry.ts";
import type { ThemeChoice } from "../Options.ts";
import { adoptIslandStyles } from "../styles/Stylesheet.ts";
import { bindTheme } from "../styles/Theme.ts";

/** What `openBanner` needs: the page, how the banner looks, who yields to it and how its content is drawn. */
export interface BannerInput {
  readonly document: Document;
  readonly nonce: string | undefined;
  readonly theme: ReadableStore<ThemeChoice>;
  /** The dock's host, which always yields to the banner. */
  readonly dockHost: HTMLElement;
  /** The lens overlay's host while one exists, which yields too. */
  readonly lensHost: ReadableStore<HTMLElement | undefined>;
  /** Draws the banner's content into `root` and answers the function that takes it down. */
  readonly draw: (root: ShadowRoot) => () => void;
}

/** An open banner. */
export interface Banner {
  readonly host: HTMLElement;
  readonly root: ShadowRoot;
  /** Measures the banner again and writes its block size; the observer does the same on a change of size. */
  readonly update: () => void;
  /** Takes the banner down: its content, its listeners, its property on both hosts and its host. */
  readonly close: () => void;
}

/** Opens the banner on `input.document`'s `body`, and answers how to update and close it. */
export const openBanner = (input: BannerInput): Banner => {
  const { document, dockHost, lensHost } = input;
  const scope = Scope.makeUnsafe();
  const touched = new Set<HTMLElement>();
  let block = 0;
  const hosts = (): ReadonlyArray<HTMLElement> => {
    const lens = lensHost.getSnapshot();
    return lens === undefined ? [dockHost] : [dockHost, lens];
  };
  const write = (size: number): void => {
    block = size;
    for (const target of hosts()) {
      target.style.setProperty(BANNER_BLOCK_PROPERTY, `${String(size)}px`);
      touched.add(target);
    }
  };

  return Effect.runSync(
    Effect.gen(function* () {
      const host = yield* Effect.acquireRelease(
        Effect.sync(() => {
          const created = document.createElement("div");
          created.className = "qd-banner-host";
          document.body.appendChild(created);
          return created;
        }),
        (created) => Effect.sync(() => created.remove()),
      );
      const root = host.attachShadow({ mode: "open" });
      yield* adoptIslandStyles(root, input.nonce);
      yield* bindTheme(host, input.theme);
      yield* Effect.acquireRelease(
        Effect.sync(() => input.draw(root)),
        (release) => Effect.sync(release),
      );

      // Read through a function so the DOM lib's claim that every element has the method does not narrow the other branch away.
      const hasPopover = ((element: Element): boolean => "showPopover" in element)(host);
      if (hasPopover) {
        host.popover = "manual";
        host.showPopover();
      } else host.classList.add("qd-banner-host--fallback");

      const update = (): void => write(host.getBoundingClientRect().height);
      yield* Effect.acquireRelease(
        Effect.sync(() => {
          // The observer's own reading is the border box, the one the banner covers the page with.
          const observer =
            typeof ResizeObserver === "undefined"
              ? undefined
              : new ResizeObserver((entries) => {
                  const entry = entries.at(-1);
                  if (entry !== undefined) write(entry.borderBoxSize[0]?.blockSize ?? entry.contentRect.height);
                });
          observer?.observe(host, { box: "border-box" });
          return observer;
        }),
        (observer) => Effect.sync(() => observer?.disconnect()),
      );
      yield* Effect.acquireRelease(
        Effect.sync(() => {
          // Another element entering the top layer would sit above the banner: hide and show it again, so it is last.
          const onToggle = (event: Event): void => {
            if (!hasPopover || event.target === host) return;
            if (Predicate.hasProperty(event, "newState") && event.newState === "closed") return;
            Effect.runSync(
              Effect.ignore(
                Effect.try(() => {
                  host.hidePopover();
                  host.showPopover();
                }),
              ),
            );
          };
          document.addEventListener("toggle", onToggle, true);
          return onToggle;
        }),
        (onToggle) => Effect.sync(() => document.removeEventListener("toggle", onToggle, true)),
      );
      // The lens overlay may open after the banner: its host takes the property as it appears.
      yield* Effect.acquireRelease(
        Effect.sync(() => lensHost.subscribe(() => write(block))),
        (stop) => Effect.sync(stop),
      );
      yield* Effect.addFinalizer(() =>
        Effect.sync(() => {
          for (const target of touched) target.style.removeProperty(BANNER_BLOCK_PROPERTY);
          touched.clear();
        }),
      );
      update();
      return {
        host,
        root,
        update,
        close: () => Effect.runSync(Scope.close(scope, Exit.void)),
      };
    }).pipe(Scope.provide(scope)),
  );
};
