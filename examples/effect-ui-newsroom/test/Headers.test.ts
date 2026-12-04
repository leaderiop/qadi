// @vitest-environment node
/**
 * No HTML answer of the app can be stored by a shared cache or served for another cookie, whatever
 * its status: one wrapper sets `Cache-Control: private, no-store` and `Vary: Cookie` around the page
 * handler, its 404, its redirect and its 500, and the decisions route keeps its own, undoubled.
 *
 * The redirect is a real one: the router answers a trailing slash with 301 at the canonical URL.
 * The routes declare no search key, so the other redirect form (an undeclared key, answered 302)
 * is not reachable and has no case here.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { karimPoliticsDraft } from "../src/domain/articles.ts";
import { isOwnPath } from "../src/server/page.ts";
import { makeHarness } from "./support/Harness.ts";

/** The text of the document's `<title>`, which the server marks with a `data-eui` attribute. */
const titleOf = (document: string): string | undefined => /<title[^>]*>([^<]*)<\/title>/.exec(document)?.[1];

/** What `Cache-Control` and `Vary` must read on every HTML answer. */
const assertPrivate = (headers: Headers, label: string) => {
  assert.strictEqual(headers.get("cache-control"), "private, no-store", label);
  assert.include((headers.get("vary") ?? "").split(",").map((name) => name.trim()), "Cookie", label);
};

describe("the cache headers of every HTML answer", () => {
  it.effect("every HTML response carries private, no-store and Vary: Cookie: 200, 404, a redirect and a 500", () =>
    Effect.gen(function* () {
      const failing = yield* makeHarness({
        beforeRender: (page) => (page.url === "/boom" ? Effect.die(new Error("boom: a secret detail")) : Effect.void),
      });

      const ok = yield* failing.serve("/");
      assert.strictEqual(ok.status, 200);
      assertPrivate(ok.headers, "200");

      const missing = yield* failing.serve("/no/such/path");
      assert.strictEqual(missing.status, 404);
      assertPrivate(missing.headers, "404");

      const redirected = yield* failing.serve("/articles/a-017/");
      assert.strictEqual(redirected.status, 301);
      assert.strictEqual(redirected.headers.get("location"), "/articles/a-017");
      assertPrivate(redirected.headers, "301");

      const broken = yield* failing.serve("/boom");
      assert.strictEqual(broken.status, 500);
      assertPrivate(broken.headers, "500");
    }),
  );

  it.effect("a trailing-slash redirect never names another origin: //host, /\\host and /%2Fhost are not redirected", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();

      for (const path of ["//evil.com/", "/\\evil.com/", "/%2Fevil.com/"]) {
        const answer = yield* harness.serve(path);
        const location = answer.headers.get("location");
        assert.notInclude([301, 302], answer.status, path);
        assert.isTrue(location === null || /^\/(?![/\\])/.test(location), `${path} -> ${location}`);
        assertPrivate(answer.headers, path);
      }
    }),
  );

  it.effect("the redirect guard accepts only a path with one leading slash and no control character or backslash", () =>
    Effect.sync(() => {
      for (const own of ["/", "/articles/a-001", "/%09/evil.com", "/%5Cevil.com"]) {
        assert.isTrue(isOwnPath(own), JSON.stringify(own));
      }
      for (const foreign of [
        "//evil.com",
        "/\\evil.com",
        "/\t/evil.com",
        "/\n/evil.com",
        "/\r/evil.com",
        "/\u0000/evil.com",
        "/\u007f/evil.com",
        "/a\\b",
        "",
        "evil.com",
        "https://evil.com",
      ]) {
        assert.isFalse(isOwnPath(foreign), JSON.stringify(foreign));
      }
    }),
  );

  it.effect("a redirect never carries a control character or a backslash: %09, %0a, %0d, %00 and %5C", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();

      for (const path of ["/%09/evil.com/", "/%0a/evil.com/", "/%0d/evil.com/", "/%00/evil.com/", "/%5Cevil.com/"]) {
        const answer = yield* harness.serve(path);
        const location = answer.headers.get("location");
        // The trailing-slash redirect still happens, so the test reads a real `Location`, not an absent one.
        assert.strictEqual(answer.status, 301, path);
        assert.isTrue(location !== null && isOwnPath(location), `${path} -> ${location}`);
        assertPrivate(answer.headers, path);
      }
    }),
  );

  it.effect("the 404 page is the app's catch-all, with a link back to the desk", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const missing = yield* harness.serve("/no/such/path");

      assert.include(missing.html, "Page not found");
      assert.include(missing.html, "There is nothing at this address.");
      assert.include(missing.html, 'href="/"');
      assert.strictEqual(titleOf(missing.document), "Not found — Qadi newsroom (Effect UI)");
    }),
  );

  it.effect("the 500 page carries no state and no cause", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness({ beforeRender: () => Effect.die(new Error("boom: a secret detail")) });
      const broken = yield* harness.serve("/articles/a-017", "editor");

      assert.strictEqual(broken.status, 500);
      assert.include(broken.document, "Something went wrong");
      assert.include(broken.document, "The page could not be rendered. Reload to try again.");
      assert.notInclude(broken.document, 'id="state"');
      assert.strictEqual(broken.stateText, "");
      for (const leaked of ["boom", "secret", "Error", "stack", " at ", "omar"]) {
        assert.notInclude(broken.document, leaked, leaked);
      }
      // It is not the page of a subject: nothing of the session reaches it.
      assert.deepStrictEqual(broken.setCookies, []);
    }),
  );

  it.effect("the decisions route keeps its own headers, once", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const answer = yield* harness.request("/__decide", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      });

      assert.strictEqual(answer.status, 400);
      assert.strictEqual(answer.headers.get("cache-control"), "private, no-store");
      assert.strictEqual(answer.headers.get("vary"), "Cookie");
    }),
  );

  it.effect("each page carries its document title", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();

      assert.strictEqual(titleOf((yield* harness.serve("/")).document), "Desk — Qadi newsroom (Effect UI)");
      assert.strictEqual(titleOf((yield* harness.serve("/articles/a-017")).document), "Article a-017: business desk report — Qadi newsroom (Effect UI)");
    }),
  );

  it.effect("an article withheld from the viewer is titled by its id only", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const served = yield* harness.serve(`/articles/${karimPoliticsDraft.id}`);

      assert.strictEqual(titleOf(served.document), `Article ${karimPoliticsDraft.id} — Qadi newsroom (Effect UI)`);
      assert.notInclude(titleOf(served.document) ?? "", karimPoliticsDraft.title);
    }),
  );
});
