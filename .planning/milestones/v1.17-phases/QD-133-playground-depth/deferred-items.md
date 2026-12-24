# Phase 133 deferred items

Out-of-scope findings logged by executors; none is fixed in the plan that found it.

## From plan 03

- **RESOLVED in plan 07 (commit `3639b4c3`, `fix(133-07): a refused field's editor wears the gold border`).**
  **A refused field's editor keeps its normal border.** UI-SPEC "Editor" says `aria-invalid="true"` mirrored onto the
  content element gives the editor a Seal Gold border. Plan 02 mirrors the attribute (`aria-invalid="true"` is on
  `.cm-content`), but `editor.js`'s theme has no rule for it and `playground.astro`'s invalid rule is
  `textarea[aria-invalid="true"]`, which the hidden textarea alone matches. Measured in the `chromium-editor` project
  after an emptied policy is run: the editor's `border-top-color` is `oklch(0.6 0.01 260)` (the idle footnote colour),
  not `--gold`. The e2e contrast pairs for the invalid border therefore still read the hidden textarea in editor
  mode. Fix belongs in `editor.js` (a `&:has(.cm-content[aria-invalid="true"])` border rule in the theme) with the
  contrast pair re-pointed at `.cm-editor`; it touches `src/`, which plan 03 does not own.
  *Fix:* the theme rule is in `editor.js`; the contrast pair lives in `e2e/states.spec.ts` ("every text pair clears
  4.5:1 and every boundary 3:1") and now reads `.cm-editor` in the editor project, and also asserts the border equals
  the gold token (the idle border clears 3:1 too, so the pair alone could not tell).
  status: acknowledged

## From plan 09

- **RESOLVED in plan 10 (commit `8fe40dde`, `fix(133-10): the SQL parameters are a capped focusable region and their values read Parchment, Code`).**
  **The SQL Parameters list is not a capped, focusable region.** UI-SPEC "320 px behaviour" says the fragment,
  parameters, diff and Who can regions scroll inside themselves and are focusable, but the DOM skeleton (and the page)
  give only `pre#sql-text`, `ol#diff-rows` and `ol#who-list` the cap, `tabindex="0"` and `role="region"`;
  `ol#sql-params` is a plain list. A policy with 1,000 `In` values therefore renders 1,000 rows in the page flow
  (about 20,000 px tall at 320 px). It never widens the page (the parameter backstop passes), so no backstop fails and
  the fix is a markup choice (`tabindex`, `role`, `aria-label` and a 480px cap on the list) that belongs to a plan that
  owns the SQL controller's tests. Not fixed here: plan 09's own edits to `playground.astro` are style-only.
- **RESOLVED in plan 10 (commit `8fe40dde`).**
  **A parameter value reads Testimony, not Parchment, Code.** `#sql-params .param code` has no colour rule and inherits
  Testimony (6.98:1 on Void, measured in plan 09), which clears 4.5:1; the other mono data on Void (subject ids, diff
  paths) is Parchment, Code (11.54:1). The UI-SPEC lists no role for a parameter value, so nothing fails; a one-line
  rule would make the three lists agree.
  status: acknowledged
