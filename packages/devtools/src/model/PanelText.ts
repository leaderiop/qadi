/**
 * The words the dock's shell, Log, Inspector, Policies, Roles, Services, Guards and Simulator panels paint: one place for
 * every label, accessible name, sentence and card they used to spell in place (INV-QD-478, ADR-QD-246 f, ADR-QD-248
 * section i.).
 *
 * `dockText.panels` carries them, so the CLI and an MCP server read the same words as the island. A sentence that holds
 * markup is a few segments the panel puts around its element (`lead`, then a `<code>`, then `tail`), so no panel owns a
 * word and every text is the one the pre-phase tests pin. A sentence built from values takes them and nothing else.
 * The island's `dock-panel-words` house-style rule reads every file under `dock/` and refuses a word written there.
 */

/** A sentence around one inline `<code>`: the panel draws `lead`, the element, then `tail`. */
interface AroundCode {
  readonly lead: string;
  readonly code: string;
  readonly tail: string;
}

/** A flag's marker: its visible text and the sentence a screen reader gets. */
interface FlagText {
  readonly text: string;
  readonly label: string;
}

export interface PanelText {
  /** The note a Guards or Services tab draws while the diagnostics poll has started and read nothing. */
  readonly diagnosticsNotice: { readonly lead: string; readonly body: string };
  /** The pill, the toolbar and the frame of the open dock. */
  readonly shell: {
    readonly pillMark: string;
    readonly mark: string;
    readonly tablist: string;
    readonly region: string;
    readonly resize: string;
    readonly lens: string;
    readonly theme: (theme: string) => string;
    readonly collapse: string;
    /** The pill's accessible name, from its counts, its drop short form (if any) and the toggle hint, each already formatted. */
    readonly pillName: (parts: {
      readonly allowed: string;
      readonly denied: string;
      readonly failed: string;
      readonly dropped: string | undefined;
      readonly hint: string;
    }) => string;
  };
  /** The Log's toolbar, grid, cards and jump button. */
  readonly log: {
    readonly filter: string;
    readonly filterName: string;
    readonly filterPlaceholder: string;
    /** The environment and verdict segments: each group's label, and the label of the option that takes no filter. */
    readonly environmentGroup: string;
    readonly environmentAll: string;
    readonly verdictGroup: string;
    readonly verdictAny: string;
    readonly point: (point: string) => string;
    readonly erased: string;
    readonly grid: string;
    readonly jumpToLatest: (newer: number) => string;
    readonly fix: (fix: string) => string;
    readonly filteredEmpty: string;
    readonly clearFilters: string;
  };
  /** The Fields and obligations panels both the Inspector and the Simulator draw. */
  readonly decision: {
    readonly visibleFields: string;
    readonly everyField: string;
    readonly noFields: string;
    readonly advisory: string;
    readonly binding: string;
  };
  /** The Inspector's headings and notes. */
  readonly inspector: {
    readonly subViews: string;
    readonly noSelection: string;
    readonly evicted: string;
    readonly obligations: string;
    readonly orphanQuestion: (question: {
      readonly subjectId: string;
      readonly action: string | undefined;
      readonly resourceId: string | undefined;
    }) => string;
    readonly orphanNote: string;
    readonly withheld: string;
    readonly failure: string;
    readonly explanation: string;
    readonly traceUndisclosed: string;
    readonly cache: string;
    readonly noCache: string;
    readonly cached: (cache: string) => string;
    /** The sentence under the obligations of an allow: the outcome not yet reported, or the one reported. */
    readonly obligationUnreported: string;
    readonly obligationReported: (outcome: string) => string;
  };
  /** The trace view's mode toggle and the sequence's scroller. */
  readonly traceView: {
    readonly waterfall: string;
    readonly sequence: string;
    readonly group: string;
    readonly scroller: string;
  };
  /** The Policies explorer's depth line, JSON box, empty card and evicted line. */
  readonly explorer: {
    readonly depth: (depth: number, bound: number) => string;
    readonly overBound: string;
    readonly jsonName: string;
    readonly empty: AroundCode;
    readonly evicted: (label: string) => string;
    /** What a simplification preview says of the tree: it would change it, or it is already as simple as it gets. */
    readonly simplifies: string;
    readonly simplest: string;
  };
  /** One node of a policy tree. */
  readonly tree: {
    readonly when: (effect: string) => string;
    readonly neverResolved: string;
    readonly undetermined: string;
    readonly exposing: (fields: ReadonlyArray<string>) => string;
  };
  /** The Guards tab: the registry's and the questions' notes, the hydration block's labels. */
  readonly questions: {
    readonly noCountsYet: string;
    readonly gatesAbsent: string;
    readonly gatesEmpty: string;
    readonly notKeyable: FlagText;
    readonly collided: FlagText;
    readonly showDecision: string;
    readonly noResource: string;
    readonly nothingMounted: string;
    readonly registryThrew: (reason: string) => string;
    readonly absent: {
      readonly lead: string;
      readonly questions: string;
      readonly usually: string;
      readonly asked: string;
      readonly tail: string;
    };
    readonly empty: string;
    readonly questionsThrew: (reason: string) => string;
    readonly dehydrated: string;
    readonly seeded: string;
    readonly rechecked: string;
    readonly mismatched: string;
    readonly unwired: {
      readonly lead: string;
      readonly diagnostics: string;
      readonly toSample: string;
      readonly hydration: string;
      readonly resultOf: string;
      readonly activity: string;
      readonly tail: string;
    };
    readonly keying: { readonly lead: string; readonly question: string; readonly body: string };
    readonly hydrationHeading: string;
  };
  /** The Roles tab. */
  readonly roles: {
    readonly empty: AroundCode;
    readonly evicted: (name: string) => string;
    readonly counts: (own: number, inherited: number) => string;
    readonly own: (own: number) => string;
    readonly repeated: string;
    readonly permissions: string;
    readonly cycleNote: string;
  };
  /** The Services tab. */
  readonly services: {
    readonly uncollected: {
      readonly lead: string;
      readonly portCalls: string;
      readonly from: string;
      readonly collect: string;
      readonly tail: string;
    };
    readonly cacheName: string;
    readonly cacheNote: string;
    readonly notHanded: {
      readonly lead: string;
      readonly layer: string;
      readonly or: string;
      readonly wiring: string;
      readonly tail: string;
    };
    readonly failed: (reason: string) => string;
    readonly region: string;
    readonly heading: string;
    readonly scope: string;
  };
  /** The Simulator tab. */
  readonly simulator: {
    readonly refusedHeading: (choice: string) => string;
    readonly refusedNote: string;
    readonly owedNote: string;
    readonly result: string;
    readonly stale: string;
    readonly failed: string;
    readonly failedName: string;
    readonly baseline: string;
    readonly baselineOf: (evaluationId: string) => string;
    readonly unseeded: string;
    readonly policy: string;
    readonly check: string;
    readonly subject: string;
    readonly subjectId: string;
    readonly action: string;
    readonly resource: string;
    readonly resourcePlaceholder: string;
    readonly fixtures: string;
    readonly fixturesNote: string;
    readonly empty: {
      readonly lead: string;
      readonly code: string;
      readonly mid: string;
      readonly tail: string;
    };
  };
  /** The What if table. */
  readonly whatIf: {
    readonly title: string;
    readonly recovered: string;
    readonly noChange: string;
    readonly skipped: string;
    readonly empty: string;
    readonly columns: readonly [edit: string, verdict: string, changed: string];
  };
  /** The guard popover's remaining labels. */
  readonly popover: {
    readonly why: string;
    readonly closeName: string;
    readonly close: string;
  };
}

export const panelText: PanelText = {
  diagnosticsNotice: {
    lead: "Waiting for the first sample.",
    body: "Diagnostics has started and has not read anything yet. This screen fills in when the first sample arrives.",
  },
  shell: {
    pillMark: "qadi",
    mark: "◆ qadi",
    tablist: "Qadi devtools sections",
    region: "Qadi devtools",
    resize: "Resize dock",
    lens: "Lens",
    theme: (theme) => `Theme: ${theme}`,
    collapse: "Collapse to pill",
    pillName: ({ allowed, denied, failed, dropped, hint }) =>
      `Qadi devtools: ${allowed} allowed, ${denied} denied, ${failed} failed${dropped === undefined ? "" : `, ${dropped}`}. Open with ${hint}.`,
  },
  log: {
    filter: "filter",
    filterName: "Filter decisions",
    filterPlaceholder: "subject, action, resource…",
    environmentGroup: "Environment",
    environmentAll: "All",
    verdictGroup: "Verdict",
    verdictAny: "Any",
    point: (point) => `point ${point}, `,
    erased: " (erased)",
    grid: "Decisions",
    jumpToLatest: (newer) => `Jump to latest · ${newer} new`,
    fix: (fix) => `Fix: ${fix}`,
    filteredEmpty: "No decision matches this filter.",
    clearFilters: "Clear filters",
  },
  decision: {
    visibleFields: "visible fields",
    everyField: "every field",
    noFields: "no fields",
    advisory: "advisory",
    binding: "binding",
  },
  inspector: {
    subViews: "Decision views",
    noSelection: "Select a decision to inspect it.",
    evicted: "That decision has scrolled out of the log — the buffer is bounded, and it was dropped to make room.",
    obligations: "obligations",
    orphanQuestion: ({ subjectId, action, resourceId }) =>
      `for subject ${subjectId}${action === undefined ? "" : `, action ${action}`}${resourceId === undefined ? "" : `, resource ${resourceId}`}`,
    orphanNote:
      "An obligation outcome arrived for this evaluation, but the decision it belongs to never did — so there is nothing to explain. It is kept because a duty that was refused turned someone's allow into an error.",
    withheld: "withheld",
    failure: "error — no verdict was reached",
    explanation: "explanation",
    traceUndisclosed: "Trace not disclosed below the root. This decision was hydrated from a payload that did not carry one.",
    cache: "cache",
    noCache: "no cache was consulted",
    cached: (cache) => `${cache} — a hit and a miss produce the same verdict, trace and fields`,
    obligationUnreported:
      "Outcome not yet reported. An undischarged binding duty turns this allow into a refusal at the enforcement boundary.",
    obligationReported: (outcome) =>
      `Gate outcome: ${outcome}. Per-duty state is not observable — a handler receives the whole set and reports once.`,
  },
  traceView: {
    waterfall: "Waterfall",
    sequence: "Sequence",
    group: "Trace view",
    scroller: "Sequence of port calls",
  },
  explorer: {
    depth: (depth, bound) => `depth ${depth} of ${bound}`,
    overBound: "— deeper than the default bound; `evaluate` would raise PolicyTooDeep",
    jsonName: "Policy JSON",
    empty: {
      lead: "No policies to show. This rail lists what the log has seen, so it fills as decisions arrive — pass a",
      code: "catalogue",
      tail: "to name policies that have not run yet.",
    },
    evicted: (label) => `${label} is no longer in the log`,
    simplifies: "simplification would collapse or flatten this tree",
    simplest: "already as simple as this policy gets",
  },
  tree: {
    when: (effect) => `${effect.toLowerCase()} when`,
    neverResolved: "never resolved",
    undetermined: "could not be established",
    exposing: (fields) => `exposing only ${fields.join(", ")}`,
  },
  questions: {
    noCountsYet: "no counts read yet.",
    gatesAbsent:
      "No live guards were handed to the dock. Pass gates — usually atoms.gates, from @qadi/react — to list who is asking.",
    gatesEmpty: "No guard is registered. Pass instrument to QadiProvider to let them say that they exist.",
    notKeyable: { text: "not keyable", label: "not keyable: joins no question" },
    collided: { text: "hash collision", label: "hash collision: these guards may ask different questions" },
    showDecision: "Show decision",
    noResource: "no resource",
    nothingMounted: "asked, nothing mounted",
    registryThrew: (reason) => `The registry handed to the dock threw, so who is asking cannot be shown: ${reason}`,
    absent: {
      lead: "No atom set was handed to the dock. Pass",
      questions: "questions",
      usually: "— usually",
      asked: "atoms.asked()",
      tail: "— to list what has been asked.",
    },
    empty: "Nothing has been asked yet. A question appears here the first time a component reads its decision.",
    questionsThrew: (reason) => `The questions handed to the dock threw, so what has been asked cannot be shown: ${reason}`,
    dehydrated: "dehydrated",
    seeded: "seeded",
    rechecked: "re-checked",
    mismatched: "mismatched",
    unwired: {
      lead: "no counts read. Pass",
      diagnostics: "diagnostics={{}}",
      toSample: "to sample them, or",
      hydration: "hydration",
      resultOf: "— the result of",
      activity: "hydrationActivity",
      tail: ", which needs no wiring — to fill this in.",
    },
    keying: {
      lead: "One row per",
      question: "question",
      body: ", not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.",
    },
    hydrationHeading: "hydration",
  },
  roles: {
    empty: {
      lead: "No roles to show. A role is a value your application holds, not something the log can observe — pass one through the",
      code: "catalogue",
      tail: "prop.",
    },
    evicted: (name) => `${name} is no longer in the list`,
    counts: (own, inherited) => `${own} own · ${inherited} inherited`,
    own: (own) => `${own} own`,
    repeated: "already reached above",
    permissions: "permissions",
    cycleNote:
      "A by-value role cannot express a cycle, so there is no cycle check to report here. Cycles are only representable through name-referenced definitions, and `resolveRoleGraph` refuses those.",
  },
  services: {
    uncollected: {
      lead: "What each call asked is not shown — pass",
      portCalls: "portCalls",
      from: "from",
      collect: "collectPortCalls",
      tail: "to read it from the spans.",
    },
    cacheName: "DecisionCache",
    cacheNote:
      "Bounded by capacity and evicted by insertion order — there is no time-to-live. Flushing a cache differs from clearing this panel's log.",
    notHanded: {
      lead: "No layer was handed to the dock, so which implementation is behind each port cannot be shown. Pass",
      layer: "diagnostics={{ layer }}",
      or: ", or a",
      wiring: "wiring",
      tail: "report read elsewhere.",
    },
    failed: (reason) =>
      `The layer handed to the dock failed to build, so which implementation is behind each port cannot be shown: ${reason}`,
    region: "Wired services",
    heading: "Services",
    scope:
      "Call counts are process-wide aggregates — not per request, and not per decision. Correlating a call with one evaluation would mean threading a collector through the evaluator, which risks the short-circuit guarantee for a debug view. The listed calls are read from spans instead, and are the recent ones rather than all of them.",
  },
  simulator: {
    refusedHeading: (choice) => `nothing was run — ${choice} cannot be used`,
    refusedNote:
      "The simulator does not answer from another source in its place. Choose one that is available, or have the host supply what this one needs.",
    owedNote:
      "Owed, and undischarged: a simulation runs no obligation handler, so nothing here was attempted. A binding duty left undischarged turns this allow into a refusal at the enforcement boundary.",
    result: "result",
    stale: "stale — the form has changed since this ran",
    failed: "the simulation itself failed",
    failedName: "Why the simulation failed",
    baseline: "baseline",
    baselineOf: (evaluationId) => `baseline ${evaluationId}`,
    unseeded: "seeded from a logged row — these are yours to supply",
    policy: "Policy",
    check: "check",
    subject: "subject",
    subjectId: "id",
    action: "action",
    resource: "resource",
    resourcePlaceholder: '{"id": "doc-1"}',
    fixtures: "fixtures — what the ports would answer",
    fixturesNote:
      "Edges, events and signatures are attributed to the subject above, and the ones naming it follow a rename; one naming somebody else is shown in full and stays. A port left empty answers the way an unwired one does, so a policy that needs it denies for the reason a misconfigured deployment would.",
    empty: {
      lead: "Nothing to simulate yet. This screen runs a policy against a subject you describe, and it takes its policies from what the log has seen, so it fills up while decisions arrive. Pass a",
      code: "catalogue",
      mid: "to name policies that have not run yet, or open a decision and choose",
      tail: ".",
    },
  },
  whatIf: {
    title: "what if",
    recovered: "decided, where the unedited input could not",
    noChange: "no change",
    skipped: "no remedy could be built for",
    empty: "Nothing to vary. This subject holds no grant to drop, and the policy names nothing that could be supplied.",
    columns: ["edit", "verdict", "what changed"],
  },
  popover: {
    why: "Why:",
    closeName: "Close guard details",
    close: "Close",
  },
};
