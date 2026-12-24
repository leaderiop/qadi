---
phase: QD-136-docs-that-teach
fixed_at: 2026-12-23T09:00:00Z
review_path: .planning/phases/QD-136-docs-that-teach/136-REVIEW.md
iteration: 1
findings_in_scope: 27
fixed: 24
skipped: 3
status: partial
---

# Phase QD-136: Code Review Fix Report

**Fixed at:** 2026-12-23
**Source review:** .planning/phases/QD-136-docs-that-teach/136-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 27 (CR-01 to CR-04, WR-01 to WR-09, IN-01 to IN-14)
- Fixed: 24
- Skipped: 3 (IN-05 and IN-07 need no change, IN-06 was decided by the coordinator)

No test expectation from before phase 136 was changed. Verification ran in the main checkout of the website worktree,
not in an isolated worktree, so the figures are reproducible from this tree.

## Fixed Issues

### CR-01: the rule-table deny row read the subject, so a locked document let its owner through

**Commit:** 4cfaa88d1
**Files:** `concepts/rule-tables.md`, `reference/upgrading.mdx`, `apps/website/test/docs-policies.test.ts`
**Applied fix:** `hasResourceAttribute("locked", ...)`, with the prose and diagram to match.
**Answers from built `@qadi/core` (owner, locked document):** before, Allow. After, Deny. With no `locked`, Allow.
**Status:** fixed

### CR-02: ownership was checked on the subject

**Commit:** f4acec0f7
**Files:** `concepts/matchers.md`, `apps/website/test/docs-policies.test.ts`
**Applied fix:** `hasResourceAttribute("owner", eq(subjectId()))` in `ownsResource` and `canEdit`.
**Answers:** before, the real owner was denied and a subject claiming "owner" was allowed. After, Allow and Deny.
**Status:** fixed

### CR-03: a null tenant matched a null tenant

**Commit:** 2cea8f71b
**Files:** `guides/multi-tenancy.md`, `guides/migrating-from-opa.md`, root `README.md`, `apps/website/test/docs-policies.test.ts`
**Applied fix:** an `exists()` guard before the tenant `eq`; the same guard for `department` in the OPA guide.
**Answers:** before, null/null Allow, `""`/`""` Allow, absent/absent Deny, t1/t1 Allow, t1/null Deny, and the SQL for a
null tenant was `"tenant_id" IS NULL`. After, null/null Deny, `""`/`""` Allow (stated in the prose), absent Deny, t1/t1
Allow, t1/null Deny, and a null or missing tenant compiles to `FALSE`.
**Status:** fixed

### CR-04 and WR-06: the article route sent restricted fields, and answered 200 for a missing article

**Commit:** 8712ece27
**Files:** `examples/nextjs-newsroom` (`policies.ts`, `subjects.ts`, `api.ts`, `session.ts`, `test/article-route.test.ts`),
`walkthrough.mdx`, `packages/http.mdx`
**Applied fix:** `viewArticle` allows a published article with the public fields; the route releases through
`enforceProjectedLoaded(viewArticle)` and answers 404 for a missing article.
**Answers over the route handler:** before, `sourceContact` and `legalNotes` reached anonymous, the reader and the
author, and an unknown id was a 200 for the editor (the new test: 4 failed, 5 passed). After: anonymous gets the public
fields of a published article and 403 for a draft or unknown id; the reader the same; the author the public fields of
her own draft; the editor all fields, and 404 for an unknown id.
**Status:** fixed

### WR-01 and IN-01: install commands omitted the Qadi dependencies, and the quickstart repeated an id

**Commits:** c99c8bda8, and 6595f8c4c (the new `devFlag` parameter was untyped, which `astro check` in the build gate refused)
**Files:** `website-facts.mjs`, `install-block.js`, `install-block.test.ts`, `index.mdx`, `e2e/docs.spec.ts`
**Applied fix:** the command names the Qadi dependencies; a dev package gets two lines, because `-D` moves an existing
runtime dependency into `devDependencies`; the second quickstart block is gone.
**Status:** fixed

### WR-02: light-theme code tokens on the dark frame

**Commit:** 1353e11cd
**Files:** `astro.config.mjs`, `e2e/docs.spec.ts`
**Applied fix:** `useStarlightDarkModeSwitch` and `useDarkModeMediaQuery` are off. A new e2e case under
`colorScheme: "light"` measures every token colour: 6.72 to 16.17 (was 1.02 to 3.13).
**Status:** fixed

### WR-03: the React page misstated its dependencies and keying

**Commit:** bb63cea3c. **Status:** fixed

### WR-04 and IN-11: what `filter` fails with, and what a refusal carries

**Commit:** f1c7aa335. **Status:** fixed

### WR-05 and IN-12: the short-circuit example had no branch that asks a store

**Commit:** ac7aa58bd. **Status:** fixed

### WR-07: a missing credential was described as an extraction failure

**Commit:** d4a6a7a0b. **Status:** fixed

### WR-08: the CASL guide had no answer for `lte` or dates

**Commit:** b3fd4d34a. **Status:** fixed

### WR-09: the glossary rule skipped first uses by sentence

**Commit:** 50c01f1bf
**Files:** `scripts/lib/glossary-first-use.mjs` and ten docs pages
**Applied fix:** exclusions remain only for another sense of a word (another entry's term, an OpenTelemetry trace id, a
network port, "The decision is that"). The hidden uses link their entry; four sentences that used a word in its
everyday sense were reworded. Two planted cases were added.
**Status:** fixed

### IN-02: the Prisma page stopped before the query

**Commit:** 8aa86117a. **Status:** fixed

### IN-03: the `llms` files opened with the 404 page

**Commit:** 28db527b6
**Applied fix:** `demote: ["404"]`, and `[llms-txt]` refuses a file that begins with it (two planted cases).
**Status:** fixed

### IN-04: the share-card route depended on the working directory

**Commit:** ce0931ff2
**Status:** fixed; a build started from the repository root was not proven, because it fails earlier, in
`/llms-full.txt`, on a native binding that does not resolve from the root.

### IN-08: gate 14 (`check-package-install.mjs`) named the wrong cause

**Commit:** 6cadc67f9. **Status:** fixed

### IN-09: `[unpublished-install]` missed command forms

**Commit:** 697d182c1. Five planted cases added. **Status:** fixed

### IN-10: a stray `end` marker was ignored

**Commit:** 5d0ba0e14. It is now `[unopened-region] line N`, with a test. **Status:** fixed

### IN-13: the CLI page's first command does not run for a project copy

**Commit:** d3ad90706
**Applied fix:** the page says to run a project's copy with `pnpm exec qadi --help`. The review's `npx qadi --help` was
not used: without the package installed, `npx` would fetch an unrelated npm package named `qadi`.
**Status:** fixed

### IN-14: no 320px check on a package page

**Commit:** dd08dbd41. **Status:** fixed

### Also fixed (not in the review)

f64cf1db8: the OPA guide's `rego` fences made a clean build warn (no grammar), which the build gate refuses; a warm
content cache had hidden it. They are now `text`.

## Skipped Issues

### IN-05: the sidebar alignment rule finds its group by position

**Reason:** the review says none is needed now.

### IN-06: the lockfile moved some tools to `@types/node` 22.20.2

**Reason:** decided by the coordinator: every manifest asks for `@types/node` ^22. No install was run.

### IN-07: one more earlier test changed

**Verdict:** accept. `exact: true` is stricter. The lede's order now follows the cards, which are what the page renders;
which packages are unreleased still comes from the facts, and the card table is checked both ways against the manifests.

## Left for the owner

- Nothing. Corrected after the second review (IN-18): the Prisma README's unguarded tenant `eq` of CR-03 was guarded in
  be32ad275, and a6e88ae91 changed `packages/cli/vitest.config.ts`, so two commits did change files under `packages/`.

## Verification

Run in the main checkout of the website worktree, HEAD 6595f8c4c. Steps are those of the root `check` script.

| Step | Command | Result |
| ---- | ------- | ------ |
| 1 | `pnpm exec tsc -b tsconfig.json` | exit 0 |
| 2 | `pnpm exec tsc -p tsconfig.test.json` | exit 0 |
| 3 | `pnpm exec oxlint` | exit 0 |
| 4 | `node scripts/check-house-style.mjs` | exit 0 |
| 11 | `node scripts/check-dod-table.mjs` | exit 0 |
| 29 | `node scripts/check-website-doc-examples.mjs` | exit 0 |
| 30 | `node scripts/check-website-build.mjs` (clean caches, `VITEST_MAX_WORKERS=6`) | exit 0: `astro check` 0 errors, vitest 395 passed, e2e on all engines 900 passed, 30 skipped, 0 build warnings |
| 35 | `node scripts/check-website-links.mjs` | exit 0 |
| 36 | `node scripts/check-website-claims.mjs` | exit 0 |

Next.js example: typecheck and build exit 0, vitest 74 passed (11 files), e2e 50 passed with a throwaway port-3299
config, deleted afterwards. No other example was touched.

A Stryker run that this fixer did not start was active for part of the work. Commit a6e88ae91
(`packages/cli/vitest.config.ts`), made between these fixes, is not the fixer's either.

---

_Fixed: 2026-12-23_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
