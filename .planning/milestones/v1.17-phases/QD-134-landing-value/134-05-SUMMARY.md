---
phase: QD-134-landing-value
plan: 05
subsystem: website-pages
tags: [astro, features, models, role-dag, index-count, LAND-03]
requires:
  - phase: QD-134-landing-value
    provides: "plan 04's /packages/ page, pages.css shell and index-pages.spec.ts; plan 02's Problem and Roles components"
provides:
  - "/features/: the three principles, then every feature with its api chip, full description and visible demo line, each card id the slug of its title"
  - "/models/: shipped, wiring recipe and excluded groups with derived counts and full glosses, plus the static role DAG under id role-dag-diagram"
  - "Mark.astro: filled, half and hollow diamond polygons, aria-hidden, no style block"
  - "landing-content.js: slugOf, principles, and the feature demo line in words"
  - "[index-count]: checkIndexCounts, INDEX_COUNT_SELF_CHECK (14 cases), runIndexCountSelfCheck"
affects: [QD-134 plans 06-11]
tech-stack:
  added: []
  patterns: ["one slug function builds both the anchor id and the landing link target", "a count literal is read from visible text and compared with the array it counts, with a planted case per rule and a floor"]
key-files:
  created:
    - apps/website/src/pages/features.astro
    - apps/website/src/pages/models.astro
    - apps/website/src/components/Mark.astro
  modified:
    - apps/website/src/data/landing-content.js
    - apps/website/src/components/landing/Problem.astro
    - apps/website/src/styles/pages.css
    - apps/website/e2e/index-pages.spec.ts
    - scripts/lib/website-landing.mjs
    - scripts/lib/website-claims.mjs
    - scripts/check-website-claims.mjs
key-decisions:
  - "The DAG on /models/ is restyled with CSS classes (dag-node, dag-edge, dag-label) in pages.css instead of the landing's inline fills, so the page needs no landing token and the node labels are 13px mono"
  - "The DAG's intro paragraph from Roles.astro is kept above the diagram so the page explains what the diagram shows"
  - "Both pages throw at build time on a duplicate slug, an empty array and (models) a label without glossary text"
  - "The /features/ meta description reads 'All N features' so [index-count] covers it; the earlier 'All N Qadi features' form is not a count the rule reads"
requirements-completed: []
status: complete
duration: 40 min
completed: 2026-12-06
commits: 3
plan_head_before: 06d845496d9c5bab3042ce530fd14cb10bcae167
plan_head_after: e94c9ba875f834919ecbc7e384bf4979f7488908
actuals:
  tokens: 14000
  tasks: 3
  commits: 3
coverage:
  - deliverable: "/features/ lists every feature in data order with its slug anchor, demo line in words, after the principles, with no glyph and no motion"
    verification:
      - { kind: command, ref: "playwright test e2e/index-pages.spec.ts --project=chromium (14 passed): card count and order, id equals slug, lede number, no check glyph, unique ids, no animation, 320 px", status: pass }
      - { kind: command, ref: "node --input-type=module featDemos glyph probe (exit 0); grep -c 'u2 denied' landing-content.js prints 1; grep -c 'id=\"field-level-projection\"' dist/features/index.html prints 1", status: pass }
    human_judgment: false
  - deliverable: "/models/ lists three groups with derived counts and full glosses, and shows the role DAG static with its roles sample"
    verification:
      - { kind: command, ref: "playwright test e2e/index-pages.spec.ts --project=chromium (group counts equal array lengths, each label once under its slug, role-dag-diagram and rbac-role-dag each once, no animateMotion, DAG region scrolls inside itself at 320 px)", status: pass }
      - { kind: command, ref: "pnpm spec:website-examples (109 blocks compile, roles gate intact); node scripts/check-website-links.mjs (50 pages, 3456 internal links resolve)", status: pass }
      - { kind: command, ref: "grep -cE 'animateMotion|floaty' models.astro prints 0; grep -cE '<style|<circle' Mark.astro prints 0", status: pass }
    human_judgment: false
  - deliverable: "[index-count] holds every feature and model count on every non-blog page to the data, with a planted case per rule"
    verification:
      - { kind: command, ref: "runIndexCountSelfCheck: 14 cases, 0 misjudged (RED run before the implementation: 9 misjudged); node scripts/check-website-claims.mjs (exit 0, '[index-count] 5 literal(s) agree (features 14, models 34)')", status: pass }
      - { kind: command, ref: "pnpm exec oxlint scripts/lib/website-landing.mjs scripts/check-website-claims.mjs scripts/lib/website-claims.mjs (exit 0)", status: pass }
    human_judgment: false
  - deliverable: "The whole website gate and both typechecks pass"
    verification:
      - { kind: command, ref: "pnpm website (exit 0, 286 vitest + 441 playwright passed, 2 skipped); pnpm --filter @qadi/website typecheck (0 errors); pnpm --filter @qadi/website exec tsc --noEmit -p . (exit 0)", status: pass }
    human_judgment: false
---

# Phase QD-134 Plan 05: /features/, /models/ and [index-count] Summary

`/features/` and `/models/` list every feature and model from the data with their counts from array lengths, the role DAG now lives on `/models/` as a static diagram, and `[index-count]` makes any hand-typed feature or model count on the site fail the claims gate.

## What was built

- **Task 1** (`9da93efd`): `slugOf`, `principles` and the demo line `→ [ u1 allowed, u2 denied, u3 allowed ]` in `landing-content.js`; `Problem.astro` renders its three cards from `principles`; `/features/` with the principles block and 14 cards; `pages.css` blocks for the principles grid, api chip, 16px card title and demo line; five e2e tests.
- **Task 2** (`58328546`): `Mark.astro`; `/models/` with three `<dl>` groups, derived counts, the `*` footnote, the static DAG section (`role-dag-diagram`), the `rolesCode` region and the "Models reference" link; the DAG, code-region and `sr-only` rules in `pages.css`; four more e2e tests (14 in the file now).
- **Task 3** (`e94c9ba8`): `checkIndexCounts`, its 14 planted cases and the gate wiring. RED first: with a stub that reports nothing, 9 of the 14 cases were misjudged; after the implementation, 0.

## Literals the real `[index-count]` scan read (5)

| Page | Literal | Source |
|------|---------|--------|
| `/features/index.html` | `14 features` | the lede |
| `/features/index.html` | `All 14 features` | the meta description |
| `/index.html` | `34 access-control models` | the landing headline (`modelCount`) |
| `/models/index.html` | `34 access-control models` | the meta description |
| `/models/index.html` | `34 models` | the lede |

A looser scan (a number within three words of the noun) found no other count: the remaining hits were the landing eyebrows `03 · features` and `04 · models`, which are section ordinals and not counts. Docs pages carry none. No "All N features/models" anchor exists yet; plan 09 adds the landing links and the rule then requires them to target `/features/` and `/models/`.

## Ids on each page

- `/features/`: 14 feature slugs (`field-level-projection`, `obligations`, `explainable-decisions`, `reverse-queries`, `query-side-enforcement`, `rule-tables`, `typed-witnesses`, `security-labels`, `decision-history`, `streams`, `observability`, `deterministic-testing`, `react-hydration-included`, `no-effect-knowledge-needed`) plus whatever the shared shell emits; asserted unique by the e2e.
- `/models/`: 34 model slugs (a trailing `*` dropped, e.g. `rbac-role-dag`, `xacml-parity`, `token-chains-macaroons-biscuits-ucans`), `role-dag-diagram` for the DAG section, and the arrow marker `arr`; asserted unique by the e2e, and the build throws on two models sharing a slug.

## Commands run

- `pnpm --filter @qadi/website build`, then `playwright test e2e/index-pages.spec.ts --project=chromium` after each page (10, then 14 passed)
- `pnpm spec:website-examples`, `node scripts/check-website-links.mjs`, `node scripts/check-website-claims.mjs` (exit 0 each)
- `pnpm website` (exit 0), `pnpm --filter @qadi/website typecheck`, `pnpm --filter @qadi/website exec tsc --noEmit -p .` (exit 0 each); exit codes in `/private/tmp/claude-502/s/093317744701/scratchpad/f-*.exit`

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The Clark-Wilson gloss tripped `[banned-phrase]` on `/models/`**
- **Found during:** Task 3, the first real claims run
- **Issue:** the gloss said "through certified procedures"; on the landing it sat in a tooltip attribute, but `/models/` shows it as visible text outside the docs, where "certified" is a banned word. The allow-list is for sentences that negate a claim, which this is not.
- **Fix:** reworded to "through vetted procedures" (the meaning is kept; the landing's tooltip text changes with it, as both read `modelGlossary`).
- **Files modified:** `apps/website/src/data/landing-content.js`
- **Commit:** `e94c9ba8`

**2. [Rule 3 - Blocking] `NUMBER` and `valueOf` exported from `scripts/lib/website-claims.mjs`**
- **Issue:** the plan lists only `website-landing.mjs` and `check-website-claims.mjs`, but `[index-count]` must read number words with the same table `[fact-literal]` uses; a second copy would drift.
- **Fix:** two `export` keywords, no other change to that file.
- **Commit:** `e94c9ba8`

### Plan wording interpreted

- The DAG section keeps the landing's intro paragraph (the `flattenPermissions` and `resolveRoleGraph` sentence) above the diagram; it is text the plan neither named nor excluded.
- The DAG's "scroll →" hint and edge fade from the landing are not copied: the 320 px test proves the region scrolls inside itself, and a focusable region is reachable by keyboard.

None of the v1.16-owned files, `.changeset/` or `packages/*` were touched; no dependency was added.

## Known Stubs

None.

## Threat Flags

None: both pages are static markup with no new endpoint, script or trust boundary.

## Self-Check: PASSED

- `apps/website/src/pages/features.astro`, `apps/website/src/pages/models.astro` and `apps/website/src/components/Mark.astro` exist; `dist/features/index.html` and `dist/models/index.html` were built.
- Commits `9da93efd`, `58328546` and `e94c9ba8` are ancestors of HEAD.
