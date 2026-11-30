---
phase: "95"
slug: "the-configure-prologue-owns-the-held-input"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-28"
---

# Phase 95 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register is the union of the
> twenty-one plans' `<threat_model>` blocks (authored at plan time); `T-95-SC` repeats in every plan and is listed once.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| host code → `@qadi/devtools` feeds | the registry, the questions thunk and `subscribe` are host code: they may throw, re-enter `configure`, or run after close; the feeds must hold only what the prologue compared and run no host code once closed | registry reads, thunk reads, thrown errors |
| `@qadi/devtools` package root | the public surface a consumer imports; no package-private mechanic (`makeConfigure`, `makePairWriter`, `makeFailureMemo`, the failure key) may cross it | export names and signatures, the public `Failed` shape |
| phase tooling → repository | scratch clones, variants and probes run outside the tree; only evidence files and table paths are committed | planning records |
| repository → registry/remote | no push, merge, tag, publish, `changeset version` or version-packages run | none |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-95-SC | Tampering | npm/pip/cargo installs | high | mitigate | no install, no package added; `pnpm-lock.yaml`, `package.json`, every `packages/*/package.json` and `stryker.devtools.mjs` unchanged since `e32704f0` (`git diff --stat` empty; `95-check.mjs close`: `unchanged`) | closed |
| T-95-01 | Repudiation | `95-mutation-base.json` | low | mitigate | names `phase_base` and its command, refused on a dirty tree; `landed base` in `close` | closed |
| T-95-02 | Tampering | a mutation or coverage run that measures nothing | medium | mitigate | `record base` refuses zero valid mutants, `coverage` zero files; `95-mutation.mjs --self-test` | closed |
| T-95-03 | Tampering | a surface snapshot from a stale `lib/` | medium | mitigate | build first; `landed surface-base`; `surface-compare` equal (948 exports) in every proof block | closed |
| T-95-04 | Information Disclosure | a scratch cost script left in the repository | low | mitigate | lived under the scratch root; `scratch-clean --check` passes in `close` | closed |
| T-95-05 | Spoofing | a commit editing a judge under a review-fix or metadata explanation | high | mitigate | `stray` (66 commits, each explained); the review's three judge edits are table commits (`4b8b48ad`, `7cb35b74`, `06500e6c`) whose rows were added to the table, not `STRAY_EXPLAINED` | closed |
| T-95-06 | Repudiation | a passing result line inside a fence | medium | mitigate | `evidence` skips fenced and measurement lines; self-test 713 | closed |
| T-95-07 | Tampering | a madge verdict from another tree | medium | mitigate | `circular --record --clone` reads a clone of the commit's sha; one line per commit touching `packages/`, the five code-touching review fixes included (`06500e6c`) | closed |
| T-95-08 | Tampering | a net test edited to fit the move | high | mitigate | `net-held` (136 base files byte-identical but the two named) in `close` | closed |
| T-95-09 | Repudiation | a proof block for a commit it did not measure | medium | mitigate | `proof --record` requires HEAD to be that table code commit on a clean tree; `proof` reads the table's code commits only (`7cb35b74`), and review fixes are proven by `pnpm check:pr` at HEAD | closed |
| T-95-10 | Information Disclosure | a public `Failed` gaining the failure key | medium | mitigate | `Gates.ts` byte-identical to the base; `barrel`; RE3 pins own keys `_tag` and `reason` only | closed |
| T-95-11 | Tampering | a clone's planted edit leaking into the repository | medium | mitigate | edits in scratch clones only; `scratch-clean --check` in `close` | closed |
| T-95-12 | Tampering | a planted spec bump or changeset leaking | medium | mitigate | `changesets` (one devtools patch, "No export changes."); `records --close` | closed |
| T-95-13 | Tampering | an earlier guarantee moved by an unpredicted commit | high | mitigate | `95-earlier-checks.mjs`: 90 runs match their rows | closed |
| T-95-14 | Denial of Service | pinned rows losing their objects | medium | mitigate | local `arch-wave-16` kept (`77bf0e29`); the ledger ran green | closed |
| T-95-15 | Tampering | a planted commit reaching `arch-wave-17` | high | mitigate | clones are `--shared` under the scratch root; `stray` and the table judge explain every commit | closed |
| T-95-16 | Repudiation | a falsified prediction quietly widened | medium | mitigate | no prediction widened; the review's row-count edits to the ledger self-test are in table commits with the reason in `95-01-PLAN.md` | closed |
| T-95-17 | Denial of Service | a configure after close reaching a throwing host | medium | mitigate | CH4–CH6 (held byte-identical by `base-pins-held`) | closed |
| T-95-18 | Tampering | a refactor changing what a feed holds after a nested configure | high | mitigate | CH1–CH3 green at HEAD; the verifier's write-after variant turns CP4/5/7/8 and CH1–3 red | closed |
| T-95-19 | Tampering | a variant edit left in `src` | high | mitigate | `scratch-clean --check`, `unchanged`, `net-held` | closed |
| T-95-20 | Denial of Service | a writer building or notifying on an unchanged pair | low | mitigate | PW1; Stryker 100% on `ExternalStore.ts` (`95-REVIEW-MEASURES.md`) | closed |
| T-95-21 | Tampering | a snapshot field added without being compared | medium | mitigate | `makePairWriter`'s key typing; `ExternalStore.tst.ts` pins | closed |
| T-95-22 | Tampering | a feed holding an input its prologue did not compare | high | mitigate | the cell is closure-local in `makeConfigure` with one writer; `shape --stage prologue`; no `let held`/`hold` in the feeds | closed |
| T-95-23 | Denial of Service | a configure after close reaching host code | medium | mitigate | the closed guard is `configure`'s first line (CP1, CH4–CH6) | closed |
| T-95-24 | Repudiation | a pin that stopped biting after the move | medium | mitigate | `seen-failing` blocks per plan in `95-RED-EVIDENCE.md` | closed |
| T-95-25 | Denial of Service | a gates publish notifying on an unchanged pair | low | mitigate | `publish` is `makePairWriter`; GF rows' notification counts; a read overtaken by a nested configure publishes nothing (RE6–RE10) | closed |
| T-95-26 | Denial of Service | a hostile `Error` whose `name` getter throws | medium | mitigate | `stated` keeps its `try` and `UNREADABLE_KEY`; GF4/GF8 | closed |
| T-95-27 | Information Disclosure | the failure key leaking onto a public `Failed` | medium | mitigate | the key lives in the memo's private `WeakMap` (`GatesFeed.ts:126`), never on the value; RE3; `Gates.ts` unchanged | closed |
| T-95-28 | Tampering | a release cut without the owner's word | medium | mitigate | no `changeset version`, publish, tag or push; `changesets` | closed |
| T-95-29 | Repudiation | an older record stating the five-callback interface | medium | mitigate | the four dated notes; `records --close` | closed |
| T-95-30 | Tampering | an id defined outside the reservation | low | mitigate | `records`, `scan-ids`; `next-id.mjs` never run | closed |
| T-95-31 | Repudiation | a restated record citing a row that no longer asserts it | medium | mitigate | `records --close` resolves every cited id and quoted title | closed |
| T-95-32 | Tampering | INV-QD-419 edited by a restatement pass | low | mitigate | `records` compares it with `phase_base` byte for byte | closed |
| T-95-33 | Repudiation | an Ignored static mutant on a moved line passed without a run | medium | mitigate | `compare` with `EXAMINED`/`STATIC_PROVEN`; `landed close` | closed |
| T-95-34 | Tampering | the shared Stryker config or a threshold edited | medium | mitigate | `unchanged` holds `stryker.devtools.mjs` | closed |
| T-95-35 | Repudiation | a ledger row widened to absorb a move | medium | mitigate | no row widened; earlier-checks 90 runs match | closed |
| T-95-36 | Elevation of Privilege | a push, merge, release or publish by an executor | high | mitigate | `git rev-parse @{u}`: no upstream for `arch-wave-17`; no tag contains the base; no manifest changed | closed |
| T-95-37 | Information Disclosure | an owner's uncommitted file staged into a phase commit | medium | mitigate | explicit-path staging; `README.md`, `.planning/config.json`, `.agents/`, `.codex/` untouched by any commit since the base (`stray`, `close`) | closed |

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
| 2026-11-28 | 38 | 38 | 0 | secure-phase (L1 short-circuit: register authored at plan time, ASVS 1, threats_open 0), at HEAD e39d9739 |

Evidence run: `pnpm check:pr < /dev/null` (exit 0, 7061 tests), `95-check.mjs close` (60 checks on one HEAD),
`95-earlier-checks.mjs` (90 runs), `git diff --stat e32704f0..HEAD -- pnpm-lock.yaml package.json packages/*/package.json
stryker.devtools.mjs packages/devtools/src/model/Gates.ts packages/devtools/src/index.ts packages/devtools/src/react/index.ts`
(empty), `git rev-parse @{u}` (no upstream), `git tag --contains e32704f0` (none). Every SUMMARY's `## Threat Flags` reads
"None" or names the mitigated threat.

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
