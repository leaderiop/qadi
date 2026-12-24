/**
 * Verified remedies (BEH-QD-975, BEH-QD-976, DVEXP-02, ADR-QD-246): every remedy a reviewer is shown was run on
 * the whole policy, after the replay of that policy reproduced the recorded decision.
 *
 * Every recorded decision comes out of `evaluate`, so calibration compares the simulator with the
 * evaluator and not with a trace its author wrote.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  allOf,
  anyOf,
  AttributeResolver,
  attributeResolverPort,
  currentSubjectLayer,
  Decided,
  denyWhen,
  eq,
  evaluate,
  EvaluationServicesNone,
  gte,
  hasAttribute,
  hasRelationship,
  hasRole,
  literal,
  makeSubject,
  not,
  permitWhen,
  PortReply,
  portsLayer,
  rules,
  scriptedPort,
} from "@qadi/core";
import type { AuthSubject, EvaluationError, Policy } from "@qadi/core";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { live, prepareSource } from "../../src/model/SimulationSource.ts";
import type { TimelineEntry } from "../../src/model/Timeline.ts";
import { whyNot } from "../../src/model/WhyNot.ts";
import type { WhyNot } from "../../src/model/WhyNot.ts";
import { planRemedies, verifyRemedies } from "../../src/model/WhyNotRun.ts";
import type { RemedyReport, VerifiedRemedy } from "../../src/model/WhyNotRun.ts";
import { decisionRecord, obligationRecord } from "../helpers.ts";
import { entryOf } from "../simulationFixtures.ts";

const fixturesSource = prepareSource("Fixtures", { ports: undefined, capture: undefined });

const holding = (...roles: ReadonlyArray<string>): AuthSubject =>
  makeSubject({ id: "alice", roles, permissions: [], attributes: {} });

/** The recorded entry of one real evaluation of `policy` for `who`. */
const recorded = (
  policy: Policy,
  who: AuthSubject,
  resource?: Record<string, unknown>,
): Effect.Effect<TimelineEntry, EvaluationError> =>
  evaluate(policy, resource === undefined ? {} : { resource }).pipe(
    Effect.provide(Layer.mergeAll(currentSubjectLayer(who), EvaluationServicesNone)),
    Effect.map((decision) =>
      entryOf(
        decisionRecord({
          policy,
          ...(resource === undefined ? {} : { resource }),
          outcome: new Decided({ decision }),
        }),
      ),
    ),
  );

/** A `Live` source whose attribute port is `port`: the only way a test reaches a resolver. */
const liveOver = (port: { readonly layer: Layer.Layer<AttributeResolver> }) =>
  prepareSource("Live", { ports: portsLayer({ AttributeResolver: port.layer }), capture: undefined });

/** The remedies of a report that verified, as `[kind, rank, label, result tag]`. */
const listed = (report: RemedyReport) => {
  if (report._tag !== "Verified") throw new Error(`expected Verified, got ${report._tag}`);
  return report.remedies.map((r: VerifiedRemedy) => [r.kind, r.branchRank, r.label, r.result._tag]);
};

const deniedOf = (entry: TimelineEntry): Extract<WhyNot, { readonly _tag: "Denied" }> => {
  const reading = whyNot(entry);
  if (reading._tag !== "Denied") throw new Error(`expected Denied, read ${reading._tag}`);
  return reading;
};

const roleless: SimulationInput = { subject: { id: "alice" } };

describe("verifyRemedies runs a branch's combined fix on the whole policy", () => {
  const policy = anyOf([hasRole("admin"), hasRole("editor")]);

  it.effect("the first remedy is branch 1's fix and it reads VerifiedAllow", () =>
    Effect.gen(function* () {
      const entry = yield* recorded(policy, holding());

      const report = yield* verifyRemedies(entry, deniedOf(entry), roleless, fixturesSource);

      if (report._tag !== "Verified") return assert.fail(`expected Verified, got ${report._tag}`);
      const [first] = report.remedies;
      assert.strictEqual(first?.kind, "combined");
      assert.strictEqual(first?.branchRank, 1);
      assert.strictEqual(first?.label, "with role admin");
      assert.strictEqual(first?.result._tag, "VerifiedAllow");
    }));
});

describe("verifyRemedies reports what each remedy's own run said", () => {
  const policy = allOf([hasRole("editor"), hasAttribute("dept", eq(literal("news")))]);

  it.effect("a remedy that leaves another requirement denied does not suffice, and the whole fix does", () =>
    Effect.gen(function* () {
      const entry = yield* recorded(policy, holding());

      const report = yield* verifyRemedies(entry, deniedOf(entry), roleless, fixturesSource);

      assert.deepStrictEqual(listed(report), [
        ["combined", 1, "with role editor + with subject attribute dept = news", "VerifiedAllow"],
        ["single", undefined, "with role editor", "RestsOnUnsupplied"],
        ["single", undefined, "with subject attribute dept = news", "DoesNotSuffice"],
      ]);
      if (report._tag !== "Verified") return assert.fail("expected Verified");
      assert.deepStrictEqual(
        report.remedies.map((r) => (r.result._tag === "DoesNotSuffice" ? r.result.verdict : undefined)),
        [undefined, undefined, "Deny"],
      );
    }));

  it.effect("a run that meets a failing port could not be verified, never does-not-suffice", () =>
    Effect.gen(function* () {
      const gated = allOf([hasRole("editor"), hasAttribute("clearance", gte(1))]);
      const entry = yield* recorded(gated, holding());
      // The record stopped at the role, so the replay never asks the port; the remedy that grants the role does.
      const port = scriptedPort(attributeResolverPort, () => PortReply.fail("the store is down"));

      const report = yield* verifyRemedies(entry, deniedOf(entry), roleless, liveOver(port));

      // One of each class, in the report's order: a fix that allows, one that leaves the role missing,
      // and one that reaches the failing port. A subject attribute the edit sets is read before the port.
      assert.deepStrictEqual(listed(report), [
        ["combined", 1, "with role editor + with subject attribute clearance = 1", "VerifiedAllow"],
        ["single", undefined, "with subject attribute clearance = 1", "DoesNotSuffice"],
        ["single", undefined, "with role editor", "CouldNotVerify"],
      ]);
      if (report._tag !== "Verified") return assert.fail("expected Verified");
      const failures = report.remedies.flatMap((r) =>
        r.result._tag === "CouldNotVerify" ? [r.result.error] : [],
      );
      assert.deepStrictEqual(failures, ["AttributeResolveError"]);
    }));

  it.effect("verified first, each class combined before single, combined fixes by branch rank", () =>
    Effect.gen(function* () {
      const either = anyOf([hasRole("admin"), allOf([hasRole("editor"), hasAttribute("dept", eq(literal("news")))])]);
      const entry = yield* recorded(either, holding());

      const report = yield* verifyRemedies(entry, deniedOf(entry), roleless, fixturesSource);

      assert.deepStrictEqual(listed(report), [
        ["combined", 1, "with role admin", "VerifiedAllow"],
        ["combined", 2, "with role editor + with subject attribute dept = news", "VerifiedAllow"],
        ["single", undefined, "with role admin", "VerifiedAllow"],
        ["single", undefined, "with role editor", "RestsOnUnsupplied"],
        ["single", undefined, "with subject attribute dept = news", "DoesNotSuffice"],
      ]);
    }));

  it.effect("no remedy at all is Verified with an empty list", () =>
    Effect.gen(function* () {
      // Both requirements are already met by the input, so nothing is built; `not` is never descended.
      const blocked = allOf([hasRole("reader"), not(hasRole("banned"))]);
      const entry = yield* recorded(blocked, holding("reader", "banned"));

      const report = yield* verifyRemedies(
        entry,
        deniedOf(entry),
        { subject: { id: "alice", roles: ["reader", "banned"] } },
        fixturesSource,
      );

      assert.deepStrictEqual(report, { ...report, _tag: "Verified", remedies: [], skipped: [] });
    }));
});

describe("verifyRemedies calibrates first", () => {
  it.effect("an unreproduced recording is NotCalibrated and no remedy is run", () =>
    Effect.gen(function* () {
      const gated = allOf([hasRole("a"), hasRole("b"), hasAttribute("clearance", gte(1))]);
      // The record held role a and was denied at b.
      const entry = yield* recorded(gated, holding("a"));
      const port = scriptedPort(attributeResolverPort, () => PortReply.answer(5));

      // The reviewer's input holds no roles, so the replay denies at a: not the record's trace.
      const report = yield* verifyRemedies(entry, deniedOf(entry), roleless, liveOver(port));

      if (report._tag !== "NotCalibrated") return assert.fail(`expected NotCalibrated, got ${report._tag}`);
      assert.strictEqual(report.refusal.recorded, "Deny");
      // Granting a and b would have reached the clearance port, so no call means no remedy ran.
      assert.strictEqual(port.calls.length, 0);
    }));

  it.effect("a source the host cannot give is Refused", () =>
    Effect.gen(function* () {
      const entry = yield* recorded(hasRole("admin"), holding());

      const report = yield* verifyRemedies(
        entry,
        deniedOf(entry),
        roleless,
        prepareSource("Live", { ports: undefined, capture: undefined }),
      );

      if (report._tag !== "Refused") return assert.fail(`expected Refused, got ${report._tag}`);
      assert.include(report.reason, "did not pass a `ports` layer");
    }));

  it.effect("a row with no decision to read is Refused", () =>
    Effect.gen(function* () {
      const entry = yield* recorded(hasRole("admin"), holding());

      const report = yield* verifyRemedies(
        entryOf(obligationRecord()),
        deniedOf(entry),
        roleless,
        fixturesSource,
      );

      assert.strictEqual(report._tag, "Refused");
    }));
});

describe("verifyRemedies runs every remedy under the session's source (INV-QD-488)", () => {
  it.effect("a combined fix and a single remedy are measured against the live answer, not the fixtures' default", () =>
    Effect.gen(function* () {
      // `not` is never descended, so no remedy edits the attribute: only the source decides it. The live port says
      // the subject is banned; the fixtures, which hold no such attribute, would let the remedy allow.
      const policy = allOf([hasRole("editor"), not(hasAttribute("banned", eq(literal(true))))]);
      const entry = yield* recorded(policy, holding());
      const port = scriptedPort(attributeResolverPort, () => PortReply.answer(true));

      const live = yield* verifyRemedies(entry, deniedOf(entry), roleless, liveOver(port));
      const fixtures = yield* verifyRemedies(entry, deniedOf(entry), roleless, fixturesSource);

      assert.deepStrictEqual(listed(live), [
        ["combined", 1, "with role editor", "RestsOnUnsupplied"],
        ["single", undefined, "with role editor", "RestsOnUnsupplied"],
      ]);
      assert.deepStrictEqual(listed(fixtures), [
        ["combined", 1, "with role editor", "RestsOnUnsupplied"],
        ["single", undefined, "with role editor", "RestsOnUnsupplied"],
      ]);
    }));

  it.effect("the replay that calibrates the run reads the same source: a live answer the record saw calibrates", () =>
    Effect.gen(function* () {
      // The record was denied by the banned attribute; only the live answer reproduces that denial.
      const policy = allOf([not(hasAttribute("banned", eq(literal(true))))]);
      const entry = yield* recorded(policy, makeSubject({ id: "alice", attributes: { banned: true } }));
      const port = scriptedPort(attributeResolverPort, () => PortReply.answer(true));

      const live = yield* verifyRemedies(entry, deniedOf(entry), roleless, liveOver(port));
      const fixtures = yield* verifyRemedies(entry, deniedOf(entry), roleless, fixturesSource);

      assert.strictEqual(live._tag, "Verified");
      assert.strictEqual(fixtures._tag, "NotCalibrated");
    }));

  it.effect("a requirement two branches both skip is listed once, and a different one beside it is kept", () =>
    Effect.gen(function* () {
      // No resource id, so a relationship has no edit: each branch skips `owner`, and the second skips `viewer` too.
      const policy = anyOf([
        allOf([hasRole("a"), hasRelationship("owner")]),
        allOf([hasRole("b"), hasRelationship("owner"), hasRelationship("viewer")]),
      ]);
      const entry = yield* recorded(policy, holding());

      const report = yield* verifyRemedies(entry, deniedOf(entry), roleless, fixturesSource);

      if (report._tag !== "Verified") return assert.fail(`expected Verified, got ${report._tag}`);
      assert.deepStrictEqual(
        report.skipped.map((one) => one.requirement),
        ["relationship owner", "relationship viewer"],
      );
    }));
});

describe("verifyRemedies never reads a blocker as satisfied", () => {
  const blocked = (policy: Policy, who: AuthSubject, input: SimulationInput) =>
    Effect.gen(function* () {
      const resource = { id: "r1" };
      const entry = yield* recorded(policy, who, resource);
      const reading = deniedOf(entry);
      const report = yield* verifyRemedies(entry, reading, { ...input, resource }, fixturesSource);
      return { reading, report };
    });

  it.effect("a deny row that could not be established keeps every permit row's remedy denying", () =>
    Effect.gen(function* () {
      // No relationship resolver is wired, so the deny row is undetermined and the table refuses (ADR-QD-214).
      const table = rules(
        [denyWhen(hasRelationship("blocked")), permitWhen(hasRole("reader")), permitWhen(hasRole("admin"))],
        { combining: "DenyOverrides" },
      );

      const { reading, report } = yield* blocked(table, holding(), roleless);

      assert.deepStrictEqual(
        reading.blockers.map((b) => b._tag),
        ["DenyRowUndetermined"],
      );
      assert.deepStrictEqual(listed(report), [
        ["combined", 1, "with role reader", "DoesNotSuffice"],
        ["combined", 2, "with role admin", "DoesNotSuffice"],
        ["single", undefined, "with role reader", "DoesNotSuffice"],
        ["single", undefined, "with role admin", "DoesNotSuffice"],
      ]);
    }));

  it.effect("a deny row that matched and a negated requirement that held are never satisfied either", () =>
    Effect.gen(function* () {
      const matched = yield* blocked(
        rules([denyWhen(hasRole("banned")), permitWhen(hasRole("admin"))], { combining: "DenyOverrides" }),
        holding("banned"),
        { subject: { id: "alice", roles: ["banned"] } },
      );
      const negated = yield* blocked(
        allOf([hasRole("reader"), not(hasRole("banned"))]),
        holding("reader", "banned"),
        { subject: { id: "alice", roles: ["reader", "banned"] } },
      );

      assert.deepStrictEqual(matched.reading.blockers.map((b) => b._tag), ["DenyRowMatched"]);
      assert.deepStrictEqual(negated.reading.blockers.map((b) => b._tag), ["NegatedHeld"]);
      assert.deepStrictEqual(listed(matched.report).map((r) => r[3]), ["DoesNotSuffice", "DoesNotSuffice"]);
      assert.deepStrictEqual(listed(negated.report), []);
    }));
});

describe("planRemedies says what a verification would do before it does it", () => {
  const policy = allOf([hasRole("editor"), hasAttribute("dept", eq(literal("news")))]);

  it.effect("counts the calibration replay, each combined fix and the sweep's baseline and edits", () =>
    Effect.gen(function* () {
      const entry = yield* recorded(policy, holding());
      const reading = deniedOf(entry);

      const plan = planRemedies(entry, reading, roleless, undefined);
      const report = yield* verifyRemedies(entry, reading, roleless, fixturesSource);

      // Every listed remedy is one run; the replay and the sweep's baseline are the other two.
      assert.strictEqual(plan.runs, listed(report).length + 2);
      assert.strictEqual(plan.runs, 5);
    }));

  it.effect("a policy no edit remedies is the replay and the baseline alone", () =>
    Effect.gen(function* () {
      const blocked = allOf([hasRole("reader"), not(hasRole("banned"))]);
      const entry = yield* recorded(blocked, holding("reader", "banned"));

      const plan = planRemedies(
        entry,
        deniedOf(entry),
        { subject: { id: "alice", roles: ["reader", "banned"] } },
        undefined,
      );

      assert.strictEqual(plan.runs, 2);
    }));

  it.effect("reaches the host's resolvers only through a live source", () =>
    Effect.gen(function* () {
      const entry = yield* recorded(policy, holding());
      const reading = deniedOf(entry);
      const ports = portsLayer({
        AttributeResolver: scriptedPort(attributeResolverPort, () => PortReply.answer(1)).layer,
      });

      assert.isFalse(planRemedies(entry, reading, roleless, undefined).causesIO);
      assert.isFalse(planRemedies(entry, reading, roleless, { _tag: "Fixtures" }).causesIO);
      assert.isTrue(planRemedies(entry, reading, roleless, live(ports)).causesIO);
    }));

  it.effect("a row with no decision is no run", () =>
    Effect.gen(function* () {
      const entry = yield* recorded(policy, holding());

      assert.strictEqual(planRemedies(entryOf(obligationRecord()), deniedOf(entry), roleless, undefined).runs, 0);
    }));
});
