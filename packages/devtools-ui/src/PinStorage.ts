/**
 * Where the dock's pins live in the page: the mount's `PinStorage`, over `localStorage` or `sessionStorage`.
 *
 * The mount chooses the backend, never a variable: the eager mount keeps pins per origin (`Browser`), the
 * on-demand mount, the production-style one, for the tab only (`Tab`) (ADR-QD-247, ADR-QD-242's amendment).
 * The stored text is read at the mount and again when the page says another tab changed it (the `storage`
 * event, followed inside the mount's scope), and only through `@qadi/devtools`' `decodeStoredPins`, so a
 * forged or newer value arrives as `Unreadable` and is never trusted. Every storage access runs in
 * `Effect.try`, so a blocked, absent or full store reads as `Unavailable` and the pins stay held in the
 * mount.
 *
 * **Two tabs of one origin converge**: under `Browser` the backend is shared, so a write in one tab fires the
 * event in the others. The store re-reads the key, tells the model (`changed`), and the model adopts the list
 * instead of writing its own over it; the tab that wrote hears nothing. A write made before that event arrives
 * can still lose to the other tab's (the event is asynchronous), which is the window left (WR-A-06).
 *
 * A value that decoded to `Unreadable` is never written over: it stays byte-identical in the page until the
 * viewer clears it (INV-QD-490), so a later dock's newer value survives this one. The island's other key is
 * the preferences key (`Preferences.ts`).
 */
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import type * as Scope from "effect/Scope";
import { decodeStoredPins, encodeStoredPins, PinStorageRead } from "@qadi/devtools";
import type { Pin, PinStorage, PinStorageMode } from "@qadi/devtools";

/** The pins key the island owns in a page's storage. */
export const PINS_KEY = "qadi:devtools-ui:pins";

const detailOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** Runs one storage access, whatever it throws read as the failure's text. */
const attempt = <A>(run: () => A): Result.Result<A, string> =>
  Effect.runSync(Effect.result(Effect.try({ try: run, catch: detailOf })));

const unavailable = (detail: string): PinStorageRead => PinStorageRead.Unavailable({ detail });

/** The mount's pin storage, and the one effect that follows the page's `storage` event for it while a scope is open. */
export interface IslandPinStorage extends PinStorage {
  /** Listens for another tab's change to the key until the scope closes; each change is re-read and told to `changed`. */
  readonly follow: Effect.Effect<void, never, Scope.Scope>;
}

/**
 * The mount's pin storage for `mode`, its page value read at the mount and after each change another tab makes.
 *
 * `read` answers the state the store is in now: what the page held, or `Stored` of the list once one is
 * written. `write` goes to the page only while that state is `Empty` or `Stored`; a refused or unavailable
 * store holds the list in the mount instead, and a write the page rejects (a full store) turns the state
 * `Unavailable` with the list kept. `clear` is the one call that removes the key.
 */
export const makePinStorage = (mode: PinStorageMode): Effect.Effect<IslandPinStorage> =>
  Effect.sync(() => {
    const reached = attempt((): Storage | undefined =>
      mode === "Browser" ? globalThis.localStorage : globalThis.sessionStorage,
    );
    const backend = Result.getOrUndefined(reached);
    let kept: ReadonlyArray<Pin> = [];
    // The text the page held the last time this store read or wrote it: an event that finds the same text is its own.
    let seen: string | null = null;
    const listeners = new Set<() => void>();
    let state: PinStorageRead = Result.match(reached, {
      onFailure: unavailable,
      onSuccess: () => unavailable("the page's storage is absent"),
    });
    const take = (read: Result.Result<string | null, string>): void => {
      state = Result.match(read, { onFailure: unavailable, onSuccess: decodeStoredPins });
      if (Result.isSuccess(read)) seen = read.success;
      if (state._tag === "Stored") kept = state.pins;
      else if (state._tag === "Empty") kept = [];
    };
    if (backend !== undefined) take(attempt(() => backend.getItem(PINS_KEY)));

    /** Another tab changed the key: read it again, and say so only when the text is not what this store last saw. */
    const refresh = (): void => {
      if (backend === undefined) return;
      const read = attempt(() => backend.getItem(PINS_KEY));
      if (Result.isSuccess(read) && read.success === seen) return;
      take(read);
      [...listeners].forEach((listener) => listener());
    };

    return {
      mode,
      read: () => state,
      changed: (listener) => {
        listeners.add(listener);
        return () => void listeners.delete(listener);
      },
      follow: Effect.acquireRelease(
        Effect.sync(() => {
          const onStorage = (event: StorageEvent): void => {
            // `key` is null when the other tab cleared the whole area.
            if (event.storageArea !== backend || (event.key !== null && event.key !== PINS_KEY)) return;
            refresh();
          };
          globalThis.addEventListener("storage", onStorage);
          return onStorage;
        }),
        (onStorage) => Effect.sync(() => globalThis.removeEventListener("storage", onStorage)),
      ).pipe(Effect.asVoid),
      write: (pins) => {
        kept = pins;
        if (backend === undefined || (state._tag !== "Empty" && state._tag !== "Stored")) return state;
        state = Result.match(
          attempt(() => {
            const text = encodeStoredPins(pins);
            backend.setItem(PINS_KEY, text);
            return text;
          }),
          {
            onFailure: unavailable,
            onSuccess: (text) => {
              seen = text;
              return PinStorageRead.Stored({ pins });
            },
          },
        );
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
          onSuccess: () => {
            seen = null;
            return PinStorageRead.Empty();
          },
        });
        return state;
      },
    };
  });
