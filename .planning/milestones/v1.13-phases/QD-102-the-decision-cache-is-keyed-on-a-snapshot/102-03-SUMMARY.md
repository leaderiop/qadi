---
phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
plan: 03
subsystem: spec
tags: [adr, decision-cache, canonicalKey, spec-records]
requires:
  - phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
    provides: "plan 01's ids, QUESTION_KEY_BOUND 65536, the two-level storage shape and the spike figures; plan 02's RED regressions"
provides:
  - "ADR-QD-216: the decision cache is keyed on a snapshot of the question, written before any source edit"
  - "its index.yaml entry and traceability row, and the CCR-QD-495 row opened in spec/README.md"
  - "dated notes in ADR-QD-031, ADR-QD-042, ADR-QD-094 and ADR-QD-133"
affects: [102-04, 102-05, 102-06, 102-07, 102-08, 102-09, 102-10, 102-11]
tech-stack:
  added: []
  patterns:
    - "an amendment is a dated blockquote beside the text it qualifies; Revision and Change History move through scripts/spec-revise.mjs"
key-files:
  created:
    - spec/decisions/216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md
  modified:
    - spec/decisions/index.yaml
    - spec/traceability.md
    - spec/README.md
    - spec/decisions/031-decision-cache.md
    - spec/decisions/042-a-projection-is-not-an-identity.md
    - spec/decisions/094-a-port-is-described-once.md
    - spec/decisions/133-a-port-request-is-derived-from-its-wire-question.md
key-decisions:
  - "ADR-QD-216 states the two-level storage shape as chosen by plan 01's rule (436.9 ns against a 429.2 ns line), with the 7.7 ns margin named as inside the bench timer's resolution, and says the record is amended if the A/B of record does not hold it"
  - "the ADR's Related line links only INV-QD-030 and existing ADRs; the new INV and BEH links are left to plan 102-10, because verify-traceability checks links resolve"
requirements-completed: [CKEY-02, CKEY-03, CKEY-04, CKEY-05, AX-02, AX-03]
phase_base: 2a13f6b00c58a7a3fa5304130cc64dc171240b37
plan_head_before: 9e84bf74733a73b88bd16240cf6288f07ed5fbd9
plan_head_after: 6188830cd156c7378fbac5df609cbefbd4b5be12
commits: 2
ids: ADR-QD-216, CCR-QD-495 (INV-QD-447, INV-QD-448, BEH-QD-842, BEH-QD-843, BEH-QD-844 not yet written; plan 102-10)
status: complete
actuals:
  tokens: 9500
  tasks: 2
  commits: 2
duration: 20min
completed: 2026-11-28
---

# Phase 102 Plan 03: The Decision Record Summary

**ADR-QD-216 records that the decision cache is keyed on a `canonicalKey` snapshot of the question (bounded at 65536, memoised per policy, two-level native `Map` storage, a refused question walked unshared and reported `"miss"`), before any source changes, and four older ADRs now carry a dated note pointing to it.**

ADR number used: **ADR-QD-216**, file `spec/decisions/216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md`. CCR row: **CCR-QD-495**.

## Accomplishments

- The ADR (Revision 1.0, Status `Accepted — amends ADR-QD-031`, born under CCR-QD-495) has the three defects with their Effect source lines, and lettered decisions (a) to (k): the key, the refusal type, the memo, the bound with its value, the rule behind it and the eager-allocation finding with its two remaining O(own size) limits, when the key is taken, the refused path, the two tables, the storage shape with the spike's figures, the gate and its remedies, the AX-03 table and the V8 hash-seed note. It also lists alternatives rejected and consequences.
- The AX-03 table names `Cache.ts:297`, `RcMap.ts:248`, `MutableHashMap.ts:148` and `:345`, `HashMap.ts:291` with `internal/hashMap.ts:334-335`, `Trie.ts:131` and `:160`, `PrimaryKey.ts:65` and `:128`, each read against the installed `effect` source, each with its reason, and states the native `Map`.
- `index.yaml` has the entry after ADR-QD-215's, `traceability.md` the ADR row (Rev 1.344) and `spec/README.md` the CCR-QD-495 row (Rev 1.429), opened, with the ids it reserved and "any not used is named `Unused` here by the close".
- ADR-QD-031 (Rev 1.4) gains an amendment note; ADR-QD-042 (Rev 1.1) a superseding note under `The cache key is the question itself`; ADR-QD-094 (Rev 1.14) and ADR-QD-133 (Rev 1.1) a note beside the sentence that says the cache uses `Equal.equals`. The diff of the four files removes only Document Control lines (0 other removed lines).
- `pnpm spec:verify:strict` (21 pass, 0 fail) and `node scripts/spec-revise.mjs --check` pass.

## Task Commits

1. **Task 1: Write the new ADR, index and trace it, and open the CCR row** - `3132d81f` (docs)
2. **Task 2: Add dated notes where four ADRs say the cache key is Equal-compared** - `6188830c` (docs)

**Plan metadata:** the commit that adds this file (docs: complete plan).

## Decisions Made

- The ADR does not link INV-QD-447, INV-QD-448 or BEH-QD-842 to BEH-QD-844 yet: they do not exist, and the strict verifier checks links. Plan 102-10 adds them to the Related line, as the plan said.
- The CCR-QD-495 row names every file touched so far with its revision; the close completes it.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. The effect line numbers the plan cites all matched the installed source.

## Known Stubs

None.

## Threat Flags

None. Spec text only.

## Self-Check: PASSED

- ADR file, `index.yaml` entry (1), each of `Cache.ts:297`, `RcMap.ts:248`, `MutableHashMap.ts:148`, `HashMap.ts:291`, `Trie.ts:131`, `PrimaryKey.ts:65`, `QUESTION_KEY_BOUND`, `Effect.suspend`, `--hash-seed` present in the ADR (0 missing); no numbering placeholder added.
- Each of the four ADRs contains the new ADR's file name once; non-Document-Control removed lines: 0.
- Commits `3132d81f`, `6188830c` are ancestors of HEAD.
