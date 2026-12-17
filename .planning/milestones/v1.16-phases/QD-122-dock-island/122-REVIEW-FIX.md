---
phase: QD-122-dock-island
fixed_at: 2026-12-06T00:00:00Z
review_path: .planning/phases/QD-122-dock-island/122-REVIEW.md
iteration: 1
findings_in_scope: 59
fixed: 55
skipped: 4
blocked: 0
status: partial
---

# Phase QD-122: Code Review Fix Report

**Fixed at:** 2026-12-06
**Source review:** .planning/phases/QD-122-dock-island/122-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: all 59 (critical, warning and info), fixed in four sequential `gsd-code-fixer` passes in the main checkout: pass 1 `packages/devtools-ui` (A, B1), pass 2 the model, core, react and effect-ui (B2), pass 3 examples, scripts and spec (C), pass 4 the two findings blocked on the owner plus two orchestrator follow-ups (OF-01, OF-02).
- Fixed: 55
- Skipped: 4 (IN-09, IN-38, IN-40, IN-41)
- Blocked: none. WR-12's remainder and WR-65 were blocked in passes 1 and 2 and fixed in pass 4 after the owner approved them.

**Owner decisions (2026-12-06, AskUserQuestion):** WR-07 delete the redundant fade rule and its pins; WR-01..WR-06 update only the stylesheet pins those fixes make false; WR-60 remember re-decided gates by gate key plus decision id, ADR-QD-240 unchanged; WR-12 remove the placeholder strip readings and update the two six-item pins; WR-65 the server-time baseline rule, with its pins and BEH-QD-947. Every other pin stayed unchanged unless made false by construction from one of these, and each such change is recorded in the pass details.

**Decided autonomously by the orchestrator:** WR-10/WR-11 move wording, counting and bounds to `src/state/` with byte-identical output; WR-13 the fixer kept the second `scrollIntoView` and named both in AGENTS.md §13; WR-61 export `CallRow`; WR-90..WR-96 and IN-97..IN-101 as recorded in pass 3; OF-01 the Inspector status glyph gets a text alternative; OF-02 the website's merge-gate total reads 32.

**Human verification flagged:** WR-65's baseline: a call sharing the baseline's millisecond reads as already there, and calls made after the connection opened but before the first reading arrived fall into the baseline.

## Fixed Issues

### WR-01: Focus ring is clipped on every tab and rail item (audit claim confirmed)

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-02: The tabpanel's focus ring is clipped on three sides by `.qd-dock-body`

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-03: `.qd-ink--deny` uses weight 700, which the contract forbids (audit claim confirmed)

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-04: Heading line height, label weight and header tracking depart from the UI-SPEC (audit claim confirmed)

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-05: The spacing scale is declared and read twice; `.qd-guard-line` is off-scale (audit claim confirmed)

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-06: `.qd-flash`, `@keyframes qd-flash` and `--qd-flash-color` are dead CSS (audit claim confirmed)

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-07: Redundant `transition: opacity` rule and its reduced-motion pins (owner-approved 2026-12-06)

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-08: `unmount` is not idempotent; a stale handle deletes a newer mount's record

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-09: `DevtoolsHandle.configure` accepts `shell` and silently ignores it

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-10: Renderer words and composes sentences in `dock/`, against §13b and the files' own headers

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-11: Counting and bounds decided in the renderer

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-12: Three status-strip items are permanent placeholders, and "no redaction stated" can be false

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-13: A second `scrollIntoView` call in `dock/`, against AGENTS.md §13

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-14: `invalidate` and the explorer commands are passed straight to `onClick`

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-15: The polite live region stays silent for a repeated identical summary

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-16: A defect after the model accepts its inputs is swallowed; `mountDevtools` returns a live-looking handle with no dock

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-30: `mountDock`'s `afterEach` unmounts outside `act`, which causes about 600 of the act warnings (the known Panels item)

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-31: Gate-registry writes made outside `inAct` re-render the Strip, Toolbar, QuestionsPanel, Log and DecisionGrid out of act

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-32: The "no listener is left behind" test (T-122-35) compares call counts, not the listeners that are still registered

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-33: The seven DOM verdict-treatment cases still claim what the originals did, but two assertions are weaker than the deleted ones

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-34: Fixed sleeps, tick counts and single-flush waits stand in for waiting on a condition, and the negative cases can pass vacuously under load

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-35: `HostKinds.test.tsx` spawns a child process while collecting the file

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-36: Cleanup of hand-mounted docks and mocks sits at the end of the test body, so one failure leaks state into the following tests of the same file

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-60: Effect UI gates never flash on a re-decision, because each decision change re-registers under a fresh id

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-61: `CallRow` is named by a public type but is not exported

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-62: Doc comments still call newly public names "package-private" / "out of the barrel"

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-63: Doc comments name a removed dock, panels, lens and `theme.ts` in `@qadi/devtools`

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-64: `withoutId` takes `string`, so a new `GateState` silently reads as `Unreported`

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-65: `ForeignLog` compares a remote process's wall clock with this page's clock

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-66: The unkeyable-hash sentinel is duplicated between core's `GateRegistry` and `PolicyCatalog`

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-90: `devtools-ui-renderer` sink token set is incomplete, and what it covers is bypassable by form

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-91: Plan 28 and plan 30 renumbering left stale step and gate references in prose that the checker did not catch

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-92: `check-dod-table.mjs` check 3 cannot detect most stale references, so "236 references resolve" is a false assurance

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-93: `devtools-ui-imports` test rows are looser than AGENTS.md section 13b states

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-94: The packed-island probe in check 3d decides by fixed 100 ms sleeps

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-95: The a11y spec reads only `violations`, so axe's "needs review" results are discarded, and WCAG 2.2 is not requested

**Status:** fixed (see the pass details below for the commit and what changed)

### WR-96: `spec/decisions/index.yaml` still says ADR-QD-240 was amended so that "a registered gate renders a marker", which ADR-QD-243 Rev 1.2 reversed

**Status:** fixed (see the pass details below for the commit and what changed)

### IN-01: Doc comments name things that no longer exist or lean on "today"

**Status:** fixed (see the pass details below for the commit and what changed)

### IN-02: `open()` does not close its scope when acquisition throws

**Status:** fixed (see the pass details below for the commit and what changed)

### IN-03: The flash fiber's wake queue grows while flashes overlap

**Status:** fixed (see the pass details below for the commit and what changed)

### IN-04: `newest.current` is written during render

**Status:** fixed (see the pass details below for the commit and what changed)

### IN-05: The popover does not follow its guard on scroll or resize

**Status:** fixed (see the pass details below for the commit and what changed)

### IN-06: Duplicated helpers

**Status:** fixed (see the pass details below for the commit and what changed)

### IN-07: `QadiDevtools` forwards `configure` on every parent render

**Status:** fixed (see the pass details below for the commit and what changed)

### IN-08: Closed-by-construction lists that are not closed

**Status:** fixed (see the pass details below for the commit and what changed)

### IN-37: "Draw one component alone into a host" is written three times, each with the unmount defect

**Status:** fixed (see the pass details below for the commit and what changed)

### IN-39: The module comments of `src/react/index.ts` and `src/effect-ui/index.ts` say each wrapper is a separate entry so a host "does not load React" or "does not load `effect/ui`", but the root pulls React in anyway

**Status:** fixed (see the pass details below for the commit and what changed)

### IN-42: Two negative checks lean on optional chaining for the step that triggers the effect

**Status:** fixed (see the pass details below for the commit and what changed)

### IN-60: `firstSentence` returns the empty string when the text has no `". "`

**Status:** fixed (see the pass details below for the commit and what changed)

### IN-61: Small convention and robustness points in the model

**Status:** fixed (see the pass details below for the commit and what changed)

### IN-97: `check-dod-table.mjs` needs a hand-edited word list for every added step, and the failure message does not say so

**Status:** fixed (see the pass details below for the commit and what changed)

### IN-98: `TYPES_ONLY_ROOTS` is an empty map with a "checked in both directions" claim

**Status:** fixed (see the pass details below for the commit and what changed)

### IN-99: `stryker.devtools-ui.mjs` and its DoD row still tolerate patterns that match no file, after every named file exists

**Status:** fixed (see the pass details below for the commit and what changed)

### IN-100: Documentation lags the plain-page example and `effect-ui-imports` widening

**Status:** fixed (see the pass details below for the commit and what changed)

### IN-101: The Effect UI example's whole-server decision stream is guarded by a permission any visitor can obtain

**Status:** fixed (see the pass details below for the commit and what changed)

## Skipped Issues

### IN-09: Remaining UI-audit Stylesheet claims, verified

**Status:** skipped: the finding needs no fix of its own; the follow-ups it lists (forced-colours rules for the selected row, aria-pressed, tab underline, verdict tags and strip dots; a hover state for `.qd-tab` and `.qd-row--body`) stay as a UI polish follow-up, since CSS pin changes were approved only for WR-01..06.

### IN-38: `effect: catalog:peerUi` makes `~4.2.0` a required peer for every host, though only the optional `./effect-ui` subpath uses `effect/ui`

**Status:** skipped: documented decision: `effect: catalog:peerUi` is the island's recorded peer range.

### IN-40: The package's `test` script does not work from the package directory

**Status:** skipped: investigated, no clear small fix: the per-package `vitest run` fails 46 of 78 files from the package directory in eleven packages alike, while the root project run passes; cause in `@effect/vitest` resolution not found.

### IN-41: Several suites assert whole `outerHTML` strings and the stylesheet's declarations verbatim, so they pin the implementation

**Status:** skipped: deliberate characterisation pins, kept.

## Pass details

The four fixers' own reports, verbatim except that headings are demoted so the ledger reads only the sections above.

### Pass 1: packages/devtools-ui (A, B1)


# Phase QD-122: Code Review Fix Report, part 1

**Verification ran in the main checkout** (`workflow.use_worktrees` is false; no worktree was created, no recovery sentinel was written). The gate numbers are reproducible from the tree as committed.

#### Gates (after the last commit, host loaded, `--maxWorkers=6`)

| Gate | Exit | Result |
| ---- | ---- | ------ |
| `pnpm typecheck` | 0 | clean |
| `pnpm exec vitest run --project devtools-ui --maxWorkers=6` | 0 | 78 files, 1065 tests passed |
| `pnpm exec vitest run --project devtools --maxWorkers=6` | 0 | 100 files, 2166 tests passed |
| `node scripts/check-house-style.mjs` | 0 | 877 files clean |
| `pnpm test:tstyche` | 0 | 1308 assertions passed, 6 skipped |
| `pnpm lint` | 0 | clean (warnings only from untracked `.codex/`, not mine) |
| `pnpm circular` | 0 | no cycle |

Act notices in the devtools-ui run fell from about 684 to 7.

#### Commits (in order)

| Sha | Findings |
| --- | -------- |
| `b5d6397b6` | WR-01 to WR-07 |
| `d0d90c1c2` | WR-08, WR-09, WR-16 |
| `8b43dc4b8` | WR-10, WR-11, WR-12 (part), WR-13, WR-14, IN-06 (and the `records.ts` split for WR-31) |
| `7d0457367` | WR-15 |
| `c8f2994ff` | WR-30 to WR-36, IN-37, IN-42 |
| `5aeb07899` | IN-02, IN-03 |
| `ce18eea15` | IN-01, IN-04, IN-05, IN-07, IN-08 |
| `6bb0ebbcb` | IN-39 |

Several findings share files, so some commits bundle more than one id; each id is named in its commit subject.

#### Fixed Issues

#### WR-01: Focus ring is clipped on every tab and rail item
fixed, `b5d6397b6`. Owner-approved stylesheet pin update: the clipped-ring declarations changed, and the pins that asserted them were updated to the new text.

#### WR-02: The tabpanel's focus ring is clipped on three sides by `.qd-dock-body`
fixed, `b5d6397b6`. Owner-approved pin update (same commit).

#### WR-03: `.qd-ink--deny` uses weight 700
fixed, `b5d6397b6`. Now 600. Owner-approved pin update.

#### WR-04: Heading line height, label weight and header tracking depart from the UI-SPEC
fixed, `b5d6397b6`. Heading line-height 1.2, label 600, header tracking 0.05em. Owner-approved pin update.

#### WR-05: The spacing scale is declared and read twice; `.qd-guard-line` is off-scale
fixed, `b5d6397b6`. Rules read `var(--qd-space-*)`. The pins in PanelStyles, ShellStyles, Popover, Simulator, TimelineNotice and Overlay that expected literal px values were updated to the token form (owner-approved, WR-05 is in the approved WR-01..06 range).

#### WR-06: `.qd-flash`, `@keyframes qd-flash` and `--qd-flash-color` are dead CSS
fixed, `b5d6397b6`. Removed with the flash pins in `Stylesheet.test.ts` (owner-approved).

#### WR-07: Redundant `transition: opacity` rule and its reduced-motion pins
fixed, `b5d6397b6`. Rule, its reduced-motion clause and their pins deleted (owner-approved 2026-12-06).

#### WR-08: `unmount` is not idempotent; a stale handle deletes a newer mount's record
fixed, `d0d90c1c2`. Test-first: the red test leaked a mount and cascaded into a second failure, which also demonstrated WR-36.

#### WR-09: `DevtoolsHandle.configure` accepts `shell` and silently ignores it
fixed, `d0d90c1c2`. `ShellSessions.configure` and `lensControl` apply a shell change. Test-first.

#### WR-10: Renderer words and composes sentences in `dock/`
fixed, `8b43dc4b8`. Wording, plurals, counts, truncation and the lens and highlight rules moved to `state/Words.ts`, `state/WhatIfView.ts`, `GuardsView.ts`, `Shell.ts`, `StatusStrip.ts`, `LogRow.ts`, each tested there (new `Words.test.ts`, `WhatIfView.test.ts`, additions to the state tests). Rendered output is byte-identical (the existing outerHTML goldens pass unchanged).

#### WR-11: Counting and bounds decided in the renderer
fixed, `8b43dc4b8`. Same move as WR-10.

#### WR-13: A second `scrollIntoView` call in `dock/`, against AGENTS.md section 13
fixed, `8b43dc4b8`. The review offered "remove it or update section 13". A test that scrolls the focused tab into view pins the second call (`Shell.tsx`, on a tab's focus, `block: "nearest"`), and removing it would change a pinned expectation (not approved), so AGENTS.md section 13 now names both calls (`dock/panels/QuestionsPanel.tsx` and `dock/Shell.tsx`). Only AGENTS.md outside `packages/devtools-ui/` was touched.

#### WR-14: `invalidate` and the explorer commands are passed straight to `onClick`
fixed, `8b43dc4b8`. Handlers take no event.

#### WR-15: The polite live region stays silent for a repeated identical summary
fixed, `7d0457367`. Test-first. The test "changes nothing in a 3 s window with no record" pins the quiet-tick behaviour, so the region is emptied only immediately before re-announcing an identical sentence; the quiet tick is untouched.

#### WR-16: A defect after the model accepts its inputs is swallowed
fixed, `d0d90c1c2`. Mount defects surface. Test-first.

#### WR-30: `mountDock`'s `afterEach` unmounts outside `act`
fixed, `c8f2994ff`. `mountDock` and the new shared `test/dock/draw.ts` unmount inside `act`; about 684 act notices became 7.

#### WR-31: Gate-registry writes made outside `inAct` re-render out of act
fixed, `c8f2994ff` (with the `test/support/records.ts` split in `8b43dc4b8`). Registrations run in `inAct`; the new `test/support/within.ts` and `records.ts` keep `act` off the Effect UI tests.

#### WR-32: The "no listener is left behind" test compares counts
fixed, `c8f2994ff`. `Lifecycle.test.ts` now tracks the live set keyed by type, listener identity and capture flag, and asserts it is empty. This strengthens an assertion, not a pinned value.

#### WR-33: Verdict-treatment assertions are weaker than the deleted ones
fixed, `c8f2994ff`. The error verdict's border and text colour are asserted to be `var(--qd-warn)`, and a new case checks that allow, deny and error resolve to three different colours in both the dark and light token sets (strengthening only).

#### WR-34: Fixed sleeps stand in for waiting on a condition
fixed, `c8f2994ff`. C4 (Simulator) waits on a latch and an `asked` flag then ordered scheduler turns; L2 and K1 (Lifetimes) end by unmounting and waiting for the close or release instead of sleeping.

#### WR-35: `HostKinds.test.tsx` spawns a child process while collecting the file
fixed, `c8f2994ff`. The wrapper scan runs in `beforeAll`.

#### WR-36: Cleanup sits at the end of the test body
fixed, `c8f2994ff`. Hand-mounted docks release in `afterEach`; the Effect UI `mountPage` registers its own finalizer; the `Driver.test.ts` click listener takes an `AbortSignal` removed with the test scope; `Mount.test.ts` cleans up.

#### IN-01: Doc comments name things that no longer exist or lean on "today"
fixed, `ce18eea15`. The dead `react/Lens.ts` path and "the old dock" and "today's" wording replaced with the former `DevtoolsDock`'s wording, in the eleven files the finding names plus `Tokens.ts`.

#### IN-02: `open()` does not close its scope when acquisition throws
fixed, `5aeb07899`. Test-first: a throwing `addEventListener("keydown")` left the overlay host on the page; the scope is now closed before rethrowing.

#### IN-03: The flash fiber's wake queue grows while flashes overlap
fixed, `5aeb07899`. `Queue.sliding(1)`.

#### IN-04: `newest.current` is written during render
fixed, `ce18eea15`. The anchor is state adjusted while rendering (React's documented pattern), so a discarded render commits nothing. Chosen over adding a field to `GridFollow.Anchored`, because the `GridFollow.Anchored({ key })` value pins in `GridSession.test.ts` and `Grid.test.ts` are not approved to change.

#### IN-05: The popover does not follow its guard on scroll or resize
fixed, `ce18eea15`. Test-first (red: the spot stayed at `128px` after a scroll). The popover's layout effect re-places it on `scroll` (capture) and `resize`, with an `AbortController` cleanup.

#### IN-06: Duplicated helpers
fixed, `8b43dc4b8`. One `resourceText` and one `formatCount` in `state/Words.ts`.

#### IN-07: `QadiDevtools` forwards `configure` on every parent render
fixed, `ce18eea15`, comment only: the code comment now says the props object is compared by identity and a new object reaches `configure`, which compares per field. The spec line (`spec/behaviors/36-devtools-island.md:869`, "a render that changed nothing configures nothing") is outside this slice and is left for the spec pass.

#### IN-08: Closed-by-construction lists that are not closed
fixed, `ce18eea15`. `VERDICT_OPTIONS` and `CLOCKS` come from a `Record`-closed position table through the new `inOrder` helper in `state/Words.ts` (tested), so a member added to the union is a compile error.

#### IN-37: "Draw one component alone into a host" is written three times
fixed, `c8f2994ff`. One `test/dock/draw.ts`, which unmounts inside `act`.

#### IN-39: Wrapper-entry comments claim the root avoids React
fixed, `6bb0ebbcb`. `src/react/index.ts` and `src/effect-ui/index.ts` now say React is loaded by the dock's renderer in every entry and only `effect/ui` is kept out of the root and React entry.

#### IN-42: Two negative checks lean on optional chaining
fixed, `c8f2994ff`. The Guards highlight check and the Shell tab clicks now look the element up with a throwing query and assert the click took effect (`aria-selected`).

#### Blocked

#### WR-12: Three status-strip items are permanent placeholders
blocked: needs owner approval (for the remaining part). Done in `8b43dc4b8`: `erased`, `wiring` and `portCalls` are now fed from the model, so "no redaction stated" is no longer false when records state erased classes. Remaining: the review also asks to "remove or wire" the placeholder items. The strip still has six items because two pins assert exactly that: `test/state/StatusStrip.test.ts:155` ("is one ordered list of six items") and `test/dock/Shell.test.ts:477` ("shows the six items of stripItems in order"). Removing an item would change both expectations from six to fewer. If the owner wants the unreachable `sink unknown` and `port calls unknown` items removed, those two counts change.

#### Skipped Issues

#### IN-09: Remaining UI-audit Stylesheet claims, verified
skipped: the finding states "No fix needed in this review beyond the audit's own recommendations", and CSS pin changes are approved only for WR-01..06. Forced-colours rules for the selected row, `aria-pressed` fill, tab underline, verdict tag fills and strip dots; the decorative `.qd-strip-dot--absent` colour; and a hover state for `.qd-tab` and `.qd-row--body` stay as a follow-up.

#### IN-38: `effect: catalog:peerUi` makes `~4.2.0` a required peer
skipped: documented decision (per orchestrator).

#### IN-40: The package's `test` script does not work from the package directory
skipped: investigated, not a clear small fix. Findings: `pnpm exec vitest run --root ../.. --project devtools-ui <filter>` from the package directory works for a filtered subset, but the same command unfiltered, and `pnpm --filter @qadi/devtools-ui test` with the script changed to the same form, still fail the same 46 of 78 files with `TypeError: Cannot read properties of undefined (reading 'config')`. So the cause is the working directory, not the project selection, and pointing the script at the root project does not repair it. Ten other packages share the identical `"test": "vitest run"` script, so a one-package change would also diverge from them. I reverted my script edit; `package.json` is unchanged. Underlying `@effect/vitest` resolution cause not found.

#### IN-41: Suites assert whole `outerHTML` strings and the stylesheet's declarations verbatim
skipped: deliberate characterisation pins (per orchestrator); not changed.

---

_Fixed: 2026-12-06_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_


### Pass 2: model, core, react, effect-ui (B2)


# Phase QD-122: Code Review Fix Report, part 2 (group B2: devtools, core, react, effect-ui)

Slice: WR-60..WR-66, IN-60, IN-61. Gates ran in the main checkout (no worktree), after the last commit:
`pnpm typecheck` 0, `pnpm exec vitest run --project devtools --project core --project react --project effect-ui --project devtools-ui --maxWorkers=6` 0 (367 files, 8842 tests), `node scripts/check-house-style.mjs` 0, `pnpm test:tstyche` 0, `pnpm lint` 0 (warnings only, none in touched files), `pnpm circular` 0, `pnpm spec:api` 0.

#### WR-60: Effect UI gates never flash on a re-decision, because each decision change re-registers under a fresh id

fixed (0 requires human verification: logic) — commit 78a566902 (type pin follow-up in 74a1394ec)

Owner-approved 2026-12-06: ADR-QD-240's re-register-on-change rule stays; `GateRegistration` is untouched. `redecidedGates` now remembers, per gate key (`gateKeyOf`, falling back to `id:<instance id>` for an unkeyable gate), the set of decision ids its present gates held. A gate flashes (by its current instance id) when it holds a decision id its key's memory does not hold. A set, not one id, because two guards on one policy and resource share a key and could otherwise flash each other on every call. Added tests: an Effect UI gate re-registered under a new instance id with a new decision id flashes as the new instance; the same decision id does not flash; two same-key guards with different ids flash nothing on a re-read; an unkeyable gate is held by its instance id. `@qadi/devtools-ui`'s `Driver.ts` only changed its memory type.

Pins changed as following from this owner decision (all instance-id keying by construction):
- `Redecided.property.test.ts`: gates now ask of their own resource (one policy on one resource is one key), and "memory is a subset of present gates" became "no more than the present gates", since the memory keys are no longer instance ids.
- `GateLink.test.ts` flash examples: `holding` gives each gate its own resource; two examples that hand-built a memory map by instance id now build it through a first call; one assertion read the memory by instance id.
- `surface.tst.ts`: the type of `redecidedGates`' memory is `ReadonlyMap<string, ReadonlySet<string>>` (committed with WR-61, same file).
- `spec/overview.md` row and `.changeset/devtools-dock-moves-to-island.md` describe the key-held memory.

#### WR-61: `CallRow` is named by a public type but is not exported

fixed — commit 74a1394ec

Orchestrator guidance applied: `CallRow` in the barrel type group (name order), a `spec/overview.md` row (`PortCardRow`, `CardTone`, `CallRow`), a `surface.tst.ts` import, re-export and a type pin, the changeset list, and the `Extract<...>` workaround dropped from the devtools-ui `ServicesPanel.test.ts`. `spec/overview.md` revision and change-history line not bumped (left to the spec pass; gate 13 passes).

#### WR-62: Doc comments still call newly public names "package-private" / "out of the barrel"

fixed — commit 269833504

`StopLedger.ts`, `HydrationView.ts`, `ExternalStore.ts`, `Inspect.ts` (`readOutcome`) and `PortCards.ts` now say which names are public (ADR-QD-241/242) and which stay internal (`hydrationView`, `portCards`, the store helpers).

#### WR-63: Doc comments name a removed dock, panels, lens and `theme.ts` in `@qadi/devtools`

fixed — commit 3aa32ac43

`index.ts`, `react/index.ts` and `DockModel.ts` reworded as the review suggests.

#### WR-64: `withoutId` takes `string`, so a new `GateState` silently reads as `Unreported`

fixed — commit 1407ad23a (requires human verification: logic)

Typed as `GateState`. Not a `Match.type<GateState>()` with `Match.exhaustive`, because a registry from a newer core can hand a state outside the union at runtime, and `GateLink.test.ts` pins that case as `Unreported`; an exhaustive match would throw there. It is a closed `{ [S in GateState]: () => GateDecisionLink }` row table (AGENTS.md section 5a's table form, as `FieldLattice.ts`) read through `Object.hasOwn`, so a sixth state is a compile error and an unknown string stays fail-closed `Unreported`.

#### WR-65: `ForeignLog` compares a remote process's wall clock with this page's clock

blocked: needs owner approval. Doc-only part committed (83b1bff84): the `foreignOf` comment states the skew limit.

Every single-clock rule changes a pinned expectation, so none was applied:
- (a) Baseline: record the newest `at` already in the elsewhere reading when it is first handed over after the connection opens, and count only calls above it. Needs a new stored value (in `SilenceState` or beside it), replaces `ExplanationInput.connectedAt`'s meaning, and breaks the pins `Explanation.test.ts` 296-300 ("999 is old, 1000 is foreign"), the `connectedAt: 1_000` inputs of the ForeignLog block, the `{ connectedAt, silentSince }` deep-equals at 693-731, and the DockModel test at 518. It also loses calls made before the reading first arrives.
- (b) Call-count delta: remember the elsewhere reading's call count at window start and compare later counts. Same new state and the same pins, plus the reading's `calls` is capped, so a delta can stall.
- (c) Only state the limit (done in the code comment), which leaves the card text and the `spec/behaviors/36-devtools-island.md` rule as written; the card text is pinned by `Explanation.words.test.ts` and was not touched.
Recommendation: (a), with the pins above rewritten and BEH-QD-947's "since the connection opened" reworded by the spec pass.

#### WR-66: The unkeyable-hash sentinel is duplicated between core's `GateRegistry` and `PolicyCatalog`

fixed — commit 0bba4f131

`UNKEYABLE_HASH` is exported from `PolicyCatalog.ts` (not the barrel) and imported by `GateRegistry.ts` in its existing single-line `PolicyCatalog.ts` import; `gate-registry-leaf` holds (house-style 0).

#### IN-60: `firstSentence` returns the empty string when the text has no `". "`

fixed — commit 897797020

Returns the whole text when there is no `". "`. Exported from `Explanation.ts` (not the barrel) so a test pins it; the test covers a two-sentence text, a one-sentence text with no trailing space and a text with no full stop.

#### IN-61: Small convention and robustness points in the model

fixed — commit ca9d2b3db

`watchConnections` is `Effect.fn("qadi.devtools.watchConnections")`, with the now unused `Scope` type import dropped (the requirement is inferred). In `DockModel.ts` the rail's `railDeclared` is assigned after `catalogueOf` returns. No new test: the reorder is not observable without a throwing `catalogueOf`, and the existing derived-store contract tests pass.

---

_Fixed: 2026-12-06_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_


### Pass 3: examples, scripts, spec (C)


# Phase QD-122: Code Review Fix Report, part 3 (group C: examples, scripts, root config, spec)

Slice: WR-90 to WR-96, IN-97 to IN-101, plus the two items earlier passes left for the spec pass (IN-07's spec line, and the `spec/overview.md` revision for pass 2's `CallRow` and `redecidedGates` edits). Worktrees are disabled in this repo (`workflow.use_worktrees: false`), so every commit is on `devtools` directly. All decisions below were taken autonomously on the orchestrator's guidance. `.planning/config.json` is untouched and uncommitted, as are the untracked files.

#### Fixed Issues

#### WR-90: `devtools-ui-renderer` sink token set is incomplete, and what it covers is bypassable by form
fixed, `527df1eec`.
- Tokens added: `setHTMLUnsafe`, `parseHTMLUnsafe`, `srcdoc`, `createContextualFragment`, the `runSync` family (`runSync`, `runSyncExit`, `runSyncWith`, `runSyncExitWith`), and `document.write` / `document.writeln` on a `document` receiver (also `globalThis.document`).
- Forms closed: quoted and computed object-literal keys (`{ "innerHTML": s }`, `{ ["outerHTML"]: s }`), and a string argument of `Reflect.*`, `set`, `defineProperty`, `getOwnPropertyDescriptor` or `setAttribute` (`Reflect.set(el, "innerHTML", s)`, `el.setAttribute("srcdoc", s)`).
- Plants: one per new token and per new form, including the template-literal index the review found unpinned, plus one negative plant (`stream.write`, a quoted `textContent`, `Reflect.get(el, "id")`, `setAttribute("class", ...)`, `map.set("srcdocs", ...)`) that must name nothing.
- `packages/devtools-ui/src` scans clean.
- AGENTS.md section 13b, the rule's header comments and the scan's header are updated. INV-QD-478's text is generic ("no HTML-string sink") and needed no edit.
- Not read, stated in the scan header: an alias of a sink, a key built at run time, and `document["write"]`.

#### WR-91: stale step and gate references (with IN-100)
fixed, `46ceb8191`.
- Every reference in the review's list is corrected to the current table, and each now names its command (AGENTS.md section 15): the DoD prose, `check.yml`, CONTRIBUTING, `spec/roadmap.md` (including "thirty-two" and the website, surface-diff and criteria step numbers), ADR-QD-037, 056, 093, 098 and 206, `apps/website/src/pages/compliance.astro`, and `apps/website/PRODUCT.md`.
- Step 17 (plain-page) gets its paragraph beside steps 15 and 16. It cites CCR-QD-547, the CCR whose DoD revision added the row; the earlier draft's invented number was removed before commit.
- Not rewritten: CCR rows, change-history cells, and the dated "Correction (revision ...)" blocks in ADR-QD-025 (the checker now treats those as history).
- Spec bookkeeping: CCR-QD-549 is reserved with `scripts/next-id.mjs` and registered in `spec/README.md`; each edited spec document is bumped with `scripts/spec-revise.mjs`.
- IN-100 (same commit): CONTRIBUTING lists the plain-page example under Playwright and in "Where to look". The `check-house-style.mjs` header lists the examples of steps 15, 16 and 17. AGENTS.md section 13a names the five-package `effect-ui-imports` rule. The rule's own header already said five packages.

#### WR-92: `check-dod-table.mjs` check 3 cannot detect stale references
fixed, `1a52efd34`.
- A step is identified only by tokens no other step has: its script, its `pnpm <alias>`, its `pnpm --filter` package name and its workspace directory, and `stryker.config.mjs` for the bare `stryker run`. Shared words (`pnpm`, `stryker`, `mutation`, `example`, `tsc`) identify nothing.
- A table row is judged alone, not as one paragraph.
- `steps 19 and 20` and `steps 5, 6` lists are now read, where only the first number was.
- The scan now covers `apps/website/src`, the website `README.md` and `PRODUCT.md`, and every example and package README.
- Check 4 also checks the roadmap's "**thirty-two** numbered steps".
- **Proof.** On the pre-fix tree, the old script (extracted from `HEAD` into `scripts/.old-dod-check.mjs`, then deleted) printed `32 step(s) match pnpm check, 236 reference(s) resolve` and exited 0. The new script on the same tree reported 42 drifts, among them `definitions-of-done.md:48` ("scored by step 17"), `CONTRIBUTING.md:169`, `056-audit-companion-package.md:291`, `093-a-decision-is-read-once.md:104`, `206-hydration-is-tested-through-its-plan.md:148`, `compliance.astro:585` and `PRODUCT.md:13,50`. After WR-91 it resolves 225 references and exits 0.
- **Still not catchable (limits of any token approach):**
  - A paragraph that names both the right and the wrong step passes. The DoD "Step 18 is new here" paragraph (devtools) passed that way and was found by hand.
  - A range such as `steps 18–26` only needs one member named. The `check.yml` "steps 17–25" comment was fixed by hand.
- No true stale reference known to me remains in the scanned files. One class is outside the checker and left: `apps/website/src/data/landing-content.js:140` ("24 / 24" merge gates passing) and `apps/website/PRODUCT.md:50` ("24 total merge gates") state a total, not a step reference. The real total is 32. I did not change marketing figures outside the slice, so the owner should decide that wording.

#### IN-97: `WORDS` list needs a hand edit for every added step
fixed, `6823f19e3`. The count is written in words by a small converter (0 to 99), so a new step is a README edit only. The check fails with a clear message past 99.

#### WR-93: `devtools-ui-imports` test rows are looser than section 13b
fixed, `0ed1f37fb`. I narrowed the code to match section 13b (and tightened the section's wording, since 13b was ambiguous about the react-dom client).
- `DEVTOOLS_UI_TEST_EXTRAS` is deleted. A test directory with no row of its own follows its source directory's row and gains nothing. `effect/ui/testing` and `effect/ui/html*` are reachable only from `test/effect-ui/` and `test/host-kinds/`. `@testing-library/*` is reachable only from `test/react/` and `test/host-kinds/`.
- `test/react/` now reaches `react`, `react-dom/client` and `@testing-library/react` and nothing else of either package (`react-dom/server` and `react/jsx-runtime` are refused).
- No existing test file failed the tightened rule (877 files clean), so no import moved. Eleven plants are new or flipped. The two plants that said the extras allow `effect/ui/testing` and `effect/ui/html/testing` in a generic test now say refused. These are the rule's own self-test, not a package test pin.

#### WR-94: packed-island probe decides by fixed 100 ms sleeps
fixed, `039011d17`. The probe polls each condition (pill present, region present, seven tabs, unmount empty) with a 5 s deadline and 20 ms steps, and reports what it last saw.
- The same commit fixes a pass-2 regression found while verifying: the packed consumer fixture called `redecidedGates(new Map([[gate.id, "e-0"]]), ...)` with the old memory shape, and `pnpm spec:package` failed on a type error after WR-60 changed the memory to a map of sets keyed by gate key. The fixture now builds the memory by calling `redecidedGates` once. The claim it asserts is unchanged.

#### WR-95: a11y spec reads only `violations`, and WCAG 2.2 is not requested
fixed, `b6d1999ef`. I ran the spec: it uses port 3231 and the example's own `vite preview` only, and I never touched 3211.
- `wcag22aa` is added to the tag list. It found no violation.
- `incomplete` results now fail the scan unless a row of `INCOMPLETE_ACCEPTED` names the rule, a target fragment, axe's words, and a reason.
- Measured on 2026-12-06 in both schemes, the only `incomplete` results are:
  - `color-contrast` on virtualised grid cells. Axe reports them overlapped, partially obscured, or "too short" (the `ms` digits). The dock's colour pairs are computed from its tokens by `theme.contrast.test.ts`.
  - `color-contrast` on the Lens button's `aria-hidden` glyph, and on the Inspector's `.qd-node-mark`. Axe says "only non-text characters".
  - `label-content-name-mismatch` on the "Collapse to pill" button, whose visible content is the symbol `—`.
- Each accepted row carries its reason. Final run: 7 passed, including the 3 that were failing before the rows existed. Typecheck passes.
- **Open for the owner:** the status mark (tick, cross, dot) is a non-text glyph that is not `aria-hidden`. Whether a screen reader is told the status is a separate question that this rule does not answer, and I did not claim it does.

#### WR-96: decisions index still says ADR-QD-240 renders a marker
fixed, `32eb5a3e5`. The `index.yaml` status, ADR-QD-240's status row and its Note, and ADR-QD-243's Decision lead sentence now say the marker was not built (ADR-QD-243 Rev 1.2, the owner's choice `unlocatable-effect-ui`). ADR-QD-240 is at Rev 1.4 and ADR-QD-243 at Rev 1.3. `spec-revise --check` and `verify-traceability.sh --strict` pass.

#### IN-98: `TYPES_ONLY_ROOTS` is an empty map (necessity finding)
fixed, `fb6fa6b59` (requires human verification: it removes code). The map, its comment and the dead branch are deleted. The check is `!Number.isInteger(total) || total === 0`, as before for every package. `pnpm spec:package` passes.

#### IN-99: the devtools-ui mutation config tolerates patterns that match nothing (necessity finding)
fixed, `549b38b8d` (requires human verification: it removes code and adds a check).
- The tolerance sentence is gone from `stryker.devtools-ui.mjs`, and "as they land" is gone from DoD row 26 and the step-26 paragraph.
- `check-dod-table.mjs` check 2 now fails when a `mutate` pattern of any configuration matches no file. I proved it by mistyping `ToggleKey.ts` in a scratch edit: it reported `the mutate pattern ... matches no file, so step 26 mutates less than it names`. The edit was reverted.
- DoD is at Rev 1.33.

#### IN-100: documentation lags the plain-page example and `effect-ui-imports`
fixed in `46ceb8191` (see WR-91).

#### IN-101: Effect UI example's decision stream is guarded by a permission any visitor can obtain
fixed, `0e765c224`. The example README now says the guard is only as strong as the session: the demo grants `devtools:read` to any visitor who posts `{"user":"editor"}`, and a real app puts authentication in front of `/__decisions`.

#### Left for the spec pass by earlier passes: IN-07 spec line and the `spec/overview.md` revision
fixed, `7de34740e`. `ce18eea15` only changed a code comment: `QadiDevtools` compares its props object by identity, so the same object configures nothing and a parent that re-renders hands a new object, so `configure` runs and compares per field. The BEH requirement (`spec/behaviors/36-devtools-island.md`) now says exactly that, and its "a render that changed nothing configures nothing" clause is gone (36-devtools-island.md Rev 1.1). `spec/overview.md` is bumped to Rev 1.220 for the `CallRow` row and the keyed flash memory. The CCR-QD-549 row in `spec/README.md` lists every file touched.

#### Skipped Issues

None.

#### Blocked

None. No RED, characterisation or value-pin test expectation was changed.

#### Gates after the commits

Exit codes, all from the final tree (`/private/tmp/claude-502/s/148556760093/scratchpad/p3g-*.log`):
- `node scripts/check-house-style.mjs`: 0 (877 files clean)
- `node scripts/check-dod-table.mjs`: 0 (32 steps, 225 references)
- `node scripts/check-devtools-claims.mjs`: 0
- `pnpm spec:api`: 0
- `pnpm spec:package`: 0 (11 packages, 672 runtime exports)
- `node scripts/spec-revise.mjs --check`: 0
- `bash spec/scripts/verify-traceability.sh --strict`: 0 (21 PASS)
- `pnpm spec:examples`: 0
- `pnpm spec:website-examples`: 0
- `pnpm typecheck`: 0
- `pnpm lint`: 0
- `pnpm test:bdd` (`--maxWorkers=6`): 0
- `@qadi/example-nextjs` and `@qadi/example-effect-ui` unit tests (`vitest run --maxWorkers=6`): 0 and 0
- The plain-page a11y spec: 7 passed. I ran it alone, on port 3231, and did not run the rest of the Playwright suites.

Verification ran in the main checkout, not a worktree, so these numbers are reproducible from the tree as it stands.

---

_Fixed: 2026-12-06_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_


### Pass 4: owner-approved blocked findings and orchestrator follow-ups


# Phase QD-122: Code Review Fix Report, part 4 (WR-12 remainder, WR-65, OF-01, OF-02)

Gates ran in the main checkout (no worktree), after the last commit. All exit 0:
`pnpm typecheck`, `pnpm exec vitest run --project devtools --project devtools-ui --maxWorkers=6` (178 files, 3245 tests),
`node scripts/check-house-style.mjs`, `pnpm test:tstyche`, `pnpm lint`, `pnpm spec:api`, `pnpm spec:package`,
`node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict`, `node scripts/check-dod-table.mjs`,
`pnpm spec:examples`, `pnpm spec:website-examples`.

#### WR-12: Three status-strip items are permanent placeholders (remaining part)

fixed, `28a61697e`. Owner-approved 2026-12-06.

The `sink unknown` and `port calls unknown` placeholders are gone: `sinkItem` and `portCallsItem` return no item when the model was
handed no wiring row for `DecisionSink` or no port-call sample, and state `sink present/absent` and `port calls collected/not collected`
when it was. A dock handed neither shows four items; one handed both still shows six. (I read "remove the placeholder items whose data
the model now feeds" as: remove the placeholder readings, keep the live items, since the model now feeds the real data.)

Count pins changed: `StatusStrip.test.ts` ("six items, four when no wiring and no port-call flag were handed"; the `base` input is fully
handed so its six stays correct) and `Shell.test.ts` ("the four items of stripItems a dock handed no wiring has"). Assertions naming
a removed placeholder were changed: the `sink unknown` / `port calls unknown` cases in `StatusStrip.test.ts`, and the same two
words in the Shell list.

**Needs your eye.** Two further pins in `test/dock/ShellStyles.test.ts` changed by position, which the brief did not name: the
tone-class list of the strip dots lost its two `not-handed` entries for the removed placeholders, and the index of the drops item moved
from 5 to 3. Both follow the count by construction and assert nothing new. Spec: BEH-QD-948 says "up to six", rev 1.2 of
`spec/behaviors/36-devtools-island.md`.

#### WR-65: `ForeignLog` compares a remote process's wall clock with this page's clock

fixed (requires human verification: logic), `30011779b`. Owner-approved 2026-12-06. Test-first: three model-level tests (a server
clock 3 h ahead of the page, 5 h behind it, and a reading first handed over after the connection opened) failed against the old rule,
then passed.

- `ExplanationInput.connectedAt` is now `baseline: ForeignBaseline`, a closed `Data.taggedEnum` (`NotTaken`, `Taken { newestAt }`),
  and `SilenceState` carries it. `foreignOf` counts a call only when `call.at > baseline.newestAt` (a reading handed over with no calls
  has `newestAt: undefined`, which every later call exceeds), joined by `parentSpanId` as before. The page clock is read nowhere in the
  rule; `connectedAt` stays in `SilenceState` only for the 30 s window and `Silent.since`.
- The window gained `handOver(newestAt)`: the first call of a wait fixes the baseline, later ones and any outside a wait change nothing;
  a clear or reconnect ends the wait and the next one takes a new baseline. `DockModel` calls it after every re-arm and in `configure`
  before the explanation refresh, from the held reading (`newestCallAt` in `Explanation.ts`).
- The skew-limit comment pass 2 added to `foreignOf` is replaced by a comment stating the rule. A call sharing the baseline's
  millisecond reads as already there (stated in the comment).
- Pins updated by construction: the 999/1000 edge became "at or below the baseline never counts, the first above does"; the `base` and
  ForeignLog `connectedAt` inputs became baselines; the three `{connectedAt, silentSince}` deep-equals carry `baseline`; the DockModel
  test near line 518 (it is in `Explanation.test.ts`) was retitled to the new rule and left otherwise unchanged. New pure tests: empty
  baseline counts every call, a baseline hours from any local time classifies the same, `handOver` semantics, `newestCallAt`.
- Spec: BEH-QD-947 states the baseline rule and that the page clock is never read, rev 1.3 of `36-devtools-island.md`; the
  `DockExplanation` row of `spec/overview.md` follows, rev 1.221.
- No public model type changed: `ExplanationInput`, `SilenceState`, `ForeignBaseline` and `newestCallAt` are not in the barrel, so no
  surface test or changeset edit was needed (`pnpm spec:api` passes).
- Known cost of the rule, as pass 2 flagged: calls made before the reading first arrives, after the connection opened, are in the
  baseline and not counted.

#### OF-01: The Inspector's status glyph is not `aria-hidden` and has no text alternative

fixed, `806f66645`. Decided autonomously by the orchestrator. The glyph lives in `dock/panels/PolicyTree.tsx` (the requirement tree
the Inspector draws): the mark span is now `aria-hidden="true"`, and a sibling `qd-visually-hidden` span (an existing class) carries
`treatmentOf(display).label` (`ALLOW`, `DENY`, `NOT REACHED`) from `state/VerdictTreatment.ts`. The words are a sibling, not a child, so
the mark's own text (`✗`) and class pins stay unchanged. No golden or characterisation pin changed. New test in `Panels.test.ts`.

#### OF-02: The website says 24 merge gates; the DoD table has 32

fixed, `8d1106750`. Decided autonomously by the orchestrator. `apps/website/src/data/landing-content.js` reads `32 / 32` and
`apps/website/PRODUCT.md` reads `32 total merge gates` (the count is the 32 rows of `spec/process/definitions-of-done.md`, which equals
the steps `pnpm check` expands to). `scripts/check-dod-table.mjs` check 4 now reads both places in digits and was seen to fail on
a reverted `24 / 24`. No other website copy changed.

---

_Fixed: 2026-12-06_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_

