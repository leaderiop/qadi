// @vitest-environment node
/**
 * Who a page is for, as the server decides it: the two cookies on render, sign-in and sign-out, and
 * the render that follows a sign-out. Every request goes through the app's own web handler, so the
 * cookies a test reads are the ones production sets.
 *
 * The expected keys are computed here with the harness's secret (`keyOf`), never read back from the
 * app, so "the key it rendered for" is checked against an independent computation.
 */
import { anonymous } from "@qadi/core";
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { SUBJECT_COOKIE_NAME } from "../src/client/SubjectCookie.ts";
import type { Persona } from "../src/domain/users.ts";
import { userOf } from "../src/domain/users.ts";
import { SUBJECT_COOKIE } from "../src/server/session.ts";
import { makeHarness, stateEntries } from "./support/Harness.ts";

const ARTICLE = "/articles/a-017";

/** The value a `Set-Cookie` line sets, decoded as a browser's cookie parser would. */
const valueOf = (lines: ReadonlyArray<string>, name: string): string | undefined => {
  const line = lines.find((candidate) => candidate.startsWith(`${name}=`));
  return line === undefined ? undefined : decodeURIComponent(line.slice(name.length + 1).split(";")[0] ?? "");
};

/** The attributes of the `Set-Cookie` line for `name`, without its value. */
const attributesOf = (lines: ReadonlyArray<string>, name: string): ReadonlyArray<string> =>
  (lines.find((candidate) => candidate.startsWith(`${name}=`)) ?? "").split("; ").slice(1);

describe("the session cookies", () => {
  it.effect("signing in answers 204 and sets qadi_session and qadi_subject with their attributes", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const answer = yield* harness.signIn("editor");

      assert.strictEqual(answer.status, 204);
      assert.strictEqual(answer.setCookies.length, 2);
      assert.strictEqual(valueOf(answer.setCookies, "qadi_session"), "editor");
      assert.strictEqual(valueOf(answer.setCookies, "qadi_subject"), yield* harness.keyOf(userOf("editor").subject));
      const session = attributesOf(answer.setCookies, "qadi_session");
      const subject = attributesOf(answer.setCookies, "qadi_subject");
      for (const attributes of [session, subject]) {
        assert.include(attributes, "Secure");
        assert.include(attributes, "SameSite=Lax");
        assert.include(attributes, "Path=/");
      }
      // The session is the one cookie script cannot read; the subject is the one the browser must.
      assert.include(session, "HttpOnly");
      assert.notInclude(subject, "HttpOnly");
    }),
  );

  it.effect("a sign-in body that does not decode answers 400 and sets no cookie", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      for (const body of ['{"user":"admin"}', '{"user":7}', "{}", "[]", "not json", ""]) {
        const answer = yield* harness.signInRaw(body);
        assert.strictEqual(answer.status, 400, body);
        assert.deepStrictEqual(answer.setCookies, [], body);
      }
    }),
  );

  it.effect("a render sets qadi_subject to the key it rendered for", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const personas: ReadonlyArray<Persona | undefined> = ["editor", "reporter", "reader", "auditor", undefined];
      const keys: Array<string> = [];
      for (const persona of personas) {
        const served = yield* harness.serveAs(ARTICLE, persona);
        const expected = yield* harness.keyOf(persona === undefined ? anonymous : userOf(persona).subject);
        assert.strictEqual(served.status, 200);
        assert.strictEqual(valueOf(served.setCookies, "qadi_subject"), expected, String(persona));
        assert.notInclude(attributesOf(served.setCookies, "qadi_subject"), "HttpOnly");
        for (const attribute of ["Secure", "SameSite=Lax", "Path=/"]) {
          assert.include(attributesOf(served.setCookies, "qadi_subject"), attribute, String(persona));
        }
        // A render never sets the session: that cookie is the visitor's own.
        assert.isUndefined(valueOf(served.setCookies, "qadi_session"));
        keys.push(expected);
      }
      assert.strictEqual(new Set(keys).size, 5);
    }),
  );

  it.effect("a request with no session renders as anonymous and sets anonymous's key", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const anonymousKey = yield* harness.keyOf(anonymous);
      const served = yield* harness.serveAs(ARTICLE, undefined);

      assert.strictEqual(valueOf(served.setCookies, "qadi_subject"), anonymousKey);
      assert.include(served.html, "Not signed in");
      assert.notInclude(served.html, "Publish article");
      // The page state seeds only entries asked under anonymous's key, and it seeds some.
      const entries = stateEntries(served).filter((entry) => entry.subject !== undefined);
      assert.isAbove(entries.length, 0);
      assert.isTrue(entries.every((entry) => entry.subject === anonymousKey));
      assert.include(entries.map((entry) => entry.query), "qadi/Decision");
      assert.include(entries.map((entry) => entry.query), "newsroom/Viewer");
    }),
  );

  it.effect("signing out clears both cookies with Max-Age=0, twice over", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      yield* harness.signIn("reporter");

      for (const attempt of [1, 2]) {
        const answer = yield* harness.signOut();
        assert.strictEqual(answer.status, 204, `sign-out ${attempt}`);
        assert.strictEqual(answer.setCookies.length, 2, `sign-out ${attempt}`);
        for (const name of ["qadi_session", "qadi_subject"]) {
          const attributes = attributesOf(answer.setCookies, name);
          assert.strictEqual(valueOf(answer.setCookies, name), "", `${name} ${attempt}`);
          for (const attribute of ["Max-Age=0", "Secure", "SameSite=Lax", "Path=/"]) {
            assert.include(attributes, attribute, `${name} ${attempt}`);
          }
        }
        assert.include(attributesOf(answer.setCookies, "qadi_session"), "HttpOnly");
        assert.notInclude(attributesOf(answer.setCookies, "qadi_subject"), "HttpOnly");
      }
    }),
  );

  it.effect("after sign-out the next render is anonymous and names no trace of the previous subject", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const editorKey = yield* harness.keyOf(userOf("editor").subject);
      const anonymousKey = yield* harness.keyOf(anonymous);

      yield* harness.signIn("editor");
      const before = yield* harness.serve(ARTICLE);
      assert.include(before.html, "Publish article");
      assert.strictEqual(valueOf(before.setCookies, "qadi_subject"), editorKey);

      yield* harness.signOut();
      const after = yield* harness.serve(ARTICLE);

      assert.strictEqual(after.status, 200);
      assert.strictEqual(valueOf(after.setCookies, "qadi_subject"), anonymousKey);
      // The editor appears in no part of the answer: markup, state, headers or cookies.
      const everything = [
        after.document,
        after.stateText,
        JSON.stringify(Array.from(after.headers.entries())),
        after.setCookies.join("\n"),
      ].join("\n");
      for (const trace of [editorKey, "omar", "Omar", "Publish article", "Needs sign-off", "Editor"]) {
        assert.notInclude(everything, trace, trace);
      }
      assert.include(after.html, "Not signed in");
      assert.isTrue(stateEntries(after).every((entry) => entry.subject === undefined || entry.subject === anonymousKey));
    }),
  );

  it.effect("a page revisited after a switch is rendered for the new subject", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const editorKey = yield* harness.keyOf(userOf("editor").subject);
      const reporterKey = yield* harness.keyOf(userOf("reporter").subject);

      yield* harness.signIn("editor");
      const before = yield* harness.serve(ARTICLE);
      assert.include(before.html, "Publish article");
      yield* harness.signIn("reporter");
      const after = yield* harness.serve(ARTICLE);

      assert.strictEqual(valueOf(after.setCookies, "qadi_subject"), reporterKey);
      assert.notInclude(after.html, "Publish article");
      // Its page state seeds only the reporter's decisions, and the editor's key appears nowhere in the answer.
      const entries = stateEntries(after).filter((entry) => entry.subject !== undefined);
      assert.isAbove(entries.length, 0);
      assert.isTrue(entries.every((entry) => entry.subject === reporterKey));
      const everything = [after.document, after.stateText, JSON.stringify(Array.from(after.headers.entries())), after.setCookies.join("\n")].join("\n");
      for (const trace of [editorKey, "omar", "Omar", "Editor", "Needs sign-off"]) {
        assert.notInclude(everything, trace, trace);
      }
    }),
  );

  it.effect("GET /session sets qadi_subject for the session it describes: anonymous's key once there is none", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      yield* harness.signIn("reporter");
      yield* harness.signOut();
      const answer = yield* harness.session();

      assert.deepStrictEqual(JSON.parse(answer.body), { user: null });
      assert.strictEqual(valueOf(answer.setCookies, "qadi_subject"), yield* harness.keyOf(anonymous));
      assert.notInclude(attributesOf(answer.setCookies, "qadi_subject"), "HttpOnly");
      for (const attribute of ["Secure", "SameSite=Lax", "Path=/"]) {
        assert.include(attributesOf(answer.setCookies, "qadi_subject"), attribute);
      }
      assert.isUndefined(valueOf(answer.setCookies, "qadi_session"));
      // The jar learned it, so the browser's one source of its key holds the key a render would set.
      assert.strictEqual(harness.subjectKey(), yield* harness.keyOf(anonymous));
    }),
  );

  it.effect("the client reads the cookie the server sets: the two names are the same", () =>
    Effect.sync(() => {
      assert.strictEqual(SUBJECT_COOKIE_NAME, SUBJECT_COOKIE);
    }),
  );

  it.effect("GET /session answers the session's persona or null, privately", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const none = yield* harness.session();
      assert.strictEqual(none.status, 200);
      assert.deepStrictEqual(JSON.parse(none.body), { user: null });

      yield* harness.signIn("reader");
      const reader = yield* harness.session();
      assert.deepStrictEqual(JSON.parse(reader.body), { user: "reader" });
      assert.strictEqual(reader.headers.get("cache-control"), "private, no-store");
      assert.include(reader.headers.get("vary") ?? "", "Cookie");
    }),
  );
});
