---
phase: QD-136-docs-that-teach
plan: 07
subsystem: website
status: complete
tags: [sidebar, guides, error-handling, testing, persisting-policies, multi-tenancy, performance, http-status-pin]
requires: [136-06]
provides:
  - "the sidebar lists Getting Started, Concepts (20 explicit slugs, D-18's order), Guides, Packages and Reference, with no `autogenerate`"
  - "`docs/guides/` with error-handling, testing, persisting-policies, multi-tenancy and performance, each with compiled fences only"
  - "a compiled literal-type pin of `HTTP_STATUS_BY_CLASS` (403, 502, 500) on the error-handling guide and under `@qadi/http`'s status table"
  - "docs e2e for the sidebar order, a guide's pagination and a guide's code frames at 320px"
affects: [136-08, 136-09, 136-10, 136-13]
key-files:
  created:
    - apps/website/src/content/docs/docs/guides/error-handling.md
    - apps/website/src/content/docs/docs/guides/testing.md
    - apps/website/src/content/docs/docs/guides/persisting-policies.md
    - apps/website/src/content/docs/docs/guides/multi-tenancy.md
    - apps/website/src/content/docs/docs/guides/performance.md
  modified:
    - apps/website/astro.config.mjs
    - apps/website/src/content/docs/docs/packages/http.mdx
    - apps/website/e2e/docs.spec.ts
decisions:
  - "No D-18 swap was needed: no concept page's prose needed a later page first"
  - "Guides are `.md`; the Guides group lists only the pages that exist, so plan 08 adds the last four slugs"
  - "WIRE_VERSION is the sink record wire's version, not the policy JSON's (policies carry none), so the persisting guide says so and pins `WIRE_VERSION`/`WIRE_VERSIONS` with a compiled fence"
metrics:
  tasks: 3
  commits: 3
  plan_head_before: 530fc5a75
  plan_head_after: 670d87f31fb8f7689ad1ac11aac4b2ed0dc43ee8
actuals:
  tokens: 40000
  tasks: 3
  commits: 3
commits: 3
plan_head_before: 530fc5a75
plan_head_after: 670d87f31fb8f7689ad1ac11aac4b2ed0dc43ee8
completed: 2026-12-19
---

# Phase 136 Plan 07: The sidebar as the reading path and the first five guides Summary

The docs sidebar is now the teaching order (Concepts by explicit slug, a Guides group added) and five guides answer error handling, testing, storing policies, tenancy and performance, with every Qadi block compiled and the HTTP statuses pinned to `HTTP_STATUS_BY_CLASS`.

## Sidebar

| | Before | After |
|-|--------|-------|
| Groups | Getting Started, Concepts, Packages, Reference | Getting Started (open), Concepts (collapsed), Guides (collapsed), Packages (collapsed), Reference (open) |
| Concepts | `autogenerate: { directory: "docs/concepts" }` (alphabetical by file) | 20 `{ slug }` entries in D-18's order, labelled by page title |
| Guides | none | Error handling, Testing, Persisting policies, Multi-tenancy, Performance and caching |

`grep -c autogenerate apps/website/astro.config.mjs` 1 to 0; `grep -c 'docs/concepts/'` 0 to 20; `grep -c 'docs/guides/'` 5. No D-18 swap.

## The status pin (T-136-19)

`error-handling.md` and `http.mdx` each hold a compiled fence assigning `HTTP_STATUS_BY_CLASS.denied`, `.outage` and `.wiringMistake` to `403`, `502` and `500`. Probe: with `denied: 403` changed to `denied: 401` in the guide's fence, step 29 (`node scripts/check-website-doc-examples.mjs`) exited 1 with `error-handling_md_3.ts(3,14): error TS2322: Type '403' is not assignable to type '401'.` The file was restored before the commit.

## Guides

| Guide | Sections |
|-------|----------|
| Error handling | A denial is not a failure; Which kind of failure it is (class table, `classifyEnforcementError`, `errorCode`); What a response may carry (`toAccessDeniedPublic`); With the Promise facade; Over HTTP (status table and pin). States an outage is never a deny |
| Testing | One layer, and every default denies; Ids that reproduce; Time that reproduces (`TestClock`, `clock: "deterministic"`); Reading the spans an evaluation emitted (`collectingTracer`); Proving the work that was done |
| Persisting policies | Write and read JSON; What a bad value is refused as (`PolicyNotJson`, `PolicyDecodeTooDeep`, `SchemaError`); Name policies in a catalog (`definePolicies`); Stored decision records are versioned (`WIRE_VERSION`) |
| Multi-tenancy | The tenant is an attribute; One policy, also as a row filter (`toPredicate` and `compileSql`); The cache never shares an answer between tenants; Hierarchies are wiring you write |
| Performance and caching | Short-circuiting; Cache around the work; Batch a list (`decideEach`, `filter`, `filterStream`); Bound the stores (`…Retrying`, `…Bounded`, `…TimingOut`); Push the check into the query. No number; names `pnpm bench` |

Names were checked against `packages/core/src` and `spec/overview.md` before use; `@qadi/testing` exports `collectingTracer` (a function), so the guide uses that name for the plan's `CollectingTracer`.

## Verification

- Step 29: 186 blocks before the plan, 208 after, all compile (new fences compiled on the first run, no fix needed).
- Step 35 (`node scripts/check-website-links.mjs`) exit 0 and step 36 (`node scripts/check-website-claims.mjs`) exit 0 after each task; the website build is green (`pnpm --filter @qadi/website build`).
- Docs e2e, `chromium` project: 21 passed (3 new: sidebar groups, open state and Concepts and Guides order read from the built sidebar; a guide's `rel=next` link; a guide's code frames scroll inside themselves and `scrollWidth` equals `innerWidth` at 320). No server left on 4329.
- `grep -cE '^```ts\s*$'` on the testing and persisting guides: 0 each. The performance guide's number grep prints nothing; it names `pnpm bench` once. The multi-tenancy guide says tenant hierarchies are wiring the reader writes.

## Commits

- `0e5455942` feat(136-07): the sidebar is the reading path; the error-handling guide pins the HTTP statuses
- `d7a267807` docs(136-07): the testing and persisting-policies guides
- `670d87f31` docs(136-07): the multi-tenancy and performance guides; the reading path in a browser

## Deviations from Plan

**1. [Plan wording] `WIRE_VERSION` is described as the sink record wire's version.** D-20 lists it under persisting policies; it versions stored decision records (`encodeSinkRecord`/`decodeSinkRecord`), and a policy's JSON carries no version. The guide says so and pins both constants with a compiled fence.

**2. [Plan wording] The e2e asserts the Guides links "so far" as the first five** (`slice(0, 5)`), so plan 08 appending four does not break it; it also asserts the collapsed state of each group.

## Notes for the next plans

- Plan 08 adds `migrating-from-hand-rolled-checks`, `migrating-from-casl`, `migrating-from-opa` and `faq` after `performance` in the Guides group (labels in UI-SPEC S3). The e2e's `GUIDE_ORDER` holds only the first five on purpose.
- `docs/guides/multi-tenancy.md` links `/docs/guides/performance/` and `performance.md` links `/docs/guides/multi-tenancy/` and `/docs/guides/testing/`.
- LEARN-04 stays pending in REQUIREMENTS.md: it also lists the migration guides and the FAQ, which plan 08 writes; LEARN-03 is marked complete.
- Plan 09 still renames the Upgrading label ("Upgrading to 0.11").
- The Playwright suite starts its own `astro preview` on 4329 and stops it.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. T-136-18: the error-handling guide states an outage is a failure and shows `catchTag` on `AccessDenied` only; T-136-19: pinned and probed above.

## Self-Check: PASSED

The five guide files, `astro.config.mjs`, `http.mdx` and `docs.spec.ts` exist; commits 0e5455942, d7a267807 and 670d87f31 are on `website`.
