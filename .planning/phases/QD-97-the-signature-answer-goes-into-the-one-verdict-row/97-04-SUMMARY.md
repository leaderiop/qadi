---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
plan: 04
subsystem: testing
tags: [phase-check, syntax-tree, rows-ledger, net, base-pins, shape, proof, self-test]

requires:
  - phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
    provides: "97-check.mjs shared modes, the 33-row subject table, judgeScanRange, the scratch and evidence helpers (plan 03)"
provides:
  - "97-check.mjs: the modes net-held, base-pins-held, rows [--inventory|--close], shape and proof [--record], a syntax-tree reader for titles, assertions and declarations, and a 791-case self-test"
affects: [97-05, 97-06, 97-09, 97-10, 97-11, 97-12, 97-13, 97-17, 97-18]

phase_base: cdb174c98b37620bcb9351b84a64e6c82e8a6446
plan_head_before: a9a1fde5ca1e5f887ad96788c9d8bbd98c4f7fc6
plan_head_after: fd586f860d1d84860ba37553f8dbb49bb19ecacc
commits: 1
check_commit: fd586f86

actuals:
  tokens: 33400
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["titles, assertions and declarations are read from the compiler's syntax tree through one child process, never by a regular expression over source", "each judge is a pure function over parsed inputs with a thin reader, and the self-test plants every clause both ways", "the shape judge states the post-move shape and is red on the base by design"]

key-files:
  created:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-04-SUMMARY.md
  modified:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs

key-decisions:
  - "The tracer's tasks are one plan commit, as in plan 03: the commit table allows exactly one commit with the plan's subject."
  - "A lost assertion is allowed only by an exact table-four row, judged per (file, title, text) in both directions: the target's copies of a text must equal the base copies less the rows, so a line still present and a line gone with no row both fail."
  - "A `kept` or `open` title may change its body but not lose an assertion text; a `retargeted` title with an unchanged body fails; `open` with a changed body fails."
  - "The proof's surface step is judged by side of the move: before the move commit the compare exits 0 and prints `surface-diff: equal`, at and after it the compare exits 1 and its key figure lists exactly the nine SURFACE_DELTA lines, sorted, so the judge reads the set back."
  - "Old names are searched as whole words in the raw text of every package source and test file (a comment counts), while readers of `signatureMatches` are read from the syntax tree, so a mention in a comment is no read."

requirements-completed: []
requirements-addressed: [SROW-01, SROW-02, SROW-03, WX-06]

duration: about 1 h 40 min
completed: 2026-11-28
status: complete
---

# Phase 97 Plan 04: the net, rows, shape and proof modes Summary

**`97-check.mjs` now reads the nine edited test files as the compiler does (207 titles, 355 assertions), judges the four-table rows ledger with an assertion-level allowance, holds the net and the two base pins, states the shape the move leaves (red on the base by design) and judges a per-commit proof record, with a 791-case self-test planting each judge both ways.**

## Performance

- **Duration:** about 1 h 40 min
- **Tasks:** 2 (written together, committed as the plan's one commit)
- **Files:** 1 modified (`97-check.mjs`, 3594 lines, +1609 -6)

## Accomplishments

- A syntax-tree reader (`astOf`, `parsedFiles`, `fld`, `fldAll`, `walkTree`) runs one child over planted or real texts. `titleCalls` finds `describe`, `it` and `test` calls with their `.skip`/`.only`/`.each`/`.effect`/`.live`/`.scoped` forms and `it.layer(layer)(...)`, reads a line-continued string as one string, finds a title on the line after `it.effect(`, and leaves out a substitution template and a `pattern.test("...")` method call. Assertions are the outermost `assert`/`expect` calls of a title's own callback, nested titles excluded and `fc.assert` bodies included.
- `rows --inventory` prints, per edited file, each title with nesting, line and assertion count, then totals: 207 titles and 355 assertions in 9 files (DecisionHistory 33/63, SignatureHistory 45/78, LeafNeeds 31/77, PortFacts.characterisation 34/28, PortRemote 50/73, surface 2/1, and the three `.tst.ts` files 1/2, 1/2, 10/31). SignatureHistory's 45 titles match an independent grep count.
- `rows` judges `97-ROWS.md` (four tables recognised by header line): a base title with no row, a row naming no base title or an unedited file, an unknown fate, `open` after the title changed or at `--close`, a `renamed` or `moved` fate with no existing target, an unlisted added title, a table three that cites no existing row, and, at `--close` without the devtools characterisation file, a table three that misses one of the six outcomes and skips. The assertion judge refuses a lost assertion with no exact table-four row, a row whose line is still in the title, a row naming a wrong title or text, a `deleted` or `open` title, a duplicate, and a line twice at the base with one row (fails) or two (passes). The ledger does not exist yet, so `rows` reports that.
- `net-held` passes on the tree (268 net files byte-identical, none deleted or renamed; a new file is allowed). `base-pins-held` reports nothing to judge until plan 09's birth commits exist, then holds each pin file: titles, the two `EXPECTED_*` tables, and the text beyond imports and the four adapters (the second file byte for byte).
- `shape` states every clause of the post-move shape from the syntax tree: the leaf of the rows, `LeafNeeds.ts`, the acted record (non-exported `ActedRow` with two call signatures, non-exported generic `actedRow` whose inner `row` has two overload signatures, `ACTED_ROWS` keyed exactly `HasActed`/`HasNotActed`), the fixture judgements, `askSignature`'s single unwrapped return, the walk's call, `Remedies.ts` (`isHeld` three times, no hand comparison, no `.matched`/`.onFile`), the barrel groups, the two `signatureMatches` readers and none of the four old names in any package source or test. It is red on the tree by design (71 lines, 40 of them clause failures and the rest old names still present), because the move has not happened; plan 06 records this and plan 12 turns it green.
- `proof` judges `97-COMMITS.md` against the commits that exist (sha, table order, once, no block for a non-table commit, every step at exit 0 with the surface step at exit 1 at and after the move and its nine differences listed, gate 13 figure 943 before the move and 946 at and after, passing test counts) and says nothing to judge while no code or gate commit exists. `proof --record "<subject>"` refuses an empty range through `judgeScanRange`, checks the subject, its single commit, the tree at the commit's content, a clean tree and no left runner directory, runs the seven steps, judges its own block and only then appends it.
- The self-test grew from 481 to 791 cases: planted titles (next-line, continued string, template, layered, nested, `fc.assert`), the rows ledger both ways (more than sixty planted cases including the pipe-in-code-span cell and the four-table header recognition), the net, the base pins (a table edited by one character, an adapter body or import edited, a title edited, an `it` removed, an expectation moved into an adapter), every shape clause mutated once, and the proof both ways with the real nine-line delta.

## Task Commits

1. **Tasks 1 and 2 (one plan commit):** `fd586f86` `chore(97-04): add the phase check's net, rows, shape and proof modes`, holding exactly `97-check.mjs`, with the one trailer (`node 97-check.mjs commit ...` passes).

**Plan metadata:** the `docs(97-04): complete the net, rows, shape and proof modes plan` commit that carries this summary, STATE.md and ROADMAP.md.

## Verification

- `node 97-check.mjs --self-test` ends `self-test: 791 passed`; `pnpm exec oxlint 97-check.mjs` is clean.
- On the tree after the commit: `net-held` passes, `base-pins-held` and `proof` report nothing to judge, `rows` reports the missing ledger, `rows --inventory` prints the counts above, `trailers` (9 commits) and `stray` (9 commits, each explained) pass, `scratch-clean --check` passes.
- `shape` is red on the base and names every failing clause (the signature leaf, `LeafNeeds.ts`, `DecisionHistory.ts`, `SignatureHistory.ts`, `PortAccess.ts`, the walk, `Remedies.ts`, the barrel and the old names).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The syntax-tree reader needed `asteriskToken`**
- **Found during:** Task 2 (reading `askSignature`)
- **Issue:** `yield*` and `yield` are the same node kind; the child's field list did not carry the asterisk.
- **Fix:** `asteriskToken` added to `AST_FIELDS`.
- **Files modified:** `97-check.mjs`
- **Commit:** `fd586f86`

**2. [Rule 1 - Bug] A planted describe wrapper needed a base row of its own**
- **Found during:** the first self-test run
- **Issue:** the planted test files wrapped every `it` in a `describe`, which the ledger rightly asked a row for.
- **Fix:** the planted files hold top-level `it` calls.
- **Files modified:** `97-check.mjs`
- **Commit:** `fd586f86`

**Total deviations:** 2 auto-fixed (1 blocking, 1 bug), both inside the one plan file.
**Impact on plan:** none on the plan's outputs.

## Issues Encountered

- The shape judge cannot be seen green on real code until plan 12; its clauses were therefore planted from the plan's stated post-move shape (including the orchestrator's revision of the acted row) and each mutated singly. A clause that disagrees with the real code at plan 12 is a reviewed edit with its own explanation, as with the other judges.
- A temporary tree-printing mode used to confirm the node field names was removed before the commit.

## Known Stubs

None.

## Next Phase Readiness

- Plan 05 sees the shared modes fail through `variant` and `seen-failing`; plan 06 records `shape` red on the base; plan 09 adds the two characterisation files that `base-pins-held` holds; plan 10 and later write `97-ROWS.md`; `proof --record` is run after each code and gate commit from plan 09 on.
- Plan 07 still has to create `97-earlier-checks.mjs`, which `JUDGES` already names.

## Self-Check: PASSED

- `97-check.mjs` and `97-04-SUMMARY.md` exist.
- `fd586f86` is an ancestor of HEAD, carries the one trailer, holds one path, and `97-check.mjs commit` passes for it.
- `plan_head_before..HEAD` counts 1 commit; no scratch directory remains under the repository.

---
*Phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row*
*Completed: 2026-11-28*
