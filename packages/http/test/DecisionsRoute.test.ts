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
import { collectingLogger } from "@qadi/testing";
import { DECISIONS_MAX_BODY_BYTES, decisionsRoute } from "../src/DecisionsRoute.ts";
import type { DecisionsRouteOptions } from "../src/DecisionsRoute.ts";
import type { PermissionRegistry } from "../src/PermissionRegistry.ts";
import { permissionRegistryRouteUnguarded } from "../src/PermissionRegistryRoute.ts";
import { SubjectExtractionFailed, subjectExtractorBearer } from "../src/SubjectExtractor.ts";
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
  | HttpRouter.Request.From<
      "Requires",
      Digest.Digest | Mac.Mac | PermissionRegistry | SubjectExtractor | StandingEvaluationServices
    >
>;

/** Builds the route over `store` as a web handler, runs `use` with it and disposes it. */
const serve = <A, E>(
  route: Mounted,
  extractor: Layer.Layer<SubjectExtractor>,
  store: ReturnType<typeof countingStore>,
  use: (handler: Handler) => Effect.Effect<A, E>,
  logger: Layer.Layer<never> = Layer.empty,
) =>
  Effect.acquireUseRelease(
    Effect.sync(() =>
      HttpRouter.toWebHandler(stack(route, extractor, servicesOf(store)).pipe(Layer.provideMerge(logger)), {
        disableLogger: true,
      }),
    ),
    ({ handler }) => use(handler),
    ({ dispose }) => Effect.promise(dispose),
  );

const send = (handler: Handler, body: string, token?: string, path: string = DECISIONS_ROUTE_PATH) =>
  handler(
    new Request(`http://srv.test${path}`, {
      method: "POST",
      body,
      headers: token === undefined ? {} : { authorization: `Bearer ${token}` },
    }),
  );

const post = (handler: Handler, body: string, token?: string, path?: string) =>
  Effect.promise(() => send(handler, body, token, path));

/** Every response of the route is private and varies on the session cookie, whatever its status. */
const expectNoStore = (response: Response) => {
  assert.strictEqual(response.headers.get("cache-control"), "private, no-store");
  assert.strictEqual(response.headers.get("vary"), "Cookie");
};

/** A body read as the one schema a client reads. */
const answerIn = (text: string) => {
  const decoded = decodeDecisionsAnswer(JSON.parse(text));
  return Result.isSuccess(decoded) ? decoded.success : assert.fail("the body is not a decisions answer");
};

const errorLines = (lines: ReadonlyArray<{ readonly level: string; readonly message: unknown }>) =>
  lines.filter((line) => line.level === "Error").map((line) => String(line.message));

const clearanceRow = { id: "r", policy: catalog.ref("clearance"), resource: { id: "doc-1" } };
const bodyFor = (key: string) => JSON.stringify({ subject: key, rows: [clearanceRow] });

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
          const answer = answerIn(yield* Effect.promise(() => response.text()));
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

  it.effect("refuses a request that carries another subject's key, and reads no port for it", () =>
    Effect.gen(function* () {
      const store = countingStore();
      const aliceKey = yield* keyOf(alice);
      yield* serve(decisionsRoute(catalog), subjects, store, (handler) =>
        Effect.gen(function* () {
          const forged = yield* post(handler, bodyFor(aliceKey), "bob-token");
          assert.strictEqual(forged.status, 403);
          assert.deepStrictEqual(answerIn(yield* Effect.promise(() => forged.text())), {
            _tag: "Refused",
            reason: "SubjectMismatch",
          });
          assert.strictEqual(store.calls.length, 0);
          const own = yield* post(handler, bodyFor(aliceKey), "alice-token");
          assert.strictEqual(own.status, 200);
          assert.strictEqual(store.calls.length, 1);
        }),
      );
    }));

  it.effect("lists nothing in the permission registry and logs no warning", () =>
    Effect.gen(function* () {
      const key = yield* keyOf(alice);
      const registryOf = (route: Mounted) =>
        serve(
          Layer.merge(route, permissionRegistryRouteUnguarded("test: reading the registry")),
          subjects,
          countingStore(),
          (handler) =>
            Effect.promise(() =>
              handler(new Request("http://srv.test/__permissions")).then((response) => response.text()),
            ),
        );
      const without = yield* registryOf(Layer.empty);
      const mounted = yield* registryOf(decisionsRoute(catalog));
      assert.strictEqual(mounted, without);
      assert.notInclude(mounted, DECISIONS_ROUTE_PATH);

      const { lines, layer: logger } = collectingLogger();
      yield* serve(
        decisionsRoute(catalog),
        subjects,
        countingStore(),
        (handler) => post(handler, bodyFor(key), "alice-token"),
        logger,
      );
      assert.deepStrictEqual(
        lines.filter((line) => line.level === "Warn"),
        [],
      );
    }));
});

interface StatusRow {
  readonly title: string;
  readonly status: number;
  readonly token?: string;
  readonly extractor?: Layer.Layer<SubjectExtractor>;
  readonly options?: DecisionsRouteOptions & { readonly key?: undefined };
  readonly body: (aliceKey: string) => string;
  /** What the decoded body says: `Answered` or the refusal's reason; a 502 and a 500 decode to nothing. */
  readonly says?: string;
  readonly check?: (seen: {
    readonly text: string;
    readonly errors: ReadonlyArray<string>;
    readonly portCalls: number;
  }) => void;
}

const failing = subjectExtractorBearer(() =>
  Effect.fail(new SubjectExtractionFailed({ reason: "token service unreachable" })),
);
const dying = subjectExtractorBearer(() => Effect.die(new Error("boom")));

const STATUS_ROWS: ReadonlyArray<StatusRow> = [
  { title: "200 for an answered batch", status: 200, says: "Answered", body: bodyFor },
  { title: "400 Malformed for a body that is not JSON", status: 400, says: "Malformed", body: () => "not json" },
  { title: "400 Malformed for an empty body", status: 400, says: "Malformed", body: () => "" },
  {
    title: "403 SubjectMismatch for another subject's key",
    status: 403,
    token: "bob-token",
    says: "SubjectMismatch",
    body: bodyFor,
  },
  {
    title: "413 TooLarge for a body over the byte cap",
    status: 413,
    says: "TooLarge",
    options: { maxBodyBytes: 16 },
    body: bodyFor,
  },
  {
    title: "502 for a subject that cannot be extracted, with the tag-only body and one log line",
    status: 502,
    extractor: failing,
    body: bodyFor,
    check: ({ text, errors, portCalls }) => {
      assert.deepStrictEqual(JSON.parse(text), { _tag: "SubjectExtractionFailed" });
      assert.deepStrictEqual(errors, ["qadi/http: subject extraction failed — token service unreachable"]);
      assert.strictEqual(portCalls, 0);
    },
  },
  {
    title: "500 with an empty body and one log line for a defect",
    status: 500,
    extractor: dying,
    body: bodyFor,
    check: ({ text, errors }) => {
      assert.strictEqual(text, "");
      assert.strictEqual(errors.length, 1);
      assert.isTrue(errors.every((line) => line.startsWith("qadi/http: the decisions route failed")));
    },
  },
];

describe("decisionsRoute answers every status with both cache headers", () => {
  for (const row of STATUS_ROWS) {
    it.effect(row.title, () =>
      Effect.gen(function* () {
        const store = countingStore();
        const { lines, layer: logger } = collectingLogger();
        const key = yield* keyOf(alice);
        yield* serve(
          decisionsRoute(catalog, row.options),
          row.extractor ?? subjects,
          store,
          (handler) =>
            Effect.gen(function* () {
              const response = yield* post(handler, row.body(key), row.token ?? "alice-token");
              assert.strictEqual(response.status, row.status);
              expectNoStore(response);
              const text = yield* Effect.promise(() => response.text());
              if (row.says !== undefined) {
                const answer = answerIn(text);
                assert.strictEqual(answer._tag === "Refused" ? answer.reason : answer._tag, row.says);
              }
              row.check?.({ text, errors: errorLines(lines), portCalls: store.calls.length });
            }),
          logger,
        );
      }));
  }
});

describe("decisionsRoute keeps one request apart from another", () => {
  it.effect("answers alice, bob and an over-cap request sent at once, each by its own subject and cap", () =>
    Effect.gen(function* () {
      const aliceKey = yield* keyOf(alice);
      const bobKey = yield* keyOf(bob);
      const huge = JSON.stringify({
        subject: aliceKey,
        rows: [{ ...clearanceRow, resource: { id: "x".repeat(5000) } }],
      });
      yield* serve(decisionsRoute(catalog, { maxBodyBytes: 4096 }), subjects, countingStore(), (handler) =>
        Effect.gen(function* () {
          const responses = yield* Effect.promise(() =>
            Promise.all([
              send(handler, bodyFor(aliceKey), "alice-token"),
              send(handler, bodyFor(bobKey), "bob-token"),
              send(handler, huge, "alice-token"),
            ]),
          );
          const texts = yield* Effect.promise(() => Promise.all(responses.map((response) => response.text())));
          assert.deepStrictEqual(
            responses.map((response) => response.status),
            [200, 200, 413],
          );
          responses.forEach(expectNoStore);
          const [fromAlice, fromBob, refused] = texts.map(answerIn);
          assert.deepStrictEqual(
            [
              fromAlice?._tag === "Answered" ? fromAlice.subject : undefined,
              fromBob?._tag === "Answered" ? fromBob.subject : undefined,
            ],
            [aliceKey, bobKey],
          );
          assert.deepStrictEqual(refused, { _tag: "Refused", reason: "TooLarge" });
        }),
      );
    }));

  it.effect("answers the same request twice with the same status, body and headers", () =>
    Effect.gen(function* () {
      const key = yield* keyOf(alice);
      yield* serve(decisionsRoute(catalog), subjects, countingStore(), (handler) =>
        Effect.gen(function* () {
          const first = yield* post(handler, bodyFor(key), "alice-token");
          const second = yield* post(handler, bodyFor(key), "alice-token");
          assert.strictEqual(second.status, first.status);
          // Each evaluation has its own id, which is the one thing two answers to a request differ by.
          const withoutId = (text: string) => text.replace(/"evaluationId":"[^"]*"/g, "");
          assert.strictEqual(
            withoutId(yield* Effect.promise(() => second.text())),
            withoutId(yield* Effect.promise(() => first.text())),
          );
          assert.strictEqual(second.headers.get("cache-control"), first.headers.get("cache-control"));
          assert.strictEqual(second.headers.get("vary"), first.headers.get("vary"));
        }),
      );
    }));
});

describe("decisionsRoute options", () => {
  it.effect("compares the keyed key when given a key, and refuses the unkeyed one", () =>
    Effect.gen(function* () {
      const key = yield* Mac.key(Mac.hmacSha256, new TextEncoder().encode("a secret"));
      const keyed = yield* subjectKeyOf(alice, key).pipe(
        Effect.provide(Mac.layerWebCrypto.pipe(Layer.provide(SecureRandom.layerWebCrypto))),
      );
      const unkeyed = yield* keyOf(alice);
      yield* serve(decisionsRoute(catalog, { key }), subjects, countingStore(), (handler) =>
        Effect.gen(function* () {
          const accepted = yield* post(handler, bodyFor(keyed), "alice-token");
          assert.strictEqual(accepted.status, 200);
          const answer = answerIn(yield* Effect.promise(() => accepted.text()));
          assert.strictEqual(answer._tag === "Answered" ? answer.subject : undefined, keyed);
          const refused = yield* post(handler, bodyFor(unkeyed), "alice-token");
          assert.strictEqual(refused.status, 403);
          assert.deepStrictEqual(answerIn(yield* Effect.promise(() => refused.text())), {
            _tag: "Refused",
            reason: "SubjectMismatch",
          });
        }),
      );
    }));

  it.effect("serves at the path a host chooses, and nowhere else", () =>
    Effect.gen(function* () {
      const key = yield* keyOf(alice);
      yield* serve(decisionsRoute(catalog, { path: "/api/decide" }), subjects, countingStore(), (handler) =>
        Effect.gen(function* () {
          const there = yield* post(handler, bodyFor(key), "alice-token", "/api/decide");
          assert.strictEqual(there.status, 200);
          const elsewhere = yield* post(handler, bodyFor(key), "alice-token");
          assert.strictEqual(elsewhere.status, 404);
        }),
      );
    }));

  it.effect("reads a body of exactly the byte cap and refuses one byte more", () =>
    Effect.gen(function* () {
      const body = bodyFor(yield* keyOf(alice));
      const size = new TextEncoder().encode(body).byteLength;
      const statusAt = (maxBodyBytes: number) =>
        serve(decisionsRoute(catalog, { maxBodyBytes }), subjects, countingStore(), (handler) =>
          Effect.map(post(handler, body, "alice-token"), (response) => response.status),
        );
      assert.strictEqual(yield* statusAt(size), 200);
      assert.strictEqual(yield* statusAt(size - 1), 413);
    }));

  it("throws at wiring time for a byte cap that is not a non-negative safe integer", () => {
    assert.throws(() => decisionsRoute(catalog, { maxBodyBytes: -1 }));
    assert.throws(() => decisionsRoute(catalog, { maxBodyBytes: 1.5 }));
  });
});

/**
 * `levels` objects nested in each other, as text. The body is built by repetition, never by
 * stringifying a deep object: `JSON.stringify` recurses, and at ten thousand levels it overflows the stack.
 */
const deepText = (levels: number) => `${'{"next":'.repeat(levels)}{}${"}".repeat(levels)}`;

/** One row as text; `resourceText` is already JSON, so a deep resource is never an object here. */
const rowText = (id: string, resourceText?: string) =>
  `{"id":${JSON.stringify(id)},"policy":${JSON.stringify(catalog.ref("isEditor"))}${
    resourceText === undefined ? "" : `,"resource":${resourceText}`
  }}`;

/** A request body as text around `rowsText`, the rows' own JSON array contents. */
const bodyText = (session: string, rowsText: string) => `{"subject":${JSON.stringify(session)},"rows":[${rowsText}]}`;

const rowsText = (count: number) => Array.from({ length: count }, (_, index) => rowText(`r${index}`)).join(",");

const utf8Bytes = (text: string) => new TextEncoder().encode(text).byteLength;

describe("the decisions route refuses hostile sizes at its default cap", () => {
  /** Sends `body` as alice, expects `status` and the refusal's `reason`, both headers, no port read and no defect logged. */
  const expectRefused = (body: string, status: number, reason: string) =>
    Effect.gen(function* () {
      const store = countingStore();
      const { lines, layer: logger } = collectingLogger();
      yield* serve(
        decisionsRoute(catalog),
        subjects,
        store,
        (handler) =>
          Effect.gen(function* () {
            const response = yield* post(handler, body, "alice-token");
            assert.strictEqual(response.status, status);
            expectNoStore(response);
            assert.deepStrictEqual(answerIn(yield* Effect.promise(() => response.text())), { _tag: "Refused", reason });
            assert.strictEqual(store.calls.length, 0);
          }),
        logger,
      );
      assert.deepStrictEqual(errorLines(lines), []);
    });

  it.effect("a resource nested 10 000 levels is TooDeep, not a RangeError", () =>
    Effect.gen(function* () {
      const body = bodyText(yield* keyOf(alice), rowText("r", deepText(10_000)));
      assert.isBelow(utf8Bytes(body), DECISIONS_MAX_BODY_BYTES);
      yield* expectRefused(body, 400, "TooDeep");
    }));

  it.effect("101 rows are TooManyRows", () =>
    Effect.gen(function* () {
      yield* expectRefused(bodyText(yield* keyOf(alice), rowsText(101)), 413, "TooManyRows");
    }));

  it.effect("a body past the cap is TooLarge before it is parsed", () =>
    Effect.gen(function* () {
      const note = JSON.stringify({ note: "x".repeat(DECISIONS_MAX_BODY_BYTES) });
      const body = bodyText(yield* keyOf(alice), rowText("r", note));
      assert.isAbove(utf8Bytes(body), DECISIONS_MAX_BODY_BYTES);
      yield* expectRefused(body, 413, "TooLarge");
    }));
});
