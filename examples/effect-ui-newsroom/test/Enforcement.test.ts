// @vitest-environment node
/**
 * Enforcement of EXAPP-03: a decisions allow is presentation, and the guarded routes decide on the
 * article the server holds.
 *
 * The reporter asks `/__decide` about another reporter's draft with a resource that claims the draft
 * is hers, or is published. The route evaluates the policy over the resource the client sent, as it
 * is documented to, and answers `Allow`. The two guarded routes load the article from the server's own
 * store and never read the client's claim, so the same reporter is refused 403 by both.
 */
import { DECISIONS_ROUTE_PATH, decodeDecisionsAnswer } from "@qadi/core";
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import { karimPoliticsDraft } from "../src/domain/articles.ts";
import { catalog } from "../src/domain/policies.ts";
import { userOf } from "../src/domain/users.ts";
import { makeHarness } from "./support/Harness.ts";

const DRAFT = karimPoliticsDraft;
const READ = `/api/articles/${DRAFT.id}`;
const PUBLISH = `/api/articles/${DRAFT.id}/publish`;

/** Every field the article carries; none may appear in a refusal. */
const articleFieldsIn = (text: string): ReadonlyArray<string> =>
  [DRAFT.title, DRAFT.body, DRAFT.authorId, DRAFT.desk].filter((field) => text.includes(field));

describe("a forged projection is presentation, not enforcement", () => {
  it.effect("a forged projection that /__decide allows is still refused 403 by both guarded routes", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      // Signing in as the reporter sets the cookies the browser would hold.
      yield* harness.serve("/", "reporter");
      const key = harness.subjectKey();
      if (key === undefined) return yield* Effect.die("no qadi_subject cookie was set");
      const reporter = userOf("reporter").subject.id;
      // What the draft really is, and the two lies: it is the reporter's, and it is published.
      const claimedOwn = { id: DRAFT.id, authorId: reporter, desk: DRAFT.desk, status: DRAFT.status };
      const claimedPublished = { id: DRAFT.id, authorId: DRAFT.authorId, desk: DRAFT.desk, status: "published" };

      const decide = (rows: ReadonlyArray<{ readonly policy: string; readonly resource: object }>) =>
        harness
          .request(DECISIONS_ROUTE_PATH, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ subject: key, rows: rows.map((row, index) => ({ id: `r${index}`, ...row })) }),
          })
          .pipe(
            Effect.map((answer) => {
              assert.strictEqual(answer.status, 200);
              const decoded = decodeDecisionsAnswer(JSON.parse(answer.body));
              if (Result.isFailure(decoded) || decoded.success._tag !== "Answered") return assert.fail("not an answered reply");
              return decoded.success.rows.map((row) => row.answer._tag);
            }),
          );

      // The honest resource is refused: this is what the guarded routes will see.
      assert.deepStrictEqual(
        yield* decide([
          { policy: catalog.ref("readArticle"), resource: { id: DRAFT.id, authorId: DRAFT.authorId, desk: DRAFT.desk, status: DRAFT.status } },
        ]),
        ["SeededDeny"],
      );
      // The lies are allowed: /__decide answers for the resource the client describes.
      assert.deepStrictEqual(
        yield* decide([
          { policy: catalog.ref("readArticle"), resource: claimedOwn },
          { policy: catalog.ref("editArticle"), resource: claimedOwn },
          { policy: catalog.ref("readArticle"), resource: claimedPublished },
        ]),
        ["SeededAllow", "SeededAllow", "SeededAllow"],
      );

      // The guarded routes load the article from the server and refuse the same reporter, whatever she claims.
      const read = yield* harness.request(READ, { method: "GET" });
      assert.strictEqual(read.status, 403);
      assert.deepStrictEqual(articleFieldsIn(read.body), []);
      for (const claim of [claimedOwn, claimedPublished]) {
        const publish = yield* harness.request(PUBLISH, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(claim),
        });
        assert.strictEqual(publish.status, 403);
        assert.deepStrictEqual(articleFieldsIn(publish.body), []);
      }
    }),
  );

  it.effect("the guarded read answers an editor the article and an unknown id 404", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      yield* harness.serve("/", "editor");
      const read = yield* harness.request(READ, { method: "GET" });
      assert.strictEqual(read.status, 200);
      assert.include(read.body, DRAFT.body);
      // What an editor may read is the editor's: no shared cache keeps it.
      assert.strictEqual(read.headers.get("cache-control"), "private, no-store");
      assert.include((read.headers.get("vary") ?? "").split(",").map((name) => name.trim()), "Cookie");
      assert.strictEqual((yield* harness.request("/api/articles/a-999", { method: "GET" })).status, 404);
      assert.strictEqual((yield* harness.request("/api/articles/a-999/publish", { method: "POST" })).status, 404);
      // The page for an id nobody holds is a 404 too.
      assert.strictEqual((yield* harness.serve("/articles/a-999")).status, 404);
    }),
  );

  it.effect("two concurrent publish requests carrying a forged body are both refused 403", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      yield* harness.serve("/", "reporter");
      const forged = JSON.stringify({ id: DRAFT.id, authorId: userOf("reporter").subject.id, desk: DRAFT.desk, status: "published" });
      const send = harness.request(PUBLISH, { method: "POST", headers: { "content-type": "application/json" }, body: forged });

      const answers = yield* Effect.all([send, send], { concurrency: "unbounded" });

      assert.deepStrictEqual(answers.map((answer) => answer.status), [403, 403]);
      // The store is as it was: an editor still reads the draft as a draft.
      yield* harness.serve("/", "editor");
      assert.include((yield* harness.request(READ, { method: "GET" })).body, `"status":"${DRAFT.status}"`);
    }),
  );
});
