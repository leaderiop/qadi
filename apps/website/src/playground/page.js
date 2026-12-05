// @ts-check
/**
 * The playground page script: one lazy module worker, one run per submit, text-node output (PLAY-01).
 *
 * It imports neither `effect` nor `@qadi/core`; the worker graph does, so the main thread stays free of
 * both and the landing bundle never reaches them. Every write to the page goes through `textContent`,
 * because policy names, roles and engine messages are visitor text.
 */

/** @param {string} id */
const byId = (id) => {
  const element = document.getElementById(id);
  if (element === null) throw new Error(`playground: #${id} is missing`);
  return element;
};

const form = byId("playground");
if (!(form instanceof HTMLFormElement)) throw new Error("playground: #playground is not a form");
const verdict = byId("verdict");
const explanation = byId("explanation");
const trace = byId("trace");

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
 * @param {string} state
 * @param {string} word
 */
const setVerdict = (state, word) => {
  verdict.dataset.state = state;
  verdict.textContent = word;
};

/**
 * @param {number} id
 * @param {import("./engine.js").PlaygroundOutcome} outcome
 */
const show = (id, outcome) => {
  if (id !== runId) return;
  if (outcome._tag === "Decided") {
    setVerdict(outcome.verdict === "Allow" ? "allow" : "deny", outcome.verdict);
    explanation.textContent = outcome.explanation;
    trace.textContent = outcome.trace;
  } else if (outcome._tag === "Refused") {
    setVerdict("refused", "Refused");
    explanation.textContent = outcome.message;
    trace.textContent = "";
  } else {
    setVerdict("failed", "Failed");
    explanation.textContent = outcome.message;
    trace.textContent = "";
  }
};

/** @param {string} id */
const valueOf = (id) => {
  const field = byId(id);
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) {
    throw new Error(`playground: #${id} is not a text field`);
  }
  return field.value;
};

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const id = ++runId;
  setVerdict("running", "Running");
  spawn().then(
    (started) =>
      started.postMessage({
        id,
        input: {
          policy: valueOf("policy"),
          subject: valueOf("subject"),
          resource: valueOf("resource"),
          action: valueOf("action"),
        },
      }),
    (error) => {
      setVerdict("failed", "Not loaded");
      explanation.textContent = error instanceof Error ? error.message : String(error);
    },
  );
});
