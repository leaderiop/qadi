/**
 * The island's sandbox controller, its commands and their answer, apart from the modules that provide it
 * (ADR-QD-248, BEH-QD-1033, INV-QD-501).
 *
 * Kept in a module of its own so the live module, the off module and the public entry all name one type:
 * `#sandbox` resolves to one of two modules and neither may own it. This module holds no value that names the
 * live build, so the off module, which imports it, carries none either.
 */
import type { AuthSubject, StandingEvaluationServices } from "@qadi/core";
import type { CandidateSubject, DockModel, Hold, SandboxSource } from "@qadi/devtools";
import type * as Effect from "effect/Effect";
import type * as Layer from "effect/Layer";
import type * as Result from "effect/Result";
import type * as Scope from "effect/Scope";

/**
 * Why a command was refused.
 *
 * `NotDevelopment` is the off module's answer to every command. The others are the live controller's, each a
 * closed word and no sentence, because the dock states the reason in its own text (INV-QD-478): `NoBinding` when
 * the page has no sandbox seam (no provider, or a layer with no gates), `NotStarted` for a command that needs a
 * sandbox before one was started, `SubjectUnknown` and `KeyOnly` when "as yourself" has no subject to be,
 * `SubjectRefused` and `KeyNotMinted` when the binding could not key the sandbox's subject, and `FaultsRefused`
 * when the source cannot take an armed fault.
 */
export type SandboxRefusal =
  | "NotDevelopment"
  | "NoBinding"
  | "NotStarted"
  | "SubjectUnknown"
  | "KeyOnly"
  | "SubjectRefused"
  | "KeyNotMinted"
  | "FaultsRefused";

/** Why a binding could not enter a sandbox: the subject could not be keyed. */
export type SandboxEnterRefusal = "SubjectRefused" | "KeyNotMinted";

/** Why "as yourself" is not available: the page has no subject yet, or its shared value holds its key only. */
export type SandboxYourselfRefusal = "SubjectUnknown" | "KeyOnly";

/**
 * One binding's override seam as the controller reaches it, the same for React and for Effect UI.
 *
 * Each wrapper adapts its binding's own seam to this: `enter` replaces any sandbox already entered and fails before it
 * changes anything; `leave` ends it and does nothing when none is set; `yourself` is the page's own subject, never the
 * sandbox's. `subscribe` tells a listener of every change of the override, an end the page caused included (a change
 * of the subject, the provider or layer going away). `reask` re-asks the questions held under a key once each has its
 * first answer, so a `Rechecking` hold's second ask is the one that waits (ADR-QD-248).
 */
export interface SandboxSeam {
  readonly enter: (entry: {
    readonly layer: Layer.Layer<StandingEvaluationServices>;
    readonly subject: AuthSubject;
  }) => Effect.Effect<void, SandboxEnterRefusal>;
  readonly leave: () => void;
  readonly active: () => boolean;
  readonly yourself: () => Result.Result<AuthSubject, SandboxYourselfRefusal>;
  readonly subscribe: (listener: () => void) => () => void;
  readonly reask: (key: string) => void;
}

/** What a controller is built from: the run's model, and the binding's seam when the page has one. */
export interface SandboxInputs {
  readonly model: DockModel;
  readonly seam: SandboxSeam | undefined;
}

/**
 * Builds a run's controller in the run's scope: closing the scope ends the sandbox, so an unmount, a change of the
 * subject key and a closing mount each leave the page as it was found (INV-QD-501, T-126-94).
 */
export type SandboxControllerOf = (inputs: SandboxInputs) => Effect.Effect<SandboxController, never, Scope.Scope>;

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

/**
 * The sandbox's commands, one controller per run of a mount.
 *
 * Each command is an `Effect` that answers and never fails: a binding's key mint is asynchronous, so a sync answer
 * could not be given. The commands of one controller run one at a time.
 */
export interface SandboxController {
  readonly build: SandboxBuild;
  /** Starts the sandbox as the page's own subject, on fixtures. */
  readonly start: () => Effect.Effect<SandboxCommandResult>;
  /** Leaves the sandbox: disarms its faults and releases its holds, and shows the live page as it was. */
  readonly reset: () => Effect.Effect<SandboxCommandResult>;
  readonly setSubject: (subject: CandidateSubject) => Effect.Effect<SandboxCommandResult>;
  readonly setSource: (source: SandboxSource) => Effect.Effect<SandboxCommandResult>;
  /** Holds the question at `key` (a `gateKeyOf` key) the way `hold` says. */
  readonly hold: (key: string, hold: Hold) => Effect.Effect<SandboxCommandResult>;
  readonly release: (key: string) => Effect.Effect<SandboxCommandResult>;
}
