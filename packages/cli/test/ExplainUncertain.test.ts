/**
 * `qadi explain`, its `--json` value and the MCP `explain` answer say when a remedy's verdict rests on something the
 * record does not carry, and never call such a guess verified or insufficient (BEH-QD-975, BEH-QD-1065).
 */
import {
  allOf,
  currentSubjectLayer,
  Decided,
  DecisionRecord,
  denyWhen,
  evaluate,
  EvaluationServicesNone,
  hasPermission,
  hasRole,
  labeled,
  makeSubject,
  makeSubjectId,
  not,
  permission,
  permitWhen,
  rules,
  StoredRecord,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { emptyTimeline, ingestAll, RemedyReport, RemedyResult, remedyRunOf, RemedyRun, whyNot } from "@qadi/devtools";
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { answerReadingOf, explainAnswerOf, ShowWhyNot } from "../src/Explain.ts";
import { explainLines } from "../src/ExplainLayout.ts";
import { ExplainAnswer } from "../src/mcp/Answers.ts";
import { explain } from "../src/mcp/ExplainTool.ts";
import { untrusted } from "../src/mcp/Untrusted.ts";

const publish = permission("article", "publish");

/** The reading of the recorded denial of `policy` for a subject who holds `role`, its remedies verified. */
const readingOf = (policy: Policy, role: string) =>
  Effect.gen(function* () {
    const decision = yield* evaluate(policy, {}).pipe(
      Effect.provide(
        Layer.mergeAll(
          currentSubjectLayer(makeSubject({ id: "alice", roles: [role], permissions: [], attributes: {} })),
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
    const reading = whyNot(entry);
    if (reading._tag !== "Denied") return assert.fail("expected a denial");
    const run = remedyRunOf(entry, reading);
    if (RemedyRun.$is("Refused")(run)) return assert.fail(run.reason);
    return answerReadingOf(entry, undefined, { _tag: "Reported", report: yield* run.verify });
  });

const banned = readingOf(allOf([hasPermission(publish), not(hasRole("banned"))]), "banned");
const editor = readingOf(allOf([hasPermission(publish), hasRole("editor")]), "editor");

const resultsOf = (reading: Parameters<typeof explainAnswerOf>[0]) => {
  const { remedies } = Schema.encodeSync(ExplainAnswer)(explainAnswerOf(reading, ShowWhyNot));
  if (remedies._tag !== "Verified") return assert.fail(remedies._tag);
  return remedies.remedies.map((remedy) => remedy.result);
};

const textOf = (reading: Parameters<typeof explainAnswerOf>[0], canColor: boolean) =>
  explainLines({ ...reading, time: "10:02:14.311" }, canColor).join("\n");

describe("a remedy the record cannot settle", () => {
  it.effect("is its own member in the answer, with the verdict of the run and the fields", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(resultsOf(yield* banned), [
        { _tag: "RestsOnUnsupplied", verdict: "Allow", fields: ["roles"], beyond: [] },
        { _tag: "RestsOnUnsupplied", verdict: "Allow", fields: ["roles"], beyond: [] },
      ]);
      // The editor's whole fix is certain and unchanged; the permission alone is not.
      const results = resultsOf(yield* editor);
      assert.deepStrictEqual(results[0], { _tag: "VerifiedAllow" });
      assert.isTrue(results.some((one) => one._tag === "RestsOnUnsupplied" && one.verdict === "Deny"));
    }));

  it.effect("is a yellow sentence in the terminal that says why without naming a form", () =>
    Effect.gen(function* () {
      const text = textOf(yield* banned, true);

      assert.include(
        text,
        "\u001b[33m○ not certain: would allow if nothing in roles refuses. The record does not carry roles.\u001b[",
      );
      assert.notInclude(text, "verified");
      assert.include(textOf(yield* editor, false), "○ not certain: still Deny, but the record does not carry roles.");
    }));

  it.effect("keeps its whole sentence when every field is missing", () =>
    Effect.gen(function* () {
      const fields = [
        "roles",
        "permissions",
        "subject attributes",
        "resolver attributes",
        "relationships",
        "history",
        "signatures",
      ];
      const result = RemedyResult.RestsOnUnsupplied({ verdict: "Allow", fields, beyond: [] });
      const report = RemedyReport.Verified({
        remedies: [{ kind: "single", branchRank: undefined, label: "x", edits: [], result }],
        skipped: [],
      });

      const text = textOf({ ...(yield* banned), remedies: { _tag: "Reported", report } }, false);

      assert.include(text, `The record does not carry ${fields.join(", ")}.`);
    }));
});

describe("what no field could settle", () => {
  it.effect("reaches the JSON and MCP answer by the model's own names", () =>
    Effect.gen(function* () {
      const beyond = ["RoleGrants", "DerivedRelationships", "PredicateInputs"] as const;
      const result = RemedyResult.RestsOnUnsupplied({ verdict: "Deny", fields: [], beyond });
      const report = RemedyReport.Verified({
        remedies: [{ kind: "single", branchRank: undefined, label: "x", edits: [], result }],
        skipped: [],
      });

      assert.deepStrictEqual(resultsOf({ ...(yield* banned), remedies: { _tag: "Reported", report } }), [
        { _tag: "RestsOnUnsupplied", verdict: "Deny", fields: [], beyond },
      ]);
    }));
});

/** The reading of the recorded denial of `policy`, its why-not alone. */
const whyOf = (policy: Policy, role: string) =>
  Effect.map(readingOf(policy, role), (reading) =>
    Schema.encodeSync(ExplainAnswer)(explainAnswerOf(reading, ShowWhyNot)),
  );

describe("what an agent is told", () => {
  it.effect("is that omitted branches are blocked, and how many, and nothing when none is", () =>
    Effect.gen(function* () {
      const permits = Array.from({ length: 61 }, (_, index) => permitWhen(hasRole(`r${index}`)));
      const held = yield* whyOf(rules([denyWhen(hasRole("banned")), ...permits]), "banned");
      if (held.whyNot._tag !== "Denied") return assert.fail(held.whyNot._tag);
      assert.strictEqual(held.whyNot.omittedBlocked, held.whyNot.omitted);
      assert.isAbove(held.whyNot.omitted, 0);

      const open = yield* whyOf(rules(permits), "banned");
      if (open.whyNot._tag !== "Denied") return assert.fail(open.whyNot._tag);
      assert.isAbove(open.whyNot.omitted, 0);
      assert.notProperty(open.whyNot, "omittedBlocked");
    }));

  it.effect("names a negation in a leaf row with what it negates", () =>
    Effect.gen(function* () {
      const policy = allOf([hasRole("editor"), not(labeled("banned", hasRole("banned")))]);
      const answer = yield* whyOf(policy, "viewer");
      if (answer.whyNot._tag !== "Denied") return assert.fail(answer.whyNot._tag);

      assert.deepStrictEqual(
        answer.whyNot.branches[0]?.leaves.find((leaf) => leaf.kind === "neverAsked"),
        { kind: "neverAsked", label: untrusted("not banned", "label") },
      );
    }));

  it("is told by the tool that a remedy may be uncertain, and what a comparison needs", () => {
    assert.include(explain.description, "each verified or marked not certain");
    assert.include(explain.description, "--redact whole or --redact paths:<a,b>");
  });
});
