/**
 * The sandbox outside development: every command refused (ADR-QD-248, BEH-QD-1033, INV-QD-501, T-126-14).
 *
 * Resolved by `#sandbox` under every condition but `development`, so a production bundle holds no controller,
 * no banner and no call into a binding's seam, and the Sandbox tab, reading the controller's answers, offers
 * nothing. It has the live module's names and types, so a caller is one under either resolution. It reads no
 * environment variable and no host flag: the package's `imports` map is the only thing that chooses it.
 */
import type { SandboxCommandResult, SandboxController } from "./SandboxService.ts";

const refused: SandboxCommandResult = { _tag: "Refused", reason: "NotDevelopment" };

/** A controller whose every command answers `Refused { reason: "NotDevelopment" }`. */
export const sandboxController = (): SandboxController => ({
  build: "off",
  start: () => refused,
  reset: () => refused,
  setSubject: () => refused,
  setSource: () => refused,
  hold: () => refused,
  release: () => refused,
});
