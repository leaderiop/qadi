---
phase: QD-99-the-review-s-small-finds
plan: 11
subsystem: core
tags: [fixture-judgement, pick, port-description, tstyche, gate-14, seen-failing, revert]
status: complete

requires:
  - phase: QD-99-the-review-s-small-finds
    provides: "99-check.mjs scratch, seen-failing, variant, evidence, members, proof, circular, revert, rows and net-held modes (99-03, 99-04); 99-ROWS.md (99-05); 99-earlier-checks.mjs (99-06); the 99c, 99b, 99a and 99d commits (99-07 to 99-10)"
provides:
  - "FixtureJudgementMembers.tst.ts: six toBe pins that each fixture judgement's ask, each port's leafName and signatureOutcomeOf take the written-out Pick of the members the judgement reads guarded"
  - "askedActed, signatureAsks.HasSignature, both descriptions' ScopedName and signatureOutcomeOf typed by Pick; both judgements pass their guarded members, with no leaf copy and no _tag literal"
  - "Gate 14's packed consumer calls decisionHistoryPort.asks.HasActed and signatureHistoryPort.asks.HasSignature with members read off a built leaf"
affects: [99-12, 99-13, 99-14, 99-15]
requirements-addressed: [WX-03, WX-04, WX-05, WX-06]
requirements-completed: []

actuals:
  tokens: 6200
  tasks: 3
  commits: 3
plan_head_before: a4e95ff540b6093ddda17c2f92567b0434e4746a
plan_head_after: 8ee276f65f96deb2026481f0a7d13663678bf5b6

tech-stack:
  added: []
  patterns:
    - "A parameter typed by the built-in Pick of exactly the members read, so the value a guarded read built is the argument and a member read beyond it is a compile error"

key-files:
  created:
    - packages/core/test/FixtureJudgementMembers.tst.ts
    - .planning/phases/QD-99-the-review-s-small-finds/99-11-SUMMARY.md
  modified:
    - packages/core/src/DecisionHistory.ts
    - packages/core/src/SignatureHistory.ts
    - packages/core/src/SignatureMatch.ts
    - scripts/check-package-install.mjs
    - .planning/phases/QD-99-the-review-s-small-finds/99-ROWS.md
    - .planning/phases/QD-99-the-review-s-small-finds/99-COMMITS.md
    - .planning/phases/QD-99-the-review-s-small-finds/99-RED-EVIDENCE.md

key-decisions:
  - "The RED pins live in one new file, RED_TYPE_FILE, with one describe and six toBe tests; the leaf types come from ../src/Policy.ts' LeafPolicy, as every core type test imports from ../src and none from @qadi/core"
  - "The fields-read variant reads leaf.fields inside the event expression, so the only error is TS2339 against the Pick and not an excess property on the query"
  - "No Effect-native module applies beyond what is there: Result.all over readGuarded is already the guarded read, and effect/Struct's pick reads members unguarded (ruled out in the decision)"

coverage:
  - id: D1
    description: "Each fixture judgement's ask, each port's leafName and signatureOutcomeOf take only the members the judgement reads guarded"
    requirement: WX-06
    verification:
      - kind: other
        ref: "node scripts/run-tstyche.mjs packages/core/test/FixtureJudgementMembers.tst.ts"
        status: pass
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs evidence --plan 11 members-red scope-dropped fields-read"
        status: pass
    human_judgment: false
  - id: D2
    description: "The two leaf copies built with a _tag literal are gone; the judgements pass their guarded members; every runtime row holds"
    requirement: WX-05
    verification:
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs members"
        status: pass
      - kind: unit
        ref: "pnpm exec vitest run --project core (95 files, 3246 tests)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The widened public port values compile for a members-only call from the packed package"
    requirement: WX-03
    verification:
      - kind: integration
        ref: "node scripts/check-package-install.mjs"
        status: pass
    human_judgment: false
  - id: D4
    description: "Each of the five sub-plans reverts alone at the last code commit"
    requirement: WX-04
    verification:
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs evidence --plan 11 revert-99e revert-99d-after-99e revert-99a-after-99e revert-99b-after-99e revert-99c-after-99e"
        status: pass
    human_judgment: false

duration: 18min
completed: 2026-11-30
---

# Phase 99 Plan 11: Each fixture judgement asks its port with the members it read Summary

**The acted and signature asks, both ports' `leafName` and `signatureOutcomeOf` now take a `Pick` of exactly the leaf members the fixture judgement reads guarded. Each judgement passes its `members` value straight through. The two leaf copies built with a `_tag` literal are deleted, and with them the two StringLiteral survivors Phase 98 carried. Gate 14's packed consumer shows that a members-only call compiles from the package.**

## Performance

- **Duration:** about 18 min
- **Started:** 2026-11-30T02:04:31Z
- **Completed:** 2026-11-30T02:22:44Z
- **Tasks:** 3
- **Commits:** 3 (test, refactor, docs)
- **Files modified:** 8

## The tracer (scratch clone of `a4e95ff5`)

Task 2's change, the RED file and the probe were applied to a scratch clone of HEAD first:

- `pnpm exec tsc -b tsconfig.json` (with declaration emit) and `pnpm exec tsc -p tsconfig.test.json` both passed.
- `run-tstyche.mjs` passed both passes over 90 files. The RED file was green there, 6 of 6.
- The core project ran 95 files and 3246 tests, all green.
- A throwaway members-only call compiled on the changed clone. With the base `src` restored it failed: TS2741 (`Property '_tag' is missing`) on the signature ask, and TS2345 on the acted ask (its parameter is a union of two leaves).

## The RED pins (test commit `7af98239`)

- `FixtureJudgementMembers.tst.ts` has one `describe` and six `toBe` tests, one each for:
  - `asks.HasActed`'s first parameter
  - `asks.HasNotActed`'s first parameter
  - `decisionHistoryPort.leafName`'s first parameter
  - `asks.HasSignature`'s first parameter
  - `signatureHistoryPort.leafName`'s first parameter
  - `signatureOutcomeOf`'s first parameter
- Each pin compares against a written-out `Pick`, so there is no negative pin and `NOT_CALLABLE_PIN_BUDGET` does not move.
- On the base all six fail (`members-red`). The test commit's proof ran tstyche over every walked file except this one. House style counts 90 type-test files: the base had 88, and plan 08 and this plan added one each.
- The seven titles are listed in `99-ROWS.md`'s `## Added titles`.

## The refactor (commit `fa4f4053`)

- **`DecisionHistory.ts`:**
  - `askedActed` takes `Pick<LeafOf["HasActed"] | LeafOf["HasNotActed"], "event" | "scope">`.
  - The description's `ScopedName` takes the same `Pick`.
  - `const read: LeafOf["HasActed"] = { _tag: "HasActed", ...members };` is deleted. `members` goes to `asks.HasActed`, `leafName` and `requireResourceId`.
- **`SignatureHistory.ts`:** the same change, with `Pick<LeafOf["HasSignature"], "meaning" | "signerRole" | "scope">`. `members` also goes to `signatureOutcomeOf(members, rows)`.
- **`SignatureMatch.ts`:** `signatureOutcomeOf` takes `Pick<Extract<LeafPolicy, { readonly _tag: "HasSignature" }>, "meaning" | "signerRole">`. The file adds no import, so `[signature-row-leaf]` holds.
- **Doc comments:** each ask's and `leafName`'s comment now says it takes the leaf's members the judgement reads guarded. Both judgements now say the request is built "from those members", where they said "from that copy".
- **`check-package-install.mjs`:**
  - The consumer imports `decisionHistoryPort`, `signatureHistoryPort` and `type ReadSite`.
  - It calls each ask with members read off a built leaf (`actedAny.event` and `actedAny.scope`; `resourceLeaf.meaning`, `resourceLeaf.signerRole` and `resourceLeaf.scope`) at a `ReadSite` of `alice` and `doc-1`.
  - It checks that the acted request asks about `"approved"` and that the signature request's meaning is `"approved"`.
- **Gates.** All of these passed:
  - `pnpm typecheck` and both tstyche passes (90 files, RED file included).
  - The core project: 95 files and 3246 tests.
  - House style: 666 files clean.
  - `pnpm circular`.
  - Gate 14.
  - The phase judges `members` (refactor stage), `scan-ids`, `scan-forbidden`, `net-held` and `budgets`.
  - The proof: all 11 steps. Vitest ran 275 files and 6443 tests, tstyche 506 passed, api-surface stayed at 946, package-install passed and the surface was equal.
- **Held files.** No existing core test file was edited (`net-held`).
- The acceptance grep for `_tag: "HasActed", ...members` and its signature twin prints nothing.

## Task 3's variants and reverts (`99-RED-EVIDENCE.md` `## Plan 11`)

| Token | Edit on a clone of HEAD | Command | Outcome |
| ----- | ----------------------- | ------- | ------- |
| scope-dropped | `actedOutcomeFromEvents`' `Result.all` reads `event` alone | `pnpm exec tsc -b tsconfig.json` | exit 2, TS2741 `Property 'scope' is missing` at the ask and at `leafName` |
| fields-read | `askedActed` reads `leaf.fields` | `pnpm exec tsc -b tsconfig.json` | exit 2, TS2339 `Property 'fields' does not exist on type 'Pick<…>'` |
| revert-99e | `revert --subplan 99e` | | its 2 code commits revert alone; core tests and typecheck green |
| revert-99d-after-99e | `revert --subplan 99d` | | 2 code commits; devtools green |
| revert-99a-after-99e | `revert --subplan 99a` | | 3 code commits; devtools green |
| revert-99b-after-99e | `revert --subplan 99b` | | 3 code commits; react green |
| revert-99c-after-99e | `revert --subplan 99c` | | 2 code commits; react green |

**Earlier phases measured on the landed commits, for plan 15's reconcile.** The ledger was not edited.

- `7af98239` still shows 15 differences. It carries the 99-10 fifteen, and one of them changed its text: `98-check.mjs rows --close` (still exit 1) now names first the title the new file gained, which `98-ROWS.md` does not list.
- `fa4f4053` adds no difference. Every Phase 97 and Phase 98 run that reads the three source files matches the row its move predicts.
- **Known window:** `97-check.mjs records --close` fails on `pnpm spec:verify:strict` because the CCR-QD-491 register row is added in plan 13. This is the only spec failure.

After the docs commit, these all pass: `proof` (12 code commits), `circular` (12 commits, 244 files, no cycle), `budgets`, `rows`, `net-held`, `unchanged`, `scan-ids`, `scan-forbidden`, `members`, `trailers`, `stray`, `evidence --plan 11 …`, `scratch-clean` and `scratch-clean --check`. The tree is clean.

## Task Commits

1. **Task 1: the RED type pins**: `7af98239` (test)
2. **Task 2: the asks take the `Pick`; the gate-14 probe**: `fa4f4053` (refactor)
3. **Task 3: the proof**: `8ee276f6` (docs)

## Deviations from Plan

**1. [Import] The leaf types come from `../src/Policy.ts`, not `@qadi/core`**
- The plan named the leaf types "from `@qadi/core`". No core test imports its own package by name; every one imports from `../src`.
- The pins read `LeafPolicy` from `../src/Policy.ts`. The type is the same one the barrel exports.

**2. [Ledger] The `describe` title is listed with the six test titles**
- This matches how plan 08 listed `HydrationVocabulary.tst.ts`. `rows` passes.

**3. [Evidence] The acted ask fails on the base with TS2345, not TS2741**
- On the base, the members-only call to the acted ask fails with TS2345, because its parameter is a union of two leaves. The signature ask fails with TS2741, as the plan says.
- The probe and the RED pins hold either way.

**4. [Order] The `## Plan 11` heading was added before `seen-failing`**
- The `circular --record` line came first and landed under `## Plan 10`'s blocks.
- The `## Plan 11` heading was inserted above it, so every Plan 11 record sits under its own heading.

**Total deviations:** 4: an import path, a ledger row, an evidence note and an ordering note. There was no auto-fix and no stop condition.

## Next Phase Readiness

Ready for 99-12. The core changeset needs to say the asks' and `leafName`'s parameters on `decisionHistoryPort` and `signatureHistoryPort`, and `signatureOutcomeOf`'s, now accept the members a judgement reads, with "No export changes." Plan 14 can judge the two carried survivors as gone, because their lines are deleted. `pnpm spec:verify:strict` stays red until plan 13 adds the CCR-QD-491 row.

## Self-Check: PASSED

- Files: `FixtureJudgementMembers.tst.ts`, `99-11-SUMMARY.md` and the modified source, script and ledger files exist.
- Commits: `7af98239`, `fa4f4053` and `8ee276f6` are ancestors of HEAD.
- Judges at HEAD: `members`, `proof`, `circular`, `budgets`, `rows`, `net-held`, `unchanged`, `scan-ids`, `scan-forbidden`, `trailers`, `stray` and `evidence --plan 11 …` all pass.
