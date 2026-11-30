---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
plan: 12
subsystem: core
tags: [readScoped, requireResourceId, MissingResourceId, ScopedName, leafName, slice, gate-14]
status: complete
requires:
  - 98-10 (spike/slice-refactor.patch, spike/slice-fix.patch, their .files lists and bench/slice.patch)
  - 98-11 (run 1 of record, # gate: pass)
provides:
  - "ScopedName<L> on PortDescription.ts and leafName on decisionHistoryPort, relationshipResolverPort and signatureHistoryPort"
  - "requireResourceId taking the naming fact and the leaf, the one construction of MissingResourceId, guarded by isName"
  - "MissingResourceId.relation as Schema.optional(Schema.String), probed by gate 14's packed consumer"
  - "The two slice commits landed byte for byte as their recorded patches, each proven and with its madge line"
  - "Variants d, f, g, h, i, j and m-slice seen failing under ## Plan 12 of 98-RED-EVIDENCE.md"
affects:
  - 98-13 (run 2 is made at docs(98-12): record the slice's proof)
  - 98-15, 98-16, 98-17 (the Breaking member change the changesets, spec and upgrade guide carry)
tech-stack:
  added: []
  patterns:
    - "A scoped port's description states its leaf's name once (leafName); call sites pass the description and the leaf, never a leaf member"
key-files:
  created: []
  modified:
    - packages/core/src/PortDescription.ts
    - packages/core/src/ScopedLeaf.ts
    - packages/core/src/PortAccess.ts
    - packages/core/src/DecisionHistory.ts
    - packages/core/src/SignatureHistory.ts
    - packages/core/src/RelationshipResolver.ts
    - packages/core/src/Errors.ts
    - packages/core/test/SinkCodec.test.ts
    - scripts/check-package-install.mjs
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-ROWS.md
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-COMMITS.md
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-RED-EVIDENCE.md
key-decisions:
  - "Variant (i) is planted as a rebuilt history, not a commit on top: bench reads the bench file at each run of record's fixed head, so a commit planted after the fix commit fails unchanged and passes bench; the rebuilt pre-registration commit fails both"
  - "Every SinkCodec.test.ts base title is kept except 'a decode refuses an error payload missing a field its tag requires', retargeted to the new round-trip row"
requirements: [LREAD-03, WX-03, WX-04, WX-06]
requirements-completed: []
estimate:
  tokens: 130000
actuals:
  tokens: 19981
  tasks: 3
  commits: 3
plan_head_before: 79afe0e2aa2b39a1eefcc494104cd6e21dab63a5
plan_head_after: 2fdf27691c28b92a6dd6955a3b2c6d7db38606bf
coverage:
  - id: D1
    description: "The refactor commit 09ba95fc is spike/slice-refactor.patch byte for byte; every green row holds and exactly the 94 RED rows are left out"
    requirement: LREAD-03
    verification:
      - kind: unit
        ref: "pnpm exec vitest run --project core --project http -t \"^(?!.*without a relation)\": 3457 passed, 94 skipped"
        status: pass
      - kind: other
        ref: "98-check.mjs shape, names, proof --record (8 steps), circular --record --clone (244 files, no cycle)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The fix commit 7889cf8c turns the 94 RED rows green untouched; the full core and http suites pass; gate 14 compiles the optional relation probe"
    requirement: LREAD-03
    verification:
      - kind: unit
        ref: "pnpm exec vitest run --project core --project http -t \"without a relation\": 94 passed (core 93, http 1, the Plan 08 red-rows count)"
        status: pass
      - kind: unit
        ref: "pnpm exec vitest run --project core --project http: 3552 passed"
        status: pass
      - kind: integration
        ref: "node scripts/check-package-install.mjs: 9 packages pack, resolve and authorize"
        status: pass
      - kind: other
        ref: "98-check.mjs landed slice, shape, names, net-held, rows, proof --record (9 steps, no RED exclusion, gate 14), circular --record --clone"
        status: pass
    human_judgment: false
  - id: D3
    description: "The slice's variants seen failing and recorded under ## Plan 12; the proof commit holds exactly its two files"
    requirement: WX-06
    verification:
      - kind: other
        ref: "98-check.mjs evidence --plan 12 d f g h i j m-slice; proof; circular; commit judge"
        status: pass
    human_judgment: false
duration: 9min
completed: 2026-11-29
---

# Phase 98 Plan 12: The Name Slice Landed Summary

**Each scoped port's description now states its leaf's name once (`leafName`), `requireResourceId` names the leaf only when it fails and builds `MissingResourceId` with `relation` only when the name is a string, and `MissingResourceId.relation` is optional. Both commits are byte for byte the patches run 1 measured, and the 94 RED rows pass without an edit.**

## Performance

- **Duration:** about 9 min of wall time between the plan's start and its last judge
- **Started:** 2026-11-29T15:08:41Z
- **Completed:** 2026-11-29T15:17Z
- **Tasks:** 3
- **Files modified:** 9 outside `.planning/` (the slice), plus the three ledgers

## Accomplishments

- `refactor(98-12)` `09ba95fc` was made by `git apply --binary spike/slice-refactor.patch`. Only the six listed `packages/core/src` paths were staged. The list holds no test file, so the commit does not touch `98-ROWS.md`.
- `fix(98-12)!` `7889cf8c` was made by `git apply --binary spike/slice-fix.patch`. It holds the four listed paths and `98-ROWS.md`. In the ledger, all 171 `SinkCodec.test.ts` base titles are set: 170 `kept`, and `a decode refuses an error payload missing a field its tag requires` is `retargeted` to the new round-trip row. That new row is listed in table two.
- The RED rows: 94 selected and 94 passing (core 93, http 1). This equals the Plan 08 `red-rows:` count. Full core and http: 3552 passed.
- Gate 14: `package-install: 9 package(s) pack, resolve and authorize (529 runtime export(s))`. The consumer's `Extract<MissingResourceId["relation"], undefined>` probe compiles.
- `landed slice`: each commit's diff outside `.planning/` equals its patch, and their `packages/core/src` union equals `bench/slice.patch`.
- Proof blocks: the refactor ran with the RED exclusion (8 steps). The fix ran without it and with gate 14 (9 steps). Both had api-surface 946 and `surface-diff: equal`.
- Madge: 244 files and no cycle for each commit, each read from a clone of its own sha.

## Task Commits

1. **Task 1 (tracer): the refactor commit.** `09ba95fc`, `refactor(98-12): state the missing-resource name once on each scoped port's description`.
2. **Task 2: the fix commit.** `7889cf8c`, `fix(98-12)!: a scoped read and its judgement fail typed whatever the leaf's name holds`.
3. **Task 3: the variants and the proof.** `2fdf2769`, `docs(98-12): record the slice's proof`.

**Plan metadata:** `docs(98-12): complete the name slice plan` (this summary, STATE.md, ROADMAP.md).

## Tracer gate

The tracer's `<verify>` was re-run after its commit: `names` and `shape` at the refactor stage, and vitest with the RED exclusion (3457 passed). All passed. The gate was then passed and the plan continued with Task 2.

## The variants (`## Plan 12` of `98-RED-EVIDENCE.md`)

Each variant ran on its own `--variant-of` clone of a scratch clone of `7889cf8c`. Each was recorded from the main tree with `variant --plan 12`.

| Token | Plant | Command | Failing text (first line) |
| ----- | ----- | ------- | ------------------------- |
| d | `relationshipResolverPort.leafName` returns `"constant"` | vitest `MissingResourceName.test.ts` | 25 failed, all relationship rows naming their relation |
| f | `new MissingResourceId({ relation: String(name) })` | vitest `MissingResourceName.test.ts` | 93 failed, every core RED row |
| g | `actedOutcomeFromEvents` passes `leaf.event` to `requireResourceId`, as a planted commit | `names` | `DecisionHistory.ts:455: requireResourceId passes leaf.event` |
| h | a planted commit changes the last hex digit of `slice.meta.txt`'s `patch_sha256:` | `bench` | `patch_sha256 …ff, not the sidecar's …fe` |
| i | a comment line of the bench file is edited inside a rebuilt pre-registration commit | `unchanged` then `bench`, both must fail | `Evaluate.bench.ts is changed by 27f0fe88 …`, then the bench-file refusals |
| j | a planted commit sets `slice.meta.txt`'s `head:` to `cf3940bc` | `bench` | `head is cf3940bc…, not 8e666210` |
| m-slice | a planted history whose refactor commit is its patch plus one byte | `landed slice` | `the refactor commit's diff outside .planning/ differs …` |

As a control, the unplanted clone passed `bench`, `unchanged`, `names` and `landed slice` before any variant was recorded.

## Decisions Made

- **Variant (i) is a rebuilt history, not a commit on top.** `bench` reads the bench file at each run of record's fixed head (`8e666210`). A commit planted after the fix commit therefore fails `unchanged` and passes `bench`. In the recorded plant, the pre-registration commit is rebuilt on `cf3940bc` with the comment edit, run 1's meta and `98-BENCH.md` point at the rebuilt sha, and the later commits are cherry-picked on top. Both judges fail on it, for the bench-file reasons.
- The judge is not edited. Its plain `bench` refusal of (i) is also driven by the self-test, and it will apply to run 2's head at plan 13.

## Deviations from Plan

**1. [Rule 3 - Blocking] Variant (i) planted beneath run 1's head instead of on top of HEAD.**
- **Found during:** Task 3
- **Issue:** The plan says a planted commit editing a comment line of the bench file makes both `unchanged` and `bench` fail. Planted on top of `7889cf8c`, only `unchanged` failed. `bench` passed, because it holds the bench file at the head of each run of record, not at HEAD.
- **Fix:** The edit was planted in a rebuilt pre-registration commit on a scratch clone, as described above. The recorded command runs both judges and exits 1 only when both fail. The record's edit line also says what the on-top plant does.
- **Files modified:** `98-RED-EVIDENCE.md` (the record only). No judge was edited.
- **Commit:** `2fdf2769`

**2. [Process] Precondition HEAD.** The precondition names `docs(98-11): record the slice bench of record` as HEAD. HEAD was its metadata commit `79afe0e2`, and nothing differs between the two outside `.planning/`.

**Total deviations:** 1 blocking, handled, and 1 process note. **Impact:** none on the landed code. The slice is the measured patch byte for byte.

## Issues Encountered

None.

## Effect-native check

No new code was written. The slice is the registered patch. Its `isName` is `Schema.is(Schema.String)`, from `effect/Schema`.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

- Ready for 98-13. Run 2 (the keyed read) is made at `docs(98-12): record the slice's proof` (`2fdf2769`).
- The tree is clean on the judged paths, and the scratch root is gone (`scratch-clean --check` passes).

---
*Phase: QD-98-one-leaf-read-keyed-by-leaf-tag*
*Completed: 2026-11-29*

## Self-Check: PASSED

- FOUND: commits 09ba95fc, 7889cf8c, 2fdf2769 on arch-wave-17
- FOUND: `98-COMMITS.md` blocks for both slice commits, the `## Plan 12` madge lines, and blocks d, f, g, h, i, j and m-slice
- `landed slice`, `proof`, `circular`, `evidence --plan 12 …`, `stray`, `trailers`, `scan-ids`, `scan-forbidden`, `unchanged`, `net-held` and `rows` all exit 0
