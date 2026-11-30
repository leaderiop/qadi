---
phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions
plan: 10
subsystem: devtools
tags: [devtools, gates-join, evidence, rows-ledger, variants]

requires:
  - phase: QD-92 plan 09
    provides: "the rewrite commit a01b9b8d: JoinSources, joinSourcesOf, fromRegistry, fromAsked, joinQuestions(sources)"
  - phase: QD-92 plan 06
    provides: "the 96-cell golden the variants fail"
  - phase: QD-92 plan 07
    provides: "the quiet row the key variant fails"
provides:
  - "the rewrite commit's pnpm circular verdict recorded under its subject and sha"
  - "92-ROWS.md: every base title of the joinQuestions describe with its fate; the removed combination names its refusing pin"
  - "five variants of the join's new arms, each seen failing on a scratch clone, six evidence blocks"
affects: [QD-92 plan 11, QD-92 plan 15, QD-92 plan 16]

actuals:
  tokens: 9000
  tasks: 1
  commits: 1
plan_head_before: 0e16ac1de11d72059f384f86159a8046eead65fa
plan_head_after: 768de755434437ad46bcc2bcba49efe75708a40d

tech-stack:
  added: []
  patterns: []

key-files:
  created:
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-ROWS.md
  modified:
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-RED-EVIDENCE.md

key-decisions:
  - "Only 'the two failures are independent' is fated split; 'a registry that could not be read is Failed ...' is fated input rewritten as the plan says, its note stating that its base input also carried guards beside the failure, the combination the same pin refuses (decided autonomously)"
  - "The key variant is run under two kinds (vitest, then typecheck) as two evidence blocks, key-raw-flag and key-raw-flag-typecheck, on the same scratch edit (the plan asks for both)"

requirements-completed: []

duration: 12min
completed: 2026-11-27
status: complete
---

# Phase 92 Plan 10: The rows ledger and the join's variants Summary

**The rewrite's `pnpm circular` verdict is recorded (no cycle, 246 files), all 12 base titles of the join's tests are accounted for in `92-ROWS.md` with the removed combination naming its refusing pin, and each new arm of the join is seen failing on a scratch variant, at runtime or at the compiler.**

commits: 768de755 (docs(92-10): record the rows ledger and the join's variants)

## What was done

- Appended `## Plan 10` to `92-RED-EVIDENCE.md` and ran `92-check.mjs circular --record` for the rewrite's subject: commit `a01b9b8d`, exit 0, `Processed 246 files (809ms) (68 warnings)`.
- Wrote `92-ROWS.md`: `base titles: 12`, `head titles: 12`, eleven `input rewritten` rows and one `split` (`the two failures are independent`, naming `Gates.tst.ts: a registry read cannot carry guards and a failure together`). `92-check.mjs rows` exits 0.
- Five variants, each on its own scratch clone at the plan's starting head, run through `92-check.mjs variant`:

| Variant | Kind | Edit | Failing text |
| ------- | ---- | ---- | ------------ |
| `fromasked-failed-withheld` | vitest, golden | `fromAsked`'s `Failed` arm returns `QUESTIONS_UNSAMPLED` while unsampled | `registry=Unwatched asked=Failed supplied=absent poll=unsampled` cell differs |
| `fromregistry-failed-claims` | vitest, golden | `fromRegistry`'s `Failed` arm answers `askingOf` with `[]` | `registry=Failed asked=Unhanded supplied=listed poll=unsampled` cell differs |
| `fromregistry-read-copies` | vitest, golden | the `Read` arm hands `[...instances]` | the cell `registry=Empty ...` differs, and the identity title fails (`expected [] to equal []`) |
| `fold-flag-kept` | typecheck | `joinSourcesOf` returns `unsampled: pollUnsampled` for supplied questions | `Gates.ts(372,7): TS2322` not assignable to `JoinSources` |
| `key-raw-flag` | vitest, `DockModel.test.ts -t "the questions store moves once per key field"` | the key written as the raw literal without the fold | `a status flip with supplied questions keeps the snapshot` fails |
| `key-raw-flag-typecheck` | typecheck, same edit | same | `DockModel.ts(349,7): TS2322` not assignable to `JoinSources` (plus TS6133 for the unused import) |

- Scratch root removed (`scratch-clean --check` exits 0), `git status --porcelain -- packages` prints nothing, no `.stryker-tmp/` or `.vitest/` left.

## Verification

| Check | Result |
| ----- | ------ |
| `92-check.mjs rows` | exit 0, 12 base titles, 12 at HEAD |
| `92-check.mjs commit "docs(92-10): record the rows ledger and the join's variants" <the two paths>` | exit 0 |
| evidence file | one circular verdict, six variant blocks, none `result: passed, not evidence` |
| `git status --porcelain -- packages` | empty |

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Threat Flags

None. T-92-24 is mitigated: `rows` checks every base title and its stated count, and `pins` (plan 11) will check that the refusing pin title the ledger names exists in `Gates.tst.ts`.

## Next

Ready for 92-11.

## Self-Check: PASSED

- `92-ROWS.md` exists: FOUND.
- commit `768de755` is an ancestor of HEAD: FOUND.
