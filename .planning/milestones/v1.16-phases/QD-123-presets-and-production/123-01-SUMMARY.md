---
phase: QD-123-presets-and-production
plan: 01
subsystem: spec
tags: [adr, spec, presets, devtools, surface-diff, id-reservation]
status: complete

requires:
  - phase: QD-122-dock-island
    provides: the island, `mountDevtools`, the model's `ForeignLog` and the surface-diff form
provides:
  - ADR-QD-245, the presets ADR (server preset, log identity, client preset, `#mount` condition, on-demand loading, CSP table, stability split)
  - dated amendment notes on ADR-QD-053, 099, 236, 237 and 242
  - the 22-id ledger every later plan of the phase cites by role
  - the surface snapshot before the phase and the pre-stated surface diff
affects: [123-02 to 123-21]

actuals:
  tokens: 13000
  tasks: 3
  commits: 3
plan_head_before: 7b9a77a7f0ead095ee7490eb2bc5cfd339caa42a
plan_head_after: 9de842827098abba65bb9c2d0f9a113b0880cea9

tech-stack:
  added: []
  patterns:
    - "A new entry point is printed by `surface-diff.mjs compare` as one ENTRY line; its names are stated as `#` lines in the expected file"

key-files:
  created:
    - spec/decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md
    - .planning/phases/QD-123-presets-and-production/123-01-base.sha
    - .planning/phases/QD-123-presets-and-production/123-surface-base.json
    - .planning/phases/QD-123-presets-and-production/123-surface-expected.txt
  modified:
    - spec/decisions/index.yaml
    - spec/traceability.md
    - spec/README.md
    - spec/decisions/053-a-gate-can-be-found.md
    - spec/decisions/099-entry-points-are-a-closed-list.md
    - spec/decisions/236-the-devtools-routes-reauthorize-by-default-allow-exact-origins-and-serve-diagnostics.md
    - spec/decisions/237-the-devtools-source-is-fetch-based-states-its-connection-and-counts-its-gaps.md
    - spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md

key-decisions:
  - "The capacity the server preset accepts is an integer from 1 to 10,000, twice the 5,000-record backlog Phase 128's journeys load (decided autonomously)"
  - "The ForeignLog comparison is the reading's epoch against the baseline's epoch, never against the stream's, because the stream names its epoch only on record frames and ForeignLog applies only before one arrives (decided autonomously)"
  - "DevtoolsLoad is `Loaded | Refused { status } | Failed { stage: probe | chunk }`; an opaque redirect is Refused with status 0 (decided autonomously)"
  - "The dock sentinel text is `qd-dock-sentinel-b7e2c4`, fixed in the ADR so gate 14, the manifest check and the e2e specs agree"
  - "The expected surface diff is written in the form `compare` really prints: six ADDED lines and one ENTRY line for `@qadi/devtools/server`, whose four names are `#` lines"

requirements-completed: [DVPRE-01, DVPRE-02, DVPRE-03, DVPRE-04, DVPRE-05]

coverage:
  - id: D1
    description: "The presets ADR states every decision the later plans implement, indexed and traced"
    requirement: DVPRE-01
    human_judgment: true
    rationale: "Whether the ADR states each decision correctly is a reading; the spec gates prove only that it is indexed, traced and its revision header agrees"
  - id: D2
    description: "Every id the phase cites is reserved and ledgered; no placeholder was written"
    verification:
      - kind: other
        ref: "bash -c 'node scripts/spec-revise.mjs --check && bash spec/scripts/verify-traceability.sh --strict' < /dev/null (PASS 21, FAIL 0)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The surface before the phase is snapshotted and the expected diff is stated before any packages edit"
    requirement: DVPRE-05
    verification:
      - kind: other
        ref: "git status --porcelain -- packages examples scripts prints nothing; git diff --name-only <base> -- packages examples scripts prints nothing"
        status: pass
    human_judgment: false
---

# Phase 123 Plan 01: Presets ADR, ids and surface snapshot Summary

**ADR-QD-245 states the server preset (`@qadi/devtools/server`, required `deployment`, `redact` and `permission`, production only by a named `allowInProduction`), the client preset and its option list, the `#mount` fail-closed condition, on-demand loading with a closed `DevtoolsLoad`, the measured CSP table and the stability split, with 22 ids reserved and the surface snapshot taken before any `packages/` edit.**

Duration: about 1 h. 3 tasks, 3 commits, 13 files (4 created, 9 modified). No file under `packages/`, `examples/` or `scripts/` changed.

## Id ledger

Each row is the id a later plan cites by its role. The first ADR, BEH, INV and CCR are the four the planner reserved on 2026-12-07; the other 18 came from `node scripts/next-id.mjs`, one call per role, in the order below. `.git/qadi-reserved-ids.json` ends at CCR 554, ADR 245, BEH 971, INV 484. ADR-QD-244 was never used by this phase: a gap the register tolerates.

| # | Role | Kind | Id |
| - | ---- | ---- | -- |
| 1 | `adr-presets` | ADR | 245 |
| 2 | `beh-server-preset` | BEH | 959 |
| 3 | `beh-server-refusal` | BEH | 960 |
| 4 | `beh-log-identity` | BEH | 961 |
| 5 | `beh-remote-diagnostics` | BEH | 962 |
| 6 | `beh-client-preset` | BEH | 963 |
| 7 | `beh-subject-rebuild` | BEH | 964 |
| 8 | `beh-react-preset` | BEH | 965 |
| 9 | `beh-effect-ui-preset` | BEH | 966 |
| 10 | `beh-on-demand` | BEH | 967 |
| 11 | `beh-mount-condition` | BEH | 968 |
| 12 | `beh-no-global` | BEH | 969 |
| 13 | `beh-sentinel` | BEH | 970 |
| 14 | `beh-strict-csp` | BEH | 971 |
| 15 | `inv-production-routes` | INV | 481 |
| 16 | `inv-no-code-before-200` | INV | 482 |
| 17 | `inv-no-global-write` | INV | 483 |
| 18 | `inv-subject-isolation` | INV | 484 |
| 19 | `ccr-adrs` | CCR | 551 |
| 20 | `ccr-surface` | CCR | 552 |
| 21 | `ccr-claims` | CCR | 553 |
| 22 | `ccr-behaviors` | CCR | 554 |

Meanings fixed by the plan: INV-QD-481 a production server mounts only the routes `allowInProduction` names, each still guarded by `permission`; INV-QD-482 no dock code is requested before an exact 200 whose body decodes; INV-QD-483 no package source writes a property of a global object or mints a `Symbol.for` key; INV-QD-484 a record held under one `subjectKey` is never shown under the next. CCR-QD-551 (written here) covers the ADR text; 552 is for the `spec/overview.md` rows, 553 for the `spec/devtools-spec/` claims (plan 19) and 554 for the behaviour records (plan 19).

## Tasks

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | d4bbc3acc | ids reserved; ADR-QD-245 written with its index entry, traceability row and the CCR-QD-551 row; `123-01-base.sha` |
| 2 | 9a2e2818a | a dated 2026-12-07 note on ADR-QD-053, 099, 236, 237 and 242, each naming ADR-QD-245, with the index statuses and revisions |
| 3 | 9de842827 | `123-surface-base.json` from a fresh `pnpm build`, `123-surface-expected.txt`, and the ADR's "The pre-stated surface diff" section |

The tracer gate: its `<verify>` (`spec-revise --check` and `verify-traceability --strict`) passed (PASS 21, FAIL 0) before Task 2 started.

## Revised files

Revisions bumped with `scripts/spec-revise.mjs`: `spec/README.md` 1.587 to 1.589, `spec/traceability.md` 1.465 to 1.466, ADR-QD-245 1.0 to 1.1, ADR-QD-053 1.11 to 1.12, ADR-QD-099 1.6 to 1.7, ADR-QD-236 1.0 to 1.1, ADR-QD-237 1.1 to 1.2, ADR-QD-242 1.5 to 1.6. `spec/decisions/index.yaml` gained the ADR-QD-245 entry and the amended statuses of the five ADRs.

## Extra ADRs amended from the search

None. `git grep -n -e "hello frame" -e "only forward" -- spec/decisions` found only ADR-QD-060's unrelated "only forwarding ran a schema encode" and the new ADR's own rejection of a hello frame. A wider search (`ForeignLog`, `unknownParents`, `log epoch`, `thin react`) found ADR-QD-046 line 124 (a reconnecting reader with the same log epoch is sent only what it missed, which stays true), ADR-QD-192 line 110 and ADR-QD-197 lines 119 and 126 (the `DevtoolsDock`'s `unknownParents` prop, history about a component ADR-QD-242 already removed, left as written) and ADR-QD-242 line 160 (its own thin-wrapper intent, covered by the new note). ADR-QD-099's body still says `@qadi/devtools/react` is the package's only non-root entry point; the new note marks that as history, as ADR-QD-242's note did for the island's two subpaths.

## Deviations from Plan

**1. [Rule 1 - Bug in the plan] The expected surface file cannot hold ten `ADDED` lines.** Found during Task 3. `surface-diff.mjs compare` prints a new entry point as one line, `ENTRY @qadi/devtools/server is only in the second snapshot`, and never lists the names under it (checked in `compare`'s source; the Phase 122 expected file does the same for its three new entry points). The plan asked for ten `ADDED` lines including the four `@qadi/devtools/server` names, which plan 21's `diff` of the `ADDED|REMOVED|CHANGED` lines would then report as a finding on every run. I wrote the file in the form `compare` prints: six `ADDED` lines, the `ENTRY` line, and the four server names as `#` lines (ignored by plan 21's grep, and the one place `devtoolsServer (value)` appears, once). The ADR's surface section states the same. Consequence: this plan's own `awk` check (`exit n != 10`) reports 6 and fails, by design; every other check of Task 3 passes (snapshot non-empty, revision header agrees, `devtoolsServer (value)` once, `useProvidedDevtoolsFeed (value)` and `DevtoolsLoad (type)` in the ADR, `packages examples scripts` untouched). Plan 21 should expect six `ADDED` lines and one `ENTRY` line, plus any name a later plan records.

**2. [Rule 1 - Bug in the plan] The `git grep -n -E "(ADR|BEH|INV|CCR)-QD-NEXT" -- spec` criterion cannot print nothing.** Two pre-existing change-history rows, CCR-QD-403 and CCR-QD-192 in `spec/README.md`, quote the placeholders as history (the exemption AGENTS.md section 11 states). This plan added none: `git diff HEAD -- spec | grep -c "^+.*QD-NEXT"` was 0 before the first commit.

**3. [Process] `123-01-SUMMARY.md` holds the ledger.** The plan asks for the ledger in this file as the ids are reserved; the file was written once at the end, from the `next-id.mjs` output of Task 1, so the ledger is complete and in reservation order.

**Total deviations:** 2 plan defects handled in place, 1 process note. **Impact:** none on later plans except plan 21's expectation in deviation 1.

## Owner-approved expectation changes

None. No existing test, RED, characterization or value-pin expectation was touched; this plan edits spec text and phase artifacts only.

## Flagged assumptions (carried from the plan)

- ADR-QD-245, BEH-QD-959, INV-QD-481 and CCR-QD-551 were reserved by the planner and used first; no gap except the unused ADR-QD-244.
- D-05's comparison is the reading's epoch against the ForeignLog baseline's epoch, not the stream's (decided autonomously; the ADR says why).
- The capacity bound is 10,000 records, twice Phase 128's 5,000-record backlog (decided autonomously within D-04's discretion).
- `Failed { stage }` splits a network failure from a chunk failure inside the outcome D-12 names `Failed`; the union stays closed.
- DVPRE-01, DVPRE-04 and DVPRE-05 are `unclassified` edge rows in the probe's coverage report; they are carried as assumptions in plans 05, 06, 14 to 18 and 21.
- New in this plan: the sentinel text `qd-dock-sentinel-b7e2c4`, and the names `RemoteDiagnostics` (a closed union of a decoded reading, a refusal with its status, and a failure), `FetchDiagnosticsOptions`, `DevtoolsServerOptions`, `DevtoolsServer` (`{ layer, routes, ingest }`) and `DevtoolsDeployment`, all stated in the ADR for the implementing plans.

## Known Stubs

None.

## Threat Flags

None. The plan's register (T-123-01, T-123-02, T-123-13, T-123-SC): the ADR states the required `deployment`, `redact` and `permission`, the `never`-typed development `allowInProduction` and the throw at the call (T-123-01); the `development`-only eager condition (T-123-02); every id came from `next-id.mjs` and is ledgered above (T-123-13); no package was installed and `git diff <base> -- pnpm-lock.yaml package.json packages` is empty (T-123-SC).

## Self-Check: PASSED

- Files exist: ADR-QD-245, `123-01-base.sha`, `123-surface-base.json`, `123-surface-expected.txt` (checked with `[ -f ]`).
- Commits d4bbc3acc, 9a2e2818a and 9de842827 are ancestors of HEAD.
- `node scripts/spec-revise.mjs --check && bash spec/scripts/verify-traceability.sh --strict` passes (PASS 21, FAIL 0, SKIP 0).
- The ledger holds 22 rows, the first ADR, BEH, INV and CCR reading 245, 959, 481 and 551.
- Every ADR key string of Task 1's criteria occurs in ADR-QD-245: `@qadi/devtools/server`, `allowInProduction`, `NonEmptyReadonlyArray`, `10,000`, `epoch`, `#mount`, `DevtoolsLoad`, `useProvidedDevtoolsFeed`, `redirect: "manual"`, `adoptedStyleSheets`, `Symbol.for`.
