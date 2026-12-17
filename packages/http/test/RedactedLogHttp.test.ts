/**
 * The two HTTP bodies a redacted log serves hold no erased value (BEH-QD-908, INV-QD-467).
 *
 * The sentinel is the judge, as it is for the record exit in core: a value planted in a position
 * the redaction erases is read back from the SSE text the stream route writes and from the body of
 * the backlog route, and must be in neither. A value the allowlist keeps must survive in both, so a
 * route that served nothing could not pass.
 *
 * Records reach the log through its own sink, the one delivery, so the judge covers the path a
 * host's evaluations take and not only `ingest`. The generated variant is a fixed table of one
 * hundred cases, not `fast-check`: `@qadi/http` does not depend on it, and the heavy property over
 * the record exit is core's (`Redaction.property.test.ts`).
 */
import { assert, describe, it } from "@effect/vitest";
import {
  EvaluationIdLive,
  EvaluationServicesNone,
  PortReply,
  ResourceRedaction,
  attributeResolverPort,
  currentSubjectLayer,
  evaluate,
  gte,
  hasAttribute,
  hasPermission,
  hasRelationship,
  makeDecisionLog,
  makeSubject,
  permission,
  permissionKey,
  portsLayer,
  redaction,
  relationshipResolverFromEdges,
  scriptedPort,
} from "@qadi/core";
import type { AuthSubject, DecisionLog, Policy, Redaction } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as HttpRouter from "effect/http/HttpRouter";
import { decisionBacklogRoute, decisionStreamRoute, subjectExtractorBearer } from "../src/index.ts";
import { stack } from "./fixtures/stack.ts";

const readPermission = permission("devtools", "read");
const readPolicy = hasPermission(readPermission);
const alice = makeSubject({ id: "alice", permissions: [permissionKey(readPermission)] });
const lookupSubject = (): Effect.Effect<AuthSubject> => Effect.succeed(alice);

/** What a case plants: ASCII, so JSON escaping cannot hide it, and a distinct kept value. */
interface Sentinels {
  readonly id: string;
  readonly ssn: string;
  readonly cause: string;
  readonly kept: string;
}

const SENTINELS: Sentinels = {
  id: "ZQSENTINELID",
  ssn: "ZQSENTINELSSN",
  cause: "ZQSENTINELCAUSE",
  kept: "ZQKEPT",
};

/** The evaluation's ports: no edges, so a relationship is denied, and an attribute store that is down. */
const environment = (cause: unknown) =>
  Layer.mergeAll(
    portsLayer({
      RelationshipResolver: relationshipResolverFromEdges([]),
      AttributeResolver: scriptedPort(attributeResolverPort, () => PortReply.fail(cause)).layer,
    }),
    EvaluationIdLive,
    currentSubjectLayer(alice),
  );

/**
 * One evaluation of `policy` on the planted resource, delivered to `log` by the evaluator's own
 * sink emitter: the one delivery, the path a host's evaluations take. Its outcome is ignored, a
 * denial or an outage being the record this test wants.
 */
const evaluated = (log: Pick<DecisionLog, "layer">, policy: Policy, s: Sentinels, cause: unknown) =>
  evaluate(policy, { resource: { id: s.id, title: s.kept, ssn: s.ssn } }).pipe(
    Effect.ignore,
    Effect.provide(Layer.merge(environment(cause), log.layer)),
  );

const get = (handler: (request: Request) => Promise<Response>, path: string) =>
  Effect.promise(() =>
    handler(new Request(`http://srv.test${path}`, { headers: { authorization: "Bearer alice-token" } })),
  );

/**
 * A log declared with `declared`, served by the stream and backlog routes. A relationship denial
 * is evaluated before the connection (a backlog frame), an attribute outage after the `synced`
 * frame (a live frame). Answers the SSE text up to the live frame and the backlog route's body.
 */
const served = (declared: Redaction, s: Sentinels, cause: unknown) =>
  Effect.gen(function* () {
    const log = yield* makeDecisionLog({ environment: "Server", redaction: declared });
    yield* evaluated(log, hasRelationship("owner"), s, cause);
    const routes = Layer.mergeAll(
      decisionStreamRoute(readPermission, readPolicy, log, { reauth: "off" }),
      decisionBacklogRoute(readPermission, readPolicy, log),
    );
    const { handler } = HttpRouter.toWebHandler(
      stack(routes, subjectExtractorBearer(lookupSubject), EvaluationServicesNone),
    );
    const stream = yield* get(handler, "/__decisions");
    const body = stream.body;
    if (body === null) return assert.fail("the stream has no body");
    const reader = body.getReader();
    const decoder = new TextDecoder();
    const read = { text: "" };
    const until = (done: (text: string) => boolean) =>
      Effect.gen(function* () {
        while (!done(read.text)) {
          const chunk = yield* Effect.promise(() => reader.read());
          if (chunk.done) break;
          read.text += decoder.decode(chunk.value);
        }
      });
    yield* until((text) => text.includes("event: synced"));
    yield* evaluated(log, hasAttribute("clearance", gte(1)), s, cause);
    // The live frame is the one `data:` after `synced`.
    yield* until((text) => text.slice(text.indexOf("event: synced")).includes('"_tag":"AttributeResolveError"'));
    yield* Effect.promise(() => reader.cancel());
    const backlog = yield* get(handler, "/__decisions/backlog");
    return { sse: read.text, backlog: yield* Effect.promise(() => backlog.text()) };
  });

const titleOnly = redaction({ resource: ResourceRedaction.Paths({ paths: ["title"] }) });

/** What every body must and must not hold, for the planted values. */
const judge = (bodies: { readonly sse: string; readonly backlog: string }, s: Sentinels) => {
  for (const [name, text] of [
    ["sse", bodies.sse],
    ["backlog", bodies.backlog],
  ] as const) {
    assert.include(text, '"policy":{"_tag":"HasRelationship"', `${name}: the denial is served`);
    assert.include(text, '"_tag":"AttributeResolveError"', `${name}: the outage is served`);
    for (const planted of [s.id, s.ssn, s.cause]) assert.notInclude(text, planted, `${name}: ${planted}`);
    assert.include(text, s.kept, `${name}: the allowlisted value survives`);
  }
};

describe("the HTTP bodies of a redacted log hold no erased value (beh-exits, inv-sink-projected)", () => {
  it.effect("the SSE text and the backlog body carry none of the three sentinels, and keep the allowlisted one", () =>
    Effect.gen(function* () {
      const bodies = yield* served(titleOnly, SENTINELS, SENTINELS.cause);
      judge(bodies, SENTINELS);
    }));

  it.effect("control: a log with no redaction serves the planted values, so a body that held nothing could not pass", () =>
    Effect.gen(function* () {
      const { sse, backlog } = yield* served(redaction(), SENTINELS, SENTINELS.cause);
      for (const text of [sse, backlog]) {
        for (const planted of [SENTINELS.id, SENTINELS.ssn]) assert.include(text, planted);
      }
    }));

  it.effect("holds over one hundred generated resources and causes, under an allowlist and under id-only", () =>
    Effect.gen(function* () {
      for (let n = 0; n < 100; n += 1) {
        const s: Sentinels = {
          id: `ZQSENTINELID${n}x`,
          ssn: `ZQSENTINELSSN${n}x`,
          cause: `ZQSENTINELCAUSE${n}x`,
          kept: `ZQKEPT${n}x`,
        };
        // Alternates what the cause is (text, an Error, a nested record) and which allowlist runs.
        const cause: unknown = [s.cause, new Error(s.cause), { detail: { text: s.cause } }][n % 3];
        const declared =
          n % 2 === 0 ? titleOnly : redaction({ resource: ResourceRedaction.Paths({ paths: ["title", "nested.kept"] }) });
        judge(yield* served(declared, s, cause), s);
      }
    }));
});
