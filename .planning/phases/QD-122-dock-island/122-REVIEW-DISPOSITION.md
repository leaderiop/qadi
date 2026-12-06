---
phase: 122
review: 122-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "Focus ring is clipped on every tab and rail item (audit claim confirmed)"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "The tabpanel's focus ring is clipped on three sides by `.qd-dock-body`"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "`.qd-ink--deny` uses weight 700, which the contract forbids (audit claim confirmed)"
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "Heading line height, label weight and header tracking depart from the UI-SPEC (audit claim confirmed)"
  - id: WR-05
    severity: warning
    disposition: fixed
    title: "The spacing scale is declared and read twice; `.qd-guard-line` is off-scale (audit claim confirmed)"
  - id: WR-06
    severity: warning
    disposition: fixed
    title: "`.qd-flash`, `@keyframes qd-flash` and `--qd-flash-color` are dead CSS (audit claim confirmed)"
  - id: WR-07
    severity: warning
    disposition: fixed
    title: "Redundant `transition: opacity` rule and its reduced-motion pins (owner-approved 2026-12-06)"
  - id: WR-08
    severity: warning
    disposition: fixed
    title: "`unmount` is not idempotent; a stale handle deletes a newer mount's record"
  - id: WR-09
    severity: warning
    disposition: fixed
    title: "`DevtoolsHandle.configure` accepts `shell` and silently ignores it"
  - id: WR-10
    severity: warning
    disposition: fixed
    title: "Renderer words and composes sentences in `dock/`, against §13b and the files' own headers"
  - id: WR-11
    severity: warning
    disposition: fixed
    title: "Counting and bounds decided in the renderer"
  - id: WR-12
    severity: warning
    disposition: fixed
    title: "Three status-strip items are permanent placeholders, and \"no redaction stated\" can be false"
  - id: WR-13
    severity: warning
    disposition: fixed
    title: "A second `scrollIntoView` call in `dock/`, against AGENTS.md §13"
  - id: WR-14
    severity: warning
    disposition: fixed
    title: "`invalidate` and the explorer commands are passed straight to `onClick`"
  - id: WR-15
    severity: warning
    disposition: fixed
    title: "The polite live region stays silent for a repeated identical summary"
  - id: WR-16
    severity: warning
    disposition: fixed
    title: "A defect after the model accepts its inputs is swallowed; `mountDevtools` returns a live-looking handle with no dock"
  - id: WR-30
    severity: warning
    disposition: fixed
    title: "`mountDock`'s `afterEach` unmounts outside `act`, which causes about 600 of the act warnings (the known Panels item)"
  - id: WR-31
    severity: warning
    disposition: fixed
    title: "Gate-registry writes made outside `inAct` re-render the Strip, Toolbar, QuestionsPanel, Log and DecisionGrid out of act"
  - id: WR-32
    severity: warning
    disposition: fixed
    title: "The \"no listener is left behind\" test (T-122-35) compares call counts, not the listeners that are still registered"
  - id: WR-33
    severity: warning
    disposition: fixed
    title: "The seven DOM verdict-treatment cases still claim what the originals did, but two assertions are weaker than the deleted ones"
  - id: WR-34
    severity: warning
    disposition: fixed
    title: "Fixed sleeps, tick counts and single-flush waits stand in for waiting on a condition, and the negative cases can pass vacuously under load"
  - id: WR-35
    severity: warning
    disposition: fixed
    title: "`HostKinds.test.tsx` spawns a child process while collecting the file"
  - id: WR-36
    severity: warning
    disposition: fixed
    title: "Cleanup of hand-mounted docks and mocks sits at the end of the test body, so one failure leaks state into the following tests of the same file"
  - id: WR-60
    severity: warning
    disposition: fixed
    title: "Effect UI gates never flash on a re-decision, because each decision change re-registers under a fresh id"
  - id: WR-61
    severity: warning
    disposition: fixed
    title: "`CallRow` is named by a public type but is not exported"
  - id: WR-62
    severity: warning
    disposition: fixed
    title: "Doc comments still call newly public names \"package-private\" / \"out of the barrel\""
  - id: WR-63
    severity: warning
    disposition: fixed
    title: "Doc comments name a removed dock, panels, lens and `theme.ts` in `@qadi/devtools`"
  - id: WR-64
    severity: warning
    disposition: fixed
    title: "`withoutId` takes `string`, so a new `GateState` silently reads as `Unreported`"
  - id: WR-65
    severity: warning
    disposition: fixed
    title: "`ForeignLog` compares a remote process's wall clock with this page's clock"
  - id: WR-66
    severity: warning
    disposition: fixed
    title: "The unkeyable-hash sentinel is duplicated between core's `GateRegistry` and `PolicyCatalog`"
  - id: WR-90
    severity: warning
    disposition: fixed
    title: "`devtools-ui-renderer` sink token set is incomplete, and what it covers is bypassable by form"
  - id: WR-91
    severity: warning
    disposition: fixed
    title: "Plan 28 and plan 30 renumbering left stale step and gate references in prose that the checker did not catch"
  - id: WR-92
    severity: warning
    disposition: fixed
    title: "`check-dod-table.mjs` check 3 cannot detect most stale references, so \"236 references resolve\" is a false assurance"
  - id: WR-93
    severity: warning
    disposition: fixed
    title: "`devtools-ui-imports` test rows are looser than AGENTS.md section 13b states"
  - id: WR-94
    severity: warning
    disposition: fixed
    title: "The packed-island probe in check 3d decides by fixed 100 ms sleeps"
  - id: WR-95
    severity: warning
    disposition: fixed
    title: "The a11y spec reads only `violations`, so axe's \"needs review\" results are discarded, and WCAG 2.2 is not requested"
  - id: WR-96
    severity: warning
    disposition: fixed
    title: "`spec/decisions/index.yaml` still says ADR-QD-240 was amended so that \"a registered gate renders a marker\", which ADR-QD-243 Rev 1.2 reversed"
  - id: IN-01
    severity: info
    disposition: fixed
    title: "Doc comments name things that no longer exist or lean on \"today\""
  - id: IN-02
    severity: info
    disposition: fixed
    title: "`open()` does not close its scope when acquisition throws"
  - id: IN-03
    severity: info
    disposition: fixed
    title: "The flash fiber's wake queue grows while flashes overlap"
  - id: IN-04
    severity: info
    disposition: fixed
    title: "`newest.current` is written during render"
  - id: IN-05
    severity: info
    disposition: fixed
    title: "The popover does not follow its guard on scroll or resize"
  - id: IN-06
    severity: info
    disposition: fixed
    title: "Duplicated helpers"
  - id: IN-07
    severity: info
    disposition: fixed
    title: "`QadiDevtools` forwards `configure` on every parent render"
  - id: IN-08
    severity: info
    disposition: fixed
    title: "Closed-by-construction lists that are not closed"
  - id: IN-09
    severity: info
    disposition: skipped
    title: "Remaining UI-audit Stylesheet claims, verified"
  - id: IN-37
    severity: info
    disposition: fixed
    title: "\"Draw one component alone into a host\" is written three times, each with the unmount defect"
  - id: IN-38
    severity: info
    disposition: skipped
    title: "`effect: catalog:peerUi` makes `~4.2.0` a required peer for every host, though only the optional `./effect-ui` subpath uses `effect/ui`"
  - id: IN-39
    severity: info
    disposition: fixed
    title: "The module comments of `src/react/index.ts` and `src/effect-ui/index.ts` say each wrapper is a separate entry so a host \"does not load React\" or \"does not load `effect/ui`\", but the root pulls React in anyway"
  - id: IN-40
    severity: info
    disposition: skipped
    title: "The package's `test` script does not work from the package directory"
  - id: IN-41
    severity: info
    disposition: skipped
    title: "Several suites assert whole `outerHTML` strings and the stylesheet's declarations verbatim, so they pin the implementation"
  - id: IN-42
    severity: info
    disposition: fixed
    title: "Two negative checks lean on optional chaining for the step that triggers the effect"
  - id: IN-60
    severity: info
    disposition: fixed
    title: "`firstSentence` returns the empty string when the text has no `\". \"`"
  - id: IN-61
    severity: info
    disposition: fixed
    title: "Small convention and robustness points in the model"
  - id: IN-97
    severity: info
    disposition: fixed
    title: "`check-dod-table.mjs` needs a hand-edited word list for every added step, and the failure message does not say so"
  - id: IN-98
    severity: info
    disposition: fixed
    title: "`TYPES_ONLY_ROOTS` is an empty map with a \"checked in both directions\" claim"
  - id: IN-99
    severity: info
    disposition: fixed
    title: "`stryker.devtools-ui.mjs` and its DoD row still tolerate patterns that match no file, after every named file exists"
  - id: IN-100
    severity: info
    disposition: fixed
    title: "Documentation lags the plain-page example and `effect-ui-imports` widening"
  - id: IN-101
    severity: info
    disposition: fixed
    title: "The Effect UI example's whole-server decision stream is guarded by a permission any visitor can obtain"
open: 0
total: 59
recorded: 2026-12-06T18:32:08.786Z
---

# Phase 122: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | 122-REVIEW-FIX.md |
| WR-02 | warning | fixed | 122-REVIEW-FIX.md |
| WR-03 | warning | fixed | 122-REVIEW-FIX.md |
| WR-04 | warning | fixed | 122-REVIEW-FIX.md |
| WR-05 | warning | fixed | 122-REVIEW-FIX.md |
| WR-06 | warning | fixed | 122-REVIEW-FIX.md |
| WR-07 | warning | fixed | 122-REVIEW-FIX.md |
| WR-08 | warning | fixed | 122-REVIEW-FIX.md |
| WR-09 | warning | fixed | 122-REVIEW-FIX.md |
| WR-10 | warning | fixed | 122-REVIEW-FIX.md |
| WR-11 | warning | fixed | 122-REVIEW-FIX.md |
| WR-12 | warning | fixed | 122-REVIEW-FIX.md |
| WR-13 | warning | fixed | 122-REVIEW-FIX.md |
| WR-14 | warning | fixed | 122-REVIEW-FIX.md |
| WR-15 | warning | fixed | 122-REVIEW-FIX.md |
| WR-16 | warning | fixed | 122-REVIEW-FIX.md |
| WR-30 | warning | fixed | 122-REVIEW-FIX.md |
| WR-31 | warning | fixed | 122-REVIEW-FIX.md |
| WR-32 | warning | fixed | 122-REVIEW-FIX.md |
| WR-33 | warning | fixed | 122-REVIEW-FIX.md |
| WR-34 | warning | fixed | 122-REVIEW-FIX.md |
| WR-35 | warning | fixed | 122-REVIEW-FIX.md |
| WR-36 | warning | fixed | 122-REVIEW-FIX.md |
| WR-60 | warning | fixed | 122-REVIEW-FIX.md |
| WR-61 | warning | fixed | 122-REVIEW-FIX.md |
| WR-62 | warning | fixed | 122-REVIEW-FIX.md |
| WR-63 | warning | fixed | 122-REVIEW-FIX.md |
| WR-64 | warning | fixed | 122-REVIEW-FIX.md |
| WR-65 | warning | fixed | 122-REVIEW-FIX.md |
| WR-66 | warning | fixed | 122-REVIEW-FIX.md |
| WR-90 | warning | fixed | 122-REVIEW-FIX.md |
| WR-91 | warning | fixed | 122-REVIEW-FIX.md |
| WR-92 | warning | fixed | 122-REVIEW-FIX.md |
| WR-93 | warning | fixed | 122-REVIEW-FIX.md |
| WR-94 | warning | fixed | 122-REVIEW-FIX.md |
| WR-95 | warning | fixed | 122-REVIEW-FIX.md |
| WR-96 | warning | fixed | 122-REVIEW-FIX.md |
| IN-01 | info | fixed | 122-REVIEW-FIX.md |
| IN-02 | info | fixed | 122-REVIEW-FIX.md |
| IN-03 | info | fixed | 122-REVIEW-FIX.md |
| IN-04 | info | fixed | 122-REVIEW-FIX.md |
| IN-05 | info | fixed | 122-REVIEW-FIX.md |
| IN-06 | info | fixed | 122-REVIEW-FIX.md |
| IN-07 | info | fixed | 122-REVIEW-FIX.md |
| IN-08 | info | fixed | 122-REVIEW-FIX.md |
| IN-09 | info | skipped | 122-REVIEW-FIX.md |
| IN-37 | info | fixed | 122-REVIEW-FIX.md |
| IN-38 | info | skipped | 122-REVIEW-FIX.md |
| IN-39 | info | fixed | 122-REVIEW-FIX.md |
| IN-40 | info | skipped | 122-REVIEW-FIX.md |
| IN-41 | info | skipped | 122-REVIEW-FIX.md |
| IN-42 | info | fixed | 122-REVIEW-FIX.md |
| IN-60 | info | fixed | 122-REVIEW-FIX.md |
| IN-61 | info | fixed | 122-REVIEW-FIX.md |
| IN-97 | info | fixed | 122-REVIEW-FIX.md |
| IN-98 | info | fixed | 122-REVIEW-FIX.md |
| IN-99 | info | fixed | 122-REVIEW-FIX.md |
| IN-100 | info | fixed | 122-REVIEW-FIX.md |
| IN-101 | info | fixed | 122-REVIEW-FIX.md |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
