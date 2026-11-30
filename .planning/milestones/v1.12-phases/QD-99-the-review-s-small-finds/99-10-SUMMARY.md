---
phase: QD-99-the-review-s-small-finds
plan: 10
subsystem: devtools
tags: [stop-notice, stopped-box, feeds-table, characterisation, seen-failing, revert]
status: complete

requires:
  - phase: QD-99-the-review-s-small-finds
    provides: "99-check.mjs scratch, variant, evidence, copy, proof, circular, revert, rows and net-held modes (99-03, 99-04); 99-ROWS.md (99-05); 99-earlier-checks.mjs (99-06); the 99c, 99b and 99a commits (99-07 to 99-09)"
provides:
  - "StopNotices.characterisation.test.tsx: every string, test id, focus target, role and aria label of both stop notices, pinned as literals read from the base render"
  - "StoppedBox.tsx' FEEDS typed per feed by that feed's own stop, { readonly [K in StoppedFeed]: StoppedFacts<StopOf<K>> }, each row holding hooks, focusTarget, lead, body, reasonLabel, restartLabel and sampled"
  - "StoppedBoxProps<K extends StoppedFeed> with exactly notice, feed and stop; each notice renders <StoppedBox notice={notice} feed=... stop={status} />"
affects: [99-12, 99-13, 99-14, 99-15]
requirements-addressed: [FINDS-04, WX-04, WX-06]
requirements-completed: []

actuals:
  tokens: 10700
  tasks: 3
  commits: 3
plan_head_before: 3a5b3c0e2491f9053f7f64c0b1ee1bcded149661
plan_head_after: 8a86e40b6ef22db7cd1c71ffd00c2672f0dde773

tech-stack:
  added: []
  patterns:
    - "A closed per-key table typed by a mapped type over the key union, read with a generic key (FEEDS[feed] gives StoppedFacts<StopOf<K>>), with no cast and with declaration emit"

key-files:
  created:
    - packages/devtools/test/react/StopNotices.characterisation.test.tsx
    - .planning/phases/QD-99-the-review-s-small-finds/99-10-SUMMARY.md
  modified:
    - packages/devtools/src/react/StoppedBox.tsx
    - packages/devtools/src/react/TimelineNotice.tsx
    - packages/devtools/src/react/DiagnosticsNotice.tsx
    - packages/devtools/test/react/Simulator.broke.test.tsx
    - .planning/phases/QD-99-the-review-s-small-finds/99-ROWS.md
    - .planning/phases/QD-99-the-review-s-small-finds/99-COMMITS.md
    - .planning/phases/QD-99-the-review-s-small-finds/99-RED-EVIDENCE.md

key-decisions:
  - "The diagnostics row's two stop bodies are module-scope constants of StoppedBox.tsx (DIAGNOSTICS_BODY_SAMPLED, DIAGNOSTICS_BODY_UNSAMPLED), so the row's body reads as one ternary; the timeline row's body is a function returning its one string"
  - "The fallback of one accessor per feed was not needed: the indexed access FEEDS[feed] over the mapped type compiled with declaration emit and no cast, and the module-local StatusOf, StopOf and StoppedFacts emit into StoppedBox.d.ts with no TS4023"
  - "No Effect-native module applies: the change is a React component's props and a static copy table, with no effect, stream or store involved"

coverage:
  - id: D1
    description: "Both stop notices render every string, test id, focus target, role, aria label, tab index and data attribute as on the base, held through the move"
    requirement: FINDS-04
    verification:
      - kind: unit
        ref: "packages/devtools/test/react/StopNotices.characterisation.test.tsx#the diagnostics notice as it renders"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/react/StopNotices.characterisation.test.tsx#the timeline notice as it renders"
        status: pass
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs evidence --plan 10 restart-label sampled-ignored focus-swapped"
        status: pass
    human_judgment: false
  - id: D2
    description: "One closed FEEDS row per stopped feed states its prefix, focus target and copy; the box takes notice, feed and stop; a third feed is a compile error"
    requirement: FINDS-04
    verification:
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs copy"
        status: pass
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs evidence --plan 10 third-feed copy-left revert-99d revert-99a-after-99d revert-99b-after-99d revert-99c-after-99d"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/react/Simulator.broke.test.tsx#the stopped box reason"
        status: pass
    human_judgment: false

duration: 18min
completed: 2026-11-30
---

# Phase 99 Plan 10: Each stopped feed's copy is a row of the box's table Summary

**`StoppedBox`'s `FEEDS` table now holds each stopped feed's copy beside its test-id prefix and focus target, typed by that feed's own stop. The box takes three props: `notice`, `feed` and `stop`. Each notice hands its stop and the dock's props, and holds no stop string. A characterisation written on the base pins every string, id, focus target and role of both notices. It stayed green and byte-identical through the move.**

## Performance

- **Duration:** about 18 min
- **Started:** 2026-11-30T01:43:19Z
- **Completed:** 2026-11-30T02:01:34Z
- **Tasks:** 3
- **Commits:** 3 (test, refactor, docs)
- **Files modified:** 8

## The tracer (scratch clone of `3a5b3c0e`)

Task 2's change was applied to a scratch clone of HEAD first:

- `pnpm exec tsc -b tsconfig.json` passed. That build emits declarations, and the module-local `StatusOf`, `StopOf` and `StoppedFacts` emitted into `StoppedBox.d.ts`.
- `pnpm exec tsc -p tsconfig.test.json` passed.
- The devtools project ran 116 files and 2132 tests, all green.
- With `Simulator.broke.test.tsx` left at its base text, exactly that file failed (SB1 and SB4). So the list of tests the move edits is that file alone, which matches the table row.
- No cast was needed, so the fallback of one accessor per feed was not used.

## The characterisation (test commit `4c219251`)

`StopNotices.characterisation.test.tsx` has two `describe`s and 14 rows, written from a scratch print of the base render:

- **What each row pins.** Every element that carries a `data-testid`, `role`, `aria-label`, `tabindex`, `data-announce` or `data-sampled` is collected in document order as `{ tag, testid, role, ariaLabel, tabindex, announce, sampled, text }`. The list is compared whole with `deepStrictEqual`.
- **Diagnostics.** `Off`, `Starting` and `Live`, plus a sampled and an unsampled stop, each with an empty and a non-empty reason. A stop with an empty reason renders no reason block, and the test pins that. After Restart, focus lands on the screen root (`data-diagnostics-status="Stopped"`). A second mount of the same stop, through `useStopNotice`, renders the same list with no role and `data-announce="none"`.
- **Timeline.** `Reading` renders nothing. A stop renders its slot, the alert and Restart, and the reason block when the reason is not empty. After Restart, focus lands on the dock body (`data-testid="qadi-dock-body"`). A second mount announces nothing.
- **No style is read.**
- **Green on the base and on the refactored scratch clone.** Its titles are listed in `99-ROWS.md`'s `## Added titles`.

| Token | Edit on a clone of HEAD | Outcome |
| ----- | ----------------------- | ------- |
| restart-label | the two `RESTART_LABEL`s swapped | exit 1, 8 rows fail |
| sampled-ignored | the diagnostics stop body is always the sampled one | exit 1, 3 rows fail (the unsampled stops) |
| focus-swapped | `FEEDS`' two focus targets swapped | exit 1, both focus rows fail |

## The refactor (commit `fe2938b0`)

- **`StoppedBox.tsx`:**
  - New type imports: `DiagnosticsStatus` and `TimelineStatus`.
  - New module-local types: `interface StatusOf`, `type StopOf<K> = Extract<StatusOf[K], { readonly _tag: "Stopped" }>` and `interface StoppedFacts<Stop>` with its seven documented members.
  - `FEEDS` is typed `{ readonly [K in StoppedFeed]: StoppedFacts<StopOf<K>> }`. The copy was moved into its rows verbatim.
  - `StoppedBoxProps<K extends StoppedFeed>` is `notice: StopNoticeProps<StatusOf[K]>`, `feed: K` and `stop: StopOf<K>`.
  - The body reads `facts = FEEDS[feed]` and renders `facts.body(stop)`, `facts.sampled(stop)` and `stop.reason`.
  - Unchanged: `stoppedKey`, the alert decided at mount, the record at commit, and the one value import from `../model/StopLedger.ts`.
  - The header now says that one row per stopped feed states its prefix, focus target and copy, that the notice hands its stop and the dock's props, and that the box owns everything else.
- **The two notices.** `TimelineNotice.tsx` lost its four stop constants. `DiagnosticsNotice.tsx` lost its five and kept `STARTING_LEAD` and `STARTING_BODY`. Each renders `<StoppedBox notice={notice} feed="…" stop={status} />`.
- **`Simulator.broke.test.tsx`.** `timelineBox` builds `TimelineStatus.Stopped({ reason })` and passes it as the notice's status and as `stop`, with `feed="timeline"`. Its golden of the reason style is held. Its six base titles are `kept`.
- **Gates.** All of these passed:
  - `pnpm typecheck`.
  - The devtools project: 117 files and 2146 tests.
  - House style: 666 files clean.
  - `pnpm circular`.
  - The phase judges `copy` (refactor stage), `scan-ids`, `scan-forbidden`, `net-held`, `rows` and `unchanged`.
  - The proof: all 10 steps; vitest ran 275 files and 6443 tests, api-surface stayed at 946 and the surface was equal.
- **Held files.** `TimelineNotice.test.tsx` and `useStopNotice.test.tsx` are byte-identical to `phase_base` (`net-held`).

## Task 3's variants and reverts (`99-RED-EVIDENCE.md` `## Plan 10`)

| Token | Edit | Command | Outcome |
| ----- | ---- | ------- | ------- |
| third-feed | `StoppedFeed` gains `"lens"`, with no row and no `StatusOf` entry | `pnpm exec tsc -b tsconfig.json` | exit 2: TS2741 `Property 'lens' is missing` on `FEEDS`, and TS2536 where `StatusOf[K]` is indexed |
| copy-left | `const RESTART_LABEL = "Restart timeline"` declared again in `TimelineNotice.tsx` | `99-check.mjs copy` | exit 1, `still holds the stop copy "Restart timeline"` |
| revert-99d | `revert --subplan 99d` | | its 2 code commits revert alone; devtools tests and typecheck green |
| revert-99a-after-99d | `revert --subplan 99a` | | 3 code commits; devtools tests and typecheck green |
| revert-99b-after-99d | `revert --subplan 99b` | | 3 code commits; react tests and typecheck green |
| revert-99c-after-99d | `revert --subplan 99c` | | 2 code commits; react tests and typecheck green |

**Earlier phases measured on the landed commits, for plan 15's reconcile.** The ledger was not edited.

- `4c219251` adds no difference and carries the thirteen from 99-09.
- `fe2938b0` adds two, both naming `Simulator.broke.test.tsx` at line 25: `87-pinned-check.mjs`' "differs from the commit that added it" and `91-pinned-check.mjs --all-applied`'s "differs from its base text". That makes 15 in all.
- The only spec failure is the known window: `97-check.mjs records --close` fails on `pnpm spec:verify:strict`, because the CCR-QD-491 register row is added in plan 13.

After the docs commit, these all pass: `proof` (10 code commits), `circular` (10 commits, 244 files, no cycle), `budgets`, `copy`, `rows`, `net-held`, `unchanged`, `scan-ids`, `scan-forbidden`, `trailers`, `stray`, `evidence --plan 10 …`, `scratch-clean` and `scratch-clean --check`. The tree is clean.

## Task Commits

1. **Task 1: the characterisation**: `4c219251` (test)
2. **Task 2: the copy into each feed's row**: `fe2938b0` (refactor)
3. **Task 3: the proof**: `8a86e40b` (docs)

## Deviations from Plan

**1. [Ledger] The two "second mount" titles carry the feed's name**
- The plan wrote one "second render" row per notice. With the same title in both `describe`s, the `rows` judge read the duplicate as out of source order.
- The rows are titled `a second mount of the same diagnostics stop announces nothing` and `a second mount of the same timeline stop announces nothing`. `rows` passes.

**2. [Evidence] A third feed is also TS2536 at `StatusOf`**
- The variant fails `tsc -b` with TS2741 on `FEEDS`, as the plan expected. Its first error line is TS2536, because `StatusOf` has no entry for the third feed either.
- So a third feed needs both a status in `StatusOf` and a row in `FEEDS` before it compiles. The block's `what` line names both errors.

**3. [Order] The scan judges read committed lines**
- `scan-ids` and `scan-forbidden` read `phase_base..HEAD`, so before the refactor commit they could not see its added lines.
- The added lines were grepped by hand for the forbidden forms first, and both judges were re-run right after the commit, before its proof. They passed, and no amend was needed.

**Total deviations:** 3: a title, an evidence note and an ordering note. There was no auto-fix and no stop condition.

## Next Phase Readiness

Ready for 99-11. The devtools suite passes with no filter at `fe2938b0`, and the characterisation runs in every later vitest run. `pnpm spec:verify:strict` stays red until plan 13 adds the CCR-QD-491 row.

## Self-Check: PASSED

- Files: `StopNotices.characterisation.test.tsx`, `99-10-SUMMARY.md` and the modified source, test and ledger files exist.
- Commits: `4c219251`, `fe2938b0` and `8a86e40b` are ancestors of HEAD.
- Judges at HEAD: `copy`, `proof`, `circular`, `budgets`, `rows`, `net-held`, `unchanged`, `scan-ids`, `scan-forbidden`, `trailers`, `stray` and `evidence --plan 10 …` all pass.
