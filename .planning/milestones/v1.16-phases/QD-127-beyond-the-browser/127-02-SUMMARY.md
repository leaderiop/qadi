---
phase: QD-127-beyond-the-browser
plan: 02
subsystem: spec
tags: [spec, behaviours, invariants, traceability, surface-lists, mcp, cli, proxy]

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plan 01's ADR-QD-249 and ADR-QD-250, the id ledger (BEH-QD-1043 to 1072, INV-QD-506 to 516, CCR roles) and the base sha and surface snapshot"
provides:
  - "spec/behaviors/41-devtools-beyond-the-browser.md: BEH-QD-1043 to BEH-QD-1072, 30 behaviours in plan order, each with its Must-not line and its test layer"
  - "INV-QD-506 to INV-QD-516 in spec/invariants.md, each naming holders; INV-QD-516 kept whether or not the joins land"
  - "the document registered in behaviors/index.yaml, the README (behaviour row and CCR-QD-573 row) and traceability (30 BEH rows, 11 INV rows, no test path yet)"
  - "127-surface-expected.txt (17 ADDED lines) and 127-surface-expected-deferred.txt (13), and ADR-QD-249's Surface section holding both lists, the deferral rule and the changed-without-name-change types"
affects: [QD-127 plans 03 to 38, plan 38 surface compare, the joins' plans, the docs plan]

actuals:
  tokens: 31000
  tasks: 3
  commits: 5

tech-stack:
  added: []
  patterns:
    - "A behaviour states its Must-not line and the layer that will hold it before any code exists"
    - "The public surface is stated as two plain ADDED lists before any barrel is edited, with a deferral rule for the joins"

key-files:
  created:
    - spec/behaviors/41-devtools-beyond-the-browser.md
    - .planning/phases/QD-127-beyond-the-browser/127-surface-expected.txt
    - .planning/phases/QD-127-beyond-the-browser/127-surface-expected-deferred.txt
    - .planning/phases/QD-127-beyond-the-browser/deferred-items.md
  modified:
    - spec/behaviors/index.yaml
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md
    - spec/decisions/249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md

key-decisions:
  - "The proxy forwards the upstream's Content-Type, Cache-Control and Vary and then sets its own Cache-Control: private, no-store, which wins, so exactly one Cache-Control header leaves (matches ADR-QD-249 section d; a first draft had the proxy drop the upstream's)"
  - "BEH-QD-1067 counts length in code points after escaping, never counts the fence against the cap, and cuts before a whole escape or pair, never inside one"
  - "Each terminal refusal states its cause and then one fix (UI contract amendment 1), stated once in BEH-QD-1047 and referenced by the commands' refusal lines; the tail verdict field is 11 wide (amendment 2)"
  - "simulate and SimulationOptions are recorded as a planner addition to the context's list of public names"

patterns-established:
  - "Cite a CCR number in spec text only after its README row exists; name the other roles (ccr-surface) by role"
  - "A reference to a merge gate in spec text names its script in the same paragraph (gate 11)"

requirements-completed: [DVCLI-01, DVCLI-02, DVCLI-03, DVCLI-04, DVMCP-01, DVMCP-02, DVMCP-03, DVJOIN-01, DVJOIN-02]

coverage:
  - id: D1
    description: "BEH-QD-1043 (one bin, offline help) and INV-QD-506, the tracer that proved the document passes the spec gates"
    requirement: "DVCLI-04"
    verification:
      - kind: other
        ref: "node scripts/spec-revise.mjs --check && bash spec/scripts/verify-traceability.sh --strict (21 pass, 0 fail)"
        status: pass
  - id: D2
    description: "BEH-QD-1044 to BEH-QD-1072 and INV-QD-507 to INV-QD-516 with traceability rows"
    requirement: "DVCLI-01"
    verification:
      - kind: other
        ref: "loop over ^## BEH-QD-1043..1072 and INV-QD-506..516, strict traceability 21 pass, node scripts/check-dod-table.mjs shows no hit in 41-devtools or the plan's traceability rows"
        status: pass
  - id: D3
    description: "The two pre-stated surface lists (17 and 13) and ADR-QD-249's Surface section"
    requirement: "DVMCP-03"
    verification:
      - kind: other
        ref: "awk counts 17 and 13, diff of the 17-list minus the four join names against the deferred file, spec-revise --check, strict traceability"
        status: pass
  - id: D4
    description: "DVJOIN-01 and DVJOIN-02: the joins' rule stated as INV-QD-516 (no behaviours, by design; their plans own the numbers)"
    requirement: "DVJOIN-01"
    verification:
      - kind: manual_procedural
        ref: "spec/invariants.md INV-QD-516 (three worded states, copies and identifies, never decides)"
        status: pass

duration: 35 min
completed: 2026-12-10
status: complete
plan_head_before: 5b2e47cf11bfaeff60b1de418fa54f80e3817c9e
plan_head_after: 205f7e302a71f9353a3fc9bc81a9921663df0ac3
commits: 5
---

# Phase 127 Plan 02: Spec first, part two Summary

**Thirty behaviours (BEH-QD-1043 to 1072), eleven invariants (INV-QD-506 to 516) and the phase's public surface as two pre-stated ADDED lists, all written before any code, with the probe's edges named.**

## Performance

- **Duration:** about 35 minutes
- **Tasks:** 3 of 3 (task 1 a tracer, then two autos)
- **Files:** 9 touched (4 created, 5 modified), none under `packages/`, `examples/` or `scripts/`

## Accomplishments

- **Tracer (task 1).** The document with BEH-QD-1043 and INV-QD-506 went through the spec gates alone first: spec-revise check, strict traceability (21 pass, 0 fail) and the greps. It passed, so the other 29 behaviours were added to a shape already proven. Tracer gate result: verified, continued.
- **Behaviours (task 2).** BEH-QD-1044 to 1072 in the context's order: credentials, upstream URL, upstream client, exit codes, tail, terminal safety, explain, the catalogue, the served island, the loopback listener, the secret, Host and Origin, the proxy's fixed routes, several upstreams, the production dock, MCP transport, mode and tool set, annotations, grants per call, the `whyNot` capability, redaction, `Untrusted`, tool inputs, the seven read tools, sealed sources, draft tools with the diagnostics deployment, and call bounds. Each carries a Must-not line from the threat model's section 4 and a Tests line naming its layer.
- **The probe's edges** are stated in the behaviour text: a field at its cap is not truncated and one code point over is (with `length` the original's exact count); an empty field is a fenced empty `Untrusted`; a cut never splits a pair or a `\u{…}` escape (1067); an empty backlog answers `held: 0`, two identical records are two rows, order is kept (1069); `/u/<N-1>/` is forwarded and `/u/<N>/` refused (1058); a secret one byte off is refused (1056).
- **Acceptance rows:** 1062 states `tools/list` equals exactly the seven names and nothing a session sends changes it; 1065 states the dock and `qadi explain` keep why-not under read while the MCP requires `whyNot`; `grep -c "opens"` over the document is 0 (INV-QD-516 says the chip copies and identifies).
- **Surface lists (task 3).** 17 ADDED lines in UTF-16 order and the 13-line deferred list; ADR-QD-249's Surface section holds both, the deferral rule (plan 38 uses the deferred file only when `127-joins-deferred.md` exists), the types that change without a name change and the rule for a name the lists lack.

## Task Commits

1. **Task 1: BEH-QD-1043 and INV-QD-506 (tracer)** - `5cc3406e6`
2. **Task 2: BEH-QD-1044 to 1072 and INV-QD-507 to 516** - `9e6bbcf94`
3. **Task 3: surface lists and ADR-QD-249's Surface section** - `205f7e302`

The measured `commits: 5` is `git rev-list --count plan_head_before..HEAD` and includes two commits that are not this plan's: `0cfa4499f` and `ad5268d51`, Phase 126 fix commits that landed on the branch from another session while this plan ran. They touch `packages/react`; this plan's three commits touch no path under `packages/`, `examples/` or `scripts/` (checked per commit).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Gate 11 references named no command**
- **Found during:** Task 2 (`node scripts/check-dod-table.mjs` after writing spec text, as the owner rules require)
- **Issue:** Five "gate 14" mentions I wrote (two in the behaviour document, two traceability rows, one traceability row of plan 01's ADR-QD-250) did not name the gate's script, so gate 11 refused them.
- **Fix:** Added `node scripts/check-package-install.mjs` beside each mention.
- **Files modified:** spec/behaviors/41-devtools-beyond-the-browser.md, spec/traceability.md
- **Commit:** 9e6bbcf94

**2. [Rule 1 - Bug] Cache-Control wording contradicted the ADR**
- **Found during:** Task 2, writing BEH-QD-1058
- **Issue:** The first draft had the proxy drop the upstream's `Cache-Control`; ADR-QD-249 section d forwards it and then sets its own `private, no-store`.
- **Fix:** The behaviour follows the ADR, with the proxy's own header winning so one header leaves.
- **Commit:** 9e6bbcf94

### Verify command that cannot hold literally

Task 3's `test -z "$(git diff --name-only <base> -- packages examples scripts)"` fails on this branch because the two Phase 126 fix commits above changed `packages/react/src/SandboxRead.ts` and `packages/react/test/SandboxReadSuspension.test.ts`. The intent (this plan edits no source) holds: each of this plan's commits was checked on its own and lists no such path.

## Deferred Issues

- Gate 11 (`node scripts/check-dod-table.mjs`) is red on 13 references in ADR-QD-249 and 4 in ADR-QD-250, all written by plan 01 (see `deferred-items.md`). This plan did not add any. `pnpm check` stays red on gate 11 until the docs plan fixes them.

## Issues Encountered

None beyond the above. The strict traceability run takes about two to three minutes on this host; each was run to completion in the background, and the final one over the committed state.

## Known Stubs

None. Every `Tests` line in the new document and every "planned" traceability row names a layer that a later plan builds; none is a stub in code, because no code was written.

## Threat Flags

None. No new network endpoint, auth path or file access was introduced; this plan is documentation only. T-127-41 is mitigated (the lists are stated before any barrel is edited) and T-127-42 is mitigated by INV-QD-516.

## Notes for later plans

- Cite CCR-QD-574 to 577 in spec text only after the plan that owns each adds its README row; the roles `ccr-server`, `ccr-surface`, `ccr-claims`, `ccr-joins` are by name until then. Only 572 and 573 have rows.
- Every spec paragraph that says "gate N" must name its script in the same paragraph, or gate 11 fails.
- The behaviour sections still say "planned": each plan that builds one rewrites its section as built and fills its traceability test paths, as file 40 does.
- Plan 38 compares the barrels against `127-surface-expected.txt`, or `127-surface-expected-deferred.txt` only when `127-joins-deferred.md` exists.
- `.planning/config.json` carries the owner's uncommitted change and was never staged.

## Self-Check: PASSED

- FOUND: spec/behaviors/41-devtools-beyond-the-browser.md (30 BEH headings, 1043 to 1072)
- FOUND: .planning/phases/QD-127-beyond-the-browser/127-surface-expected.txt (17 ADDED)
- FOUND: .planning/phases/QD-127-beyond-the-browser/127-surface-expected-deferred.txt (13 ADDED)
- FOUND: INV-QD-506 to INV-QD-516 in spec/invariants.md
- FOUND commits: 5cc3406e6, 9e6bbcf94, 205f7e302 (ancestors of HEAD)
