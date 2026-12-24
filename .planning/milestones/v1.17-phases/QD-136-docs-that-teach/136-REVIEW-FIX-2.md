---
phase: QD-136-docs-that-teach
fixed_at: 2026-12-23T09:30:00Z
review_path: .planning/phases/QD-136-docs-that-teach/136-REVIEW-2.md
iteration: 2
findings_in_scope: 8
fixed: 8
skipped: 0
status: all_fixed
---

# Phase QD-136: Code Review Fix Report, second round

No test expectation from before phase 136 was changed. Verification ran in the main checkout of the website worktree.

## Fixed Issues

### CR-05: the decision stream gave the legal reviewer the fields the article route withholds

**Commit:** 554969c32
**Applied fix:** the route's loader returns `policyResource` (the attributes the policies read), or `{ id }` for an
unknown id. The handler loads the article after the Allow and `project`s it by the decision's visible fields.
`NO_REDACTION` is kept.
**Before:** as `leila`, `/__decisions` held every article's `sourceContact`, `legalNotes` and body, in development and
production. **After:** none of them. `test/article-route.test.ts` checks both modes and was seen failing first.

### CR-06: the Effect UI newsroom leaked draft bodies the same way

**Commit:** 7fa55aae2
**Applied fix:** both guarded routes and the page's content query decide against `attributesOf`. `readFields` decides
once and projects the article; a denial is still `AccessDenied`. The page render leaked too, which the review did not
name, as did the publish route's guard.
**Before:** the auditor's decision stream held the canary, in both modes. **After:** it does not. `test/Canary.test.ts`
checks both modes and was seen failing first.

### The same pattern in `examples/http-advanced`

**Commit:** c17cf1856
The document routes recorded `body`. No one gained access by it, since the stream's readers hold `document:read`. The
loader now returns `minClearance` only. Typechecked, not run. `examples/plain-page` passes ids only.

### WR-10: `next dev` sent every source contact to the browser

**Commit:** d96bd755f
**Applied fix:** the field lists are in `src/domain/fields.ts`; `articles.ts` imports `server-only`, which Next
resolves without a new dependency. A planted import from a client component failed `next build`, and was removed.

### WR-11: an unguarded null comparison was still taught in two places

**Commit:** f502e27b7
**Applied fix:** `exists()` in model 02 and in the README's picture. `docs-policies.test.ts` also runs BEH 16, BEH 31,
model 02 and the Prisma README (the model 02 case was seen failing). CCR-QD-633 covers the two spec changes of
be32ad275 and this one, with revision bumps.

### IN-15, IN-16, IN-17, IN-18

**Commits:** 0ce402c7c, 817ea4a25, 5450448e1 (three planted cases, seen failing), a4462d577 and d15cf889d.

## For the owner

`enforceProjectedLoaded` and `enforceLoaded` decide against the whole loaded value, so the decision record holds its
content unless a `Redaction` erases it. The library's own projected read therefore does what both newsrooms did.
Several docs pages and `README.md` teach these two functions; none of that was changed here.

## Verification

Step numbers are the definition of done's. Step 29 (`node scripts/check-website-doc-examples.mjs`) and the website
build were left to the coordinator.

| Check | Result |
| ----- | ------ |
| Next.js: typecheck, build, vitest, e2e (throwaway port-3299 config, deleted) | exit 0; 76 vitest, 50 e2e |
| Effect UI: `pnpm --filter @qadi/example-effect-ui check` | exit 0; 102 vitest, 79 e2e |
| Step 2 (`tsc -p tsconfig.test.json`), `oxlint` | exit 0 |
| Step 4 (`node scripts/check-house-style.mjs`) | exit 0 |
| `node scripts/check-doc-examples.mjs` | exit 0 |
| Step 11 (`node scripts/check-dod-table.mjs`) | exit 0 |
| `pnpm spec:verify:strict` | 21 pass, 0 fail |
| Website `docs-policies.test.ts` | 11 passed |

---

_Fixer: Claude (gsd-code-fixer)_
_Iteration: 2_
