// @ts-check
/**
 * The SQL tab's controller: its dialect, its request, and the fragment and parameters it shows (PLAY-09).
 *
 * The compile itself happens in the worker, through `toPredicate` and `@qadi/predicate-sql`; this file only turns the
 * page's fields into a request and the answer into text nodes. The fragment is written as the answer's own string,
 * with no `WHERE`, no reformatting and no value interpolated.
 */
import { byId, setStatus } from "./tabs.js";
import { sqlView, statusLifecycleView } from "./view.js";

/** The dialects the select offers, in its order; the first is the default. */
const DIALECTS = /** @type {const} */ (["postgres", "mysql", "sqlite"]);

/**
 * @param {object} options
 * @param {() => import("./engine.js").PlaygroundInput} options.fields The four fields as typed.
 * @param {(outcome: import("./engine.js").SqlOutcome) => void} options.markRefused Marks the field a refusal names.
 * @param {() => void} options.ask Asks the page to run this tab when it is shown (a dialect change).
 * @returns {import("./tabs.js").TabController}
 */
export const sqlController = ({ fields, markRefused, ask }) => {
  const select = byId("dialect");
  if (!(select instanceof HTMLSelectElement)) throw new Error("playground: #dialect is not a select");
  const status = byId("sql-status");
  const fragmentPanel = byId("sql-fragment");
  const parametersPanel = byId("sql-parameters");
  const constant = byId("sql-constant");
  const text = byId("sql-text");
  const note = byId("sql-params-note");
  const list = byId("sql-params");

  const dialect = () => DIALECTS.find((candidate) => candidate === select.value) ?? DIALECTS[0];
  /** The dialect the last request asked for: an answer is read in the dialect it was compiled for. */
  let asked = dialect();

  select.addEventListener("change", ask);

  /** @param {boolean} shown */
  const showPanels = (shown) => {
    fragmentPanel.toggleAttribute("hidden", !shown);
    parametersPanel.toggleAttribute("hidden", !shown);
  };

  return {
    kind: "sql",
    status,
    inputsKey: () => {
      const { policy, subject, action } = fields();
      return JSON.stringify([policy, subject, action, dialect()]);
    },
    request: () => {
      const { policy, subject, action } = fields();
      asked = dialect();
      return { kind: "sql", input: { policy, subject, action, dialect: asked } };
    },
    show: (outcome) => {
      const view = sqlView(outcome, asked);
      setStatus(status, view.status);
      markRefused(outcome);
      const fragment = view.fragment;
      showPanels(fragment !== undefined);
      if (fragment === undefined) return;
      text.textContent = fragment.text;
      constant.textContent = fragment.constant ?? "";
      constant.toggleAttribute("hidden", fragment.constant === undefined);
      note.textContent = fragment.note;
      list.textContent = "";
      list.toggleAttribute("hidden", fragment.params.length === 0);
      for (const { index, value } of fragment.params) {
        const item = document.createElement("li");
        item.className = "param";
        const position = document.createElement("span");
        position.className = "index";
        position.textContent = String(index);
        const code = document.createElement("code");
        code.textContent = value;
        item.append(position, code);
        list.append(item);
      }
    },
    showLifecycle: (kind, message) => {
      setStatus(status, statusLifecycleView(kind, "Compiling...", message));
      // Loading and Running wait for a reply and keep the last answer; every other state made none.
      if (kind !== "loading" && kind !== "running") showPanels(false);
    },
  };
};
