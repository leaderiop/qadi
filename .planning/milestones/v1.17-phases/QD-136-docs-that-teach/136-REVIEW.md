---
phase: QD-136-docs-that-teach
reviewed: 2026-12-22T21:16:24Z
depth: standard
iteration: 1
files_reviewed: 118
files_reviewed_list:
  - .gitignore
  - CONTRIBUTING.md
  - apps/website/PRODUCT.md
  - apps/website/astro.config.mjs
  - apps/website/e2e/docs.spec.ts
  - apps/website/e2e/index-pages.spec.ts
  - apps/website/package.json
  - apps/website/playwright.config.ts
  - apps/website/src/components/Excerpt.astro
  - apps/website/src/components/MarkdownContent.astro
  - apps/website/src/components/PackageInstall.astro
  - apps/website/src/components/ReleaseStatus.astro
  - apps/website/src/content.config.ts
  - apps/website/src/content/docs/docs/concepts/actions-history.md
  - apps/website/src/content/docs/docs/concepts/custom-predicates.md
  - apps/website/src/content/docs/docs/concepts/decision-lifecycle.md
  - apps/website/src/content/docs/docs/concepts/enforcement.md
  - apps/website/src/content/docs/docs/concepts/evaluation.md
  - apps/website/src/content/docs/docs/concepts/explanation-simplification.md
  - apps/website/src/content/docs/docs/concepts/field-visibility.md
  - apps/website/src/content/docs/docs/concepts/hydration-reactivity.md
  - apps/website/src/content/docs/docs/concepts/matchers.md
  - apps/website/src/content/docs/docs/concepts/obligations.md
  - apps/website/src/content/docs/docs/concepts/policy-adt.md
  - apps/website/src/content/docs/docs/concepts/predicates.md
  - apps/website/src/content/docs/docs/concepts/roles.md
  - apps/website/src/content/docs/docs/concepts/rule-tables.md
  - apps/website/src/content/docs/docs/concepts/security-labels.md
  - apps/website/src/content/docs/docs/concepts/services-resolvers.md
  - apps/website/src/content/docs/docs/concepts/signatures.md
  - apps/website/src/content/docs/docs/concepts/subject-sets.md
  - apps/website/src/content/docs/docs/concepts/tokens-permissions.md
  - apps/website/src/content/docs/docs/concepts/witness-guard.md
  - apps/website/src/content/docs/docs/guides/error-handling.md
  - apps/website/src/content/docs/docs/guides/faq.md
  - apps/website/src/content/docs/docs/guides/migrating-from-casl.md
  - apps/website/src/content/docs/docs/guides/migrating-from-hand-rolled-checks.md
  - apps/website/src/content/docs/docs/guides/migrating-from-opa.md
  - apps/website/src/content/docs/docs/guides/multi-tenancy.md
  - apps/website/src/content/docs/docs/guides/performance.md
  - apps/website/src/content/docs/docs/guides/persisting-policies.md
  - apps/website/src/content/docs/docs/guides/testing.md
  - apps/website/src/content/docs/docs/index.mdx
  - apps/website/src/content/docs/docs/packages/audit/capabilities.md
  - apps/website/src/content/docs/docs/packages/audit/index.mdx
  - apps/website/src/content/docs/docs/packages/audit/signatures.md
  - apps/website/src/content/docs/docs/packages/cli.mdx
  - apps/website/src/content/docs/docs/packages/core/advanced.md
  - apps/website/src/content/docs/docs/packages/core/index.mdx
  - apps/website/src/content/docs/docs/packages/core/services.md
  - apps/website/src/content/docs/docs/packages/devtools-ui.mdx
  - apps/website/src/content/docs/docs/packages/devtools.mdx
  - apps/website/src/content/docs/docs/packages/effect-ui.mdx
  - apps/website/src/content/docs/docs/packages/http.mdx
  - apps/website/src/content/docs/docs/packages/predicate-prisma.mdx
  - apps/website/src/content/docs/docs/packages/predicate-sql.mdx
  - apps/website/src/content/docs/docs/packages/promise.mdx
  - apps/website/src/content/docs/docs/packages/react/hooks.md
  - apps/website/src/content/docs/docs/packages/react/hydration.md
  - apps/website/src/content/docs/docs/packages/react/index.mdx
  - apps/website/src/content/docs/docs/packages/testing.mdx
  - apps/website/src/content/docs/docs/reference/api.md
  - apps/website/src/content/docs/docs/reference/glossary.md
  - apps/website/src/content/docs/docs/reference/models.md
  - apps/website/src/content/docs/docs/reference/upgrading.mdx
  - apps/website/src/content/docs/docs/walkthrough.mdx
  - apps/website/src/data/design-records.js
  - apps/website/src/data/install-block.js
  - apps/website/src/data/landing-content.js
  - apps/website/src/data/llms-details.js
  - apps/website/src/data/og-card.js
  - apps/website/src/pages/compare.astro
  - apps/website/src/pages/og/[...route].ts
  - apps/website/src/route-middleware.ts
  - apps/website/src/styles/pages.css
  - apps/website/src/styles/starlight.css
  - apps/website/test/code-regions.test.ts
  - apps/website/test/design-records.test.ts
  - apps/website/test/install-block.test.ts
  - apps/website/test/llms-details.test.ts
  - apps/website/test/og-card.test.ts
  - apps/website/test/playwright-config.test.ts
  - examples/http-advanced/api.ts
  - examples/http-advanced/client.ts
  - examples/nextjs-newsroom/app/newsroom/page.tsx
  - examples/nextjs-newsroom/src/client/Guards.tsx
  - examples/nextjs-newsroom/src/client/Newsroom.tsx
  - examples/nextjs-newsroom/src/domain/permissions.ts
  - examples/nextjs-newsroom/src/domain/policies.ts
  - examples/nextjs-newsroom/src/domain/resource.ts
  - examples/nextjs-newsroom/src/domain/roles.ts
  - examples/nextjs-newsroom/src/domain/subjects.ts
  - examples/nextjs-newsroom/src/server/api.ts
  - examples/nextjs-newsroom/src/server/decide.ts
  - examples/nextjs-newsroom/src/server/layer.ts
  - examples/nextjs-newsroom/src/server/ports.ts
  - examples/nextjs-newsroom/src/server/session.ts
  - scripts/check-package-install.mjs
  - scripts/check-website-claims.mjs
  - scripts/check-website-doc-examples.mjs
  - scripts/check-website-links.mjs
  - scripts/lib/code-regions.mjs
  - scripts/lib/excerpt-regions.mjs
  - scripts/lib/extract-code-fences.mjs
  - scripts/lib/glossary-first-use.mjs
  - scripts/lib/landing-samples.mjs
  - scripts/lib/llms-txt.mjs
  - scripts/lib/pack-sandbox.mjs
  - scripts/lib/package-page-opening.mjs
  - scripts/lib/quickstart-run.mjs
  - scripts/lib/uncompiled-program.mjs
  - scripts/lib/website-claims.mjs
  - scripts/lib/website-facts.mjs
  - scripts/lib/website-head.mjs
  - scripts/lib/website-links.mjs
  - spec/README.md
  - spec/process/definitions-of-done.md
  - tsconfig.test.json
findings:
  critical: 4
  warning: 9
  info: 14
  total: 27
  necessity: 0
status: issues_found
---

# Phase 136: Code Review Report

**Reviewed:** 2026-12-22T21:16:24Z
**Depth:** standard
**Files Reviewed:** 118 (`git diff 5e5efc8fb..HEAD`, planning files and the lockfile left out)
**Status:** issues_found

## Summary

The gate code is sound: no rule was found that passes while checking nothing. Gate 14 (`node scripts/check-package-install.mjs`) lost no check in the move to `scripts/lib/pack-sandbox.mjs`: its `fail(` call count is 119 before and after, and the only two removed calls (missing root dependency, failed pack) now come back as `problems` from the library. All 386 website unit tests pass, and step 36 (`node scripts/check-website-claims.mjs`) passes on the existing build.

The problems are in what the pages teach. Four examples or claims about security are wrong, and one of them fails open: the rule-table page's "locked document" policy allows the owner of a locked document. The gates cannot see these, because they compile the examples and do not run them. Two of the four (CR-01, CR-02) are older than the phase, but the phase edited both pages, and in CR-02 made the wrong fence a compiled example.

"Ran" below means the page's own policy was evaluated with the built `@qadi/core`.

The statements about CASL and OPA were sampled against the cited pages and agree, except that the cited OPA version (1.23.3) was not confirmed. The necessity category was assessed, with no finding.

## Critical Issues

### CR-01: The rule-table example allows the locked document it says it refuses

**File:** `apps/website/src/content/docs/docs/concepts/rule-tables.md:85` (also `:33`, the comment at `:90`, and `apps/website/src/content/docs/docs/reference/upgrading.mdx:1059`)
**Issue:** The example is `denyWhen(hasAttribute("locked", eq(literal(true))))`, and the comment under it says "A locked document refuses even its owner". `hasAttribute` reads the subject, not the document. Ran with an owner and the resource `{ id: "d", locked: true }`: the page's policy answers `Allow`, and with `hasResourceAttribute` it answers `Deny`. A reader who copies this gets a deny row that never applies, so it fails open. `upgrading.mdx:1059` repeats it: it describes the same `hasAttribute` row as reading "a resource with no `locked` attribute".
**Fix:**
```typescript
denyWhen(hasResourceAttribute("locked", eq(literal(true)))),
```
Change the import, the sentence at `:33` and `upgrading.mdx:1059` too, and the diagram's "Subject: owner, locked" to "Subject: owner. Document: locked".

### CR-02: The matchers page teaches resource ownership with a check on the subject

**File:** `apps/website/src/content/docs/docs/concepts/matchers.md:19-20` and `:146`
**Issue:** The comment says "the resource's owner attribute equals this subject's own id", but the code is `hasAttribute("owner", eq(subjectId()))`, which never reads the resource. Ran:
- the real owner of `{ owner: "u1" }` gets `Deny`;
- a subject whose own attributes hold `owner: "u1"` gets `Allow` on someone else's document.

`canEdit` at `:146` has the same mistake.
**Fix:**
```typescript
const ownsResource = hasResourceAttribute("owner", eq(subjectId()));
```
Do the same at `:146`, and update both imports.

### CR-03: The multi-tenancy guide says an unstamped row is always refused; with nulls it is allowed

**File:** `apps/website/src/content/docs/docs/guides/multi-tenancy.md:23-24`
**Issue:** The guide says "an absent value on either side of an `eq` denies. A row that was never stamped with a tenant is therefore refused rather than shown to everyone." In a database, a row that was never stamped holds `NULL`, and a user without a tenant usually loads as `tenantId: null`. `eq` guards only `undefined` and compares `null` as an ordinary value (`packages/core/src/Matcher.ts`, on `eq` and `neq`). Ran:
- `tenantId: null` with `tenant_id: null` answers `Allow`;
- the row filter for that subject compiles to `"tenant_id" IS NULL`, so it lists every unstamped row;
- two empty strings also answer `Allow`.

**Fix:** State the rule for `null`, and guard the policy in both examples:
```typescript
const sameTenant = allOf([
  hasAttribute("tenantId", exists()),
  hasResourceAttribute("tenant_id", eq(subject("tenantId"))),
]);
```
`exists()` refuses `null`. Say that an empty string still counts as a tenant, so it has to be rejected where the subject is built.

### CR-04: The walkthrough says anonymous visitors are denied everything; its guarded route gives them restricted fields

**File:** `apps/website/src/content/docs/docs/walkthrough.mdx:41-42` and `:59-64`, `examples/nextjs-newsroom/src/server/api.ts:102-116`, `apps/website/src/content/docs/docs/packages/http.mdx:199-201`
**Issue:**
- The page says an unknown visitor "is nobody, and nobody holds nothing, so everything is denied". The policy shown just above, `canReadArticle`, admits anyone when the article is published. Ran with the example's own subject and articles: anonymous on the published article answers `Allow`.
- The route shown as the guarded endpoint uses that policy and returns `json(article)` whole. The loaded article includes `sourceContact` and `legalNotes`, the fields `articles.ts` says "must not leave the building". Under `viewArticle`, the policy that hides those fields, the same visitor gets `Deny`. The page's "Field projection" section then says a restricted field "is absent from what is sent".
- `http.mdx` makes the same general claim: `anonymous` "denies under any real policy".

The two answers were run. The leak was read from the route's code and not requested over HTTP.
**Fix:** Guard the route with `viewArticle` and return only the visible fields, for example by deciding on the loaded article and answering `json(project(decision, article))`. Decide whether anonymous visitors may read published articles, and make both policies agree. Correct the prose in both pages: "nobody holds no role or permission, so only a policy that admits everyone admits them". The comments at `subjects.ts:105` and `api.ts:50` make the same false claim.

## Warnings

### WR-01: The install command leaves out `@qadi/core`, which the first example imports

**File:** `apps/website/src/data/install-block.js:91-94`
**Issue:** The command names the package and its required peers. `@qadi/core` is a regular dependency of every other library package, never a peer, so no command names it. The first example on the http, promise, react, predicate-sql and predicate-prisma pages imports from `@qadi/core`, and under pnpm that import does not resolve. The pages before the phase had it right (`pnpm add @qadi/promise @qadi/core effect`). Only the quickstart says to install it. `test/install-block.test.ts` hides the gap: its `@qadi/react` fixture has `@qadi/core` as a peer, which no real package has. The `dev` command also drops the required `effect` peer of `@qadi/testing`.
**Fix:** Have `readFacts` report whether a package depends on `@qadi/core`, and add it:
```js
const core = fact.dependsOnCore ? ["@qadi/core"] : [];
const args = kind === "bin" ? [pkg] : [pkg, ...core, ...peerArgs];
```
Use the real manifest shape in the fixture, and drop the quickstart's second install block.

### WR-02: Code is close to unreadable for a visitor whose system theme is light

**File:** `apps/website/astro.config.mjs:80-93`
**Issue:** The docs are dark only, but Starlight's script still sets `data-theme="light"` from the system setting. Expressive Code then uses its light syntax colours on the dark frame. Computed contrast against the frame: quote marks `#111111` 1.02:1, plain code `#403F53` 1.81:1, strings and commands about 3.1:1, where 4.5:1 is needed. Every docs code block is affected. This is older than the phase, which added many more code blocks. Read from the built CSS; not opened in a browser.
**Fix:** Ship one theme, so there is nothing to switch to:
```js
expressiveCode: {
  themes: ["starlight-dark"],
  useStarlightDarkModeSwitch: false,
  styleOverrides: { /* unchanged */ },
},
```
Add an e2e case with `colorScheme: "light"` that measures a string token.

### WR-03: The React page contradicts its own peer table

**File:** `apps/website/src/content/docs/docs/packages/react/index.mdx:38-53`
**Issue:** The page says the package "depends on nothing beyond `effect` and `react`" and that `@effect/atom-react` "was considered and rejected". Its manifest requires `@effect/atom-react` and `scheduler` as peers, and the new install block above shows both. "A single `useSyncExternalStore` call" is wrong too: hooks now read through `useAtomValue`, and `useSyncExternalStore` is used in three files.
**Fix:** Replace the paragraph with: "It is a binding over `effect/reactivity`. Hooks read atoms through `@effect/atom-react`, which is a peer together with `scheduler`." Then check the `Atom.family` description below it against `QuestionBook.ts`.

### WR-04: The error-handling guide says `filter` fails with a denial

**File:** `apps/website/src/content/docs/docs/guides/error-handling.md:15-16`
**Issue:** The guide lists `filter` among the calls that put a refusal in the error channel as an `EnforcementError`. `filter` drops the refused items and never fails with `AccessDenied` (`packages/core/src/Qadi.ts:386-394`; ran, every item refused succeeds with `[]`). A reader who catches `AccessDenied` around `filter` has a handler that never runs.
**Fix:** Remove `filter` from the list and add: "`filter` drops what the policy refuses and fails only when a check could not be made or an obligation was not met."

### WR-05: The short-circuit example has no resolver to skip

**File:** `apps/website/src/content/docs/docs/guides/performance.md:14-21`
**Issue:** The guide says the policy "never reaches the resolver for an administrator". `hasResourceAttribute("owner", eq(subjectId()))` reads the resource in hand and never uses a resolver, for anyone. The example cannot show the saving, and it teaches that resource attributes come from a store.
**Fix:** Use a branch that asks a store:
```typescript
export const canEdit = anyOf([hasRole("admin"), hasRelationship("editor-of")]);
```

### WR-06: An unknown article id is not denied to an editor

**File:** `apps/website/src/content/docs/docs/walkthrough.mdx:60-61`
**Issue:** The page says "An unknown article id denies through the policy", so a caller cannot probe for ids. `canReadArticle` also admits the `Editor` role, whatever the resource. Ran: an editor asking for an unknown id gets `Allow`, so the route answers 200 with `{ "id": "nope" }`. An editor may read every article, so nothing leaks, but the statement is false and the answer is wrong for a missing record.
**Fix:** Say it holds for callers the policy decides by article, and have the handler answer 404 after an `Allow` on a missing article.

### WR-07: The HTTP page gives two answers for a request with no credential

**File:** `apps/website/src/content/docs/docs/packages/http.mdx:240-242`
**Issue:** This paragraph says extraction fails outright on "no credential". Lines 197-200 of the same page say a request with no credential succeeds as `anonymous`, and the code agrees with those lines (`packages/http/src/SubjectExtractor.ts:95`). A reader who trusts line 240 expects an unauthenticated request to stop there. It reaches the policy instead. Older than the phase.
**Fix:** "Subject extraction failing outright (a credential store that did not answer, or a credential the extractor rejects)…"

### WR-08: The CASL guide maps `$lte` to `lt` and does not say dates must be numbers

**File:** `apps/website/src/content/docs/docs/guides/migrating-from-casl.md:24` and `:96`
**Issue:** Qadi has `gte` and `lt` only, so `$lte: x` moved to `lt(x)` drops the boundary value. The example compares `createdAt` with a number, but Prisma returns `createdAt` as a `Date`. Ran: a `Date` or an ISO string on the resource answers `Deny`, silently. Both mistakes deny too much rather than too little.
**Fix:** Say there is no `lte` (for whole numbers use `lt(x + 1)`), and add: "`gte` and `lt` compare numbers only, so put `createdAt.getTime()` on the resource."

### WR-09: The glossary rule skips first uses through exceptions fitted to single sentences

**File:** `scripts/lib/glossary-first-use.mjs:24-77`
**Issue:** Several patterns exclude words by what stands beside them, not by meaning: `decision` skips "The decision" and "not a decision", `predicate` skips "or predicate", `layer` skips "is a layer", `trace` skips "evaluation, trace", and `projection` matches only "field projection" or "projection that keeps". A new page that opens with "The decision…" passes unlinked. With those exclusions removed, the current build has 13 unlinked first uses that the rule reports as clean (decision 4, projection 4, predicate 2, layer 2, trace 1). D-33 asked for a rule with no allow-list.
**Fix:** Remove the exclusions that are not about a different sense (keep ones such as "loopback port"), and link the 13 uses. If some must stay, list them by page and reason, so an exception does not apply to every future page.

## Info

### IN-01: The quickstart has two elements with the same id

**File:** `apps/website/src/components/PackageInstall.astro:17-18`
**Issue:** Both quickstart tabs render the `@qadi/core` block, so `id="install-qadi-core"` appears twice in `dist/docs/index.html`. Both captions read the same, so the group's name is still right, but the HTML is invalid. The fix for WR-01 removes it on this page.
**Fix:** Drop the second block with WR-01, or take an optional id suffix.

### IN-02: The predicate-prisma page never shows the result in use

**File:** `apps/website/src/content/docs/docs/packages/predicate-prisma.mdx:26-29`
**Issue:** The removed `findMany({ where })` line was wrong, because `where` was an Effect. The page now has only a comment, so the last step is missing.
**Fix:** Add `const rows = await prisma.post.findMany({ where: await Effect.runPromise(where.pipe(Effect.provide(currentSubjectLayer(subject)))) })`.

### IN-03: `llms-full.txt` and `llms-small.txt` begin with the 404 page

**File:** `apps/website/astro.config.mjs:76`
**Issue:** The first page in both files is "Page not found. Nothing is published at this address."
**Fix:** Pass `demote: ["404"]` to put it last. The plugin's `exclude` covers `llms-small.txt` only. Have `[llms-txt]` refuse a file that starts with it.

### IN-04: The share-card route depends on the working directory

**File:** `apps/website/src/pages/og/[...route].ts:25` and `:46-50`
**Issue:** The cache and font paths start with `./node_modules`, so they resolve only when the build runs in `apps/website`. The gate does run it there. Older than the phase (`17514ada9`).
**Fix:** Join both to the workspace root, as `astro.config.mjs` does with `workspaceRoot(process.cwd())`.

### IN-05: The sidebar alignment rule finds its group by position

**File:** `apps/website/src/styles/starlight.css:124`
**Issue:** `li:first-child` styles whichever group is first. The comment says so, and `e2e/header.spec.ts` measures the result.
**Fix:** None needed now. If the group order changes, check this rule.

### IN-06: The lockfile moved some tools to `@types/node` 22.20.2

**File:** `pnpm-lock.yaml`
**Issue:** `vitest`, `vite`, `prisma`, `@prisma/client` and `mysql2` variants moved from 25.9.5 to 22.20.2. These are development tools, so nothing published changes, and `deferred-items.md` records it.
**Fix:** Restore them only if the churn matters in the merge.

### IN-07: One more earlier test changed besides the approved ones

**File:** `apps/website/e2e/index-pages.spec.ts:35`, `:48` and `:63`
**Issue:** Commit `9e7b1d72c` added `exact: true` to two heading lookups, which is stricter, and now takes the expected order of unreleased packages from the page's cards instead of the facts. The set of names is still checked, but the order comes from the same data the page renders. The og tests changed only as approved. No other earlier expectation was weakened.
**Fix:** Accept it, or compare the names as a sorted set.

### IN-08: Gate 14 can report the wrong cause

**File:** `scripts/check-package-install.mjs:610-613`
**Issue:** When nothing was packed, it always prints "pnpm build FAILED", including when the sandbox was refused, no package was found, or every pack failed. The real reason is printed above it.
**Fix:** Print "no package could be packed; see the problem(s) above".

### IN-09: `[unpublished-install]` misses some command forms

**File:** `scripts/lib/website-claims.mjs:716`
**Issue:** The pattern does not match `pnpm -D add`, `npm exec`, `pnpm exec` or `deno add`, and a command split over lines with `\` is read one line at a time. No page uses these today.
**Fix:** Allow flags before the verb, and add the missing verbs and one planted case each.

### IN-10: A stray `end` marker is ignored

**File:** `scripts/lib/code-regions.mjs:30`
**Issue:** An `end` with no open region is skipped, so a region whose opening marker was mistyped can look like it was never declared. The behaviour is unchanged by the phase.
**Fix:** Throw, as the function already does for a nested or unclosed region.

### IN-11: Two inexact statements about what a denial carries

**File:** `apps/website/src/content/docs/docs/guides/error-handling.md:66-67` and `:110-111`
**Issue:** A trace holds tags, labels, reasons, visible fields and obligations. It does not hold "the attribute values it read" (`TraceSchema` in `packages/core/src/Decision.ts`; ran, the value is absent). The advice to keep it out of a response is still right. The last paragraph says a denial's body has `subjectId`, `policyTag` and `reason`, but an `UndischargedObligation` body has only `_tag`.
**Fix:** Say "every node and the reason for each refusal", and name `AccessDenied` instead of "a denial".

### IN-12: `anyOf` does not always stop at the first allow

**File:** `apps/website/src/content/docs/docs/guides/performance.md:12`
**Issue:** With `fieldStrategy` set to `Union` or `Intersection`, every branch is evaluated (`packages/core/src/ShortCircuit.ts:57`).
**Fix:** Add "unless its `fieldStrategy` merges fields".

### IN-13: The CLI page's first command will not run as written

**File:** `apps/website/src/content/docs/docs/packages/cli.mdx:18-22`
**Issue:** The block will offer a development install, and a development dependency's `qadi` is not on the shell's path. The install command is hidden until the CLI is released.
**Fix:** Show `npx qadi --help`.

### IN-14: No narrow-width test covers a package page's peer table

**File:** `apps/website/e2e/docs.spec.ts:73`
**Issue:** The 320 px sideways-scroll checks cover the quickstart, the walkthrough, a guide and Upgrading. No package page is checked, although the React page has the widest peer table and the longest install command.
**Fix:** Add `/docs/packages/react/` to the 320 px check.

## Items the executors reported

| Item | Verdict | Severity |
| ---- | ------- | -------- |
| Quoted strings near-black under a light system theme | Confirmed, and wider: all code text is under 4.5:1 | Warning (WR-02) |
| predicate-prisma dropped the `findMany` line | Confirmed; the removed line was wrong | Info (IN-02) |
| `@qadi/promise` does not mention `@qadi/core` | Confirmed, and wider: http, react and both predicate pages too | Warning (WR-01) |
| Share-card fonts relative to the working directory | Confirmed; older than the phase | Info (IN-04) |
| `llms-full.txt` begins with the 404 text | Confirmed; `llms-small.txt` too | Info (IN-03) |
| Sidebar rule targets the first group by position | Confirmed; documented and tested | Info (IN-05) |
| Lockfile moved peers to `@types/node` 22.20.2 | Confirmed; development tools only | Info (IN-06) |

## Not reviewed

- No build, browser test, Stryker run or full gate 14 run. Browser behaviour is judged from the existing `dist/` and the source.
- `136-UI-SPEC.md` was searched, not read in full, and the plan summaries were not checked one by one.
- `upgrading.mdx` was compared with the old page by script (headings, sentences, code lines): nothing of substance was lost. Its older migration steps were not re-tested.
- CASL and OPA statements were sampled, not checked one by one.

---

_Reviewed: 2026-12-22T21:16:24Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
