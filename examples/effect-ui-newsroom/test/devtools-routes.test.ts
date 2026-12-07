// @vitest-environment node
/**
 * The devtools routes: the decision stream, its backlog and the permission registry are read only by a
 * subject that holds `devtools:read`, and what they serve is what the app's own evaluations recorded.
 *
 * The editor holds the permission; the reporter and the reader do not, and neither does a request with no
 * session. A refusal is 403 and carries no record. Every request goes through the app's own web handler.
 */
import { decodeStoredRecord } from "@qadi/core";
import { decodeDiagnostics } from "@qadi/devtools";
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import { devtoolsPath } from "@qadi/http";
import type { Persona } from "../src/domain/users.ts";
import { makeHarness } from "./support/Harness.ts";

const BACKLOG = devtoolsPath("backlog");
const STREAM = devtoolsPath("decisions");
const PERMISSIONS = devtoolsPath("permissions");
const DIAGNOSTICS = devtoolsPath("diagnostics");
const ARTICLE = "/api/articles/a-017";

/** A harness whose browser is signed in as `persona`, or as nobody. */
const signedIn = (persona: Persona | undefined) =>
  Effect.gen(function* () {
    const harness = yield* makeHarness();
    if (persona !== undefined) yield* harness.serve("/", persona);
    return harness;
  });

describe("the devtools routes are guarded by devtools:read", () => {
  it.effect("a subject without the permission, and a request with no session, are refused 403 by all three routes", () =>
    Effect.gen(function* () {
      for (const persona of ["reporter", "reader", undefined] as const) {
        const harness = yield* signedIn(persona);
        // A decision is on record, so a refusal is not an empty log.
        yield* harness.request(ARTICLE, { method: "GET" });
        for (const path of [BACKLOG, STREAM, PERMISSIONS]) {
          const answer = yield* harness.request(path, { method: "GET" });
          assert.strictEqual(answer.status, 403, `${persona ?? "anonymous"} ${path}`);
          assert.notInclude(answer.body, "SubjectId", `${persona ?? "anonymous"} ${path} leaks no record`);
        }
      }
    }),
  );

  it.effect("the editor reads the backlog, which grows by the decision the app just took", () =>
    Effect.gen(function* () {
      const harness = yield* signedIn("editor");
      const recordsOf = (body: string): ReadonlyArray<unknown> => {
        const parsed: unknown = JSON.parse(body);
        return Array.isArray(parsed) ? parsed : [];
      };
      const before = yield* harness.request(BACKLOG, { method: "GET" });
      assert.strictEqual(before.status, 200);

      // The guarded route evaluates through the app's layer, whose sink is the log the routes serve.
      assert.strictEqual((yield* harness.request(ARTICLE, { method: "GET" })).status, 200);

      const after = yield* harness.request(BACKLOG, { method: "GET" });
      assert.strictEqual(after.status, 200);
      // The backlog read is itself guarded, so it records its own check too: more than the one article decision.
      assert.isAbove(recordsOf(after.body).length, recordsOf(before.body).length);
      for (const element of recordsOf(after.body)) assert.isTrue(Result.isSuccess(decodeStoredRecord(element)));
    }),
  );

  it.effect("DVPRE-04: the editor reads diagnostics that decode, and a reader without the permission is refused 403", () =>
    Effect.gen(function* () {
      const editor = yield* signedIn("editor");
      const answer = yield* editor.request(DIAGNOSTICS, { method: "GET" });
      assert.strictEqual(answer.status, 200);
      assert.isTrue(Result.isSuccess(decodeDiagnostics(answer.body)), "the body decodes through decodeDiagnostics");

      const reader = yield* signedIn("reader");
      const refused = yield* reader.request(DIAGNOSTICS, { method: "GET" });
      assert.strictEqual(refused.status, 403);
    }),
  );
});
