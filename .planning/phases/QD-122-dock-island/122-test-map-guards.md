# Plan 23 test map: the Guards, lens and questions tests

Branch: `react` (the Effect UI branch is struck). Each row maps an original `it(` title of the old dock's Guards, lens and
questions tests in `packages/devtools/test/react/` to the island test that pins the same text or rule, with the owner row
of every expectation that changed (`122-CONTEXT.md`, "Owner approvals"). The old files are deleted by plans 29 and 34 only
when every title of theirs is mapped here and its island test passes. The shell, log and stop-notice titles are
`122-test-map-shell.md`'s and the panel titles `122-test-map-panels.md`'s; the union of the shell map and this map covers
every title of `DevtoolsDock.test.tsx` exactly once.

Island tests import only public names of `@qadi/devtools` and `@qadi/core`; the fixtures are `test/support/fixtures.ts`,
`gatesInput.ts` and `questionsInput.ts`, and the mount is `test/support/mountDock.ts`. The old panel tests rendered the
questions panel with props; the island's panel reads the dock model, so a case hands the dock the guards and the thunk
(`mountGuards`) or, where the join must not be input, hands the renderer a model whose store answers a view written out
by hand (`mountQuestionsView`, `mountHydration`, `mountDock`'s `adapt`). A lens case drives the real lens driver, which
draws in its own overlay root outside the dock: a box is a `[data-qadi-lens]` element of that root and its rect is the
`--qd-x`, `--qd-y`, `--qd-w` and `--qd-h` custom properties (owner row 7).

| Original file | Original title | Island file | Island title | Owner row (per D-39) | Change |
| ------------- | -------------- | ----------- | ------------ | -------------------- | ------ |
| `Lens.questions.characterisation.test.tsx` | LQ1 a highlight follows a guard the questions store republishes with another element | `test/ported/Lens.questions.characterisation.test.ts` | LQ1 a highlight follows a guard the questions store republishes with another element | 2, 7 | Rows 2, 7: mounted through `mountDock`, the guards handed as the dock's `gates`; the overlay is read in its own open root (`[data-qadi-lens]` boxes, `--qd-y` for the old `top`), where the old file read `body` and a `style` attribute string. Values (100, 300, the ids) are the old file's. |
| `Lens.questions.characterisation.test.tsx` | LQ2 a pointer move and a click while picking resolve against the current list of the store | `test/ported/Lens.questions.characterisation.test.ts` | LQ2 a pointer move and a click while picking resolve against the current list of the store | 2, 7 | Rows 2, 7: as LQ1; picking is begun by the toolbar `Lens` toggle, and the hit is stubbed with `elementsFromPoint` (the lens hit-tests through open shadow roots). While the lens is on the island boxes every located guard and marks the hovered one (`qd-lens-box--hovered`), where the old overlay drew only the hovered one: the assertion that the late guard is the hovered one reads that mark, and its `--qd-y` is 300. Flagged, not blocked: the all-guards outline is the lens spec's (UI-SPEC "Outline by verdict"). |
| `Lens.questions.characterisation.test.tsx` | LQ3 a guard dropped from the store while it is highlighted leaves no overlay | `test/ported/Lens.questions.characterisation.test.ts` | LQ3 a guard dropped from the store while it is highlighted leaves no overlay | 2, 7 | Rows 2, 7: mounted through `mountDock`, the guards handed as the dock's `gates`; the overlay is read in its own open root (`[data-qadi-lens]` boxes, `--qd-y` for the old `top`), where the old file read `body` and a `style` attribute string. Values (100, 300, the ids) are the old file's. |
| `Lens.questions.characterisation.test.tsx` | LQ4 the panel holds one subscription to each store across the publishes | `test/ported/Lens.questions.characterisation.test.ts` | LQ4 the panel holds one subscription to each store across the publishes | 2, 7 | Rows 2, 7: the renderer's subscriptions are counted through `adapt`. The old `[1, 1]` literal is the count the dock holds after it mounts and opens the Guards tab (more than one reader: the toolbar, the status and the panel each read a store), which is asserted unchanged across the highlight, the publishes and picking and zero after unmount. Flagged, not blocked: the rule (no churn, no leak) is the old one; the driver's own one-subscription-each is pinned by `test/lens/Driver.test.ts`. |
