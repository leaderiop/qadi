---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
plan: 11
subsystem: testing
tags: [gap-closure, red-rows, react, hydration, seed]
status: complete

requires:
  - phase: QD-103
    provides: plan 103-10 (the gap's mutation base and ADR-QD-217 1.3, the literal rule)
provides:
  - the owner-approved flip of the narrowed-reading row, retitled to the literal rule
  - five bare-registry red rows and three provider red rows, each failing on the base at its stated assertion
  - two kept rows that pass on the base
  - the red-window keys `unseen` and `unseenProvider`, and the gap's section of the red evidence

affects: [103-12, 103-13, 103-14, 103-15]

requirements-completed: [SEED-02, SEED-03, AX-06, AX-08]

estimate:
  tokens: 100000
  raw_tokens: 100000
  tasks: 2
  confidence: low
actuals:
  tokens: 9000
  tasks: 2
  commits: 3
plan_head_before: 23e4cda60c89e556e05d3882e558da4d82fa4692
plan_head_after: 80f55df3
commits: 3

tech-stack:
  added: []
  patterns: ["a red row fails at the assertion its title states, with its setup fixed and never its expectation"]

key-files:
  created: []
  modified:
    - packages/react/test/SeededQuestion.test.ts
    - packages/react/test/QadiProvider.seed.test.tsx
    - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-red-window.mjs
    - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-RED-EVIDENCE.md

key-decisions:
  - "The provider rows share one local helper, `changedWhileNoGateIsMounted(between, strict)`, so the three titles differ only by what the subject goes through."

duration: 15min
completed: 2026-11-28
---

# Phase 103 Plan 11: The red rows Summary

**Nine rows fail on the untouched source for the reason the verification found (a seed brought back by a subject change made while nothing reads its question), the one row that pinned the narrowed reading is flipped as the owner decided, and the window counts are exactly 6 and 3.**

## Accomplishments

- `103-red-window.mjs` gains `unseen` and `unseenProvider` (both closed by `103-12`); its existing keys and self-test are untouched
  (zero removed lines; `--self-test` prints `5 cases checked`).
- `SeededQuestion.test.ts`: the describe "a seed's standing is stepped when its question is read, not when its subject changes" is
  retitled "a seed is spent by every subject its registry has held, whether or not its question was read at the time (ADR-QD-217)".
  The commit removes exactly three lines: the describe title, the first row's title and the one flipped assertion.
- Five red rows in that describe: a sign-out and a return (`:412`); a change then a recycle (`:431`); a host refresh keeping the
  subject (`:442`); a subject read as another before a recycle (`:458`); a change in one registry beside another registry's seed (`:475`).
- Two kept rows in "a seed still covers its own subject's first frames (ADR-QD-217)", both passing on the base: a fresh subject object
  with the seed's id, and a subject unknown at first and then the seed's own, each written while nothing reads the question.
- `QadiProvider.seed.test.tsx`: the describe "a seed is never shown again once its provider's subject has changed, whether or not a gate
  was reading it (ADR-QD-217)" with three red rows (another subject and back, a sign-out and a return, and the first under StrictMode),
  all failing at the final `queryByText("allowed")` null expectation (`:351`). No removed line in the file.
- `103-RED-EVIDENCE.md` gains `## Gap` (base suites, RED with each failing text, kept on the base, red window).

## Owner-approved expectation flip

The owner's words, 2026-11-28: **"Make it literal"**. The row "a subject change made and undone while nothing reads the question is
not seen: its own seed covers again" is retitled "a subject change made and undone while nothing reads the question spends the seed".

- Old last assertion: `assert.strictEqual(decisionIn(registry, q), seedForX);`
- New last assertion: `assert.isUndefined(decisionIn(registry, q));`

Its setup and first assertion are unchanged, and so are the second row and the liveness array approved earlier. On the base the flipped
row fails at `SeededQuestion.test.ts:381` (the seed is served).

## The nine failing texts

Base run: `pnpm vitest run packages/react` is 757 passed. With the rows: `Tests  9 failed | 758 passed (767)`, all inside the two opened describes.

| # | Row | Fails at | Text |
| - | --- | -------- | ---- |
| 1 | a subject change made and undone while nothing reads the question spends the seed | `SeededQuestion.test.ts:381` | `expected SeededAllow{ evaluationId: 'ex', …(5) } to equal undefined` |
| 2 | a sign-out and a return made while nothing reads the question spend the seed | `:412` | same |
| 3 | a change made while nothing reads the question still spends the seed after a recycle | `:431` | same |
| 4 | a host refresh of the subject keeps the subject, and the seed still covers it | `:442` | `expected undefined to equal { id: 'x', roles: Set{}, …(2) }` (the refresh drops the subject) |
| 5 | a subject read as another before a recycle spends the seed given again after it | `:458` | `expected SeededAllow{ evaluationId: 'ex', …(5) } to equal undefined` |
| 6 | a change made while nothing reads the question in one registry leaves another registry's seed in place | `:475` | same (the first registry's assertion) |
| 7 | a provider whose subject changes to another and back while no gate is mounted never shows the seed's allow again | `QadiProvider.seed.test.tsx:351` | `expected <div></div> to be null` (received `allowed`) |
| 8 | a provider whose subject signs out and returns while no gate is mounted never shows the seed again | `:351` | same |
| 9 | under StrictMode, a provider whose subject changes to another and back while no gate is mounted never shows the seed again | `:351` | same |

## Task Commits

1. Task 1: `6ea3665f` test(103-11): a seed is spent by every subject its registry has held
2. Task 2: `0fb7ae01` test(103-11): a provider never shows a seed again once its subject changed, gate or no gate
3. Evidence: `80f55df3` docs(103-11): the gap's red evidence

## Verification

- `node 103-red-window.mjs --open unseen,unseenProvider packages/react < /dev/null`: exit 0, `open: unseen :: 6 failing`,
  `open: unseenProvider :: 3 failing`, no `OUTSIDE ::` line.
- `git diff 9f8c6ad03f39ac4e620a2c48812a73b37946d45f HEAD -- 'packages/*/src/*'` is empty (no source moved since the gap base).
- Added test lines carry no decision, requirement, plan or phase id; `grep -c "stepped when its question is read"` on the test file is 0.

## Deviations from Plan

None - plan executed exactly as written. The row-4 refresh failure (the subject is dropped, not the seed served) is the failure the plan
states ("must keep the subject and the seed"), at the assertion on the subject.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. Tests and a phase script only; no source, network or schema surface.

## Self-Check: PASSED

- The four modified files exist and are committed; `6ea3665f`, `0fb7ae01` and `80f55df3` are ancestors of HEAD.
- Both `test(103-11)` commits precede any `fix(103-12)` commit (none exists yet).
