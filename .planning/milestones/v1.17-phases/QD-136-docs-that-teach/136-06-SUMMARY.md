---
phase: QD-136-docs-that-teach
plan: 06
subsystem: website
status: complete
tags: [walkthrough, excerpt, code-regions, step-29, excerpt-region, e2e]
requires: [136-05]
provides:
  - "scripts/lib/code-regions.mjs: `codeRegions(text, prefix)` and `dedent`, the one named-region parser (landing mirror, Excerpt.astro, step 29)"
  - "Excerpt.astro: a region of an example file in Starlight's `<Code>`, titled with its path, with a `{basename}, lines {first}–{last}, on GitHub` link to that range on main; throws on a missing file or a missing, duplicated, unterminated, nested or empty region"
  - "docs/walkthrough.mdx (The example app), second in Getting Started: 5 sections, 17 excerpts, no other code block"
  - "`[excerpt-region]` in step 29, both directions, 11 planted cases"
  - "tsconfig.test.json compiles `examples/http-advanced/*.ts` under step 2"
affects: [136-10, 136-12, 136-13, 136-15]
key-files:
  created:
    - scripts/lib/code-regions.mjs
    - scripts/lib/excerpt-regions.mjs
    - apps/website/src/components/Excerpt.astro
    - apps/website/src/content/docs/docs/walkthrough.mdx
    - apps/website/test/code-regions.test.ts
  modified:
    - scripts/lib/landing-samples.mjs
    - scripts/check-website-doc-examples.mjs
    - apps/website/src/styles/starlight.css
    - apps/website/src/content/docs/docs/index.mdx
    - apps/website/astro.config.mjs
    - apps/website/e2e/docs.spec.ts
    - tsconfig.test.json
    - 14 example files (comments only, 17 region markers; listed below)
decisions:
  - "An `<Excerpt>` may name only a file under `examples/` (it must be among the files the gate collected); any other path fails as `no example file`"
  - "Excerpt.astro fails on any parser problem in the file it reads, not only on the named region"
  - "`[excerpt-region]` runs before the pack in step 29 (it is pure), so a failure is fast"
metrics:
  tasks: 3
  commits: 3
  plan_head_before: 29524a346
  plan_head_after: 2b78d663799a064779e6834a01396e0bd4b6ce62
actuals:
  tokens: 11800
  tasks: 3
  commits: 3
commits: 3
plan_head_before: 29524a346
plan_head_after: 2b78d663799a064779e6834a01396e0bd4b6ce62
completed: 2026-12-19
---

# Phase 136 Plan 06: The example app walkthrough Summary

`/docs/walkthrough/` follows `examples/nextjs-newsroom` from its domain to its server to its client to field projection, then `examples/http-advanced`, and every code block is a named region of a real file, linked on GitHub to the exact lines. A missing or unused region fails the build or step 29.

## Regions marked (17; file, name)

All markers are statement-level comments, none inside JSX, none citing a phase decision id.

| File | Region |
|------|--------|
| `examples/nextjs-newsroom/src/domain/permissions.ts` | `permissions` (lines 11-15) |
| `.../src/domain/roles.ts` | `roles` |
| `.../src/domain/policies.ts` | `can-read-article`, `can-publish-article`, `view-article` |
| `.../src/domain/resource.ts` | `article-resource` |
| `.../src/domain/subjects.ts` | `anonymous-fallback` |
| `.../src/server/layer.ts` | `app-layer` |
| `.../src/server/ports.ts` | `ports` |
| `.../src/server/api.ts` | `article-route` |
| `.../src/server/decide.ts` | `decide-all` |
| `.../src/server/session.ts` | `current-user` |
| `.../src/client/Guards.tsx` | `gate-state` (includes JSX in its body; the markers are outside it) |
| `.../src/client/Newsroom.tsx` | `article-view` |
| `.../app/newsroom/page.tsx` | `project-content` (indented, inside the `Effect.gen` callback; dedented on render) |
| `examples/http-advanced/api.ts` | `guarded-api` |
| `examples/http-advanced/client.ts` | `typed-client` |

The final counts are equal: 17 excerpts name 17 regions, and every region is shown.

## Example fix step 2 demanded

None. `tsc -p tsconfig.test.json` exits 0 with `api.ts`, `client.ts` and `server.ts` of `http-advanced` in the program (`--listFilesOnly` confirms).

## Planting proofs

- **Unterminated (task 1):** with the `permissions` end marker removed, `pnpm --filter @qadi/website build` failed with `[excerpt] examples/nextjs-newsroom/src/domain/permissions.ts: region "permissions" is unterminated`; restored before the commit.
- **Unused region (task 3):** a `probe-unused` region appended to `session.ts` made step 29 print `[excerpt-region] examples/nextjs-newsroom/src/server/session.ts: region "probe-unused" is used by no page`; removed (the file is back to its committed text).
- **Self-check:** 11 planted cases (2 controls, 9 failures: missing region, missing file, file outside `examples/`, unused region, expression attribute, no region attribute, duplicated, nested, unterminated), run before the real check.

## Verification

- Website vitest (root, `--maxWorkers=6`): 23 files, 371 tests pass; `code-regions.test.ts` has 9 tests including `runLandingSamplesSelfCheck()` equal to `[]`, so no landing expectation moved.
- Step 2 (`tsc -p tsconfig.test.json`), step 4 (`node scripts/check-house-style.mjs`), step 29 (`node scripts/check-website-doc-examples.mjs`, Node 26.13.0, 186 blocks compile), the links and claims checks: all exit 0.
- Next.js example: typecheck, `next build`, its vitest (10 files, 65 tests) and its e2e through the throwaway `playwright.3299.config.ts` (ports 3299 and 3298, deleted in the same command): 50 passed. Nothing listened on 3299, 3298 or 4329 afterwards.
- Docs e2e (`playwright test e2e/docs.spec.ts --project=chromium`): 18 passed, 5 new.

## Deviations from Plan

**1. [Plan wording] `checkExcerptRegions({ docs, examples })`, not `{ root, docsFiles, exampleFiles }`.** The function is pure over `{ path, source }` lists, so `root` had no use. `collectExampleFiles(root)` (same module) reads the example files from disk, skipping dot-directories, `node_modules`, `dist`, `build`, `out`, `coverage`, `test-results` and `playwright-report`.

**2. [Plan wording] Files outside `examples/`.** An excerpt of any path not under `examples/` fails as `no example file`. The plan names only missing files; this keeps the gate's "every region is shown" reading closed over one tree. Later plans that want to excerpt `packages/` must widen `collectExampleFiles`.

**3. [Choice] Guards.tsx and `app/newsroom/page.tsx` carry regions** though the plan's likely set lists neither. The client "reads one decision" in `GateState`, and `project` is called only in the page; both are statement-level.

**4. [Choice] Quickstart `## Next steps`** gained "The example app" above Tokens & Permissions, as plan 05 noted.

## Notes for the next plans

- Step 29's order is now: facts, package openings, landing samples, `[excerpt-region]`, refuse raw reads, sandbox self-check, quickstart self-checks, pack, compile, quickstart run.
- `Excerpt.astro` and step 29 share the parser; a region is `// docs-excerpt: <name>` ... `// docs-excerpt: end`. Plan 13's `llms-full.txt` rule that refuses `<Excerpt` outside fences matches the tag the component is used with.
- `scripts/lib/excerpt-regions.mjs` strips fenced code before reading `<Excerpt>` tags, so documentation may show the tag in a fence.
- Building from the repository root still fails at `/og/404.png` (existing, out of scope); build with `pnpm --filter @qadi/website build`.

## Known Stubs

None.

## Threat Flags

None new. T-136-16: `Excerpt.astro` joins `file` to the workspace root and throws if the result leaves it; only string literals in repository-owned MDX name a file.

## Self-Check: PASSED

Commits 354a20075, 4578e1f74 and 2b78d6637 are on `website`; `code-regions.mjs`, `excerpt-regions.mjs`, `Excerpt.astro`, `walkthrough.mdx` and `code-regions.test.ts` exist; no server was left on 3299, 3298 or 4329.
