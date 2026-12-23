# Phase 137 — UI Review, second look

**Audited:** 2026-12-23, after plans 16 and 17
**Baseline:** 137-UI-REVIEW.md (19/24) and 137-UI-SPEC.md
**Screenshots:** captured, Chromium only, in `.scratch/v117-kit/137/ui-review-2/`. Showcase and landing at 1280 and 390 in light and dark, and at 360 and 320 in dark.
**Interaction captures:** not used. Only the landing link's keyboard focus was driven.
**Build freshness:** `dist` is dated 19:44:52. The page source was last written at 19:14:18 and the last commit under `apps/website/src` is 19:16:07. Not stale; nothing was rebuilt.

## Pillar scores

| Pillar | First | Now | Reason |
|--------|-------|-----|--------|
| 1. Copywriting | 3 | 3 | Every sentence the first review named is fixed; three small wordings remain (N3, N5, N6) |
| 2. Visuals | 3 | 3 | The dock is shown and all captions and alts match; `dock-log` shows a side-docked dock with its edge controls against the frame (N2, N4) |
| 3. Color | 4 | 4 | Dark captures sit in the page with no seam; gold only on the armed fault and focus |
| 4. Typography | 3 | 3 | `dock-log` draws its 11px labels at about 8.0px at 320 (N7); the accepted mid-word break remains |
| 5. Spacing | 3 | 4 | 16/8/16 around all ten figures at four widths; both fixable edge defects are gone |
| 6. Experience Design | 3 | 3 | Finding the row is explained now, but the setup steps come before the reader is told who to be (N1) |

**Overall: 20/24.** No BLOCKER. One WARNING. The gain is larger than one point suggests: all three priority fixes landed.

## The earlier findings

| # | Status | What was seen |
|---|--------|---------------|
| 1 Reader never sees the dock | Fixed | `dock-log` shows tabs, `filter`, `Deny` and four rows. The Simulator form of story 2 still has no picture; its seven steps name each control |
| 2 Hydration capture | Fixed | Starts at `HYDRATION`, with four counts and the three notes, in both crops |
| 3 `port-wired` crops differ | Fixed | Both list the same three calls (0.1, 1.2, 0.6 ms), the last without `served`; 0.6 ms matches `port-call` |
| 4 "Click the rows until" | Fixed | Story 1 gives the reason before the clicking; story 2 names its row; story 4 repeats the reason |
| 5 "so" sentence, package page | Fixed | Three plain sentences |
| 6 "the button the server allowed" | Fixed | "the badge ends on `Denied`" |
| 7 `$.0.2.0` and two remedy lines | Fixed | One clause for the path, three sentences for the lines |
| 8 "who may" | Fixed | "who is allowed to read it" |
| 9 Where a real failure shows | Fixed | `failed: error` in `Trace`, `no answer` on the card |
| 10 URL breaks | Fixed | `/edge/divergent` holds one line at 390; the hyphen in `the-tender` is accepted |
| 11 `pair-differs` stubs | Fixed | Ends at the last row's border |
| 12 Tab fade | Accepted | Unchanged |
| 13 "0.6 ms" wraps | Fixed | One line in both crops. Its cost is the accepted "AttributeResolve/r" break; `standi/ng` breaks in the same cell |
| 14 Alt text at the frame | Accepted | Not measured again |
| 15 Landing arrow at 320 | Fixed | The arrow follows "devtools" on the second line |
| 16 Pagination focus ring | Open, older | No rule in `starlight.css` |
| 17 Print heading colour | Open, older | No `@media print` rule |
| 18 Watermark in forced colours | Open, older | The `.sec-num` rule is unchanged |

16 to 18 were left out by D-33 and are not scored.

## New findings, in order of severity

| # | Severity | Where | Finding | Fix |
|---|----------|-------|---------|-----|
| N1 | WARNING | "Before you start", all widths | Step 2 says "Choose who you are" and step 3 "Open the dock", but who to choose comes only after the image, in "Read the dock as `Hakim — Chief editor`". The example starts as Yasmine (`DEFAULT_USER`), who lacks `devtools:read`. A reader who follows the list in order opens a dock that cannot show the server's log, next to an image of a full one | Step 2: "Under `viewing as`, choose `Hakim — Chief editor`, who is allowed to read the dock, press `switch`, then reload the page." Keep the Yasmine sentence below the image |
| N2 | minor | `dock-log`, all widths | The image is a dock placed on the right (its button offers `Bottom`). The reader's dock opens at the bottom, and step 4, just above the image, says to drag its top edge. The caption explains the rows but not this | Add to the caption: "This one is docked to the side; yours opens at the bottom." |
| N3 | minor | `dock-log` below 640 | The rows read `ya…` and `the…` under `SU… AC… RES…`, and the `MS` and `ID` columns are absent. Story 3 warns about cut names, but only for its own image, and says "cuts short" although its step 2 uses the `id` column that the image lacks | Move the warning to this first image: "On a small screen the image cuts some names and leaves out the `id` column" |
| N4 | minor | `dock-log`, all widths | The status dots touch the frame's left edge and the collapse button its right edge, so the image looks cut off. The other nine captures keep a margin | Accept, or give the crop 8px of margin at the next retake |
| N5 | minor | `pair-differs` alt | "Two rows of the decision log for one decision". The page defines a row as one decision, and the caption says "One question, two answers" | "…for one question" |
| N6 | minor | Story 2, `port-wired`, below 640 | "The number beside the port's name" is `1 call`. On a phone it is on its own line, two lines under the name | "The count of calls, `1 call` here," or "The number near the port's name" |
| N7 | minor | `dock-log` at 320 | 391 CSS px drawn at 286, so 11px labels are about 8.0px. The contract records 8.4px as its one exception. At 360 they are 9.2px | Record 8.0px in the contract |
| N8 | minor | Story 3 | Step 3 says "Press `Guards`". That is the last of eleven tabs and is out of sight in both `dock-log` crops, and nothing says that the tab strip scrolls | "Press `Guards`, the last tab; scroll the tabs if you do not see it" |

N1, N2, N3, N6 and N8 are text on the page. N5 is one word in `captures.json`. None needs a new image.

## Each capture against its caption and alt text

All twenty files were looked at.

| Capture | Caption | Alt |
|---------|---------|-----|
| `dock-log` | Matches; see N2 | Matches |
| `denied-by-a-rule` | Matches | Matches, both `never asked` parts included |
| `remedy-verified` | Matches | Matches; the image has two remedy lines with one result |
| `port-fails` | Matches, with "Injected fault" above | Matches |
| `port-call` | Matches | Matches |
| `port-wired` | Matches | Matches |
| `hydration-counts` | Matches | Matches, all four counts named |
| `pair-differs` | Matches | Matches in content; see N5 |
| `yours-to-supply` | Matches | Matches; it quotes the first reason only, and the prose gives the second |
| `allowed-as-editor` | Matches | Matches |

No focus ring, pointer, full id or personal data is in any image.

## Light and dark

The docs are dark only by contract. With a light system setting, the page differs from the dark one only at the Previous and Next cards at the foot, which read well in both. The landing is dark in both. No reader sees a light page with dark images.

## As a newcomer

Clear now: what the dock looks like, why several rows look alike, what the path and the two remedy lines are, and where a real failure would show. The four "What it cannot tell you" paragraphs remain the best part.

Where I would still stop: the first dock, opened as the wrong person (N1); the image that is docked elsewhere (N2); and `Guards`, which I would have to look for (N8).

## Landing link

One link, 44px tall at 1280, 390, 360 and 320. One line at the first three and two at 320, with the arrow after the text. Seal Gold focus ring. Height at 390 is 12,977px, as recorded. No sideways scroll on either page at any of the four widths.

## Not checked

- Firefox, WebKit and screen readers; print, blocked images, script off and forced colours were not repeated.
- The steps in the running example. N1 rests on `subjects.ts`, `session.ts` and `layer.ts`; what the dock shows Yasmine was not seen.
- Contrast from the pixels of the images; plan 16's figures stand.
- `@qadi/devtools` beyond the text of its opening story.

Registry audit: no shadcn; skipped.
