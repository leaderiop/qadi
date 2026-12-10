/**
 * The island's sandbox controller, its commands and their answer, apart from the modules that provide it
 * (ADR-QD-248, BEH-QD-1033, INV-QD-501).
 *
 * Kept in a module of its own so the live module, the off module and the public entry all name one type:
 * `#sandbox` resolves to one of two modules and neither may own it. This module holds no value that names the
 * live build, so the off module, which imports it, carries none either.
 */
import type { CandidateSubject, Hold, SandboxSource } from "@qadi/devtools";

/** Why a command was refused; every member after `NotDevelopment` is a refusal the live controller gives. */
export type SandboxRefusal = "NotDevelopment";

/** What a command answers: it was done, or it was refused and why. */
export type SandboxCommandResult =
  | { readonly _tag: "Done" }
  | { readonly _tag: "Refused"; readonly reason: SandboxRefusal };

/**
 * Which module made a controller: `"off"` outside development, the live module's own marker under it.
 *
 * The live marker is the build sentinel the bundle checks look for, a value the controller carries so a
 * minifier keeps it in a development build and no production build holds it.
 */
export type SandboxBuild = "off" | "qadi-sandbox-live";

/** The sandbox's commands, one controller per mount. */
export interface SandboxController {
  readonly build: SandboxBuild;
  /** Starts the sandbox as the page's own subject, on fixtures. */
  readonly start: () => SandboxCommandResult;
  /** Leaves the sandbox: disarms its faults and releases its holds, and shows the live page as it was. */
  readonly reset: () => SandboxCommandResult;
  readonly setSubject: (subject: CandidateSubject) => SandboxCommandResult;
  readonly setSource: (source: SandboxSource) => SandboxCommandResult;
  /** Holds the question at `key` (a `gateKeyOf` key) the way `hold` says. */
  readonly hold: (key: string, hold: Hold) => SandboxCommandResult;
  readonly release: (key: string) => SandboxCommandResult;
}
