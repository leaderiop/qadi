---
phase: 97
review: 97-REVIEW.md
findings:
  - id: WR-01
    iteration: 1
    severity: warning
    disposition: fixed
    title: "The signature-row-leaf rule read one line at a time, so a specifier split from its from or import( passed"
  - id: IN-01
    iteration: 1
    severity: info
    disposition: fixed
    title: "Stale and miscounted fixtures in the leaf rule's self-test"
  - id: IN-02
    iteration: 1
    severity: info
    disposition: fixed
    title: "LEAF_VERDICTS: LeafVerdicts loses nothing a caller relied on, but its type pin became a tautology"
  - id: IN-03
    iteration: 1
    severity: info
    disposition: fixed
    title: "Header and cross-reference comments described the old import shape"
  - id: IN-04
    iteration: 1
    severity: info
    disposition: skipped
    title: "The public LeafOutcome is built from two aliases the barrel does not name"
  - id: IN-05
    iteration: 1
    severity: info
    disposition: partial
    title: "LeafRowAgreement.test.ts header and INV-QD-439 claimed more than the test checks"
  - id: IN-06
    iteration: 1
    severity: info
    disposition: fixed
    title: "A re-wrapped doc comment left a short line"
  - id: IN-01
    iteration: 2
    severity: info
    disposition: fixed
    title: "A regex literal holding a quote could hide an import from the whole-file text reading"
  - id: IN-02
    iteration: 2
    severity: info
    disposition: fixed
    title: "The INV-QD-440 traceability row omitted the split-specifier form"
  - id: IN-01
    iteration: 3
    severity: info
    disposition: skipped
    title: "LeafRowAgreement.test.ts header misdescribes its own readers"
  - id: IN-02
    iteration: 3
    severity: info
    disposition: skipped
    title: "The signature-row-leaf sentence sits inside the not-importable paragraph of AGENTS.md section 9"
  - id: IN-03
    iteration: 3
    severity: info
    disposition: fixed
    title: "The syntax-tree reading did not list a triple-slash reference directive"
open: 0
---

# Phase 97 — Review disposition

Three review passes under `--fix --all --auto`, the cap. Iteration 1 found 0 critical, 1 warning, 6 info; iteration 2 found
0/0/2; iteration 3 found 0/0/3, of which the third fix pass fixed one and skipped two for a stated phase-judge reason. No finding
is open. All decided autonomously 2026-11-28 under the owner's rule (the most complete and clean fix, not the simplest), so
`--all` put the info findings in scope, and where a reviewer offered a documented shortcut (iteration 2, IN-01) the orchestrator
directed the complete fix instead. Every fix was held to the phase's own judges: no judge or ledger edited by a fix,
`LeafRowAgreement.test.ts` as its birth commit made it but its imports and four adapters, no title of the nine ledgered test files
added, renamed or deleted, `scripts/check-house-style.mjs` only grown against the phase base (243 added, 0 deleted at
`9e7b607c`), and `AGENTS.md` still one added line. The iteration backups (`97-REVIEW.iterN.md`, `97-REVIEW-FIX.iterN.md`) stay
untracked, since the loop ended at the cap rather than on a clean pass.

| Iter | Finding | Severity | Disposition | Source |
|------|---------|----------|-------------|--------|
| 1 | WR-01 | warning | fixed | `38682429`: a whole-file reading `signatureLeafReaches` beside the per-line rule; it blanks comments, removes each allowed single-line type import and refuses any `import`, `from` or `require` left, so a split specifier, a split `import(`, a side-effect import and a split `export * from` are refused; ADR-QD-210 and INV-QD-440 describe it in place. Seen failing on a scratch clone: the old script refused none of the split forms, the new one all six. Completed by iteration 2's syntax-tree reading. |
| 1 | IN-01 | info | fixed | `a27f749a`: the refused fixture names `signatureOutcomeFromSignatures`, the comment says three allowed lines; `97-check.mjs quotes` failed on that fixture before and passes after. |
| 1 | IN-02 | info | fixed | `32715840`: the annotation `LEAF_VERDICTS: LeafVerdicts` kept (the review judged it loses nothing a caller relied on, and the `shape` judge keeps `ActedRow` non-exported); the tautological pin stays, its title being `kept`, and two exact-identity pins are added in the same title. Seen failing: on a scratch clone with `satisfies` restored the new file fails 2 assertions and the old file passes. |
| 1 | IN-03 | info | fixed | `980e2376`: the `LeafNeeds.ts` and `ScopedLeaf.ts` headers state the import shape as it is. Comments only. |
| 1 | IN-04 | info | skipped | Naming `BinaryOutcome` and `RelationshipOutcome` in the barrel would add two exports, which the `barrel` and `proof` judges refuse (exactly nine surface differences, 946); inlining their literals would state each outcome list twice to fix a consistency point. |
| 1 | IN-05 | info | partial | `a62fff99`: INV-QD-439 no longer says the agreement test catches a third reader of the match; it says no standing gate scans for one, as its Enforcement paragraph does. The test-file half is skipped: `LeafRowAgreement.test.ts`, header included, is held as its birth commit made it (`base-pins-held`). |
| 1 | IN-06 | info | fixed | `9aa06187`: the `Remedies.ts` doc paragraph reflowed, text unchanged. |
| 2 | IN-01 | info | fixed | `429ec612`: the leaf is also read through TypeScript's own parse, by a new child scan `scripts/lib/signature-leaf-scan.mjs` run through `runTypescriptChild` under a timeout, failing as `[signature-row-leaf-scan]` when it cannot run; it lists every import declaration, `import x =`, `export … from`, `import()`, `require()` and `import("…")` type, and the check refuses each that is not a named `import type` of `./Policy.ts` or `./Signature.ts`. Its self-test writes 22 plants to a temporary directory outside the repository. Seen failing on a scratch clone: a regex-hidden import appended to the real file passed the text reading and was refused by the scan. |
| 2 | IN-02 | info | fixed | `ad6ab014`: the INV-QD-440 traceability row names the split-specifier and regex-hidden forms and the syntax-tree reading. |
| 3 | IN-01 | info | skipped | `LeafRowAgreement.test.ts` is held as its birth commit made it, header included (`base-pins-held`). |
| 3 | IN-02 | info | skipped | A paragraph of its own needs a second line, and the phase holds `AGENTS.md` to exactly one added line against its base (`unchanged`, `GROWN`). |
| 3 | IN-03 | info | fixed | `9e7b607c`: the scan lists every `/// <reference path>` and `/// <reference types>` directive and the check refuses each (`reference lib` reaches no module and stays unlisted, as the scan's header says); three plants added. Seen failing before the scan change: the self-test refused neither planted directive. |

## Orchestrator findings outside the reviewed scope

- **Two phase judges misread the tree, and one review-time fixture was stale.** `97-check.mjs`'s table reader gave the bare
  `AGENTS.md` of the rule's row the directory of the house-style script before it, so `commit` and `stray` refused `7ce8df32`, a
  commit holding exactly the two paths its row names; and `judgeBarrel` refused any mention of `SignatureMatch` in the barrel,
  while D-09 puts exactly `export type { SignatureOutcome } from "./SignatureMatch.ts"` there and the `shape` judge requires it.
  Both corrected after the review in `776474cb` (the table's row `chore(97-18): correct a phase judge after the review`): a bare
  name that `LAYOUT_FILES` lists stays at the root, and the barrel may name the leaf module only by that one type line, exactly
  once, in the built entry and the source barrel (nine self-test cases, 1149). Seen failing on the tree: before the correction
  `barrel` refused the built entry and the source barrel and `stray` refused `7ce8df32`; after it both pass and `commit` accepts
  `7ce8df32`. The stale fixture name was the review's IN-01 (iteration 1) and is fixed by `a27f749a`.
- **`LEAF_VERDICTS` is annotated, not `satisfies`.** The move found that `satisfies LeafVerdicts` fails declaration emit with
  TS4023 once the acted rows' type names the non-exported `ActedRow`, which the orchestrator's scratch prototype (no declaration
  emit) did not show. The annotation keeps the key set exact; the review judged it sound (iteration 1, IN-02).

`32715840`, `980e2376` and `9aa06187` are the review fixes that touch `packages/`; their madge verdicts, each read from a clone of
its own sha (244 files, no cycle), are recorded in `d6b291ba` (the table row `docs(97-18): record the review fixes' madge
verdicts`). `980e2376` changes `LeafNeeds.ts` and `ScopedLeaf.ts` (comments), `9aa06187` changes `Remedies.ts` (a comment reflow)
and `32715840` changes a test of this phase, so the mutation and coverage measures are re-taken after them in
`97-REVIEW-MEASURES.md` (row `docs(97-18): record the measures re-taken after the review`). The review fixes are proven by
`pnpm check:pr` at HEAD.
