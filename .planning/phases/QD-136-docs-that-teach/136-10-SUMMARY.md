---
phase: QD-136-docs-that-teach
plan: 10
subsystem: website
status: complete
tags: [uncompiled-program, step-29, docs-fences, diff, contributing]
requires: [136-05, 136-09]
provides:
  - "scripts/lib/uncompiled-program.mjs: `uncompiledPrograms`, `uncompiledFences`, `UNCOMPILED_PROGRAM_SELF_CHECK` (16 planted cases) and its runner"
  - "`[uncompiled-program]` in step 29: an import-bearing ```ts fence on a docs page fails, planted cases first"
  - "no docs page holds an import-bearing ```ts fence (40 found, 0 left)"
  - "CONTRIBUTING.md row: what each fence language means on a website docs page"
affects: [136-11, 136-12, 136-13, 136-14, 136-15]
key-files:
  created:
    - scripts/lib/uncompiled-program.mjs
  modified:
    - scripts/check-website-doc-examples.mjs
    - CONTRIBUTING.md
    - apps/website/src/components/Excerpt.astro
    - apps/website/src/components/ReleaseStatus.astro
    - apps/website/src/content/docs/docs/concepts/matchers.md
    - apps/website/src/content/docs/docs/concepts/enforcement.md
    - apps/website/src/content/docs/docs/concepts/evaluation.md
    - apps/website/src/content/docs/docs/concepts/roles.md
    - apps/website/src/content/docs/docs/concepts/tokens-permissions.md
    - apps/website/src/content/docs/docs/concepts/policy-adt.md
    - apps/website/src/content/docs/docs/packages/audit/capabilities.md
    - apps/website/src/content/docs/docs/packages/audit/signatures.md
    - apps/website/src/content/docs/docs/packages/core/services.md
    - apps/website/src/content/docs/docs/packages/react/hydration.md
    - apps/website/src/content/docs/docs/reference/upgrading.mdx
decisions:
  - "An import is a line whose first token is `import` (value, type, side-effect, `import x = require`), indented or not; a line inside a `/* */` comment of the fence and `export ... from` are not read"
  - "A removed API's Before block is a ```diff lang=\"ts\" block, never a compiled fence: compiling it would need the old package"
  - "Where Before and After share at least half their lines the Before becomes a real diff (context, `-`, `+`) and the compiled After stays; otherwise the Before is all `-` lines"
metrics:
  tasks: 3
  commits: 3
  plan_head_before: 7221d9a0e
  plan_head_after: 07eeb8cc4
actuals:
  tokens: 70000
  tasks: 3
  commits: 3
commits: 3
plan_head_before: 7221d9a0e
plan_head_after: 07eeb8cc4
completed: 2026-12-19
---

# Phase 136 Plan 10: An import-bearing ts fence fails step 29 Summary

Step 29 now refuses a ```ts fence that holds an import, and the 40 that were there are compiled, shown as diffs or reduced to fragments.

## The rule's first count (Task 1)

`uncompiledPrograms` over every docs `.md` and `.mdx` found 40 of 120 ```ts fences:

| Page | Fences |
|------|--------|
| concepts/matchers | 3 |
| concepts/enforcement | 2 |
| concepts/evaluation | 2 |
| concepts/roles | 2 |
| concepts/tokens-permissions | 2 |
| concepts/policy-adt | 1 |
| packages/audit/capabilities | 2 |
| packages/audit/signatures | 1 |
| packages/core/services | 2 |
| packages/react/hydration | 1 |
| reference/upgrading | 22 |

After the plan: 0 of 78 ```ts fences hold an import. The 16 planted cases (value, type, side-effect, indented, `import = require`, import after other lines, inside a tab item, two fences with one bad, and the passing controls: no import, an import named in a line or block comment, `importAll()`, `export ... from`, typescript, tsx, a diff block) all judge as planted. A scratch copy of `roles.md` with an import-bearing ```ts fence appended was passed through `uncompiledPrograms` and produced exactly one `[uncompiled-program] roles.md:145` problem (not committed).

## Each fence's new form

- **Compiled (`typescript`), 18 fences on the six concept pages and four sub-pages.** Imports were already there; missing context was added as `declare` lines or imports (audit capabilities: `Layer`, `Effect`, `Result`, `AuditTrailPort`, `entries`, `now`, `store`; signatures: `enforce`, `Policy`, `doPublish`, `mayPublish`, `mySignaturePort`; services: `Effect`; roles' flatten example now builds its own `viewer` and `editor`).
- **Fragments, 0.** Every fence with an import ran real code, so none was reduced to a fragment on those pages.
- **Upgrading, 22 fences:** 18 Before blocks became ```diff lang="ts" (6 as real diffs against the compiled After, 12 as removed lines only), and three pairs became one diff each (the `onMalformed` pair, the `DevtoolsDock` gates pair, and the `capacity` change). The compiled After blocks stay. `diff` blocks on the page: 23, 21 of them new (acceptance floor 10). Labels over a real diff now say "The change:" or "Change the import:" instead of "Before:".
- Neither the `sourceFromEventSource` pair nor the `DevtoolsDock` pair could stay compiled: both APIs are removed later in the same 0.13 section, so their After blocks are diffs too.

## Wrong examples the rule exposed

- `policy-adt.md`'s round trip typed the result `Effect<Policy, SchemaError>`; `fromJson` also fails with `PolicyNotJson` and `PolicyDecodeTooDeep`. Code and a one-line comment fixed.

## The 2026-12-05 review's catches, rebuilt (D-23)

Sources: `.planning/research/SUMMARY.md` "Truth Catches Carried Forward", PITFALLS 4, 10, 15, 16, 19. "Today" is a grep of the website source and docs, or a gate that fails if it returns.

| Catch | Fixed by | State today |
|-------|----------|-------------|
| "24 / 24" checks | `d9ca0bcf2` (129-04), gate-count presence `1770fec94` (136-01) | absent; `[gate-count-presence]` holds the landing's count |
| "all nine packages" | `857c808fd` (129-04) | absent; packages come from facts |
| "Node.js 20+" | `863c907cc` (129-04), CLI floor `762c76fc5` (136-01) | absent; floors from `engines.node` |
| "No Effect required" | `d9ca0bcf2` (129-04) | absent |
| "provably agree" | `d9ca0bcf2` (129-04) | absent |
| quickstart `declare const loadDocument` cannot run | `b480d31d9`, `1de7a2b24` (136-05): the quickstart is run, `[quickstart-run]` | the quickstart declares nothing; `loadDocument` remains only as a labelled loader stub in the enforcement and obligations fences, which compile |
| `check-publish-status` hero anchors | markers, 129 | `check-publish-status.mjs` green (12 packages, 0.12.0) |
| PRODUCT.md and DESIGN.md stale (0.41.7, nine packages, 39 pages, no evaluator) | `2abf2c2c4` (129-05) | all four strings absent |
| "92% mutation" | `2abf2c2c4` (129-05) | absent |
| "the only Effect-native authorization library" | never merged | absent |
| Sidebar "Upgrading to 0.11" | `ec4677655`, `4dff91bae` (136-09) | sidebar says "Upgrading"; only a code comment quotes the old label |
| og/favicon with baked numbers | `6776f1dc8`, `17514ada9` (135-11) | cards from page titles; plan 14 owns its remaining expectations |
| PITFALL 4: docs ahead of npm, effect-ui install 404 | `b5510375c` (131-03), `d01842af3` (136-04) `[unpublished-install]` | no docs page offers an install for an unreleased package; "0.13 writes wire version 3" is gone |
| PITFALL 10: comparison cells stale | `57f831027`, `8e31297f5` (134-06) | `/compare/` from sourced cells with `checkedOn`, `[compare-table]` |
| PITFALL 15: playground and docs fences diverge | `6718ebe53` (129-06) landing mirror; `12b9ea70b` (136-08) presets linked | landing samples equal a compiled mirror region |
| PITFALL 16: a banner that lies | `e0f996989` and siblings (131), `ec4677655` (136-09) | the notice is derived from `facts.version` and judged per version (`[unreleased-notice]`) |
| PITFALL 19: a fence that compiles but misleads | `b480d31d9` (136-05), `refuseRawDecisionReads` | quickstart executed; raw decision reads refused; this plan adds the import rule |

No catch is still present on a docs page, so no extra page was edited for it.

## Verification

- Step 29 (`node scripts/check-website-doc-examples.mjs`): exit 0 on Node 26.13.0 after each task; last run prints `[uncompiled-program] self-check passed (16 cases)`, `78 ```ts fence(s) read, none holds an import`, `233 block(s) compile`, and the quickstart lines.
- `pnpm --filter @qadi/website build` exit 0; `node scripts/check-website-links.mjs` (step 35) and `node scripts/check-website-claims.mjs` (step 36) green.
- Gate 11 (`node scripts/check-dod-table.mjs`): 36 steps match.

## Commits

- `7b4f529f4` docs(136-10): concept fences that run are compiled
- `b3adc8dee` docs(136-10): sub-page fences compiled; Upgrading's 0.13 changes as diffs
- `07eeb8cc4` feat(136-10): an import-bearing ts fence fails step 29

## Deviations from Plan

**1. [Rule 3 - Blocking] Gate 11 was red from earlier plans.** `Excerpt.astro` (plan 06) and `ReleaseStatus.astro` (plan 09) each wrote a step number in a comment without its script, so `node scripts/check-dod-table.mjs` reported two `[unnamed]` drifts. Both comments now name the script. Committed with Task 3.

**2. [Plan wording] The after blocks stay as they were.** The plan's Task 2 allowed a compiled ```typescript after a diff; each Before's After was already compiled, so only the Before changed, and where the After could not compile the pair became one diff.

## Notes for the next plans

- Plan 13: `[uncompiled-program]` reads docs `.md`/`.mdx` only, not `llms*.txt` or the landing mirror.
- A new ```ts fence with an import fails step 29 immediately; the writer's rule is in `CONTRIBUTING.md`.
- Plan 11 inherits the spec ids in Upgrading's prose; this plan left every sentence outside the fences alone.
- `.quick-10` scratch directories were removed; no server was started.

## Known Stubs

None.

## Threat Flags

None. T-136-25: every import-bearing fence compiles against the packed packages or is a diff, and the rule refuses the next one with planted cases.

## Self-Check: PASSED

`scripts/lib/uncompiled-program.mjs` and this file exist; commits `7b4f529f4`, `b3adc8dee` and `07eeb8cc4` are on `website`.
