---
phase: "92"
slug: "the-gates-join-reads-the-feed-s-closed-unions"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-27"
---

# Phase 92 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register is the union of the
> sixteen plans' `<threat_model>` blocks (authored at plan time); `T-92-SC` repeats in every plan and is listed once.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| host process → `@qadi/devtools` model | the gate registry and the asked-questions thunk are host objects read in-process; a `Failed.reason` is the host's own process text | registry instances, asked questions, failure text (host-owned, not secret) |
| `@qadi/devtools` package root | the public surface a consumer can import; nothing new may cross it | export names and signatures |
| phase tooling → repository | scratch clones, variants and probes run outside the tree; only evidence files and planned paths are committed | planning records |
| repository → registry/remote | no push, merge, tag, publish or version-packages run | none |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-92-SC | Tampering | npm/pip/cargo installs | high | mitigate | no install task, no package added; `pnpm-lock.yaml` and every manifest unchanged since `73dc1a62` (`92-check.mjs close`: lockfile and manifests) | closed |
| T-92-01 | Repudiation | base records (`92-mutation-base.json`, `92-coverage-base.json`, `92-surface-base.json`) | low | mitigate | each names `phase_base` and its command, refused on a dirty tree (`92-mutation.mjs`, self-test 139) | closed |
| T-92-02 | Tampering | a coverage run that measures nothing | medium | mitigate | `coverage` refuses zero files or a missing touched file (`landed coverage-close`) | closed |
| T-92-03 | Tampering | `92-check.mjs` judges | medium | mitigate | self-test plants a passing and a failing text per judge (464 passed); kept modes seen failing (plan 03) | closed |
| T-92-04 | Tampering | `madge-probe` and `variant` edits | low | mitigate | write only under the scratch root; `scratch-clean --check` and `git status -- packages` empty | closed |
| T-92-05 | Tampering | earlier-checks `LEDGER` rows | medium | mitigate | measured at `phase_base`, computed rows keyed on exact subjects; `92-earlier-checks.mjs` 65 runs match | closed |
| T-92-06 | Tampering | earlier phases' directories | low | mitigate | copied to scratch; nothing under `.planning/milestones` edited or staged | closed |
| T-92-07 | Tampering | the golden's expected table | medium | mitigate | `golden-held` holds it byte for byte from its birth commit | closed |
| T-92-08 | Information disclosure | `Failed.reason` text in the golden | low | accept | fixed strings read back in-process; nothing carries a reason across a boundary (see Accepted Risks) | closed |
| T-92-09 | Tampering | the package's public surface | medium | mitigate | `barrel` compares the built surface with `92-surface-base.json`; gate 13 prints 943 | closed |
| T-92-10 | Information disclosure | moved `Failed.reason` doc comments | low | mitigate | moved byte for byte; `gatesfeed-body-held` | closed |
| T-92-11 | Spoofing | `fromRegistry`'s `Failed` arm | medium | mitigate | answers every `askingOf` with `undefined` and `instances` with the shared empty constant; golden registry=Failed cells | closed |
| T-92-12 | Information disclosure | `Failed.reason` | low | mitigate | no field added, no new reader (`shape`, surface compare) | closed |
| T-92-13 | Tampering | the join's precedence | medium | mitigate | golden table held; plan 10 variants seen failing | closed |
| T-92-14 | Tampering | `Gates.tst.ts` negative pins | medium | mitigate | positive twins (`[not-callable-control]`), both tstyche passes, seen failing on widened variants | closed |
| T-92-15 | Elevation of privilege | the package root | low | mitigate | `surface.tst.ts` refuses `joinSourcesOf` and `JoinSources`; seen failing when exported | closed |
| T-92-16 | Repudiation | the spec records | low | mitigate | dated Change History via `spec-revise.mjs`; CCR-QD-484 names each revision; `records --close` | closed |
| T-92-17 | Information disclosure | ADR-QD-205's text on `Failed.reason` | low | mitigate | restates `reason` is host text, adds no reader | closed |
| T-92-18 | Repudiation | the changeset and the CCR row | low | mitigate | `changesets`: exactly one devtools patch beginning "No export changes." | closed |
| T-92-19 | Tampering | `92-mutation-close.json` allowances | medium | mitigate | `compare` reads the committed base and refuses stale allowances; `landed close`; static mutants run once with `ignoreStatic: false` (90 killed) | closed |
| T-92-20 | Tampering | the earlier ledger at close | medium | mitigate | no correction needed; `close` re-runs the earlier checks and their self-test | closed |
| T-92-21 | Elevation of privilege | release machinery | high | mitigate | no push, merge, tag, `changeset version`, publish or version-packages; `close`'s no-release facts pass | closed |
| T-92-22 | Tampering | `COMPUTED` rows' predictions | medium | mitigate | rehearsed on a planted clone; each flips at exactly its subject (plan 05, 20 runs) | closed |
| T-92-23 | Tampering | golden and quiet-row variants | low | mitigate | scratch clones only; blocks appended through `variant` | closed |
| T-92-24 | Repudiation | the rows ledger | low | mitigate | `rows`: every base title present or listed with its fate | closed |
| T-92-25 | Repudiation | new BEH/INV records and restated invariants | low | mitigate | `records` checks every Pinned-by and Enforcement names an existing test; `spec:verify:strict` | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-92-01 | T-92-08 | The golden test hands fixed `Failed.reason` strings to the join and reads them back in the same process. No new code carries a reason across a process or network boundary, and `reason` is the host's own text, never a secret Qadi holds. | plan 06 threat model (autonomous run) | 2026-11-27 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-27 | 26 | 26 | 0 | secure-phase (L1 short-circuit: register authored at plan time, ASVS 1, threats_open 0), at HEAD cb48cbbf |

Evidence run at HEAD: `92-check.mjs close` (43 checks and the no-release facts), `92-check.mjs --self-test` (464),
`92-earlier-checks.mjs` (65 runs), `92-mutation.mjs --self-test` (139), `git diff --stat 73dc1a62..HEAD --
pnpm-lock.yaml package.json packages/*/package.json` (empty). Every SUMMARY's `## Threat Flags` reads "None".

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
