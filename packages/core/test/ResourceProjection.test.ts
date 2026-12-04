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
import * as M from "../src/Matcher.ts";
import { obligation } from "../src/Obligation.ts";
import { permission } from "../src/Permission.ts";
import * as P from "../src/Policy.ts";
import type { Resource } from "../src/Resource.ts";
import { ResourceProjection, projectResource, resourceKeyProjection } from "../src/ResourceProjection.ts";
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

const paths = (...keys: ReadonlyArray<string>) => ResourceProjection.Paths({ keys });
const none = ResourceProjection.None();
const whole = ResourceProjection.Whole();

describe("resourceKeyProjection, one case per leaf", () => {
  it("reads nothing of the resource for a permission, a role and an action", () => {
    assert.deepStrictEqual(resourceKeyProjection(P.hasPermission(permission("doc", "read"))), none);
    assert.deepStrictEqual(resourceKeyProjection(P.hasRole("member")), none);
    assert.deepStrictEqual(resourceKeyProjection(P.hasAction("read")), none);
  });

  it("reads the attribute a resource attribute names, and nothing else without a resource reference", () => {
    assert.deepStrictEqual(
      resourceKeyProjection(P.hasResourceAttribute("status", M.eq(M.literal("open")))),
      paths("status"),
    );
  });

  it("adds the keys a resource reference names to the attribute's own", () => {
    assert.deepStrictEqual(
      resourceKeyProjection(P.hasResourceAttribute("status", M.eq(M.resource("phase")))),
      paths("phase", "status"),
    );
  });

  it("reads a subject attribute's resource references, and none when it has none", () => {
    assert.deepStrictEqual(
      resourceKeyProjection(P.hasAttribute("ownerId", M.eq(M.resource("ownerId")))),
      paths("ownerId"),
    );
    assert.deepStrictEqual(resourceKeyProjection(P.hasAttribute("dept", M.eq(M.literal("eng")))), none);
    assert.deepStrictEqual(resourceKeyProjection(P.hasAttribute("dept", M.eq(M.subjectId()))), none);
  });

  it("projects a nested path to its whole top-level key", () => {
    assert.deepStrictEqual(
      resourceKeyProjection(P.hasAttribute("id", M.eq(M.resource("owner.id")))),
      paths("owner"),
    );
    assert.deepStrictEqual(
      resourceKeyProjection(P.hasAttribute("id", M.someMatch(M.fieldMatch("f", M.eq(M.resource("a.b.c")))))),
      paths("a"),
    );
  });

  it("projects the whole resource for the empty path, which reads the whole resource", () => {
    assert.deepStrictEqual(resourceKeyProjection(P.hasAttribute("x", M.eq(M.resource("")))), whole);
    assert.deepStrictEqual(
      resourceKeyProjection(P.hasResourceAttribute("x", M.size(M.eq(M.resource(""))))),
      whole,
    );
  });

  it("adds the id for every leaf that asks a port about one resource", () => {
    assert.deepStrictEqual(resourceKeyProjection(P.hasRelationship("owner")), paths("id"));
    assert.deepStrictEqual(resourceKeyProjection(P.hasActed("approved")), paths("id"));
    assert.deepStrictEqual(resourceKeyProjection(P.hasNotActed("approved")), paths("id"));
    assert.deepStrictEqual(resourceKeyProjection(P.hasSignature("approved")), paths("id"));
  });

  it("adds the id whatever the scope, which keeps more than the minimum", () => {
    assert.deepStrictEqual(
      resourceKeyProjection(P.hasActed("approved", { scope: "Any" })),
      paths("id"),
    );
  });

  it("projects the whole resource for a custom predicate, which may read anything", () => {
    assert.deepStrictEqual(resourceKeyProjection(P.hasCustom("isAuthor")), whole);
  });
});

describe("resourceKeyProjection, composites", () => {
  const a = P.hasResourceAttribute("a", M.exists());
  const b = P.hasResourceAttribute("b", M.exists());

  it("unions its children's keys, once each and in code-unit order", () => {
    assert.deepStrictEqual(resourceKeyProjection(P.allOf([b, a, a])), paths("a", "b"));
    assert.deepStrictEqual(resourceKeyProjection(P.anyOf([b, P.hasRelationship("r")])), paths("b", "id"));
    assert.deepStrictEqual(
      resourceKeyProjection(P.allOf([P.hasResourceAttribute("Z", M.exists()), P.hasResourceAttribute("a", M.exists())])),
      paths("Z", "a"),
    );
  });

  it("treats a child that reads nothing as the identity", () => {
    assert.deepStrictEqual(resourceKeyProjection(P.allOf([P.hasRole("member"), a])), paths("a"));
    assert.deepStrictEqual(resourceKeyProjection(P.allOf([])), none);
    assert.deepStrictEqual(resourceKeyProjection(P.allOf([P.hasRole("member")])), none);
  });

  it("lets a whole sibling absorb the others in allOf, anyOf and rules", () => {
    const custom = P.hasCustom("anything");
    assert.deepStrictEqual(resourceKeyProjection(P.allOf([a, custom, b])), whole);
    assert.deepStrictEqual(resourceKeyProjection(P.anyOf([custom, a])), whole);
    assert.deepStrictEqual(resourceKeyProjection(P.rules([P.permitWhen(a), P.denyWhen(custom)])), whole);
  });

  it("reads every row of a rule table, permit and deny alike", () => {
    assert.deepStrictEqual(resourceKeyProjection(P.rules([P.denyWhen(b), P.permitWhen(a)])), paths("a", "b"));
    assert.deepStrictEqual(resourceKeyProjection(P.rules([])), none);
  });

  it("passes the projection of its one child through a not, an obliged and a labeled", () => {
    assert.deepStrictEqual(resourceKeyProjection(P.not(a)), paths("a"));
    assert.deepStrictEqual(resourceKeyProjection(P.obliged(obligation("audit.log"), a)), paths("a"));
    assert.deepStrictEqual(resourceKeyProjection(P.labeled("l", a)), paths("a"));
    assert.deepStrictEqual(resourceKeyProjection(P.labeled("l", P.not(P.hasCustom("c")))), whole);
  });
});

describe("projectResource", () => {
  const resource: Resource = { id: "r1", a: 1, b: { c: 2 } };

  it("is undefined for None, whatever the resource", () => {
    assert.isUndefined(projectResource(none, resource));
    assert.isUndefined(projectResource(none, undefined));
  });

  it("is the resource itself for Whole, and undefined for no resource", () => {
    assert.strictEqual(projectResource(whole, resource), resource);
    assert.isUndefined(projectResource(whole, undefined));
  });

  it("keeps only the keys it names that the resource owns", () => {
    assert.deepStrictEqual(projectResource(paths("a", "b", "missing"), resource), { a: 1, b: { c: 2 } });
  });

  it("is an empty object, not undefined, for a present resource that holds none of its keys", () => {
    assert.deepStrictEqual(projectResource(paths("a"), { b: 1 }), {});
    assert.deepStrictEqual(projectResource(paths("a"), {}), {});
  });

  it("is undefined for no resource, because an absent resource is a different input", () => {
    assert.isUndefined(projectResource(paths("a"), undefined));
  });

  it("keeps a key whose own value is undefined, and never reads the prototype chain", () => {
    const cut = projectResource(paths("a", "toString"), { a: undefined });
    assert.isDefined(cut);
    assert.deepStrictEqual(Object.keys(cut ?? {}), ["a"]);
  });
});
