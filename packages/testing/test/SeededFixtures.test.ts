import { assert, describe, it } from "@effect/vitest";
import {
  decodeClientDecision,
  encodeClientDecision,
  makeSubjectId,
  obligation,
  outcomeOf,
  permits,
  SeededAllow,
  SeededDeny,
  SubjectKey,
} from "@qadi/core";
import type { SeededDecision } from "@qadi/core";
import * as Equal from "effect/Equal";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { nobody } from "../src/Fixtures.ts";
import { makeSeededAllow, makeSeededDeny, subjectState } from "../src/SeededFixtures.ts";

const keyOf = (digit: string): SubjectKey =>
  Schema.decodeUnknownSync(SubjectKey)(`u1#${digit.repeat(43)}`);

const duty = obligation("audit");

const settled = (seed: SeededDecision) => outcomeOf(AsyncResult.success(seed))._tag;

describe("makeSeededAllow and makeSeededDeny", () => {
  it("a default allow is core's SeededAllow, permitted and read as Allowed", () => {
    const seed = makeSeededAllow();
    assert.isTrue(seed instanceof SeededAllow);
    assert.isTrue(permits(seed));
    assert.strictEqual(settled(seed), "Allowed");
  });

  it("a default deny is core's SeededDeny and read as Denied", () => {
    const seed = makeSeededDeny();
    assert.isTrue(seed instanceof SeededDeny);
    assert.isFalse(permits(seed));
    assert.strictEqual(settled(seed), "Denied");
  });

  it("each default seed survives the client codec equal", () => {
    for (const seed of [makeSeededAllow(), makeSeededDeny()]) {
      const encoded = Result.getOrThrow(encodeClientDecision(seed));
      const decoded = Result.getOrThrow(decodeClientDecision(encoded));
      assert.isTrue(Equal.equals(decoded, seed));
    }
  });

  it("two default seeds are equal, and a default carries no key or visible fields", () => {
    assert.isTrue(Equal.equals(makeSeededAllow(), makeSeededAllow()));
    assert.isTrue(Equal.equals(makeSeededDeny(), makeSeededDeny()));
    assert.isFalse("subjectKey" in makeSeededAllow());
    assert.isFalse("visibleFields" in makeSeededAllow());
    assert.isFalse("subjectKey" in makeSeededDeny());
    assert.strictEqual(makeSeededAllow().disclosure._tag, "Withheld");
  });

  it("every allow field can be overridden and the result holds exactly the given values", () => {
    const subjectKey = keyOf("A");
    const seed = makeSeededAllow({
      evaluationId: "e-1",
      subjectId: makeSubjectId("u9"),
      durationMillis: 7,
      obligations: [duty],
      visibleFields: ["title"],
      disclosure: {
        _tag: "Disclosed",
        trace: { policyTag: "AllOf", allowed: true, children: [], obligations: [duty] },
      },
      subjectKey,
    });
    assert.strictEqual(seed.evaluationId, "e-1");
    assert.strictEqual(seed.subjectId, "u9");
    assert.strictEqual(seed.durationMillis, 7);
    assert.deepStrictEqual(seed.obligations, [duty]);
    assert.deepStrictEqual(seed.visibleFields, ["title"]);
    assert.strictEqual(seed.disclosure._tag, "Disclosed");
    assert.strictEqual(seed.subjectKey, subjectKey);
  });

  it("a deny's fields can be overridden, including a disclosed reason", () => {
    const subjectKey = keyOf("B");
    const seed = makeSeededDeny({
      evaluationId: "e-2",
      subjectId: makeSubjectId("u8"),
      durationMillis: 3,
      disclosure: {
        _tag: "Disclosed",
        trace: { policyTag: "HasRole", allowed: false, reason: "no role", children: [], obligations: [] },
        reason: "no role",
      },
      subjectKey,
    });
    assert.strictEqual(seed.evaluationId, "e-2");
    assert.strictEqual(seed.subjectId, "u8");
    assert.strictEqual(seed.durationMillis, 3);
    assert.strictEqual(seed.disclosure._tag, "Disclosed");
    assert.strictEqual(seed.subjectKey, subjectKey);
  });

  it("a waiting seed reads its verdict for the key it carries, and Pending for another key or none", () => {
    const seed = makeSeededAllow({ subjectKey: keyOf("A") });
    const waiting = AsyncResult.success(seed, { waiting: true });
    assert.strictEqual(outcomeOf(waiting, keyOf("A"))._tag, "Allowed");
    assert.strictEqual(outcomeOf(waiting, keyOf("B"))._tag, "Pending");
    assert.strictEqual(outcomeOf(waiting)._tag, "Pending");
  });
});

describe("subjectState", () => {
  it("subjectState defaults to nobody, redacted, under a fixed key", () => {
    const state = subjectState();
    assert.strictEqual(state.key, `nobody#${"A".repeat(43)}`);
    assert.isTrue(Option.isSome(state.subject));
    if (Option.isNone(state.subject)) return;
    assert.strictEqual(Redacted.value(state.subject.value).id, nobody.id);
    assert.notInclude(String(state.subject.value), nobody.id);
    assert.deepStrictEqual(subjectState(), state);
  });

  it("subjectState takes the key and subject it is given", () => {
    const key = keyOf("B");
    assert.strictEqual(subjectState({ key }).key, key);
    assert.isTrue(Option.isNone(subjectState({ subject: Option.none() }).subject));
  });
});
