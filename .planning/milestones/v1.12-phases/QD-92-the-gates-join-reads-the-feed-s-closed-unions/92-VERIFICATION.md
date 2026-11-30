---
phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions
verified: 2026-11-30T07:58:46Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-01-PLAN.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-01-SUMMARY.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-02-PLAN.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-02-SUMMARY.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-03-PLAN.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-03-SUMMARY.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-04-PLAN.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-04-SUMMARY.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-05-PLAN.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-05-SUMMARY.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-06-PLAN.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-06-SUMMARY.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-07-PLAN.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-07-SUMMARY.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-08-PLAN.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-08-SUMMARY.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-09-PLAN.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-09-SUMMARY.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-10-PLAN.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-10-SUMMARY.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-11-PLAN.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-11-SUMMARY.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-12-PLAN.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-12-SUMMARY.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-13-PLAN.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-13-SUMMARY.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-14-PLAN.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-14-SUMMARY.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-15-PLAN.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-15-SUMMARY.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-16-PLAN.md
  - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-16-SUMMARY.md
  - packages/devtools/src/index.ts
  - packages/devtools/src/model/DockModel.ts
  - packages/devtools/src/model/Gates.ts
  - packages/devtools/src/model/GatesFeed.ts
  - packages/devtools/test/model/DockModel.test.ts
  - packages/devtools/test/model/Gates.join.characterisation.test.ts
  - packages/devtools/test/model/Gates.test.ts
  - packages/devtools/test/model/Gates.tst.ts
covered_digest: "v4:sha256:29bdf58329c233cc8f4b7d72f3f3d4293c39bb74a4f18f39991b8b3015924c17"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  head: f8a950677efdaf572638c4a9e8177be5ac1b00d8
  previous_verified_commit: 79bffcd7
  previous_status: passed
  previous_score: 5/5
  previous_digest: "v4:sha256:378b95f5a2e369f7f75f0fc7e6b811e24e4f095c3211ad8714e5e95241e6717f"
  moved_files:
    - packages/devtools/src/model/GatesFeed.ts
  gaps_closed: []
  gaps_remaining: []
  regressions: []
---

# Phase 92: The gates join reads the feed's closed unions Verification Report

**Phase Goal:** The questions join reads the gates feed's closed unions directly, so the join's input cannot express the impossible "registry guards and registry failure together" state, no "failed wins" precedence is re-checked, and the "unsampled" rule is stated once.
**Verified:** 2026-11-30T07:58:46Z (initially 2026-11-27T06:35:00Z)
**Status:** passed
**Re-verification:** Yes, at HEAD f8a95067 after later phases of the wave moved `GatesFeed.ts` (see the section at the end)

## Goal Achievement

### Observable Truths

| #   | Truth (ROADMAP success criterion) | Status | Evidence |
| --- | --------------------------------- | ------ | -------- |
| 1 | GJOIN-01: a golden written on the phase base pins `joinQuestions` for every input combination; a second base test pins that a status flip with supplied questions publishes nothing | VERIFIED | `Gates.join.characterisation.test.ts` builds `cells` as registries x askeds x supplies x unsampled and asserts `TABLE.length === 96` with unique ids and the `instances` identity (lines 89-91, 542-567). `DockModel.test.ts` gained the row "the poll's status while questions are supplied" asserting the same snapshot reference and no listener call after a `TestClock` flip. 92-check `golden-held`: golden outside its imports is its birth commit's text, so it was green on the base and is unchanged after. Run: 7 files, 155 tests pass. |
| 2 | GJOIN-02: `joinQuestions` takes the snapshot with supplied questions and the folded unsampled flag and decides both reads with exhaustive module-scope matchers; `registryInput`, `askedInput`, `joinInputOf`, optional-field `JoinInput` and "failed wins" are gone | VERIFIED | `Gates.ts` now has `fromRegistry` and `fromAsked`, each `Match.type<...>().pipe(Match.tagsExhaustive(...))` at module scope, and `joinQuestions(sources: JoinSources)`. A grep across `packages/*/src`, `packages/*/test` and `spec/behaviors` for `registryInput\|askedInput\|joinInputOf\|JoinInput\|failed wins` returns nothing. `DockModel.ts` diff deletes the three projections and `JoinKey`, and the store is `key: () => joinSourcesOf(...)`, `compute: joinQuestions`. Behaviour read against the old code case by case (unsampled with Read, Failed and Unhanded; supplied `[]`; registry Failed): identical. |
| 3 | GJOIN-03: the impossible state cannot be written, the `Gates.test.ts` row is now a type pin, siblings keep meaning as `RegistryRead.Failed` rows, the unsampled rule is stated once | VERIFIED | `Gates.tst.ts` (new, 2 negative and 2 positive twin pins; `pnpm test:tstyche` 84 files, 454 passed) pins `RegistryRead.Failed({reason, instances})` as not callable and `joinQuestions({supplied, unsampled: true})` as not callable. `JoinSources` is a two-member union with `supplied` non-empty forcing `unsampled: false`. `Gates.test.ts` rows were moved to `RegistryRead.Failed` and one forged-literal runtime row asserts fail-closed. The rule's clauses live once each in `joinSourcesOf`/`JoinSources`, `fromAsked`, `fromRegistry`, and INV-QD-430 states them. The review's WR-02 caveat (the pin refuses a fresh literal only, not a forged value) is honestly recorded in the pin file and ADR-QD-205, with a runtime row for the forged case. |
| 4 | GJOIN-04: `pnpm circular` clean; the home of the unions recorded with madge verdict; the dock key keeps no optional field and the same snapshot reference when nothing moved | VERIFIED | `pnpm circular` run here: "No circular dependency found" (246 files). `RegistryRead`, `AskedRead`, `GatesSnapshot` moved into `Gates.ts`; `GatesFeed.ts` imports them, and 92-check `gatesfeed-body-held` proves nothing below its import block changed. ADR-QD-205 tabulates three homes with madge text; `92-RED-EVIDENCE.md` holds the scratch-clone probes (a: clean, b: 2 cycles, c: 1 cycle). The key is `JoinSources` with required `supplied` and `unsampled`; the quiet row and `DockModel.test.ts` pin reference stability. Built surface equals the base and gate 13 documents 943. |
| 5 | GJOIN-05: ADR-QD-205, INV-QD-343/357/358, BEH entries, overview rows and barrel groups move together | VERIFIED | `spec/decisions/205-...md` exists with an index entry; dated notes on ADR-QD-162, 169, 185, 198. INV-QD-429 and 430 are written; INV-QD-343/357/358 carry CCR-QD-484 amendments. BEH-QD-796 to 800 and CCR-QD-484 are present across spec (grep counts 12, 7, 5, 6, 11 and 27). `overview.md` rows for `RegistryRead`, `AskedRead` and `GatesSnapshot` name `model/Gates.ts`. `index.ts` regroups the barrel (value group for `./model/Gates.ts`, type group gains `GatesSnapshot`). 92-check `records --close`, `barrel`, `pins` pass. |

**Score:** 5/5 truths verified (0 behaviour-unverified; every behavior-dependent claim is exercised by a passing test)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/devtools/src/model/Gates.ts` | unions, `JoinSources`, `joinSourcesOf`, two matchers, `joinQuestions` | VERIFIED | substantive, wired from `DockModel.ts`, `GatesFeed.ts`, `index.ts` |
| `packages/devtools/src/model/DockModel.ts` | key via `joinSourcesOf`, compute `joinQuestions` | VERIFIED | old projections deleted |
| `packages/devtools/test/model/Gates.join.characterisation.test.ts` | 96-cell golden | VERIFIED | held since birth commit |
| `packages/devtools/test/model/Gates.tst.ts` | two negative type pins with twins | VERIFIED | counted in `NOT_CALLABLE_PIN_BUDGET` and the AGENTS.md table in one commit |
| `spec/decisions/205-...md`, `spec/invariants.md`, `spec/behaviors/28-devtools-screens.md`, `spec/overview.md`, `spec/traceability.md` | records | VERIFIED | present, consistent |
| `.changeset/devtools-gates-join-reads-the-feed.md` | one devtools patch, "No export changes" | VERIFIED | matches wave policy |
| `92-mutation-base.json`, `92-mutation-close.json`, `92-coverage-*.json`, `92-surface-base.json`, `92-RED-EVIDENCE.md`, `92-ROWS.md` | evidence | VERIFIED | `landed close` and `landed coverage-close` pass |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `DockModel.ts` questions store | `Gates.ts` `joinSourcesOf`, `joinQuestions` | derived-store key and compute | WIRED | read in the diff; dock model tests pass |
| `GatesFeed.ts` | `Gates.ts` unions | value import of `AskedRead`, `RegistryRead`, type import of `GatesSnapshot` | WIRED | no cycle (madge) |
| `index.ts` | `Gates.ts` | barrel value and type groups | WIRED | surface equals base; surface pins for `joinQuestions`, `joinSourcesOf`, `JoinSources` stay "not exported" |
| `Gates.ts` | `GatesFeed.ts` / `DiagnosticsFeed.ts` | must not import | NOT PRESENT (correct) | madge clean |

### Data-Flow Trace (Level 4)

| Artifact | Data | Source | Real data | Status |
| -------- | ---- | ------ | --------- | ------ |
| `joinQuestions` output | `feed`, `supplied`, `unsampled` | gates feed snapshot, held reading's questions, `isUnsampled(status)` in `DockModel.ts` | yes | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Join, dock model and lens tests | `pnpm exec vitest run --project devtools` on Gates, DockModel, Lens.adapter, Lens.questions files | 7 files, 155 passed | PASS |
| Type pins | `pnpm test:tstyche` | 84 files, 454 passed, 2 skipped | PASS |
| No cycle | `pnpm circular` | no circular dependency, 246 files | PASS |
| Phase check | `node 92-check.mjs close` | 43 checks pass | PASS |
| Merge gate (minus mutation, per policy) | `pnpm check:pr` | exit 0, 18 of 19 steps, mutation skipped by design | PASS |

### Probe Execution

No conventional `scripts/*/tests/probe-*.sh` are declared by this phase. The phase's own scripts (`92-check.mjs`, `92-earlier-checks.mjs`, `92-mutation.mjs`) were run in the verifier's own process: `92-check.mjs close` exit 0 with 43 checks, including the `92-earlier-checks.mjs` run ("65 runs, all match their rows") and `92-mutation.mjs landed close` and `landed coverage-close`.

### Requirements Coverage

| Requirement | Source Plan | Status | Evidence |
| ----------- | ----------- | ------ | -------- |
| GJOIN-01 | 92-06, 92-07 | SATISFIED | golden of 96 cells plus quiet row |
| GJOIN-02 | 92-08, 92-09 | SATISFIED | matchers over `JoinSources`; old names gone |
| GJOIN-03 | 92-11, 92-13 | SATISFIED | type pins and rule stated once |
| GJOIN-04 | 92-03, 92-08, 92-10 | SATISFIED | madge verdicts recorded, `pnpm circular` clean |
| GJOIN-05 | 92-12, 92-13, 92-14 | SATISFIED | ADR-205, INV-429/430, BEH-796..800, CCR-484, overview |
| WX-01 | 92-16 | SATISFIED for phase 92 | `pnpm check:pr` exit 0 here (mutation is the release-PR step by `AGENTS.md` §15) |
| WX-02 | 92-12..14 | SATISFIED for phase 92 | ADR-QD-205, CCR-QD-484, BEH-QD-796..800, INV-QD-429..430, all inside the reserved ranges; `scan-ids` passes |
| WX-03 | 92-08, 92-11, 92-14 | SATISFIED for phase 92 | surface equals base, gate 13 at 943, overview Source cells, patch changeset with "No export changes" |
| WX-04 | all | SATISFIED for phase 92 | `scan-forbidden` clean over added lines; one budgeted pin row added with its AGENTS.md row in one commit |
| WX-05 | 92-01, 92-15 | SATISFIED for phase 92 | `Gates.ts` 70/70 at base and 67/67 at close (score 1, fall only through removed killed mutants), others held; coverage close landed; `index.ts` listed as unmeasured with reason |
| WX-06 | 92-03, 92-05..07, 92-09, 92-11 | SATISFIED for phase 92 | golden written on base, RED evidence for the join pin and each new check, madge verdict recorded per move |
| WX-07 | all | SATISFIED for phase 92 | `scan-ids` clean; `trailers` pass; no release, publish or push in the history; `config.json` and README modifications in the working tree predate and are outside the phase |

REQUIREMENTS.md rows for all twelve remain "Pending" by the orchestrator's decision (commit 25541118): the WX rows span phases 92 to 99 and the GJOIN rows should be marked by the orchestrator after this verdict. No orphaned requirement: every ID mapped to Phase 92 in REQUIREMENTS.md appears in the plans.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| none | | `TBD/FIXME/XXX`, `switch`, `as`, `any`, `// Stryker disable`, module-scope `let` in changed source | none | `scan-forbidden` passes; source diff read, nothing found |

### Notes and limitations (not blockers)

1. **Earlier-phase history checks cannot run.** 92-04 recorded that v1.11 reached `main` as one squash commit (`bbd3a5c5`), so no earlier `phase_base` is an ancestor of this branch and every history-reading mode only prints the ancestry refusal. This is a genuine, measured limitation of the repository, recorded in the 92-04 SUMMARY and the script header; the modes were dropped rather than recorded as meaningless ledger rows, and the remaining 65 runs all match their rows. Accepted as legitimate.
2. **Type pin covers a fresh literal only.** Excess-property checking refuses `{reason, instances}` as a literal; a value built elsewhere compiles, and a runtime row proves the join still fails closed. The spec and pin file say this in plain words (review WR-02, fixed). The roadmap's "cannot be written" holds for the literal case and is backed at runtime for the rest.
3. **Mutation close predates the review-fix round.** The fix round changed only comments in source (`301bfc16`) and added tests, so no mutant was created or removed and a kill cannot have been lost. Stryker was not run here as instructed.
4. **Working tree.** `.planning/config.json` and `README.md` are modified and unrelated to the phase; no source or spec file of the phase is dirty.

### Human Verification Required

None. The phase moves where a pure function's input is decided; the panel renders the same rows, and no visual or external-service behavior is involved.

### Gaps Summary

No gaps. All five roadmap success criteria hold in the code, were checked against the diff and by running tests, type pins, the circular check and the merge gate.

## Re-verification at HEAD f8a95067

The report was stale because one covered file moved after the phase-92 verification commit (`79bffcd7`): `packages/devtools/src/model/GatesFeed.ts`. Every other covered file (`index.ts`, `DockModel.ts`, `Gates.ts`, `DockModel.test.ts`, `Gates.join.characterisation.test.ts`, `Gates.test.ts`, `Gates.tst.ts`) has no commit in `79bffcd7..HEAD`.

### Later commits that touched covered files

`git log --format='%h %s' 79bffcd7..HEAD -- packages/devtools/src/model/GatesFeed.ts`:

| Commit | Subject |
| ------ | ------- |
| `11172d4f` | fix(95): WR-01 each configure's token is an object compared by identity, so the overtaken-read rule leaves no equivalent mutant |
| `752840e9` | fix(95): WR-01 a read the host code overtakes with a configure publishes nothing, and each failure keeps the key that decided it |
| `6c5f9a06` | fix(95): WR-01 the failure memo no longer clears its key, so a nested read under the held failure's key publishes nothing |
| `51bbc54d` | fix(95): WR-01 the failure memo takes and clears its key before the host call runs |
| `602bd22d` | refactor(95-15): keep each gates source's previous failure in one memo |
| `ebcb4ef1` | refactor(95-14): publish the gates snapshot through the pair writer |
| `a615307a` | refactor(95-12): move each feed's held inputs and closed guard into the configure prologue |

All seven are Phase 95's: they change how the feed reads and publishes (configure prologue, pair writer, a per-source failure memo, the overtaken-read token). None of them touches what Phase 92 delivered: the feed still imports `AskedRead`, `RegistryRead` and `type GatesSnapshot` from `./Gates.ts` (`GatesFeed.ts:34-40`) and declares no union of its own; it builds `RegistryRead.Failed({ reason })` / `AskedRead.Failed({ reason })` only (no `instances` beside a failure). Phase 92's own close check `gatesfeed-body-held` (nothing below the import block changed) recorded a fact of the phase-92 close and is superseded by Phase 95's deliberate edits; it is not a truth of the roadmap and was not re-run.

### Truths at HEAD

| # | Truth | Result at HEAD | Evidence |
| - | ----- | -------------- | -------- |
| 1 | GJOIN-01 golden over every input combination, and the quiet status-flip row | HOLDS | Golden file untouched since `79bffcd7`; `TABLE.length === 96` and 96 unique ids (`Gates.join.characterisation.test.ts:544,549`); the row "the poll's status while questions are supplied" (`DockModel.test.ts:1481`). `pnpm exec vitest run --project devtools` on `Gates.test.ts`, `Gates.join.characterisation.test.ts`, `DockModel.test.ts`, `GatesFeed.test.ts`: 4 files, 145 passed. |
| 2 | GJOIN-02 `joinQuestions` over `JoinSources` with two exhaustive module-scope matchers; old projections gone | HOLDS | `Gates.ts:353` `JoinSources`, `:366` `joinSourcesOf`, `:413` `fromRegistry` and `:431` `fromAsked` as `Match.type<...>().pipe(Match.tagsExhaustive(...))`, `:453` `joinQuestions(sources: JoinSources)`. `grep -rn 'registryInput\|askedInput\|joinInputOf\|JoinInput\b\|failed wins' packages/*/src packages/*/test spec/behaviors`: no match. `DockModel.ts:349-354` keys the store with `joinSourcesOf(..., isUnsampled(...))` and computes with `joinQuestions`. |
| 3 | GJOIN-03 impossible state unwritable (type pins), sibling rows as `RegistryRead.Failed`, unsampled rule once | HOLDS | `Gates.tst.ts:25,29,33,34`: two negative pins with their positive twins, unchanged. `node scripts/run-tstyche.mjs`: exit 0, 90 files, 506 passed, 2 skipped. `Gates.test.ts` unchanged and green in the run above. |
| 4 | GJOIN-04 no cycle, unions live in `Gates.ts`, key keeps no optional field and the same reference when nothing moved | HOLDS | `pnpm circular`: "No circular dependency found" (244 files). Unions declared in `Gates.ts:267,282,285`; `GatesFeed.ts` only imports them. `GatesFeed.failures.test.ts`, `GatesFeed.reentry.test.ts`, `Gates.join.mutation.test.ts`: 3 files, 20 passed. |
| 5 | GJOIN-05 records and barrel move together | HOLDS | `spec/decisions/205-the-gates-join-reads-the-feeds-closed-unions.md` present; INV-QD-429/430, BEH-QD-796..800, CCR-QD-484 still present in `spec/`; three `overview.md` rows name `model/Gates.ts` for `RegistryRead`, `AskedRead`, `GatesSnapshot`; barrel `index.ts:51-52` unchanged. `node scripts/check-house-style.mjs`: exit 0, 667 files clean. |

**Score at HEAD:** 5/5 truths hold. No regression, no gap. Fingerprint regenerated with `verification.fingerprint` over the same implementation files.

---

_Verified: 2026-11-27T06:35:00Z; re-verified 2026-11-30T07:58:46Z at HEAD f8a95067_
_Verifier: Claude (gsd-verifier)_
