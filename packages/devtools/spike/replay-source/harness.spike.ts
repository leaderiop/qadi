/**
 * The replay-source spike's harness (ADR-QD-247, D-23): measures S1 to S5 against `evaluate`'s ground
 * truth and writes `.planning/phases/QD-125-policy-work/spike/results.json`. It judges nothing; the
 * verdict is computed from `criteria.json` and that file by a later plan, and no bound is read here.
 *
 * Outside `src`, run only by `pnpm --filter @qadi/devtools spike:replay`, deleted at the verdict.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import { describe, it } from "vitest";
import { allOf, anyOf, denyWhen, diffTraces, eq, hasPermission, hasResourceAttribute, hasRole, literal, obligation, obliged, permitWhen, rules } from "@qadi/core";
import type { DecisionRecord, Policy } from "@qadi/core";
import { changesOf } from "../../src/model/OutcomeChange.ts";
import { inputArb, negateLeaf, WEAKENINGS } from "../../test/agreement/arbitraries.ts";
import * as FastCheck from "fast-check";
import { read as readPermission } from "../../test/helpers.ts";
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

// ---------------------------------------------------------------------------
// S4: no second evaluator
// ---------------------------------------------------------------------------

const HERE = fileURLToPath(new URL(".", import.meta.url));
const POLICY_WALK_SCAN = fileURLToPath(new URL("../../../../scripts/lib/policy-walk-scan.mjs", import.meta.url));

/** The identifiers the house-style script's policy-walk scan counts in these sources, read as it reads them. */
const policyWalkIdentifiers = (sources: ReadonlyArray<string>): ReadonlyArray<number> => {
  const scratch = mkdtempSync(join(tmpdir(), "replay-spike-policy-walk-"));
  try {
    const names = sources.map((_, index) => `f${String(index)}.ts`);
    sources.forEach((text, index) => writeFileSync(join(scratch, `f${String(index)}.ts`), text));
    writeFileSync(
      join(scratch, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { noEmit: true, noResolve: true, types: [], allowImportingTsExtensions: true, jsx: "preserve" },
        files: names,
      }),
    );
    const out = execFileSync(process.execPath, [POLICY_WALK_SCAN, scratch, ...names], {
      encoding: "utf8",
      timeout: 120_000,
    });
    return (JSON.parse(out) as ReadonlyArray<{ readonly count: number }>).map(({ count }) => count);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
};

/** Source text with comments and the text of strings blanked, so a name in either counts for nothing. */
const codeOf = (text: string): string =>
  text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1")
    .replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/g, '""');

describe("replay source: S4, no second evaluator", () => {
  it("counts policy-walk identifiers in the source module and evaluate outside the ground truth", () => {
    const sourceText = readFileSync(join(HERE, "Source.ts"), "utf8");
    // A planted violation the scan must count, so a count of zero is a reading and not a dead scan.
    const planted = "export const n = foldPolicyCases(p, cases);\n";
    const [source, control] = policyWalkIdentifiers([sourceText, planted]);
    put("source_module", "policy_walk_identifiers", source);
    put("detail", "policy_walk_scan_control_counts_planted_violation", control === 1);

    const word = new RegExp(`\\b${["eval", "uate"].join("")}\\b`, "g");
    const outside = readdirSync(HERE)
      .filter((file) => file.endsWith(".ts") && file !== "truth.ts")
      .map((file) => (codeOf(readFileSync(join(HERE, file), "utf8")).match(word) ?? []).length);
    put(
      "harness",
      "evaluate_imports_outside_ground_truth",
      outside.reduce((total, count) => total + count, 0),
    );
    flush();
  });
});

// ---------------------------------------------------------------------------
// S5: cost
// ---------------------------------------------------------------------------

const S5_RECORDS = numberOf("S5", "records");
const S5_RUNS = numberOf("S5", "runs");
const S5_MAX_CHUNK = numberOf("S5", "max_chunk");

const audit = obligation("audit", { level: 1 });

/** One policy of the corpus' vocabulary with a table, a duty and four kinds of leaf: what a base revision looks like. */
const BASE = rules(
  [
    denyWhen(hasRole("banned")),
    permitWhen(
      obliged(
        audit,
        allOf([
          anyOf([hasRole("editor"), hasRole("admin")]),
          hasPermission(readPermission),
          hasResourceAttribute("status", eq(literal("open"))),
        ]),
      ),
    ),
  ],
  { combining: "FirstApplicable" },
);

const percentile95 = (values: ReadonlyArray<number>): number => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(0.95 * sorted.length) - 1)] ?? 0;
};

/** `f` over the items in chunks, each timed, with a frame of `Effect.yieldNow` between chunks. */
const chunked = <A, B>(
  items: ReadonlyArray<A>,
  size: number,
  f: (item: A) => Effect.Effect<B>,
): Effect.Effect<{ readonly done: ReadonlyArray<B>; readonly chunkMs: ReadonlyArray<number> }> =>
  Effect.gen(function* () {
    const done: Array<B> = [];
    const chunkMs: Array<number> = [];
    for (let at = 0; at < items.length; at += size) {
      const [elapsed, part] = yield* Effect.timed(Effect.forEach(items.slice(at, at + size), f));
      chunkMs.push(Duration.toMillis(elapsed));
      done.push(...part);
      yield* Effect.yieldNow;
    }
    return { done, chunkMs };
  });

describe("replay source: S5, 5,000 records against one draft", () => {
  it("measures the end-to-end time and the chunk times of both passes", async () => {
    const seed = SEEDS[0] ?? 0;
    const inputs = FastCheck.sample(inputArb, { seed, numRuns: S5_RECORDS });
    const questions: ReadonlyArray<SpikeQuestion> = inputs.map((input, index) => ({
      name: `cost-${String(index)}`,
      policy: BASE,
      input,
    }));
    const records = await Promise.all(questions.map((question) => run(truthRecord(question))));
    const draft = Option.getOrThrow(WEAKENINGS.DropAllOfPart(BASE, { subject: { id: "alice" } }));

    const once = (size: number) =>
      Effect.gen(function* () {
        const [total, passes] = yield* Effect.timed(
          Effect.gen(function* () {
            const first = yield* chunked(records, size, calibrate);
            const calibrated = first.done.filter((one) => one._tag === "Calibrated");
            const second = yield* chunked(calibrated, size, (one) => against(one, draft));
            return { first, second, calibrated: calibrated.length };
          }),
        );
        const chunkMs = [...passes.first.chunkMs, ...passes.second.chunkMs];
        return { totalMs: Duration.toMillis(total), p95: percentile95(chunkMs), chunks: chunkMs.length, calibrated: passes.calibrated };
      });

    // The chunk size: 25, 50 and 100 once each, the lowest p95 kept, the largest of a tie.
    const sizes = [25, 50, 100].filter((size) => size <= S5_MAX_CHUNK);
    const tried: Array<{ readonly size: number; readonly p95: number; readonly totalMs: number }> = [];
    for (const size of sizes) {
      const one = await run(once(size));
      tried.push({ size, p95: one.p95, totalMs: one.totalMs });
    }
    const lowest = Math.min(...tried.map(({ p95 }) => p95));
    const chunkSize = Math.max(...tried.filter(({ p95 }) => p95 === lowest).map(({ size }) => size));

    const counted: Array<{ readonly totalMs: number; readonly p95: number; readonly chunks: number; readonly calibrated: number }> = [];
    for (let index = 0; index < S5_RUNS; index += 1) counted.push(await run(once(chunkSize)));

    const totals = counted.map(({ totalMs }) => totalMs).sort((a, b) => a - b);
    put("median_of_3_runs", "end_to_end_median_ms", totals[Math.floor(totals.length / 2)]);
    put("slowest_chunk", "chunk_p95_ms", Math.max(...counted.map(({ p95 }) => p95)));
    put("harness", "chunk_size", chunkSize);
    put("detail", "s5_chunk_sizes_tried", tried);
    put("detail", "s5_counted_runs", counted);
    put("detail", "s5_records", S5_RECORDS);
    flush();
  });
});
