---
phase: QD-130-built-site-gates
verified: 2026-12-05T09:50:00Z
status: passed
score: 3/3 must-haves verified
covered_files:
  - ".planning/phases/QD-130-built-site-gates/130-01-PLAN.md"
  - ".planning/phases/QD-130-built-site-gates/130-01-SUMMARY.md"
  - ".planning/phases/QD-130-built-site-gates/130-02-PLAN.md"
  - ".planning/phases/QD-130-built-site-gates/130-02-SUMMARY.md"
  - ".planning/phases/QD-130-built-site-gates/130-03-PLAN.md"
  - ".planning/phases/QD-130-built-site-gates/130-03-SUMMARY.md"
  - ".planning/phases/QD-130-built-site-gates/130-04-PLAN.md"
  - ".planning/phases/QD-130-built-site-gates/130-04-SUMMARY.md"
  - "README.md"
  - "apps/website/public/favicon.svg"
  - "package.json"
  - "scripts/check-dod-table.mjs"
  - "scripts/check-website-claims.mjs"
  - "scripts/check-website-doc-examples.mjs"
  - "scripts/check-website-links.mjs"
  - "scripts/lib/website-claims.mjs"
  - "scripts/lib/website-links.mjs"
  - "scripts/lib/website-runtime.mjs"
  - "scripts/run-check.mjs"
  - "spec/process/definitions-of-done.md"
covered_digest: "v4:sha256:3ad44a354f4ce4f681c7461047d4a65ab7b4596c0357da03008286bf5f4397e5"
behavior_unverified: 0
overrides_applied: 1
overrides:
  - must_have: "a full pnpm check is green with both in the chain (the mutation leg)"
    reason: "pnpm check:pr (every step of check except pnpm mutation) exited 0 with both gates in the chain; a mutation run is blocked on this machine by load from other sessions and is queued separately (reports/130-04-mutation.log)"
    accepted_by: "project owner (stated in the verification request)"
    accepted_at: "2026-12-05"
re_verification: false
---

# Phase 130: Built-site gates Verification Report

**Phase Goal:** A broken link or a false claim in the built site fails `pnpm check` before anyone reads it, so the copy that phases 131-137 write is checked as it lands.
**Verified:** 2026-12-05
**Status:** passed
**Re-verification:** No, initial verification

## Goal Achievement

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1 | The link gate exits non-zero, naming page and target, on a planted broken link, a planted missing `#fragment` and a planted orphan docs page; a scan below a floor fails, so a zero-link run cannot pass (SGATE-01) | VERIFIED | I ran `node scripts/check-website-links.mjs`: 13-case self-check, runtime self-check (6), then `46 page(s), 3369 internal link(s) resolve, 915 fragment(s) found, 41 docs page(s) reached from the sidebar (floor 2500)`, exit 0. I then planted bad input in memory against the real `dist/` pages with `checkLinks`. A `/docs/nope/` link gave `[broken-link] /index.html: /docs/nope/`. A `#zzz-missing` fragment gave `[missing-fragment] ... no id "zzz-missing"`. An extra `/docs/orphan/` page gave `[orphan-page]`. A floor of 99999 gave `[link-floor]`. An empty page set gave `[empty-input]`. The real baseline gave 0 problems. |
| 2 | The claims gate exits non-zero on a planted landing API name, a planted count/version/Node literal that disagrees with the facts, and a planted banned phrase outside the exact-sentence allow-list; both gates pass on the current corrected site (SGATE-01, SGATE-02) | VERIFIED | I ran `node scripts/check-website-claims.mjs`: claims self-check (53 cases), runtime self-check, `landing-names: 36 name(s) checked, 2 arch scenario(s) agree`, the stated `[presets] no presets file, skipped`, then `46 page(s) scanned, 12 fact literal(s) agree ... 1 banned-phrase hit(s) allow-listed`, exit 0. My plants gave `[fact-literal]` for `v0.12.1`, `11 packages`, `Node >=22.11.0`, `merge gate 40 steps`, `all 40 merge-gate steps` and `all thirty-two gates`. They gave `[banned-phrase]` for `bulletproof` and `compliant`. The one allow-listed `/compliance/` sentence is the only hit, and with an empty allow-list that sentence fails (`[banned-phrase] /compliance/index.html`). The exact-match whole-sentence allow-list is `NEGATED_SENTENCES`, with one entry. `all 31 merge-gate steps` (the true count) passes, so the gate refuses a wrong figure and not the right one. The planted `[api-name]` case is covered by the 9-case `landing-names` self-check that this gate runs and by `checkLandingNames` over the real root exports. |
| 3 | Both gates run as separate `pnpm check` steps with matching DoD rows, the README gate count and a history line; `check-dod-table.mjs` passes; each self-check feeds planted bad input and sees it refused; a full `pnpm check` is green (SGATE-03) | VERIFIED (override for the mutation leg) | `package.json` `check` has 21 `&&` pieces and ends `pnpm surface:self-test && pnpm spec:website-links && pnpm spec:website-claims`, so the gates are steps 30 and 31 after the site build (step 26). `node scripts/check-dod-table.mjs` printed `dod-table: 31 step(s) match pnpm check, 229 reference(s) resolve`, exit 0. DoD rows 30 and 31 exist, Revision is 1.31 with a history line citing CCR-QD-540, and `README.md` says `all thirty-one gates, in order`. CCR-QD-540 is registered in `spec/README.md`. `FAST_DROPS` in `scripts/run-check.mjs` drops both steps with the build they read. `node scripts/check-website-doc-examples.mjs` exits 0, prints `31 merge-gate step(s)` and no `landing-names:` line (one owner for that check). `reports/130-04-check-pr.log` ends `run-check: ran 20 of 21 steps; "pnpm mutation" was skipped` and `exit=0`. I did not rerun it. The mutation step is the owner-accepted exception (see overrides). |

**Score:** 3/3 truths verified (0 present-but-behavior-unverified).

### Plan-level truths and prohibitions

| Item | Status | Evidence |
| ---- | ------ | -------- |
| The two findings on the 2026-12-05 site are fixed in source, not allow-listed | VERIFIED | `apps/website/public/favicon.svg` exists (279 bytes), and `obligations.md:132` links `/docs/concepts/enforcement/`. The link gate has no allow-list: grep of the three link files for `allow` found nothing. |
| MUST NOT make a network request | VERIFIED | grep for `fetch(`, `node:http`, `node:net` and `XMLHttp` in the link and runtime libs and the link gate found nothing. |
| MUST NOT allow-list a link finding or a fact number | VERIFIED | The only allow-list is the single banned-phrase sentence. Fact literals have no exemption path in `checkClaims`. |
| MUST NOT merge `devtools` or touch CI (130-04) | VERIFIED | `git log --merges` over the phase range is empty and `git diff --name-only <phase base> HEAD -- .github` is empty. The merge check was `git merge-tree --write-tree HEAD devtools`, and 130-04-SUMMARY records that `git status --porcelain` was identical before and after. |
| MUST NOT add a second parser of astro's floor | VERIFIED | `astroFloor` lives only in `scripts/lib/website-runtime.mjs`, imported by the build gate and both new gates. |
| Debt markers (TBD, FIXME, XXX) in phase files | VERIFIED | None in the five gate scripts and libs. |

The prohibitions were carried as `unresolved` with `flagged: true` in the plan frontmatter. I checked each against the code and git history by command, so these are not LLM-judge verdicts.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| SGATE-01 | 130-01, 130-02 | Link gate over the built site: broken link, missing fragment, orphan docs page, floor | SATISFIED | Gate run and planted cases above. |
| SGATE-02 | 130-02, 130-03 | Claims gate: API names, counts, versions, Node floor, banned phrases | SATISFIED | Gate run and planted cases above. |
| SGATE-03 | 130-04 | Steps 30-31, DoD rows, README count, history line, self-checks, full check green, wired right after merging devtools | SATISFIED (decision recorded) | See wiring evidence above and the note below. |

All three IDs appear in the plan frontmatter and in REQUIREMENTS.md (checked `[x]`, traceability rows "Complete"). I found no orphaned requirement for Phase 130.

### The `devtools` merge clause of SGATE-03

SGATE-03 says the wiring lands "right after merging `devtools`". The plan replaced the merge with `git merge-tree --write-tree HEAD devtools`, because Phase 136 owns the merge. 130-CONTEXT.md line 98 (D-15) records this as a decision, and 130-04-SUMMARY.md "The merge check (D-15)" records the outcome. The check showed that `devtools` appended K = 1 step of its own at number 30, so the plan's branch rule applied. The steps are numbered 30 and 31 on this branch, which is the only numbering `check-dod-table.mjs` accepts here. A "Phase 136 merge note" in the SUMMARY says they become 31 and 32 after the merge, and lists the DoD, README and roadmap edits that follow. The clause is met as decided, not as literally worded. REQUIREMENTS.md still carries the literal "right after merging `devtools`" wording. That is a documentation mismatch for Phase 136 to reconcile, not a gap.

### Anti-Patterns and Review Disposition

- Code review iteration 3 left 0 critical and 0 warning findings. 130-REVIEW-DISPOSITION.md body marks CR-01, WR-01..04 as fixed and IN-01..07 as open info.
- The disposition frontmatter is stale: it says `open: 9` and lists WR-01 and WR-02 as `open`, while its own table says `fixed` (commit 25165fc1c). This is a documentation inconsistency only.
- The remaining shortcuts are documented in code. Examples: a bare `N gates` is read as a count only within five of the real one, and `..` can escape the site root in link resolution (IN-05). They are info-level and do not defeat any success criterion.

### Human Verification Required

None. The mutation leg of the full `pnpm check` is the only item not re-run here, and the project owner accepted `check:pr` plus a separate mutation run as the evidence.

### Gaps Summary

No gaps. The queued mutation run (`reports/130-04-mutation.log`) should be confirmed green before release, as the owner has already recorded. It does not change this verdict.

**Update 2026-12-05 12:08:** the separate mutation run finished green (`MUTATION_EXIT=0` after 2286 s, with `--ignorePatterns /.claude`): core 97.12, devtools 99.22, predicate-sql 95.45, predicate-prisma 92.44, audit 98.97, http 98.50, react 98.74, effect-ui 94.33, each at or above the break threshold 80. With `check:pr` exit 0, every one of the 31 `pnpm check` steps has now passed. Phase 130 changed no `packages/*` file, so the run on a later HEAD covers the same mutated code.

---

_Verified: 2026-12-05_
_Verifier: Claude (gsd-verifier)_
