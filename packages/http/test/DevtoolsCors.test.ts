/**
 * `devtoolsCors` and `devtoolsRoutes({ cors })`: an exact-origin allowlist answered ahead of the
 * guard, acting only on the devtools paths (BEH-QD-913, INV-QD-472).
 */
import { assert, describe, it } from "@effect/vitest";
import {
  Allow,
  Decided,
  DecisionRecord,
  EvaluationServicesNone,
  hasPermission,
  makeDecisionLog,
  makeSubject,
  makeSubjectId,
  permission,
  permissionKey,
} from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as HttpRouter from "effect/http/HttpRouter";
import { devtoolsPath, devtoolsRoutes, subjectExtractorBearer } from "../src/index.ts";
import type { DevtoolsRoutesOptions } from "../src/index.ts";
import { stack } from "./fixtures/stack.ts";

const readPermission = permission("devtools", "read");
const readPolicy = hasPermission(readPermission);
const alice = makeSubject({ id: "alice", permissions: [permissionKey(readPermission)] });
const bob = makeSubject({ id: "bob" });

const DOCK = "https://dock.example";
const CORS = { origins: [DOCK], credentials: true } as const;

const decision = (evaluationId: string) =>
  new DecisionRecord({
    evaluationId,
    at: 1_000,
    subjectId: makeSubjectId("alice"),
    policy: readPolicy,
    outcome: new Decided({
      decision: new Allow({
        evaluationId,
        subjectId: makeSubjectId("alice"),
        durationMillis: 1,
        trace: { policyTag: "HasPermission", allowed: true, children: [], obligations: [] },
      }),
    }),
  });

/** The devtools surface with `cors`, served by one web handler; `extractions` counts the extractor's calls. */
const surface = (options?: DevtoolsRoutesOptions) =>
  Effect.gen(function* () {
    const extractions = { count: 0 };
    const subjects = subjectExtractorBearer((token): Effect.Effect<AuthSubject> => {
      extractions.count += 1;
      return Effect.succeed(token === "alice-token" ? alice : bob);
    });
    const log = yield* makeDecisionLog({ environment: "Server" });
    yield* log.ingest(decision("d-1"));
    const routes = devtoolsRoutes(readPermission, readPolicy, log, options);
    const { handler } = HttpRouter.toWebHandler(stack(routes, subjects, EvaluationServicesNone));
    return { handler, extractions };
  });

const send = (
  handler: (request: Request) => Promise<Response>,
  path: string,
  headers: Record<string, string>,
  method = "GET",
) => Effect.promise(() => handler(new Request(`http://srv.test${path}`, { method, headers })));

describe("devtoolsCors", () => {
  it.effect("BEH-QD-913: an allowlisted origin preflights the stream path ahead of the guard", () =>
    Effect.gen(function* () {
      const { handler, extractions } = yield* surface({ cors: CORS });
      const response = yield* send(
        handler,
        devtoolsPath("decisions"),
        { origin: DOCK, "access-control-request-method": "GET" },
        "OPTIONS",
      );
      assert.strictEqual(response.status, 204);
      assert.strictEqual(response.headers.get("access-control-allow-origin"), DOCK);
      assert.include(response.headers.get("vary") ?? "", "Origin");
      assert.include(response.headers.get("access-control-allow-methods") ?? "", "GET");
      const allowedHeaders = response.headers.get("access-control-allow-headers") ?? "";
      assert.include(allowedHeaders, "authorization");
      assert.include(allowedHeaders, "last-event-id");
      assert.strictEqual(response.headers.get("access-control-allow-credentials"), "true");
      assert.strictEqual(extractions.count, 0);
    }));

  it.effect("BEH-QD-913: an allowlisted origin reads the backlog with its own origin answered", () =>
    Effect.gen(function* () {
      const { handler } = yield* surface({ cors: CORS });
      const response = yield* send(handler, devtoolsPath("backlog"), {
        origin: DOCK,
        authorization: "Bearer alice-token",
      });
      assert.strictEqual(response.status, 200);
      assert.strictEqual(response.headers.get("access-control-allow-origin"), DOCK);
    }));
});
