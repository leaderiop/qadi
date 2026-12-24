---
phase: QD-129-facts-foundation-and-truth-corrections
plan: 07
subsystem: website
tags: [landing, api-names, doc-examples, self-check, dod]
requires:
  - phase: QD-129
    provides: "129-01 public-surface reader; 129-02 website-facts; 129-03 DoD at 1.29; 129-06 landing samples mirror"
provides:
  - "scripts/lib/landing-names.mjs: every landing API name checked against package root exports, with a nine-case planted self-check"
  - "obligations card label obliged · ObligationHandler; architecture deny scenario ends on enforceProjected"
  - "DoD row 25 and its paragraph describe the website-examples step; revision 1.30, CCR-QD-535"
affects: [website landing, pnpm check via check-website-doc-examples.mjs]
actuals:
  tokens: 14000
  tasks: 2
  commits: 2
plan_head_before: 3f1a2eb8d26a96bff285a8edc1e5472bee6b1fb0
plan_head_after: 48f7864715895d991966c405a010637f8a42df42
commits: 2
tech-stack:
  added: []
  patterns: ["landing names read as text and checked against the one public-surface reader; non-export locals admitted only via a frozen LOCAL_NAMES set"]
key-files:
  created:
    - scripts/lib/landing-names.mjs
  modified:
    - scripts/check-website-doc-examples.mjs
    - apps/website/src/data/landing-content.js
    - spec/process/definitions-of-done.md
    - spec/README.md
key-decisions:
  - "The name check runs inside check-website-doc-examples.mjs, so no pnpm check step or DoD row was added; row 25 was amended in place"
  - "FACT-03 and FACT-04 are marked complete; FACT-01 stays pending for the verifier, because the whole-site search proves the absence of the review's claims, not that every page renders from readFacts"
requirements-completed: [FACT-03, FACT-04]
status: complete
---

# Phase 129 Plan 07: Landing names checked against the root surface Summary

Every API name on the landing is now checked against the public packages' root exports on each run of the website-examples step, the last two copy defects are fixed, and the built site holds none of the review's false claims.

## Accomplishments

- `scripts/lib/landing-names.mjs` exports `landingNames`, `checkLandingNames`, `LANDING_NAMES_SELF_CHECK` (9 cases) and `runLandingNamesSelfCheck`. It reads feature labels, `apiRows` calls and calls or components in the one-line demos (a call after `.` is not a root name; the only admitted non-export is the frozen `LOCAL_NAMES` set holding `handler`), and requires each architecture scenario's last trace call to be an export the hero calls.
- Wired into `scripts/check-website-doc-examples.mjs` after the sample comparison: self-check, then `surfaceOf` over every public package, `@qadi/*` labels checked against `readFacts`' package names.
- Copy fixes: obligations label `obliged · ObligationHandler`; deny trace line `enforceProjected → AccessDenied — loadDocument never executed`.
- DoD row 25 and a new paragraph after the step-25 paragraph state the three added checks; Revision 1.30; CCR-QD-535 registered in `spec/README.md`. No step or row added (29 rows before and after).

## Name check output

Before the two copy fixes (exactly the two known defects):

```
landing-names: self-check passed (9 cases)
landing-names  [unknown-export] features[1].api: onObligations
landing-names  [arch-disagrees] subject: anonymous: enforce is not a call the hero makes
```

After:

```
website-facts: self-check passed (9 cases)
website-facts: 0.12.0, 10 package(s), 9 on npm, Node >=22.12.0, effect ^4.0.0, 29 merge-gate step(s)
landing-samples: self-check passed (9 cases)
landing-samples: 2 sample(s) match
landing-names: self-check passed (9 cases)
landing-names: 36 name(s) checked, 2 arch scenario(s) agree
website-doc-examples: 106 block(s) compile
```

## Built-site search

`pnpm website` built 46 pages. The whole-site search for `24 checks`, `24 / 24`, `nine packages`, `node(.js)? 20+`, the roadmap-shipped sentence, `No Effect required`, `provably agree`, `and unpublished`, `five capabilities`, `silently lost`, `gate 20`, `>92%<` over `apps/website/dist` found no file; the homepage and `_astro` bundle hold none of `qadiServices`, `onObligations`, `enforce → AccessDenied`. (The search first confirmed `dist/index.html` is newer than `landing-content.js`.)

## Phase-close verification

- `node scripts/check-dod-table.mjs`: `29 step(s) match pnpm check, 222 reference(s) resolve`
- `node scripts/spec-revise.mjs --check`: every Revision matches
- `node scripts/check-api-surface.mjs`: `1029 export(s) documented across 10 package(s)`
- `node scripts/check-publish-status.mjs`: `10 package(s) and 4 document(s) agree on version (0.12.0)`
- `node scripts/check-house-style.mjs`: `742 file(s) clean`
- `bash spec/scripts/verify-traceability.sh --strict`: `PASS: 21   FAIL: 0   SKIP: 0`
- `pnpm check:pr`: exit 0 (`reports/129-07-check-pr.log`, gitignored). The website build step ran (Node 26.13.0 satisfies astro's floor); `pnpm mutation` is skipped by design in `check:pr`. Log tail: `run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).`

## Deviations from Plan

None - plan executed exactly as written. (One mechanical adjustment: `tokenText` is imported through the existing `landing-samples.mjs` import block.)

## Known Stubs

None.

## Commits

- `452ef20d` feat(129-07): landing API names checked against the root surface; obligations label and deny scenario corrected
- `48f78647` docs(129-07): DoD row 25 states what the website-examples step checks (revision 1.30, CCR-QD-535)

## Self-Check: PASSED

Created `scripts/lib/landing-names.mjs` exists; both commits are ancestors of HEAD.
