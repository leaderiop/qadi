/**
 * `qadi explain`, its `--json` value and the MCP `explain` answer say what differs when a calibration refusal's two
 * verdicts are the same (BEH-QD-975, BEH-QD-976).
 */
import {
  allOf,
  currentSubjectLayer,
  Decided,
  DecisionRecord,
  evaluate,
  EvaluationServicesNone,
  hasRole,
  makeSubject,
  makeSubjectId,
  StoredRecord,
} from "@qadi/core";
import { emptyTimeline, ingestAll, RemedyReport, RemedyRun, remedyRunOf, whyNot, whyNotText } from "@qadi/devtools";
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { EXPLAIN_TEXT_BOUND } from "../src/Bounds.ts";
import { answerReadingOf, explainAnswerOf, ShowWhyNot } from "../src/Explain.ts";
import { explainLines } from "../src/ExplainLayout.ts";
import { ExplainAnswer } from "../src/mcp/Answers.ts";
import { terminalSafe } from "../src/TerminalText.ts";

/** The reading of a real denial at the second role, whose replay over fixtures, holding none, is denied at the first. */
const denial = Effect.gen(function* () {
  const policy = allOf([hasRole("a"), hasRole("b")]);
  const decision = yield* evaluate(policy, {}).pipe(
    Effect.provide(
      Layer.mergeAll(
        currentSubjectLayer(makeSubject({ id: "alice", roles: ["a"], permissions: [], attributes: {} })),
        EvaluationServicesNone,
      ),
    ),
  );
  const [entry] = ingestAll(emptyTimeline({ capacity: 10 }), [
    new StoredRecord({
      environment: "Server",
      record: new DecisionRecord({
        evaluationId: decision.evaluationId,
        at: 0,
        subjectId: makeSubjectId("alice"),
        policy,
        outcome: new Decided({ decision }),
      }),
    }),
  ]).entries;
  if (entry?._tag !== "TimelineDecision") return assert.fail("expected a decision entry");
  const reading = whyNot(entry);
  if (reading._tag !== "Denied") return assert.fail(`expected Denied, read ${reading._tag}`);
  const run = remedyRunOf(entry, reading);
  if (!RemedyRun.$is("Planned")(run)) return assert.fail("expected a planned run");
  const report = yield* run.verify;
  if (report._tag !== "NotCalibrated") return assert.fail(`expected NotCalibrated, got ${report._tag}`);
  return { entry, report };
});

const answerWith = (entry: Parameters<typeof answerReadingOf>[0], report: RemedyReport) =>
  explainAnswerOf(answerReadingOf(entry, undefined, { _tag: "Reported", report }), ShowWhyNot);

/** The answer as the wire carries it, read back refusing any key the schema does not declare. */
const strictly = (answer: unknown) => Schema.decodeUnknownResult(ExplainAnswer)(answer, { onExcessProperty: "error" });

describe("a same-verdict calibration refusal, outside the dock", () => {
  it.effect("is in the answer as untrusted text, and a refusal without one has no key", () =>
    Effect.gen(function* () {
      const { entry, report } = yield* denial;
      const said = answerWith(entry, report).remedies;
      if (said._tag !== "NotCalibrated") return assert.fail(`expected NotCalibrated, got ${said._tag}`);
      assert.strictEqual(said.difference?._tag, "Untrusted");
      assert.include(said.difference?.text, "differs at 2 nodes, with the same verdict");

      const silent = answerWith(entry, RemedyReport.NotCalibrated({ refusal: report.refusal })).remedies;
      assert.deepStrictEqual(silent, {
        _tag: "NotCalibrated",
        simulated: "Deny",
        recorded: "Deny",
        unseeded: [...report.refusal.unseeded],
      });
    }));

  it.effect("decodes from its encoding with and without it, and refuses an unknown key", () =>
    Effect.gen(function* () {
      const { entry, report } = yield* denial;
      for (const each of [report, RemedyReport.NotCalibrated({ refusal: report.refusal })]) {
        const encoded = Schema.encodeSync(ExplainAnswer)(answerWith(entry, each));
        assert.isTrue(Result.isSuccess(strictly(encoded)));
        assert.isTrue(Result.isFailure(strictly({ ...encoded, remedies: { ...encoded.remedies, extra: 1 } })));
      }
    }));

  it.effect("is printed in the worded body, escaped", () =>
    Effect.gen(function* () {
      const { entry, report } = yield* denial;
      const difference = "differs \u001b[31mred";
      const lines = explainLines(
        {
          ...answerReadingOf(entry, undefined, {
            _tag: "Reported",
            report: RemedyReport.NotCalibrated({ refusal: report.refusal, difference }),
          }),
          time: "10:02:14.311",
        },
        false,
      );
      const { body } = whyNotText.calibrationRefusal(report.refusal, terminalSafe(difference, EXPLAIN_TEXT_BOUND));
      assert.include(lines, `  ${body}`);
      assert.notInclude(lines.join("\n"), "\u001b");
    }));
});
