---
phase: QD-131-docs-versus-npm
plan: 02
subsystem: website-gates
tags: [pack, tarballs, doc-examples, tsc, npmd-03]

requires:
  - phase: QD-130-built-site-gates
    provides: the website doc-examples gate and the shared fence compiler this plan parameterises
provides:
  - "packSandbox({ root, sandbox }): build, pack and offline-extract the ten public packages into a resolvable sandbox"
  - "compileScratch (non-exiting) and a paths parameter on compileFencedExamples"
  - "the measured pack cost (D-15) and the trial-compile result with its D-16 verdict"
affects: [QD-131 plan 05 (gate switch, now moved by the contingency), QD-136 (unify with step 14, take the switch)]

actuals:
  tokens: 9000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "A temporary dated copy of step 14's pack routine, returning problems instead of exiting"
    - "Compile resolution is a parameter: PACKAGE_PATHS (src) for spec/, paths: {} from inside the sandbox for tarballs"

key-files:
  created:
    - scripts/lib/pack-sandbox.mjs
  modified:
    - scripts/lib/extract-code-fences.mjs
    - .planning/REQUIREMENTS.md

key-decisions:
  - "Contingency taken: 5 effect-ui fences fail TS2883 against the packed declarations, a cause in the package's build output, so the switch moves to Phase 136"
  - "No HEAD stamp: a warm packSandbox took 7.11 s, under the 60 s rule fixed before measuring"

requirements-completed: []

duration: 4min
completed: 2026-12-05
status: complete
plan_head_before: 1247a71c6888ac13c4f822fa23b8957bb4868651
plan_head_after: 4ed0c92b992c6bb4320e5f1b09991a3dfa02f7d5
commits: 2
---

# Phase QD-131 Plan 02: Pack sandbox and trial compile Summary

**`packSandbox` packs this commit's ten public packages offline and resolves them like a consumer; one fence compiles against the tarballs alone, but a trial of all 106 website fences fails on five `@qadi/effect-ui` fences (TS2883, a barrel that omits two types its declarations name), so the gate switch moves to Phase 136.**

## Performance

- **Duration:** about 4 min (15:01 to 15:05 UTC)
- **Tasks:** 2
- **Files:** 3 (one created)

## Accomplishments

- `scripts/lib/pack-sandbox.mjs`: `packSandbox({ root, sandbox })` returns `{ modules, installed, problems }`. It refuses a sandbox that is not strictly inside `root` (planted `/tmp`: one problem, nothing packed, nothing deleted), runs `pnpm build`, then `pnpm pack` and `tar xzf` per package, then symlinks third-party dependencies and `@types/react` from the repository's `node_modules`. Every child carries the 600 s timeout and a failure becomes a problem string. Header names the copy date (2026-12-05), step 14 and Phase 136.
- `scripts/lib/extract-code-fences.mjs`: new `compileScratch({ root, outDir, sources, paths })` returning `{ ok, output }` without printing or exiting; `compileFencedExamples` is rebuilt on it with a `paths = PACKAGE_PATHS` parameter. The scratch `extends` is now computed from the scratch directory (forward slashes), so a directory two levels deep works. One small behaviour change: on the zero-block path the helper no longer writes a scratch `tsconfig.json` first (the directory is emptied and, for the zero case, removed); both messages and exit codes are unchanged.
- Tracer: `10 packed, 0 problem(s), getting-started fence compiles` with `paths: {}`, so `@qadi/core` resolved only from the packed tarball (there is no `node_modules/@qadi` at the repository root). Sandbox check printed `sandbox-ok`.

## Baseline and after

- `doc-examples:` before the edit: `doc-examples: 126 block(s) compile`
- `doc-examples:` after both tasks: `doc-examples: 126 block(s) compile` (equal)
- `node scripts/check-website-doc-examples.mjs` still prints `website-doc-examples: 106 block(s) compile` (on src)
- `node scripts/check-package-install.mjs` unchanged: `git diff --stat 9d044b70b -- scripts/check-package-install.mjs` prints nothing

## Measurements (D-15)

The machine is heavily loaded by other sessions; the 1-minute load average is beside each figure (all taken 16:02 to 16:05 local, 2026-12-05).

- `uptime` at the start of the measurements: `16:04  up 6 days, 13:46, 1 user, load averages: 16.95 22.82 30.93`
- The current website gate (src resolution), `node scripts/check-website-doc-examples.mjs`: real 1.32 s (load 16.95)
- `pnpm build`, first run: real 0.45 s; second (warm, kept): real 0.41 s (load 16.31). It is an incremental `tsc -b tsconfig.build.json`; `lib/` was already current, so a truly cold build was not measured.
- Warm `packSandbox` (build up to date; ten packs, extracts and links): real 7.11 s, user 6.24 s (load 15.56 at the start, 14.60 at the end)
- The first `packSandbox` run, inside the tracer (also warm `lib/`): real 11.04 s (load 10.72)

no stamp: 7.11 s is under the 60 s rule

## Trial compile (every website fence against the tarballs)

Input: `apps/website/src/content/docs/**/*.md(x)` plus `apps/website/src/data/landing-samples.md`, through `compileFencedExamples({ …, label: "trial-packed", paths: {} })` from `<sandbox>/examples`. Printed:

`trial-packed: 106 block(s) extracted, compilation FAILED.`

Failures, by page: only `apps/website/src/content/docs/docs/packages/effect-ui.md`, 18 diagnostics, all `error TS2883`, across five fences (index 0, 4, 5, 6, 7). First diagnostic:

`effect-ui_md_0.ts(11,14): error TS2883: The inferred type of 'qadiLayer' cannot be named without a reference to 'HydrationMarker' from '../node_modules/@qadi/effect-ui/lib/Recheck'. This is likely not portable. A type annotation is necessary.`

The other 101 fences (every other page, `landing-samples.md` included) compile. Six non-failing `warning TS377033` lines (Effect language service, chained `Effect.provide`) appear on other pages; they are warnings and exit-neutral.

Cause: `packages/effect-ui/src/index.ts` line 27 exports only `RecheckDecisions` and `RecheckOnAdoption` from `Recheck.ts`; the services `HydrationMarker` and `StartupRecheck` appear in the inferred requirements of `decisionLayer(...)`, `Component.define(...).make(...)` and the layers built from them, and with `declaration: true` (from `tsconfig.base.json`) an exported `const` holding such a value cannot be emitted. Resolved through `src/` the types are nameable by relative path, so the current gate never sees it. A real consumer compiling with `declaration: true` would hit the same error. AGENTS.md section 9 names the fix (re-export the type from the barrel where `.d.ts` emission needs it), which is a `packages/effect-ui/src` change and so outside this plan.

### D-16 verdict

contingency: switch moves to Phase 136

(Rule applied as written in the plan: a failure's cause lies in a package's build output, not in the fence. No fence was opted out.)

`.planning/REQUIREMENTS.md` was edited for the contingency only: the NPMD-03 traceability row now reads `Phase 136 (contingency taken in Phase 131: …)` and the section note records the date and cause. NPMD-01..04 were not marked complete.

## Task Commits

1. **Task 1: pack the ten packages and compile one fence (tracer)** - `cfc02b79` (feat)
2. **Task 2: pack cost and trial compile recorded** - `4ed0c92b` (docs)

**Plan metadata:** the docs commit adding this SUMMARY, STATE.md and ROADMAP.md.

## Deviations from Plan

None - plan executed exactly as written. The contingency is the plan's own, decided by its rule.

## Findings for later plans

- **Sandbox and gate output share a directory name.** The current gate's `outDir` is `.website-doc-examples/`, which `compileFencedExamples` empties first, and the plan makes the pack sandbox the same directory. Running the gate deleted the freshly packed sandbox (seen in this run). Whoever switches the gate (Phase 136, or plan 05 if it is kept in some reduced form) must give the examples their own directory, such as `<sandbox>/examples`, as this plan's trial did.
- **Plan 05's premise changes.** The gate keeps resolving through `src/` for now; plan 05's tarball switch cannot land until the effect-ui barrel re-exports the two types (or the five fences are changed, which would hide a real consumer-facing defect). That decision belongs to the orchestrator and the v1.16 owner.
- `scripts/lib/pack-sandbox.mjs` is ready as is and carries no HEAD stamp.

## Known Stubs

None.

## Threat Flags

None. T-131-04 (sandbox outside the repository refused, planted `/tmp`), T-131-05 (600 s timeout on every child, failures returned), T-131-06 (build runs before every pack) and T-131-07 (step 14 byte-identical) are mitigated as planned.

## Self-Check: PASSED

- `scripts/lib/pack-sandbox.mjs`: FOUND; `scripts/lib/extract-code-fences.mjs`: FOUND
- Commits `cfc02b79` and `4ed0c92b`: FOUND on `website`
- Task 1 acceptance greps (1, 1, 1, 1, 2) and Task 2 acceptance greps (`contingency taken in Phase 131` 1, `.packed-from` 0): pass; `oxlint` clean on both scripts

---
*Phase: QD-131-docs-versus-npm*
*Completed: 2026-12-05*
