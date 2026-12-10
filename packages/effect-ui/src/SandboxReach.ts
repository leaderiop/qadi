/**
 * The one module that names `#sandbox`: how the decision layer and the island reach the sandbox seam.
 *
 * The package `imports` map resolves the specifier to the live module under `development` and to the off module
 * under every other condition (ADR-QD-248, INV-QD-501), and the `sandbox-dev-only` rule refuses any other way of
 * naming a live module. `sandboxSeamLayer` is package-private, used by `decisionLayer`; {@link sandboxSeamOf} is
 * the package's one public name for the sandbox, annotated with its public signature so the declaration names it.
 */
import { sandboxSeamLayer as layer, sandboxSeamOf as seamOf } from "#sandbox";
import type { SandboxSeamLayerOf, SandboxSeamOf } from "./SandboxSeam.ts";

/** What `decisionLayer({ gates })` provides in a client role: the seam of `gates` and the service the fetcher reads. */
export const sandboxSeamLayer: SandboxSeamLayerOf = layer;

/**
 * The sandbox seam of the host's gate registry, or `undefined`.
 *
 * Answers the seam the live module registered when a client-role `decisionLayer({ gates })` over `gates` was
 * built, and `undefined` under every other condition: outside development, for a registry no such layer was built
 * for and once that layer's scope has closed. The island reaches an Effect UI page's override through it and
 * nothing else (ADR-QD-248 section h).
 */
export const sandboxSeamOf: SandboxSeamOf = seamOf;
