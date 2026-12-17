---
phase: "121"
slug: "model"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-05"
---

# Phase 121 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.
> Register: each `121-NN-PLAN.md` `<threat_model>` (T-121-01..32; T-121-SC repeats in every plan and is one threat).
> Verified by gsd-security-auditor at ASVS L1, block_on high. The orchestrator verified T-121-22, which the auditor's table left out.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| Spec text → implementing plans | Later executors implement what the ADRs say | ADR decisions, the pre-stated surface list |
| Bench run files → criteria verdict | A `vitest bench` JSON file decides a recorded pass or miss | Bench run JSON, criteria, workload keys |
| Host code → registry writer | Any holder of a core registry can ask for its writer | `GateInstance` registrations |
| Registry → listeners and reporters | Host-supplied callbacks run inside `register` | Reporter and listener calls |
| React atom set → devtools dock | A registry crosses packages through a host's `gates` input | Core `GateRegistry` value |
| Server render → client | The server role never registers or ships registry state | Gate registrations, page state |
| Effect UI page → shared registry | Two bindings write one registry | Gate ids, registrations |
| Untrusted page state → counters | A hostile or malformed payload is counted, never lost | Page-state refusals, hydration counters |
| Remote source backlog → model | An arbitrary-size batch of untrusted decoded records | `StoredRecord` batches |
| Fast or hostile source → dock memory | Live records can arrive faster than frames | Pending live batch |
| Data plane → viewer | The viewer trusts the loss count to judge completeness | Drop ledger and its words |
| Host configuration → dock schedulers | A host-chosen interval drives a repeating fiber | `intervalMillis` values |
| Host code → model internals | A public model hands hosts the lens and every store | Lens session, store snapshots |
| Devtools verdicts → developer trust | A developer acts on what the dock says a policy decides | Simulation, what-if, replay, remedy verdicts |
| Repository → users at next release | Changesets and upgrade notes are what a consumer reads | Changesets, upgrade guide, API surface |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-121-01 | T | registry ADR text | medium | mitigate | ADR-QD-239 point 7 surface list; `121-surface-compare.txt` = `121-surface-expected.txt` | closed |
| T-121-02 | R | spec id allocation | low | mitigate | 24-id ledger in `121-01-SUMMARY.md`, every id from `scripts/next-id.mjs` | closed |
| T-121-03 | T | `model.criteria.json`, pre-registered section | medium | mitigate | committed in `ddf7e0d8` before any `packages/` edit; `git diff ddf7e0d8 HEAD` empty | closed |
| T-121-04 | R | `criteria.mjs` verdicts | low | mitigate | `MIN_ROUNDS = 3`, exit 2 refusals; `--self-test` 11 pass | closed |
| T-121-05 | E | `gateWriterFor` | low | accept | see AR-01; `GateRegistry.test.ts`, `GateRegistry.store.test.ts` pin `undefined` for forged values | closed |
| T-121-06 | D | reporters and listeners | medium | mitigate | `contained` wrapper, per-call listener isolation; `GateRegistry.test.ts` | closed |
| T-121-07 | T | `gateKeyOf` | medium | mitigate | `Option.none()` for unkeyable ref, body or resource; `GateRegistry.test.ts` | closed |
| T-121-08 | R | react developer warnings | medium | mitigate | `QadiAtoms.ts` passes `reporterFor(...)` to core; `DeveloperSignals.test.ts` | closed |
| T-121-09 | T | test fixtures | medium | mitigate | `121-06-join.diff`: no expectation line touched in the join characterisation | closed |
| T-121-10 | S | hash collision in `gateGroups` | medium | mitigate | `isCollided` over `Body` members; `GatesKey.test.ts` real colliding pair | closed |
| T-121-11 | I | unkeyable instances | low | mitigate | a `none` key joins nothing; `GatesKey.test.ts` | closed |
| T-121-12 | I | server-role `decisionLayer` | medium | mitigate | registration merged only for client role; `GateRegistration.test.ts` server case | closed |
| T-121-13 | S | gate ids in a shared registry | low | mitigate | `qadi-effect-ui-gate-` prefix; `~n` disambiguation test | closed |
| T-121-14 | D | registrations after unmount | low | mitigate | `acquireRelease` in a keyed Subscription; unmount and scope-close tests | closed |
| T-121-15 | R | on-fiber metric writes | medium | mitigate | `updateUnsafe(..., Context.empty())`; `effect-ui-hydration-counts` rule; `HydrationCounts.test.ts` | closed |
| T-121-16 | R | uncounted refusal | medium | mitigate | `dropReasonOf` `Match.tagsExhaustive`; "covers all six" test; BDD feature | closed |
| T-121-17 | T | oracle files | medium | mitigate | oracles import no changing function; unedited since `6642bcec`, `11978762` | closed |
| T-121-18 | T | `PairIndex` desync on eviction | medium | mitigate | index and timeline updated together before one publish; `PairingOracle.property.test.ts` (1000 runs) | closed |
| T-121-19 | D | backlog ingest | medium | mitigate | one-pass `ingestMany`, one publish; `TimelineStore.acceptMany.test.ts`; B2 5.852 ms | closed |
| T-121-20 | D | pending batch | medium | mitigate | `FrameBatch` bound plus `overflow()` into `backgrounded`; `FrameBatch.test.ts`, DD10 | closed |
| T-121-21 | D | flusher | low | mitigate | flusher waits on a `Latch` closed on empty; `TestClock` idle tests | closed |
| T-121-22 | R | bench verdicts | medium | mitigate | 10 run files kept in `bench/` (5 per file, with load before and after); reader over them reproduces B1 1.034 and B2 5.852 ms | closed |
| T-121-23 | I | `describeDrops` | medium | mitigate | `AtLeast` when any stage is inexact; DL2 walks 81 combinations; gate 14 probe | closed |
| T-121-24 | R | retention eviction | low | mitigate | eviction is never `lost`; DL10, DL16, DD8 | closed |
| T-121-25 | D | model accumulators | medium | mitigate | closed `ModelStoreName`, mapped `ModelBounds`, no default row; `ModelBounds.test.ts` | closed |
| T-121-26 | D | gates and diagnostics polling | medium | mitigate | `checkedIntervalMillis` [1, 600000] at five sites before any fiber; `IntervalBound.test.ts` | closed |
| T-121-27 | T | lens session reach | low | accept | see AR-02; `makeLensSession` unexported, `@ts-expect-error` pin | closed |
| T-121-28 | I | declaration emit | low | mitigate | gate 14 check 3c; 287 `.d.ts` read, 0 escapes | closed |
| T-121-29 | T | devtools verdict computation | medium | mitigate | closed `AgreementFeature`, `Record` runners; `Agreement.test.ts` with control rows | closed |
| T-121-30 | R | changesets | medium | mitigate | 8 removed exports named in the "**Breaking.**" changesets and `upgrading.md` | closed |
| T-121-31 | T | upgrade-guide fences | low | mitigate | no fence imports a removed name; `spec:website-examples` 109 blocks compile | closed |
| T-121-32 | T | dock join across the type change | medium | mitigate | `gateKeyOf` grouping; `GatesKey.test.ts`, `gate-instances` BDD, gate 14 probe | closed |
| T-121-SC | T | dependencies | high | mitigate | no lockfile, workspace, `.npmrc` or dependency change since `daebf570`; only a root `scripts` entry | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-01 | T-121-05 | A holder of a core registry can write a fake guard. The registry feeds only a development panel, is opt-in twice and never decides an authorization (ADR-QD-239 point 2, ADR-QD-053) | owner (phase decisions) | 2026-12-05 |
| AR-02 | T-121-27 | A host can drive the lens session it is handed. Construction stays the model's, and the lens only highlights, never decides (ADR-QD-241) | owner (phase decisions) | 2026-12-05 |

*Accepted risks do not resurface in future audit runs.*

**Non-blocking observations** (no threat opened):
- **T-121-14:** tests pin unmount and scope close, but no explicit `Fiber.interrupt` case.
- **T-121-19:** the batch folds in arrival order with no pre-sort, which ADR-QD-241 records as built.
- **T-121-10:** `collided` compares `Body` members only, so a `Ref`/`Body` hash collision is not flagged, which the plan states.
- **T-121-32:** the plan text names `Equal.equals` grouping, which `gateKeyOf` keys replaced. The join characterisation is unchanged.
- **Auditor base:** the auditor used base `daebf570` because the suggested base did not exist.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-05 | 33 | 33 | 0 | gsd-security-auditor (ASVS L1); T-121-22 by orchestrator |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-05
