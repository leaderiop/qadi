// @ts-check
/**
 * What the playground shows of an outcome: card copy, panel text and preset text, as plain data (PLAY-01).
 *
 * The build-time render in `playground.astro` and the live render in `page.js` both read an outcome through
 * these functions, so the page a visitor sees before any script runs and the page after a run cannot disagree
 * about a word. It imports nothing from `effect` or `@qadi/core` (only the engine's JSDoc types), so the main
 * thread stays free of both, and it decides nothing: every verdict, trace and explanation is core's own.
 * Nothing here sorts: visible fields, obligations and the trace keep core's order.
 */

/**
 * @typedef {object} VerdictView
 * @property {"allow" | "deny" | "refused" | "failed" | "loading" | "running" | "stopped" | "crashed" | "not-loaded"} state The `data-state` the CSS keys off.
 * @property {string} word
 * @property {string} detail
 * @property {string | undefined} mono Engine text, shown in a mono block; `undefined` hides the block.
 * @property {string | undefined} caption `undefined` hides the caption.
 */

/**
 * @typedef {object} PanelsView
 * @property {string} explanation
 * @property {string} trace
 * @property {string | undefined} visibleFields `undefined` omits the Visible fields row.
 * @property {string | undefined} obligations `undefined` omits the Obligations row.
 */

/** Shown in Explanation and Trace when a run produced no decision, so a panel is never blank. */
export const NO_DECISION = "No decision was made, so there is nothing to show.";

/** The caption of the build-time render, until the first live run. */
export const BUILT_CAPTION = "Computed when this page was built.";

/** @param {string} input */
const capitalized = (input) => `${input.charAt(0).toUpperCase()}${input.slice(1)}`;

/** @type {Readonly<Record<import("./engine.js").RefusalReason, string>>} */
const REFUSAL_SENTENCE = {
  TooLarge: "is too large.",
  NotJson: "is not valid JSON.",
  TooDeep: "is nested too deeply.",
  Malformed: "does not match the expected shape.",
};

/**
 * The verdict card's state, word, detail sentence, mono block and caption for an outcome.
 *
 * @param {import("./engine.js").PlaygroundOutcome} outcome
 * @param {boolean} [builtAtBuildTime] True for the build-time render, which carries the caption.
 * @returns {VerdictView}
 */
export const verdictView = (outcome, builtAtBuildTime = false) => {
  const caption = builtAtBuildTime ? BUILT_CAPTION : undefined;
  if (outcome._tag === "Decided") {
    return outcome.verdict === "Allow"
      ? { state: "allow", word: "Allow", detail: "Evaluation allowed the request.", mono: undefined, caption }
      : {
          state: "deny",
          word: "Deny",
          detail: "Evaluation denied the request.",
          mono: `Reason: ${outcome.reason ?? ""}`,
          caption,
        };
  }
  if (outcome._tag === "Refused") {
    return {
      state: "refused",
      word: "Refused",
      detail: `${capitalized(outcome.input)} ${REFUSAL_SENTENCE[outcome.reason]} Nothing was evaluated.`,
      mono: outcome.message,
      caption,
    };
  }
  return {
    state: "failed",
    word: "Failed",
    detail: `Evaluation failed with ${outcome.error}. No decision was made; this is not a Deny. Check the input named in the message, then choose Run policy again.`,
    mono: outcome.message,
    caption,
  };
};

/**
 * The states of the evaluator itself, beside the engine's outcomes: a closed set, so every card the page can
 * show is one function's output.
 *
 * @typedef {"loading" | "running" | "stopped" | "crashed" | "not-loaded-timeout" | "not-loaded-unsupported"} LifecycleKind
 */

/**
 * @param {VerdictView["state"]} state
 * @param {string} word
 * @param {string} detail
 * @param {string} [engineText]
 * @returns {VerdictView}
 */
const lifecycleCard = (state, word, detail, engineText = "") => ({
  state,
  word,
  detail,
  mono: engineText === "" ? undefined : engineText,
  caption: undefined,
});

/**
 * The card for a lifecycle state; `message` is the evaluator's own error text and only `crashed` shows it.
 *
 * @param {LifecycleKind} kind
 * @param {string} [message]
 * @returns {VerdictView}
 */
export const lifecycleView = (kind, message = "") => {
  switch (kind) {
    case "loading":
      return lifecycleCard("loading", "Loading", "Loading the evaluator...");
    case "running":
      return lifecycleCard("running", "Running", "Evaluating...");
    case "stopped":
      return lifecycleCard(
        "stopped",
        "Stopped",
        "Evaluation stopped after 3 s. The evaluator restarts on your next run; try a smaller or shallower input.",
      );
    case "crashed":
      return lifecycleCard("crashed", "Crashed", "The evaluator crashed. It restarts on your next run.", message);
    case "not-loaded-timeout":
      return lifecycleCard(
        "not-loaded",
        "Not loaded",
        "The evaluator did not load. Loading took longer than 20 s; check your connection, then choose Retry loading.",
      );
    case "not-loaded-unsupported":
      return lifecycleCard(
        "not-loaded",
        "Not loaded",
        "The evaluator did not load. This browser does not support Web Workers, which the evaluator needs. Open this page in a current browser.",
      );
    default: {
      /** @type {never} */
      const unreachable = kind;
      return unreachable;
    }
  }
};

/**
 * The panels for a lifecycle state: `undefined` keeps the previous panels (loading and running wait for a
 * reply), and every other kind made no decision, so it shows the empty line.
 *
 * @param {LifecycleKind} kind
 * @returns {PanelsView | undefined}
 */
export const lifecyclePanels = (kind) =>
  kind === "loading" || kind === "running" ? undefined : panelsView({ _tag: "Failed", error: kind, message: "" });

/**
 * The panels' text for an outcome: core's explanation and trace verbatim, the visible fields and obligations
 * joined `, ` in core's order, and a row omitted when it has nothing to list.
 *
 * @param {import("./engine.js").PlaygroundOutcome} outcome
 * @returns {PanelsView}
 */
export const panelsView = (outcome) => {
  if (outcome._tag !== "Decided") {
    return { explanation: NO_DECISION, trace: NO_DECISION, visibleFields: undefined, obligations: undefined };
  }
  const fields = outcome.visibleFields;
  const obligations = outcome.obligations;
  return {
    explanation: outcome.explanation,
    trace: outcome.trace,
    visibleFields: fields === undefined || fields.length === 0 ? undefined : fields.join(", "),
    obligations:
      obligations === undefined || obligations.length === 0
        ? undefined
        : obligations.map((o) => o.id).join(", "),
  };
};

/**
 * The four field texts a preset loads: its JSON values pretty-printed, and its action as written.
 *
 * @param {{ readonly policy: unknown, readonly subject: unknown, readonly resource: unknown, readonly action: string }} preset
 * @returns {import("./engine.js").PlaygroundInput}
 */
export const presetTexts = (preset) => ({
  policy: JSON.stringify(preset.policy, null, 2),
  subject: JSON.stringify(preset.subject, null, 2),
  resource: JSON.stringify(preset.resource, null, 2),
  action: preset.action,
});
