---
phase: QD-96-gate-kind-facts-live-beside-gatekind
plan: 07
subsystem: testing
tags: [phase-check, earlier-phase-ledger, computed-rows, scratch-copies, pinned-checks]

requires:
  - phase: QD-96-gate-kind-facts-live-beside-gatekind
    provides: the commit subject table of 96-01-PLAN.md, 96-mutation-base.json and the phase check's commit judge
provides:
  - "96-earlier-checks.mjs: Phase 85 to Phase 95's checks re-run from scratch copies against a 98-row ledger measured at phase_base, three rows computed on the derivation subject"
affects: [96-08, 96-14, 96-17, 96-19]

phase_base: 860c43e903db1b401bd0bff09c563bb536e088db
plan_head_before: e04b237054b896980b85264160df6df35bf5bc2d
plan_head_after: edea1bf5d508bdae85728e53324d2b27ef2b6b5a
commits: 1
check_commit: edea1bf5

actuals:
  tokens: 28000
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["a ledger row is fixed, a reason set or computed on one exact commit subject; a prediction is measured on a clone of the base and again on a clone with a planted commit before it is written down"]

key-files:
  created:
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-earlier-checks.mjs
  modified: []

key-decisions:
  - "Phase 95's own runs are the five modes shape, comments, stryker, net-held and base-pins-held plus its three self-tests; records, proof and unchanged are dropped by name with a reason each."
  - "Phase 95's copy holds five files, found by taking each other file out of a copy in turn on a clone and seeing no run change."
  - "The rows of Phases 85 to 94 are Phase 95's ledger with every one of its subjects present, kept as fixed rows; no Phase 95 computed row is carried over."

requirements: [WX-01, WX-06]
requirements-completed: []

duration: about 1 h 30 min
completed: 2026-11-28
status: complete
---

# Phase 96 Plan 07: The earlier-phase checks Summary

**`96-earlier-checks.mjs` runs 98 earlier-phase checks (Phases 85 to 95) from scratch copies against a ledger measured at `phase_base`, with the three pinned-check rows the derivation commit moves computed on its exact subject and every other row fixed.**

## Accomplishments

- Commit `edea1bf5`: the script, ported from `95-earlier-checks.mjs` (`OUT`, `SUBJECT`, `COMPUTED`, `RUNS`, `LEDGER`, `--measure`, `--self-test`), with Phase 95's copy added (`p95`, a repository-shaped copy keeping its `QD-95-` prefix, with the one library module its check imports).
- Tracer (Task 1): `86-pinned-check.mjs` measured at `phase_base` first, then the whole 85 to 94 port; `--self-test` passes (75 cases).
- Ledger: 98 rows. Ninety are the rows of Phases 85 to 94, and they equal `95-earlier-checks.mjs`'s ledger with every one of its subjects present, row for row and reason for reason (compared by the script's own matcher over the `--measure` output of a clone at `phase_base`); `95-earlier-checks.mjs` run on this tree prints `90 runs, all match their rows`. Eight are Phase 95's own runs, all at exit 0.
- Computed rows, keyed on `refactor(96-14): derive a gate's wrap fact from its kind`: `86-pinned-check.mjs` (gains `packages/react/test/GateWriter.reconcile.tst.ts is reported as M against its base, not unchanged`), `91-pinned-check.mjs` and `91-pinned-check.mjs --all-applied` (each gains `packages/react/test/GateWriter.reconcile.tst.ts: differs from its base text at line <n>`). `SUBJECT` also holds the three records subjects of plan 17, which move no row and are keyed so that a duplicate is found.
- The prediction was checked on a clone with a planted commit carrying the exact subject (deleting one line of the type test): exactly those three rows gained exactly those lines and nothing else moved.

## Kept and dropped Phase 95 modes

Each of the five kept modes was run from its scratch copy and from its own directory on a clone of the base and on the tree, printed the same line, and reads only the tree or Phase 95's own range (`e32704f0..HEAD`).

| Mode | Kept | Reason |
| ---- | ---- | ------ |
| `shape` | yes | the devtools model sources against Phase 95's stage rules; this phase edits none |
| `comments` | yes | devtools sources and tests (217 files) for the names Phase 95 removed; this phase edits none |
| `stryker` | yes | `stryker.devtools.mjs` against its base text; untouched here |
| `net-held` | yes | every devtools test file against its text at Phase 95's base; this phase edits none |
| `base-pins-held` | yes | `git log` of the two base pins since Phase 95's base; no commit of this phase touches them |
| `95-check.mjs --self-test` (713), `95-mutation.mjs --self-test` (203), `95-earlier-checks.mjs --self-test` (92) | yes | run from the copy, as 93's and 94's are |
| `records` (plain) | dropped | it reads every dated note added since Phase 95's base, so this phase's own records (ADR-QD-209, CCR-QD-488) would be judged by Phase 95's two record shapes and reserved ids; a planted note of that shape on a clone of the base is refused |
| `unchanged` | dropped | it holds `AGENTS.md` and `scripts/check-house-style.mjs` equal to Phase 95's base, and the rule commit edits both |
| `proof` | dropped | it re-judges Phase 95's own closed `95-COMMITS.md`; only Phase 95's commits can move it |
| `base`, `commit`, `trailers`, `stray`, `scan-ids`, `scan-forbidden`, `changesets`, `rows`, `records --close`, `circular`, `barrel`, `evidence`, `close` | dropped | they would judge this phase's commits by Phase 95's rules, or run `pnpm`, a build or a clone (D-41) |
| `scratch`, `scratch-clean`, `variant`, `seen-failing` | dropped | they clone, write or run vitest |

## Seen failing

Run on a scratch clone of `phase_base` with the local `arch-wave-16` branch made in it, `--base <phase_base>`:

| Trial | Result |
| ----- | ------ |
| base, no derivation commit | exit 0, 98 runs match |
| exact derivation subject with the type-test edit | exit 0, 98 runs match (the three rows moved as computed) |
| paraphrased subject with the same edit | exit 1, three `unexpected reason` lines, one per moved row |
| the exact subject carried by two commits | exit 1, `2 commits carry the subject` |
| exact subject with no edit | exit 1, three `missing reason` lines |
| script copy with a subject changed by one word | exit 1, `the subject is not in the table of 96-01-PLAN.md` |
| script copy with a row stating two judges / a wrong Phase 95 prefix | `--self-test` fails naming the case |

At the plan's commit: `96-earlier-checks.mjs` exits 0 (`98 runs, all match their rows`), `--self-test` prints `self-test: 75 passed`, oxlint is clean, and `96-check.mjs commit "chore(96-07): add the earlier-phase checks" <script>` exits 0.

## Deviations from Plan

None - plan executed exactly as written.

Working notes, not deviations:

- The plan's candidate list named `records` and `unchanged`; the clone confirmation the plan asks for dropped both (reasons above), and `net-held` and `base-pins-held`, which the plan neither names as candidates nor drops, pass the same confirmation and are run.
- The script's header carries one claim about a copy: only five of Phase 95's files are read by any kept run, so the copy holds five (Phase 94's copy holds twelve). Each of the other files was taken out in turn and no run printed another line.
- A full run of the script takes about 45 s on the tree.

## Known Stubs

None.

## Threat Flags

None. No file outside `.planning/` was edited, no network surface, no dependency.

## Issues Encountered

None blocking.

## Next Phase Readiness

For plan 08, the rehearsal:

- The three computed rows are checked once, on a planted commit. The records commits (plan 17) are not predicted to move any row, but several rows read the spec documents that differ from their own bases and will very likely move when plan 17 bumps `spec/README.md`, `spec/traceability.md` and `spec/invariants.md` again: `93-check.mjs records` and `94-check.mjs records` already print the Change History entries those documents gained (8 and 31 reasons at the base) and each document gains one more. Plan 08 should rehearse the three records commits before anything claims the ledger holds, and a row it falsifies is reconciled by the optional `chore(96-08)` commit, keyed on the subject, never widened.
- A scratch clone has no local `arch-wave-16`; the rehearsal clone needs `git branch arch-wave-16 origin/arch-wave-16` made in it, or the rows that read its objects print that the branch is gone. The real ledger runs from the main tree.
- Requirements WX-01 and WX-06 are not marked complete; they close at verification.

## Self-Check: PASSED

- `96-earlier-checks.mjs` exists and is the only file of commit `edea1bf5`, an ancestor of HEAD, the only commit with its subject, ending with the one trailer.
- `96-earlier-checks.mjs` (98 runs), its `--self-test`, `commit`, `trailers`, `stray`, `unchanged` and `scratch-clean --check` pass; nothing outside `.planning/` changed.

---
*Phase: QD-96-gate-kind-facts-live-beside-gatekind*
*Completed: 2026-11-28*
