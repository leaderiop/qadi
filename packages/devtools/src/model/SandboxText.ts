/**
 * The sentences of the sandbox, beside the model that holds its values.
 *
 * Words are UI-SPEC's Sandbox tables, verbatim, so the island, the CLI and the MCP server read one set (ADR-QD-248, BEH-QD-1033 to
 * BEH-QD-1038, INV-QD-478). Labels (`Start sandbox`, `Reset sandbox`, `Hold for {question}`) are `dockText.sandbox` and `dockText.lane`,
 * not here. A sentence is built from the value it is given and nothing else, and none is decided here: whether a line shows is
 * the view's question, answered by the value. The candidate's phrase is `matrixText.candidate`'s and a fault's is `faultsText`'s, so
 * a subject and a fault read the same in the matrix, who-can, the banner and the lane (`subjectPhraseOf` reads the candidate through `matrixText.candidate`). A part that is empty is left out of a
 * sentence, with the separator that came before it.
 *
 * A snapshot has no time of its own, so every sentence that names the source takes the time it was captured beside the sandbox,
 * and reads `the snapshot` alone where the dock has none.
 */
import * as HashMap from "effect/HashMap";
import { counted, clockOf } from "./MatrixText.ts";
import { faultsText } from "./FaultsText.ts";
import { subjectPhraseOf } from "./Sandbox.ts";
import type { Sandbox } from "./Sandbox.ts";
import type { Hold } from "./SandboxHolds.ts";
import type { SandboxOrigin } from "./SandboxLane.ts";

export interface SandboxText {
  /** The Sandbox tab's sentences, in the order the panel shows them. */
  readonly tab: {
    /** The whole panel in a production build, where the off module is bound. */
    readonly production: string;
    readonly offTitle: string;
    readonly offBody: string;
    /** Why `Start sandbox` is refused while the page is paused. */
    readonly startRefusedPaused: string;
    /** Why `Start sandbox` is refused while no subject is chosen. */
    readonly startRefusedNoSubject: string;
    /** Why `Start sandbox` is refused while `Another subject` is pressed and no subject is chosen yet. */
    readonly startRefusedNoChoice: string;
    /** Why `Start sandbox` is refused on a page that handed the dock no sandbox to enter. */
    readonly startRefusedNoBinding: string;
    /** What a press that the page refused says: the subject could not be keyed, or the key could not be made. */
    readonly subjectRefused: string;
    readonly keyNotMinted: string;
    /** What a directory subject chosen without the who-can grant says. */
    readonly directoryNotGranted: string;
    readonly onHeading: string;
    /** `As {subject}, on {source}`, then the faults and holds when present: the banner's parts. */
    readonly onDetail: (sandbox: Sandbox, capturedAt: number | undefined) => string;
    /** The muted line under `Yourself`: whose grants decide, and where the answers come from. */
    readonly yourselfLine: (id: string, source: Sandbox["source"], capturedAt: number | undefined) => string;
    readonly yourselfUnavailable: string;
    /** The reason the `Snapshot` button is disabled. */
    readonly snapshotUnavailable: string;
    readonly noLive: string;
    readonly heldHeading: string;
    readonly holdsLead: string;
    readonly holdsWhileOff: string;
    readonly noGuard: string;
    /** `{n} decisions in the sandbox lane.` */
    readonly laneLine: (count: number) => string;
  };
  /** The banner: its lead in weight 600, then its detail. A part that is empty is not in it. */
  readonly banner: (sandbox: Sandbox, capturedAt: number | undefined) => { readonly lead: string; readonly detail: string };
  /** The status strip's item: `sandbox · as {subject}, on {source}`. */
  readonly strip: (sandbox: Sandbox, capturedAt: number | undefined) => string;
  /** The note under the lens popover's title, beside the `SANDBOX` tag. */
  readonly popoverNote: string;
  /** The muted line of a held question: `Held Pending.` */
  readonly heldLine: (hold: Hold) => string;
  /** The caption above the sandbox lane's grid. */
  readonly laneCaption: string;
  /** The lane while it holds nothing. */
  readonly laneEmpty: string;
  /** The inspector's origin line for a lane entry: its subject, the faults it ran under and who started the sandbox. */
  readonly laneOrigin: (origin: SandboxOrigin) => string;
  /** `Sandbox on: this page is decided by devtools as {subject}.` */
  readonly startedAnnounced: (sandbox: Sandbox) => string;
  /** `Sandbox now decides as {subject}, on {source}.` */
  readonly switchedAnnounced: (sandbox: Sandbox, capturedAt: number | undefined) => string;
  readonly resetAnnounced: string;
  readonly endedAnnounced: string;
  /** The end a withdrawn who-can grant made of a sandbox deciding as a directory subject (INV-QD-498). */
  readonly withdrawnAnnounced: string;
  /** `Held {Pending / Rechecking}: {question}.` */
  readonly heldAnnounced: (hold: Hold, question: string) => string;
  /** `Released: {question}.` */
  readonly releasedAnnounced: (question: string) => string;
}

/** `fixtures`, or `the snapshot of HH:MM`, or `the snapshot` where the capture's time is not known. */
const sourceOf = (source: Sandbox["source"], capturedAt: number | undefined): string =>
  source._tag === "Fixtures" ? "fixtures" : capturedAt === undefined ? "the snapshot" : `the snapshot of ${clockOf(capturedAt, false)}`;

/** ` · {fault phrases}` and ` · {n} holds`, each only when it has something to say. */
const extrasOf = ({ faults, holds }: Pick<Sandbox, "faults" | "holds">): string => {
  const armed = HashMap.size(faults);
  const held = HashMap.size(holds);
  return `${armed === 0 ? "" : ` · ${faultsText.phrases(faults)}`}${held === 0 ? "" : ` · ${counted(held, "hold", "holds")}`}`;
};

const asOn = (sandbox: Sandbox, capturedAt: number | undefined): string =>
  `as ${subjectPhraseOf(sandbox)}, on ${sourceOf(sandbox.source, capturedAt)}`;

export const sandboxText: SandboxText = {
  tab: {
    production: "The sandbox is available in development builds only.",
    offTitle: "The sandbox is off.",
    offBody:
      "Start it and devtools decides this page's guards itself, from fixtures or a snapshot, with the faults and holds you choose. The page's own subject, stores, cache, log and server are not touched, and nothing is kept after a reload.",
    startRefusedPaused: "Resume the page first: a paused page shows a recorded moment, not the sandbox.",
    startRefusedNoSubject: "Choose a subject to decide as: this page's own subject is not known to the dock.",
    startRefusedNoChoice: "Choose a subject to decide as.",
    startRefusedNoBinding: "This page gave the dock no sandbox to enter: its guards are not wired to the dock.",
    subjectRefused: "The page refused this subject: it holds an attribute the sandbox's key cannot carry, or it is too large.",
    keyNotMinted:
      "The page could not make a sandbox key, so the sandbox did not start. An Effect UI page makes it with Web Crypto, which a browser offers only over https or on localhost.",
    directoryNotGranted: "Directory subjects need the who-can permission, which this viewer does not hold.",
    onHeading: "Sandbox on: this page is decided by devtools.",
    onDetail: (sandbox, capturedAt) => `As ${subjectPhraseOf(sandbox)}, on ${sourceOf(sandbox.source, capturedAt)}${extrasOf(sandbox)}`,
    yourselfLine: (id, source, capturedAt) =>
      `As yourself: ${id}'s own grants, answered from ${sourceOf(source, capturedAt)}, never from the page's stores.`,
    yourselfUnavailable:
      "Deciding as yourself is unavailable: this page's shared subject is a key, not a subject, so its grants are not known here. Choose another subject.",
    snapshotUnavailable: "Take a snapshot with a live run in the Simulator first.",
    noLive: "The sandbox never reads the page's real stores, so it has no live source.",
    heldHeading: "held questions",
    holdsLead:
      "A hold keeps one of this page's questions Pending, or Rechecking over its last answer, until you release it.",
    holdsWhileOff: "Holds are set while the sandbox is on.",
    noGuard: "This page has no guard registered, so there is nothing to hold.",
    laneLine: (count) => `${counted(count, "decision", "decisions")} in the sandbox lane.`,
  },
  banner: (sandbox, capturedAt) => ({
    lead: "This page is decided by devtools",
    detail: ` — ${asOn(sandbox, capturedAt)}${extrasOf(sandbox)}`,
  }),
  strip: (sandbox, capturedAt) => `sandbox · ${asOn(sandbox, capturedAt)}`,
  popoverNote: "Decided by the devtools sandbox.",
  heldLine: (hold) => `Held ${hold._tag}.`,
  laneCaption:
    "Sandbox lane: decisions devtools made for this page while sandboxed. They are not page traffic and are never sent anywhere.",
  laneEmpty: "The sandbox has decided nothing yet.",
  laneOrigin: ({ subjectPhrase, faults, operator }) =>
    `devtools sandbox · as ${subjectPhrase}${HashMap.size(faults) === 0 ? "" : ` · ${faultsText.phrases(faults)}`} · operator: ${operator}`,
  startedAnnounced: (sandbox) => `Sandbox on: this page is decided by devtools as ${subjectPhraseOf(sandbox)}.`,
  switchedAnnounced: (sandbox, capturedAt) => `Sandbox now decides ${asOn(sandbox, capturedAt)}.`,
  resetAnnounced: "Sandbox reset: the page is live again, faults disarmed and holds released.",
  endedAnnounced: "Sandbox ended: the page's subject changed.",
  withdrawnAnnounced: "Sandbox ended: the who-can permission was withdrawn.",
  heldAnnounced: (hold, question) => `Held ${hold._tag}: ${question}.`,
  releasedAnnounced: (question) => `Released: ${question}.`,
};
