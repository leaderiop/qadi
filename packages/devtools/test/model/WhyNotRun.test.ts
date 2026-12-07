/**
 * Evaluate all branches (BEH-QD-972, DVEXP-01, ADR-QD-246): each never-asked part of a real denial is
 * run through `simulate`, after the whole policy's replay is shown to reproduce the recorded decision.
 *
 * Every recorded decision comes out of `evaluate`, so calibration compares the simulator with the
 * evaluator and not with a trace its author wrote.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Layer from "effect/Layer";
import {
  allOf,
  anyOf,
  childrenOf,
  currentSubjectLayer,
  Decided,
  evaluate,
  EvaluationServicesNone,
  eq,
  hasAttribute,
  hasRole,
  labeled,
  literal,
  makeSubject,
} from "@qadi/core";
import type { AuthSubject, Policy } from "@qadi/core";
import { inspectEntry } from "../../src/model/Inspect.ts";
import type { InspectNode } from "../../src/model/Inspect.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { prepareSource } from "../../src/model/SimulationSource.ts";
import type { TimelineEntry } from "../../src/model/Timeline.ts";
import { subPolicyAt, whyNot } from "../../src/model/WhyNot.ts";
import type { WhyNot } from "../../src/model/WhyNot.ts";
import { evaluateAllBranches } from "../../src/model/WhyNotRun.ts";
import { decisionRecord } from "../helpers.ts";
import { entryOf } from "../simulationFixtures.ts";

const fixturesSource = prepareSource("Fixtures", { ports: undefined, capture: undefined });

const subject = (dept: string): AuthSubject =>
  makeSubject({ id: "alice", roles: [], permissions: [], attributes: { dept } });

/** The input that reproduces the recorded subject: no roles, the given department. */
const inputFor = (dept: string): SimulationInput => ({
  subject: { id: "alice", attributes: { dept } },
});

/** The recorded entry of one real evaluation of `policy` for `who`. */
const recorded = (policy: Policy, who: AuthSubject): Effect.Effect<TimelineEntry> =>
  evaluate(policy, {}).pipe(
    Effect.provide(Layer.mergeAll(currentSubjectLayer(who), EvaluationServicesNone)),
    Effect.map((decision) =>
      entryOf(decisionRecord({ policy, outcome: new Decided({ decision }) })),
    ),
  );

type DeniedReading = Extract<WhyNot, { readonly _tag: "Denied" }>;

const deniedOf = (entry: TimelineEntry): DeniedReading => {
  const reading = whyNot(entry);
  if (reading._tag !== "Denied") throw new Error(`expected Denied, read ${reading._tag}`);
  return reading;
};

const rootOf = (entry: TimelineEntry): InspectNode => {
  const root = inspectEntry(entry);
  if (root === undefined) throw new Error("expected a tree");
  return root;
};

const summarised = (reading: DeniedReading) =>
  reading.branches.map((b) => ({
    rank: b.rank,
    path: b.path,
    measured: b.measured,
    denied: b.denied.map((n) => n.path),
    neverAsked: b.neverAsked.map((n) => n.path),
    evaluatedOnRequest: b.evaluatedOnRequest,
  }));

/** A policy is a structural value: a mismatch reads as one line, not a dump of both trees. */
const isSame = (actual: Policy | undefined, expected: Policy | undefined): void => {
  assert.isTrue(Equal.equals(actual, expected));
};

const policy = anyOf([
  hasRole("admin"),
  allOf([hasRole("editor"), hasAttribute("dept", eq(literal("news")))]),
]);

describe("evaluateAllBranches measures an unmeasured branch through simulate", () => {
  it.effect("a never-asked leaf that allows leaves the branch one requirement away", () =>
    Effect.gen(function* () {
      const entry = yield* recorded(policy, subject("news"));
      const before = deniedOf(entry);
      assert.deepStrictEqual(
        before.branches.map((b) => b.measured),
        [true, false],
      );

      const outcome = yield* evaluateAllBranches(entry, before, inputFor("news"), fixturesSource);

      if (outcome._tag !== "Evaluated") return assert.fail(`expected Evaluated, got ${outcome._tag}`);
      assert.deepStrictEqual(summarised(outcome.whyNot), [
        { rank: 1, path: "$.0", measured: true, denied: ["$.0"], neverAsked: [], evaluatedOnRequest: false },
        { rank: 2, path: "$.1", measured: true, denied: ["$.1.0"], neverAsked: [], evaluatedOnRequest: true },
      ]);
    }));

  it.effect("a never-asked leaf that denies leaves the branch two requirements away", () =>
    Effect.gen(function* () {
      const entry = yield* recorded(policy, subject("sports"));
      const outcome = yield* evaluateAllBranches(
        entry,
        deniedOf(entry),
        inputFor("sports"),
        fixturesSource,
      );

      if (outcome._tag !== "Evaluated") return assert.fail(`expected Evaluated, got ${outcome._tag}`);
      assert.deepStrictEqual(summarised(outcome.whyNot), [
        { rank: 1, path: "$.0", measured: true, denied: ["$.0"], neverAsked: [], evaluatedOnRequest: false },
        {
          rank: 2,
          path: "$.1",
          measured: true,
          denied: ["$.1.0", "$.1.1"],
          neverAsked: [],
          evaluatedOnRequest: true,
        },
      ]);
    }));
});

describe("subPolicyAt addresses the part of a policy a path names", () => {
  const named = labeled("editors", allOf([hasRole("editor"), hasAttribute("dept", eq(literal("news")))]));
  const nested = anyOf([hasRole("admin"), named]);

  it.effect("finds the root, a leaf and a leaf under a labelled branch", () =>
    Effect.gen(function* () {
      const entry = yield* recorded(nested, subject("news"));
      const root = rootOf(entry);
      const find = (path: string): InspectNode => {
        const stack = [root];
        for (let next = stack.pop(); next !== undefined; next = stack.pop()) {
          if (next.path === path) return next;
          stack.push(...next.children);
        }
        throw new Error(`no node at ${path}`);
      };
      const [admin, second] = childrenOf(nested);
      isSame(subPolicyAt(nested, root, root), nested);
      isSame(subPolicyAt(nested, root, find("$.0")), admin);
      isSame(subPolicyAt(nested, root, find("$.1")), second);
      const inner = childrenOf(second ?? nested)[0];
      isSame(subPolicyAt(nested, root, find("$.1.0")), inner);
    }));

  it.effect("answers undefined for a node the policy does not have", () =>
    Effect.gen(function* () {
      const entry = yield* recorded(nested, subject("news"));
      const stranger = rootOf(yield* recorded(policy, subject("news")));
      const missing = stranger.children[1]?.children[1];
      if (missing === undefined) return assert.fail("expected a deeper node");
      assert.isUndefined(subPolicyAt(hasRole("admin"), rootOf(entry), missing));
    }));
});
