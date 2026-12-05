---
phase: QD-130-built-site-gates
plan: 04
subsystem: infra
tags: [website, merge-gate, dod-table, ccr, check-fast]

requires:
  - phase: QD-130 plan 01
    provides: scripts/check-website-links.mjs and pnpm spec:website-links
  - phase: QD-130 plan 03
    provides: scripts/check-website-claims.mjs and pnpm spec:website-claims
provides:
  - "pnpm check steps 30 (node scripts/check-website-links.mjs) and 31 (node scripts/check-website-claims.mjs), after the site build (step 26)"
  - "DoD Rev 1.31 (rows 30-31, paragraphs, row 25 amended), spec/roadmap.md Rev 1.38, CCR-QD-540, README count thirty-one"
  - "the landing API-name check has one owner, the claims gate"
affects: [QD-136 devtools merge (step numbering note below), QD-131+ (any claim or link edit is now judged by pnpm check)]

plan_head_before: 4985a2177d87ccec3b5b4d1f2ea9f291a80a8bb7
plan_head_after: 89f634ba9ecaff0ccce63e2e8bd3569d232ae64f

actuals:
  tokens: 14000
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns:
    - "a gate that reads what another step built is appended after it and dropped from the fast tier with it (FAST_DROPS)"

key-files:
  created: []
  modified:
    - package.json
    - scripts/run-check.mjs
    - scripts/check-dod-table.mjs
    - scripts/check-website-doc-examples.mjs
    - spec/process/definitions-of-done.md
    - spec/roadmap.md
    - spec/README.md
    - README.md

key-decisions:
  - "Steps are numbered 30 and 31 on this branch although devtools appended its own step 30; the Phase 136 merge renumbers (note below)"
  - "check:pr (twice rerun after two load-induced test timeouts) is the evidence for the new steps; the mutation step could not run in this worktree (environmental blocker below)"

requirements-completed: []  # SGATE-01/02/03 left unmarked: the full pnpm check is not green (mutation step blocked by the environment)

status: complete-with-blocker
duration: 35min
completed: 2026-12-05
---

# Phase QD-130 Plan 04: Built-site gates become steps 30 and 31 of pnpm check Summary

**`pnpm check` now ends `… && pnpm surface:self-test && pnpm spec:website-links && pnpm spec:website-claims`, with DoD rows 30-31, the README count in words, CCR-QD-540 and the fast tier all agreeing; `pnpm check:pr` runs both gates green, but the full `pnpm check` cannot reach them because its mutation step fails in this worktree for an environmental reason.**

## BLOCKER: the full `pnpm check` is not green (environmental, not this phase's change)

The one full run (`reports/130-04-pnpm-check.log`, 347 s, last line `exit=1`) passed steps 1 to 14 (typecheck through `pnpm example`) and then failed at step 15, `pnpm mutation`, before any mutation ran:

```
ERROR Stryker Unexpected error occurred while running Stryker Error: ENOTSUP: operation not supported on socket,
copyfile '/Users/mohammadalmechkor/Projects/Perso/qadi-website/.claude/agents' -> '.../.stryker-tmp/sandbox-tNMbeW/.claude/agents'
```

`.claude/agents` in this worktree is a gitignored symlink into the other checkout's `.claude/agents`, which holds a socket; Stryker's sandbox copy follows the symlink and cannot copy it. No file of this phase is involved, and the fix (a Stryker ignore pattern, or removing the symlink) is outside the plan's files and would touch the harness setup, so it is reported and not edited. `pnpm mutation` was not run to completion, so there is no mutation score.

Because of that, the plan's own rule applies: **SGATE-01, SGATE-02 and SGATE-03 are not marked complete** in `.planning/REQUIREMENTS.md` (they stay `[ ]` / `Pending`). Everything else the full run would prove was proved with the plan's documented fallback instead (`pnpm check:pr`, exit 0, 20 of 21 steps, only `pnpm mutation` skipped). To close the blocker: run `pnpm check` once on a checkout where `.stryker-tmp` can copy the tree (or after `.claude/agents` no longer points at a directory with a socket), then mark the three requirements.

## The merge check (D-15)

All commands read-only; `git status --porcelain` before and after were identical (` M .planning/config.json`, `?? .planning/state.json`).

- `git fetch origin`: exit 0 (updated `origin/changeset-release/main` only). `origin/devtools` does not exist; the local `devtools` branch (006027a2) is the source.
- `git merge-tree --write-tree HEAD devtools`: exit 1, tree OID `0b7c0c10c8c550bf7fd916f704b01b7e86488b98`. Conflicted paths: `.planning/PROJECT.md`, `REQUIREMENTS.md`, `ROADMAP.md`, `STATE.md`, `research/{ARCHITECTURE,FEATURES,PITFALLS,STACK,SUMMARY}.md`, `spec/README.md`, `spec/process/definitions-of-done.md`. `package.json` auto-merged.
- Merge base `ed48882c`. Files of this plan that `devtools` touched since: `README.md`, `package.json`, `spec/README.md`, `spec/process/definitions-of-done.md`, `spec/roadmap.md`.
- `check` on this branch (before this plan): 19 `&&` pieces ending `… && pnpm surface:self-test`. `check` in the merged tree: the same plus ` && pnpm bench:criteria:self-test` (K = 1). Expanded, devtools has its step 30 (`node scripts/bench/criteria.mjs --self-test`, CCR-QD-537; DoD Rev 1.29, roadmap Rev 1.38 "thirty numbered steps", README "all thirty gates").
- **Decision:** `devtools` appended K = 1 step, so this differs from the planning-time check (which saw none in the DoD). The plan's branch rule applies: append here as steps 30 and 31 (the only numbering `check-dod-table.mjs` accepts on this branch).

### Phase 136 merge note

When `devtools` is merged: v1.16's `pnpm bench:criteria:self-test` (step 30) comes first, so these two become **steps 31 and 32** (30+K, 31+K with K = 1) and `check` ends `… && pnpm surface:self-test && pnpm bench:criteria:self-test && pnpm spec:website-links && pnpm spec:website-claims`. Then: DoD rows 31 and 32 follow devtools' row 30 (rename this branch's rows 30 and 31, and their `Step 30`/`Step 31` paragraphs and their "step 31" references, including the one in the row-25 paragraph); the README count becomes "all thirty-two gates, in order"; `spec/roadmap.md` says thirty-two; `WORDS` already reaches forty. Expect conflicts in `spec/README.md` (both sides add CCR rows: CCR-QD-537 devtools, CCR-QD-540 here), `spec/process/definitions-of-done.md` (both sides bump Revision and add a row), `spec/roadmap.md` (both are Rev 1.38) and `README.md`. `FAST_DROPS` there must keep `pnpm bench:criteria:self-test` running in the fast tier (it finishes in about a second). Note also that REQUIREMENTS.md's SGATE-03 text says the wiring lands "right after merging `devtools`"; this plan wired it before the merge, using the dry-run result, as D-15 decided.

## Accomplishments

- `package.json` `check` appended with `pnpm spec:website-links && pnpm spec:website-claims`; expanded, step 26 builds, step 30 is `node scripts/check-website-links.mjs`, step 31 is `node scripts/check-website-claims.mjs` (31 steps in all, verified as `26,30,31,31` through `mergeGateSteps`).
- `scripts/run-check.mjs`: both steps in `FAST_DROPS` (each `requireOnce`-tied to `check`), its doc line and header sentence now say "or read what `pnpm website` built".
- `scripts/check-dod-table.mjs`: `WORDS` extended `thirty-one` through `forty`.
- DoD: rows 30 and 31 and a paragraph for each step; row 25 and its "Before compiling" paragraph no longer mention landing API names (which moved to step 31, `node scripts/check-website-claims.mjs`); Revision 1.30 to 1.31 with one history line. `spec/roadmap.md` Revision 1.37 to 1.38, count `**thirty-one**`, one history line. `README.md`: `all thirty-one gates, in order`.
- `scripts/check-website-doc-examples.mjs`: the landing API-name block and the imports only it used are gone; its output has no `landing-names:` line; its facts line prints `31 merge-gate step(s)` and `106 block(s) compile`.
- CCR reserved with `node scripts/next-id.mjs CCR` (printed `540`, so CCR-QD-540; devtools' 537 and two other reserved ids sit before it) and registered in `spec/README.md` after CCR-QD-535.

## Evidence

Run used for the new steps: **`pnpm check:pr`** (the plan's fallback), `reports/130-04-check-pr.log`, third attempt, **`exit=0`**, "ran 20 of 21 steps; `pnpm mutation` was skipped", 327 s. Lines in it:

```
dod-table: 31 step(s) match pnpm check, 229 reference(s) resolve
api-surface: 1029 export(s) documented across 10 package(s)
website-facts: 0.12.0, 10 package(s), 9 on npm, Node >=22.12.0, effect ^4.0.0, 31 merge-gate step(s)
website-doc-examples: 106 block(s) compile
publish-status: 10 package(s) and 4 document(s) agree on version (0.12.0)
website-links: self-check passed (13 cases)
website-runtime: self-check passed (6 cases)
website-links: 46 page(s), 3369 internal link(s) resolve, 915 fragment(s) found, 41 docs page(s) reached from the sidebar (floor 2500)
website-claims: self-check passed (21 cases)
website-runtime: self-check passed (6 cases)
landing-names: self-check passed (9 cases)
landing-names: 36 name(s) checked, 2 arch scenario(s) agree
website-claims: [presets] no presets file, skipped
website-claims: 46 page(s) scanned, 12 fact literal(s) agree with scripts/lib/website-facts.mjs, 1 banned-phrase hit(s) allow-listed
```

The plan's log checks over this log print 4 and 2 as required. Re-run alone afterwards: `publish-status: 10 package(s) and 4 document(s) agree on version (0.12.0)` and `api-surface: 1029 export(s) documented across 10 package(s)`.

The two earlier `check:pr` attempts failed on load-induced timeouts in tests this phase does not touch (the machine's load average was 53/114/97 with other sessions' vitest runs): run 1, `@qadi/predicate-sql` `test/EngineAgreement.test.ts` "Test timed out in 30000ms" (passes alone, 13 tests, 14 s; log `reports/130-04-check-pr.run1-coverage-timeout.log`); run 2, `@qadi/example-effect-ui` `test/Concurrency.test.ts` "editor 0: expected +0 to be above +0" (passes alone, 5 tests; log `reports/130-04-check-pr.run2-example-flake.log`). No test or expectation was changed.

Task verifies: Task 1 (`dod-table: 31 step(s) match pnpm check, 226 reference(s) resolve`; `26,30,31,31`; rebuilt site, both gates green), Task 2 (0 `landing-names:` lines from doc-examples, 2 from claims, `spec-revise: every Revision matches its newest Change History entry`, only the pre-existing `CCR-QD-080` unregistered, `verify-traceability.sh --strict` exit 0, oxlint exit 0).

## Task Commits

1. Task 1 (tracer): `e6806d01` feat(130-04): the built-site link and claims gates are merge-gate steps
2. Task 2: `89f634ba` docs(130-04): CCR, revision lines and one owner for landing names
3. Task 3: verification only (no code commit); this SUMMARY is the plan's third commit.

Tracer gate: Task 1's `<verify>` was re-run end to end after the commit's edits (rebuild, gates green, `26,30,31,31`) before Task 2 started.

## Deviations from Plan

**1. [Blocked - environmental] Full `pnpm check` cannot complete** (Task 3). Found at its step 15, `pnpm mutation` (see BLOCKER above). Fallback used as the plan allows, but the separate `pnpm mutation` could not run either, so the "both to completion" condition is unmet and the requirements are not marked. No file edited for it.

**2. [Observation] The planning-time merge check was stale.** It said `devtools` changed none of the plan's files except `spec/README.md`; the live check shows `devtools` added step 30 (K = 1) and edited the DoD, roadmap, README and `package.json`. The plan's K-branch handled it; no plan change was needed.

**3. [Process] An accidental `node scripts/run-check.mjs --tier fast` run** while verifying step numbers (a typo in a verify one-liner). It only runs the repository's own checks and left no tracked change; it completed before the full run started.

**Total deviations:** 1 blocker (environmental), 2 notes. **Impact:** the two gates are wired and proven by `check:pr`; the one residual is that no mutation step has run on this branch.

## Notes for Phase 136

- `CONTRIBUTING.md` (v1.16-owned, not gated, not edited here) still says "twenty-seven steps"; it needs the merged count.
- The merge note above lists every file whose step numbers move.

## Authentication Gates

None.

## Known Stubs

None.

## Threat Flags

None. No workflow file, installer or network surface was added (`git show --stat --format= e6806d01 -- .github` prints nothing); the merge check wrote only a tree object.

## Self-Check: PASSED

- Commits `e6806d01` and `89f634ba` are ancestors of HEAD; the `check` string, `FAST_DROPS`, `WORDS`, DoD rows 30-31, the README count and the CCR row are present on disk (acceptance greps above).
- Not passed, by design and reported: the full `pnpm check` (see BLOCKER).
