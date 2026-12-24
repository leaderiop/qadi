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
import type { Redaction } from "@qadi/core";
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
import { mcpRedaction, projected } from "../src/mcp/McpRedaction.ts";
import { terminalSafe } from "../src/TerminalText.ts";

const SENTENCE = "“a” at $.0 was allowed in the record and is denied in the replay; 1 more differs";

/**
 * The reading of a real denial at the second role, whose replay over fixtures, holding none, is denied at the first;
 * `using` is what an agent is shown the record through.
 */
const denialThrough = (using?: Redaction) => Effect.gen(function* () {
  const policy = allOf([hasRole("a"), hasRole("b")]);
  const resource = { id: "r1", secret: "planted-value" };
  const decision = yield* evaluate(policy, { resource }).pipe(
    Effect.provide(
      Layer.mergeAll(
        currentSubjectLayer(makeSubject({ id: "alice", roles: ["a"], permissions: [], attributes: {} })),
        EvaluationServicesNone,
      ),
    ),
  );
  const stored = new StoredRecord({
    environment: "Server",
    record: new DecisionRecord({
      evaluationId: decision.evaluationId,
      at: 0,
      subjectId: makeSubjectId("alice"),
      policy,
      resource,
      outcome: new Decided({ decision }),
    }),
  });
  const [entry] = ingestAll(emptyTimeline({ capacity: 10 }), [using === undefined ? stored : projected(stored, using)]).entries;
  if (entry?._tag !== "TimelineDecision") return assert.fail("expected a decision entry");
  const reading = whyNot(entry);
  if (reading._tag !== "Denied") return assert.fail(`expected Denied, read ${reading._tag}`);
  const run = remedyRunOf(entry, reading);
  if (!RemedyRun.$is("Planned")(run)) return assert.fail("expected a planned run");
  const report = yield* run.verify;
  if (report._tag !== "NotCalibrated") return assert.fail(`expected NotCalibrated, got ${report._tag}`);
  return { entry, report };
});

const denial = denialThrough();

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
      assert.strictEqual(said.difference?._tag, "Differs");
      assert.strictEqual(said.difference?.sentence._tag, "Untrusted");
      assert.include(said.difference?.sentence.text, SENTENCE);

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

  it.effect("of a record under the MCP's default redaction answers NotCompared, and quotes no value", () =>
    Effect.gen(function* () {
      const { entry, report } = yield* denialThrough(mcpRedaction);
      const said = answerWith(entry, report).remedies;
      if (said._tag !== "NotCalibrated") return assert.fail(`expected NotCalibrated, got ${said._tag}`);
      assert.strictEqual(said.difference?._tag, "NotCompared");
      assert.include(said.difference?.sentence.text, "the record lacks 1 resource field");
      assert.notInclude(JSON.stringify(said), "planted-value");
      const lines = explainLines({ ...answerReadingOf(entry, undefined, { _tag: "Reported", report }), time: "10:02:14.311" }, false);
      // The terminal reads the model's own sentence, which the answer carries fenced.
      assert.include(said.difference?.sentence.text, report.difference?.sentence);
      assert.include(lines, `  This record was redacted, so it was not compared: ${report.difference?.sentence}. A branch result or remedy measured against it could be wrong.`);
      assert.include(lines, "  Fix: ask for a record whose resource was kept.");
    }));

  it.effect("is printed in the worded body, escaped", () =>
    Effect.gen(function* () {
      const { entry, report } = yield* denial;
      const difference = { _tag: "Differs", sentence: "differs \u001b[31mred" } as const;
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
      const { body } = whyNotText.calibrationRefusal(report.refusal, {
        ...difference,
        sentence: terminalSafe(difference.sentence, EXPLAIN_TEXT_BOUND),
      });
      assert.include(lines, `  ${body}`);
      assert.notInclude(lines.join("\n"), "\u001b");
    }));
});
