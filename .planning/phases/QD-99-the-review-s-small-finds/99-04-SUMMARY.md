---
phase: QD-99-the-review-s-small-finds
plan: 04
subsystem: testing
tags: [phase-judges, self-test, staged-modes, typescript-parse, revert-alone, surface]
status: complete

requires:
  - phase: QD-99-the-review-s-small-finds
    provides: "99-03's shared modes, CLOSE_ORDER naming the nine modes, and the Plan 03 base probes in 99-RED-EVIDENCE.md; 99-02's surface base and figures"
provides:
  - "99-check.mjs: the nine modes the close runs (timing, vocabulary, sources, identity, copy, members, budgets, surface, revert). Each is staged by which of its sub-plan's code commits exist since phase_base, reads source through TypeScript's parse, and is planted both ways in the self-test"
affects: [99-05, 99-07, 99-08, 99-09, 99-10, 99-11, 99-14, 99-15]
requirements-addressed: [WX-02, WX-03, WX-04, WX-06]

actuals:
  tokens: 30637
  tasks: 3
  commits: 1
plan_head_before: 72a286c2a71eec22721080ce5a155294023f8a0d
plan_head_after: 6bbc48b82b4fd2f07ec251742116a21349c503c4

tech-stack:
  added: []
  patterns:
    - "A staged judge: stageOf(subplan, history) gives the sub-plan's code commits that exist, in table order. The judge checks the base facts before the first commit and each later stage's facts after it"
    - "A comment is read as the trivia gap between a node and its previous sibling. A resolution site's comment is the run of `//` lines right above the call, or above a node holding it, up to the first property or statement"
    - "Strings are read off the tree. A same-file string constant and a `+` of literals count as their string, JSX text counts, and a property's own name does not"
    - "revert takes injected commands and an injected clone maker, so the self-test runs it for real on a planted repository"

key-files:
  created:
    - .planning/phases/QD-99-the-review-s-small-finds/99-04-SUMMARY.md
  modified:
    - .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs

decisions:
  - "copy's rule that StoppedBox.tsx imports from ../model/ only as types allows phase_base's own value import (stoppedKey and announcesStop from StopLedger.ts). Plan 10 keeps stoppedKey unchanged, so a stricter reading could never pass"
  - "revert takes a conflict confined to .planning/ from HEAD and continues, because .planning is restored from HEAD anyway. A conflict in any other file fails and names the files"
  - "budgets wants one more type-test file after each of the 08 and 11 test commits (base+2 once both land), which is the action text's count"

metrics:
  duration: 18 min (recorded start 22:45:21Z, end 23:03:10Z; the reading and design came before a context compaction, so the wall time is longer than this)
  completed: 2026-11-29
---

# Phase 99 Plan 04: The phase check's nine new modes Summary

**`99-check.mjs` now defines every mode `close` runs. `timing`, `vocabulary`, `sources`, `identity`, `copy` and `members` read their files through TypeScript's parse, and each judges the facts of the stage its sub-plan's commits have reached. `budgets`, `surface` and `revert` hold the budgets, the built surface and the revert-alone property. On the tree each mode passes its base stage, `surface` builds equal to the base at figure 946, and `revert` skips all five sub-plans. The self-test passes 853 cases, up from 721, and oxlint is clean.**

## Commits

| Task | Commit | Files |
| ---- | ------ | ----- |
| 1-3 | `6bbc48b8` `chore(99-04): add the phase check's timing, vocabulary, sources, identity, copy, members, budgets, surface and revert modes` | `99-check.mjs` |

The phase table gives this plan one row, so its three tasks land as one commit. The tracer gate (task 1) re-ran `timing` and the self-test before tasks 2 and 3 began, and both passed. The commit judge, `trailers` and `stray` exit 0, and the commit carries exactly one trailer.

## The modes, their stages, and what each read on the tree

| Mode | Sub-plan | Stages | On the tree (base stage) |
| ---- | -------- | ------ | ------------------------ |
| `timing` | 99c | **base:** the (signal, entry) pairs of `SIGNALS` are exactly `TIMING_ROWS`, there is one `resolved` per pair, and the describe holds exactly the 5 base titles. **test:** every row's titles are inside `describe("when each reporter is resolved")`; a title found only outside it is refused as itself. **refactor:** no `resolved`, no `Resolution`, `EntryFacts` = [option], and `writtenOutTable` is not `Record<string, …>` and states no `resolved`. Each of the 3 resolution sites has a `//` comment right above it, and the comment names none of the counted identifiers | 8 pairs, 8 `resolved`, 5 titles |
| `vocabulary` | 99b | **base:** the 6 declarations and 10 re-exports are as probed. **vocabulary:** each of the five is declared once, in `HydrationEvent.ts`, which imports nothing from `DeveloperSignals.ts`. Nothing re-exports them outside the barrel, and the barrel has one ASCII-ordered type group of exactly the five. **seed:** `HydrationSeedLookup` sits beside `SeedSlot` in `SeededQuestion.ts`, and the engine imports it as a type. **every stage:** the engine's value import from `./HydrationEvent.ts` is byte for byte phase_base's | 20 react sources, 6 declarations, 10 re-exports |
| `sources` | 99b | **base:** the three overview rows as probed. **vocabulary:** every row naming one of the five begins `` `HydrationEvent.ts` `` and never says `declared in` an old module, and the comments of `check-api-surface.mjs` (read as trivia, so a string does not count) no longer name `DeveloperSignals.ts` | 431 rows, 3 naming the five; the comment names it once (allowed at the base stage) |
| `identity` | 99a | **base:** the probed names are declared once each, and there is no `idleStore`. **test:** the six titles are present, no RED row is unlisted, and the session row is present. **refactor:** `idleStore` is exported and in no barrel. Each idle readout is built over it, with no hand-written `subscribe` or `getSnapshot`. `NO_SESSION = idleStore(undefined)` is at module scope. `noSubscription`, `useSnapshotOf`, `UNWIRED` and `NO_HYDRATION` are gone, the panel declares no store, and the idle row exists. **fix:** `IDLE_TIMELINE` is gone. One default-bound empty timeline is found by its shape, exported to the feed and in no barrel, read by `makeTimelineStore` and shown by `idleTimeline`. `UNWIRED` and `PENDING` are declared once and returned by `hydrationView`'s nullary arms, the panel-alone store is `idleStore(UNWIRED)`, and the six rows run green (`vitest --project devtools`) | 7 files, 2 barrels |
| `copy` | 99d | **base:** `StoppedBoxProps` has its 8 members, the `FEEDS` rows hold `hooks` and `focusTarget`, each notice holds its stop copy, and BEH-QD-520 matches `STOP_COPY`. **refactor:** the props are exactly notice, feed and stop. `FEEDS` is a mapped type over `StoppedFeed`, and each row has the seven keys and exactly its `STOP_COPY` strings. Neither notice holds a stop string. There is no value import from `../model/` beyond phase_base's. BEH-QD-520's lead, body and reason label equal the timeline row's strings. Reasons are reported in that order: props, `FEEDS`, notices, spec | 8 props, 2 rows, both notices, BEH-QD-520 |
| `members` | 99e | **base:** the three asks' first-parameter types and the two `ScopedName` arguments are verbatim as probed, with one `_tag` leaf copy per history module. **test:** `FixtureJudgementMembers.tst.ts` exists. **refactor:** each is a `Pick` of exactly its members, there are no `_tag` leaf copies, and the packed consumer (the cooked `FIXTURE` template, parsed) makes a members-only call of each ask. **every stage:** the imports of `SignatureMatch.ts` equal phase_base's | as probed |
| `budgets` | all | `AGENTS.md` and `check-house-style.mjs` are unchanged from phase_base (no diff, no untracked copy, not missing). Each of the 6 budgets is found by name through the parse and printed. `check-house-style.mjs` exits 0, and its type-test count equals 88 plus the landed 08 and 11 test commits | 6 budgets printed, gate green, 88 type-test files |
| `surface` | all | Runs `pnpm build`, then `surface-diff snapshot <S>/surface-head.json`, then `compare` against `99-surface-base.json` (equal), then reads the `check-api-surface` figure (946). An empty snapshot is refused | built, 951 exports over 10 entries, equal; 946 |
| `revert [--subplan <n>]` | each | Refuses a dirty tree. On a fresh clone of HEAD it reverts the landed code commits newest first, restores `.planning` from HEAD, then runs the sub-plan's vitest files, `run-tstyche.mjs` for 99b and 99e, and `pnpm typecheck`. The clone is removed afterwards | all five skipped, each named |

## Self-test

The self-test grew from 721 to 853 cases. A single syntax-tree child reads every planted file, and each judge is planted passing and refused at each stage. Every case the plan names is covered:

- **timing:** an empty describe, a title outside the describe, an empty `SIGNALS`, an extra pair, and one `resolved` left.
- **vocabulary:** a type left in `DeveloperSignals.ts`, an engine import changed, a barrel out of order, and a barrel split into two groups.
- **sources:** a stale Source cell, and a stale comment (a string naming the old module does not count).
- **identity:** `noSubscription` left, a readout written by hand, and a fresh nullary arm.
- **copy:** a stop string left in a notice. A notice string one character off is not stop copy, and the spec check names a row one character off. Also an empty `FEEDS`, and the report order.
- **members:** a spread with `_tag` refused and one without `_tag` passed, a file with no ask, and a consumer call with a tagged value.
- **budgets:** a planted `AGENTS.md` edit in a planted repository, and a count one off.
- **surface:** a real `surface-diff compare` over planted snapshots (one with a name removed), figures of 945 and 947, an empty snapshot, and the build placed before the snapshot.
- **revert:** a real revert on clones of a planted repository. A conflict in code is refused, a conflict confined to `.planning/` is taken from HEAD and the reverted file then checks out, a failing test after the revert is refused, a sub-plan with nothing landed is skipped, and the clones are removed.
- **close:** walks `CLOSE_ORDER` and requires each mode in `MODES`. The modes-registered case lists the nine.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `fld` threw on an absent node**
- **Found during:** Task 2 self-test
- **Issue:** `export * from …` has no export clause, and an import may have no named bindings. `fld(undefined, …)` threw a TypeError.
- **Fix:** `fld` reads `n?.f`, so an absent node has no field. Every caller already treated `undefined` as "none".
- **Commit:** 6bbc48b8

**2. [Rule 1 - Bug] A comment at the very start of a file was counted twice**
- **Found during:** Task 2 self-test (`sources` stale-comment case)
- **Issue:** `triviaOf` read the root's gap and its first child's gap, which are the same text.
- **Fix:** the root's own gap is skipped.
- **Commit:** 6bbc48b8

**3. [Rule 3] Syntax-tree helpers re-added**
- Plan 03 removed the unused ones. This plan adds back what it uses, written for its own needs: `nodesWhere`, `declsNamed`, `walkNodes`, `unwrapExpr`, `topDeclarations`, `valueOf`, `callsOf`, `memberNames`, `stringsIn`, `gapBefore`, `lineCommentsAbove`, `triviaOf`, `chainTo`, `exportGroupsOf` and `importsOf`.

### Interpretations recorded

- **copy's value imports:** see decisions. phase_base's own `StopLedger.ts` value import is allowed, and any other value import from `../model/` is refused.
- **timing at the test stage:** extra titles in the describe are allowed, and each row's titles must be present. The base stage stays exact (the 5 base titles).
- **revert conflicts:** see decisions. Only a conflict outside `.planning/` fails the mode.
- **budgets type-test count:** see decisions. The truth line's "two more from 11" reads as cumulative (base+2 once both land), which matches the action's "one more from the 11 test commit".

## Known limits

- **Removing a RED row breaks `identity`'s fix stage.** If D-15's stop condition deletes a RED row instead of turning it green, the fix stage's six-title run fails. That would need a judge correction in plan 09, not a weaker check.
- **The real files are only checked at the base stage.** On the tree, `timing`, `vocabulary`, `sources`, `identity`, `copy` and `members` were judged at that stage only, since no sub-plan has landed. Their later stages are exercised only by planted files until plans 07 to 11 land.
- **Scratch leftovers are not this plan's.** `scratch-clean --check` names `mutation-base-react-static` and `phase_base` under `<tmpdir>/qd99`. Earlier plans' runs left them there; this plan left nothing behind.

## Self-Check: PASSED

- `99-check.mjs` exists and `6bbc48b8` is an ancestor of HEAD.
- `--self-test` gives 853 passed. Each new mode passes on the tree: `timing`, `vocabulary`, `sources`, `identity`, `copy`, `members`, `budgets`, `surface` (run alone in the background) and `revert` (which skips all five).
- `pnpm exec oxlint 99-check.mjs` exits 0, and the pin guard exits 0.
