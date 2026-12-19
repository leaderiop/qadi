---
phase: QD-136-docs-that-teach
plan: 08
subsystem: website
status: complete
tags: [playground-preset-link, migration-guides, casl, opa, faq, compare]
requires: [136-07]
provides:
  - "[playground-preset-link] in step 35: every preset in playground-presets.json is linked from a built /docs/ page, with 4 planted cases run first"
  - "the four concept pages end the section a preset shows with its playground link"
  - "Migrating from hand-rolled checks, Migrating from CASL, Migrating from OPA and FAQ in the Guides group, after performance"
  - "a migration line on /compare/ with three 44px links"
affects: [136-09, 136-10, 136-13]
key-files:
  created:
    - apps/website/src/content/docs/docs/guides/migrating-from-hand-rolled-checks.md
    - apps/website/src/content/docs/docs/guides/migrating-from-casl.md
    - apps/website/src/content/docs/docs/guides/migrating-from-opa.md
    - apps/website/src/content/docs/docs/guides/faq.md
  modified:
    - scripts/lib/website-links.mjs
    - scripts/check-website-links.mjs
    - apps/website/src/content/docs/docs/concepts/services-resolvers.md
    - apps/website/src/content/docs/docs/concepts/rule-tables.md
    - apps/website/src/content/docs/docs/concepts/matchers.md
    - apps/website/src/content/docs/docs/concepts/actions-history.md
    - apps/website/astro.config.mjs
    - apps/website/src/pages/compare.astro
    - apps/website/src/styles/pages.css
    - apps/website/e2e/docs.spec.ts
decisions:
  - "The Services & Resolvers link sits under the RelationshipResolver section, where the preset's HasRelationship policy is taught"
  - "CASL is cited as 'CASL 7' (the docs' /v7/ line) and OPA as 'OPA 1.23.3' (the version its HTTP APIs page names in its docker-compose)"
  - "The migration line on /compare/ is its own `.migrate` class carrying `.fit`'s recipe, because `.fit` is scoped to `.not-use`"
metrics:
  tasks: 3
  commits: 4
  plan_head_before: 3f1b4a94f
  plan_head_after: 2c4a38965
actuals:
  tokens: 45000
  tasks: 3
  commits: 4
commits: 4
plan_head_before: 3f1b4a94f
plan_head_after: 2c4a38965
completed: 2026-12-19
---

# Phase 136 Plan 08: Preset links, the migration guides and the FAQ Summary

Step 35 now fails when a playground preset is linked from no docs page, the four concept pages link their presets, and three migration guides plus an FAQ close the Guides group with every CASL and OPA statement cited by version and date.

## The preset rule

`checkPresetCoverage({ pages, presetIds })` in `scripts/lib/website-links.mjs` collects `/playground/#preset=<id>` links from built `/docs/` pages (script and style bodies are inert) and reports each unlinked preset. `PRESET_COVERAGE_SELF_CHECK` (4 planted cases: all linked, a link only outside the docs, none, a link inside a script) runs before the real read.

- First run (before the links): four presets reported, `author-edits-own-draft`, `publish-needs-action`, `suspended-editor-refused`, `unwired-resolver-denies`.
- Final run: `website-links: [playground-preset-link] 6 of 6 preset(s) are linked from a docs page`.

## CASL pages read (all 2026-12-19, docs line v7; compare.js records `@casl/ability` 7.1.4)

| Page | URL |
|------|-----|
| Introduction | https://casl.js.org/v7/en/guide/intro/ |
| Define Rules | https://casl.js.org/v7/en/guide/define-rules/ |
| Conditions in Depth | https://casl.js.org/v7/en/guide/conditions-in-depth/ |
| Restricting fields access | https://casl.js.org/v7/en/guide/restricting-fields/ |
| CASL Prisma | https://casl.js.org/v7/en/package/casl-prisma/ |
| Ability to database query | https://casl.js.org/v7/en/advanced/ability-to-database-query/ |

## OPA pages read (all 2026-12-19; GitHub latest release v1.23.3; the HTTP APIs page names image 1.23.3)

| Page | URL |
|------|-----|
| Open Policy Agent (OPA) | https://www.openpolicyagent.org/docs |
| Philosophy | https://www.openpolicyagent.org/docs/philosophy |
| Policy Language | https://www.openpolicyagent.org/docs/policy-language |
| HTTP APIs | https://www.openpolicyagent.org/docs/http-api-authorization |
| Integrating OPA | https://www.openpolicyagent.org/docs/integration |
| Data Filtering with OPA | https://www.openpolicyagent.org/docs/filtering |

Fetched with curl and read as data only (T-136-21). Acceptance: 18 CASL and 14 OPA citation lines match the plan's regex.

## FAQ questions

Does Qadi authenticate users? / Do I need to know Effect to use Qadi? / Is Qadi stable enough to depend on? (pre-1.0, read from facts by the claims gate) / What license is Qadi under? (MIT) / Is a failed lookup a denial? / Where do I keep my policies? / Is hiding a button in the browser enough? / Can I list only the rows a user may see? / Does Qadi make my checks fast? / How do I move?

## Verification

- Step 29 (`node scripts/check-website-doc-examples.mjs`): 208 blocks before the plan, 217 after, all compile. Every new Qadi block was also run and printed what its comment says (`true`/`false`, the projected `{ title, description }`, the Prisma `OR`, the `"department" = $1` fragment).
- No import-bearing ` ```ts ` fence in the two migration guides that have them; Rego sits in ` ```rego `.
- Steps 35 and 36 exit 0; website build green.
- Docs and compare e2e, `chromium`: 41 passed (6 new: Guides order, `/compare/` links at 360 and 1440, longest label at 800px sidebar and 320px menu).
- Acceptance: `docs/guides/` count in `astro.config.mjs` 9; `migrating-from-` lines in `compare.astro` 3; FAQ has 10 `##` and 1 `MIT`.

## Commits

- `12b9ea70b` feat(136-08): every playground preset is linked from the concept it shows
- `b6bfa75a6` docs(136-08): migration guides from hand-rolled checks and from CASL
- `6c721f4c8` docs(136-08): the OPA guide, the FAQ and the compare page's migration links
- `2c4a38965` docs(136-08): one migration link per line on the compare page

## Deviations from Plan

**1. [Plan wording] `lte` is not a Qadi matcher.** The CASL guide maps `$lte` to `lt(...)` and `gte(...)` (the matchers core exports), and the compiled example uses `lt`.

**2. [Plan wording] A one-line fix commit.** The plan's acceptance wants three `migrating-from-` lines in `compare.astro`; the first commit had two, so a second commit put each link on its own line.

**3. The FAQ link in the hand-rolled guide landed in Task 3**, because step 35 would have refused it before the FAQ existed.

## Notes for the next plans

- LEARN-04 is complete with this plan (guides: error handling, testing, persisting, multi-tenancy, performance, three migrations, FAQ).
- The FAQ's anchor `#does-qadi-authenticate-users` is linked from two guides.
- The Guides group is now nine entries; the e2e's `GUIDE_ORDER` still holds the first five and `MIGRATION_ORDER` the last four.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. T-136-20: every CASL and OPA statement ends with a citation naming version and date; T-136-22: `[playground-preset-link]` plus `[missing-fragment]`.

## Self-Check: PASSED

The four guides, the rule, the e2e and the four concept pages exist; commits 12b9ea70b, b6bfa75a6, 6c721f4c8 and 2c4a38965 are on `website`.
