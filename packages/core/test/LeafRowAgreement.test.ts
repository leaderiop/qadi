/**
 * What a signature leaf's answer is, read three ways and held to a literal each time.
 *
 * Every row below is written out: its fixture rows, its leaf, its site and the outcome
 * the specification gives it (BEH-QD-716, ADR-QD-058's reading of scope). No expectation
 * is computed from the code under test, from another reader or from `LEAF_VERDICTS`;
 * `LEAF_VERDICTS` is only how a reader turns the answer it got into a judgement (its
 * outcome and its kind), because that is the reading the evaluator makes. The readers are four named adapters (and a
 * span reader), so a change in how an answer becomes an outcome edits their bodies and
 * the imports above them and no row.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import type * as Tracer from "effect/Tracer";
import {
  ACTED_ROWS,
  actedOutcomeFromEvents,
  decisionHistoryFromEvents,
  decisionHistoryPort,
} from "../src/DecisionHistory.ts";
import type { ActedEventInput, ActedResult, DecisionHistory } from "../src/DecisionHistory.ts";
import { hasActed, hasNotActed, hasSignature } from "../src/Policy.ts";
import { readLeaf } from "../src/PortAccess.ts";
import { PortReply } from "../src/PortDescription.ts";
import type { LeafOf, ReadSite } from "../src/PortDescription.ts";
import { scriptedPort } from "../src/PortDoubles.ts";
import { decodeSpan } from "../src/PortSpanEncode.ts";
import {
  signatureHistoryFromSignatures,
  signatureHistoryPort,
  signatureOutcomeFromSignatures,
} from "../src/SignatureHistory.ts";
import type { SignatureInput } from "../src/SignatureHistory.ts";
import { signatureOutcomeOf } from "../src/SignatureMatch.ts";
import { disagreement, SITES } from "./fixtureJudgement.ts";
import { collectingTracer, leafOf } from "./helpers.ts";

/** What a reader gave: the outcome of the answer, or the tag of the failure that came instead. */
type Read<Outcome> = Outcome | { readonly failure: string };

type SignatureRead = Read<"Held" | "NoneOnFile" | "NoneMatching">;

/** The span's matched value, or `"absent"` when the read failed before the port answered. */
type MatchedRead = boolean | "absent";

interface SignatureRow {
  readonly name: string;
  readonly signatures: ReadonlyArray<SignatureInput>;
  readonly leaf: LeafOf["HasSignature"];
  readonly site: ReadSite;
  readonly outcome: SignatureRead;
  readonly matched: MatchedRead;
}

/**
 * One row of the product, its fixture rows and leaf built from the four axes it names.
 *
 * `matched` lists a signature whose meaning is the leaf's, `unmatched` one whose meaning
 * is another, `empty` none. `absent` is a leaf naming no signer role (the signature
 * carries `approver`, which is then not compared), `equal` a leaf naming `approver` over
 * a signature carrying it, `different` the same leaf over a signature carrying `other`.
 * Under `Resource` the fixture rows are keyed to the site's resource, under `Any` to the
 * subject alone.
 */
const signatureRow = (
  list: "matched" | "unmatched" | "empty",
  role: "absent" | "equal" | "different",
  scope: "Resource" | "Any",
  site: "withId" | "withoutId",
  outcome: SignatureRead,
  matched: MatchedRead,
): SignatureRow => ({
  name: `${list} list, signer role ${role}, scope ${scope}, site ${site}`,
  signatures:
    list === "empty"
      ? []
      : [
          {
            subjectId: "alice",
            meaning: list === "matched" ? "approved" : "reviewed",
            signerRole: role === "different" ? "other" : "approver",
            ...(scope === "Resource" ? { resourceId: "doc-1" } : {}),
          },
        ],
  leaf: leafOf(
    "HasSignature",
    hasSignature("approved", { scope, ...(role === "absent" ? {} : { signerRole: "approver" }) }),
  ),
  site: SITES[site],
  outcome,
  matched,
});

const MISSING_ID = { failure: "MissingResourceId" } as const;

/**
 * The full product: three lists x three signer-role cases x two scopes x two sites.
 *
 * A resource-scoped leaf at a site without a resource id fails before any row is read
 * and leaves a span with no answer; an `Any`-scoped leaf reads the subject's signatures
 * wherever it is asked, with or without an id at the site.
 */
const EXPECTED_SIGNATURE_OUTCOMES: ReadonlyArray<SignatureRow> = [
  signatureRow("matched", "absent", "Resource", "withId", "Held", true),
  signatureRow("matched", "equal", "Resource", "withId", "Held", true),
  signatureRow("matched", "different", "Resource", "withId", "NoneMatching", false),
  signatureRow("unmatched", "absent", "Resource", "withId", "NoneMatching", false),
  signatureRow("unmatched", "equal", "Resource", "withId", "NoneMatching", false),
  signatureRow("unmatched", "different", "Resource", "withId", "NoneMatching", false),
  signatureRow("empty", "absent", "Resource", "withId", "NoneOnFile", false),
  signatureRow("empty", "equal", "Resource", "withId", "NoneOnFile", false),
  signatureRow("empty", "different", "Resource", "withId", "NoneOnFile", false),
  signatureRow("matched", "absent", "Resource", "withoutId", MISSING_ID, "absent"),
  signatureRow("matched", "equal", "Resource", "withoutId", MISSING_ID, "absent"),
  signatureRow("matched", "different", "Resource", "withoutId", MISSING_ID, "absent"),
  signatureRow("unmatched", "absent", "Resource", "withoutId", MISSING_ID, "absent"),
  signatureRow("unmatched", "equal", "Resource", "withoutId", MISSING_ID, "absent"),
  signatureRow("unmatched", "different", "Resource", "withoutId", MISSING_ID, "absent"),
  signatureRow("empty", "absent", "Resource", "withoutId", MISSING_ID, "absent"),
  signatureRow("empty", "equal", "Resource", "withoutId", MISSING_ID, "absent"),
  signatureRow("empty", "different", "Resource", "withoutId", MISSING_ID, "absent"),
  signatureRow("matched", "absent", "Any", "withId", "Held", true),
  signatureRow("matched", "equal", "Any", "withId", "Held", true),
  signatureRow("matched", "different", "Any", "withId", "NoneMatching", false),
  signatureRow("unmatched", "absent", "Any", "withId", "NoneMatching", false),
  signatureRow("unmatched", "equal", "Any", "withId", "NoneMatching", false),
  signatureRow("unmatched", "different", "Any", "withId", "NoneMatching", false),
  signatureRow("empty", "absent", "Any", "withId", "NoneOnFile", false),
  signatureRow("empty", "equal", "Any", "withId", "NoneOnFile", false),
  signatureRow("empty", "different", "Any", "withId", "NoneOnFile", false),
  signatureRow("matched", "absent", "Any", "withoutId", "Held", true),
  signatureRow("matched", "equal", "Any", "withoutId", "Held", true),
  signatureRow("matched", "different", "Any", "withoutId", "NoneMatching", false),
  signatureRow("unmatched", "absent", "Any", "withoutId", "NoneMatching", false),
  signatureRow("unmatched", "equal", "Any", "withoutId", "NoneMatching", false),
  signatureRow("unmatched", "different", "Any", "withoutId", "NoneMatching", false),
  signatureRow("empty", "absent", "Any", "withoutId", "NoneOnFile", false),
  signatureRow("empty", "equal", "Any", "withoutId", "NoneOnFile", false),
  signatureRow("empty", "different", "Any", "withoutId", "NoneOnFile", false),
];

/** An answer's outcome, as the evaluator reads it, or the tag of the failure. */
const failed = (error: { readonly _tag: string }) => ({ failure: error._tag });

const readSignatureThroughPort = (row: SignatureRow): Effect.Effect<SignatureRead> =>
  Effect.result(readLeaf("evaluate", row.site.subject, row.leaf, row.site.resource)).pipe(
    Effect.provide(signatureHistoryFromSignatures(row.signatures)),
    Effect.map((result) =>
      Result.match(result, {
        onSuccess: (signatures) => signatureOutcomeOf(row.leaf, signatures),
        onFailure: failed,
      }),
    ),
  );

const readSignatureThroughJudgement = (row: SignatureRow): Effect.Effect<SignatureRead> =>
  Effect.succeed(
    Result.match(signatureOutcomeFromSignatures(row.signatures, row.leaf, row.site), {
      onSuccess: (outcome) => outcome,
      onFailure: failed,
    }),
  );

const readSignatureThroughSpan = (row: SignatureRow): Effect.Effect<MatchedRead> =>
  Effect.gen(function* () {
    const spans: Array<Tracer.Span> = [];
    yield* Effect.result(readLeaf("evaluate", row.site.subject, row.leaf, row.site.resource)).pipe(
      Effect.provide(
        Layer.mergeAll(signatureHistoryFromSignatures(row.signatures), collectingTracer(spans)),
      ),
    );
    const span = spans.find((s) => s.name === signatureHistoryPort.span);
    if (span === undefined) return assert.fail("the read opened no signature span");
    return decodeSpan(signatureHistoryPort.attributes.answer, span.attributes).matched ?? "absent";
  });

/** What the history store says: it acted, it did not, or it cannot say. */
type ActedWorld = "Acted" | "NotActed" | "Unknown";

type ActedRead = Read<"Held" | "Unknown" | "Performed" | "NotPerformed">;

interface ActedRow {
  readonly name: string;
  /** The closed-world events, or `undefined` for the store that answers `Unknown`. */
  readonly events: ReadonlyArray<ActedEventInput> | undefined;
  readonly leaf: LeafOf["HasActed"] | LeafOf["HasNotActed"];
  readonly site: ReadSite;
  readonly outcome: ActedRead;
  /** What the span's answer says, or `"absent"` when the read failed before the port answered. */
  readonly spanAnswer: ActedResult | "absent";
}

/**
 * One acted row, its fixture and leaf built from the axes it names.
 *
 * `Acted` lists the one event the leaf asks about (keyed to the site's resource, which
 * the history also answers subject-wide), `NotActed` lists none, `Unknown` is a store
 * that has no answer to give.
 */
const actedRow = (
  world: ActedWorld,
  tag: "HasActed" | "HasNotActed",
  scope: "Resource" | "Any",
  site: "withId" | "withoutId",
  outcome: ActedRead,
): ActedRow => ({
  name: `${world}, ${tag}, scope ${scope}, site ${site}`,
  events:
    world === "Unknown"
      ? undefined
      : world === "Acted"
        ? [{ subjectId: "alice", event: "approved", resourceId: "doc-1" }]
        : [],
  leaf:
    tag === "HasActed"
      ? leafOf("HasActed", hasActed("approved", { scope }))
      : leafOf("HasNotActed", hasNotActed("approved", { scope })),
  site: SITES[site],
  outcome,
  spanAnswer: outcome === MISSING_ID ? "absent" : world,
});

/**
 * What each leaf's polarity makes of each answer: `HasActed` holds on `Acted`,
 * `HasNotActed` on `NotActed`, the other answer is the other outcome, and `Unknown` is
 * `Unknown` for both, so neither polarity holds under a store that cannot say.
 */
const EXPECTED_ACTED_OUTCOMES: ReadonlyArray<ActedRow> = [
  actedRow("Acted", "HasActed", "Resource", "withId", "Held"),
  actedRow("NotActed", "HasActed", "Resource", "withId", "NotPerformed"),
  actedRow("Unknown", "HasActed", "Resource", "withId", "Unknown"),
  actedRow("Acted", "HasNotActed", "Resource", "withId", "Performed"),
  actedRow("NotActed", "HasNotActed", "Resource", "withId", "Held"),
  actedRow("Unknown", "HasNotActed", "Resource", "withId", "Unknown"),
  actedRow("Acted", "HasActed", "Any", "withId", "Held"),
  actedRow("NotActed", "HasActed", "Any", "withId", "NotPerformed"),
  actedRow("Unknown", "HasActed", "Any", "withId", "Unknown"),
  actedRow("Acted", "HasNotActed", "Any", "withId", "Performed"),
  actedRow("NotActed", "HasNotActed", "Any", "withId", "Held"),
  actedRow("Unknown", "HasNotActed", "Any", "withId", "Unknown"),
];

/** A resource-scoped leaf at a site with no id fails before the store is asked, whatever it would say. */
const EXPECTED_ACTED_WITHOUT_ID: ReadonlyArray<ActedRow> = [
  actedRow("Acted", "HasActed", "Resource", "withoutId", MISSING_ID),
  actedRow("Unknown", "HasActed", "Resource", "withoutId", MISSING_ID),
  actedRow("Acted", "HasNotActed", "Resource", "withoutId", MISSING_ID),
  actedRow("Unknown", "HasNotActed", "Resource", "withoutId", MISSING_ID),
];

const storeOf = (row: ActedRow): Layer.Layer<DecisionHistory> =>
  row.events === undefined
    ? scriptedPort(decisionHistoryPort, () => PortReply.answer("Unknown")).layer
    : decisionHistoryFromEvents(row.events);

const readActedThroughPort = (row: ActedRow): Effect.Effect<ActedRead> =>
  Effect.result(readLeaf("evaluate", row.site.subject, row.leaf, row.site.resource)).pipe(
    Effect.provide(storeOf(row)),
    Effect.map((result) =>
      Result.match(result, {
        onSuccess: (answer) => ACTED_ROWS[row.leaf._tag](answer),
        onFailure: failed,
      }),
    ),
  );

/** The fixture judgement answers `HasActed` over a closed world, so never `Unknown`; `undefined` where it has no row. */
const readActedThroughJudgement = (row: ActedRow): Effect.Effect<ActedRead | undefined> => {
  const { events, leaf } = row;
  return Effect.succeed(
    events === undefined || leaf._tag !== "HasActed"
      ? undefined
      : Result.match(actedOutcomeFromEvents(events, leaf, row.site), {
          onSuccess: (outcome) => outcome,
          onFailure: failed,
        }),
  );
};

const readActedThroughSpan = (row: ActedRow): Effect.Effect<ActedResult | "absent"> =>
  Effect.gen(function* () {
    const spans: Array<Tracer.Span> = [];
    yield* Effect.result(readLeaf("evaluate", row.site.subject, row.leaf, row.site.resource)).pipe(
      Effect.provide(Layer.mergeAll(storeOf(row), collectingTracer(spans))),
    );
    const span = spans.find((s) => s.name === decisionHistoryPort.span);
    if (span === undefined) return assert.fail("the read opened no history span");
    return decodeSpan(decisionHistoryPort.attributes.answer, span.attributes).answer ?? "absent";
  });

describe("a signature leaf's outcome is the same through the port read, the fixture judgement and the span", () => {
  it.effect("every signature row reads as its literal outcome through the port, the fixture judgement and the span", () =>
    Effect.gen(function* () {
      assert.strictEqual(EXPECTED_SIGNATURE_OUTCOMES.length, 36);
      const mismatches: Array<string> = [];
      for (const row of EXPECTED_SIGNATURE_OUTCOMES) {
        const found = [
          disagreement(`${row.name} | port`, row.outcome, yield* readSignatureThroughPort(row)),
          disagreement(`${row.name} | judgement`, row.outcome, yield* readSignatureThroughJudgement(row)),
          disagreement(`${row.name} | span`, row.matched, yield* readSignatureThroughSpan(row)),
        ];
        for (const line of found) if (line !== undefined) mismatches.push(line);
      }
      assert.deepStrictEqual(mismatches, [], mismatches.join("\n"));
    }),
  );

  it.effect("an empty list is none on file and an unmatched one none matching, through each reader", () =>
    Effect.gen(function* () {
      const empty = signatureRow("empty", "absent", "Resource", "withId", "NoneOnFile", false);
      const unmatched = signatureRow("unmatched", "absent", "Resource", "withId", "NoneMatching", false);
      for (const row of [empty, unmatched]) {
        assert.deepStrictEqual(yield* readSignatureThroughPort(row), row.outcome, row.name);
        assert.deepStrictEqual(yield* readSignatureThroughJudgement(row), row.outcome, row.name);
        assert.strictEqual(yield* readSignatureThroughSpan(row), false, row.name);
      }
    }),
  );

  it.effect("a resource-scoped signature leaf at a site with no id fails with the missing id and leaves no matched value", () =>
    Effect.gen(function* () {
      const missing = EXPECTED_SIGNATURE_OUTCOMES.filter((row) => row.outcome === MISSING_ID);
      assert.strictEqual(missing.length, 9);
      for (const row of missing) {
        assert.deepStrictEqual(yield* readSignatureThroughPort(row), MISSING_ID, row.name);
        assert.deepStrictEqual(yield* readSignatureThroughJudgement(row), MISSING_ID, row.name);
        assert.strictEqual(yield* readSignatureThroughSpan(row), "absent", row.name);
      }
    }),
  );

  it.effect("the span says matched exactly when the signature row holds", () =>
    Effect.gen(function* () {
      const mismatches: Array<string> = [];
      for (const row of EXPECTED_SIGNATURE_OUTCOMES) {
        const held = (yield* readSignatureThroughPort(row)) === "Held";
        const matched = (yield* readSignatureThroughSpan(row)) === true;
        if (held !== matched) mismatches.push(`${row.name} | held ${held} | span matched ${matched}`);
      }
      assert.deepStrictEqual(mismatches, [], mismatches.join("\n"));
    }),
  );
});

describe("an acted leaf's outcome is the same through the port read, the fixture judgement and the span", () => {
  it.effect("every acted row reads as its literal outcome through the port and the span, and through the fixture judgement where the fixture can answer it", () =>
    Effect.gen(function* () {
      assert.strictEqual(EXPECTED_ACTED_OUTCOMES.length, 12);
      const mismatches: Array<string> = [];
      for (const row of EXPECTED_ACTED_OUTCOMES) {
        const judged = yield* readActedThroughJudgement(row);
        const found = [
          disagreement(`${row.name} | port`, row.outcome, yield* readActedThroughPort(row)),
          disagreement(`${row.name} | span`, row.spanAnswer, yield* readActedThroughSpan(row)),
          judged === undefined ? undefined : disagreement(`${row.name} | judgement`, row.outcome, judged),
        ];
        for (const line of found) if (line !== undefined) mismatches.push(line);
      }
      assert.deepStrictEqual(mismatches, [], mismatches.join("\n"));
    }),
  );

  it.effect("a store that cannot say is Unknown for both polarities and both scopes, through the port and the span", () =>
    Effect.gen(function* () {
      for (const tag of ["HasActed", "HasNotActed"] as const) {
        for (const scope of ["Resource", "Any"] as const) {
          const row = actedRow("Unknown", tag, scope, "withId", "Unknown");
          assert.strictEqual(yield* readActedThroughPort(row), "Unknown", row.name);
          assert.strictEqual(yield* readActedThroughSpan(row), "Unknown", row.name);
        }
      }
    }),
  );

  it.effect("a resource-scoped acted leaf at a site with no id fails with the missing id and leaves no answer, whatever the store would say", () =>
    Effect.gen(function* () {
      for (const row of EXPECTED_ACTED_WITHOUT_ID) {
        assert.deepStrictEqual(yield* readActedThroughPort(row), MISSING_ID, row.name);
        assert.strictEqual(yield* readActedThroughSpan(row), "absent", row.name);
        const judged = yield* readActedThroughJudgement(row);
        if (judged !== undefined) assert.deepStrictEqual(judged, MISSING_ID, row.name);
      }
    }),
  );
});
