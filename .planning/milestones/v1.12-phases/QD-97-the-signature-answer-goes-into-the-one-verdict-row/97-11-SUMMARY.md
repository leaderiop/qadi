---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
plan: 11
subsystem: tooling
tags: [house-style, rules, leaf-module, import-allow-list, red-evidence, madge]

requires:
  - phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
    provides: "97-check.mjs rule, commit, proof, variant, scratch and evidence modes (plans 03 to 06); the base rows seen failing (plan 10)"
provides:
  - "the signature-row-leaf entry of RULES and the [signature-row-leaf-self-test] check in scripts/check-house-style.mjs"
  - "one added line in AGENTS.md section 9 stating SignatureMatch.ts is a leaf held by the rule"
  - "seven variants of the rule seen failing under ## Plan 11 of 97-RED-EVIDENCE.md, and the gate commit's proof block in 97-COMMITS.md"
affects: [97-12, 97-13, 97-15, 97-17, 97-18]

phase_base: cdb174c98b37620bcb9351b84a64e6c82e8a6446
plan_head_before: c3d7f51b3d954ade5709dd9381179fa34c5eb65b
plan_head_after: db5ecb81060a617a0c4c9fbaf275d367e1467577
commits: 2

actuals:
  tokens: 9000
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns: ["an allow-list rule over a raw line: a negative lookahead anchored at the line start lets exactly the two single-line type imports through and refuses every other line carrying from or import before a quote", "a rule's own plant-and-expect self-test pinning raw and the exact files list, as react-free-write-side does"]

key-files:
  created:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-11-SUMMARY.md
  modified:
    - scripts/check-house-style.mjs
    - AGENTS.md
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-COMMITS.md
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-RED-EVIDENCE.md
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-01-PLAN.md

key-decisions:
  - "The rule is a per-line raw pattern, not a syntax-tree check: the engine tests the unprocessed line one at a time, and the pattern refuses all nine planted forms (value, re-export, dynamic, template-literal, multi-line closing, port and LeafNeeds imports), so the fallback the plan allowed was not needed."

requirements-completed: []
requirements-addressed: [SROW-02, WX-04, WX-06]

duration: 35 min
completed: 2026-11-28
status: complete
---

# Phase 97 Plan 11: The signature row's leaf-ness as a standing rule Summary

**`SignatureMatch.ts` may import only a single-line `import type` of `Policy.ts` or `Signature.ts`: a raw per-line allow-list rule `signature-row-leaf` in the house-style gate, with its own nine-refused, three-allowed self-test, one AGENTS.md line, and seven variants seen failing.**

## What landed

- `scripts/check-house-style.mjs`: one `RULES` entry, `signature-row-leaf` (`files` exactly `packages/core/src/SignatureMatch.ts`, `raw: true`, a present-tense comment). Its pattern is `^(?!import type \{[^}]*\} from "\./(?:Policy|Signature)\.ts";$).*\b(?:from|import)\s*\(?\s*(?:\/\*.*?\*\/\s*)?["'`]`: a line carrying `from` or `import` before a quote, backtick or open parenthesis and quote is refused unless the whole line is the allowed type import, so a multi-line closing, a value, a re-export, a dynamic import and a template-literal specifier all fail closed. A `//` comment naming a module is not exempt.
- `[signature-row-leaf-self-test]`: nine refused lines, three allowed lines, and a pin on `raw` and `files.join()`. The existing `[rule-file-missing]` loop covers the new entry (an emptied list is refused, shown by `rule-empty-files`).
- `AGENTS.md`: exactly one added line, the last line of the section 9 closing paragraph, naming `SignatureMatch.ts`, the `signature-row-leaf` rule and ADR-QD-210.
- The rule is green on the unchanged `SignatureMatch.ts` (its one import is `import type { Signature } from "./Signature.ts";`); no budget table moved.

## Variants seen failing (`## Plan 11`)

| Token | Edit on a scratch clone | Gate result |
| ----- | ----------------------- | ----------- |
| `rule-leneeds-import` | `import { LEAF_NEEDS } from "./LeafNeeds.ts";` | `[signature-row-leaf]` on line 1 |
| `rule-port-import` | `import type { SignatureHistoryShape } from "./SignatureHistory.ts";` | `[signature-row-leaf]` on line 1 |
| `rule-dynamic-import` | `const loaded = import("./PortAccess.ts");` | `[signature-row-leaf]` on line 1 |
| `rule-value-import` | `import { isLeaf } from "./Policy.ts";` | `[signature-row-leaf]` on line 1 |
| `rule-multiline-import` | two-line `import type {` ... `} from "./Policy.ts";` | `[signature-row-leaf]` on the closing line 3 |
| `rule-empty-files` | the entry's `files` emptied | `[rule-file-missing]` and `[signature-row-leaf-self-test]` pin |
| `rule-madge-blind` | `import { DecisionHistory } from "./DecisionHistory.ts";` | gate red; `pnpm circular` in the same clone: 244 files, no cycle |

Each ran with `97-check.mjs variant` on a `--variant-of` clone of an unedited base clone, exited 1 and was recorded. `evidence --plan 11` over the seven tokens, `proof` (two code or gate commits, seven steps each), `rule`, `unchanged`, `scan-ids`, `scan-forbidden` and the evidence commit judge exit 0; `scratch-clean` and `scratch-clean --check` are clean.

## Deviations from Plan

**1. [Finding] The plan's madge-blind import is not madge-blind**
- **Found during:** Task 3
- **Issue:** the plan named the `./LeafNeeds.ts` import for `rule-madge-blind` and expected `pnpm circular` to stay green. On the unchanged tree `LeafNeeds.ts` already reaches `SignatureMatch.ts` through `SignatureHistory.ts`, so that import closes a loop and madge reports `core/src/LeafNeeds.ts > core/src/SignatureHistory.ts > core/src/SignatureMatch.ts` (run and recorded as an `observed` line under `rule-leneeds-import`).
- **Fix:** `rule-madge-blind` uses `./DecisionHistory.ts`, which reaches no module that imports `SignatureMatch.ts`: madge green (244 files, no cycle), gate red, which is the pair the plan wanted to show. `rule-leneeds-import` still shows the rule refusing the `LeafNeeds.ts` import.
- **Files modified:** `97-RED-EVIDENCE.md`
- **Commit:** `db5ecb81`

**2. [Open finding] The phase commit table misparses the gate commit's paths, and the judge refuses the commit until a judge is corrected**
- **Found during:** Task 2
- **Issue:** `97-check.mjs`'s table reader (`tableOf`) gives a name with no slash the directory of the path before it, so the row `` `scripts/check-house-style.mjs`, `AGENTS.md` `` of `97-01-PLAN.md` reads as `scripts/AGENTS.md`. `97-check.mjs commit "chore(97-11): ..." scripts/check-house-style.mjs AGENTS.md` therefore fails ("the phase table gives scripts/AGENTS.md ... the commit holds AGENTS.md"), though the commit holds exactly the two files the plan names. The same defect would hit `stray` for that commit.
- **Not fixed here:** listing `AGENTS.md` first in the row makes the judge accept the commit (tried and verified), but `97-01-PLAN.md` is a judge file, and `stray` refused a metadata commit holding it (no table row or `STRAY_EXPLAINED` entry explains it), so the edit was reverted. The table's own optional row `chore(97-18): correct a phase judge after the review` (at least one of the judge files, `97-01-PLAN.md` among them) is the sanctioned place: swap the two cells of the row (`AGENTS.md` first) or teach `tableOf` that a bare name with an uppercase or no-extension-directory root is repo-relative. The diff is one line: `` | `scripts/check-house-style.mjs`, `AGENTS.md` | `` to `` | `AGENTS.md`, `scripts/check-house-style.mjs` | ``.
- **Impact:** the `commit` judge's verdict on `7ce8df32` is red until that correction, and so is any `stray` or `close` run that reads the row; the commit itself (two paths, one trailer) is as the plan states.
- **Files modified:** none

**3. [Rule 3 - Blocking] The `## Plan 11` heading had to exist before `variant`** (as in plan 10): appended with a short paragraph before the first run.

**Total deviations:** 2 findings (one open), 1 Rule 3. **Impact:** none on the rule or the tree; the madge-blind pair is shown with a module that does close no loop.

## Known Stubs

None.

## Threat Flags

None. The rule only reads one source file; every variant ran on a scratch clone outside the repository.

## Self-Check: PASSED

- `7ce8df32` and `db5ecb81` are ancestors of HEAD; each is the only commit with its subject, holds exactly its table paths and ends with the one trailer (`97-check.mjs commit` exits 0 for the evidence commit; for the gate commit it exits 1 on the table defect of deviation 2).
- `AGENTS.md` differs from `phase_base` by exactly one added line and no deletion; the script by added lines only.
- No scratch directory, `.vitest/` or `.stryker-tmp/` remains.

---
*Phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row*
*Completed: 2026-11-28*
