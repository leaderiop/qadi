// @ts-check
/**
 * The playground's module worker: one message in, one outcome out, off the main thread (PLAY-01).
 *
 * It is the only module graph that loads `effect` and `@qadi/core`, so the page script stays free of
 * both. It posts `ready` after its imports have run, then answers each `{ id, kind, input }` message with
 * `{ type: "outcome", id, outcome }`, or `{ type: "defect", id, message }` when evaluation threw past
 * core's guards (a library defect, reported and never swallowed). `kind` is a closed set with one input guard
 * each; a message that is not a request of one of them is a bug in the page, the only sender, and is answered
 * with a `defect` too (carrying the `id` when it has one), so the page shows Crashed instead of waiting out its
 * run cap. Requests run one after another in post order, so the diff baseline sees them as the page posted them.
 */
import * as Effect from "effect/Effect";
import { makeDiffSession, runAssertions, runPlayground, runSql, runWhoCan } from "./engine.js";

globalThis.postMessage({ type: "ready" });

/**
 * The page's one diff baseline. The worker is its only owner, so "one slot, gone with the worker" holds without
 * the engine keeping any module state of its own.
 */
const session = makeDiffSession();

/** @typedef {import("./engine.js").AssertionsInput} AssertionsInput */
/** @typedef {import("./engine.js").PlaygroundInput} PlaygroundInput */
/** @typedef {import("./engine.js").WhoInput} WhoInput */
/** @typedef {import("./engine.js").SqlInput} SqlInput */

const DIALECTS = ["postgres", "mysql", "sqlite"];

/**
 * @param {unknown} value
 * @param {ReadonlyArray<string>} keys
 * @returns {value is Readonly<Record<string, string>>}
 */
const hasStrings = (value, keys) =>
  typeof value === "object" &&
  value !== null &&
  keys.every((key) => typeof Reflect.get(value, key) === "string");

/**
 * @param {unknown} input
 * @returns {input is PlaygroundInput}
 */
const isRunInput = (input) => hasStrings(input, ["policy", "subject", "resource", "action"]);

/**
 * @param {unknown} input
 * @returns {input is SqlInput}
 */
const isSqlInput = (input) =>
  hasStrings(input, ["policy", "subject", "action", "dialect"]) && DIALECTS.includes(input.dialect);

/**
 * @param {unknown} input
 * @returns {input is AssertionsInput}
 */
const isAssertionsInput = (input) => {
  if (!hasStrings(input, ["policy", "resource", "action"])) return false;
  const rows = Reflect.get(input, "rows");
  return Array.isArray(rows) && rows.every((row) => hasStrings(row, ["subject"]));
};

/**
 * @param {unknown} input
 * @returns {input is WhoInput}
 */
const isWhoInput = (input) => hasStrings(input, ["policy", "resource", "action", "subjects"]);

/**
 * @typedef {{ readonly mode: "clear" } | { readonly mode: "pin" | "compare", readonly fields: PlaygroundInput }} DiffInput
 */

/**
 * @param {unknown} input
 * @returns {input is DiffInput}
 */
const isDiffInput = (input) => {
  if (typeof input !== "object" || input === null) return false;
  const mode = Reflect.get(input, "mode");
  return mode === "clear" || ((mode === "pin" || mode === "compare") && isRunInput(Reflect.get(input, "fields")));
};

/**
 * The program a request asks for, or `undefined` when its kind is unknown or its input is not that kind's.
 *
 * @param {unknown} data
 * @returns {{ id: number, program: Effect.Effect<unknown> } | undefined}
 */
const requested = (data) => {
  if (typeof data !== "object" || data === null) return undefined;
  if (!("id" in data) || typeof data.id !== "number") return undefined;
  if (!("kind" in data) || !("input" in data)) return undefined;
  const { id, kind, input } = data;
  if (kind === "run" && isRunInput(input)) return { id, program: runPlayground(input) };
  if (kind === "sql" && isSqlInput(input)) return { id, program: runSql(input) };
  if (kind === "assertions" && isAssertionsInput(input)) return { id, program: runAssertions(input) };
  if (kind === "who" && isWhoInput(input)) return { id, program: runWhoCan(input) };
  if (kind === "diff" && isDiffInput(input)) {
    return {
      id,
      program:
        input.mode === "clear" ? session.clear() : input.mode === "pin" ? session.pin(input.fields) : session.compare(input.fields),
    };
  }
  return undefined;
};

/** The settled end of the last request's run. */
let tail = Promise.resolve();

globalThis.addEventListener("message", (event) => {
  const data = event.data;
  const request = requested(data);
  if (request === undefined) {
    globalThis.postMessage({
      type: "defect",
      ...(typeof data === "object" && data !== null && "id" in data && typeof data.id === "number"
        ? { id: data.id }
        : {}),
      message: "The worker received a request it could not read.",
    });
    return;
  }
  const { id, program } = request;
  // One request at a time, in post order: the diff slot is order-sensitive, and a fiber that yields mid-run must
  // not let a later request finish first. A handler can still throw (`postMessage` on a value that cannot be cloned),
  // so the last `catch` reports that as a defect and keeps the tail alive: a rejected tail would silence every later request.
  /** @param {unknown} defect */
  const postDefect = (defect) =>
    globalThis.postMessage({ type: "defect", id, message: defect instanceof Error ? defect.message : String(defect) });
  tail = tail.then(() =>
    Effect.runPromise(program)
      .then((outcome) => globalThis.postMessage({ type: "outcome", id, outcome }), postDefect)
      .catch(postDefect)
      .catch(() => undefined),
  );
});
