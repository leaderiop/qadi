import { assert, describe, it } from "@effect/vitest";
import {
  decodeClientDecision,
  encodeClientDecision,
  outcomeOf,
  permits,
  SeededAllow,
  SeededDeny,
} from "@qadi/core";
import type { SeededDecision } from "@qadi/core";
import * as Equal from "effect/Equal";
import * as Result from "effect/Result";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { makeSeededAllow, makeSeededDeny } from "../src/SeededFixtures.ts";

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
});
