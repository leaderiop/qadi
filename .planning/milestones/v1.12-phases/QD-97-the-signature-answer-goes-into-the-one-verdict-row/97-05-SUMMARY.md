---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
plan: 05
subsystem: testing
tags: [rows-ledger, phase-check, title-reader, red-evidence, scratch-clones]

requires:
  - phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
    provides: "97-check.mjs shared, net, rows, shape and proof modes (plans 03 and 04)"
provides:
  - "97-ROWS.md: every base title of the nine edited test files (210 rows, all open) and the three empty tables, judged by rows"
  - "97-RED-EVIDENCE.md ## Plan 05: the twelve shared modes seen failing on scratch clones, with their failing text"
  - "97-check.mjs titleCalls lists a call site with no fixed text once, as written"
affects: [97-06, 97-09, 97-10, 97-11, 97-12, 97-13, 97-17, 97-18]

phase_base: cdb174c98b37620bcb9351b84a64e6c82e8a6446
plan_head_before: 31dfc96559210586ea541133fa04a74ac6225160
plan_head_after: faf196b5c4b810cdab5a259eebcab34f3563fd4d
commits: 2
ledger_commit: e5eea4bf
evidence_commit: faf196b5

actuals:
  tokens: 31000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["a runner count is reconciled with the title inventory by call site and expansion, never by editing a title", "a shared judge is seen failing by wrapping its refusal in variant, so the failing text is recorded mechanically and a passing run is written nowhere"]

key-files:
  created:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-ROWS.md
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-05-SUMMARY.md
  modified:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-RED-EVIDENCE.md
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs

key-decisions:
  - "A call site whose title has no fixed text (a template with a substitution, a call such as title(route), a name) is a title, listed once as written; the first reader left such sites out, so a vitest count differed from the inventory for the two files that build titles in a loop."
  - "The row ledger lists describe rows flat in source order, as the earlier ledger of this repository does; nesting is the order of the rows."
  - "The trailing-space variant of commit is recorded by asking the mode for the subject with the space, because the mode reads subjects through git log --format=%s, which hides trailing whitespace of a commit; a trailing space inside a commit is a limit of the mode, recorded here."

requirements-completed: []
requirements-addressed: [SROW-01, WX-06]

duration: about 50 min
completed: 2026-11-28
status: complete
---

# Phase 97 Plan 05: the rows ledger at the base, and the shared modes seen failing Summary

**`97-ROWS.md` records all 210 base titles of the nine edited test files (368 assertions) with fate `open` before any test is added, cross-checked against vitest and tstyche, and every shared mode of `97-check.mjs` has been seen failing once on a scratch clone with its text recorded under `## Plan 05`.**

## Performance

- **Duration:** about 50 min
- **Tasks:** 2
- **Files:** 2 created, 2 modified

## Accomplishments

- `97-ROWS.md` is born with table one (210 rows: every `describe`, `it` and `test` title of the nine files in source order, each `open`) and tables two, three and four empty with their exact headers; its header states the five fates, the four tables and the assertion rule (a lost assertion is allowed only by an exact table-four row, judged by `rows`). `rows` passes on it and `rows --close` fails on the 210 open fates.
- Measured per-file figures (titles / assertions): `DecisionHistory.test.ts` 33 / 63, `SignatureHistory.test.ts` 45 / 78, `LeafNeeds.test.ts` 31 / 77, `PortFacts.characterisation.test.ts` 35 / 38, `PortRemote.test.ts` 52 / 76, `surface.test.ts` 2 / 1, `DecisionHistory.tst.ts` 1 / 2, `SignatureHistory.tst.ts` 1 / 2, `LeafNeeds.tst.ts` 10 / 31; total 210 titles and 368 assertions. Assertions have no runner count; tstyche's own assertion counts (2, 2, 31) equal the inventory's.
- The cross-check found a title-reader defect, fixed in `97-check.mjs` in the ledger commit: vitest ran 72 tests in `PortFacts.characterisation.test.ts` and 90 in `PortRemote.test.ts` against 28 and 40 `it` titles in the first inventory (207 titles, 355 assertions). The three call sites with no fixed text, `it.effect(title(route), …)` (44 routes), `` it(`${d.port}: ${tag} …`) `` (6 expansions) and `describe(d.port, …)` (five ports, so its 11 `it` calls ran 55 times), were left out. `titleCalls` now lists such a call site once, as written, and skips the call that builds the callee of another (`it.layer(layer)` of `it.layer(layer)(…)`). After it the six vitest files reconcile exactly: DecisionHistory 22, SignatureHistory 33, LeafNeeds 23 and surface 1 equal their `it` counts; PortFacts 72 = 28 titled calls + 44 routes; PortRemote 90 = 29 calls outside the describe + 11 × 5 + 6; tstyche's 1, 1 and 10 tests equal the type-test titles in both passes. The self-test plants the template, the call title and a named `describe` and stays at 791 passed.
- `## Plan 05` of `97-RED-EVIDENCE.md` holds 17 blocks covering the twelve tokens, each from a clone made by `scratch p05 --clone HEAD` and `scratch --variant-of`, run through `variant` (so each records the edit, the command, the exit 1, the first failing lines and `- result: seen failing`): `base` twice (branch `other-branch`, then the clone's own `arch-wave-16` ref deleted: "the local arch-wave-16 branch is gone"), `commit` twice (the table subject plus one extra path; the subject asked with a trailing space), `unchanged` (`stryker.config.mjs differs from phase_base`), `trailers` twice (0 and 2 trailer lines), `stray`, `scan-ids` (a decision number and a requirement id), `scan-forbidden` (an `as number` cast and a non-null assertion), `circular` twice (no madge line; a planted `LeafNeeds.ts > SignatureHistory.ts > SignatureMatch.ts` cycle, madge exit 1), `variant` (a command that exits 0 is refused and written nowhere), `seen-failing` (a title that stays green), `evidence` twice (an absent token; a result line inside a code fence) and `scratch-clean --check` (while the clones exist). `evidence --plan 05` over all twelve tokens passes; `scratch-clean` then `scratch-clean --check` leave no scratch directory.

## Task Commits

1. **Task 1 (tracer): the ledger of base titles:** `e5eea4bf` `docs(97-05): record the base titles of the edited test files`, holding `97-ROWS.md` and `97-check.mjs` (the recorded reader defect), with the one trailer; `node 97-check.mjs commit` passes.
2. **Task 2: the shared modes seen failing:** `faf196b5` `docs(97-05): record the phase check's shared modes seen failing`, holding exactly `97-RED-EVIDENCE.md`, with the one trailer; `commit` passes.

**Plan metadata:** the `docs(97-05): complete the rows ledger and shared modes seen failing plan` commit that carries this summary, STATE.md and ROADMAP.md.

## Verification

- `rows` passes (210 base titles, 9 files); `rows --close` fails on the open fates; `net-held` (268 files), `trailers` (12 commits), `stray` (12 commits, each explained) and `scratch-clean --check` pass; `--self-test` ends `791 passed`; `evidence --plan 05 base commit unchanged trailers stray scan-ids scan-forbidden circular variant seen-failing evidence scratch-clean` passes.
- Tracer: the tracer's `rows` verify was re-run after its commit and passes; task 2 proceeded.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The title reader left out call sites with no fixed text**
- **Found during:** Task 1 (cross-check against vitest)
- **Issue:** `titleCalls` read only string and substitution-free template titles, so two files built from loops (`PortFacts.characterisation.test.ts`, `PortRemote.test.ts`) ran 72 and 90 tests against 28 and 40 titles, and a later removal of such a test would not have been seen by `rows`.
- **Fix:** such a call site is one title, listed as written; the callee call of an `it.layer(layer)(…)` is no title. Self-test planted cases: a template with a substitution, a `title(route)` call, a named `describe` with a nested `it`.
- **Files modified:** `97-check.mjs` (the plan's optional path of the ledger commit)
- **Commit:** `e5eea4bf`
- **Effect on figures:** the inventory the orchestrator quoted (207 titles, 355 assertions) is 210 titles and 368 assertions after the fix; no test or title was edited.

**2. [Rule 3 - Blocking] Two variants needed the clone's own refs and evidence file**
- **Found during:** Task 2
- **Issue:** with `QD97_MAIN_TREE` set, the earlier-wave branch check and the evidence file are the main tree's, so deleting the clone's `arch-wave-16` ref and a fenced result line in the clone's evidence did not reach the mode.
- **Fix:** those commands run through `env -u QD97_MAIN_TREE` and `env QD97_MAIN_TREE=<clone>`; the block still lands in the main tree's evidence because `variant` writes it.
- **Files modified:** none
- **Commit:** `faf196b5`

**Total deviations:** 2 auto-fixed (1 bug, 1 blocking). **Impact on plan:** none on the outputs; the reader fix is the plan's named optional path.

## Issues Encountered

- `commit` cannot see a trailing space inside a commit's subject: it reads subjects through `git log --format=%s`, which strips trailing whitespace, so a clone commit whose subject differs by a trailing space passes. The variant is recorded in the form the mode does refuse (the subject asked for with the space), and the limit is stated in the block. Git removes trailing whitespace from a message by default, so only `--cleanup=verbatim` produces such a commit. Not fixed: the judge files change only in a plan's own commit.
- The first `variant` runs failed before writing anything because the shell did not split a stored command; the helper was rewritten as functions. No block was written by a failed run.

## Known Stubs

None.

## Next Phase Readiness

- Plan 06 records `shape` seen failing on the base and the phase modes of the check; plan 09 adds the two characterisation files that `base-pins-held` holds; the commit that first edits each of the nine files sets its fates in `97-ROWS.md`, and a title the phase adds is listed in table two by the commit that adds it.
- `rows --inventory` now prints 210 titles and 368 assertions over the nine files at the base.

## Self-Check: PASSED

- `97-ROWS.md`, `97-RED-EVIDENCE.md` and `97-05-SUMMARY.md` exist.
- `e5eea4bf` and `faf196b5` are ancestors of HEAD, each carries the one trailer, and `97-check.mjs commit` passes for both.
- `plan_head_before..HEAD` counts 2 commits; no scratch directory remains under the temp root and the repository holds no `.stryker-tmp/` or `.vitest/`.

---
*Phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row*
*Completed: 2026-11-28*
