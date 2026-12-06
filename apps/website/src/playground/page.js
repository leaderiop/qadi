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
import { assertionsController } from "./assertions.js";
import { diffController } from "./diff.js";
import { sqlController } from "./sql.js";
import { decodeFragment, encodeState, presetFragment } from "./share.js";
import { mountTabs, selectedTab } from "./tabs.js";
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
import { whoController } from "./who.js";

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

/** Every field a refusal can name and a run resets: the four above and the Who can list's Subjects field. */
const MARKED_IDS = /** @type {const} */ ([...FIELD_IDS, "subjects"]);

/**
 * The fields that may wear the lazy JSON editor (PLAY-10); Action is a single line and never does.
 *
 * @type {ReadonlyArray<string>}
 */
const JSON_FIELDS = ["policy", "subject", "resource", "subjects"];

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
/** A request for the worker: one id counter serves every kind, so a reply is matched to its kind by its id. @typedef {{ id: number, kind: string, input: unknown }} Request */
/** Requests held until the worker is ready, at most one per kind; each is posted only if it is still its kind's newest. @type {Array<Request>} */
let queued = [];
let nextId = 0;
/** Each kind's newest request while it has no answer. A reply to any other id was superseded and is dropped. @type {Map<string, number>} */
const outstanding = new Map();
/** The tab controllers by request kind; the Result card is the `run` kind and has none. @type {Map<string, import("./tabs.js").TabController>} */
const controllers = new Map();
/** The inputs key of each tab's last request, so selecting a tab asks only when an input changed since. @type {Map<string, string>} */
const lastKey = new Map();
/**
 * The request lane of a Pin or a Clear. It reaches the worker as the `diff` kind, but is tracked apart from the Diff
 * tab's own comparison, so neither supersedes the other.
 */
const BASELINE_LANE = "diff-baseline";
/** True for a run the visitor started, which scrolls the answer into view under 60rem. */
let visitorRun = false;
/** The newest Result request and the four strings it sent, so a decided answer can be pinned as it was run. @type {{ id: number, fields: import("./engine.js").PlaygroundInput } | undefined} */
let sentRun;
/** The latest Result run as the Diff tab reads it: what it sent and how it ended. @type {import("./diff.js").LastRun | undefined} */
let lastRun;
/** @type {ReturnType<typeof setTimeout> | undefined} */
let loadTimer;
/** @type {ReturnType<typeof setTimeout> | undefined} */
let runTimer;

const clearRunTimer = () => {
  clearTimeout(runTimer);
  runTimer = undefined;
};

/**
 * Writes the card: each child's text and `hidden`, and the state the CSS keys off. Under 60rem a visitor's run
 * brings the card into view when it is outside the viewport, and never moves focus.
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
  for (const name of MARKED_IDS) {
    markField(name, false);
    byId(`${name}-error`).toggleAttribute("hidden", true);
  }
};

/**
 * Marks the field a `Refused` outcome names: invalid, described by its hint and its error line, the engine's
 * message written into the line.
 *
 * @param {import("./engine.js").PlaygroundOutcome | import("./engine.js").SqlOutcome | import("./engine.js").WhoOutcome} outcome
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

/** Keeps `aria-busy` on the result true exactly while any request, of any kind, has no answer. */
const updateBusy = () => result.setAttribute("aria-busy", outstanding.size > 0 ? "true" : "false");

/**
 * After a visitor's request under 60rem, brings the shown tab's status block into view when it is outside the
 * viewport, and never moves focus.
 *
 * @param {import("./tabs.js").TabController} controller
 */
const reveal = (controller) => {
  if (!visitorRun || !narrow.matches || selectedTab() !== controller.kind) return;
  const box = controller.status.getBoundingClientRect();
  if (box.top < 0 || box.bottom > innerHeight) controller.status.scrollIntoView({ block: "nearest" });
};

/**
 * @param {number} id
 * @param {import("./engine.js").PlaygroundOutcome} outcome
 */
const show = (id, outcome) => {
  if (id === linkRun && outcome._tag === "Refused") {
    fallBack({ _tag: "FieldRefused", input: outcome.input, message: outcome.message });
    return;
  }
  setCard(verdictView(outcome));
  setPanels(panelsView(outcome));
  markRefused(outcome);
  if (sentRun?.id === id) {
    lastRun = { fields: sentRun.fields, word: outcome._tag === "Decided" ? outcome.verdict : outcome._tag };
    diff.runChanged();
  }
};

/** What the Result card says a run ended as, for the states that are not a decision. @type {Readonly<Partial<Record<import("./view.js").LifecycleKind, "Stopped" | "Crashed" | "Not loaded">>>} */
const ENDED_AS = {
  stopped: "Stopped",
  crashed: "Crashed",
  "not-loaded-timeout": "Not loaded",
  "not-loaded-unsupported": "Not loaded",
};

/**
 * Shows an evaluator state in the Result card, with the empty panels when it made no decision.
 *
 * @param {import("./view.js").LifecycleKind} kind
 * @param {string} [message]
 */
const showLifecycle = (kind, message) => {
  setCard(lifecycleView(kind, message));
  const emptied = lifecyclePanels(kind);
  if (emptied !== undefined) setPanels(emptied);
};

/**
 * Shows an evaluator state for one kind of request: the Result card for `run`, else the tab's status block.
 * Retry loading shows for the one cause retrying can fix.
 *
 * @param {string} kind
 * @param {import("./view.js").LifecycleKind} state
 * @param {string} [message]
 */
const lifecycle = (kind, state, message) => {
  retry.toggleAttribute("hidden", state !== "not-loaded-timeout");
  if (kind === "run") {
    showLifecycle(state, message);
    const ended = ENDED_AS[state];
    if (ended !== undefined && sentRun !== undefined) {
      lastRun = { fields: sentRun.fields, word: ended };
      diff.runChanged();
    }
    return;
  }
  if (kind === BASELINE_LANE) {
    diff.showBaselineLifecycle(state);
    return;
  }
  const controller = controllers.get(kind);
  if (controller === undefined) return;
  controller.showLifecycle(state, message);
  reveal(controller);
};

/**
 * A worker-level state reaches the Result card and every tab with a request still unanswered, and those
 * requests are over. With none outstanding (the worker was warmed and never asked) it reaches the Result card.
 *
 * @param {import("./view.js").LifecycleKind} state
 * @param {string} [message]
 */
const failAll = (state, message) => {
  const hit = outstanding.size > 0 ? [...outstanding.keys()] : ["run"];
  outstanding.clear();
  updateBusy();
  for (const kind of hit) {
    lastKey.delete(kind);
    lifecycle(kind, state, message);
  }
};

/**
 * Shows a reply if it answers its kind's newest request; a reply to a superseded request is dropped.
 *
 * @param {string | undefined} kind
 * @param {number} id
 * @param {any} outcome
 */
const route = (kind, id, outcome) => {
  if (kind === undefined || outstanding.get(kind) !== id) return;
  outstanding.delete(kind);
  updateBusy();
  retry.toggleAttribute("hidden", true);
  if (kind === "run") {
    show(id, outcome);
    return;
  }
  if (kind === BASELINE_LANE) {
    diff.showBaseline(outcome);
    return;
  }
  const controller = controllers.get(kind);
  if (controller === undefined) return;
  controller.show(outcome);
  reveal(controller);
};

/** The kind of each id posted to the worker and not yet answered, oldest first: the run cap measures the oldest. @type {Map<number, string>} */
const unanswered = new Map();

/** Drops the worker and both timers; the next run starts a new one. */
const stopWorker = () => {
  clearTimeout(loadTimer);
  clearRunTimer();
  unanswered.clear();
  worker?.terminate();
  worker = undefined;
  isReady = false;
  queued = [];
  // The baseline lived in the worker's one slot and went with it.
  diff.baselineLost();
};

/** @param {Worker} posted */
const armRunTimer = (posted) => {
  runTimer = setTimeout(() => {
    runTimer = undefined;
    if (worker !== posted) return;
    stopWorker();
    failAll("stopped");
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

/** @param {Request} request */
const post = (request) => {
  const posted = worker;
  if (posted === undefined) return;
  posted.postMessage({ id: request.id, kind: request.kind === BASELINE_LANE ? "diff" : request.kind, input: request.input });
  unanswered.set(request.id, request.kind);
  lifecycle(request.kind, "running");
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
    failAll("crashed", error instanceof Error ? error.message : String(error));
    return;
  }
  const started = created;
  worker = started;
  loadTimer = setTimeout(() => {
    if (worker !== started) return;
    stopWorker();
    failAll("not-loaded-timeout");
  }, LOAD_CAP_MILLIS);
  started.addEventListener("error", (event) => {
    if (worker !== started) return;
    stopWorker();
    failAll("crashed", event.message);
  });
  started.addEventListener("message", (event) => {
    if (worker !== started) return;
    const data = event.data;
    if (data?.type === "ready") {
      isReady = true;
      clearTimeout(loadTimer);
      const waiting = queued;
      queued = [];
      for (const request of waiting) if (outstanding.get(request.kind) === request.id) post(request);
    } else if (data?.type === "outcome") {
      const kind = unanswered.get(data.id);
      answered(data.id, started);
      route(kind, data.id, data.outcome);
    } else if (data?.type === "defect") {
      answered(data.id, started);
      // A defect is the worker's, not its request's: one for a superseded request still ends every request outstanding,
      // and a defect with no id answers a request the worker could not read.
      // The card promises a restart on the next run, as the `error` path does: drop the worker so it is true.
      stopWorker();
      failAll("crashed", String(data.message));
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
 * Asks the worker for one request; a newer request of the same kind supersedes an older one, whose reply is
 * dropped, so no control is ever disabled. Before the worker is ready the request waits and its tab says Loading.
 *
 * @param {string} kind
 * @param {unknown} input
 * @returns {number} The request's id.
 */
const ask = (kind, input) => {
  const id = ++nextId;
  outstanding.set(kind, id);
  updateBusy();
  if (typeof Worker === "undefined") {
    failAll("not-loaded-unsupported");
    return id;
  }
  startWorker();
  if (worker === undefined) return id;
  const request = { id, kind, input };
  if (isReady) {
    post(request);
  } else {
    queued = [...queued.filter((waiting) => waiting.kind !== kind), request];
    lifecycle(kind, "loading");
  }
  return id;
};

/** @param {import("./tabs.js").TabController} controller */
const askTab = (controller) => {
  lastKey.set(controller.kind, controller.inputsKey());
  const request = controller.request();
  if (request === undefined) controller.show(undefined);
  else ask(request.kind, request.input);
};

/** The shown tab's controller, or `undefined` when the Result tab is shown. */
const shownController = () => controllers.get(selectedTab());

/**
 * Starts a run: the Result decision of the four fields, and the shown tab's own request (a hidden tab never
 * computes). Run policy is never disabled.
 *
 * @param {boolean} [byVisitor] False for a run the page starts itself, which never scrolls.
 * @returns {number} The id of the Result request.
 */
const run = (byVisitor = true) => {
  resetFields();
  linkNotice.textContent = "";
  visitorRun = byVisitor;
  const sent = currentFields();
  const id = ask("run", sent);
  sentRun = { id, fields: sent };
  const shown = shownController();
  if (shown !== undefined) askTab(shown);
  return id;
};

/**
 * The tab's own input changed (a dialect was chosen): ask it, but only when it is shown.
 *
 * @param {string} kind
 */
const runTab = (kind) => {
  const shown = shownController();
  if (shown === undefined || shown.kind !== kind) return;
  visitorRun = true;
  askTab(shown);
};

/** The preset the select names, or `undefined` for the hidden custom option. */
const selectedPreset = () => presets.find((preset) => preset.id === select.value);

/**
 * A preset's assertion rows as the Assertions tab shows them: each subject pretty-printed as the Subject field is.
 * A row's stored `mark` is the claims gate's promise and is never read here: the page marks from the real decision.
 *
 * @param {{ readonly assertions: ReadonlyArray<{ readonly subject: unknown, readonly expect: string }> }} preset
 */
const presetRows = (preset) =>
  preset.assertions.map((row) => ({ subject: JSON.stringify(row.subject, null, 2), expect: row.expect }));

/**
 * A preset's subject list as the Subjects field shows it, pretty-printed like the other JSON fields. Editing it never
 * switches the preset to Custom: the list is workbench state, not one of the four fields.
 *
 * @param {{ readonly subjects: ReadonlyArray<unknown> }} preset
 */
const presetSubjects = (preset) => JSON.stringify(preset.subjects, null, 2);

/** @param {string} id */
const fillPreset = (id) => {
  const preset = presets.find((candidate) => candidate.id === id);
  if (preset === undefined) return;
  resetFields();
  const texts = presetTexts(preset);
  for (const name of FIELD_IDS) fieldById(name).value = texts[name];
  fieldById("subjects").value = presetSubjects(preset);
  pushToEditors();
  summary.textContent = preset.summary;
  assertions.setRows(presetRows(preset));
};

// Lift the no-JS state: the fields become editable, the select usable and Run policy shown.
for (const name of MARKED_IDS) fieldById(name).removeAttribute("readonly");
select.removeAttribute("disabled");
byId("run").removeAttribute("hidden");
byId("editor-toggle").removeAttribute("hidden");

/** Shows each mounted editor the text its textarea now holds; the caller wrote every field first. */
const pushToEditors = () => {
  for (const [name, handle] of editors) handle.push(fieldById(name).value);
};

/**
 * Swaps an editor in for every visible JSON field that has none, unless the visitor chose plain text since the chunk
 * was asked for: the toggle is read here, at the moment of the swap. A field in a hidden tab panel waits until its
 * panel is shown, because a hidden container cannot be measured.
 *
 * @param {typeof import("./editor.js")} chunk
 */
const mountEditors = (chunk) => {
  if (plainToggle.checked) return;
  for (const name of JSON_FIELDS) {
    const field = fieldById(name);
    if (field.closest('[role="tabpanel"][hidden]') !== null) continue;
    if (!editors.has(name) && field instanceof HTMLTextAreaElement) {
      try {
        editors.set(name, chunk.mountEditor(field, form));
      } catch {
        // An editor that cannot stand leaves its textarea working, and the status line says so (PLAY-10).
        setEditorStatus("not-loaded");
        return;
      }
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

const sql = sqlController({ fields: currentFields, markRefused, ask: () => runTab("sql") });
controllers.set(sql.kind, sql);

const assertions = assertionsController({ fields: currentFields, markRefused });
controllers.set(assertions.kind, assertions);
const who = whoController({ fields: currentFields, markRefused });
controllers.set(who.kind, who);
const diff = diffController({
  fields: currentFields,
  lastRun: () => lastRun,
  askBaseline: (input) => {
    visitorRun = false;
    ask(BASELINE_LANE, input);
  },
  markRefused,
});
controllers.set(diff.kind, diff);
// The page loads on the first preset, so its rows are the ones shown until another is chosen.
if (presets[0] !== undefined) assertions.setRows(presetRows(presets[0]));

// Selecting a tab asks it only when an input changed since its last request; otherwise it shows its last answer.
mountTabs({
  onSelect: (name) => {
    // Showing the Who can panel is when its Subjects editor mounts, once the chunk is here and plain text is not chosen.
    if (name === "who") void editorChunk?.then(mountEditors, () => undefined);
    const controller = controllers.get(name);
    if (controller === undefined) return;
    visitorRun = true;
    if (controller.inputsKey() !== lastKey.get(controller.kind)) askTab(controller);
  },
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
    linkRun = run(false);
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
