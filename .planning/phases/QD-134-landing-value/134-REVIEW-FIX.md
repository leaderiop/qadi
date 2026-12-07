---
phase: QD-134-landing-value
fixed_at: 2026-12-07T00:00:00Z
review_path: .planning/phases/QD-134-landing-value/134-REVIEW.md
iteration: 2
findings_in_scope: 2
fixed: 2
skipped: 0
status: all_fixed
---

# Phase QD-134: Code Review Fix Report

**Fixed at:** 2026-12-07
**Source review:** .planning/phases/QD-134-landing-value/134-REVIEW.md
**Iteration:** 2

**Summary:**
- Findings in scope: 2 (WR-14, WR-15; IN-09's two descriptions were also brought in line, as the task asked)
- Fixed: 2
- Skipped: 0

## Fixed Issues

### WR-14: The Part 11 "closed set of verbs" is satisfied by the word "records" or "supports" used as a noun

**Files modified:** `scripts/lib/website-tables.mjs`
**Commit:** 48166d45f
**Applied fix:** `ALLOWED` (a bare word-bounded regex per verb, tested anywhere in the sentence) is replaced by `LEADS_WITH_VERB`: the allowed verb must be the sentence's first word, or the first after the subject `Qadi` or `It`, and not followed by `are`, `is` or `of` (a noun use). `verb-none` and `verb-closed` both use it. Every sentence of the owner-approved table, as it renders today, still passes (all start with a verb, or with `Qadi`/`It` plus one, or are one of the four `PART11_DESCRIPTIVE_SENTENCES`); no Part 11 cell text changed.

Planted cases, all shown failing before the fix (the self-check listed these four labels as unmet) and passing after:
- "Qadi protects the audit records." after a valid sentence: `verb-closed`
- a cell whose only allowed word is a noun ("Qadi protects the audit records through ..."): `verb-none`
- "Supports are kept in sync.": `verb-closed`
- control that must pass: "Records ..., defines a port for the trail, and detects gaps ... Qadi supports a keyed read. It records decisions, not changes."

Requires human verification (logic rule): a later clause of a coordinated sentence is held only to the forbidden-verb list, so "Records X, and protects Y." still passes. A `shortcut:` comment on `LEADS_WITH_VERB` records it. Splitting clauses reliably is not possible from commas alone (the real cells list exports with commas and "and"), so a clause parse is the upgrade if one slips.

### WR-15: `[part11-table]` never checks that the built page renders no row the data does not have

**Files modified:** `scripts/lib/website-tables.mjs`
**Commit:** e59662962
**Applied fix:** the `part11-` ids are now collected from `<tr id="part11-...">` only, and any rendered id that is not one of the data's `slugOf(row.ref)` fails `row-set`; the existing `anchor` checks still cover a missing or duplicated id, so the rendered rows equal the data's exactly. Planted case "a rendered row the data does not have" (one extra id) expects `row-set:`; it was unmet before the fix and passes after. The real page passes (17 rows).

### IN-09 (the two descriptions only): DoD row 31's paragraph and the `part11.js` header

**Files modified:** `spec/process/definitions-of-done.md`, `apps/website/src/data/part11.js`
**Commit:** 3b2d35785
**Applied fix:** the `[part11-table]` paragraph under row 31 now states the sentence-leading verb rule, the four approved descriptive sentences, the forbidden verbs in any cell, the per-row text comparison and the exact `part11-` row-id set; the `part11.js` header says the same in comment form. The existing Revision 1.35 / CCR-QD-550 history entry carries a clause for it; no new revision. `node scripts/check-dod-table.mjs`: 31 steps match, 238 references resolve.

## Verification

Run in the main checkout of the worktree (`qadi-website`, branch `website`), not an isolated worktree; the exit codes are in the scratchpad (`v-*.exit`), all 0:

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm --filter @qadi/website build` | 0 | 51 pages built |
| `node scripts/check-website-claims.mjs` | 0 | `[part11-table]` self-check 108 cases; 17 rows covering 17 controls |
| `pnpm --filter @qadi/website test` | 0 | 14 files, 299 tests |
| `pnpm --filter @qadi/website exec playwright test e2e/compliance.spec.ts --reporter=line` | 0 | 11 passed |
| `node scripts/check-dod-table.mjs` | 0 | 31 steps, 238 references |
| `pnpm exec oxlint scripts/lib` | 0 | warnings only, none on lines this change touched |

The root `pnpm check` was not run, as instructed. No server was left running.

Note: `.planning/phases/QD-134-landing-value/134-11-SUMMARY.md` showed as modified in `git status` after the start of this run. This fixer did not touch it, and it is left uncommitted.

---

_Fixed: 2026-12-07_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 2_
