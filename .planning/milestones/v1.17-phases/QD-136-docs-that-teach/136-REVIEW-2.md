---
phase: QD-136-docs-that-teach
reviewed: 2026-12-23T07:59:21Z
depth: standard
iteration: 2
diff_range: f400f8df3..5164b2be1
files_reviewed: 42
files_reviewed_list:
  - README.md
  - apps/website/astro.config.mjs
  - apps/website/e2e/docs.spec.ts
  - apps/website/src/content/docs/docs/concepts/actions-history.md
  - apps/website/src/content/docs/docs/concepts/matchers.md
  - apps/website/src/content/docs/docs/concepts/rule-tables.md
  - apps/website/src/content/docs/docs/guides/error-handling.md
  - apps/website/src/content/docs/docs/guides/migrating-from-casl.md
  - apps/website/src/content/docs/docs/guides/migrating-from-opa.md
  - apps/website/src/content/docs/docs/guides/multi-tenancy.md
  - apps/website/src/content/docs/docs/guides/performance.md
  - apps/website/src/content/docs/docs/index.mdx
  - apps/website/src/content/docs/docs/packages/cli.mdx
  - apps/website/src/content/docs/docs/packages/core/index.mdx
  - apps/website/src/content/docs/docs/packages/effect-ui.mdx
  - apps/website/src/content/docs/docs/packages/http.mdx
  - apps/website/src/content/docs/docs/packages/predicate-prisma.mdx
  - apps/website/src/content/docs/docs/packages/react/hydration.md
  - apps/website/src/content/docs/docs/packages/react/index.mdx
  - apps/website/src/content/docs/docs/reference/models.md
  - apps/website/src/content/docs/docs/reference/upgrading.mdx
  - apps/website/src/content/docs/docs/walkthrough.mdx
  - apps/website/src/data/install-block.js
  - apps/website/src/pages/og/[...route].ts
  - apps/website/test/code-regions.test.ts
  - apps/website/test/docs-policies.test.ts
  - apps/website/test/install-block.test.ts
  - examples/nextjs-newsroom/src/domain/policies.ts
  - examples/nextjs-newsroom/src/domain/subjects.ts
  - examples/nextjs-newsroom/src/server/api.ts
  - examples/nextjs-newsroom/src/server/session.ts
  - examples/nextjs-newsroom/test/article-route.test.ts
  - packages/cli/vitest.config.ts
  - packages/predicate-prisma/README.md
  - scripts/check-package-install.mjs
  - scripts/lib/code-regions.mjs
  - scripts/lib/glossary-first-use.mjs
  - scripts/lib/llms-txt.mjs
  - scripts/lib/website-claims.mjs
  - scripts/lib/website-facts.mjs
  - spec/behaviors/16-predicates.md
  - spec/behaviors/31-predicate-compilation.md
findings:
  critical: 2
  warning: 2
  info: 4
  total: 8
  necessity: 0
original_findings:
  resolved: 23
  accepted_without_change: 3
  unresolved: 1
status: issues_found
---

# Phase 136: Code Review Report, second pass

**Reviewed:** 2026-12-23T07:59:21Z
**Depth:** standard
**Files Reviewed:** 42 changed files, plus the code they reach
**Status:** issues_found

## Summary

Of the 27 original findings, 23 are resolved, 3 were accepted without a change, and 1 is not resolved: CR-04.

The article route itself is right now. The same two fields still leave the Next.js newsroom by another door. The guarded route decides on the whole article, every decision is recorded with that resource, and the decision log is served with no redaction. The legal reviewer may read that log but may not read sources. Signed in as her, with no other user active, `/__decisions` returned `sourceContact` and `legalNotes` for all four articles, three of which had just been refused to her with a 403. The Effect UI newsroom has the same hole. Both holes are older than phase 136; the fix pass did not create them.

No fix weakened a gate, and no test expectation from before phase 136 (base `5e5efc8fb`) was changed by a fix. The test files the fixes touched were all new in this phase.

"Ran" means executed during this review. The scripts and their output are in `.scratch/v117-kit/136/rereview/`. The necessity category was assessed, with no finding.

## Verdict on each original finding

| Finding | Verdict | Evidence |
| ------- | ------- | -------- |
| CR-01 locked document | Resolved | Ran on built `@qadi/core`: owner of a locked document gets Deny, unlocked or no `locked` gets Allow. The diagram's three outcomes also hold. |
| CR-02 ownership on the subject | Resolved | Ran: the real owner gets Allow, a subject claiming `owner` gets Deny, a suspended owner gets Deny. |
| CR-03 null tenant | Resolved on the pages named | Ran: null or missing on either side gets Deny, the filter for such a subject is `FALSE`, `""` matches `""` as the page now says. An unguarded copy is left elsewhere: WR-11. |
| CR-04 restricted fields | **Not resolved** | The route and the prose are fixed. The fields still leave through the decision stream: CR-05. |
| WR-01 install command | Resolved | Built pages: every released library names `@qadi/core`; `@qadi/testing` gets a runtime line and a dev line. |
| WR-02 light theme | Resolved | In the built CSS, the light colours apply only under a theme name that Starlight never sets. Contrast was not re-measured. |
| WR-03 React page | Resolved | Matches the manifest and `useGate.ts`. |
| WR-04 `filter` | Resolved | Matches `Qadi.ts`. |
| WR-05 short-circuit example | Resolved | `hasRelationship` asks the resolver. |
| WR-06 unknown article id | Resolved | Ran: 404 for an editor, 403 for anyone the policy refuses. |
| WR-07 no credential | Resolved | Matches `SubjectExtractor.ts`. |
| WR-08 CASL `$lte` and dates | Resolved | Ran: `lt(x + 1)` keeps the boundary for whole numbers. |
| WR-09 glossary exclusions | Resolved | The exclusions about a neighbouring sentence are gone, and step 35 (`node scripts/check-website-links.mjs`) passes. |
| IN-01 duplicate id | Resolved | The second block is gone. |
| IN-02 Prisma result in use | Resolved | The example compiles, and its result type is accepted where a generated `WhereInput` is expected (checked with a stand-in type). |
| IN-03 404 first in `llms` files | Resolved | Both files open with "Quickstart"; the 404 is last. |
| IN-04 share-card paths | Resolved | By reading. A build from the repository root was not run. |
| IN-05 sidebar rule | Accepted, no change | The first review asked for none. |
| IN-06 lockfile | Accepted, no change | Coordinator's decision. |
| IN-07 earlier test | Accepted, no change | Names and order are still checked. |
| IN-08 gate 14 message | Resolved | `node scripts/check-package-install.mjs`: text only; it still exits 1. |
| IN-09 command forms | Resolved for the forms listed | Three more forms are missed: IN-17. |
| IN-10 stray `end` | Resolved | Reported, with a test. |
| IN-11 what a denial carries | Resolved on the page named | One sentence is left on the HTTP page: IN-15. |
| IN-12 `anyOf` and field merging | Resolved | Text corrected. |
| IN-13 CLI first command | Resolved | `pnpm exec qadi --help`. Avoiding `npx qadi` is right. |
| IN-14 narrow width | Resolved | The case exists; the browser test was not run here. |

## Paths by which the restricted fields could leave the Next.js newsroom

| Path | Result |
| ---- | ------ |
| `GET /articles/:id` | Clean. Ran for all six visitors and all articles: only Omar and Hakim, who hold `source:read`, get the fields. |
| `GET /api/edge/decide` | Clean. It decides on six attributes and its answer has no resource. |
| Page props and hydration payloads | Clean. 13 pages rendered for every visitor; only `/newsroom` carries the fields, and only for Omar and Hakim. The home page could not be serialised and was read instead: it uses no article. |
| Browser files of the production build | Clean. The existing `.next/static` holds no article text. |
| Browser files of `next dev` | **Leaks**, to anyone who can reach the dev server: WR-10. |
| `/__decisions`, development and production | **Leaks** to Leila: CR-05. |
| `/__diagnostics`, `/__permissions` | Clean. |
| `/__remedies`, `/__why-not` | Refused to everyone but Hakim, who may see the fields. |

## Critical Issues

### CR-05: The decision stream gives the legal reviewer the fields the article route withholds (CR-04, still open)

**Classification:** BLOCKER
**File:** `examples/nextjs-newsroom/src/server/layer.ts:54`, `examples/nextjs-newsroom/src/server/api.ts:125`
**Issue:** The route's loader returns the whole `Article`, and the decision is recorded with that resource. `devtoolsServer` is built with `redact: NO_REDACTION`, so `/__decisions` serves each record whole. `LegalReviewer` holds `devtools:read` and not `source:read`, and `roles.ts:51-52` says she may not see a source. Ran as Leila alone:
- `GET /articles/night-shift`, `the-tender` and `the-briefing` answer 403;
- `GET /__decisions` then returns `sourceContact`, `legalNotes` and the body of all four articles, those three included.

A refused request is enough, so she can read any article's source by asking for it once. In a mixed run, production mode, where this route is allowed, leaked the same way. The route also breaks the example's own rule in `resource.ts`: "decide against attributes, never against content". `article-route.test.ts` checks only the route's response, so it passes.
**Fix:** Send readers of the log only what the policies read:
```ts
redact: redaction({
  resource: ResourceRedaction.Paths({
    paths: ["id", "status", "authorId", "embargoUntil", "embargoLifted", "classification"],
  }),
}),
```
Update the same snippet in the example's `README.md:32`. Add a test that requests a refused article as `leila` and finds neither restricted field in `/__decisions`.

### CR-06: The Effect UI newsroom leaks draft bodies the same way

**Classification:** BLOCKER
**File:** `examples/effect-ui-newsroom/src/server/app.ts:116`, `examples/effect-ui-newsroom/src/server/api.ts:35`
**Issue:** `loadArticle` returns `{ ...article }`, body included, and the log is served with `NO_REDACTION`. The auditor, Hana, holds `devtools:read` and nothing else. Ran as Hana: `GET /api/articles/:id` on Nadia's draft answers 403, and the backlog then contains that draft's body, with the `CANARY` text in it. `articles.ts:7-8` says the canary "has to be absent from every projection and decision". Not in the phase's files; found by looking for the same mistake.
**Fix:** Redact with `Paths({ paths: ["id", "authorId", "desk", "status"] })`, the fields `attributesOf` already names. Update `README.md:103` there, and extend `Canary.test.ts` to the backlog as the auditor.

## Warnings

### WR-10: `next dev` sends every article's source to the browser, and only tree-shaking keeps it out of production

**File:** `examples/nextjs-newsroom/src/domain/policies.ts:36`
**Issue:** `policies.ts` is imported by client components, and it imports `PUBLIC_FIELDS` from `articles.ts`, the module that holds the article data. The development build's browser files (`.next/dev/static/chunks/`) contain the source contacts. The production build drops them, but nothing checks that it does. Older than the phase.
**Fix:** Move `ALL_FIELDS`, `RESTRICTED_FIELDS` and `PUBLIC_FIELDS` to a module with no data, and put `import "server-only"` at the top of `articles.ts`. Any later client import then fails the build.

### WR-11: An unguarded null comparison is still taught in two places

**File:** `spec/models/02-abac.md:159`, `assets/predicate-pushdown.svg:66-67`
**Issue:** `be32ad275` says it fixed "the remaining tenant examples". The attribute-based model page still uses `hasResourceAttribute("site", eq(subject("site")))` with no guard. Ran: a case worker with `site: null` and a case with `site: null` answers Allow. The picture in the root README still shows the unguarded tenant policy above the corrected code. `docs-policies.test.ts` covers the README and three guide examples but not the Prisma README or the spec pages, so a regression there would pass.
**Fix:** Add `hasAttribute("site", exists())` first in `canWorkCase`, show the guard in the picture, and add `packages/predicate-prisma/README.md` to the test's table.

## Info

### IN-15: The HTTP page still says every denial's body has three fields

**File:** `apps/website/src/content/docs/docs/packages/http.mdx:248-249`
**Issue:** It says a denial's body has `subjectId`, `policyTag` and `reason`. An `UndischargedObligation` body has only `_tag`. This is the sentence IN-11 corrected in the error guide.
**Fix:** Say "for an `AccessDenied`".

### IN-16: The testing page says every policy denies `nobody`

**File:** `apps/website/src/content/docs/docs/packages/testing.mdx:55`
**Issue:** "holds nothing; every policy denies" is the claim CR-04 corrected in three other places. A policy that admits everyone admits `nobody`.
**Fix:** "holds no role, permission or attribute".

### IN-17: `[unpublished-install]` still misses three command forms

**File:** `scripts/lib/website-claims.mjs:717-718`
**Issue:** Ran: `pnpm --filter web add`, `npm x` and `bun x` are not matched, because a flag's value after a space is not allowed for and `x` is not in the verb list. No page uses them.
**Fix:** Allow one optional word after each flag, add `x`, and plant one case each.

### IN-18: Two statements are out of date

**File:** `examples/nextjs-newsroom/src/domain/subjects.ts:79`, `.planning/phases/QD-136-docs-that-teach/136-REVIEW-FIX.md`
**Issue:** The user picker says Hakim is "the only one `/__decisions` will talk to"; Leila is admitted too, which is how CR-05 is reached. The fix report still leaves the Prisma README to the owner and says nothing under `packages/` changed; `be32ad275` and `a6e88ae91` changed both.
**Fix:** Correct the note with CR-05, and the report when it is next edited.

## Did a fix break anything?

- **Behaviour:** `viewArticle` now also lets an anonymous visitor see a published article's public fields on `/newsroom`. That is intended, and no restricted field comes with it.
- **`exists()` guard:** a resolver that knows the tenant does not reopen the hole. Ran with the subject's `tenantId` null and missing: both Deny.
- **`packages/cli/vitest.config.ts` (`a6e88ae91`):** it names the same setup file by absolute path. The project still builds the page before its tests.
- **Gates:** each changed rule reports the same or more than before, and new planted cases were added.
- **Run here, all passing:** steps 4 (`node scripts/check-house-style.mjs`), 11 (`node scripts/check-dod-table.mjs`), 29 (`node scripts/check-website-doc-examples.mjs`), 35 (`node scripts/check-website-links.mjs`) and 36 (`node scripts/check-website-claims.mjs`), and `node scripts/check-doc-examples.mjs`; 395 website tests; 28 tests in five Next.js example files.

## Not reviewed

- No build, browser test, mutation run or gate 14 run. Built output was read as it stood: the website's `dist` from 08:33 and the Next.js example's `.next` from 08:32.
- The CLI's own tests were not run, because their setup builds the page.
- CASL and OPA statements were not checked again against their sources.
- The plain-page and `http-advanced` examples were searched for the same policy mistakes, not run.

---

_Reviewed: 2026-12-23T07:59:21Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
