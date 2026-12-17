/**
 * Evaluate all branches (BEH-QD-974, BEH-QD-975, DVEXP-01, ADR-QD-246): each never-asked part of a real denial is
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
  AttributeResolver,
  anyOf,
  childrenOf,
  currentSubjectLayer,
  Decided,
  attributeResolverPort,
  evaluate,
  EvaluationServicesNone,
  eq,
  gte,
  hasAttribute,
  hasRelationship,
  hasRole,
  labeled,
  literal,
  makeSubject,
  PortReply,
  portsLayer,
  scriptedPort,
} from "@qadi/core";
import type { AuthSubject, EvaluationError, Policy } from "@qadi/core";
import { inspectEntry } from "../../src/model/Inspect.ts";
import type { InspectNode } from "../../src/model/Inspect.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { unseededByReplay } from "../../src/model/Replay.ts";
import { live, prepareSource } from "../../src/model/SimulationSource.ts";
import type { TimelineEntry } from "../../src/model/Timeline.ts";
import { subPolicyAt, whyNot } from "../../src/model/WhyNot.ts";
import type { WhyNot } from "../../src/model/WhyNot.ts";
import { evaluateAllBranches, planEvaluateAll } from "../../src/model/WhyNotRun.ts";
import { decisionRecord, obligationRecord } from "../helpers.ts";
import { entryOf } from "../simulationFixtures.ts";

const fixturesSource = prepareSource("Fixtures", { ports: undefined, capture: undefined });

const subject = (dept: string): AuthSubject =>
  makeSubject({ id: "alice", roles: [], permissions: [], attributes: { dept } });

/** A `Live` source whose attribute port is `port`: the only way a test reaches a resolver. */
const liveOver = (port: { readonly layer: Layer.Layer<AttributeResolver> }) =>
  prepareSource("Live", {
    ports: portsLayer({ AttributeResolver: port.layer }),
    capture: undefined,
  });

const holding = (...roles: ReadonlyArray<string>): AuthSubject =>
  makeSubject({ id: "alice", roles, permissions: [], attributes: {} });

/** The input that reproduces the recorded subject: no roles, the given department. */
const inputFor = (dept: string): SimulationInput => ({
  subject: { id: "alice", attributes: { dept } },
});

/** The recorded entry of one real evaluation of `policy` for `who`. */
const recorded = (policy: Policy, who: AuthSubject): Effect.Effect<TimelineEntry, EvaluationError> =>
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

describe("evaluateAllBranches never counts a guess as a denial", () => {
  it.effect("a leaf the run could not establish stays unmeasured, not denied", () =>
    Effect.gen(function* () {
      // No relationship resolver is wired, so the relationship leaf denies as an unknown, not as a no.
      const gated = allOf([hasRole("editor"), hasRelationship("owner")]);
      const entry = yield* recorded(gated, holding());

      const outcome = yield* evaluateAllBranches(
        entry,
        deniedOf(entry),
        { subject: { id: "alice" }, resource: { id: "doc-1" } },
        fixturesSource,
      );

      if (outcome._tag !== "Evaluated") return assert.fail(`expected Evaluated, got ${outcome._tag}`);
      const [branch] = outcome.whyNot.branches;
      assert.strictEqual(branch?.measured, false);
      assert.deepStrictEqual(branch?.denied.map((n) => n.path), ["$.0"]);
      assert.deepStrictEqual(branch?.undetermined.map((n) => n.path), ["$.1"]);
      assert.strictEqual(branch?.evaluatedOnRequest, true);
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

describe("evaluateAllBranches calibrates before it runs anything", () => {
  const gated = allOf([hasRole("a"), hasRole("b"), hasAttribute("clearance", gte(1))]);

  it.effect("a replay that differs from the record is NotCalibrated, and no leaf is run", () =>
    Effect.gen(function* () {
      // The record held role a and was denied at b; the clearance leaf was never asked.
      const entry = yield* recorded(gated, holding("a"));
      const port = scriptedPort(attributeResolverPort, () => PortReply.answer(5));

      // The reviewer's input holds no roles, so the replay denies at a: not the record's trace.
      const outcome = yield* evaluateAllBranches(
        entry,
        deniedOf(entry),
        { subject: { id: "alice" } },
        liveOver(port),
      );

      if (outcome._tag !== "NotCalibrated") return assert.fail(`expected NotCalibrated, got ${outcome._tag}`);
      assert.deepStrictEqual(outcome.refusal, {
        simulated: "Deny",
        recorded: "Deny",
        unseeded: unseededByReplay.map((field) => field.field),
      });
      assert.strictEqual(port.calls.length, 0);
    }));

  it.effect("a replay that decides the other way names both verdicts", () =>
    Effect.gen(function* () {
      const entry = yield* recorded(gated, holding("a"));

      const outcome = yield* evaluateAllBranches(
        entry,
        deniedOf(entry),
        { subject: { id: "alice", roles: ["a", "b"], attributes: { clearance: 5 } } },
        fixturesSource,
      );

      if (outcome._tag !== "NotCalibrated") return assert.fail(`expected NotCalibrated, got ${outcome._tag}`);
      assert.strictEqual(outcome.refusal.simulated, "Allow");
      assert.strictEqual(outcome.refusal.recorded, "Deny");
    }));

  it.effect("a source the host cannot give is Refused before any run", () =>
    Effect.gen(function* () {
      const entry = yield* recorded(gated, holding("a"));

      const outcome = yield* evaluateAllBranches(
        entry,
        deniedOf(entry),
        { subject: { id: "alice", roles: ["a"] } },
        prepareSource("Live", { ports: undefined, capture: undefined }),
      );

      if (outcome._tag !== "Refused") return assert.fail(`expected Refused, got ${outcome._tag}`);
      assert.include(outcome.reason, "did not pass a `ports` layer");
    }));

  it.effect("a row with no decision to read is Refused", () =>
    Effect.gen(function* () {
      const entry = yield* recorded(gated, holding("a"));
      const orphan = entryOf(obligationRecord());

      const outcome = yield* evaluateAllBranches(
        orphan,
        deniedOf(entry),
        { subject: { id: "alice" } },
        fixturesSource,
      );

      assert.strictEqual(outcome._tag, "Refused");
    }));
});

describe("evaluateAllBranches on a run that fails", () => {
  const gated = allOf([
    hasRole("editor"),
    hasAttribute("clearance", gte(1)),
    hasAttribute("level", gte(1)),
  ]);

  it.effect("Failed names the error, stops at the first failure and leaves the reading as it was", () =>
    Effect.gen(function* () {
      const entry = yield* recorded(gated, holding());
      const before = deniedOf(entry);
      const port = scriptedPort(attributeResolverPort, () => PortReply.fail("the store is down"));

      const outcome = yield* evaluateAllBranches(
        entry,
        before,
        { subject: { id: "alice" } },
        liveOver(port),
      );

      if (outcome._tag !== "Failed") return assert.fail(`expected Failed, got ${outcome._tag}`);
      assert.strictEqual(outcome.error, "AttributeResolveError");
      // Two leaves were never asked; the first failed and the second was not run.
      assert.strictEqual(before.branches[0]?.neverAsked.length, 2);
      assert.strictEqual(port.calls.length, 1);
      assert.deepStrictEqual(summarised(before), summarised(deniedOf(entry)));
    }));
});

describe("planEvaluateAll says what a run would do before it does it", () => {
  const gated = allOf([
    hasRole("editor"),
    hasAttribute("clearance", gte(1)),
    hasAttribute("level", gte(1)),
  ]);

  it.effect("counts the calibration replay and one run per distinct never-asked leaf", () =>
    Effect.gen(function* () {
      const reading = deniedOf(yield* recorded(gated, holding()));
      const [branch] = reading.branches;
      if (branch === undefined) return assert.fail("expected a branch");

      assert.strictEqual(planEvaluateAll(reading, undefined).runs, 3);
      // The same leaf listed under two branches is one run.
      assert.strictEqual(planEvaluateAll({ ...reading, branches: [branch, branch] }, undefined).runs, 3);
    }));

  it.effect("a denial with nothing never asked is the calibration replay alone", () =>
    Effect.gen(function* () {
      const reading = deniedOf(yield* recorded(hasRole("admin"), holding()));

      assert.strictEqual(planEvaluateAll(reading, undefined).runs, 1);
    }));

  it.effect("reaches the host's resolvers only through a live source", () =>
    Effect.gen(function* () {
      const reading = deniedOf(yield* recorded(gated, holding()));
      const ports = portsLayer({
        AttributeResolver: scriptedPort(attributeResolverPort, () => PortReply.answer(1)).layer,
      });

      assert.isFalse(planEvaluateAll(reading, undefined).causesIO);
      assert.isFalse(planEvaluateAll(reading, { _tag: "Fixtures" }).causesIO);
      assert.isTrue(planEvaluateAll(reading, live(ports)).causesIO);
    }));
});
