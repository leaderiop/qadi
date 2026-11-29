---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
plan: 14
subsystem: core
tags: [readLeaf, LEAF_READS, keyed-read, PortAccess, landed, m-keyed]
status: complete
requires:
  - 98-10 (bench/keyed-read.patch, bench/keyed-read-tests.patch, spike/keyed-read.files, the moved-test map of 98-SPIKE.md)
  - 98-13 (the committed verdict, verdict: lands)
provides:
  - "LEAF_READS, its builder and readLeaf in packages/core/src/PortAccess.ts; the five read exports deleted, not aliased"
  - "Walk.ts and Predicate.ts read every port leaf through readLeaf"
  - "The leaf-tag table of PortAccess.test.ts and the re-expressed pins of PortAccess.tst.ts"
  - "The keyed commit's proof block, its madge line and variant m-keyed seen failing"
affects:
  - 98-15 to 98-19 (they run the lands branch)
  - 98-16 (ADR-QD-211 and the ADR-QD-109 note on a pass; the stale mentions listed below)
  - 98-19 (two judge defects to correct, and the earlier-phase ledger to reconcile)
tech-stack:
  added: []
  patterns:
    - "One module-scope table keyed by the leaf's tag, each entry its port's own Effect.fn, reached through one accessor"
key-files:
  created: []
  modified:
    - packages/core/src/PortAccess.ts
    - packages/core/src/Walk.ts
    - packages/core/src/Predicate.ts
    - packages/core/test/PortAccess.test.ts
    - packages/core/test/PortAccess.tst.ts
    - packages/core/test/DecisionHistory.test.ts
    - packages/core/test/LeafRowAgreement.test.ts
    - packages/core/test/MissingResourceName.test.ts
    - packages/core/test/PortFacts.characterisation.test.ts
    - packages/core/test/PortRemote.test.ts
    - packages/core/test/SignatureHistory.test.ts
    - features/features/port-calls/port-calls.steps.test.ts
    - scripts/check-house-style.mjs
    - AGENTS.md
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-ROWS.md
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-COMMITS.md
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-RED-EVIDENCE.md
key-decisions:
  - "The five moved PortAccess.test.ts titles name as their moved target the describe that holds the leaf-tag table, because the rows' assertions live in the table, not in the row.title call"
  - "The keyed commit's proof block was appended from proof --record's own computed step lines, because its self-verdict refuses every code commit after the fix commit (a judge defect for plan 19's judge-correction row); plain proof passes on it"
requirements: [LREAD-02, LREAD-04, WX-04, WX-06]
requirements-completed: []
estimate:
  tokens: 110000
actuals:
  tokens: 34996
  tasks: 3
  commits: 2
plan_head_before: ed3286c74a30f6055e66af6819842b2870b20945
plan_head_after: 4720fbd0fe7c81c7b54438a2208fce9cdfdb463c
coverage:
  - id: D1
    description: "The keyed commit ca6c3270 is bench/keyed-read.patch and bench/keyed-read-tests.patch byte for byte; build, the core and http suites, both tstyche passes and pnpm lint pass"
    requirement: LREAD-02
    verification:
      - kind: other
        ref: "node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs landed keyed"
        status: pass
      - kind: unit
        ref: "pnpm exec vitest run --project core --project http: 3552 passed"
        status: pass
      - kind: other
        ref: "node scripts/run-tstyche.mjs (both passes, 87 files); pnpm lint; pnpm build"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every base pin of PortAccess.tst.ts maps to a readLeaf pin of equal expectation, and the ledger sets every changed base title's fate"
    requirement: LREAD-04
    verification:
      - kind: other
        ref: "98-check.mjs typing --variant packages/core/test/PortAccess.tst.ts"
        status: pass
      - kind: other
        ref: "98-check.mjs rows, shape, names, net-held, scan-ids, scan-forbidden, unchanged"
        status: pass
    human_judgment: false
  - id: D3
    description: "The keyed commit is proven (8 steps, api-surface 946, surface-diff equal) and has its madge line (244 files, no cycle); m-keyed is seen failing; the proof commit holds exactly its two files"
    requirement: WX-06
    verification:
      - kind: other
        ref: "98-check.mjs proof; circular; evidence --plan 14 m-keyed; commit \"docs(98-14): record the keyed read's proof\" <two paths>"
        status: pass
    human_judgment: false
duration: 9min
completed: 2026-11-29
---

# Phase 98 Plan 14: The Keyed Read Landed Summary

**Every port leaf is now read through `LEAF_READS`, one table keyed by the leaf's tag, through one accessor, `readLeaf`. The five read exports are gone. The keyed commit `ca6c3270` is the two measured patches byte for byte.**

## The verdict and the branch

The committed record's line, verbatim (98-BENCH.md at `733a2371`):

```text
verdict: lands
```

Branch taken: `lands`. Tasks 1, 2 and 3 ran.

## Performance

- **Duration:** about 9 min
- **Started:** 2026-11-29T15:31:22Z
- **Completed:** 2026-11-29T15:40:27Z
- **Tasks:** 3
- **Files modified:** 14 outside `.planning/`, plus the three ledgers

## Accomplishments

- **The keyed commit.** `ca6c3270`, `refactor(98-14): read every port leaf through one table keyed by its tag`.
  - Made by `git apply --binary bench/keyed-read.patch` and then `git apply --binary bench/keyed-read-tests.patch`. Both SHA-256 sums matched their sidecars first.
  - Staged: the three `packages/core/src` files, the 12 other paths `spike/keyed-read.files` lists, and `98-ROWS.md`. Nothing else.
  - `landed keyed`: "the keyed commit is its two recorded patches byte for byte".
- **Ledger.** All eight edited ledger files had base-title blocks, so no block was added. `MissingResourceName.test.ts` is new since `phase_base` and its titles did not change.
  - 245 fates were set.
  - The 5 `PortAccess.test.ts` defect titles are `moved`.
  - The 10 `PortAccess.tst.ts` base titles are `retargeted`: the same pins over `readLeaf`, through `paramsOf`.
  - Every other title of the eight files is `kept`.
  - Table two gained `row.title`, the leaf-tag table's call site.
  - `rows`: 682 base titles of 12 files.
- **Checks before the commit:**
  - `pnpm build`: exit 0.
  - vitest `--project core --project http`: 3552 passed in 108 files.
  - `run-tstyche.mjs`: 87 of 87 files in both passes.
  - `pnpm lint`: exit 0, house-style 660 files clean. Its only warnings are in the owner's untracked `.codex/hooks`.
  - `typing --variant packages/core/test/PortAccess.tst.ts`, `shape`, `names`, `rows`, `scan-ids`: all pass.
  - `net-held` passed after the commit. Before it, it refuses any dirty working tree.
- **The proof block** in `98-COMMITS.md`:
  - typecheck, build, house-style, vitest (3552, red-exclusion `none`), tstyche (490 passed, 2 skipped): exit 0.
  - api-surface: 946.
  - surface: `surface-diff: equal, 951 exports over 10 entries`.
  - `proof`: "6 code commits since phase_base, each with one passing block".
- **The madge line**, under the new `## Plan 14` heading: `- circular: refactor(98-14): read every port leaf through one table keyed by its tag ca6c3270b20f8c9569490cbcd454ff6c9169330b 244 files, no cycle`.
- **Budgets.** None moved, as the spike measured:
  - `NOT_CALLABLE_PIN_BUDGET` stays 9 for `PortAccess.tst.ts`.
  - `PORT_DOUBLE_BUDGET` stays 2 and `SPAN_KEY_LITERAL_BUDGET` stays 3 for `PortAccess.test.ts`.
  - The AGENTS.md changes are the patch's own:
    - §5's paragraph now names `LEAF_READS` and `readLeaf`.
    - §6's `PortAccess.tst.ts` row keeps its count 9/0 and now says "through `paramsOf(…)`".
    - The `Params<F>` example cites `Diagnostics.tst.ts`, and the `paramsOf` example adds `PortAccess.tst.ts`.
  - `scripts/check-house-style.mjs` changes only in the `UNTRACED_BUDGET` doc comment.
- **m-keyed seen failing.** This is variant (m) in its keyed form.
  - Plant: a planted history on `ca6c3270` whose keyed commit is amended by one byte, a full stop after the `LEAF_READS` doc-comment line of `PortAccess.ts`.
  - Result: `landed keyed` exited 1 with "the keyed commit's packages/core/src diff differs from …/bench/keyed-read.patch, first difference at line 2".
  - Control: the unplanted scratch clone passed `landed keyed`.

## Task Commits

1. **Task 1 (tracer): the keyed commit.** `ca6c3270`, `refactor(98-14): read every port leaf through one table keyed by its tag`.
2. **Task 2: m-keyed and the proof.** `4720fbd0`, `docs(98-14): record the keyed read's proof`. It holds exactly `98-COMMITS.md` and `98-RED-EVIDENCE.md`, and the commit judge passes.
3. **Task 3: the branch check.** No commit of its own. On `lands`, `landed keyed` and `shape` ("packages/core/src is at the keyed stage") both pass.

**Plan metadata:** `docs(98-14): complete the keyed read plan` (this summary, STATE.md, ROADMAP.md).

## Tracer gate

After the commit, the tracer's `<verify>` was run again:
- `landed keyed`: pass.
- `typing --variant packages/core/test/PortAccess.tst.ts`: pass ("every base pin … maps to a pin … with its expectation, and no other negative pin is there").

The plan then went on to Task 2.

## Verification (after the last commit)

- `landed keyed`, `shape`, `stray` (36 commits), `trailers` (36), `unchanged`, `net-held`, `rows`, `proof` and `circular`: all exit 0.
- `evidence --plan 14 m-keyed`: exit 0.
- `scratch-clean`, then `scratch-clean --check`: exit 0.
- The clean test over the judged paths prints nothing.

## The earlier-phase checks after the keyed commit (reported, not reconciled)

`node <D>98-earlier-checks.mjs < /dev/null` exited 1, with 30 lines across 10 rows. The orchestrator's note expected only `base-pins-held`. These rows mismatch:

- **`90-pinned-check.mjs`, `90-pinned-check.mjs --all-applied`, `91-pinned-check.mjs`, `91-pinned-check.mjs --all-applied`.** Each has the unexpected reason `packages/core/test/PortAccess.test.ts: differs from its base text at line 16` (the import line).
- **`96-check.mjs rule` and `97-check.mjs rule`.** The AGENTS.md and check-house-style line counts moved:
  - expected "loses 2" and got "loses 3" (check-house-style);
  - expected "loses 2" and got "loses 7" (AGENTS.md);
  - expected "adds 4" (96) or "adds 3" (97) and got "adds 10" (96) or "adds 9" (97) (AGENTS.md).
- **`96-check.mjs unchanged` and `97-check.mjs unchanged`.** The same three count shifts, in the `unchanged` wording.
- **`97-check.mjs net-held`.** Unexpected reason `packages/core/test/PortAccess.test.ts differs from phase_base (M)`.
- **`97-check.mjs base-pins-held`.** Expected exit 0 and got exit 1: `packages/core/test/LeafRowAgreement.test.ts differs from its birth commit beyond its imports and its adapters`. This is the spike's finding: `readSignatureThroughSpan` and `readActedThroughSpan` change.

No judge, no earlier phase's ledger and not `98-earlier-checks.mjs` was edited. Plan 19's reconcile row (`chore(98-19): reconcile the earlier-phase ledger with the landed commits`) takes these up.

## Stale mentions of the five deleted names (left as the frozen patch bounds the commit)

For the review and the spec-sweep plans. `git grep -nw` over `packages/*/src`, `packages/core/bench` and `scripts/check-house-style.mjs` at HEAD:

- `packages/audit/src/SignatureCapturePort.ts:126` (`askSignature`)
- `packages/core/src/SignatureHistory.ts:3`, `:83`, `:278`, `:354`, `:459`, `:469` (`askSignature`)
- `packages/core/src/DecisionHistory.ts:139`, `:433` (`askActed`)
- `packages/core/src/Signature.ts:43`, `:51`, `:61` (`askSignature`)
- `packages/core/src/AttributeResolver.ts:64`, `:74` (`readAttribute`)
- `packages/core/src/Policy.ts:475`, `:741` (`askSignature`)
- `packages/core/src/Resource.ts:22`, `:23` (`askSignature`, `askActed`, `askRelationship`)
- `packages/core/src/CustomPredicate.ts:56` (`askCustom`)
- `packages/core/src/RelationshipResolver.ts:93`, `:109`, `:115` (`askRelationship`)
- `packages/http/src/QadiHttpError.ts:201` (`askCustom`)
- `packages/core/bench/Evaluate.bench.ts:148` (`readAttribute`)
- `scripts/check-house-style.mjs:3727`, `:3849`: the two `signature-row-leaf` self-test fixture strings (`import { askSignature } from "./PortAccess.ts";`)

The spike also names prose in `examples/nextjs-newsroom` and the spec, which this grep does not cover.

## Decisions Made

- **Moved target.** The five defect titles of `PortAccess.test.ts` became rows of the leaf-tag table `rows`. Their assertions now sit in each row's `run`, which is inside the `describe` `a read's defect error is its port description's` and outside the `it.effect(row.title, …)` call.
  - With `row.title` as the target, `rows` counted 0 assertions and reported each title as losing them.
  - With the `describe` that holds the table as the target, every assertion is accounted for, and no table-four row (a removal) is written for a move.
- **The ledger text.** Its preamble ("the eleven files") was not edited. `rows` counts 12 files because `MissingResourceName.test.ts` is new.

## Deviations from Plan

**1. [Rule 3 - Blocking] The keyed proof block was appended from `proof --record`'s own computed lines.**
- **Found during:** Task 1.
- **Issue:** `proof --record` ran every step at exit 0. It then refused to write, with "98-COMMITS.md holds 0 blocks for 7889cf8c fix(98-12)!…, not one" and "nothing was recorded".
  - Its self-verdict is `judgeProof(block, all.filter((c) => c.sha === hit.sha || c.subject === FIX_SUBJECT))`. That judges only the new block, while it also requires a block for the fix commit.
  - So it refuses every code commit recorded after the fix commit: this keyed commit, and plan 18's optional kill commit.
- **Fix:** No judge was edited. The block was appended in `proofBlock`'s exact format: `## <subject>`, `- sha:`, and the eight step lines the run printed, separated by `joinBlock`'s blank line. Plain `proof` then passed: "6 code commits since phase_base, each with one passing block".
- **For plan 19:** the `chore(98-19): correct a phase judge after the review` row should fix the self-verdict, for example by passing `recorded` joined with the block.
- **Committed in:** `4720fbd0`.

**2. [Judge defect, reported] The commit judge refuses the keyed row.**
- **Found during:** Task 1.
- **Issue:** `98-check.mjs commit "refactor(98-14): …" <paths>` exits 1 with "spike/keyed-read.files: features/features/port-calls/port-calls.steps.test.ts is a path outside the repository's tracked layout". `LAYOUT_ROOTS` (`98-check.mjs:156`) lacks `features/`. The `commit` mode is the only caller of `judgeListsOf`.
- **Probe:** On a scratch clone of HEAD, with `"features/"` added to `LAYOUT_ROOTS` and nothing else changed, the same judge passed ("commit: refactor(98-14): …"). So the commit holds exactly the row's paths and the one trailer. `stray` and `trailers` agree.
- **Fix:** None in this plan, because the judge is not in this plan's paths. Plan 19's judge-correction row adds `features/` to `LAYOUT_ROOTS`.

**3. [Process] Precondition HEAD.** The precondition names `docs(98-13): record the keyed-read bench of record and the verdict` as HEAD. HEAD was its metadata commit `ed3286c7`. Outside `.planning/` the two commits are identical, and the verdict was read from the named commit, as the interfaces state.

**Total deviations:** 1 blocking deviation handled without editing a judge, 1 judge defect reported with a probe, 1 process note. **Impact:** none on the landed code, which is the measured patches byte for byte.

## Effect-native check

No new code was written. The keyed read is the registered patch. Its entries are `Effect.fn` from `effect/Effect`.

## Issues Encountered

None beyond the two judge defects above.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

- Ready for 98-15. The `lands` branch holds, and `landed keyed` and `shape` pass at HEAD.
- Plan 19 has three things to take up:
  - the two judge defects (the `proof --record` self-verdict, and `features/` missing from `LAYOUT_ROOTS`);
  - the 10 earlier-phase rows listed above;
  - in the review or spec sweep, the stale doc-comment mentions.

---
*Phase: QD-98-one-leaf-read-keyed-by-leaf-tag*
*Completed: 2026-11-29*

## Self-Check: PASSED

- FOUND: commits ca6c3270 and 4720fbd0 on arch-wave-17
- FOUND: the `98-COMMITS.md` block for ca6c3270, and under `## Plan 14` the madge line and the m-keyed block
- `landed keyed`, `shape`, `typing --variant`, `rows`, `net-held`, `proof`, `circular`, `evidence --plan 14 m-keyed`, `stray`, `trailers` and `unchanged` all exit 0
