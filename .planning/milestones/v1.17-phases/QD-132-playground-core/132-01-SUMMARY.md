---
phase: QD-132-playground-core
plan: 01
subsystem: website-playground
tags: [astro, vite, module-worker, effect, qadi-core, csp, bundle-budget]

requires:
  - phase: QD-131
    provides: the website build gate (pnpm website) and the facts module the later plans read
provides:
  - "apps/website depends on the built @qadi/core (lib/) and effect; core builds before dev, build and typecheck"
  - "engine.js: runPlayground(four strings) -> plain Decided/Refused/Failed outcome, the only module importing @qadi/core"
  - "a /playground/ page whose page script spawns a module worker that evaluates the default scenario"
  - "scripts/lib/website-bundle.mjs: the reader that measures the route's initial, total and worker gzip bytes, plus EFFECT_FINGERPRINT"
  - "measured criteria C1, C3, C4, C5, C6, C8 of the spike (this file)"
affects: [QD-132 plans 02 to 10, QD-133]

actuals:
  tokens: 7700
  tasks: 2
  commits: 2
plan_head_before: b6242085a4a73a1c1dca42b9da77fcee6431057e
plan_head_after: 16f0c16871e5d58e759d85b5340c4a19ee22888b

tech-stack:
  added: ["@qadi/core (workspace:*)", "effect (catalog:, 4.2.0)", "vitest (catalog:, dev)", "@playwright/test 1.65.0 (dev)"]
  patterns:
    - "plain-JS engine with // @ts-check, type-checked by astro check"
    - "worker graph owns Effect and @qadi/core; the page script imports neither"
    - "Match.tag chain + Match.exhaustive in JS files (see Deviations)"

key-files:
  created:
    - apps/website/src/playground/engine.js
    - apps/website/src/playground/worker.js
    - apps/website/src/playground/page.js
    - apps/website/src/pages/playground.astro
    - scripts/lib/website-bundle.mjs
  modified:
    - apps/website/package.json
    - apps/website/astro.config.mjs
    - pnpm-lock.yaml

key-decisions:
  - "pnpm 10.17.1 runs pre-scripts here, so predev/prebuild/pretypecheck run core's tsc -b and no explicit chaining is needed"
  - "EFFECT_FINGERPRINT is ~effect/Layer/MemoMap: defined once in effect/dist/Layer.js, once in the worker chunk, in no other chunk or page"
  - "the engine uses Match.tag chains with Match.exhaustive, because Match.tagsExhaustive({...}) cannot read an object literal in a JavaScript file"

patterns-established:
  - "bundle figures come from scripts/lib/website-bundle.mjs only; the claims gate (plan 09) reuses it"

requirements-completed: [PLAY-01, PLAY-02, PLAY-05]

duration: 7min
completed: 2026-12-05
status: complete

coverage:
  - id: D1
    description: "/playground/ builds with its CSP meta and a module worker that evaluates the default scenario through the real built @qadi/core"
    requirement: PLAY-01
    verification:
      - kind: integration
        ref: "pnpm website, then grep -c 'http-equiv=\"Content-Security-Policy\"' apps/website/dist/playground/index.html (1)"
        status: pass
    human_judgment: false
  - id: D2
    description: "runPlayground returns core's Allow for the editor and Deny with a reason for the anonymous subject, with core's own trace and explanation text"
    requirement: PLAY-01
    verification:
      - kind: integration
        ref: "node --input-type=module -e (Task 1 second verify command): Decided Allow / Decided Deny subject lacks role 'editor'"
        status: pass
    human_judgment: false
  - id: D3
    description: "Hostile input is refused through the guarded decode, each vector within 1,000 ms"
    requirement: PLAY-02
    verification:
      - kind: integration
        ref: "node /private/tmp/claude-502/s/093317744701/scratchpad/c5.mjs (max 9.6 ms)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The playground route's JS is 65,170 B gzip in total (200,000 B budget), measured by the reader the claims gate will use"
    requirement: PLAY-05
    verification:
      - kind: integration
        ref: "node --input-type=module -e (Task 2 first verify command) over scripts/lib/website-bundle.mjs"
        status: pass
    human_judgment: false
  - id: D5
    description: "The page under the CSP in a real browser and the cold-decision time are browser criteria, measured in plan 02"
    requirement: PLAY-01
    verification: []
    human_judgment: true
    rationale: "C2 and C7 need Chromium under Playwright; this plan measures only what Node can"
---

# Phase 132 Plan 01: Playground skeleton and Node-side spike Summary

**A /playground/ page whose module worker runs the real built @qadi/core on the default scenario, with a gzip-budget reader that measures the route at 65,170 B of 200,000 B.**

## Performance

- **Duration:** 7 min (405 s)
- **Started:** 2026-12-05T18:31:31Z
- **Completed:** 2026-12-05T18:38:17Z (code commits; metadata commit follows)
- **Tasks:** 2 (Task 1 is a tracer)
- **Files modified:** 8 (5 created, 3 modified)

## Spike criteria (D-02), measured 2026-12-05, `effect` 4.2.0

Resolved `effect` version: `4.2.0` (`node -p 'require("effect/package.json").version'` from `apps/website`; `pnpm why effect` names that one version). Node `v26.13.0`, pnpm `10.17.1`, Astro `7.3.5`, Vite `8.1.5`. Exact commands are under "Commands" below, keyed by the number in the first column.

| ID | Criterion | Measured value | Command | Verdict |
|----|-----------|----------------|---------|---------|
| C1 | Route total JS at most 200,000 B gzip (D-27); engine-and-worker share recorded | initial 2,055 B, total 65,170 B, worker 63,115 B; headroom for Phase 133 = 200,000 - 65,170 = 134,830 B | Command C1 | pass |
| C3 | The editor and anonymous scenarios decide with a non-empty trace and explanation | Decided Allow (trace 3 lines, explanation "requires role `editor` and requires permission `doc:read`, exposing only `id`, `title`", fields id,title); Decided Deny reason "subject lacks role 'editor'" | Command C3 | pass |
| C4 | `@qadi/core` resolves to `lib/`; no `.map`, no core source path in `dist/`; one Effect copy | resolves to `file:///Users/mohammadalmechkor/Projects/Perso/qadi-website/packages/core/lib/index.js`; 0 `.map` files; 0 files in `dist/` naming `packages/core/src`; `pnpm why effect` one version 4.2.0; `~effect/Layer/MemoMap` 1 in the worker chunk and 1 in `effect/dist` (Layer.js) | Command C4 | pass |
| C5 | Hostile vectors refuse within 1,000 ms through the guarded decode | excess-key policy 2.0 ms (Refused, Malformed, "Expected no excess property at [\"extra\"]"); 50,000 nested arrays 9.6 ms (Refused, TooLarge, 100,000 chars); 50,000 nested AllOf 0.1 ms (Refused, TooLarge, 1,500,029 chars); 5 MB string 0.1 ms (Refused, TooLarge, 5,242,880 chars); core alone: fromJson on 30,000 nested arrays 1.4 ms (PolicyDecodeTooDeep), on a 60,000-char role 0.3 ms (decodes); the 60,000-char role through the engine 4.4 ms (Decided) | Command C5 | pass |
| C6 | The worker is an ES module and the page script creates it with `{type:"module"}` | worker chunk `worker-1IMriI2F.js` (196,630 B raw): 0 `importScripts`, 0 static import or export statements (one self-contained module); the page script (inline in `dist/playground/index.html`) holds `new Worker(new URL(\`/_astro/worker-1IMriI2F.js\`,...),{type:\`module\`})` | Command C6 | pass |
| C8 | `astro check` reports a planted type error in the `// @ts-check` engine | RED exit 1: `src/playground/engine.js:81:29 - error ts(2322): Type 'string' is not assignable to type 'number'.` (and ts(6133) unused); GREEN after removal exit 0, "0 errors"; caught by `astro check` itself, no config change | Command C8 | pass |

C2 (cold first decision time) and C7 (page under the CSP with no violation) need a browser and are measured in plan 02; plan 03 records the verdict on all eight.

### Commands

- **C1:** `node --input-type=module -e 'import { readBuiltPages } from "./scripts/lib/website-runtime.mjs"; import { bundleFigures, readChunks, PLAYGROUND_BUDGET, EFFECT_FINGERPRINT } from "./scripts/lib/website-bundle.mjs"; const dist = "apps/website/dist"; const b = readBuiltPages(dist); const f = bundleFigures({ pages: b.pages, chunks: readChunks(dist, b.files) }); console.log(...)' < /dev/null`, printed `initial 2055 B, total 65170 B, worker 63115 B of 200000 B gzip; fingerprint ~effect/Layer/MemoMap`. Cross-check with the gzip CLI: `gzip -6 -c < apps/website/dist/_astro/worker-1IMriI2F.js | wc -c` printed 63115, and `page.LAbJoB63.js` 1123. Files summed: initial = `/_astro/page.LAbJoB63.js` (Astro's prefetch client, 1,123 B) plus the two inline module scripts (the SiteNav toggle and the page script, 932 B together); total = those plus `/_astro/worker-1IMriI2F.js` (63,115 B); no referenced chunk is missing.
- **C3:** the Task 1 second `<automated>` command (the `node --input-type=module -e` that imports `runPlayground` from `./apps/website/src/playground/engine.js`), output `Decided Allow | Decided Deny subject lacks role 'editor'`, exit 0.
- **C4:** `pnpm --filter @qadi/website exec node --conditions=browser --conditions=module --input-type=module -e 'console.log(import.meta.resolve("@qadi/core"))'` (run from `apps/website`, same result); `find apps/website/dist -name '*.map' | wc -l` printed 0; `grep -rl "packages/core/src" apps/website/dist` printed nothing; `pnpm why effect` (from `apps/website`) printed `effect 4.2.0`; `grep -rF --include='*.js' -o '~effect/Layer/MemoMap' apps/website/node_modules/effect/dist` printed one hit in `Layer.js`; `grep -oF '~effect/Layer/MemoMap' apps/website/dist/_astro/worker-1IMriI2F.js | wc -l` printed 1, and 0 in every other chunk and every built page's HTML checked (`dist/*/index.html`, `dist/index.html`). The bundle is minified and carries no source paths at all, so the decisive lib proof is the resolver line (the plan's flagged assumption).
- **C5:** `node /private/tmp/claude-502/s/093317744701/scratchpad/c5.mjs < /dev/null` (a scratch script outside the repo; it times each vector with `performance.now()` through `runPlayground` and `fromJson`), max 9.6 ms.
- **C6:** `grep -oE 'importScripts' apps/website/dist/_astro/worker-1IMriI2F.js | wc -l` printed 0; `grep -lE 'new Worker\(' apps/website/dist/_astro/*.js apps/website/dist/playground/index.html` listed only `dist/playground/index.html`. Inlining: Astro inlined both the page script and SiteNav's toggle as `<script type="module">` blocks in `dist/playground/index.html`; the only external script is `/_astro/page.LAbJoB63.js`, Astro's own prefetch client. Under `script-src 'self'` those two inline blocks are blocked, which is plan 02's CSP exit work (lower the inline limit, or a SiteNav external-script variant).
- **C8:** `pnpm --filter @qadi/website typecheck < /dev/null` with `/** @type {number} */ const spikePlantedTypeError = "x";` added to `engine.js` (logs `reports/132-01-c8-red.log`, gitignored), then with the line removed (`reports/132-01-c8-green.log`).

## Accomplishments

- The website depends on the built `@qadi/core` through its `exports` map (`lib/index.js`) with `resolve.dedupe: ["effect"]` and `worker.format: "es"`, no alias, and the lockfile gained no package key.
- `engine.js` decodes visitor text only through `fromJson` and `untrustedDecoder(...).decodeText`, evaluates with `Layer.merge(EvaluationServicesNone, currentSubjectLayer(subject))` and nothing else, and answers with plain `Decided`, `Refused` or `Failed` data; a 65,536-code-unit bound runs first.
- `/playground/` ships the CSP meta, labelled fields filled from the default scenario at build time, and a page script that creates the worker lazily on submit and writes every result by `textContent`.
- `scripts/lib/website-bundle.mjs` measures the route as the claims gate will, and names the Effect fingerprint.

## Task Commits

1. **Task 1: the playground skeleton (tracer)** - `5caa3d33a` (feat)
2. **Task 2: bundle reader and the Node-side criteria** - `16f0c1687` (feat)

**Plan metadata:** the `docs(132-01)` commit that adds this file.

Tracer gate: Task 1's `<verify>` re-run end to end (build, CSP count 1, engine verdicts, worker emitted, no new lock key, oxlint clean) before Task 2 started.

## Files Created/Modified

- `apps/website/src/playground/engine.js` - `runPlayground`, `MAX_INPUT_LENGTH`, the outcome typedefs
- `apps/website/src/playground/worker.js` - module worker: `ready`, `outcome`, `defect`
- `apps/website/src/playground/page.js` - lazy worker, one run per submit, text-node output, no Effect import
- `apps/website/src/pages/playground.astro` - the page and its CSP meta (default scenario inline until the presets file exists)
- `scripts/lib/website-bundle.mjs` - `bundleFigures`, `closure`, `pageRoots`, `readChunks`, `gzipBytes`, `PLAYGROUND_BUDGET`, `EFFECT_FINGERPRINT`
- `apps/website/package.json` - `@qadi/core`, `effect`, `vitest`, `@playwright/test`, and the three pre-scripts
- `apps/website/astro.config.mjs` - `vite.resolve.dedupe`, `vite.worker.format`
- `pnpm-lock.yaml` - importer entries for the four dependencies; three duplicate package keys dropped by pnpm's dedupe

## Pre-script finding and lockfile check

- **pnpm runs pre-scripts.** `pnpm --filter @qadi/website run build` printed `> @qadi/website@0.0.0 prebuild ... > pnpm --filter @qadi/core build` and then `> tsc -b tsconfig.json`; `pnpm typecheck` printed the same for `pretypecheck`. So `predev`, `prebuild` and `pretypecheck` stay, and no script chains explicitly. (`predev` was not run; it has the same shape as the other two.)
- **Lockfile package-key diff against `bf04bccc7`:** `0 new package key(s) of 1085` (base 1088). The three missing keys are duplicates pnpm collapsed on install (`@jridgewell/sourcemap-codec@1.5.5`, `magic-string@1.2.3`, `picomatch@4.0.5`, each already present at a newer resolved version). Nothing was added, so no package-legitimacy checkpoint applies.

## Decisions Made

- `~effect/Layer/MemoMap` is the Effect fingerprint. How it was chosen: listed the `~effect/` string literals in the worker chunk (53), kept the ones that also occur in `node_modules/effect/dist` and in no chunk reachable from any built page, then took one that occurs exactly once on each side (Layer's memo map type id), so a second bundled copy would double the count. Other once-and-once candidates were `~effect/Match/Matcher` and `~effect/Context/ServiceNotFoundError`.
- The default scenario stays inline in `playground.astro` until plan 05 adds the presets file.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `Match.tagsExhaustive({...})` does not type-check in a JavaScript file**
- **Found during:** Task 1 (`astro check` on `engine.js`)
- **Issue:** in a `.js` file an object literal is open-ended, so `keyof` of the handler table widens to `string` and `tagsExhaustive`'s `Exclude<keyof P, Tags>` check rejects it (also `Match.valueTags`).
- **Fix:** `Match.value(x).pipe(Match.tag(...), ..., Match.exhaustive)`, which keeps the compile-time exhaustiveness without a handler table; a comment on `decodeRefusal` says why.
- **Files modified:** `apps/website/src/playground/engine.js`
- **Verification:** `pnpm typecheck` 0 errors; the planted-error run (C8) still fails as expected.
- **Committed in:** `5caa3d33a`

**2. [Rule 3 - Blocking] Unused import**
- **Found during:** Task 1 (`oxlint`)
- **Issue:** `UntrustedRefusal` was imported only for a JSDoc type.
- **Fix:** referenced it as `import("@qadi/core").UntrustedRefusal` in the JSDoc.
- **Committed in:** `5caa3d33a`

**3. [Plan note] The commit ledger lives in the scratchpad**
- The task commit protocol keeps the plan's starting HEAD in the git dir; that directory is under the main checkout the owner rules forbid touching, so the base `b6242085a4a73a1c1dca42b9da77fcee6431057e` was recorded in the session scratchpad and `commits` is measured from it (`git rev-list --count` gave 2).

---

**Total deviations:** 2 auto-fixed (1 bug, 1 blocking) plus 1 process note
**Impact on plan:** none on scope; every plan criterion was met as written.

## Issues Encountered

- Astro inlines both the page script and SiteNav's toggle in the built page, which `script-src 'self'` would block. This is the plan's own flagged item for plan 02 (C7), not a failure of C6.
- The plan's "50,000 nested arrays" and "50,000 nested AllOf" vectors are 100,000 and 1,500,029 characters long, so they are refused by the length bound (TooLarge), not by core's depth guard. Core's own guard is timed separately on 30,000 nested arrays (60,000 characters, under the cap): `PolicyDecodeTooDeep` in 1.4 ms.
- Not checked: the Node 22.12.0 CI leg (this machine runs Node v26.13.0), so engine.js importing `@qadi/core` with plain `node` is shown on 26 only; plan 09's gate runs on both legs.

## Known Stubs

- `apps/website/src/pages/playground.astro` frontmatter: the default scenario is inline (`policy`, `subject`, `resource`, `action`), and the shipped HTML has an empty `#verdict` and empty `<pre>` panels (no build-time result yet). Intentional for the tracer: plan 05 replaces the inline scenario with the presets file and plans 05 and 06 add the build-time result, the no-JS state, timeouts and the full layout.
- `apps/website/src/playground/page.js` writes a refusal's message into `#explanation` and has no 3 s or 20 s caps, no Copy link and no field marking yet (plans 06 and 08).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 02 can measure C2 (cold decision) and C7 (CSP) in Chromium; the two inline script blocks above are the first thing C7 will hit.
- Plan 04 pins every engine branch with tests; the engine is written whole here.
- Phase 133 headroom under the 200,000 B budget: 134,830 B gzip (worker graph is 63,115 B of the 65,170 B total).

## Self-Check: PASSED

All five created files and the three modified files exist on disk; commits `5caa3d33a` and `16f0c1687` are ancestors of HEAD; the six criterion rows (C1, C3, C4, C5, C6, C8) each end in a verdict (`grep -cE` printed 6); every `<acceptance_criteria>` grep of both tasks printed its expected value.

---
*Phase: QD-132-playground-core*
*Completed: 2026-12-05*
