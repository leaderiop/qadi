// @ts-check
/**
 * The playground page script: one lazy module worker, one run per submit, text-node output (PLAY-01, PLAY-03).
 *
 * It imports neither `effect` nor `@qadi/core`; the worker graph does, so the main thread stays free of
 * both and the landing bundle never reaches them. The worker starts on the first interaction, never at load
 * (unless the address carries a fragment). Every write to the page goes through `textContent` and `hidden`,
 * because policy names, roles and engine messages are visitor text.
 */
import presets from "../data/playground-presets.json";
import { RUNNING_VIEW, notLoadedView, panelsView, presetTexts, verdictView } from "./view.js";

/** @param {string} id */
const byId = (id) => {
  const element = document.getElementById(id);
  if (element === null) throw new Error(`playground: #${id} is missing`);
  return element;
};

/** @param {string} id */
const fieldById = (id) => {
  const field = byId(id);
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) {
    throw new Error(`playground: #${id} is not a text field`);
  }
  return field;
};

const form = byId("playground");
if (!(form instanceof HTMLFormElement)) throw new Error("playground: #playground is not a form");
const select = byId("preset");
if (!(select instanceof HTMLSelectElement)) throw new Error("playground: #preset is not a select");
const verdict = byId("verdict");
const summary = byId("preset-summary");
const fields = byId("fields");
const explanation = byId("explanation");
const trace = byId("trace");

/** @param {string} selector */
const cardChild = (selector) => {
  const child = verdict.querySelector(selector);
  if (child === null) throw new Error(`playground: #verdict has no ${selector}`);
  return child;
};
const word = cardChild(".word");
const detail = cardChild(".detail");
const mono = cardChild(".engine-text");
const caption = cardChild(".caption");

/** The four text fields, in the order the engine reads them. */
const FIELD_IDS = /** @type {const} */ (["policy", "subject", "resource", "action"]);

const CUSTOM_SUMMARY = "Your own input. Copy link puts all four fields into the link.";

/** @type {Promise<Worker> | undefined} */
let ready;
let runId = 0;

/**
 * Starts the module worker once and resolves with it after its `ready` message.
 *
 * @returns {Promise<Worker>}
 */
const spawn = () => {
  if (ready !== undefined) return ready;
  ready = new Promise((resolve, reject) => {
    const created = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
    created.addEventListener("error", (event) => reject(new Error(event.message)));
    created.addEventListener("message", (event) => {
      if (event.data?.type === "ready") {
        resolve(created);
      } else if (event.data?.type === "outcome") {
        show(event.data.id, event.data.outcome);
      } else if (event.data?.type === "defect") {
        show(event.data.id, { _tag: "Failed", error: "Defect", message: event.data.message });
      }
    });
  });
  return ready;
};

/**
 * Writes the card: each child's text and `hidden`, and the state the CSS keys off.
 *
 * @param {import("./view.js").VerdictView} view
 */
const setCard = (view) => {
  verdict.dataset["state"] = view.state;
  word.textContent = view.word;
  detail.textContent = view.detail;
  mono.textContent = view.mono ?? "";
  mono.toggleAttribute("hidden", view.mono === undefined);
  caption.textContent = view.caption ?? "";
  caption.toggleAttribute("hidden", view.caption === undefined);
};

/**
 * @param {string} rowId
 * @param {string} valueId
 * @param {string | undefined} text
 */
const setRow = (rowId, valueId, text) => {
  byId(rowId).toggleAttribute("hidden", text === undefined);
  byId(valueId).textContent = text ?? "";
};

/** @param {import("./view.js").PanelsView} view */
const setPanels = (view) => {
  explanation.textContent = view.explanation;
  trace.textContent = view.trace;
  setRow("visible-row", "visible-fields", view.visibleFields);
  setRow("obligations-row", "obligations", view.obligations);
  fields.toggleAttribute("hidden", view.visibleFields === undefined && view.obligations === undefined);
};

/** Puts every field back to its resting state: valid, described by its hint alone, its error line hidden. */
const resetFields = () => {
  for (const name of FIELD_IDS) {
    const field = fieldById(name);
    field.removeAttribute("aria-invalid");
    field.setAttribute("aria-describedby", `${name}-hint`);
    byId(`${name}-error`).toggleAttribute("hidden", true);
  }
};

/**
 * Marks the field a `Refused` outcome names: invalid, described by its hint and its error line, the engine's
 * message written into the line.
 *
 * @param {import("./engine.js").PlaygroundOutcome} outcome
 */
const markRefused = (outcome) => {
  if (outcome._tag !== "Refused") return;
  const name = outcome.input;
  const field = fieldById(name);
  field.setAttribute("aria-invalid", "true");
  field.setAttribute("aria-describedby", `${name}-hint ${name}-error`);
  const line = byId(`${name}-error`);
  const message = line.querySelector(".message");
  if (message === null) throw new Error(`playground: #${name}-error has no .message`);
  message.textContent = outcome.message;
  line.toggleAttribute("hidden", false);
};

/**
 * @param {number} id
 * @param {import("./engine.js").PlaygroundOutcome} outcome
 */
const show = (id, outcome) => {
  if (id !== runId) return;
  setCard(verdictView(outcome));
  setPanels(panelsView(outcome));
  markRefused(outcome);
};

/** Posts the four fields to the worker as a new run; a reply for an older run is dropped. */
const run = () => {
  resetFields();
  const id = ++runId;
  setCard(RUNNING_VIEW);
  spawn().then(
    (started) =>
      started.postMessage({
        id,
        input: {
          policy: fieldById("policy").value,
          subject: fieldById("subject").value,
          resource: fieldById("resource").value,
          action: fieldById("action").value,
        },
      }),
    (error) => {
      if (id !== runId) return;
      setCard(notLoadedView(error instanceof Error ? error.message : String(error)));
      setPanels(panelsView({ _tag: "Failed", error: "NotLoaded", message: "" }));
    },
  );
};

/** The preset the select names, or `undefined` for the hidden custom option. */
const selectedPreset = () => presets.find((preset) => preset.id === select.value);

/** @param {string} id */
const fillPreset = (id) => {
  const preset = presets.find((candidate) => candidate.id === id);
  if (preset === undefined) return;
  resetFields();
  const texts = presetTexts(preset);
  for (const name of FIELD_IDS) fieldById(name).value = texts[name];
  summary.textContent = preset.summary;
};

// Lift the no-JS state: the fields become editable, the select usable and Run policy shown.
for (const name of FIELD_IDS) fieldById(name).removeAttribute("readonly");
select.removeAttribute("disabled");
byId("run").removeAttribute("hidden");

/** Starts the worker ahead of a run, so the first evaluation does not wait for it; a failure shows on the run. */
const warm = () => {
  spawn().catch(() => undefined);
};
form.addEventListener("focusin", warm, { once: true });
form.addEventListener("input", warm, { once: true });
if (location.hash !== "") warm();

form.addEventListener("input", (event) => {
  // A preset choice fires `input` on the select too, before its own `change` fills the fields.
  if (event.target === select) return;
  const preset = selectedPreset();
  if (preset === undefined) return;
  const texts = presetTexts(preset);
  if (FIELD_IDS.some((name) => fieldById(name).value !== texts[name])) {
    select.value = "custom";
    summary.textContent = CUSTOM_SUMMARY;
  }
});

select.addEventListener("change", () => {
  fillPreset(select.value);
  run();
});

form.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    form.requestSubmit();
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  run();
});
