---
phase: QD-96-gate-kind-facts-live-beside-gatekind
plan: 11
subsystem: tooling
tags: [house-style, layering, react-free, rule-file-missing, seen-failing, scratch-clone]

requires:
  - phase: QD-96-gate-kind-facts-live-beside-gatekind
    provides: GateWriter.ts importing only core types and DeveloperSignals.ts (plans 01-10), the variant, proof and circular modes of 96-check.mjs
provides:
  - the `react-free-write-side` RULES entry of scripts/check-house-style.mjs (a raw per-line pattern over `from` and `import` of react, react-dom and @effect/atom-react, with subpaths and either quote, listing only GateWriter.ts)
  - the `[rule-file-missing]` check beside `[stale-exemption]`: every RULES[].files entry must name a file on disk
  - one bullet in section 13 of AGENTS.md naming the React-free leaf and the rule
  - the rule commit's proof block (7 steps, exit 0) and madge line, and five variants seen failing under `## Plan 11`
affects: [96-12, 96-13, 96-19]

phase_base: 860c43e903db1b401bd0bff09c563bb536e088db
plan_head_before: 9d6f4514
plan_head_after: 2f0f7ec075015bc839c872184f5142de53e5cbe8
commits: 2

actuals:
  tokens: 4000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["a rule's file list is itself checked: a listed path that is absent fails, so a rename cannot ungate the new name"]

key-files:
  created: []
  modified:
    - scripts/check-house-style.mjs
    - AGENTS.md
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-COMMITS.md
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-RED-EVIDENCE.md

key-decisions:
  - "The pattern is /\\b(?:from|import)\\s*\\(?\\s*[\"'](?:react|react-dom|@effect\\/atom-react)(?:\\/[^\"']*)?[\"']/, raw and with no comment skipping, so a static, type-only, side-effect, multi-line (the line holding the specifier) and dynamic form are each refused and `reactive`, `@qadi/core`, `effect/reactivity/Atom` are not."
  - "The madge line was written by hand after a genuine `pnpm circular` run on a shared clone of the rule commit, because `circular --record` refuses a commit that touches no packages/ path."

requirements: [GKIND-02, WX-01, WX-06]
requirements-completed: []

duration: about 15 min
completed: 2026-11-28
status: complete
---

# Phase 96 Plan 11: The React-free write side as a standing rule Summary

**`GateWriter.ts` importing anything from `react`, `react-dom` or `@effect/atom-react` now fails the merge gate in every import form, and a rename of a file a rule lists fails too, both seen failing on a clone of the rule's own commit before the record moves.**

## Accomplishments

- Commit `7dde3b08` (`chore(96-11): make the write side's React-free claim a standing rule`): one `RULES` entry (`react-free-write-side`, `files: ["packages/react/src/GateWriter.ts"]`, `raw: true`, no `skipLineComments`), the `[rule-file-missing]` loop after `[stale-exemption]` (36 lines added to the script, none removed), and one added line in section 13 of AGENTS.md (1 added, 0 removed). `node scripts/check-house-style.mjs` reads 655 files and 86 type-test files, clean; `96-check.mjs rule`, `scan-ids`, `scan-forbidden` and oxlint pass.
- Commit `2f0f7ec0` (`docs(96-11): record the rule's proof and its variants seen failing`): the rule commit's block in `96-COMMITS.md` (typecheck, build, house-style 655/86, vitest 46 files 733 tests, tstyche 61, api-surface 943, surface-diff equal 948 exports over 10 entries, all exit 0) and `## Plan 11` of `96-RED-EVIDENCE.md`: the madge line (244 files, no cycle) and five variants, each exit 1.

## Variants seen failing

Each ran `node scripts/check-house-style.mjs` on a shared clone of `7dde3b08` with the edit applied to the clone only.

| Token | Edit | Failing text |
| ----- | ---- | ------------ |
| `import-type` | `import type { RefObject } from "react";` after the DeveloperSignals import | `GateWriter.ts:30  [react-free-write-side]` and the line |
| `multi-line` | `import {` / `  useRef,` / `} from "react";` over three lines | `GateWriter.ts:32  [react-free-write-side]` and `} from "react";`; lines 30 and 31 are not reported, only the line holding the specifier is read |
| `side-effect` | `import "react-dom/client";` | `GateWriter.ts:30  [react-free-write-side]` |
| `dynamic` | `const lazy = import("@effect/atom-react/Hooks");` | `GateWriter.ts:30  [react-free-write-side]` |
| `renamed-file` | `GateWriter.ts` renamed in the clone | `packages/react/src/GateWriter.ts  [rule-file-missing] a rule's file list names no file; ...` |

The house-style counts at the rule commit are 655 files and 86 type-test files, unchanged. The only other file list in `RULES` (`no-port-span-key-literals`, three files) passes the new check on the tree.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocker] `circular --record` refuses a commit that touches no packages/ path**
- **Found during:** Task 2
- **Issue:** the plan says the madge line is recorded though no `packages/` path changed, but `judgeCircularRecord` returns `touches no packages/ path, so it has no madge verdict to record` for this commit with and without `--clone`.
- **Fix:** made a shared clone of `7dde3b08` (as `makeCircularClone` does: node_modules links, the prisma generated copy), ran `pnpm circular` there (244 files, no cycle) and appended the line in the format `circularLine` writes. The plain `circular` mode accepts it and still counts one code commit with a madge line. `96-check.mjs` was not edited.
- **Files modified:** 96-RED-EVIDENCE.md
- **Commit:** 2f0f7ec0

**2. Evidence order**
- The plan says `## Plan 11` is appended above the madge line. `variant` inserts blocks after the heading's existing lines, so the madge line sits first under `## Plan 11` and the five blocks follow, as under `## Plan 09`. `evidence --plan 11` and `circular` both pass.

**Total deviations:** 1 auto-fixed (blocker), 1 ordering note. **Impact:** none on the rule or its proof.

## Known Stubs

None.

## Threat Flags

None. The commit adds no endpoint, auth path, file access or schema; T-96-21 and T-96-22 are mitigated and seen failing as above, and no package manifest or lockfile moved (T-96-SC).

## Notes for the next plan

- `96-check.mjs unchanged` reports AGENTS.md and scripts/check-house-style.mjs as differing from phase_base, as intended after this commit; `rule` is the judge of that difference.
- GKIND-02 stays a flagged assumption through plan 12; no requirement is marked complete here.

## Self-Check: PASSED

- `7dde3b08` and `2f0f7ec0` are ancestors of HEAD; `96-check.mjs commit` passes for both subjects, `trailers` and `stray` for 26 commits at the rule commit.
- `evidence --plan 11` for the five tokens, `proof` (2 code commits, 7 steps each, exit 0) and `circular` pass; `scratch-clean` removed the clone.
