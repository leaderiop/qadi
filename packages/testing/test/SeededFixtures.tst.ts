/**
 * The fixtures return core's own seed classes, and a denial's input has no key an allow alone carries.
 */
import { expect, test } from "tstyche";
import type { SeededAllow, SeededDeny } from "@qadi/core";
import { makeSeededAllow, makeSeededDeny } from "../src/SeededFixtures.ts";
import type { SeededDenyInput } from "../src/SeededFixtures.ts";

test("a fixture returns core's seed class", () => {
  expect(makeSeededAllow()).type.toBe<SeededAllow>();
  expect(makeSeededDeny()).type.toBe<SeededDeny>();
});

test("a denial's input names no obligations, visible fields, reason or trace", () => {
  expect<keyof SeededDenyInput>().type.toBe<
    "evaluationId" | "durationMillis" | "disclosure" | "subjectId" | "subjectKey"
  >();
});
