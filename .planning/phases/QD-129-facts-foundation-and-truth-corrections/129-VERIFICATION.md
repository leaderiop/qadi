---
phase: QD-129-facts-foundation-and-truth-corrections
verified: 2026-12-05T07:30:00Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - ".planning/phases/QD-129-facts-foundation-and-truth-corrections/129-01-PLAN.md"
  - ".planning/phases/QD-129-facts-foundation-and-truth-corrections/129-01-SUMMARY.md"
  - ".planning/phases/QD-129-facts-foundation-and-truth-corrections/129-02-PLAN.md"
  - ".planning/phases/QD-129-facts-foundation-and-truth-corrections/129-02-SUMMARY.md"
  - ".planning/phases/QD-129-facts-foundation-and-truth-corrections/129-03-PLAN.md"
  - ".planning/phases/QD-129-facts-foundation-and-truth-corrections/129-03-SUMMARY.md"
  - ".planning/phases/QD-129-facts-foundation-and-truth-corrections/129-04-PLAN.md"
  - ".planning/phases/QD-129-facts-foundation-and-truth-corrections/129-04-SUMMARY.md"
  - ".planning/phases/QD-129-facts-foundation-and-truth-corrections/129-05-PLAN.md"
  - ".planning/phases/QD-129-facts-foundation-and-truth-corrections/129-05-SUMMARY.md"
  - ".planning/phases/QD-129-facts-foundation-and-truth-corrections/129-06-PLAN.md"
  - ".planning/phases/QD-129-facts-foundation-and-truth-corrections/129-06-SUMMARY.md"
  - ".planning/phases/QD-129-facts-foundation-and-truth-corrections/129-07-PLAN.md"
  - ".planning/phases/QD-129-facts-foundation-and-truth-corrections/129-07-SUMMARY.md"
  - "apps/website/DESIGN.md"
  - "apps/website/PRODUCT.md"
  - "apps/website/src/content/blog/introducing-qadi.md"
  - "apps/website/src/data/landing-content.js"
  - "apps/website/src/data/landing-samples.md"
  - "apps/website/src/pages/compliance.astro"
  - "apps/website/src/pages/index.astro"
  - "scripts/check-publish-status.mjs"
  - "scripts/check-website-doc-examples.mjs"
  - "scripts/lib/fixed-group.mjs"
  - "scripts/lib/landing-names.mjs"
  - "scripts/lib/landing-samples.mjs"
  - "scripts/lib/merge-gate.mjs"
  - "scripts/lib/public-surface.mjs"
  - "scripts/lib/website-facts.mjs"
  - "spec/process/definitions-of-done.md"
covered_digest: "v4:sha256:0fc743b618b5afb258bc761d48e8de86d6ab23a9aa39228305664cf00e1a4a82"
behavior_unverified: 0
overrides_applied: 0
re_verification: false
advisory:
  - finding: "WR-01: homepage states `effect ^4.0.0` as the peer range; @qadi/effect-ui (not yet on npm) peers `~4.2.0` (catalog peerUi). readFacts reads only catalogs.peer.effect."
    category: other
    reason: "True for the nine published packages and for the @qadi/core install the line sits under; incomplete for the one unpublished package the page lists. Fix in the review step: read each package's peer range, name the exception."
    evidence_status: "reproduced: pnpm-workspace.yaml peerUi effect ~4.2.0; packages/effect-ui/package.json peers catalog:peerUi; dist/index.html says 'effect ^4.0.0 (peer)'"
  - finding: "WR-02: proof bars `95%`, `90%` and circular imports `0` are hand-typed literals labelled 'coverage' under 'Measured, not asserted'."
    category: other
    reason: "The values are true (vitest.config.ts thresholds 90, core 95; `pnpm circular` is a check step) but they are thresholds, not measurements, and contradict DESIGN.md's new 'never a hand-typed one' bullet. They are not among the facts the goal and FACT-01 enumerate (version, package list or count, Node floor, merge-gate count)."
    evidence_status: "reproduced in apps/website/src/data/landing-content.js proofBars"
  - finding: "WR-04: blog says 'it has since been published' and 'The API could still move before the first release' in one paragraph."
    category: other
    reason: "A leftover of the corrected '0.0.0 unpublished' sentence; the claimed false phrase is gone but the paragraph still contradicts itself (0.12.0 is released). Fix: 'The API may still move, since the packages are pre-1.0'."
    evidence_status: "reproduced: apps/website/src/content/blog/introducing-qadi.md:60"
---

# Phase 129: Facts foundation and truth corrections Verification Report

**Phase Goal:** Every fact the site states (version, package set, Node floor, merge-gate count) renders from one reader of the repo source that owns it, and every false claim the 2026-12-05 review found is corrected, so a visitor never reads a number the repo contradicts and later copy has a single place to read facts from.
**Verified:** 2026-12-05T07:30:00Z
**Status:** passed (3 advisory warnings, none blocking; see below)
**Re-verification:** No, initial verification

## Goal Achievement

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Built landing shows version, all ten packages with `@qadi/effect-ui` "not yet on npm", requirements (Node >=22.12, `effect@^4`, Promise users too), merge-gate count; a missing source fails the build | VERIFIED | Rebuilt with `pnpm website` (46 pages). `dist/index.html` text: "Requires Node >=22.12 and effect@^4.0.0 as a peer dependency, for @qadi/promise too. v0.12.0 ... 9 of 10 packages on npm", "@qadi/effect-ui not yet on npm", "merge gate 29 steps"; 29 equals `dod-table: 29 step(s) match pnpm check`. `readFacts` on an empty root throws `packages/  [facts] could not read: ENOENT ...`; its 9-case planted self-check passes. `grep` of `apps/website/src` for hand-typed `0.12.0`, `22.12`, "nine/ten packages", "N gates/steps/checks" returns nothing. `readFacts`/`pnpm-workspace` appear in no `dist/_astro` file (nothing shipped to the browser). |
| 2 | Text search of the built site finds none of the false claims | VERIFIED | Case-insensitive grep over all of `apps/website/dist` for `24 checks`, `24 / 24`, `nine packages`, `node(.js) 20+`, `every roadmap item`, `No Effect required`, `provably agree`, `and unpublished`, `five capabilities`, `silently lost`, `nothing silently`, `gate 20`: zero hits. compliance.astro now has 3 `.cap` blocks and reads the mutation floor from `stryker.audit.mjs` `thresholds.break` (=80) with a throwing numeric guard; the metric names it cites (`qadi_audit_entries_lost_total`, `qadi_audit_staging_total`) exist in `packages/audit/src`. Replacement SQL/Prisma claim ("property tests run the compiled SQL on PostgreSQL and SQLite against the evaluator") is backed by `packages/predicate-sql/test/EngineAgreement.test.ts` with fast-check and `sqlEngines.ts`. See WR-04 for a residual blog sentence. |
| 3 | Landing code samples use only real package-root exports and agree | VERIFIED | `node scripts/check-website-doc-examples.mjs`: `landing-samples: 2 sample(s) match`, `landing-names: 36 name(s) checked, 2 arch scenario(s) agree`, `website-doc-examples: 106 block(s) compile`. Hero provides `EvaluationServicesNone`; obligations label is `obliged · ObligationHandler`; deny trace ends `enforceProjected -> AccessDenied`; `qadiServices`/`onObligations` absent from `dist/index.html`. Role code (`editor` doc:read+doc:write, `reviewer` doc:write, `admin` inherits both), the diagram text and the sr-only text ("admin inherits from editor and reviewer. Editor holds doc:read and doc:write. Reviewer holds doc:write.") agree. (`onObligations` still appears on two docs pages; that is real API prose outside the landing and outside this criterion.) |
| 4 | Hero rewording leaves `pnpm spec:publish-status` green; DoD row 27 describes the gate; dod-table passes | VERIFIED | `scripts/check-publish-status.mjs` no longer names `index.astro` or `apps/website/src`; it reads four Markdown documents. Run: `publish-status: 10 package(s) and 4 document(s) agree on version (0.12.0)`. DoD row 27 now says the homepage "holds no literal for this step to check". `check-dod-table.mjs`: `29 step(s) match pnpm check, 222 reference(s) resolve`; `spec-revise.mjs --check` green. |
| 5 | `PRODUCT.md` and `DESIGN.md` match the repo: ten-package set, no restated dependency version, no claim a later phase must unmake | VERIFIED (with carve-out) | PRODUCT.md lists ten packages and the effect-ui exception; Astro/Starlight/Tailwind/TypeScript version numbers removed (diff vs `51e8a981`); stale "92% mutation / gate 20 / 24 gates" replaced by the 80% floor and rendered gate count. The one line a later phase unmakes ("no live in-browser policy evaluator exists yet", PRODUCT.md:37) is the playground sentence that REQUIREMENTS.md assigns to Phase 132 (PLAY-05), so it is in the traceability carve-out, not a Phase 129 gap. |

**Score:** 5/5 truths verified (0 present, behavior-unverified)

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Facts reader prints sources and self-checks | `node scripts/check-website-doc-examples.mjs` | `website-facts: 0.12.0, 10 package(s), 9 on npm, Node >=22.12.0, effect ^4.0.0, 29 merge-gate step(s)`; 3 self-checks pass | PASS |
| Missing source fails, no default | `readFacts('<empty dir>')` | throws naming `packages/` | PASS |
| Lifted gates unchanged | `check-publish-status`, `check-dod-table`, `check-api-surface` | 10 pkgs/0.12.0; 29 steps; `1029 export(s) documented across 10 package(s)` (equal to the plan-01 baselines) | PASS |
| Site builds | `pnpm website` | `astro` build complete, 46 pages | PASS |

### Required Artifacts

| Artifact | Status | Details |
|----------|--------|---------|
| `scripts/lib/merge-gate.mjs`, `fixed-group.mjs`, `public-surface.mjs` | VERIFIED | exist, imported by `check-dod-table`, `check-publish-status`, `check-api-surface` (all three gates run green) |
| `scripts/lib/website-facts.mjs` | VERIFIED | substantive, 9-case planted self-check, wired into `index.astro` frontmatter and `check-website-doc-examples.mjs` |
| `scripts/lib/landing-samples.mjs`, `landing-names.mjs`, `apps/website/src/data/landing-samples.md` | VERIFIED | wired into the website-examples step with planted self-checks |
| `index.astro`, `landing-content.js`, `compliance.astro`, blog, PRODUCT/DESIGN | VERIFIED | content checked in the built `dist` |

### Requirements Coverage

| Requirement | Plans | Status | Evidence |
|-------------|-------|--------|----------|
| FACT-01 | 01, 02 | SATISFIED for the facts it enumerates | version, package list/count, Node floor and gate count render from `readFacts`; no hand-typed literal for them anywhere in `apps/website/src`. Coverage and circular-import bars stay literal (WR-02, advisory). REQUIREMENTS.md checkbox is still `[ ]`/Pending and should be set to Complete when the advisories are closed or accepted. |
| FACT-02 | 02, 04 | SATISFIED | ten packages, effect-ui marked, requirements line includes Promise users |
| FACT-03 | 05, 07 | SATISFIED | zero false-claim hits in `dist`; compliance corrected |
| FACT-04 | 06, 07 | SATISFIED | compiled mirror and name check; samples agree |
| FACT-05 | 03 | SATISFIED | gate decoupled from hero; row 27 amended; dod-table green |
| FACT-06 | 05 | SATISFIED for Phase 129's scope (package set, restated versions); playground and Plex Sans Arabic clauses belong to Phases 132 and 135 per REQUIREMENTS.md traceability. Checkbox stays Pending until then. |

No orphaned requirement: all six IDs appear in plan frontmatter or SUMMARY `requirements-completed` (plan 01: FACT-01; 02: FACT-01/02; 04: FACT-02; 05: FACT-03/06; 07: FACT-03/04; plan 03 and 06 declare FACT-05 and FACT-04 respectively in their plans).

### Anti-Patterns Found

None blocking. No `TBD`/`FIXME`/`XXX` introduced in the touched files that I found in the changed content; the 129-REVIEW items are recorded below.

### Advisory (weighed against the goal, not the review's opinion)

- **WR-01 (effect peer range): not a blocker.** SC1 literally requires "`effect@^4`", which the page states, and the `peer` catalog it reads is the one the nine published packages use. The statement is true next to the `pnpm add @qadi/core effect` install box. It is incomplete for `@qadi/effect-ui`, which is listed, unpublished, and peers `~4.2.0`; the status card line "effect ^4.0.0 (peer)" is not qualified. Under a strict reading of "never reads a number the repo contradicts" this is the closest thing to a residual contradiction and should be fixed in the review step (per-package peer read plus a self-check case), but nobody can install the package it affects.
- **WR-02 (proof bars): not a blocker.** The numbers are correct against `vitest.config.ts` (90 workspace, 95 core) and are not among the facts the goal or FACT-01 enumerate; the gate count bar does come from `readFacts`. The defect is labelling ("coverage" for a threshold under "Measured, not asserted") and the new DESIGN.md rule that these literals now violate.
- **WR-04 (blog): fix recommended.** The `0.0.0 unpublished` phrase is gone, but "could still move before the first release" sits beside "it has since been published" in the same paragraph.
- WR-03 (PRODUCT.md exception sentence unguarded) and IN-01 to IN-05 are hardening items that do not affect today's rendered truth.

### Human Verification Required

None required for the phase goal. (129-UI-REVIEW scored 17/24 with three visual warnings; they concern presentation, not facts, and are tracked there.)

### Gaps Summary

No gaps. Every ROADMAP success criterion holds on a fresh build of the current tree, every number the homepage states for the enumerated facts matches the repo source, and the review's false claims are absent from `dist`. Three advisories (WR-01, WR-02, WR-04) are real but outside the letter of the criteria; fixing them in the planned review step is recommended, not required for this phase to close.

---

_Verified: 2026-12-05T07:30:00Z_
_Verifier: Claude (gsd-verifier)_
