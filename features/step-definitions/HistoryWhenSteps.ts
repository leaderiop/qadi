import { defineSteps } from "@effect-cucumber/vitest";
import { hasActed, hasNotActed, not } from "@qadi/core";
import { run } from "./Bridge.ts";
import { World } from "./SharedWorld.ts";

export const historyWhenSteps = defineSteps<World>(({ When }) => {
  When("they must not have raised the resource", function* () {
    yield* run(hasNotActed("raised"));
  });

  When("they must have raised the resource", function* () {
    yield* run(hasActed("raised"));
  });

  /**
   * `not(hasActed(e))` is not `hasNotActed(e)` (ADR-QD-020), though under an unwired
   * port both deny: `not` keeps a refusal that could not be established (ADR-QD-215).
   */
  When("the negation of having raised the resource is evaluated", function* () {
    yield* run(not(hasActed("raised")));
  });
});
