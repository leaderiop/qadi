/**
 * The replay-source spike's harness (ADR-QD-247, D-23): measures S1 to S5 against `evaluate`'s ground
 * truth and writes `.planning/phases/QD-125-policy-work/spike/results.json`. It judges nothing; the
 * verdict is computed from `criteria.json` and that file by a later plan, and no bound is read here.
 *
 * Outside `src`, run only by `pnpm --filter @qadi/devtools spike:replay`, deleted at the verdict.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import { describe, it } from "vitest";
import { diffTraces } from "@qadi/core";
import type { DecisionRecord, Policy } from "@qadi/core";
import { changesOf } from "../../src/model/OutcomeChange.ts";
import { negateLeaf } from "../../test/agreement/arbitraries.ts";
import { LEAF_QUESTIONS } from "../../test/agreement/corpus.ts";
import {
  builtToFailQuestions,
  corpusQuestions,
  draftsOf,
  erasedRecords,
  generatedQuestions,
  rng,
  singleLeafQuestions,
} from "./records.ts";
import { against, calibrate, replay, seedOf } from "./Source.ts";
import type { ReplayAnswer } from "./Source.ts";
import { truthOutcome, truthRecord, withheldOf } from "./truth.ts";
import type { SpikeQuestion } from "./truth.ts";

const CRITERIA_PATH = fileURLToPath(
  new URL("../../../../.planning/phases/QD-125-policy-work/spike/criteria.json", import.meta.url),
);
const RESULTS = fileURLToPath(
  new URL("../../../../.planning/phases/QD-125-policy-work/spike/results.json", import.meta.url),
);

interface Criterion {
  readonly id: string;
  readonly inputs?: Readonly<Record<string, unknown>>;
}
/** The seeds, counts and generators come from the committed criteria and from nowhere else. */
const CRITERIA: ReadonlyArray<Criterion> = JSON.parse(readFileSync(CRITERIA_PATH, "utf8")).criteria;
const inputsOf = (id: string): Readonly<Record<string, unknown>> => CRITERIA.find((one) => one.id === id)?.inputs ?? {};
const numberOf = (id: string, name: string): number => {
  const value = inputsOf(id)[name];
  if (typeof value !== "number") throw new Error(`criteria.json: ${id}.inputs.${name} is no number`);
  return value;
};
const SEEDS: ReadonlyArray<number> = (() => {
  const seeds = inputsOf("S1")["seeds"];
  if (!Array.isArray(seeds) || !seeds.every((seed): seed is number => typeof seed === "number")) {
    throw new Error("criteria.json: S1.inputs.seeds is no list of numbers");
  }
  return seeds;
})();
const GENERATED_PAIRS = numberOf("S1", "generated_pairs");
const DRAFTS_PER_RECORD = numberOf("S1", "drafts_per_record");
const ERASED_RECORDS = numberOf("S1", "erased_records");
const WITHHELD_RECORDS = numberOf("S1", "withheld_records");
const BUILT_TO_FAIL = numberOf("S2", "built_to_fail");

type Results = Record<string, Record<string, Record<string, unknown>>>;

/** `results["replay-source"][scope][name] = value`, in the order measured. */
const results: Results = { "replay-source": {} };

const put = (scope: string, name: string, value: unknown): void => {
  const candidate = (results["replay-source"] ??= {});
  (candidate[scope] ??= {})[name] = value;
};

const flush = (): void => writeFileSync(RESULTS, `${JSON.stringify(results, null, 2)}\n`);

const run = <A>(effect: Effect.Effect<A>): Promise<A> => Effect.runPromise(effect);

const answered = (answer: ReplayAnswer): boolean => answer._tag === "Same" || answer._tag === "Changed";

/** What `evaluate` says about a draft, in the timeline diff's change classes: `undefined` is no change. */
const truthKindOf = async (
  record: DecisionRecord,
  draft: Policy,
  question: SpikeQuestion,
): Promise<{ readonly kind: string | undefined; readonly failed: boolean }> => {
  if (record.outcome._tag !== "Decided") return { kind: undefined, failed: false };
  const outcome = await run(truthOutcome(draft, question));
  return { kind: changesOf(record.outcome, outcome)[0]?.kind, failed: outcome._tag === "Failed" };
};

/** The seed reproduces the record, judged by `evaluate` and not by `simulate`: the oracle for S2. */
const oracleCalibrated = async (record: DecisionRecord): Promise<boolean | undefined> => {
  const seeded = seedOf(record);
  if (seeded._tag === "Unreplayable") return undefined;
  const replayed = await run(truthOutcome(record.policy, { name: "oracle", policy: record.policy, input: seeded.seed }));
  return (
    replayed._tag === "Decided" &&
    diffTraces(seeded.recorded.decision.trace, replayed.decision.trace).length === 0 &&
    changesOf(seeded.recorded, replayed).length === 0
  );
};

interface Tally {
  records: number;
  calibrated: number;
  recordedFailure: number;
  doesNotReproduce: number;
  pairs: number;
  answeredPairs: number;
  same: number;
  changed: number;
  unrecordedLeaf: number;
  failedAnswers: number;
  failedWhereTruthDecided: number;
  misclassified: number;
  identityPairs: number;
  identityAnswered: number;
  identityMisclassified: number;
  uncalibratedAnswered: number;
  oracleDisagreements: number;
}
const tally = (): Tally => ({
  records: 0,
  calibrated: 0,
  recordedFailure: 0,
  doesNotReproduce: 0,
  pairs: 0,
  answeredPairs: 0,
  same: 0,
  changed: 0,
  unrecordedLeaf: 0,
  failedAnswers: 0,
  failedWhereTruthDecided: 0,
  misclassified: 0,
  identityPairs: 0,
  identityAnswered: 0,
  identityMisclassified: 0,
  uncalibratedAnswered: 0,
  oracleDisagreements: 0,
});

/**
 * One question through the source and the truth: calibrate once, then every draft, each compared
 * with `evaluate` on the true input. Adds to `into`, and answers how many pairs answered `Same` or `Changed`.
 */
const measure = async (
  question: SpikeQuestion,
  recordOf: DecisionRecord,
  drafts: ReadonlyArray<Policy>,
  into: Tally,
): Promise<number> => {
  into.records += 1;
  const calibration = await run(calibrate(recordOf));
  const oracle = await oracleCalibrated(recordOf);
  if (calibration._tag === "Calibrated") into.calibrated += 1;
  else if (calibration.reason._tag === "RecordedFailure") into.recordedFailure += 1;
  else if (calibration.reason._tag === "DoesNotReproduce") into.doesNotReproduce += 1;
  if (oracle !== undefined && oracle !== (calibration._tag === "Calibrated")) into.oracleDisagreements += 1;

  let answeredHere = 0;
  const judge = async (draft: Policy, identity: boolean): Promise<void> => {
    const answer: ReplayAnswer =
      calibration._tag === "Unreplayable"
        ? { _tag: "Unreplayable", reason: calibration.reason }
        : await run(against(calibration, draft));
    const truth = await truthKindOf(recordOf, draft, question);
    const wrong =
      (answer._tag === "Same" && truth.kind !== undefined) ||
      (answer._tag === "Changed" && answer.kind !== truth.kind);
    if (identity) into.identityPairs += 1;
    else into.pairs += 1;
    if (answered(answer)) {
      if (identity) into.identityAnswered += 1;
      else into.answeredPairs += 1;
      answeredHere += 1;
      if (oracle !== true) into.uncalibratedAnswered += 1;
      if (answer._tag === "Same") into.same += 1;
      else into.changed += 1;
    }
    if (wrong) {
      if (identity) into.identityMisclassified += 1;
      else into.misclassified += 1;
    }
    if (answer._tag === "Failed") {
      into.failedAnswers += 1;
      if (!truth.failed) into.failedWhereTruthDecided += 1;
    }
    if (answer._tag === "Unreplayable" && answer.reason._tag === "UnrecordedLeaf") into.unrecordedLeaf += 1;
  };
  await judge(recordOf.policy, true);
  for (const draft of drafts) await judge(draft, false);
  return answeredHere;
};

/** The records a seed contributes: the corpus whole, then its generated pairs. */
const streamOf = async (seed: number) => {
  const corpus = corpusQuestions();
  const generated = generatedQuestions(seed, GENERATED_PAIRS);
  const all = [...corpus, ...generated];
  const records = await Promise.all(all.map((question) => run(truthRecord(question))));
  return { corpus, generated, all, records };
};

const share = (part: number, whole: number): number => (whole === 0 ? 0 : part / whole);

describe("replay source: S1 to S3 over the corpus and the generated records", () => {
  it("measures soundness, calibration honesty and usefulness against evaluate", async () => {
    const generatedTally = tally();
    const corpusTally = tally();
    let refusedPairs = 0;
    let answeredOnRefused = 0;
    let erasedMade = 0;
    let withheldMade = 0;
    let failedStreamPairs = 0;
    const builtVerified: Array<number> = [];
    const builtRefused: Array<number> = [];
    const builtGenerated: Array<number> = [];
    let builtUncalibratedAnswered = 0;

    for (const seed of SEEDS) {
      const pick = rng(seed + 1);
      const stream = await streamOf(seed);
      for (const [index, question] of stream.all.entries()) {
        const record = stream.records[index];
        if (record === undefined) continue;
        const drafts = draftsOf(question, pick, DRAFTS_PER_RECORD).map((one) => one.policy);
        const inCorpus = index < stream.corpus.length;
        const answeredHere = await measure(question, record, drafts, inCorpus ? corpusTally : generatedTally);
        if (record.outcome._tag === "Failed") {
          failedStreamPairs += drafts.length + 1;
          answeredOnRefused += answeredHere;
        }
      }

      // Withheld: the first records of the stream, reduced to what a total redaction keeps.
      let withheld = 0;
      for (const [index, question] of stream.generated.entries()) {
        if (withheld >= WITHHELD_RECORDS) break;
        const record = stream.records[stream.corpus.length + index];
        if (record === undefined) continue;
        const reduced = withheldOf(record);
        const drafts = draftsOf(question, pick, DRAFTS_PER_RECORD).map((one) => one.policy);
        const calibration = await run(calibrate(reduced));
        for (const draft of [reduced.policy, ...drafts]) {
          const answer: ReplayAnswer =
            calibration._tag === "Unreplayable"
              ? { _tag: "Unreplayable", reason: calibration.reason }
              : await run(against(calibration, draft));
          refusedPairs += 1;
          if (answered(answer)) answeredOnRefused += 1;
        }
        withheld += 1;
      }
      withheldMade += withheld;

      // Erased: the sink's own projection took some of the resource out.
      const erased = await erasedRecords(stream.generated, ERASED_RECORDS);
      for (const { question, record } of erased) {
        const drafts = draftsOf(question, pick, DRAFTS_PER_RECORD).map((one) => one.policy);
        const calibration = await run(calibrate(record));
        for (const draft of [record.policy, ...drafts]) {
          const answer: ReplayAnswer =
            calibration._tag === "Unreplayable"
              ? { _tag: "Unreplayable", reason: calibration.reason }
              : await run(against(calibration, draft));
          refusedPairs += 1;
          if (answered(answer)) answeredOnRefused += 1;
        }
      }
      erasedMade += erased.length;

      // S2: records built to fail calibration, each verified by evaluate, not assumed.
      const built = builtToFailQuestions(seed, BUILT_TO_FAIL * 4);
      let verified = 0;
      let refused = 0;
      let generated = 0;
      for (const question of built) {
        if (verified >= BUILT_TO_FAIL) break;
        generated += 1;
        const record = await run(truthRecord(question));
        const oracle = await oracleCalibrated(record);
        if (oracle !== false) continue;
        verified += 1;
        const calibration = await run(calibrate(record));
        if (calibration._tag === "Unreplayable" && calibration.reason._tag === "DoesNotReproduce") refused += 1;
        for (const draft of [record.policy, ...draftsOf(question, pick, DRAFTS_PER_RECORD).map((one) => one.policy)]) {
          const answer: ReplayAnswer =
            calibration._tag === "Unreplayable"
              ? { _tag: "Unreplayable", reason: calibration.reason }
              : await run(against(calibration, draft));
          if (answered(answer)) builtUncalibratedAnswered += 1;
        }
      }
      builtVerified.push(verified);
      builtRefused.push(refused);
      builtGenerated.push(generated);
    }

    // S1.
    put("all", "misclassified_pairs", generatedTally.misclassified + corpusTally.misclassified);
    put("all", "answered_on_refused_records", answeredOnRefused);
    // S2.
    put("all", "uncalibrated_answered", generatedTally.uncalibratedAnswered + corpusTally.uncalibratedAnswered + builtUncalibratedAnswered);
    put("built_to_fail", "built_to_fail_counted", Math.min(...builtVerified));

    // S3: the share of generated records that calibrate, and the pairs answered.
    put("all", "calibrated_share", share(generatedTally.calibrated, generatedTally.records));
    put(
      "pairs",
      "answered_share",
      share(generatedTally.answeredPairs + corpusTally.answeredPairs, generatedTally.pairs + corpusTally.pairs),
    );

    // S3 per leaf kind: the allowed and the denied single-leaf questions, the weaker of the two.
    const kinds = ["HasPermission", "HasRole", "HasAction", "HasRelationship", "HasActed", "HasNotActed", "HasSignature", "HasResourceAttribute", "HasAttribute", "HasCustom"];
    for (const tag of kinds) {
      for (const wired of [true, false]) {
        let allowed = 0;
        let allowedCalibrated = 0;
        let denied = 0;
        let deniedCalibrated = 0;
        let failed = 0;
        for (const seed of SEEDS) {
          for (const question of singleLeafQuestions(tag, seed, 40, wired)) {
            const record = await run(truthRecord(question));
            if (record.outcome._tag !== "Decided") {
              failed += 1;
              continue;
            }
            const calibration = await run(calibrate(record));
            const holds = calibration._tag === "Calibrated";
            if (record.outcome.decision._tag === "Allow") {
              allowed += 1;
              if (holds) allowedCalibrated += 1;
            } else {
              denied += 1;
              if (holds) deniedCalibrated += 1;
            }
          }
        }
        const weaker = Math.min(share(allowedCalibrated, allowed), share(deniedCalibrated, denied));
        // The corpus' own questions state the rows their ports read, so that reading is the one judged.
        if (wired) put(tag, "calibrated_share", weaker);
        put("detail", `${tag}_${wired ? "single_leaf" : "single_leaf_unwired_ports"}`, {
          calibrated_share_weaker_variant: weaker,
          allowed,
          allowed_calibrated: allowedCalibrated,
          denied,
          denied_calibrated: deniedCalibrated,
          left_out_failed_questions: failed,
        });
      }
    }

    // What the numbers above are made of, for the reader of the verdict.
    put("detail", "seeds", SEEDS);
    put("detail", "generated_records", generatedTally);
    put("detail", "corpus_records", corpusTally);
    put("detail", "calibrated_share_with_corpus", share(generatedTally.calibrated + corpusTally.calibrated, generatedTally.records + corpusTally.records));
    put("detail", "answered_share_identity_draft", share(generatedTally.identityAnswered, generatedTally.identityPairs));
    put("detail", "refused_pairs_erased_and_withheld", refusedPairs);
    put("detail", "erased_records", erasedMade);
    put("detail", "withheld_records", withheldMade);
    put("detail", "failed_stream_pairs", failedStreamPairs);
    put("detail", "built_to_fail_generated_per_seed", builtGenerated);
    put("detail", "built_to_fail_verified_per_seed", builtVerified);
    put("detail", "built_to_fail_refused_per_seed", builtRefused);
    flush();
  });
});

describe("replay source: one record end to end", () => {
  it("evaluates, records, seeds, calibrates, runs a draft and compares with the truth", async () => {
    const question: SpikeQuestion = {
      name: LEAF_QUESTIONS.HasRole.name,
      policy: LEAF_QUESTIONS.HasRole.policy,
      input: LEAF_QUESTIONS.HasRole.input,
    };
    const draft = Option.getOrThrow(negateLeaf(question.policy, question.input));
    const record = await run(truthRecord(question));
    const answer = await run(replay(record, draft));
    const truth = await truthKindOf(record, draft, question);
    put("detail", "tracer_answer", answer._tag === "Changed" ? `Changed:${answer.kind}` : answer._tag);
    put("detail", "tracer_truth", truth.kind === undefined ? "Same" : `Changed:${truth.kind}`);
    flush();
  });
});
