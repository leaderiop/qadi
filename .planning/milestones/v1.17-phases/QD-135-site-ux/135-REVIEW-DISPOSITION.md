---
phase: 135
review: 135-REVIEW.md
titles: json
findings:
  - id: CR-01
    severity: critical
    disposition: fixed
    title: "The 404's mobile menu panel is clipped to a 40 px strip inside the docs header, and the page behind it is not inert"
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "Narrowing the window with the search dialog open leaves an inert page with no visible dialog"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "The search retry reloads a phone-width page into a closed menu with no dialog"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "`[build-warning]` cannot see a tagless Astro warning"
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "The DoD says `[arabic-wordmark]` holds weight 500; the gate does not check a weight"
  - id: WR-05
    severity: warning
    disposition: fixed
    title: "Without script, the 404 under 45rem shows a dead hamburger and no header links"
  - id: WR-06
    severity: warning
    disposition: fixed
    title: "`#search` on a phone-width page relies on `setTimeout(0)` running after `SiteNav`'s module, which a late chunk breaks"
  - id: WR-07
    severity: warning
    disposition: fixed
    title: "`#search` now waits for every font and image, then opens over whatever the reader has done meanwhile"
  - id: IN-01
    severity: info
    disposition: fixed
    title: "The own-origin fixture is a floor, not a guarantee"
  - id: IN-02
    severity: info
    disposition: fixed
    title: "No project exercises a classic scrollbar"
  - id: IN-03
    severity: info
    disposition: fixed
    title: "The build gate mixes two streams and decodes each chunk alone"
  - id: IN-04
    severity: info
    disposition: skipped
    title: "The search probe only checks one file"
  - id: IN-05
    severity: info
    disposition: fixed
    title: "The site origin is written in four places"
  - id: IN-06
    severity: info
    disposition: fixed
    title: "`[head-asset]` checks an icon's type only when its href ends in `.svg`"
  - id: IN-07
    severity: info
    disposition: fixed
    title: "`font-sources.test.ts` cannot see three declaration forms"
  - id: IN-08
    severity: info
    disposition: fixed
    title: "A nested blog id fails the build with a misleading message"
  - id: IN-09
    severity: info
    disposition: fixed
    title: "The dialog's forced close on narrowing leaves focus on `body`"
  - id: WR-08
    severity: warning
    disposition: fixed
    title: "The `#search` step's reader guard is installed after Starlight's Search is live, so an action in between is not seen"
  - id: IN-10
    severity: info
    disposition: fixed
    title: "Any key, including a bare modifier, counts as the reader having acted"
  - id: IN-11
    severity: info
    disposition: fixed
    title: "The classic-scrollbar spec measures sideways overflow against `innerWidth`, which includes the bar"
open: 0
total: 20
recorded: 2026-12-07T17:47:46.965Z
---

# Phase 135: Code Review Disposition

Five review iterations (the auto loop, the Info pass, one more fix iteration and a confirmation review that came back clean). IN-01 is fixed in part (the fixture documents its HTTP(S)-only floor; a networkidle wait was rejected for cost and the playground worker) and IN-04 is skipped as a recorded limit; the iteration-4 reviewer judged both acceptable. Assembled by the orchestrator from 135-REVIEW-FIX.md, because the generator only read its first section.

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-01 | critical | fixed | 135-REVIEW-FIX.md |
| WR-01 | warning | fixed | 135-REVIEW-FIX.md |
| WR-02 | warning | fixed | 135-REVIEW-FIX.md |
| WR-03 | warning | fixed | 135-REVIEW-FIX.md |
| WR-04 | warning | fixed | 135-REVIEW-FIX.md |
| WR-05 | warning | fixed | 135-REVIEW-FIX.md |
| WR-06 | warning | fixed | 135-REVIEW-FIX.md |
| WR-07 | warning | fixed | 135-REVIEW-FIX.md |
| IN-01 | info | fixed (in part) | 135-REVIEW-FIX.md |
| IN-02 | info | fixed | 135-REVIEW-FIX.md |
| IN-03 | info | fixed | 135-REVIEW-FIX.md |
| IN-04 | info | skipped | 135-REVIEW-FIX.md |
| IN-05 | info | fixed | 135-REVIEW-FIX.md |
| IN-06 | info | fixed | 135-REVIEW-FIX.md |
| IN-07 | info | fixed | 135-REVIEW-FIX.md |
| IN-08 | info | fixed | 135-REVIEW-FIX.md |
| IN-09 | info | fixed | 135-REVIEW-FIX.md |
| WR-08 | warning | fixed | 135-REVIEW-FIX.md |
| IN-10 | info | fixed | 135-REVIEW-FIX.md |
| IN-11 | info | fixed | 135-REVIEW-FIX.md |
