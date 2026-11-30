---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
plan: 04
subsystem: phase-check
tags: [phase-check, self-test, syntax-tree, bench, records, close]
status: complete
requires:
  - 98-01 (the commit table, phase_base, the run rules)
  - 98-03 (98-check.mjs with its shared modes, verdictOf and historyOf)
provides:
  - "98-check.mjs: the late modes rows (--inventory, --close), shape, names, typing (--variant, --held, --gate), bench (--smoke, --pre), landed (slice, keyed), proof (--record), records (--part changesets|decision|amendments|behaviours|sweep|upgrade, --close) and close"
  - "The syntax-tree child (--ast-child) the title, pin, bench and source judges read through"
affects:
  - 98-05 (records the base titles in 98-ROWS.md with rows --inventory and sees each late mode fail once on a scratch variant)
  - 98-08 to 98-19 (every later plan runs these judges before and after its commit)
tech-stack:
  added: []
  patterns:
    - "One syntax-tree child per mode run: every planted or real text a judge needs is read in one batch, and the scratch project is removed afterwards"
    - "A verdict-dependent judge reads the branch from verdictOf alone; before the verdict exists, records, the sweep and landed keyed refuse"
    - "A judge is pure over a facts object; its reader gathers the facts through h.show and h.commits, so a planted history is read exactly as the tree's"
key-files:
  created:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-04-SUMMARY.md
  modified:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs
decisions:
  - "A step pattern (Given, When, Then, And, But) is a title of an acceptance step file. port-calls.steps.test.ts has no describe, it or test call, so without step titles rows --inventory would list zero titles for it"
  - "shape and names read the stage from history and judge an uncommitted change under packages/core/src as the next stage. That lets each landing plan run them before its commit. Only verdict: lands takes the tree past fix"
  - "typing --held, a mode the plan did not name, is what close runs on a rejection: PortAccess.tst.ts must be byte-equal to the pins commit's"
  - "A pre-registration must state D-06's two ab.sh run commands verbatim, with <D> and <S> written as placeholders or expanded, and name the analyze script. D-06 gives the analyze command only in a generic form"
metrics:
  duration: "about 31 minutes of wall clock (10:50 to 11:21 UTC); the session spanned a context compaction"
  completed: 2026-11-29
  tasks: 3
  files: 1
requirements: [LREAD-01, LREAD-02, LREAD-03, LREAD-04, WX-02, WX-06]
requirements-completed: []
estimate:
  tokens: 175000
  tasks: 3
actuals:
  tokens: 51000
  tasks: 3
  commits: 1
plan_head_before: c067ce1a3b57ae2fa664f333dd530aa077a06759
plan_head_after: dfc90c39269ff60b8f2d093cf67bdce56625ee60
commits: 1
---

# Phase 98 Plan 04: The Phase Check's Late Modes Summary

This plan adds nine late modes to `98-check.mjs`: `rows`, `shape`, `names`, `typing`, `bench`, `landed`, `proof`, `records` and `close`. They read source through TypeScript's own parse, in a child process. The self-test grew from 606 to **778 passed**, and every new judge is planted both ways. The plan landed as one commit, `dfc90c39`. It holds the script alone with the one trailer, and the `commit` judge passes on it.

## What was built

- **The syntax-tree child and titles (Task 1, tracer).**
  - Ported from 97: `--ast-child`, `astOf` and the node helpers.
  - `titleCalls` now also records each title's literal expectations. These are its pure literals outside a nested title, and a literal array counts as its elements.
  - The gate was `rows --inventory` on the tree, which prints 682 titles and 1149 assertions across the eleven files at phase_base. A template or call title is printed once, as written.
- **rows.** The four tables are judged in both directions against phase_base and HEAD.
  - The only literal change allowed is the SinkCodec `{ _tag: "MissingResourceId" }` payload, matched by file, title and text.
  - `--close` refuses an `open` fate only when the file changed since phase_base.
- **shape and names.** Both read the stage from history: base, refactor, fix or keyed.
  - **shape** judges every truth of the plan for that stage: the `ScopedName` and `leafName` facts, the `readScoped` parameters, `ScopedLeaf.ts` importing the description only as a type, `MissingResourceId.relation` and `isName`, the five reads absent under `lands`, and `servePortRead` keeping `Effect.withSpan(d.span)`.
  - **names** finds calls by callee name across the package. Before the refactor, it compares them with the `## Plan 03` counts.
- **typing (Task 2).**
  - Base pins are mapped through `ARG_MAP` onto `paramsOf(readLeaf)` or `readLeaf(...)` and compared as a multiset.
  - `--gate` waits, never signalling, for a running `vitest bench`, `stryker run` or `ab.sh`. It then runs the gate's commands in the clone and writes each exit, the pin result and `typing: pass` or `typing: fail (<command>)` to a new, untracked file.
- **bench.**
  - `--smoke` runs the evaluate group in a scratch clone. Its output goes to a file under `<S>`, which is deleted after reading. It prints only failure lines that carry no timing figure.
  - `--pre` and plain `bench` read `ab.sh`'s `head:`, `patch:` and `patch_sha256:` and the analysis's last `# gate:` line. The verdict follows from `typing.txt` and run 2's gate.
- **landed and proof.**
  - `landed` compares each landing byte for byte with its recorded patch and prints the first differing hunk.
  - `proof --record` runs the eight steps, adding `package-install` when the commit touches that script. It records `-t "^(?!.*without a relation)"` before the fix commit and `none` from it on.
- **records and close (Task 3).**
  - `records` has six parts plus `--close`, and every part refuses before the verdict exists.
    - `SWEEP_ALLOW` holds three entries, each with its reason.
    - `SWEEP_RESTATED` holds four entries whose `replaces` were copied from phase_base and flattened. The self-test pins that each is found exactly once in its section at phase_base and names no read.
    - One `restatedOf` serves both `--part behaviours` and the sweep.
  - `decidingFieldOf` reads a record's deciding field only, never the rest of its section.
  - `close` runs `CLOSE_ORDER`, with `typing --variant` on `lands` and `typing --held` on a rejection. It then runs each plan's evidence and the sibling scripts. Each runs as its own process, the run stops at the first failure, and HEAD and the tree are checked unchanged afterwards.

## The subject correction of 98-01's assumptions

`98-01-PLAN.md`'s assumptions and the orchestrator's objective named the late modes differently from what was built:

- **D-19 named six of the nine modes.** `names`, `shape` and `proof` exist because the plan's truths require them. The commit subject lists all nine.
- **Folded into other modes:**
  - The stryker judge is part of `unchanged`, through its allowance for `stryker.config.mjs`, which is never edited.
  - `changesets` is `records --part changesets`, not a mode of its own.
- **"barrel" and "quotes" in the orchestrator's objective are not modes.**
  - The surface stays at 946 with no export change, and the proof's `api-surface` and `surface` steps check that on every code commit, so a barrel mode would judge nothing new.
  - `records --part sweep` replaces 97's `quotes`. It judges the five read names in the five sweep documents on both branches.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] A step file's titles are its step patterns**
- **Found during:** Task 1 (the tracer's `rows --inventory`)
- **Issue:** `features/features/port-calls/port-calls.steps.test.ts` has no `describe`, `it` or `test` call, so the inventory refused it with zero titles.
- **Fix:** `TEST_ROOTS` also holds `Given`, `When`, `Then`, `And` and `But`. That file now lists 29 titles: 11 Given, 4 When, 14 Then.
- **Files modified:** 98-check.mjs
- **Commit:** dfc90c39

**2. [Rule 2 - Missing functionality] `typing --held`**
- **Found during:** Task 3
- **Issue:** On a rejection, `close` must judge that the pins file is byte-equal to the 08 pins commit's, and no listed mode judged that.
- **Fix:** Added `typing --held`, which `close` runs on a rejection.
- **Files modified:** 98-check.mjs
- **Commit:** dfc90c39

**3. [Rule 3 - Blocking] The syntax-tree child's timeout is 300 s**
- **Found during:** Task 3
- **Issue:** The sweep's title set parses every `packages/*/test` unit and type test, 406 files, in one child. 97's 120 s bound was set for at most a few dozen files.
- **Fix:** Raised the timeout to 300 s.
- **Files modified:** 98-check.mjs
- **Commit:** dfc90c39

## Known limits

- `records --part sweep`'s title reader (`headTitles`) has only run on planted input. On the real tree, the sweep refuses before the verdict exists, so the 406-file parse first runs at plan 16.
- `records --close` does not run `check-doc-examples` or `spec:verify:strict` as 97's did. The plan's `--close` lists only the reserved-id and the bump-once rules, and `pnpm check` runs both scripts anyway.
- The scratch root `<S>` still holds earlier plans' run directories, such as `coverage-base-*` and `mutation-base-*`. This plan did not create them and did not remove them, so `scratch-clean --check` fails until a plan runs `scratch-clean`.

## Self-Check: PASSED

- FOUND: .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs
- FOUND: dfc90c39 (`git merge-base --is-ancestor`), and the `commit` judge passes on it
- `--self-test`: 778 passed. `rows --inventory`: exit 0, eleven files. `pnpm exec oxlint`: exit 0. `trailers` and `stray`: 8 commits each, every one explained and with the one trailer.
