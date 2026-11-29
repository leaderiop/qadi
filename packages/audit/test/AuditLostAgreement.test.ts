/**
 * Pins that whether an audit entry was lost is one answer, however it is read.
 *
 * On the phase base three mappings decided it independently (the durability, the lost word, the line level),
 * agreeing by accident. This file is green before 48-04 merges them into one row and after. Its warning leg
 * covers only the unwritten leaves, because `Written.CommitFailed`, `Written.CommitShed` and `Refused` also warn without being lost.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import { AuditPortReply } from "../src/AuditPortReply.ts";
import { durabilityOf } from "../src/AuditWriteOutcome.ts";
import type { Durability } from "../src/AuditWriteOutcome.ts";
import type { StagingLabel } from "../src/AuditWriteReport.ts";
import type { ExitSpec } from "./driveExit.ts";
import { driveExit } from "./driveExit.ts";
import type { LeafPath } from "./observeLeaf.ts";
import { LEAF_PATHS, observeLeaf } from "./observeLeaf.ts";

/** Each leaf, keyed by it so dropping one is a compile error: whether it loses the entry, and whether it is unwritten. */
const LEAVES: { readonly [P in LeafPath]: { readonly lost: boolean; readonly unwritten: boolean } } = {
  Refused: { lost: false, unwritten: false },
  "Written.NotWired": { lost: false, unwritten: false },
  "Written.StageFailed": { lost: false, unwritten: false },
  "Written.Committed": { lost: false, unwritten: false },
  "Written.CommitFailed": { lost: false, unwritten: false },
  "WriteFailed.NotWired": { lost: true, unwritten: true },
  "WriteFailed.Staged": { lost: false, unwritten: true },
  "WriteFailed.StageFailed": { lost: true, unwritten: true },
  "Skipped.NotWired": { lost: true, unwritten: true },
  "Skipped.Staged": { lost: false, unwritten: true },
  "Skipped.StageFailed": { lost: true, unwritten: true },
  "Written.StageShed": { lost: false, unwritten: false },
  "Written.CommitShed": { lost: false, unwritten: false },
  "WriteFailed.StageShed": { lost: true, unwritten: true },
  "Skipped.StageShed": { lost: true, unwritten: true },
};

const ALL: ReadonlyArray<LeafPath> = LEAF_PATHS;
const UNWRITTEN: ReadonlyArray<LeafPath> = ALL.filter((leaf) => LEAVES[leaf].unwritten);

it("the lists cover the fifteen leaves, eight of them unwritten", () => {
  assert.strictEqual(new Set(ALL).size, 15);
  assert.strictEqual(UNWRITTEN.length, 8);
});

describe("durability, the lost counter and the span agree on every leaf (D-06)", () => {
  for (const leaf of ALL) {
    it.effect(`${leaf}: lost is ${LEAVES[leaf].lost} by durability, counter and span`, () =>
      Effect.gen(function* () {
        const o = yield* observeLeaf(leaf, { onRefused: false });
        const lostMoved =
          o.counters["lost.write_failed.not_wired"] +
          o.counters["lost.write_failed.failed"] +
          o.counters["lost.skipped_open.not_wired"] +
          o.counters["lost.skipped_open.failed"] +
          o.counters["lost.write_failed.shed"] +
          o.counters["lost.skipped_open.shed"];
        assert.strictEqual(durabilityOf(o.outcome) === "Lost", LEAVES[leaf].lost);
        assert.strictEqual(lostMoved, LEAVES[leaf].lost ? 1 : 0);
        assert.strictEqual(o.span["qadi.audit.durability"] === "Lost", LEAVES[leaf].lost);
      }),
    );
  }
});

describe("over the eight unwritten leaves, a warning is exactly a lost entry", () => {
  for (const leaf of UNWRITTEN) {
    it.effect(`${leaf}: one line, a warning exactly when the entry is lost`, () =>
      Effect.gen(function* () {
        const o = yield* observeLeaf(leaf, { onRefused: false });
        assert.strictEqual(o.lines.length, 1);
        assert.strictEqual(o.lines[0]?.level === "Warn", LEAVES[leaf].lost);
      }),
    );
  }
});

describe("three leaves warn without losing the entry", () => {
  it.effect("Written.CommitFailed: warns, durability Trail, no lost counter", () =>
    Effect.gen(function* () {
      const o = yield* observeLeaf("Written.CommitFailed", { onRefused: false });
      assert.deepStrictEqual(
        o.lines.map((l) => l.level),
        ["Warn"],
      );
      assert.strictEqual(durabilityOf(o.outcome), "Trail");
      assert.strictEqual(o.span["qadi.audit.durability"], "Trail");
      assert.strictEqual(o.counters["lost.write_failed.not_wired"], 0);
      assert.strictEqual(o.counters["lost.write_failed.failed"], 0);
      assert.strictEqual(o.counters["lost.skipped_open.not_wired"], 0);
      assert.strictEqual(o.counters["lost.skipped_open.failed"], 0);
      assert.strictEqual(o.counters["lost.write_failed.shed"], 0);
      assert.strictEqual(o.counters["lost.skipped_open.shed"], 0);
    }));

  it.effect("Written.CommitShed: warns, durability Trail, no lost counter", () =>
    Effect.gen(function* () {
      const o = yield* observeLeaf("Written.CommitShed", { onRefused: false });
      assert.deepStrictEqual(
        o.lines.map((l) => l.level),
        ["Warn"],
      );
      assert.strictEqual(durabilityOf(o.outcome), "Trail");
      assert.strictEqual(o.span["qadi.audit.durability"], "Trail");
      assert.strictEqual(o.counters["lost.write_failed.not_wired"], 0);
      assert.strictEqual(o.counters["lost.write_failed.failed"], 0);
      assert.strictEqual(o.counters["lost.skipped_open.not_wired"], 0);
      assert.strictEqual(o.counters["lost.skipped_open.failed"], 0);
      assert.strictEqual(o.counters["lost.write_failed.shed"], 0);
      assert.strictEqual(o.counters["lost.skipped_open.shed"], 0);
    }));

  it.effect("Refused: warns through core's report, durability Refused, no lost counter", () =>
    Effect.gen(function* () {
      const o = yield* observeLeaf("Refused", { onRefused: false });
      assert.deepStrictEqual(
        o.lines.map((l) => l.level),
        ["Warn"],
      );
      assert.strictEqual(durabilityOf(o.outcome), "Refused");
      assert.strictEqual(o.span["qadi.audit.durability"], "Refused");
      assert.strictEqual(o.counters["lost.write_failed.not_wired"], 0);
      assert.strictEqual(o.counters["lost.write_failed.failed"], 0);
      assert.strictEqual(o.counters["lost.skipped_open.not_wired"], 0);
      assert.strictEqual(o.counters["lost.skipped_open.failed"], 0);
      assert.strictEqual(o.counters["lost.write_failed.shed"], 0);
      assert.strictEqual(o.counters["lost.skipped_open.shed"], 0);
    }));
});

type Trail = "written" | "write failed" | "shed";
type Staging = "not wired" | "committed" | "stage failed" | "stage shed" | "commit failed" | "commit shed";

interface MatrixRow {
  readonly trail: Trail;
  readonly staging: Staging;
  readonly path: string;
  readonly durability: Durability;
  /** The staging words whose counters moved, in label order. */
  readonly words: ReadonlyArray<StagingLabel>;
  /** The `after/staging` pairs the lost-entry counter moved for. */
  readonly lost: ReadonlyArray<string>;
  /** The level of the one line, or `undefined` for none. */
  readonly level: "Warn" | "Info" | undefined;
  readonly stageCalls: number;
  readonly commitCalls: number;
}

const ok = AuditPortReply.Ok();
const stageFails = AuditPortReply.Fail({ cause: "stage offline" });
const writeFails = AuditPortReply.Fail({ cause: "write offline" });
const commitFails = AuditPortReply.Fail({ cause: "commit offline" });

const base: ExitSpec = {
  wired: false,
  open: false,
  encode: "ok",
  stage: ok,
  write: ok,
  commit: ok,
  shed: "none",
};

/**
 * How one trail outcome meets one staging outcome. For an unwritten trail the three commit columns share
 * the stage-succeeds spec, because a commit never runs after an unwritten trail: the commit-shed column
 * has no breaker to open mid-write there, so it is the same scene with `shed: "none"`.
 */
const specOf = (trail: Trail, staging: Staging): ExitSpec => {
  const withTrail: ExitSpec = trail === "written" ? base : trail === "write failed" ? { ...base, write: writeFails } : { ...base, open: true };
  return Match.value(staging).pipe(
    Match.when("not wired", () => withTrail),
    Match.when("committed", () => ({ ...withTrail, wired: true })),
    Match.when("stage failed", () => ({ ...withTrail, wired: true, stage: stageFails })),
    Match.when("stage shed", () => ({ ...withTrail, wired: true, shed: "stage" as const })),
    Match.when("commit failed", () => ({ ...withTrail, wired: true, commit: commitFails })),
    Match.when("commit shed", () => ({ ...withTrail, wired: true, shed: trail === "written" ? ("commit" as const) : ("none" as const) })),
    Match.exhaustive,
  );
};

const row = (
  trail: Trail,
  staging: Staging,
  path: string,
  durability: Durability,
  words: ReadonlyArray<StagingLabel>,
  lost: ReadonlyArray<string>,
  level: MatrixRow["level"],
  calls: { readonly stage: number; readonly commit: number },
): MatrixRow => ({ trail, staging, path, durability, words, lost, level, stageCalls: calls.stage, commitCalls: calls.commit });

const MATRIX: ReadonlyArray<MatrixRow> = [
  row("written", "not wired", "Written.NotWired", "Trail", [], [], undefined, { stage: 0, commit: 0 }),
  row("written", "committed", "Written.Committed", "Trail", ["staged"], [], undefined, { stage: 1, commit: 1 }),
  row("written", "stage failed", "Written.StageFailed", "Trail", ["failed"], [], undefined, { stage: 1, commit: 0 }),
  row("written", "stage shed", "Written.StageShed", "Trail", ["stage_shed"], [], undefined, { stage: 0, commit: 0 }),
  row("written", "commit failed", "Written.CommitFailed", "Trail", ["staged", "commit_failed"], [], "Warn", { stage: 1, commit: 1 }),
  row("written", "commit shed", "Written.CommitShed", "Trail", ["staged", "commit_shed"], [], "Warn", { stage: 1, commit: 0 }),
  row("write failed", "not wired", "WriteFailed.NotWired", "Lost", [], ["write_failed/not_wired"], "Warn", { stage: 0, commit: 0 }),
  row("write failed", "committed", "WriteFailed.Staged", "StagingOnly", ["staged"], [], "Info", { stage: 1, commit: 0 }),
  row("write failed", "stage failed", "WriteFailed.StageFailed", "Lost", ["failed"], ["write_failed/failed"], "Warn", { stage: 1, commit: 0 }),
  row("write failed", "stage shed", "WriteFailed.StageShed", "Lost", ["stage_shed"], ["write_failed/shed"], "Warn", { stage: 0, commit: 0 }),
  row("write failed", "commit failed", "WriteFailed.Staged", "StagingOnly", ["staged"], [], "Info", { stage: 1, commit: 0 }),
  row("write failed", "commit shed", "WriteFailed.Staged", "StagingOnly", ["staged"], [], "Info", { stage: 1, commit: 0 }),
  row("shed", "not wired", "Skipped.NotWired", "Lost", ["skipped_open"], ["skipped_open/not_wired"], "Warn", { stage: 0, commit: 0 }),
  row("shed", "committed", "Skipped.Staged", "StagingOnly", ["staged"], [], "Info", { stage: 1, commit: 0 }),
  row("shed", "stage failed", "Skipped.StageFailed", "Lost", ["failed_open"], ["skipped_open/failed"], "Warn", { stage: 1, commit: 0 }),
  row("shed", "stage shed", "Skipped.StageShed", "Lost", ["stage_shed"], ["skipped_open/shed"], "Warn", { stage: 0, commit: 0 }),
  row("shed", "commit failed", "Skipped.Staged", "StagingOnly", ["staged"], [], "Info", { stage: 1, commit: 0 }),
  row("shed", "commit shed", "Skipped.Staged", "StagingOnly", ["staged"], [], "Info", { stage: 1, commit: 0 }),
];

const STAGING_ORDER: ReadonlyArray<StagingLabel> = [
  "staged",
  "failed",
  "skipped_open",
  "failed_open",
  "commit_failed",
  "stage_shed",
  "commit_shed",
];

describe("every trail outcome against every staging outcome (ADR-QD-219)", () => {
  it("the table has eighteen rows over fourteen distinct paths, each pairing once", () => {
    assert.strictEqual(MATRIX.length, 18);
    assert.strictEqual(new Set(MATRIX.map((r) => r.path)).size, 14);
    assert.strictEqual(new Set(MATRIX.map((r) => `${r.trail}/${r.staging}`)).size, 18);
  });

  for (const r of MATRIX) {
    it.effect(`${r.trail} × ${r.staging}: ${r.path}`, () =>
      Effect.gen(function* () {
        const o = yield* driveExit(specOf(r.trail, r.staging));
        const outcome = o.outcome;
        assert.notStrictEqual(outcome._tag, "Refused");
        if (outcome._tag === "Refused") return;
        assert.strictEqual(`${outcome._tag}.${outcome.staging._tag}`, r.path);
        assert.strictEqual(durabilityOf(outcome), r.durability);
        assert.deepStrictEqual(
          STAGING_ORDER.filter((word) => o.staging[word] > 0),
          r.words,
        );
        assert.deepStrictEqual(o.lostLabels, r.lost);
        assert.deepStrictEqual(
          o.logs.map((l) => l.level),
          r.level === undefined ? [] : [r.level],
        );
        assert.strictEqual(o.hookCalls, 1);
        assert.strictEqual(outcome.entry.record.evaluationId, "target");
        assert.strictEqual(o.stageCalls, r.stageCalls);
        assert.strictEqual(o.commitCalls, r.commitCalls);
        if (r.trail !== "written") assert.strictEqual(o.commitCalls, 0);
      }),
    );
  }
});
