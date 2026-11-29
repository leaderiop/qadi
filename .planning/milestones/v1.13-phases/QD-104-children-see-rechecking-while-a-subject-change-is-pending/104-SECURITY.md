---
phase: "104"
slug: "children-see-rechecking-while-a-subject-change-is-pending"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-28"
---

# Phase 104 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register was written at plan time in the ten plans' `<threat_model>` blocks. ASVS level 1, so verification is grep-depth against the implementation, the tests and the plan summaries. No summary raised a threat flag. The code review's two iterations (`104-REVIEW.iter1.md`, `104-REVIEW.md`) found no fail-open path, and their fixes are folded into the evidence below.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| provider prop → atom registry | `QadiProvider`'s `subject` prop reaches the registry only in its commit effect; until then the registry holds the previous subject | an `AuthSubject`, or `undefined` after sign-out |
| decision atom → child surface | `useGates`, `<Can>`, `<Cannot>`, `useCan` and `useDecisionSuspense` hand a decision to a child that renders or withholds content | `Allowed`/`Denied`/`Failed`/`Rechecking`, a denial's reasons, a failure's cause |
| spec/docs → adopter | ADR-QD-218, the behaviours, the website and the changeset tell a host what a pending subject change reads as | advice a host relies on |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-104-01 | Repudiation | `104-mutation-base.json` | medium | mitigate | committed once (`7bd27531`; `git log` on the file lists one commit); the close uses the same invocation (`104-mutation-close.json`, re-measured at `45ce623f`) | closed |
| T-104-02 | Repudiation | the base suite run | low | mitigate | the suites' counts are recorded with `phase_base` in `104-RED-EVIDENCE.md` before any edit (`104-01-SUMMARY.md`) | closed |
| T-104-03 | Repudiation | the RED describes | medium | mitigate | the failing text of each row on the base is recorded verbatim in `104-RED-EVIDENCE.md`; the test commits precede the fix commit `2ec269fa` | closed |
| T-104-04 | Tampering | `104-red-window.mjs` | medium | mitigate | exact titles, zero-test and load-failure refusal, closes each key on its plan's SUMMARY; self-test ran before use (`104-02-SUMMARY.md`) | closed |
| T-104-05 | Repudiation | the amended ADRs | medium | mitigate | dated notes only, revisions through `spec-revise.mjs`; `spec-revise --check` and `spec:verify:strict` (21/0/0) green | closed |
| T-104-06 | Elevation of Privilege | `useGates`, `<Can>`, `useCan` | high | mitigate | `useGate.ts:230-236` marks every result with `awaitingSubject` while `subjectPending(scope.subject, held)` holds; the "every surface reads Rechecking…" describe in `QadiProvider.pending.test.tsx:166` (sign-out, same id, seed, StrictMode, Activity rows) passes | closed |
| T-104-07 | Information Disclosure | `<Cannot>`'s denial, a failure's cause | medium | mitigate | `awaitingSubject` marks `Denied` and `Failed` too (`DecisionOutcome.ts:155`); window rows 3 and 9 pass | closed |
| T-104-08 | Denial of Service | `QadiProvider` render | high | mitigate | render writes only the provider's own refs (`QadiProvider.tsx:313-333`: the asked subject and the per-runtime family), never the registry; the commit effect is unchanged; `pnpm example`'s newsroom e2e (30 tests) passed in `pnpm check:pr` | closed |
| T-104-09 | Denial of Service | gate scope identity | low | mitigate | the asked subject is held by `subjectsEqual` (`QadiProvider.tsx:314`), one shared equality since `6dc64e18`; the "a subject that did not change never reads Rechecking" describe (`:398`) passes | closed |
| T-104-10 | Tampering | the decision-read gate | medium | mitigate | `DECISION_READ_BUDGET` for `DecisionOutcome.ts` is 3 with `awaitingSubject` named (`scripts/check-house-style.mjs:664`), moved in the same commit as AGENTS.md §13; house style clean | closed |
| T-104-11 | Tampering | `subjectPending`, `awaitingSubject` | medium | mitigate | `104-mutation-fresh.json`: 41 added lines, 3 mutants, 0 Survived/NoCoverage; close 100 | closed |
| T-104-12 | Elevation of Privilege | `useDecisionSuspense` | high | mitigate | while pending the reader reads `makeSubjectDecisions`' atom keyed by the asked subject (`hooks.ts:75`, `SeededQuestion.ts`); the "never returns the previous subject's decision" (`:500`) and sign-out (`:613`) describes pass | closed |
| T-104-13 | Denial of Service | `useDecisionSuspense` under a transition or a boundary above the provider | high | mitigate | the asked evaluation settles without the commit; s3 and s4 rows pass within `BOUND`; newsroom e2e passed | closed |
| T-104-14 | Repudiation | BEH-QD-067, BEH-QD-068, the invariants | medium | mitigate | replaced wording quoted in dated notes; the window scan finds no current line accepting it (`104-07-SUMMARY.md`); spec gates green | closed |
| T-104-15 | Repudiation | the website and the changeset | low | mitigate | both state the shipped reader; `pnpm website` and `spec:website-examples` passed (`104-08-SUMMARY.md`) | closed |
| T-104-16 | Tampering | the mutation records | medium | mitigate | same invocation, run alone, base never rewritten, no Stryker disable comment in `packages/react/src`, `stryker.react.mjs` unchanged | closed |
| T-104-17 | Information Disclosure | staged settings and milestone files | medium | mitigate | no commit in `d7a18d07..HEAD` touches `.planning/milestones`, `.planning/config.json` or `.planning/state.json` (`git log` count 0) | closed |
| T-104-18 | Denial of Service | `useDecisionSuspense` across a sign-out inside a transition | medium | accept | AR-104-01 | closed |
| T-104-19 | Repudiation | the asked evaluation's port calls and decision sinks | low | accept | AR-104-02 | closed |
| T-104-20 | Tampering | the provider-held family after an `atoms` change | low | mitigate | rebuilt when `atoms.runtime` differs (`QadiProvider.tsx:327`); pinned since `e019987b` by the atom-set swap describe (`:644`), which fails if the family keeps the old runtime | closed |
| T-104-SC | Tampering | npm/pip/cargo installs | low | accept | AR-104-03 | closed |

*Status: open · closed*
*Severity: low · medium · high (blocking at high, `workflow.security_block_on`)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-104-01 | T-104-18 | A change to no subject leaves a suspending reader suspended, as a reader with no subject is at mount; inside a transition over a revealed boundary React keeps the previous screen until a subject arrives. That is the no-subject rule, not a render only the commit could release; no `Allow` reaches a child (sign-out row). Since `e22a71a6` the no-subject read is one shared atom per atom set, so nothing is retained per question. Stated in BEH-QD-068 and ADR-QD-218. | plan-time register | 2026-11-28 |
| AR-104-02 | T-104-19 | The asked evaluation runs through the atom set's own runtime, so its port calls and sink records are attributed to the asked subject as any evaluation is; at most one extra evaluation per suspending reader per pending window. After an atom-set swap the old set's mounted nodes recompute once on their way out (ADR-QD-217's commit writes every carried set, pre-existing); no child reads them. | plan-time register | 2026-11-28 |
| AR-104-03 | T-104-SC | No package is installed or upgraded in this phase: `git diff d7a18d07..HEAD -- pnpm-lock.yaml` is empty, and no release command ran. | plan-time register | 2026-11-28 |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-28 | 21 | 21 | 0 | orchestrator (ASVS L1, grep-depth, short-circuit) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-28
