/**
 * The real sandbox controller (ADR-QD-248, BEH-QD-1033, INV-QD-501, T-126-14).
 *
 * Resolved by `#sandbox` under `development` only. `build` is the sentinel `qadi-sandbox-live`, a value the
 * Sandbox tab writes into the page, so a minifier keeps it in a development build and the bundle checks can find
 * it; no production build holds this module, and gate 14, the sentinel check and the `sandbox-dev-only` rule
 * each fail if one does. The commands are `SandboxController.ts`'s, which act on the run's binding seam.
 */
import * as Effect from "effect/Effect";
import { makeSandboxController } from "./SandboxController.ts";
import type { SandboxControllerOf } from "./SandboxService.ts";

/** A run's controller, marked as the live build. */
export const sandboxController: SandboxControllerOf = (inputs) =>
  makeSandboxController(inputs).pipe(
    Effect.map((controller) => ({ ...controller, build: "qadi-sandbox-live" })),
  );
