---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
plan: 01
subsystem: testing
tags: [stryker, mutation, scorer, base-record, core, devtools]

requires:
  - phase: QD-96-gate-kind-facts-live-beside-gatekind
    provides: the two-group scratch-config mutation scorer this one is ported from
provides:
  - "97-mutation.mjs: the phase scorer (two packages, two groups, close/compare/coverage/landed modes, self-test of 188 planted cases)"
  - "97-mutation-base.json: the mutation base of the five core row files and Remedies.ts, measured on the unchanged tree"
affects: [97-02, 97-03, 97-09, 97-12, 97-17, 97-18]

phase_base: cdb174c98b37620bcb9351b84a64e6c82e8a6446
plan_head_before: cdb174c98b37620bcb9351b84a64e6c82e8a6446
plan_head_after: 1f766185d5fd47e9b24a0de226439e6709bcdab7
base_record: "1f766185 docs(97-01): record the mutation base"

actuals:
  tokens: 31000
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["scratch Stryker config spreading the committed config, one fixed template per package, hashed in EXACT", "static group pooled across the files a move shuffles rows between"]

key-files:
  created:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-mutation.mjs
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-mutation-base.json
  modified: []

key-decisions:
  - "config_sha is an object per package (core, devtools), because each package has its own fixed template naming its committed configuration"
  - "close_clean is computed from the measured base (a file with no open mutant in either group) and stored in the record; compare reads it from there"
  - "an EQUIVALENT entry is stale only when it matches no open mutant in either group of its package, so an entry only the static group shows is allowed"
  - "the pooled static score drops EQUIVALENT-explained Survived and NoCoverage mutants from the valid count on both sides, so naming an equivalent mutant does not read as a fall"

requirements-completed: []
requirements-addressed: [WX-05]

duration: 25 min
completed: 2026-11-28
status: complete
---

# Phase 97 Plan 01: the mutation base and its scorer Summary

**The phase scorer (`97-mutation.mjs`, two packages by two groups, pooled static comparison, added-line rule) and the mutation base of `SignatureMatch.ts`, `LeafNeeds.ts`, `SignatureHistory.ts`, `DecisionHistory.ts`, `PortAccess.ts` and `Remedies.ts`, measured on the unchanged tree and committed first.**

## Accomplishments

- Ported the phase 96 scorer: scratch configs (one fixed template per package, sha256 in `EXACT`) spread `stryker.config.mjs` or `stryker.devtools.mjs` and override only `mutate`, `ignoreStatic` and the report path; `run`, `record`, `check base`, `compare`, `coverage`, `landed` and `--self-test` modes. Neither committed Stryker config was edited.
- The deltas from 96: two packages; the core static group compared pooled over five files; `MUST_KILL_AT_CLOSE` replaced by the rule that a Survived, NoCoverage or Timeout mutant on a line added or changed since `phase_base` fails the static close unless `EQUIVALENT` names it; `close_clean` computed at the base; `EQUIVALENT` empty.
- Measured the base in a scratch clone of HEAD with four Stryker runs, one after the other; `check base` passed before the commit and `landed base` passes after it.
- The self-test (188 planted cases, reading no real constant but the shape of the package table) passes; oxlint is clean.

## base_record

`phase_base` is `cdb174c98b37620bcb9351b84a64e6c82e8a6446` (a descendant of `76eef07c`, nothing outside `.planning/` differs). The record is committed as `1f766185 docs(97-01): record the mutation base`, a child of `phase_base`, holding exactly the scorer and its record, with the one trailer.

| Package | File | Group | Killed | Survived | NoCoverage | Timeout | Ignored | Valid |
| ------- | ---- | ----- | -----: | -------: | ---------: | ------: | ------: | ----: |
| core | SignatureMatch.ts | normal | 14 | 0 | 0 | 0 | 2 | 14 |
| core | LeafNeeds.ts | normal | 73 | 0 | 0 | 0 | 23 | 73 |
| core | SignatureHistory.ts | normal | 109 | 1 | 0 | 0 | 37 | 110 |
| core | DecisionHistory.ts | normal | 64 | 0 | 0 | 0 | 42 | 64 |
| core | PortAccess.ts | normal | 51 | 0 | 0 | 0 | 24 | 51 |
| core | SignatureMatch.ts | static | 16 | 0 | 0 | 0 | 0 | 16 |
| core | LeafNeeds.ts | static | 96 | 0 | 0 | 0 | 0 | 96 |
| core | SignatureHistory.ts | static | 140 | 1 | 0 | 3 | 0 | 144 |
| core | DecisionHistory.ts | static | 97 | 0 | 0 | 6 | 0 | 103 |
| core | PortAccess.ts | static | 74 | 0 | 0 | 1 | 0 | 75 |
| devtools | Remedies.ts | normal | 288 | 0 | 0 | 0 | 65 | 288 |
| devtools | Remedies.ts | static | 353 | 0 | 0 | 0 | 0 | 353 |

(`Valid` counts Killed, Timeout, Survived and NoCoverage; a Timeout is detected, so the static `SignatureHistory.ts` score is 143 of 144, `DecisionHistory.ts` 103 of 103, `PortAccess.ts` 75 of 75.)

Open mutants at the base (the only ones, listed by line text and mutator):

- normal and static: `SignatureHistory.ts:423` `row.resourceId === undefined ? undefined : makeResourceId(row.resourceId),` ConditionalExpression -> `false` (Survived).
- static only, all Timeout: `SignatureHistory.ts:95` `>()("qadi/SignatureHistory") {` StringLiteral -> `""`; `SignatureHistory.ts:283` `method: "signaturesFor",` StringLiteral -> `""`; `SignatureHistory.ts:304` `question: Schema.Struct({` ObjectLiteral -> `{}`; `DecisionHistory.ts:64` `export const ActedResult = Schema.Literals(["Acted", "NotActed", "Unknown"]);` StringLiteral -> `""`; `DecisionHistory.ts:101` `>()("qadi/DecisionHistory") {` StringLiteral -> `""`; `DecisionHistory.ts:113` `scope: Schema.optionalKey(Schema.Literals(["Any", "Resource"])),` StringLiteral -> `""` (two mutants); `DecisionHistory.ts:127` `answer: spanStruct({ answer: Schema.optionalKey(ActedResult) }, { answer: "qadi.answer" }),` ObjectLiteral -> `{}`; `DecisionHistory.ts:173` `const actedServing: PortServingFacet<"DecisionHistory", [query: ActedQuery]> = {` ObjectLiteral -> `{}`; `PortAccess.ts:317` `need: "Always",` StringLiteral -> `""`.

`close_clean` is `SignatureMatch.ts` and `LeafNeeds.ts` (core) and `Remedies.ts` (devtools): the three other core files hold an open mutant at the base and so are not close-clean.

Ignored mutants of the normal group (by file, as mutator kinds): `SignatureMatch.ts` 2 ArrowFunction; `LeafNeeds.ts` 23 (ArrowFunction, ObjectLiteral, StringLiteral, BlockStatement); `SignatureHistory.ts` 37 (StringLiteral, ArrowFunction, ArrayDeclaration, ObjectLiteral); `DecisionHistory.ts` 42 (ArrayDeclaration, StringLiteral, ArrowFunction, ObjectLiteral); `PortAccess.ts` 24 (ArrowFunction, StringLiteral, ObjectLiteral); `Remedies.ts` 65 (ArrowFunction, ObjectLiteral, StringLiteral). Their line text is in `97-mutation-base.json` under `packages.<pkg>.groups.normal.files.<file>.ignoredMutants`.

Measured, not expected: the probe's 440 mutants over the five core files is reproduced exactly (312 valid plus 128 Ignored in the normal group). The static group instruments 434 valid mutants over the five files (the probe stated no figure for it). Wall time was 1 min 24 s for core normal, 6 min 51 s for core static, 53 s for devtools normal and 1 min 16 s for devtools static. The 2441-test figure was not re-measured by this plan.

Unmeasured by this scorer (recorded in `unmeasured_why`): `Walk.ts`, `ScopedLeaf.ts` and (when it changes) `Predicate.ts` (the committed core gate measures them at release PRs), `index.ts` (a barrel), both committed Stryker configs, the test directories and `scripts/check-house-style.mjs`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Pooled static score read an EQUIVALENT-named mutant as a fall**
- **Found during:** Task 2 (self-test)
- **Issue:** naming a new static survivor in `EQUIVALENT` kept it in the valid count, so the pooled score fell and `compare` failed on a mutant the plan says may be named.
- **Fix:** the pooled valid count drops Survived and NoCoverage mutants an `EQUIVALENT` entry explains, on both sides; self-tested both ways.
- **Files modified:** `97-mutation.mjs` (before its commit)
- **Commit:** 1f766185

**2. [Rule 2 - Missing] `equivalentReasons` takes both groups' maps**
- **Found during:** Task 2
- **Issue:** the 96 form required an entry to match in both groups; a module-scope mutant only the static group shows would always read stale.
- **Fix:** an entry is stale only when it matches no open mutant in either group of its package; an entry naming a file outside the measured set also fails.
- **Commit:** 1f766185

Total deviations: 2 auto-fixed, both inside the scorer before its commit. Impact: none on the base record.

### Plan wording kept as written, noted for later plans

- `compare` was smoke-tested against a close planted from the real base (equal close passes; one killed fewer with a new Survived mutant fails). The coverage mode (plan 02) and the `landed close`/`coverage-close` modes (plans 17 and 18) are covered by the self-test's pure judges only; the coverage run itself is first exercised by plan 02.
- Task 1 and Task 2 share one commit by the plan's own design (the scorer and its record are the commit's exactly two paths); the Task 2 modes were written before the first commit, so the scorer was complete when `landed base` ran.

## Threat Flags

None. No network, auth or file-access surface outside scratch directories under `$TMPDIR/qd97`.

## Known Stubs

None.

## Heads-up for plan 17

The static group's base holds ten Timeout mutants on module-scope strings and object literals (above). A Timeout counts against close-cleanness and, on a line added or changed by the move, fails the close unless killed or named by `EQUIVALENT`. The acted rows and the new `ACTED_ROWS` table will sit on added lines in `DecisionHistory.ts`, so expect the same kind of Timeout there; plan 17 either kills them with a test or names each with a reason.

## Self-Check: PASSED

- `97-mutation.mjs` and `97-mutation-base.json` exist; `1f766185` is an ancestor of HEAD and is the first plan commit after `phase_base`.
- `node 97-mutation.mjs check base` and `landed base` exit 0; `--self-test` ends `self-test: 188 passed`; oxlint exits 0.
- `stryker.config.mjs` and `stryker.devtools.mjs` are byte-identical to HEAD; no `.stryker-tmp/` or `.vitest/` is left; no scratch file is in the repository.
