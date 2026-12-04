// @vitest-environment happy-dom
/**
 * The desk of EXAPP-03: 200 rows, each one a question to `editArticle`, served already decided for
 * the requesting subject and re-checked after the adoption window in two requests of 100.
 *
 * Everything runs through the app's own handler: the page is the one production serves, the client
 * role hydrates it, and every `/__decide` call is counted at the handler seam by the harness.
 */
import { EvaluationServicesNone, encodeAuthSubject, subjectKeyOf } from "@qadi/core";
import { decisionLayer, localEvaluation, subjectInitialValue } from "@qadi/effect-ui";
import { assert, describe, it } from "@effect/vitest";
import * as Mac from "effect/crypto/Mac";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import { Locator, TestHost } from "effect/ui/testing";
import { articles } from "../src/domain/articles.ts";
import { listing } from "../src/domain/listing.ts";
import { catalog, HELD_ARTICLE_IDS } from "../src/domain/policies.ts";
import { userOf } from "../src/domain/users.ts";
import type { Persona } from "../src/domain/users.ts";
import { DeskTable } from "../src/ui/Desk.ts";
import { makeHarness } from "./support/Harness.ts";

const EDIT_LINK = /data-testid="row-edit-(a-\d{3})"/g;

/** The article ids that carry an `Edit` link in `markup`, in document order. */
const editLinks = (markup: string): ReadonlyArray<string> => Array.from(markup.matchAll(EDIT_LINK), (match) => match[1] ?? "");

const ResourceId = Schema.fromJsonString(Schema.Struct({ id: Schema.String }));

/** The article id a decisions row named, from the text its resource went on the wire as. */
const idOf = (resource: string): string =>
  Option.match(Schema.decodeUnknownOption(ResourceId)(resource), { onNone: () => "", onSome: (row) => row.id });

/** The ids a persona may edit: the rule in plain words (desk, authorship, the hold), not an evaluation of the catalog. */
const editableBy = (persona: Persona): ReadonlyArray<string> =>
  articles
    .filter((article) => !HELD_ARTICLE_IDS.includes(article.id))
    .filter((article) =>
      persona === "editor" ? article.desk === "politics" : persona === "reporter" ? article.authorId === "nadia" : false,
    )
    .map((article) => article.id);

describe("the desk", () => {
  it.live("the desk's 200 rows are re-checked after the window in exactly two /__decide requests for editArticle", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const served = yield* harness.serve("/", "editor");
      assert.strictEqual(served.status, 200);

      const seen = yield* harness.hydrate(served, harness.subjectKey());

      assert.deepStrictEqual(seen.problems, []);
      // Nothing is asked inside the window, and the re-check starts only after it.
      assert.strictEqual(seen.callsBeforeAdoption, 0);
      assert.isAbove(seen.fetches.length, 0);
      assert.isTrue(seen.fetches.every((fetch) => !fetch.inWindow));
      // Two requests, 100 rows each, every row for editArticle, every article once.
      const edits = seen.calls.filter((call) => call.policies.includes("editArticle"));
      assert.strictEqual(edits.length, 2, `calls: ${JSON.stringify(seen.calls.map((call) => call.policies.length))}`);
      assert.deepStrictEqual(
        edits.map((call) => call.policies.length),
        [100, 100],
      );
      assert.isTrue(edits.every((call) => call.policies.every((policy) => policy === "editArticle")));
      const asked = edits.flatMap((call) => call.resources.map(idOf));
      assert.deepStrictEqual([...asked].sort(), articles.map((article) => article.id));
    }));

  it.live("an editor's served desk links Edit on the rows they may edit and a dash on the rest", () =>
    Effect.gen(function* () {
      for (const persona of ["editor", "reporter", "reader"] as const) {
        const harness = yield* makeHarness();
        const served = yield* harness.serve("/", persona);
        assert.strictEqual(served.status, 200);
        const expected = editableBy(persona);

        assert.deepStrictEqual([...editLinks(served.html)], [...expected], `${persona}: served`);
        // A denied row says so to a screen reader and shows a dash; it has no link.
        assert.strictEqual(
          (served.html.match(/Not editable by you/g) ?? []).length,
          articles.length - expected.length,
          `${persona}: denied rows`,
        );
        assert.notInclude(served.html, "Checking edit access");

        const seen = yield* harness.hydrate(served, harness.subjectKey());
        assert.deepStrictEqual(seen.problems, []);
        assert.deepStrictEqual(seen.last.testIds.filter((id) => id.startsWith("row-edit-")), expected.map((id) => `row-edit-${id}`), `${persona}: hydrated`);
      }
    }));

  it.live("a row being checked shows the placeholder and the table is busy until every row settles", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      // The page is rendered for the editor and read by the reporter: no seed is read, so every row is asked.
      const served = yield* harness.serve("/", "editor");
      yield* harness.serve("/", "reporter");
      const reporterKey = harness.subjectKey();
      const reporterRows = editableBy("reporter").map((id) => `row-edit-${id}`);

      const seen = yield* harness.hydrate(served, reporterKey);

      assert.deepStrictEqual(seen.problems, []);
      const client = seen.frames.slice(1);
      const first = client[0];
      assert.strictEqual(first?.states.filter((state) => state === "Pending").length, articles.length);
      assert.deepStrictEqual(first?.busy, ["true"]);
      assert.include(first?.text ?? "", "…");
      // Never a stale Edit: no client frame links a row the reporter may not edit, and the editor's links are gone at once.
      assert.deepStrictEqual(first?.testIds, []);
      for (const frame of client) {
        assert.isTrue(frame.testIds.every((id) => reporterRows.includes(id)));
      }
      // A settled row never reverts: the number of waiting rows only falls.
      const waiting = client.map((frame) => frame.states.filter((state) => state === "Pending" || state === "Rechecking").length);
      assert.isTrue(waiting.every((count, index) => index === 0 || count <= (waiting[index - 1] ?? 0)));
      assert.deepStrictEqual(seen.last.busy, ["false"]);
      assert.strictEqual(seen.last.states.filter((state) => state === "Pending").length, 0);
      assert.deepStrictEqual([...seen.last.testIds], reporterRows);
    }));

  it.live("a settled row never reverts to the placeholder until a re-check starts", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const served = yield* harness.serve("/", "editor");

      const seen = yield* harness.hydrate(served, harness.subjectKey());

      // The startup re-check of a seeded desk keeps every settled row as it is: no frame waits.
      assert.strictEqual(seen.calls.length, 2);
      assert.isTrue(seen.frames.every((frame) => !frame.states.includes("Pending") && !frame.states.includes("Rechecking")));
      assert.isTrue(seen.frames.every((frame) => frame.busy.every((busy) => busy === "false")));
      assert.isTrue(seen.frames.every((frame) => frame.testIds.length === editableBy("editor").length));
    }));

  it.live("a row whose check fails reads Check failed", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const served = yield* harness.serve("/", "editor");
      yield* harness.serve("/", "reader");
      harness.fail(true);

      const seen = yield* harness.hydrate(served, harness.subjectKey());

      assert.strictEqual(seen.last.states.filter((state) => state === "Failed").length, articles.length);
      assert.include(seen.last.text, "Check failed");
      assert.deepStrictEqual(seen.last.testIds, []);
      assert.isTrue(seen.frames.slice(1).every((frame) => frame.testIds.length === 0));
      assert.deepStrictEqual(seen.last.busy, ["false"]);
    }));
});

/** The desk table on a DOM-free host, for the editor, over `rows`. */
const mounted = (rows: typeof listing) =>
  Effect.gen(function* () {
    const subject = userOf("editor").subject;
    const key = yield* subjectKeyOf(subject, yield* Mac.key(Mac.hmacSha256, new TextEncoder().encode("desk-test-key")));
    const wire = yield* Effect.fromResult(encodeAuthSubject(subject));
    const environment = decisionLayer(catalog, { role: "client", evaluate: localEvaluation(EvaluationServicesNone) }).pipe(
      Layer.provideMerge(
        AtomRegistry.layerOptions({ initialValues: [subjectInitialValue({ key, subject: Option.some(Redacted.make(wire)) })] }),
      ),
      Layer.provideMerge(TestHost.layer()),
    );
    return yield* Effect.gen(function* () {
      const root = yield* TestHost.mount(DeskTable, { rows });
      yield* TestHost.settle;
      return { text: root.text(), tables: root.all(Locator.tag("table")).length };
    }).pipe(Effect.scoped, Effect.provide(environment));
  }).pipe(Effect.provide(Mac.layerWebCrypto), Effect.provide(SecureRandom.layerWebCrypto));

describe("the desk table", () => {
  it.effect("the count line reads 0 articles, 1 article and 200 articles", () =>
    Effect.gen(function* () {
      assert.include((yield* mounted([])).text, "0 articles");
      const one = (yield* mounted(listing.slice(0, 1))).text;
      assert.include(one, "1 article");
      assert.notInclude(one, "1 articles");
      assert.include((yield* mounted(listing)).text, "200 articles");
    }));

  it.effect("an empty desk renders the empty state", () =>
    Effect.gen(function* () {
      const empty = yield* mounted([]);
      assert.include(empty.text, "No articles on this desk");
      assert.include(empty.text, "There is nothing to show. Reload the page to ask again.");
      assert.strictEqual(empty.tables, 0);
      assert.strictEqual((yield* mounted(listing.slice(0, 3))).tables, 1);
    }));
});
