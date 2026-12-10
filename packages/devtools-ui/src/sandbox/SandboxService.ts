/**
 * The island's sandbox controller, its commands and their answer, apart from the modules that provide it
 * (ADR-QD-248, BEH-QD-1033, INV-QD-501).
 *
 * Kept in a module of its own so the live module, the off module and the public entry all name one type:
 * `#sandbox` resolves to one of two modules and neither may own it. This module holds no value that names the
 * live build, so the off module, which imports it, carries none either.
 */
import type { AuthSubject, StandingEvaluationServices } from "@qadi/core";
import type {
  CandidateSubject,
  DockModel,
  ExternalStore,
  FaultsSession,
  Hold,
  ReadableStore,
  Sandbox,
  SandboxSource,
} from "@qadi/devtools";
import type * as Effect from "effect/Effect";
import type * as Layer from "effect/Layer";
import type * as Result from "effect/Result";
import type * as Scope from "effect/Scope";
import type { ThemeChoice } from "../Options.ts";

/**
 * Why a command was refused.
 *
 * `NotDevelopment` is the off module's answer to every command. The others are the live controller's, each a
 * closed word and no sentence, because the dock states the reason in its own text (INV-QD-478): `NoBinding` when
 * the page has no sandbox seam (no provider, or a layer with no gates), `NotStarted` for a command that needs a
 * sandbox before one was started, `SubjectUnknown` and `KeyOnly` when "as yourself" has no subject to be,
 * `SubjectRefused` and `KeyNotMinted` when the binding could not key the sandbox's subject, `FaultsRefused`
 * when the source cannot take an armed fault, and `DirectoryNotGranted` for a directory subject chosen without the
 * who-can grant, and `NoSubjectChosen` for a start under `Another subject` that names no subject (never read as
 * "as yourself").
 */
export type SandboxRefusal =
  | "NotDevelopment"
  | "NoBinding"
  | "NotStarted"
  | "SubjectUnknown"
  | "KeyOnly"
  | "SubjectRefused"
  | "KeyNotMinted"
  | "FaultsRefused"
  | "DirectoryNotGranted"
  | "NoSubjectChosen";

/** Why a binding could not enter a sandbox: the subject could not be keyed, or the binding is closed and has no seam any more. */
export type SandboxEnterRefusal = "SubjectRefused" | "KeyNotMinted" | "NoBinding";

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
  /**
   * Whether `key` is one the binding minted for a sandbox of its own, in the life of its layer.
   *
   * A host that keys the dock on its shared subject value may hand the dock such a key while a sandbox is on, or after a later
   * command or a reset minted another: the mount reads it as the sandbox's own, not a change of subject (`heldSubjectKey`).
   * React's seam omits it: it keeps the page's key and mints none.
   */
  readonly owns?: (key: string) => boolean;
}

/**
 * What the renderer gives the banner once the dock is drawn: the theme the banner follows, the lens overlay's host while one
 * exists (it yields to the banner as the dock does), and how to draw the banner's content into its root, which answers the
 * function that takes it down again.
 */
export interface SandboxBannerContent {
  readonly theme: ReadableStore<ThemeChoice>;
  readonly lensHost: ReadableStore<HTMLElement | undefined>;
  readonly draw: (root: ShadowRoot) => () => void;
}

/**
 * Where a run's banner comes from, which the mount owns so the controller names no renderer.
 *
 * The document, the nonce and the dock's host are the mount's own; `content` is empty until the renderer has drawn the dock
 * and again once it is gone, and the banner opens only while it holds one (ADR-QD-248, BEH-QD-1038).
 */
export interface SandboxBannerSlot {
  readonly document: Document;
  readonly nonce: string | undefined;
  readonly dockHost: HTMLElement;
  readonly content: ExternalStore<SandboxBannerContent | undefined>;
}

/** What a controller is built from: the run's model, the binding's seam when the page has one, and the banner's slot when the mount gives one. */
export interface SandboxInputs {
  readonly model: DockModel;
  readonly seam: SandboxSeam | undefined;
  readonly banner?: SandboxBannerSlot | undefined;
  /** Who is operating the dock, as the mount's `subjectKey` says it: every lane entry's origin names it, `this page` when absent (BEH-QD-1037). */
  readonly operator?: string | undefined;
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
 * What a run's sandbox is now: the sandbox while one is active, and when the dock first held the snapshot it answers from.
 *
 * `capturedAt` is the stamp the sentences that name a snapshot take (`the snapshot of HH:MM`): the Simulator states no
 * capture time, so the controller stamps one from `Clock` when the sandbox first takes a capture, as the matrix does for
 * its own. It is `undefined` while the source is fixtures. The state is the controller's alone: no panel keeps a copy.
 */
export interface SandboxState {
  readonly sandbox: Sandbox | undefined;
  readonly capturedAt: number | undefined;
}

/**
 * Whether a run may arm port faults, and the store it arms when it may.
 *
 * `Armable` carries the model's one faults store and only the development module gives it; `Refused` is the off module's answer,
 * so a production dock draws no fault control and holds no store to arm. The renderer reaches the store to arm only through
 * this, which keeps the arming on the same `#sandbox` condition as the sandbox (ADR-QD-248, BEH-QD-1033, INV-QD-501).
 */
export type FaultArming =
  | { readonly _tag: "Armable"; readonly session: FaultsSession }
  | { readonly _tag: "Refused"; readonly reason: "NotDevelopment" };

/**
 * What the controller tells a listener beside the state: the moments a polite announcement is owed, each said once.
 *
 * `Started`, `Switched` (a new subject or source), `Held` and `Released` follow a command that took; `Reset` follows the
 * reset command; `Ended` is an end the binding made by itself (a change of the page's subject), which no command of the
 * dock caused; `Withdrawn` is the end the who-can grant's withdrawal made of a sandbox deciding as a directory subject.
 * The scope closing says nothing: no dock is left to hear it. Arming a fault says nothing either.
 */
export type SandboxEvent =
  | { readonly _tag: "Started"; readonly sandbox: Sandbox }
  | { readonly _tag: "Switched"; readonly sandbox: Sandbox; readonly capturedAt: number | undefined }
  | { readonly _tag: "Reset" }
  | { readonly _tag: "Ended" }
  | { readonly _tag: "Withdrawn" }
  | { readonly _tag: "Held"; readonly key: string; readonly hold: Hold }
  | { readonly _tag: "Released"; readonly key: string };

/**
 * What `start` takes: the source the sandbox answers from, `fixtures` unless the viewer chose another, and the subject it decides as.
 *
 * Without `subject` the sandbox decides as the page's own subject (and a start the page cannot name one for is refused). `pin` is the
 * label of the pin the subject was chosen from, as `setSubject` takes it. A `Directory` subject is refused with `DirectoryNotGranted`
 * without the who-can grant, as a switch is.
 */
export interface SandboxStart {
  readonly source?: SandboxSource;
  readonly subject?: CandidateSubject;
  readonly pin?: string | undefined;
  /**
   * What the viewer pressed on `Decide as`. `Another` with no `subject` is refused with `NoSubjectChosen`: the press says
   * another subject, so the run is never started as the page's own. Absent, or `Yourself`, with no `subject` decides as yourself.
   */
  readonly decide?: "Yourself" | "Another";
}

/**
 * The sandbox's commands, one controller per run of a mount.
 *
 * Each command is an `Effect` that answers and never fails: a binding's key mint is asynchronous, so a sync answer
 * could not be given. The commands of one controller run one at a time. `state` is what the Sandbox tab, the strip and
 * the tablist read, and `events` is what the mount's announcer listens to (the controller holds no words).
 */
export interface SandboxController {
  readonly build: SandboxBuild;
  /** Whether the dock may arm port faults in this run: the model's faults store under development, a refusal elsewhere. */
  readonly faults: FaultArming;
  readonly state: ReadableStore<SandboxState>;
  /** Hears every {@link SandboxEvent}, and answers the function that stops hearing. */
  readonly events: (listener: (event: SandboxEvent) => void) => () => void;
  /**
   * The page's own subject, which "as yourself" decides as, or why the dock cannot say who the page is.
   *
   * `NoBinding` is a page that handed the dock no sandbox to enter. Read when drawn: a page whose subject changes is a
   * new run of the dock.
   */
  readonly yourself: () => Result.Result<AuthSubject, SandboxYourselfRefusal | "NoBinding">;
  /** Starts the sandbox as the page's own subject, on `settings.source` or fixtures. */
  readonly start: (settings?: SandboxStart) => Effect.Effect<SandboxCommandResult>;
  /** Leaves the sandbox: disarms its faults and releases its holds, and shows the live page as it was. */
  readonly reset: () => Effect.Effect<SandboxCommandResult>;
  /**
   * Decides as `subject` from now on, in a fresh override: nothing the previous subject was answered survives (BEH-QD-1041).
   *
   * `pin` is the label of the pin the subject was chosen from. A `Directory` subject is refused with `DirectoryNotGranted`
   * unless the who-can grant is held, and the sandbox ends, announced, when the grant is later withdrawn (INV-QD-498).
   */
  readonly setSubject: (subject: CandidateSubject, pin?: string) => Effect.Effect<SandboxCommandResult>;
  /**
   * Decides as the page's own subject again, in a fresh override and announced as a switch; `Done` and no rebuild when it already does.
   * Refused with the reason `yourself` gives when the page's subject is not one the dock can be.
   */
  readonly decideAsYourself: () => Effect.Effect<SandboxCommandResult>;
  readonly setSource: (source: SandboxSource) => Effect.Effect<SandboxCommandResult>;
  /** Holds the question at `key` (a `gateKeyOf` key) the way `hold` says. */
  readonly hold: (key: string, hold: Hold) => Effect.Effect<SandboxCommandResult>;
  readonly release: (key: string) => Effect.Effect<SandboxCommandResult>;
}
