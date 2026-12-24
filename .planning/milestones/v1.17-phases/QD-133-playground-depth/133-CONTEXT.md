# Phase 133: Playground depth - Context

**Gathered:** 2026-12-06
**Status:** Ready for planning
**Mode:** smart discuss under /gsd-autonomous: every grey-area answer below was decided autonomously (most complete,
clean option, consistent with Phase 132's locked decisions); none was put to the owner.

<domain>
## Phase Boundary

`/playground/` grows from one decision into a policy workbench, on the Phase 132 page, worker, engine and budget:

- an assertions table that runs several subject and expected-decision rows at once (PLAY-06);
- a diff of two traces through core's `diffTraces` (PLAY-07);
- a "who can do this?" answer over a list of subjects through `decideSubjects` (PLAY-08);
- the SQL a policy compiles to, through `toPredicate` and `@qadi/predicate-sql` (PLAY-09);
- a CodeMirror JSON editor that never traps the keyboard, the plain textarea kept as the fallback, the whole route still
  within the 200 KB gzip budget and the size recorded (PLAY-10).

Not in this phase: the landing (134), the docs and their gates (135-137), anything outside `apps/website`, `scripts/`
gate wiring for the website and the planning/spec bookkeeping. No `packages/*` source changes: the playground consumes
core's and predicate-sql's public exports as they are.

</domain>

<decisions>
## Implementation Decisions

### Workbench shape (all five requirements)
- **D-01 One page, a tab strip under the editors:** the four Phase 132 fields stay where they are. Below them a WAI-ARIA
  tablist holds five tabs in this order: Result (Phase 132's verdict, explanation and trace, unchanged and default),
  Assertions, Diff, Who can, SQL. Manual activation (arrow keys move focus, Enter/Space selects), Home/End, one tab
  stop for the strip, `aria-controls`/`aria-labelledby` wired, selected tab not in the URL fragment.
- **D-02 One worker, one engine module:** `engine.js` gains `runAssertions`, `runDiff`, `runWhoCan` and `runSql`
  beside `runPlayground`, each a plain function over the same pre-decode bound (65,536 UTF-16 code units per text) and
  the same decode path (core's `fromJson` / `untrustedDecoder`), each returning a closed, cloneable outcome union in
  the Phase 132 shape (`Refused` with the field named, `Decided`/`Compiled`/…, `Failed`). The worker dispatches on a
  closed request `kind`; an unknown kind is the IN-13 defect reply. The 3 s run cap and the 20 s load cap apply per
  request as they do now.
- **D-03 A tab computes when it is shown and when Run is pressed while it is shown:** Run (and Ctrl/Cmd+Enter) runs
  the Result decision and the selected tab's request; switching to a tab whose inputs changed since its last answer
  runs it. A tab never computes in the background. Each tab shows the Phase 132 lifecycle states (not loaded, loading,
  running, stopped, crashed) with the same copy rules and colours (red only for a real Deny).
- **D-04 Output stays text nodes only:** every new table, list and code block is built with `textContent` and
  `createElement`; the AST sink scan (`test/sinks.test.ts`) and `[worker-sinks]` cover every new file and chunk.

### Assertions (PLAY-06)
- **D-05 A row is a subject and an expected decision:** each row has a subject JSON text (same bound) and an
  expected `Allow`/`Deny` select; the row runs against the current policy, resource and action. Up to 20 rows; adding
  a 21st is refused with a sentence, not a silent drop.
- **D-06 Each row is marked against the real decision:** `Matches` (neutral), `Differs` (gold, with "expected X,
  got Y"), `Refused` (gold, field and reason) or `Failed` (gold, the evaluation error tag and message). A row that
  differs is never coloured as a Deny. A summary line counts matches and differences.
- **D-07 Presets carry their rows:** each preset in `playground-presets.json` gains an `assertions` array (2-4 rows,
  at least one per preset expected to differ only if the preset's point is a surprise; otherwise all match), and the
  claims gate `[presets]` evaluates every row in Node and fails when a stored expectation and the real decision
  disagree, with planted cases.

### Diff (PLAY-07)
- **D-08 Baseline then edit:** the Diff tab has "Pin this run as the baseline". After an edit, Run shows
  `diffTraces(baseline, current)`: each `TraceDifference` as a row with its path (`tracePathKey`) and what changed, and
  `flippedAt` called out first when the verdict flipped. No baseline yet, or no difference, each has its own sentence.
  The baseline is the decided trace only; a Refused or Failed run cannot be pinned (the button says why).
- **D-09 The diff runs in the worker:** the baseline trace stays in the worker as structured data (pinned by request),
  so the page never reconstructs a `Trace`; the reply is plain rows.

### Who can (PLAY-08)
- **D-10 A JSON array of subjects:** a textarea holding an array of subjects (same per-text bound, at most 100
  subjects, refused past that with a sentence), seeded per preset (a `subjects` array in the presets file) and checked
  by `[presets]` like D-07.
- **D-11 `decideSubjects` with the current policy, resource and action:** the answer lists every subject with its
  decision, allowed ones first, then a count line ("3 of 5 subjects can …"). Per-subject failures are shown as Failed,
  not dropped.

### SQL (PLAY-09)
- **D-12 `toPredicate` under the current subject, then `compileSql`:** the SQL tab shows the `WHERE` fragment text
  and its parameters list (never interpolated into the text), with a dialect select (postgres default, mysql,
  sqlite). The resource field is not used (a predicate answers for rows not yet loaded) and the tab says so.
- **D-13 Not compilable is a readable answer:** `PredicateNotRenderable` and every other refusal from `toPredicate` or
  `compileSql` render as a named, readable message (tag plus core's message), never a blank tab; a policy that
  compiles to always-true or always-false says that in words beside the fragment.

### Editor (PLAY-10)
- **D-14 CodeMirror 6, minimal set, on demand:** `@codemirror/state`, `@codemirror/view`, `@codemirror/commands`,
  `@codemirror/language` and `@codemirror/lang-json` (no `basicSetup` bundle), added to `apps/website` only, exact
  versions pinned, loaded by dynamic import on the first focus of any JSON field (never on page load), on the main
  thread. The textarea is the source of truth: CodeMirror mirrors into it, so share, presets and the worker read the
  textarea as now.
- **D-15 Keyboard never trapped:** `indentWithTab` is on, and CodeMirror's documented escape (Esc, then Tab or
  Shift+Tab) moves focus out; a visible hint under each editor says so. Pinned by e2e on every JSON field.
- **D-16 Plain textarea fallback, always reachable:** if the editor chunk fails to load, or the visitor chooses "Plain
  text editor" (a toggle beside the fields, per page load, no storage), the textarea stays; every e2e that edits text
  passes in both modes. Reduced motion: no animated cursor or scroll effects beyond the browser's.
- **D-17 CSP unchanged:** `script-src 'self'` stays; CodeMirror's injected styles rely on the existing
  `style-src 'unsafe-inline'` (AR-132-02), and the CSP e2e asserts zero violations with the editor loaded.

### Budget and isolation (PLAY-10, carries PLAY-05)
- **D-18 One budget, everything counted:** the 200,000 B gzip budget covers the route with every tab and the editor
  loaded (initial, page chunks, editor chunks, worker graph including `@qadi/predicate-sql`). `[playground-budget]`
  counts dynamically imported editor chunks too, with planted cases, and the recorded figure is updated in the gate and
  `DESIGN.md`.
- **D-19 Effect stays in the worker graph:** `diffTraces`, `decideSubjects`, `toPredicate` and `compileSql` run in the
  worker; CodeMirror and the tab UI on the main thread hold no Effect. `[effect-isolation]` keeps passing unchanged,
  and the landing loads no CodeMirror either (a planted case for a CodeMirror fingerprint on another page).
- **D-20 If the budget does not hold:** the order of cuts is decided now: drop `@codemirror/language`'s extras first,
  then lazy-load predicate-sql's dialects behind the SQL tab; never drop a requirement or raise the budget.

### Dependencies and supply chain
- **D-21 New dependencies:** the five CodeMirror packages only, in `apps/website/package.json`, exact pins, their
  transitive set reviewed in the lockfile diff (no install scripts, no new native packages); `@qadi/predicate-sql`
  joins as `workspace:*` like core. No change to any published package's manifest.

### Tests and gates
- **D-22 Equality pinned twice, as in Phase 132:** vitest runs each new engine function against core's own calls
  (`decideSubjects`, `diffTraces`, `toPredicate` + `compileSql`) in Node; Playwright pins that the browser's answer per
  preset equals Node's, for every tab.
- **D-23 Hostile vectors for each new input:** the assertions rows, the subjects array and the diff baseline get the
  Phase 132 vectors (deep nesting, multi-megabyte text, wrong field, `__proto__`), timed under 1,000 ms in Node and run
  through the UI.
- **D-24 No new `pnpm check` step:** the website `check` script and the claims gate already run inside steps 26 and
  31; the DoD table changes only if a step's wording becomes untrue.
- **D-25 Gate evidence as in 132:** `pnpm check:pr` exit 0 plus the separate mutation run before PLAY-06 to PLAY-10
  are marked complete.

### Amendments after the UI contract (2026-12-06, decided autonomously)
- **D-14a Editor scope:** CodeMirror covers Policy, Subject, Resource and the Who can subjects field. Assertion row
  subjects stay plain textareas (up to 20 editor instances in rows would cost weight and focus stops for no gain; a
  textarea cannot trap the keyboard). The "Plain text editor" toggle hint names the fields it governs.
- **D-14b Ctrl/Cmd+Enter inside the editor:** the editor keymap binds `Ctrl-Enter` and `Mod-Enter` before
  `defaultKeymap` (which maps Mod-Enter to "insert blank line") and submits the form, so Run works from every field.
- **D-21a Six dependencies, not five:** `@lezer/highlight` is declared, exact-pinned, so the highlight style can map
  `tags` to the site's tokens; it is already in the lockfile as a transitive of `@codemirror/language`, so the
  installed set does not grow.
- **D-21b Correction to D-21a, and a release-age rule (after research, 2026-12-06, decided autonomously):**
  `pnpm-lock.yaml` holds no CodeMirror or Lezer entry today, so the install adds 14 packages (six direct, eight
  transitive), none with install scripts or native code. Each direct pin is the newest version published at least
  14 days before the install (`npm view <pkg> time`), not the newest release: on 2026-12-06 `@codemirror/view`
  6.44.2 and `@codemirror/commands` 6.11.2 are under 14 days old. The executor records each chosen version and its
  publish date in the plan summary, with the transitive set from the lockfile diff. This replaces a human
  supply-chain checkpoint in this autonomous run; the recorded table is what a reviewer reads instead.
- **D-20a Cut order corrected (after research):** the lean set holds no `@codemirror/language` extras and the gate
  counts dynamic chunks, so D-20's two cuts reduce nothing. If the measured total leaves under 8 KB of headroom, the
  cuts are `standardKeymap` instead of `defaultKeymap` (about 3.0 KB), then no `history()` (about 0.6 KB); dropping
  JSON highlighting is never taken, because PLAY-10 requires it. Never raise the budget or drop a requirement.
- **D-02a New refusal shapes:** a `TooMany` refusal naming the input (`subjects` past 100, assertion rows past 20)
  and a `NotCompilable` SQL outcome (tag plus core's message), beside a constant-true/false flag on `Compiled`.
- **D-11a Count line first:** the Who can count line sits at the top of the answer, in the tab's live status block
  (`#who-status`), and the list follows it (allowed, denied, failed); "then a count line" in D-11 means "and".
- **D-07a Presets cover both SQL answers:** `[presets]` requires at least one preset whose policy compiles to SQL and
  one that does not (preset 1 restricts visible fields, so `toPredicate` refuses it).

### Claude's Discretion
- Exact copy of every new label, hint and empty state, within the Phase 132 voice and the UI-SPEC the UI phase writes.
- Table versus list markup per tab, as long as it is semantic and readable at 320 px.
- How the worker holds the diff baseline (one slot, cleared on reload) and the exact request/reply field names.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `apps/website/src/playground/engine.js` (`runPlayground`, `runPlaygroundPromise`, the bound and the outcome union),
  `worker.js`, `page.js` (lifecycle, caps, defect handling), `view.js` (`verdictView`, `cutForNotice`), `share.js`.
- Core public exports: `diffTraces`, `flippedAt`, `tracePathKey` (`TraceDiff.ts`, imports only `effect/Equal` and core
  types: React-free); `decideSubjects`, `decideSubjectsStream` (`SubjectSet.ts`); `toPredicate` (`Predicate.ts`, needs
  `CurrentSubject`); `PredicateNotRenderable`.
- `@qadi/predicate-sql`: `compileSql` (`Effect.fn`), `SqlDialect` (`postgres | mysql | sqlite`), `SqlFragment`; deps
  only `@qadi/core` and `effect` (peer), no Node built-ins (house gate `no-node-builtin-import`).
- Gates: `scripts/lib/website-presets.mjs` (`[presets]`), `scripts/lib/website-bundle.mjs` (`[playground-budget]`,
  `[effect-isolation]`, `[worker-sinks]`), `apps/website/test/sinks.test.ts`.

### Established Patterns
- Plain JS with `// @ts-check`, text nodes only, closed outcome unions across `postMessage`, gold for every
  non-decision state, red only for a real Deny, CSP meta `script-src 'self'`.
- Tests: vitest in `apps/website/test`, Playwright in `apps/website/e2e` against `astro preview` of `dist/`, font hosts
  stubbed through `e2e/fixtures.ts`, one worker, no retries.

### Integration Points
- `src/pages/playground.astro` (markup, CSS, CSP), `src/data/playground-presets.json`, the claims gate families, and
  `apps/website/DESIGN.md`/`PRODUCT.md` for the recorded budget.

</code_context>

<specifics>
## Specific Ideas

- Research to settle in planning: CodeMirror 6's current package versions and its Esc-then-Tab behaviour with
  `indentWithTab` (Context7); the gzip size of the minimal set; whether `@qadi/predicate-sql` bundles under Astro/Vite
  in the worker without extra config.
- Phase 132's measured figure: total 69,921 B gzip of 200,000 B; research estimated lean CodeMirror at about 113 KB.

</specifics>

<deferred>
## Deferred Ideas

- Sharing the workbench state (assertion rows, subject list, selected tab, baseline) by URL: the `#v1.` format refuses
  unknown keys by design; a `#v2.` codec is its own change and no requirement asks for it.
- Persisting the editor choice across visits (would need storage).
- A side-by-side visual trace diff beyond the row list.

</deferred>
