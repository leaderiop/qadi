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
import { decodeFragment, encodeState, presetFragment } from "./share.js";
import {
  NO_DECISION,
  lifecyclePanels,
  lifecycleView,
  linkNotice as linkNoticeText,
  panelsView,
  presetTexts,
  shareStatus,
  verdictView,
} from "./view.js";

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

/** The fields that may wear the lazy JSON editor (PLAY-10); Action is a single line and never does. */
const JSON_FIELDS = /** @type {const} */ (["policy", "subject", "resource"]);

/** @type {Map<string, import("./editor.js").EditorHandle>} */
const editors = new Map();
/** The editor chunk's request while it is loading or loaded; cleared by a failure. @type {Promise<typeof import("./editor.js")> | undefined} */
let editorChunk;
/** True once the chunk has arrived, so unchecking the toggle can say the editor is ready. */
let chunkLoaded = false;
/** How many times the chunk has been asked for this page load: the first focus, and one retry after a failure. */
let chunkRequests = 0;
const MAX_CHUNK_REQUESTS = 2;
/** The chunk must be this late before the page says it is loading; a faster load says nothing. */
const SLOW_CHUNK_MILLIS = 300;
const plainToggle = byId("plain-editor");
if (!(plainToggle instanceof HTMLInputElement)) throw new Error("playground: #plain-editor is not an input");
const editorStatus = byId("editor-status");

/**
 * The editor status line's states: `clear` is an empty line, the others are fixed sentences, never visitor text.
 *
 * @typedef {"clear" | "loading" | "not-loaded" | "plain" | "editor"} EditorStatus
 */

/** The state the line is in, so a late arrival clears only the line it wrote. @type {EditorStatus} */
let editorStatusState = "clear";

/** @param {EditorStatus} state */
const setEditorStatus = (state) => {
  editorStatusState = state;
  editorStatus.textContent = "";
  if (state === "loading") {
    editorStatus.textContent = "Loading the code editor...";
  } else if (state === "plain") {
    editorStatus.textContent = "Using plain text boxes.";
  } else if (state === "editor") {
    editorStatus.textContent = "Using the code editor.";
  } else if (state === "not-loaded") {
    const label = document.createElement("span");
    label.className = "label";
    label.textContent = "Not loaded";
    editorStatus.append(label, " The code editor did not load. The plain text boxes stay in use.");
  }
};

const CUSTOM_SUMMARY = "Your own input. Copy link puts all four fields into the link.";

/** How long the worker may take to say `ready`, and how long a run may take once posted to a ready worker. */
const LOAD_CAP_MILLIS = 20_000;
const RUN_CAP_MILLIS = 3_000;

const result = byId("result");
const retry = byId("retry");
const copy = byId("copy");
const shareLine = byId("share-status");
const shareFallback = byId("share-fallback");
const shareField = fieldById("share-field");
const linkNotice = byId("link-notice");
/** The run a shared link started, so a refusal of one of its fields falls back to the default preset. */
let linkRun = 0;
const narrow = matchMedia("(max-width: 59.99rem)");

/** @type {Worker | undefined} */
let worker;
let isReady = false;
/** The newest run, held until the worker is ready; an older one is dropped for it. @type {{ id: number, input: import("./engine.js").PlaygroundInput } | undefined} */
let queued;
let runId = 0;
/** True for a run the visitor started, which scrolls the card into view under 60rem. */
let visitorRun = false;
/** @type {ReturnType<typeof setTimeout> | undefined} */
let loadTimer;
/** @type {ReturnType<typeof setTimeout> | undefined} */
let runTimer;

const clearRunTimer = () => {
  clearTimeout(runTimer);
  runTimer = undefined;
};

/**
 * Writes the card: each child's text and `hidden`, the state the CSS keys off, and `aria-busy` on the result
 * while the card says Loading or Running. Under 60rem a visitor's run brings the card into view when it is
 * outside the viewport, and never moves focus.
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
  result.setAttribute("aria-busy", view.state === "loading" || view.state === "running" ? "true" : "false");
  if (visitorRun && narrow.matches) {
    const box = verdict.getBoundingClientRect();
    if (box.top < 0 || box.bottom > innerHeight) verdict.scrollIntoView({ block: "nearest" });
  }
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
  // The empty line is a sentence and wraps; a decision's own text keeps `white-space: pre` and scrolls.
  explanation.toggleAttribute("data-empty", view.explanation === NO_DECISION);
  trace.toggleAttribute("data-empty", view.trace === NO_DECISION);
  setRow("visible-row", "visible-fields", view.visibleFields);
  setRow("obligations-row", "obligations", view.obligations);
  fields.toggleAttribute("hidden", view.visibleFields === undefined && view.obligations === undefined);
};

/**
 * Writes a field's refusal state on the textarea and, when an editor stands in for it, on the editor's content
 * element too, so assistive technology reads the state on the control that has focus (PLAY-10). Writing straight to
 * the content element is safe: CodeMirror removes only the attributes it set itself.
 *
 * @param {string} name
 * @param {boolean} refused
 */
const markField = (name, refused) => {
  const field = fieldById(name);
  const handle = editors.get(name);
  /** @type {ReadonlyArray<{ readonly element: HTMLElement, readonly described: string }>} */
  const controls = [
    { element: field, described: `${name}-hint` },
    ...(handle === undefined ? [] : [{ element: handle.content, described: `${name}-hint ${name}-keys` }]),
  ];
  for (const { element, described } of controls) {
    if (refused) element.setAttribute("aria-invalid", "true");
    else element.removeAttribute("aria-invalid");
    element.setAttribute("aria-describedby", refused ? `${described} ${name}-error` : described);
  }
};

/** Puts every field back to its resting state: valid, described by its hints alone, its error line hidden. */
const resetFields = () => {
  for (const name of FIELD_IDS) {
    markField(name, false);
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
  markField(name, true);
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
  if (id === linkRun && outcome._tag === "Refused") {
    fallBack({ _tag: "FieldRefused", input: outcome.input, message: outcome.message });
    return;
  }
  retry.toggleAttribute("hidden", true);
  setCard(verdictView(outcome));
  setPanels(panelsView(outcome));
  markRefused(outcome);
};

/**
 * Shows an evaluator state: its card, the empty panels when it made no decision, and Retry loading for the
 * one cause retrying can fix.
 *
 * @param {import("./view.js").LifecycleKind} kind
 * @param {string} [message]
 */
const showLifecycle = (kind, message) => {
  retry.toggleAttribute("hidden", kind !== "not-loaded-timeout");
  setCard(lifecycleView(kind, message));
  const emptied = lifecyclePanels(kind);
  if (emptied !== undefined) setPanels(emptied);
};

/** Ids posted to the worker and not yet answered, oldest first: the run cap measures the oldest of them. */
const unanswered = new Set();

/** Drops the worker and both timers; the next run starts a new one. */
const stopWorker = () => {
  clearTimeout(loadTimer);
  clearRunTimer();
  unanswered.clear();
  worker?.terminate();
  worker = undefined;
  isReady = false;
  queued = undefined;
};

/** @param {Worker} posted */
const armRunTimer = (posted) => {
  runTimer = setTimeout(() => {
    runTimer = undefined;
    if (worker !== posted) return;
    stopWorker();
    showLifecycle("stopped");
  }, RUN_CAP_MILLIS);
};

/**
 * A reply, to any run, proves the worker is alive: the cap restarts for the oldest run still unanswered, or
 * stops when none is.
 *
 * @param {number} id
 * @param {Worker} posted
 */
const answered = (id, posted) => {
  if (!unanswered.delete(id)) return;
  clearRunTimer();
  if (unanswered.size > 0) armRunTimer(posted);
};

/** @param {{ id: number, input: import("./engine.js").PlaygroundInput }} request */
const post = (request) => {
  const posted = worker;
  if (posted === undefined) return;
  posted.postMessage({ id: request.id, kind: "run", input: request.input });
  unanswered.add(request.id);
  showLifecycle("running");
  // Arm once, when the worker goes from idle to busy: a newer run queues behind a hung one and buys it no time.
  if (runTimer === undefined) armRunTimer(posted);
};

/** Starts the module worker if there is none, with the load cap; a failure to start is a crash. */
const startWorker = () => {
  if (worker !== undefined) return;
  let created;
  try {
    created = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
  } catch (error) {
    showLifecycle("crashed", error instanceof Error ? error.message : String(error));
    return;
  }
  const started = created;
  worker = started;
  loadTimer = setTimeout(() => {
    if (worker !== started) return;
    stopWorker();
    showLifecycle("not-loaded-timeout");
  }, LOAD_CAP_MILLIS);
  started.addEventListener("error", (event) => {
    if (worker !== started) return;
    stopWorker();
    showLifecycle("crashed", event.message);
  });
  started.addEventListener("message", (event) => {
    if (worker !== started) return;
    const data = event.data;
    if (data?.type === "ready") {
      isReady = true;
      clearTimeout(loadTimer);
      const waiting = queued;
      queued = undefined;
      if (waiting !== undefined && waiting.id === runId) post(waiting);
    } else if (data?.type === "outcome") {
      answered(data.id, started);
      show(data.id, data.outcome);
    } else if (data?.type === "defect") {
      answered(data.id, started);
      // A defect with no run id answers a request the worker could not read, so it belongs to the newest run.
      if (data.id === runId || typeof data.id !== "number") {
        // The card promises a restart on the next run, as the `error` path does: drop the worker so it is true.
        stopWorker();
        showLifecycle("crashed", String(data.message));
      }
    }
  });
};

/** The four fields as typed, in the shape the engine and the share codec both read. */
const currentFields = () => ({
  policy: fieldById("policy").value,
  subject: fieldById("subject").value,
  resource: fieldById("resource").value,
  action: fieldById("action").value,
});

/**
 * Starts a run of the four fields; a newer run supersedes an older one, whose reply is dropped, so Run policy
 * is never disabled. Before the worker is ready the run waits and the card says Loading.
 *
 * @param {boolean} [byVisitor] False for a run the page starts itself, which never scrolls.
 */
const run = (byVisitor = true) => {
  resetFields();
  linkNotice.textContent = "";
  const id = ++runId;
  visitorRun = byVisitor;
  if (typeof Worker === "undefined") {
    showLifecycle("not-loaded-unsupported");
    return;
  }
  startWorker();
  if (worker === undefined) return;
  const request = { id, input: currentFields() };
  if (isReady) {
    post(request);
  } else {
    queued = request;
    showLifecycle("loading");
  }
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
  pushToEditors();
  summary.textContent = preset.summary;
};

// Lift the no-JS state: the fields become editable, the select usable and Run policy shown.
for (const name of FIELD_IDS) fieldById(name).removeAttribute("readonly");
select.removeAttribute("disabled");
byId("run").removeAttribute("hidden");
byId("editor-toggle").removeAttribute("hidden");

/** Shows each mounted editor the text its textarea now holds; the caller wrote every field first. */
const pushToEditors = () => {
  for (const [name, handle] of editors) handle.push(fieldById(name).value);
};

/**
 * Swaps an editor in for every JSON field that has none, unless the visitor chose plain text since the chunk was
 * asked for: the toggle is read here, at the moment of the swap.
 *
 * @param {typeof import("./editor.js")} chunk
 */
const mountEditors = (chunk) => {
  if (plainToggle.checked) return;
  for (const name of JSON_FIELDS) {
    const field = fieldById(name);
    if (!editors.has(name) && field instanceof HTMLTextAreaElement) {
      editors.set(name, chunk.mountEditor(field, form));
      // A field refused before its editor existed shows the refusal on the editor as well.
      markField(name, field.getAttribute("aria-invalid") === "true");
      // A plain textarea never traps Tab, so its Esc hint shows only while an editor stands in its place.
      byId(`${name}-keys`).toggleAttribute("hidden", false);
    }
  }
};

/**
 * Takes every mounted editor down, writing each value back, and hides the Esc hints that went with them. Focus
 * moves to the textarea of the editor that held it, so a keyboard visitor keeps their place.
 */
const unmountEditors = () => {
  const held = [...editors].find(([, handle]) => handle.content === document.activeElement);
  for (const [name, handle] of editors) {
    handle.destroy();
    byId(`${name}-keys`).toggleAttribute("hidden", true);
  }
  editors.clear();
  if (held !== undefined) fieldById(held[0]).focus();
};

/**
 * The editor chunk's one request, or the request already made. It is asked for at most `MAX_CHUNK_REQUESTS` times a
 * page load: a failure drops the request so the next JSON-field focus asks once more, and a second failure ends it.
 * The status line says Loading only when the chunk is late, and Not loaded only when the visitor wants the editor.
 * The textareas are untouched either way (PLAY-10).
 */
const requestChunk = () => {
  if (editorChunk !== undefined || chunkRequests >= MAX_CHUNK_REQUESTS) return editorChunk;
  chunkRequests += 1;
  const slow = setTimeout(() => {
    if (!plainToggle.checked) setEditorStatus("loading");
  }, SLOW_CHUNK_MILLIS);
  const requested = import("./editor.js");
  editorChunk = requested;
  requested.then(
    () => {
      clearTimeout(slow);
      chunkLoaded = true;
      if (editorStatusState === "loading") setEditorStatus("clear");
    },
    () => {
      clearTimeout(slow);
      editorChunk = undefined;
      if (!plainToggle.checked) setEditorStatus("not-loaded");
    },
  );
  return requested;
};

// The first focus of a JSON field asks for the editor chunk, never the page load, and never while plain text is chosen.
form.addEventListener("focusin", (event) => {
  const target = event.target;
  if (plainToggle.checked || !(target instanceof HTMLTextAreaElement)) return;
  if (!JSON_FIELDS.some((name) => name === target.id)) return;
  requestChunk()?.then(mountEditors, () => undefined);
});

// A click on a field's label focuses its editor: the label points at a hidden textarea, which takes no focus.
for (const name of JSON_FIELDS) {
  byId(`${name}-label`).addEventListener("click", (event) => {
    const handle = editors.get(name);
    if (handle === undefined) return;
    event.preventDefault();
    handle.content.focus();
  });
}

// A toggle click fires `input`, which would start the worker as a typed key does; the toggle is not typing.
// Checking it needs no chunk, so a failed load never traps a visitor in the editor; unchecking never mounts at once.
plainToggle.addEventListener("input", (event) => event.stopPropagation());
plainToggle.addEventListener("change", () => {
  if (plainToggle.checked) {
    unmountEditors();
    setEditorStatus("plain");
  } else {
    setEditorStatus(chunkLoaded ? "editor" : "clear");
  }
});

/** Starts the worker ahead of a run, so the first evaluation does not wait for it. */
const warm = () => {
  if (typeof Worker !== "undefined") startWorker();
};
retry.addEventListener("click", () => run());
form.addEventListener("focusin", warm, { once: true });
form.addEventListener("input", warm, { once: true });

/** Newest first: a slower decode of an older link never overwrites the page a newer one opened. */
let openToken = 0;

/**
 * Loads the first preset and names why a shared link was not opened. The notice is written after the run,
 * because a run clears it.
 *
 * @param {import("./view.js").LinkCause} cause
 */
const fallBack = (cause) => {
  const first = presets[0];
  if (first === undefined) return;
  linkRun = 0;
  select.value = first.id;
  fillPreset(first.id);
  run(false);
  linkNotice.textContent = linkNoticeText(cause);
};

/**
 * Opens the address's fragment through the guarded decode: the worker starts at once, a preset or a decoded
 * state fills the fields and runs, and any refusal falls back to the first preset with its cause in the notice.
 * A decoded state is read only by the engine in the worker, and a field it refuses falls back the same way.
 */
const openFragment = async () => {
  if (location.hash === "") return;
  warm();
  const token = ++openToken;
  const opened = await decodeFragment(location.hash, presets);
  if (token !== openToken) return;
  if (opened._tag === "Rejected") {
    fallBack(opened.cause);
  } else if (opened._tag === "Preset") {
    linkRun = 0;
    select.value = opened.id;
    fillPreset(opened.id);
    run(false);
  } else {
    resetFields();
    for (const name of FIELD_IDS) fieldById(name).value = opened.fields[name];
    pushToEditors();
    select.value = "custom";
    summary.textContent = CUSTOM_SUMMARY;
    run(false);
    linkRun = runId;
  }
};

copy.removeAttribute("hidden");
copy.addEventListener("click", async () => {
  warm();
  shareLine.textContent = "";
  shareFallback.toggleAttribute("hidden", true);
  const current = currentFields();
  let fragment = presetFragment(current, presets);
  if (fragment === undefined) {
    const encoded = await encodeState(current);
    if (encoded._tag === "NotEncoded") {
      shareLine.textContent = shareStatus(encoded.cause === "TooLarge" ? "too-large" : "no-compression");
      return;
    }
    fragment = encoded.fragment;
  }
  history.replaceState(null, "", `#${fragment}`);
  try {
    await navigator.clipboard.writeText(location.href);
    shareLine.textContent = shareStatus("copied");
  } catch {
    // The one focus move the page makes: selecting the link needs focus, so the visitor can copy it by hand.
    shareField.value = location.href;
    shareFallback.toggleAttribute("hidden", false);
    shareField.focus();
    shareField.select();
    shareLine.textContent = shareStatus("clipboard-refused");
  }
});

addEventListener("hashchange", () => void openFragment());
void openFragment();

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
