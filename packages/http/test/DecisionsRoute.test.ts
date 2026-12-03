/**
 * The decisions route end to end over `HttpRouter.toWebHandler` (ADR-QD-229, ADR-QD-228).
 *
 * What crosses is exactly an HTTP request and response. The route is an adapter over core's
 * `answerDecisions`, so these tests are about what the adapter adds: the session's subject only,
 * nothing registered, the two cache headers on every status, and a body read under a byte cap.
 * A counting attribute port shows when a request reached an evaluation and when it did not.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Digest from "effect/crypto/Digest";
import * as Mac from "effect/crypto/Mac";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import * as HttpRouter from "effect/http/HttpRouter";
import {
  attributeResolverPort,
  DECISIONS_ROUTE_PATH,
  decodeDecisionsAnswer,
  definePolicies,
  EvaluationIdLive,
  gte,
  hasAttribute,
  hasRole,
  makeSubject,
  PortReply,
  portsLayer,
  scriptedPort,
  subjectKeyOf,
} from "@qadi/core";
import type { AuthSubject, StandingEvaluationServices } from "@qadi/core";
import { decisionsRoute } from "../src/DecisionsRoute.ts";
import { subjectExtractorBearer } from "../src/SubjectExtractor.ts";
import type { SubjectExtractor } from "../src/SubjectExtractor.ts";
import { stack } from "./fixtures/stack.ts";

const alice = makeSubject({ id: "alice", roles: ["editor"], permissions: [], attributes: {} });
const bob = makeSubject({ id: "bob", roles: [], permissions: [], attributes: {} });

const catalog = definePolicies({
  isEditor: hasRole("editor"),
  clearance: hasAttribute("clearance", gte(1)),
});

const subjects = subjectExtractorBearer((token) => Effect.succeed(token === "alice-token" ? alice : bob));

/** A key as a client holds it: the unkeyed subject key of `subject`. */
const keyOf = (subject: AuthSubject) => subjectKeyOf(subject).pipe(Effect.provide(Digest.layerWebCrypto));

/** The attribute store, counting its reads: every attribute is level 3. */
const countingStore = () => scriptedPort(attributeResolverPort, () => PortReply.answer(3));

const servicesOf = (store: ReturnType<typeof countingStore>) =>
  Layer.mergeAll(
    portsLayer({ AttributeResolver: store.layer }),
    EvaluationIdLive,
    Digest.layerWebCrypto,
    Mac.layerWebCrypto.pipe(Layer.provide(SecureRandom.layerWebCrypto)),
  );

type Handler = (request: Request) => Promise<Response>;

/** The route as the stack takes it: its requirements are whatever the router and the stack provide. */
type Mounted = Layer.Layer<
  never,
  never,
  | HttpRouter.HttpRouter
  | HttpRouter.Request.From<"Requires", Digest.Digest | Mac.Mac | SubjectExtractor | StandingEvaluationServices>
>;

/** Builds the route over `store` as a web handler, runs `use` with it and disposes it. */
const serve = <A, E>(
  route: Mounted,
  extractor: Layer.Layer<SubjectExtractor>,
  store: ReturnType<typeof countingStore>,
  use: (handler: Handler) => Effect.Effect<A, E>,
) =>
  Effect.acquireUseRelease(
    Effect.sync(() => HttpRouter.toWebHandler(stack(route, extractor, servicesOf(store)), { disableLogger: true })),
    ({ handler }) => use(handler),
    ({ dispose }) => Effect.promise(dispose),
  );

const post = (handler: Handler, body: string, token?: string, path: string = DECISIONS_ROUTE_PATH) =>
  Effect.promise(() =>
    handler(
      new Request(`http://srv.test${path}`, {
        method: "POST",
        body,
        headers: token === undefined ? {} : { authorization: `Bearer ${token}` },
      }),
    ),
  );

/** Every response of the route is private and varies on the session cookie, whatever its status. */
const expectNoStore = (response: Response) => {
  assert.strictEqual(response.headers.get("cache-control"), "private, no-store");
  assert.strictEqual(response.headers.get("vary"), "Cookie");
};

const answerOf = (response: Response) =>
  Effect.promise(() => response.json()).pipe(
    Effect.map((json) => {
      const decoded = decodeDecisionsAnswer(json);
      return Result.isSuccess(decoded) ? decoded.success : assert.fail("the body is not a decisions answer");
    }),
  );

describe("decisionsRoute", () => {
  it.effect("answers alice's own batch with her key, in request order, never cached", () =>
    Effect.gen(function* () {
      const store = countingStore();
      const key = yield* keyOf(alice);
      const body = JSON.stringify({
        subject: key,
        rows: [
          { id: "b", policy: catalog.ref("clearance"), resource: { id: "doc-1" } },
          { id: "a", policy: catalog.ref("isEditor") },
        ],
      });
      yield* serve(decisionsRoute(catalog), subjects, store, (handler) =>
        Effect.gen(function* () {
          const response = yield* post(handler, body, "alice-token");
          assert.strictEqual(response.status, 200);
          expectNoStore(response);
          const answer = yield* answerOf(response);
          assert.strictEqual(answer._tag, "Answered");
          if (answer._tag !== "Answered") return;
          assert.strictEqual(answer.subject, key);
          assert.deepStrictEqual(
            answer.rows.map((row) => [row.id, row.answer._tag]),
            [
              ["b", "SeededAllow"],
              ["a", "SeededAllow"],
            ],
          );
        }),
      );
      assert.strictEqual(store.calls.length, 1);
    }));
});
