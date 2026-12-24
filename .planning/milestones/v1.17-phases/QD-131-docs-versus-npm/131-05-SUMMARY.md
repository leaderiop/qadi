---
phase: QD-131-docs-versus-npm
plan: 05
subsystem: website-gates
tags: [pack, tarballs, doc-examples, planted-self-check, dod, ccr, npmd-03]

requires:
  - phase: QD-131-docs-versus-npm
    provides: "plan 02's packSandbox and compileScratch; plan 07's effect-ui barrel fix (all 106 fences compile against the tarballs)"
provides:
  - "step 25 (node scripts/check-website-doc-examples.mjs) packs the ten public packages and compiles every website fence against the tarballs with paths: {}"
  - "a planted src-only self-check: makeQadiAtoms removed from a copy of the packed @qadi/react must fail with exactly one TS2305 or TS2724"
  - "DoD Revision 1.32 (rows 25 and 31 and their paragraphs) and CCR-QD-542"
affects: [QD-131 plan 06 (full gate run, marks NPMD-03), QD-136 (unify with step 14)]

plan_head_before: 14792ed945cc8cc01d626be709f8667de43551c4
plan_head_after: 3e4f363f575571ed0b6f4a1987f3c65c29b72d8d

actuals:
  tokens: 7000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "Compile resolution is a parameter: tarballs (paths: {} inside the sandbox) for the website, sources for spec/"
    - "A planted copy of a packed package proves the gate reads declarations, not sources"

key-files:
  created: []
  modified:
    - scripts/check-website-doc-examples.mjs
    - scripts/lib/pack-sandbox.mjs
    - spec/process/definitions-of-done.md
    - spec/README.md

key-decisions:
  - "No contingency: plan 07 fixed the barrel, so the gate switches as written"
  - "Examples compile in .website-doc-examples/examples, never in the sandbox itself (plan 02's finding)"
  - "CCR-QD-542 reserved with scripts/next-id.mjs at the moment of use"

requirements-completed: []  # NPMD-03 is left Pending; plan 06 marks it on the full gate run

coverage:
  - id: D1
    description: "Step 25 compiles all 106 website fences against the ten packed tarballs; a pack problem exits 1 with no fallback"
    requirement: NPMD-03
    verification:
      - kind: integration
        ref: "node scripts/check-website-doc-examples.mjs -> packed 10 package(s) ...; 106 block(s) compile"
        status: pass
    human_judgment: false
  - id: D2
    description: "A name present in src but absent from the packed declarations fails before the real scan"
    requirement: NPMD-03
    verification:
      - kind: integration
        ref: "node scripts/check-website-doc-examples.mjs -> src-only self-check passed (makeQadiAtoms, TS2724)"
        status: pass
    human_judgment: false
  - id: D3
    description: "DoD rows 25 and 31 amended under Revision 1.32 with a registered CCR; pnpm check unchanged"
    requirement: NPMD-03
    verification:
      - kind: other
        ref: "node scripts/check-dod-table.mjs; node scripts/spec-revise.mjs --check; bash spec/scripts/verify-traceability.sh --strict"
        status: pass
    human_judgment: false

duration: 10min
completed: 2026-12-05
status: complete
---

# Phase QD-131 Plan 05: Website examples against the packed tarballs Summary

**Step 25 now packs the ten public packages and compiles all 106 website fences through their packed `exports` maps, and a planted copy of `@qadi/react` without `makeQadiAtoms` proves on every run that the gate cannot drift back to `packages/*/src`.**

## Performance

- **Duration:** about 10 min (15:40 to 15:50 UTC)
- **Tasks:** 3
- **Files modified:** 4 (no file created)

## Precondition (Task 1)

- `grep -cx '| NPMD-03 | Phase 131 | Pending |' .planning/REQUIREMENTS.md` printed `1`
- `grep -c 'trial-packed: 106 block(s) compile' 131-07-SUMMARY.md` printed `1`

## Gate output (new lines)

```
website-doc-examples: packed 10 package(s) into .website-doc-examples/node_modules (pnpm build, pnpm pack, tar; offline)
website-doc-examples: src-only self-check passed (makeQadiAtoms, TS2724)
website-doc-examples: 106 block(s) compile
```

Wall clock, same machine under load (1-minute load average 17 to 33): first run after the switch real 19.9 s (user 11.3 s, a `pnpm build` that had work to do); later runs real 7.98 s and 8.53 s. The pack step is seconds, so no HEAD stamp (plan 02 decided the same).

After a passing run: `.website-doc-examples/node_modules/@qadi/core/package.json` exists, `.website-doc-examples/examples` and `.website-doc-examples/planted` do not, the root has no `node_modules/@qadi`, and `.website-doc-examples` is gitignored.

## Task 2: RED, GREEN and control

- **Source and packed assertions:** `packages/react/src/index.ts` line 36 is `export { makeQadiAtoms } from "./QadiAtoms.ts";`. The packed manifest's `exports["."].types` is `./lib/index.d.ts`, and line 25 of it is `export { makeQadiAtoms } from "./QadiAtoms.ts";`, the only line naming it. The planted copy names it on none.
- **RED** (steps written first with the planted compile expected to succeed): the gate exited 1 with `website-doc-examples  [src-only-self-check] the planted fence failed as expected; RED run expects it to compile:` and the single diagnostic `.website-doc-examples/planted/fences/planted.ts(1,10): error TS2724: '"@qadi/react"' has no exported member named 'makeQadiAtoms'. Did you mean 'QadiAtoms'?` That is the evidence the planted copy, not the sources, is what resolves.
- **GREEN** (expectation set to exactly one TS2305 or TS2724 naming the name): `website-doc-examples: src-only self-check passed (makeQadiAtoms, TS2724)`, then `106 block(s) compile`.
- **Src-compile control:** the same fence (`import { makeQadiAtoms } from "@qadi/react"; export const planted = makeQadiAtoms;`) compiled with `paths` mapped to `packages/*/src` printed `compiles against src`. A gate reading the sources would pass it and fail the self-check.
- The two were committed as one commit, as the plan specifies (`test(131-05): ...`), so there is no separate failing RED commit on the branch.

## Task 3: bookkeeping

- CCR reserved at the moment of use: `node scripts/next-id.mjs CCR` printed `542`, so CCR-QD-542, its row after CCR-QD-541 in `spec/README.md`.
- `spec/process/definitions-of-done.md`: Revision 1.31 to 1.32 via `scripts/spec-revise.mjs`; row 25 and the new "Step 25 (...) compiles against what a consumer installs" paragraph; row 31 and its paragraph (the banner's last npm release and pending-change count).
- `node scripts/check-dod-table.mjs`: `dod-table: 31 step(s) match pnpm check, 237 reference(s) resolve`
- `node scripts/spec-revise.mjs --check`: `spec-revise: every Revision matches its newest Change History entry`
- CCR registration loop: only `CCR-QD-080` unregistered (the known one); CCR-QD-542 registered
- `bash spec/scripts/verify-traceability.sh --strict`: exit 0
- `node scripts/check-house-style.mjs`: `house-style: 742 file(s) clean`
- `git diff --stat 9d044b70b` over `package.json`, `.github`, `scripts/check-package-install.mjs`, `scripts/check-doc-examples.mjs`, `scripts/check-house-style.mjs`, `AGENTS.md`, `CONTRIBUTING.md`, `.changeset`: empty

## Task Commits

1. **Task 1: website examples compile against the packed tarballs** - `ef2e9dd3` (feat)
2. **Task 2: a src name absent from the packed declarations fails the gate** - `01ca6a0e` (test)
3. **Task 3: DoD rows 25 and 31 and the CCR** - `3e4f363f` (docs)

**Plan metadata:** the commit that carries this SUMMARY, STATE.md and ROADMAP.md (docs).

## Files Created/Modified

- `scripts/check-website-doc-examples.mjs` - pack step with `[pack]` failures, the planted `[src-only-self-check]`, compile from `.website-doc-examples/examples` with `paths: {}`, rewritten header
- `scripts/lib/pack-sandbox.mjs` - two comments now name step 14 by its command (see deviation)
- `spec/process/definitions-of-done.md` - Revision 1.32, rows 25 and 31, their paragraphs
- `spec/README.md` - CCR-QD-542 row

## Decisions Made

- Followed the plan: planted case removes the line from a copy of the packed package (a package-private name would be refused under source resolution too and prove nothing).
- Docs pages needed no correction: all 106 fences compile against the tarballs as plan 07 left them.

## Deviations from Plan

**1. [Rule 3 - Blocking] Two comments in `scripts/lib/pack-sandbox.mjs` named "step 14" without its command**
- **Found during:** Task 3 (`node scripts/check-dod-table.mjs` reported 2 merge-gate drifts at lines 18 and 25 of that file, written by plan 02)
- **Issue:** the DoD checker refuses a gate number with no command named, so the step-11 gate would have failed
- **Fix:** both comments now say `node scripts/check-package-install.mjs`; no code change
- **Files modified:** `scripts/lib/pack-sandbox.mjs`
- **Committed in:** `3e4f363f`

**2. [Rule 1 - Bug] A block comment closed early**
- **Found during:** Task 1, first gate run (`SyntaxError`, the header text `packages/*/src` contains `*/`)
- **Fix:** header reworded to "any package's `src` tree"; fixed before the first commit

**Total deviations:** 2 auto-fixed (1 blocking, 1 bug). **Impact:** none on scope.

## Issues Encountered

None. `check-package-install.mjs`'s own temporary-copy relationship with `pack-sandbox.mjs` stays for Phase 136, as the DoD paragraph records.

## Known Stubs

None.

## Threat Flags

None. T-131-13 to T-131-16 are mitigated as planned: `paths: {}`, the sandbox-internal compile, the planted self-check, no fallback, steps 9 and 14 untouched, the CCR reserved by `next-id.mjs`.

## Next Phase Readiness

Plan 06 can run the full gate and mark NPMD-03 and NPMD-01..04. `pnpm check` is unchanged at 31 steps.

## Self-Check: PASSED

- `scripts/check-website-doc-examples.mjs`, `scripts/lib/pack-sandbox.mjs`, `spec/process/definitions-of-done.md`, `spec/README.md`: FOUND
- Commits `ef2e9dd3`, `01ca6a0e`, `3e4f363f`: FOUND on `website`
- Task acceptance greps (Task 1: 2, 1, 0, 1, 0; Task 2: 1, 1, 2; Task 3: 1, 1, 1, 1, 1) pass; `oxlint` clean

---
*Phase: QD-131-docs-versus-npm*
*Completed: 2026-12-05*
