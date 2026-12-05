---
phase: QD-130-built-site-gates
reviewed: 2026-12-05T00:00:00Z
depth: standard
iteration: 3
files_reviewed: 2
files_reviewed_list:
  - scripts/lib/website-claims.mjs
  - scripts/check-website-claims.mjs
findings:
  critical: 0
  warning: 2
  info: 7
  total: 9
status: issues_found
---

# Phase QD-130: Code Review Report (iteration 3)

**Reviewed:** 2026-12-05
**Depth:** standard
**Files Reviewed:** 2 (the fix diff 053735ab..HEAD, which touches only `scripts/lib/website-claims.mjs`)
**Status:** issues_found

## Summary

The three iteration-2 warnings are closed for the shapes they cited. I probed `checkClaims` and `visibleBlocks` with the old failure inputs and with variants. The WR-01 and WR-02 fixes (extras appended after the body, `seen` keyed by word and sentence) are sound, and the block-per-index alignment between the plain and joined reads holds, because both calls collect the same extras in the same order and an empty plain block is never non-empty joined. No critical defect. The WR-03 rewrite (`SUBSET_LEAD`) closed the false failures it targeted, but it opened two false passes in the one family that exists to catch a stale package count. One was documented as a `shortcut:` and is a regression for digits. The other, a lead word read across a block boundary, is not documented. Both are probed against the real facts (10 packages). `node scripts/check-website-claims.mjs` (49 cases, 46 pages, 12 literals, floor 6, 1 allow-listed hit) passes on the existing `dist/`.

## Iteration-2 findings: resolved

- **WR-01 resolved.** `compli<a href title>ant</a>`, `compli<span aria-label>ant</span>` and `battle <a title>tested</a>` are all refused. `4 <span aria-label="x">packages</span>` is refused. The allow-listed sentence with a titled link round `"compliant"` passes and is not reported stale. `visibleBlocks('<p>a <a title="T">b</a> c</p>...')` gives `["a b c", "D", "T", "A"]`.
- **WR-02 resolved.** `NEGATED It is compli<b>ant</b>.` and `NEGATED It is compliant.` are both refused on `/compliance/`. The admitted sentence twice, and once, still pass.
- **WR-03 resolved for the cited shapes.** `plus two packages`, `at least two packages`, `one or two packages`, `just two packages`, `Start with 2 packages` pass, and `our twelve packages`, `the twelve public packages`, `plus four packages` are refused. The residual false passes are WR-01 and WR-02 below.

## Warnings

### WR-01: A stale package count after `the`, `our`, `with`, `of`, `only` and similar leads passes, and digits regressed

**File:** `scripts/lib/website-claims.mjs:147-149` and `scripts/lib/website-claims.mjs:181-184`
**Issue:** Any figure not above the real count is skipped when it follows a `SUBSET_LEAD` word. Probed with the real count of 10: `Qadi ships with 9 packages`, `a family of 9 packages`, `our 9 packages`, `the 8 packages`, `only 9 packages` and `Qadi has just nine packages` all pass. `Qadi is 9 packages` and `Qadi has 9 packages` are refused. The package count grows over time (the site already says `9 of 10 packages on npm`), so a lower count after `ships with`, `a family of` or `our` is exactly the stale figure the next added package produces. The fix report states the limit as a `shortcut:`, but it understates it. Iteration 1 read a digit figure after a determiner in every case (only number words were skipped), so `the 9 packages` and `our 9 packages` were caught; they are not now. Four of the 23 leads (`with`, `of`, `our`, `the`) are among the most common count introducers, not only subset introducers.
**Fix:** Keep the lead skip for the leads that only pick a subset (`plus`, `at least`, `at most`, `just`, `only`, `or`, `add`, `install`, `first`, `last`, `next`, `any`, `other`, `another`, `which`). Drop `the`, `our`, `its`, `their`, `your`, `with` and `of` from `SUBSET_LEAD`, and skip `the two packages you need` by its tail instead: a figure followed by a relative or purpose clause (`packages (?:you|that|for|to)\b`). Or skip a lower figure only when the digit form is also followed by such a clause, and plant `Qadi ships with 9 packages`, `our 9 packages` and `the 9 packages` as refused cases.

### WR-02: A heading or label that ends in a lead word hides the next block's package count

**File:** `scripts/lib/website-claims.mjs:292-294` and `scripts/lib/website-claims.mjs:183`
**Issue:** `text` is `blocks.join(" ")` and `SUBSET_LEAD` is tested on `m.input.slice(0, m.index)`, the whole joined text. The word before a figure can therefore be the last word of the previous block. Probed with count 10: `<h2>Install</h2><p>9 packages, one enforcement path</p>` and `<h2>Next</h2><p>9 packages, ...</p>` pass; the same text without the heading is refused, and `11 packages` after `Install` is refused. The leads `install`, `add`, `next`, `first`, `last`, `with`, `of`, `or`, `only`, `the` are all plausible heading or button labels, and the real landing prints `10 packages, one enforcement path` as the first line of a section. This also reaches the appended extras: the first alt, aria-label or title text is joined to the last body block. This is not documented as a shortcut.
**Fix:** Test the lead against the current block only. Join with a sentinel the lead regex cannot cross (`blocks.join("\u0001")` and `\u0001` rejected by `\s`/`\b`), or build `text` as before but pass `readFrom = blocks.map(...)` offsets so the lead slice starts at the block start. Plant the `Install` heading case as refused.

## Info

### IN-01: A banned word is reported twice when the plain and joined sentence differ

**File:** `scripts/lib/website-claims.mjs:272-285`
**Issue:** Since `seen` is keyed by word and sentence text, a sentence where an inline tag changes the text elsewhere in the sentence is reported twice: `It is compliant and a <b>b</b>ig deal.` gives `"... a b ig deal."` and `"... a big deal."`. This only over-reports and never hides a hit, so it is the safe direction, but the output is noisy and a reader may see two problems for one defect.
**Fix:** Optional. Report a word once per block and keep the sentence of the plain read.

### IN-02: A documented subset-lead and Node-plus shortcut

**File:** `scripts/lib/website-claims.mjs:179-180`, `scripts/lib/website-claims.mjs:219-221`
**Issue:** Known trade-offs stated in the fix report: a subset lead outside the list is read as a count and refused, and `The CLI needs Node 18+` is refused as Qadi's floor. Both fail loudly and are reworded, so neither hides a wrong figure. The first-case false pass is WR-01.
**Fix:** None needed; keep the comments in step with WR-01 once it is changed.

### IN-03: A banned allow-listed sentence with an inline tag inside it is not admitted

**File:** `scripts/lib/website-claims.mjs:250` and `scripts/lib/website-claims.mjs:274`
**Issue:** The plain read of `"<em>wired</em>"` renders `" wired "`, which does not equal the allow-list entry, so the sentence is reported even though the joined read matches. Probed: it fails `[banned-phrase]` for the one allow-listed sentence. It fails closed, and was true before this iteration, but a copy edit that wraps one word in the sentence needs the entry reworded.
**Fix:** Optional. Admit a sentence when either read of it equals an entry.

### IN-04: Scanner code is duplicated between the two libs (carried from IN-01)

**File:** `scripts/lib/website-links.mjs:13-38` and `scripts/lib/website-claims.mjs:11-56`
**Issue:** `TAG`, `ATTRIBUTE`, `INERT`, `attributesOf`, the entity decoder and `compareCodeUnits` are written twice and already differ (`nbsp`, `template` and `doctype` in one only). A fix to one scanner does not reach the other.
**Fix:** Move the tag and attribute scanner into a shared `scripts/lib/website-html.mjs`.

### IN-05: Link resolution lets `..` escape the site root and leaves href whitespace untrimmed (carried from IN-02)

**File:** `scripts/lib/website-links.mjs:102`
**Issue:** `posix.normalize("/../x")` is `/x`, so too many `..` segments still resolve where a browser clamps them; `href=" /docs/ "` is trimmed by browsers but fails here.
**Fix:** Optional. `decoded.trim()` before resolving, and report a link whose joined path begins with `/..`.

### IN-06: A self-check case proves only that some problem starts with its tag (carried from IN-03)

**File:** `scripts/lib/website-claims.mjs:452` and `scripts/lib/website-links.mjs:234`
**Issue:** The judge is `problems.some((p) => p.startsWith(expect))`, so a control that ever gains a problem makes every case of that tag pass vacuously, and no planted case shows that docs pages are still scanned for `[fact-literal]` or that `/blog/` is still held to `[banned-phrase]`. The new WR-01 and WR-02 cases above have no planted twin either.
**Fix:** Assert `problems.length === 1` for single-fault cases, or match the page and detail; add the two scope cases.

### IN-07: The links gate floors only the link count, and several stale-figure forms pass by shortcut (carried from IN-04 and IN-05)

**File:** `scripts/check-website-links.mjs:26-29`, `scripts/lib/website-claims.mjs:164-170`, `scripts/lib/website-claims.mjs:199-201`
**Issue:** The fragment count (915) and the sidebar-reached count (41) have no floor. Separately, these stale forms pass: `20 gates`, `the current release 0.3.0`, `npm i qadi@0.3.0` and `Node 20 and later` (verified again: `qadi@0.3.0` and `Node 22 and later` pass). Each is a trade-off, commented in the file except the last two.
**Fix:** Optional. Require `fragments > 0`; add `qadi@` to the version anchor and `and later` to the Node-major form; list the remaining omissions in the file header.

---

_Reviewed: 2026-12-05_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
_Iteration: 3_
