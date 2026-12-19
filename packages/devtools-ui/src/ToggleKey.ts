/**
 * The keyboard toggle: one `keydown` listener on `window`, in the capture phase (ADR-QD-242).
 *
 * Capture means a host handler that stops propagation in the bubble phase cannot swallow it.
 * The chord is matched on `event.code` and the exact modifiers of the `ToggleKey`, never on
 * the typed character, which Alt+Shift+Q changes on macOS. A key pressed while the user types
 * is left alone, found through open shadow roots by the event's first path entry, and
 * `preventDefault` runs only on a match.
 */
import * as Effect from "effect/Effect";
import * as Predicate from "effect/Predicate";
import type * as Scope from "effect/Scope";
import type { ToggleKey } from "./Options.ts";

/** The part of a `KeyboardEvent` a chord is matched on. */
export type ChordEvent = Pick<KeyboardEvent, "code" | "altKey" | "shiftKey" | "ctrlKey" | "metaKey">;

/** True when the event is the chord: the same code and each modifier exactly, an absent one meaning false. */
export const matchesToggleKey = (event: ChordEvent, key: ToggleKey): boolean =>
  event.code === key.code &&
  event.altKey === (key.alt === true) &&
  event.shiftKey === (key.shift === true) &&
  event.ctrlKey === (key.ctrl === true) &&
  event.metaKey === (key.meta === true);

// A closed row per element name: `Object.hasOwn` keeps an inherited name such as `constructor` out.
const EDITABLE_NAMES: Readonly<Record<"input" | "textarea" | "select", true>> = {
  input: true,
  textarea: true,
  select: true,
};

/** True for an `input`, `textarea`, `select` or an element the user can edit as text. */
export const isEditableTarget = (target: EventTarget | undefined): boolean =>
  Predicate.hasProperty(target, "localName") &&
  ((Predicate.isString(target.localName) && Object.hasOwn(EDITABLE_NAMES, target.localName)) ||
    (Predicate.hasProperty(target, "isContentEditable") && target.isContentEditable === true));

// Capture: the listener runs before any host handler can stop the event.
const CAPTURE: AddEventListenerOptions = { capture: true };

/**
 * Calls `onToggle` for each keydown that is `key`, from anywhere on the page but an editable
 * field, for as long as the scope stays open.
 */
export const toggleListener = (onToggle: () => void, key: ToggleKey): Effect.Effect<void, never, Scope.Scope> =>
  Effect.acquireRelease(
    Effect.sync(() => {
      const listener = (event: KeyboardEvent): void => {
        if (isEditableTarget(event.composedPath()[0]) || !matchesToggleKey(event, key)) return;
        event.preventDefault();
        onToggle();
      };
      window.addEventListener("keydown", listener, CAPTURE);
      return listener;
    }),
    (listener) => Effect.sync(() => window.removeEventListener("keydown", listener, CAPTURE)),
  ).pipe(Effect.asVoid);
