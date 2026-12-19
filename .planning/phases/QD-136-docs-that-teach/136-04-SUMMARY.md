---
phase: QD-136-docs-that-teach
plan: 04
subsystem: website
status: complete
tags: [package-pages, install-block, unpublished-install, package-page-opening, claims-gate]
requires: [136-03]
provides:
  - "`[unpublished-install]` in `node scripts/check-website-claims.mjs` (step 36): ten command forms, code and prose, whole-token names, 19 planted cases"
  - "`[package-page-opening]` in `node scripts/check-website-doc-examples.mjs` (step 29): `scripts/lib/package-page-opening.mjs`, 20 planted cases"
  - "all 12 package overview pages are .mdx and open with lede, one derived `<PackageInstall>`, a compiled first fence"
affects: [136-05, 136-13]
key-files:
  created:
    - scripts/lib/package-page-opening.mjs
  modified:
    - scripts/lib/website-claims.mjs
    - scripts/check-website-claims.mjs
    - scripts/check-website-doc-examples.mjs
    - scripts/check-package-install.mjs
    - apps/website/src/content/docs/docs/reference/upgrading.md
decisions:
  - "`[unpublished-install]` reads the visible text of each built page a block (code line or paragraph) and a sentence at a time; `pnpm install` is read too, a superset of the ten forms"
  - "An unreleased package's page shows no run command, so the CLI page opens with `qadi --help` (a Commands-table command); `npx @qadi/cli` appears on the page only when the block derives it after release"
  - "effect-ui's `## A first gate` heading was dropped so its example is the page's opening fence"
metrics:
  tasks: 3
  commits: 3
  plan_head_before: dffac5005
  plan_head_after: fd6cb600e62b560e0da26da3e17a0d1540ffc65c
actuals:
  tokens: 70000
  tasks: 3
  commits: 3
commits: 3
plan_head_before: dffac5005
plan_head_after: fd6cb600e62b560e0da26da3e17a0d1540ffc65c
completed: 2026-12-19
---

# Phase 136 Plan 04: Every package page opens with its install block Summary

No built page offers a command for a package npm does not have, and all twelve package pages open with the derived install block and a compiled first example; both rules fail when that stops being true.

## First runs

**`[unpublished-install]` on the pre-fix build (6 hits, 3 pages):**
- `/docs/packages/cli/`: `npx @qadi/cli --help`, `pnpm add -D @qadi/cli`, and the prose "npx @qadi/cli needs no host to supply one"
- `/docs/packages/devtools-ui/`: `pnpm add @qadi/devtools-ui @qadi/devtools @qadi/core effect react react-dom`
- `/docs/reference/upgrading/`: `pnpm add @qadi/effect-ui @qadi/core effect` and `npx @qadi/cli tail https://api.example.com/__qadi`

After the fixes: 0. Final line: `[unpublished-install] 53 page(s) offer no command for 3 unreleased package(s) (@qadi/cli, @qadi/devtools-ui, @qadi/effect-ui)`.

**`[package-page-opening]` first run:** failed on exactly the four `.md` pages (`audit/index.md`, `react/index.md`, `predicate-sql.md`, `predicate-prisma.md`). Final line: `12 overview page(s) open with their lede, install block and first example`.

## First fence of each page

| Page | First fence |
|------|-------------|
| core, promise (plan 03) | `typescript` |
| cli | `sh`: `qadi --help` |
| devtools-ui | `typescript`: `mountDevtools(host, { url: "/api" }).unmount` |
| effect-ui | `typescript`: catalog, `decisionLayer`, `Can` (the former "A first gate") |
| http | `typescript`: an `HttpApi` whose endpoint declares its permission, `guardApi(Api)` |
| devtools | `tsx`: `<QadiDevtools url="/api" />` (already there; the block now precedes it) |
| testing | `typescript`: `qadiTestLayer(subjectWith(...))` (was `ts`) |
| audit | `typescript`: `AuditDecisionSinkLive` over `AuditTrailPortTest` (new) |
| react | `tsx`: `makeQadiAtoms`, `QadiProvider`, `Can` (moved up) |
| predicate-sql, predicate-prisma | `typescript`: `toPredicate` into `compileSql` / `compilePrismaWhere` (were import-bearing `ts`, now with `declare const visible: Policy`) |

## Upgrading replacements

- 0.13 effect-ui: the `pnpm add @qadi/effect-ui @qadi/core effect` fence became a link to `/docs/packages/effect-ui/`.
- 0.13 cli: the `read -rs QADI_TOKEN` / `npx @qadi/cli tail` fence became a link to `/docs/packages/cli/`; the credentials sentence stays.

## Verification

Build 0; step 29 (`node scripts/check-website-doc-examples.mjs`) 185 blocks compile, 20 opening cases; step 35 (`node scripts/check-website-links.mjs`) 53 pages, 4660 links; step 36 (`node scripts/check-website-claims.mjs`) 19 unpublished-install cases; `node scripts/check-house-style.mjs` clean; gate 11 (`node scripts/check-dod-table.mjs`) 36 steps match; `docs.spec.ts` chromium 7 passed. No server was left running.

## Commits

- `d01842af3` feat(136-04): no page offers a command for a package npm does not have
- `1179b7ca5` feat(136-04): effect-ui, http, devtools and testing pages open with their install block
- `fd6cb600e` feat(136-04): every package page's opening is checked in step 29

## Deviations from Plan

**1. [Rule 3 - Blocking] Gate 11 was red from plan 02.** A comment in `scripts/check-package-install.mjs` (line 605) said "step 29" without its script, so `node scripts/check-dod-table.mjs` failed. Named the script in the comment; no behavior change. Commit `fd6cb600e`.

**2. [Plan wording] The CLI page shows no `npx @qadi/cli --help` fence.** While the package is unreleased that line would trip `[unpublished-install]`, so the page opens with `qadi --help` and the block derives the one-off run command after release.

**3. [Plan wording] predicate-prisma's `prisma.invoice.findMany({ where })` line is gone.** `where` was an Effect, so the line was wrong as written; the fence ends on the yielded value in a comment.

**4. [Plan wording] effect-ui lost its `## A first gate` heading** so the example sits before the first `##`. No page linked its anchor (step 35 passes).

## Notes for the next plans

- A new package card needs `installAs` and an `.mdx` overview page, or step 29 and `installBlockOf` fail.
- The audit page's first fence is new code; `capabilities.md` shows the same pair with more options.
- Pages still holding import-free ` ```ts ` signature fragments (http, testing) are untouched; only the first fence is ruled.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. T-136-10, T-136-11 and T-136-12 are mitigated as planned.

## Self-Check: PASSED

The twelve `.mdx` pages and `scripts/lib/package-page-opening.mjs` exist; commits d01842af3, 1179b7ca5 and fd6cb600e are on `website`; no throwaway file or server is left.
