/**
 * `qadi explain`, its `--json` value and the MCP `explain` answer say which blocker holds a branch, and name a deny
 * row nobody asked (BEH-QD-972, BEH-QD-1065).
 */
import {
  anyOf,
  currentSubjectLayer,
  Decided,
  DecisionRecord,
  denyWhen,
  evaluate,
  EvaluationServicesNone,
  hasRole,
  labeled,
  makeSubject,
  makeSubjectId,
  permitWhen,
  rules,
  StoredRecord,
} from "@qadi/core";
import { emptyTimeline, ingestAll } from "@qadi/devtools";
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { answerReadingOf, explainAnswerOf, ShowWhyNot, WhyNotWithheld } from "../src/Explain.ts";
import { explainLines } from "../src/ExplainLayout.ts";
import { ExplainAnswer } from "../src/mcp/Answers.ts";
import { untrusted } from "../src/mcp/Untrusted.ts";

/** A banned subject: the table's first deny row holds its permit row, the second is never asked, and `admin` is open. */
const policy = anyOf([
  rules([
    denyWhen(labeled("banned\u001b[31m", hasRole("banned"))),
    denyWhen(labeled("late\u001b[31m", hasRole("late"))),
    permitWhen(labeled("editor", hasRole("editor"))),
  ]),
  labeled("admin", hasRole("admin")),
]);

const reading = Effect.gen(function* () {
  const decision = yield* evaluate(policy, {}).pipe(
    Effect.provide(
      Layer.mergeAll(
        currentSubjectLayer(makeSubject({ id: "alice", roles: ["banned"], permissions: [], attributes: {} })),
        EvaluationServicesNone,
      ),
    ),
  );
  const [entry] = ingestAll(emptyTimeline({ capacity: 10 }), [
    new StoredRecord({
      environment: "server",
      record: new DecisionRecord({
        evaluationId: decision.evaluationId,
        at: 0,
        subjectId: makeSubjectId("alice"),
        policy,
        outcome: new Decided({ decision }),
      }),
    }),
  ]).entries;
  if (entry === undefined || entry._tag !== "TimelineDecision") return assert.fail("expected a decision row");
  return answerReadingOf(entry, undefined, { _tag: "NotApplicable" });
});

describe("a branch a blocker holds", () => {
  it.effect("is said first under its branch line in the terminal, escaped, and only there", () =>
    Effect.gen(function* () {
      const lines = explainLines({ ...(yield* reading), time: "10:02:14.311" }, false);
      const text = lines.join("\n");

      const at = lines.findIndex((line) => line.includes("at $.0.2"));
      assert.match(lines[at + 1] ?? "", /^ +blocked by: A deny row matched: banned/);
      assert.strictEqual(lines.filter((line) => line.includes("blocked by: ")).length, 1);
      assert.match(text, /○ never asked: the deny row late/);
      assert.notInclude(text, "\u001b");
    }));

  it.effect("names in the answer the blockers that hold it, by path, and has no such key when open", () =>
    Effect.gen(function* () {
      const answer = Schema.encodeSync(ExplainAnswer)(explainAnswerOf(yield* reading, ShowWhyNot));
      if (answer.whyNot._tag !== "Denied") return assert.fail(answer.whyNot._tag);
      const { branches, blockers } = answer.whyNot;

      assert.deepStrictEqual(
        branches.map((branch) => [branch.path, "blockedBy" in branch ? branch.blockedBy : "open"]),
        [
          ["$.1.0", "open"],
          ["$.0.2.0", ["$.0.0"]],
        ],
      );
      const listed = blockers.map((blocker) => blocker.path);
      assert.isTrue(branches.every((branch) => (branch.blockedBy ?? []).every((path) => listed.includes(path))));
      assert.deepStrictEqual(
        branches[1]?.leaves.find((leaf) => leaf.kind === "denyRowNeverAsked"),
        { kind: "denyRowNeverAsked", label: untrusted("late\u001b[31m", "label") },
      );
    }));

  it.effect("is not said without the why-not grant", () =>
    Effect.gen(function* () {
      const answer = JSON.stringify(Schema.encodeSync(ExplainAnswer)(explainAnswerOf(yield* reading, WhyNotWithheld)));

      for (const word of ["blockedBy", "denyRowNeverAsked", "blocked by", "never asked: the deny row"]) {
        assert.notInclude(answer, word);
      }
    }));
});
