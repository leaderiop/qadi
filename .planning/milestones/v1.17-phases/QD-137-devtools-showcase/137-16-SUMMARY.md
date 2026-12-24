---
phase: QD-137-devtools-showcase
plan: 16
subsystem: website
status: complete
tags: [devtools, captures, showcase, gap-closure]
requires: [137-18]
provides:
  - twenty captures of the fixed dock, a wide and a narrow one per row, from one run at one commit
  - a tenth capture, dock-log, and a walk that holds both port-wired crops to one list of calls
affects: [137-17]
key-files:
  created:
    - apps/website/src/assets/devtools/dock-log-wide.png
    - apps/website/src/assets/devtools/dock-log-narrow.png
  modified:
    - apps/website/src/assets/devtools/captures.json
    - apps/website/src/assets/devtools/*.png
    - apps/website/test/captures.test.ts
    - examples/nextjs-newsroom/e2e/dev/showcase.spec.ts
    - examples/nextjs-newsroom/e2e/support/Captures.ts
decisions:
  - "dock-log shows four rows, not six: six made the wide file 46,958 bytes against 45,000, and five leave about 130"
  - "dock-log is as wide as the tab strip (1398 and 782 file px): the grid's box cut the strip's dots and collapse button"
  - "dock-log is scrolled to the log's first rows, which both panel widths share; a long log opens at its newest row"
metrics:
  tasks: 2
  commits: 3
  completed: 2026-12-23
actuals:
  tokens: 1231
  tasks: 2
  commits: 3
commits: 3
plan_head_before: 75c07ddbb1d96aef47f76c33d533fa1f69786c93
plan_head_after: 09514bd41d32052607f23e7ed9f9cc725cbd836d
---

# Phase 137 Plan 16: Ten captures of the fixed dock Summary

`BASE` = `75c07ddbb1d96aef47f76c33d533fa1f69786c93`. All twenty files come from one run of the capture command, after the packages'
`lib` was rebuilt in the same command.

## Commits

- `79074de69` test(137-16): the walk of "Before you start", the three corrected crops, the call comparison
- `2a3e958e9` test(137-16): `dock-log` cropped to its fourth row, inside the weight limit
- `09514bd41` feat(137-16): the twenty images and the manifest

Each row carries commit `2a3e958e972c38154a2f32d6f5f4fcc4aed9b370`, date 2026-12-23. `git diff --stat 2a3e958e9..HEAD -- packages examples`
is empty. Run through `.scratch/v117-kit/137/07-run.sh showcase --project development` with `QADI_CAPTURES=write` (ports 3299 and
3298, the config deleted by its trap).

## `port-wired`: D-31's first branch, the two crops list the same calls

The author's visit happens at the first panel width only. The walk fails if the two crops' call lines differ, milliseconds aside.

| Run | Wide and narrow, alike |
|-----|------------------------|
| 1 | `standing → a value served 0.1 ms`, `served 0.6 ms`, unmarked `0.4 ms` |
| 2 | the same lines, `0.1`, `0.6`, `0.5 ms` |
| 3 | the same lines, `0.1`, `0.6`, `0.5 ms` |

No `and N earlier`: the decision's own call, the unmarked one, is in both. No sentence or caption about this card needs to change.

## The twenty files

Contrast is the lowest of a dock text colour on the ground around it, read from pixels (`08-measure.mjs`); wide files only.

| File | Pixels | Lossless WebP bytes | Lowest contrast | Shows |
|------|--------|---------------------|-----------------|-------|
| `dock-log-wide.png` | 1398x748 | 43,376 | 5.18 | tabs, strip, filter and verdict buttons, four rows |
| `dock-log-narrow.png` | 782x924 | 32,858 | - | the same, wrapped, subject and resource cut by the dock |
| `denied-by-a-rule-wide.png` | 1398x980 | 40,268 | 5.34 | embargo blocks; permission and legal review never asked |
| `denied-by-a-rule-narrow.png` | 694x1264 | 41,748 | - | the same, wrapped |
| `remedy-verified-wide.png` | 1398x586 | 23,294 | 5.34 | one branch, both remedies verified |
| `remedy-verified-narrow.png` | 694x728 | 24,890 | - | the same, wrapped |
| `port-fails-wide.png` | 1398x282 | 12,224 | 5.87 | ERROR card under a fault |
| `port-fails-narrow.png` | 694x368 | 12,846 | - | the same, wrapped |
| `port-call-wide.png` | 1398x510 | 22,126 | 5.34 | waterfall, each duration on one line |
| `port-call-narrow.png` | 694x618 | 21,568 | - | the same, no bars, step names wrap mid-word |
| `port-wired-wide.png` | 1398x262 | 14,800 | 5.34 | port card with three calls |
| `port-wired-narrow.png` | 694x474 | 14,794 | - | the same three calls |
| `hydration-counts-wide.png` | 1398x240 | 13,076 | 5.87 | heading, counts, three notes |
| `hydration-counts-narrow.png` | 694x376 | 13,094 | - | the same, wrapped |
| `pair-differs-wide.png` | 1398x184 | 9,876 | 4.57 | ALLOW and DENY, ends at the last row's border |
| `pair-differs-narrow.png` | 750x184 | 6,992 | - | the same, no ID column |
| `yours-to-supply-wide.png` | 1398x472 | 27,176 | 5.87 | the seven fields yours to supply |
| `yours-to-supply-narrow.png` | 694x736 | 24,676 | - | the same, wrapped |
| `allowed-as-editor-wide.png` | 1398x520 | 29,556 | 5.55 | ALLOW tree through `Editor` |
| `allowed-as-editor-narrow.png` | 694x860 | 28,936 | - | the same, wrapped |

**Weight:** wide set 235,772 bytes, narrow set 222,402, of 240,000 each. Largest file 43,376 of 45,000.

**Looked at, all twenty:** no focus ring, hover, pointer, overlay, resize bar, path, address, phone number, token or full id. The
names are the example's fixtures. No field was emptied and `none` appears nowhere.

## Alt texts

| Row | Alt |
|-----|-----|
| `dock-log` | The open dock on its Log tab, beside the Inspector tab. A filter field and the verdict buttons, Deny among them, stand above rows of decisions, which read ALLOW or DENY. |
| `denied-by-a-rule` | The Why not view of one denial. Blocked by: A deny row matched: the embargo has not lifted. Not fully measured: the permission article:publish was never asked, and neither was the deny row you have not reviewed it for legal. Remedies: with permission article:publish does not suffice: still Deny. |
| `hydration-counts` | The Hydration section: counts of dehydrated, seeded, re-checked and mismatched decisions, then notes. 1 of 1 re-checked question disagreed with the server. Nothing was dropped. Process-wide totals, not this page's. |

The other seven are unchanged from 137-08-SUMMARY.md.

## A long "not certain" line

No logged record of this example yields one: each replay that would is refused. So the longest sentence the dock composes was put
into a real remedy line, in a spec deleted after the run. At 720 and 360 it wraps and nothing in `qadi-whynot` overflows
(`16-remedy-720.png`, `16-remedy-360.png`).

## Checks

| What | Result |
|------|--------|
| RED | the image test failed on 2 of 21, the walk with `no walk ... for before-you-start` |
| Image test | 23 passed |
| Manifest words against their sources | 10 rows, 73 words, 0 missing |
| Walk on `09514bd41`, three times (`16-walk*.log`) | 6 passed each time, tree unchanged, config gone, ports free |
| Example typecheck, `astro check`, oxlint, house style, gate 11 (`node scripts/check-dod-table.mjs`) | clean |
| Step 36 (`node scripts/check-website-claims.mjs`) | **fails, one line**, until plan 17 adds the figure |

The step 36 line: `[capture-manifest] dock-log: /docs/devtools-showcase/ does not show it`.

No expectation from before phase 137 changed.

## Deviations from the plan

1. `dock-log` ends at its fourth row, not its sixth (the plan's "use fewer").
2. `dock-log` is the tab strip's width, not the grid's. Its narrow crop is 391 CSS px against `pair-differs`' 375, so at a 320px
   viewport its 11px labels draw at about 8.0px against 8.4px. From 360px up they stay above 9px.
3. The walk scrolls the Log to its first rows before the `dock-log` shot. Nothing is typed, pressed or selected.
4. `denied-by-a-rule` quotes one more word, `you have not reviewed it for legal`.

## For plan 17

- Add `<Capture name="dock-log">` after "Before you start"'s steps. The image shows the log's first rows, while a reader's dock
  opens at the newest one, so the caption must not call it what they see on opening.
- Story 1, "What it tells you": two parts are never asked now, `article:publish` and the legal review deny row. The sentence names one.
- Story 1, `Evaluate all branches` and "What it cannot tell you": as plan 17 already lists (changes 4 and 5).
- Story 3: "the button the server allowed" is still there (change 9). "Under `Hydration` are the counts and three notes" now matches.
- `port-wired`: nothing to change.

## Seen in the images, not fixed (the dock's own rendering)

- `port-call` narrow breaks `AttributeResolver` as `AttributeResolve` / `r` and `standing` as `standi` / `ng`: the duration no longer
  wraps, so the step column is narrower. A wider panel would draw text under 9px at 320px.
- `dock-log`: the tab strip's scroll fade cuts `Sandbox` (wide) and the sixth tab (narrow), as D-33 accepts.
- `dock-log`'s two crops show different row totals on the `Log` tab (57 and 92), since the second width adds page loads.

## Self-Check: PASSED

The two new files exist, the manifest holds ten rows, and `79074de69`, `2a3e958e9` and `09514bd41` are ancestors of HEAD.
