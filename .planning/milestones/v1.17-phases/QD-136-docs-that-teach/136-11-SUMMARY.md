---
phase: QD-136-docs-that-teach
plan: 11
subsystem: website
status: complete
tags: [design-records, spec-id-in-prose, markdown-content, step-36, upgrading]
requires: [136-10]
provides:
  - "apps/website/src/data/design-records.js: `recordsOf`, `githubSlug`, `readDecisions` (titles and links read from `spec/` at build)"
  - "docs schema `records` (^(ADR|INV|BEH)-QD-\\d{3}$) and the `MarkdownContent.astro` override rendering the Design records list"
  - "`[spec-id-in-prose]` in step 36 (`node scripts/check-website-claims.mjs`), 15 planted cases first"
  - "21 docs pages name their records in frontmatter; no docs sentence cites a spec id"
affects: [136-12, 136-13, 136-14, 136-15]
key-files:
  created:
    - apps/website/src/data/design-records.js
    - apps/website/test/design-records.test.ts
    - apps/website/src/components/MarkdownContent.astro
  modified:
    - apps/website/src/content.config.ts
    - apps/website/astro.config.mjs
    - apps/website/src/styles/starlight.css
    - apps/website/e2e/docs.spec.ts
    - scripts/lib/website-claims.mjs
    - scripts/check-website-claims.mjs
    - apps/website/src/content/docs/docs/reference/upgrading.mdx
    - "19 concept and package pages (below)"
decisions:
  - "The override renders Starlight's own `MarkdownContent` as the wrapper with the section in its slot: that component imports the markdown stylesheet, so replacing it with a bare div lost the code-block overflow rules at 320"
  - "The underline sits on the title span, not the link: a decoration on the link runs under the id too and a child cannot remove it"
  - "A parenthetical citation whose sentence already stated the reason is dropped; a sentence that only pointed to a record becomes `The decision is that <the record's title as a clause>.` on Upgrading"
metrics:
  tasks: 3
  commits: 3
  plan_head_before: 6d538e538
  plan_head_after: 45c6f3b7ac8fab15240764d543660bf1e2864d9d
actuals:
  tokens: 90000
  tasks: 3
  commits: 3
commits: 3
plan_head_before: 6d538e538
plan_head_after: 45c6f3b7ac8fab15240764d543660bf1e2864d9d
completed: 2026-12-19
---

# Phase 136 Plan 11: Design records and `[spec-id-in-prose]` Summary

Spec ids left the docs prose for a "Design records" list derived from `spec/`, and step 36 now fails a docs sentence that cites one.

## The slug checks (Task 1)

`githubSlug` is unit-tested on four real headings (input, anchor):

| Heading | Anchor |
|---------|--------|
| `INV-QD-003: Codec/type identity` | `inv-qd-003-codectype-identity` |
| ``INV-QD-004: Field visibility is a lattice with `undefined` at the top`` | `inv-qd-004-field-visibility-is-a-lattice-with-undefined-at-the-top` |
| `INV-QD-006: Failure is not denial` | `inv-qd-006-failure-is-not-denial` |
| `INV-QD-034: An endpoint's authorization is declared, not inferred` | `inv-qd-034-an-endpoints-authorization-is-declared-not-inferred` |

`recordsOf` is tested for sort order (ADR, INV, BEH, then number), the title of each kind, the decision file link, the invariant and behaviour anchors, `unknown record`, `duplicate record`, a decision entry with no title, and that every id Services & Resolvers and Decision Lifecycle named resolves (10 cases).

## The planting proof

`records: ["ADR-QD-999"]` on a scratch edit of `services-resolvers.md` failed `pnpm --filter @qadi/website build` with `[design-records] docs/concepts/services-resolvers: unknown record "ADR-QD-999"`. The file was restored before the commit.

## Upgrading (Task 2)

75 id tokens in prose (outside the fences and frontmatter) were rewritten; 66 distinct records are in its frontmatter, sorted by the list. 44 `The decision is that ...` sentences state each record's decision in words, and the 2026-10-06 and 2026-10-08 amendment sentences name what they amended. Ids inside fences were left. The e2e (3 cases, chromium) checks the order, 44px rows, GitHub hrefs, the rail not listing the section and a 320 wrap with no sideways scroll.

## `[spec-id-in-prose]` (Task 3)

First run on the 36-occurrence build, by page:

| Page | Ids |
|------|-----|
| concepts/decision-lifecycle | 6 |
| packages/devtools-ui | 5 |
| concepts/hydration-reactivity, concepts/evaluation | 3 each |
| packages/react/hydration, concepts/security-labels, concepts/field-visibility, concepts/enforcement | 2 each |
| http, audit/index, witness-guard, signatures, rule-tables, roles, predicates, policy-adt, obligations, explanation-simplification, custom-predicates | 1 each |

19 pages, 36 findings (the plan expected 19 pages). Final line: `website-claims: [spec-id-in-prose] 53 docs page(s) name no spec id in their prose`, after `self-check passed (15 cases)`.

Records per page: Services & Resolvers 3, Upgrading 66, decision-lifecycle 5, devtools-ui 5, hydration-reactivity 3, enforcement 2, evaluation 2, security-labels 2, field-visibility 2, react/hydration 2, and one each on the other nine. 21 pages carry `records:`.

## Verification

- `pnpm exec vitest run --root apps/website --maxWorkers=6`: 24 files, 381 tests pass.
- `pnpm --filter @qadi/website build` exit 0; step 29 (`node scripts/check-website-doc-examples.mjs`), step 35 (`node scripts/check-website-links.mjs`) and step 36 (`node scripts/check-website-claims.mjs`) green.
- `e2e/docs.spec.ts`, project `chromium`: 36 passed. `node scripts/check-house-style.mjs` clean. Gate 11 (`node scripts/check-dod-table.mjs`): 36 steps match.

## Commits

- `7cc09115b` feat(136-11): a docs page lists its design records from the spec
- `29a759137` docs(136-11): Upgrading states its reasons in words; its records are listed
- `45c6f3b7a` feat(136-11): no docs sentence cites a spec id; each page lists its records

## Deviations from Plan

**1. [Rule 1 - Bug] The first `MarkdownContent.astro` dropped Starlight's markdown stylesheet.** Task 1 rendered its own `<div class="sl-markdown-content">` and imported the default component without using it; the default is what imports `markdown.css`, so at 320 code blocks no longer scrolled inside themselves and three existing e2e cases failed (page width 458 to 769 px). The component now renders `<Default>` with the section in its slot. The fix went into the Task 2 commit, which is why Task 1's commit alone is not green on those e2e cases.

**2. [Plan wording] Upgrading's id count.** The plan said 75 ids; they are 75 tokens, 66 distinct, and all 66 are in `records`.

## Notes for the next plans

- A new docs page that wants to point at a spec record writes it in `records` and states the reason in words; `[spec-id-in-prose]` reads built `/docs/` pages only, with `<pre>` and the records section removed, so an id in inline code in a sentence fails.
- A scratch `astro preview` I started for a width measurement outlived its parent script; it was killed (port 4338) and nothing of mine is left listening.

## Known Stubs

None.
