/**
 * The provider's sandbox slot outside development: none (ADR-QD-248, INV-QD-501, T-126-14).
 *
 * Resolved by `#sandbox` under every condition but `development`, so a production bundle holds no override
 * atom set, no registry and no seam, and the provider's feed carries `sandbox: undefined`. It reads no
 * environment variable and no host flag: the package's `imports` map is the only thing that chooses it.
 */
import type { SandboxSeamBuild, SandboxSlotOf } from "./SandboxSeam.ts";

/** Which module this is. */
export const build: SandboxSeamBuild = "off";

/** No slot, whoever asks. */
export const sandboxSlot: SandboxSlotOf = () => undefined;
