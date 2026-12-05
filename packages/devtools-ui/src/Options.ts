/**
 * What a host hands the island: the dock model's inputs, the two props the dock's screens
 * take untouched, and the shell's own options (ADR-QD-242, BEH-QD-933).
 *
 * Every option is a closed literal union or a value of a stated shape, so a typed caller
 * cannot name an option that can never be right; `validateMountOptions` refuses the same
 * values from untyped code before anything moves.
 */
import type { DockModelInputs } from "@qadi/devtools";

/** Where the dock sits against the page. */
export type DockPlacement = "bottom" | "right";

/** Which colours the dock draws: the host's preference, or a fixed set. */
export type ThemeChoice = "system" | "light" | "dark";

/** A keyboard chord, the key named by its `KeyboardEvent.code`. */
export interface ToggleKey {
  readonly code: string;
  readonly alt?: boolean;
  readonly shift?: boolean;
  readonly ctrl?: boolean;
  readonly meta?: boolean;
}

/** The shell's options: all optional, each defaulting to `DEFAULT_SHELL`. */
export interface ShellOptions {
  readonly placement?: DockPlacement;
  readonly toggleKey?: ToggleKey;
  readonly theme?: ThemeChoice;
  /** A CSP nonce for the `<style>` fallback only. */
  readonly styleNonce?: string;
}

/** The model's inputs, the two host props the dock's screens read, and the shell. */
export interface MountDevtoolsOptions extends DockModelInputs {
  /** Parent names `resolveRoleGraph` dropped. */
  readonly unknownParents?: ReadonlyArray<string> | undefined;
  /** Usually the host's invalidate function. */
  readonly onInvalidate?: (() => void) | undefined;
  readonly shell?: ShellOptions;
}

/** What a mount hands back. */
export interface DevtoolsHandle {
  readonly configure: (options: MountDevtoolsOptions) => void;
  readonly unmount: () => void;
}
