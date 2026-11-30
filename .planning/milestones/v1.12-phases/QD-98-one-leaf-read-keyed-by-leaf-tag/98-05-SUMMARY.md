---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
plan: 05
subsystem: phase-check
tags: [phase-check, rows-ledger, seen-failing, evidence]
status: complete
requires:
  - 98-01 (the commit table, phase_base, the run rules)
  - 98-03 (98-check.mjs's shared modes, variant and evidence)
  - 98-04 (the late modes rows, shape, names, typing, bench, landed, proof, records and close)
provides:
  - "98-ROWS.md: the rows ledger at phase_base, 682 base titles of the eleven files, every fate open, tables two to four empty"
  - "98-RED-EVIDENCE.md ## Plan 05: 25 blocks, every mode of the phase check seen failing once on a scratch variant"
affects:
  - 98-08 to 98-19 (every commit that edits a title-bearing test file sets its fates in 98-ROWS.md; close reads the evidence)
tech-stack:
  added: []
  patterns:
    - "A variant is built from a state the mode passes on, that pass is run first, then exactly one edit is planted and the mode is recorded through variant"
    - "A refusing mode (variant, seen-failing, evidence, scratch-clean --check) is seen failing by running its refusal as the variant's command"
key-files:
  created:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-ROWS.md
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-05-SUMMARY.md
  modified:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-RED-EVIDENCE.md
decisions:
  - "The runner cross-check uses vitest list --staticParse=false: the default static list reads every call whose name starts with test (testLayer(subjectWith({}))) as a test, so it is not the runner's count; no title-reader defect was found and 98-check.mjs is unchanged"
  - "close is seen failing at its third child, trailers, not its second: base is the second child of CLOSE_ORDER and cannot be failed while trailers is reachable on the same clone"
  - "The inner close runs with TMPDIR set to a fresh directory, so its scratch-clean --check child does not see this plan's own clones"
metrics:
  duration: "not measured exactly: the ledger commit landed at 11:28 UTC and the evidence commit at 11:42 UTC; the session spanned a context compaction"
  completed: 2026-11-29
  tasks: 2
  files: 2
requirements: [LREAD-04, WX-06]
requirements-completed: []
estimate:
  tokens: 120000
actuals:
  tokens: 28000
  tasks: 2
  commits: 2
plan_head_before: 2ee3352f80dd22df290967346e757a49ec3ea769
plan_head_after: ac9668bb8b6329d16f8bbb2719fac80c468cb741
commits: 2
---

# Phase 98 Plan 05: The Rows Ledger and Every Mode Seen Failing Summary

The plan has two outputs. The rows ledger `98-ROWS.md` records 682 base titles from eleven files at phase_base, every fate `open`, and `rows` and `rows --close` pass on it. All 25 modes of the phase check were seen failing once, each on a scratch clone by one planted edit, and the failures are recorded under `## Plan 05` of `98-RED-EVIDENCE.md`. `evidence --plan 05` passes over all 25 tokens. Nothing was planted in the main tree, and `scratch-clean --check` passes at the end.

## Commits

| Task | Commit | Subject | Files |
| ---- | ------ | ------- | ----- |
| 1 (tracer) | `ac98aca1` | `docs(98-05): record the base titles of the edited test files` | `98-ROWS.md` |
| 2 | `ac9668bb` | `docs(98-05): record the phase check's modes seen failing` | `98-RED-EVIDENCE.md` |

Each commit has the one trailer, and the `commit` judge passes on both. `trailers` passes over the 11 commits since phase_base.

## Task 1: the ledger

- Table one is `rows --inventory` at phase_base: 682 rows `| <file> | <title> | open | |`, in source order.
- Tables two to four (added titles, cited rows, removed assertions) are empty, with their headers.
- The header states:
  - the six fates;
  - the ledger, assertion and literal rules, including the one allowed literal change: the SinkCodec `{ _tag: "MissingResourceId" }` payload;
  - each file's cross-check against its runner.
- **Cross-check.** The runner counts tests, not `describe` calls. It expands a table-driven call site into one test per row, and runs the tests of a `describe` built in a loop once per pass of the loop. Each difference is accounted for in the ledger header. The figures, inventory `it` calls against the vitest `list --staticParse=false` count:

  | File | Inventory | vitest |
  | ---- | --------- | ------ |
  | QadiHttpError | 22 | 55 |
  | SinkCodec | 141 | 171 |
  | PortAccess.test | 23 | 69 |
  | PortFacts | 29 | 72 |
  | PortRemote | 41 | 90 |
  | Evaluate | 215 | 225 |

  - LeafRowAgreement, DecisionHistory and SignatureHistory match exactly.
  - `PortAccess.tst.ts` ran 10 tests and 13 assertions in both tstyche passes.
- **vitest's static list.** vitest 5.1.0's `list` parses statically by default. It counted every call whose name starts with `test` (such as `testLayer(...)`) as a test, which gave Evaluate 428. With `--staticParse=false` the counts above are the runner's.
- **The steps file.** `port-calls.steps.test.ts` has 29 step patterns and no `describe`, `it` or `test` call. The acceptance runner counts the 12 scenarios of `port-calls.feature`, whose 59 steps match those patterns, and its static `list` fails with "No test suite found". There is no per-title count to compare, and this is not a reader defect.
- No title-reader defect was found, so `98-check.mjs` is unchanged and the commit holds `98-ROWS.md` alone.
- **Tracer gate.** `rows` was re-run after the commit and passed, so expansion went ahead.

## Task 2: the 25 tokens

In each case below the passing state was confirmed first, either on the base clone `modes` or with the variant's precursor. The table says what was planted after that.

| Token | Planted edit | Failing text (first line) |
| ----- | ------------ | ------------------------- |
| base | a plain clone, which has no local arch-wave-16 ref | the local arch-wave-16 branch is gone |
| commit | the workloads commit plus `packages/core/bench/extra.txt` | the commit holds …extra.txt, which the phase table does not give |
| unchanged | a comment line appended to `stryker.config.mjs` | stryker.config.mjs differs from phase_base |
| trailers | a commit ending with the trailer twice | …the message has 2 Co-Authored-By lines, not one |
| stray | a commit, subject `chore: tidy the phase check`, appending a comment line to `98-check.mjs` | …touches …98-check.mjs and has no explanation: its subject is no row of the phase table |
| scan-ids | a comment naming a decision number above a `requireResourceId` signature in `ScopedLeaf.ts` | packages/core/src/ScopedLeaf.ts:63 names a decision number |
| scan-forbidden | `const width = 1 as number;` inside `requireResourceId`'s body | packages/core/src/ScopedLeaf.ts:73 uses an as cast |
| circular | `import "./ScopedLeaf.ts";` added to `Errors.ts`, which `ScopedLeaf.ts` imports | pnpm circular exited 1 and did not print No circular dependency found |
| net-held | one `it` of `Errors.test.ts` retitled | packages/core/test/Errors.test.ts differs from phase_base (M) |
| rows | one `it.effect` of `PortAccess.test.ts` retitled, the ledger untouched | the row of PortAccess.test.ts: … is open and its title changed |
| rows-removed-assertion | on a clone whose ledger marks the title kept, `assert.instanceOf(r.failure, AttributeResolveError);` removed with table four empty | …lost 1 assertion(s) with no table-four row |
| shape | refactor-subject commit: `ScopedName` exported, the three scoped descriptions as `& ScopedName<…>` with one `leafName` each, readScoped's `relation` parameter kept | readScoped … keeps its relation parameter |
| names | refactor-subject commit: name arguments dropped everywhere except `leaf.event` in DecisionHistory.ts:448 | DecisionHistory.ts:448: requireResourceId passes leaf.event … |
| typing | pins commit with one `askActed` pin; variant file expecting `Effect.Effect<string>` (the `boolean` twin passes) | the base pin has 0 variant pin(s) of equal expectation |
| bench | workloads commit (41 keys) and a pre-registration that passes `bench --pre`, then amended so `slice.patch.sha256` is 64 zeros | …slice.patch.sha256 is not the SHA-256 of …slice.patch |
| landed | refactor, fix and recorded patches that pass `landed slice`, then one letter of the refactor patch's added line changed | the refactor commit's diff outside .planning/ differs … |
| proof | a workloads-subject commit with no `98-COMMITS.md` block | 98-COMMITS.md holds 0 blocks for … not one |
| records | rejected-branch decision records that pass `--part decision`, then the ADR's Status set to the lands string | …211-…md's Status is not: … |
| records-decider-field | rejected-branch records and restated passages that pass `--part behaviours`, then `(ScopedName)` dropped from INV-QD-441's Source | INV-QD-441 does not name ScopedName … in its **Source**: paragraph |
| records-sweep | `verdict: lands` and the 38 read-name mentions in the five sweep documents replaced, which passes `--part sweep`, then `` by `askActed` `` added to a REQUIREMENT of BEH-QD-445 | …30-port-calls.md:334 names askActed … |
| close | the 22 missing required table commits planted (passing scratch-clean --check, base and trailers), then the last one amended to carry the trailer twice | 98-check.mjs trailers exited 1 |
| variant | inner `variant … -- true` | the command passed: a run that passed is not evidence |
| seen-failing | inner `seen-failing -t "a typed failure passes through as the same instance"`, a green title | the run exited 0: nothing failed |
| evidence | inner `evidence --plan 05 no-such-token` | the evidence holds no ### no-such-token: block … |
| scratch-clean | inner `scratch-clean --check` while the scratch root holds the clones | …/qd98 still exists |

Each block in the evidence file holds the exact text of its run; the table gives its first line, shortened.

- **Rebuilt variants.**
  - scan-forbidden was first planted with `as string`. It was rebuilt to the plan's single `as number` line.
  - circular's inner `--record` would have appended to the main evidence file. It was run with `QD98_MAIN_TREE` pointed at the clone, and the clone's evidence file was reset before recording.
- **Inner `variant` writes nothing.** The `variant` token's inner run left no `### inner` block in the evidence file (grep count 0).
- **Block order.** The `seen-failing` block was recorded after `evidence` and `scratch-clean`. It was moved, unchanged, to stand in token order before `evidence`, and `evidence --plan 05` was re-run and passed after the move.

## Deviations from Plan

1. **close fails at the third child, not the second.** `CLOSE_ORDER` runs scratch-clean --check, then base, then trailers. A doubled trailer therefore fails at the third child, after the first two print `ok`. The block records all three lines.
2. **The failing text sits in a fenced block.** `variant` writes the first three non-blank lines of the run in a code fence, which is the mode's own format. The backstop truth says "plain text". The content is the run's text, unaltered.
3. **circular's failing text names no file.** The mode prints only "pnpm circular exited 1 and did not print No circular dependency found". The cycle's two files are named in the block's `- edit:` line instead.

No source, test or config file of the main tree was edited. The owner's ` M README.md` and ` M .planning/config.json` and the untracked files were left untouched and unstaged.

## Known Stubs

None.

## Self-Check: PASSED

- FOUND: `.planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-ROWS.md`
- FOUND: `.planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-RED-EVIDENCE.md`, with 25 `### ` blocks under `## Plan 05`
- FOUND: `ac98aca1` and `ac9668bb` are ancestors of HEAD
- `evidence --plan 05` over the 25 tokens exits 0, `rows` passes, `trailers` passes over 11 commits, and `scratch-clean --check` exits 0
