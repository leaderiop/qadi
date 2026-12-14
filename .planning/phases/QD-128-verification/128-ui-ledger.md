# Phase 128 — UI ledger

**Built:** 2026-12-14, plan 128-01, from the phase base commit `7931441274f992c8408e71432cc9b6abd2304b96` (`128-01-base.sha`).
**Sources:** every finding of `122-UI-REVIEW.md` to `127-UI-REVIEW.md` (top fixes, pillar findings, recommendations,
needs-human-review items and visual-check ledger rows), every "verified in Phase 128", "Phase 128's journeys" and "unresolved until
128" row of `122-UI-SPEC.md` to `127-UI-SPEC.md`, `125-VERIFICATION.md` (deferred 1 to 3), `125-VALIDATION.md` (manual-only rows),
`126` and `127` `deferred-items.md`, and the 128 deferrals of `122-CONTEXT.md`, `123-CONTEXT.md`, `124-REVIEW-FIX.md` and
`127-VERIFICATION.md`.

**Rules of the ledger.**
- Rows are numbered `L-01` upward in phase order, then in each review's own item order (top fixes, then pillars 1 to 6, then the
  review's other lists), then the UI-SPEC rows and the phase's other documents. A later plan names a row by its id.
- A finding two sources report is one row citing both, never two rows that could disagree.
- `fixed <commit>` only where `git log -S` or `git log -G` on the changed code names the commit (the token searched is in the
  finding cell's evidence); with no such evidence the row stays `open`. A `fixed` row may still name a re-check in `target`.
- Severity: `BLOCKER`, `WARNING` and `minor` are the review's own; a visual check a review could not make is `minor`; `spec row` is
  a row of a UI-SPEC or of another phase document (CONTEXT, VERIFICATION, VALIDATION, deferred items) that left a check to 128.
- `target` names the 128-UI-SPEC row, the 128-CONTEXT decision or the plan step that closes or re-checks the row.

## Ledger

| id | source | severity | finding | status | target |
|----|--------|----------|---------|--------|--------|
| L-01 | 122-UI-REVIEW top fix 1; pillar 6 warning 1; needs_human_review "added by this review" (ring clipping) | WARNING | The focus ring is clipped in the scrolling tablist and the rail (`.qd-tab`, `.qd-rail-item`, offset 2px outside a 32px scroller); `-G 'qd-tab:focus-visible'` | fixed `b5d6397b6` (122 review fix WR-01) | Re-checked by every journey step: 128-UI-SPEC Reflow R2 and R3, CONTEXT D-14 |
| L-02 | 122-UI-REVIEW top fix 2; pillar 4 warning 1 | WARNING | `.qd-ink--deny` uses weight 700, which the contract forbids; `-S 'font-weight: 700'` | fixed `b5d6397b6` (WR-03) | The review re-reads it in screenshots (D-21) |
| L-03 | 122-UI-REVIEW top fix 2 ("in the same pillar"); pillar 4 warnings 2 to 4 | WARNING | Heading line height not 1.2, labels 400 not 600, no header tracking, `.qd-insp-heading` 0.6px not 0.05em; `-G 'letter-spacing'` | fixed `b5d6397b6` (WR-04) | The review (D-21) |
| L-04 | 122-UI-REVIEW top fix 3; pillar 5 warnings 1 to 3 | WARNING | The spacing scale declared and almost unused, `.qd-guard-line` 2px off-scale, `.qd-panel` 8px against the spec's 16px; `-G 'qd-guard-line'`, `-G 'qd-panel \{.*padding: var\(--qd-space-lg\)'` | fixed `b5d6397b6` (WR-05) | The review (D-21) |
| L-05 | 122-UI-REVIEW pillar 1, note on the pill | minor | The pill's counts, short form and hint are CSS generated content, so a stripped sheet leaves a bare `qadi` pill | recorded: accepted as a fragility, not a defect (plan 28's axe fix, ADR-QD-242 1.5 owner decision on the pill's one text node); how a screen reader speaks it is L-21 | D-16 (L-21) |
| L-06 | 122-UI-REVIEW pillar 1, note on the lens toggle | minor | The lens popover and the disabled Lens toggle carry their reason in `title`; the `aria-describedby` was not re-verified | open | CONTEXT D-13, BEH-QD-1077, owner approval 1 (the Lens button carries no `title` while paused or with no guard registry) |
| L-07 | 122-UI-REVIEW pillar 2 warning 1; pillar 6 warning 3 | WARNING | `.qd-tab` and `.qd-row--body` have no hover state; `Stylesheet.ts` holds no `:hover` rule for either (skipped by 122 review fix IN-09 as a polish follow-up) | open | Fix wave (D-23) |
| L-08 | 122-UI-REVIEW pillar 2 warning 2 | WARNING | `.qd-strip-dot--absent` paints a status dot in the verdict colour `--qd-deny` (`Stylesheet.ts:130`) | open | Fix wave (D-23); the status dots in forced colours are L-11 |
| L-09 | 122-UI-REVIEW pillar 2, dead CSS | WARNING | `.qd-flash`, `@keyframes qd-flash` and `--qd-flash-color` are dead CSS; `-S 'qd-flash-color'` | fixed `b5d6397b6` (WR-06) | None |
| L-10 | 122-UI-REVIEW pillar 3, note on the selected lists | minor | `.qd-rail-item--selected` uses no accent while `.qd-guard--picked` does (`Stylesheet.ts:292`), so the two selected lists differ | open | The review (D-21), with 128-UI-SPEC's ledger-table row on the Policies rail's `aria-current` |
| L-11 | 122-UI-REVIEW pillar 3 warning; pillar 6 warning 2; needs_human_review (plan 13's forced-colours styles, and "added by this review": the selected row and `aria-pressed`); 122-UI-SPEC Color ("Forced colours … verified in Phase 128", lens outline line styles) and Motion and accessibility ("Forced colours … Verified in Phase 128") | WARNING | Forced-colours rules exist only for the lens outlines: the selected row, the `aria-pressed` fill, the selected tab's underline, the verdict tag fills and the status dots lose their colour | open | CONTEXT D-12, BEH-QD-1076, INV-QD-519, 128-UI-SPEC Color "Forced colours" Table A |
| L-12 | 122-UI-REVIEW pillar 3, redundant transition | minor | The redundant `.qd-pill, .qd-dock { transition: opacity }` rule and its reduced-motion override; `-S 'transition: opacity'` | fixed `b5d6397b6` (WR-07) | None |
| L-13 | 122-UI-REVIEW pillar 4, note on tabular numerals | minor | The grid's counts line and `.qd-count` (`Stylesheet.ts:421`) have no `tabular-nums` | open | Fix wave (D-23) |
| L-14 | 122-UI-REVIEW pillar 4, note on restated text properties | minor | The island does not restate `letter-spacing`, `text-transform` or `word-spacing` | recorded: a known gap recorded in BEH-QD-935, not re-raised by the review | None |
| L-15 | 122-UI-REVIEW pillar 5, note on fixed dimensions | minor | Off-scale fixed dimensions with no row in the exceptions table (`.qd-rail` 200px, `.qd-explorer-json` 160px, `.qd-stop-reason` 96px, `.qd-sim-label` 130px, `.qd-chip` radius 10px) | open | The review (D-21) |
| L-16 | 122-UI-REVIEW pillar 5, note on target size | WARNING | `.qd-chip-remove` is about 18px tall, under the 24px WCAG 2.5.8 minimum (`Stylesheet.ts:428` sets no `min-height`) | open | Fix wave (D-23) |
| L-17 | 122-UI-REVIEW pillar 6, note on `invalidate all` | minor | `invalidate all` has no confirmation | recorded: a kept finding (49 #2), not re-raised by the review | None |
| L-18 | 122-UI-REVIEW needs_human_review, plan 18 | minor | The eviction focus and the evaluation-id ellipsis, unobserved in a real Chromium | open | The Log journey (D-05) and the review's 5,042-row screenshots (D-21) |
| L-19 | 122-UI-REVIEW needs_human_review, plan 13 (the flash and the reduced-motion styles) | minor | The lens flash and its reduced-motion replacement, unobserved in a browser | open | The review (D-21) |
| L-20 | 122-UI-REVIEW needs_human_review (the lens halo over varied page colours); 122-UI-SPEC states row "Lens outlines over arbitrary host backgrounds"; 123-UI-SPEC states row "Lens over a hostile host, inside the lazily loaded dock" | spec row | The lens halo and outlines over arbitrary, light-on-dark and hostile host pages | open | 128-UI-SPEC ledger table, row "122: the lens halo …": one review screenshot each over the hostile page in both schemes, and a journey step that picks a gate on the hostile page (D-05, D-21) |
| L-21 | 122-UI-REVIEW needs_human_review, the screen-reader pass | minor | A real screen-reader pass: the two live regions, the pill's generated content, the grid's hidden-cue spans, the popover's focus return | open | CONTEXT D-16: a human-verification item in `128-VERIFICATION.md` (VoiceOver over the development build) |
| L-22 | 122-UI-SPEC states row "Rows with differing verdicts across a pair" | spec row | The differing-pair visual state (`--qd-warn-tint` and `⇅ differs`), held so far by contrast rows only | open | A journey step on the plain page's pair rows and a review screenshot (D-05, D-21) |
| L-23 | 122-CONTEXT deferred list ("keyboard journeys on a 5,000-record backlog in development and production builds, axe on every tab, forced colours and 400% zoom"); 122-CONTEXT hostile-host journeys | spec row | Keyboard journeys on a 5,000-record backlog in both builds, axe on every tab, 400% zoom, the hostile-host journeys | open | CONTEXT D-02, D-03, D-05, D-11, D-14 (ADR-QD-251 sections b, c, e, h) |
| L-24 | 122-CONTEXT (the spike's carried gap and harness note); ADR-QD-242 "Known gap carried to the large-feed benchmark" | spec row | The large-feed benchmark, and ADR-QD-242's carried gap (the 4x throttle at 500 records/s, the `rate_500` frame p95 on its bound) | open | CONTEXT D-17 to D-20 (ADR-QD-251 sections j to m, `feed.criteria.json`) |
| L-25 | 123-UI-REVIEW top fix 1; pillar 1 warning; pillar 2 warning; pillar 6 warning (first) | WARNING | The Next production page reads `guards 0` with an enabled Lens over an empty registry, where 122's contract says disabled with `no guard registry`, and the Effect UI newsroom shows the disabled state in the same build mode | open: the owner accepted `guards 0` and an enabled Lens on 2026-12-07 (123-UI-SPEC's amended example row, `examples/nextjs-newsroom/e2e/lens.spec.ts:58`), and 128-UI-SPEC's ledger table sets 122's disabled state as the target, so the review reconciles the two | 128-UI-SPEC ledger table, row "123 item 1"; Next's existing `island.spec.ts` from the 3299/3298 copy (D-08) |
| L-26 | 123-UI-REVIEW top fix 2; pillar 6 warning (second) | WARNING | No production e2e proves the lens geometry; the plain page's production backstop proves only that the overlay is styled | open | 128-UI-SPEC ledger table, row "123 item 2": the plain page's production journey reads one box's `--qd-x/--qd-y/--qd-w/--qd-h` against the gate's rect |
| L-27 | 123-UI-REVIEW top fix 3; pillar 5 | WARNING | The pill's inset is a raw `16px` and `32px`, not `--qd-space-lg`; `-G 'right: calc\(var\(--qd-space-lg\)'` | fixed `91f580cf0` (123 review fix X-1) | None |
| L-28 | 123-UI-REVIEW recommendation 4; pillar 6 warning (third) | minor | `FOCUS_FRAMES = 10` (`mount/Eager.ts:20`, a `shortcut:`): on a slow first draw the selected tab is never focused | open | CONTEXT D-15, BEH-QD-1079, owner approval 2 (focus after the renderer's first commit) |
| L-29 | 123-UI-REVIEW recommendation 5 | minor | Every production dock carries `data-qadi-renderer="qadi-dock-renderer"` (`dock/Renderer.tsx:90`), a gate sentinel visible in the inspector | open | The review (D-22) |
| L-30 | 123-UI-REVIEW recommendation 6 | minor | `examples/nextjs-newsroom/src/client/HydrationDrops.tsx:16` uses an inline `style={{…}}`, which breaks a strict style policy if copied | open | The review (D-22) |
| L-31 | 123-UI-REVIEW pillar 6, note on plan 17's two red backlog specs | minor | Plan 17 left two `/__decisions/backlog` specs red | recorded: resolved in 123 by moving them into the development project (`e2e/dev/decision-backlog.spec.ts`, plan 21's green `check:pr`), as the review states | None |
| L-32 | 123-CONTEXT deferred list and D-14's re-assertion note ("the CSP re-assertion in those journeys") | spec row | The strict-policy re-assertion (zero `securitypolicyviolation`, zero console errors) in the journeys of both builds | open | CONTEXT D-05 (ADR-QD-251 section e) |
| L-33 | 123-CONTEXT deferred list ("a WebKit or Firefox project if 128 wants one") | spec row | A WebKit or Firefox Playwright project | recorded: rejected, Chromium only, citing ADR-QD-245 section h's three-engine measurement (CONTEXT D-10, ADR-QD-251 section g) | None |
| L-34 | 123-CONTEXT deferred list ("the website pages for the presets") | spec row | Website pages for the server and client presets and production loading | open | CONTEXT D-25 |
| L-35 | 124-UI-REVIEW top fix 1 (BLOCKER); visual-check ledger 5 | BLOCKER | The Log toolbar wraps onto two lines in the 320px bottom dock and splits `Mark as point A` from its reason; `git show 67407ae01` (`Log.tsx`, `toolbar.spec.ts`) | fixed `67407ae01` (124 review fix WR-09) | Re-checked at W-1280: 128-UI-SPEC ledger table, row "124: the Log toolbar …" (one control row, at least 4 grid rows); 124-VERIFICATION notes it was not re-captured in a browser |
| L-36 | 124-UI-REVIEW fix 2 | WARNING | `.qd-jump` uses a raw `16px`; `-G 'qd-jump \{'` | fixed `7627a54e5` | None |
| L-37 | 124-UI-REVIEW fix 3 | WARNING | The point tag is filled `--qd-select` with a `--qd-border` outline; `-G '\.qd-point'` | fixed `7627a54e5` | None |
| L-38 | 124-UI-REVIEW fix 4 | WARNING | The calibration refusal title is 12px (`.qd-stop-lead`), not Heading 14px | fixed `7627a54e5` | None |
| L-39 | 124-UI-REVIEW fix 5 | WARNING | Changes says `No decision changed` for the plain page's flagged cross-environment pair; `-G 'different environments'` in `packages/devtools/src/model` | fixed `5d1e02159` | None |
| L-40 | 124-UI-REVIEW fix 6 | WARNING | The `evaluated on request` tag uses `--qd-text` ink; `-G 'qd-tag--muted'` | fixed `7627a54e5` | None |
| L-41 | 124-UI-REVIEW fix 7 | WARNING | The ring on a script-focused heading lasts one task after a pointer press; `-S 'focusWithRing'` in `dock/Focus.ts` | fixed `21090bf55` (and `0346c8680`) | Every journey step reads the ring (D-05) |
| L-42 | 124-UI-REVIEW fix 8 | minor | The arrow glyphs use a raw `top: -8px`; `-G 'calc\(-1 \* var\(--qd-space-sm\)\)'` | fixed `7627a54e5` | None |
| L-43 | 124-UI-REVIEW fix 9 | minor | A root branch path reads `at $`; `-S 'at the root'` in `packages/devtools/src/model` | fixed `192b3c431` | None |
| L-44 | 124-UI-REVIEW visual-check ledger 1; 124-UI-SPEC states row "Sequence view drawing"; 124-UI-SPEC Color ("Forced colours (verified in Phase 128, as 122)", the trace bars) | spec row | The trace's in-flight bar, arrow heads and 96px-lane sequence scroller were never seen with port calls; the trace bars in forced colours | open | 128-UI-SPEC ledger table, row "124: trace bars in forced colours; the sequence view drawn": a journey step toggles `Trace view` to the sequence on a record with port calls; Table A (D-12) |
| L-45 | 124-UI-REVIEW visual-check ledger 2 | minor | Not checked: the popover's "closest" line wrapping at 280px (needs a denied gate with a linked decision) | open | The review (D-21) |
| L-46 | 124-UI-REVIEW visual-check ledger 3 (calibration card part) | minor | Not checked: the calibration card's look (the plain page's deny has no unmeasured branch); its heading ring is L-41 | open | The review (D-21) |
| L-47 | 124-UI-REVIEW visual-check ledger 4 | minor | Not checked: the Changes two-column region at 560px and the tint with a real diff | open | The review (D-21) |
| L-48 | 124-UI-SPEC states row "Top-level tablist with eight tabs at narrow widths"; 125-UI-REVIEW pillar 2 note on the sub-tablist (line 97) and visual-check ledger 1; 125-UI-SPEC states row "Two tablists that scroll"; 126-UI-SPEC states row "Eleven top-level tabs and two scrolling tablists"; 125-VALIDATION manual-only row 2 | WARNING | Both tablists scroll in their own box at narrow widths; at 320px the sub-tablist clips `Explanation` mid-word at the left edge with no scroll cue | open | CONTEXT D-14, BEH-QD-1078, 128-UI-SPEC Reflow R5 |
| L-49 | 124-UI-SPEC states row (host `showModal()`); 125-UI-SPEC states row (host `showModal()`); 126-UI-SPEC states row "A host modal makes the banner inert" | spec row | A host `<dialog>` opened with `showModal()` makes the dock and the sandbox banner inert until it closes | open | 128-UI-SPEC ledger table, row "126: `showModal()` …": accepted and re-pinned in both builds, not changed (D-05, ADR-QD-242 "Host modals") |
| L-50 | 124-REVIEW-FIX (the a11y limit: eight section tabs, not the Inspector's sub-views, phase 128) | spec row | The axe scan covers the section tabs and not the Inspector's sub-views | recorded: superseded, because the journeys and the axe helper cover every sub-view (L-23; CONTEXT D-05, D-11) | None |
| L-51 | 125-UI-REVIEW fix 1 (BLOCKER) | BLOCKER | The replay counts contradict each other (`27 of 42 reproduce` against `among 0 compared`); `-G 'Replayed'` in `ImpactReplayText.ts` | fixed `b22da7798` (125 UI-01) | None |
| L-52 | 125-UI-REVIEW fix 2 | WARNING | The Pins tally is styled as an upper-cased label, not the focal heading, and does not share its line with `Export pins`; `-G 'qd-pins-tally'` in `PinsPanel.tsx` | fixed `ad236e2ff` (UI-02) | None |
| L-53 | 125-UI-REVIEW fix 3 | WARNING | No tabular numerals on any new count; `-G 'qd-pins-tally, .qd-pins-draft-tally'` | fixed `e674ad55c` (UI-03) | None |
| L-54 | 125-UI-REVIEW fix 4 | WARNING | The stored-pins refusal title keeps `.qd-stop-lead`; `-G 'qd-stop .qd-card-title'` | fixed `82b39eade` (UI-04) | None |
| L-55 | 125-UI-REVIEW fix 5 | WARNING | Coverage on a draft is all hatched with no explanation; `-G 'draft'` in `CoverageText.ts` | fixed `6099f60b1` (UI-05) | None |
| L-56 | 125-UI-REVIEW fix 6 | WARNING | The Diff summary hides narrowings; `-G 'narrowing'` in `PolicyDiffText.ts` | fixed `bd1b97859` (UI-06) | None |
| L-57 | 125-UI-REVIEW fix 7 | WARNING | The replay scope is split per environment and capitalised | fixed `b22da7798` (UI-07) | None |
| L-58 | 125-UI-REVIEW fix 8 | WARNING | The `Not seeded from the record:` field names are not in `<code>`; `-G '<code>'` in `PinsPanel.tsx` | fixed `d8096a8c5` (UI-08) | None |
| L-59 | 125-UI-REVIEW fix 9 | WARNING | `replay in simulator` and `Pin question` show on every decision row, neither gated on replayability | open: `6de9b4835` words what pinning a withheld record means, and both buttons are still shown on every `TimelineDecision` (`Inspector.tsx:262`) | Fix wave (D-23) |
| L-60 | 125-UI-REVIEW fix 10 | minor | A diff run that finishes while started elsewhere is not announced; `-G 'announce'` in `DiffPanel.tsx` | fixed `480d0a5c0` (125 review fix WR-A-02) | 128-UI-SPEC ledger table, row "125 item 10": read back by the Policies journey (D-05) |
| L-61 | 125-UI-REVIEW pillar 3 note (the reached shade not verified) and visual-check ledger 2; 125-VERIFICATION deferred 1; 125-VALIDATION manual-only row 1; 125-UI-SPEC Color ("This is verified in Phase 128", the coverage swatch) | spec row | The coverage shade (6%), the 1px hatch and the swatch, in both themes and forced colours; the reached shade was never seen | open | 128-UI-SPEC ledger table, row "125 VERIFICATION 1": review screenshots from a fixture that keeps the loaded revision, both themes and forced colours (D-12, D-21) |
| L-62 | 125-UI-REVIEW pillar 3, note on the hatch | minor | The unreached hatch reads as a struck square at 1280px, close to a glyph at 8px | open | The review (D-21) |
| L-63 | 125-UI-REVIEW visual-check ledger 3 (popover order); 125-VERIFICATION deferred 2 | spec row | The lens popover's button order on a linked gate, never seen in a real browser (unit-pinned in `Popover.test.ts`) | open | 128-UI-SPEC ledger table, row "125 VERIFICATION 2": read by the lens journey (D-05) |
| L-64 | 125-UI-REVIEW pillar 6, note on the capture step | minor | A locator call hung the throwaway capture after the coverage screenshot | recorded: the review's own throwaway script's timing; no product defect was found and the script was deleted | None |
| L-65 | 125-VERIFICATION deferred 3; 125-VALIDATION manual-only rows 3 and 4; 125-UI-SPEC "Key reference" ("keyboard journeys are Phase 128's") | spec row | Keyboard journeys through Pins, Diff, Replay and Coverage; the Policies toolbar groups keep each reason beside its button at 280px and 1280x320 | open | CONTEXT D-05 and D-14 (the Test sub-tab at 280 to 320px is L-48) |
| L-66 | 125-UI-REVIEW visual-check ledger 4 and 5 | minor | Checked: the Test sub-view at 320px, coverage and replay at 320 and 1280 | recorded: checked in 125's captures with no defect of their own (the replay's copy is L-51) | None |
| L-67 | 125-VALIDATION manual-only row 5 (the 3211 tunnel copy of the Next e2e) | spec row | The Next e2e cannot run on its committed ports 3211 and 3212 here | recorded: a procedure, not a defect: Next's e2e runs only from an uncommitted copy of its config on 3299 and 3298 (CONTEXT, Ports) | None |
| L-68 | 126-UI-REVIEW fix 1 (BLOCKER) | BLOCKER | Matrix row headers collapse to 66px and break mid-word; `-G 'qd-matrix-rowhead.*min-width'` | fixed `cdef658a1` | None |
| L-69 | 126-UI-REVIEW fix 2 | WARNING | The corner header is painted over when the grid scrolls sideways; `-G 'thead th.qd-matrix-corner'` | fixed `cdef658a1` | None |
| L-70 | 126-UI-REVIEW fix 3 | WARNING | The cell title is an upper-cased label, not a Heading; `-G 'qd-card-title qd-matrix-pane-title'` | fixed `cdef658a1` | None |
| L-71 | 126-UI-REVIEW fix 4 | WARNING | `tabular-nums` missing on the banner, the sandbox detail, the directory sentence and the lane count; `-G 'tabular-nums'` | fixed `cdef658a1` | None |
| L-72 | 126-UI-REVIEW fix 5 | WARNING | An open who-can row has no selected mark; `-G 'qd-whocan-row--selected'` | fixed `cdef658a1` | None |
| L-73 | 126-UI-REVIEW fix 6 | WARNING | The who-can candidate phrase is not 600; `-G 'qd-strong'` in `WhoCanPanel.tsx` | fixed `cdef658a1` | None |
| L-74 | 126-UI-REVIEW fix 7 | WARNING | `SANDBOX` is toned warn, not muted; `-G 'qd-tag--muted'` in `Popover.tsx` | fixed `cdef658a1` | None |
| L-75 | 126-UI-REVIEW fix 8; 126-UI-SPEC Color ("In forced colours the banner … the selected cell keeps a 3px Highlight bar … Verified in Phase 128") | WARNING | The selected matrix cell has no forced-colours mark; `-G 'qd-matrix-cell--selected.*Highlight'` | fixed `cdef658a1` | Re-checked by D-12's forced-colours table and journey (Table A) |
| L-76 | 126-UI-REVIEW fix 9 | WARNING | The directory state sentence is styled as a Label (`.qd-small`); `-G 'qd-small'` in `AccessForm.tsx` | fixed `cdef658a1` | None |
| L-77 | 126-UI-REVIEW fix 10 | minor | Faults are restated four times in one who-can result (the review suggests dropping `, faults: …` from the measured-under line) | open: `cdef658a1` fixed items 1 to 9 and 11 only, and the spec amendment was not made | The review (D-21) |
| L-78 | 126-UI-REVIEW fix 11 | minor | The grid box and pane carry an undeclared 480px maximum height | fixed `cdef658a1` (the 480px bound recorded in 126-UI-SPEC's spacing table) | None |
| L-79 | 126-UI-REVIEW visual-check ledger 5 (NotCaptured) | minor | Not checked: the `NotCaptured` tone (the plain page holds no snapshot) | open | The review (D-21) |
| L-80 | 126-UI-REVIEW visual-check ledger 7 | minor | Not captured: the strip's sandbox item, the Sandbox panel and the banner (development only) | open | The development build's Sandbox journey (D-05) and the review's screenshots (D-21) |
| L-81 | 126-UI-REVIEW visual-check ledger 1 to 4 and 6 | minor | Checked: the sticky header and row header, the detail pane from 720px, the who-can limits panel, the fault list, the strip's faults item | recorded: checked in 126's captures; their defects are L-68 and L-69 | None |
| L-82 | 126-UI-SPEC "No new single-key shortcut … keyboard journeys are Phase 128's"; 126 `deferred-items.md` (plan 25: the Sandbox tab under a development build not covered by the e2e) | spec row | Axe and keyboard on the Access and Sandbox tabs, the Sandbox tab in a development build, and a large matrix in a browser | open | CONTEXT D-05 and D-11; the matrix at its bound is one of the review's screenshots (D-21) |
| L-83 | 126 `deferred-items.md` (plan 25, "Superseded by owner decision (2026-12-10, Check by position)") | spec row | Axe's `incomplete` colour-contrast results at a scroll edge | recorded: decided by the owner on 2026-12-10, kept as the acceptance rule (`INCOMPLETE_ACCEPTED` and the measured scroll-edge rule, CONTEXT D-11) | None |
| L-84 | 127-UI-REVIEW top fix 1 | WARNING | An undetermined `!` explanation node is toned bold red; `-G 'yellow'` in `packages/cli/src/ExplainLayout.ts` | fixed `c01a85e90` | None |
| L-85 | 127-UI-REVIEW top fix 2; pillar 1 (the double colon at `CliText.ts:132`) | WARNING | Four terminal refusals name no fix, and the port-in-use line chains two colons; `-G 'raise the server'`, `-S 'the port is in use; pass another'` in `CliText.ts` | fixed `a18bcfe7e` | None |
| L-86 | 127-UI-REVIEW top fix 3 | WARNING | `explain` section headings are not bold; `-G 'bold'` in `packages/cli/src/TerminalText.ts` | fixed `c01a85e90` | None |
| L-87 | 127-UI-REVIEW recommendation 4 | minor | The trace chip is a row of two full-size buttons, not a chip | fixed `cce4abac1` (127-UI-SPEC amended to the row as built and reviewed) | The review (D-21) |
| L-88 | 127-UI-REVIEW recommendation 5 | minor | The copy result sits inline in the chip row, not on its own line | fixed `cce4abac1` (127-UI-SPEC amended to the row as built and reviewed) | The review (D-21) |
| L-89 | 127-UI-REVIEW recommendation 6 | minor | `.qd-strip-item--upstreams` has no `tabular-nums`; `-G 'qd-strip-item--upstreams'` | fixed `cce4abac1` | None |
| L-90 | 127-UI-REVIEW recommendation 7; 127 `deferred-items.md` ("For phase 128: the cause cell's description is read twice") | WARNING | The cause cell (and 124's id cell) set `title` and `aria-describedby` to one sentence, so it is read twice (`Log.tsx:300`, `:311`) | open | CONTEXT D-13, BEH-QD-1077, owner approval 1 |
| L-91 | 127-UI-REVIEW recommendation 8; visual-check ledger "Terminal layouts at 80 columns" | minor | `qadi tail` at 80 columns: only time and verdict are padded, a typical line is about 88 columns | recorded: padding subject and action to the widest cell seen so far moves columns mid-stream, which is worse than ragged fields, and the contract caps fields rather than pads them (CONTEXT D-24) | None |
| L-92 | 127-UI-REVIEW pillar 6, minor issue 2 | minor | `Effect.runFork` in the copy click handler has no failure branch | recorded: `copyText` answers closed outcomes, so nothing is lost (the review's own verdict) | None |
| L-93 | 127-UI-REVIEW visual-check ledger "280px side dock: no Inspector element passes the right edge" | minor | Not checked in 127's review | open | The 280px side-dock pass of the journeys (CONTEXT D-14) |
| L-94 | 127-UI-SPEC states row "Ten Log columns at a narrow-but-above-720px container" | spec row | At 720 to about 900px the ten Log columns share 350 to 520px; cells ellipsize | open | CONTEXT D-14 (the Log at 720 to 900px keeps every column header readable or described) and the review (D-21) |
| L-95 | 127-UI-SPEC Color ("In forced colours, the chip's 1px border becomes CanvasText … Phase 128 verifies this") | spec row | The trace chip's border and button in forced colours | open | CONTEXT D-12, the forced-colours journey |
| L-96 | 127-UI-SPEC "No new key is added … keyboard journeys are Phase 128's"; 127-CONTEXT deferrals (keyboard journeys and axe on the served page; the website pages for the CLI and the MCP server) | spec row | A keyboard pass and axe on the page `qadi devtools` serves; the website pages for the CLI and the MCP server | open | CONTEXT D-07 and D-25 |
| L-97 | 127-VERIFICATION human verification 1 to 3 (the Effect DevTools trace, the terminal and served-dock look, a third-party MCP client) | spec row | Three human checks of phase 127 | recorded: passed by the owner on 2026-12-14 | None |
| L-98 | 127-UI-REVIEW visual-check ledger (served page, cause cell and caused-by line, terminal output goldens, cause column width, cause column under 720px, chip row placement, refusal tone) | minor | Cited or checked from code in 127's review | recorded: cited or checked; their defects are L-84 to L-90 | None |
| L-99 | 128-08 J-LOG (`examples/plain-page/e2e/journeys/log.spec.ts`), both builds | WARNING | `Clear filters` on the filtered-empty card loses focus: Enter clears the filters, the card and its button unmount, and the dock's root holds no focused element (the document's focus is on `body`); the step `Enter on Clear filters` is left out of J-LOG | open | Fix wave (plan 27): focus lands in the Log after the rows return (for example the filter or the grid's tab-stop row), and J-LOG's `Enter on Clear filters` step is added back |

## The carried items of 128-CONTEXT `<specifics>`

| item | carried item | ledger ids | CONTEXT decision |
|------|--------------|------------|------------------|
| 1 | 127 deferred items and UI review 7: the cause and id cells read twice | L-90 | D-13 |
| 2 | 127 human-verification items 1 to 3 | L-97 | covered, nothing to do |
| 3 | 127 UI review 8: `qadi tail` at 80 columns | L-91 | D-24 |
| 4 | 127 UI-SPEC: ten Log columns at 720 to 900px | L-94 | D-14 and the review |
| 5 | 127 deferred: keyboard journeys and axe on the served page, the website pages for the CLI and MCP | L-96 | D-07, D-25 |
| 6 | 126 and 125 UI-SPEC: a host `showModal()` makes the dock and the banner inert | L-49 | D-05 |
| 7 | 126 UI review 8: the matrix cell's forced-colours mark | L-75 | D-12 |
| 8 | 126 deferred: axe and keyboard on the Access and Sandbox tabs, a large matrix in a browser | L-82, L-80 | D-05, D-11, D-21 |
| 9 | 125 VERIFICATION deferred 1: the coverage shade, hatch and swatch | L-61, L-62 | D-12, D-21 |
| 10 | 125 VERIFICATION deferred 2: the lens popover order on a linked gate | L-63 | D-05 |
| 11 | 125 VERIFICATION deferred 3 and VALIDATION rows 2 to 4: keyboard through Pins, Diff, Replay and Coverage; the Test sub-tab and toolbar at 280 to 320px | L-65, L-48 | D-05, D-14 |
| 12 | 125 UI review (line 97): the sub-tablist clipped mid-word with no cue | L-48 | D-14 |
| 13 | 124 UI-SPEC: forced colours of the trace bars, the eight-tab overflow, the sequence view's drawing | L-44, L-48 | D-12, D-14, D-05 |
| 14 | 124 REVIEW-FIX: the a11y limit (section tabs, not the sub-views) | L-50 | superseded by D-05 |
| 15 | 123 UI review 4: the ten-frame focus cap; 123 UI review 1 to 3, 5 and 6 | L-28; L-25, L-26, L-27, L-29, L-30 | D-15; D-22 |
| 16 | 123 CONTEXT: the CSP re-assertion; a Firefox or WebKit project; the website pages for the presets | L-32, L-33, L-34 | D-05, D-10, D-25 |
| 17 | 122 UI review: forced colours; the tab and rail ring clipping; a real screen-reader pass; the lens halo | L-11, L-01, L-21, L-20 | D-12, D-14, D-16, D-21 |
| 18 | 122 CONTEXT: the hostile-host journeys, 400% zoom, the large-feed benchmark and ADR-QD-242's carried gap | L-23, L-24 | D-05, D-14, D-17 to D-20 |
| 19 | 122 UI-SPEC: the differing-pair visual state and the lens over arbitrary hosts | L-22, L-20 | D-21, D-05 |

## Counts

| status | rows |
|--------|------|
| fixed (with a commit) | 41 |
| open | 43 |
| recorded (with a reason) | 15 |
| total | 99 |
