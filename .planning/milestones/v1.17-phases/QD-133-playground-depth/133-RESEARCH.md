# Phase 133: Playground depth - Research

**Researched:** 2026-12-06
**Domain:** a vanilla-JS workbench on an Astro 7 page: a module worker over `@qadi/core` and `@qadi/predicate-sql`, a lazily loaded CodeMirror 6 editor, a byte-counted gzip budget
**Confidence:** HIGH on the budget, the engine pipelines and the CodeMirror behaviour (all measured or run this session); MEDIUM on the main-thread UI size (estimated, see A1)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Workbench shape (all five requirements)**
- **D-01 One page, a tab strip under the editors:** the four Phase 132 fields stay where they are. Below them a WAI-ARIA tablist holds five tabs in this order: Result (Phase 132's verdict, explanation and trace, unchanged and default), Assertions, Diff, Who can, SQL. Manual activation (arrow keys move focus, Enter/Space selects), Home/End, one tab stop for the strip, `aria-controls`/`aria-labelledby` wired, selected tab not in the URL fragment.
- **D-02 One worker, one engine module:** `engine.js` gains `runAssertions`, `runDiff`, `runWhoCan` and `runSql` beside `runPlayground`, each a plain function over the same pre-decode bound (65,536 UTF-16 code units per text) and the same decode path (core's `fromJson` / `untrustedDecoder`), each returning a closed, cloneable outcome union in the Phase 132 shape (`Refused` with the field named, `Decided`/`Compiled`/…, `Failed`). The worker dispatches on a closed request `kind`; an unknown kind is the IN-13 defect reply. The 3 s run cap and the 20 s load cap apply per request as they do now.
- **D-03 A tab computes when it is shown and when Run is pressed while it is shown:** Run (and Ctrl/Cmd+Enter) runs the Result decision and the selected tab's request; switching to a tab whose inputs changed since its last answer runs it. A tab never computes in the background. Each tab shows the Phase 132 lifecycle states (not loaded, loading, running, stopped, crashed) with the same copy rules and colours (red only for a real Deny).
- **D-04 Output stays text nodes only:** every new table, list and code block is built with `textContent` and `createElement`; the AST sink scan (`test/sinks.test.ts`) and `[worker-sinks]` cover every new file and chunk.

**Assertions (PLAY-06)**
- **D-05 A row is a subject and an expected decision:** each row has a subject JSON text (same bound) and an expected `Allow`/`Deny` select; the row runs against the current policy, resource and action. Up to 20 rows; adding a 21st is refused with a sentence, not a silent drop.
- **D-06 Each row is marked against the real decision:** `Matches` (neutral), `Differs` (gold, with "expected X, got Y"), `Refused` (gold, field and reason) or `Failed` (gold, the evaluation error tag and message). A row that differs is never coloured as a Deny. A summary line counts matches and differences.
- **D-07 Presets carry their rows:** each preset in `playground-presets.json` gains an `assertions` array (2-4 rows, at least one per preset expected to differ only if the preset's point is a surprise; otherwise all match), and the claims gate `[presets]` evaluates every row in Node and fails when a stored expectation and the real decision disagree, with planted cases.

**Diff (PLAY-07)**
- **D-08 Baseline then edit:** the Diff tab has "Pin this run as the baseline". After an edit, Run shows `diffTraces(baseline, current)`: each `TraceDifference` as a row with its path (`tracePathKey`) and what changed, and `flippedAt` called out first when the verdict flipped. No baseline yet, or no difference, each has its own sentence. The baseline is the decided trace only; a Refused or Failed run cannot be pinned (the button says why).
- **D-09 The diff runs in the worker:** the baseline trace stays in the worker as structured data (pinned by request), so the page never reconstructs a `Trace`; the reply is plain rows.

**Who can (PLAY-08)**
- **D-10 A JSON array of subjects:** a textarea holding an array of subjects (same per-text bound, at most 100 subjects, refused past that with a sentence), seeded per preset (a `subjects` array in the presets file) and checked by `[presets]` like D-07.
- **D-11 `decideSubjects` with the current policy, resource and action:** the answer lists every subject with its decision, allowed ones first, then a count line ("3 of 5 subjects can …"). Per-subject failures are shown as Failed, not dropped.

**SQL (PLAY-09)**
- **D-12 `toPredicate` under the current subject, then `compileSql`:** the SQL tab shows the `WHERE` fragment text and its parameters list (never interpolated into the text), with a dialect select (postgres default, mysql, sqlite). The resource field is not used (a predicate answers for rows not yet loaded) and the tab says so.
- **D-13 Not compilable is a readable answer:** `PredicateNotRenderable` and every other refusal from `toPredicate` or `compileSql` render as a named, readable message (tag plus core's message), never a blank tab; a policy that compiles to always-true or always-false says that in words beside the fragment.

**Editor (PLAY-10)**
- **D-14 CodeMirror 6, minimal set, on demand:** `@codemirror/state`, `@codemirror/view`, `@codemirror/commands`, `@codemirror/language` and `@codemirror/lang-json` (no `basicSetup` bundle), added to `apps/website` only, exact versions pinned, loaded by dynamic import on the first focus of any JSON field (never on page load), on the main thread. The textarea is the source of truth: CodeMirror mirrors into it, so share, presets and the worker read the textarea as now.
- **D-15 Keyboard never trapped:** `indentWithTab` is on, and CodeMirror's documented escape (Esc, then Tab or Shift+Tab) moves focus out; a visible hint under each editor says so. Pinned by e2e on every JSON field.
- **D-16 Plain textarea fallback, always reachable:** if the editor chunk fails to load, or the visitor chooses "Plain text editor" (a toggle beside the fields, per page load, no storage), the textarea stays; every e2e that edits text passes in both modes. Reduced motion: no animated cursor or scroll effects beyond the browser's.
- **D-17 CSP unchanged:** `script-src 'self'` stays; CodeMirror's injected styles rely on the existing `style-src 'unsafe-inline'` (AR-132-02), and the CSP e2e asserts zero violations with the editor loaded.

**Budget and isolation (PLAY-10, carries PLAY-05)**
- **D-18 One budget, everything counted:** the 200,000 B gzip budget covers the route with every tab and the editor loaded (initial, page chunks, editor chunks, worker graph including `@qadi/predicate-sql`). `[playground-budget]` counts dynamically imported editor chunks too, with planted cases, and the recorded figure is updated in the gate and `DESIGN.md`.
- **D-19 Effect stays in the worker graph:** `diffTraces`, `decideSubjects`, `toPredicate` and `compileSql` run in the worker; CodeMirror and the tab UI on the main thread hold no Effect. `[effect-isolation]` keeps passing unchanged, and the landing loads no CodeMirror either (a planted case for a CodeMirror fingerprint on another page).
- **D-20 If the budget does not hold:** the order of cuts is decided now: drop `@codemirror/language`'s extras first, then lazy-load predicate-sql's dialects behind the SQL tab; never drop a requirement or raise the budget.

**Dependencies and supply chain**
- **D-21 New dependencies are the five CodeMirror packages only,** in `apps/website/package.json`, exact pins, their transitive set reviewed in the lockfile diff (no install scripts, no new native packages); `@qadi/predicate-sql` joins as `workspace:*` like core. No change to any published package's manifest.

**Tests and gates**
- **D-22 Equality pinned twice, as in Phase 132:** vitest runs each new engine function against core's own calls (`decideSubjects`, `diffTraces`, `toPredicate` + `compileSql`) in Node; Playwright pins that the browser's answer per preset equals Node's, for every tab.
- **D-23 Hostile vectors for each new input:** the assertions rows, the subjects array and the diff baseline get the Phase 132 vectors (deep nesting, multi-megabyte text, wrong field, `__proto__`), timed under 1,000 ms in Node and run through the UI.
- **D-24 No new `pnpm check` step:** the website `check` script and the claims gate already run inside steps 26 and 31; the DoD table changes only if a step's wording becomes untrue.
- **D-25 Gate evidence as in 132:** `pnpm check:pr` exit 0 plus the separate mutation run before PLAY-06 to PLAY-10 are marked complete.

**Amendments after the UI contract (2026-12-06, decided autonomously)**
- **D-14a Editor scope:** CodeMirror covers Policy, Subject, Resource and the Who can subjects field. Assertion row subjects stay plain textareas (up to 20 editor instances in rows would cost weight and focus stops for no gain; a textarea cannot trap the keyboard). The "Plain text editor" toggle hint names the fields it governs.
- **D-14b Ctrl/Cmd+Enter inside the editor:** the editor keymap binds `Ctrl-Enter` and `Mod-Enter` before `defaultKeymap` (which maps Mod-Enter to "insert blank line") and submits the form, so Run works from every field.
- **D-21a Six dependencies, not five:** `@lezer/highlight` is declared, exact-pinned, so the highlight style can map `tags` to the site's tokens; it is already in the lockfile as a transitive of `@codemirror/language`, so the installed set does not grow.
- **D-02a New refusal shapes:** a `TooMany` refusal naming the input (`subjects` past 100, assertion rows past 20) and a `NotCompilable` SQL outcome (tag plus core's message), beside a constant-true/false flag on `Compiled`.
- **D-11a Count line first:** the Who can count line sits at the top of the answer, in the tab's live status block (`#who-status`), and the list follows it (allowed, denied, failed); "then a count line" in D-11 means "and".
- **D-07a Presets cover both SQL answers:** `[presets]` requires at least one preset whose policy compiles to SQL and one that does not (preset 1 restricts visible fields, so `toPredicate` refuses it).

### Claude's Discretion
- Exact copy of every new label, hint and empty state, within the Phase 132 voice and the UI-SPEC the UI phase writes.
- Table versus list markup per tab, as long as it is semantic and readable at 320 px.
- How the worker holds the diff baseline (one slot, cleared on reload) and the exact request/reply field names.

### Deferred Ideas (OUT OF SCOPE)
- Sharing the workbench state (assertion rows, subject list, selected tab, baseline) by URL: the `#v1.` format refuses unknown keys by design; a `#v2.` codec is its own change and no requirement asks for it.
- Persisting the editor choice across visits (would need storage).
- A side-by-side visual trace diff beyond the row list.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| PLAY-06 | An assertions table runs several subject and expected-decision rows at once. | `runAssertions` over `decideSubject` (per-row outcome, never fails); row-level refusal; 20-row cap; measured 20 rows x 65,000 chars = 9 ms. |
| PLAY-07 | A diff view compares two traces (`diffTraces`). | `runDiff` with a one-slot baseline in worker module state; `diffTraces`/`flippedAt`/`tracePathKey` are React-free and public; reply rows are structured-cloneable. |
| PLAY-08 | A reverse-query tab answers "who can do this?" over a list of subjects (`decideSubjects`). | `runWhoCan`; `decideSubjects` never fails, its `failures` array carries `{subject, error}`; 100 subjects x a 2,165-leaf policy = 56 ms. |
| PLAY-09 | A SQL tab shows the policy compiled to a `WHERE` fragment (`toPredicate` and `@qadi/predicate-sql`). | `runSql`; every failure is `NotCompilable`; the detail text is `reason` for `PolicyNotTranslatable` and `PredicateNotRenderable` (their `.message` is empty); constants render as `FALSE`/`TRUE`. |
| PLAY-10 | A CodeMirror editor highlights JSON and stays keyboard-accessible (Esc then Tab leaves the editor). The plain textarea remains the fallback. | Minimal editor measured at 97.3 KB gzip; Esc-then-Tab verified in source and in Chromium, Firefox and WebKit; CSP needs `style-src 'unsafe-inline'` (proved by removing it); projected route total about 182 to 186 KB of 200 KB. |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

`CLAUDE.md` is `@AGENTS.md`. Most of AGENTS.md governs `packages/*/src` and does not bind `apps/website`, but the playground's existing code follows its spirit and the planner should keep to it. Directives that bite this phase:

- **No `packages/*` change** (the phase boundary, and AGENTS.md §9/§16 make any public-surface edit a spec, API-table and gate change). Every function below is built from core's and predicate-sql's existing exports.
- **§1 imports:** `effect` submodules are namespace imports (`import * as Effect from "effect/Effect"`), as `engine.js` does. CodeMirror is not `effect`, so named imports are the norm there.
- **§4/§5a (spirit):** dispatch on `_tag` with `Match`, not `switch`; no `Effect.orDie`; failures are values. `engine.js` already follows this; `view.js` uses `switch` over a closed string union with a `never` default, which is the existing exception for a plain literal union.
- **§6 forbidden (spirit):** no `async/await` in the evaluator path, no `Date.now()`, no `console.*` in worker code. Page code (`page.js`) uses `setTimeout`/`matchMedia`, which is browser glue and already present.
- **§15 documentation is gated:** a claim in `DESIGN.md`/`PRODUCT.md` about the budget figure must match `PLAYGROUND_MEASURED`; update both together.
- **Memory (user's auto-memory):** "Prefer Effect-native modules" (use `Match`, `Result`, `untrustedDecoder`, `decideSubject`, not new code); "Prefer complete over simple"; "Closed union over widening" (outcome unions are closed, every new tag appears in the full union); "Record<string, unknown> is a hack" (do not widen to dodge a cast); "RED test amendment needs owner".
- **Do not commit** this file (the invoking prompt).

## Summary

The phase is feasible inside the 200,000 B gzip budget **without any of D-20's cuts**. Measured with the repo's own Vite 8.1.5 (Rolldown, minified, `process.env.NODE_ENV` production), calibrated against the real Phase 132 worker chunk (a scratch rebuild of the shipped worker gave 63,522 B against the real 63,190 B, within 0.5%): the minimal CodeMirror set of D-14/D-21a is **97,298 B gzip** as one lazily loaded chunk (97,056 B at level 9; esbuild gives 100,034 B), and the worker graph grows by **+5,697 B** when the engine also holds `decideSubject(s)`, `diffTraces`, `flippedAt`, `toPredicate` and `@qadi/predicate-sql`'s `compileSql`. Added to the 69,921 B measured after Phase 132, plus an estimated 7 to 11 KB for the main-thread tab UI, the route lands near **182 to 186 KB: about 14 to 18 KB (7 to 9%) of headroom**. The UI estimate is the only unmeasured term, so the first plan should land the dependency, the gate change and the editor chunk, and record a real figure, before the tab UI is written.

Three findings change the plan. **(1) D-21a's premise is false:** `@lezer/highlight` is not "already in the lockfile": `pnpm-lock.yaml` contains no `lezer` and no `codemirror` entry at all, so the lockfile diff adds **14 packages** (listed below), none with an install script, none native, all MIT; `npm audit` on the exact set: 0 vulnerabilities. **(2) D-20's two cuts cannot close a gap:** the gate counts every chunk reachable by name (it follows a dynamic `import()` because it matches chunk file names anywhere in a chunk's text), so lazy-loading a dialect or a chunk moves bytes in time but not in the gated total, and CodeMirror's "language extras" are not in the lean set to begin with (they are worth 561 B only if someone adds them). The levers that do shrink the figure are `standardKeymap` in place of `defaultKeymap` (-3,047 B), dropping `history()` (-624 B), and dropping JSON highlighting (-11.1 KB, which the UI-SPEC does not allow). **(3) Two real defects wait in the contract:** an editor's `em`-based height resolves against the editor root's font size (measured 218 px, not the textarea's 182 px, unless the theme sets the font size on `&`), and the keymap that submits the form must set `stopPropagation` or Ctrl/Cmd+Enter runs the form's own handler as well and submits twice.

**Primary recommendation:** Add the six exact-pinned CodeMirror/lezer packages and `@qadi/predicate-sql` (`workspace:*`); put the four engine functions in `engine.js` as written under "Code Examples" (verified: 30 of 30 answers byte-identical between Node and a real Chromium module worker); load the editor from `page.js` with `import("./editor.js")` on first `focusin`, with every `.cm-*` style inside `EditorView.theme` (not the page's scoped `<style>`); extend `[playground-budget]` with an `editor` figure (`main - initial`) and a CodeMirror fingerprint check before writing any UI.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Decide, diff, who-can, compile SQL | Worker (module worker, `effect` + `@qadi/*`) | Node (claims gate, vitest) | Effect stays in the worker graph (D-19); the same `engine.js` runs in Node for the gates, so browser = Node by construction. |
| Diff baseline storage | Worker (module state, one slot) | Page tracks a "baseline exists" flag | A `Trace` never crosses `postMessage` (D-09); a worker stop loses it, so the page must clear its flag in `stopWorker()`. |
| Sentences, counts, row/diff/who/SQL view models | Main thread, dependency-free module (extend `view.js`) | Build time (`playground.astro` renders the default state) | One function per outcome, shared by build-time and live render; imports no `effect`/`@qadi/*`. |
| Tab strip, rows, focus, status regions | Main thread (`page.js` and siblings) | HTML shell in `playground.astro` | Text nodes only (D-04); initial HTML carries the regions so no-JS and the AST scan see them. |
| JSON editor | Main thread, lazy chunk (`editor.js`) | Textarea in the page HTML (source of truth) | CodeMirror needs a DOM; the textarea keeps share, presets and the worker unchanged (D-14). |
| Size and isolation enforcement | Build-output gate (`website-bundle.mjs` in the claims gate) | vitest AST sink scan | The gate reads `dist/`; the scan reads `src/playground/*.js`. |
| Preset truth (assertions, subjects, SQL) | Claims gate (Node, real engine over `lib/`) | vitest | `[presets]` evaluates stored expectations with the engine. |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@codemirror/state` | 6.7.6 | Editor state, `Compartment`, `EditorState.tabSize` | npm `latest` 2026-12-06 [VERIFIED: npm view]; D-14 |
| `@codemirror/view` | 6.44.2 | `EditorView`, `keymap`, `EditorView.theme`, `contentAttributes` | npm `latest` [VERIFIED: npm view]; D-14 |
| `@codemirror/commands` | 6.11.2 | `history`, `historyKeymap`, `defaultKeymap`, `indentWithTab` | npm `latest` [VERIFIED: npm view]; D-14 |
| `@codemirror/language` | 6.13.1 | `syntaxHighlighting`, `HighlightStyle`, `indentUnit` | npm `latest` [VERIFIED: npm view]; D-14 |
| `@codemirror/lang-json` | 6.0.2 | JSON parser and language support (no lint) | npm `latest` [VERIFIED: npm view]; D-14 |
| `@lezer/highlight` | 1.2.5 | `tags` for the highlight style | npm `latest` [VERIFIED: npm view]; D-21a |
| `@qadi/predicate-sql` | workspace `0.12.0` | `compileSql`, `SqlDialect`, `SqlFragment` | `packages/predicate-sql/package.json` [VERIFIED: file read]; D-21 |

These are the exact versions `STACK.md` pinned on 2026-12-05 and `npm view` still returns on 2026-12-06 [VERIFIED: npm view]. Do **not** add `@codemirror/lint` (STACK.md listed it; D-14 and the UI-SPEC drop it).

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `defaultKeymap` | `standardKeymap` (same package) | -3,047 B gzip measured; loses Alt-arrow line moves, comment toggles and the like. A D-20-style lever the UI-SPEC does not currently allow ("`defaultKeymap`... stay"); keep as the first real cut. |
| `HighlightStyle` + `lang-json` | no highlighting | -11.1 KB, but removes the UI-SPEC's syntax colours (accent item 8). Needs an owner decision; not a D-20 cut. |

**Installation (apps/website only; a human or the executor runs this, research did not touch the repo):**
```bash
pnpm --filter @qadi/website add --save-exact @codemirror/state@6.7.6 @codemirror/view@6.44.2 \
  @codemirror/commands@6.11.2 @codemirror/language@6.13.1 @codemirror/lang-json@6.0.2 @lezer/highlight@1.2.5
# apps/website/package.json: add "@qadi/predicate-sql": "workspace:*" beside "@qadi/core": "workspace:*"
```

**Lockfile diff to expect (measured with `npm install --ignore-scripts` into a scratch dir; pnpm resolves the same ranges):** 14 packages, `install-scripts: -` on all, all MIT. The six direct ones above plus `@codemirror/streamparser` 6.0.0, `@lezer/common` 1.5.7, `@lezer/json` 1.0.3, `@lezer/lr` 1.4.13, `@marijn/find-cluster-break` 1.0.4, `crelt` 1.0.7, `style-mod` 4.1.5, `w3c-keyname` 2.2.8. `onlyBuiltDependencies` in `pnpm-workspace.yaml` needs no new entry. `npm audit` on the set: `found 0 vulnerabilities` [VERIFIED: command output].

**Manifest scripts must change:** `apps/website/package.json` `predev`, `prebuild` and `pretypecheck` run `pnpm --filter @qadi/core build` only. `@qadi/predicate-sql`'s `build` is `tsc -b tsconfig.json`, which follows its `references` to `../core/tsconfig.src.json`, so `pnpm --filter @qadi/predicate-sql build` builds both [VERIFIED: packages/predicate-sql/tsconfig.src.json:`"references": [{ "path": "../core/tsconfig.src.json" }]`]. Change the three scripts to that. The claims gate's engine import hint (`scripts/check-website-claims.mjs:150`, "build @qadi/core's lib/ first (pnpm typecheck)") should name both.

## Package Legitimacy Audit

Run with `gsd-tools query package-legitimacy check --ecosystem npm` against the six direct and the eight transitive packages (the website's own `.claude/gsd-core` copy; the `qadi` checkout was not touched).

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| `@codemirror/state` 6.7.6 | npm | years (this version 2026-09-22) | 26.3M/wk | code.haverbeke.berlin/codemirror/state | OK | Approved |
| `@codemirror/view` 6.44.2 | npm | years (this version 2026-11-26, 10 days) | 27.2M/wk | code.haverbeke.berlin/codemirror/view | SUS (`too-new`: the version) | Flagged: `checkpoint:human-verify` before install |
| `@codemirror/commands` 6.11.2 | npm | years (this version 2026-11-25) | 24.5M/wk | code.haverbeke.berlin/codemirror/commands | SUS (`too-new`: the version) | Flagged: `checkpoint:human-verify` before install |
| `@codemirror/language` 6.13.1 | npm | years | 26.1M/wk | code.haverbeke.berlin/codemirror/language | OK | Approved |
| `@codemirror/lang-json` 6.0.2 | npm | years (2025-06-19) | 14.2M/wk | github.com/codemirror/lang-json | OK | Approved |
| `@lezer/highlight` 1.2.5 | npm | years | 26.7M/wk | lezer-parser | OK | Approved |
| `@lezer/common` 1.5.7 (transitive) | npm | years (this version 2026-11-25) | 28.8M/wk | lezer-parser | SUS (`too-new`) | Flagged (transitive; pnpm picks it inside the caret range) |
| `@lezer/lr` 1.4.13 (transitive) | npm | years (this version 2026-11-25) | 27.8M/wk | lezer-parser | SUS (`too-new`) | Flagged (transitive) |
| `style-mod` 4.1.5 (transitive) | npm | years (this version 2026-11-17) | 25.8M/wk | marijnh | SUS (`too-new`) | Flagged (transitive) |
| `@lezer/json`, `w3c-keyname`, `crelt`, `@marijn/find-cluster-break`, `@codemirror/streamparser` (transitive) | npm | OK | 9.6M to 58M/wk | OK | OK | Approved |

**Packages removed due to [SLOP] verdict:** none.
**Packages flagged as suspicious [SUS]:** `@codemirror/view`, `@codemirror/commands` (and the transitive `@lezer/common`, `@lezer/lr`, `style-mod`). Every one is the long-established package whose newest release is under 14 days old, not a new name; the flag is about the version. The planner inserts one `checkpoint:human-verify` before the install. The fallback if the human wants older code: `@codemirror/view` 6.43.15 (2026-10-19) and `@codemirror/commands` 6.11.1 (2026-09-15) exist, but the sizes in this document were measured on the newest versions and would need a re-measure. [VERIFIED: gsd-tools output, npm view time]

## Budget (PLAY-10): measured

### 1a. How `[playground-budget]` counts today

[VERIFIED: scripts/lib/website-bundle.mjs read this session]

- `PLAYGROUND_BUDGET = 200_000` (line 37). `PLAYGROUND_MEASURED = Object.freeze({ date: "2026-12-05", initial: 6569, total: 69698, worker: 63129 })` (line 258): **stale**, the live figures after Phase 132 are initial 6,731, total 69,921, worker 63,190 (re-measured this session with `bundleFigures` over the current `dist/`).
- `initial` follows **static** `import`/`export ... from` specifiers only (`STATIC_SPECIFIER`, line 136: a dynamic `import(` has no quote straight after the keyword, so it does not match). `total` follows `follow: "any"`: any known chunk file name that occurs anywhere in a chunk's text (`seen.includes(posix.basename(path))`, lines 153-158). So **a dynamic `import()` is followed by `total`**, as is the worker's `new URL("worker-X.js", ...)`. `main` is the same walk with `WORKER_START` (line 139) removed from the text.
- `worker` is `total.files.filter((path) => !initialSet.has(path))` (line 238): "total minus initial". Today that is exactly the worker graph. **After this phase it would also hold the editor chunk** (a chunk the page script `import()`s is in `total` and not in `initial`). Proven on a synthetic site shaped like Vite 8's real output (`import(`./editor-38L2gmY2.js`)`): `initial` 165 B, `total` 47,099 B, `worker` 46,934 B, `files.main` = [editor, play], `files.worker` = [editor, worker].
- Vite 8 emits the dynamic import as `r(()=>import(`./editor-lean-38L2gmY2.js`).then(...),[])` wrapped in `__vitePreload` and inlines the preload helper into the importing chunk: **+792 B gzip** on a tiny page script, so budget about 0.8 KB for it. [VERIFIED: scratch Vite build of a page script that `import()`s the editor]

### What must change for D-18

1. `bundleFigures` returns a fourth figure, `editor = main - initial`, and `worker = total - main` (so `initial + editor + worker = total`). Print all four in the `[playground-budget]` line.
2. A new fingerprint set `EDITOR_FINGERPRINTS` (runtime strings that survive minification): measured in the built editor chunk, `cm-scroller` occurs 6 times, `cm-content` 5, `cm-editor` once (``class:`cm-editor`+...``), and none occur anywhere in the current `dist/` (grep over all of `dist/`: no match) [VERIFIED: grep]. Rules, mirroring `[effect-isolation]`: each fingerprint must be in at least one chunk of `editor` (positive control, so a stale one fails loudly); in **no** `initial` chunk and no inline script of the playground page (so the editor is never loaded on page load); in **no** `worker` chunk (the editor must not enter the worker graph); in no chunk reachable from any other page (D-19, the landing loads no CodeMirror).
3. Planted cases (each with the existing "text a problem must carry" shape): editor chunk counted in `total` (a small budget fails on it); editor fingerprint in the playground's `initial` chunk; in an inline script; in a landing chunk; in a chunk a docs page reaches; in the worker chunk; a stale editor fingerprint (editor lacks it); Effect's fingerprint inside the editor chunk (already covered by "by a dynamic import" cases, add one with the editor's name); and a control where the page `import()`s the editor with backticks, as Vite emits.
4. `[worker-sinks]` already scans every chunk of `figures.files.total`, so the editor chunk is scanned with no change. The built CodeMirror chunk holds none of `eval(`, `new Function`, `importScripts` and no `~effect` fingerprint [VERIFIED: grep counts 0 on the Vite output].
5. Update `PLAYGROUND_MEASURED` (date and all four figures) and the sentence in `DESIGN.md`; both are recorded, not enforced.

### 1b. CodeMirror minimal set, gzip

[VERIFIED: command output]. Installed with `npm install --ignore-scripts --save-exact` into `scratchpad/cm`. Entry: `EditorState`, `EditorView`, `keymap`, `history`, `historyKeymap`, `defaultKeymap`, `indentWithTab`, `syntaxHighlighting`, `HighlightStyle`, `json()`, `tags`, `EditorView.contentAttributes`, `EditorView.updateListener`, `EditorView.theme`. No lint, no `basicSetup`, no `drawSelection`, no line numbers, no gutter.

| Variant | Bundler | raw | gzip level 6 (the gate's method) | gzip -9 |
|---------|---------|-----|----------|---------|
| lean set (the D-14/D-21a set) | Vite 8 (Rolldown, the build `astro build` uses) | 302,151 | **97,298** | 97,056 |
| lean set | esbuild 0.28.2 | 305,340 | 100,034 | 99,775 |
| lean + `bracketMatching` + `indentOnInput` | Vite 8 | 303,965 | 97,859 | 97,615 |
| no language (no highlight, no `lang-json`) | Vite 8 | 269,098 | 86,176 | 85,977 |
| lean with `standardKeymap` instead of `defaultKeymap` | Vite 8 | 292,564 | 94,251 | 94,016 |
| lean without `history()` | Vite 8 | 300,168 | 96,674 | 96,430 |
| the scratch page glue (mirroring, theme with `@media`, `contentAttributes`, `indentUnit`, `tabSize`, Ctrl/Meta-Enter) | Vite 8 | 303,227 | 97,820 | 97,579 |

Where the bytes are (esbuild metafile, minified bytes in the output): `@codemirror/view` 154,392; `@codemirror/state` 47,022; `@lezer/lr` 26,663; `@codemirror/commands` 23,240; `@lezer/common` 20,668; `@codemirror/language` 17,519; `@lezer/highlight` 7,084; the rest under 3 KB each. The 113 KB in `STACK.md` included `@codemirror/lint`, line numbers and more; the lean set is 15 KB smaller than that research estimated.

### 1c. Worker graph growth

[VERIFIED: command output]. `scratchpad/eng/worker2.js` = the repo's `engine.js` plus the four functions of "Code Examples", bundled with the same Vite 8 settings (app-mode Rolldown build, `format: es`, one chunk). Calibration: the repo's `worker.js` built the same way gives raw 197,545 / gzip-6 **63,522**, against the real Astro build's `worker-7yybqXxP.js` raw 196,823 / **63,190**.

| Worker variant | raw | gzip-6 | delta |
|----------------|-----|--------|-------|
| baseline (Phase 132 engine) | 197,545 | 63,522 | |
| + `runAssertions`, `runDiff`, `runWhoCan` (`decideSubject(s)`, `diffTraces`, `flippedAt`, `Schema.Array`) | 204,000 | 65,185 | +1,663 |
| + `runSql` (`toPredicate`, `compilePredicate`, `compileSql`, predicate-sql, its `Metric`) | 217,002 | 69,219 | +4,034 (total +5,697) |

Both Effect fingerprints are still present exactly once in the extended worker (`~effect/Layer/MemoMap` 1, `~effect/Result` 1), no sink. `@qadi/predicate-sql` resolved through its `exports` map to `lib/index.js` with no extra config (its compiled counter id and `CASE WHEN` text are in the bundle).

The extended worker was run in a real Chromium module worker: **30 of 30 answers** (six presets x three SQL dialects, an assertions request, a who-can request) are byte-identical to the same functions run in Node, and the baseline survived across messages (`Pinned`, `Diffed`, `Cleared`, `NoBaseline`) [VERIFIED: scratchpad/eng/browser-worker.mjs output].

### 1d. Projection

| Term | gzip B | Source |
|------|--------|--------|
| After Phase 132 (initial 6,731 + worker 63,190) | 69,921 | measured live this session |
| Editor chunk, lean set + page glue | 97,820 (+ about 1,000 for swap/selection/status code) | measured (page glue) + estimate |
| Worker growth | +5,697 | measured |
| `__vitePreload` helper in the page script | +800 | measured on a mini page |
| Presets JSON growth (`assertions`, `subjects` per preset) | +600 | estimate [ASSUMED] |
| Main-thread tab UI: tabs, rows, diff/who/SQL renderers, about 100 sentences of copy | +6,000 to +10,000 | estimate [ASSUMED] (A1) |
| **Projected total** | **about 181,800 to 185,800** | |
| **Headroom against 200,000** | **about 14,200 to 18,200 (7 to 9%)** | |

With the esbuild-sized editor chunk the headroom is still above 12 KB. **No D-20 cut is needed on this projection.**

### D-20 as written cannot close a gap (read before planning a fallback)

- "Drop `@codemirror/language`'s extras first": the lean set contains none (`bracketMatching`, `indentOnInput`, folding are opt-in). Adding the first two would cost **561 B**, so there is nothing to drop.
- "Lazy-load predicate-sql's dialects behind the SQL tab": the gate's `total` counts every chunk it can reach by name, a dynamic one included. A lazy chunk changes when bytes load, not the gated figure. The whole SQL pipeline costs 4,034 B gzip, mostly core's `toPredicate`/`compilePredicate`, and splitting it out saves 0 B of `total`.
- Levers that do shrink the gated figure, in order of preference: `standardKeymap` for `defaultKeymap` (-3,047 B), drop `history()` and its keymap (-624 B), then, only with an owner decision because it changes the UI-SPEC, drop JSON highlighting (`syntaxHighlighting`, `lang-json`, `@lezer/highlight`: -11,122 B). The first two stay inside "never drop a requirement". If the first plan's measurement shows a gap, name these, not D-20's two.

## Architecture Patterns

### System Architecture Diagram

```
 visitor keystroke / click / Run (Ctrl|Cmd+Enter)
          |
          v
 +----------------------- main thread -------------------------+          +--------------- module worker ---------------+
 | playground.astro (HTML shell, CSP meta, build-time Result)  |          |  worker.js: isRequest -> dispatch on `kind` |
 |   <textarea> x5 = source of truth     <form id=playground>  |          |    run -> runPlayground (existing)          |
 |        ^   mirror (input event)                             |          |    assertions -> runAssertions              |
 |        |                                                    |  {id,    |    diff -> runDiff  (baseline slot here)    |
 |  editor.js (lazy chunk, first focusin) --CodeMirror-->      |  kind,   |    who -> runWhoCan                         |
 |        |                                                    |  input}  |    sql -> runSql                            |
 |  page.js: tabs, rows, lifecycle (caps, queue, defect) ------+--------->|  each: length bound -> decode (untrusted)   |
 |  view.js (+ tab view models): outcome -> sentences ---------+<---------+  -> core (decide / decideSubject(s) /        |
 |    text nodes only (textContent, createElement)             | {type:   |     diffTraces / toPredicate+compileSql)    |
 +-------------------------------------------------------------+ outcome, |  -> plain cloneable outcome union           |
                                                                id,       +---------------------------------------------+
   dist/ gate (claims): initial / editor / worker / total  <----- counts    Node: the same engine.js feeds vitest and
   and fingerprints (Effect in worker only, CM in editor only)             [presets] (assertions, subjects, SQL per preset)
```

### Recommended project structure
```
apps/website/src/playground/
├── engine.js        # + runAssertions, runDiff, runWhoCan, runSql (+ *Promise wrappers for the gates)
├── worker.js        # dispatch on a closed request `kind`
├── page.js          # lifecycle per request; tabs wiring (keep flat, see sinks scan)
├── view.js          # + view models and sentences for the four tabs (no effect imports)
├── limits.js        # MAX_ROWS, MAX_SUBJECTS, MAX_INPUT_LENGTH: imported by engine AND page, depends on nothing
├── editor.js        # the lazy chunk: the only importer of @codemirror/* and @lezer/*
└── share.js         # unchanged
```
Keep every new `.js` flat in `src/playground/`: `test/sinks.test.ts` reads `readdirSync(PLAYGROUND).filter((name) => name.endsWith(".js"))` (flat, not recursive, `.js` only), so a nested directory or a `.ts` file would silently escape the AST sink scan.

### Pattern 1: one request kind per tab, ordered, one worker
**What:** the worker's `isRequest` today requires `input.policy/subject/resource/action` strings (worker.js lines 21-36). Replace it with a closed `kind` union (`run | assertions | diff | who | sql`), each with its own input guard, and answer the unknown kind with the existing defect reply (carrying `id` when present).
**Pin ordering:** messages are handled in arrival order and each program is synchronous, so `pin` then `diff` cannot reorder [VERIFIED: browser-worker run above].
**Pin source:** the page remembers the exact four strings of its last **decided** Result run and posts them with `{kind:"diff", mode:"pin"}`; the worker re-decides them (deterministic, sub-millisecond) and keeps the `Trace`. This avoids pinning whatever the fields say at click time and avoids adding module state to `runPlayground`.

### Pattern 2: every reply is plain data
A reply never contains `Data`/`Equal` class instances (`Allow`, `Deny`, `AuthSubject`, `Obligation` is a plain interface but its `attributes` is `Readonly<Record<string, unknown>>`). Project to strings, booleans, numbers and arrays of those; use `null` (not `undefined`) for "all fields" in `FieldsChanged`, because structured clone keeps an `undefined`-valued key but JSON, a test's `toStrictEqual` and a `Match` on key presence do not agree about it. `structuredClone` of every outcome of every preset passed in the scratch run.

### Pattern 3: a refusal names its field; a row's refusal is the row's
Whole-request refusals: `policy`, `resource`, `action` (as 132), `subjects` (`NotJson`/`TooDeep`/`Malformed`/`TooLarge`/`TooMany`) and `rows` (`TooMany`). A row's subject refusal (including `TooLarge`) is that **row's** value (`RowRefused`), per UI-SPEC "a row's subject is never a whole-request refusal". Reuse `engine.js`'s `lengthRefusal`, `decodeRefusal`, `policyRefusal`, `refused`, `failed` by exporting them; do not copy them (the scratch copy is only to measure size).

### Anti-Patterns to Avoid
- **Importing a constant from `engine.js` in page code** (e.g. `MAX_INPUT_LENGTH`): it drags `effect` into the main thread and `[effect-isolation]` fails. Constants shared by both sides live in `limits.js`.
- **One `runId` for all requests:** `page.js` keeps a single `runId`, a single `queued` slot and `show(id, outcome)` drops replies whose id is not `runId`. Run now posts two requests (Result and the selected tab's) and a tab switch posts one; key replies by `(kind, id)`, keep the queue as a list, and let `answered()`/the 3 s cap treat every reply as proof of life as it does now.
- **Putting `.cm-*` rules in the page's `<style>`:** Astro scopes component styles to elements carrying its scope class; CodeMirror's elements have none, so those rules never match. Use `EditorView.theme` (below), or `:global()`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Per-row decision with failure isolation | a `try/catch` loop over `decide` | `decideSubject(policy, subject, options)` (`SubjectSet.ts:127`) | never fails; returns `SubjectDecided`/`SubjectFailed`; provides `CurrentSubject` itself |
| Who can, with failures kept apart | filtering `decide` results | `decideSubjects` (`SubjectSet.ts:176`) | `{decisions, failures}`, input order, a failed subject is never a deny (INV-QD-006) |
| Trace diff, flip locator, path text | a tree walk | `diffTraces`, `flippedAt`, `tracePathKey` | explicit-stack walk, structural-divergence rule, one canonical path form |
| SQL compile | string building | `toPredicate` then `compileSql` | refuses rather than approximates; parameters never interpolated |
| Subject/array/depth guards | `JSON.parse` + checks | `untrustedDecoder(...)` (`decodeText`/`decode`) | the sink scan bans `JSON.parse` and `Schema.decode*` in `src/playground`; the decoder carries the depth guard |
| Editor | `contenteditable` + a tokenizer | CodeMirror 6 (D-14) | selection, IME, undo, a11y semantics |
| Esc-then-Tab | a custom key trap-release | CodeMirror's built-in tab-focus window | already in the view's keydown path |
| Style injection under CSP | hand-inserted `<style>` | CodeMirror's `style-mod` | mounts one `<style>` into `document.head` itself |

**Key insight:** every new engine function is an `Effect` pipeline over exports core already ships; the only new logic is projecting core's values to plain data. Anything that decides, compares or compiles outside core is a defect against D-02 and "the engine decides nothing".

## Engine Functions (PLAY-06..09): the exact pipelines

Written and run this session over `packages/*/lib` (built, newer than `src`: `lib/index.js` Dec 5 06:29 against `src/index.ts` Dec 5 03:52). Services, `CurrentSubject` and `EvaluationServicesNone` exactly as `engine.js` runs `decide` today. **No public export is missing**: every name used is in `packages/core/src/index.ts` and `packages/predicate-sql/src/index.ts`, so the phase needs no `packages/*` change.

### Public surface used [VERIFIED: file reads]
- `packages/core/src/index.ts:647-655`: `FilteredSubjectOutcome, SubjectOutcome, decideSubject, decideSubjects, decideSubjectsStream, filterSubjects, filterSubjectsStream` from `./SubjectSet.ts`.
- `packages/core/src/index.ts:664`: `export { diffTraces, flippedAt, tracePathKey } from "./TraceDiff.ts";`
- `packages/core/src/index.ts:493`: `export { evaluatePredicate, toPredicate } from "./Predicate.ts";`
- `packages/predicate-sql/src/index.ts:40`: `export type SqlDialect = "postgres" | "mysql" | "sqlite";`; `:313-316`: `export const compileSql = Effect.fn("qadi.predicateSql.compileSql")(function* (predicate: Predicate, options: CompileSqlOptions) {`; `:52-55`: `SqlFragment { readonly text: string; readonly params: ReadonlyArray<SqlSafeValue> }`.

### Signatures
- `decideSubject(policy, subject, options?)` -> `Effect<SubjectOutcome>` (`SubjectOutcome` = `SubjectDecided {subject, decision}` | `SubjectFailed {subject, error}`), requires `StandingEvaluationServices` (`SubjectSet.ts:127-131`, `:96-99`).
- `decideSubjects(policy, subjects: ReadonlyArray<AuthSubject>, options?)` -> `Effect<{decisions: Array<SubjectDecision>, failures: Array<SubjectEvaluationFailure>}>`, never fails, sequential, input order, requires `StandingEvaluationServices` (`SubjectSet.ts:176-200`). `SubjectEvaluationFailure { subject; error: EvaluationError }` (`:64-67`). Options are `EvaluateOptions`: `resource`, `action`, `maxDepth`, `concurrency` (not used).
- `toPredicate(policy, options?: PredicateOptions)` where `PredicateOptions = Omit<QuestionOptions, "resource">` (`Predicate.ts:256`), requires `CurrentSubject | AttributeResolver | DecisionHistory` (`Predicate.ts:246`); `EvaluationServicesNone` plus `currentSubjectLayer(subject)` covers it.
- `diffTraces(before: Trace, after: Trace): ReadonlyArray<TraceDifference>`, `flippedAt(...): VerdictChanged | undefined`, both plain functions (not Effects).

### `TraceDifference` kinds and fields [VERIFIED: packages/core/src/TraceDiff.ts:131-139 and the interfaces above it]

```ts
export type TraceDifference =
  | VerdictChanged
  | ReasonChanged
  | UndeterminedChanged
  | PolicyTagChanged
  | LabelChanged
  | ChildCountChanged
  | FieldsChanged
  | ObligationsChanged;
```
Every kind carries `path: TracePath` (`ReadonlyArray<number>`) and `policyTag`. Then: `VerdictChanged {label?, before: boolean, after: boolean, beforeReason?, afterReason?}`; `ReasonChanged {before?: string, after?: string}`; `UndeterminedChanged {before: boolean, after: boolean}`; `PolicyTagChanged {before, after: Trace["policyTag"]}`; `LabelChanged {before: string | undefined, after: string | undefined}`; `ChildCountChanged {before: number, after: number}` (the walk stops there); `FieldsChanged {before, after: ReadonlyArray<string> | undefined}` (undefined = top of the lattice, all fields); `ObligationsChanged {before, after: ReadonlyArray<Obligation>}`.
Ordering is depth-first, parents first, so the first `VerdictChanged` is the outermost flip, and `flippedAt` is exactly that element.

### Behaviours the contract must know (run, not assumed)
- **`.message` of core's errors is empty for most of them.** `PolicyNotTranslatable` (`Errors.ts:333-338`: `policyTag`, `reason`) and `PredicateNotRenderable` (`Errors.ts:381-385`: `predicateTag`, `refusal`, `reason`) are `Data.TaggedError`s whose text is the **`reason` field**; `MissingAction` and `PolicyTooDeep` carry neither. Observed: preset 1 on the SQL tab gives `error: "PolicyNotTranslatable"`, `message` (from `.message`) `""`, `reason` `"the policy restricts visible fields, and a predicate selects rows rather than columns"`, which is the exact line the UI-SPEC shows as its example. So the engine's text for a failure is `message !== "" ? message : reason ?? ""` (the `errorText` helper). A bad column gives `PredicateNotRenderable` with `reason` `column 'a"; DROP TABLE x;--' is not a safe identifier`. `MissingAction` (a policy needing an action, none given) and `PolicyTooDeep` give an empty text: the UI-SPEC already hides the mono block when the message is empty.
- **Every failure of `toPredicate` or `compileSql` is `NotCompilable`** in this design (tag plus `errorText`), including `MissingAction`/`PolicyTooDeep`/port errors; `Failed` stays the word for a decision that could not be made. The `Not compilable` sentence reads acceptably for each (the tag is in it).
- **A constant predicate:** `toPredicate` returns `{_tag:"True"}` or `{_tag:"False"}` and `compileSql` renders it as the text `TRUE` or `FALSE` with no parameters (`index.ts:202`, `Constant: (n) => () => (n.value ? "TRUE" : "FALSE")`). Detect it from the predicate's own `_tag` before compiling, not from the text. Presets 4 and 6 compile to `FALSE`; preset 5 to `"authorId" = $1` / `` `authorId` = ? `` / `"authorId" = ?` with params `["u3"]`; presets 1 to 3 do not compile (1 and 2 restrict fields; 3 is `HasRelationship`, `PolicyNotTranslatable`: "a relationship is keyed by the row's id and cannot fold"). No preset is always-true, so that sentence needs a vitest case with its own policy.
- **Per-subject `MissingAction`** (policy `HasAction`, no action): `decideSubjects` returns `decided: []`, `failed: [{id, error: "MissingAction", message: ""}]`; a failed subject is never counted as denied.
- **`__proto__`:** a subject with a top-level `__proto__` key is refused `Malformed` ("Expected no excess property at [\"__proto__\"]"); under `attributes` it decodes and `Object.prototype` stays clean.

### Reply shapes (closed unions; all verified `structuredClone`-able)
```
Refused  { _tag, input: "policy"|"subject"|"resource"|"action"|"subjects"|"rows", reason: "TooLarge"|"NotJson"|"TooDeep"|"Malformed"|"TooMany", message }
Failed   { _tag, error, message }
Asserted { _tag, rows: Array<RowDecided{index, verdict, reason?} | RowRefused{index, input:"subject", reason, message} | RowFailed{index, error, message}> }
Answered { _tag, decided: Array<{id, _tag:"Decided", verdict, reason?}>, failed: Array<{id, error, message}> }   // the page orders allowed, denied, failed
Pinned { verdict } | Cleared | NoBaseline | Diffed { differences: Array<{kind, path, policyTag, ...}>, flippedAt: string | null }
Compiled { text, params: Array<string|number|boolean|null>, constant: "true"|"false"|null } | NotCompilable { error, message }
```
`RefusalReason` in `engine.js` (line 45) gains `"TooMany"`; `PlaygroundField` (line 43) gains `"subjects"` and `"rows"`; `view.js`'s `REFUSAL_SENTENCE` (a `Record<RefusalReason, string>`) then fails `astro check` until it has `TooMany`, which is the closed-union check working as intended.

## Editor (PLAY-10): CodeMirror facts

### Esc then Tab [VERIFIED: node_modules source and three browsers]
- Package: `@codemirror/view`, not `@codemirror/commands`. In `dist/index.js` (6.44.2): `handlers.keydown = (view, event) => { ... if (event.keyCode == 27 && view.inputState.tabFocusMode != 0) view.inputState.tabFocusMode = Date.now() + 2000; return false; }` (lines 5085-5088). In `keydown(event)` (line 4716): `if (event.keyCode == 9 && this.tabFocusMode > -1 && (!this.tabFocusMode || Date.now() <= this.tabFocusMode)) return true;` which returns before any keymap runs, so `indentWithTab` never sees the Tab and the browser moves focus. Line 4718: `if (this.tabFocusMode > 0 && event.keyCode != 27 && modifierCodes.indexOf(event.keyCode) < 0) this.tabFocusMode = -1;`.
- **Window: 2,000 ms** from the last Escape. **Cancelled by** any key that is neither Escape nor a modifier. Shift+Tab is the same keyCode 9, so it also leaves. Pressing Escape again restarts the 2 s. It is built into the view: no extension needed beyond a mounted `EditorView`.
- `@codemirror/commands` additionally binds `{ key: "Ctrl-m", mac: "Shift-Alt-m", run: toggleTabFocusMode }` (`commands/dist/index.js:1816`) in `defaultKeymap`: a persistent toggle, un-advertised. Docs: "Temporarily enables tab-focus mode for two seconds or until another key is pressed" (`temporarilySetTabFocusMode`), and `setTabFocusMode(to)` with a number "temporarily enables the mode until that number of milliseconds have passed or another non-Tab key is pressed" [CITED: codemirror.net/docs/ref via Context7 `/websites/codemirror_net`].
- **Run in a real page** (scratch harness, the page's own CSP, two editors in a form): Esc then Tab moves focus from editor 0 to editor 1; Esc, ArrowRight, Tab stays in editor 0 and indents; Esc, wait 2.3 s, Tab stays and indents; Esc then Shift+Tab leaves. Identical in Chromium, Firefox and WebKit. [VERIFIED: scratchpad/cm/drive.mjs]

### Ctrl/Cmd+Enter before `defaultKeymap` (D-14b) [VERIFIED: source]
- `defaultKeymap` contains `{ key: "Mod-Enter", run: insertBlankLine }` (`commands/dist/index.js:1806`).
- In `keymap.of([...])` "the ones specified early or with high priority get checked first. When a handler has returned `true` for a given key, no further handlers are called" (view `index.js` ~9287); `runHandlers` also de-duplicates by command (`ran` set). Listing the submit bindings **first in the same array** is enough; `Prec.highest(keymap.of([...]))` is extra safety only.
- **Double-submit hazard:** a binding that returns `true` makes the view call `preventDefault()`, but the event still bubbles. `page.js:451-456` already has `form.addEventListener("keydown", ...)` that `preventDefault()`s and `form.requestSubmit()`s on Ctrl/Meta+Enter. If the editor sits inside the form and its binding also calls `requestSubmit()`, the policy runs twice. Set `stopPropagation: true` on the binding (`KeyBinding.stopPropagation`, honoured at view `index.js:9442`). Measured in the harness with the page's own handler present: exactly **1 submit** for Control+Enter and **1** for Meta+Enter, and no blank line inserted. The Who can field is outside `#playground` (UI-SPEC), so there the binding is the only path: it must call `form.requestSubmit()` itself.
- Bind `Ctrl-Enter` and `Meta-Enter` explicitly (as `page.js` checks `ctrlKey || metaKey`); on macOS `Mod` is Meta, so a `Mod-Enter`-only binding would miss Ctrl+Enter there.

### Theming to the site tokens [VERIFIED: computed styles in Chromium at 1,200 and 320 px]
- `EditorView.theme(spec, { dark: true })` wins over CodeMirror's base theme: the computed caret was `rgb(63, 208, 201)` (the `var(--teal-bright)` stand-in), the focus outline `2px solid rgb(212, 168, 67)` replacing CodeMirror's dotted one, background and colour from the vars. Without `{ dark: true }` the base `&dark`/`&light` caret rules can win; pass it (the site is dark).
- `HighlightStyle.define([{ tag: tags.propertyName, color: "var(--code-function)" }, { tag: tags.string, color: "var(--gold)" }, { tag: [tags.number, tags.bool, tags.null], color: "var(--teal-bright)" }, { tag: [tags.punctuation, tags.brace, tags.squareBracket], color: "var(--parchment-code)" }])` plus `syntaxHighlighting(style)`: measured property names `rgb(76, 195, 221)` and strings `rgb(212, 168, 67)`. `tags` come from `@lezer/highlight` (hence D-21a). Later specs win on equal tags.
- `@media` works inside a theme (style-mod): `"@media (max-width: 40rem)": { ".cm-content": { fontSize: "16px" } }` gave 16 px at 320 px and 13 px at 1,200 px.
- **Height pitfall (measured):** with the height on `&` as `calc(8 * 1.5em + 24px + 2px)` and the font size only on `.cm-content`, the `em` resolves against `.cm-editor`'s own font size (16 px) and the box measured **218 px**; the textarea it replaces is 8 x 19.5 + 26 = **182 px**. Put `fontSize: "13px"` (and the 16 px `@media` override) on `"&"`, so one `em` is the content line. Add a layout e2e that compares the textarea's and the editor's bounding box heights (UI-SPEC exception 11).
- No `drawSelection`: native selection and caret remain, so no CodeMirror blink animation exists; style the selection with `"& ::selection": { backgroundColor: ... }` (the base theme only hides native selection under `drawSelection`, `view/dist/index.js:9829`).
- `EditorState.tabSize.of(2)` and `indentUnit.of("  ")` (the latter is in `@codemirror/language`).

### How styles are injected, and the CSP [VERIFIED: source plus a negative control]
- `style-mod` `StyleSet`: `if (!root.head && root.adoptedStyleSheets && win.CSSStyleSheet)` uses a constructed stylesheet, otherwise `this.styleTag = doc.createElement("style")` with `if (nonce) this.styleTag.setAttribute("nonce", nonce)` and inserts it first in `document.head` (`style-mod.js:116-127`, `:154-158`). A document root has `.head`, so the page gets a **`<style>` element** (measured: two `<style>` tags, 6,131 chars from CodeMirror, `adoptedStyleSheets` 0). `EditorView.cspNonce` (`view/dist/index.js:9177`) feeds the nonce; the page has no nonce mechanism.
- The page's directive stays `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com` (`playground.astro:30`) and `script-src 'self'` (`:28`). With the editor mounted under that exact directive set: **0 `securitypolicyviolation` events** in all three browsers. As a negative control, removing `'unsafe-inline'` from `style-src` produced `style-src-elem inline` violations. So D-17 holds, and holds only because of `'unsafe-inline'` (AR-132-02): any later tightening breaks the editor.
- CodeMirror also writes `style="tab-size: 2;"` on the content element, through `dom.style.cssText` (CSSOM, not a blockable attribute parse); the `data:` image in its base theme is covered by `img-src 'self' data:`.
- The editor chunk is a same-origin module loaded with `import()`: allowed by `script-src 'self'`.

### Accessibility hooks [VERIFIED: `view/dist/index.js:8458-8473` and the harness]
- `.cm-content` is rendered with `contenteditable`, `role="textbox"`, `aria-multiline="true"`, `spellcheck="false"`, `autocorrect="off"`, `autocapitalize="off"`, `writingsuggestions="false"`, `translate="no"`; `.cm-scroller` has `tabIndex = -1`, so one tab stop per editor. CodeMirror also keeps an `aria-live="polite"` announcer element.
- `EditorView.contentAttributes.of({ "aria-labelledby": "policy-label", "aria-describedby": "policy-hint policy-keys policy-error" })` landed on the content element (measured `labelledby: "a-label"`, `describedby: "a-hint"`). `updateAttrs` (`index.js:79-100`) only removes attributes **it** set, so `aria-invalid`/`aria-describedby` toggled later by `page.js`'s `markRefused`/`resetFields` can be written straight to `view.contentDOM` and survive; no `Compartment` is needed for them. `markRefused` and `resetFields` currently address `fieldById(name)` (the textarea): extend them to also write the mounted editor's content element.
- A click on the `<label for=…>` focuses nothing once the textarea is `hidden`: add a label click handler that focuses the editor.

### Mirroring, swapping, tearing down
- Mirror: `EditorView.updateListener.of((u) => { if (!u.docChanged) return; textarea.value = u.state.doc.toString(); textarea.dispatchEvent(new Event("input", { bubbles: true })); })`; measured: the textarea value equals the typed text and the page's bubbling `input` handlers fire. Both sides use `"\n"`, UTF-16 offsets, so `selectionStart/End` map 1:1.
- Push in (preset fill, link open, Add row): `view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value } })`; this re-enters the update listener, so guard with an equality check (`if (textarea.value === next) return`) or an annotation to avoid a redundant `input` event.
- Swap-in: create the view with `doc: textarea.value`, `selection: { anchor: textarea.selectionStart, head: textarea.selectionEnd }`, `parent` after the textarea, set `textarea.hidden = true` (the page's `[hidden] { display: none !important }`, `playground.astro:110`, wins over the `textarea { display: block }` rule), then `view.focus()` if the textarea was focused. Tear-down for the toggle: read the doc into the textarea, restore its selection, `view.destroy()` (removes `view.dom`), `textarea.hidden = false`. The injected `<style>` stays mounted and is harmless.
- `[hidden]` is a scoped selector; it applies to elements Astro rendered (the textareas, panels), not to editor nodes: never rely on `hidden` for CodeMirror's own elements.

### Driving the editor in Playwright [VERIFIED: chromium, firefox, webkit]
- `await page.locator(".cm-content").nth(i).fill(text)` works (contenteditable); so do `click()` then `keyboard.press("ControlOrMeta+a")` then `keyboard.insertText(text)` and `keyboard.type(text)`. Read the value from the mirrored **textarea** with `locator("#policy").inputValue()` (works while it is hidden), not from the editor DOM.
- **Consequence for the existing suite:** about 25 calls like `page.locator("#policy").fill(...)` and `.press("Control+Enter")` (`layout.spec.ts:142,157`, `playground.spec.ts:97`, `share.spec.ts:120,163,285`, `states.spec.ts:33-131,608`, ...) target the textarea. Once the first focus swaps the editor in, the textarea is hidden and `fill` waits for visibility. So the fixture must set the mode explicitly: a `test.extend` option `editor: "plain" | "editor"`; in `plain` it clicks `#plain-editor` right after navigation (before any focus, so the chunk is never requested); in `editor` it waits for `.cm-editor`. A helper `setField(page, name, text)` branches on the mode. Existing focus-order tests (`states.spec.ts:405-430`, `:565-575`) change anyway because the toggle is a new tab stop between Preset and Policy.
- Wait deterministically: after the first `focusin`, `await expect(page.locator(".cm-editor")).toHaveCount(4)` (or `#editor-status`); do not sleep.

## Common Pitfalls

### Pitfall 1: D-21a's lockfile premise is wrong
**What goes wrong:** the plan says "the installed set does not grow"; in fact `grep -c "lezer\|codemirror" pnpm-lock.yaml` is 0 and the lockfile diff adds 14 packages (some flagged `too-new` at the version level).
**How to avoid:** the dependency task reads "six direct deps, 14 packages added, reviewed for install scripts (none)" and carries the `checkpoint:human-verify` for the SUS versions. Fix the D-21a wording in the plan, not by dropping `@lezer/highlight` (pnpm will not let the page import an undeclared package).

### Pitfall 2: the gate's `worker` figure silently absorbs the editor
`worker = total - initial` would report about 160 KB of "worker". Add the `editor` figure and redefine `worker` (1a); otherwise the recorded figure is mislabelled and a future reader tunes the wrong graph.

### Pitfall 3: Astro scoped CSS never reaches CodeMirror's DOM
Page `<style>` rules for `.cm-editor.cm-focused`, `.cm-content { font-size }` do not match (no scope class). Keep every `.cm-*` rule in `EditorView.theme`; if some must live in the page, use `:global(...)`. The focus ring and the 16 px rule are the two the UI-SPEC names.

### Pitfall 4: editor height differs from the textarea (measured 218 px vs 182 px)
Set the font size on `&`. Also the textarea is `resize: vertical` (`playground.astro` textarea rule) and a CodeMirror box is not; a visitor who resized a textarea sees it snap on swap. Accept, or give `.cm-editor` `resize: vertical; overflow: hidden` via the theme; state the choice.

### Pitfall 5: Ctrl/Cmd+Enter submits twice, or inserts a blank line
`stopPropagation: true` on the two bindings and list them before `defaultKeymap` (see above). The e2e counts runs (one `postMessage` per Run), not just that one happened.

### Pitfall 6: a worker restart loses the baseline, silently
`stopWorker()` (`page.js:205-213`) is called on a 3 s stop, an `error`, a defect and a 20 s timeout. It must also clear the page's "baseline exists" flag and set the "baseline lost" sentence (UI-SPEC), and `Pin`'s `aria-disabled` logic must read that flag. Test: pin, force a stop (the existing `states.spec.ts` stub of the worker URL, `:141`), assert the Diff tab says it was lost and Clear is aria-disabled.

### Pitfall 7: `Data`/`Equal` classes and `undefined` over `postMessage`
`Allow`, `Deny`, `AuthSubject` are class instances; a structured clone drops the prototype, and `Equal.equals` on the clone is reference equality. Never post them; project (Pattern 2). Use `null` for "all fields".

### Pitfall 8: `[effect-isolation]` and the editor
The editor chunk must import nothing from `effect`/`@qadi/*`, and page code must not import values from `engine.js`. The existing planted case "Effect in a chunk the playground script import()s on the main thread" covers the failure, but only if the editor is reached by the `main` walk, which needs the page chunk to name it (it does: Vite emits the file name in the `import()`).

### Pitfall 9: the AST sink scan only sees what it reads
It reads `src/playground/*.js` flat plus `playground.astro`. It flags `JSON.parse`, `Schema.decode*`, `eval`, `Function`, `innerHTML`/`outerHTML`/`insertAdjacentHTML`, `document.write`, `setAttribute("on…")`, string timers, `set:html`. New output code must use `createElement` and `textContent` (the `<kbd>` of the Esc hint included; or put it in the Astro template). `JSON.stringify` for parameter values is fine. The scan does not read `node_modules`, so CodeMirror's own code is covered only by `[worker-sinks]` (clean).

### Pitfall 10: hostile vectors through the new inputs (measured, Node, all under 1,000 ms)
| Vector | Result | Time |
|--------|--------|------|
| 20 rows x 65,000-char valid subject | 20 decisions | 9 ms |
| 20 rows x 30,000-deep nested arrays | each `RowRefused` `TooDeep` | 27 ms |
| one row of 70,000 chars | `RowRefused` `TooLarge` (a row's, not the request's) | 0.1 ms |
| 100 subjects x 600 chars | `Answered` | 5 ms |
| subjects as a 5 MB string | `Refused` `TooLarge` | 0.1 ms |
| subjects as 30,000 nested arrays | `Refused` `TooDeep` (256) | 1.2 ms |
| 9,000 `{}` entries (inside the bound) | `Refused` `TooMany` | 1.0 ms |
| 100 subjects x a 65,010-char, 2,165-leaf `AnyOf` | `Answered` | 56 ms |
| `__proto__` as a subject key / in `attributes` | `Refused` `Malformed` / decided, prototype clean | under 1 ms |
| 200-deep policy, `diff` | `Refused` `TooDeep` | 0.5 ms |
The page's 20 x 65,536-char request is about 2.6 MB of UTF-16 posted once; that is accepted, but the unit test should pin it.

### Pitfall 11: one request per Run is now two
See Anti-Patterns: replies keyed by `(kind, id)`; `queued` becomes a list; a superseded reply for a tab is dropped by its own kind's newest id, not the Result's.

### Pitfall 12: reduced motion, 320 px, no `display: contents`
CodeMirror's only animation is the `drawSelection` cursor blink, which this set omits; `scroll-behavior: auto` on `.cm-scroller` is a one-line theme rule. Nothing on this page uses `display: contents` (grep of `playground.astro`: none; that is `@qadi/react`'s marker span), so the question does not arise. At 320 px the editor is `width: 100%; min-width: 0`, and long lines scroll inside `.cm-scroller` because the set has no `lineWrapping`.

## Code Examples

### The four engine functions (verified over `packages/*/lib`; share, do not copy, the refusal helpers)
```js
// Source: scratchpad/eng/engine2.js (run this session). `refused`, `failed`, `lengthRefusal`, `decodeRefusal`,
// `policyRefusal` are engine.js's own, exported; `errorText` is new.
import {
  AuthSubjectWire, EvaluationServicesNone, ResourceWire, currentSubjectLayer, decide, decideSubject,
  decideSubjects, diffTraces, flippedAt, fromJson, makeSubject, toPredicate, tracePathKey, untrustedDecoder,
} from "@qadi/core";
import { compileSql } from "@qadi/predicate-sql";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";

const listDecoder = untrustedDecoder(Schema.Array(Schema.Unknown), { unknownKeys: "refuse" });
const errorText = (e) => (typeof e.message === "string" && e.message !== "" ? e.message : typeof e.reason === "string" ? e.reason : "");

/** One decoded policy and resource, or the first refusal. */
const decodeShared = Effect.fn("playground.decodeShared")(function* (input, fields) {
  for (const field of fields) {
    const refusal = lengthRefusal(field, input[field]);
    if (refusal !== undefined) return { refusal };
  }
  const policy = yield* Effect.result(fromJson(input.policy));
  if (Result.isFailure(policy)) return { refusal: policyRefusal(policy.failure) };
  const resource = resourceDecoder.decodeText(input.resource);
  if (Result.isFailure(resource)) return { refusal: decodeRefusal("resource", resource.failure) };
  return { policy: policy.success, resource: resource.success };
});
const options = (input, resource) => ({ resource, ...(input.action === "" ? {} : { action: input.action }) });

// PLAY-06: one decision per row; `decideSubject` never fails, so a row's failure is the row's value.
export const runAssertions = Effect.fn("playground.assertions")(function* (input) {
  if (input.rows.length > MAX_ROWS) return refused("rows", "TooMany", `Assertions hold ${input.rows.length} rows; the limit is ${MAX_ROWS}.`);
  const shared = yield* decodeShared(input, ["policy", "resource", "action"]);
  if (shared.refusal !== undefined) return shared.refusal;
  const rows = [];
  for (const [index, row] of input.rows.entries()) {
    const tooLarge = lengthRefusal("subject", row.subject);
    if (tooLarge !== undefined) { rows.push({ ...tooLarge, _tag: "RowRefused", index }); continue; }
    const wire = subjectDecoder.decodeText(row.subject);
    if (Result.isFailure(wire)) { rows.push({ ...decodeRefusal("subject", wire.failure), _tag: "RowRefused", index }); continue; }
    const outcome = yield* decideSubject(shared.policy, makeSubject(wire.success), options(input, shared.resource));
    rows.push(outcome._tag === "SubjectDecided"
      ? { _tag: "RowDecided", index, ...decidedOf(outcome.decision) }          // {verdict, reason?}
      : { _tag: "RowFailed", index, error: outcome.error._tag, message: errorText(outcome.error) });
  }
  return { _tag: "Asserted", rows };
}, Effect.provide(EvaluationServicesNone));

// PLAY-08: list text -> array of unknown (bounded, depth-guarded) -> count check -> per-element subject decode.
export const runWhoCan = Effect.fn("playground.whoCan")(function* (input) {
  const refusal = lengthRefusal("subjects", input.subjects);
  if (refusal !== undefined) return refusal;
  const shared = yield* decodeShared(input, ["policy", "resource", "action"]);
  if (shared.refusal !== undefined) return shared.refusal;
  const list = listDecoder.decodeText(input.subjects);
  if (Result.isFailure(list)) return decodeRefusal("subjects", list.failure);
  if (list.success.length > MAX_SUBJECTS) return refused("subjects", "TooMany", `Subjects hold ${list.success.length} entries; the limit is ${MAX_SUBJECTS}.`);
  const subjects = [];
  for (const [index, element] of list.success.entries()) {
    const wire = subjectDecoder.decode(element);
    if (Result.isFailure(wire)) {
      const r = decodeRefusal("subjects", wire.failure);            // use r.message: a TooDeep refusal has no `.message` of its own
      return { ...r, message: `Subject ${index + 1}: ${r.message}` };
    }
    subjects.push(makeSubject(wire.success));
  }
  const answered = yield* decideSubjects(shared.policy, subjects, options(input, shared.resource));
  return {
    _tag: "Answered",
    decided: answered.decisions.map((d) => ({ id: d.subject.id, ...decidedOf(d.decision) })),
    failed: answered.failures.map((f) => ({ id: f.subject.id, error: f.error._tag, message: errorText(f.error) })),
  };
}, Effect.provide(EvaluationServicesNone));

// PLAY-07: the baseline is worker module state; only plain rows leave. `mode`: "pin" | "diff" | "clear".
let baseline;
export const runDiff = Effect.fn("playground.diff")(function* (input) {
  if (input.mode === "clear") { baseline = undefined; return { _tag: "Cleared" }; }
  const tooLarge = lengthRefusal("subject", input.subject);
  if (tooLarge !== undefined) return tooLarge;
  const shared = yield* decodeShared(input, ["policy", "resource", "action"]);
  if (shared.refusal !== undefined) return shared.refusal;
  const wire = subjectDecoder.decodeText(input.subject);
  if (Result.isFailure(wire)) return decodeRefusal("subject", wire.failure);
  const decision = yield* Effect.result(
    decide(shared.policy, options(input, shared.resource)).pipe(
      Effect.provide(Layer.merge(EvaluationServicesNone, currentSubjectLayer(makeSubject(wire.success)))),
    ),
  );
  if (Result.isFailure(decision)) return failed(decision.failure._tag, errorText(decision.failure));
  if (input.mode === "pin") { baseline = { trace: decision.success.trace, verdict: decision.success._tag }; return { _tag: "Pinned", verdict: baseline.verdict }; }
  if (baseline === undefined) return { _tag: "NoBaseline" };
  const flipped = flippedAt(baseline.trace, decision.success.trace);
  return {
    _tag: "Diffed",
    differences: diffTraces(baseline.trace, decision.success.trace).map(differenceOf),   // Match.tag over the 8 kinds, Match.exhaustive
    flippedAt: flipped === undefined ? null : tracePathKey(flipped.path),
  };
}, Effect.provide(EvaluationServicesNone));

// PLAY-09: `toPredicate` needs CurrentSubject; `compileSql` is the dialect. Resource is not read.
export const runSql = Effect.fn("playground.sql")(function* (input) {
  /* length bound on policy, subject, action; fromJson; subject decode, as above */
  const compiled = yield* Effect.result(
    Effect.gen(function* () {
      const predicate = yield* toPredicate(policy.success, input.action === "" ? {} : { action: input.action });
      const fragment = yield* compileSql(predicate, { dialect: input.dialect });
      return { predicate, fragment };
    }).pipe(Effect.provide(Layer.merge(EvaluationServicesNone, currentSubjectLayer(makeSubject(wire.success))))),
  );
  if (Result.isFailure(compiled)) return { _tag: "NotCompilable", error: compiled.failure._tag, message: errorText(compiled.failure) };
  const { predicate, fragment } = compiled.success;
  return { _tag: "Compiled", text: fragment.text, params: [...fragment.params],
           constant: predicate._tag === "True" ? "true" : predicate._tag === "False" ? "false" : null };
});
```
`differenceOf` projects each kind to `{ kind, path: tracePathKey(d.path), policyTag, ...kind fields }`, mapping `Obligation` to `{ id, advisory }` and `FieldsChanged`'s `undefined` to `null`. Observed outputs: `{"kind":"VerdictChanged","path":"$","policyTag":"AllOf","before":true,"after":false,"afterReason":"subject lacks role 'editor'"}`, then `FieldsChanged` and `ChildCountChanged` rows, `flippedAt: "$"`; an identical re-run gives `differences: []`; `$.1` appears for a changed child.
Add `runAssertionsPromise`, `runWhoCanPromise`, `runDiffPromise`, `runSqlPromise` beside `runPlaygroundPromise` (`engine.js:246`: "run to its outcome by this module's own `effect`") so the claims gate never runs the Effect with a copy it resolved itself. Note `runDiff` mutates module state: the gate and tests that call it must `clear` first.

### The editor module (the lazy chunk)
```js
// Source: scratchpad/cm/page-entry.js (run in Chromium, Firefox, WebKit under the page's CSP: 0 violations).
import { EditorState } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { HighlightStyle, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { json } from "@codemirror/lang-json";
import { tags } from "@lezer/highlight";

const style = HighlightStyle.define([
  { tag: tags.propertyName, color: "var(--code-function)" },
  { tag: tags.string, color: "var(--gold)" },
  { tag: [tags.number, tags.bool, tags.null], color: "var(--teal-bright)" },
  { tag: [tags.punctuation, tags.brace, tags.squareBracket], color: "var(--parchment-code)" },
]);
const run = (form) => () => { form.requestSubmit(); return true; };
// extensions: history(), indentUnit.of("  "), EditorState.tabSize.of(2), syntaxHighlighting(style), json(),
//   keymap.of([{ key: "Ctrl-Enter", run: run(form), stopPropagation: true },
//              { key: "Meta-Enter", run: run(form), stopPropagation: true },
//              indentWithTab, ...defaultKeymap, ...historyKeymap]),
//   EditorView.contentAttributes.of({ "aria-labelledby": `${id}-label`, "aria-describedby": `${id}-hint ${id}-keys` }),
//   EditorView.updateListener.of(mirrorInto(textarea)),
//   EditorView.theme({ "&": { fontSize: "13px", height: "calc(8 * 1.5em + 24px + 2px)", backgroundColor: "var(--ink-void)", color: "var(--parchment-code)" },
//                      "&.cm-focused": { outline: "2px solid var(--gold)", outlineOffset: "2px" },
//                      ".cm-content": { fontFamily: "var(--font-mono)", caretColor: "var(--teal-bright)" },
//                      "& ::selection": { backgroundColor: "<teal at 0.3>" }, ".cm-scroller": { overflow: "auto", scrollBehavior: "auto" },
//                      "@media (max-width: 40rem)": { "&": { fontSize: "16px" } } }, { dark: true })
```
The page loads it with `import("./editor.js")` inside the first-`focusin` handler (`{ once: true }`); on rejection set `#editor-status` to the Not loaded state and retry once on the next focus (UI-SPEC).

### Claims-gate extensions
- `PRESET_KEYS` (`website-presets.mjs:18`) gains `assertions` and `subjects`; `checkPresets` today takes `outcomes` per preset, so pass a richer per-preset record (`decision`, `rows`, `who`, `sql` per dialect). Planted cases: a row whose stored expectation disagrees; a row refused; a subjects array past 100; no preset compiles; every preset compiles (D-07a needs both). Facts for the real set: presets 5 compiles (`"authorId" = $1`), presets 1 to 3 do not, 4 and 6 compile to `FALSE`.
- `checkPresetText({ run })` takes one function today; extend it to take the four `*Promise` wrappers (and `engine.js` is imported by `check-website-claims.mjs:148` under Node 22.12, so use no API newer than it).
- A subject set that makes at least one `Differs` row is only needed for presets "whose point is a surprise" (D-07): `unwired-resolver-denies` (a relationship that denies although the subject holds the role) is the natural one.

## Runtime State Inventory

Not applicable: this is an additive phase, not a rename, refactor or migration. (Stored data: none, no storage is used, D-16. Live service config: none. OS-registered state: none. Secrets/env vars: none. Build artifacts: `apps/website/dist/` is rebuilt; `packages/predicate-sql/lib/` must exist before the website builds, see the script change above.)

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| One hand-built estimate "lean CodeMirror about 113 KB" | measured 97.3 KB for the actual set (D-14/D-21a) | this research | headroom is real, about 14 to 18 KB |
| `worker = total - initial` | `editor`, `worker`, `initial` as three sums | this phase | honest figures |
| Assertions via repeated `decide` | `decideSubject` (never fails) | core, already shipped | no error plumbing in the engine |

**Deprecated/outdated:** `@codemirror/lint` as a dependency of this phase (STACK.md); D-21a's "already in the lockfile".

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The main-thread tab UI (tabs, rows, diff/who/SQL renderers, about 100 sentences, preload helper) adds 6 to 10 KB gzip to the page script | Budget 1d | If it is 20 KB the route still totals about 195 KB; above that the `standardKeymap` lever (-3.0 KB) is the first cut. The first plan measures it before the UI is written. |
| A2 | Presets JSON grows by about 600 B gzip with `assertions` and `subjects` | Budget 1d | Negligible against the headroom. |
| A3 | Treating every `toPredicate`/`compileSql` failure as `NotCompilable` (including `MissingAction`, `PolicyTooDeep`) is the wanted reading of D-13 | Engine functions | If the owner wants `Failed` for non-refusals, a second tag is a small change; the UI sentence "cannot be compiled to SQL: {tag}" is accurate either way. |
| A4 | Re-deciding the pinned run's four strings in the worker (instead of keeping `runPlayground`'s `Trace`) is acceptable | Pattern 1 | None observable: decisions are deterministic and sub-millisecond; the alternative adds module state to `runPlayground`. |
| A5 | A 2.6 MB worst-case request (20 x 65,536 UTF-16 units) is acceptable to post | Pitfall 10 | If not, add a total-size bound across rows (a `TooLarge` on `rows`); a plan decision. |
| A6 | The two `too-new` versions (`@codemirror/view` 6.44.2, `@codemirror/commands` 6.11.2) are fine to pin | Package audit | The audit flags age only (0 advisories); a human confirms at the checkpoint, and sizes would need a re-measure if older versions are chosen. |

## Open Questions

1. **Does the owner accept `standardKeymap` if the first measurement is tight?**
   - What we know: it saves 3,047 B and drops nothing the UI-SPEC advertises; `defaultKeymap` is in the UI-SPEC text.
   - What's unclear: whether "Everything else stays with the minimal set (`historyKeymap`, `defaultKeymap`, `indentWithTab`)" is binding.
   - Recommendation: keep `defaultKeymap` unless the plan-1 measurement leaves under 8 KB of headroom; then decide autonomously per the memory rule (record it).
2. **Should an over-long total across rows be refused?** (A5) Recommendation: leave per-row bounds only, as D-05 states.
3. **Where does "Always true" get its test?** No preset is constant-true. Recommendation: one vitest case with a hand-written always-true policy, and let the e2e cover the sentence by typing it.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | scripts, vitest, builds | yes | v26.13.0 here; CI floor 22.12.0 | write no API newer than Node 22.12 in code the claims gate imports |
| pnpm | install, scripts | yes | 10.17.1 | none needed |
| Vite (Rolldown) | measurement, `astro build` | yes | 8.1.5 | esbuild 0.28.2 gives sizes about 2.8% larger |
| Astro | build | yes | 7.3.5 | none |
| Playwright + Chromium | e2e | yes (`ms-playwright` holds chromium, firefox, webkit) | @playwright/test 1.65.0 | the suite is Chromium-only (`playwright.config.ts`); the three-browser check in this research was scratch |
| `packages/core/lib`, `packages/predicate-sql/lib` | engine in Node, `astro check`, build | yes, built (newer than `src`) | 0.12.0 | `pnpm --filter @qadi/predicate-sql build` |
| `apps/website/node_modules/@qadi/predicate-sql` | the website resolving the package | **no** (only `@qadi/core` is linked) | n/a | `pnpm install` after adding the `workspace:*` dependency; no network needed beyond the six CodeMirror packages |
| happy-dom / jsdom for a DOM unit test | editor unit tests | happy-dom is in the pnpm catalog; not in the website's devDependencies | n/a | test the editor in Playwright only (recommended; CodeMirror under happy-dom is brittle) |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** the `@qadi/predicate-sql` link (install step).

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest 5.1.0 (Node environment) for engine, presets, hostile, sinks; Playwright 1.65.0 (Chromium, `astro preview` of `dist/`, one worker, no retries) for the page |
| Config file | `apps/website/vitest.config.ts` (`include: ["test/**/*.test.ts"]`, `testTimeout: 10_000`); `apps/website/playwright.config.ts` |
| Quick run command | `pnpm --filter @qadi/website test` (vitest) |
| Full suite command | `pnpm --filter @qadi/website check` (`typecheck`, `test`, `build`, `e2e`), then `node scripts/check-website-claims.mjs` for the gates; never the root `pnpm check` from research |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| PLAY-06 | `runAssertions` equals a per-row `decide` through the reference; row-level refusal and failure; `TooMany` at 21 | unit | `pnpm --filter @qadi/website test -- engine` (new `test/assertions.test.ts`) | no, Wave 0 |
| PLAY-06 | page marks Matches / Differs / Refused / Failed, count line, Add/Remove row, 20-row cap sentence | e2e | `playwright test assertions` (new `e2e/assertions.spec.ts`) | no, Wave 0 |
| PLAY-06 | presets carry `assertions`; stored expectation vs engine, planted cases | claims gate | `node scripts/check-website-claims.mjs` (`[presets]`), `PRESETS_SELF_CHECK` | extend `website-presets.mjs` |
| PLAY-07 | `runDiff` pin/diff/clear equals core's `diffTraces`/`flippedAt` on the same traces, every kind, empty diff, `NoBaseline`, a refused/failed run not pinned | unit | `test/diff.test.ts` | no, Wave 0 |
| PLAY-07 | Diff tab rows equal Node's `diffTraces` row for row; baseline lost after a worker stop | e2e | `e2e/diff.spec.ts` (reuse the worker-URL stub, `states.spec.ts:141`) | no, Wave 0 |
| PLAY-08 | `runWhoCan` equals `decideSubjects`; failures kept; `TooMany` at 101; element refusal names its index | unit | `test/who.test.ts` | no, Wave 0 |
| PLAY-08 | allowed, denied, failed order; count line in `#who-status`; per-preset browser = Node | e2e | `e2e/who.spec.ts` | no, Wave 0 |
| PLAY-09 | `runSql` equals `toPredicate` + `compileSql` per dialect; `NotCompilable` tag + `reason`; constant true and false flags; params never in text | unit | `test/sql.test.ts` | no, Wave 0 |
| PLAY-09 | SQL tab text and parameters per preset and dialect equal Node's; Not compilable state | e2e | `e2e/sql.spec.ts` | no, Wave 0 |
| PLAY-09 | at least one preset compiles and one does not (D-07a) | claims gate | `[presets]` planted cases | extend |
| PLAY-10 | editor chunk is lazy: no request for it before the first `focusin`; plain toggle never requests it; failure falls back | e2e | `e2e/editor.spec.ts` (route-abort the chunk like `states.spec.ts`) | no, Wave 0 |
| PLAY-10 | Esc then Tab and Shift+Tab leave each of the four editors; Ctrl and Meta+Enter run once from inside each; Tab indents | e2e | `e2e/editor.spec.ts` | no, Wave 0 |
| PLAY-10 | zero CSP violations with the editor loaded; editor and textarea boxes the same height | e2e | extend `e2e/csp.spec.ts`, `e2e/layout.spec.ts` | extend |
| PLAY-10 | total of 200,000 B with editor counted; editor not in initial/worker/other pages; sinks clean | claims gate | `[playground-budget]`, `[effect-isolation]`, `[worker-sinks]`, `BUNDLE_SELF_CHECK` | extend `website-bundle.mjs` |
| PLAY-02/D-04 | no new sink in any new `src/playground/*.js` | unit | `test/sinks.test.ts` (automatic for flat `.js`; add planted samples only for a new rule) | exists |
| D-23 | hostile vectors for rows, subjects, baseline, under 1,000 ms; through the UI at 320 px | unit + e2e | extend `test/hostile.test.ts`, `e2e/hostile.spec.ts` | exists, extend |
| D-22 | per-tab browser answer per preset equals Node's | e2e | `e2e/workbench-equality.spec.ts` | no, Wave 0 |
| D-03/D-01 | tab strip roles, manual activation, Home/End, single tab stop, a tab computes only when shown | e2e | `e2e/tabs.spec.ts` | no, Wave 0 |

### Sampling Rate
- **Per task commit:** `pnpm --filter @qadi/website test` (seconds) plus, for gate changes, `node scripts/check-website-claims.mjs` (self-checks run first).
- **Per wave merge:** `pnpm --filter @qadi/website check`.
- **Phase gate (D-25):** `pnpm check:pr` exit 0, and the separate mutation run, before PLAY-06 to PLAY-10 are marked complete; never from a research or a task agent mid-wave.

### Wave 0 Gaps
- [ ] `test/assertions.test.ts`, `diff.test.ts`, `who.test.ts`, `sql.test.ts`: reuse `test/reference.ts`'s approach (a second, independent read of core) for each new function.
- [ ] `e2e/fixtures.ts`: an `editor: "plain" | "editor"` option and `setField`/`getField` helpers, so every existing spec runs in both modes (D-16).
- [ ] New e2e specs: `tabs`, `assertions`, `diff`, `who`, `sql`, `editor`, `workbench-equality`.
- [ ] `scripts/lib/website-bundle.mjs`: `editor` figure, `EDITOR_FINGERPRINTS`, the planted cases listed in 1a; `scripts/lib/website-presets.mjs`: the two new keys and the planted cases.
- [ ] Framework install: none for vitest/Playwright; the six CodeMirror packages and the `@qadi/predicate-sql` link come from the dependency task.

## Security Domain

Applicable ASVS categories (`security_enforcement` is enabled; ASVS level 1):

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | none |
| V3 Session Management | no | none (no storage, D-16) |
| V4 Access Control | no (the playground is a public, client-side demo; its decisions are display only) | none |
| V5 Input Validation | **yes** | the 65,536-unit bound before any decode, then `untrustedDecoder` (depth guard 256, `onExcessProperty: error`), a row/subject count bound, closed outcome unions |
| V6 Cryptography | no | none |
| V12 Files / V14 Config | partly | CSP unchanged; exact-pinned dependencies with a lockfile review |

### Known Threat Patterns
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Hostile JSON (deep nesting, huge text, `__proto__`) in the new inputs | DoS / Tampering | the existing bound and decoder; measured above |
| Visitor text rendered as HTML (subject ids, parameter values, reasons, paths) | Tampering (XSS) | `textContent`/`createElement` only; the AST sink scan; a hostile-id e2e (`<img src=x onerror>` as a subject id renders as text) |
| SQL text shown to the visitor taken for executable | Spoofing | parameters shown apart and never interpolated; `compileSql` binds by position; the tab says "Put this after WHERE" |
| Injected `<style>`/script by the editor | Elevation | CSP `script-src 'self'`; CodeMirror's style needs only `'unsafe-inline'` for style (proved); a lazy same-origin module |
| Supply chain: 14 new packages | Tampering | exact pins, lockfile diff, no install scripts (measured), `npm audit` 0, SUS versions behind a human checkpoint |
| Worker CSP gap (a `<meta>` CSP does not cover a same-origin worker) | Elevation | `[worker-sinks]` over every reachable chunk, now including the editor |

## Sources

### Primary (HIGH confidence)
- Repository, read this session: `scripts/lib/website-bundle.mjs`, `scripts/lib/website-presets.mjs`, `scripts/check-website-claims.mjs`, `apps/website/src/playground/{engine,worker,page,view}.js`, `apps/website/src/pages/playground.astro`, `apps/website/astro.config.mjs`, `apps/website/package.json`, `apps/website/test/*`, `apps/website/e2e/*`, `packages/core/src/{TraceDiff,SubjectSet,Predicate,Errors,UntrustedDecode}.ts`, `packages/core/src/index.ts`, `packages/predicate-sql/src/index.ts` and `package.json`, `pnpm-workspace.yaml`, `133-CONTEXT.md`, `133-UI-SPEC.md`, `132-09-SUMMARY.md`.
- Installed package source (`@codemirror/view` 6.44.2, `@codemirror/commands` 6.11.2, `style-mod` 4.1.5) in `scratchpad/cm/node_modules`.
- Context7 `/websites/codemirror_net`: `setTabFocusMode`, `temporarilySetTabFocusMode`, `toggleTabFocusMode`, `HighlightStyle.define`, `Prec`, `keymap` precedence.
- Command output: `npm view` versions and times, `gsd-tools package-legitimacy check`, `npm audit`, esbuild and Vite 8 bundle sizes, Playwright runs in Chromium, Firefox and WebKit (`scratchpad/cm/drive.mjs`, `style.mjs`, `strict.mjs`, `scratchpad/eng/browser-worker.mjs`).

### Secondary (MEDIUM confidence)
- `.planning/research/STACK.md` and `PITFALLS.md` (2026-12-05): superseded where this document measured.

### Tertiary (LOW confidence)
- The UI-size estimate (A1), the presets-JSON growth (A2).

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH, versions confirmed against the registry and sizes measured with the repo's bundler.
- Architecture: HIGH, the four pipelines ran in Node and in a real Chromium worker with identical output.
- Pitfalls: HIGH for the measured ones (height, CSP, double submit, gate mislabel), MEDIUM for the UI-size projection.

**Research date:** 2026-12-06
**Valid until:** 2026-12-20 for the CodeMirror versions and the `too-new` flags (fast-moving: three CodeMirror packages released in the last 10 days); the rest is stable until `engine.js` or the gate files change.
