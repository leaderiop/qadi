/**
 * The sandbox entry of the island (ADR-QD-248, BEH-QD-1033, INV-QD-501).
 *
 * `sandboxController` is resolved by this package's `imports` map, per condition, as `mountDevtools` and
 * `devtoolsTimeTravel` are (ADR-QD-245, ADR-QD-246): the real controller (`SandboxLive.ts`) under `development`
 * and one that refuses every command (`SandboxOff.ts`) under every other, so a production bundle carries no
 * sandbox. This is the one file that names the specifier, and the binding is annotated with the shared type so
 * no emitted declaration does. The shape stays out of the package's barrel.
 */
import { sandboxController as controller } from "#sandbox";
import type { SandboxControllerOf } from "./SandboxService.ts";

export type {
  FaultArming,
  SandboxBannerContent,
  SandboxBannerSlot,
  SandboxBuild,
  SandboxCommandResult,
  SandboxController,
  SandboxControllerOf,
  SandboxEnterRefusal,
  SandboxEvent,
  SandboxInputs,
  SandboxRefusal,
  SandboxSeam,
  SandboxStart,
  SandboxState,
  SandboxYourselfRefusal,
} from "./SandboxService.ts";

/** A run's controller: one that acts under `development` and refuses every command elsewhere. */
export const sandboxController: SandboxControllerOf = controller;
