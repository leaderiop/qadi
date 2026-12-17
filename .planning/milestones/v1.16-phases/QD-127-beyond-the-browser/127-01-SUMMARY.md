---
phase: QD-127-beyond-the-browser
plan: 01
subsystem: spec
tags: [adr, cli, mcp, devtools, spec-first, surface-snapshot]

requires:
  - phase: QD-126-exploring
    provides: the sealed environment, the closed Grant concept, the sandbox-dev-only sentinel pattern, standing approval 8
provides:
  - "127-01-base.sha, the commit the phase starts from (640451fc9)"
  - "127-surface-base.json, the public surface before the phase (1372 exports over 15 entries)"
  - "ADR-QD-249, the forty-five decisions of beyond the browser, the nine flag resolutions and the planner's choices"
  - "ADR-QD-250, the CLI as an application"
  - "ADR-QD-049 revision 1.1, the served island"
  - "the id ledger below, the six CCRs reserved by role"
affects: [127-02, 127-05, 127-07, 127-38]

actuals:
  tokens: 51000
  tasks: 3
  commits: 3

plan_head_before: 640451fc9034d79fd0ed0fd92657548912c69060
plan_head_after: 36b2a339d18175a25f914f87ad25fae4e45c70a7

tech-stack:
  added: []
  patterns:
    - "an application exception to the library rules is written as an ADR with exact, two-direction checked gate rows"
    - "a superseded sentence stays as a blockquote under its correction"

key-files:
  created:
    - .planning/phases/QD-127-beyond-the-browser/127-01-base.sha
    - .planning/phases/QD-127-beyond-the-browser/127-surface-base.json
    - spec/decisions/249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md
    - spec/decisions/250-the-cli-is-an-application-effect-as-a-dependency-the-runtime-in-one-bin-and-a-bundled-island.md
  modified:
    - spec/decisions/049-the-second-shell-is-a-cli.md
    - spec/decisions/index.yaml
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "ADR-QD-249 states Config.Redacted (capital R, the installed spelling) where the context wrote the lower-case form"
  - "ADR-QD-250 amends ADR-QD-049 and only reads ADR-QD-099, so ADR-QD-099 is not edited"
  - "ADR-QD-049's 'Not decided here' section is renamed 'Decided since', its old text kept as a blockquote"
  - "no decision id of the D-NN form appears in either ADR; the decisions are cited by area"

requirements-completed: [DVCLI-01, DVCLI-02, DVCLI-03, DVCLI-04, DVMCP-01, DVMCP-02, DVMCP-03, DVJOIN-01, DVJOIN-02]

coverage:
  - id: D1
    description: "127-01-base.sha holds the phase's base commit, written before any other edit"
    verification:
      - kind: other
        ref: "test -s .planning/phases/QD-127-beyond-the-browser/127-01-base.sha"
        status: pass
    human_judgment: false
  - id: D2
    description: "127-surface-base.json is the public surface at the base commit, taken after pnpm build and before any packages edit"
    verification:
      - kind: other
        ref: "node scripts/surface-diff.mjs snapshot (1372 exports over 15 entries)"
        status: pass
    human_judgment: false
  - id: D3
    description: "ADR-QD-249 states every decision, the flag resolutions and the planner's choices, indexed and traced"
    requirement: DVCLI-04
    verification:
      - kind: other
        ref: "bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0) and node scripts/spec-revise.mjs --check"
        status: pass
    human_judgment: true
    rationale: "Fidelity of the prose to the context's decisions and rejected alternatives is a reading, not a test"
  - id: D4
    description: "ADR-QD-250 records the application exception; ADR-QD-049 is revision 1.1 with its superseded sentences as blockquotes"
    verification:
      - kind: other
        ref: "verify-traceability --strict and spec-revise --check; grep of the named tokens in the acceptance criteria"
        status: pass
    human_judgment: true
    rationale: "Whether the amendment reads as a correction and not a rewrite is a reading"
  - id: D5
    description: "The 49-row id ledger and no change under packages, examples or scripts"
    verification:
      - kind: other
        ref: "git diff --name-only <base> HEAD -- packages examples scripts prints nothing"
        status: pass
    human_judgment: false

duration: 19 min
completed: 2026-12-10
status: complete
---

# Phase 127 Plan 01: Spec first, part one Summary

**The base sha, the pre-phase surface snapshot, ADR-QD-249 (every decision of beyond the browser), ADR-QD-250 (the CLI as an application) and ADR-QD-049 revision 1.1, with no `src` edit.**

## Performance

- **Duration:** 19 min
- **Started:** 2026-12-10T22:52:21Z
- **Completed:** 2026-12-10T23:11:08Z
- **Tasks:** 3
- **Files modified:** 8 (4 created, 4 modified under `spec/` and the phase directory)

## Accomplishments

- `127-01-base.sha` (`640451fc9`) written first, then `pnpm build` and `surface-diff.mjs snapshot`: 1372 exports over 15 entries.
- ADR-QD-249 states the phase's forty-five decisions by area with each rejected alternative, quotes the orchestrator's resolution of the nine flags and fixes the planner's choices (module names, `x-qadi-session`, `/qadi-cli/config`, the fence, the caps, the constant-time comparison, the redis probe, the `#joins` condition). Revision 1.1 adds the identity record.
- ADR-QD-250 records `@qadi/cli` as an application: `effect` `~4.2.0` as a dependency, platform-node `4.2.0` with its never-loaded `redis` peer, Node `>=22.19.0`, the bin under `CLI_BIN_BUDGET`, the Vite-bundled island in `files`.
- ADR-QD-049 is revision 1.1: the deciding argument and the served-page question are answered, the superseded text kept as `>` blockquotes.
- Both new ADRs are indexed (`spec/decisions/index.yaml`), traced (`spec/traceability.md`, ADR rows) and registered as CCR-QD-572.

## Task Commits

1. **Task 1: base sha, surface snapshot, CCR ledger, ADR-QD-249** - `520a2d97f` (docs)
2. **Task 2: ADR-QD-250 and ADR-QD-049 revision 1.1** - `f433f6051` (docs)
3. **Task 3: the identity record in ADR-QD-249** - `36b2a339d` (docs)

**Plan metadata:** the commit that adds this file (docs: complete plan)

## Id ledger

Ids marked "reserved by the context" were reserved with `scripts/next-id.mjs` before this plan and were not re-reserved. The six CCRs were reserved here, one `node scripts/next-id.mjs CCR` call per role, in this order. Only `ccr-adrs` is registered in `spec/README.md` so far (the later roles are reserved and unused, which the register tolerates as gaps until their plans use them).

| # | Role | Kind | Id |
| - | ---- | ---- | -- |
| 1 | adr-beyond | ADR | ADR-QD-249 |
| 2 | adr-application | ADR | ADR-QD-250 |
| 3 | beh-package-help | BEH | BEH-QD-1043 |
| 4 | beh-credentials | BEH | BEH-QD-1044 |
| 5 | beh-upstream-url | BEH | BEH-QD-1045 |
| 6 | beh-upstream-client | BEH | BEH-QD-1046 |
| 7 | beh-exit-codes | BEH | BEH-QD-1047 |
| 8 | beh-tail-backlog-live | BEH | BEH-QD-1048 |
| 9 | beh-tail-output | BEH | BEH-QD-1049 |
| 10 | beh-terminal-safety | BEH | BEH-QD-1050 |
| 11 | beh-explain | BEH | BEH-QD-1051 |
| 12 | beh-explain-whynot-remedies | BEH | BEH-QD-1052 |
| 13 | beh-catalogue-file | BEH | BEH-QD-1053 |
| 14 | beh-serving-island | BEH | BEH-QD-1054 |
| 15 | beh-loopback-listener | BEH | BEH-QD-1055 |
| 16 | beh-per-run-secret | BEH | BEH-QD-1056 |
| 17 | beh-host-origin-methods | BEH | BEH-QD-1057 |
| 18 | beh-proxy-routes | BEH | BEH-QD-1058 |
| 19 | beh-several-upstreams | BEH | BEH-QD-1059 |
| 20 | beh-production-dock | BEH | BEH-QD-1060 |
| 21 | beh-mcp-transport-stdout | BEH | BEH-QD-1061 |
| 22 | beh-mode-toolset | BEH | BEH-QD-1062 |
| 23 | beh-annotations | BEH | BEH-QD-1063 |
| 24 | beh-grants-per-call | BEH | BEH-QD-1064 |
| 25 | beh-whynot-capability | BEH | BEH-QD-1065 |
| 26 | beh-redaction-boundary | BEH | BEH-QD-1066 |
| 27 | beh-untrusted-fields | BEH | BEH-QD-1067 |
| 28 | beh-tool-inputs | BEH | BEH-QD-1068 |
| 29 | beh-seven-read-tools | BEH | BEH-QD-1069 |
| 30 | beh-no-live-source | BEH | BEH-QD-1070 |
| 31 | beh-drafts-deployment | BEH | BEH-QD-1071 |
| 32 | beh-call-bounds | BEH | BEH-QD-1072 |
| 33 | inv-no-runtime-in-src | INV | INV-QD-506 |
| 34 | inv-credential-never-argv | INV | INV-QD-507 |
| 35 | inv-no-redirect-https-only | INV | INV-QD-508 |
| 36 | inv-terminal-no-controls | INV | INV-QD-509 |
| 37 | inv-proxy-loopback-secret | INV | INV-QD-510 |
| 38 | inv-mcp-stdout-jsonrpc | INV | INV-QD-511 |
| 39 | inv-toolset-fixed | INV | INV-QD-512 |
| 40 | inv-grants-every-call | INV | INV-QD-513 |
| 41 | inv-redaction-untrusted | INV | INV-QD-514 |
| 42 | inv-sealed-fixtures-no-live | INV | INV-QD-515 |
| 43 | inv-joins-dev-only | INV | INV-QD-516 |
| 44 | ccr-adrs | CCR | CCR-QD-572 |
| 45 | ccr-behaviors | CCR | CCR-QD-573 |
| 46 | ccr-server | CCR | CCR-QD-574 |
| 47 | ccr-surface | CCR | CCR-QD-575 |
| 48 | ccr-claims | CCR | CCR-QD-576 |
| 49 | ccr-joins | CCR | CCR-QD-577 |

The joins add two more behaviours only if their plans run; they take numbers reserved then (the context's rule), so the thirty above never renumber.

## Files Created/Modified

- `.planning/phases/QD-127-beyond-the-browser/127-01-base.sha` - the phase's base commit
- `.planning/phases/QD-127-beyond-the-browser/127-surface-base.json` - the public surface before the phase, compared in plans 05, 07 and 38
- `spec/decisions/249-beyond-the-browser-...md` - the phase ADR, revision 1.1
- `spec/decisions/250-the-cli-is-an-application-...md` - the application exception
- `spec/decisions/049-the-second-shell-is-a-cli.md` - revision 1.1
- `spec/decisions/index.yaml`, `spec/traceability.md`, `spec/README.md` - the two ADR entries and the CCR-QD-572 row (`spec/README.md` 1.632, `spec/traceability.md` 1.512)

## Decisions Made

Autonomous, in the ADRs: the planner's choices of section i of ADR-QD-249 (module names, the session header `x-qadi-session`, the proxy's `/qadi-cli/config` and `/u/<index>/<segment>`, the `⟦untrusted⟧` fence, code-point caps counted after escaping, the CLI caps in `Bounds.ts`, `CATALOGUE_TEXT_BOUND` 1,000,000 and `COMMAND_INDEX_BOUND` 500, `Mac.timingSafeEqual` over HMAC digests, the `registerHooks` redis probe, the `Listener` seam, the `#joins` condition, `MountDevtoolsOptions.upstreams`, `NotGranted` in the explain answer, the bin-only skip in gate 13 and `surface-diff.mjs`, the agreement member hosted in the devtools test directory).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `Config.redacted` corrected to `Config.Redacted`**
- **Found during:** Task 1 (reading 127-PATTERNS.md, verified fact 1)
- **Issue:** the context writes `Config.redacted("QADI_TOKEN")`; the installed `effect@4.2.0` exports `Config.Redacted` only (`Config.d.ts:1441`), and the plan's acceptance criterion names `Config.Redacted`.
- **Fix:** ADR-QD-249 uses the installed spelling and says the context's form is corrected.
- **Files modified:** the ADR only.
- **Committed in:** `520a2d97f`

**2. [Rule 3 - Blocking] ADR-QD-250's link in ADR-QD-249 written as plain text in Task 1**
- **Found during:** Task 1 (the verify command runs the relative-link check, and ADR-QD-250 does not exist until Task 2)
- **Fix:** plain text `ADR-QD-250` in Task 1's commit, converted to a link in Task 2's.
- **Committed in:** `f433f6051`

**3. [Rule 1 - Accuracy] ADR-QD-250 amends ADR-QD-049 and reads ADR-QD-099, instead of amending ADR-QD-099**
- **Found during:** Task 2 (editing would have required an unplanned ADR-QD-099 revision, and the plan lists only ADR-QD-049)
- **Fix:** Status reads "amends ADR-QD-049; reads ADR-QD-099".
- **Committed in:** `f433f6051`

**Total deviations:** 3 auto-fixed (1 bug, 1 blocking, 1 accuracy). **Impact:** none on scope; each is a wording or ordering correction.

## Issues Encountered

- `127-carry-notes` (`/private/tmp/claude-502/qadi-v116-kit/p127x/carry-notes.txt`) does not exist, so there were no carried notes to act on.
- `verify-traceability.sh --strict` takes over two minutes on this host and ran in the background three times; every run passed 21 of 21 checks.
- Plan 01's note for later plans: the Task 1 CCR ledger reserves `ccr-behaviors` (573), `ccr-server` (574), `ccr-surface` (575), `ccr-claims` (576) and `ccr-joins` (577); their README rows are written by the plans that use them.

## Known Stubs

None. This plan writes spec text and two planning files only.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 02 can state the Surface section of ADR-QD-249 (left as a heading) and write `spec/behaviors/41-devtools-beyond-the-browser.md` with BEH-QD-1043 to BEH-QD-1072 in the ledger's order; plans 05, 07 and 38 compare against `127-surface-base.json`.
- Requirements are not marked complete here (the orchestrator marks them at phase close).

## Self-Check: PASSED

- Created files exist: `127-01-base.sha`, `127-surface-base.json`, ADR-QD-249, ADR-QD-250 (FOUND).
- Commits `520a2d97f`, `f433f6051` and `36b2a339d` are ancestors of HEAD (FOUND).
- `node scripts/spec-revise.mjs --check` exits 0; `bash spec/scripts/verify-traceability.sh --strict` passed 21 of 21 after Task 2; the same run after Task 3 showed every check PASS to the last printed row.
- `git diff --name-only <base> HEAD -- packages examples scripts` prints nothing.
- No `-NEXT` placeholder in either ADR; the ledger has 49 rows (2 ADR, 30 BEH, 11 INV, 6 CCR).

---
*Phase: QD-127-beyond-the-browser*
*Completed: 2026-12-10*
