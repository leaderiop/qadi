---
phase: QD-136-docs-that-teach
reviewed: 2026-12-23T08:42:19Z
depth: standard
iteration: 3
diff_range: 1f5298105..a50412a6f
files_reviewed: 38
files_reviewed_list:
  - apps/website/astro.config.mjs
  - apps/website/e2e/docs.spec.ts
  - apps/website/src/components/SiteNav.astro
  - apps/website/src/content/docs/docs/concepts/enforcement.md
  - apps/website/src/content/docs/docs/concepts/explanation-simplification.md
  - apps/website/src/content/docs/docs/concepts/hydration-reactivity.md
  - apps/website/src/content/docs/docs/concepts/predicates.md
  - apps/website/src/content/docs/docs/concepts/rule-tables.md
  - apps/website/src/content/docs/docs/concepts/security-labels.md
  - apps/website/src/content/docs/docs/concepts/signatures.md
  - apps/website/src/content/docs/docs/guides/migrating-from-opa.md
  - apps/website/src/content/docs/docs/packages/http.mdx
  - apps/website/src/content/docs/docs/packages/testing.mdx
  - apps/website/src/content/docs/docs/reference/upgrading.mdx
  - apps/website/src/content/docs/docs/walkthrough.mdx
  - apps/website/src/data/scroll-frames.js
  - apps/website/src/middleware.ts
  - apps/website/src/styles/starlight.css
  - apps/website/test/docs-policies.test.ts
  - assets/predicate-pushdown.svg
  - examples/effect-ui-newsroom/README.md
  - examples/effect-ui-newsroom/src/server/api.ts
  - examples/effect-ui-newsroom/src/server/content.ts
  - examples/effect-ui-newsroom/test/Canary.test.ts
  - examples/http-advanced/server.ts
  - examples/nextjs-newsroom/README.md
  - examples/nextjs-newsroom/src/domain/articles.ts
  - examples/nextjs-newsroom/src/domain/fields.ts
  - examples/nextjs-newsroom/src/domain/policies.ts
  - examples/nextjs-newsroom/src/domain/resource.ts
  - examples/nextjs-newsroom/src/domain/subjects.ts
  - examples/nextjs-newsroom/src/server/api.ts
  - examples/nextjs-newsroom/test/article-route.test.ts
  - scripts/lib/website-claims.mjs
  - spec/README.md
  - spec/behaviors/16-predicates.md
  - spec/behaviors/31-predicate-compilation.md
  - spec/models/02-abac.md
findings:
  critical: 0
  warning: 2
  info: 3
  total: 5
  necessity: 0
status: issues_found
---

# Phase 136: Code Review Report, third pass

**Reviewed:** 2026-12-23T08:42:19Z
**Depth:** standard
**Files Reviewed:** 38 changed files, plus the code they reach
**Status:** issues_found

## Summary

CR-05 and CR-06 are closed. No article body, source contact or legal note reached a decision record, a hydration
payload or a devtools route in any run, for refused and allowed requests, in development and production mode.

The CR-05 fix introduced one new defect. The Next.js route now decides on the first load of an article and releases a
second load, so an article that changes in between is released under the old attributes (WR-12). The example's articles
never change, so it cannot happen there, but the walkthrough and the enforcement page both teach this shape. A second,
older defect in `http-advanced` puts bearer tokens in the decision log (WR-13).

The scroll boxes, focus rings and diagram wrappers are correct. The enforcement paragraph is true. No gate was weakened
and no test expectation from before phase 136 was changed.

"Ran" means executed during this review. Scripts and logs are in `.scratch/v117-kit/136/rereview3/`. Necessity was
assessed, with no finding.

## Verdict on the second round's findings

| Finding | Verdict | Evidence |
| ------- | ------- | -------- |
| CR-05 Next.js decision log | Closed | Ran, see below |
| CR-06 Effect UI decision log | Closed | Ran, see below |
| `http-advanced` document routes | Closed | Ran: the stream holds `minClearance` and no body |
| WR-10 sources in the browser | Closed | By reading: `articles.ts` is `server-only`; client files import only its type, or `fields.ts` |
| WR-11 unguarded null comparison | Closed | Ran `docs-policies.test.ts`: 11 pass, the four added pages included |
| IN-15 to IN-18 | Closed | By reading; the wider install pattern accepts everything the old one did |
| UI findings 1 to 10, 12, 13 | Closed | Read in the built pages and CSS. Browser measurements are the fixer's, not repeated |
| UI finding 11 | Accepted, no change | The page length is the contract's choice |

## Where each example asks a decision

| Place | Resource decided on | Result |
| ----- | ------------------- | ------ |
| Next.js `GET /articles/:id` | the attributes, or `{ id }` | Clean, 6 visitors by 5 ids. Only Omar and Hakim get the restricted fields |
| Next.js pages through `decideAll` | the attributes | Clean. Bodies appear only for articles the visitor may read |
| Next.js `publish` action | the attributes | Clean |
| Next.js `/api/edge/decide`, and the record it forwards | the attributes | Clean, answer and forwarded text |
| Next.js devtools routes | none | Clean for Leila and Hakim, both modes |
| Effect UI article and publish routes, page content | `attributesOf` | Clean, 5 visitors by 16 articles |
| Effect UI `/__decide` | what the client sent | The server adds nothing to it |
| Effect UI devtools routes | none | Clean for the editor and the auditor, both modes |
| `http-advanced` document routes | `minClearance` | Clean |

`/__remedies`, `/__why-not` and `/__who-can` were not asked a valid question. The records they work from are the ones
searched above.

## A change between the two decisions in the Next.js route

| Change | Result (ran, except the first row, which was read) |
| ------ | ------------ |
| The caller's role is revoked | No difference: the subject is read once per request, so both decisions see the same roles |
| The author relation is revoked, cache as wired | The second decision is a cache hit, so it repeats the first answer |
| The author relation is revoked, no cache | Nothing is released, but the answer is 200 with `{}`, not 403 |
| **The article changes** | **Released.** An article pulled back to draft, with new text, went to an anonymous visitor with 200. The next request got 403 |

The Effect UI newsroom does not have this problem: `readFields` decides on the attributes of the very article it projects.

## Warnings

### WR-12: The article route decides on one load of the article and releases another

**Classification:** WARNING
**File:** `examples/nextjs-newsroom/src/server/api.ts:134-139`, `apps/website/src/content/docs/docs/concepts/enforcement.md:87-91`
**Issue:** The handler loads the article again and projects it with a decision taken on the attributes from the first
load. Before 554969c32 one record was loaded, decided and released, which is what INV-QD-108 asks of the library's own
calls. The rewrite also stopped turning a second denial into a 403. The example's array is constant, so nothing leaks
there today. A reader who copies this over a database gets the race, and the enforcement page now recommends it: "decide
on the record's attributes alone and load its content after the allow".
**Fix:** decide on the article that is released, as `readFields` does:
```ts
const decision = yield* decide(viewArticle, { resource: yield* asResource(article) });
if (!isAllowed(decision)) return HttpServerResponse.empty({ status: 403 });
return json(project(decision, article));
```
Import `isAllowed`. In `enforcement.md`, say to decide on the attributes of the same record you hand over. Add a test
that changes the article between the two loads and expects 403.

### WR-13: `http-advanced` writes an unrecognised bearer token into the decision log

**Classification:** WARNING
**File:** `examples/http-advanced/server.ts:132`
**Issue:** An unknown token becomes the subject id `unknown:${token}`. The subject id is in every record, in the denial
log line and in the 403 body. Ran: after one request with the token `stale-prod-token-123`, Bob, who holds only
`document:read`, read that token from `/devtools/__decisions`. A token that is expired, or meant for another
environment, is still a credential. The file's own header says such a caller resolves to `anonymous`. Older than the
phase (be76b5bd3).
**Fix:** `Effect.succeed(subjects[token] ?? makeSubject({ id: "anonymous" }))`.

## Info

- **IN-19** `examples/nextjs-newsroom/app/newsroom/page.tsx:75`, `app/edge/action/page.tsx:39`: every visitor receives the titles of articles they are refused; this looks intended, but nothing says so.
- **IN-20** `apps/website/src/data/scroll-frames.js:25`: two boxes share one name on `/docs/` ("Table: Peer dependencies") and on `/docs/packages/devtools-ui/` ("Table: Options").
- **IN-21** `examples/nextjs-newsroom/src/server/layer.ts:68`: the decision cache lives as long as the process, so a revoked relation stays allowed until evicted (ran). The performance guide explains this; the walkthrough shows the code without saying it.

## Scroll boxes, focus rings and diagrams

Read from the `dist` built at 09:34, one minute before the last commit, which changed two prose passages only.

- **Coverage:** 81 boxes hold all 58 tables and 23 diagrams. None is nested, and no page has a duplicate id.
- **Role and name:** each has `role="group"`, which is not a landmark, and a name from its caption or heading. Each diagram keeps `role="img"` and its own label.
- **Tab stops:** each box is one tab stop, whether or not it overflows. The fix report states this limit.
- **No JavaScript:** the boxes, names, tab stops and edge cue are static HTML and CSS.
- **Focus ring:** one rule covers prose links, scrolling code and the boxes. Contrast was not measured again.

## The enforcement paragraph

True. Ran `enforceLoaded`, `enforceProjectedLoaded`, `filter`, `filterProjected`, `filterStream` and
`filterStreamProjected`, each with an allow and a deny: every record held the whole loaded value, including the field the
caller never received. A `redaction(…)` naming paths removed it. `guard` records its resource the same way; the
paragraph does not mention it. The advice in its last sentence needs the correction in WR-12.

## Did a fix break or weaken anything?

- **Tests:** the changes to `Canary.test.ts` and `docs.spec.ts` only add. The other two changed test files are new in this phase.
- **Ran, all passing:** `docs-policies.test.ts` (11), `article-route.test.ts` (11), `Canary.test.ts` (5), and steps 4 (`node scripts/check-house-style.mjs`), 11 (`node scripts/check-dod-table.mjs`), 29 (`node scripts/check-website-doc-examples.mjs`), 35 (`node scripts/check-website-links.mjs`) and 36 (`node scripts/check-website-claims.mjs`). Step 35, which the UI fix report left failing, now passes.

## Not checked

- No build, browser test, mutation run, install or gate 14 (`node scripts/check-package-install.mjs`) run.
- Browser rendering: contrast, the look of the edge cue, Firefox, WebKit and screen readers.
- That a client import of `articles.ts` fails `next build`; that is the fixer's claim.
- The Next.js home page's props could not be serialised. It asks nothing about an article.

---

_Reviewed: 2026-12-23T08:42:19Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

## Outcome

WR-12 and WR-13 are fixed in the two commits after this review. WR-12 has a test that changes the article between the two loads and
expects 403; it answered 200 before the fix. IN-19 to IN-21 are recorded and left as they are.
