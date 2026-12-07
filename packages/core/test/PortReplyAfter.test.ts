/**
 * A scripted port's delayed reply (ADR-QD-246, DVEXP-04): `PortReply.after`
 * answers, fails or dies once its duration has passed on the clock, so a trace's
 * offsets are exact under `TestClock` rather than a range.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Result from "effect/Result";
import * as TestClock from "effect/testing/TestClock";
import { AttributeResolver, attributeResolverPort } from "../src/AttributeResolver.ts";
import { isAllowed } from "../src/Decision.ts";
import { evaluate } from "../src/Evaluate.ts";
import * as M from "../src/Matcher.ts";
import * as P from "../src/Policy.ts";
import { PortReply } from "../src/PortDescription.ts";
import { scriptedPort } from "../src/PortDoubles.ts";
import { subjectWith, testLayer } from "./helpers.ts";

const needsLookup = P.hasAttribute("clearance", M.gte(1));
const alice = subjectWith({ id: "u-1" });

describe("PortReply.after under TestClock (ADR-QD-246, DVEXP-04)", () => {
  it.effect("a delayed answer is not read before its duration and is read exactly at it", () =>
    Effect.gen(function* () {
      const double = scriptedPort(attributeResolverPort, () =>
        PortReply.after(Duration.millis(20), PortReply.answer(5)),
      );
      const reading = yield* Effect.forkChild(
        evaluate(needsLookup).pipe(Effect.provide(testLayer(alice, { AttributeResolver: double.layer }))),
        { startImmediately: true },
      );
      yield* TestClock.adjust("19 millis");
      assert.isUndefined(reading.pollUnsafe());
      yield* TestClock.adjust("1 millis");
      assert.isTrue(isAllowed(yield* Fiber.join(reading)));
    }));

  it.effect("a delayed failure is the port's own typed error at its duration, a failed decision and not a denial", () =>
    Effect.gen(function* () {
      const double = scriptedPort(attributeResolverPort, () =>
        PortReply.after(Duration.millis(5), PortReply.fail("down")),
      );
      const reading = yield* Effect.forkChild(
        Effect.result(
          evaluate(needsLookup).pipe(Effect.provide(testLayer(alice, { AttributeResolver: double.layer }))),
        ),
        { startImmediately: true },
      );
      yield* TestClock.adjust("4 millis");
      assert.isUndefined(reading.pollUnsafe());
      yield* TestClock.adjust("1 millis");
      const result = yield* Fiber.join(reading);
      assert.isTrue(Result.isFailure(result));
      if (Result.isSuccess(result)) return;
      assert.strictEqual(result.failure._tag, "AttributeResolveError");
    }));

  it.effect("a delayed die is a defect at its duration", () =>
    Effect.gen(function* () {
      const double = scriptedPort(attributeResolverPort, () =>
        PortReply.after(Duration.millis(5), PortReply.die("boom")),
      );
      const reading = yield* Effect.forkChild(
        Effect.exit(AttributeResolver.resolve(alice.id, "clearance").pipe(Effect.provide(double.layer))),
        { startImmediately: true },
      );
      yield* TestClock.adjust("4 millis");
      assert.isUndefined(reading.pollUnsafe());
      yield* TestClock.adjust("1 millis");
      const exit = yield* Fiber.join(reading);
      assert.isTrue(Exit.hasDies(exit));
    }));
});
