---
phase: QD-119-example-app
plan: 01
subsystem: examples
tags: [effect-ui, newsroom, workspace-member, definePolicies, vitest]

requires:
  - phase: QD-118-effect-ui-binding
    provides: "@qadi/effect-ui as built (consumed by later plans, not yet imported here)"
provides:
  - "examples/effect-ui-newsroom: the private workspace member @qadi/example-effect-ui"
  - "the one attribute-only definePolicies catalog (readArticle, editArticle, publishArticle, publishWithSignOff)"
  - "200 deterministic article fixtures, three named fixtures and the CANARY sentinel"
  - "a persona-by-policy truth table evaluated through @qadi/core"
affects: [QD-119-02, QD-119-03, QD-119-04, QD-119-05, QD-119-06, QD-119-07, QD-119-08, QD-119-09]

plan_head_before: dded0deb37ab8a5d966d42d31258a3e16d89843c
plan_head_after: 7c7c76c1eda0370a39d8efbecf3d1b669d26eabf

actuals:
  tokens: 4800
  tasks: 2
  commits: 2

tech-stack:
  added: ["no new package: one importer in pnpm-lock.yaml, every dependency already resolved"]
  patterns:
    - "standalone tsconfig consuming packages/*/lib through exports maps"
    - "a catalog evaluated by core's evaluate under currentSubjectLayer over EvaluationServicesNone"

key-files:
  created:
    - examples/effect-ui-newsroom/package.json
    - examples/effect-ui-newsroom/tsconfig.json
    - examples/effect-ui-newsroom/vitest.config.ts
    - examples/effect-ui-newsroom/src/domain/users.ts
    - examples/effect-ui-newsroom/src/domain/articles.ts
    - examples/effect-ui-newsroom/src/domain/policies.ts
    - examples/effect-ui-newsroom/test/Catalog.test.ts
  modified:
    - pnpm-lock.yaml

key-decisions:
  - "Persona is a closed Schema.Literals(editor | reporter | reader); the cookie and the picker carry a persona, never a subject id"
  - "A policy reads an article through attributesOf (authorId, desk, status), never its body, so the canary has no path into a decision"
  - "The staff authors other than nadia (karim, lina, samir, rana) are no demo user; the generator's desk, status and author periods (3, 4, 5) are coprime so every combination occurs across the 200"

requirements-completed: []

duration: 12min
completed: 2026-12-03
status: complete
---

# Phase QD-119 Plan 01: Example app scaffold and catalog Summary

**A private `@qadi/example-effect-ui` workspace member with a four-policy attribute-only newsroom catalog, 200 deterministic article fixtures, and every persona's answer under every policy pinned through `@qadi/core`'s `evaluate`.**

`requirements-completed` is empty on purpose: EXAPP-01 and EXAPP-03 are still declared by later plans of this phase, so none is marked complete here.

## Performance

- **Duration:** 12 min
- **Started:** 2026-12-03T22:40Z
- **Completed:** 2026-12-03T22:52Z
- **Tasks:** 2
- **Files modified:** 8 (7 created, `pnpm-lock.yaml` edited)

## Accomplishments

- `examples/effect-ui-newsroom` is a workspace member (`private`, `0.0.0`, standalone `tsconfig.json`, own `vitest.config.ts` named `example-effect-ui`) that resolves `@qadi/*` through their `exports` maps against the emitted `lib/`.
- Lockfile `packages:` entries: **1088 before, 1088 after**. The `examples/effect-ui-newsroom:` importer count went 0 to 1. The diff is 43 added lines and nothing removed (see Deviations for the one line pnpm rewrote and I restored).
- The catalog (`definePolicies`): `readArticle`, `editArticle`, `publishArticle`, `publishWithSignOff` (an editor's allow carrying one binding, non-advisory obligation). No port leaf.
- Exported named fixtures from `src/domain/articles.ts`: `karimPoliticsDraft` (`a-007`), `nadiaCanaryDraft` (`a-042`, body holds `CANARY`), `longTitleArticle` (`a-099`, title over 120 characters), plus `CANARY`, `articles`, `buildArticles`, `findArticle`, `attributesOf`, `ARTICLE_STATUSES`.
- `test/Catalog.test.ts` has 6 `it.effect` tests: the tracer, one table-driven test per policy over the editor, the reporter, the reader and `anonymous` (the two row policies over all 200 articles), and the fixture test.

## Task Commits

1. **Task 1 (tracer): the member and its catalog** - `7266a320` (feat)
2. **Task 2: every persona against every policy, and the named fixtures** - `7c7c76c1` (test)

**Plan metadata:** recorded by the `docs(119-01)` commit that adds this file.

Tracer feedback gate: the tracer's `<verify>` was automated-only and ran green end to end (root `pnpm typecheck`, the example's typecheck, the one test, `oxlint`), so expansion went ahead.

## TDD Gate Compliance

Task 2 is `tdd="true"`. Its RED could not fail: **no `feat(119-01)` commit follows a RED `test(119-01)` commit for the fixtures**, and the RED test commit is green on arrival.

- Why: Task 1 owns `src/domain/articles.ts`, and the 200-fixture generator needs the three named ids fixed to be deterministic, so the named fixtures and `CANARY` were written in Task 1. The plan's RED ("see the fixture test fail") therefore met the fail-fast rule "unexpected GREEN in the RED phase", and I investigated rather than faking a failure.
- Evidence the tests are not vacuous: four mutations, each reverted with `git checkout -- <file>`, each failed exactly the one targeted test. (1) `editArticle` without the desk clause failed the edit test; (2) the sign-off obligation made advisory failed the sign-off test; (3) `CANARY` placed in every generated title failed the fixture test; (4) `readArticle` without the published branch failed the read test.
- Semantic assessment: the intended behavior exists and is pinned. The only gap against the template is the missing red-then-green commit pair, which is flagged here.

## Files Created/Modified

- `examples/effect-ui-newsroom/package.json` - private member; deps `@qadi/core`, `@qadi/http`, `@qadi/effect-ui`, `effect`, `@effect/platform-node`; the full devDependency list (`@qadi/testing`, `@effect/vitest`, `happy-dom`, `typescript`, `vitest`, `vite` 8.1.5, `@playwright/test` 1.65.0, `@types/node`); scripts `typecheck` and `test` only.
- `examples/effect-ui-newsroom/tsconfig.json`, `vitest.config.ts` - standalone, as the Next.js newsroom's, reworded for Vite.
- `src/domain/users.ts` - `Persona`, `DemoUser`, `userOf`, `users`, `anonymousSubject`.
- `src/domain/articles.ts` - the fixtures and `attributesOf`.
- `src/domain/policies.ts` - the catalog.
- `test/Catalog.test.ts` - the truth table.
- `pnpm-lock.yaml` - one importer.

## Decisions Made

- `Persona` is derived with `Schema.Literals` and `users` from `Persona.literals`, so the picker's order and the closed union are one definition.
- `attributesOf` is the only way an example policy sees an article. The canary stays out of every decision input by construction, which is what the later canary tests rely on.
- The sentinel string was chosen by me and is named by symbol only.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Reverted a snapshot re-resolution pnpm made during install**
- **Found during:** Task 1 (`pnpm install`)
- **Issue:** besides adding the importer, `pnpm install` rewrote one snapshot line, `@rolldown/binding-wasm32-wasi@1.1.5`'s `@napi-rs/wasm-runtime` from `1.2.4(...)` to `1.2.7(...)`. Both versions were already in the lockfile, so `packages:` stayed at 1088, but it changed a locked resolution the run rules forbid.
- **Fix:** restored the one line to `1.2.4(@emnapi/core@1.11.1)(@emnapi/runtime@1.11.1)` and re-ran `pnpm install --frozen-lockfile`, which passes with no further change.
- **Files modified:** `pnpm-lock.yaml`
- **Verification:** `git diff --stat pnpm-lock.yaml` is 43 insertions and 0 deletions.
- **Committed in:** `7266a320`

**2. [Plan wording] Co-author trailer**
- The plan text names `Claude Opus 5.5`; the orchestrator's run rules and the session attribution say `Claude Sonnet 5.5`. I followed the orchestrator. Every commit of this plan prints `1` for the trailer check.

**Total deviations:** 1 auto-fixed (Rule 3), 1 instruction conflict resolved in favour of the orchestrator, 1 TDD gate note above.
**Impact on plan:** none on scope.

## Issues Encountered

None beyond the above. `pnpm check:pr` passed on the first run.

## Verification

- `pnpm typecheck`, `pnpm --filter @qadi/example-effect-ui typecheck`, `pnpm --filter @qadi/example-effect-ui test` (6 passed), `pnpm exec oxlint examples/effect-ui-newsroom` (exit 0).
- Acceptance greps: name `1`, `"private": true` `1`, `examples/effect-ui-newsroom:` in the lockfile `1` (baseline `0`), `definePolicies(` `1`, `export const CANARY` `1`, `it.effect(` count `6`.
- Nothing under `packages/` changed between `dded0deb` and `HEAD` (count `0`). Base commit: `dded0deb37ab8a5d966d42d31258a3e16d89843c`.
- `pnpm check:pr` (foreground, `reports/119-01-check-pr.log`), last lines:

```
[run-check 18/18] pnpm surface:self-test
surface-diff self-test: 25 passed
run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

Single run; the known `EngineAgreement` flake did not occur. Step 13, `pnpm example`, ran green with the new member in the workspace (it is not yet wired into it, which is a later plan).

## Known Stubs

None.

## Threat Flags

None. The only trust boundary is `pnpm install`, mitigated as the plan says: no package entered the lockfile.

## Next Phase Readiness

Plan 02 can import `catalog`, `userOf`, `articles`, `attributesOf` and the named fixtures. `lib/` of `@qadi/effect-ui` and `@qadi/http` resolves through the member's dependencies; none of their names has been exercised from here yet, so the A-for-B adoption probe (first test of the plan that builds the app) is still ahead.

## Self-Check: PASSED

- Created files exist (7 under `examples/effect-ui-newsroom/`) and both commits `7266a320` and `7c7c76c1` are ancestors of `HEAD`.

---
*Phase: QD-119-example-app*
*Completed: 2026-12-03*
