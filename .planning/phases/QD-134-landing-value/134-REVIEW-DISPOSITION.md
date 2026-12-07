---
phase: 134
review: 134-REVIEW.md
titles: json
findings:
  - id: IN-10
    severity: info
    disposition: skipped
    title: "`LEADS_WITH_VERB` holds the sentence's first clause only, and a noun-led sentence with another verb passes"
  - id: IN-11
    severity: info
    disposition: fixed
    title: "The rendered-row check reads `<tr id=\"part11-…\">` only; an id-less extra row is not read"
  - id: IN-01
    severity: info
    disposition: fixed
    title: "`contrast.ts` falls back to black on a colour the canvas cannot parse (carried)"
  - id: IN-02
    severity: info
    disposition: fixed
    title: "`features` joins demos to cards by position with no length check (carried)"
  - id: IN-03
    severity: info
    disposition: fixed
    title: "Package-card reveal order follows the full list's index, not the shown order (carried)"
  - id: IN-04
    severity: info
    disposition: fixed
    title: "The Playwright `testIgnore` regex is unanchored on the left (carried)"
  - id: IN-05
    severity: info
    disposition: fixed
    title: "Three copies of the regex-escape helper (carried)"
  - id: IN-06
    severity: info
    disposition: fixed
    title: "Reduced motion is read once (carried)"
  - id: IN-07
    severity: info
    disposition: fixed
    title: "The static Allow Green rule reads three colour forms; \"any spelling\" is stronger than that (carried)"
  - id: IN-08
    severity: info
    disposition: fixed
    title: "`isSource` still accepts `/\\host`, and a partial stylesheet drop is silent (carried)"
  - id: WR-14
    severity: warning
    disposition: fixed
    title: "The Part 11 \"closed set of verbs\" is satisfied by the word \"records\" or \"supports\" used as a noun"
  - id: WR-15
    severity: warning
    disposition: fixed
    title: "`[part11-table]` never checks that the built page renders no row the data does not have"
  - id: CR-01
    severity: critical
    disposition: fixed
    title: "The \"no Allow Green\" rule is blind to the minified CSS the build ships"
  - id: CR-02
    severity: critical
    disposition: fixed
    title: "`/compare/` states Cerbos cannot decide in-process"
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "The Part 11 verb rule is a deny-list, not a closed set"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "The check-mark rule misses numeric-entity spellings and CSS-drawn marks"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "The built-page half of `[part11-table]` never compares what the page renders with the data"
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "`[index-count]` treats \"shipped\" as a synonym for the total"
  - id: WR-05
    severity: warning
    disposition: fixed
    title: "The stylesheet scan can silently read nothing"
  - id: WR-06
    severity: warning
    disposition: fixed
    title: "\"pre-1.0\" is hand-typed in four places"
  - id: WR-07
    severity: warning
    disposition: fixed
    title: "The landing lists \"Oso\" as a live alternative"
  - id: WR-08
    severity: warning
    disposition: fixed
    title: "`compare.astro` renders a missing cell as a hollow \"no\"; link data is unvalidated"
  - id: WR-09
    severity: warning
    disposition: fixed
    title: "The clipboard payload is a second hand-typed copy of the displayed command"
  - id: WR-10
    severity: warning
    disposition: fixed
    title: "Part 11 backing ids are checked for existence, not relevance"
  - id: WR-11
    severity: warning
    disposition: fixed
    title: "Scan floors are far below what a real run reads"
  - id: WR-12
    severity: warning
    disposition: fixed
    title: "Two self-check runners accept an emptied or weakened table"
  - id: WR-13
    severity: warning
    disposition: fixed
    title: "Counts and versions typed into text no gate reads"
open: 0
total: 27
recorded: 2026-12-07T03:10:20.605Z
---

# Phase 134: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| IN-10 | info | skipped | 134-REVIEW-FIX.md |
| IN-11 | info | fixed | 134-REVIEW-FIX.md |
| IN-01 | info | fixed | 134-REVIEW-FIX.md |
| IN-02 | info | fixed | 134-REVIEW-FIX.md |
| IN-03 | info | fixed | 134-REVIEW-FIX.md |
| IN-04 | info | fixed | 134-REVIEW-FIX.md |
| IN-05 | info | fixed | 134-REVIEW-FIX.md |
| IN-06 | info | fixed | 134-REVIEW-FIX.md |
| IN-07 | info | fixed | 134-REVIEW-FIX.md |
| IN-08 | info | fixed | 134-REVIEW-FIX.md |
| WR-14 | warning | fixed | 134-REVIEW-FIX.iter3.md (not in the current review) |
| WR-15 | warning | fixed | 134-REVIEW-FIX.iter3.md (not in the current review) |
| CR-01 | critical | fixed | 134-REVIEW-FIX.iter2.md (not in the current review) |
| CR-02 | critical | fixed | 134-REVIEW-FIX.iter2.md (not in the current review) |
| WR-01 | warning | fixed | 134-REVIEW-FIX.iter2.md (not in the current review) |
| WR-02 | warning | fixed | 134-REVIEW-FIX.iter2.md (not in the current review) |
| WR-03 | warning | fixed | 134-REVIEW-FIX.iter2.md (not in the current review) |
| WR-04 | warning | fixed | 134-REVIEW-FIX.iter2.md (not in the current review) |
| WR-05 | warning | fixed | 134-REVIEW-FIX.iter2.md (not in the current review) |
| WR-06 | warning | fixed | 134-REVIEW-FIX.iter2.md (not in the current review) |
| WR-07 | warning | fixed | 134-REVIEW-FIX.iter2.md (not in the current review) |
| WR-08 | warning | fixed | 134-REVIEW-FIX.iter2.md (not in the current review) |
| WR-09 | warning | fixed | 134-REVIEW-FIX.iter2.md (not in the current review) |
| WR-10 | warning | fixed | 134-REVIEW-FIX.iter2.md (not in the current review) |
| WR-11 | warning | fixed | 134-REVIEW-FIX.iter2.md (not in the current review) |
| WR-12 | warning | fixed | 134-REVIEW-FIX.iter2.md (not in the current review) |
| WR-13 | warning | fixed | 134-REVIEW-FIX.iter2.md (not in the current review) |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
