/**
 * The real sandbox controller (ADR-QD-248, BEH-QD-1033, INV-QD-501, T-126-14).
 *
 * Resolved by `#sandbox` under `development` only. `build` is the sentinel `qadi-sandbox-live`, a value the
 * Sandbox tab writes into the page, so a minifier keeps it in a development build and the bundle checks can find
 * it; no production build holds this module, and gate 14, the sentinel check and the `sandbox-dev-only` rule
 * each fail if one does. The commands answer `Done` and do nothing yet: the controller that acts on a binding's
 * seam replaces them.
 */
import type { SandboxCommandResult, SandboxController } from "./SandboxService.ts";

const done: SandboxCommandResult = { _tag: "Done" };

/** A controller marked as the live build. */
export const sandboxController = (): SandboxController => ({
  build: "qadi-sandbox-live",
  start: () => done,
  reset: () => done,
  setSubject: () => done,
  setSource: () => done,
  hold: () => done,
  release: () => done,
});
