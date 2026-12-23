# Phase 137: Devtools showcase - Context

**Gathered:** 2026-12-23
**Status:** Ready for planning
**Mode:** autonomous. Every decision below was decided autonomously, on a reading of the code and one browser spike.

<domain>
## Phase boundary

One docs page tells four debugging stories with real captures of the dock in `examples/nextjs-newsroom` (DEVX-01). The landing
links to it and the devtools package page opens with one story (DEVX-02). Every feature the page names exists and works.
The spike found two dock bugs and several false statements in the example that these stories would run into; fixing them is in scope.
</domain>

<spike>
## What the spike established (2026-12-23, `next dev` on port 3298)

Candidate captures and scripts: `.scratch/v117-kit/137/` (git-ignored, throwaway).

- Browse `http://localhost:<port>`, not `127.0.0.1`. The dock goes `right` at a set width through its preferences key.
- A 720px panel reads well in the docs column and is too small on a 360px screen; a 480px panel looked
  readable there, but its labels render at 7.6px, so the UI-SPEC uses a 360px panel (412px for the Log pair).
- Ids, milliseconds and log counts vary between runs. The words did not, in the runs repeated.
- `next dev`'s own overlay covers the dock's corner, so those controls are pressed by keyboard.
- **Bug A**, `packages/devtools/src/model/WhyNotRun.ts:84`: "Evaluate all branches" calibrates on the verdict only. On an embargo
  denial the deny row short-circuits, the replay has no permissions, calibration passes, and the panel says
  "denied: article:publish" of a subject who holds it.
- **Bug B**, `packages/devtools/src/model/Simulation.ts` (`clockLayer`): "Deterministic clock" provides a `TestClock` nothing advances,
  so a Slow or Timeout fault never finishes and Run stays disabled until a reload.
- False in the example: `app/edge/divergent/page.tsx:67-71` and `README.md:3-4` (both halves in one Log), `src/client/Divergent.tsx:77-80`
  (an outdated "known discrepancy"), `src/domain/policies.ts:96` ("legal has not signed it off" tests whether this subject reviewed it),
  `src/server/ports.ts:77` (says an article fails the embargo row; its embargo is lifted).
</spike>

<decisions>
## Decisions

### Dock bugs, fixed first
- **D-01:** Both bugs are fixed in `packages/devtools` before any capture, each from a failing test, with its spec, changeset and
  mutation floor kept in step. They ship in 0.13.0 otherwise.
- **D-02 (bug A):** The panel never states a denial that rests on a field the record does not carry. A leaf whose answer depends on an
  unseeded field reads as not measured, names the field, and says it is the reviewer's to supply. Once supplied, it is evaluated.
  The heading and the "requirements away" count follow the same rule and account for a blocking deny row.
- **D-03 (bug B):** A simulation under the deterministic clock always finishes: virtual time advances to the next timer, so Slow shows
  its exact virtual duration and Timeout its typed error, without real waiting. Use Effect's own `TestClock`. Changing the clock, the
  fault or the policy always leaves Run usable. The same holds in every caller of `clockLayer`.
- **D-04:** The calibration refusal that reads "gave Deny where the record says Deny" says instead what differs.
- **D-05:** The Log calling a catalogued policy "inline" is recorded as deferred: it is a feature of record labelling, not a false step
  in a story.

### The example made true
- **D-06:** `devtoolsServer` is handed `services: ports`, so the Services tab lists the real ports.
- **D-07:** The dock gets the page's own client log through a client component (`source={clientLog}`), so a server and browser pair
  appears in one Log with "differs". This makes the divergent page's claim true.
- **D-08:** The false statements the spike lists are corrected, and the review row's label says what it tests.

### The stories
- **D-09 (why denied):** Yasmine is refused publishing `the-tender`; Hakim opens the row on Why not. The blocker is the embargo, and
  Verify remedies says the permission does not suffice. A short second example, the source contact, shows a remedy verified as sufficient.
- **D-10 (which port):** Captioned as a rehearsal: the failure is one the reader arms with Show port faults. Fail is the main capture,
  because it shows that an outage is an error and not a denial. A real port call in Trace, and the Services tab, show the healthy side.
- **D-11 (server versus hydration):** `/edge/divergent`: the Guards tab's hydration block and the Log pair with "differs". Any count a
  development-only double run inflates is explained truthfully or not quoted; the plan establishes the cause first.
- **D-12 (different subject):** Replay in simulator on the `night-shift` read with the Editor role, then ALLOW, with the panel's own
  warning about data the record does not carry. The Sandbox is named as the tool for viewing the whole page as someone else.
- **D-13:** Each story says who, where and which controls, in order, so a reader can repeat it, and which parts need a development build.

### Captures
- **D-14:** PNG sources live with the site, are served through `astro:assets` as WebP with intrinsic size and lazy loading, and never
  carry a personal path, token or email. Each story has a wide crop and a narrow crop, chosen by viewport with `<picture>`.
- **D-15:** The dock is captured in the dark theme if its contrast holds, since the site is dark only; the UI-SPEC decides on sight.
- **D-16:** One Playwright spec under the example's `e2e/dev/` walks all four stories and asserts every quoted word on each run. It
  writes images only when asked through an environment variable. It runs inside the existing step 15
  (`pnpm --filter @qadi/example-nextjs check`), so the merge gate gains no step.
- **D-17:** A manifest records for each image its story, quoted words, command, commit and date. Step 36
  (`node scripts/check-website-claims.mjs`) fails when a quoted word is not in the
  source its row names (a dock text module, core, or the example's own file), an image has no manifest row, or a row has
  no image or page. Each rule plants a violation on every run, as the others do. Pixels are never compared.
- **D-18:** Every image has alt text that says what it shows, and the prose carries every fact, so the page works without images.
  The gate refuses a docs image with no alt text.
- **D-19:** The page has an image weight budget, measured on the built files and enforced where the site's other budgets are.

### Placement
- **D-20:** The page is `docs/devtools-showcase`, in Getting Started after "The example app". The landing links to it under
  `#architecture`, within the recorded height headroom. No landing card, footer or header entry changes.
  - **Amended 2026-12-23 (decided autonomously):** measured again, the landing is 13,166px on a phone (Firefox) before the link, so
    neither form of the link fits. The ceiling's own rule says spacing gives way before copy (`landing-budget.spec.ts`), so on phones
    each `.landing-section`'s bottom padding goes from 32px to 16px, about 160px over ten sections, and the block link goes in as the
    UI-SPEC draws it. No copy, card, section or desktop spacing changes, and the ceiling does not move.
- **D-21:** `packages/devtools.mdx` opens with the "why denied" story as its first `##`, before the server call, and links to the
  full page. The walkthrough links to it too.
- **D-22:** No test expectation from before this phase changes. If one must, the owner is asked once, first.
  - **Owner's answer (2026-12-23): Approve.** Asked once, through AskUserQuestion, for these three lines and no others:
    1. `packages/devtools-ui/test/dock/WhyNotPanel.test.ts:70`, `expect(byId(dock, "qadi-whynot-unmeasured")).toBeNull();` becomes one
       branch listed there.
    2. `packages/devtools-ui/test/dock/WhyNotPanel.test.ts:71`, `expect(branchLines(dock, "qadi-whynot-measured").length).toBe(2);`
       becomes `1`.
    3. `examples/plain-page/e2e/journeys/inspector.spec.ts:158`, the focused heading is `qadi-whynot-unmeasured`'s, not
       `qadi-whynot-measured`'s.
</decisions>

<deferred>
## Deferred
- Naming catalogued policies in the Log (D-05).
- A slow port in the example's real traffic.
- Video or animated captures.
</deferred>
