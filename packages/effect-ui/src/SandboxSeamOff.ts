/**
 * The decision layer's sandbox seam outside development: none (ADR-QD-248, INV-QD-501, T-126-14).
 *
 * Resolved by `#sandbox` under every condition but `development`, so a production bundle holds no override
 * service, no per-activation key and no registration, `decisionLayer` provides nothing for the sandbox, and
 * `sandboxSeamOf` answers `undefined` whoever asks. It reads no environment variable and no host flag: the
 * package's `imports` map is the only thing that chooses it.
 */
import * as Layer from "effect/Layer";
import type { SandboxSeamBuild, SandboxSeamLayerOf, SandboxSeamOf } from "./SandboxSeam.ts";

/** Which module this is. */
export const build: SandboxSeamBuild = "off";

/** Registers nothing. */
export const sandboxSeamLayer: SandboxSeamLayerOf = () => Layer.empty;

/** No seam, whoever asks. */
export const sandboxSeamOf: SandboxSeamOf = () => undefined;
