---
phase: "93"
slug: "hydration-is-tested-through-its-plan"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-27"
---

# Phase 93 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register is the union of the
> eighteen plans' `<threat_model>` blocks (authored at plan time); `T-93-SC` repeats in every plan and is listed once.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| server page → browser (hydration payload) | a payload the server embedded is read back in the browser and seeds the subject's decision atoms | subject id, decision entries, optional trace (host-controlled) |
| `@qadi/react` package root | the public surface a consumer can import; the planners stay package-private | export names and signatures |
| phase tooling → repository | scratch clones, variants and rehearsals run outside the tree; only evidence files and planned paths are committed | planning records |
| repository → registry/remote | no push, merge, tag, publish or version-packages run | none |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-93-SC | Tampering | npm/pip/cargo installs | high | mitigate | no install task, no package added; lockfile and manifests unchanged since `a79258fa` (`93-check.mjs close`) | closed |
| T-93-01 | Repudiation | base records (`93-mutation-base.json`, `93-coverage-base.json`, `93-surface-base.json`) | low | mitigate | each names `phase_base` and its command, refused on a dirty tree; never rewritten after plan 01 (plan 17) | closed |
| T-93-02 | Tampering | a mutation or coverage run that measures nothing | medium | mitigate | `record base` refuses zero valid mutants, `coverage` refuses zero files or a missing touched file (`landed close`, `landed coverage-close`) | closed |
| T-93-03 | Tampering | `93-check.mjs` writing into the tree | medium | mitigate | only scratch, variant and evidence writers write; self-test 486 | closed |
| T-93-04 | Repudiation | `93-RED-EVIDENCE.md` | low | mitigate | every block records clone, edit, command, exit and failing text; no block reads `passed, not evidence` (`close` evidence check) | closed |
| T-93-05 | Tampering | variant edits leaking into the tree | medium | mitigate | edits only in scratch clones; `scratch-clean --check` and `git status -- packages spec scripts` empty | closed |
| T-93-06 | Tampering | archived scripts under `.planning/milestones/` | medium | mitigate | read and copied to scratch only; nothing there edited or staged | closed |
| T-93-07 | Repudiation | a ledger row widened to pass | medium | mitigate | rows measured at `phase_base`, computed rows keyed on exact subjects; `93-earlier-checks.mjs` 73 runs match, no reconcile needed | closed |
| T-93-08 | Tampering | planted rehearsal commits | medium | mitigate | planted only in scratch clones (plan 05, 16 runs); `close`'s stray-commit rule | closed |
| T-93-09 | Repudiation | a second in-package planner caller skipping count and report | medium | mitigate | `HYDRATION_SEAM_BUDGET` (engine 8, event 3, seeded question 2), seen failing on a second caller (plan 06) | closed |
| T-93-10 | Information disclosure | planners reaching consumers | low | mitigate | `index.ts` byte-identical, built surface equals the base, gate 13 at 943, `exports` untouched | closed |
| T-93-11 | Spoofing | a payload naming another subject seeding this subject's atoms | high | mitigate | the plan golden pins every subject-mismatch exit as one `PayloadSubjectMismatch` refusal; each seen failing on its own variant (plan 07) | closed |
| T-93-12 | Denial of service | a throwing reporter aborting hydration or dehydration | medium | mitigate | one throwing row per side in `HydrationConformance.test.ts`, seen failing under `conf-uncontained` (plan 08) | closed |
| T-93-13 | Repudiation | a drop or mismatch counted without being announced, or the reverse | medium | mitigate | every announcing row asserts its count and its one hook call; silent and announce-first variants seen failing (plan 08) | closed |
| T-93-14 | Tampering | a foreign tag on a side or an omitted reporter slot | medium | mitigate | per-side closed unions and one required slot each; `shape --stage narrowed` (plan 09) | closed |
| T-93-15 | Repudiation | a count or report lost in the split | medium | mitigate | conformance tables and `HydrationEvent.test.ts` (every delta unchanged) green after the split | closed |
| T-93-16 | Tampering | a later widening of a side's union or an optional slot | medium | mitigate | `HydrationEvent.tst.ts` pins (21 negatives with twins), both tstyche passes, each seen failing (plan 10) | closed |
| T-93-17 | Repudiation | a test lost when `HydrationDropEvents.test.ts` is deleted | medium | mitigate | `93-ROWS.md` gives every one of 88 base titles a fate with its holder; `rows --close` passes (plan 11) | closed |
| T-93-18 | Information disclosure | a payload embedding another subject's decisions or an undisclosed trace after the fold | high | mitigate | the fold moves the body unchanged (subject filter and `includeTrace` stay in the planner); golden and seed-field byte pin green (plan 12) | closed |
| T-93-19 | Tampering | `dehydrateDecisions`' public signature or options changing | low | mitigate | `Hydration.tst.ts` signature pin, `surface.test.ts`, barrel byte-identical, surface compare | closed |
| T-93-20 | Tampering | a later weakening of the planners' trust decisions going unmeasured | medium | mitigate | `HydrationEngine.ts` in `stryker.react.mjs` at the unchanged 80 break; full run 99.08, engine 100 (plan 17) | closed |
| T-93-21 | Repudiation | a record stating a guarantee the code no longer holds | low | mitigate | ADR-QD-206 and each dated note name the deciding function; `records --close` | closed |
| T-93-22 | Repudiation | INV-QD-045/385/386 naming the retired test file | low | mitigate | restated to name `HydrationPlan.test.ts` and `HydrationConformance.test.ts` titles; `spec:verify:strict` 21/21 (plan 15) | closed |
| T-93-23 | Repudiation | a falsified "No export changes." claim | low | mitigate | `barrel` and `unchanged` run before the changeset; `close` reruns both (plan 16) | closed |
| T-93-24 | Repudiation | a surviving engine mutant hidden by an allowance or re-taken base | medium | mitigate | base never rewritten; two `STATIC_PROVEN` entries carry a reason (static run with `ignoreStatic: false`, all 47 killed); `compare` passes | closed |
| T-93-25 | Repudiation | an earlier phase's guarantee hidden by a widened ledger row | medium | mitigate | no row moved; `close` reruns the earlier checks and their self-test (62) | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

No accepted risks.

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-27 | 26 | 26 | 0 | secure-phase (L1 short-circuit: register authored at plan time, ASVS 1, threats_open 0), at HEAD 4ea744dc |

Evidence at HEAD: `93-check.mjs close` (53 checks, the stray-commit rule, the evidence and the no-release facts),
`93-check.mjs --self-test` (486), `93-earlier-checks.mjs` (73 runs; self-test 62), `93-mutation.mjs --self-test` (140),
`pnpm check:pr` green (plan 18). Every SUMMARY's `## Threat Flags` reads "None".

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
