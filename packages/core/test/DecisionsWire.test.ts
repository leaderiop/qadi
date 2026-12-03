/**
 * `answerDecisions` answers a decisions request for the session's own subject and
 * `decodeDecisionsAnswer` reads the reply back (ADR-QD-228, ADR-QD-143, BEH-QD-886).
 *
 * The request goes through `JSON.stringify`/`parse` on the way in and the reply on the way
 * out, so what is read is exactly what a transport carries. Every refusal is shown to stop
 * before any evaluation: a signature store that counts its reads, and a tracer that sees every
 * evaluation, are both watching.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Mac from "effect/crypto/Mac";
import * as Digest from "effect/crypto/Digest";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type * as Tracer from "effect/Tracer";
import type { AuthSubject } from "../src/AuthSubject.ts";
import { DECISIONS_MAX_ROWS, DecisionsAnswer, answerDecisions, decodeDecisionsAnswer } from "../src/DecisionsWire.ts";
import type { AnswerDecisionsOptions } from "../src/DecisionsWire.ts";
import type { EvaluationServices } from "../src/EvaluationServices.ts";
import { decideEachSpan } from "../src/EvaluationSpan.ts";
import { makeSubjectId } from "../src/Identity.ts";
import * as M from "../src/Matcher.ts";
import * as P from "../src/Policy.ts";
import { definePolicies } from "../src/PolicyCatalog.ts";
import { PortReply } from "../src/PortDescription.ts";
import { scriptedPort } from "../src/PortDoubles.ts";
import { RESOURCE_WIRE_MAX_DEPTH, encodeResourceWire } from "../src/ResourceWire.ts";
import { SignatureHistory, signatureHistoryPort } from "../src/SignatureHistory.ts";
import { subjectKeyOf } from "../src/SubjectKey.ts";
import { collectingLogger, collectingTracer, subjectWith, testLayer } from "./helpers.ts";

type Reply = typeof DecisionsAnswer.Encoded;

const alice = subjectWith({ id: "alice", roles: ["editor"] });
const bob = subjectWith({ id: "bob" });
const signed = [{ signerId: makeSubjectId("alice"), meaning: "approved", signerRole: "manager", signedAt: 0 }];

const approved = P.hasSignature("approved");
/** Reads the signature store first, then the resource: allows an `ok` resource the store has signed. */
const gated = P.allOf([approved, P.hasResourceAttribute("ok", M.eq(M.literal(true)))]);
const catalog = definePolicies({
  isEditor: P.hasRole("editor"),
  reads: P.hasResourceAttribute("ok", M.eq(M.literal(true))),
  approved,
  gated,
  // A function in a literal has no canonical key, so its ref is one `resolve` never accepts.
  unkeyable: P.hasCustom("fn", { run: () => true }),
});

const success = <A, E>(result: Result.Result<A, E>): A =>
  Result.isSuccess(result) ? result.success : assert.fail("expected a success");

/** A value as a transport carries it; the type is kept because `JSON.parse` says `any`. */
const overTheWire = <A>(value: A): A => JSON.parse(JSON.stringify(value));

const cryptoLayer = Layer.merge(
  Digest.layerWebCrypto,
  Mac.layerWebCrypto.pipe(Layer.provide(SecureRandom.layerWebCrypto)),
);

const unkeyedKey = (subject: AuthSubject) => subjectKeyOf(subject).pipe(Effect.provide(Digest.layerWebCrypto));

type Answer = (body: unknown) => Effect.Effect<Reply, never, EvaluationServices | Digest.Digest | Mac.Mac>;

/** What one call of `answer` did: its reply as read back, and what it asked of the world. */
const watched = (
  answer: Answer,
  body: unknown,
  config: { readonly subject?: AuthSubject; readonly wire?: boolean } = {},
) =>
  Effect.gen(function* () {
    const spans: Array<Tracer.Span> = [];
    const logs = collectingLogger();
    const store = scriptedPort(signatureHistoryPort, (query) =>
      query.resourceId === "doc-2" ? PortReply.fail("store offline") : PortReply.answer(signed),
    );
    const sent = config.wire === false ? body : overTheWire(body);
    const reply = overTheWire(
      yield* answer(sent).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(config.subject ?? alice, { SignatureHistory: store.layer }),
            cryptoLayer,
            collectingTracer(spans),
            logs.layer,
          ),
        ),
      ),
    );
    return {
      reply,
      read: success(decodeDecisionsAnswer(reply)),
      portCalls: store.calls.length,
      evaluated: spans.some((span) => span.name === "qadi.evaluate" || span.name === decideEachSpan.name),
      warnings: logs.lines.filter((line) => line.level === "Warn"),
    };
  });

const unkeyedAnswer: Answer = (body) => answerDecisions(catalog)(body);

const ask = (body: unknown, config?: { readonly subject?: AuthSubject; readonly wire?: boolean }) =>
  watched(unkeyedAnswer, body, config);

const reasonOf = (read: DecisionsAnswer): string => (read._tag === "Refused" ? read.reason : "Answered");

const answered = (reply: Reply) =>
  reply._tag === "Answered" ? reply : assert.fail(`expected Answered, got ${reply.reason}`);

/** Each row's id and what it answered, as the tag of the decoded seed or error. */
const tagsOf = (read: DecisionsAnswer): ReadonlyArray<readonly [string, string]> =>
  read._tag === "Answered" ? read.rows.map((row) => [row.id, row.answer._tag]) : [];

describe("answerDecisions", () => {
  it.effect("answers the session's own subject with keyless, trace-free decisions in request order", () =>
    Effect.gen(function* () {
      const session = yield* unkeyedKey(alice);
      const { reply, read, evaluated } = yield* ask({
        subject: session,
        rows: [
          { id: "a", policy: catalog.ref("isEditor") },
          { id: "b", policy: catalog.ref("reads"), resource: { ok: true } },
          { id: "c", policy: catalog.ref("reads"), resource: { ok: false } },
        ],
      });
      assert.isTrue(evaluated);
      assert.deepStrictEqual(Object.keys(reply).sort(), ["_tag", "rows", "subject"]);
      assert.strictEqual(answered(reply).subject, session);
      assert.deepStrictEqual(tagsOf(read), [["a", "SeededAllow"], ["b", "SeededAllow"], ["c", "SeededDeny"]]);
      // On the wire a row carries no trace and no key of its own.
      const text = JSON.stringify(reply);
      assert.isFalse(text.includes("\"trace\""));
      assert.isFalse(text.includes("\"subjectKey\""));
      // The decode gives back exactly what the server built.
      assert.deepStrictEqual(overTheWire(success(Schema.encodeResult(DecisionsAnswer)(read))), reply);
    }));

  it.effect("an empty rows array answers Answered with no rows and the session key", () =>
    Effect.gen(function* () {
      const session = yield* unkeyedKey(alice);
      const { reply } = yield* ask({ subject: session, rows: [] });
      assert.deepStrictEqual(reply, { _tag: "Answered", subject: session, rows: [] });
    }));

  it.effect(`answers ${DECISIONS_MAX_ROWS} rows`, () =>
    Effect.gen(function* () {
      const session = yield* unkeyedKey(alice);
      const rows = Array.from({ length: DECISIONS_MAX_ROWS }, (_, index) => ({
        id: `r${index}`,
        policy: catalog.ref("isEditor"),
      }));
      const { read } = yield* ask({ subject: session, rows });
      assert.strictEqual(tagsOf(read).length, DECISIONS_MAX_ROWS);
    }));
});

/** An object `levels` wrappers down, built without recursion. */
const nestedResource = (levels: number): Readonly<Record<string, unknown>> => {
  let value: Readonly<Record<string, unknown>> = {};
  for (let level = 0; level < levels; level++) value = { inner: value };
  return value;
};

describe("a resource's depth bound is its room inside a decisions request", () => {
  it.effect("a request whose row carries a resource at the deepest encodable depth is answered, not refused TooDeep", () =>
    Effect.gen(function* () {
      const session = yield* unkeyedKey(alice);
      const resource = success(encodeResourceWire(nestedResource(RESOURCE_WIRE_MAX_DEPTH)));
      const { read } = yield* ask({ subject: session, rows: [{ id: "deep", policy: catalog.ref("isEditor"), resource }] });
      assert.deepStrictEqual(tagsOf(read), [["deep", "SeededAllow"]]);
    }));

  it.effect("one row too deep for the envelope would have refused the batch, which is why the encoder refuses it first", () =>
    Effect.gen(function* () {
      const session = yield* unkeyedKey(alice);
      const tooDeep = nestedResource(RESOURCE_WIRE_MAX_DEPTH + 1);
      assert.isTrue(Result.isFailure(encodeResourceWire(tooDeep)));
      const { read } = yield* ask({
        subject: session,
        rows: [
          { id: "ok", policy: catalog.ref("isEditor") },
          { id: "deep", policy: catalog.ref("isEditor"), resource: tooDeep },
        ],
      });
      assert.strictEqual(reasonOf(read), "TooDeep");
    }));
});

describe("answerDecisions refuses before anything is evaluated", () => {
  const row = (id: string) => ({ id, policy: catalog.ref("gated"), resource: { id: "doc-1", ok: true } });
  const deep = (levels: number) => {
    let value: unknown = {};
    for (let level = 0; level < levels; level++) value = { next: value };
    return value;
  };

  const cases: ReadonlyArray<{
    readonly title: string;
    readonly reason: string;
    readonly body: (session: string, bobKey: string) => unknown;
    readonly wire?: boolean;
  }> = [
    { title: "undefined is Malformed", reason: "Malformed", body: () => undefined, wire: false },
    { title: "a number is Malformed", reason: "Malformed", body: () => 42 },
    { title: "an empty object is Malformed", reason: "Malformed", body: () => ({}) },
    { title: "a missing rows field is Malformed", reason: "Malformed", body: (s) => ({ subject: s }) },
    {
      title: "an extra top-level key is Malformed",
      reason: "Malformed",
      body: (s) => ({ subject: s, rows: [row("a")], extra: 1 }),
    },
    {
      title: "an extra key inside a row is Malformed",
      reason: "Malformed",
      body: (s) => ({ subject: s, rows: [{ ...row("a"), extra: 1 }] }),
    },
    {
      title: "a ref without a hash is Malformed",
      reason: "Malformed",
      body: (s) => ({ subject: s, rows: [{ id: "a", policy: "gated" }] }),
    },
    { title: "a subject key that is not a key is Malformed", reason: "Malformed", body: () => ({ subject: "alice", rows: [] }) },
    {
      title: "101 rows are TooManyRows",
      reason: "TooManyRows",
      body: (s) => ({
        subject: s,
        rows: Array.from({ length: DECISIONS_MAX_ROWS + 1 }, (_, index) => row(`r${index}`)),
      }),
    },
    {
      title: "101 rows that would not decode are TooManyRows, checked before they are decoded",
      reason: "TooManyRows",
      body: (s) => ({ subject: s, rows: Array.from({ length: DECISIONS_MAX_ROWS + 1 }, () => 1) }),
    },
    {
      title: "a repeated row id is a DuplicateId",
      reason: "DuplicateId",
      body: (s) => ({ subject: s, rows: [row("a"), row("b"), row("a")] }),
    },
    {
      title: "another subject's key is a SubjectMismatch",
      reason: "SubjectMismatch",
      body: (_, other) => ({ subject: other, rows: [row("a")] }),
    },
    {
      title: "a resource nested 10,000 levels is TooDeep, never a RangeError",
      reason: "TooDeep",
      body: (s) => ({ subject: s, rows: [{ ...row("a"), resource: deep(10_000) }] }),
      wire: false,
    },
  ];

  for (const { title, reason, body, wire } of cases) {
    it.effect(title, () =>
      Effect.gen(function* () {
        const session = yield* unkeyedKey(alice);
        const other = yield* unkeyedKey(bob);
        const seen = yield* ask(body(session, other), wire === undefined ? {} : { wire });
        assert.strictEqual(reasonOf(seen.read), reason);
        assert.deepStrictEqual(Object.keys(seen.reply).sort(), ["_tag", "reason"]);
        assert.strictEqual(seen.portCalls, 0);
        assert.isFalse(seen.evaluated);
      }));
  }

  it.effect(
    "a session subject that cannot be keyed is a SubjectMismatch, with one warning naming only the refusal's tag",
    () =>
      Effect.gen(function* () {
        const carol = subjectWith({ id: "carol", attributes: { handle: () => 1 } });
        const session = yield* unkeyedKey(alice);
        const seen = yield* ask({ subject: session, rows: [row("a")] }, { subject: carol });
        assert.strictEqual(reasonOf(seen.read), "SubjectMismatch");
        assert.strictEqual(seen.portCalls, 0);
        assert.isFalse(seen.evaluated);
        assert.strictEqual(seen.warnings.length, 1);
        assert.deepStrictEqual(seen.warnings[0]?.message, ["qadi: a decisions request's session subject has no key"]);
        assert.deepStrictEqual(seen.warnings[0]?.annotations, { "qadi.key_refusal": "Unkeyable" });
        const logged = JSON.stringify([seen.warnings[0]?.message, seen.warnings[0]?.annotations]);
        assert.isFalse(logged.includes("carol"));
        assert.isFalse(logged.includes("handle"));
        assert.isFalse(logged.includes(session));
      }),
  );
});

describe("answerDecisions answers each row it can", () => {
  const withKey = <A, E>(use: (session: string) => Effect.Effect<A, E, never>) =>
    Effect.flatMap(unkeyedKey(alice), use);

  it.effect("a ref that is unknown, tampered or unkeyable is DecisionUnavailable(UnknownPolicy) and asks no port", () =>
    withKey((session) =>
      Effect.gen(function* () {
        const good = catalog.ref("approved");
        const tampered = `${good.slice(0, -1)}${good.endsWith("0") ? "1" : "0"}`;
        const seen = yield* ask({
          subject: session,
          rows: [
            { id: "unknown", policy: "nope#00000000" },
            { id: "tampered", policy: tampered },
            { id: "unkeyable", policy: catalog.ref("unkeyable") },
          ],
        });
        assert.deepStrictEqual(tagsOf(seen.read), [
          ["unknown", "DecisionUnavailable"],
          ["tampered", "DecisionUnavailable"],
          ["unkeyable", "DecisionUnavailable"],
        ]);
        const rows = answered(seen.reply).rows;
        for (const { answer } of rows) {
          assert.deepStrictEqual(answer, { _tag: "DecisionUnavailable", reason: "UnknownPolicy" });
        }
        assert.strictEqual(seen.portCalls, 0);
        assert.isFalse(seen.evaluated);
      })),
  );

  it.effect("an unknown policy leaves the other rows answered", () =>
    withKey((session) =>
      Effect.gen(function* () {
        const seen = yield* ask({
          subject: session,
          rows: [
            { id: "a", policy: catalog.ref("isEditor") },
            { id: "b", policy: "nope#00000000" },
            { id: "c", policy: catalog.ref("isEditor") },
          ],
        });
        assert.deepStrictEqual(tagsOf(seen.read), [
          ["a", "SeededAllow"],
          ["b", "DecisionUnavailable"],
          ["c", "SeededAllow"],
        ]);
      })),
  );

  it.effect("a row whose port fails is DecisionUnavailable(Evaluation) carrying only its reason, and the others keep their decisions", () =>
    withKey((session) =>
      Effect.gen(function* () {
        const seen = yield* ask({
          subject: session,
          rows: [
            { id: "a", policy: catalog.ref("approved"), resource: { id: "doc-1" } },
            { id: "b", policy: catalog.ref("approved"), resource: { id: "doc-2" } },
            { id: "c", policy: catalog.ref("approved"), resource: { id: "doc-3" } },
          ],
        });
        assert.deepStrictEqual(tagsOf(seen.read), [
          ["a", "SeededAllow"],
          ["b", "DecisionUnavailable"],
          ["c", "SeededAllow"],
        ]);
        assert.deepStrictEqual(answered(seen.reply).rows[1]?.answer, {
          _tag: "DecisionUnavailable",
          reason: "Evaluation",
        });
        assert.isFalse(JSON.stringify(seen.reply).includes("offline"));
      })),
  );

  it.effect("a row with no resource, for a policy that reads one, is DecisionUnavailable(Evaluation)", () =>
    withKey((session) =>
      Effect.gen(function* () {
        const seen = yield* ask({
          subject: session,
          rows: [
            { id: "a", policy: catalog.ref("reads") },
            { id: "b", policy: catalog.ref("reads"), resource: { ok: true } },
          ],
        });
        assert.deepStrictEqual(answered(seen.reply).rows[0]?.answer, {
          _tag: "DecisionUnavailable",
          reason: "Evaluation",
        });
        assert.deepStrictEqual(tagsOf(seen.read), [["a", "DecisionUnavailable"], ["b", "SeededAllow"]]);
      })),
  );
});

/** A signature store that holds every read at a gate, and reports the most in flight at once. */
const latchedStore = Effect.gen(function* () {
  const gate = yield* Deferred.make<void>();
  let inFlight = 0;
  let peak = 0;
  const layer = Layer.succeed(SignatureHistory, {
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
  return { layer, peak: () => peak, open: Deferred.succeed(gate, undefined) };
});

const settle = Effect.forEach(Array.from({ length: 100 }), () => Effect.yieldNow, { discard: true });

describe("answerDecisions under concurrency", () => {
  it.effect("two sessions answered at once each get their own key and their own decisions", () =>
    Effect.gen(function* () {
      const store = yield* latchedStore;
      const aliceKey = yield* unkeyedKey(alice);
      const bobKey = yield* unkeyedKey(bob);
      const requestFor = (subject: string) => ({
        subject,
        rows: [
          { id: "role", policy: catalog.ref("isEditor") },
          { id: "doc", policy: catalog.ref("gated"), resource: { id: "doc-1", ok: true } },
        ],
      });
      const run = (subject: AuthSubject, key: string) =>
        answerDecisions(catalog)(overTheWire(requestFor(key))).pipe(
          Effect.provide(Layer.mergeAll(testLayer(subject, { SignatureHistory: store.layer }), cryptoLayer)),
        );
      const aliceFiber = yield* Effect.forkChild(run(alice, aliceKey));
      const bobFiber = yield* Effect.forkChild(run(bob, bobKey));
      yield* settle;
      // Both were inside the store at once, so the replies were built interleaved.
      assert.strictEqual(store.peak(), 2);
      yield* store.open;
      const forAlice = yield* Fiber.join(aliceFiber);
      const forBob = yield* Fiber.join(bobFiber);
      assert.strictEqual(answered(forAlice).subject, aliceKey);
      assert.strictEqual(answered(forBob).subject, bobKey);
      assert.deepStrictEqual(tagsOf(success(decodeDecisionsAnswer(forAlice))), [
        ["role", "SeededAllow"],
        ["doc", "SeededAllow"],
      ]);
      assert.deepStrictEqual(tagsOf(success(decodeDecisionsAnswer(forBob))), [
        ["role", "SeededDeny"],
        ["doc", "SeededAllow"],
      ]);
    }));

  const held = (count: number, options?: AnswerDecisionsOptions) =>
    Effect.gen(function* () {
      const store = yield* latchedStore;
      const session = yield* unkeyedKey(alice);
      const rows = Array.from({ length: count }, (_, index) => ({
        id: `r${index}`,
        policy: catalog.ref("gated"),
        resource: { id: `doc-${index}`, ok: index % 2 === 0 },
      }));
      const fiber = yield* Effect.forkChild(
        answerDecisions(catalog, options)(overTheWire({ subject: session, rows })).pipe(
          Effect.provide(Layer.mergeAll(testLayer(alice, { SignatureHistory: store.layer }), cryptoLayer)),
        ),
      );
      yield* settle;
      const inFlight = store.peak();
      yield* store.open;
      const reply = yield* Fiber.join(fiber);
      return { inFlight, rows: tagsOf(success(decodeDecisionsAnswer(overTheWire(reply)))) };
    });

  it.effect("resourceConcurrency 3 keeps at most 3 rows in flight and the reply stays in request order", () =>
    Effect.gen(function* () {
      const { inFlight, rows } = yield* held(10, { resourceConcurrency: 3 });
      assert.strictEqual(inFlight, 3);
      assert.deepStrictEqual(
        rows,
        Array.from({ length: 10 }, (_, index) => [`r${index}`, index % 2 === 0 ? "SeededAllow" : "SeededDeny"]),
      );
    }));

  it.effect("rows are decided one at a time without resourceConcurrency", () =>
    Effect.gen(function* () {
      const { inFlight } = yield* held(10);
      assert.strictEqual(inFlight, 1);
    }));
});

describe("answerDecisions with a keyed subject key", () => {
  const keyed = Effect.gen(function* () {
    const key = yield* Mac.key(Mac.hmacSha256, new TextEncoder().encode("a secret"));
    const keyedKey = yield* subjectKeyOf(alice, key).pipe(Effect.provide(cryptoLayer));
    return { key, keyedKey };
  }).pipe(Effect.provide(cryptoLayer));

  it.effect("answers a request carrying the keyed key, and replies with it", () =>
    Effect.gen(function* () {
      const { key, keyedKey } = yield* keyed;
      const seen = yield* watched((body) => answerDecisions(catalog, { key })(body), {
        subject: keyedKey,
        rows: [{ id: "a", policy: catalog.ref("isEditor") }],
      });
      assert.strictEqual(answered(seen.reply).subject, keyedKey);
      assert.deepStrictEqual(tagsOf(seen.read), [["a", "SeededAllow"]]);
    }));

  it.effect("refuses the unkeyed key sent to a keyed server as a SubjectMismatch, before any evaluation", () =>
    Effect.gen(function* () {
      const { key } = yield* keyed;
      const plain = yield* unkeyedKey(alice);
      const seen = yield* watched((body) => answerDecisions(catalog, { key })(body), {
        subject: plain,
        rows: [{ id: "a", policy: catalog.ref("gated"), resource: { id: "doc-1", ok: true } }],
      });
      assert.strictEqual(reasonOf(seen.read), "SubjectMismatch");
      assert.strictEqual(seen.portCalls, 0);
      assert.isFalse(seen.evaluated);
    }));

  it.effect("a keyed server whose key is not HMAC-SHA-256 refuses as a SubjectMismatch and its warning names InvalidKey", () =>
    Effect.gen(function* () {
      const key = yield* Mac.key(Mac.hmacSha512, new TextEncoder().encode("a secret")).pipe(
        Effect.provide(cryptoLayer),
      );
      const session = yield* unkeyedKey(alice);
      const seen = yield* watched((body) => answerDecisions(catalog, { key })(body), {
        subject: session,
        rows: [{ id: "a", policy: catalog.ref("gated"), resource: { id: "doc-1", ok: true } }],
      });
      assert.strictEqual(reasonOf(seen.read), "SubjectMismatch");
      assert.strictEqual(seen.portCalls, 0);
      assert.isFalse(seen.evaluated);
      assert.strictEqual(seen.warnings.length, 1);
      assert.deepStrictEqual(seen.warnings[0]?.message, ["qadi: a decisions request's session subject has no key"]);
      assert.deepStrictEqual(seen.warnings[0]?.annotations, { "qadi.key_refusal": "InvalidKey" });
    }));
});

describe("decodeDecisionsAnswer", () => {
  const reasons = ["TooDeep", "Malformed", "TooManyRows", "DuplicateId", "SubjectMismatch", "TooLarge"] as const;

  it.effect("reads back each refusal reason", () =>
    Effect.sync(() => {
      for (const reason of reasons) {
        const read = success(decodeDecisionsAnswer({ _tag: "Refused", reason }));
        assert.strictEqual(reasonOf(read), reason);
      }
    }));

  it.effect("reads back an answer of every row kind to the value the server built", () =>
    Effect.gen(function* () {
      const session = yield* unkeyedKey(alice);
      const { reply, read } = yield* ask({
        subject: session,
        rows: [
          { id: "allow", policy: catalog.ref("approved"), resource: { id: "doc-1" } },
          { id: "deny", policy: catalog.ref("reads"), resource: { ok: false } },
          { id: "failed", policy: catalog.ref("approved"), resource: { id: "doc-2" } },
          { id: "unknown", policy: "nope#00000000" },
        ],
      });
      assert.deepStrictEqual(tagsOf(read), [
        ["allow", "SeededAllow"],
        ["deny", "SeededDeny"],
        ["failed", "DecisionUnavailable"],
        ["unknown", "DecisionUnavailable"],
      ]);
      assert.deepStrictEqual(overTheWire(success(Schema.encodeResult(DecisionsAnswer)(read))), reply);
    }));

  it.effect("a reply row whose decision carries a subject key is Malformed", () =>
    Effect.gen(function* () {
      const session = yield* unkeyedKey(alice);
      const { reply } = yield* ask({ subject: session, rows: [{ id: "a", policy: catalog.ref("isEditor") }] });
      const row = answered(reply).rows[0];
      assert.isDefined(row);
      const keyed = { ...reply, rows: [{ id: "a", answer: { ...row?.answer, subjectKey: session } }] };
      assert.isTrue(Result.isFailure(decodeDecisionsAnswer(keyed)));
      // the same row without its key is the reply the server built, and decodes
      assert.isTrue(Result.isSuccess(decodeDecisionsAnswer(reply)));
    }));

  it.effect("a keyless reply row still decodes, for each verdict", () =>
    Effect.gen(function* () {
      const session = yield* unkeyedKey(alice);
      const { read } = yield* ask({
        subject: session,
        rows: [
          { id: "allow", policy: catalog.ref("isEditor") },
          { id: "deny", policy: catalog.ref("reads"), resource: { ok: false } },
        ],
      });
      assert.deepStrictEqual(tagsOf(read), [["allow", "SeededAllow"], ["deny", "SeededDeny"]]);
    }));

  it.effect("an answered request's rows carry no subject key", () =>
    Effect.gen(function* () {
      const session = yield* unkeyedKey(alice);
      const { reply, read } = yield* ask({
        subject: session,
        rows: [
          { id: "allow", policy: catalog.ref("isEditor") },
          { id: "deny", policy: catalog.ref("reads"), resource: { ok: false } },
        ],
      });
      for (const row of answered(reply).rows) assert.isFalse(Object.hasOwn(row.answer, "subjectKey"));
      if (read._tag === "Answered") {
        for (const row of read.rows) assert.isFalse(Object.hasOwn(row.answer, "subjectKey"));
      }
    }));

  it.effect("refuses an answer with an undeclared key, and a refusal with an unknown reason", () =>
    Effect.gen(function* () {
      const session = yield* unkeyedKey(alice);
      const { reply } = yield* ask({ subject: session, rows: [] });
      assert.isTrue(Result.isFailure(decodeDecisionsAnswer({ ...reply, extra: 1 })));
      assert.isTrue(Result.isFailure(decodeDecisionsAnswer({ _tag: "Refused", reason: "NotJson" })));
    }));
});
