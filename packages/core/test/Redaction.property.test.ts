import { assert, describe, it } from "@effect/vitest";
import * as Result from "effect/Result";
import * as FastCheck from "fast-check";
import { Allow, Deny } from "../src/Decision.ts";
import type { Trace } from "../src/Decision.ts";
import { Decided, DecisionRecord, Failed, ObligationRecord } from "../src/DecisionRecord.ts";
import type { SinkRecord } from "../src/DecisionRecord.ts";
import {
  AttributeResolveError,
  CustomPredicateError,
  DecisionHistoryUnavailable,
  RelationshipResolveError,
  SignatureHistoryUnavailable,
} from "../src/Errors.ts";
import type { EvaluationError } from "../src/Errors.ts";
import { makeResourceId, makeSubjectId } from "../src/Identity.ts";
import * as M from "../src/Matcher.ts";
import * as P from "../src/Policy.ts";
import { NO_REDACTION, ResourceRedaction, redactRecord, redaction } from "../src/Redaction.ts";
import type { Redaction } from "../src/Redaction.ts";
import { encodeSinkRecordString } from "../src/SinkCodec.ts";

/**
 * The text a record encodes to, or the text of the refusal that kept it off the wire.
 *
 * A refusal is a value (INV-QD-097), and what it says is an exit too, so the sentinel check
 * reads it the same way.
 */
const encodedText = (record: SinkRecord): string =>
  Result.match(encodeSinkRecordString(record), {
    onSuccess: (text) => text,
    onFailure: (error) => JSON.stringify(error.refusal),
  });

/** What a generated record plants, as ASCII so JSON escaping cannot hide it. */
interface Sentinels {
  readonly id: string;
  readonly secret: string;
  readonly cause: string;
  readonly title: string;
}

const sentinelsOf = (n: number): Sentinels => ({
  id: `ZQSENTINELID${n}x`,
  secret: `ZQSENTINELSECRET${n}x`,
  cause: `ZQSENTINELCAUSE${n}x`,
  title: `ZQKEPTTITLE${n}x`,
});

/** The generated redactions, each with what it erases and keeps of the resource's planted values. */
interface RedactionCase {
  readonly name: string;
  readonly redaction: Redaction;
  /** Planted resource values this redaction must keep out of every exit. */
  readonly erases: ReadonlyArray<"id" | "secret" | "title">;
  /** Planted resource values this redaction must let through. */
  readonly keeps: ReadonlyArray<"id" | "secret" | "title">;
}

const paths = (...listed: ReadonlyArray<string>): Redaction =>
  redaction({ resource: ResourceRedaction.Paths({ paths: listed }) });

const redactionCases: ReadonlyArray<RedactionCase> = [
  { name: "title only", redaction: paths("title"), erases: ["id", "secret"], keeps: ["title"] },
  { name: "title and id", redaction: paths("title", "id"), erases: ["secret"], keeps: ["title", "id"] },
  {
    name: "id only",
    redaction: redaction({ resource: ResourceRedaction.IdOnly() }),
    erases: ["secret", "title"],
    keeps: ["id"],
  },
  { name: "nothing", redaction: paths(), erases: ["id", "secret", "title"], keeps: [] },
  {
    name: "whole resource, attributes dropped",
    redaction: redaction({ subjectAttributes: "Dropped" }),
    erases: [],
    keeps: ["id", "secret", "title"],
  },
];

type Kind =
  | "deny"
  | "allow"
  | "attribute"
  | "relationship"
  | "history"
  | "signature"
  | "custom"
  | "obligation";

const kinds: ReadonlyArray<Kind> = [
  "deny",
  "allow",
  "attribute",
  "relationship",
  "history",
  "signature",
  "custom",
  "obligation",
];

/** A generated scenario: a record carrying every sentinel the kind can hold, and a redaction. */
interface Scenario {
  readonly record: SinkRecord;
  readonly sentinels: Sentinels;
  readonly planted: ReadonlyArray<"id" | "secret" | "title">;
  readonly hostText: boolean;
  readonly redaction: RedactionCase;
}

const node = (policyTag: Trace["policyTag"], allowed: boolean, reason: string, children: ReadonlyArray<Trace>): Trace => ({
  policyTag,
  allowed,
  reason,
  children,
  obligations: [],
});

const buildScenario = (
  n: number,
  kind: Kind,
  errorCause: boolean,
  chosen: RedactionCase,
): Scenario => {
  const sentinels = sentinelsOf(n);
  const subjectId = makeSubjectId("u1");
  const resource = {
    id: sentinels.id,
    title: sentinels.title,
    secretA: sentinels.secret,
    nested: { deep: sentinels.secret, list: [sentinels.secret] },
  };
  const cause: unknown = errorCause ? new Error(sentinels.cause) : sentinels.cause;
  const idReason = `subject 'u1' has no 'owner' relation to '${sentinels.id}'`;
  const decisionRecord = (outcome: DecisionRecord["outcome"], policy: P.Policy): DecisionRecord =>
    new DecisionRecord({
      evaluationId: "eval-1",
      at: 1000,
      subjectId,
      policy,
      resource,
      action: "read",
      outcome,
    });
  const failed = (error: EvaluationError): DecisionRecord =>
    decisionRecord(new Failed({ error }), P.hasResourceAttribute("secretA", M.eq(M.literal("v"))));

  // A table over the closed kind list, so a new kind without a builder is a compile error.
  const builders: Record<Kind, () => SinkRecord> = {
    deny: () =>
      decisionRecord(
        new Decided({
          decision: new Deny({
            evaluationId: "eval-1",
            subjectId,
            durationMillis: 1,
            trace: {
              ...node("AllOf", false, idReason, [node("HasRelationship", false, idReason, [])]),
              allowed: false,
            },
          }),
        }),
        P.allOf([P.hasRelationship("owner")]),
      ),
    allow: () =>
      decisionRecord(
        new Decided({
          decision: new Allow({
            evaluationId: "eval-1",
            subjectId,
            durationMillis: 1,
            trace: { ...node("Rules", true, `row for '${sentinels.id}' matched`, []), allowed: true },
          }),
        }),
        P.rules([]),
      ),
    attribute: () => failed(new AttributeResolveError({ attribute: "dept", cause })),
    relationship: () =>
      failed(
        new RelationshipResolveError({
          relation: "owner",
          resourceId: makeResourceId(sentinels.id),
          cause,
        }),
      ),
    history: () => failed(new DecisionHistoryUnavailable({ event: "approved", cause })),
    signature: () =>
      failed(
        new SignatureHistoryUnavailable({
          subjectId,
          resourceId: makeResourceId(sentinels.id),
          cause,
        }),
      ),
    custom: () => failed(new CustomPredicateError({ name: "isOwner", reason: sentinels.cause })),
    obligation: () =>
      new ObligationRecord({
        evaluationId: "eval-1",
        at: 1000,
        outcome: "Discharged",
        obligationIds: ["audit.log"],
        subjectId,
        action: "read",
        resourceId: makeResourceId(sentinels.id),
      }),
  };
  const record = builders[kind]();

  const isObligation = kind === "obligation";
  return {
    record,
    sentinels,
    // An obligation record carries no resource: only its id can be planted in it.
    planted: isObligation ? ["id"] : ["id", "secret", "title"],
    hostText: ["attribute", "relationship", "history", "signature", "custom"].includes(kind),
    redaction: chosen,
  };
};

const scenarios: FastCheck.Arbitrary<Scenario> = FastCheck.tuple(
  FastCheck.nat({ max: 99_999 }),
  FastCheck.constantFrom(...kinds),
  FastCheck.boolean(),
  FastCheck.constantFrom(...redactionCases),
).map(([n, kind, errorCause, chosen]) => buildScenario(n, kind, errorCause, chosen));

describe("the record exit holds no erased value, for generated records (BEH-QD-908, INV-QD-467)", () => {
  it("no planted sentinel survives in the encoded text of a projected record", () => {
    FastCheck.assert(
      FastCheck.property(scenarios, (scenario) => {
        const text = encodedText(redactRecord(scenario.redaction.redaction, scenario.record));
        for (const erased of scenario.redaction.erases) {
          if (scenario.planted.includes(erased)) {
            assert.notInclude(text, scenario.sentinels[erased], `${scenario.redaction.name}: ${erased}`);
          }
        }
        // Host text goes whole under any redaction other than NO_REDACTION, whatever the allowlist.
        if (scenario.hostText) assert.notInclude(text, scenario.sentinels.cause, scenario.redaction.name);
      }),
      { numRuns: 500 },
    );
  });

  it("control: a value the allowlist keeps does survive, so erasing everything cannot pass", () => {
    FastCheck.assert(
      FastCheck.property(scenarios, (scenario) => {
        if (scenario.record._tag === "Obligations") return;
        const text = encodedText(redactRecord(scenario.redaction.redaction, scenario.record));
        for (const kept of scenario.redaction.keeps) {
          assert.include(text, scenario.sentinels[kept], `${scenario.redaction.name}: ${kept}`);
        }
      }),
      { numRuns: 500 },
    );
  });

  it("under NO_REDACTION the record is the record, and its encoded text is unchanged", () => {
    FastCheck.assert(
      FastCheck.property(scenarios, (scenario) => {
        const redacted = redactRecord(NO_REDACTION, scenario.record);
        assert.strictEqual(redacted, scenario.record);
        assert.strictEqual(encodedText(redacted), encodedText(scenario.record));
      }),
      { numRuns: 200 },
    );
  });

  it("a projection is stable: projecting a projected record again changes nothing", () => {
    FastCheck.assert(
      FastCheck.property(scenarios, (scenario) => {
        const once = redactRecord(scenario.redaction.redaction, scenario.record);
        assert.strictEqual(
          encodedText(redactRecord(scenario.redaction.redaction, once)),
          encodedText(once),
          scenario.redaction.name,
        );
      }),
      { numRuns: 300 },
    );
  });
});
