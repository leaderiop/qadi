// @ts-check
/**
 * The Diff tab's controller: Pin, Clear, the baseline line, the flipped-at callout and the difference rows (PLAY-07).
 *
 * The baseline is a trace the worker holds in one slot; this file keeps only a flag saying one exists, asks the worker
 * to pin, clear or compare, and writes the plain rows it sends back. It compares nothing and rebuilds no trace, so
 * the rows are core's `diffTraces`, byte for byte. Every row is built with `createElement` and `textContent`, because
 * a label, a reason or an obligation id is visitor text.
 */
import { byId, setStatus } from "./tabs.js";
import { NO_BASELINE_STATUS, baselineLineView, diffRunningView, diffView, statusLifecycleView } from "./view.js";

/**
 * The latest Result run, as the page knows it: the four strings it sent and what it ended as. Only `Allow` and `Deny`
 * are decided, and only a decided run can be pinned.
 *
 * @typedef {object} LastRun
 * @property {import("./engine.js").PlaygroundInput} fields
 * @property {"Allow" | "Deny" | "Refused" | "Failed" | "Stopped" | "Crashed" | "Not loaded"} word
 */

/**
 * What the page calls beside the shared tab controller: the answers to Pin and Clear, an evaluator state that reached
 * one, the worker's loss, and a new Result run.
 *
 * @typedef {object} DiffHooks
 * @property {(outcome: import("./engine.js").DiffOutcome) => void} showBaseline A pin or clear request's answer.
 * @property {(kind: import("./view.js").LifecycleKind) => void} showBaselineLifecycle An evaluator state that ended a pin or clear request.
 * @property {() => void} baselineLost The worker was dropped: its slot went with it.
 * @property {() => void} runChanged The latest Result run changed, so what Pin would do may have.
 */

/**
 * @template {keyof HTMLElementTagNameMap} T
 * @param {T} tag
 * @param {string} [text]
 */
const make = (tag, text = "") => {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
};

/**
 * @param {object} options
 * @param {() => import("./engine.js").PlaygroundInput} options.fields The four fields as typed.
 * @param {() => LastRun | undefined} options.lastRun The latest Result run.
 * @param {(input: unknown) => void} options.askBaseline Posts a pin or clear request, which no compare supersedes.
 * @param {(outcome: import("./engine.js").Refused) => void} options.markRefused Marks the field a refusal names.
 * @returns {import("./tabs.js").TabController & DiffHooks}
 */
export const diffController = ({ fields, lastRun, askBaseline, markRefused }) => {
  const pin = byId("pin-baseline");
  const clear = byId("clear-baseline");
  const line = byId("baseline-line");
  const status = byId("diff-status");
  const callout = byId("callout");
  const calloutPath = byId("callout-path");
  const calloutRest = byId("callout-rest");
  const list = byId("diff-rows");
  /** True while the worker holds a baseline. The slot is the worker's: this is only the page's memory of it. */
  let hasBaseline = false;
  /** Bumped by every pin, clear and loss, so a tab's inputs key changes with its baseline. */
  let generation = 0;
  /** What the line says now, so a new Result run refreshes it only when it describes what Pin would do. @type {import("./view.js").BaselineLine["_tag"]} */
  let lineTag = "NoDecidedRun";

  /** @param {import("./view.js").BaselineLine} state */
  const setLine = (state) => {
    lineTag = state._tag;
    line.textContent = baselineLineView(state);
  };

  /** Whether a Pin can be taken now: the latest Result run was decided. */
  const pinnable = () => {
    const run = lastRun();
    return run !== undefined && (run.word === "Allow" || run.word === "Deny");
  };

  /** What a Pin would do now, as a line state: pin, or the reason it cannot. @returns {import("./view.js").BaselineLine} */
  const reason = () => {
    const run = lastRun();
    if (run === undefined) return { _tag: "NoDecidedRun" };
    return run.word === "Allow" || run.word === "Deny" ? { _tag: "NoneYet" } : { _tag: "NotDecided", word: run.word };
  };

  /** `aria-disabled`, never `disabled`: the button stays focusable and its reason stays reachable. */
  const syncButtons = () => {
    pin.setAttribute("aria-disabled", pinnable() ? "false" : "true");
    clear.setAttribute("aria-disabled", hasBaseline ? "false" : "true");
  };

  /** @param {ReadonlyArray<import("./view.js").DifferenceRowView>} rows */
  const writeRows = (rows) => {
    list.textContent = "";
    list.append(
      ...rows.map((row) => {
        const item = make("li");
        item.className = "diff-row";
        const head = make("div");
        head.className = "line";
        const path = make("code", row.path);
        path.className = "diff-path";
        const tag = make("span", row.policyTag);
        tag.className = "diff-tag";
        head.append(path, tag);
        if (row.label !== undefined) head.append(make("span", ` · "${row.label}"`));
        const sentence = make("p", row.sentence);
        sentence.className = "sentence";
        item.append(head, sentence);
        for (const text of [row.before, row.after]) {
          if (text === undefined) continue;
          const mono = make("p", text);
          mono.className = "mono";
          item.append(mono);
        }
        return item;
      }),
    );
    list.closest(".panel")?.toggleAttribute("hidden", rows.length === 0);
  };

  /** @param {import("./view.js").DiffView["callout"]} flip */
  const writeCallout = (flip) => {
    callout.toggleAttribute("hidden", flip === undefined);
    calloutPath.textContent = flip?.path ?? "";
    calloutRest.textContent = flip?.rest ?? "";
  };

  /** Writes the status block with no baseline behind it, and no rows. */
  const showNoBaseline = () => {
    setStatus(status, NO_BASELINE_STATUS);
    writeCallout(undefined);
    writeRows([]);
  };

  /** Nothing has been compared with the baseline yet: the block is empty, and so are the callout and the rows. */
  const showUncompared = () => {
    setStatus(status, { state: "empty", sentence: "" });
    writeCallout(undefined);
    writeRows([]);
  };

  /** The slot is gone, and what it was compared with no longer means anything. */
  const lose = () => {
    hasBaseline = false;
    generation += 1;
    setLine({ _tag: "Lost" });
    showNoBaseline();
    syncButtons();
  };

  pin.addEventListener("click", () => {
    if (!pinnable()) {
      setLine(reason());
      return;
    }
    const run = lastRun();
    if (run !== undefined) askBaseline({ mode: "pin", fields: run.fields });
  });

  clear.addEventListener("click", () => {
    if (hasBaseline) askBaseline({ mode: "clear" });
  });

  setLine(reason());
  syncButtons();

  return {
    kind: "diff",
    status,
    inputsKey: () => {
      const { policy, subject, resource, action } = fields();
      return JSON.stringify([policy, subject, resource, action, generation]);
    },
    request: () => (hasBaseline ? { kind: "diff", input: { mode: "compare", fields: fields() } } : undefined),
    show: (outcome) => {
      if (outcome === undefined) {
        showNoBaseline();
        return;
      }
      if (outcome._tag === "NoBaseline" && hasBaseline) lose();
      const view = diffView(outcome);
      setStatus(status, view.status);
      writeCallout(view.callout);
      writeRows(view.rows);
      if (outcome._tag === "Refused") markRefused(outcome);
    },
    showLifecycle: (kind, message) => {
      setStatus(status, statusLifecycleView(kind, diffRunningView().sentence, message));
      // Loading and Running wait for a reply and keep the last answer; every other state made none.
      if (kind !== "loading" && kind !== "running") {
        writeCallout(undefined);
        writeRows([]);
      }
    },
    showBaseline: (outcome) => {
      if (outcome._tag === "Pinned") {
        hasBaseline = true;
        generation += 1;
        setLine({ _tag: "Pinned", verdict: outcome.verdict });
        showUncompared();
      } else if (outcome._tag === "Cleared") {
        hasBaseline = false;
        generation += 1;
        setLine({ _tag: "Cleared" });
        showNoBaseline();
      } else if (outcome._tag === "Refused" || outcome._tag === "Failed") {
        // The pinned run's own strings were refused or failed now; the worker kept its earlier baseline, if any.
        setLine({ _tag: "NotDecided", word: outcome._tag });
      }
      syncButtons();
    },
    showBaselineLifecycle: (kind) => {
      // A baseline the restart took is the better thing to say than the state of the request that was lost with it.
      if (kind !== "loading" && kind !== "running" && lineTag !== "Lost") setLine({ _tag: "Evaluator", kind });
    },
    baselineLost: () => {
      if (hasBaseline) lose();
    },
    runChanged: () => {
      syncButtons();
      // A line that says what Pin would do follows the run, and so does an evaluator sentence (the next run proves the
      // evaluator recovered); one that says what happened to a baseline stays.
      const follows = lineTag === "NoneYet" || lineTag === "NoDecidedRun" || lineTag === "NotDecided" || lineTag === "Evaluator";
      if (!hasBaseline && follows) setLine(reason());
    },
  };
};
