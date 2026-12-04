/**
 * The decision batcher through a scripted endpoint: how many requests a page's rows cost, and that
 * every entry is completed on its own however the reply reads (BEH-QD-891).
 *
 * Entries are asked straight of `makeDecisionBatcher`, in forked fibers, with the clock held so the
 * 5 millisecond window is passed on purpose. Each entry carries its own index in its resource
 * (`{ i }`), so a script answers by what a row asked and an assertion reads by what an entry asked,
 * never by position.
 */
import { assert, describe, it } from "@effect/vitest";
import { DecisionUnavailable, PolicyRefWire, SubjectKey } from "@qadi/core";
import type { DecisionsRefusal, DecisionsRequest, SeededDecision } from "@qadi/core";
import { makeSeededAllow, makeSeededDeny } from "@qadi/testing";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as TestClock from "effect/testing/TestClock";
import { subjectMismatchesTotal } from "../src/BindingMetrics.ts";
import { makeDecisionBatcher } from "../src/DecisionBatcher.ts";
import type { DecisionArgs } from "../src/DecisionQuery.ts";
import { alice, bob, catalog, stateOf } from "./fixtures/Policies.ts";
import { answered, clientLayer, http, network, refused, scriptedEndpoint } from "./fixtures/ScriptedEndpoint.ts";
import type { AnswerRow, Script } from "./fixtures/ScriptedEndpoint.ts";

const URL = "http://srv.test/__decide";

type Row = DecisionsRequest["rows"][number];

/** The index an entry was asked with, read back from the row that carries it. */
const indexOf = (row: Row): number => {
  const i = row.resource?.["i"];
  return typeof i === "number" ? i : -1;
};

/** What one entry came to, as a word. */
type Seen = "Allow" | "Deny" | "Evaluation" | "UnknownPolicy" | "Interrupted" | "Defect";

const seen = (exit: Exit.Exit<SeededDecision, DecisionUnavailable>): Seen => {
  if (Exit.isSuccess(exit)) return exit.value._tag === "SeededAllow" ? "Allow" : "Deny";
  const failure = Cause.findErrorOption(exit.cause);
  if (Option.isSome(failure)) return failure.value.reason;
  return Cause.hasInterrupts(exit.cause) && !Cause.hasDies(exit.cause) ? "Interrupted" : "Defect";
};

const allow = makeSeededAllow();
const deny = makeSeededDeny();

/** A row answered with an allow, whatever it asked. */
const allowing = (row: Row): AnswerRow => ({ id: row.id, answer: allow });

/** Entries `0..count-1` for `subject`, each asking `ownDoc` of `{ i }`. */
const entriesFor = (subject: SubjectKey, count: number): ReadonlyArray<DecisionArgs> =>
  Array.from({ length: count }, (_, i) => ({ subject, policy: catalog.ref("ownDoc"), resource: { i } }));

/** Asks every entry at once, passes the window, and reads what each came to and what was sent. */
const run = (script: Script, asked: ReadonlyArray<DecisionArgs>) => {
  const endpoint = scriptedEndpoint(script);
  return Effect.gen(function* () {
    const ask = yield* makeDecisionBatcher(URL);
    const fibers = yield* Effect.forEach(asked, (args) => Effect.forkChild(ask(args)));
    yield* TestClock.adjust("5 millis");
    const exits = yield* Effect.forEach(fibers, (fiber) => Fiber.await(fiber));
    return { seen: exits.map(seen), posts: endpoint.posts };
  }).pipe(Effect.provide(clientLayer(endpoint.fetch)));
};

/** The session's own key, which a scripted reply names unless it is the case under test. */
const keyOfAlice = Effect.map(stateOf(alice), (state) => state.key);
const keyOfBob = Effect.map(stateOf(bob), (state) => state.key);

/** A reply that answers every row of its request with an allow, naming `subject`. */
const answeringAll = (subject: SubjectKey): Script => (post) => answered(subject, post.rows.map(allowing));

const mismatches = Effect.map(Metric.value(subjectMismatchesTotal), (state) => state.count);

describe("how many requests a page's rows cost", () => {
  it.effect("200 rows for one subject and policy are two POSTs of 100", () =>
    Effect.gen(function* () {
      const key = yield* keyOfAlice;
      const { seen: outcomes, posts } = yield* run(answeringAll(key), entriesFor(key, 200));
      assert.deepStrictEqual(posts.map((post) => post.rows.length), [100, 100]);
      assert.isTrue(outcomes.every((outcome) => outcome === "Allow"));
      assert.lengthOf(outcomes, 200);
    }),
  );

  it.effect("no rows send no POST", () =>
    Effect.gen(function* () {
      const key = yield* keyOfAlice;
      const { posts } = yield* run(answeringAll(key), []);
      assert.lengthOf(posts, 0);
    }),
  );

  it.effect("rows of two policies for one subject are two batches, one POST per policy", () =>
    Effect.gen(function* () {
      const key = yield* keyOfAlice;
      const asked: ReadonlyArray<DecisionArgs> = [
        { subject: key, policy: catalog.ref("ownDoc"), resource: { i: 0 } },
        { subject: key, policy: catalog.ref("readDoc"), resource: { i: 1 } },
        { subject: key, policy: catalog.ref("ownDoc"), resource: { i: 2 } },
      ];
      const { seen: outcomes, posts } = yield* run(answeringAll(key), asked);
      assert.sameMembers(posts.map((post) => post.rows.length), [2, 1]);
      assert.deepStrictEqual(outcomes, ["Allow", "Allow", "Allow"]);
    }),
  );

  it.effect("two subject keys differing only in normalization form are two batches", () =>
    Effect.gen(function* () {
      const digest = "A".repeat(43);
      const composed = Schema.decodeUnknownSync(SubjectKey)(`é#${digest}`);
      const decomposed = Schema.decodeUnknownSync(SubjectKey)(`é#${digest}`);
      // The control: the two are the same text to a reader, and different code units to a comparison.
      assert.strictEqual(composed.normalize("NFC"), decomposed.normalize("NFC"));
      assert.notStrictEqual(composed, decomposed);
      const script: Script = (post) => answered(post.subject, post.rows.map(allowing));
      const { seen: outcomes, posts } = yield* run(script, [...entriesFor(composed, 1), ...entriesFor(decomposed, 1)]);
      assert.sameMembers(posts.map((post) => post.subject), [composed, decomposed]);
      assert.deepStrictEqual(outcomes, ["Allow", "Allow"]);
    }),
  );
});

describe("a separator inside a key", () => {
  it.effect("a subject key and a policy name that would collide joined with a pipe are two batches, each sent under its own subject", () =>
    Effect.gen(function* () {
      const digest = "A".repeat(43);
      const other = "B".repeat(43);
      const policy = "p#0123abcd";
      // `s#A…|x#B…|p#0123abcd` is both subject `s#A…|x#B…` with policy `p#…` and subject `s#A…` with policy `x#B…|p#…`.
      const joined = Schema.decodeUnknownSync(SubjectKey)(`s#${digest}|x#${other}`);
      const plain = Schema.decodeUnknownSync(SubjectKey)(`s#${digest}`);
      const asked: ReadonlyArray<DecisionArgs> = [
        { subject: joined, policy: Schema.decodeUnknownSync(PolicyRefWire)(policy), resource: { i: 0 } },
        { subject: plain, policy: Schema.decodeUnknownSync(PolicyRefWire)(`x#${other}|${policy}`), resource: { i: 1 } },
      ];
      const script: Script = (post) => answered(post.subject, post.rows.map((row) => ({ id: row.id, answer: indexOf(row) === 0 ? allow : deny })));
      const { seen: outcomes, posts } = yield* run(script, asked);
      assert.lengthOf(posts, 2);
      assert.sameMembers(posts.map((post) => post.subject), [joined, plain]);
      assert.deepStrictEqual(posts.map((post) => post.rows.length), [1, 1]);
      // Each entry is completed from its own POST's reply, not the other's.
      assert.deepStrictEqual(outcomes, ["Allow", "Deny"]);
    }),
  );
});

describe("a reply is matched to its entries by id", () => {
  it.effect("a reversed reply answers each row by its id", () =>
    Effect.gen(function* () {
      const key = yield* keyOfAlice;
      // Even entries are allowed and odd ones denied, and the rows come back in the opposite order.
      const script: Script = (post) =>
        answered(
          key,
          post.rows
            .map((row): AnswerRow => ({ id: row.id, answer: indexOf(row) % 2 === 0 ? allow : deny }))
            .reverse(),
        );
      const { seen: outcomes } = yield* run(script, entriesFor(key, 4));
      assert.deepStrictEqual(outcomes, ["Allow", "Deny", "Allow", "Deny"]);
    }),
  );

  it.effect("a missing row fails only its entry with Evaluation", () =>
    Effect.gen(function* () {
      const key = yield* keyOfAlice;
      const script: Script = (post) =>
        answered(key, post.rows.filter((row) => indexOf(row) !== 1).map(allowing));
      const { seen: outcomes } = yield* run(script, entriesFor(key, 3));
      assert.deepStrictEqual(outcomes, ["Allow", "Evaluation", "Allow"]);
    }),
  );

  it.effect("an extra or duplicate row is ignored", () =>
    Effect.gen(function* () {
      const key = yield* keyOfAlice;
      const script: Script = (post) =>
        answered(key, [
          ...post.rows.map(allowing),
          // A duplicate of the first row with another answer, and a row no entry asked for.
          ...post.rows.slice(0, 1).map((row): AnswerRow => ({ id: row.id, answer: deny })),
          { id: "no-such-row", answer: deny },
        ]);
      const { seen: outcomes } = yield* run(script, entriesFor(key, 3));
      assert.deepStrictEqual(outcomes, ["Allow", "Allow", "Allow"]);
    }),
  );

  it.effect("a row's UnknownPolicy is that entry's own failure", () =>
    Effect.gen(function* () {
      const key = yield* keyOfAlice;
      const script: Script = (post) =>
        answered(
          key,
          post.rows.map(
            (row): AnswerRow =>
              indexOf(row) === 1
                ? { id: row.id, answer: new DecisionUnavailable({ reason: "UnknownPolicy" }) }
                : allowing(row),
          ),
        );
      const { seen: outcomes } = yield* run(script, entriesFor(key, 3));
      assert.deepStrictEqual(outcomes, ["Allow", "UnknownPolicy", "Allow"]);
    }),
  );
});

describe("a reply that is not an answer", () => {
  const evaluationFor = (script: Script) =>
    Effect.gen(function* () {
      const key = yield* keyOfAlice;
      const { seen: outcomes, posts } = yield* run(script, entriesFor(key, 3));
      assert.deepStrictEqual(outcomes, ["Evaluation", "Evaluation", "Evaluation"]);
      // The POST is sent once and never retried.
      assert.lengthOf(posts, 1);
    });

  it.effect("an undecodable reply completes every entry with Evaluation", () =>
    evaluationFor(() => http(200, "{ not json")),
  );

  it.effect("a body that decodes to no answer completes every entry with Evaluation", () =>
    evaluationFor(() => http(200, JSON.stringify({ _tag: "Answered" }))),
  );

  it.effect("a non-Answered body completes every entry with Evaluation", () =>
    evaluationFor(() => refused("Malformed", 400)),
  );

  it.effect("a transport failure completes every entry with Evaluation", () => evaluationFor(() => network));

  it.effect("a 5xx completes every entry with Evaluation", () => evaluationFor(() => http(500, "")));
});

describe("a reply for another subject", () => {
  it.effect("a reply naming another subject key interrupts every entry and is counted once", () =>
    Effect.gen(function* () {
      const key = yield* keyOfAlice;
      const other = yield* keyOfBob;
      const before = yield* mismatches;
      const { seen: outcomes } = yield* run(answeringAll(other), entriesFor(key, 3));
      assert.deepStrictEqual(outcomes, ["Interrupted", "Interrupted", "Interrupted"]);
      assert.strictEqual(yield* mismatches, before + 1);
    }),
  );

  it.effect("Refused SubjectMismatch interrupts every entry and is counted once", () =>
    Effect.gen(function* () {
      const key = yield* keyOfAlice;
      const before = yield* mismatches;
      const { seen: outcomes } = yield* run(() => refused("SubjectMismatch", 403), entriesFor(key, 3));
      assert.deepStrictEqual(outcomes, ["Interrupted", "Interrupted", "Interrupted"]);
      assert.strictEqual(yield* mismatches, before + 1);
    }),
  );
});

describe("every scripted case completes every entry", () => {
  const reasons: ReadonlyArray<DecisionsRefusal> = [
    "TooDeep",
    "Malformed",
    "TooManyRows",
    "DuplicateId",
    "SubjectMismatch",
    "TooLarge",
  ];

  it.effect(
    "no scripted reply leaves an entry waiting after the window",
    () =>
      Effect.gen(function* () {
        const key = yield* keyOfAlice;
        const other = yield* keyOfBob;
        const scripts: ReadonlyArray<readonly [string, Script]> = [
          ["every row answered", answeringAll(key)],
          ["no rows", () => answered(key, [])],
          ["another subject", answeringAll(other)],
          ["every row twice", (post) => answered(key, [...post.rows, ...post.rows].map(allowing))],
          ["only unknown ids", () => answered(key, [{ id: "x", answer: allow }])],
          ["not json", () => http(200, "<html>")],
          ["an empty body", () => http(502, "")],
          ["a 5xx", () => http(503, "{}")],
          ["a transport failure", () => network],
          ...reasons.map((reason): readonly [string, Script] => [`refused ${reason}`, () => refused(reason, 400)]),
        ];
        for (const [name, script] of scripts) {
          const { seen: outcomes } = yield* run(script, entriesFor(key, 3));
          assert.lengthOf(outcomes, 3, name);
          assert.notInclude(outcomes, "Defect", name);
        }
      }),
    { timeout: 20_000 },
  );
});

describe("a request that never answers", () => {
  // A client that accepts every request and never replies: the stalled proxy of BEH-QD-891.
  const hanging = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make(() => Effect.never),
  );

  it.effect("completes every entry with Evaluation once the bound passes, and not before", () =>
    Effect.gen(function* () {
      const key = yield* keyOfAlice;
      const ask = yield* makeDecisionBatcher(URL);
      const fibers = yield* Effect.forEach(entriesFor(key, 3), (args) => Effect.forkChild(ask(args)));
      yield* TestClock.adjust("5 millis");
      yield* TestClock.adjust("9 seconds");
      assert.isTrue(fibers.every((fiber) => fiber.pollUnsafe() === undefined), "no entry is completed before the bound");
      yield* TestClock.adjust("2 seconds");
      assert.isTrue(fibers.every((fiber) => fiber.pollUnsafe() !== undefined), "every entry is completed once the bound passed");
      const exits = yield* Effect.forEach(fibers, (fiber) => Fiber.await(fiber));
      assert.deepStrictEqual(exits.map(seen), ["Evaluation", "Evaluation", "Evaluation"]);
    }).pipe(Effect.provide(hanging)),
  );
});
