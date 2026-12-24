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
export const capitalized = (input) => `${input.charAt(0).toUpperCase()}${input.slice(1)}`;

/** Singular then plural: `subjects` and `rows` name many things, and the verb agrees. @type {Readonly<Record<import("./engine.js").RefusalReason, readonly [string, string]>>} */
const REFUSAL_SENTENCE = {
  TooLarge: ["is too large.", "are too large."],
  NotJson: ["is not valid JSON.", "are not valid JSON."],
  TooDeep: ["is nested too deeply.", "are nested too deeply."],
  Malformed: ["does not match the expected shape.", "do not match the expected shape."],
  TooMany: ["has too many entries.", "have too many entries."],
};

/**
 * The field's refusal as both the Result card and a status block say it.
 *
 * @param {import("./engine.js").PlaygroundField} input
 * @param {import("./engine.js").RefusalReason} reason
 */
const refusalSentence = (input, reason) =>
  `${capitalized(input)} ${REFUSAL_SENTENCE[reason][input === "subjects" || input === "rows" ? 1 : 0]} Nothing was evaluated.`;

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
      detail: refusalSentence(outcome.input, outcome.reason),
      mono: outcome.message,
      caption,
    };
  }
  // Some core errors (`MissingAction`) carry no message, and the mono block is hidden then: the card must not point at it.
  const check = outcome.message === "" ? "Check the policy, subject, resource and action" : "Check the input named in the message";
  return {
    state: "failed",
    word: "Failed",
    detail: `Evaluation failed with ${outcome.error}. No decision was made; this is not a Deny. ${check}, then choose Run policy again.`,
    mono: outcome.message === "" ? undefined : outcome.message,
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
 * A lifecycle state as a tab's status block shows it: the Result card's own sentences (shared with `lifecycleView`, never
 * copied), with the tab's own sentence while a request runs.
 *
 * @param {LifecycleKind} kind
 * @param {string} runningSentence What the tab says while its request runs, for example `Compiling...`.
 * @param {string} [message] The evaluator's error text; only `crashed` shows it.
 * @returns {import("./tabs.js").StatusView}
 */
export const statusLifecycleView = (kind, runningSentence, message = "") => {
  const card = lifecycleView(kind, message);
  const state = card.state === "loading" || card.state === "running" ? card.state : kind === "crashed" || kind === "stopped" ? kind : "not-loaded";
  return {
    state,
    word: card.word,
    sentence: kind === "running" ? runningSentence : card.detail,
    ...(card.mono === undefined ? {} : { mono: card.mono }),
  };
};

/**
 * A whole-request refusal as a status block shows it: the Result card's sentence for the field and reason, and core's message.
 *
 * @param {{ readonly input: import("./engine.js").PlaygroundField, readonly reason: import("./engine.js").RefusalReason, readonly message: string }} outcome
 * @returns {import("./tabs.js").StatusView}
 */
export const statusRefusedView = (outcome) => ({
  state: "refused",
  word: "Refused",
  sentence: refusalSentence(outcome.input, outcome.reason),
  ...(outcome.message === "" ? {} : { mono: outcome.message }),
});

/**
 * What the SQL tab shows of a compiled fragment.
 *
 * @typedef {object} SqlFragmentView
 * @property {string} text `compileSql`'s own string, byte for byte.
 * @property {string | undefined} constant The sentence for an always-true or always-false fragment.
 * @property {string} note How the dialect marks parameters, or `No parameters.`.
 * @property {ReadonlyArray<{ readonly index: number, readonly value: string }>} params 1-based, values as JSON text.
 */

/**
 * @typedef {object} SqlView
 * @property {import("./tabs.js").StatusView} status
 * @property {SqlFragmentView | undefined} fragment `undefined` hides both panels: a refusal shows no fragment.
 */

/**
 * Each dialect's name as the page shows it, in the order the select offers them (the first is the default). The
 * select's options and the SQL status sentence both read this one table, so they cannot name a dialect differently.
 *
 * @type {Readonly<Record<import("./engine.js").SqlDialect, string>>}
 */
export const DIALECT_LABELS = { postgres: "PostgreSQL", mysql: "MySQL", sqlite: "SQLite" };

/** @type {Readonly<Record<import("./engine.js").SqlDialect, string>>} */
const PARAMETER_NOTE = {
  postgres: "Numbered in the text as $1, $2, and so on.",
  mysql: "Marked ? in the text, in this order.",
  sqlite: "Marked ? in the text, in this order.",
};

/**
 * The SQL tab's answer: core's fragment and parameters as they are, or a named refusal with no fragment.
 *
 * @param {import("./engine.js").SqlOutcome} outcome
 * @param {import("./engine.js").SqlDialect} dialect
 * @returns {SqlView}
 */
export const sqlView = (outcome, dialect) => {
  if (outcome._tag === "Refused") return { status: statusRefusedView(outcome), fragment: undefined };
  if (outcome._tag === "NotCompilable") {
    return {
      status: {
        state: "not-compilable",
        word: "Not compilable",
        sentence: `This policy cannot be compiled to SQL: ${cutForNotice(outcome.error)}. Qadi refuses rather than approximates, because a wrong filter would return rows the policy denies. Edit the policy and run again.`,
        ...(outcome.message === "" ? {} : { mono: outcome.message }),
      },
      fragment: undefined,
    };
  }
  const count = outcome.params.length;
  return {
    // The one sentence a screen reader hears when a compile finishes: the fragment and parameters are not live.
    status: {
      state: "answered",
      sentence: `Compiled for ${DIALECT_LABELS[dialect]}. ${count === 0 ? "No parameters." : count === 1 ? "1 parameter." : `${count} parameters.`}`,
    },
    fragment: {
      text: outcome.text,
      constant:
        outcome.constant === "true"
          ? "This policy compiles to a condition that is always true: every row passes for this subject."
          : outcome.constant === "false"
            ? "This policy compiles to a condition that is always false: no row passes for this subject."
            : undefined,
      note: outcome.params.length === 0 ? "No parameters." : PARAMETER_NOTE[dialect],
      params: outcome.params.map((value, position) => ({ index: position + 1, value: JSON.stringify(value) })),
    },
  };
};

/**
 * One assertion row's result line. `matches` is the neutral filled square, `notice` the gold hollow diamond: a row
 * that differs, was refused or failed is never a Deny, so it is never the Deny mark.
 *
 * @typedef {object} RowView
 * @property {number} index The row's 0-based position in the request.
 * @property {"matches" | "notice"} mark
 * @property {string} word
 * @property {string} sentence
 * @property {string} [mono] Engine text in a mono block; absent hides it.
 * @property {boolean} [invalid] True for a refused subject, whose textarea is marked invalid.
 */

/**
 * @typedef {object} AssertionsView
 * @property {import("./tabs.js").StatusView} status
 * @property {ReadonlyArray<RowView>} rows Empty for a whole-request refusal: no row is marked then.
 */

/** @type {import("./tabs.js").StatusView} */
const NO_ROWS = { state: "empty", sentence: "No rows yet. Add a row to run a subject against this policy." };

/** The Assertions status block with no rows: a sentence, no request behind it. */
export const assertionsEmptyView = () => NO_ROWS;

/**
 * The Assertions status block while `count` rows run.
 *
 * @param {number} count
 * @returns {import("./tabs.js").StatusView}
 */
export const assertionsRunningView = (count) =>
  statusLifecycleView("running", count === 1 ? "Running 1 row..." : `Running ${count} rows...`);

/**
 * The count line: fixed words and counts only, never visitor text.
 *
 * @param {{ readonly total: number, readonly matches: number, readonly differs: number, readonly refused: number, readonly failed: number }} counts
 */
const countLine = ({ total, matches, differs, refused, failed }) => {
  if (matches === total) return total === 1 ? "The row matches." : `All ${total} rows match.`;
  return [
    `${matches} of ${total} ${total === 1 ? "row matches" : "rows match"}.`,
    ...(differs > 0 ? [differs === 1 ? "1 differs." : `${differs} differ.`] : []),
    ...(refused > 0 ? [`${refused} refused.`] : []),
    ...(failed > 0 ? [`${failed} failed.`] : []),
  ].join(" ");
};

/**
 * The Assertions answer: each row's result compared with what the visitor expected of it, and the count line. A row
 * is marked from core's decision alone, and a row that is not a decision is never a Deny. Rows keep input order and
 * two equal rows are two rows.
 *
 * @param {ReadonlyArray<"Allow" | "Deny">} expectations Each asked row's expected verdict, in request order.
 * @param {import("./engine.js").AssertionsOutcome} outcome
 * @returns {AssertionsView}
 */
export const assertionsView = (expectations, outcome) => {
  if (outcome._tag === "Refused") return { status: statusRefusedView(outcome), rows: [] };
  if (outcome.rows.length === 0) return { status: NO_ROWS, rows: [] };
  const counts = { total: outcome.rows.length, matches: 0, differs: 0, refused: 0, failed: 0 };
  /** @type {Array<RowView>} */
  const rows = [];
  for (const row of outcome.rows) {
    const { index } = row;
    if (row._tag === "RowRefused") {
      counts.refused += 1;
      rows.push({
        index,
        mark: "notice",
        word: "Refused",
        sentence: `The subject ${REFUSAL_SENTENCE[row.reason][0]} Nothing was evaluated for this row.`,
        ...(row.message === "" ? {} : { mono: row.message }),
        invalid: true,
      });
    } else if (row._tag === "RowFailed") {
      counts.failed += 1;
      rows.push({
        index,
        mark: "notice",
        word: "Failed",
        sentence: `Evaluation failed with ${cutForNotice(row.error)}. No decision was made for this row; this is not a Deny.`,
        ...(row.message === "" ? {} : { mono: row.message }),
      });
    } else {
      const expected = expectations[index];
      if (expected === undefined) throw new Error(`playground: row ${index} has no expectation`);
      const sentence = `Expected ${expected}; got ${row.verdict}.`;
      if (row.verdict === expected) {
        counts.matches += 1;
        rows.push({ index, mark: "matches", word: "Matches", sentence });
      } else {
        counts.differs += 1;
        rows.push({
          index,
          mark: "notice",
          word: "Differs",
          sentence,
          ...(row.verdict === "Deny" ? { mono: `Reason: ${row.reason ?? ""}` } : {}),
        });
      }
    }
  }
  return { status: { state: "answered", sentence: countLine(counts) }, rows };
};

/**
 * One subject's row in the Who can list. `allow` and `deny` are the decision marks and `notice` the gold hollow diamond
 * of a subject that was never decided, which is never the Deny mark.
 *
 * @typedef {object} WhoRowView
 * @property {number} position The subject's 1-based position in the list.
 * @property {"allow" | "deny" | "notice"} mark
 * @property {string} id The subject id, cut for display.
 * @property {"Allow" | "Deny" | "Failed"} word
 * @property {string} where `subject {position}`.
 * @property {string} [sentence] Present on a failed row.
 * @property {string} [mono] Engine text in a mono block; absent hides it.
 */

/**
 * @typedef {object} WhoView
 * @property {import("./tabs.js").StatusView} status
 * @property {ReadonlyArray<WhoRowView>} rows Empty for a refusal and for an empty list.
 */

/**
 * How many entries a list's text appears to hold, for the Running sentence only: the top-level commas of the first
 * array plus one, read without parsing (the page never parses visitor JSON). Text that is not an array reads as zero,
 * and the engine alone decides what any text means.
 *
 * @param {string} text
 */
export const countListEntries = (text) => {
  const start = text.search(/\S/);
  if (start < 0 || text[start] !== "[") return 0;
  let depth = 0;
  let inString = false;
  let escaped = false;
  let entries = 0;
  let filled = false;
  for (let at = start; at < text.length; at += 1) {
    const char = text.charAt(at);
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
    } else if (char === '"') {
      inString = true;
      filled = true;
    } else if (char === "[" || char === "{") {
      depth += 1;
      if (depth > 1) filled = true;
    } else if (char === "]" || char === "}") {
      depth -= 1;
      if (depth === 0) break;
    } else if (char === "," && depth === 1) {
      entries += 1;
      filled = false;
    } else if (depth === 1 && !/\s/.test(char)) {
      filled = true;
    }
  }
  return entries + (filled ? 1 : 0);
};

/** The Who can status block while `count` subjects are asked. @param {number} count @returns {import("./tabs.js").StatusView} */
export const whoRunningView = (count) =>
  statusLifecycleView("running", count === 1 ? "Asking 1 subject..." : `Asking ${count} subjects...`);

/**
 * The Who can count line: "{k} of {n} subjects can {action}." or, with no action, "{k} of {n} subjects are allowed.", and
 * "{f} failed." appended only when a subject failed, so a failure is never folded into the denials.
 *
 * @param {{ readonly total: number, readonly allowed: number, readonly failed: number }} counts
 * @param {string} action
 */
const whoCountLine = ({ total, allowed, failed }, action) => {
  const one = total === 1;
  const line =
    action === ""
      ? `${allowed} of ${total} ${one ? "subject is" : "subjects are"} allowed.`
      : `${allowed} of ${total} ${one ? "subject" : "subjects"} can ${cutForNotice(action)}.`;
  return failed > 0 ? `${line} ${failed} failed.` : line;
};

/**
 * The Who can answer: the count line first, then one row per subject, every allowed subject, then every denied one,
 * then every one that failed, each group in the order the visitor wrote them. Two subjects with one id are two rows.
 *
 * @param {import("./engine.js").WhoOutcome} outcome
 * @param {string} action The action the request asked, as the field held it.
 * @returns {WhoView}
 */
export const whoView = (outcome, action) => {
  if (outcome._tag === "Refused") return { status: statusRefusedView(outcome), rows: [] };
  const total = outcome.decided.length + outcome.failed.length;
  if (total === 0) return { status: { state: "empty", sentence: "The list is empty. Add a subject to ask who can." }, rows: [] };
  const byPosition = (/** @type {{ readonly position: number }} */ a, /** @type {{ readonly position: number }} */ b) =>
    a.position - b.position;
  /** @param {"Allow" | "Deny"} verdict @returns {Array<WhoRowView>} */
  const decidedRows = (verdict) =>
    outcome.decided
      .filter((row) => row.verdict === verdict)
      .sort(byPosition)
      .map((row) => ({
        position: row.position,
        mark: verdict === "Allow" ? "allow" : "deny",
        id: cutForNotice(row.id),
        word: verdict,
        where: `subject ${row.position}`,
        ...(verdict === "Deny" ? { mono: `Reason: ${row.reason ?? ""}` } : {}),
      }));
  /** @type {Array<WhoRowView>} */
  const failedRows = [...outcome.failed].sort(byPosition).map((row) => ({
    position: row.position,
    mark: "notice",
    id: cutForNotice(row.id),
    word: "Failed",
    where: `subject ${row.position}`,
    sentence: `Evaluation failed with ${cutForNotice(row.error)}. No decision was made for this subject; this is not a Deny.`,
    ...(row.message === "" ? {} : { mono: row.message }),
  }));
  const allowedRows = decidedRows("Allow");
  return {
    status: {
      state: "answered",
      sentence: whoCountLine({ total, allowed: allowedRows.length, failed: failedRows.length }, action),
    },
    rows: [...allowedRows, ...decidedRows("Deny"), ...failedRows],
  };
};

/**
 * One difference as a row: line one is the path, the node kind and, for a verdict change, its label; line two is the
 * sentence; `before` and `after` are the optional mono lines (`Before: …`, `Now: …`).
 *
 * @typedef {object} DifferenceRowView
 * @property {string} path Core's `tracePathKey` text, as the worker sent it.
 * @property {string} policyTag
 * @property {string | undefined} label The node's label, cut for display; only a verdict change carries one.
 * @property {string} sentence
 * @property {string | undefined} before
 * @property {string | undefined} after
 */

/**
 * @typedef {object} DifferenceDraft
 * @property {string} sentence
 * @property {string} [label]
 * @property {string} [before]
 * @property {string} [after]
 */

/** @param {boolean} value */
const allowedOrDenied = (value) => (value ? "allowed" : "denied");

/** @param {string | null} reason */
const reasonText = (reason) => reason ?? "(no reason)";

/** @param {string | null} label */
const labelText = (label) => (label === null ? "no label" : `"${cutForNotice(label)}"`);

/** @param {ReadonlyArray<string> | null} fields `null` is core's undefined: every field is visible. */
const fieldListText = (fields) =>
  fields === null ? "all fields" : fields.length === 0 ? "no fields" : fields.map(cutForNotice).join(", ");

/** @param {ReadonlyArray<{ readonly id: string, readonly advisory: boolean }>} obligations */
const obligationListText = (obligations) =>
  obligations.length === 0
    ? "none"
    : obligations.map((o) => (o.advisory ? `${cutForNotice(o.id)} (advisory)` : cutForNotice(o.id))).join(", ");

/**
 * The sentence for each of core's eight difference kinds. The type is a mapped type over the kinds, so a kind the
 * engine gains and this table lacks fails `astro check`, and the lookup below can never miss.
 *
 * @type {{ readonly [K in import("./engine.js").Difference["kind"]]: (row: Extract<import("./engine.js").Difference, { kind: K }>) => DifferenceDraft }}
 */
const DIFFERENCE_DRAFTS = {
  VerdictChanged: (row) => ({
    sentence: `Verdict: ${allowedOrDenied(row.before)} before, ${allowedOrDenied(row.after)} now.`,
    ...(row.label === null ? {} : { label: cutForNotice(row.label) }),
    ...(row.beforeReason === null ? {} : { before: `Before: ${row.beforeReason}` }),
    ...(row.afterReason === null ? {} : { after: `Now: ${row.afterReason}` }),
  }),
  ReasonChanged: (row) => ({
    sentence: "The reason changed.",
    before: `Before: ${reasonText(row.before)}`,
    after: `Now: ${reasonText(row.after)}`,
  }),
  UndeterminedChanged: (row) => ({
    sentence: `This node's answer was ${row.before ? "undetermined" : "established"} before and is ${row.after ? "undetermined" : "established"} now.`,
  }),
  PolicyTagChanged: (row) => ({ sentence: `The node kind changed from ${row.before} to ${row.after}.` }),
  LabelChanged: (row) => ({ sentence: `The label changed from ${labelText(row.before)} to ${labelText(row.after)}.` }),
  ChildCountChanged: (row) => ({
    sentence: `The trees differ in shape here: ${row.before} ${row.before === 1 ? "child" : "children"} before, ${row.after} now. Nodes below this one are not compared.`,
  }),
  FieldsChanged: (row) => ({
    sentence: `Visible fields changed from ${fieldListText(row.before)} to ${fieldListText(row.after)}.`,
  }),
  ObligationsChanged: (row) => ({
    sentence: `Obligations changed from ${obligationListText(row.before)} to ${obligationListText(row.after)}.`,
  }),
};

/**
 * One difference as the Diff tab writes it. Nothing here compares anything: the row is the worker's, as core's
 * `diffTraces` made it.
 *
 * @param {import("./engine.js").Difference} difference
 * @returns {DifferenceRowView}
 */
export const differenceView = (difference) => {
  // The table's type pairs each kind with its own row; indexing it by a union of kinds loses that pairing, so the
  // lookup is read as the one function it is at runtime.
  const draft = /** @type {(row: import("./engine.js").Difference) => DifferenceDraft} */ (DIFFERENCE_DRAFTS[difference.kind]);
  const { sentence, label, before, after } = draft(difference);
  return { path: difference.path, policyTag: difference.policyTag, label, sentence, before, after };
};

/**
 * The Diff status block and what goes under it.
 *
 * @typedef {object} DiffView
 * @property {import("./tabs.js").StatusView} status
 * @property {{ readonly path: string, readonly rest: string } | undefined} callout The flipped-at sentence, the path first so it can be set in `<code>`; `undefined` hides the callout.
 * @property {ReadonlyArray<DifferenceRowView>} rows Every difference core found, in its order.
 */

/** The Diff status block with no baseline: a sentence, and no request behind it. @type {import("./tabs.js").StatusView} */
export const NO_BASELINE_STATUS = {
  state: "empty",
  sentence: "No baseline is pinned, so there is nothing to compare. Pin a run, change an input, then choose Run policy.",
};

/** The Diff status block while a comparison runs. @returns {import("./tabs.js").StatusView} */
export const diffRunningView = () => statusLifecycleView("running", "Comparing with the baseline...");

/**
 * The Diff answer: the count line, the callout when a verdict flipped, and one row per difference. A current run that
 * was refused or failed shows the Result card's sentence and no rows.
 *
 * @param {Exclude<import("./engine.js").DiffOutcome, import("./engine.js").Pinned | import("./engine.js").Cleared>} outcome
 * @returns {DiffView}
 */
export const diffView = (outcome) => {
  if (outcome._tag === "NoBaseline") return { status: NO_BASELINE_STATUS, callout: undefined, rows: [] };
  if (outcome._tag === "Refused") return { status: statusRefusedView(outcome), callout: undefined, rows: [] };
  if (outcome._tag === "Failed") {
    const card = verdictView(outcome);
    return {
      status: { state: "failed", word: card.word, sentence: card.detail, ...(card.mono === undefined ? {} : { mono: card.mono }) },
      callout: undefined,
      rows: [],
    };
  }
  const count = outcome.differences.length;
  const flip = outcome.flippedAt === null ? undefined : outcome.differences.find((row) => row.path === outcome.flippedAt);
  return {
    status: {
      state: "answered",
      sentence:
        count === 0
          ? "No difference. This run matches the baseline at every node of the trace."
          : count === 1
            ? "1 difference from the baseline."
            : `${count} differences from the baseline.`,
    },
    callout:
      flip?.kind === "VerdictChanged"
        ? {
            path: flip.path,
            rest: ` (${flip.policyTag}) is the outermost node whose verdict changed: ${allowedOrDenied(flip.before)} before, ${allowedOrDenied(flip.after)} now.`,
          }
        : undefined,
    rows: outcome.differences.map(differenceView),
  };
};

/**
 * The baseline line's states: what a Pin would do now, or what just happened to the baseline.
 *
 * @typedef {{ readonly _tag: "NoneYet" }
 *   | { readonly _tag: "NoDecidedRun" }
 *   | { readonly _tag: "NotDecided", readonly word: "Refused" | "Failed" | "Stopped" | "Crashed" | "Not loaded" }
 *   | { readonly _tag: "Pinned", readonly verdict: "Allow" | "Deny" }
 *   | { readonly _tag: "Cleared" }
 *   | { readonly _tag: "Lost" }
 *   | { readonly _tag: "Evaluator", readonly kind: LifecycleKind }} BaselineLine
 */

/**
 * The sentence `#baseline-line` shows. `Evaluator` is the Result card's own sentence for a pin that never reached an answer.
 *
 * @param {BaselineLine} state
 * @returns {string}
 */
export const baselineLineView = (state) => {
  switch (state._tag) {
    case "NoneYet":
      return "No baseline yet. Choose Pin this run as the baseline to keep this run for comparison.";
    case "NoDecidedRun":
      return "There is no decided run to pin yet. Choose Run policy first.";
    case "NotDecided":
      return `Only a decided run can be a baseline. The last run was ${state.word}, so there is nothing to pin.`;
    case "Pinned":
      return `Baseline pinned: ${state.verdict}. Later runs are compared with it until you clear it or reload the page.`;
    case "Cleared":
      return "Baseline cleared.";
    case "Lost":
      return "The baseline was lost when the evaluator restarted. Pin a run again.";
    case "Evaluator":
      return lifecycleView(state.kind).detail;
    default: {
      /** @type {never} */
      const unreachable = state;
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
        : obligations.map((o) => (o.advisory ? `${o.id} (advisory)` : o.id)).join(", "),
  };
};

/** The longest visitor or engine text a notice carries before it is cut. */
const NOTICE_TEXT_LIMIT = 60;

/**
 * Cuts visitor or engine text to 60 characters (code points, so no pair is split) and an ellipsis.
 *
 * @param {string} text
 */
export const cutForNotice = (text) => {
  const characters = Array.from(text);
  return characters.length > NOTICE_TEXT_LIMIT ? `${characters.slice(0, NOTICE_TEXT_LIMIT).join("")}…` : text;
};

/**
 * @typedef {import("./share.js").Refusal | { readonly _tag: "FieldRefused", readonly input: "policy" | "subject" | "resource" | "action", readonly message: string }} LinkCause
 */

/**
 * The cause clause of the opening-failed notice, a total mapping over the refusal tags and the engine's refusal.
 *
 * @param {LinkCause} cause
 * @returns {string}
 */
const causeText = (cause) => {
  switch (cause._tag) {
    case "TooLong":
      return "the link is longer than 32,768 characters";
    case "BadEncoding":
      return "the link is not correctly encoded";
    case "Unpack":
      return "the link's data could not be unpacked";
    case "NoDecompression":
      return "this browser cannot read share links";
    case "TooLargeUnpacked":
      return "the link unpacks to more than 270,000 bytes";
    case "UnknownVersion":
      return "the link uses a version this page does not know";
    case "BadKeys":
      return "the link has an unknown, missing or repeated field";
    case "UnknownPreset":
      return `no preset is named "${cutForNotice(cause.id)}"`;
    case "FieldRefused":
      return `the ${cause.input} in the link was refused: ${cutForNotice(cause.message)}`;
    default: {
      /** @type {never} */
      const unreachable = cause;
      return unreachable;
    }
  }
};

/**
 * The sentence `#link-notice` shows when a shared link could not be opened.
 *
 * @param {LinkCause} cause
 * @returns {string}
 */
export const linkNotice = (cause) =>
  `Could not open the shared link: ${causeText(cause)}. Showing the default preset instead.`;

/**
 * The line `#share-status` shows for a Copy link outcome.
 *
 * @param {"copied" | "clipboard-refused" | "too-large" | "no-compression"} kind
 * @returns {string}
 */
export const shareStatus = (kind) => {
  switch (kind) {
    case "copied":
      return "Link copied to the clipboard.";
    case "clipboard-refused":
      return "Your browser did not allow copying. The link is selected below: press Ctrl+C (Cmd+C on macOS) to copy it.";
    case "too-large":
      return "This state is too large to share as a link. The limit is 32,768 characters; shorten the policy, subject or resource and try again.";
    case "no-compression":
      return "This browser cannot build a share link.";
    default: {
      /** @type {never} */
      const unreachable = kind;
      return unreachable;
    }
  }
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
