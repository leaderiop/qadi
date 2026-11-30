---
phase: "98"
slug: "one-leaf-read-keyed-by-leaf-tag"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-11-29"
---

# Phase 98 — Validation Strategy

> Reconstructed after execution from the nineteen PLAN and SUMMARY files and the three-iteration review
> (State B: no draft was seeded). Where a SUMMARY departs from its plan, the SUMMARY's recorded deviation is what was
> validated.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest + @effect/vitest (runtime); tstyche in two passes (`scripts/run-tstyche.mjs`); `scripts/check-house-style.mjs` (the not-callable pin budget, its table and control rules, `UNTRACED_BUDGET`, `SWITCH_BUDGET`, `PORT_DOUBLE_BUDGET`, `SPAN_KEY_LITERAL_BUDGET`); `scripts/check-api-surface.mjs` (gate 13); `scripts/check-package-install.mjs` (gate 14, absent-relation probe); madge (`pnpm circular`); `scripts/bench/ab.sh` + `analyze.mjs` (the bench gate); Stryker (`stryker.config.mjs`, spread by the phase scorer) |
| **Config file** | `vitest.config.ts`, `packages/core/vitest.config.ts`, `packages/http/vitest.config.ts`; `tstyche.json`; `tsconfig.tstyche.json`; `tsconfig.test.json`; `tsconfig.build.json` |
| **Quick run command** | `pnpm exec vitest run --project core packages/core/test/PortAccess.test.ts packages/core/test/ActedLeafEvent.test.ts packages/core/test/FixtureJudgementLeaf.test.ts packages/core/test/PortFacts.characterisation.test.ts --project http packages/http/test/MissingResourceIdBody.test.ts < /dev/null` and `node scripts/run-tstyche.mjs < /dev/null` |
| **Phase judge** | `98-check.mjs <mode>` (`--self-test` 805), `98-earlier-checks.mjs` (139 runs, `--self-test` 78), `98-mutation.mjs` (`--self-test` 232) |
| **Full suite command** | `pnpm check:pr < /dev/null` |
| **Mutation** | `98-mutation.mjs` over the touched core files in two groups (normal, static); base `98-mutation-base.json`, close `98-mutation-close.json`; re-taken after the review in `98-REVIEW-MEASURES.md` (every file equal to its close record but for the two named runtime-equivalent survivors, `DecisionHistory.ts:457`, `SignatureHistory.ts:492`) |
| **Estimated runtime** | quick ~10 s; `98-check.mjs close` ~4 min; full suite several minutes; mutation ~15 min; one bench run of record per arm |

---

## Sampling Rate

- **After every task commit:** `98-check.mjs commit "<subject>" <paths>`; the touched test files under vitest or tstyche.
- **After every plan:** the per-plan gate (the phase's shared modes, plus the full gates after the code plans 12 and 14,
  the spec plans 15–17 and the closes 18–19).
- **Before verification:** `pnpm check:pr < /dev/null` green; `98-check.mjs close` (27 checks on one HEAD);
  `98-earlier-checks.mjs` (139 runs).
- **Max feedback latency:** under 30 seconds per task, not counting the phase gate, the bench and mutation.

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 98-04, 07, 10 | 04, 07, 10 | 4, 7, 10 | LREAD-01 | T-98-06, T-98-10, T-98-14 | the workloads (incl. `HasCustom` and the acted overload), the noise rule and both patch sha256s committed before any number; the base is the Phase 97 close commit; each workload's guard asserts its decision | judge + bench | `98-check.mjs bench`, `bench --pre`; the sidecars against the patches | ✅ | ✅ green |
| 98-10, 11, 13, 14 | 10, 11, 13, 14 | 10–14 | LREAD-02 | T-98-15, T-98-16, T-98-17, T-98-21, T-98-22 | verdict `lands` from Run 2 (geomean +0.52%, worst +4.7%); the five reads replaced by `LEAF_READS`/`readLeaf`; each scoped and custom entry its port's own `Effect.fn(d.span)`; the attribute subject hit spanless; an `Any` acted read cannot fail with `MissingResourceId`; no `"toPredicate"` for relationship, custom, signature, nor for a union-typed leaf | type + unit + judge | `PortAccess.tst.ts`, `LeafReadUnion.tst.ts` (tstyche both passes); `PortAccess.test.ts`; `98-check.mjs landed keyed`, `typing --variant`, `bench` | ✅ | ✅ green |
| 98-08, 09, 12 | 08, 09, 12 | 8, 9, 12 | LREAD-03 | T-98-11, T-98-13, T-98-18, T-98-19, T-98-20 | `leafName` stated once per scoped port; `requireResourceId` refuses a non-string name with a typed `MissingResourceId` whose `relation` is absent; `relation` not renamed; the SinkCodec, the http body and gate 14 agree; a throwing leaf getter is typed, never thrown (review) | RED rows + unit + install gate | the 94 RED rows (`98-RED-EVIDENCE.md`); `ActedLeafEvent.test.ts`, `FixtureJudgementLeaf.test.ts`, `MissingResourceIdBody.test.ts`; `pnpm spec:package`; `98-check.mjs landed slice` | ✅ | ✅ green |
| 98-08, 14 | 08, 14 | 8, 14 | LREAD-04 | T-98-12 | every former per-read case is a row with its own literal expectation (682 base titles, each with a fate); the pin budget and its AGENTS.md row move in one commit; `PORT_DOUBLE_BUDGET` and `SPAN_KEY_LITERAL_BUDGET` unchanged | judge + rule | `98-check.mjs rows --close`, `net-held`; `node scripts/check-house-style.mjs` | ✅ | ✅ green |
| 98-15, 16, 17 | 15, 16, 17 | 15–17 | LREAD-05 | T-98-23, T-98-24, T-98-25 | ADR-QD-211 with both bench records and `verdict: lands`; dated notes on ADR-QD-109, 134, 189, 203; BEH-QD-826..830, INV-QD-441/442, CCR-QD-490; two Breaking minor changesets; the 0.13 guide section compiles | spec gates + judge | `pnpm spec:verify:strict` (21); `98-check.mjs records --close`; `pnpm spec:website-examples` | ✅ | ✅ green |
| 98-01, 02, 18 | 01, 02, 18 | 1, 2, 18 | WX-05 | T-98-01, T-98-02, T-98-03, T-98-26 | no touched file's mutation score or coverage falls (base, close and after the review compared) | mutation + coverage | `98-mutation.mjs compare`, `landed close`, `landed coverage-close`; `98-REVIEW-MEASURES.md` | ✅ | ✅ green |
| 98-15, 19 | 15, 19 | — | WX-03 | T-98-23 | the Breaking field change carries its changesets; no export added or removed (gate 13 946) | judge + script | `98-check.mjs records --part changesets`; `node scripts/check-api-surface.mjs` | ✅ | ✅ green |
| all | 03–19, review | — | WX-06 | T-98-08, T-98-13 | every new check and test row seen failing once on a scratch clone | scratch variants | `98-check.mjs evidence --plan NN` against `98-RED-EVIDENCE.md`; the review fixes' seen-failing lines in `98-REVIEW-FIX*.md` | ✅ | ✅ green |
| all | 03, 19 | — | WX-04 / WX-07 | T-98-04, T-98-05, T-98-27 | no forbidden forms added; no ids or phase-relative wording in source or titles; one trailer per commit; every commit explained; no release, push, merge or version-packages | judge | `98-check.mjs scan-forbidden`, `scan-ids`, `trailers`, `stray`, `close` | ✅ | ✅ green |
| close | 06, 16, 19 | — | WX-01 / WX-02 | T-98-09, T-98-24, T-98-27 | merge gate green; earlier phases' tree-reading checks match the ledger; one madge line per commit touching `packages/`; spec records consistent | full suite + script | `pnpm check:pr < /dev/null`; `98-earlier-checks.mjs`; `98-check.mjs circular`, `proof`, `records --close` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `98-mutation.mjs`, `98-mutation-base.json` (plan 01); `98-coverage-base.json`, `98-surface-base.json` (plan 02)
- [x] `98-check.mjs` shared and phase modes with `--self-test` (plans 03, 04), each seen failing (plan 05)
- [x] `98-earlier-checks.mjs` with `--self-test` (plan 06)
- [x] the bench workloads committed as a base change before the base measurement (plan 07)
- [x] the base pins and the RED rows, born on the base before any move (plans 08, 09)

No framework install: vitest, tstyche, madge, oxlint and Stryker are present.

---

## Manual-Only Verifications

All phase behaviors have automated verification. Four judgements were made by hand and recorded:

- The two post-review survivors, `DecisionHistory.ts:457` and `SignatureHistory.ts:492` (the guarded copy's `_tag`
  literal → `""`), are runtime-equivalent: nothing reads the copy's tag. They are named with that reason in
  `98-REVIEW-MEASURES.md`, not added to `EQUIVALENT`, and building the copy without restating `_tag` is carried to phase 99.
- The review fixes touching `packages/` are proven by `pnpm check:pr` at HEAD, and their madge lines come from clones of
  their own shas (`5d218891`, 17 commits).
- The phase judges were corrected twice through their own rows: before the mutation close (`6b198ae1`: a module-load
  RuntimeError counts as detected, `proof --record` reads the ledger, `features/` is a layout root) and after the review
  (`51d4ffb3`: each judge brought to its own doc for review fixes the disposition names). Each change seen failing before
  and passing after.
- One part of an iteration-2 finding was not applied: when both the leaf and the site cannot be read, only the leaf's
  refusal is kept, because the request cannot be built without the leaf; a row pins it.

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-11-29

---

## Validation Audit 2026-11-29

Reconstructed by validate-phase at HEAD d47452b4 (base 1e791b03). No tests written, no source edited.

| Metric | Count |
|--------|-------|
| Requirements audited | 12 (LREAD-01..05, WX-01..07) + 7 records (BEH-QD-826..830, INV-QD-441/442) |
| Covered, run green, seen failing | 19 |
| Partial | 0 |
| Missing | 0 |

Commands run at HEAD: five core and http test files (147 tests); `98-check.mjs --self-test` (805),
`98-earlier-checks.mjs --self-test` (78), `98-mutation.mjs --self-test` (232); `98-check.mjs close` (27 checks),
`98-earlier-checks.mjs` (139 runs) and `pnpm check:pr` exit 0 at `c84fc705`, with only phase records committed since;
`run-tstyche.mjs` both passes (verifier, 88 files).
