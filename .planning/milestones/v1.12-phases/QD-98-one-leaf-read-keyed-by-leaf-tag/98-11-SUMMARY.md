---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
plan: 11
subsystem: core
tags: [bench, ab.sh, analyze.mjs, readScoped, slice, gate]
status: complete
requires:
  - 98-10 (the pre-registration commit 8e666210: bench/slice.patch, its sidecar, workloads.txt and the run 1 command)
provides:
  - "Run 1 of record: bench/slice.meta.txt and bench/analysis-slice.txt, byte for byte, and 98-BENCH.md ## Run 1: the slice"
  - "The slice's gate: # gate: pass (41 workloads, 0 slower, geomean -0.05%)"
affects:
  - 98-12 (lands the slice as the registered bench/slice.patch)
  - 98-13 (run 2 is made at docs(98-12): record the slice's proof)
tech-stack:
  added: []
  patterns: []
key-files:
  created:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/bench/slice.meta.txt
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/bench/analysis-slice.txt
  modified:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-BENCH.md
key-decisions:
  - "Run 1 measured the pre-registration commit 8e666210 itself, not HEAD 88d4c464, because the bench judge requires the meta's head: to be the pre-registration commit"
  - "Run 1's gate is # gate: pass, so the phase continues to plan 12 and no checkpoint is raised"
requirements: [LREAD-01]
requirements-completed: []
estimate:
  tokens: 60000
actuals:
  tokens: 4300
  tasks: 2
  commits: 1
plan_head_before: 88d4c464a56ed0adaccb7089e67c62c7fa7828a6
plan_head_after: 6d6b6948a7731fba9c9cb70c7cb0f8151ea44da9
coverage:
  - id: D1
    description: "Run 1 made once, exactly as pre-registered, in a scratch clone of the pre-registration commit, and its meta and analysis committed byte for byte with the raw SHA-256 list"
    requirement: LREAD-01
    verification:
      - kind: other
        ref: "node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs bench: 1 run(s) of record each measured the registered patch at its fixed head, with the quoted gate line"
        status: pass
      - kind: other
        ref: "node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs commit \"docs(98-11): record the slice bench of record\" <the three paths>"
        status: pass
    human_judgment: false
  - id: D2
    description: "Run 1's gate read from the committed analysis's last line: # gate: pass"
    requirement: LREAD-01
    verification:
      - kind: other
        ref: "tail -n 1 bench/analysis-slice.txt | grep -E '^# gate: (pass|fail)$'"
        status: pass
    human_judgment: false
duration: 11min
completed: 2026-11-29
---

# Phase 98 Plan 11: The Slice Bench of Record Summary

**Run 1 measured `bench/slice.patch` against the pre-registration commit over 41 workloads, 4 + 4 rounds, and passed: no workload slower, geomean -0.05%, worst +3.4% on a workload that reads no port.**

## Performance

- **Duration:** 11 min
- **Started:** 2026-11-29T14:55:46Z
- **Completed:** 2026-11-29T15:06:30Z
- **Tasks:** 2
- **Files modified:** 3 (the record), plus this summary

## The gate

The last line of `bench/analysis-slice.txt`, verbatim:

```text
# gate: pass
```

- The analyzer exited 0, and `ab.sh` exited 0 and restored `packages/`.
- No SLOWER rows: `# slower: 0` over `# workloads: 41`.
- Geomean: `# geomean_d_min_pct: -0.05`, against the +2.0% limit.
- Worst workload: `# worst_d_min: 3.4 evaluate :: deep — 10 levels`. It reads no port, and its reference spread is 2.0%.
- The four scoped-read workloads (both scoped-heavy, acted-heavy and translate) moved -0.4% to +0.5%. Each is inside its own reference spread
  of 2.5% to 2.8%.

**Branch taken:** on a pass, the plan ends here and plan 12 lands the slice. No checkpoint is raised.

## Accomplishments

- One run of record: `ab.sh` started once, passed its own quiet check (`quiet: load 3.02 on 12 cpus, top process at 30.8%`) and ran all
  eight arms in the registered order `base-1 slice-1 slice-2 base-2 base-3 slice-3 slice-4 base-4`.
- `bench/slice.meta.txt` holds `head: 8e66621027bf22b41b00b05116eb6fe9a62281a9` and
  `patch_sha256: 79ad788d212cc338766292c4fadb3b5b8bd1bdf58864cf0f919d9c40e91423fe`, which equal the pre-registration commit and the sidecar.
- `98-BENCH.md` `## Run 1: the slice` holds the meta, the analysis's `#` lines, the six named rows, every workload's row and reference
  spread, the host load before each arm, the note on other processes, the SHA-256 of all 37 files under `<S>/bench-slice`, and the gate line.

## Task Commits

1. **Task 1: the run of record, its record and its judges.** `6d6b6948`, `docs(98-11): record the slice bench of record`.
2. **Task 2: read run 1's gate.** No commit of its own. The gate is read from the committed analysis, and this summary records it.

**Plan metadata:** `docs(98-11): complete the slice bench of record plan` (this summary, STATE.md, ROADMAP.md).

## Verification

- `98-check.mjs bench`: exit 0, with `1 run(s) of record each measured the registered patch at its fixed head, with the quoted gate line`.
- `98-check.mjs commit "docs(98-11): record the slice bench of record" <the three paths>`: exit 0.
- `tail -n 1 bench/analysis-slice.txt | grep -E "^# gate: (pass|fail)$"`: printed `# gate: pass` and exited 0.
- Failing direction:
  - `bench` reads `98-BENCH.md` and the records from HEAD, not from the working tree. A gate line flipped in the working tree therefore
    cannot reach it. Its refusals are driven by `98-check.mjs --self-test` (778 passed): a `patch_sha256` that differs from the sidecar, a
    head before the pre-registration commit, an edited bench file, an edited patch, and a quoted gate line that differs from the analysis.
  - The commit judge, given the commit with one path missing, exited 1 and named the path set.
- The scratch root is removed: `scratch-clean --check` passes. The judged tree paths are clean.

## Decisions Made

- The clone is of `8e666210`, the pre-registration commit, as the orchestrator's brief and the judge both require. The plan's
  `--clone HEAD` was written for when the pre-registration commit would be HEAD, and HEAD is now its metadata commit `88d4c464`.

## Deviations from Plan

**1. [Rule 3 - Blocking] Cloned the pre-registration commit by sha, not `HEAD`.**
- **Found during:** Task 1
- **Issue:** The task's precondition and its `--clone HEAD` assume the pre-registration commit is HEAD. HEAD is `88d4c464`
  (`docs(98-10): complete the spike's build and pre-registration plan`). A clone of it would give `head: 88d4c464…` in the meta, and the
  `bench` judge refuses any head that is not the pre-registration commit.
- **Fix:** `98-check.mjs scratch bench1 --clone 8e66621027bf22b41b00b05116eb6fe9a62281a9`. Outside `.planning/`, nothing differs between
  the two commits.
- **Verification:** `bench` passes with the meta's head being the pre-registration commit.
- **Committed in:** `6d6b6948`

**2. [Process] `ab.sh` was started from a wrapper script under `<S>`.** This keeps the bench script's name out of this executor's own
command line, as the orchestrator's note asks. The wrapper runs the registered command verbatim from the clone's root, with stdin closed.

**Total deviations:** 1 auto-fixed (blocking) and 1 process note. **Impact:** none. The measured bytes, the command and the gate are the
registered ones.

## Issues Encountered

None.

## Known Stubs

None. The plan writes only records.

## User Setup Required

None.

## Next Phase Readiness

- Ready for 98-12, which lands the slice from the spike's patches as the registered `bench/slice.patch`.
- Run 2 is not made until `docs(98-12): record the slice's proof` exists.

---
*Phase: QD-98-one-leaf-read-keyed-by-leaf-tag*
*Completed: 2026-11-29*

## Self-Check: PASSED

- FOUND: bench/slice.meta.txt, bench/analysis-slice.txt, 98-BENCH.md `## Run 1: the slice`
- FOUND: commit 6d6b6948 on arch-wave-17
