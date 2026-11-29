---
phase: "107"
slug: "decodedecisionstream-buffers-with-a-bound"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-29"
---

# Phase 107 — Security

> This file is phase 107's security contract: its threat register, accepted risks and audit trail.
>
> **Where the register came from:** the 11 plans' `<threat_model>` blocks, written at plan time.
>
> **The design those plans named:** a masked pull loop over the caller's frames, a `toQueue` feeder and `holdEarly`.
>
> **What shipped instead:** after the code review, the code has:
> - one `Effect.forkScoped` collector, which the sync timeout never interrupts;
> - a `Queue.sliding(capacity)` live half;
> - `makeHeld`, with `release`.
>
> The commits are `bc9b3d7b..23de3d18`, recorded in ADR-QD-220 revision 1.2. T-107-03, 06, 10, 13 and 14 are judged against that shipped code.
>
> **How it was checked:** at ASVS level 1, verification greps the implementation, the tests and the plan summaries at `b098d97c`. `pnpm check:pr` exited 0 at `6245efa3`. The shipped source has not changed since `23de3d18`.

---

## Trust Boundaries

| Boundary | Plans | Description |
|----------|-------|-------------|
| server stream → reader | 02, 04, 05, 06 | a server or proxy that sends live frames faster than a reader pulls them, or a `frames` stream with effects of its own |
| host options → reader | 05, 06 | `capacity` and `syncTimeout` come from the host's code |
| docs and release note → consumers | 07 | an upgrade follows the changeset and the guide |
| packed artifact → consumer | 08 | gate 14 proves the option fields reach a consumer through the `exports` map |
| spec, measurement and close record → maintainers | 01, 03, 09, 10, 11 | the normative contract, the mutation base and the close evidence |

---

## Threat Register

| Threat ID | Category | Severity | Disposition | Status | Evidence |
|-----------|----------|----------|-------------|--------|----------|
| T-107-01 | Repudiation | medium | mitigate | closed | `107-mutation.mjs:72-73` refuses a dirty `packages` tree, and `:75` records `phase_base`. The base was committed once (`3a48c22b`, parent `329d3a42`), and no later commit touches it. |
| T-107-02 | Repudiation | medium | mitigate | closed | `fresh` fails an entry with an empty argument or one matching no open mutant (`107-mutation.mjs:142-148`). Each of the three entries has an argument and matches an open mutant (`DecisionStream.ts:324,335,370`). |
| T-107-03, 10 | DoS | medium | mitigate | closed, judged at HEAD | `Queue.sliding(capacity)` (`DecisionStream.ts:364`). The collector drains the frames whether or not `live` is pulled (`:402-414`). The early messages are a ring of at most `capacity` (`:324-328`), released at `:423`. Regressions: `DecisionStream.test.ts:441,461,482,524`, and the drain pin at `:462`, red by assertion. |
| T-107-04, 09, 12 | Tampering | medium, low, medium | mitigate | closed | The capacity check throws at the call (`DecisionStream.ts:278-285`) and at construction, before `open` (`Source.ts:159-166,183`). It is tested with 0, -1, 1.5, NaN and Infinity, and the refusal's reason is pinned. |
| T-107-05 | Repudiation | low | mitigate | closed | `107-RED-EVIDENCE.md` records the reader outputs: 9 red in core, then 16 red over both packages, all by assertion, plus the sliding-only run. |
| T-107-06 | Repudiation | low | mitigate | closed, judged at HEAD | The loss condition no longer exists. The guarantee that replaced it is stated in the JSDoc (`DecisionStream.ts:241-245`), ADR-QD-220 Decision 2, BEH-QD-349 and INV-QD-449, and pinned by `DecisionStream.test.ts:763,784`. The old sentence survives only in the ADR's dated revision quote. |
| T-107-07 | Tampering | low | mitigate | closed | ADR-QD-097 gained 11 lines and lost 3, the Revision, Status and Change History cells. The new amendment sits above the 2026-11-19 one, and `spec-revise --check` exits 0. |
| T-107-08 | DoS | medium | mitigate | closed | The devtools handoff stays `Queue.unbounded` (`Source.ts:177`), with its reason in the comment, and core drains it. The core twin pins the drain (`DecisionStream.test.ts:462`). Review IN-01 was accepted as left. |
| T-107-11 | DoS | low | accept | closed | See AR-107-01 |
| T-107-13 | Info disclosure | low | accept | closed, retired | The CR-01 fix retired it (AR-107-02). The timeout never interrupts the collector (`DecisionStream.ts:400-415`), pinned by `DecisionStream.test.ts:725,763,784`. |
| T-107-14 | Tampering | medium | mitigate | closed | Edge rows: exactly capacity, capacity + 1, capacity 1, the default, a multi-chunk prelude, and the clock unmoved. `collect`'s loop is pinned, and so are the `makeHeld` rows. Apart from the three argued equivalents, no open mutant sits on an added line. |
| T-107-15 | DoS | low | mitigate | closed | A batch is offered whole (`DecisionStream.ts:385-387`), and a reconnect's `synced` is filtered (`:429`). Pinned by `DecisionStream.test.ts:646,655`. |
| T-107-16 | Repudiation | low | mitigate | closed | The bound, its default, the silent drop, and the backlog being whole "within `syncTimeout`" (the WR-02 fix, `7c9d0cfc`) appear in the changeset, the upgrade guide, the devtools page and the devtools README. |
| T-107-17 | Tampering | low | mitigate | closed | Gate 14 probes both option fields, comparing the kept ids since `5dc47471` (`scripts/check-package-install.mjs:146,160,895-908,938-965,1531-1540`). Scratch removals were shown failing. |
| T-107-18 | Repudiation | low | mitigate | closed | BEH-QD-349 has four requirements (`26-decision-stream.md:632-645`). INV-QD-449 is at `spec/invariants.md:5372-5384`, and all 31 quoted Enforcement titles exist (checked with `grep -F`). |
| T-107-19 | Repudiation | medium | mitigate | closed | Mutation, base to close: `DecisionStream.ts` 97.22 → 98.10, `Source.ts` 100 → 100. Three open mutants, all argued. No `Stryker disable`, and the configs are unchanged. |
| T-107-20 | Repudiation | low | mitigate | closed | `107-CLOSE.md` scans 1–6 carry their commands and exits, over non-empty inputs: 206 added lines, 140 of them code. |
| T-107-21 | EoP | high | mitigate | closed | Only the local `audit-fixes` contains HEAD or `3a48c22b`. There is no upstream and no tag. One changeset was added and none consumed, and no CHANGELOG changed. |
| T-107-SC | Tampering | low | accept (01–10), mitigate (11) | closed | See AR-107-03 |

*Status: open · closed. Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party).*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-107-01 | T-107-11 | Backlog frames held during the wait are never evicted. A completed prelude is the server's snapshot, bounded by the server's capacity. One that never completes is bounded by `syncTimeout`: then the held frames go to the sliding queue and are released. Truncating the prelude is the defect the design rejects. | autonomous run | 2026-11-29 |
| AR-107-02 | T-107-13 | Retired, not live. The one-element loss on a timeout cannot happen at HEAD. | autonomous run | 2026-11-29 |
| AR-107-03 | T-107-SC | Nothing was installed or upgraded, and `pnpm-lock.yaml` and every manifest are unchanged. | autonomous run | 2026-11-29 |
| AR-107-04 | UF-1 | A consumer reading `live` outside the closed read scope gets the buffered frames before the interrupt, so `decodeRecord` can run after the close. No shipped caller does this. The review accepted it as IN-06. | autonomous run | 2026-11-29 |

---

## Unregistered Flags

| Flag | Severity | Note |
|------|----------|------|
| UF-1 | low | See AR-107-04. |
| UF-2 | info, pre-existing | `syncTimeout` is not validated (`DecisionStream.ts:286`, `Source.ts:197`). An infinite Duration, with a server that never sends `synced`, lets the held backlog grow until the scope closes. The base's `early` array had the same exposure, and no shipped caller sets it. **Carried to the milestone audit.** |
| UF-3 | info | `capacity` has no upper limit. `Number.MAX_SAFE_INTEGER` in effect switches the bound off. It is the host's choice, nothing is preallocated, and no shipped caller takes it from input. |
| UF-4 | process | Six SUMMARYs (107-01, 02, 03, 06, 07, 08) have no `## Threat Flags` section. The review's redesign has no plan of its own. This audit covered that surface through T-107-03, 06, 10, 13 and 14. |
| UF-5 | info, test scope | `DecisionStream.test.ts` imports `node:v8` and `node:vm` to force a garbage collection, as `packages/react/test/support/collect.ts` does. It does not ship. |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-29 | 22 | 22 | 0 | gsd-security-auditor (verdict SECURED at `b098d97c`) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-29
