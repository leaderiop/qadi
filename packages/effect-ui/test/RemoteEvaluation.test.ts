/**
 * `remoteEvaluation` end to end: entries asked in one render pass reach `@qadi/http`'s real
 * decisions route as one request, served over `HttpRouter.toWebHandler` and reached through
 * `FetchHttpClient.Fetch`, and each entry comes back with its own verdict (BEH-QD-891).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Digest from "effect/crypto/Digest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import type * as HttpClient from "effect/http/HttpClient";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import * as Cause from "effect/Cause";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Option from "effect/Option";
import * as TestClock from "effect/testing/TestClock";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { TestQuery } from "effect/ui/testing";
import { DECISIONS_ROUTE_PATH, EvaluationIdLive, PolicyRefWire, SeededAllow, SeededDeny, portsLayer } from "@qadi/core";
import { PermissionRegistryLive, decisionsRoute, subjectExtractorBearer } from "@qadi/http";
import * as Schema from "effect/Schema";
import { decisionLayer } from "../src/DecisionLayer.ts";
import { QadiDecision } from "../src/DecisionQuery.ts";
import { remoteEvaluation } from "../src/Evaluation.ts";
import { subjectInitialValue } from "../src/Subject.ts";
import type { SubjectState } from "../src/Subject.ts";
import { alice, bob, catalog, stateOf } from "./fixtures/Policies.ts";

type Handler = (request: Request) => Promise<Response>;

/** The real route, answering for whichever of `alice` and `bob` the bearer token names. */
const serve = <A, E>(use: (handler: Handler) => Effect.Effect<A, E>) =>
  Effect.acquireUseRelease(
    Effect.sync(() =>
      HttpRouter.toWebHandler(
        decisionsRoute(catalog).pipe(
          Layer.provideMerge(PermissionRegistryLive),
          Layer.provideMerge(
            subjectExtractorBearer((token) => Effect.succeed(token === "alice-token" ? alice : bob)),
          ),
          Layer.provideMerge(Layer.mergeAll(portsLayer(), EvaluationIdLive, Digest.layerWebCrypto)),
          Layer.provideMerge(HttpServer.layerServices),
        ),
        { disableLogger: true },
      ),
    ),
    ({ handler }) => use(handler),
    ({ dispose }) => Effect.promise(dispose),
  );

/** A client whose `fetch` is `handler`, counting what it is sent, authenticated as `token`. */
const clientFor = (handler: Handler, token: string, sent: Array<string>) =>
  FetchHttpClient.layer.pipe(
    Layer.provide(
      Layer.succeed(FetchHttpClient.Fetch, (input, init) => {
        const request = new Request(input, init);
        sent.push(`${request.method} ${new URL(request.url).pathname}`);
        return handler(request);
      }),
    ),
    Layer.provide(Layer.succeed(FetchHttpClient.RequestInit, { headers: { authorization: `Bearer ${token}` } })),
  );

/** The binding's layer, answering remotely, over a registry seeded with `state`. */
const remoteEnvironment = (state: SubjectState, clientLayer: Layer.Layer<HttpClient.HttpClient>) =>
  Layer.mergeAll(
    decisionLayer(catalog, {
      role: "client",
      evaluate: remoteEvaluation({ url: `http://srv.test${DECISIONS_ROUTE_PATH}` }),
    }),
    TestQuery.layer(),
  ).pipe(
    Layer.provideMerge(clientLayer),
    Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
  );

describe("remoteEvaluation through the real decisions route", () => {
  it.effect("three rows asked in one pass are one POST, each answered", () =>
    serve((handler) =>
      Effect.gen(function* () {
        const state = yield* stateOf(alice);
        const sent: Array<string> = [];
        const ask = (ownerId: string) =>
          QadiDecision.get({ subject: state.key, policy: catalog.ref("ownDoc"), resource: { ownerId } });
        const fiber = yield* Effect.all([ask("alice"), ask("bob"), ask("alice")], { concurrency: "unbounded" }).pipe(
          Effect.provide(remoteEnvironment(state, clientFor(handler, "alice-token", sent))),
          Effect.forkChild,
        );
        yield* TestClock.adjust("5 millis");
        const [first, second, third] = yield* Fiber.join(fiber);
        assert.deepStrictEqual(sent, [`POST ${DECISIONS_ROUTE_PATH}`]);
        assert.instanceOf(first, SeededAllow);
        assert.instanceOf(second, SeededDeny);
        assert.instanceOf(third, SeededAllow);
      }),
    ),
  );

  it.effect("an unknown ref is not sent", () =>
    serve((handler) =>
      Effect.gen(function* () {
        const state = yield* stateOf(alice);
        const sent: Array<string> = [];
        const unknown = Schema.decodeUnknownSync(PolicyRefWire)("nobody#00000000");
        const exit = yield* Effect.exit(QadiDecision.get({ subject: state.key, policy: unknown })).pipe(
          Effect.provide(remoteEnvironment(state, clientFor(handler, "alice-token", sent))),
        );
        yield* TestClock.adjust("5 millis");
        assert.deepStrictEqual(sent, []);
        assert.isTrue(Exit.isFailure(exit));
        const reason = Exit.isFailure(exit)
          ? Option.getOrUndefined(Option.map(Cause.findErrorOption(exit.cause), (error) => error.reason))
          : undefined;
        assert.strictEqual(reason, "UnknownPolicy");
      }),
    ),
  );

  it.effect("a session for another subject interrupts the entry, which the route would refuse as SubjectMismatch", () =>
    serve((handler) =>
      Effect.gen(function* () {
        // The page holds alice, but the session cookie is bob's: the route answers 403 SubjectMismatch.
        const state = yield* stateOf(alice);
        const sent: Array<string> = [];
        const fiber = yield* QadiDecision.get({
          subject: state.key,
          policy: catalog.ref("ownDoc"),
          resource: { ownerId: "alice" },
        }).pipe(
          Effect.provide(remoteEnvironment(state, clientFor(handler, "bob-token", sent))),
          Effect.forkChild,
        );
        yield* TestClock.adjust("5 millis");
        const exit = yield* Fiber.await(fiber);
        assert.deepStrictEqual(sent, [`POST ${DECISIONS_ROUTE_PATH}`]);
        assert.isTrue(
          Exit.isFailure(exit) && Cause.hasInterrupts(exit.cause) && !Cause.hasFails(exit.cause) && !Cause.hasDies(exit.cause),
        );
      }),
    ),
  );
});
