---
phase: QD-119-example-app
plan: 04
subsystem: examples
tags: [effect-ui, newsroom, desk, decisions, batching, legal-hold, vitest]

requires:
  - phase: QD-119-example-app
    provides: "plans 01 to 03: the member, the catalog, the per-request page handler, the article page, sessions and the page frame"
provides:
  - "the desk at /: a 200-row table, one decisions entry per row read with decisionAt, an Edit link only for Allowed"
  - "a legal-hold rule in editArticle that reads the article id, so the 200 rows are 200 distinct questions"
  - "the proof: the seeded desk is re-checked after the window in exactly two /__decide requests of 100 rows, all editArticle"
  - "row states: placeholder with aria-busy, Check failed, count line, empty state, 32px edit slot"
affects: [QD-119-05, QD-119-06, QD-119-07, QD-119-08, QD-119-09]

status: complete
requirements-completed: []
# EXAPP-03 is not marked here: later plans of this phase still declare it.
commits: 5
plan_head_before: dc7b2e3e686639c8680872a4bb08fc99ac4ad388
plan_head_after: c5bed290aa08a02ea2f0dc9f50a99462f53a8ee1

actuals:
  tokens: 14000
  tasks: 2
  commits: 5

tech-stack:
  added: []
  patterns:
    - "an authorization rule that reads the resource id makes each row of a list its own question to the batcher"
    - "the desk takes listing metadata as props (ListingRow) and imports no article body"
    - "the harness waits for the client to be quiet (calls answered, nothing changing for two pauses), never a fixed pause"

key-files:
  created:
    - examples/effect-ui-newsroom/src/domain/listing.ts
    - examples/effect-ui-newsroom/src/ui/Desk.ts
    - examples/effect-ui-newsroom/test/Desk.test.ts
  modified:
    - examples/effect-ui-newsroom/src/domain/policies.ts
    - examples/effect-ui-newsroom/src/domain/articles.ts
    - examples/effect-ui-newsroom/src/ui/App.ts
    - examples/effect-ui-newsroom/src/ui/styles.ts
    - examples/effect-ui-newsroom/test/Catalog.test.ts
    - examples/effect-ui-newsroom/test/support/Harness.ts

key-decisions:
  - "Owner decision D-16a: editArticle gains a legal hold on four ids (a-013, a-076, a-131, a-188) that reads the resource id. The binding keys a decisions entry on the resource as projectFor cuts it, and without the id 200 articles were 15 questions."
  - "attributesOf carries the article id, so the article page's Show details row and the desk ask editArticle the same question and a held article reads No in both."
  - "The desk projects the listing row itself: projectFor cuts it to the keys editArticle reads (id, authorId, desk), so DeskTable passes the row and never names a policy key."

duration: 75min
completed: 2026-12-04
---

# Phase QD-119 Plan 04: the 200-row desk Summary

**The desk at `/` asks `editArticle` for 200 rows in two `/__decide` requests of 100, reads each row with `decisionAt`, and never renders an `Edit` link for anything but `Allowed`, because a real legal-hold rule makes every row its own question.**

## What was built

- `src/ui/Desk.ts`: `DeskPage` (`h1` `The desk`, the lede, the count line) and `DeskTable`. The table takes its rows as props, asks `decisions(catalog.ref("editArticle"), ...)` over each row projected with `projectFor`, and reads each cell with `decisionAt(..., h.reads.qadiSubject)`. `Allowed` is the `Edit` link (`data-testid="row-edit-{id}"`, `aria-label` `Edit {title}`), `Denied` a dash with hidden `Not editable by you`, `Pending` and `Rechecking` `…` with hidden `Checking edit access`, `Failed` `Check failed`. The table is `aria-busy` while any row waits, sits in a focusable `role="region"` wrapper, and zero rows render `No articles on this desk` with its body and no table.
- `src/domain/listing.ts`: the listing metadata (id, title, desk, status, author) the desk renders, cut from the articles with no body.
- `src/domain/policies.ts`: `HELD_ARTICLE_IDS` and the hold in `editArticle` (see deviations).
- `src/ui/styles.ts`: the edit cell is a 32px slot in a 36px row.
- `test/support/Harness.ts` (additive): `DecideCall.resources`, `Frame.testIds` and `Frame.busy`, and a `settle` that waits for the client to go quiet.

## The measured row counts

The previous executor measured the desk asking **15 questions in one POST** (5 authors x 3 desks). With the hold, the test `the desk's 200 rows are re-checked after the window in exactly two /__decide requests for editArticle` asserts, through the real handler:

- `callsBeforeAdoption` is 0 and every `FetchStarted` is outside the window;
- exactly two calls name `editArticle`, with `[100, 100]` rows, every row `editArticle`;
- the 200 resources named on the wire, sorted, equal the 200 article ids, each once (the distinct wire rows are counted, not assumed).

`Catalog.test.ts` also pins that the 200 projections `projectFor` produces are 200 distinct values.

## Tests

`pnpm --filter @qadi/example-effect-ui test`: 7 files, 38 tests, all passing (31 before this plan: 7 new in `Desk.test.ts` and 2 new in `Catalog.test.ts` after the plan began).

- `Desk.test.ts` (7): the two-POST re-check; the per-persona Edit column served and hydrated (editor 65 rows, reporter's own, reader none, held rows excluded); a row being checked (A-for-B: every client frame's first state is `Pending` for all 200 rows, `aria-busy="true"`, no `Edit` on a row the reporter may not edit in any client frame, the waiting count only falls, the last frame `aria-busy="false"`); a seeded re-check shows no waiting frame; `Check failed` on every row when the decisions route answers 500; the count line `0 articles`, `1 article`, `200 articles`; the empty state (mounted on `TestHost`).
- `Catalog.test.ts`: the `editArticle` oracle gains the hold, a held article is denied to nadia, omar, yasmine and anonymous, and the 200 projections are distinct.

Non-vacuity by mutation, each reverted by restoring the file: the `Pending` arm rendering an `Edit` link failed the busy test; `aria-busy` fixed at `"false"` failed the busy test; the `Failed` arm not saying `Check failed` failed that test.

## TDD gate compliance

- The hold has a red-then-green pair: `2db0a03e` (`test(119-04)`, 3 of 8 failing, among them 15 distinct projections out of 200) then `d3642bec` (`feat`).
- Task 1 has `57677f55` (`test`, both cases failing: one POST of 15 rows, and `Edit` on held rows) then `ac01ac93` (`feat`, green).
- Task 2 is tests plus styles for behaviour Task 1's desk already had (the previous executor's work in progress built the row states), so **its RED could not fail**: the tests were green on first run. The three mutations above are the evidence they are not vacuous.

## check:pr

`pnpm check:pr < /dev/null > reports/119-04-check-pr.log` in the foreground, one run, exit 0 (the `EngineAgreement` flake did not occur; no rerun). Last lines:

```
> qadi-monorepo@0.4.0 surface:self-test /Users/mohammadalmechkor/Projects/Perso/qadi
> node scripts/surface-diff.mjs --self-test

surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

## Commits

| Task | Commit | Message |
| ---- | ------ | ------- |
| hold (RED) | 2db0a03e | test(119-04): a held article is denied to its author and its desk's editor, and every row is its own question |
| hold (GREEN) | d3642bec | feat(119-04): editArticle holds four articles by id, so the desk's 200 rows are 200 distinct questions |
| 1 (RED) | 57677f55 | test(119-04): the desk's 200 rows are re-checked in exactly two /__decide requests for editArticle |
| 1 (GREEN) | ac01ac93 | feat(119-04): the 200-row desk, re-checked in two requests |
| 2 | c5bed290 | feat(119-04): the desk's row states, empty state and count line |

Base (plan head before): `dc7b2e3e686639c8680872a4bb08fc99ac4ad388`, the orchestrator's owner-decision docs commit (the first executor's base was `c2ef66d4`; it committed nothing). The tracer's `<verify>` was automated-only and ran green, so the tracer gate logged "verified end-to-end, expanding". Nothing under `packages/` and not `pnpm-lock.yaml` changed.

## Deviations from Plan

### Owner-approved

**1. [Owner decision D-16a] The `editArticle` legal hold**
- **Found during:** the first executor's measurement (15 questions in one POST, not 200 in two).
- **Fix:** `editArticle` is now `allOf([not(hasResourceAttribute("id", inArray(HELD))), anyOf([wroteIt, editor-on-desk])])` with four held ids, none a named fixture and none any plan names. `Catalog.test.ts`'s oracle gains the hold and new rows pin it, as the decision approved.
- **Files modified (outside this plan's `files_modified`):** `src/domain/policies.ts`, `test/Catalog.test.ts`.
- **Commits:** 2db0a03e, d3642bec.

### Auto-fixed Issues

**2. [Rule 3 - Blocking] `attributesOf` had no `id`**
- **Found during:** the hold. A policy reading the id needs the resource to carry it, and the article page's Show details row builds its `editArticle` resource from `attributesOf`, so without the id a held article would read `Yes` there and `—` on the desk.
- **Fix:** `attributesOf` returns `id` too. `readArticle`, `publishArticle` and `publishWithSignOff` read no id, so nothing else changes; all earlier tests pass untouched.
- **Files modified (outside `files_modified`):** `src/domain/articles.ts`. **Commit:** d3642bec.

**3. [Rule 1 - Bug] The harness's fixed 100 ms pause did not outlast a 200-row re-check**
- **Found during:** Task 2. With the pause alone, a desk hydration read `calls=0` although the client had started its fetches (200 rows are slow to turn into requests in a DOM); a first attempt to wait for "every started fetch answered" hung because the log holds 400 `FetchStarted` for 200 asked rows.
- **Fix:** `settle` waits until nothing has changed for two pauses (calls seen, rows answered, calls in flight, log length) and at least one decisions call was answered when any fetch started; capped at 100 pauses. Additive to the harness; the earlier tests pass unchanged.
- **Files modified:** `test/support/Harness.ts`. **Commit:** c5bed290.

### Plan wording

- The plan's Task 2 says the placeholder shows during a re-check. The binding keeps a seeded row's verdict through its startup re-check (no frame of a re-checked desk waits), so the placeholder and `aria-busy="true"` are observed where rows really are asked: A-for-B, where no seed is read. The test says so.
- The wrapper that makes the table scroll is always present (its `overflow-x: auto` only acts when the table is wider than the viewport), not only under 641px.

**Total deviations:** 1 owner-approved, 2 auto-fixed (Rule 3, Rule 1). **Impact:** none on scope; no existing expectation changed beyond the owner-approved `editArticle` oracle.

## Bundle carry-over

`src/ui/App.ts` still imports `articles.ts` (bodies and `CANARY`) through `src/ui/Article.ts` and now `src/domain/listing.ts`, which cuts the metadata from the article list. `Desk.ts` itself imports no body. Plans 05 and 07 close the article-content import for the client bundle; **still open after this plan:** the client bundle can reach `articles.ts` through `Article.ts` and `listing.ts`.

## Known Stubs

None. The toolbar still has no interactive controls (plan 06), which the plan names.

## Threat Flags

None new. T-119-10 is mitigated and asserted (two POSTs of 100; the route's row cap is 100). T-119-11 is mitigated and asserted: every cell reads through `decisionAt` with the subject state last, and the busy test checks no client frame links a row the current subject may not edit.

## Self-Check: PASSED

- Created files exist (`Desk.ts`, `listing.ts`, `Desk.test.ts`); the five commits are ancestors of HEAD; `git rev-list --count dc7b2e3e..HEAD` was 5 at `plan_head_after`.
- The trailer check prints 1 for each commit; no commit deletes a file.
- Acceptance greps: `decisionAt(` 1, `catalog.ref("editArticle")` 1, no raw result read 0, `exactly two /__decide requests for editArticle` 1, `aria-busy` 1, `No articles on this desk` 1, `Check failed` in `Desk.test.ts` 2.
