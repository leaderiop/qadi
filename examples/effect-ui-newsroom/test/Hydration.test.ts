// @vitest-environment happy-dom
/**
 * The hydration claims of EXAPP-02 for the article page, through the real per-request handler:
 * the page is rendered by the app's own `GET` route, adopted by the client role, and every
 * decision the client asks reaches the real decisions route, where the harness counts it.
 *
 * `effect/ui/html` is reached only through the harness and the app's own `start`, as the
 * binding's own hydration tests reach it (ADR-QD-230, BEH-QD-889).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { makeHarness, seededPolicies } from "./support/Harness.ts";

const ARTICLE = "/articles/a-017";

describe("a page hydrated under the cookie's key", () => {
  it.live(
    "a page rendered for one subject, hydrated under another's cookie, reads no seed: every gate starts Pending and the first /__decide request names the cookie's key",
    () =>
      Effect.gen(function* () {
        const harness = yield* makeHarness();
        const served = yield* harness.serve(ARTICLE, "editor");
        assert.include(served.html, "Publish article");
        const editorKey = harness.subjectKey();
        // The reporter's own render sets the cookie to the reporter's key: the only place a client's key comes from.
        yield* harness.serve(ARTICLE, "reporter");
        const reporterKey = harness.subjectKey();
        if (editorKey === undefined || reporterKey === undefined) return yield* Effect.die("no qadi_subject cookie was set");
        assert.notStrictEqual(editorKey, reporterKey);

        const seen = yield* harness.hydrate(served, reporterKey);

        assert.deepStrictEqual(seen.problems, []);
        const client = seen.frames.slice(1);
        // The editor's allowed markup is the server's frame 0 and appears in no client frame.
        assert.isAbove(client.length, 0);
        assert.isFalse(client.some((frame) => frame.text.includes("Publish article")));
        assert.isFalse(client.some((frame) => frame.text.includes("Needs sign-off")));
        assert.isFalse(client.some((frame) => frame.states.includes("Allowed") || frame.states.includes("Obligated")));
        // The first client frame is Pending: no gate read a seed.
        assert.include(client[0]?.states ?? [], "Pending");
        // Every question the client asked names the cookie's key, and none the editor's.
        assert.isAbove(seen.calls.length, 0);
        assert.strictEqual(seen.calls[0]?.subject, reporterKey);
        assert.isTrue(seen.calls.every((call) => call.subject === reporterKey));
      }),
  );

  it.live("a seeded page asks /__decide nothing inside the adoption window and re-checks each seed once after it", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const served = yield* harness.serve(ARTICLE, "editor");
      const seeded = seededPolicies(served);
      assert.deepStrictEqual([...seeded].sort(), ["publishArticle", "publishWithSignOff"]);

      const seen = yield* harness.hydrate(served, harness.subjectKey());

      assert.deepStrictEqual(seen.problems, []);
      // Every qadi/Decision fetch the client made began after the window closed, and none was sent before adoption.
      assert.isAbove(seen.fetches.length, 0);
      assert.isTrue(seen.fetches.every((fetch) => !fetch.inWindow));
      assert.strictEqual(seen.callsBeforeAdoption, 0);
      // After it, the startup re-check asks each seeded entry exactly once.
      assert.deepStrictEqual(seen.calls.flatMap((call) => call.policies).sort(), [...seeded].sort());
    }),
  );
});
