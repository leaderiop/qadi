/**
 * What of a resource a policy reads, and that cutting a resource to it never changes a decision.
 *
 * A decision query is keyed and a resource sent by `resourceKeyProjection`, so a projection
 * that dropped a key a policy reads would serve one resource's answer for another. The
 * property is the proof: over every policy the arbitraries draw and every resource a world
 * describes, evaluating with `projectResource(resourceKeyProjection(policy), resource)` is
 * the same `Exit` as evaluating with the whole resource.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import * as FastCheck from "fast-check";
import { evaluate } from "../src/Evaluate.ts";
import type * as P from "../src/Policy.ts";
import type { Resource } from "../src/Resource.ts";
import { projectResource, resourceKeyProjection } from "../src/ResourceProjection.ts";
import { answerWorldArbitrary, answerWorldLayer, answerWorldResource, policyArbitrary } from "./helpers.ts";
import type { AnswerWorld } from "./helpers.ts";

/** One evaluation's exit, a failure reduced to its tag and fields so two failures compare by value. */
const exitOf = (policy: P.Policy, world: AnswerWorld, resource: Resource | undefined) =>
  evaluate(policy, { ...(resource === undefined ? {} : { resource }), action: "read" }).pipe(
    Effect.provide(answerWorldLayer(world)),
    Effect.result,
    Effect.map((result) =>
      Result.isFailure(result)
        ? { failed: result.failure._tag, fields: { ...result.failure } }
        : { decided: result.success },
    ),
  );

describe("resourceKeyProjection leaves every decision unchanged", () => {
  const sameDecisions = (draws: "shapes" | "answers", seed: number) =>
    it.effect(`the projected resource decides as the whole one (${draws} leaves)`, () =>
      Effect.gen(function* () {
        const run = Effect.runPromiseWith(yield* Effect.context<never>());
        const seen = { paths: 0, whole: 0, none: 0, runs: 0 };
        yield* Effect.promise(() =>
          FastCheck.assert(
            FastCheck.asyncProperty(policyArbitrary({ draws }), answerWorldArbitrary, async (policy, world) => {
              const resource = answerWorldResource(world);
              const projection = resourceKeyProjection(policy);
              seen.runs += 1;
              if (projection._tag === "Paths") seen.paths += 1;
              if (projection._tag === "Whole") seen.whole += 1;
              if (projection._tag === "None") seen.none += 1;
              const full = await run(exitOf(policy, world, resource));
              const cut = await run(exitOf(policy, world, projectResource(projection, resource)));
              assert.deepStrictEqual(cut, full, `${JSON.stringify(policy)} in ${JSON.stringify(world)}`);
            }),
            { seed, numRuns: 400 },
          ),
        );
        assert.strictEqual(seen.runs, 400);
        assert.isAbove(seen.paths, 20, "some samples project to named keys");
        assert.isAbove(seen.whole, 0, "some samples project to the whole resource");
        assert.isAbove(seen.none, 0, "some samples project to nothing");
      }),
    );

  sameDecisions("shapes", 11601);
  sameDecisions("answers", 11602);
});
