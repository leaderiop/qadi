/**
 * The dock's own words: the labels, sentences and cards the island paints that no decision, trace or diff states.
 *
 * They are here and not in `@qadi/devtools-ui` so a second reader of the same views, the CLI or an MCP server
 * (phase 127), prints the same words (UI-SPEC rule 1, ADR-QD-246, CCR-QD-558). The island's `state/` modules
 * re-export each of them under the name its tests and panels already use, and its components paint them as
 * text nodes. A sentence is built from the values it is given and nothing else, so a time arrives already
 * formatted in the page's own zone: which zone that is is the island's, not a reading of a record.
 *
 * Only what the Log toolbar's toggle and clear, the Log's counts line and its waiting line, the Simulator's run announcements and toolbar buttons, the Policies explorer's buttons, the Guards tab's invalidate button, the Inspector's replay button, the status strip's stream item, the Access tab's labels, the Changes tab, the mark and compare controls, the Raw JSON view, the page pause, the trace
 * columns, the Pins tab's labels, the export block's labels, the Diff view's labels, the coverage labels, the replay labels and the joins' words say is here. The Pins tab's sentences, which read model values, are `pinsText`'s, the export's are `exportTestText`'s, the diff's are `policyDiffText`'s, coverage's are `coverageText`'s and the replay's are `impactReplayText`'s. The Access tab's sentences are `matrixText`'s and `whoCanText`'s. The Inspector's sub-view labels are `subViews`'. The shell's, the Log's, the Inspector's, the Policies, Roles, Services, Guards and Simulator panels' remaining words are `panels`' (`PanelText.ts`, INV-QD-478), and the words `state/` composed (the announcer's, the guard popover's, the strip's and the what-if table's) are `views`' (`ViewText.ts`), so neither the island's renderer nor its state modules write a word of their own.
 */
import type { EvaluationClock, Resource } from "@qadi/core";
import { CausedBy } from "./CommandIndex.ts";
import type { TimelineDiffCard } from "./TimelineDiffText.ts";
import type { NodeStatus } from "./Inspect.ts";
import { panelText } from "./PanelText.ts";
import { viewText } from "./ViewText.ts";
import type { ViewText } from "./ViewText.ts";
import type { PanelText } from "./PanelText.ts";
import type { Counts, Verdict } from "./Verdict.ts";

/** The point a Changes explanation is taken at. */
type Point = "A" | "B";

/** How a copy of the raw JSON ended, one sentence per way. */
interface CopySentences {
  readonly copied: string;
  readonly unavailable: string;
  readonly refused: string;
}

export interface DockText {
  /** The words the shell and the panels used to spell in place, one group per panel (INV-QD-478). */
  readonly panels: PanelText;
  /** The words the island's `state/` modules used to compose themselves (INV-QD-478). */
  readonly views: ViewText;
  /** The Log toolbar's pause toggle, whose name stays `Pause` while `aria-pressed` says whether the timeline is paused, and its clear. */
  readonly log: {
    readonly pause: string;
    readonly clearView: string;
  };
  /**
   * The Log's counts line over the whole timeline: decisions, denied and errors, and the unattached outcomes only when there are
   * any, each grouped by thousands as every other count of the dock is.
   */
  readonly logCounts: (counts: Counts) => string;
  /** What the Log says in its grid's place while a source that answered has delivered no decision yet, until the Silent card. */
  readonly logWaiting: string;
  /**
   * What the polite region says when a Simulator run lands: its verdict word after `run` or `what if`, or that nothing was run
   * because the chosen source cannot be used. A run that died with a defect is not here: its card's heading is an alert.
   */
  readonly simulator: {
    readonly ran: (verdict: string, sweep: boolean) => string;
    readonly refused: (source: string) => string;
    /** The Simulator toolbar's buttons: each clock, the pairs toggle, `Run` and `What if`, sentence case like every dock button. */
    readonly clocks: { readonly [K in EvaluationClock]: string };
    readonly pairs: string;
    readonly run: string;
    readonly whatIf: string;
    /** The What if table's toggle that keeps only the rows whose verdict changed. */
    readonly onlyChanged: string;
  };
  /** The Policies explorer's buttons: preview a simplification, cancel or apply it, and load the JSON box's policy. */
  readonly explorer: {
    readonly simplify: string;
    readonly cancel: string;
    readonly apply: string;
    readonly load: string;
  };
  /**
   * The Guards tab's button that hands the host's invalidate function every question it holds, and a question's button that
   * outlines the guards asking it with an element, with the reason it is disabled when none has one.
   */
  readonly guards: {
    readonly invalidateAll: string;
    readonly highlight: (count: number) => string;
    readonly highlightNone: string;
  };
  /** The Inspector's button that puts the selected decision's question in the Simulator. */
  readonly inspector: {
    readonly replayInSimulator: string;
  };
  /** The status strip's source item for a stream, one sentence per state of the connection. */
  readonly strip: {
    readonly stream: {
      readonly connecting: string;
      readonly connected: string;
      readonly refused: (status: number) => string;
      readonly reconnecting: string;
    };
  };
  /** The word a row's verdict is shown as, one per verdict; an outcome with no decision is `NO DECISION`, never `UNKNOWN`. */
  readonly verdicts: { readonly [K in Verdict]: string };
  /**
   * The word a policy node's status is shown as: a node the evaluation never resolved is `NOT REACHED`, never a denial
   * (INV-QD-005). The dock's verdict tags and the terminal's `explain` print these, so a node reads one way in both.
   */
  readonly nodeStates: { readonly [S in NodeStatus]: string };
  /** A resource as the panels and the terminal name it: its string id, else the names of its fields. */
  readonly resourceText: (resource: Resource) => string;
  /** The words of a row's ids line, `evaluation {id} · trace {traceId} · span {spanId}`, and the prefix of what its redaction erased. */
  readonly ids: {
    readonly evaluation: string;
    readonly trace: string;
    readonly span: string;
    readonly separator: string;
    readonly erased: string;
  };
  readonly changes: {
    /** The card shown with no point A marked. */
    readonly noComparison: TimelineDiffCard;
    /** The word a flipped node carries beside its row, in both trees. */
    readonly flipped: string;
    /** What a row is when it is an outcome record with no decision. */
    readonly orphanRow: string;
    /** The card that says point A is marked, naming its row and evaluation. */
    readonly marked: (row: string, evaluationId: string) => TimelineDiffCard;
    /** The disclosure button of a changed question: it hides the two explanations while they show. */
    readonly disclosure: (open: boolean) => string;
    readonly openInInspector: (point: Point) => string;
    readonly clearPoints: string;
    /** The heading over the scope lines. */
    readonly scopeHeading: string;
    /** The accessible name of the two explanations together. */
    readonly bothExplanations: string;
    /** The heading of one side's explanation. */
    readonly at: (point: Point) => string;
  };
  readonly points: {
    /** What the polite region says of a mark or a refused compare. */
    readonly announcements: {
      readonly marked: string;
      readonly cleared: string;
      readonly needsA: string;
      readonly otherThanA: string;
    };
    /** The reasons a toolbar button cannot act, short enough to share one line with the buttons. */
    readonly reasons: {
      readonly noRow: string;
      readonly needsA: string;
      readonly otherThanA: string;
    };
    /** The mark button's label: it clears point A on the row that is point A. */
    readonly markLabel: (isPointA: boolean) => string;
    readonly compareLabel: string;
  };
  readonly rawJson: {
    readonly lead: string;
    /** The accessible name of the block that holds the text. */
    readonly blockLabel: string;
    /** What the view says in place of the block when a record has no encoding. */
    readonly notEncodable: (reason: string) => string;
    readonly copyButton: string;
    readonly selectButton: string;
    /** What a copy's result says, visible beside the button and announced. */
    readonly copy: CopySentences;
  };
  readonly page: {
    /** The Inspector's button label, and the strip's. */
    readonly pause: string;
    readonly resume: string;
    /** Said in place of the button for a row whose page state was not kept. */
    readonly notRecorded: string;
    /** The lens toggle's reason while the page is paused. */
    readonly lensPaused: string;
    /** What the polite region says when the page resumes. */
    readonly resumed: string;
    /** `1,000 components could not be shown as they were`, and `1 component could not be shown as it was` for one. */
    readonly fallback: (unshown: number) => string;
    /** What the polite region says when the page pauses at `time`: the unshown clause follows when any component fell back. */
    readonly paused: (time: string, unshown: number) => string;
    /** What sits under the Inspector's button, and in the polite region, when the page could not be paused. */
    readonly failed: (reason: string) => string;
  };
  readonly trace: {
    /** The waterfall's column headers, in `traceText`'s row order. */
    readonly columns: readonly [string, string, string, string];
  };
  /**
   * The Inspector's sub-view labels, which the terminal's `explain` prints as its section headings: one per sub-view but `Test`,
   * whose label is `exportTest.tab` (UI-SPEC rule 1).
   */
  readonly subViews: { readonly [K in "whyNot" | "explanation" | "trace" | "rawJson"]: string };
  /**
   * The joins' words: the trace-id chip's action and the caused-by join's three states, each worded once for the dock, the terminal and an
   * agent (UI-SPEC rule 1, ADR-QD-249). No state of the join is blank and none says `no cause` (INV-QD-516): a decision whose trace no
   * recorded Command started reads `none recorded`, and one the index cannot speak for reads `not covered`.
   */
  readonly joins: {
    /** The Log column's header, and the prefix of the Inspector's line. */
    readonly cause: string;
    /** The chip's action: it copies the trace id, and says so, since Effect DevTools' protocol has no request that opens a trace. */
    readonly copyTrace: string;
    /** What the action's `aria-describedby` span says: the one description carrier, so the button has no `title` (BEH-QD-1077). */
    readonly copyTraceDescription: string;
    /** What a copy's result says, visible beside the chip and announced. */
    readonly copy: CopySentences;
    /** The fallback button, shown after `Unavailable` or `Refused` only. */
    readonly selectTrace: string;
    /** A row's `cause` cell: `{name} ({path})`, `none recorded` or `not covered`. */
    readonly cell: (cause: CausedBy) => string;
    /** The cell's description and the Inspector's line: `caused by Command {name} ({path})` or the state's sentence. */
    readonly description: (cause: CausedBy) => string;
  };
  /** The Pins tab's labels and fixed sentences, which no model value changes (ADR-QD-247, BEH-QD-999). */
  readonly pins: {
    /** The tab's label; the pin count that follows it is the view's. */
    readonly tab: string;
    readonly pinQuestion: string;
    readonly updatePin: string;
    /** The muted line above the Simulator's controls while it holds a pin's question. */
    readonly editing: (label: string) => string;
    readonly openInSimulator: string;
    readonly copyAsTest: string;
    readonly renamePin: string;
    readonly removePin: string;
    /** The rename input's label. */
    readonly pinLabel: string;
    readonly saveLabel: string;
    readonly keepOldLabel: string;
    /** The expectation segment's group label, then its three buttons. */
    readonly expectation: string;
    readonly none: string;
    readonly allow: string;
    readonly deny: string;
    readonly exportPins: string;
    readonly clearStored: string;
    readonly keepStored: string;
    /** The sentence that replaces `Clear stored pins` until it is confirmed or kept. */
    readonly clearConfirm: string;
    /** The reasons a button cannot act, visible and described by the disabled control. */
    readonly reasons: {
      readonly exportDisabled: string;
      readonly blankLabel: string;
      readonly notExportable: string;
      /** A pin whose policy cannot be put in the Simulator: its body does not decode, or its name is not declared. */
      readonly notOpenable: string;
    };
  };
  /** The export block's labels; its sentences are `exportTestText`'s (ADR-QD-247, BEH-QD-1003). */
  readonly exportTest: {
    /** The Inspector's fifth sub-view tab. */
    readonly tab: string;
    readonly copy: string;
    readonly select: string;
    /** Closes the Pins export block. */
    readonly hide: string;
  };
  /** The Policies tab's view segment and the Diff view's labels; its sentences are `policyDiffText`'s (ADR-QD-247, BEH-QD-1009). */
  readonly diff: {
    /** The segment group's label, then its three buttons. */
    readonly policyView: string;
    readonly tree: string;
    readonly json: string;
    readonly diff: string;
    /** Why `Diff` cannot be chosen: the visible reason beside the segment, and how to make it available, which the button is described by too. */
    readonly unavailable: {
      readonly visible: string;
      readonly remedy: string;
    };
    readonly run: string;
    readonly stop: string;
    /** The earlier-revision select's label. */
    readonly compareWith: string;
    /** `Show both explanations` while they are hidden, `Hide both explanations` while they show. */
    readonly explanations: (open: boolean) => string;
    /** `Show all {total} subjects` beside a row that names eight, `Hide subjects` once it names all. */
    readonly subjects: (open: boolean, total: number) => string;
    /** `Show changed nodes ({count})` while they are hidden, `Hide changed nodes` while they show. */
    readonly changedNodes: (open: boolean, count: number) => string;
    /** The two column headings of an opened draft explanation. */
    readonly loaded: string;
    readonly draft: string;
  };
  /** The coverage controls' labels and the never-asked heading; its sentences are `coverageText`'s (ADR-QD-247, BEH-QD-1016). */
  readonly coverage: {
    /** The toolbar toggle, Tree view only. */
    readonly toggle: string;
    /** The source segment's group label, then its two buttons. */
    readonly sourceGroup: string;
    readonly recorded: string;
    readonly pins: string;
    /** The reset button, and the inline confirmation's button that keeps the counts. */
    readonly reset: string;
    readonly keep: string;
    /** The Roles tab section's heading. */
    readonly neverAsked: string;
  };
  /** The replay section's labels; its heading and sentences are `impactReplayText`'s (ADR-QD-247, BEH-QD-1013). */
  readonly replay: {
    readonly run: string;
    readonly stop: string;
    /** The heading over the scope lines. */
    readonly covers: string;
    /** `Show both explanations` while they are hidden, `Hide both explanations` while they show: a flip row's disclosure. */
    readonly explanations: (open: boolean) => string;
    /** The two column headings of an opened flip: the record's own explanation and the draft's. */
    readonly recorded: string;
    readonly draft: string;
  };
  /**
   * The chip editors' labels: the accessible names of a field's input and of one of its chips' remove buttons, which the Simulator's
   * subject card and the typed-subject cards of the Access and Sandbox tabs share (WR-B-07).
   */
  readonly fields: {
    /** `Add {field label}`, the accessible name of a field's input. */
    readonly add: (label: string) => string;
    /** `Remove {chip}`, the accessible name of a chip's remove button. */
    readonly remove: (name: string) => string;
    /** The word before the input of a field that was stated to hold nothing. */
    readonly none: string;
  };
  /**
   * The Access tab's labels: its tab, the view segment, the question form and the source line. Its sentences, which read model
   * values, are `matrixText`'s and `whoCanText`'s (ADR-QD-248, BEH-QD-1022).
   */
  readonly access: {
    /** The tab's label; it carries no count. */
    readonly tab: string;
    /** The view segment's group label, then its two buttons. */
    readonly viewGroup: string;
    readonly matrixView: string;
    readonly whoCanView: string;
    /** `Edit question` while the form is hidden, `Hide question` while it shows. */
    readonly editQuestion: (open: boolean) => string;
    /** The question form's labels, one form shared by both views. */
    readonly form: {
      readonly policy: string;
      /** The policy option that names the Simulator's inline policy. */
      readonly inlinePolicy: string;
      readonly candidates: string;
      readonly declaredRoles: string;
      /** The role toggle for the subjects that hold no role. */
      readonly noRole: string;
      readonly typedSubjects: string;
      /** A typed subject's card: its heading and the label of its id field. */
      readonly subjectHeading: string;
      readonly subjectId: string;
      /** `Remove {name}`, the accessible name of a chip's remove button. */
      readonly removeItem: (name: string) => string;
      readonly addSubject: string;
      readonly addSimulatorSubject: string;
      readonly removeSubject: string;
      readonly directoryHeading: string;
      readonly directoryToggle: string;
      /** `Load directory subjects`, and `Reload directory subjects` once they are loaded. */
      readonly loadDirectory: (loaded: boolean) => string;
      readonly actions: string;
      readonly addAction: string;
      readonly resources: string;
      readonly addResource: string;
      readonly observedResources: string;
    };
    /** The source segment's group label, then its three buttons. */
    readonly source: {
      readonly group: string;
      readonly fixtures: string;
      readonly snapshot: string;
      readonly live: string;
    };
    /** The fault summary beside the source, and the disclosure of the list it summarises. */
    readonly faults: {
      /** `no faults`, `1 port fault`, `3 port faults`. */
      readonly summary: (armed: number) => string;
      readonly toggle: (open: boolean) => string;
    };
  };
  /** The matrix view's buttons, axes and grid names; its sentences are `matrixText`'s (ADR-QD-248, BEH-QD-1022). */
  readonly matrix: {
    /** `Run matrix`, and `Run matrix live` while the source is Live. */
    readonly run: (live: boolean) => string;
    readonly stop: string;
    /** The tags beside the summary: a stopped run's grid, and a result the question has moved on from. */
    readonly partial: string;
    readonly stale: string;
    /** The axes segment's group label, then its two buttons. */
    readonly axesGroup: string;
    readonly actionsAxis: string;
    readonly fieldsAxis: string;
    /** The axis selects' labels. */
    readonly resource: string;
    readonly action: string;
    /** The grid's corner header. */
    readonly corner: string;
    /** The grid's accessible name on the actions axis, and on the fields axis. */
    readonly gridName: (policy: string, resource: string) => string;
    readonly fieldsGridName: (action: string, resource: string) => string;
  };
  /** The who-can view's buttons; its sentences are `whoCanText`'s (ADR-QD-248, BEH-QD-1027). */
  readonly whoCan: {
    /** `Run who can`, and `Run who can live` while the source is Live. */
    readonly run: (live: boolean) => string;
    readonly stop: string;
    /** The run row's two selects. */
    readonly action: string;
    readonly resource: string;
  };
  /**
   * The fault list's labels, and the status strip's button; the sentences are `faultsText`'s (ADR-QD-248, BEH-QD-1032).
   * The toolbar's summary and disclosure are `access.faults`'.
   */
  readonly faults: {
    /** The strip's button, `Reset faults`. */
    readonly reset: string;
    /** A row's segment group label, `Fault for {port}`. */
    readonly group: (port: string) => string;
    /** The segment's five buttons: no fault, then one per fault kind. */
    readonly none: string;
    readonly fail: string;
    readonly kill: string;
    readonly timeout: string;
    readonly slow: string;
    /** The duration select's label: where a `Timeout` waits (`after`) and how late a `Slow` answers (`by`). */
    readonly after: string;
    readonly by: string;
  };
  /**
   * The Sandbox tab's labels; its sentences are `sandboxText`'s (ADR-QD-248, BEH-QD-1038).
   * The banner's region name and the lens popover's hold labels are here; the Log's lane labels are `lane`.
   */
  readonly sandbox: {
    /** The tab's label; its count, `on`, is the tablist's while a sandbox is active. */
    readonly tab: string;
    readonly start: string;
    readonly reset: string;
    /** The banner's region name, the landmark a screen reader's list reaches while a sandbox is on. */
    readonly bannerRegion: string;
    /** The subject segment's group label, then its two buttons: `Yourself` and `Another subject`. */
    readonly decideAs: string;
    readonly yourself: string;
    readonly anotherSubject: string;
    /**
     * The subject select's label, its option groups (the directory's only under the who-can grant), the option that opens the shared
     * subject card, and a pinned subject's option, `{id} (pin: {label})`, which the banner and the lane say the same way.
     */
    readonly subject: string;
    readonly declaredRoles: string;
    readonly typedSubjects: string;
    readonly pinnedSubjects: string;
    readonly directorySubjects: string;
    readonly typeSubject: string;
    readonly pinned: (id: string, label: string) => string;
    /** The source segment's group label, then its two buttons. */
    readonly source: string;
    readonly fixtures: string;
    readonly snapshot: string;
    /** The button of the lane line, which shows the lane in the Log. */
    readonly showLane: string;
    /** A hold row's segment group label, `Hold for {question}`, then its three buttons. */
    readonly holdGroup: (question: string) => string;
    readonly notHeld: string;
    readonly pending: string;
    readonly rechecking: string;
    /** The tag that marks a decision, a note or an origin line as the sandbox's. */
    readonly tag: string;
    /** The lens popover's two hold buttons, and the one that releases a held question. */
    readonly holdPending: string;
    readonly holdRechecking: string;
    readonly releaseHold: string;
  };
  /** The Log's source segment: it is present only while the sandbox lane holds a decision (ADR-QD-248, BEH-QD-1035). */
  readonly lane: {
    /** The segment's group label, then its two buttons; the lane's button carries its count. */
    readonly group: string;
    readonly page: string;
    readonly lane: string;
  };
}

/** `one` for exactly one, else `many`. */
const plural = (count: number, one: string, many: string): string => (count === 1 ? one : many);

/** The first line of a reason, which can carry a whole cause. */
const firstLine = (reason: string): string => reason.split("\n", 1)[0]?.trim() ?? "";

/** The disclosure of two explanations side by side: the Changes tab's words, and the Diff view's. */
const explanationsDisclosure = (open: boolean): string => (open ? "Hide both explanations" : "Show both explanations");

const fallback = (unshown: number): string =>
  `${unshown.toLocaleString("en-US")} ${plural(unshown, "component could", "components could")} not be shown as ${plural(unshown, "it", "they")} ${plural(unshown, "was", "were")}`;

export const dockText: DockText = {
  panels: panelText,
  views: viewText,
  log: { pause: "Pause", clearView: "Clear view" },
  logCounts: ({ decisions, denies, errors, orphans }) =>
    `${decisions.toLocaleString("en-US")} decisions · ${denies.toLocaleString("en-US")} denied · ${errors.toLocaleString("en-US")} errors${
      orphans === 0 ? "" : ` · ${orphans.toLocaleString("en-US")} unattached`
    }`,
  logWaiting: "Waiting for the first decision.",
  simulator: {
    ran: (verdict, sweep) => `${sweep ? "What if" : "Simulation"} finished: ${verdict}.`,
    refused: (source) => `Nothing was run: ${source} cannot be used.`,
    clocks: { live: "Live clock", deterministic: "Deterministic clock" },
    pairs: "Pairs",
    run: "Run",
    whatIf: "What if",
    onlyChanged: "Only what changed",
  },
  explorer: { simplify: "Simplify", cancel: "Cancel", apply: "Apply", load: "Load" },
  guards: {
    invalidateAll: "Invalidate all",
    highlight: (count) => `Highlight ${count.toLocaleString("en-US")}`,
    highlightNone: "none of these guards has an element to point at",
  },
  inspector: { replayInSimulator: "Replay in simulator" },
  strip: {
    stream: {
      connecting: "stream · connecting",
      connected: "stream · connected",
      refused: (status) => `stream · refused ${status}`,
      reconnecting: "stream · reconnecting",
    },
  },
  verdicts: {
    Allow: "ALLOW",
    Deny: "DENY",
    Error: "ERROR",
    // Not "UNKNOWN": the row is an obligation outcome whose decision never arrived, and naming what it is beats naming what is missing.
    Unknown: "NO DECISION",
  },
  nodeStates: { Allowed: "ALLOW", Denied: "DENY", NeverResolved: "NOT REACHED" },
  resourceText: (resource) => {
    const id = resource["id"];
    return typeof id === "string" ? id : Object.keys(resource).join(", ");
  },
  ids: { evaluation: "evaluation", trace: "trace", span: "span", separator: " · ", erased: "erased:" },
  changes: {
    noComparison: {
      title: "No comparison yet.",
      body: "Mark one log row as point A, then compare a later row with it. Every question whose decision changed between the two points is listed here, with both explanations.",
      fix: "Fix: in the Log, focus a row and press m to mark it as point A, then focus a later row and press c to compare. The Mark as point A and Compare with A buttons do the same.",
    },
    flipped: "flipped",
    orphanRow: "an obligation outcome with no decision",
    marked: (row, evaluationId) => ({
      title: "Point A is marked.",
      body: `Point A is ${row}, evaluation ${evaluationId}.`,
      fix: "Fix: select a later row in the Log and press c, or choose Compare with A.",
    }),
    disclosure: explanationsDisclosure,
    openInInspector: (point) => `Open ${point} in inspector`,
    clearPoints: "Clear points",
    scopeHeading: "what this covers",
    bothExplanations: "Both explanations",
    at: (point) => `At ${point}`,
  },
  points: {
    announcements: {
      marked: "Point A marked.",
      cleared: "Point A cleared.",
      needsA: "Mark a row as point A first.",
      otherThanA: "Select a row other than point A.",
    },
    reasons: {
      noRow: "Select a row first.",
      needsA: "Mark point A first.",
      otherThanA: "Select another row.",
    },
    markLabel: (isPointA) => (isPointA ? "Clear point A" : "Mark as point A"),
    compareLabel: "Compare with A",
  },
  rawJson: {
    lead: "The record exactly as this dock's sink received it, after its redaction.",
    blockLabel: "Raw JSON of this record",
    notEncodable: (reason) => `This record cannot be encoded: ${reason}.`,
    copyButton: "Copy raw JSON",
    selectButton: "Select JSON",
    copy: {
      copied: "Raw JSON copied.",
      unavailable: "Copying is not available on this page. Select JSON, then copy it with your keyboard or menu.",
      refused: "The browser refused the copy. Select JSON, then copy it with your keyboard or menu.",
    },
  },
  page: {
    pause: "Pause page here",
    resume: "Resume page",
    notRecorded:
      "The page's state was not recorded for this row: it arrived before recording started, or its state was dropped to make room.",
    lensPaused: "The page is paused. Resume it to use the lens.",
    resumed: "Page resumed.",
    fallback,
    paused: (time, unshown) => `Page paused at ${time}${unshown > 0 ? `; ${fallback(unshown)}` : ""}.`,
    failed: (reason) => `The page could not be paused: ${firstLine(reason)}.`,
  },
  trace: { columns: ["step", "starts", "takes", "outcome"] },
  subViews: { whyNot: "Why not", explanation: "Explanation", trace: "Trace", rawJson: "Raw JSON" },
  joins: {
    cause: "cause",
    copyTrace: "Copy for Effect DevTools",
    copyTraceDescription:
      "Effect DevTools receives this trace when the app that made the decision provides Effect's DevTools layer.",
    copy: {
      copied: "Trace id copied. In Effect DevTools, open the Tracer and find the trace with this id.",
      unavailable: "Copying is not available on this page. Select the trace id, then copy it with your keyboard or menu.",
      refused: "The browser refused the copy. Select the trace id, then copy it with your keyboard or menu.",
    },
    selectTrace: "Select trace id",
    cell: CausedBy.$match({
      Command: ({ name, path }) => `${name} (${path})`,
      NoCommandRecorded: () => "none recorded",
      NotRecording: () => "not covered",
      Untraced: () => "no trace",
    }),
    description: CausedBy.$match({
      Command: ({ name, path }) => `caused by Command ${name} (${path})`,
      NoCommandRecorded: () => "no recorded command began this trace",
      NotRecording: () =>
        "the command index does not cover this decision: it started after it, or dropped its oldest entries to make room",
      Untraced: () => "this decision carries no trace id, so no command can be joined to it",
    }),
  },
  pins: {
    tab: "Pins",
    pinQuestion: "Pin question",
    updatePin: "Update pin",
    editing: (label) => `Editing pin: ${label}`,
    openInSimulator: "Open in Simulator",
    copyAsTest: "Copy as test",
    renamePin: "Rename pin",
    removePin: "Remove pin",
    pinLabel: "Pin label",
    saveLabel: "Save label",
    keepOldLabel: "Keep old label",
    expectation: "Expectation",
    none: "None",
    allow: "Allow",
    deny: "Deny",
    exportPins: "Export pins",
    clearStored: "Clear stored pins",
    keepStored: "Keep stored pins",
    clearConfirm: "Clear the stored pins? This deletes them from this browser and cannot be undone.",
    reasons: {
      exportDisabled: "No pin has an expectation yet. Set one to Allow or Deny to export it.",
      blankLabel: "A pin needs a label.",
      notExportable: "This pin cannot be exported: its policy is not resolved.",
      notOpenable: "This pin cannot be opened in the Simulator: its policy is not resolved.",
    },
  },
  exportTest: {
    tab: "Test",
    copy: "Copy as test",
    select: "Select test",
    hide: "Hide test",
  },
  diff: {
    policyView: "Policy view",
    tree: "Tree",
    json: "JSON",
    diff: "Diff",
    unavailable: {
      visible: "Needs a draft or a second revision.",
      remedy: "Load or simplify a draft to compare it.",
    },
    run: "Run the diff",
    stop: "Stop the diff",
    compareWith: "Compare with",
    explanations: explanationsDisclosure,
    subjects: (open, total) => (open ? "Hide subjects" : `Show all ${total.toLocaleString("en-US")} subjects`),
    changedNodes: (open, count) => (open ? "Hide changed nodes" : `Show changed nodes (${count.toLocaleString("en-US")})`),
    loaded: "Loaded",
    draft: "Draft",
  },
  coverage: {
    toggle: "Coverage",
    sourceGroup: "Coverage from",
    recorded: "Recorded decisions",
    pins: "Asserted pins",
    reset: "Reset coverage",
    keep: "Keep coverage counts",
    neverAsked: "Never asked this session",
  },
  replay: {
    run: "Replay decisions",
    stop: "Stop replay",
    covers: "what this covers",
    explanations: explanationsDisclosure,
    recorded: "Recorded",
    draft: "Draft",
  },
  fields: {
    add: (label) => `Add ${label}`,
    remove: (name) => `Remove ${name}`,
    none: "none",
  },
  access: {
    tab: "Access",
    viewGroup: "Access view",
    matrixView: "Matrix",
    whoCanView: "Who can",
    editQuestion: (open) => (open ? "Hide question" : "Edit question"),
    form: {
      policy: "Policy",
      inlinePolicy: "The Simulator's policy (inline)",
      candidates: "candidates",
      declaredRoles: "Declared roles",
      noRole: "No role",
      typedSubjects: "Typed subjects",
      subjectHeading: "subject",
      subjectId: "id",
      removeItem: (name) => `Remove ${name}`,
      addSubject: "Add subject",
      addSimulatorSubject: "Add the Simulator's subject",
      removeSubject: "Remove subject",
      directoryHeading: "Directory subjects",
      directoryToggle: "Directory subjects",
      loadDirectory: (loaded) => (loaded ? "Reload directory subjects" : "Load directory subjects"),
      actions: "Actions",
      addAction: "Add action",
      resources: "Resources",
      addResource: "Add resource",
      observedResources: "Observed resources",
    },
    source: { group: "Source", fixtures: "Fixtures", snapshot: "Snapshot", live: "Live" },
    faults: {
      summary: (armed) => (armed === 0 ? "no faults" : `${armed.toLocaleString("en-US")} ${plural(armed, "port fault", "port faults")}`),
      toggle: (open) => (open ? "Hide port faults" : "Show port faults"),
    },
  },
  matrix: {
    run: (live) => (live ? "Run matrix live" : "Run matrix"),
    stop: "Stop matrix",
    partial: "partial",
    stale: "stale",
    axesGroup: "Matrix axes",
    actionsAxis: "Actions",
    fieldsAxis: "Fields",
    resource: "Resource",
    action: "Action",
    corner: "subject",
    gridName: (policy, resource) => `Permissions of ${policy} on ${resource}, by subject and action`,
    fieldsGridName: (action, resource) => `Fields of ${action} on ${resource}, by subject`,
  },
  whoCan: {
    run: (live) => (live ? "Run who can live" : "Run who can"),
    stop: "Stop who can",
    action: "Action",
    resource: "Resource",
  },
  faults: {
    reset: "Reset faults",
    group: (port) => `Fault for ${port}`,
    none: "None",
    fail: "Fail",
    kill: "Kill",
    timeout: "Timeout",
    slow: "Slow",
    after: "after",
    by: "by",
  },
  sandbox: {
    tab: "Sandbox",
    start: "Start sandbox",
    reset: "Reset sandbox",
    bannerRegion: "Devtools sandbox",
    decideAs: "Decide as",
    yourself: "Yourself",
    anotherSubject: "Another subject",
    subject: "Subject",
    declaredRoles: "Declared roles",
    typedSubjects: "Typed subjects",
    pinnedSubjects: "Pinned subjects",
    directorySubjects: "Directory subjects",
    typeSubject: "Type a subject",
    pinned: (id, label) => `${id} (pin: ${label})`,
    source: "Source",
    fixtures: "Fixtures",
    snapshot: "Snapshot",
    showLane: "Show sandbox lane",
    holdGroup: (question) => `Hold for ${question}`,
    notHeld: "Not held",
    pending: "Pending",
    rechecking: "Rechecking",
    tag: "SANDBOX",
    holdPending: "Hold Pending",
    holdRechecking: "Hold Rechecking",
    releaseHold: "Release hold",
  },
  lane: {
    group: "Log source",
    page: "Page",
    lane: "Sandbox lane",
  },
};
