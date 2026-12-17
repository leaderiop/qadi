/** The one hook the renderer reads a store with, shared by the shell and the log (ADR-QD-242). */
import { useSyncExternalStore } from "react";
import type { CSSProperties } from "react";
import type { ReadableStore } from "@qadi/devtools";

/** Reads `store` with its own subscription, so a change re-renders only the parts that show it. */
export function useStore<A>(store: ReadableStore<A>): A {
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}

/** A style object that also takes custom properties, which React writes with `setProperty`. */
export type CustomProperties = CSSProperties & { readonly [name: `--${string}`]: string };
