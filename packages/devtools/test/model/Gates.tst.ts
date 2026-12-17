/**
 * Pins the two inputs the join refuses: a registry read that carries guards and a failure together, and
 * a join input that carries anything beside the feed's snapshot.
 *
 * Both subjects return a plain value, so the pins are bare (AGENTS.md §6). Each negative has its
 * positive twin with the same subject, so a refusal is seen to come from the argument under test.
 *
 * The registry's pin is of a fresh literal, which is where excess-property checking applies: a value
 * built elsewhere that carries `instances` is assignable to `Failed`, and `Gates.test.ts` holds the
 * runtime row that it still fails closed through the join.
 */
import { expect, test } from "tstyche";
import type { GateInstance } from "@qadi/core";
import {
  joinQuestions,
  RegistryRead,
  type AskedQuestionLike,
  type GatesSnapshot,
} from "../../src/model/Gates.ts";

declare const guards: ReadonlyArray<GateInstance>;
declare const questions: ReadonlyArray<AskedQuestionLike>;
declare const feed: GatesSnapshot;

test("a registry read cannot carry guards and a failure together", () => {
  expect(RegistryRead.Failed).type.not.toBeCallableWith({
    reason: "registry threw",
    instances: guards,
  });
  expect(RegistryRead.Failed).type.toBeCallableWith({ reason: "registry threw" });
});

test("the join takes the feed's snapshot and nothing beside it", () => {
  expect(joinQuestions).type.not.toBeCallableWith({
    registry: feed.registry,
    asked: feed.asked,
    supplied: questions,
  });
  expect(joinQuestions).type.toBeCallableWith({ registry: feed.registry, asked: feed.asked });
});
