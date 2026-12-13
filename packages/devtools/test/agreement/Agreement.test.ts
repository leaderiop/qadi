/**
 * Every verdict-producing devtools feature agrees with `@qadi/core`'s `evaluate` (DVMOD-08).
 *
 * Each runner in `runners.ts` asks its feature every corpus question and this file compares what
 * the feature said with `evaluate`'s verdict for the question the row answers, through the sealed
 * `evaluationEnvironment`. A verdict is compared on its decision tag, its failure tag and its
 * obligations in `evaluate`'s order, and control rows prove the comparison can fail. A runner
 * that yields no comparison fails, and each feature's count is pinned, so a runner that quietly
 * stops asking cannot agree vacuously.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Exit from "effect/Exit";
import * as HashMap from "effect/HashMap";
import { PortFault } from "../../src/model/PortFaults.ts";
import { simulate } from "../../src/model/Simulation.ts";
import type { AgreementFeature } from "./AgreementFeature.ts";
import { BLOCKER_QUESTIONS, CORPUS, DENIED, FAILED, LEAF_QUESTIONS, OWES, OWES_TWICE, UNKEYABLE } from "./corpus.ts";
import { reference, runners, sandboxed, snapshotOf, verdictOf } from "./runners.ts";
import type { Runner, Verdict } from "./runners.ts";
import type { Question } from "./corpus.ts";

/** A runner and how many comparisons it makes over `CORPUS`, a `Record` so a feature has both. */
const AGREEMENT: Record<AgreementFeature, { readonly runner: Runner; readonly comparisons: number }> = {
  simulation: { runner: runners.simulation, comparisons: 20 },
  whatIf: { runner: runners.whatIf, comparisons: 59 },
  replay: { runner: runners.replay, comparisons: 19 },
  remedies: { runner: runners.remedies, comparisons: 7 },
  whyNot: { runner: runners.whyNot, comparisons: 15 },
  pins: { runner: runners.pins, comparisons: 18 },
  exportTest: { runner: runners.exportTest, comparisons: 17 },
  policyDiff: { runner: runners.policyDiff, comparisons: 34 },
  impactReplay: { runner: runners.impactReplay, comparisons: 22 },
  matrix: { runner: runners.matrix, comparisons: 20 },
  whoCan: { runner: runners.whoCan, comparisons: 20 },
  faults: { runner: runners.faults, comparisons: 79 },
  sandbox: { runner: runners.sandbox, comparisons: 59 },
  mcp: { runner: runners.mcp, comparisons: 18 },
};

/** Each row of `runner` over `questions` (`CORPUS` unless given), in order, that disagrees with `evaluate`, and how many rows there were. */
const compare = (runner: Runner, questions: ReadonlyArray<Question> = CORPUS) =>
  Effect.gen(function* () {
    const mismatches: Array<string> = [];
    let compared = 0;
    for (const question of questions) {
      for (const row of yield* runner(question)) {
        compared += 1;
        if (!Equal.equals(row.verdict, yield* reference(row.question))) {
          mismatches.push(`${question.name} | ${row.name}`);
        }
      }
    }
    return { compared, mismatches };
  });

/** The one check every feature passes: nothing disagrees, and something was compared. */
const agrees = (feature: string, runner: Runner, comparisons: number) =>
  Effect.gen(function* () {
    const { compared, mismatches } = yield* compare(runner);
    assert.deepStrictEqual(mismatches, [], `${feature}\n${mismatches.join("\n")}`);
    assert.isAbove(compared, 0, `${feature} compared nothing`);
    assert.strictEqual(compared, comparisons, `${feature}'s comparisons`);
  });

describe("DVMOD-08 a devtools verdict is evaluate's verdict", () => {
  for (const [feature, { runner, comparisons }] of Object.entries(AGREEMENT)) {
    it.effect(`DVMOD-08 ${feature} agrees with evaluate on every corpus question`, () =>
      agrees(feature, runner, comparisons),
    );
  }
});

describe("DVEXP-01 the whyNot member reads every kind of blocker", () => {
  it.effect("a deny row that matched or could not be established, and a negation that held, agree with evaluate", () =>
    Effect.gen(function* () {
      const questions = [...CORPUS, ...BLOCKER_QUESTIONS];
      const rows = yield* Effect.forEach(questions, runners.whyNot);
      const names = rows.flat().map((row) => row.name);
      const { compared, mismatches } = yield* compare(runners.whyNot, BLOCKER_QUESTIONS);

      assert.deepStrictEqual(mismatches, []);
      assert.isAbove(compared, 0);
      for (const tag of ["DenyRowMatched", "NegatedHeld", "DenyRowUndetermined"]) {
        assert.isTrue(
          names.some((name) => name.startsWith(`${tag} `)),
          `no row for the ${tag} blocker`,
        );
      }
    }),
  );
});

describe("INV-QD-495 the impactReplay member compares both kinds of answer", () => {
  it.effect("a Same and a Changed answer are both compared, so soundness is not read off one kind", () =>
    Effect.gen(function* () {
      const names = (yield* Effect.forEach(CORPUS, runners.impactReplay)).flat().map((row) => row.name);
      assert.isTrue(names.some((name) => name.endsWith(" Same")));
      assert.isTrue(names.some((name) => name.endsWith(" Changed")));
    }),
  );
});

describe("DVEXR-02 the whoCan member sorts a row into the list its verdict names", () => {
  it.effect("a failing port and an unkeyable subject are failed rows, a denial is denied and an allow is allowed", () =>
    Effect.gen(function* () {
      const rowOf = (question: Question) =>
        runners.whoCan(question).pipe(Effect.map((rows) => rows.map((row) => row.name)));

      assert.deepStrictEqual(yield* rowOf(FAILED), ["Failed"]);
      assert.deepStrictEqual(yield* rowOf(UNKEYABLE), ["Failed"]);
      assert.deepStrictEqual(yield* rowOf(DENIED), ["Denied"]);
      const names = (yield* Effect.forEach(CORPUS, rowOf)).flat();
      assert.isTrue(names.includes("Allowed"));
      assert.isFalse(names.includes("NotCaptured"));
    }),
  );
});

describe("DVMOD-08 the corpus", () => {
  it("holds a question for every leaf kind, under its own tag", () => {
    for (const [tag, question] of Object.entries(LEAF_QUESTIONS)) {
      assert.strictEqual(question.policy._tag, tag);
    }
  });

  it("names every question once, so a failure names one", () => {
    const names = CORPUS.map((question) => question.name);
    assert.strictEqual(new Set(names).size, names.length);
  });

  it.effect("holds an allow, a deny, a duty and two kinds of failure, so agreement is not one verdict", () =>
    Effect.gen(function* () {
      const verdicts = yield* Effect.forEach(CORPUS, reference);
      assert.isTrue(verdicts.some((v) => v.decision === "Allow"));
      assert.isTrue(verdicts.some((v) => v.decision === "Deny"));
      assert.isTrue(verdicts.some((v) => v.obligations.length > 0));
      const failures = new Set(verdicts.flatMap((v) => (v.failure === undefined ? [] : [v.failure])));
      assert.deepStrictEqual([...failures].sort(), ["AttributeResolveError", "DecisionHistoryUnavailable"]);
    }),
  );

  it.effect("states an unkeyable subject and a failing port as failures, not denials", () =>
    Effect.gen(function* () {
      assert.strictEqual((yield* reference(UNKEYABLE)).failure, "DecisionHistoryUnavailable");
      assert.strictEqual((yield* reference(FAILED)).failure, "AttributeResolveError");
    }),
  );
});

describe("DVMOD-08 a verdict is compared on all three parts", () => {
  it.effect("an Allow with obligations never equals an Allow without", () =>
    Effect.gen(function* () {
      const owing = yield* reference(OWES.with);
      const free = yield* reference(OWES.without);
      assert.strictEqual(owing.decision, "Allow");
      assert.strictEqual(free.decision, "Allow");
      assert.deepStrictEqual(owing.obligations.map((o) => o.id), ["audit"]);
      assert.isFalse(Equal.equals(owing, free));
    }),
  );

  it.effect("a Deny never equals a failure", () =>
    Effect.gen(function* () {
      const denied = yield* reference(DENIED);
      const failed = yield* reference(FAILED);
      assert.strictEqual(denied.decision, "Deny");
      assert.strictEqual(failed.decision, undefined);
      assert.isFalse(Equal.equals(denied, failed));
    }),
  );

  it.effect("obligations are compared in the order evaluate produces them", () =>
    Effect.gen(function* () {
      const both = yield* reference(OWES_TWICE);
      assert.deepStrictEqual(both.obligations.map((o) => o.id), ["audit", "notify"]);
      const reversed: Verdict = { ...both, obligations: [...both.obligations].reverse() };
      assert.isFalse(Equal.equals(both, reversed));
      assert.isTrue(Equal.equals(both, { ...both, obligations: [...both.obligations] }));
    }),
  );
});

describe("DVMOD-08 a runner that is wrong or silent fails", () => {
  const silent: Runner = () => Effect.succeed([]);
  /** Says every question is denied, whatever evaluate decides. */
  const denying: Runner = (question) =>
    Effect.succeed([
      { name: "lie", question, verdict: { decision: "Deny", failure: undefined, obligations: [] } },
    ]);

  it.effect("a runner that yields zero comparisons fails, so no feature agrees vacuously", () =>
    Effect.gen(function* () {
      assert.strictEqual((yield* compare(silent)).compared, 0);
      assert.isTrue(Exit.isFailure(yield* Effect.exit(agrees("silent", silent, 0))));
    }),
  );

  it.effect("a runner whose verdict differs from evaluate's fails, naming the questions it got wrong", () =>
    Effect.gen(function* () {
      const lied = yield* compare(denying);
      assert.isAbove(lied.mismatches.length, 0);
      assert.isTrue(Exit.isFailure(yield* Effect.exit(agrees("denying", denying, CORPUS.length))));
    }),
  );

  it.effect("the corpus runs in its declared order, so a failure names the same question on every run", () =>
    Effect.gen(function* () {
      const first = (yield* compare(denying)).mismatches;
      const second = (yield* compare(denying)).mismatches;
      assert.deepStrictEqual(first, second);
      const declared = CORPUS.map((question) => `${question.name} | lie`);
      assert.deepStrictEqual(
        declared.filter((line) => first.includes(line)),
        first,
      );
    }),
  );
});

describe("DVEXR-04 the faults member compares a fault that bites and a policy that never meets one", () => {
  it.effect("some rows fail on the faulted port, others still decide, and the slow rows are asked of fixtures only", () =>
    Effect.gen(function* () {
      const rows = (yield* Effect.forEach(CORPUS, runners.faults)).flat();
      assert.isTrue(rows.some((row) => row.verdict.failure !== undefined), "no fault failed a run");
      assert.isTrue(rows.some((row) => row.name !== "Slow" && row.verdict.decision !== undefined), "no run decided under a fault");
      assert.isTrue(rows.every((row) => row.name !== "Slow" || row.question.ports === undefined));
      assert.deepStrictEqual([...new Set(rows.map((row) => row.name))].sort(), ["Fail", "Kill", "Slow", "Timeout"]);
    }),
  );
});

describe("DVEXR-03 the sandbox decides what simulate decides, for the same input, source and faults", () => {
  it.effect("each corpus question over the snapshot of its own ports, plain and with a Fail on every port, equals simulate's verdict", () =>
    Effect.gen(function* () {
      const faulted = HashMap.set(HashMap.empty(), "AttributeResolver", PortFault.Fail());
      const mismatches: Array<string> = [];
      for (const question of CORPUS) {
        const held = yield* snapshotOf(question);
        for (const faults of [HashMap.empty(), faulted] as const) {
          const simulated = yield* simulate(question.policy, question.input, { source: held, faults });
          const decided = yield* sandboxed(question, held, faults);
          if (!Equal.equals(decided, verdictOf(simulated))) mismatches.push(`${question.name} | ${HashMap.size(faults)}`);
        }
      }
      assert.deepStrictEqual(mismatches, []);
    }),
  );
});
