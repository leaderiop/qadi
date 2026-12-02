---
phase: "112"
slug: "the-hydration-planner-returns-seeds-it-doesn-t-plant-them"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-02"
---

# Phase 112: Security

> The per-phase security contract: the threat register, the accepted risks, and the audit trail.
>
> The register is the union of the eleven plans' `<threat_model>` blocks, written at plan time. No SUMMARY raised a threat flag.
>
> The workflow's short-circuit applies here, because:
> - the phase runs at ASVS level 1;
> - every threat is closed;
> - the register was written at plan time.
>
> Each row was checked at grep depth against the tree at `9228561e` (phase base `2f411048`).

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| phase base → close | every later compare trusts the scorer, the structure counter and their base records | mutation, coverage, surface and structural records |
| base → refactor | the RED test and the characterisation files are the only evidence that a plan is a value and that `hydrateWith` holds what was planned | `HydrationPlanHasNoEffect.test.ts`, the golden, the conformance file, the engine and seed-field tests |
| the owner → the characterisation | only OA-1, OA-2 and OA-3 may move a pinned expectation | the audit's admitted regions (R1 to R9) |
| server payload → seed | a payload is untrusted. A seed exists only after the subject check, the decode and `entryAgrees`, and is held before any reporter runs | `planHydration` → `hydrateWith` → `HydrationSeedLookup` |
| atom set → `hydrateWith` | `hydrateWith` gets one closure, `book.open(question).seed`, never the book itself | `QadiAtoms.hydrate` |
| spec → code | the spec is normative, so a stale entry would name a removed lookup parameter or a deleted double | ADR-QD-225, BEH-QD-863..867, INV-QD-457/458, the amended ADRs |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-112-01 | Tampering | `112-mutation-base.json`, coverage base | high | mitigate | Both records carry `phase_base` `2f411048`. The close compares against them with the plan-01 invocation, and coverage is judged on uncovered counts. At the close every file is equal (`compare`, `coverage compare` exit 0, plan 10). | closed |
| T-112-02 | Repudiation | `112-RED-EVIDENCE.md` | low | mitigate | The base suites and their counts are written beside `phase_base` (plan 01: react 50/921, tstyche 92×2, BDD 570). | closed |
| T-112-03 | Repudiation | `HydrationPlanHasNoEffect.test.ts` | medium | mitigate | The test was committed red on the base (`bbc9fcf9`), with its failing text recorded. Audit R8 holds it byte for byte outside its adapter, and the audit exits 0 at close. | closed |
| T-112-04 | Elevation of Privilege | hydration ordering | high | mitigate | Test 3 pins that a seed is held before any reporter runs, and test 2 that each planned seed is held once. Scratch (a), emit before hold, fails test 3. Scratch (b), skip a hold, fails test 2 and the conformance (plans 04, 05). | closed |
| T-112-05 | Tampering | pinned hydration tests | high | mitigate | R1 to R9 compare bytes with `phase_base`. Each was seen failing in 11 scratches (plan 03), and the audit exits 0 at the head. | closed |
| T-112-06 | Spoofing | `planHydration` → `hydrateWith` | high | mitigate | `hydrateWith` holds `plan.seeds` only (`HydrationEngine.ts:709`). A seed is pushed only after the subject, decode and agreement checks. The golden's refusal and drop rows are green (43/43). | closed |
| T-112-07 | Information Disclosure | package root | medium | mitigate | `git diff 2f411048..HEAD -- packages/react/src/index.ts packages/react/package.json` is empty, and the surface is equal at 954 exports. | closed |
| T-112-08 | Elevation of Privilege | `HydrationSeedLookup` | medium | mitigate | The lookup stays the closure `(question) => book.open(question).seed` (`QadiAtoms.ts:311`). `hydrateWith` gets no book. The only seed-slot `hold` in package source is `HydrationEngine.ts:709`. | closed |
| T-112-09 | Tampering | `HydrationConformance.test.ts` | medium | mitigate | The hydrate side drives a real atom set and reads seeds back through a registry. Scratch (b) fails a row, and R4 holds every pinned literal (plan 05). | closed |
| T-112-10 | Tampering | `HydrationEngine.test.ts`, `HydrationSeedFields.test.ts` | medium | mitigate | R5 and R6 are green at the close. The mutation close shows no lost kill: `HydrationEngine.ts` and `QadiAtoms.ts` score 100, with no open mutant on an added line. | closed |
| T-112-11 | Repudiation | seam budget | low | mitigate | `AGENTS.md` and `scripts/check-house-style.mjs` are byte-identical to the base. House-style is clean, with the budget at 8/3/2. | closed |
| T-112-12 | Tampering | `planHydration`'s parameters | medium | mitigate | A positive pin on `Parameters<typeof planHydration>`, which scratch (e1) fails. tstyche is green in both passes (plan 07). | closed |
| T-112-13 | Repudiation | ADR-QD-225 and its amendment notes | medium | mitigate | OA-1, OA-2 and OA-3 are quoted verbatim with the date 2026-12-02. "The one place" is scoped against the code. `spec:verify:strict` passed 21/0 at each commit (plan 08). | closed |
| T-112-14 | Repudiation | BEH-QD-863..867, INV-QD-457/458 | medium | mitigate | The claims are scoped: `atoms.decision` also opens questions, and `RegistryOwner`'s `hold()` is separate. `spec:verify:strict` passed 21/0 (plan 09). | closed |
| T-112-15 | Information Disclosure | changeset classification | medium | mitigate | The barrel, manifest, `spec/overview.md` and the surface test are unchanged, and `pnpm spec:api` passes. The changeset is a `@qadi/react` patch with no ids. | closed |
| T-112-16 | Tampering | mutation and coverage close records | high | mitigate | The plan-01 invocations ran unchanged. `stryker.config.mjs` and `vitest.config.ts` are byte-identical to the base. `stryker.react.mjs` changed its header comment only. Nothing was re-baselined (plan 10). | closed |
| T-112-17 | Elevation of Privilege | release and publish | high | mitigate | Nothing was pushed (`arch-wave-18` has no upstream), and nothing was published or versioned. All 39 commits since the base carry the single trailer. | closed |
| T-112-18 | Tampering | the owner's uncommitted work | high | mitigate | No changed path since the base is a forbidden path, and `.planning/config.json` stays unstaged (plan 11, re-checked here). | closed |
| T-112-SC | Tampering | npm/pip/cargo installs | high | mitigate | No package was installed, and `git diff 2f411048..HEAD -- pnpm-lock.yaml` is empty. | closed |

*Status: open · closed · open below the high threshold (non-blocking)*
*Severity: critical > high > medium > low. Only open threats at or above `workflow.security_block_on` count toward `threats_open`.*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

None. Every threat was mitigated.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-02 | 19 | 19 | 0 | orchestrator (secure-phase, L1 short-circuit) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-02
