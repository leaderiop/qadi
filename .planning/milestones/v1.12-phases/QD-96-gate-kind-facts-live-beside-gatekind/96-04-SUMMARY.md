---
phase: QD-96-gate-kind-facts-live-beside-gatekind
plan: 04
subsystem: testing
tags: [phase-check, syntax-tree, rows-ledger, net, shape, proof, self-test]

requires:
  - phase: QD-96-gate-kind-facts-live-beside-gatekind
    provides: the shared modes of 96-check.mjs, the subject table, the evidence file and the surface base record
provides:
  - "96-check.mjs: the early phase modes net-held, base-pins-held, literals, rows [--inventory|--close], shape [--stage facts|derived], comments [--stage facts|derived] and proof [--record <subject>]"
  - "a syntax-tree reader inside the script (a hidden --ast-child mode) that the titles, the record and the identity are read through"
affects: [96-05, 96-06, 96-08, 96-09, 96-10, 96-11, 96-12, 96-13, 96-14, 96-15, 96-19]

phase_base: 860c43e903db1b401bd0bff09c563bb536e088db
plan_head_before: 3380e1487b9fa41312ca0941094f8c1e5419c402
plan_head_after: 908559e6b85219506f41693bc5c4e202feaa1d69
commits: 1
check_commit: 908559e6b85219506f41693bc5c4e202feaa1d69
self_test: 617 passed

actuals:
  tokens: 27830
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["titles and declarations read from the repository's own TypeScript syntax tree through one child of the script, never a pattern over source text", "a judge per mode over planted texts, batched through one tree read in the self-test"]

key-files:
  created: []
  modified:
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs

key-decisions:
  - "The syntax-tree reader lives in 96-check.mjs as a hidden `--ast-child` mode run through the repository's `runTypescriptChild`, because the plan's one commit may hold no other file."
  - "The proof has seven steps (type check, build, house-style, react tests, type tests, api-surface, surface compare against the base) and a `- sha:` line under a `## <subject>` heading; madge stays in `circular`, which plan 03 owns."
  - "A `describe` title has no body: its property is its tests', so a `kept` fate on a describe is judged by presence only."
  - "A title matches by its whole text with a tally, so a title that is the start of another is its own row."

requirements: [GKIND-01, GKIND-04, WX-01]
requirements-completed: []

duration: about 3 h (two sessions)
completed: 2026-11-28
status: complete
---

# Phase 96 Plan 04: The phase check's net, rows, shape and proof modes Summary

**`96-check.mjs` grew by 1394 lines to 3136: seven early phase modes that read titles, the record, the identity and the sentence counts from the TypeScript syntax tree, with a 617-case self-test (189 new) that plants a pass and a failure for every judge.**

## Accomplishments

- Titles (T-96-07): `rows --inventory` reads each `describe`, `it` and `test` call from the tree, so a title on the line after `it(`, a `.skip`, `.effect` or `.each` form and a substitution-free template are found, and a title inside a comment or a string is not. Comment-blanked, whitespace-collapsed bodies make a comment-only edit no change.
- `rows`: the ledger `96-ROWS.md` holds one row per base title (matched by its whole text with a tally) with a fate of `open`, `kept`, `retargeted`, `renamed`, `moved` or `deleted`, and a second table for added titles. Each fate is borne out by the tree; `--close` refuses `open`; a `deleted` row needs a reason and a backticked holder; a `moved` target must exist.
- `net-held`: the 64 test files of `packages/react/test` at `phase_base` but the three edited ones are byte-identical, none deleted or renamed, and the two named net files are among them; a new file passes.
- `base-pins-held`: the two kind-change pins must have exactly one birth commit (the plan 09 subject), be identical to that commit's block now, and name neither `wraps` nor `KIND_FACTS`. It says nothing to judge before that commit.
- `literals`: the four tests that never name the record do not; once the facts commit exists the one golden names it once, as `expect(KIND_FACTS).toStrictEqual(<object literal of booleans>)`.
- `shape --stage facts|derived`: the record's declaration, annotation (no `Partial`, no `satisfies`, no cast) and eight rows in the union's order, `KindFacts` as exactly two readonly boolean members, the record read in `useGates` (and at `derived` also in `reconcile`) and nowhere else, `useGate.ts` importing it as a value, the barrel naming neither name, the wrapping-kinds sentence count (3, then 1 on `KindFacts.wraps`), and at `derived` `sameIdentity` of exactly `kind`, `atom` and `marker`, `GateIdentity` of five keys and no identity that names `wraps`.
- `comments --stage facts|derived`: no line of the package's source or tests says what a stage removes, and the first sentence of `sameIdentity`'s doc names exactly `kind`, `atom` and `marker`.
- `proof [--record "<subject>"]`: judged only over the table's code commits (plans 09, 11, 12, 14 and the optional 18). Blocks must follow the table's and history's order, carry the commit's own sha, have all seven steps at exit 0, show 943 at api-surface, `surface-diff: equal`, and passing test counts. A review fix has no block and no `proof` failure, yet `circular` still fails without its madge line (planted). `--record` refuses a subject outside the table, a dirty tree, a tree not at the commit's content, a left runner directory and a block already written.

## Title inventory, as measured at `phase_base`

`rows --inventory` finds 36 titles in the three edited files. The plan's "31" counts `it` and `test` titles only; the five `describe` titles are the difference.

| File | Titles | Breakdown |
| ---- | ------ | --------- |
| `packages/react/test/GateWriter.reconcile.test.ts` | 21 | 4 describe, 17 it, 0 test |
| `packages/react/test/GateWriter.reconcile.tst.ts` | 5 | 0 describe, 0 it, 5 test |
| `packages/react/test/GateWriter.test.tsx` | 10 | 1 describe, 9 it, 0 test |

The three titles that start on the line after `it(` (lines 209, 240 and 343 of the reconcile test file as first printed) are found. Plan 05 cross-checks this count against vitest's and tstyche's own reports.

## Verification (run on the committed HEAD `908559e6`)

| Check | Result |
| ----- | ------ |
| `96-check.mjs --self-test` | exit 0, `self-test: 617 passed` |
| `pnpm exec oxlint 96-check.mjs` | no finding |
| `96-check.mjs commit "chore(96-04): add the phase check's net, rows, shape and proof modes" <the file>` | exit 0 |
| `rows --inventory` | exit 0, 36 titles (above) |
| `rows` | exit 1, only "96-ROWS.md does not exist or is empty": the ledger is written by plan 05 |
| `net-held`, `literals`, `comments --stage facts`, `base-pins-held`, `proof`, `scratch-clean --check` | exit 0 (the last three say nothing to judge or nothing left) |
| `shape --stage facts` | exit 1 on the base: the record has not moved. It reports that `GateWriter.ts` declares no `KindFacts` and no `KIND_FACTS`, that `useGate.ts` still declares the record and does not import it, and nothing about the sentence count (3 at the base is what the stage states). Plan 06 records this as the failure it is; plan 12 turns it green |
| `shape` and `comments` at `derived` | exit 1 on the base, as they must be before the derivation |
| `pnpm test:tstyche packages/react` | exit 0, `Tests: 61 passed, 61 total`, the figure `proof` reads |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The syntax-tree reader had to live in `96-check.mjs`**
- **Found during:** Task 1
- **Issue:** the plan's one commit holds only `96-check.mjs`, yet `typescript/unstable/sync` needs a project and a server child, so no helper file could be added.
- **Fix:** a hidden `--ast-child` mode (not in `MODES`), run through the repository's `runTypescriptChild`; the tree goes through a file in a scratch directory because a child's output is capped, and the self-test reads all planted texts in one child call.
- **Files modified:** `96-check.mjs`

**2. [Rule 1 - Bug] A question token was not a named field**
- **Found during:** Task 2 self-test
- **Issue:** the reader's `questionToken` field is not reported by the server, so an optional `KindFacts` member passed.
- **Fix:** the judge looks for a `QuestionToken` child.

**3. [Lint] A control character in a regular expression**
- **Fix:** the block break in comment prose is `¶`, not U+0000, so oxlint's `no-control-regex` is clean.

**Total deviations:** 3, all inside the one file. **Impact:** none on later plans.

## Notes for the next plans

- `proof --record` was not run end to end: no code commit of the table exists yet. Its steps and its key-figure reading (`Tests  N passed (N)` from vitest, `Tests: N passed, N total` from tstyche) were checked against the real tstyche output; the record path is exercised by plan 09's first code commit.
- A line such as `a.wraps === b.wraps` is reported twice at the same line by `shape --stage derived` (both sides are property reads); cosmetic.

## Known Stubs

None. The script has no placeholder, empty value or TODO.

## Threat Flags

None. The script reads git and the tree and writes only the evidence file, the proof record and its scratch directory; it adds no network surface and no dependency.

## Issues Encountered

None blocking.

## Self-Check: PASSED

- `96-check.mjs` exists; commit `908559e6` is an ancestor of HEAD, holds exactly that file and the one trailer, and is the only commit with its subject.
- The self-test passes (617), oxlint is clean, no `<S>`, `.vitest/` or `.stryker-tmp/` is left, and nothing outside `.planning/` changed.
- Requirements GKIND-01, GKIND-04 and WX-01 are not marked complete; they close at verification.

---
*Phase: QD-96-gate-kind-facts-live-beside-gatekind*
*Completed: 2026-11-28*
