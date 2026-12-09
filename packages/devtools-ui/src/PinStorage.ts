/**
 * Where the dock's pins live in the page: the mount's `PinStorage`, over `localStorage` or `sessionStorage`.
 *
 * The mount chooses the backend, never a variable: the eager mount keeps pins per origin (`Browser`), the
 * on-demand mount, the production-style one, for the tab only (`Tab`) (ADR-QD-247, ADR-QD-242's amendment).
 * The stored text is read once, at the mount, and only through `@qadi/devtools`' `decodeStoredPins`, so a
 * forged or newer value arrives as `Unreadable` and is never trusted. Every storage access runs in
 * `Effect.try`, so a blocked, absent or full store reads as `Unavailable` and the pins stay held in the
 * mount.
 *
 * A value that decoded to `Unreadable` is never written over: it stays byte-identical in the page until the
 * viewer clears it (INV-QD-490), so a later dock's newer value survives this one. The island's other key is
 * the preferences key (`Preferences.ts`).
 */
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import { decodeStoredPins, encodeStoredPins, PinStorageRead } from "@qadi/devtools";
import type { Pin, PinStorage, PinStorageMode } from "@qadi/devtools";

/** The pins key the island owns in a page's storage. */
export const PINS_KEY = "qadi:devtools-ui:pins";

const detailOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** Runs one storage access, whatever it throws read as the failure's text. */
const attempt = <A>(run: () => A): Result.Result<A, string> =>
  Effect.runSync(Effect.result(Effect.try({ try: run, catch: detailOf })));

const unavailable = (detail: string): PinStorageRead => PinStorageRead.Unavailable({ detail });

/**
 * The mount's pin storage for `mode`, its page value read once.
 *
 * `read` answers the state the store is in now: what the page held, or `Stored` of the list once one is
 * written. `write` goes to the page only while that state is `Empty` or `Stored`; a refused or unavailable
 * store holds the list in the mount instead, and a write the page rejects (a full store) turns the state
 * `Unavailable` with the list kept. `clear` is the one call that removes the key.
 */
export const makePinStorage = (mode: PinStorageMode): Effect.Effect<PinStorage> =>
  Effect.sync(() => {
    const reached = attempt((): Storage | undefined =>
      mode === "Browser" ? globalThis.localStorage : globalThis.sessionStorage,
    );
    const backend = Result.getOrUndefined(reached);
    let kept: ReadonlyArray<Pin> = [];
    let state: PinStorageRead = Result.match(reached, {
      onFailure: unavailable,
      onSuccess: () => unavailable("the page's storage is absent"),
    });
    if (backend !== undefined) {
      state = Result.match(attempt(() => backend.getItem(PINS_KEY)), {
        onFailure: unavailable,
        onSuccess: decodeStoredPins,
      });
      if (state._tag === "Stored") kept = state.pins;
    }

    return {
      mode,
      read: () => state,
      write: (pins) => {
        kept = pins;
        if (backend === undefined || (state._tag !== "Empty" && state._tag !== "Stored")) return state;
        state = Result.match(attempt(() => backend.setItem(PINS_KEY, encodeStoredPins(pins))), {
          onFailure: unavailable,
          onSuccess: () => PinStorageRead.Stored({ pins }),
        });
        return state;
      },
      hold: (pins) => {
        kept = pins;
      },
      held: () => kept,
      clear: () => {
        kept = [];
        if (backend === undefined) return state;
        state = Result.match(attempt(() => backend.removeItem(PINS_KEY)), {
          onFailure: unavailable,
          onSuccess: () => PinStorageRead.Empty(),
        });
        return state;
      },
    };
  });
