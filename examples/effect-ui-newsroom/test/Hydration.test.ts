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

  it.live("the first client frame shows the served markup and every seeded gate reads its seed's verdict", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const served = yield* harness.serve(ARTICLE, "editor");

      const seen = yield* harness.hydrate(served, harness.subjectKey());

      assert.deepStrictEqual(seen.problems, []);
      const [served0, first] = seen.frames;
      assert.deepStrictEqual(first, served0);
      assert.deepStrictEqual(served0?.states, ["Allowed", "Obligated"]);
      // No frame between the served one and the last shows a gate waiting.
      assert.isFalse(seen.frames.some((frame) => frame.states.includes("Pending")));
    }),
  );

  it.live("the sign-off gate renders its obligated arm, never its allowed arm", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const served = yield* harness.serve(ARTICLE, "editor");
      assert.include(served.html, 'data-testid="signoff-chip"');
      assert.include(served.html, 'data-state="Obligated"');
      assert.include(served.html, "Needs sign-off");

      const seen = yield* harness.hydrate(served, harness.subjectKey());

      // The obligated allow is the chip on every frame, and no frame shows it as a plain allow.
      assert.isTrue(seen.frames.every((frame) => frame.states.filter((state) => state === "Obligated").length === 1));
      assert.isTrue(seen.frames.every((frame) => frame.text.includes("Needs sign-off")));
      assert.strictEqual(seen.frames.filter((frame) => frame.states.filter((state) => state === "Allowed").length > 1).length, 0);
    }),
  );

  it.live("the late Show details gate asks /__decide on its own after adoption", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const served = yield* harness.serve(ARTICLE, "editor");
      assert.notInclude(served.html, "Your access");
      assert.notInclude(seededPolicies(served).join(","), "editArticle");

      const seen = yield* harness.hydrate(served, harness.subjectKey(), (page) => page.click('[data-testid="details-toggle"]'));

      assert.deepStrictEqual(seen.problems, []);
      const late = seen.calls.filter((call) => call.policies.includes("editArticle"));
      assert.strictEqual(late.length, 1);
      // It came after the startup re-check of the seeds, and was asked once.
      assert.isTrue(seen.calls.slice(0, -1).every((call) => !call.policies.includes("editArticle")));
      assert.include(seen.last.text, "Your access");
      assert.match(seen.last.text, /Edit this article(Yes|No)/);
    }),
  );

  it.live("a Show details row reads Couldn't check when its fetch fails", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const served = yield* harness.serve(ARTICLE, "editor");

      const seen = yield* harness.hydrate(served, harness.subjectKey(), (page) =>
        Effect.gen(function* () {
          harness.fail(true);
          yield* page.click('[data-testid="details-toggle"]');
        }),
      );

      assert.include(seen.last.text, "Edit this article");
      assert.include(seen.last.text, "Couldn't check");
    }),
  );
});
