/**
 * The shell as pure state: open or collapsed, where the dock sits, how large it is, and the
 * keys that move its separator (ADR-QD-242, DVISL-02).
 *
 * Nothing here imports React or Effect UI, so the renderer only projects what these functions
 * decide and a mutation run can check them without a DOM. A mount always starts `Collapsed`:
 * preferences restore placement, size and theme, never the open state. A resize outside
 * `MIN_SIZE` to 90% of the viewport's axis is refused at the command, never clamped, and the
 * separator's key step stops at the bound instead, so the handle and the command agree.
 */
import * as Data from "effect/Data";
import * as Match from "effect/Match";
import { makeExternalStore } from "@qadi/devtools";
import type { ReadableStore } from "@qadi/devtools";
import { DEFAULT_SHELL } from "../Options.ts";
import type { DockPlacement, ShellOptions, ThemeChoice, ToggleKey } from "../Options.ts";
import type { Preferences } from "../Preferences.ts";
import { LENS_PAUSED } from "./PageSession.ts";

/** The shell's open state: starts `Collapsed`, and an `Open` shell knows where it sits and how large it is. */
export type ShellState = Data.TaggedEnum<{
  Collapsed: {};
  Open: { readonly placement: DockPlacement; readonly size: number };
}>;

/** Constructors and guards for {@link ShellState}. */
export const ShellState = Data.taggedEnum<ShellState>();

/** The one collapsed value, so collapsing a collapsed shell is no change to a store. */
export const COLLAPSED: ShellState = Object.freeze(ShellState.Collapsed());

/** The dock's size along its axis when nothing was stored: its height at the bottom, its width at the right. */
export const DEFAULT_SIZE: Readonly<Record<DockPlacement, number>> = Object.freeze({ bottom: 320, right: 420 });

/** The viewport the bounds are read against. */
export interface Viewport {
  readonly width: number;
  readonly height: number;
}

/** The sizes a dock may have along its axis, both ends included. */
export interface SizeBounds {
  readonly min: number;
  readonly max: number;
}

/** The smallest dock, in px. */
export const MIN_SIZE = 120;

// The axis a placement is sized along; a closed row per placement, so a new one is a compile error.
const AXIS: Readonly<Record<DockPlacement, keyof Viewport>> = { bottom: "height", right: "width" };

/**
 * The sizes a dock placed `placement` may have in `viewport`: 120 px up to 90% of that axis.
 *
 * shortcut: a viewport under 134 px on the axis has no size that fits both ends, so the maximum
 * is raised to the minimum there and the dock may exceed 90%; revisit if a host mounts in such a frame.
 */
export const sizeBounds = (placement: DockPlacement, viewport: Viewport): SizeBounds => ({
  min: MIN_SIZE,
  // Integer arithmetic: `0.9 * 1000` and the like are not exact in floating point.
  max: Math.max(MIN_SIZE, Math.floor((viewport[AXIS[placement]] * 9) / 10)),
});

/** `size` moved to the nearest end of `bounds` when it lies outside them. */
export const clampSize = (size: number, { min, max }: SizeBounds): number => Math.min(max, Math.max(min, size));

/** What a toggle restores: the placement and size the dock opens with. */
export interface Restored {
  readonly placement: DockPlacement;
  readonly size: number;
}

/** Opens a collapsed shell with the restored placement and size, and collapses an open one. */
export const toggleShell = (state: ShellState, restored: Restored): ShellState =>
  Match.value(state).pipe(
    Match.tagsExhaustive({
      Collapsed: () => ShellState.Open({ placement: restored.placement, size: restored.size }),
      Open: () => COLLAPSED,
    }),
  );

/** Moves an open dock to `placement` at that placement's default size; a collapsed shell stays collapsed. */
export const placeShell = (state: ShellState, placement: DockPlacement): ShellState =>
  Match.value(state).pipe(
    Match.tagsExhaustive({
      Collapsed: () => state,
      Open: () => ShellState.Open({ placement, size: DEFAULT_SIZE[placement] }),
    }),
  );

/** The answer to a resize: the new state, or the bounds the size missed. */
export type ResizeOutcome = Data.TaggedEnum<{
  Resized: { readonly state: ShellState };
  OutOfBounds: { readonly min: number; readonly max: number };
}>;

/** Constructors and guards for {@link ResizeOutcome}. */
export const ResizeOutcome = Data.taggedEnum<ResizeOutcome>();

const resizeOpen = (placement: DockPlacement, size: number, viewport: Viewport): ResizeOutcome => {
  const bounds = sizeBounds(placement, viewport);
  // `NaN` fails both comparisons, so a size that is not a number is refused too.
  return size >= bounds.min && size <= bounds.max
    ? ResizeOutcome.Resized({ state: ShellState.Open({ placement, size }) })
    : ResizeOutcome.OutOfBounds(bounds);
};

/**
 * Sets an open dock's size, or refuses it and leaves the state as it was.
 *
 * A collapsed shell has no size to change, so it answers `Resized` with itself.
 */
export const resizeShell = (state: ShellState, size: number, viewport: Viewport): ResizeOutcome =>
  Match.value(state).pipe(
    Match.tagsExhaustive({
      Collapsed: () => ResizeOutcome.Resized({ state }),
      Open: ({ placement }) => resizeOpen(placement, size, viewport),
    }),
  );

const STEP = 16;
const SHIFT_FACTOR = 4;

// The arrow that moves the dock's inner edge toward the page grows it; closed rows per placement.
const GROWS: Readonly<Record<DockPlacement, string>> = { bottom: "ArrowUp", right: "ArrowLeft" };
const SHRINKS: Readonly<Record<DockPlacement, string>> = { bottom: "ArrowDown", right: "ArrowRight" };

/**
 * The size a key on the separator asks for, stopped at the bounds, or `undefined` for a key it
 * does not handle.
 *
 * The arrow toward the page grows the dock and the opposite one shrinks it (up and down at the
 * bottom, left and right at the right); the cross-axis arrows answer `undefined`. Shift
 * multiplies the 16 px step by four, Home is the minimum and End the maximum.
 */
export const separatorStep = (
  key: string,
  shiftKey: boolean,
  current: number,
  bounds: SizeBounds,
  placement: DockPlacement,
): number | undefined => {
  const step = shiftKey ? STEP * SHIFT_FACTOR : STEP;
  if (key === "Home") return bounds.min;
  if (key === "End") return bounds.max;
  if (key === GROWS[placement]) return clampSize(current + step, bounds);
  if (key === SHRINKS[placement]) return clampSize(current - step, bounds);
  return undefined;
};

/** What the toolbar's placement control says and does: the placement it moves to, its accessible name and its visible text. */
export interface PlacementControl {
  readonly next: DockPlacement;
  readonly name: string;
  readonly text: string;
}

// The control names the action, not the state, so a dock at the bottom offers the right; a closed row per placement.
const PLACEMENT_CONTROLS: Readonly<Record<DockPlacement, PlacementControl>> = Object.freeze({
  bottom: Object.freeze({ next: "right", name: "Dock to the right", text: "⇨ Right" }),
  right: Object.freeze({ next: "bottom", name: "Dock to the bottom", text: "⇩ Bottom" }),
});

/** The placement control of a dock placed at `placement`. */
export const placementControl = (placement: DockPlacement): PlacementControl => PLACEMENT_CONTROLS[placement];

/** Where the pointer is, in viewport coordinates. */
export interface PointerAt {
  readonly x: number;
  readonly y: number;
}

// How far the pointer is from the edge the dock sits against; a closed row per placement.
const FROM_EDGE: Readonly<Record<DockPlacement, (pointer: PointerAt, viewport: Viewport) => number>> = {
  bottom: (pointer, viewport) => viewport.height - pointer.y,
  right: (pointer, viewport) => viewport.width - pointer.x,
};

/**
 * The size a drag of the separator asks for: the distance from the pointer to the viewport edge
 * the dock sits against, stopped at the bounds, so the handle never leaves them.
 */
export const dragSize = (placement: DockPlacement, pointer: PointerAt, viewport: Viewport): number =>
  clampSize(FROM_EDGE[placement](pointer, viewport), sizeBounds(placement, viewport));

/** What the toolbar's `Lens` button does when pressed. */
export type LensAction = "Toggle" | "ClosePopover" | "None";

/** What the `Lens` button says and does. */
export interface LensControl {
  /** On while picking and while a pick's popover is open; the button then leaves the lens, as Escape does. */
  readonly pressed: boolean;
  /** The lens needs a registry to point at; a registry that is empty or threw still lets the reader turn it on. */
  readonly disabled: boolean;
  readonly title: string | undefined;
  readonly action: LensAction;
}

/**
 * The `Lens` button for a dock whose registry was (`handed`) or was not handed, with the lens picking or a popover open.
 *
 * A paused page disables it with its reason: the painted copy has no gate to outline, so a lens pointed at it would
 * act on a copy (T-124-45). The reason of an unhanded registry stays first, being the older fact.
 */
export const lensControl = (handed: boolean, picking: boolean, popoverOpen: boolean, paused = false): LensControl => ({
  pressed: picking || popoverOpen,
  disabled: !handed || paused,
  title: handed ? (paused ? LENS_PAUSED : undefined) : "No gate registry was handed to the dock, so there is nothing to pick.",
  action: !handed || paused ? "None" : popoverOpen ? "ClosePopover" : "Toggle",
});

/** What leaves the lens when the page pauses under it: stop picking, else close the open popover, else nothing. */
export const lensLeaves = (paused: boolean, picking: boolean, popoverOpen: boolean): LensAction =>
  !paused ? "None" : picking ? "Toggle" : popoverOpen ? "ClosePopover" : "None";

const NEXT_THEME: Readonly<Record<ThemeChoice, ThemeChoice>> = { system: "light", light: "dark", dark: "system" };

/** The theme the toolbar's theme control moves to: system, light, dark, and round again. */
export const nextTheme = (theme: ThemeChoice): ThemeChoice => NEXT_THEME[theme];

const MAC_MODIFIERS = [
  ["ctrl", "⌃"],
  ["alt", "⌥"],
  ["shift", "⇧"],
  ["meta", "⌘"],
] as const;

const OTHER_MODIFIERS = [
  ["ctrl", "Ctrl"],
  ["alt", "Alt"],
  ["shift", "Shift"],
  ["meta", "Meta"],
] as const;

/** `KeyQ` reads `Q` and `Digit1` reads `1`; any other code (`ArrowLeft`, `F12`) reads as it is. */
const keyLabel = (code: string): string => /^(?:Key|Digit)(.+)$/.exec(code)?.[1] ?? code;

/** The chord as the pill and the toolbar tooltip show it: `⌥⇧Q` on macOS, `Alt+Shift+Q` elsewhere. */
export const toggleHint = (key: ToggleKey, isMac: boolean): string => {
  const table = isMac ? MAC_MODIFIERS : OTHER_MODIFIERS;
  const held = table.flatMap(([flag, label]) => (key[flag] === true ? [label] : []));
  return isMac ? [...held, keyLabel(key.code)].join("") : [...held, keyLabel(key.code)].join("+");
};

/** What the renderer reads and commands: the shell and theme cells, and the five commands over them. */
export interface ShellSessions {
  readonly state: ReadableStore<ShellState>;
  readonly theme: ReadableStore<ThemeChoice>;
  /** Opens a collapsed shell with the remembered placement and size, and collapses an open one. */
  readonly toggle: () => void;
  readonly place: (placement: DockPlacement) => void;
  /** Refuses a size outside the bounds (the state is unchanged), never clamps it. */
  readonly resize: (size: number) => ResizeOutcome;
  readonly cycleTheme: () => void;
  readonly collapse: () => void;
  /**
   * Takes a host's changed `theme` and `placement`: each is applied when it differs from what the host last
   * named, and never stored, since a stored preference is the user's own choice. `toggleKey` and `styleNonce`
   * are read once at mount.
   */
  readonly configure: (shell: ShellOptions | undefined) => void;
}

/** What `makeShellSessions` reads and writes outside itself. */
export interface ShellSessionsInput {
  /** What the page's storage held at mount; it wins over the host's options, being the user's own choice. */
  readonly stored: Preferences | undefined;
  readonly shell: ShellOptions | undefined;
  readonly viewport: () => Viewport;
  /** Called with the three preferences after a place, a resize or a theme change. */
  readonly persist: (preferences: Preferences) => void;
}

/**
 * The shell and theme cells and their commands, starting `Collapsed`.
 *
 * Placement, size and theme come from storage, then the host's options, then the defaults. The
 * remembered placement and size are what the next open uses; a stored size is clamped into the
 * bounds on open, because a size stored on a larger screen is untrusted input here, and a
 * clamp of a restored value is not the refusal of a resize command.
 */
export const makeShellSessions = ({ stored, shell, viewport, persist }: ShellSessionsInput): ShellSessions => {
  const placement = stored?.placement ?? shell?.placement ?? DEFAULT_SHELL.placement;
  let remembered: Restored = { placement, size: stored?.size ?? DEFAULT_SIZE[placement] };
  const state = makeExternalStore<ShellState>(COLLAPSED);
  const theme = makeExternalStore<ThemeChoice>(stored?.theme ?? shell?.theme ?? DEFAULT_SHELL.theme);
  // What the host last named; a configure moves a cell only for a name that changed.
  let named: { theme: ThemeChoice | undefined; placement: DockPlacement | undefined } = {
    theme: shell?.theme,
    placement: shell?.placement,
  };
  const save = (): void => persist({ ...remembered, theme: theme.getSnapshot() });

  return {
    state,
    theme,
    toggle: () =>
      state.set(
        toggleShell(state.getSnapshot(), {
          placement: remembered.placement,
          size: clampSize(remembered.size, sizeBounds(remembered.placement, viewport())),
        }),
      ),
    place: (next) => {
      remembered = { placement: next, size: DEFAULT_SIZE[next] };
      state.set(placeShell(state.getSnapshot(), next));
      save();
    },
    resize: (size) => {
      const outcome = resizeShell(state.getSnapshot(), size, viewport());
      if (ResizeOutcome.$is("Resized")(outcome) && ShellState.$is("Open")(outcome.state)) {
        remembered = { placement: outcome.state.placement, size: outcome.state.size };
        state.set(outcome.state);
        save();
      }
      return outcome;
    },
    cycleTheme: () => {
      theme.set(nextTheme(theme.getSnapshot()));
      save();
    },
    collapse: () => state.set(COLLAPSED),
    configure: (next) => {
      if (next?.theme !== undefined && next.theme !== named.theme) theme.set(next.theme);
      if (next?.placement !== undefined && next.placement !== named.placement) {
        remembered = { placement: next.placement, size: DEFAULT_SIZE[next.placement] };
        state.set(placeShell(state.getSnapshot(), next.placement));
      }
      named = { theme: next?.theme ?? named.theme, placement: next?.placement ?? named.placement };
    },
  };
};
