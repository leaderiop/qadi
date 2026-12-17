/**
 * What the island remembers between page loads: placement, size and theme, in the
 * per-origin `localStorage` preferences key, one of the island's two keys (ADR-QD-242,
 * amended by ADR-QD-247; the other holds the pins, `PinStorage.ts`).
 *
 * Any script on the origin can write that key, so the stored text is untrusted input and is
 * decoded only through `@qadi/core`'s `untrustedDecoder`: a depth bound, a strict key set,
 * closed literals and a finite size. Any refusal reads as nothing stored. Every storage
 * access runs in `Effect.try`, so a blocked or throwing storage leaves the defaults and the
 * dock still mounts. The open state, a subject, a record and a token are never written.
 */
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { untrustedDecoder } from "@qadi/core";
import type { DockPlacement, ThemeChoice } from "./Options.ts";

/** The preferences key, one of the island's two keys in a page's storage; the other is the pins key (`PinStorage.ts`). */
export const PREFERENCES_KEY = "qadi:devtools-ui:preferences";

/** What is restored: where the dock sits, how large it is along that axis, and its colours. */
export interface Preferences {
  readonly placement: DockPlacement;
  readonly size: number;
  readonly theme: ThemeChoice;
}

/** The part of `Storage` the island reads and writes. */
export type StorageLike = Pick<Storage, "getItem" | "setItem">;

const Stored = Schema.Struct({
  v: Schema.Literal(1),
  placement: Schema.Literals(["bottom", "right"]),
  size: Schema.Finite,
  theme: Schema.Literals(["system", "light", "dark"]),
});

const decoder = untrustedDecoder(Stored, { unknownKeys: "refuse" });

/** The page's `localStorage`, or `undefined` where it is absent or the browser refuses access. */
export const pageStorage: Effect.Effect<StorageLike | undefined> = Effect.try(() => globalThis.localStorage).pipe(
  Effect.orElseSucceed(() => undefined),
);

/**
 * The stored preferences, or `undefined` when nothing usable is stored: no storage, a throwing
 * read, text that is not JSON or nests too deep, another version, an unknown key, an unknown
 * placement or theme, or a size that is not a finite number.
 */
export const readPreferences = (storage: StorageLike | undefined): Effect.Effect<Preferences | undefined> =>
  storage === undefined
    ? Effect.succeed(undefined)
    : Effect.try(() => storage.getItem(PREFERENCES_KEY)).pipe(
        Effect.map((text) =>
          text === null
            ? undefined
            : Result.getOrUndefined(
                Result.map(decoder.decodeText(text), ({ placement, size, theme }): Preferences => ({
                  placement,
                  size,
                  theme,
                })),
              ),
        ),
        Effect.orElseSucceed(() => undefined),
      );

/** Stores `placement`, `size` and `theme` and nothing else; a failing storage is ignored. */
export const writePreferences = (
  storage: StorageLike | undefined,
  { placement, size, theme }: Preferences,
): Effect.Effect<void> =>
  storage === undefined
    ? Effect.void
    : Effect.try(() => storage.setItem(PREFERENCES_KEY, JSON.stringify({ v: 1, placement, size, theme }))).pipe(
        Effect.ignore,
      );
