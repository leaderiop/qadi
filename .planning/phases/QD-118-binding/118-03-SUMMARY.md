---
phase: QD-118-binding
plan: 03
subsystem: package-scaffold
tags: [effect-ui, scaffold, named-barrel, package-install, mutation-config, changeset]

requires:
  - phase: QD-118
    provides: plan 01's spec and ADR-QD-230, plan 02's effect-ui-imports rule covering the package from its first line
provides:
  - "@qadi/effect-ui 0.12.0: manifest (peer effect catalog:peerUi), both project graphs, paths, vitest project at 90%, one root export SubjectState"
  - "NAMED_BARRELS entry, package-install consumer line, fence paths, fixed changeset group, changeset file"
  - "stryker.effect-ui.mjs as step 23 of the merge gate; later steps renumbered 24-28 with every reference"
  - "AGENTS.md section 9 and 16 updates, overview rows, traceability rows"
affects: [QD-118 plans 04 onward (every later plan adds to a package that builds, packs, installs and is checked)]

actuals:
  tokens: 5700
  tasks: 3
  commits: 3
plan_head_before: 180ef680f75e089969a552f75a0ec8c0f8f85244
plan_head_after: 5a3a9d7bc09b8f6a23036d29c5f9b8c423f466eb

tech-stack:
  added: []
  patterns: ["a new public package registered everywhere at once: graphs, paths, vitest, NAMED_BARRELS, fixed group, fence paths, mutation chain with its DoD row"]

key-files:
  created:
    - packages/effect-ui/package.json
    - packages/effect-ui/tsconfig.json
    - packages/effect-ui/tsconfig.src.json
    - packages/effect-ui/vitest.config.ts
    - packages/effect-ui/README.md
    - packages/effect-ui/src/Subject.ts
    - packages/effect-ui/src/index.ts
    - packages/effect-ui/test/surface.test.ts
    - packages/effect-ui/test/Subject.test.ts
    - stryker.effect-ui.mjs
    - .changeset/effect-ui-binding.md
  modified:
    - tsconfig.json
    - tsconfig.build.json
    - tsconfig.base.json
    - vitest.config.ts
    - pnpm-lock.yaml
    - scripts/check-house-style.mjs
    - scripts/check-package-install.mjs
    - scripts/lib/extract-code-fences.mjs
    - .changeset/config.json
    - package.json
    - spec/process/definitions-of-done.md
    - .github/workflows/check.yml
    - AGENTS.md
    - spec/overview.md
    - spec/behaviors/35-effect-ui.md
    - spec/traceability.md
    - spec/README.md
    - spec/roadmap.md
    - spec/decisions/059-a-gate-runs-where-its-toolchain-runs.md
    - README.md
    - CONTRIBUTING.md

key-decisions:
  - "SubjectState is exactly the locked shape (UndefinedOr of Struct { key: SubjectKey, subject: Option(Redacted(AuthSubjectWire)) }); the Redacted-in-Model prototype may change it in its own plan"
  - "The package README is written in Task 2, not Task 3: the package-install gate refuses a manifest whose files list names a README that is not in the tarball"
  - "stryker.effect-ui.mjs is appended to the mutation chain after stryker.react.mjs, so it is step 23 and the website, publish-status and self-test steps become 24-28"

requirements-completed: [EUI-02]

coverage:
  - id: D1
    description: "@qadi/effect-ui scaffold: manifest, graphs, paths, vitest project, one named-barrel export SubjectState with its two tests"
    requirement: EUI-02
    verification:
      - kind: unit
        ref: "pnpm vitest run --project effect-ui (2 files, 3 tests pass)"
        status: pass
      - kind: other
        ref: "pnpm typecheck; node scripts/check-house-style.mjs (711 files clean); pnpm spec:api (993 exports, 10 packages)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Registrations: package-install consumer, fixed group, fence paths, changeset, mutation config and chain, DoD row 23 with later rows renumbered"
    requirement: EUI-02
    verification:
      - kind: other
        ref: "pnpm spec:package (10 packages pack, resolve and authorize, 571 runtime exports); node scripts/check-dod-table.mjs (28 steps match, 211 references resolve); pnpm spec:publish; node scripts/check-doc-examples.mjs (126 blocks)"
        status: pass
    human_judgment: false
  - id: D3
    description: "AGENTS.md section 9 and 16, README, records; merge gate green"
    requirement: EUI-02
    verification:
      - kind: other
        ref: "bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0); node scripts/spec-revise.mjs --check; pnpm check:pr (exit 0)"
        status: pass
    human_judgment: false
  - id: D4
    description: "stryker.effect-ui.mjs scores the three files it names"
    verification: []
    human_judgment: true
    rationale: "Reading.ts, PageState.ts and DecisionBatcher.ts do not exist yet; pnpm mutation first runs this config when they do, at the phase's last plan. Only its shape and its DoD break threshold are checked now."
duration: 17min
completed: 2026-12-03
status: complete
---

# Phase QD-118 Plan 03: The package scaffold Summary

**`@qadi/effect-ui` 0.12.0 exists with one real export, `SubjectState`, a named barrel, a peer `effect ~4.2.0` through `catalog:peerUi`, both project graphs, a 90% coverage floor, and gates 13 and 14 plus the mutation chain reading it from the first commit.**

## Performance

- **Duration:** 17 min
- **Started:** 2026-12-03T10:05:43Z
- **Completed:** 2026-12-03T10:22:20Z
- **Tasks:** 3
- **Files modified:** 32 (11 created, 21 modified)

## Accomplishments

- Package: `package.json` (exports has only `.`, version `0.12.0`, peer `catalog:peerUi`, dependency `@qadi/core` `workspace:^`, dev `effect` `catalog:`), `tsconfig.json`, `tsconfig.src.json` (referencing core), `vitest.config.ts`, `README.md`, `src/Subject.ts`, `src/index.ts`, `test/surface.test.ts`, `test/Subject.test.ts`.
- Root registrations: `tsconfig.json`, `tsconfig.build.json`, `tsconfig.base.json` `paths`, `vitest.config.ts` (coverage exclude of the barrel and a 90% threshold on `packages/effect-ui/src/**`), `NAMED_BARRELS`, `PACKAGE_PATHS`, the changeset `fixed` group, `.changeset/effect-ui-binding.md`.
- Mutation: `stryker.effect-ui.mjs` (80% break on `Reading.ts`, `PageState.ts`, `DecisionBatcher.ts`), `mutation` runs it, DoD row 23, upload path and counts in `check.yml`.
- AGENTS.md section 9 names the package among the named barrels and the surface-tested packages (five), section 16 says "currently nine".

## Evidence

Lockfile diff summary (`git diff --stat pnpm-lock.yaml`): `pnpm-lock.yaml | 22 ++++++++++++++++++++++`, one new importer `packages/effect-ui`, zero `+.*resolution:` lines (acceptance count `0`), no new package resolution.

Package-install consumer line added (`scripts/check-package-install.mjs`):

```
expect("effect-ui subject state not yet known", Schema.is(SubjectState)(undefined), true);
```

`pnpm spec:package`: `package-install: 10 package(s) pack, resolve and authorize (571 runtime export(s))`.

`pnpm check:pr` last lines (`reports/118-03-check-pr.log`):

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

## Task Commits

1. **Task 1: scaffold with SubjectState (tracer)** - `6133b9a7` (feat)
2. **Task 2: pack, fix, fence and mutate** - `38474438` (build)
3. **Task 3: AGENTS.md, README, records** - `5a3a9d7b` (docs)

Trailer check printed `1` after each commit. Tracer gate: Task 1's `<verify>` (vitest, typecheck, house-style, `pnpm spec:api`, `spec-revise --check`) passed end to end before Task 2 started.

## Decisions Made

See `key-decisions`. Records cite ADR-QD-230, BEH-QD-889/890 and CCR-QD-511 only.

## Deviations from Plan

**1. [Rule 3 - Blocking] README written in Task 2, not Task 3**
- **Found during:** Task 2 (`pnpm spec:package`: `"files" lists README.md, which is not in the tarball`)
- **Fix:** `packages/effect-ui/README.md` created in the Task 2 commit; Task 3 did not need to touch it.
- **Committed in:** `38474438`

**2. [Rule 3 - Blocking] The step renumbering reached files outside the plan's list**
- **Found during:** Task 2 (`node scripts/check-dod-table.mjs`: six stale references after row 23 was inserted)
- **Fix:** `spec/roadmap.md` (twenty-eight steps; steps 24-25, 27, 28), `spec/decisions/059-a-gate-runs-where-its-toolchain-runs.md` (gate 25), `README.md` ("all twenty-eight gates"), `CONTRIBUTING.md` (merge gate 26), a comment in `scripts/check-house-style.mjs` (step 25, no rule or budget touched), `check.yml` comments (eight suites, steps 16-23, step 25). The three spec documents were revised with `spec-revise.mjs`. The plan's "every prose reference to those steps anywhere `check-dod-table.mjs` reads" covers all of them.
- **Committed in:** `38474438`

**3. Note: acceptance count** `grep -c "stryker run stryker.effect-ui.mjs" spec/process/definitions-of-done.md` prints `2` (the table row, and the new Change History entry that quotes the command), not the `1` the criterion states; `package.json` prints `1`. The table row exists once.

**Total deviations:** 2 auto-fixed (Rule 3), 1 note. **Impact:** none on the contract; no existing expectation, budget row, rule or plant changed beyond the new-package rows and the renumbering the plan itself asked for.

## Issues Encountered

- First `pnpm check:pr` run failed one unrelated test, `packages/predicate-sql/test/EngineAgreement.test.ts` "policies with a deny row that cannot be established agree with evaluate" (30 s timeout under whole-workspace load). `pnpm vitest run --project predicate-sql` passes alone (4 files, 106 tests) and the second `pnpm check:pr` exited 0; nothing in this plan touches that package. Not fixed (out of scope).
- `actuals.tokens` is chars/4 over the added lines excluding the long `spec-revise` history rows; an approximate figure.

## Known Stubs

None. `stryker.effect-ui.mjs` names three files that later plans create (recorded in its header doc and in D4 of the coverage block).

## Threat Flags

None. T-118-07/08/09 hold: gate 14 packs with pnpm and passes, `exports` has only `.`, the lockfile diff adds no `resolution:` line; no third-party package was added.

## Next Phase Readiness

- Later plans add modules under `packages/effect-ui/src`, a line in `src/index.ts`, a row in `spec/overview.md` and a line in `test/surface.test.ts`; `.changeset/effect-ui-binding.md` is extended, never a second file.
- `pnpm mutation` (the orchestrator's full `pnpm check`) first runs `stryker.effect-ui.mjs` once `Reading.ts`, `PageState.ts` and `DecisionBatcher.ts` exist.

## Self-Check: PASSED

Created files exist; commits `6133b9a7`, `38474438`, `5a3a9d7b` are ancestors of HEAD; `pnpm check:pr` exit 0; `spec-revise --check` and `verify-traceability --strict` pass.

---
*Phase: QD-118-binding*
*Completed: 2026-12-03*
