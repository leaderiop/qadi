---
phase: QD-125-policy-work
plan: 05
subsystem: devtools
tags: [effect, devtools-model, sentences, public-surface, named-barrel]

requires:
  - phase: QD-125-policy-work
    provides: "Pins.ts (plan 03) and PinSession.ts (plan 04): the values every pins sentence reads"
provides:
  - "pinsText, PinsText: the Pins tab's word home (tally, draft tally, strip item, badge lines, failed and unresolved sentences, policy and origin lines, notes, storage notes, blocked notice, refusal card, empty card, left-out line, announcements)"
  - "dockText.pins: the Pins tab's labels, the clear confirmation and the three disabled reasons"
  - "the 20 pins names public: 15 from Pins.ts, 3 from PinSession.ts, 2 from PinsText.ts, each with a barrel line, an overview row, a surface.test.ts value line or a surface.tst.ts pin"
affects: [125-06, 125-07, 125-08, 125-09, 125-10, 125-12, 125-18, 125-19, 125-22, 125-28, 125-32, 125-34]

actuals:
  tokens: 22900
  tasks: 3
  commits: 3
plan_head_before: 83df4e2e02263f7fcd1467ef765f62cdf035d14f
plan_head_after: b05d54e228849a7e8cf33c37ad73b1cb1932c1e2

tech-stack:
  added: []
  patterns:
    - "A sentence module beside its model (`PinsText.ts`, as `WhyNotText.ts`), with every reason phrase a `Match.tagsExhaustive` table over the closed model union"
    - "Labels (`dockText.pins`) apart from sentences that read model values (`pinsText`)"

key-files:
  created:
    - packages/devtools/src/model/PinsText.ts
    - packages/devtools/test/model/PinsText.test.ts
  modified:
    - packages/devtools/src/model/DockText.ts
    - packages/devtools/test/model/DockText.test.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - spec/overview.md

key-decisions:
  - "`tally` reads a pin list as asserted when passed + failed is above zero; a pin with an expectation that is still pending is counted as pending, and PinTally cannot tell it from a pending pin with none, so the strip's presence and tone rule stays the view's (plan 08)"
  - "An allow that exposes an empty field list reads `exposing no fields` (the UI-SPEC's `exposing only {fields}` has no empty case); decided autonomously"
  - "The badge line joins its parts with single spaces, as the UI-SPEC's `Then` chain states: `ALLOW ✓ ok draft DENY ! fail`; the alert and the polite region read it whole"
  - "The empty card is `pinsText.empty` (a model-side constant, UI-SPEC rule 1); the export's disabled reason, the blank-label reason, the not-exportable reason and the clear confirmation are `dockText.pins`, as the plan's truths state"
  - "There is no `formatCount` in the package; `pinsText` counts through a module-private `count` over `toLocaleString(\"en-US\")`"

patterns-established:
  - "A public tagged enum with a same-named constructor object is exported once, in the value group; the type group holds only names with no value (`Pin`, `PinAssertion`, `PinExpectation`, `PinStorage`, `PinStorageMode`, `PinTally`)"

requirements-completed: [DVPOL-01]

coverage:
  - id: D1
    description: "pinsText is the one word home for the Pins tab's model sentences, each equal to its UI-SPEC text verbatim"
    requirement: DVPOL-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PinsText.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "dockText.pins holds only labels, the clear confirmation and the disabled reasons"
    requirement: DVPOL-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/DockText.test.ts#the Pins tab's labels are the UI-SPEC's words"
        status: pass
    human_judgment: false
  - id: D3
    description: "The 20 pins names are public and the surface compare against 125-surface-base.json prints only ADDED lines that 125-surface-expected.txt lists"
    requirement: DVPOL-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/surface.test.ts"
        status: pass
      - kind: other
        ref: "pnpm test:tstyche packages/devtools; pnpm spec:api; node scripts/surface-diff.mjs compare (2>&1) printed 20 ADDED, 0 REMOVED, 0 CHANGED, 0 outside the expected file"
        status: pass
    human_judgment: false

duration: 7min
completed: 2026-12-09
status: complete
---

# Phase 125 Plan 05: The pins' words and their public surface Summary

**`pinsText` holds every pins sentence in UI-SPEC's words, `dockText.pins` holds the labels, and the 20 pins names are public with barrel lines, overview rows and surface pins.**

## Performance

- **Duration:** 7 min
- **Started:** 2026-12-09T00:35:47Z
- **Completed:** 2026-12-09T00:42:27Z
- **Tasks:** 3
- **Files modified:** 8

## Accomplishments

- `pinsText` (`model/PinsText.ts`) states the tally and its `none asserted` form, the draft tally, the strip item, each badge line, the failed line `! failed: {error}. A failure is not a denial.`, the three unresolved sentences, the policy and origin lines, the live/snapshot and unseeded notes, both storage notes, the blocked notice, the empty card, the export's left-out line in the singular and plural, every pin announcement, and the stored-pins refusal card with its six reason phrases as one `Match.tagsExhaustive` table. Counts read through en-US, so `1,200 ok` and `they are longer than 1,000,000 characters` hold under any host locale.
- `dockText.pins` holds the 17 labels, `editing(label)`, the clear confirmation and the three disabled reasons, and no sentence a model value changes.
- `PinSession.ts` publishes `PinRow`, `PinSession` and `PinsSnapshot`; `Pins.ts` publishes seven values and the type-only names; `PinsText.ts` publishes `pinsText` and `PinsText`. `makePin`, `makePinSession`, `PIN_BOUND`, `PIN_TEXT_BOUND`, `PinCommandResult`, `PinParts` and `PinDeps` stay package-private, and a `@ts-expect-error` line in `surface.tst.ts` refuses `makePin` and `makePinSession` from the root.
- Seven `spec/overview.md` rows cite DVPOL-01, ADR-QD-247 and CCR-QD-562 (revision 1.240).

## Task Commits

1. **Task 1 (tracer): the tally sentence end to end** - `3c5b88f0f` (feat). The tracer's `<verify>` (vitest, `tsc -b`, house style) ran green; auto mode expanded.
2. **Task 2: every other pins sentence and `dockText.pins`** - `be8302e28` (feat). Tests were written first: RED was 24 failures, each `pinsText.<member> is not a function` or `Cannot read properties of undefined (reading 'tab')` on the new members, with the existing tests still green; GREEN is 32 tests passing in the two files.
3. **Task 3: publish the pins names** - `b05d54e22` (feat).

**Plan metadata:** the `docs(125-05)` commit that follows this file.

## Surface compare (Task 3)

`node scripts/surface-diff.mjs compare 125-surface-base.json <this build>` printed, in order, 20 `ADDED` lines and `surface-diff: 20 difference(s)`; no `REMOVED`, no `CHANGED`, and `comm -23` against `125-surface-expected.txt` printed nothing:

```
ADDED @qadi/devtools Pin (type)                  ADDED @qadi/devtools PinStorageRefusal (both)
ADDED @qadi/devtools PinAssertion (type)         ADDED @qadi/devtools PinTally (type)
ADDED @qadi/devtools PinBadge (both)             ADDED @qadi/devtools PinUnresolvedReason (both)
ADDED @qadi/devtools PinExpectation (type)       ADDED @qadi/devtools PinWire (both)
ADDED @qadi/devtools PinOrigin (both)            ADDED @qadi/devtools PinsSnapshot (type)
ADDED @qadi/devtools PinPolicy (both)            ADDED @qadi/devtools PinsText (type)
ADDED @qadi/devtools PinRow (type)               ADDED @qadi/devtools decodeStoredPins (value)
ADDED @qadi/devtools PinSession (type)           ADDED @qadi/devtools encodeStoredPins (value)
ADDED @qadi/devtools PinStorage (type)           ADDED @qadi/devtools pinsText (value)
ADDED @qadi/devtools PinStorageMode (type)
ADDED @qadi/devtools PinStorageRead (both)
```

The export count is 1,237 over 15 entries (base 1,217 plus 20). 44 of the 64 expected lines remain for plans 12, 18, 19, 22, 28 and 34.

## Files Created/Modified

- `packages/devtools/src/model/PinsText.ts` - the Pins tab's sentences (new)
- `packages/devtools/test/model/PinsText.test.ts` - each sentence against its UI-SPEC string (new)
- `packages/devtools/src/model/DockText.ts`, `test/model/DockText.test.ts` - the `pins` label group
- `packages/devtools/src/index.ts` - named-barrel groups for `PinSession.ts`, `Pins.ts`, `PinsText.ts`
- `packages/devtools/test/surface.test.ts`, `surface.tst.ts` - the value list, the type re-exports, two private-name refusals and two tag-union pins
- `spec/overview.md` - seven rows, revision 1.240

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The plan's Task 3 verify command cannot fail**
- **Found during:** Task 3
- **Issue:** `surface-diff.mjs compare` writes its report to stderr and exits 1 on any difference, so `> $S/125-05-compare.txt` captures an empty file; the `! grep REMOVED|CHANGED` and `comm -23` checks over an empty file pass whatever was added or removed.
- **Fix:** ran the compare with `> file 2>&1` and ran every check over that file; the result above is from it.
- **Files modified:** none
- **Verification:** the file held 20 `ADDED` lines and the checks printed nothing.

**2. [Plan miscount] 17 `Pin…` names, not 18**
- **Found during:** Task 3
- **Issue:** the acceptance criterion counts "the 18 `Pin…` names" under `ADDED @qadi/devtools Pin`. The grep matches 17 (the 15 `Pin…` names of `Pins.ts` and `PinSession.ts` besides `decodeStoredPins` and `encodeStoredPins`, plus `PinsSnapshot` and `PinsText`); with `decodeStoredPins`, `encodeStoredPins` and `pinsText` that is 20, which is exactly what the plan, the truth and 125-surface-expected.txt state.
- **Fix:** none needed; the surface is as specified.

**3. [Rule 3 - Blocking] The type group lists type-only names**
- **Found during:** Task 3
- **Issue:** the plan's type group repeats `PinBadge`, `PinOrigin`, `PinPolicy`, `PinStorageRead`, `PinStorageRefusal`, `PinUnresolvedReason` and `PinWire`, which are already in the value group (each is a `const` and a type of one name); the barrel rule allows one value group and one type group per module and a repeated name would be a duplicate export.
- **Fix:** the type group holds `Pin`, `PinAssertion`, `PinExpectation`, `PinStorage`, `PinStorageMode` and `PinTally`; the value group's exports carry both meanings.
- **Files modified:** `packages/devtools/src/index.ts`
- **Verification:** `check-house-style.mjs` clean, the compare above, `tstyche` pins on each type.

**Total deviations:** 1 plan-verify defect worked around, 1 plan miscount, 1 barrel-form adjustment. **Impact:** none on the surface or the sentences.

### Owner-approved expectation changes

None. No existing test expectation was changed; `DockText.test.ts`, `surface.test.ts` and `surface.tst.ts` only gained lines. `PinsText.test.ts` is new in this plan (its tracer form in `3c5b88f0f` was widened in `be8302e28`).

## Issues Encountered

- A `pnpm spec:verify` run exceeded the tool's two-minute foreground limit and finished in the background: PASS 21, FAIL 0, SKIP 0 (CCR register coverage reported its known, tracked gap unchanged).

## Decisions Made

See `key-decisions`. The `NotJson` announcement is the plan's flagged sentence, `Not pinned: this question holds a value JSON cannot carry.`, as `pinsText.announce.notJson()`; it covers every case `makePin` answers `NotJson` for (a value too deep, text too long, a non-finite number), not only a value JSON cannot encode.

## Known Stubs

None.

## Threat Flags

None. T-125-30 is mitigated: `pinsText.failed` reads `! failed: {error}. A failure is not a denial.` and is pinned verbatim, and no sentence reads `ok` for a pin whose assertion is `Fail`.

## Next Phase Readiness

For plans that read these words:

- **Plan 06 and 07 (Simulator, Inspector, lens entry points):** `dockText.pins.pinQuestion`, `updatePin`, `editing(label)`; announcements are `pinsText.announce.pinned(label, capturedFrom)`, `.full(bound)`, `.notJson()`, `.updated`, `.removed`, `.renamed`, `.cleared`. `capturedFrom` is `Pin["capturedFrom"]` (`"Live" | "Snapshot" | undefined`).
- **Plan 08 (Pins tab and strip):** `pinsText.tally`, `.draftTally`, `.strip(tally, draftTally | undefined)`, `.badgeLine(row)`, `.stateTag`, `.allowedDetail(badge)` (`undefined` when it states nothing), `.failed(error)`, `.unresolved(reason)`, `.policyLine`, `.originLine`, `.capturedNote`, `.unseededNote(fields)`, `.storageNote(mode)`, `.blocked(detail)`, `.refusal(reason)` (`{ title, body, fix }`), `.refusalReason`, `.empty`, `.leftOut(n)`. `strip` words the item but does not decide that it shows, its tone or its place: `PinTally` has no count for a pin with an expectation that is still pending, so the view decides presence from `passed + failed` plus its own reading of the rows. The tab's count suffix (`Pins 3`) is the view's: `dockText.pins.tab` is only `Pins`.
- **Plans 12, 18, 19, 22, 28, 34 (later surface compares):** `surface-diff.mjs compare` writes to stderr and exits 1 on any difference: redirect with `2>&1` or a plan's check over `> file` is vacuous. 44 of the 64 expected `ADDED` lines remain.
- `spec/overview.md` is at revision 1.240; the next plan to touch it runs `scripts/spec-revise.mjs` again.
- `PinsText.test.ts` imports `canRead`, `partsOf` and `pinOf` from `test/pinSessionFixtures.ts`, not from a test file.

## Self-Check: PASSED

- `packages/devtools/src/model/PinsText.ts` and `packages/devtools/test/model/PinsText.test.ts` exist.
- Commits `3c5b88f0f`, `be8302e28`, `b05d54e22` are ancestors of HEAD (3 commits since `83df4e2e0`).
- Task 1 verify, Task 2 verify (32 tests, `tsc -b packages/devtools`), Task 3 verify (surface test, `pnpm test:tstyche packages/devtools`: 17 files, 128 tests; `pnpm spec:api`: 1,232 documented; `pnpm build`; the compare) all pass; `node scripts/check-house-style.mjs` is clean (975 files, no `named-barrel` or `not-callable-pin` line); `/usr/bin/grep -n "switch" packages/devtools/src/model/PinsText.ts` prints nothing.
