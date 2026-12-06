# Phase 133 deferred items

Out-of-scope findings logged by executors; none is fixed in the plan that found it.

## From plan 03

- **A refused field's editor keeps its normal border.** UI-SPEC "Editor" says `aria-invalid="true"` mirrored onto the
  content element gives the editor a Seal Gold border. Plan 02 mirrors the attribute (`aria-invalid="true"` is on
  `.cm-content`), but `editor.js`'s theme has no rule for it and `playground.astro`'s invalid rule is
  `textarea[aria-invalid="true"]`, which the hidden textarea alone matches. Measured in the `chromium-editor` project
  after an emptied policy is run: the editor's `border-top-color` is `oklch(0.6 0.01 260)` (the idle footnote colour),
  not `--gold`. The e2e contrast pairs for the invalid border therefore still read the hidden textarea in editor
  mode. Fix belongs in `editor.js` (a `&:has(.cm-content[aria-invalid="true"])` border rule in the theme) with the
  contrast pair re-pointed at `.cm-editor`; it touches `src/`, which plan 03 does not own.
