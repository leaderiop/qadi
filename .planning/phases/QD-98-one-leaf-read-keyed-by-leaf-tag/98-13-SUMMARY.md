---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
plan: 13
subsystem: core
tags: [bench, ab.sh, analyze.mjs, readLeaf, keyed-read, verdict, gate]
status: complete
requires:
  - 98-10 (the pre-registration: bench/keyed-read.patch, its sidecar, workloads.txt, the run 2 command; spike/typing.txt)
  - 98-12 (the landed slice, docs(98-12): record the slice's proof = 2fdf2769, run 2's fixed head)
provides:
  - "Run 2 of record: bench/keyed-read.meta.txt and bench/analysis-keyed.txt, byte for byte, and 98-BENCH.md ## Run 2: the keyed read"
  - "The one verdict line every later judge reads through verdictOf: verdict: lands"
affects:
  - 98-14 (lands the keyed read as its two registered patches)
  - 98-15 to 98-19 (run the lands branch)
tech-stack:
  added: []
  patterns: []
key-files:
  created:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/bench/keyed-read.meta.txt
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/bench/analysis-keyed.txt
  modified:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-BENCH.md
key-decisions:
  - "Run 2 measured 2fdf2769 (docs(98-12): record the slice's proof) cloned by sha, not HEAD bb8a5d4c, because the bench judge requires the meta's head: to be that commit"
  - "verdict: lands, computed from spike/typing.txt's last line (typing: pass) and run 2's last line (# gate: pass) and nothing else"
requirements: [LREAD-01, LREAD-02, LREAD-05]
requirements-completed: []
estimate:
  tokens: 70000
actuals:
  tokens: 5224
  tasks: 2
  commits: 1
plan_head_before: bb8a5d4c889def3a36a8c10cdef842f0c6383272
plan_head_after: 733a23717e3a55f25d400c37edbd38d5700e050a
coverage:
  - id: D1
    description: "Run 2 made once, exactly as pre-registered, in a scratch clone of the slice's proof commit; meta and analysis recorded byte for byte, reproduced by re-analysis of the raw files"
    requirement: LREAD-01
    verification:
      - kind: other
        ref: "analyze.mjs <S>/bench-keyed slice keyed workloads.txt | cmp - bench/analysis-keyed.txt && cmp meta.txt bench/keyed-read.meta.txt"
        status: pass
    human_judgment: false
  - id: D2
    description: "The verdict follows from the two committed records, is the one verdict: line of 98-BENCH.md, and is committed with run 2's record in exactly the three paths"
    requirement: LREAD-02
    verification:
      - kind: other
        ref: "node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs bench: 2 run(s) of record ... and the verdict follows from the two records"
        status: pass
      - kind: other
        ref: "node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs commit \"docs(98-13): record the keyed-read bench of record and the verdict\" <the three paths>"
        status: pass
    human_judgment: false
duration: 14min
completed: 2026-11-29
---

# Phase 98 Plan 13: The Keyed-Read Bench of Record and the Verdict Summary

**Run 2 measured `bench/keyed-read.patch` against the landed slice over 41 workloads, 4 + 4 rounds, and passed (0 slower, geomean +0.52%, worst +4.7% on a workload that reads no port); with `typing: pass` the committed verdict is `verdict: lands`.**

## Performance

- **Duration:** 14 min
- **Started:** 2026-11-29T15:18:00Z
- **Completed:** 2026-11-29T15:32:00Z
- **Tasks:** 2
- **Files modified:** 3 (the record), plus this summary

## The verdict

The one `verdict:` line of `98-BENCH.md`, verbatim:

```text
verdict: lands
```

It follows from the two committed records:

- `spike/typing.txt`'s last line: `typing: pass` (no obstacle: "every allowed form compiled").
- `bench/analysis-keyed.txt`'s last line: `# gate: pass`.
- Run 1's gate, for the record: `# gate: pass`.

Run 2's numbers:

- `ab.sh` exited 0, started `quiet: load 5.30 on 12 cpus, top process at 15%`, and restored `packages/`.
- The analyzer exited 0.
- `# workloads: 41`, `# slower: 0`, `# geomean_d_min_pct: 0.52` (limit +2.0).
- `# worst_d_min: 4.7 evaluate :: one node`. That workload reads no port, and its reference spread is 6.7%.
- The six port-reading workloads (both scoped-heavy, custom-heavy, acted-heavy, translate, attribute-hit) moved -1.7% to +0.6%.

**Branch that follows:** `lands`. Plan 14 lands the keyed read as `bench/keyed-read.patch` and `bench/keyed-read-tests.patch` (the keyed
commit), and plans 15 to 19 run the `lands` branch. No checkpoint is raised.

## Accomplishments

- One run of record, arms in the registered order `slice-1 keyed-1 keyed-2 slice-2 slice-3 keyed-3 keyed-4 slice-4`.
- `bench/keyed-read.meta.txt` holds `head: 2fdf27691c28b92a6dd6955a3b2c6d7db38606bf` and
  `patch_sha256: d1eecbef5cbc73f75a8e039a3e4c598ad0bcd6c0c0f43827326aa2c48223ab58`, the slice's proof commit and the sidecar.
- `98-BENCH.md` `## Run 2: the keyed read` holds:
  - the meta, the analysis's `#` lines, the six named rows, every workload's row and reference spread;
  - the host load before each arm and the note on other processes;
  - the SHA-256 of all 34 files under `<S>/bench-keyed`, and the gate line.
- `## Verdict` holds:
  - the verdict line, both runs' gate lines and the typing line with its obstacle note;
  - a two-run comparison table, the D-03 span comparison, and the branch.

## Task Commits

1. **Task 1: run 2 end to end.** No commit of its own. Its record goes into the verdict commit, as the commit-subject table fixes.
2. **Task 2: the verdict.** `733a2371`, `docs(98-13): record the keyed-read bench of record and the verdict` (exactly the three paths, one trailer).

**Plan metadata:** `docs(98-13): complete the keyed-read bench of record plan` (this summary, STATE.md, ROADMAP.md).

## Verification

- Task 1: a re-analysis of the raw files `cmp`s equal to `bench/analysis-keyed.txt`, and the meta `cmp`s equal: exit 0.
  - Failing direction: `cmp` against different content exited 1.
  - The re-analysis left `analysis.tsv`'s SHA-256 (`2fdc556e…`) unchanged.
- `98-check.mjs bench`: exit 0. It printed `2 run(s) of record each measured the registered patch at its fixed head, with the quoted gate
  line, and the verdict follows from the two records`.
  - It reads HEAD, so its refusals come from `98-check.mjs --self-test` (778 passed).
- The commit judge with the three paths: exit 0.
  - Failing direction: with one path dropped it exited 1 and named the path set.
- `98-mutation.mjs --self-test`: 227 passed.
- `scratch-clean`, then `scratch-clean --check`: exit 0. The scratch root is gone, and the tree holds only the owner's own changes.

## Assumption-delta decision (recorded by this plan)

- **Noun:** the leaf read.
- **Decision:** no-change. The detector's one signal (`chosen`, on "custom") names the `HasCustom` leaf and its port, not a selectable
  option. The keyed read, which now lands, is a closed table over the six port-reading tags, and no caller selects it.
- **Companion tests:**
  - `packages/core/test/MissingResourceName.test.ts`.
  - On `lands`, the leaf-tag table of `packages/core/test/PortAccess.test.ts`.
- **Recorded:** decided autonomously on 2026-11-29. Plan 16 names it in ADR-QD-211's consequences.

## Decisions Made

- Clone by sha `2fdf2769`, not `HEAD` (see Deviations).

## Deviations from Plan

**1. [Rule 3 - Blocking] Cloned the slice's proof commit by sha, not `HEAD`.**
- **Found during:** Task 1.
- **Issue:** The precondition and `--clone HEAD` assume `docs(98-12): record the slice's proof` is HEAD. HEAD was its metadata commit
  `bb8a5d4c`, and the bench judge refuses any meta head other than the proof commit.
- **Fix:** `98-check.mjs scratch bench2 --clone 2fdf27691c28b92a6dd6955a3b2c6d7db38606bf`. Outside `.planning/` the two commits are
  identical. Plan 11 did the same.
- **Committed in:** `733a2371`.

**2. [Process] `ab.sh` started from a wrapper script under `<S>`**, so this executor's command line does not match the quiet-host scan.
The wrapper ran the registered command verbatim from the clone's root, with stdin closed.

**Total deviations:** 1 auto-fixed (blocking) and 1 process note. **Impact:** none. The measured bytes, command and gate are the registered ones.

## Issues Encountered

None.

## Known Stubs

None. The plan writes only records.

## User Setup Required

None.

## Next Phase Readiness

Ready for 98-14: the keyed read lands as its two registered patches under `verdict: lands`.

---
*Phase: QD-98-one-leaf-read-keyed-by-leaf-tag*
*Completed: 2026-11-29*

## Self-Check: PASSED

- FOUND: bench/keyed-read.meta.txt, bench/analysis-keyed.txt, 98-BENCH.md `## Run 2: the keyed read` and `## Verdict`
- FOUND: commit 733a2371 on arch-wave-17
