// @ts-check
/**
 * The playground's module worker: one message in, one outcome out, off the main thread (PLAY-01).
 *
 * It is the only module graph that loads `effect` and `@qadi/core`, so the page script stays free of
 * both. It posts `ready` after its imports have run, then answers each `{ id, input }` message with
 * `{ type: "outcome", id, outcome }`, or `{ type: "defect", id, message }` when evaluation threw past
 * core's guards (a library defect, reported and never swallowed). A message that is not a request is a bug in
 * the page, the only sender, and is answered with a `defect` too (carrying the `id` when it has one), so the
 * page shows Crashed instead of waiting out its run cap.
 */
import * as Effect from "effect/Effect";
import { runPlayground } from "./engine.js";

globalThis.postMessage({ type: "ready" });

/**
 * @param {unknown} data
 * @returns {data is { id: number, input: import("./engine.js").PlaygroundInput }}
 */
const isRequest = (data) =>
  typeof data === "object" &&
  data !== null &&
  "id" in data &&
  typeof data.id === "number" &&
  "input" in data &&
  typeof data.input === "object" &&
  data.input !== null &&
  "policy" in data.input &&
  typeof data.input.policy === "string" &&
  "subject" in data.input &&
  typeof data.input.subject === "string" &&
  "resource" in data.input &&
  typeof data.input.resource === "string" &&
  "action" in data.input &&
  typeof data.input.action === "string";

globalThis.addEventListener("message", (event) => {
  const data = event.data;
  if (!isRequest(data)) {
    globalThis.postMessage({
      type: "defect",
      ...(typeof data === "object" && data !== null && "id" in data && typeof data.id === "number"
        ? { id: data.id }
        : {}),
      message: "The worker received a request it could not read.",
    });
    return;
  }
  const { id, input } = data;
  Effect.runPromise(runPlayground(input)).then(
    (outcome) => globalThis.postMessage({ type: "outcome", id, outcome }),
    (defect) =>
      globalThis.postMessage({
        type: "defect",
        id,
        message: defect instanceof Error ? defect.message : String(defect),
      }),
  );
});
