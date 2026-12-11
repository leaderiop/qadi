---
phase: QD-127-beyond-the-browser
plan: 13
subsystem: cli
tags: [text-safety, terminal-escape, prompt-injection, untrusted-field, mutation-floor]

requires:
  - phase: QD-127-beyond-the-browser
    provides: the CLI package, its stryker config and the per-file floor list (plans 09 to 12)
provides:
  - "escapeControls and capCodePoints: the one escape both exits share"
  - "terminalSafe(text, cap): the escaped, capped terminal cell"
  - "Untrusted, UntrustedField, UNTRUSTED_FENCE, untrusted, checkedId: the fenced MCP field"
  - "Bounds.ts: the five caps, each with its reason"
  - "HOSTILE_STRINGS: the corpus later tests reuse"
affects: [127-14 tail, 127-15 explain, MCP tool plans, who-can and decisions output plans]

actuals:
  tokens: 21000
  tasks: 3
  commits: 4
plan_head_before: a9cfa61ec7731d132ec764ee8ae41c2473c7e2c6
plan_head_after: 0f891b544854e988e2d909e9a9cd042cf0287a23

tech-stack:
  added: []
  patterns:
    - "one escape (escapeControls) shared by the terminal exit and the MCP exit"
    - "a cut moves before an escape by tokenising into escapes and code points"
    - "a closed-kind table of id formats indexed by the kind"

key-files:
  created:
    - packages/cli/src/Escape.ts
    - packages/cli/src/TerminalText.ts
    - packages/cli/src/Bounds.ts
    - packages/cli/src/mcp/Untrusted.ts
    - packages/cli/test/Escape.test.ts
    - packages/cli/test/TerminalText.test.ts
    - packages/cli/test/mcp/Untrusted.test.ts
    - packages/cli/test/support/HostileCorpus.ts
  modified:
    - stryker.cli.mjs
    - scripts/check-mutation-files.mjs

key-decisions:
  - "A capped cell is the first `cap` code points of the escaped text plus `…`, so at most cap + 1 code points, as the plan's corpus rule states. Superseded by a833364e1 (orchestrator, decided autonomously): a capped cell holds at most cap code points with the … included, as the UI-SPEC's 64 characters and BEH-QD-1050 Rev 1.2 state."
  - "Escape counts as its own length (`\\u{1b}` is 6) in the cap, and an escape that would straddle the cut is dropped whole."
  - "checkedId formats: trace 32 and span 16 lower-case hex (W3C), evaluation id the characters of a UUID or `eval-1` up to 128, policy ref a safe-character name plus core's PolicyRefWire hash tail. Core states only the ref's tail, so the rest are stated in Untrusted.ts; a host id outside them becomes an Untrusted, never a raw string."
  - "length of an Untrusted is the original text's code-point count, fences and controls included."

requirements-completed: [DVCLI-01, DVMCP-02]

coverage:
  - id: D1
    description: "escapeControls writes every Cc, Cf, Zl and Zp code point as a lower-case \\u{hex} escape and leaves other text alone"
    requirement: DVCLI-01
    verification:
      - kind: unit
        ref: "packages/cli/test/Escape.test.ts#escapeControls"
        status: pass
    human_judgment: false
  - id: D2
    description: "terminalSafe escapes then caps, ending a capped cell in an ellipsis; a cut never splits a pair or an escape"
    requirement: DVCLI-01
    verification:
      - kind: unit
        ref: "packages/cli/test/Escape.test.ts#capCodePoints"
        status: pass
      - kind: unit
        ref: "packages/cli/test/TerminalText.test.ts#the hostile corpus through terminalSafe"
        status: pass
    human_judgment: false
  - id: D3
    description: "untrusted removes fences to a fixpoint, escapes, caps at the field bound, fences, and reports truncated and the original length"
    requirement: DVMCP-02
    verification:
      - kind: unit
        ref: "packages/cli/test/mcp/Untrusted.test.ts#untrusted caps, untrusted fences, untrusted escapes"
        status: pass
      - kind: unit
        ref: "packages/cli/test/mcp/Untrusted.test.ts#the hostile corpus through untrusted"
        status: pass
    human_judgment: false
  - id: D4
    description: "checkedId answers a format-valid id as it is and any other as an Untrusted"
    requirement: DVMCP-02
    verification:
      - kind: unit
        ref: "packages/cli/test/mcp/Untrusted.test.ts#checkedId"
        status: pass
    human_judgment: false
  - id: D5
    description: "The three modules are held at the per-file mutation floor"
    requirement: DVCLI-01
    verification:
      - kind: other
        ref: "pnpm exec stryker run stryker.cli.mjs --mutate <the three files>: Escape.ts 100, TerminalText.ts 100, Untrusted.ts 100"
        status: pass
    human_judgment: false

duration: 22min
completed: 2026-12-11
status: complete
---

# Phase 127 Plan 13: Text safety for both exits Summary

**One shared `escapeControls` makes record text safe for both CLI exits: `terminalSafe` caps a terminal cell and `untrusted` fences, escapes and caps an MCP field, with fence removal to a fixpoint and a hostile corpus later tests reuse.**

## Performance

- **Duration:** 22 min
- **Started:** 2026-12-11T01:42:00Z
- **Completed:** 2026-12-11T02:05:00Z
- **Tasks:** 3
- **Files modified:** 10

## Accomplishments

- `Escape.ts`: `escapeControls` (`\p{Cc}`, `\p{Cf}`, `\p{Zl}`, `\p{Zp}` to `\u{hex}`) and `capCodePoints`, which tokenises into escapes and code points so a cut can split neither a surrogate pair nor an escape.
- `TerminalText.ts` and `mcp/Untrusted.ts` both call `escapeControls`; `Bounds.ts` holds `TERMINAL_CELL_BOUND` 64, `EXPLAIN_TEXT_BOUND` 256, `UNTRUSTED_ID_BOUND` 256, `UNTRUSTED_REASON_BOUND` 1024 and `UNTRUSTED_LABEL_BOUND` 256, each with its reason.
- `checkedId(kind, value)` over the closed kinds `evaluation | trace | span | policyRef`, one format table indexed by the kind; the policy ref's hash tail is read from core's `PolicyRefWire`.
- `HOSTILE_STRINGS` (15 entries: instruction, forged fences, CSI, OSC, bidi, NUL, CR, C1, separators, format-only, 100,000 characters) run through both exits.
- Mutation scope: the three modules joined `stryker.cli.mjs` `mutate` and `perFileFloor` and `EXPECTED_FLOOR`; a scoped run scored Escape.ts 100, TerminalText.ts 100, Untrusted.ts 100.

## Task Commits

1. **Task 1 (tracer): one hostile subject id end to end** - `a28ad868f` (feat). Tracer verify re-run end to end (vitest and `tsc -b packages/cli`) passed before expansion.
2. **Task 2: the edges** - RED `acd9cb221` (test), GREEN `ac76e7fa8` (feat)
3. **Task 3: the corpus and the mutation scope** - `0f891b544` (feat)

**Plan metadata:** the docs commit that follows this file.

## TDD Gate Compliance (Task 2)

- **RED:** `packages/cli/test/mcp/Untrusted.test.ts` `checkedId` cases (20) failed with `TypeError: checkedId is not a function`, the planned export being absent; the other 20 cases of the two files already passed because Task 1 had written the cap, escape and fence code. Semantic assessment: the target tests executed and failed for the intended reason (the behavior did not exist); not a syntax, import or fixture fault.
- **GREEN:** `checkedId` and its format table; all 66 tests of the three files passed.
- The plan is `type: execute`, so `gsd_run check tdd-red-evidence` was not required; the RED commit precedes the GREEN commit.

## Files Created/Modified

- `packages/cli/src/Escape.ts` - the one escape and the code-point cap.
- `packages/cli/src/TerminalText.ts` - `terminalSafe`.
- `packages/cli/src/Bounds.ts` - the five caps with reasons.
- `packages/cli/src/mcp/Untrusted.ts` - `Untrusted`, `untrusted`, `checkedId`, `UNTRUSTED_FENCE`.
- `packages/cli/test/{Escape,TerminalText}.test.ts`, `packages/cli/test/mcp/Untrusted.test.ts`, `packages/cli/test/support/HostileCorpus.ts` - the cases and the corpus.
- `stryker.cli.mjs`, `scripts/check-mutation-files.mjs` - the mutation scope.

## Decisions Made

See `key-decisions`. One carry for later plans: the id formats other than the policy ref's tail are stated in `mcp/Untrusted.ts`, because core types every id as a string; if a later plan makes a host's evaluation-id service return characters outside `[A-Za-z0-9._:-]`, that id reaches an agent as an `Untrusted`, which is the safe direction.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] House rule `no-planning-id` refused D-13 and D-28 in comments**
- **Found during:** Task 3 (`node scripts/check-house-style.mjs`)
- **Issue:** doc comments cited the phase decision ids D-13 and D-28, which AGENTS.md section 11 refuses.
- **Fix:** cited DVCLI-01 and DVMCP-02 instead.
- **Files modified:** `Escape.ts`, `TerminalText.ts`, `mcp/Untrusted.ts`, `test/support/HostileCorpus.ts`
- **Verification:** house-style clean (1246 files)
- **Committed in:** `0f891b544`

**2. [Rule 1 - Bug] A mutant survived in `checkedId`'s field argument**
- **Found during:** Task 3 (scoped stryker run, Untrusted.ts 97.06)
- **Issue:** no test showed an invalid id is capped at the id bound.
- **Fix:** added a 300-character invalid trace id case; rerun scored 100.
- **Files modified:** `packages/cli/test/mcp/Untrusted.test.ts`
- **Committed in:** `0f891b544`

---

**Total deviations:** 2 auto-fixed (2 bug). **Impact on plan:** none on scope.

## Issues Encountered

None.

## Verification

- `pnpm exec vitest run --project cli --maxWorkers=6`: 9 files, 179 tests passed.
- `node scripts/check-house-style.mjs`: clean. `pnpm spec:gates` (`node scripts/check-dod-table.mjs`): matches. `node scripts/check-api-surface.mjs` (gate 13): 1378 exports documented, no new export. `node scripts/spec-revise.mjs --check`: clean.
- `pnpm typecheck` (whole repo including test configs): exit 0.
- The full `stryker.cli.mjs` run and `node scripts/check-mutation-files.mjs` over its report were not run here (scoped run on the three new files only); the existing four files were not re-mutated.

## Known Stubs

None.

## Threat Flags

None. T-127-63 and T-127-64 are mitigated by `terminalSafe`, `untrusted` and the corpus tests.

## Next Phase Readiness

Every later command prints record text through `terminalSafe(text, TERMINAL_CELL_BOUND)` (or `EXPLAIN_TEXT_BOUND`), and every MCP tool returns record text through `untrusted` or `checkedId`. `HOSTILE_STRINGS` is in `packages/cli/test/support/HostileCorpus.ts` for their tests.

## Self-Check: PASSED

All eight created files and both modified files exist; commits `a28ad868f`, `acd9cb221`, `ac76e7fa8`, `0f891b544` are on the branch.

---
*Phase: QD-127-beyond-the-browser*
*Completed: 2026-12-11*
