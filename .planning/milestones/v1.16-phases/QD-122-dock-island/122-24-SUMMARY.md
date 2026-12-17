branch: react
struck: effect-ui
---
phase: QD-122-dock-island
plan: 24
subsystem: devtools-ui
tags: [house-style, devtools-ui-imports, devtools-ui-renderer, runSync, html-sink, react-verdict, adr-kit-gap]

requires:
  - phase: QD-122-dock-island
    provides: "the verdict (react), the src/dock/ row of devtools-ui-imports (plan 17), the scan scripts/lib/signature-leaf-scan.mjs"
provides:
  - "the src/dock/ row proven in both directions with 13 plants (5 allowed, 8 refused, see below)"
  - "devtools-ui-renderer: a syntax-tree refusal of runSync, innerHTML, outerHTML, insertAdjacentHTML and dangerouslySetInnerHTML in packages/devtools-ui/src/dock/, with 10 planted cases"
  - "adr-kit (ADR-QD-244) recorded as an unused number, a gap, in plan 01's ledger"
affects: [QD-122 plans 25 to 32 (the renderer's DOM and import surface is now closed by rule)]

key-files:
  created:
    - scripts/lib/renderer-sink-scan.mjs
    - .planning/phases/QD-122-dock-island/122-24-base.sha
  modified:
    - scripts/check-house-style.mjs
    - .planning/phases/QD-122-dock-island/122-01-SUMMARY.md

key-decisions:
  - "The refusal is its own rule, devtools-ui-renderer, with its own scan file, rather than a field added to signature-leaf-scan's output: that scan's JSON shape is read by three other rules, and a name scan is a different question from a module reach."
  - "A token is refused as an identifier wherever it appears (call, property access, assignment, object key, JSX attribute, import binding) and as the string index of an element access; a comment or any other string names nothing, so a doc comment may say why a sink is refused."

patterns-established:
  - "A rule that judges a directory builds its plants as `{ what, text, token }` and requires the scan to find exactly the named token, so a plant that is caught for the wrong reason fails too"

metrics:
  duration: "about 40 minutes"
  completed: 2026-12-06

actuals:
  tokens: 9000
  tasks: 3
  commits: 3

status: complete
commits: 3
plan_head_before: 4f5ae44bc46ba3f0082a92f0a565f5a068e7948b
plan_head_after: 280cc3d0e9e382527e81ec815d618d3d776d6083
---

# Phase QD-122 Plan 24: The renderer's import set and DOM sinks, closed by rule Summary

**`devtools-ui-imports` now holds the React renderer's row (`react` and `react-dom/client` only, no `effect/ui*`) with plants for every refused family, a new `devtools-ui-renderer` rule refuses `runSync` and the four HTML-string sinks in `src/dock/` from the syntax tree, and `adr-kit` stays a recorded gap because the verdict is `react`.**

## Branch

`branch: react`, `struck: effect-ui` (from `spike/verdict.json`). No Effect UI file, import, kit ADR or canary was written; `packages/devtools-ui/test/canary/` does not exist and `spec/decisions/` holds no `244-*` file.

## The plants

**Task 1, the renderer row of `devtools-ui-imports`** (`packages/devtools-ui/src/dock/P.ts` or `.tsx`). Plan 17 had left five `src/dock/` plants (two allowed, three refused); this plan added seven, so the list now holds:

| Plant | Outcome |
| ----- | ------- |
| `react` | allowed |
| `react-dom/client` | allowed |
| `import type` of `react-dom/client` | allowed |
| `effect/Effect` (not under `effect/ui`) | allowed |
| a `react` import in a test of `src/dock` | allowed |
| `react-dom/server` | refused |
| `react-dom` | refused |
| `effect/ui` | refused |
| `effect/ui/html` | refused |
| `effect/ui/kit` (the Effect UI branch's kit member, refused here) | refused |
| `effect/ui/internal/host` | refused |
| `react/jsx-runtime` | refused |
| a non-literal `import(name)` | refused |

The plan's "kit member outside the allow-list on the Effect UI branch" has no counterpart on this branch: there is no allow-list, so every `effect/ui*` path is refused and three of them are planted.

**Task 2, `devtools-ui-renderer`** (ten cases, each required to find exactly the named token, or nothing):

| Plant | Token |
| ----- | ----- |
| `Effect.runSync(program)` | `runSync` |
| `import { runSync } from "effect/Effect"` | `runSync` |
| `el.innerHTML = …` | `innerHTML` |
| `el.outerHTML` read | `outerHTML` |
| `el.insertAdjacentHTML(…)` | `insertAdjacentHTML` |
| `<div dangerouslySetInnerHTML={…} />` | `dangerouslySetInnerHTML` |
| `{ dangerouslySetInnerHTML: … }` object key | `dangerouslySetInnerHTML` |
| `el["innerHTML"] = …` | `innerHTML` |
| a comment, a string and a template naming every token | none |
| `el.textContent = …` and `Effect.runPromise(p)` | none |

The real tree is clean: `packages/devtools-ui/src/dock/` names none of the five (`Effect.runSync` appears only in `Mount.ts` and `lens/Driver.ts`, outside the renderer). A mutation, `el.innerHTML = "x"` appended to `src/dock/Store.ts`, was refused with a file and line and the gate exited 1; the file was restored byte for byte.

## Kit member list

Not applicable on the React branch. The Effect UI branch's allow-list is empty here, and there is no kit ADR to quote against it.

## Gap note

`adr-kit` is ADR-QD-244. It is an unused number. Plan 01's ledger row and its flagged-assumption line in `122-01-SUMMARY.md` now say so (commit `280cc3d0e`), as the plan's React branch requires. No traceability row, ADR index entry or `ccr-adrs` extension was added, because nothing was written.

## Verification

| Command | Exit |
| ------- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` (475 files, 10,825 tests) | 0 |
| `pnpm test:tstyche` | 0 |
| `node scripts/check-house-style.mjs` | 0 |
| `pnpm spec:api` | 0 |
| `pnpm spec:package` | 0 |
| `pnpm test:bdd` | 0 |
| `pnpm lint` | 0 |
| `node scripts/spec-revise.mjs --check` | 0 |
| `bash spec/scripts/verify-traceability.sh --strict` | 0 |
| `pnpm vitest run --project devtools-ui` (72 files, 999 tests) | 0 |

`git diff <base> -- pnpm-lock.yaml` is empty. No package was installed.

## Deviations from Plan

None - plan executed exactly as written. The plan names no spec edit on the React branch, and `spec-revise --check` and `verify-traceability --strict` pass without one.

### Interpretations recorded

- **Plan 17's owner question about the 120 ms fade lines** (delete the pinned `transition` lines of plan 13, or keep them) is not touched here; it is still plan 30's.
- **The scan's file list is `src/dock/**` only.** `test/dock/` is governed by the import row (a test is held to its source directory's row) but not by the sink rule, since a test may read or write markup on purpose to pin what the renderer does.
- **`setHTMLUnsafe` and `document.write` are not in the token list.** The plan names four sinks and `runSync`; adding more is a one-line edit of `TOKENS` and its plants if the owner wants them.

## Known Stubs

None created. Plan 17's two entries in `.planning/WINDOWS.md` are unchanged and owned by plans 19, 20 and 33.

## Threat Flags

None new. T-122-55: the five names are refused in `src/dock` by syntax-tree reading with plants, and the real tree is clean. T-122-56: Effect UI branch only, struck. T-122-SC: no package installed, lockfile diff empty.

## Self-Check: PASSED

- Files: `scripts/lib/renderer-sink-scan.mjs` and `122-24-base.sha` exist.
- Commits `6ab7460a7`, `579927adf` and `280cc3d0e` are ancestors of HEAD.
