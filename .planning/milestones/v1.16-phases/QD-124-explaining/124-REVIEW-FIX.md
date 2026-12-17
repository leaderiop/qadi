---
phase: QD-124-explaining
fixed_at: 2026-12-08T00:00:00Z
review_path: .planning/phases/QD-124-explaining/124-REVIEW.md
iteration: 1
findings_in_scope: 46
fixed: 45
skipped: 1
blocked: 0
status: all_fixed
---

# Phase QD-124: Code Review Fix Report

**Fixed at:** 2026-12-08
**Source review:** .planning/phases/QD-124-explaining/124-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: all 46 (critical, warning and info), plus the seven priority and two minor fixes of `124-UI-REVIEW.md`, fixed in three sequential `gsd-code-fixer` passes (Sonnet) in the main checkout: pass A the model, http, core and scripts; pass B the devtools-ui island and the UI fixes; pass C the examples, docs and spec.
- Skipped: IN-03 (necessity finding; the code is correct for every supported input). IN-08 fixed in part (the `_tag` string-comparison form stays unread, as AGENTS.md §6 records).
- Owner-approved expectation changes during the fixes: L (one renderer; LQ4 waits a microtask after unmount) and M (every programmatic focus keeps its ring until blur; StopCard.test.ts), 124-CONTEXT.md eighth round.
- Decided autonomously (recorded in the fixer brief): WR-01 remedies default is read AND remedies (ADR-QD-246 rev 1.4, then 1.5 for the redaction wording); WR-03 results dropped on input/source change; WR-09 toolbar layout; WR-15/IN-14 dock words moved to `@qadi/devtools` (`dockText`, `DockText`).
- Known artifact: commit 7627a54e5 does not compile on its own (it imports a helper that lands in 0346c8680, later folded into `focusWithRing` by 21090bf55); history is not rewritten.

## Pass A: model, http, core and scripts

## Phase 124 part A: Code Review Fix Report

Worktrees are off in this repo (`workflow.use_worktrees: false`), so every fix was made and committed in the main checkout. Pin guard run before the first edit and before every commit: clean each time.

### Fixed Issues

### WR-01: the remedies route's default policy requires the read policy too
**Commit:** a2620b1a3 (fixed: requires human verification, a policy default)
**Files:** `packages/devtools/src/server/DevtoolsServer.ts`, `packages/http/src/DevtoolsRoutes.ts`, their two test files, both READMEs, four website pages (devtools, http, devtools-ui, upgrading), three changesets, ADR-QD-246 (Revision 1.4, line 128 sentence), BEH-QD-977 text.
Default is `allOf([readPolicy, hasPermission(remedies.permission)])` in both constructors. In `devtoolsServer` `readPolicy` is the preset's own `policy`; in `devtoolsRoutes` it is the `policy` argument.
Plan-directed update of tests written in this phase (the remedies tests did not exist at `a3fc681ab`): `carol` now holds read and remedies, a new `dave` holds remedies alone and is asserted 403 in both files; the "own policy replaces the default" tests assert `dave` 403 instead of `carol` 403.

### WR-02: a Simulator sweep clears when the grant is withdrawn
**Commit:** 9caeeeddc
`setRemedies(false)` clears a shown sweep (a `Ran` run with a `report`) and a sweep in flight (a private `sweeping` flag, since `RunState.Running` does not carry the kind). A single run stays. `WhatIfTable.tsx` was not touched: the model fix is enough. Two new `DockModel.remedies` tests (shown sweep, in-flight sweep).

### WR-03: why-not results are dropped when the Simulator input or source they were measured under changes
**Commit:** 94da8de8d
`WhyNotSession` records `measured` (input, source choice, and the captured answers only for `Snapshot`) when a run starts; it subscribes to the simulation store and drops held results and interrupts a run in flight when the measure differs (`Equal.equals`). Four tests (M1 to M4) plus M3 for an unrelated command keeping the result. INV-QD-488 already states the rule, so no invariant text changed.
Plan-directed update of a test written in this phase: `S1` ran its first evaluate-all under `Fixtures` and then switched to `Live`, which now correctly drops that result. It now runs both under `Live` and counts finished calls relatively.

### WR-04: calibration and combined fixes run on the session's source
**Commit:** 005ea54fe
Three tests in `WhyNotRemedies.test.ts`. Checked by hand mutation: `{ source }` to `{}` in `calibrate` (line 92), `{ source: source.source }` to `{}` in the combined run (line 352), and the `skipped` dedupe each fail a test now. The two `{ reason: ... }` to `{}` mutants (lines 136 and 338) were not in the finding and are untouched.

### WR-05: the blocker reading's "only through denied nodes, never into a Deny row" rule is pinned
**Commit:** edf7b12cf
Four tests built from real denials. By hand mutation: the `Any` guard, the `Table` emit filter and the `descend` filter each fail a test. The `All`, `Named`, `Owing` and `Table` `status === "Denied"` guards forced to `true` survive: they are equivalent mutants, because an allowed node of those kinds has no denied negation as a direct child, and the `Any` guard stops any deeper descent.

### WR-06: the session keeps a granted report across republishes, and its stops
**Commit:** 9b6736360
Six tests (K1 to K5, K3b) plus a `vi.mock` toggle that makes `verifyRemedies` throw as the engine is built, to reach the defect callback. By hand mutation: the early-return `||` to `&&`, the `stopped` rewrite, the in-flight `runs.stop()` and the `running` rewrite each fail a test.

### IN-01: test headers cite the right behaviours
**Commit:** 45e08e749
`WhyNotRemedies` 975 and 976, `WhyNotRun` 974 and 975, `WhyNotSession` 974 to 978.

### IN-02: the unkeyable sentence is true in all five cases
**Commit:** 5d1e02159 (with UI fix 5)
"N records could not be keyed: their resource or policy could not be identified; they are counted, never matched." Plan-directed update of two tests written in this phase: `TimelineDiffText.test.ts` and `packages/devtools-ui/test/state/ChangesSession.test.ts` (one sentence there, plus the hand-built `TimelineDiff.Diff` gains the new field). That one devtools-ui file is the only devtools-ui file I touched.

### IN-03: necessity, `pointOrder` repeats the timeline's own order
**Status: skipped, no change (recorded why).** `Timeline.ts` documents that its entries are ordered and "may assume they are ordered", and `ingest` places each entry by `sinkRecordOrder` with ties in arrival order. For every supported input `pointOrder` agrees with index order, so the code is correct, and removing it would be a scope decision about a hand-built unordered `Timeline`, which the contract does not support. The `<= 0` mutant surviving only confirms a tie cannot happen. Nothing was edited.

### IN-04: a call with a duration but no outcome is in flight in both views
**Commit:** 14b1f5365
`callOf` keeps `durationMillis` and `outcome` only together; either alone is a call in flight in the waterfall as in `sequenceOf`. Plan-directed update of a test written in this phase (`TraceView.test.ts`: a partial call no longer carries its duration) and a new test for an outcome with no duration.

### IN-05: the plan read builds no recorder
**Commit:** b8566cbd4
`SimulationSession` gains `described: () => SourceDescription` (`describeSource`, no recorder); `WhyNotSession` plans from it and calls `prepared()` only in `start`. A test counts `capturing` calls through a `vi.mock`. See "New public names".

### IN-06: the trace summary counts interrupted calls apart from failed ones
**Commit:** 14b1f5365 (with IN-04)
"N failed" counts the `Error` and `Defect` kinds; "N interrupted" is a new part. Plan-directed update of the test written in this phase that pinned "2 failed" for one failure and one interruption; it now pins "1 failed · 1 interrupted". UI-SPEC's summary line gains the interrupted part (the spec says "plus `· {f} failed`"), which is a wording addition for the owner to see.

### IN-07: smaller test gaps
**Commit:** c2e634db4
Orphan between the points, two policies with no content hash, a duty with no canonical text, a withheld `kept: "Deny"`, and a decided record that keeps its own duration over the collector's row. By hand mutation: lines 311, 379, 270 of `TimelineDiff.ts` and the `kept`/`Decided` branches of `TraceView.ts` each fail a test. The `log.evaluations?.find` optional chain is an equivalent mutant (`callsOf` answers `NotRetained` before `durationOf` runs without evaluations).

### IN-08: the policy-walk scan and `fetchRemediesGrant`
**Commit:** 6d6798713
Widened soundly for one form: a string-literal (or template-literal) element index that spells one of the six names (`core["childrenOf"]`) is counted, with three new plants in the self-check (two counted, one control that must count nothing). I confirmed that the self-check fails with the old scan. The other form, `policy._tag === "AllOf"` with `policy.policies`, is deferred: it needs type information, because a trace or an inspected node shares some tag words, so a text scan would either miss it or count innocent code. AGENTS.md section 6's "Not read" sentence now lists it, and the element-index form is in the counted sentence. `fetchRemediesGrant` is wrapped in `Effect.fn("qadi.devtools.fetchRemediesGrant")`.

### UI fix 5: Changes says "No decision changed" for the plain page's flagged pair
**Commit:** 5d1e02159 (with IN-02)
`TimelineDiff.Diff` gains `crossEnvironment: { a, b } | undefined`, set when the two marked entries are decisions that differ only by environment (the question key without its environment is equal). `timelineDiffText.scope` adds, right after the first line: "A and B were asked in different environments ({a}, {b}), so they are different questions here; the Log's pair cue compares them." Pinned in `TimelineDiff.test.ts` (set in both mark orders, and absent for one environment, another question, and an unkeyable point) and `TimelineDiffText.test.ts`. BEH-QD-984 states the field (BEH document Revision 1.4).

### Skipped Issues

### IN-03: see above (necessity, code not wrong)

### NEEDS OWNER

None. Every test expectation changed was written after `a3fc681ab` (checked with `git cat-file -e`), so each is a plan-directed update of a test written in this phase.

### New public names

None in a barrel or the overview. New members of existing public types, which a hand-built double of them gains:
- `TimelineDiff.Diff.crossEnvironment: { readonly a: string; readonly b: string } | undefined`
- `SimulationSession.described: () => SourceDescription` (`SourceDescription` stays package-private, as `PreparedSource` is for `prepared`)

Plan 27's 42-line surface list is unchanged. Two in-phase wording changes the owner may want to see: the UI-SPEC Changes scope lines (unkeyable sentence, new cross-environment line) and the trace summary's "N interrupted".

### Verification (run in the main checkout, no worktree)

- `pnpm build`: exit 0
- `pnpm exec tsc -p tsconfig.test.json --noEmit`: exit 0, no output
- `node scripts/check-house-style.mjs`: 960 files clean
- `pnpm exec vitest run --maxWorkers=6 --project devtools --project http --project core --project devtools-ui`: 356 files, 8697 tests passed
- `pnpm test:tstyche packages/devtools packages/http`: 27 files, 178 tests passed
- `pnpm spec:api`: 1210 exports documented
- `bash spec/scripts/verify-traceability.sh --strict`: 21 pass, 0 fail
- `pnpm spec:examples` (161 blocks) and `pnpm spec:website-examples` (134 blocks): pass

---

_Fixed: 2026-12-08_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_

## Pass B: the devtools-ui island and the UI review fixes

## Phase 124 part B: Code Review Fix Report

Worktrees are off in this repo (`workflow.use_worktrees: false`), so every fix was made and committed in the main checkout. Pin guard run before the first edit and before every commit: clean each time. Verification ran in the main checkout.

### Fixed Issues

### CR-01: the page pause compares one session's log position with another session's entries
**Commit:** 6d29381dd (fixed: requires human verification, a logic fix)
`PagePause.latest()` now answers a map of per-session newest sequence numbers (`LogPositions`), `pauseAt(at)` reads each root's own position, and a root with no position paused at nothing recorded. `Stamp` carries `positions`. Two new tests in `TimeTravel.test.ts` build two sessions whose sequence numbers differ and mutation-check the root choice.

### WR-12: a pause that fails while moving leaves the page painted, with no Resume control
**Commit:** be7ae0fa5
On a failure `TimeTravelLive` resumes every root it had paused (the done ones and the held ones) and clears its list, so the page is live again. `PauseFailed` and `PageSession`'s doc say so. One new test.

### WR-13: stamps are taken from the shown timeline, so rows that arrive while the Log is paused get the wrong stamp
**Commit:** dfe04d1f9
`TimelineStore` gains a `live` store (see "New members"). `PageSession` and `ChangesSession` stamp from `live` first, so an entry that arrives under a paused Log is stamped at arrival. Five new `live` tests in `TimelineStore.test.ts`; BEH-QD-924 and its document revision (CCR-QD-558) state it.

### WR-10: the time-travel wiring makes a vanishing dock the natural result
**Commits:** 93b90884e, 88485bb14
`guardedPage(node, page)` refuses a pause (and resumes) when the dock `node` is not connected or visible after the pause, with `PauseFailed("the dock is inside the page it pauses; mount it in a root of its own")`. The first commit put the guard in `DevtoolsMount.ts`, which broke the BASE import-list test in `HostKinds.test.tsx`; the second moved it to `TimeTravelService.ts` so no BASE test changed. The own-root rule is stated in `DevtoolsMount.ts` and `TimeTravel.ts` docs. Plan-directed update of a test written in this phase: `effect-ui/PagePause.test.ts` now mounts the dock page in a root of its own.

### WR-07: the island unmounts its React root inside the host's React commit
**Commits:** 0f5824305, d5ec88e9b, then 4148d9de8 (final)
Final form (owner decision L, "One renderer, await"): `dockRenderer` is the one renderer and every mount, public or harness, unmounts the React root with `queueMicrotask`, out of a host's commit. The `hosted` split of d5ec88e9b is gone. Owner-approved expectation change: the pre-phase `Lens.questions.characterisation.test.ts` LQ4 waits one microtask (`await inAct(() => Promise.resolve())`) after `dock.handle.unmount()`; its expected value `{ lens: 0, questions: 0 }` is unchanged. No other test needed a wait. `QadiDevtools.unmount.test.tsx` (the StrictMode `console.error` spy) goes through the one renderer.

### WR-08: "clear view" keeps points A and B, and Changes then blames the log's bound
**Commit:** 8eacd3741
`ChangesSession.clearView()` clears the points, then the timeline; "clear view" calls it. New tests in `ChangesSession.test.ts` and `ChangesPanel.test.ts`.

### WR-09 and UI fix 1: the Log toolbar needs 1,279 to 1,700 px
**Commit:** 67407ae01
One shared short reason (`pointsReason`, `REASONS`) replaces the two per-button reasons, as a shrinking item (`flex: 1 1 0`, ellipsis); the filter input is 144px; the counts moved to a footer under the grid (`qd-log-counts`), not to the status strip, because `StatusStrip.test.ts` (BASE) pins the strip's exact items. New `e2e/toolbar.spec.ts` in the plain page: the toolbar is 32px at 1280px with no row, a row, and point A marked, and the reason shares the buttons' line. The IN-09 doc fix is in this commit.

### IN-09: the `compareButton` doc comment describes a rule the code no longer has
**Commit:** 67407ae01 (with WR-09)

### WR-11: a poll restart within one subject keeps the previous server's remedies grant
**Commit:** 0a69127e6
`configure` clears the grant before the model hears a new poll target, and puts it back when the model refuses the inputs. Three new tests in `Preset.remedies.test.ts`, by hand mutation: dropping the clear and dropping the restore each fail one.

### WR-14: Why-not lists key their items by the sentence
**Commit:** bf8513f2b
Leaves, blockers, notes and skipped lines are keyed by position. A new test builds a policy with the same negation twice and fails under the old keys.

### WR-15 and IN-14: the dock's own words belong in `@qadi/devtools`
**Commit:** c69c8500f
New `dockText` (`packages/devtools/src/model/DockText.ts`) holds the Changes cards and button labels, the mark and compare labels and reasons, the Raw JSON lead and copy results, the page pause's labels and sentences, and the trace columns. The island's `state/` modules re-export each under the name its tests and panels already use, so no test changed. `ChangesPanel`, `RawJsonPanel` and `TracePanel` paint it and write no string. Barrel lines, `spec/overview.md` row (Revision 1.238), `surface.test.ts` value line, `surface.tst.ts` type name, the gate-14 probe and a changeset sentence are in. New `DockText.test.ts`.
Not moved, and left as they were: `WhyNotView.ts`'s `BUTTON_LABELS`, `SECTION_HEADINGS`, `Tabs.ts`, `WhatIfView.ts`, `Announcer.ts` and `SUB_VIEW_LABELS`. The findings named four state modules and the three panels, and I moved exactly those.

### IN-10: the real test and mutation gaps
**Commit:** 31ab3c7b5
New tests: `OnDemand.test.ts` (the first mount's `page` reaches the dock after a `configure` that names none; fails under the `options` mutant), `PageSession.test.ts` (a pause that dies; the scope closing mid-pause, which fails without the finalizer's `pausing ||` arm). `Mount.ts` is pinned by the WR-11 tests. `TimeTravelLive.ts` is added to `stryker.devtools-ui.mjs`'s `mutate`. The `Cause.pretty` mutant survives (an Error's string still holds its message).

### IN-11: `Recorded.ts` says its matcher is built once
**Commit:** 59f33289c
`stepOf = Match.type<MessageLog.Entry>()` is built once at module scope; each arm answers the step to run on the slots.

### IN-12: a repeated action announcement can overwrite a newer one
**Commit:** b6aa3dd16
A write counter: `say` writes after its beat only if no newer write happened, and a direct `announce` bumps it. One new test (fails under the old code).

### IN-13: during a remedies run the Why-not lists revert
**Commit:** 22c44061d
`WhyNotState.Running` gains `evaluateAll` and `evaluated` (see "New members"). The view paints the evaluated reading in every state, and a remedies run keeps the evaluate-all block with its button held disabled. Plan-directed updates of tests written in this phase: `WhyNotView.test.ts` (the `running` helper, and the "show nothing while the other run is" test, now "the block waits with its button held") and `WhyNotPanel.test.ts` (the `running` helper). Two new tests (view, session). BEH-QD-9xx type listing and document Revision 1.5 (CCR-QD-558).

### IN-15: remedies tests assert absence after a fixed wall-clock wait
**Commit:** 1d07402e0
"Probed once" now waits on a counted poll (`>= 4` diagnostics requests) before asserting one probe; `sweepWhatIf` waits for the what-if section, not six ticks. The "no url, no request" test keeps its short wait: with no url there is no poll to count.

### UI fixes 2, 3, 4, 6 and the arrow offset
**Commit:** 7627a54e5
`.qd-jump` uses `--qd-space-lg`; `.qd-point` is transparent with `--qd-border-strong`; the calibration title carries `qd-card-title` (14px/600); the "evaluated on request" tag is `.qd-tag--muted`; the trace arrows' `top` is `calc(-1 * var(--qd-space-sm))`. New `UiReviewFixes.test.ts`, plus class assertions in `WhyNotPanel.test.ts`.

### UI fix 7: the focus ring flashes on headings that receive focus from a script
**Commits:** 0346c8680 (first form), then 21090bf55 (final)
Final form (owner decision M, "Keep until blur"): `focusWithRing` is the one focus helper and keeps `data-programmatic-focus` until `blur`, for every caller (the shell's panel, the popover, the stopped box and stop card, Why not, Raw JSON); `focusAndHoldRing` is folded in and gone. Owner-approved expectation change: pre-phase `StopCard.test.ts` (the Restart test) now expects the attribute `true` after the one-task wait, then `panel.blur()`, then `false` (before: `false` after the wait), and its comment no longer calls the attribute "a fallback for one task". `Focus.test.ts` pins the helper; BEH-QD-936's ring paragraph (document revision 1.5) says "until the element loses focus". Commit 7627a54e5 imports `focusAndHoldRing` from `Focus.ts`, which 0346c8680 adds, so that one commit does not compile alone; the later commits are consistent.

### Minor: the root path reads as `$`
**Commit:** 192b3c431
`whyNotText.branchPath` says `at the root` for the path `$`. One new test; UI-SPEC's branch-line row states it.

### NEEDS OWNER

None remaining. L (WR-07) and M (UI fix 7) were owner-approved expectation changes to pre-phase tests (`Lens.questions.characterisation.test.ts` LQ4, `StopCard.test.ts`), applied as above. Every other changed expectation was written in this phase.

### Skipped Issues

None.

### New public names

One value and one type, both in `@qadi/devtools`' root barrel (`packages/devtools/src/index.ts`, from `model/DockText.ts`):
- `dockText` (value)
- `DockText` (type)

New members of existing public types, which a hand-built double of them gains:
- `TimelineStore.live: ReadableStore<Timeline>` (required; `idleTimeline` gets one). `@qadi/devtools`.
- `WhyNotState.Running.evaluateAll: PlannedRun` and `WhyNotState.Running.evaluated: EvaluateAllOutcome | undefined` (required). `@qadi/devtools`.

`hostedDockRenderer` no longer exists (one `dockRenderer`; package-private). Island-internal changes to package-private types (not in a barrel): `PagePause.latest` now answers `LogPositions` (`ReadonlyMap<string, number>`) and `pauseAt` takes it; `Stamp` is `{ positions, at }`; `ChangesSession.clearView`; `guardedPage` in `effect-ui/TimeTravelService.ts`; `makePageSession` and `ChangesModel` read `timeline.live`.
`WhyNotText.branchPath` wording changed for the root path (`at the root`); `TimelineStore` and the `Running` members are in the changeset `devtools-explaining.md`.

Plan 27's 42-line surface list grows by `dockText` and `DockText`, and by the three new members above.

### Verification (run in the main checkout, no worktree)

- `pnpm build`: exit 0
- `pnpm exec tsc -p tsconfig.test.json --noEmit`: no error (one language-service warning, TS377053, in a test file I did not write)
- `node scripts/check-house-style.mjs`: 965 files clean
- `pnpm circular`: no cycle
- `pnpm exec vitest run --maxWorkers=6 --project devtools-ui --project devtools --project http --project core --project react --project effect-ui`: 434 files, 9930 tests passed
- `pnpm test:tstyche packages/devtools-ui packages/devtools`: 17 files, 126 tests passed
- `pnpm spec:api`: 1212 exports documented
- `pnpm spec:examples`: 161 blocks compile
- `pnpm spec:package` (gate 14): exit 0, 11 packages pack, resolve and authorize (700 runtime exports)
- `@qadi/example-plain-page` (typecheck, build, bundle sentinel, Playwright on 3231): 33 passed, including the new toolbar spec
- `@qadi/example-effect-ui` (typecheck, 85 unit tests, e2e and dev builds, sentinel, Playwright on 3221): 37 passed, including the page-pause spec
- I ran the Playwright steps with `pnpm exec playwright test`, not the packages' `check` scripts, because `check` runs `playwright install --with-deps chromium`, which is not on this shell's PATH (the Effect UI `scripts/e2e.mjs` exits 1 there with no output). No other step of either `check` was left out.
- Both servers stopped; nothing listens on 3221 or 3231.

---

_Fixed: 2026-12-08_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_

Follow-up verification after L and M (main checkout): `pnpm build`, tsc, house-style (965 files), `pnpm circular`, `pnpm spec:examples` clean; vitest devtools-ui, react, effect-ui: 180 files, 2599 tests passed; plain-page Playwright on 3231: 33 passed, no server left. `spec:package` and the Effect UI e2e were not re-run after L and M.

## Pass C: examples, docs and spec

## Phase 124 part C: Code Review Fix Report

Worktrees are off (`workflow.use_worktrees: false`): every fix was made and committed in the main checkout. Pin guard run before the first edit and before every commit: clean each time. Verification ran in the main checkout.

### Fixed Issues

### WR-16: ssr.spec.ts takes its origin from Playwright
**Commit:** b6d50191e (with WR-19, and the Next part of IN-21)
Every raw `fetch` is now the `request` fixture on a relative path; the one stream test, which cannot use the fixture (it reads a body whole), builds `new URL("/api/__decisions", baseURL)`. `playwright.config.ts` names `startPort` and `devPort` once, and both `baseURL` and `webServer` read them. New `test/e2e-origin.test.ts` (vitest, node environment) fails when any `e2e/**/*.ts` file holds an absolute `http(s)://` origin (mutation-checked by planting one).
Test expectations: `ssr.spec.ts` and `lens-geometry.spec.ts` existed at `a3fc681ab`. They moved onto `baseURL` without changing what they assert, so this is not an expectation change.

### WR-19: the Next `development` project browses localhost
**Commit:** b6d50191e
The project's `baseURL` and webServer `url` are `http://localhost:3212`. `originOf` is gone from `remedies.spec.ts` (relative paths, cookies by `url: baseURL`), and `lens-geometry.spec.ts` sets its cookie by `url: baseURL`. Under the throwaway run all 5 dev specs passed on a hydrated page, including the dock-driven remedies spec. No hydration unmount error appeared, so nothing to track as a defect. Committed ports are unchanged.

### WR-17: page-pause.spec.ts is self-contained
**Commit:** d1f9b0fbb
New fixture `pausePoliticsDraft` (`a-022`, politics draft by karim: the same values the generated row had, with its own title), added to `listing.ts` and `articles.ts` and pinned in `Catalog.test.ts`. The spec publishes only that article, so it no longer depends on running last, and the ordering comment is replaced. Run alone twice in a row (two invocations) and beside `guards`/`explaining`: passes. Limit recorded in the spec's header: it publishes once per server, and `playwright test` starts a fresh server per run, so `--repeat-each` inside one server would find the draft published.

### WR-20: the page-pause spec clicks the painted publish control
**Commit:** d1f9b0fbb
The loop is replaced by an explicit `:visible` publish locator that must count exactly 1 and have a box (a test failure otherwise, no `!`), clicked first; the article is clicked as a second step.

### WR-18: the remedies permission does not hide the policy
**Commits:** 5a264b6fd (three READMEs and three website pages), 5127ba481 (the upgrade guide)
One sentence in each. It differs from the review's suggested text on purpose: the review said "redact it at the sink", but `redactRecord` never touches the policy body (`Redaction.ts`, ADR-QD-235), so redaction cannot hide it. The sentence says the only true remedy, not granting the read permission. ADR-QD-246's matching sentence said "redacts or restricts" and now says it restricts the read permission, with a revision row (1.5).

### WR-21: the `rawRecordJson` row states what its type refuses
**Commit:** d8cdf3a1a
Now: a `Question` or a simulation outcome is refused by type; no second redaction is applied, so the text is only as projected as the records the timeline was fed (INV-QD-487). Overview revision 1.239.

### WR-22: five routes, not four
**Commit:** e083809e5
Both newsroom READMEs say five (the fifth, `remedies`, because the newsroom passes that option), and the Effect UI one says each route re-authorizes its own policy (`devtools:read` for the first four, read and remedies for `/__remedies`). The Next README's route list in the `api.ts` row gains `/__remedies`.

### WR-23: behaviour 36 counts eight tabs
**Commit:** d8cdf3a1a
Both "seven" mentions are "eight", the cited title is "on each of the eight tabs", and the a11y limit (eight section tabs, not the Inspector's four sub-views, phase 128) is stated. The same file's Log toolbar paragraph now places the counts line under the log with one shared reason beside the point buttons (part B moved them), and UI-SPEC's marking paragraph says the same. BEH-36 revision 1.6.

### IN-16: typo in the title of behaviour 36
**Commit:** d8cdf3a1a

### IN-17: the preset READMEs state the remedies default
**Commit:** 5a264b6fd
Since WR-01 changed the default to read AND remedies, the devtools README already said so (part A). `@qadi/devtools-ui`'s README now states it too, in place of "guard it with a policy that requires both".

### IN-18, IN-19: AGENTS.md section 13 and 13b
**Commit:** 41e9c0158
13b: `TimeTravelLive.ts` is the one module of `src/effect-ui/` that imports a value from `effect/ui/html`; `Recorded.ts` takes only types. Section 13's DOM bullet ends in one sentence with a full stop, and the 13b parenthetical sits after "pins it".

### IN-20: the production remedies route is asserted 404
**Commit:** 42f1a7ab4
`assert.strictEqual(answer.status, 404, ...)`; passes. The assertion was written in this phase (absent at `a3fc681ab`).

### IN-21: negative e2e checks wait for the probe; the page-pause filter names the dock's routes
**Commits:** 42f1a7ab4 (Effect UI), b6d50191e (Next), d1f9b0fbb (page-pause filter)
`explaining.spec.ts` and `remedies.spec.ts` wait for the dock's own `/__remedies` response and assert its 403 before asserting absence; the Simulator's one-second wait is the what-if section appearing; the production `devtools.spec.ts` check waits for the probe (404). The page-pause request filter excludes exactly the five dock routes, built with `devtoolsPath`, and no longer the whole `/__` prefix.
Test expectations: `devtools.spec.ts` existed at base, but its `waitForTimeout(500)` in the remedies test was written in this phase; the base file's other `waitForTimeout(300)` calls are untouched.

### IN-22: BEH-QD-991's variance sentence
**Commit:** d8cdf3a1a
BEH-38 revision 1.6.

### Also found while verifying: `pnpm spec:website-examples` was red at HEAD
**Commit:** 5127ba481 (in the upgrade guide)
Part B made `TimelineStore.live` required; the compiled wrapper example in upgrading.md did not forward it (`TS2741`). Fixed, and the guide now names `TimelineStore.live`, `WhyNotState.Running`'s two members, `TimelineDiff.Diff.crossEnvironment` and `dockText`.

### Docs checked against the code as it is now
- `dockText`/`DockText` are named in the devtools README and website page (the `*Text` sentence), the upgrade guide, and the changeset already named them.
- Log toolbar counts and reasons: BEH-36 and UI-SPEC updated; README/website describe the buttons only.
- Why-not root path, focus ring until blur: no README or website page states either; BEH-QD-936 and the UI-SPEC row were part B's.
- Remedies default (read AND remedies): all READMEs, website pages and the upgrade guide agree.

### NEEDS OWNER

None. No expectation that existed at `a3fc681ab` was changed in substance. The only base files touched (`ssr.spec.ts`, `lens-geometry.spec.ts`) moved onto `baseURL` and `url: baseURL` with the same assertions, as the brief allows.

### New public names

None. `pausePoliticsDraft` and `pausePoliticsHeadline` are the Effect UI example's own fixtures.

### Verification (main checkout)

- `pnpm spec:examples`: 161 blocks compile
- `pnpm spec:website-examples`: 134 blocks compile (red before the upgrade guide fix)
- `pnpm website`: built, 47 pages, rc 0
- `pnpm spec:api`: 1212 exports documented
- `pnpm spec:claims`: 8 claims registered
- `pnpm spec:gates`: 32 steps match, 242 references resolve
- `bash spec/scripts/verify-traceability.sh --strict`: PASS 21, FAIL 0, SKIP 0
- `node scripts/spec-revise.mjs --check`: every Revision matches
- `node scripts/check-house-style.mjs`: 965 files clean
- `node scripts/check-dod-table.mjs`: 32 steps match
- `pnpm exec changeset status`: rc 0
- Effect UI example: typecheck clean; vitest 85 passed; `build:e2e` and `build:dev` rc 0; Playwright on 3221/3222: 37 passed (both projects); `page-pause.spec.ts` alone, twice (two invocations): 1 passed each; with `guards` and `explaining`: 4 passed. Run with `pnpm exec playwright test` (not the package's `check`, which runs `playwright install --with-deps`, as part B recorded).
- Next example: typecheck clean; vitest 59 passed (10 of them the new origin test); `next build` rc 0; Playwright from an untracked throwaway config on 3299 (start) and 3298 (dev): 44 passed. The throwaway config was deleted. Nothing touched 3211 or 3212.
- The plain page was not touched, so its suite was not re-run.
- Every server I started is stopped; nothing listens on 3221, 3222, 3298 or 3299.

---

_Fixed: 2026-12-08_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
