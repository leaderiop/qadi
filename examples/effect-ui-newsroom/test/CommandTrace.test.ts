// @vitest-environment happy-dom
/**
 * The premise of the caused-by join: the trace of a `PublishArticle` Command run and the trace
 * of the server decision that run causes are one trace, so a record can be joined to its Command by trace id alone.
 *
 * The editor's page is hydrated under the client role with a memory `MessageLog`, the publish button is pressed, and
 * the request it sends reaches the app's own web handler, as the harness does for every test. The log's
 * `CommandStarted` entry for `PublishArticle` carries the run's trace id; the server's decision record for the
 * publish route, read back from the editor's backlog, carries the evaluation's. The two are compared for equality.
 */
import { decodeStoredRecord } from "@qadi/core";
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { devtoolsPath } from "@qadi/http";
import { karimPoliticsDraft } from "../src/domain/articles.ts";
import { makeHarness } from "./support/Harness.ts";

const POLITICS_DRAFT = `/articles/${karimPoliticsDraft.id}`;
const PUBLISH_BUTTON = '[data-testid="publish-button"]';
const BACKLOG = devtoolsPath("backlog");

/** The three fields of a message log entry the premise reads. */
const LogEntries = Schema.fromJsonString(
  Schema.Array(
    Schema.Struct({
      _tag: Schema.String,
      name: Schema.optionalKey(Schema.String),
      traceId: Schema.optionalKey(Schema.String),
    }),
  ),
);

describe("a Command's trace reaches the server decision it causes", () => {
  it.live("the PublishArticle run and the server's publish decision share one trace id", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const served = yield* harness.serve(POLITICS_DRAFT, "editor");
      const seen = yield* harness.hydrate(served, harness.subjectKey(), (page) => page.click(PUBLISH_BUTTON));
      assert.deepStrictEqual(seen.problems, []);

      const started = (yield* Schema.decodeUnknownEffect(LogEntries)(seen.logText)).filter(
        (entry) => entry._tag === "CommandStarted" && entry.name === "newsroom/PublishArticle",
      );
      assert.strictEqual(started.length, 1, `the log: ${seen.logText}`);
      const commandTrace = started[0]?.traceId;
      assert.isString(commandTrace);

      const backlog = yield* harness.request(BACKLOG, { method: "GET" });
      assert.strictEqual(backlog.status, 200);
      const parsed: unknown = JSON.parse(backlog.body);
      const stored = (Array.isArray(parsed) ? parsed : []).flatMap((element) => {
        const decoded = decodeStoredRecord(element);
        return Result.isSuccess(decoded) ? [decoded.success] : [];
      });
      // The publish route's own check: the editor's rule over the draft it loads, which no decision query (it names a policy) and no read (another rule) makes.
      const publishes = stored.flatMap((entry) =>
        entry.record._tag === "Decision" &&
        entry.record.policy._tag === "HasRole" &&
        entry.record.policyRef === undefined &&
        entry.record.resource?.["id"] === karimPoliticsDraft.id
          ? [entry.record]
          : [],
      );
      assert.strictEqual(publishes.length, 1, `the backlog: ${backlog.body}`);
      assert.strictEqual(publishes[0]?.traceId, commandTrace);
    }),
  );
});
