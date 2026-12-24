# Phase 137 — UI Review

**Audited:** 2026-12-23
**Baseline:** 137-UI-SPEC.md (status in its frontmatter: draft) and its 15 measurable checks
**Screenshots:** captured (Chromium via the workspace's Playwright, existing `apps/website/dist` served by `astro preview` on 127.0.0.1:4329, no rebuild). Files in `.scratch/v117-kit/137/ui-review/`.
**Interaction captures:** the optional driver was not used. Hover, keyboard focus, tab order, blocked images, script off, forced colours and print were driven by Playwright and are captured or measured.

**Build freshness:** `dist` is dated 13:06:01, after d3a8afb5b (13:03:57), the last commit touching `apps/website/src`. No stale page.

**Coverage:** the showcase, `@qadi/devtools`, the walkthrough and the landing at 1440, 768, 390, 360 and 320. Crop choice and text size were also measured at 640, 800, 960, 1152, 1200 and 1248.

Severity: **BLOCKER** breaks a reader's task; **WARNING** degrades quality or breaks the contract; **minor** is polish. "Older" marks a problem this phase did not cause.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | Contract strings ship; a few sentences assume things the page has not introduced |
| 2. Visuals | 3/4 | No image shows the dock or its Log as a reader first meets it; the hydration capture is loose text with no heading |
| 3. Color | 4/4 | Dark captures sit in the page without a seam; gold for the armed fault only |
| 4. Typography | 3/4 | The 9px floor holds, with the one recorded exception; URLs and names break mid-word on a phone |
| 5. Spacing | 3/4 | 16/8/8/16 rhythm is exact; three small edge defects |
| 6. Experience Design | 3/4 | Every fallback works; finding the right log row is trial and error |

**Overall: 19/24.** No BLOCKER.

---

## Top 3 Priority Fixes

1. **WARNING — The reader never sees the dock.** (showcase, all widths) "Before you start" describes a panel with a `Log` tab, rows, a `filter` and a `Deny` button, but all nine captures are crops of a result. The only Log image is two rows in story 3, without its filter. Story 2's seven Simulator steps ("In the menu at the top left…") have no picture of the form either. This is where a newcomer gets lost. Fix: one capture of the dock's tab strip, filter row and a few log rows, placed after "Before you start". It needs a tenth manifest row; the wide set has 53,884 bytes of budget left and the narrow set 56,278. The contract fixed nine captures, so this is a gap in the contract, not a build error.
2. **WARNING — The hydration capture does not show what its step names.** (`hydration-counts`, all widths) Step 3 says "Under `Hydration` are the counts and three notes". The image starts at "1 of 1 re-checked question…", so it has no heading and no counts, and reads as a stray paragraph in a box. S3 says to include the counts if the page explains them, and the page does ("Above the notes, the tab counts the seeds"). Fix: start the crop at the `Hydration` heading, or, if the counts stay out because they vary, say in the step or caption "the notes under the counts".
3. **WARNING — The narrow `port-wired` shows different calls from the wide one.** (below 640, and 800 to 959 and 1152 to 1247) Wide lists the decision's own 0.6 ms call, the only row without `served`. Narrow lists five `served` rows and "and 1 earlier", so the call the caption points at ("The port behind that call") is hidden and the prose about `served` has nothing to contrast with. S3: "A narrow crop shows the same words as its wide one". Fix: take both crops from one state with at most five calls.

## Further findings

| # | Severity | Page | Width | Finding | Fix |
|---|----------|------|-------|---------|-----|
| 4 | WARNING | Showcase, stories 1, 2 and 4 | all | "Click the rows … until `Why not` reads …" is used four times. The reader is not told how many rows to expect or why the rows look alike. The contract allows this form, because the Log calls every policy "inline". | One sentence at the first use: the Log does not name the policy, so several rows look the same |
| 5 | WARNING | `@qadi/devtools` | all | "Publishing asks for a permission and more, **so** in the dock, the devtools panel the app draws over its own page, the chief editor opens that refusal and asks why." The "so" joins two unrelated facts and the sentence carries a definition in its middle. | Split: "Publishing asks for a permission and more. The chief editor opens that refusal in the dock, the devtools panel the app draws over its own page." |
| 6 | minor | Showcase, story 3 | all | "the button the server allowed is closed": no button has been mentioned, only the `standing` badge. | Name it in step 1, or say "the badge ends on `Denied`" |
| 7 | minor | Showcase, story 1 | all | The first capture prints `at $.0.2.0`, `0 denied, 1 never asked` and two near-identical remedy lines. The prose covers "never asked" and "both lines", but not what `$.0.2.0` is or why there are two lines. | One clause each |
| 8 | minor | Showcase | all | "Read the dock as `Hakim — Chief editor`, who may." The ellipsis is hard to parse. | "…who is allowed to read it." |
| 9 | minor | Showcase, story 2 | all | The question is "Which port was slow or failed?", but the story is a rehearsal and then a healthy port. It never shows how to find a real failure. It says so honestly in "What it cannot tell you". | One sentence: where a real failed call would show, in `Trace` or `Services` |
| 10 | minor | Showcase | 360 | `http://localhost:3210/edge/divergent` breaks as "divergen / t", twice. At 1440 `the-tender` breaks at its hyphen. | Use `/edge/divergent`, as the other steps use `/newsroom` |
| 11 | minor | `pair-differs` | all | The crop ends 8px under the second row, inside the grid, so two short vertical border stubs hang below the table. | End the crop at the row's bottom border |
| 12 | minor | `denied-by-a-rule`, `remedy-verified` narrow | below 640, 800 to 959, 1152 to 1247 | The tab strip's fade ends in a pale vertical band and hides the `Test` tab. It looks like a rendering fault, and the words differ from the wide crop. | Accept, or crop at the end of `Raw JSON` |
| 13 | minor | `port-call` wide | 768, 1440 | "0.6 ms" wraps to two lines although the row has room for a bar. This is the dock's own table. | `white-space: nowrap` on the `takes` cell, in the dock |
| 14 | minor | Showcase | 360 | With images blocked, the alt text touches the frame's border: the frame has no inline padding, as the contract asks. | `text-indent` or padding on the `img` is not possible without shrinking it; accept |
| 15 | minor | Landing link | 320 | The text wraps and the arrow stays at the far right edge, detached from it. `.index-link` is a flex row. | Put the arrow inside the text's own span, or accept at 320 |
| 16 | minor, older | All docs pages | all | Previous and Next links at the page's foot get the browser's focus ring, `auto 1px rgb(0, 95, 204)`, not Seal Gold. | Add `.pagination-links a:focus-visible` to the ring rule in `starlight.css` |
| 17 | minor, older | All docs pages | print | Printed in Chromium without backgrounds, `h1` and `h2` come out pale grey, 3.0:1 on paper, lighter than the body (9.3:1). The site has no print colours, so a browser that does not darken text would print near-white headings. | A `@media print` rule setting text to black |
| 18 | minor, older | Landing | forced colours | The divider's lines disappear and the watermark number turns solid black, so it outweighs the heading. | `forced-color-adjust` or `display: none` on `.sec-num` under `forced-colors: active` |

**Accepted before the review, not scored:** `standing` breaks in `port-call` narrow; `pair-differs` narrow cuts column names.

---

## Read as a newcomer: where I got lost

1. **"Open the dock"** — I did not know what I was looking for or what a log row looks like (fix 1).
2. **Story 1, step 5** — clicking rows one at a time, not knowing how many or why they look alike (finding 4).
3. **Story 2, steps 2 to 6** — seven steps in a form I have never seen, for a policy (`inGoodStanding`) and an attribute (`standing`) named only there.
4. **Story 3's first image** — I looked for the counts the step promised (fix 2).
5. **"the button the server allowed"** — which button? (finding 6).

Clear without help: the four questions as an outline, what a deny row is, "This is not a denial", and the four "What it cannot tell you" paragraphs, which are the page's best part.

---

## The landing on a phone: 16px bottom padding

- **The sections still read as separate.** At 390 and 360 every boundary was compared with the old 32px value, side by side (`sheet-sep-a.png`). The gold divider, the mono label and the Marcellus heading do the separating; losing 16px above the divider is barely visible. The tightest is 07 to 08, where the new link sits above the divider; the link's 44px box keeps air around its text.
- **The watermark number is no worse.** It starts 20px below its own section's top at both values, and touches the divider's right end in both. Only the content above moved.
- **Count:** nine numbered sections, plus the hero, whose own padding did not change.
- **Link:** 44px tall at all five widths; 13px mono; 8px under the content; one line from 360 and two at 320; keyboard focus gives 2px Seal Gold at 2px offset. Hover only lightens the colour a little (0.78 to 0.82), the site's existing link hover.
- **Height, Chromium:** 7,445px at 1440×900 and 12,977px at 390×844, inside 7,550 and 13,100.

---

## Detailed Findings

### Pillar 1: Copywriting (3/4)
- Match the contract: title, sidebar label, all seven headings, run-in leads, landing link, walkthrough sentence, "Injected fault". No "compliant", "certified" or "validated".
- Findings 4 to 9.

### Pillar 2: Visuals (3/4)
- All nine figures were looked at in both crops. Nothing forbidden is in frame: no focus ring, pointer, page behind, resize bar, full id or personal data.
- The first capture is the page's focal point, but it is 1,466px down at 1440 and 2,221px at 360, after two blocks of prose and steps.
- Fixes 1 to 3, findings 11 to 13.

### Pillar 3: Color (4/4)
- Corner pixels are `#14161a` in every file but `pair-differs-narrow`, whose grid border reaches its bottom edge, as check 6 allows.
- Forced colours: text, border and captions follow the system. The fault label's decorative diamond disappears; its words stay.
- Findings 17 and 18 are older and not scored here.

### Pillar 4: Typography (3/4)
- 11px labels render at 11px at 390, 768 and 1440, 10.3px at 360, and never under 9.4px from 360 up. At 320: 9.07px, and 8.39px for `pair-differs`, the recorded exception.
- 9 to 10px on a phone is readable but small, and the bold muted text of `yours-to-supply` and `hydration-counts` is the hardest to read.
- Captions are 13px. Finding 10.

### Pillar 5: Spacing (3/4)
- Every figure has 16px above and below and 8px to its caption, at all five widths. No page scrolls sideways.
- Findings 11, 14 and 15.

### Pillar 6: Experience Design (3/4)
- Script off: all nine figures load on the showcase and the one on the package page, at 1440 and 360.
- Images blocked: the frame keeps its size, the alt shows in it at 13px, and each story still answers its question.
- Print: every image prints on A4, though "Where next" and two "What to do." leads are left alone at the foot of a page.
- `@qadi/devtools` opens with what it is, the install block and the two calls, then the story as its first `h2`, 1,167px down at 1440 and 1,693px at 360. The order is the contract's.
- Fix 1 and findings 4 and 16.

---

## The 15 measurable checks

| # | Result |
|---|--------|
| 1 Rendered text | Pass at all listed widths; 320 passes with its exception |
| 2 Crop choice | Pass at all ten widths |
| 3 Never upscaled | Pass |
| 4 No shift | Pass, 0 at 1440, 768, 390, 360 and 320 |
| 5 No sideways scroll | Pass |
| 6 No seam | Pass |
| 7 Contrast from pixels | Not measured again; the plan's own record gives 5.34 and 5.87 for the two files read |
| 8 Nothing forbidden in frame | Pass by eye; the capture spec's own assertion was not run |
| 9 Alt and caption | Pass |
| 10 Weight | Pass: 186,116 and 183,722 of 240,000; the largest file is 39,148 of 45,000 |
| 11 Tab stops | Pass: links, heading anchors and one copy button; no figure |
| 12 Fault label | Pass |
| 13 Landing | Pass in Chromium |
| 14 Order | Pass |
| 15 Script off | Pass |

---

## Not checked
- Firefox and WebKit, including the landing's height there; screen readers; zoom.
- Whether the steps work in the running example. Ports 3211 and 3212 are the owner's and no app was started.
- Contrast from the pixels of each capture (check 7).
- Print in any browser but Chromium.
- The rest of the long `@qadi/devtools` page below its first story.

## Files Audited
- `apps/website/dist`: `/docs/devtools-showcase/`, `/docs/packages/devtools/`, `/docs/walkthrough/`, `/`
- `apps/website/src/content/docs/docs/devtools-showcase.mdx`, the opening of `packages/devtools.mdx`
- `apps/website/src/components/Capture.astro`, `src/styles/starlight.css` and `landing.css` (the rules cited, and the padding change since 184a51987)

Registry audit: no shadcn and no third-party registries; skipped.
