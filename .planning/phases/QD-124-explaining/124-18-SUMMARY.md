---
phase: QD-124-explaining
plan: 18
subsystem: devtools-ui
tags: [devtools, lens, popover, why-not, closest-branch]

requires:
  - phase: QD-124-explaining
    provides: "plan 16's Why not as the default sub-view of a recorded denial, and plan 05's whyNot and whyNotText"
provides:
  - "PopoverView.closest and closestLineOf in state/GuardsView.ts: the one `Closest: …` line of a denied gate whose decision the log holds"
  - "The popover draws the line as text between the `Why:` block and the decision link"
affects: [124-25, 124-27, 124-28]

actuals:
  tokens: 9000
  tasks: 2
  commits: 2

plan_head_before: 95033dd7699f1121ab47f962964ef6e72bcc0b93
plan_head_after: 05bedadd802edffa157a7e40f0879089b6b52a19

tech-stack:
  added: []
  patterns:
    - "the popover's new line is a string field of PopoverView, worded in state/ and painted verbatim (INV-QD-478)"

key-files:
  created: []
  modified:
    - packages/devtools-ui/src/state/GuardsView.ts
    - packages/devtools-ui/src/dock/Popover.tsx
    - packages/devtools-ui/test/state/GuardsView.test.ts
    - packages/devtools-ui/test/dock/Popover.test.ts

key-decisions:
  - "The count is spelled as the UI-SPEC row spells it, so one requirement reads `Closest: 1 requirements away: …` (the Why not branch line, plan 05's, pluralises; the popover row does not, and the plan's tracer pins the unpluralised text)"
  - "A denied gate whose reading has no branch and no blocker reads `Closest: none.` (the spec row has no blocker sentence to append)"
  - "The no-branch line appends whyNotText.blocker of the first blocker as given, glyph included (`✕` for a held refusal, `!` for an undetermined deny row), per plan 05's follow-up"
  - "closest is set only when the gate's own state is Denied and its decision is in the log; the reading itself decides the rest (NotADenial and Undisclosed give none)"

requirements-completed: []

coverage:
  - id: D1
    description: "A denied gate's popover states how far the closest branch was, and Open in inspector lands on Why not"
    requirement: DVEXP-01
    verification:
      - kind: automated_ui
        ref: "packages/devtools-ui/test/dock/Popover.test.ts#states how far the closest branch was, and Open in inspector lands on Why not"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every closestLineOf arm, and an allowed or unlinked gate, carry the right line or none"
    requirement: DVEXP-01
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/state/GuardsView.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "The popover holds no remedy text, whatever the grant"
    requirement: DVEXP-02
    verification:
      - kind: automated_ui
        ref: "packages/devtools-ui/test/dock/Popover.test.ts#holds no remedy text with the grant given and a policy that has remedies"
        status: pass
    human_judgment: false
  - id: D4
    description: "A long branch label wraps inside the 280px popover with no horizontal overflow"
    requirement: DVEXP-01
    verification:
      - kind: other
        ref: "Popover.test.ts pins the line's qd-wrap class and its rule; the real layout is plan 28's Chromium check"
        status: unknown
    human_judgment: true
    rationale: "happy-dom performs no layout, so only the wrapping rule is asserted"
---

# Phase 124 Plan 18: Lens popover closest branch Summary

**A denied gate's pick popover says in one line how near its closest alternative came, worded in state from `whyNot`, and opens the inspector on Why not.**

## Accomplishments

- `closestLineOf(view: WhyNot)` in `state/GuardsView.ts`: `Denied` with a measured first branch reads `Closest: {k} requirements away: {label}` (k is the first branch's denied-leaf count, so the popover and Why not agree by construction), an unmeasured first branch `Closest: not fully measured: {label}`, no branch `Closest: none. {whyNotText.blocker(first)}` (or `Closest: none.` with no blocker); `NotADenial` and `Undisclosed` give `undefined`.
- `PopoverView.closest` is set by `popoverViewOf` only for a gate in state `Denied` whose decision the log holds. An unlinked denied gate and an allowed gate have none, and the unlinked one keeps `No decision to link: {reason}.`.
- `Popover.tsx` draws `view.closest` as one `<div className="qd-popover-closest qd-wrap" data-testid="qadi-popover-closest">` after the `Why:` block when defined. The word `Closest` is not in the file, and nothing there ranks, words or counts.
- `Open in inspector` on a denied gate lands on the Inspector with Why not selected (plan 16's default), pinned by the tracer test.
- No remedy path exists in the popover. A test with the grant `Granted` over a policy that has remedies asserts the dialog text holds no `remed` substring.

## Task Commits

1. Task 1 (tracer): `697c14f5b` feat(124-18): a denied gate's popover states the closest branch and opens on Why not
2. Task 2: `05bedadd8` test(124-18): the closest line in every popover state, and no remedy in the popover

The tracer gate ran: the end-to-end test and `tsc -b packages/devtools-ui` passed before Task 2.

## Verification

- `pnpm vitest run --project devtools-ui --maxWorkers=6`: 93 files, 1249 tests pass.
- `node scripts/check-house-style.mjs`: 938 files clean. `tsc -b packages/devtools-ui` clean; `tsc -p tsconfig.test.json` reports nothing in the four files; oxlint reports nothing on them.
- Acceptance: `grep -n Closest Popover.tsx` prints nothing; `grep -n closestLineOf GuardsView.ts` prints the declaration and its one use; the GuardsView test names `NotADenial` and `Undisclosed`.
- Mutation check by hand (reverted, not committed): inverting the measured ternary and dropping the gate-state guard made five of the new tests fail.

## Deviations from Plan

### TDD ordering of Task 2

Task 2 is `tdd="true"`, but the plan's Task 1 action prescribes the whole of `closestLineOf` (every arm), so Task 2's behaviours were already implemented when its tests were written and had no RED. Rather than ship a stub in Task 1 only to fail the tests, the tests were checked to bite by temporarily mutating the implementation (above). No `test(...)` commit precedes the `feat(...)` commit for this plan's Task 2.

### Owner-approved expectation changes

None. No existing expectation changed; both modified test files are additions only (`Popover.test.ts` created in `0b252ece5`, `GuardsView.test.ts` in `1baf9b2ae`, both before the phase).

## Known Stubs

None.

## Threat Flags

None. T-124-39 mitigated (no remedy path in the popover; the grant test asserts no `remed` substring). T-124-40 mitigated (the line is `whyNot`'s labels from the redacted entry only; `Undisclosed` gives no line, pinned). No package was installed.

## Issues Encountered

None.

## Notes for later plans

- 124-25: cite for the popover: the line appears only for a gate whose own state is Denied and whose decision is in the log; one requirement reads `1 requirements away` by the UI-SPEC row; no branch and no blocker reads `Closest: none.`; a blocker is drawn as `whyNotText.blocker` gives it, glyph included.
- 124-27: no public name was added; `closestLineOf` is a `state/` export of the island, not part of a package barrel (it is not listed in the island's public surface).
- 124-28 (Chromium): look at the closest line's wrap at 280px with a long branch label; happy-dom cannot.

## Next Phase Readiness

Ready for the next plan. DVEXP-01 and DVEXP-02 are not marked complete here, per the owner's rule.

## Self-Check: PASSED

- Modified files exist; commits `697c14f5b` and `05bedadd8` are ancestors of HEAD.
- `commits: 2` is measured from the persisted ledger (`95033dd76..HEAD`).
