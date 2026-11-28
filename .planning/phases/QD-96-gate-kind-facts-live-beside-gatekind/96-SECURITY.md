---
phase: "96"
slug: "gate-kind-facts-live-beside-gatekind"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-28"
---

# Phase 96 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register is the union of the
> nineteen plans' `<threat_model>` blocks (authored at plan time); `T-96-SC` repeats in every plan and is listed once.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| phase scripts → the commit history | the scorers, judges and their base records are trusted by every later compare | records, evidence lines, ledger rows |
| Stryker and vitest reports → the scorer | a report from another invocation, config or a dirty tree would record a false base | mutation and coverage JSON |
| scratch clones → the repository | variants and rehearsals run outside the tree; nothing from a clone may land | edited sources, red tests |
| `GateWriter.ts` → React | the write side is the React-free leaf below the atom set | imports |
| `@qadi/react` → its consumers | the record stays package-private; the release note is consumer-facing | exports, changeset text |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Plans | Status | Evidence |
|-----------|----------|-----------|----------|-------------|-------|--------|----------|
| T-96-01 | Repudiation | `96-mutation-base.json` | low | mitigate | 01 | closed | `96-mutation.mjs landed base` in `close` |
| T-96-02 | Tampering | a mutation or coverage run that measures nothing | medium | mitigate | 01 | closed | `96-mutation.mjs --self-test` plants; `landed close` in `close` |
| T-96-SC | Tampering | npm/pip/cargo installs | high | mitigate | 01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19 | closed | `git diff --stat 860c43e9..HEAD` over the lockfile and manifests is empty; `unchanged` in `close` |
| T-96-03 | Tampering | a surface snapshot taken from a stale `lib/` | medium | mitigate | 02 | closed | `landed surface-base`; api-surface 943 |
| T-96-04 | Tampering | a coverage record from a run that measured no touched file | medium | mitigate | 02 | closed | `landed coverage-base`, `landed coverage-close` in `close` |
| T-96-05 | Spoofing | a `- result:` line written by hand, inside a fence or above the first plan heading | medium | mitigate | 03 | closed | `evidence` in `close`; self-test plants |
| T-96-06 | Tampering | a judge edited after the review to make a later check pass | medium | mitigate | 03 | closed | `stray` in `close`; the review's judge edit went through its own row `1e1918c3` |
| T-96-07 | Tampering | a title read by a text pattern that a line break or a prefix defeats | medium | mitigate | 04 | closed | `rows --close` in `close`; self-test plants |
| T-96-08 | Repudiation | a proof block for a commit that never ran the seven commands | medium | mitigate | 04 | closed | `proof` in `close` |
| T-96-09 | Tampering | a variant left behind in the repository | medium | mitigate | 05 | closed | `scratch-clean --check`, `unchanged` in `close` |
| T-96-10 | Repudiation | a passing run recorded as a failing one | medium | mitigate | 05 | closed | `evidence`, `seen-failing` in `close` |
| T-96-11 | Tampering | a records edit naming an unreserved id or a note date that differs from the bump | medium | mitigate | 06 | closed | `records`, `scan-ids` in `close` |
| T-96-12 | Elevation of Privilege | a rule pattern that misses an import form | high | mitigate | 06 | closed | `rule` in `close`; the standing `[react-free-write-side-self-test]` (`7413bc20`, `f7f99757`), seen failing on clones |
| T-96-13 | Tampering | a ledger row widened to accept a moved run | medium | mitigate | 07 | closed | `96-earlier-checks.mjs` 98 runs, `--self-test` 82; correction `5aa0ab7e` |
| T-96-14 | Denial of Service | the local `arch-wave-16` branch removed so pinned rows read nothing | low | mitigate | 07 | closed | `base` in `close`; `arch-wave-16` present |
| T-96-15 | Tampering | a rehearsal commit made on the tree instead of a clone | medium | mitigate | 08 | closed | `scratch-clean --check`, `stray` in `close` |
| T-96-16 | Repudiation | a wrong prediction hidden by widening a row | medium | mitigate | 08 | closed | `stray`; `5aa0ab7e` is its own table commit |
| T-96-17 | Repudiation | a base row green on the base for a reason other than the kind term | medium | mitigate | 09 | closed | `seen-failing` against `96-RED-EVIDENCE.md` plan 10 blocks |
| T-96-18 | Tampering | a row edited after its birth commit to keep a later change green | medium | mitigate | 09 | closed | `base-pins-held` in `close` |
| T-96-19 | Repudiation | a variant recorded as failing that did not fail | medium | mitigate | 10 | closed | `seen-failing` in `close` |
| T-96-20 | Tampering | a variant edit left in the repository's `GateWriter.ts` | high | mitigate | 10 | closed | `unchanged`, `scratch-clean --check` in `close` |
| T-96-21 | Elevation of Privilege | a React import into the write side in any quote form, multi-line, side-effect or dynamic | high | mitigate | 11 | closed | `node scripts/check-house-style.mjs` in `pnpm check:pr` (exit 0); self-test refuses seven forms |
| T-96-22 | Tampering | `GateWriter.ts` renamed so the rule's list names nothing | high | mitigate | 11 | closed | `[rule-file-missing]` (also refuses an empty `files`, `7413bc20`); seen failing on a renamed clone |
| T-96-23 | Tampering | a wrong fact in a moved row (a hook that wraps, a grouped id that is not) | medium | mitigate | 12 | closed | `GateKindFacts.test.ts` golden; react 735 tests pass |
| T-96-24 | Elevation of Privilege | the record exported from the barrel or the `exports` map, reaching a consumer | low | mitigate | 12 | closed | `barrel` in `close`; `src/index.ts`, `spec/overview.md` unchanged; api-surface 943 |
| T-96-25 | Repudiation | a pin or golden credited with a failure it did not show | medium | mitigate | 13 | closed | `evidence`, `seen-failing` in `close` |
| T-96-26 | Tampering | the red element table committed or the variant edit left in the tree | high | mitigate | 13 | closed | `commit` judge per table commit; `scratch-clean --check` |
| T-96-27 | Information Disclosure | a non-wrapping kind registering an element, or a wrapping kind registering none | medium | mitigate | 14 | closed | `GateWriter.kinds.test.tsx` and the characterisation test unedited (`net-held`); the eight-kind element table |
| T-96-28 | Tampering | an assertion weakened or deleted while the three test files are rewritten | medium | mitigate | 14 | closed | `rows --close`, `base-pins-held`, `net-held` in `close` |
| T-96-29 | Repudiation | a row credited with failing a variant it stays green under | medium | mitigate | 15 | closed | `96-RED-EVIDENCE.md` V2 block; `evidence` |
| T-96-30 | Tampering | a variant edit left in the repository | high | mitigate | 15 | closed | `unchanged`, `scratch-clean --check`, `stray` in `close` |
| T-96-31 | Tampering | a release cut from this phase without the owner's word | medium | mitigate | 16 | closed | `changesets` in `close`; no upstream, no tag |
| T-96-32 | Information Disclosure | an internal name or a planning id in a consumer-facing release note | low | mitigate | 16 | closed | `scan-ids` over the changeset in `close` |
| T-96-33 | Repudiation | an older record left saying the identity carries the wrap fact or that the facts live in the hook file | medium | mitigate | 17 | closed | `records --close` (tightened to the deciding field, `1e1918c3`) |
| T-96-34 | Tampering | an id defined outside the reservation, or a name added to ADR-QD-209's status after the fact | low | mitigate | 17 | closed | `records`, `scan-ids` in `close`; `next-id.mjs` never allocated (disposition) |
| T-96-35 | Repudiation | a close that reads clean because a mutant was dropped, a file measured zero times or a survivor silenced | high | mitigate | 18 | closed | `landed close`, `compare`; re-taken in `96-REVIEW-MEASURES.md` |
| T-96-36 | Tampering | the committed Stryker gate or an existing test edited to make the close pass | high | mitigate | 18 | closed | `stryker`, `net-held` in `close` |
| T-96-37 | Elevation of Privilege | a push, merge, release or publish made by an executor | high | mitigate | 19 | closed | no upstream configured; no tag contains `860c43e9`; `arch-wave-16` kept |
| T-96-38 | Information Disclosure | an owner's uncommitted file (root `README.md`, `.agents/`, `.codex/`, `.planning/config.json`) staged into a phase commit | medium | mitigate | 19 | closed | no owner path in `git diff --name-only 860c43e9..HEAD`; `commit`, `stray` in `close` |

*Status: open · closed*

---

## Accepted Risks Log

No accepted risks: every threat's disposition is `mitigate`, and each mitigation is present and was run green at HEAD.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-28 | 39 | 39 | 0 | secure-phase (L1 short-circuit: register authored at plan time, ASVS 1, threats_open 0), at HEAD fffb1024 |

Evidence run: `pnpm check:pr < /dev/null` (exit 0), `96-check.mjs close` (61 checks on one HEAD, exit 0),
`96-earlier-checks.mjs` (98 runs), `git diff --stat 860c43e9..HEAD -- pnpm-lock.yaml package.json packages/react/package.json
stryker.react.mjs packages/react/src/index.ts spec/overview.md spec/process/definitions-of-done.md` (empty), `git rev-parse
@{u}` (no upstream), `git tag --contains 860c43e9` (none), `git branch --list arch-wave-16` (kept), and no owner path in
`git diff --name-only 860c43e9..HEAD`. Every SUMMARY's `## Threat Flags` reads "None" or names the mitigated threat.

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-28
