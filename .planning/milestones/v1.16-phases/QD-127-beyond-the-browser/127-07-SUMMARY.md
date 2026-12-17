---
phase: QD-127-beyond-the-browser
plan: 07
subsystem: devtools
tags: [catalogue, untrusted-decode, schema, effect-v4, qadi-devtools]

requires:
  - phase: QD-127-beyond-the-browser
    provides: "127-02 stated the four names in the surface lists before any barrel was edited"
provides:
  - "`decodeCatalogue(text)`: catalogue file text to the dock's `Catalogue`, or a refusal stage, through core's `untrustedDecoder` alone"
  - "`CatalogueWire` (the file's schema), `CATALOGUE_TEXT_BOUND` (1,000,000) and the closed `CatalogueWireRead`"
affects: [qadi devtools command, qadi mcp command, 127-38 surface compare]

actuals:
  tokens: 14000
  tasks: 3
  commits: 3
plan_head_before: 147f1ecf3900533d5f3188d88909432d5c9d59f1
plan_head_after: f2ee88aa1778cc111f175636ae418621f082734c

tech-stack:
  added: []
  patterns:
    - "A hand-written recursive type first, closed by one `Schema.suspend`, for the role schema"
    - "Length check, then `untrustedDecoder(schema, { unknownKeys: \"refuse\" })` built once at module scope, as `Pins.ts` does"

key-files:
  created:
    - packages/devtools/src/model/CatalogueWire.ts
    - packages/devtools/test/model/CatalogueWire.test.ts
  modified:
    - packages/devtools/src/index.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - spec/overview.md
    - spec/README.md
    - spec/decisions/249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md

key-decisions:
  - "`CATALOGUE_TEXT_BOUND` is a constant beside its codec, not a `ModelBounds` row (recorded deviation from D-15)"
  - "A decoded catalogue holds `{ policies, roles }` only; the file's `version` is checked and dropped"
  - "A role's `permissions` and `inherits` are required keys, as core's `Role` requires them"

patterns-established:
  - "A refusal carries its stage and nothing of the text; a test plants a marker in every hostile input and checks the refusal never holds it"

requirements-completed: [DVCLI-03, DVMCP-01]

coverage:
  - id: D1
    description: "A catalogue file's text with a named policy and an inheriting role decodes to the dock's Catalogue through the one untrusted decoder"
    requirement: DVCLI-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/CatalogueWire.test.ts#decodes one named policy and one inheriting role to the dock's catalogue"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every refusal stage names itself, the text bound is exact, and no refusal holds any of the input"
    requirement: DVMCP-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/CatalogueWire.test.ts#never carries the text: a refusal holds its stage alone"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/CatalogueWire.test.ts#reads text of exactly CATALOGUE_TEXT_BOUND characters and refuses one more as TooLong"
        status: pass
    human_judgment: false
  - id: D3
    description: "The four names are public, listed in overview.md and pinned, and the surface compare shows only names in the expected list"
    requirement: DVCLI-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/surface.test.ts; pnpm test:tstyche packages/devtools; node scripts/check-api-surface.mjs; node scripts/surface-diff.mjs compare"
        status: pass
    human_judgment: false

duration: 25min
completed: 2026-12-11
status: complete
---

# Phase 127 Plan 07: The catalogue file's codec Summary

**One strict, bounded codec for the catalogue file: `decodeCatalogue` reads `{ version: 1, policies, roles }` only through core's `untrustedDecoder` and refuses a long, non-JSON, deep or malformed file by stage without echoing it.**

## Performance

- **Duration:** about 25 min
- **Completed:** 2026-12-11
- **Tasks:** 3
- **Files modified:** 8 (2 created)

## Accomplishments

- `CatalogueWire.ts`: the schema (policy bodies through core's `Policy`, roles through a recursive role schema beside it, `PermissionSchema` for each permission), `decodeCatalogue`, `CATALOGUE_TEXT_BOUND` and the closed `CatalogueWireRead` (`Decoded { catalogue }` | `Refused { stage }`). The module has no `Schema.decode*`, `JSON.parse`, `onExcessProperty` or `exceedsJsonDepth` token, so `UNTRUSTED_DECODE_BUDGET` did not move.
- Tests: the tracer case, an empty catalogue, the bound's exact edge (`CATALOGUE_TEXT_BOUND` decodes, `CATALOGUE_TEXT_BOUND + 1` is `TooLong`, and text at the bound that is not JSON is `NotJson`, not `TooLong`), `NotJson`, `TooDeep`, ten `Malformed` shapes, a policy named `__proto__` kept as an own key, and a marker planted in five hostile inputs that no refusal may hold.
- The four names are published in module-path order, with a value list entry, a tag pin, four `overview.md` rows (Rev 1.274) and the partial surface compare.

## Task Commits

1. **Task 1: tracer, one catalogue end to end** - `6e2a653bb` (feat)
2. **Task 2: every refusal stage, the bound's edges, the text never echoed** - `1d62b5481` (test)
3. **Task 3: publish the four names** - `f2ee88aa1` (feat)

**Plan metadata:** the docs commit that carries this SUMMARY.

## ModelBounds decision (Task 2 acceptance)

**`catalogueText` is a recorded deviation, not a `ModelBounds` row.** A row is a store the dock model holds or an accumulator inside it, with an occupancy the model reads, and `ModelBounds.test.ts` checks the rows against `StoreMembers<DockModel>` and `ModelAccumulatorName` in both directions. The dock model never holds the file's text (the CLI reads it once at startup and hands the model the decoded `Catalogue`), so a row would need an invented store and an occupancy of zero for ever. `ModelBounds.ts` and its test are unchanged and pass. The deviation from D-15 is recorded in ADR-QD-249 Rev 1.3 (planner's choices) and in CCR-QD-575 (`ccr-surface`), opened here in `spec/README.md`. Plan 38 already expects "the catalogue bound's row or its recorded deviation".

## Decisions Made

See `key-decisions`. The `version` key is checked by the schema (`Schema.Literal(1)`) and dropped from the decoded value, because `Catalogue` has no `version`.

## Deviations from Plan

### Recorded deviation (named by the plan)

**1. [D-15 deviation, plan-sanctioned] `CATALOGUE_TEXT_BOUND` is not a `ModelBounds` row**
- **Found during:** Task 2
- **Fix:** constant beside the codec; recorded in ADR-QD-249 Rev 1.3 and CCR-QD-575; reported here
- **Committed in:** `f2ee88aa1`

### Auto-fixed

**2. [Rule 1 - Bug] A `D-15` planning id in a doc comment tripped `[no-planning-id]`**
- **Found during:** Task 1 verify (`node scripts/check-house-style.mjs`)
- **Fix:** the comment cites ADR-QD-249 and BEH-QD-1053 instead
- **Committed in:** `6e2a653bb`

### TDD note

Task 2 carries `tdd="true"`, but the tracer's implementation already satisfied every case, so no RED run exists for it: the cases were written after Task 1's `decodeCatalogue` and all passed on first run. The cases were checked to be discriminating by construction (each stage has its own input, and the bound test checks both sides of the edge), not by a failing run. There is no separate RED commit and no `## TDD Gate Compliance` gate for this plan (`type: execute`).

**Total deviations:** 1 recorded (plan-sanctioned), 1 auto-fixed. **Impact:** none on the public surface.

## Owner-approved expectation changes

None. No existing test expectation was changed. `surface.test.ts` and `surface.tst.ts` only gained the planned members (additive, as the standing item (8) allows; no existing assertion changed).

## Issues Encountered

- The first `surface.tst.ts` edit added `CatalogueWireRead` to the `export type { ... }` list instead of the import list; tstyche reported `Cannot find name` and the import was added.
- The one-shot verify script for Task 3 ended after the snapshot step when run in the background (the compare exits 1 when it finds differences); the compare and the expected-list check were rerun by hand and are clean: only the 11 names the expected list holds appear, and no `REMOVED`, `CHANGED`, `KIND` or `ENTRY` line.

## Verification

- `pnpm vitest run --project devtools --maxWorkers=6` on `CatalogueWire.test.ts`, `ModelBounds.test.ts` and `surface.test.ts`: pass
- `pnpm exec tsc -b packages/devtools` and `tsc -p packages/devtools/tsconfig.json --noEmit` (tests included): clean
- `pnpm test:tstyche packages/devtools` (both passes): 21 files, 156 tests pass
- `node scripts/check-house-style.mjs`: clean (`[untrusted-decode]` unmoved)
- `node scripts/check-api-surface.mjs` (gate 13): 1378 exports documented
- `node scripts/spec-revise.mjs --check` and `node scripts/check-dod-table.mjs`: pass
- `pnpm build`, then the partial surface compare: only expected `ADDED` lines (the plan's four plus the earlier plans' seven)
- Not run: `node scripts/check-package-install.mjs` (gate 14) and `bash spec/scripts/verify-traceability.sh --strict`, which the plan does not list for this task

## Known Stubs

None.

## Threat Flags

None. The mitigations T-127-49 (length check before parse, depth guard and strict keys inside `untrustedDecoder`) and T-127-50 (`Refused` holds only a stage, with a test) are in place. No route, import of a module or code evaluation was added.

## Next Phase Readiness

- Plans that read `--catalogue` (the `devtools` and `mcp` commands) call `decodeCatalogue(text)` after reading the file through `FileSystem`, and map `Refused.stage` to the startup refusal sentences without adding any file content.
- Carry for plan 10 or 38: `scripts/check-package-install.mjs`'s `DEVTOOLS_RUNTIME_PROBES` is a hand-written list and does not name `decodeCatalogue` (nor the phase's other new values); gate 14 does not require it, but a probe would be a stronger packed check.

## Self-Check: PASSED

- `packages/devtools/src/model/CatalogueWire.ts` and `packages/devtools/test/model/CatalogueWire.test.ts` exist
- Commits `6e2a653bb`, `1d62b5481` and `f2ee88aa1` are ancestors of HEAD

---
*Phase: QD-127-beyond-the-browser*
*Completed: 2026-12-11*
