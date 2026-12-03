import { assert, describe, it } from "@effect/vitest";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import type * as Tracer from "effect/Tracer";
import { decideEachSpan } from "../src/EvaluationSpan.ts";
import { makeSubjectId } from "../src/Identity.ts";
import * as M from "../src/Matcher.ts";
import * as P from "../src/Policy.ts";
import { PortReply } from "../src/PortDescription.ts";
import { scriptedPort } from "../src/PortDoubles.ts";
import { decodeSpan } from "../src/PortSpanEncode.ts";
import { decide, decideEach } from "../src/Qadi.ts";
import type { DecideEachOptions } from "../src/Qadi.ts";
import type { Resource } from "../src/Resource.ts";
import { SignatureHistory, signatureHistoryPort } from "../src/SignatureHistory.ts";
import { collectingTracer, subjectWith, testLayer } from "./helpers.ts";

const approved = P.hasSignature("approved");
const alice = subjectWith({ id: "alice" });
const signed = [
  { signerId: makeSubjectId("alice"), meaning: "approved", signerRole: "manager", signedAt: 0 },
];

/** A signature store that has every resource signed but `doc-2`, whose lookup is down. */
const storeDownFor = (down: string) =>
  scriptedPort(signatureHistoryPort, (query) =>
    query.resourceId === down ? PortReply.fail("store offline") : PortReply.answer(signed),
  ).layer;

describe("decideEach", () => {
  it.effect("keeps each row's own result in input order, and a failed row fails only itself", () =>
    Effect.gen(function* () {
      const exit = yield* Effect.exit(
        decideEach(approved, [{ id: "doc-1" }, { id: "doc-2" }, { id: "doc-3" }]).pipe(
          Effect.provide(testLayer(alice, { SignatureHistory: storeDownFor("doc-2") })),
        ),
      );
      assert.isTrue(Exit.isSuccess(exit));
      if (!Exit.isSuccess(exit)) return;
      // Position is the join key: an allow, the store's own failure, an allow.
      assert.deepStrictEqual(
        exit.value.map((row) => (Result.isSuccess(row) ? row.success._tag : row.failure._tag)),
        ["Allow", "SignatureHistoryUnavailable", "Allow"],
      );
    }));

  it.effect("an empty batch is an empty result, and its span counts zero resources", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];
      const rows = yield* decideEach(approved, []).pipe(
        Effect.provide(Layer.mergeAll(testLayer(alice), collectingTracer(spans))),
      );
      assert.deepStrictEqual(rows, []);
      const span = spans.find((s) => s.name === decideEachSpan.name);
      assert.isDefined(span);
      assert.strictEqual(decodeSpan(decideEachSpan.question, span?.attributes ?? new Map()).resourceCount, 0);
    }));

  it.effect("one resource gives the row decide would", () =>
    Effect.gen(function* () {
      const resource = { id: "doc-1" };
      const layer = testLayer(alice, { SignatureHistory: storeDownFor("none") });
      const [row] = yield* decideEach(approved, [resource]).pipe(Effect.provide(layer));
      const alone = yield* Effect.result(decide(approved, { resource })).pipe(Effect.provide(layer));
      assert.deepStrictEqual(row, alone);
    }));

  it.effect("an undefined element is a row asked with no resource, and fails only itself", () =>
    Effect.gen(function* () {
      const reads = P.hasResourceAttribute("ok", M.eq(M.literal(true)));
      const rows = yield* decideEach(reads, [{ ok: true }, undefined, { ok: true }]).pipe(
        Effect.provide(testLayer(alice)),
      );
      assert.deepStrictEqual(
        rows.map((row) => (Result.isSuccess(row) ? row.success._tag : row.failure._tag)),
        ["Allow", "MissingResource", "Allow"],
      );
    }));

  it.effect("every row mints its own evaluation id", () =>
    Effect.gen(function* () {
      const rows = yield* decideEach(approved, [{ id: "a" }, { id: "b" }]).pipe(
        Effect.provide(testLayer(alice, { SignatureHistory: storeDownFor("none") })),
      );
      const ids = rows.map((row) => (Result.isSuccess(row) ? row.success.evaluationId : "failed"));
      assert.strictEqual(new Set(ids).size, 2);
    }));
});

const rowOf = (index: number): Resource => ({ id: `doc-${index}`, ok: index % 2 === 0 });
const rowsOf = (count: number) => Array.from({ length: count }, (_, index) => rowOf(index));

/** Allows an `ok` resource the subject has signed for: the signature read comes first. */
const gated = P.allOf([approved, P.hasResourceAttribute("ok", M.eq(M.literal(true)))]);

/**
 * Runs `count` rows against a signature store that holds every read at a gate, and reports the
 * most reads in flight at once while it was held, then each row's tag after it opens.
 */
const heldAt = (count: number, options?: DecideEachOptions) =>
  Effect.gen(function* () {
    const gate = yield* Deferred.make<void>();
    let inFlight = 0;
    let peak = 0;
    const store = Layer.succeed(SignatureHistory, {
      name: "latch",
      signaturesFor: () =>
        Effect.suspend(() => {
          inFlight += 1;
          peak = Math.max(peak, inFlight);
          return Deferred.await(gate).pipe(
            Effect.as(signed),
            Effect.ensuring(Effect.sync(() => (inFlight -= 1))),
          );
        }),
    });
    const fiber = yield* Effect.forkChild(
      decideEach(gated, rowsOf(count), options).pipe(
        Effect.provide(testLayer(alice, { SignatureHistory: store })),
      ),
    );
    yield* Effect.forEach(Array.from({ length: 100 }), () => Effect.yieldNow, { discard: true });
    const held = peak;
    yield* Deferred.succeed(gate, undefined);
    const rows = yield* Fiber.join(fiber);
    return {
      held,
      tags: rows.map((row) => (Result.isSuccess(row) ? row.success._tag : row.failure._tag)),
    };
  });

const alternating = (count: number) =>
  Array.from({ length: count }, (_, index) => (index % 2 === 0 ? "Allow" : "Deny"));

describe("decideEach's concurrency", () => {
  it.effect("holds at most resourceConcurrency rows in flight and keeps input order", () =>
    Effect.gen(function* () {
      const { held, tags } = yield* heldAt(10, { resourceConcurrency: 3 });
      assert.strictEqual(held, 3);
      assert.deepStrictEqual(tags, alternating(10));
    }));

  it.effect("is sequential with no resourceConcurrency", () =>
    Effect.gen(function* () {
      const { held, tags } = yield* heldAt(10);
      assert.strictEqual(held, 1);
      assert.deepStrictEqual(tags, alternating(10));
    }));

  it.effect("reads a resourceConcurrency that is not a positive integer as 1", () =>
    Effect.gen(function* () {
      for (const resourceConcurrency of [0, -1, 1.5, Number.NaN]) {
        const { held } = yield* heldAt(4, { resourceConcurrency });
        assert.strictEqual(held, 1, `resourceConcurrency ${resourceConcurrency}`);
      }
    }));

  it.effect("leaves options.concurrency to each row's own children", () =>
    Effect.gen(function* () {
      const denied = P.allOf([P.hasRole("nobody"), approved]);
      const readsOf = (concurrency?: number) =>
        Effect.gen(function* () {
          const store = scriptedPort(signatureHistoryPort, () => PortReply.answer(signed));
          yield* decideEach(denied, [{ id: "doc-1" }], concurrency === undefined ? {} : { concurrency }).pipe(
            Effect.provide(testLayer(alice, { SignatureHistory: store.layer })),
          );
          return store.calls.length;
        });
      // The first child denies, so a sequential row never asks the store, and a concurrent one does.
      assert.strictEqual(yield* readsOf(), 0);
      assert.strictEqual(yield* readsOf(2), 1);
    }));
});

