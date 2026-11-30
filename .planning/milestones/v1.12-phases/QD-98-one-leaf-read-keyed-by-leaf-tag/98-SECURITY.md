---
phase: "98"
slug: "one-leaf-read-keyed-by-leaf-tag"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-29"
---

# Phase 98 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register is the union of the
> nineteen plans' `<threat_model>` blocks (authored at plan time); `T-98-SC` repeats in every plan and is listed once.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| phase scripts → the commit history | the scorers, judges and their base records are trusted by every later compare | records, evidence lines, ledger rows |
| the bench pre-registration → the verdict | the workloads, noise rule and patches are fixed before any number exists; the verdict is read, not chosen | patches, sha256 sidecars, analysis lines |
| Stryker and vitest reports → the scorer | a report from another invocation, config or a dirty tree would record a false base | mutation and coverage JSON |
| scratch clones → the repository | variants, spikes and rehearsals run outside the tree; nothing from a clone may land | edited sources, red tests |
| a policy leaf → its port read | a leaf's members are read guarded; a non-string name or a throwing getter is a typed refusal, never a throw or a defect | `MissingResourceId`, the port's typed error |
| `@qadi/core` errors → `SinkCodec` and the `@qadi/http` body | `MissingResourceId.relation` is optional on both wires together | the error's encoded fields |
| `@qadi/core` → its consumers | a Breaking field change ships with its changesets, guide entry and packed probe | changeset and guide text, the packed declarations |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Plans | Status | Evidence |
|-----------|----------|-----------|----------|-------------|-------|--------|----------|
| T-98-01 | Repudiation | `98-mutation-base.json` | low | mitigate | 01 | closed | `98-mutation.mjs landed base` in `close` |
| T-98-02 | Tampering | a mutation or coverage run that measures nothing, or a pooling chosen to hide a fall | medium | mitigate | 01 | closed | `98-mutation.mjs --self-test` (232); `landed close`, `landed coverage-close` in `close` |
| T-98-SC | Tampering | npm/pip/cargo installs | high | mitigate | 01–19 | closed | `git diff --stat 1e791b03..HEAD -- pnpm-lock.yaml package.json 'packages/*/package.json'` is empty; `unchanged` in `close` |
| T-98-03 | Tampering | `98-coverage-base.json`, `98-surface-base.json` | medium | mitigate | 02 | closed | `landed coverage-base`, `landed surface-base` in `close` |
| T-98-04 | Tampering | `98-check.mjs`'s history modes | medium | mitigate | 03 | closed | self-test plants (805); `stray` in `close` (82 commits, each explained); both judge corrections went through their own rows (`6b198ae1`, `51d4ffb3`) |
| T-98-05 | Information Disclosure | ids or phase wording, and forbidden constructs, in shipped text | medium | mitigate | 03 | closed | `scan-ids`, `scan-forbidden` in `close` |
| T-98-06 | Tampering | the bench gate (a number before pre-registration, a patch changed after a number, a workload chosen after a run, a landed diff unlike the patch) | high | mitigate | 04 | closed | `bench` in `close`; patch sha256s equal their sidecars (verifier); `landed slice`, `landed keyed` byte-equal |
| T-98-07 | Repudiation | the verdict branch assumed rather than read, or a spec document naming a removed read as current | high | mitigate | 04 | closed | `verdictOf` reads `verdict: lands`; `records --close`, `net-held`, `shape` in `close`; review fixes `9f99a961`, `74abd7c3`, `19e1daf1` named the reads that exist |
| T-98-08 | Tampering | a mode never seen failing | medium | mitigate | 05 | closed | `evidence --plan 05` (25 tokens) in `close` |
| T-98-09 | Tampering | an earlier phase's claim broken silently | medium | mitigate | 06 | closed | `98-earlier-checks.mjs` 139 runs, all match their rows; every moved line keyed on its exact subject |
| T-98-10 | Tampering | a workload chosen after a run, or measuring a fast path | high | mitigate | 07 | closed | the four titles fixed in `98-01-PLAN.md` before any run; each workload's guard asserts its decision before timing |
| T-98-11 | Denial of Service | `requireResourceId`'s construction of `MissingResourceId` | high | mitigate | 08 | closed | the RED rows (94) turned green untouched by the slice; `98-RED-EVIDENCE.md` |
| T-98-12 | Tampering | a pin that cannot fail, or a budget moved without its table | medium | mitigate | 08 | closed | `[not-callable-pin]`, `[not-callable-pin-table]`, `[not-callable-control]` in house-style; `PortAccess.tst.ts` 6→9 and `LeafReadUnion.tst.ts` 2, each with its AGENTS.md row in one commit |
| T-98-13 | Repudiation | RED rows red for the wrong reason | medium | mitigate | 09 | closed | the selected count equals the recorded count; throw, die and decode refusal recorded for three representative rows |
| T-98-14 | Tampering | a patch edited after a number | high | mitigate | 10 | closed | `bench` refuses a patch or sidecar differing from the pre-registration commit's |
| T-98-15 | Information Disclosure | a port read losing its span or a span attribute (AGENTS.md §5) | high | mitigate | 10 | closed | each scoped and custom entry is its port's own `Effect.fn(d.span)`; span probe on both sides; the spanless subject hit pinned in `Evaluate.test.ts`, `Predicate.test.ts` |
| T-98-16 | Elevation of Privilege | an `Any`-scoped acted read made able to fail with `MissingResourceId` | high | mitigate | 10 | closed | `PortAccess.tst.ts` result-type pin; `typing --variant` (at the keyed landing) in `close`; tstyche both passes |
| T-98-17 | Tampering | a run repeated or cherry-picked, or a noisy host | high | mitigate | 11 | closed | one run of record per arm (`98-BENCH.md` Run 1, Run 2); `ab.sh` refuses a busy host |
| T-98-18 | Denial of Service | `requireResourceId` throwing on a non-string name | high | mitigate | 12 | closed | `isName` guards the member; the review added the guarded member reads in both fixture judgements (`b49a354c`, `57f07230`), pinned by `ActedLeafEvent.test.ts` (all eight scope and site pairs) and `FixtureJudgementLeaf.test.ts` |
| T-98-19 | Tampering | the `SinkCodec` and HTTP response codecs drifting apart | medium | mitigate | 12 | closed | the class stays the schema of both; SinkCodec round trip without a relation; `MissingResourceIdBody.test.ts`; gate 14's absent-relation probe (`bddab8b6`) |
| T-98-20 | Tampering | a landed slice differing from the measured patch | high | mitigate | 12 | closed | `landed slice` in `close` |
| T-98-21 | Tampering | a verdict that does not follow from the records, or a run repeated until it passes | high | mitigate | 13 | closed | `bench` recomputes the verdict and refuses any other or second line |
| T-98-22 | Tampering | a keyed read landed against the verdict or away from its patches | high | mitigate | 14 | closed | `landed keyed` in `close`; review fixes after it change `PortAccess.ts` in types and comments only (verifier) |
| T-98-23 | Repudiation | the optional member shipped without a Breaking entry, or an entry that misstates it | medium | mitigate | 15 | closed | `records --part changesets` in `close`; the ADR/changeset correction `a83d9536` |
| T-98-24 | Repudiation | a spec record for the wrong branch, a decider outside its own field, or a stale mention of a removed read | medium | mitigate | 16 | closed | `records --close` in `close`; `pnpm spec:verify:strict` 21/21 |
| T-98-25 | Repudiation | a guide section that misstates the change or teaches an unconditional read | low | mitigate | 17 | closed | the fence reads `relation` through a presence check; `pnpm spec:website-examples` in `pnpm check:pr` |
| T-98-26 | Tampering | a mutation fall hidden by a re-baseline, a changed invocation, a silenced survivor or a chosen pooling | medium | mitigate | 18 | closed | `compare`, `landed close` in `close`; the two post-review survivors named runtime-equivalent with their reason in `98-REVIEW-MEASURES.md`, not added to `EQUIVALENT`, and carried to phase 99 |
| T-98-27 | Repudiation | a close passed by editing a gate, a floor, a judge or a ledger expectation | medium | mitigate | 19 | closed | `pnpm check:pr` as defined in `package.json`, exit 0 at `c84fc705`; the post-review judge correction `51d4ffb3` is its own row, each change seen failing before and passing after, and admits only review fixes the disposition names |

*Status: open · closed*

---

## Accepted Risks Log

No accepted risks: every threat's disposition is `mitigate`, and each mitigation is present and was run green at HEAD.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-29 | 28 | 28 | 0 | secure-phase (L1 short-circuit: register authored at plan time, ASVS 1, threats_open 0), at HEAD e6b35f1b |

Evidence run: `pnpm check:pr < /dev/null` (exit 0 at `c84fc705`; 7437 + 568 + 43 tests, api-surface 946), `98-check.mjs
close` (27 checks on one HEAD, exit 0), `98-earlier-checks.mjs` (139 runs), `98-check.mjs stray` (82 commits, each
explained), the three self-tests (805, 78, 232), `git diff --stat 1e791b03..HEAD -- pnpm-lock.yaml package.json
'packages/*/package.json'` (empty), `git rev-parse @{u}` (no upstream), `git tag --contains 1e791b03` (none), `git branch
--list arch-wave-16` (kept), and no owner path (`README.md`, `.agents/`, `.codex/`, `.planning/config.json`,
`.planning/state.json`, `assets/`, `*.iter*.md`, `.planning/milestones/`) in `git diff --name-only 1e791b03..HEAD`. No
SUMMARY records a threat flag; the one with a `## Threat Flags` section reads "None".

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-29
