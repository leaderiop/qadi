---
phase: "99"
slug: "the-review-s-small-finds"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-30"
---

# Phase 99 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register is the union of the
> fifteen plans' `<threat_model>` blocks (authored at plan time); `T-99-SC` repeats in every plan and is listed once.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| phase scripts → the commit history | the scorer, the judges and their base records are trusted by every later compare; a judge that passes what it should refuse lets a wrong commit through every later plan | records, evidence lines, ledger rows, the review disposition's Source column |
| Stryker and vitest reports → the scorer | a report from another invocation, config or a dirty tree would record a false base or close | mutation and coverage JSON |
| scratch clones → the repository | variants, reverts and earlier phases' scripts run outside the tree; nothing from a clone may land | edited sources, red tests, earlier-phase run output |
| a host → the devtools shared snapshots (frozen) | a pre-build snapshot is the built feed's own value, shared by every store; a host's write must never reach another store | `noDiagnostics`, `diagnosticsOff`, `diagnosticsStarting`, `EMPTY_AT_DEFAULT_BOUND`, `READING`, `UNWIRED`, `PENDING` |
| a caller → the core asks' `Pick` parameters (`GuardedMembers`) | a policy leaf from untrusted JSON is read through the guard; an ask sees only the guarded members, and a member it reads outside its `Pick` is a compile error | the guarded member record of `askedActed`, `signatureAsks.HasSignature`, `leafName`, `signatureOutcomeOf` |
| `@qadi/*` → consumers through changesets and the packed probe | the moved hydration types, the narrowed ask parameters and the frozen snapshots ship with changesets stating them, the 0.13 guide entry and gate 14's members-only probe | changeset and guide text, the packed declarations |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Plans | Status | Evidence |
|-----------|----------|-----------|----------|-------------|-------|--------|----------|
| T-99-01 | Repudiation | `99-mutation-base.json` | low | mitigate | 01 | closed | `99-mutation.mjs landed base` (ok); `base` in `close` |
| T-99-02 | Tampering | a mutation or coverage run that measures nothing, or a carried survivor hidden by naming it equivalent | medium | mitigate | 01 | closed | `99-mutation.mjs --self-test` (252); `compare` (exit 0); `landed close`, `landed coverage-close` in `close`; `e7655cac` corrected the carried floor to leave out only the open mutants `EQUIVALENT` explains, never a carried survivor, floors unchanged and no entry added |
| T-99-SC | Tampering | npm/pip/cargo installs | high | mitigate | 01–15 | closed | `git diff --stat 90292c45..HEAD -- pnpm-lock.yaml package.json 'packages/*/package.json'` is empty; `unchanged` in `close` |
| T-99-03 | Tampering | `99-surface-base.json` taken from a stale `lib/` | medium | mitigate | 02 | closed | `99-mutation.mjs landed surface-base` (ok) |
| T-99-04 | Information Disclosure | a public name lost or its kind changed by the hydration move (99b) or the widening (99e) | high | mitigate | 02 | closed | `surface` in `close` (951 built exports equal to the base name by name and kind by kind; gate 13 prints 946) |
| T-99-05 | Tampering | a judge mode that passes an empty selection or a refused run | medium | mitigate | 03 | closed | `99-check.mjs --self-test` (885); `evidence --plan 05` in `close` (27 tokens seen failing) |
| T-99-06 | Elevation of Privilege | a review fix admitted without being named | medium | mitigate | 03 | closed | `stray` (69 commits, each explained), `unchanged`, `net-held`, `rows --close` in `close`, reading the review fixes from `99-REVIEW-DISPOSITION.md`'s Source column; `7e750b6f`'s revert correction reverts only the review fixes that table names |
| T-99-07 | Repudiation | a proof block written for a state that fails the ledger | low | mitigate | 03 | closed | `proof` in `close` (12 code commits, each with one passing block); planted in the self-test (885) |
| T-99-08 | Tampering | an import cycle re-closed by the hydration move | high | mitigate | 04 | closed | `vocabulary` and `circular` in `close` (22 commits touching `packages/`, each with its madge line of 244 files and no cycle) |
| T-99-09 | Repudiation | a reporter's timing dropped silently with `resolved` | high | mitigate | 04 | closed | `timing` in `close` (8 pairs, 0 `resolved` properties, 9 titles, 3 commented sites) |
| T-99-10 | Tampering | a notice's string, test id, focus target, role or aria changed by the FEEDS move | high | mitigate | 04 | closed | `copy` in `close`; `StopNotices.characterisation.test.tsx` green and byte-held (`net-held`) |
| T-99-11 | Tampering | a `revert` run that edits the main tree | medium | mitigate | 04 | closed | `revert` in `close` (5 sub-plans on clones of `ef7118aa`); `scratch-clean --check` first in `close`; the working tree unchanged across the close; `7e750b6f` corrected `revert` to take the named review fixes with their sub-plan, a conflict inside `packages/` still failing |
| T-99-12 | Repudiation | a base title missed by the reader | medium | mitigate | 05 | closed | `rows --close` in `close` (359 base titles of 22 files, each with its fate); reader cross-checks planted in the self-test (885) |
| T-99-13 | Tampering | a variant planted in the main tree | medium | mitigate | 05 | closed | `scratch-clean --check` in `close`; `git status` shows no tracked change but the owner's `README.md` and `.planning/config.json` |
| T-99-14 | Tampering | an earlier phase's directory written by a run | medium | mitigate | 06 | closed | `99-earlier-checks.mjs` (156 runs) left `git status` unchanged; `7e750b6f` reads each run whole from files, with its 200,000-byte `--self-test` case |
| T-99-15 | Repudiation | a stale claim of Phase 93, 95, 96, 97 or 98 passing unnoticed | medium | mitigate | 06 | closed | `99-earlier-checks.mjs`: "156 runs, all match their rows"; `99-EARLIER.md` re-verifies Phases 85 to 98; `256dab1f` keyed the 236 predicted differences on the landed commits |
| T-99-16 | Repudiation | a reporter's timing dropped silently with `resolved` | high | mitigate | 07 | closed | the four timing rows (`a2fe6078`) precede the deletion (`1a099dcb`); `timing`, `evidence --plan 07` in `close`; `DeveloperSignalReporters.test.tsx` green; `48f259c3` corrected the evidence judge to read plan 07's `revert-99c` record as a revert that must pass, every other token still needing seen failing |
| T-99-17 | Information Disclosure | a console sentence or a default's condition changed with the table | medium | mitigate | 07 | closed | `DeveloperSignals.test.ts` green and held (`net-held`); the `option-changed` variant in `evidence --plan 07` |
| T-99-18 | Elevation of Privilege | a second console reference or module-scope latch added | low | mitigate | 07 | closed | `budgets` in `close` (AGENTS.md and the gate as at `phase_base`, 6 budgets held, the gate green) |
| T-99-19 | Information Disclosure | a public name lost or its type changed by the hydration move | high | mitigate | 08 | closed | `HydrationVocabulary.tst.ts` in both tstyche passes; `surface`, `sources` in `close` |
| T-99-20 | Tampering | an import cycle re-closed (`HydrationEvent.ts` importing `DeveloperSignals.ts`) | high | mitigate | 08 | closed | `vocabulary`, `circular` in `close`; `reverse-edge` and `reverse-edge-madge` seen failing (`evidence --plan 08`) |
| T-99-21 | Elevation of Privilege | a write-side emitter or planner reached from a new module | medium | mitigate | 08 | closed | `budgets` in `close` (`HYDRATION_SEAM_BUDGET` held); `vocabulary` (the engine's value import from `./HydrationEvent.ts` as at `phase_base`) |
| T-99-22 | Tampering | a pre-build readout diverging from the built feed's first snapshot | high | mitigate | 09 | closed | `identity` in `close` (6 identity rows green); C5 (`ConfigureFirstRender.characterisation.test.tsx`) green; `c5`, `identity-red` seen failing (`evidence --plan 09`) |
| T-99-23 | Tampering | a shared empty timeline or nullary view mutated through one store and seen by another | medium | mitigate | 09 | closed | review fixes `35d73390` and `2c0f22ea` freeze every shared snapshot deeply; `SharedSnapshot.test.ts` green (each freeze seen failing alone, per the disposition); `starting-fresh`, `unwired-fresh` seen failing |
| T-99-24 | Information Disclosure | a placeholder exported publicly | low | mitigate | 09 | closed | `identity` in `close` (2 barrels read, `idleStore` in neither); `surface` equal; `net-held` holds `surface.tst.ts` |
| T-99-25 | Tampering | a notice's string, test id, focus target, role or aria changed by the FEEDS move | high | mitigate | 10 | closed | `StopNotices.characterisation.test.tsx` (`4c219251`, before `fe2938b0`) green and byte-held; `copy` in `close`; `restart-label`, `focus-swapped`, `copy-left` seen failing (`evidence --plan 10`) |
| T-99-26 | Information Disclosure | a reason read into the alert | medium | mitigate | 10 | closed | the characterisation pins `role` and the reason block's place after the alert; green at HEAD |
| T-99-27 | Repudiation | a stop announced twice after the move | low | mitigate | 10 | closed | the characterisation's second-mount row; green at HEAD |
| T-99-28 | Tampering | 99e widening a port value's emitted type in a way that breaks a consumer or lets an unguarded member be read | high | mitigate | 11 | closed | `members` in `close` (the consumer's two members-only calls); `FixtureJudgementMembers.tst.ts` in both tstyche passes; review fixes `336c0eed` (Breaking minor, inline literal refused) and `c07ac920` (`satisfies GuardedMembers<…>`); `fields-read` seen failing (`evidence --plan 11`); `surface` equal |
| T-99-29 | Elevation of Privilege | a throwing getter on `_tag` escaping the never-throw rule | medium | mitigate | 11 | closed | `members` in `close` (the leaf copies of both judgements gone); `ActedLeafEvent.test.ts`, `MissingResourceName.test.ts` green and held |
| T-99-30 | Repudiation | a changeset claiming "No export changes." while the surface moved | medium | mitigate | 12 | closed | `surface` in `close`; the review's IN-01 (`2953995a`) and WR-01 (`336c0eed`) corrected the devtools and core changesets in place |
| T-99-31 | Elevation of Privilege | a release step run from this plan | high | mitigate | 12 | closed | `stray`, `trailers` in `close`; `git tag --contains 90292c45` empty; `git rev-parse @{u}` has no upstream |
| T-99-32 | Repudiation | a record naming a deciding declaration that does not exist | medium | mitigate | 13 | closed | `records --close` in `close`; `e7655cac` corrected `judgeRecordIds` so an amended record's retitled heading under its CCR-QD-491 blockquote is a restatement, any unreserved id still failing |
| T-99-33 | Tampering | an id outside the reserved set, or `next-id.mjs` run | medium | mitigate | 13 | closed | `scan-ids`, `records --close` in `close` |
| T-99-34 | Information Disclosure | a stale current-fact claim left beside the new records | low | mitigate | 13 | closed | `records --close` in `close`; the sweep reasoned in `99-13-SUMMARY.md` |
| T-99-35 | Tampering | a fallen score hidden by a re-baseline or an `EQUIVALENT` entry | high | mitigate | 14 | closed | `compare` (exit 0); `landed close` in `close`; `99-REVIEW-MEASURES.md`: no score or coverage fell after the review, no open mutant on a review-fix line; `e7655cac` added no `EQUIVALENT` entry |
| T-99-36 | Denial of Service | killing or starving the owner's other Stryker process | medium | mitigate | 14 | closed | `99-14-SUMMARY.md`: twelve runs one at a time, `pgrep -fl stryker` finding no other Stryker process before any run, nothing from the owner's `qadi-audit-fixes` checkout overlapping; `git worktree list` shows 2 |
| T-99-37 | Tampering | a merge gate made green by editing the gate or skipping a step | high | mitigate | 15 | closed | `unchanged` in `close` (`package.json` and the scripts as at `phase_base`); `budgets` (the gate as at `phase_base`) |
| T-99-38 | Repudiation | an earlier phase's regression hidden by widening its ledger row | medium | mitigate | 15 | closed | `99-earlier-checks.mjs` (156 runs); `7e750b6f` re-measured the cut row at all twelve landed commits (0 differences each) and keyed the review fixes' moves on their exact subjects, each seen failing one fix off; no expectation widened |
| T-99-39 | Elevation of Privilege | a push, merge, tag or release from the close | high | mitigate | 15 | closed | `trailers`, `stray` in `close`; no upstream; no tag contains `90292c45`; `arch-wave-16` kept |

*Status: open · closed*

---

## Accepted Risks Log

No accepted risks: every threat's disposition is `mitigate`, and each mitigation is present and was run green at HEAD.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-30 | 40 | 40 | 0 | secure-phase (L1 short-circuit: register authored at plan time, ASVS 1, threats_open 0), at HEAD ef7118aa |

Evidence run: `99-check.mjs close` (31 checks on one HEAD, exit 0, 4 min 51 s), `99-earlier-checks.mjs` (156 runs),
`99-check.mjs stray` (69 commits, each explained), the three self-tests (885, 39, 252), `99-mutation.mjs landed base`,
`landed coverage-base`, `landed surface-base` and `compare` (each exit 0), `git diff --stat 90292c45..HEAD --
pnpm-lock.yaml package.json 'packages/*/package.json'` (empty), `git rev-parse @{u}` (no upstream), `git tag --contains
90292c45` (none), `git branch --list arch-wave-16` (kept), `git worktree list` (2), and no owner path (`README.md`,
`.agents/`, `.codex/`, `.planning/config.json`, `.planning/state.json`, `assets/`, `*.iter*.md`, `.planning/milestones/`)
in `git diff --name-only 90292c45..HEAD`. The three judge corrections (`48f259c3`, `e7655cac`, `7e750b6f`) are each their
own row, seen failing before and passing after, and none loosens a library claim. No SUMMARY records a threat flag.

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-30
