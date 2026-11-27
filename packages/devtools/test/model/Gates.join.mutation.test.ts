/**
 * Pins what `joinSourcesOf` hands the join, read directly: the join ignores a poll's lack of a sample
 * when questions are supplied, so only the sources themselves can show the flag was dropped.
 */
import { assert, describe, it } from "@effect/vitest";
import { AskedRead, RegistryRead } from "../../src/index.ts";
import { joinSourcesOf } from "../../src/model/Gates.ts";
import type { AskedQuestionLike } from "../../src/model/Gates.ts";
import { readPolicy } from "../helpers.ts";

const feed = { registry: RegistryRead.Unwatched(), asked: AskedRead.Unhanded() };
const question: AskedQuestionLike = { policy: readPolicy };

describe("joinSourcesOf: the poll's lack of a sample reaches the join only when nothing is supplied", () => {
  it("drops the flag when a list is supplied, empty or not", () => {
    assert.strictEqual(joinSourcesOf(feed, [question], true).unsampled, false);
    assert.strictEqual(joinSourcesOf(feed, [], true).unsampled, false);
  });

  it("carries the flag through when nothing is supplied", () => {
    assert.strictEqual(joinSourcesOf(feed, undefined, true).unsampled, true);
    assert.strictEqual(joinSourcesOf(feed, undefined, false).unsampled, false);
  });
});
