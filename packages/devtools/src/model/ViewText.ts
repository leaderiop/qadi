/**
 * The words the island's `state/` modules used to compose themselves: the announcer's and the pill's sentences, a row's
 * cues, the guard popover's and the strip's lines, the placement control, the stop cards' labels, the what-if table's
 * phrases and the shared counts (INV-QD-478, ADR-QD-246 f).
 *
 * `dockText.views` carries them, so the CLI and an MCP server read the same words as the island. A `state/` module
 * keeps what it decides (which part is left out, which row a state takes) and calls these for every word; a text is
 * the one the pre-phase tests pin. The island's `state-words` house-style rule reads every `state/` module and refuses
 * a string that reads as a sentence or a label of several words.
 */
import type { TraceDifference } from "@qadi/core";
import type { EditDirection } from "./SimulationEdit.ts";

/** `one` for exactly one, else `many`. */
const plural = (count: number, one: string, many: string): string => (count === 1 ? one : many);

interface Placement {
  readonly name: string;
  readonly text: string;
}

interface StopLabels {
  readonly restart: string;
  readonly reasonLabel: string;
}

export interface ViewText {
  /** The tabs whose label no other group owns; the Pins, Access and Sandbox labels are `pins.tab`, `access.tab` and `sandbox.tab`. */
  readonly tabs: {
    readonly log: string;
    readonly inspector: string;
    readonly changes: string;
    readonly policies: string;
    readonly roles: string;
    readonly services: string;
    readonly simulator: string;
    readonly questions: string;
  };
  /** What a drop total says, from its already formatted count; the pill keeps `unknown` for a gap that has not grown. */
  readonly drops: {
    readonly exact: (count: string) => string;
    readonly atLeast: (count: string) => string;
    readonly unknown: string;
  };
  /** The polite region's `{n} new: …` summary. */
  readonly announcer: {
    readonly allowed: (count: string) => string;
    readonly denied: (count: string) => string;
    readonly failed: (count: string) => string;
    readonly summary: (total: string, parts: ReadonlyArray<string>, dropped: string | undefined) => string;
  };
  /** A row's cues and the question it names. */
  readonly rows: {
    readonly noAction: string;
    readonly noResource: string;
    readonly none: string;
    readonly question: (subjectId: string, action: string, resource: string) => string;
    readonly inlinePolicy: string;
    readonly policyOf: (ref: string) => string;
    readonly pairDiffers: string;
    readonly pairContinued: string;
    readonly pairContinues: string;
    readonly pairHint: (key: string) => string;
  };
  /** What the Log says in its grid's place while it is empty. */
  readonly log: {
    /** After `Clear view` on a source that answered: the view was emptied by the viewer, so the next decision is not the first. */
    readonly waitingCleared: string;
  };
  /** The guard popover and the lens chip. */
  readonly guards: {
    readonly allowed: string;
    readonly denied: string;
    readonly checking: string;
    readonly failed: string;
    readonly noDecisionToShow: string;
    readonly titleTail: (kind: string, binding: string) => string;
    readonly decisionButton: (shortId: string) => string;
    readonly noDecision: (reason: string) => string;
    readonly openInInspector: string;
    readonly openInGuards: string;
    readonly dialog: string;
    readonly dialogOf: (kind: string) => string;
    readonly state: (word: string) => string;
    readonly closestMeasured: (denied: number, label: string) => string;
    readonly closestUnmeasured: (label: string) => string;
    readonly closestNone: string;
    readonly closestBlocker: (blocker: string) => string;
    /** A blocker where a branch exists too, which `closestBlocker`'s `none` would deny. */
    readonly closestBlockedBy: (blocker: string) => string;
    readonly noExplanation: (reason: string) => string;
    readonly more: (count: number) => string;
    readonly checkFailed: string;
    readonly holdsNone: string;
  };
  /** The toolbar's placement control, by the placement it moves to, and the lens button's reason. */
  readonly shell: {
    readonly right: Placement;
    readonly bottom: Placement;
    readonly noRegistry: string;
  };
  /** The status strip's items. */
  readonly strip: {
    readonly stopped: (label: string) => string;
    readonly noSource: string;
    readonly inProcess: string;
    readonly stream: string;
    readonly sinkPresent: string;
    readonly sinkAbsent: string;
    readonly portCallsCollected: string;
    readonly portCallsNotCollected: string;
    readonly noGuardRegistry: string;
    readonly guards: (count: number) => string;
    readonly wholeRecord: string;
    readonly resourceFields: string;
    readonly resourceId: string;
    readonly text: string;
    readonly noRedaction: string;
    readonly erases: (classes: ReadonlyArray<string>) => string;
    readonly pagePaused: (time: string) => string;
  };
  /** A stopped feed's card. */
  readonly stopCard: { readonly timeline: StopLabels; readonly diagnostics: StopLabels };
  /** The what-if table's phrases. */
  readonly whatIf: {
    readonly kinds: { readonly [Tag in TraceDifference["_tag"]]: string };
    readonly directions: { readonly [D in EditDirection]: { readonly mark: string; readonly title: string } };
    readonly allowed: string;
    readonly denied: string;
    readonly flipped: (policyTag: string, path: string, before: string, after: string, label: string | undefined) => string;
    readonly becameError: (tag: string) => string;
    readonly stillFailed: (tag: string) => string;
    readonly differentFailure: (before: string, after: string) => string;
    readonly was: (baseline: string) => string;
    readonly omittedPairs: (omitted: number) => string;
    readonly variationCount: (rows: number, evaluations: number) => string;
  };
  /** The Why not tab's buttons. */
  readonly whyNot: {
    readonly evaluateAll: string;
    readonly stopEvaluating: string;
    readonly verifyRemedies: string;
    readonly stopVerifying: string;
    readonly openInSimulator: string;
  };
  /** The words the panels share. */
  readonly words: {
    readonly neverEvaluated: string;
    readonly decisions: (count: number) => string;
    readonly droppedParents: (dropped: ReadonlyArray<string>) => string;
    readonly notMeasured: string;
    readonly measured: (millis: number) => string;
    /** A duration on the deterministic clock that a slept delay moved. */
    readonly virtual: (millis: number) => string;
  };
}

export const viewText: ViewText = {
  tabs: {
    log: "Log",
    inspector: "Inspector",
    changes: "Changes",
    policies: "Policies",
    roles: "Roles",
    services: "Services",
    simulator: "Simulator",
    // The guards tab was `React`: the dock describes it by what it shows, the registered guards.
    questions: "Guards",
  },
  drops: {
    exact: (count) => `${count} dropped`,
    atLeast: (count) => `at least ${count} dropped`,
    unknown: "dropped: unknown",
  },
  announcer: {
    allowed: (count) => `${count} allowed`,
    denied: (count) => `${count} denied`,
    failed: (count) => `${count} failed`,
    summary: (total, parts, dropped) => `${total} new: ${parts.join(", ")}${dropped === undefined ? "" : `; ${dropped}`}`,
  },
  rows: {
    noAction: "no action",
    noResource: "no resource",
    none: "none",
    question: (subjectId, action, resource) => `${subjectId} · ${action} · ${resource}`,
    inlinePolicy: "inline policy",
    policyOf: (ref) => `policy ${ref}`,
    pairDiffers: "⇅ differs",
    pairContinued: "⇅ continued",
    pairContinues: "⇅ continues",
    pairHint: (key) => `Press ${key} to move to the other row of this pair.`,
  },
  log: { waitingCleared: "View cleared. Waiting for the next decision." },
  guards: {
    allowed: "Allowed",
    denied: "Denied",
    checking: "Checking",
    failed: "Failed",
    noDecisionToShow: "no decision to show",
    titleTail: (kind, binding) => ` · ${kind} · ${binding}`,
    decisionButton: (shortId) => `Decision ${shortId}`,
    noDecision: (reason) => `No decision to link: ${reason}.`,
    openInInspector: "Open in inspector",
    openInGuards: "Open in Guards",
    dialog: "Guard",
    dialogOf: (kind) => `Guard: ${kind}`,
    state: (word) => `State: ${word}`,
    closestMeasured: (denied, label) => `Closest: ${String(denied)} ${plural(denied, "requirement", "requirements")} away: ${label}`,
    closestUnmeasured: (label) => `Closest: not fully measured: ${label}`,
    closestNone: "Closest: none.",
    closestBlocker: (blocker) => `Closest: none. ${blocker}`,
    closestBlockedBy: (blocker) => `Blocked by: ${blocker}`,
    noExplanation: (reason) => `No explanation: ${reason}.`,
    more: (count) => `and ${String(count)} more in the inspector`,
    checkFailed: "the check failed",
    holdsNone: "this decision holds none",
  },
  shell: {
    right: { name: "Dock to the right", text: "⇨ Right" },
    bottom: { name: "Dock to the bottom", text: "⇩ Bottom" },
    noRegistry: "No gate registry was handed to the dock, so there is nothing to pick.",
  },
  strip: {
    stopped: (label) => `${label} · stopped`,
    noSource: "no source",
    inProcess: "in-process",
    stream: "stream",
    sinkPresent: "sink present",
    sinkAbsent: "sink absent",
    portCallsCollected: "port calls collected",
    portCallsNotCollected: "port calls not collected",
    noGuardRegistry: "no guard registry",
    guards: (count) => `guards ${count}`,
    wholeRecord: "whole record",
    resourceFields: "resource fields",
    resourceId: "resource id",
    text: "text",
    noRedaction: "no redaction stated",
    erases: (classes) => `erases: ${classes.join(", ")}`,
    pagePaused: (time) => `page paused at ${time}`,
  },
  stopCard: {
    timeline: { restart: "Restart timeline", reasonLabel: "Why the timeline stopped" },
    diagnostics: { restart: "Restart diagnostics", reasonLabel: "Why diagnostics stopped" },
  },
  whatIf: {
    kinds: {
      VerdictChanged: "verdicts",
      ReasonChanged: "reasons",
      UndeterminedChanged: "whether the answer could be established",
      PolicyTagChanged: "the kind of check",
      LabelChanged: "a label",
      FieldsChanged: "visible fields",
      ObligationsChanged: "obligations",
      ChildCountChanged: "the path taken",
    },
    directions: {
      Weaken: { mark: "−", title: "takes something away" },
      Strengthen: { mark: "+", title: "supplies something the policy asks for" },
      Mixed: { mark: "±", title: "both at once" },
    },
    allowed: "allowed",
    denied: "denied",
    flipped: (policyTag, path, before, after, label) =>
      `${policyTag} at ${path} ${before} → ${after}${label === undefined ? "" : ` (${label})`}`,
    becameError: (tag) => `broke the evaluation — ${tag}, so nothing was decided`,
    stillFailed: (tag) => `still ${tag}`,
    differentFailure: (before, after) => `a different failure: ${before} then, ${after} now`,
    was: (baseline) => ` was ${baseline}`,
    omittedPairs: (omitted) =>
      `${String(omitted)} further ${plural(omitted, "pair was", "pairs were")} not tried — the pair count grows quadratically, so the sweep is bounded.`,
    variationCount: (rows, evaluations) =>
      `${String(rows)} ${plural(rows, "variation", "variations")} of ${String(evaluations)} ${plural(evaluations, "evaluation", "evaluations")}`,
  },
  whyNot: {
    evaluateAll: "Evaluate all branches",
    stopEvaluating: "Stop evaluating",
    verifyRemedies: "Verify remedies",
    stopVerifying: "Stop verifying",
    openInSimulator: "Open in Simulator",
  },
  words: {
    neverEvaluated: "never evaluated",
    decisions: (count) => `${count} ${plural(count, "decision", "decisions")}`,
    droppedParents: (dropped) =>
      `⚠ dropped unknown ${plural(dropped.length, "parent", "parents")}: ${dropped.join(", ")} — those roles grant less than their author wrote.`,
    notMeasured: "not measured — the deterministic clock does not advance",
    measured: (millis) => `${String(millis)} ms in this browser, not in the deployment that logged the row`,
    virtual: (millis) => `${String(millis)} virtual ms — the deterministic clock counts the delays slept, not the time taken`,
  },
};
