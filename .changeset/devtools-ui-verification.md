---
"@qadi/devtools-ui": patch
---

The dock, read by keyboard and by axe in two builds, with the corrections that reading found (ADR-QD-251, BEH-QD-1076 to BEH-QD-1079, INV-QD-517 to INV-QD-519). No option, export or entry point changes.

**Forced colours.** Every state the dock draws by colour (the verdict tags and dots, the trace bars, the selected log row and policy, a pressed button, an unreached policy node, the tab underline) now has a rule in system colours with a cue that is not colour, and a closed classification in `ForcedColours.test.ts` requires one for every state modifier the stylesheet adds. A pressed button keeps its label, which the system `Canvas` backplate hid, and the Policies rail marks its selected button with `aria-current`.

**One description carrier.** An element described by `aria-describedby` no longer also carries a `title`: the Log's id, cause and erased-resource cells, the trace copy button, the unavailable `Diff` segment and the described Lens button. A pointer user loses the hover tooltip on those, and reads the same sentence where it already stands whole: the Inspector's id, cause and erased lines, the copy button's own result line, the reason shown beside the `Diff` segment, and the status strip's pause and guards items. The status strip's items keep their `title`, which is their only carrier.

**Reflow and the overflow cue.** Both tablists (the dock's sections and the Inspector's sub-views) show that they scroll, with an edge shade at each end that has more behind it, and the dock reflows at 320 px and in the 280 px side dock: the panel is the one scroller under the toolbar and strip, every scroller leaves a focus ring its room, the Log keeps its policy track whole, and a chip editor or the `Policy JSON` textbox that takes focus is scrolled into view.

**Focus on open.** Opening the dock focuses the selected tab after the renderer's first commit, on a 5,042-row log as on an empty one, and a rebuilt dock that held focus takes it at its new commit; no frame count decides it any more.

Smaller corrections the journeys found: `Clear filters` and `Remove {chip}` put focus on the input they emptied, `Show decision` selects the Log's row and stops it following its tail, a Simulator run says its verdict once in the polite region, a pressed role chip says so with `aria-pressed`, every dock button reads in sentence case, and the dock's words come from `@qadi/devtools`' `dockText`.
