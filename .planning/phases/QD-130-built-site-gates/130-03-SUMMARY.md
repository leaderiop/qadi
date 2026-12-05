---
phase: QD-130-built-site-gates
plan: 03
subsystem: infra
tags: [website, claims, merge-gate, self-check, allow-list]

requires:
  - phase: QD-130 plan 02
    provides: astroFloor / belowFloorNotice / readBuiltPages in scripts/lib/website-runtime.mjs
  - phase: QD-129
    provides: readFacts, formatNodeFloor, landingNames and checkLandingNames
provides:
  - "scripts/lib/website-claims.mjs: visibleBlocks, checkClaims, BANNED_WORDS, CLAIMS_SELF_CHECK (21 cases), runClaimsSelfCheck"
  - "scripts/check-website-claims.mjs (pnpm spec:website-claims): claims self-check, runtime self-check, landing API names, presets notice, stated skip, dist scan"
affects: [QD-130 plan 04 (wires both gates into check, removes the landing-names call from check-website-doc-examples.mjs)]

plan_head_before: 4157a3d236e0dad81175e2ec493dda49708f866c
plan_head_after: 6de883a3e25e0d0709422fcfd1c1419749dcb436

actuals:
  tokens: 9000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "claim patterns anchored to Qadi context words; one table of families, each with the facts it is read against"
    - "allow-list entry is one whole sentence compared exactly after the same normalization as the page"

key-files:
  created:
    - scripts/lib/website-claims.mjs
    - scripts/check-website-claims.mjs
  modified:
    - package.json

key-decisions:
  - "The claim text of a page is its visible text plus its description, og:description and twitter:description metas, each its own block"
  - "Package count `N packages` excludes `N packages on npm`, which is a released count; the `N of M packages on npm` form compares N with the released count and M with the package count, and a plain `N on npm` is not read a second time as M"
  - "Node and Qadi-version patterns are case-sensitive on `Node` and anchored to `v`, `version `, `release `, `npm at `, `@qadi/<name>@`; an unanchored 0.11.0 is history, not a claim"
  - "Banned words match as whole words with a unicode letter/digit/underscore boundary, so `non-compliant` is a hit and `compliance` is not"

requirements-completed: []  # SGATE-01/02/03 are marked by plan 130-04 after the full pnpm check, by owner rule

coverage:
  - id: D1
    description: "Every count, version, Node floor and merge-gate figure on a non-blog page agrees with readFacts; a planted off-by-one fails"
    requirement: SGATE-02
    verification:
      - kind: e2e
        ref: "node scripts/check-website-claims.mjs: 46 page(s) scanned, 12 fact literal(s) agree; 13 planted [fact-literal] cases judged on every run"
        status: pass
    human_judgment: false
  - id: D2
    description: "A banned word outside /docs/ fails unless its whole sentence is allow-listed; one entry, the /compliance/ negated sentence"
    requirement: SGATE-02
    verification:
      - kind: e2e
        ref: "gate prints 1 banned-phrase hit(s) allow-listed; one-word change to the entry exits 1 with [banned-phrase] /compliance/index.html"
        status: pass
    human_judgment: false
  - id: D3
    description: "Landing API names are checked against the package-root surfaces, and the presets state is stated, on every leg"
    requirement: SGATE-02
    verification:
      - kind: e2e
        ref: "landing-names: self-check passed (9 cases); 36 name(s) checked, 2 arch scenario(s) agree; [presets] no presets file, skipped"
        status: pass
    human_judgment: false

duration: 6min
completed: 2026-12-05
status: complete
---

# Phase QD-130 Plan 03: Claims gate over the built site Summary

**`pnpm spec:website-claims` reads the built site as a visitor does and fails on a figure `readFacts` contradicts, a banned brand word outside the docs not in an exact negated sentence, or a landing API name no package root exports, proving all of it with 21 planted cases on every run.**

## Accomplishments

- `visibleBlocks`: script, style, template and comment bodies dropped; descriptions kept as their own blocks; block tags break, inline tags become a space (so a label span and a value span read as two words); numeric and the five XML entities plus `&nbsp;` unescaped; whitespace collapsed.
- `checkClaims`: `[fact-literal]` on every page but `/blog/`, `[banned-phrase]` on every page outside `/docs/`, `[empty-input]` when no page was built, problems sorted by page then position.
- Families: gate count (`merge gate N`, `merge-gate steps N`, `N merge-gate steps|gates`, `all N gates`), package count, released count (both forms), Qadi version (`0.X.Y` after an anchor, and `v0.X`), Node floor (`Node`, `Node.js`, `node@`; `22.12` and `22.12.0` both agree with `>=22.12.0`). Number words cover zero to forty-nine.
- The gate prints, in order: `website-claims: self-check passed (21 cases)`, `website-runtime: self-check passed (6 cases)`, `landing-names: self-check passed (9 cases)`, `landing-names: 36 name(s) checked, 2 arch scenario(s) agree`, `website-claims: [presets] no presets file, skipped`, then the pass line.

## Final run on the real site (exit 0)

```
website-claims: self-check passed (21 cases)
website-runtime: self-check passed (6 cases)
landing-names: self-check passed (9 cases)
landing-names: 36 name(s) checked, 2 arch scenario(s) agree
website-claims: [presets] no presets file, skipped
website-claims: 46 page(s) scanned, 12 fact literal(s) agree with scripts/lib/website-facts.mjs, 1 banned-phrase hit(s) allow-listed
```

The 12 literals, all on `/index.html`, found by running the gate against deliberately wrong facts: `Node ≥22.12` (twice), `v0.12.0`, `version 0.12.0`, `npm at 0.12.0` (twice), `9 of 10 packages on npm` (released 9 and total 10), `10 packages`, `9 on npm`, `merge-gate steps 29`, `merge gate 29` (from `merge gate` and `29 steps`). The blog and the docs hold no anchored figure.

## Findings on the first run

None. The first run of the full gate on the current site passed: no pattern found a false positive, no page disagrees with the facts, and the only banned hit outside `/docs/` is the one `/compliance/` sentence, which went into the allow-list as the plan decided (not reworded). No pattern was tightened and no page was edited.

## Allow-list

`NEGATED_SENTENCES` holds exactly: `Stated plainly rather than left implicit, because the gap between "wired and tested" and "compliant" is exactly the gap this page exists to be honest about.`

One-time proof: changing `exactly` to `precisely` in the entry made the gate exit 1 with `website-claims  [banned-phrase] /compliance/index.html: "compliant" in "Stated plainly rather than left implicit, ..."`. The entry was restored before the Task 2 commit.

## TDD (Task 2)

The 21-case table was written first and run against the Task 1 code (gate-count family only): 17 planted cases failed on their planned assertion (the control and the gate-count cases passed, and no-page already passed); after the families and the banned rule were added all 21 were judged as expected. A per-case dump confirmed each planted page yields exactly one problem, with the planned tag. No `test(...)` commit exists: the table lives in the module and is the gate's own self-check, and the plan type is `execute` with `workflow.tdd_mode` off.

## Task Commits

1. Task 1 (tracer): `68590b9a` feat(130-03): claims gate checks the site's merge-gate figure against the facts
2. Task 2: `a40fab2d` feat(130-03): every fact family and the banned-phrase rule, with a planted self-check
3. Task 3: `6de883a3` feat(130-03): landing API names and the presets notice in the claims gate

Tracer feedback gate: the tracer `<verify>` was re-run end to end (rebuild, two literals agree, planted off-by-one refused and blog skipped, oxlint clean) before expanding.

## Deviations from Plan

None - plan executed exactly as written. One environment note: the plan-head ledger for the commit count was kept in the scratchpad instead of the git directory, because this worktree's git directory lives under the other checkout (`.../qadi/.git/worktrees/qadi-website`), which the owner rules say not to write.

## Verification

- `node scripts/check-website-doc-examples.mjs`: `website-doc-examples: 106 block(s) compile`, and still prints its two `landing-names: ` lines (plan 04 moves the owner).
- `node scripts/check-dod-table.mjs`: `dod-table: 29 step(s) match pnpm check, 222 reference(s) resolve`.
- `node scripts/check-website-links.mjs`: `46 page(s), 3369 internal link(s) resolve, 915 fragment(s) found, 41 docs page(s) reached from the sidebar (floor 2500)`.
- `pnpm exec oxlint` on both scripts: exit 0. `scripts/lib/landing-names.mjs`, `scripts/check-website-doc-examples.mjs` and every v1.16-owned file are untouched; `check` in `package.json` is untouched.

## Authentication Gates

None.

## Issues Encountered

None.

## Known Stubs

None. (`[presets]` states `no presets file, skipped` by design until Phase 132 adds the file.)

## Threat Flags

None. The gate reads `dist/` and repository sources and writes nothing.

## Next Phase Readiness

Plan 04 can wire `spec:website-links` and `spec:website-claims` after `pnpm website` in `check`, move the landing-names call out of `check-website-doc-examples.mjs` and amend its DoD row. SGATE-01/02/03 are not marked; plan 04 does that.

## Self-Check: PASSED

- Files exist: `scripts/lib/website-claims.mjs`, `scripts/check-website-claims.mjs`, `package.json` entry `spec:website-claims`.
- Commits `68590b9a`, `a40fab2d`, `6de883a3` are ancestors of HEAD.
