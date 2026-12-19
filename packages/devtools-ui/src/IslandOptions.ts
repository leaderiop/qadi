/**
 * What `mountIsland` takes, in a module of its own so the mount record and the on-demand mount can name it without
 * importing the mount (ADR-QD-246).
 *
 * Package-private: out of the barrel, and `Mount.ts` re-exports it for the island's own callers.
 */
import type { DockModelInputs } from "@qadi/devtools";
import type { PagePause } from "./PagePause.ts";
import type { SandboxSeam } from "./sandbox/Sandbox.ts";
import type { MountDevtoolsOptions } from "./Options.ts";

/**
 * What `mountIsland` takes: the public options plus the two inputs only the preset and the tests fill.
 *
 * Package-private (ADR-QD-245): `reading` is what the preset's poll hands the model, and `unknownParents` is
 * what the mount resolves from the catalogue, so neither is a host's option. A `MountDevtoolsOptions` is an
 * `IslandOptions`, so `mountDevtools` narrows nothing.
 */
export interface IslandOptions extends MountDevtoolsOptions {
  /** A reading taken elsewhere; takes the place of what `diagnostics` samples, field by field. */
  readonly reading?: DockModelInputs["reading"];
  /** Parent names the Roles tab says were dropped; when given, the mount does not resolve the catalogue's roles. */
  readonly unknownParents?: ReadonlyArray<string> | undefined;
  /**
   * The page's pause, read once from a mount's first options and never changed by a `configure` (ADR-QD-246).
   *
   * Only the Effect UI wrapper fills it, through `mountDevtoolsWith`, so it is no host option and no model input.
   */
  readonly page?: PagePause | undefined;
  /**
   * The Commands the page has run, as its recorder holds them: the dock model's `commands` input (ADR-QD-249, BEH-QD-1075).
   *
   * Read once from a mount's first options and never changed by a `configure`, like `page`: only the Effect UI wrapper fills
   * it, through `mountDevtoolsWith`, from the recorder it reads. It is no host option, so a React host and a plain page hold
   * no index and their dock has no `cause` column.
   */
  readonly commands?: DockModelInputs["commands"];
  /**
   * The binding's sandbox seam, read once from a mount's first options and never changed by a `configure` (ADR-QD-248).
   *
   * Only a binding's wrapper fills it, through `mountDevtoolsWith`, and only under `development` does anything act on it.
   * It is no host option and no model input, and `MountDevtoolsOptions` has no such member (T-126-95).
   */
  readonly sandboxSeam?: SandboxSeam | undefined;
}
