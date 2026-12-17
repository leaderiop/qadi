---
phase: QD-120-data-plane
plan: 18
subsystem: sink-wire
tags: [wire, version, renumber, untrusted-decode, spec]

requires:
  - phase: QD-120-data-plane
    provides: "the version-4 wire (plan 01), the readers of it (plans 03, 05, 12, 16)"
provides:
  - "WIRE_VERSION = 1 and WIRE_VERSIONS = [1], stated once in SinkWire.ts"
  - "every other version, and a missing key, is UnsupportedVersion with supported: [1]"
  - "fixtures/sinkWireV1.ts, the one set of sink-wire goldens"
  - "ADR-QD-238 and CCR-QD-531"
affects: [QD-120 plan 17]

requirements-completed: [DVDATA-02]

actuals:
  tokens: 183000
  tasks: 3
  commits: 3

plan_head_before: 059ee8fe32adc114e9849104373392a7b21a4ac4
plan_head_after: 75ced2469348af2eddd4adda79b06ec60a8c1c89

tech-stack:
  added: []
  patterns:
    - "A renumbering is proved by a scripted fixture rewrite that changes only the version digit"

key-files:
  created:
    - packages/core/test/fixtures/sinkWireV1.ts
    - spec/decisions/238-the-sink-wire-reads-only-its-current-version-renumbered-to-1.md
  modified:
    - packages/core/src/SinkWire.ts
    - packages/core/test/SinkCodec.test.ts
    - packages/audit/test/AuditEntry.test.ts
    - features/features/wire-versions/wire-versions.feature
    - scripts/check-package-install.mjs
    - spec/README.md
  deleted:
    - packages/core/test/fixtures/sinkWireV2.ts
    - packages/core/test/fixtures/sinkWireV3.ts
    - packages/core/test/fixtures/sinkWireV4.ts

key-decisions:
  - "ADR-QD-238: the wire is version 1, read alone; the pre-0.10 form keeps no version name"
  - "describeDecodeRefusal's advice reads 'read it with a build that reads that version, or have its sender write a version this reader reads'"

status: complete
completed: 2026-12-05
---

# Phase QD-120 Plan 18: Drop wire versions 2 and 3, renumber the wire to 1 Summary

## Reserved ids

- **ADR-QD-238** (reserved with `scripts/next-id.mjs` before any edit)
- **CCR-QD-531**

**One-liner:** `WIRE_VERSION` is 1 and `WIRE_VERSIONS` is `[1]` (version 4's exact shape, only the digit differs), every other version is `UnsupportedVersion` with `supported: [1]` in core, http, audit and the devtools source, and the spec and docs say so.

## Tasks and commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 | `d7c7aeda` | `SinkWire.ts` (constants, docs, the reworded refusal advice), `sinkWireV1.ts`, core tests |
| 2 | `c1e3e107` | every other reader's tests (audit, http, devtools), the BDD feature, gate 14's expectations, bench; the v2, v3 and v4 fixtures deleted |
| 3 | `75ced246` | ADR-QD-238, CCR-QD-531, the amended ADRs, behaviours, invariants, traceability, README and docs |

`SinkCodec.ts` needed no code edit: its schema literals, `isReadVersion` and `checkVersion` read `WIRE_VERSIONS`. Only its doc comments changed, as did those of `SinkRecordFields.ts`, `DecisionRecord.ts`, `AuditEntry.ts` and `AuditArchive.ts`.

## Expectation changes

Every row of the plan's `## Expectation changes` table was applied as written (SinkWire.tst.ts, SinkRecord.tst.ts, DecodeRefusal.test.ts including the new "2, 3, 4 and 5" test, SinkCodec.test.ts's read-set, golden and re-versioned-input rows, the audit, http, devtools, BDD and gate 14 rows). Changes beyond the table that follow from dropping v2 or renumbering to 1:

| File | Test or input | Old | New |
| ---- | ------------- | --- | --- |
| packages/audit/test/AuditEntry.test.ts | `_tag: "Nope"` input and the `envelope` constant | `version: 2` | `version: 1` (input re-versioned) |
| packages/audit/test/AuditEntry.characterisation.test.ts | stored-row inputs | `{ version: 2 }` | `{ version: 1 }` (input re-versioned) |
| packages/devtools/test/model/StreamSource.test.ts | several frame inputs | `version: 2` | `version: 1` (input re-versioned) |
| packages/audit/test/AuditDecisionSinkLive.test.ts | the written-row assertion | `'"version":4'` | `'"version":1'` |
| packages/core/test/UntrustedSeams.test.ts | R13 inherited input; new rows "version 2, 3 or 4 -> UnsupportedVersion carrying it, supported [1]" and R18 | version 2 | version 1; two refusal rows added |
| features/features/wire-versions | "no node ... marked undetermined" Then and the `DENIED_V2` constant | present | deleted (it only read version 2); scenario "A record of wire version 4, which this release no longer reads, is refused as unsupported" added |

No test expectation changed for any reason unrelated to dropping v2 or v3, renumbering to 1 or the reworded advice.

## Deviations from Plan

None - the plan was executed as written. Two doc phrasings were reworded after the plan's own acceptance grep flagged them in my SinkWire.ts comments ("the versions numbered 2 to 4").

## Verification

`pnpm vitest run` (9421 tests), `pnpm test:tstyche`, `pnpm test:bdd` (606), `pnpm typecheck`, `pnpm lint` (house-style clean; no budget count moved, so no AGENTS.md table changed), `pnpm spec:package`, `pnpm spec:examples`, `pnpm spec:website-examples`, `node scripts/spec-revise.mjs --check` and `verify-traceability.sh --strict` (21 pass, 0 fail) all pass.

## Known Stubs

None.

## Threat Flags

None. The refusal set only grew; no new surface.

## Notes

- Left alone on purpose: the hydration payload's own `version`, every CHANGELOG, existing CCR rows, `## 0.1x:` upgrade sections, `spec/overview.md`, `.changeset/*`, `120-17-PLAN.md` and `.planning/config.json` (its uncommitted change is not this plan's).
- A record written by any earlier build, an audit row included, is not readable. Plan 17 writes the changeset and upgrade note that say so.

## Self-Check: PASSED

Commits `d7c7aeda`, `c1e3e107`, `75ced246` exist and are ancestors of HEAD; `sinkWireV1.ts` and ADR-QD-238 exist; `sinkWireV2.ts`, `sinkWireV3.ts` and `sinkWireV4.ts` are gone.
