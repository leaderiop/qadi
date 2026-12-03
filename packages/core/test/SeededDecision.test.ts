import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as FastCheck from "fast-check";
import { Allow, Deny, isAllowed } from "../src/Decision.ts";
import type { AllowingTrace, DenyingTrace } from "../src/Decision.ts";
import { encodeDecision } from "../src/DecisionWire.ts";
import { evaluate } from "../src/Evaluate.ts";
import { makeSubjectId } from "../src/Identity.ts";
import {
  ALLOW_WITHHELD,
  DENY_WITHHELD,
  SeededAllow,
  SeededDeny,
  permits,
  seedEntryAgrees,
  seedEntryOf,
  seededDecisionOf,
} from "../src/SeededDecision.ts";
import { answerWorldArbitrary, answerWorldLayer, answerWorldResource, policyArbitrary } from "./helpers.ts";

const subjectId = makeSubjectId("u1");

const allowingTrace = (visibleFields: ReadonlyArray<string> | undefined): AllowingTrace => ({
  policyTag: "HasRole",
  allowed: true,
  children: [],
  visibleFields,
  obligations: [],
});

const denyingTrace: DenyingTrace = {
  policyTag: "HasRole",
  allowed: false,
  reason: "no",
  children: [],
  obligations: [],
};

const allow = (visibleFields: ReadonlyArray<string> | undefined) =>
  new Allow({ evaluationId: "e1", subjectId, durationMillis: 4, trace: allowingTrace(visibleFields) });

const deny = new Deny({ evaluationId: "e2", subjectId, durationMillis: 1, trace: denyingTrace });

describe("seedEntryOf and seededDecisionOf", () => {
  it.effect("an entry keeps the wire's key order minus the withheld keys, then disclosure, and agrees with its policy", () =>
    Effect.gen(function* () {
      const seen = { allowed: 0, denied: 0 };
      yield* Effect.promise(() =>
        FastCheck.assert(
          FastCheck.asyncProperty(
            policyArbitrary(),
            answerWorldArbitrary,
            FastCheck.boolean(),
            (policy, world, includeTrace) =>
              Effect.runPromise(
                Effect.gen(function* () {
                  const decision = yield* evaluate(policy, {
                    resource: answerWorldResource(world),
                    action: "read",
                  }).pipe(Effect.provide(answerWorldLayer(world)));
                  const wire = encodeDecision(decision);
                  const entry = seedEntryOf(wire, includeTrace);
                  const withheld: ReadonlyArray<string> =
                    wire._tag === "Allow" ? ALLOW_WITHHELD : DENY_WITHHELD;
                  assert.deepStrictEqual(Object.keys(entry), [
                    ...Object.keys(wire).filter((key) => !withheld.includes(key)),
                    "disclosure",
                  ]);
                  assert.isTrue(seedEntryAgrees(entry, policy._tag));
                  assert.isTrue(seedEntryAgrees(entry));
                  assert.strictEqual(permits(seededDecisionOf(entry, decision.subjectId)), isAllowed(decision));
                  if (isAllowed(decision)) seen.allowed += 1;
                  else seen.denied += 1;
                }),
              ),
          ),
          { numRuns: 200 },
        ),
      );
      assert.isAbove(seen.allowed, 0, "the property drew an allow");
      assert.isAbove(seen.denied, 0, "the property drew a denial");
    }));
});

describe("an empty allow and a withheld entry", () => {
  it("seeds to empty obligations and no visibleFields key at all", () => {
    const seed = seededDecisionOf(seedEntryOf(encodeDecision(allow(undefined)), false), subjectId);
    assert.instanceOf(seed, SeededAllow);
    if (!(seed instanceof SeededAllow)) return;
    assert.deepStrictEqual(seed.obligations, []);
    assert.isFalse(Object.hasOwn(seed, "visibleFields"));
  });

  it("agrees as a disclosed denial with no obligations, and as a withheld entry with or without a tag", () => {
    assert.isTrue(seedEntryAgrees(seedEntryOf(encodeDecision(deny), true), "HasRole"));
    const withheld = seedEntryOf(encodeDecision(deny), false);
    assert.isTrue(seedEntryAgrees(withheld));
    assert.isTrue(seedEntryAgrees(withheld, "HasPermission"));
  });
});

describe("two seeds from one entry", () => {
  it("are equal to each other and never to the decision they came from", () => {
    const decision = allow(["a"]);
    const entry = seedEntryOf(encodeDecision(decision), true);
    const first = seededDecisionOf(entry, subjectId);
    const second = seededDecisionOf(entry, subjectId);
    assert.isTrue(Equal.equals(first, second));
    assert.isFalse(Equal.equals(first, decision));
    assert.instanceOf(seededDecisionOf(seedEntryOf(encodeDecision(deny), false), subjectId), SeededDeny);
  });
});

describe("seedEntryAgrees", () => {
  it("refuses a disclosed trace of another policy only when a tag is given", () => {
    const entry = seedEntryOf(encodeDecision(allow(undefined)), true);
    assert.isTrue(seedEntryAgrees(entry, "HasRole"));
    assert.isFalse(seedEntryAgrees(entry, "HasPermission"));
    assert.isTrue(seedEntryAgrees(entry));
  });

  it("refuses an entry its own trace contradicts, with or without a tag", () => {
    const entry = seedEntryOf(encodeDecision(allow(undefined)), true);
    const forged = { ...entry, visibleFields: ["secret"] };
    assert.isFalse(seedEntryAgrees(forged, "HasRole"));
    assert.isFalse(seedEntryAgrees(forged));
  });
});
