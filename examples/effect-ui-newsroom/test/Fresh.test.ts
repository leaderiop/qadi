// @vitest-environment happy-dom
/**
 * A page state that does not read as ours renders the app once: the container is emptied and the app
 * mounted, so exactly one app is in the document and nothing of the served markup remains. The branch
 * is the app's own `start`, the one the browser entry calls, reading the text `#state` holds.
 *
 * `mountEffect` appends to its container and adopts nothing, so without `replaceChildren()` the page
 * would show the server's app and the client's side by side; the count of `h1` and `main` is that check.
 */
import { assert, describe, it } from "@effect/vitest";
import { readPageState } from "@qadi/effect-ui";
import * as Effect from "effect/Effect";
import type { Served } from "./support/Harness.ts";
import { makeHarness } from "./support/Harness.ts";
import { stateTextOf } from "../src/client/start.ts";

const ARTICLE = "/articles/a-017";

/** What a page the browser took over holds exactly once. */
const ONCE = ["h1", "main#content", '[data-testid="toolbar"]', '[data-testid="details-toggle"]'] as const;

/** `text` with the last `from` replaced by `to`: the last is a decision entry's, where a foreign subject is refused. */
const lastReplaced = (text: string, from: string, to: string): string => {
  const at = text.lastIndexOf(from);
  return at < 0 ? text : text.slice(0, at) + to + text.slice(at + from.length);
};

/** The served page with its state text replaced, as a cache or a proxy could. */
const withState = (served: Served, stateText: string): Served => ({ ...served, stateText });

describe("a page state that does not read as ours", () => {
  it.live("a page state that does not read as ours renders the app once from an emptied container", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      // The reporter first, so that the jar, the browser's, ends as the editor's.
      yield* harness.serve(ARTICLE, "reporter");
      const reporterKey = harness.subjectKey();
      const served = yield* harness.serve(ARTICLE, "editor");
      const editorKey = harness.subjectKey();
      if (editorKey === undefined || reporterKey === undefined) return yield* Effect.die("no qadi_subject cookie was set");
      // Not JSON at all, and a state in which one decision entry names another subject than the rest.
      const tampered = [
        "this is not json",
        lastReplaced(served.stateText, editorKey, reporterKey),
      ];

      for (const stateText of tampered) {
        const reading = yield* readPageState(stateText);
        assert.strictEqual(reading._tag, "Fresh", stateText.slice(0, 40));
        const counts: Array<number> = [];
        const hydrated = yield* harness.hydrate(withState(served, stateText), editorKey, (handle) =>
          Effect.gen(function* () {
            for (const selector of ONCE) counts.push(yield* handle.count(selector));
            // The app is interactive: its own button opens its own panel.
            yield* handle.click('[data-testid="details-toggle"]');
            counts.push(yield* handle.count("#details-panel"));
          }),
        );
        assert.deepStrictEqual(counts, [1, 1, 1, 1, 1], stateText.slice(0, 40));
        assert.include(hydrated.last.text, "Publish article");
        assert.isTrue(hydrated.calls.every((call) => call.subject === editorKey));
      }
    }),
  );

  it.live("a missing page state renders the app once", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const served = yield* harness.serve(ARTICLE, "editor");
      const editorKey = harness.subjectKey();
      if (editorKey === undefined) return yield* Effect.die("no qadi_subject cookie was set");
      // The document without its state element: the browser entry reads the empty text.
      const stripped = served.document.replace(/<script type="application\/json" id="state">[^<]*<\/script>/, "");
      assert.notInclude(stripped, 'id="state"');
      const stateText = stateTextOf(new DOMParser().parseFromString(stripped, "text/html"));
      assert.strictEqual(stateText, "");
      assert.strictEqual((yield* readPageState(stateText))._tag, "Fresh");
      const counts: Array<number> = [];

      yield* harness.hydrate({ ...served, document: stripped, stateText }, editorKey, (handle) =>
        Effect.gen(function* () {
          for (const selector of ONCE) counts.push(yield* handle.count(selector));
        }),
      );

      assert.deepStrictEqual(counts, [1, 1, 1, 1]);
    }),
  );

  it.live("a page state that is ours is adopted: its markup is the page, not a second one", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const served = yield* harness.serve(ARTICLE, "editor");
      const editorKey = harness.subjectKey();
      if (editorKey === undefined) return yield* Effect.die("no qadi_subject cookie was set");
      assert.strictEqual((yield* readPageState(served.stateText))._tag, "Adopt");
      const counts: Array<number> = [];

      const hydrated = yield* harness.hydrate(served, editorKey, (handle) =>
        Effect.gen(function* () {
          for (const selector of ONCE) counts.push(yield* handle.count(selector));
        }),
      );

      assert.deepStrictEqual(counts, [1, 1, 1, 1]);
      assert.strictEqual(hydrated.callsBeforeAdoption, 0);
    }),
  );
});
