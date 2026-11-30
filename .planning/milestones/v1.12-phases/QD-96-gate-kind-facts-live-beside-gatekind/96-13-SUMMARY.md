---
phase: QD-96-gate-kind-facts-live-beside-gatekind
plan: 13
subsystem: react
tags: [gate-kind, kind-facts, seen-failing, scratch-clone, type-pins, golden, element-table]

requires:
  - phase: QD-96-gate-kind-facts-live-beside-gatekind
    provides: the facts record, its golden and its four type pins (plan 12), the variant and evidence modes of 96-check.mjs
provides:
  - "`## Plan 13` of 96-RED-EVIDENCE.md: the record's pins (P1 to P4), the golden (G1 to G3), the ninth-kind compile errors (N1 to N3) and the facts shape check (shape-partial, shape-second-declaration, shape-row-order), each seen failing on a scratch clone of the facts commit"
  - "the element table of the derivation seen red on the unmoved identity (`element-table-red`), red for exactly `Can` and `Cannot`, with its exact text in a code fence for plan 14 to copy"
affects: [96-14, 96-15]

phase_base: 860c43e903db1b401bd0bff09c563bb536e088db
plan_head_before: 2d201493aef5f2b2d453bf3c324b9ae55d8fee00
plan_head_after: 109ad3fb1eba4f9aa19008812be61dfb79418f96
commits: 1

actuals:
  tokens: 4000
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["a new test is shown red against the base on a scratch clone, and its text is saved in the evidence ledger for the commit that turns it green to copy, so the committed table is the one seen failing"]

key-files:
  created: []
  modified:
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-RED-EVIDENCE.md

key-decisions:
  - "The element table counts its failures through one `toEqual` over the whole list of kinds (a `{ kind, log }` row per kind), not one assertion per kind inside the loop: the first failing assertion of a loop would stop at `Can`, and one comparison lists `Can` and `Cannot` together in its diff."
  - "The table names the eight kinds as its own literal list and never `KIND_FACTS`; each kind gets its own `<span>` held by the marker, so a kind reading another's element would not pass."

requirements: [GKIND-02, GKIND-04, WX-06]
requirements-completed: []

duration: about 15 min
completed: 2026-11-28
status: complete
---

# Phase 96 Plan 13: The facts record's pins and the element table seen failing Summary

**Every new pin, the golden and the facts shape check refused a planted wrong record on a scratch clone of the facts commit, the ninth-kind compile errors are on record with their codes, and the element table plan 14 adds is seen red for exactly `Can` and `Cannot` on the unmoved identity, its text saved for plan 14 to copy.**

## Accomplishments

- Commit `109ad3fb` (`docs(96-13): record the facts record's pins and the element table seen failing before the derivation`): `## Plan 13` of `96-RED-EVIDENCE.md`, fourteen tokens, one file, one trailer. Nothing in `packages/` changed and no red test is committed.
- The four type-pin variants, run by `pnpm test:tstyche packages/react/test/GateKindFacts.tst.ts` on the clone (the second pass of the script prints the same list): `P1` (`Record<string, KindFacts>`), `P2` (`Partial` annotation), `P3` (no annotation, `satisfies Partial<…>`, the `useQuestions` row dropped), `P4` (`KindFacts` gains `extra`, every row carries it).
- The golden variants, by `pnpm exec vitest run --project react packages/react/test/GateKindFacts.test.ts`: `G1` (`useCan` `wraps` flipped), `G2` (`useDecision` replaced by `{}`, a runtime-only edit as vitest does not typecheck) and `G3` (`usePolicies` `grouped` flipped); each fails the one golden `it`.
- The ninth-kind variants, by `tsc -p packages/react/tsconfig.src.json --noEmit` on the clone: `N1` `GateWriter.ts(73,14) TS2741` (a `useNinth` member with no row), `N2` `GateWriter.ts(81,3) TS2353` (a row for a kind that does not exist), `N3` two `TS2339` at `useGate.ts(187,11)` and `(187,18)` (the `Partial` annotation refused at the reader in `useGates`, none in `GateWriter.ts`). Each is the only diagnostic of its run.
- The shape variants, by `node <clone>/<D>96-check.mjs shape --stage facts`: `shape-partial`, `shape-second-declaration` (a second `const KIND_FACTS` in `useGate.ts`) and `shape-row-order` (`Can` and `Cannot` swapped), each exit 1 with its reason.
- `element-table-red`: `describe("reconcile: the element by kind")` with one `it`, `registers the marker's element for exactly the kinds that wrap`, authored in the clone's `GateWriter.reconcile.test.ts` over the test's own list of the eight kinds with `GateKind` added to the type import. It runs red (`-t` on its title: 1 failed, 19 skipped) with a single differing hunk for `Can` and `Cannot` (each registers `undefined` where the table expects the marker's span, the default identity's wrap field being `false`) and no hunk for the six others. The file compiles in the clone under `tsc -p tsconfig.test.json --noEmit`. The exact text sits in a code fence of the evidence for plan 14.

## Measured, not expected

| Variant | Failing tests of the 4 (assertions) | Prototype |
| ------- | ------------------------------------ | --------- |
| P1 `Record<string, KindFacts>` | 2 (3 of 8): the keys test and the rows test | 3 |
| P2 `Partial` annotation | 1 (2 of 8): the rows test | 2 |
| P3 no annotation, `satisfies Partial`, a row dropped | 2 (4 of 8): the keys test and the rows test | 3 |
| P4 `KindFacts` gains `extra` | 2 (1 of 6): the members test, and the missing-kind test because its own literal rows lack `extra` | 1 |

Every count differs from the prototype's 3, 2, 3 and 1 (one fewer for `P1` to `P3`, one more for `P4`); each is recorded under its block as measured and not expected. All four variants fail at least one pin, and the keys test is red for `P1` and `P3` only, because `keyof` of a `Partial` record is still the eight kinds (`P2`). The pins are therefore not redundant with each other, and none is credited with a failure it did not show.

The base's static Stryker pass shows a hole the element table also closes: a `wraps: false` to `true` mutant on a non-wrapping row survives because no unit row reads a non-wrapping kind through the record. The table reads all six non-wrapping kinds, so once it lands that mutant is killed (plan 18 measures it).

## Deviations from Plan

None - plan executed exactly as written. The clone also linked the built `packages/*/lib` directories (the clone's `tsc -p packages/react/tsconfig.src.json` otherwise fails on unbuilt project references, TS6305) and carries no `reports` or generated Prisma client; the first `perl` edit of `P4` did not apply and nothing was recorded for it (a passing run records nothing), so `P4` was re-run with `sed`.

## Deferred Issues

`96-check.mjs scan-ids` over the whole range still exits 1 on `scripts/check-house-style.mjs:360` (plan 11's `until now`), carried by the orchestrator to the review. `scan-ids --commit 109ad3fb` is clean.

## Known Stubs

None.

## Threat Flags

None. The only tracked change is the evidence file; the clone is removed (`scratch-clean` and `scratch-clean --check` exit 0, no `.vitest/` or `.stryker-tmp/`), and `packages`, `scripts`, `spec`, `features`, `AGENTS.md` and the manifests are unchanged (T-96-25, T-96-26, T-96-SC).

## Self-Check: PASSED

- `node 96-check.mjs evidence --plan 13` over the fourteen tokens: exit 0.
- `node 96-check.mjs commit "docs(96-13): …" <D>96-RED-EVIDENCE.md`: exit 0; `unchanged`: exit 0.
- Commit `109ad3fb` is an ancestor of HEAD and ends with the one trailer.
