/**
 * Pins the two input states the join cannot be given.
 *
 * Both subjects return a plain value, so the pins are bare (AGENTS.md §6). Each negative has its
 * positive twin with the same subject, so a refusal is seen to come from the argument under test.
 *
 * The registry's pin is of a fresh literal, which is where excess-property checking applies: a value
 * built elsewhere that carries `instances` is assignable to `Failed`, and `Gates.test.ts` holds the
 * runtime row that it still fails closed through the join.
 */
import { expect, test } from "tstyche";
import {
  joinQuestions,
  RegistryRead,
  type AskedQuestionLike,
  type GateInstanceLike,
  type GatesSnapshot,
} from "../../src/model/Gates.ts";

declare const guards: ReadonlyArray<GateInstanceLike>;
declare const questions: ReadonlyArray<AskedQuestionLike>;
declare const feed: GatesSnapshot;

test("a registry read cannot carry guards and a failure together", () => {
  expect(RegistryRead.Failed).type.not.toBeCallableWith({
    reason: "registry threw",
    instances: guards,
  });
  expect(RegistryRead.Failed).type.toBeCallableWith({ reason: "registry threw" });
});

test("the join's input cannot carry supplied questions and an unsampled flag together", () => {
  expect(joinQuestions).type.not.toBeCallableWith({ feed, supplied: questions, unsampled: true });
  expect(joinQuestions).type.toBeCallableWith({ feed, supplied: questions, unsampled: false });
});
