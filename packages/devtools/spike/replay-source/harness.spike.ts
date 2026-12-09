/**
 * The replay-source spike's harness (ADR-QD-247, D-23): measures S1 to S5 against `evaluate`'s ground
 * truth and writes `.planning/phases/QD-125-policy-work/spike/results.json`. It judges nothing; the
 * verdict is computed from `criteria.json` and that file by a later plan, and no bound is read here.
 *
 * Outside `src`, run only by `pnpm --filter @qadi/devtools spike:replay`, deleted at the verdict.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import { describe, it } from "vitest";
import { changesOf } from "../../src/model/OutcomeChange.ts";
import { negateLeaf } from "../../test/agreement/arbitraries.ts";
import { LEAF_QUESTIONS } from "../../test/agreement/corpus.ts";
import { replay } from "./Source.ts";
import { truthOutcome, truthRecord } from "./truth.ts";
import type { SpikeQuestion } from "./truth.ts";

const RESULTS = fileURLToPath(
  new URL("../../../../.planning/phases/QD-125-policy-work/spike/results.json", import.meta.url),
);

type Results = Record<string, Record<string, Record<string, unknown>>>;

/** `results["replay-source"][scope][name] = value`, in the order measured. */
const results: Results = { "replay-source": {} };

const put = (scope: string, name: string, value: unknown): void => {
  const candidate = (results["replay-source"] ??= {});
  (candidate[scope] ??= {})[name] = value;
};

const flush = (): void => writeFileSync(RESULTS, `${JSON.stringify(results, null, 2)}\n`);

describe("replay source: one record end to end", () => {
  it("evaluates, records, seeds, calibrates, runs a draft and compares with the truth", async () => {
    const question: SpikeQuestion = {
      name: LEAF_QUESTIONS.HasRole.name,
      policy: LEAF_QUESTIONS.HasRole.policy,
      input: LEAF_QUESTIONS.HasRole.input,
    };
    const draft = Option.getOrThrow(negateLeaf(question.policy, question.input));
    const record = await Effect.runPromise(truthRecord(question));
    const answer = await Effect.runPromise(replay(record, draft));
    const truth = await Effect.runPromise(truthOutcome(draft, question));
    const truthKind =
      record.outcome._tag === "Decided" ? changesOf(record.outcome, truth)[0]?.kind : undefined;
    put("detail", "tracer_answer", answer._tag === "Changed" ? `Changed:${answer.kind}` : answer._tag);
    put("detail", "tracer_truth", truthKind === undefined ? "Same" : `Changed:${truthKind}`);
    flush();
  });
});
