/**
 * Keeping a host element's `data-theme` as the theme cell says, for the dock's host and the
 * lens overlay's host alike.
 *
 * `system` leaves the attribute absent, so the page's colour scheme decides (ADR-QD-242).
 */
import * as Effect from "effect/Effect";
import type * as Scope from "effect/Scope";
import type { ReadableStore } from "@qadi/devtools";
import type { ThemeChoice } from "../Options.ts";

/** Applies the cell's choice to `host` now and on every change, until the scope closes. */
export const bindTheme = (
  host: Element,
  theme: ReadableStore<ThemeChoice>,
): Effect.Effect<void, never, Scope.Scope> =>
  Effect.acquireRelease(
    Effect.sync(() => {
      const apply = (): void => {
        const choice = theme.getSnapshot();
        if (choice === "system") host.removeAttribute("data-theme");
        else host.setAttribute("data-theme", choice);
      };
      apply();
      return theme.subscribe(apply);
    }),
    (unsubscribe) => Effect.sync(unsubscribe),
  ).pipe(Effect.asVoid);
