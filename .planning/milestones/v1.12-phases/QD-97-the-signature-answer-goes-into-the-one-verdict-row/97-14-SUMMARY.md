---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
plan: 14
subsystem: release-notes
tags: [changeset, breaking, core, devtools]

requires:
  - phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
    provides: "the move (plan 12), its seen-failing proof (plan 13) and the changesets judge (plan 06)"
provides:
  - "the Breaking core changeset removing SignatureAnswer and naming isHeld, LeafOutcome, SignatureOutcome and ActedOutcome"
  - "the devtools patch changeset for the isHeld reading"
  - "the pending core changeset naming signatureOutcomeFromSignatures and actedOutcomeFromEvents"
affects: [97-15, 97-16, 97-17, 97-18]

phase_base: cdb174c98b37620bcb9351b84a64e6c82e8a6446
plan_head_before: 88379fc524a820113c0bfe17c2c9504cf786623a
plan_head_after: bf3b3d2899dd720949c2cdaf2a02647850f86109
commits: 1

actuals:
  tokens: 1200
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: []

key-files:
  created:
    - .changeset/core-signature-answer-is-the-row-outcome.md
    - .changeset/devtools-remedies-reads-held-from-core.md
  modified:
    - .changeset/core-signature-answer-from-signatures.md

key-decisions:
  - "The two fixture judgements were never released, so their rename is stated in the pending changeset that introduces them and carries no migration; only SignatureAnswer (released in 0.12.0) is described as removed."

requirements-completed: []
requirements-addressed: [SROW-04, WX-03]

duration: 8 min
completed: 2026-11-28
status: complete
---

# Phase 97 Plan 14: The Breaking core changeset and the devtools patch changeset Summary

**The release notes for the move: a Breaking `@qadi/core` minor that removes `SignatureAnswer` and names the four new exports, a `@qadi/devtools` patch for the `isHeld` reading, and the pending core changeset corrected to the renamed fixture judgements; nothing is versioned.**

## What each file says

- `.changeset/core-signature-answer-is-the-row-outcome.md` (`"@qadi/core": minor`, added): opens `**Breaking.**`, says `SignatureAnswer` is removed and nothing replaces it for a host (read the outcome `signatureOutcomeFromSignatures` returns, or the signature list), that `actedOutcomeFromEvents` answers an outcome for history alike, that `isHeld`, `LeafOutcome`, `SignatureOutcome` and `ActedOutcome` are new and that no outcome but a held one, `Unknown` included, reads as held, and that the span still records `qadi.matched` and never a count; it closes with the exact guide pointer.
- `.changeset/devtools-remedies-reads-held-from-core.md` (`"@qadi/devtools": patch`, added): the remedy sweep and the matcher check read held through `@qadi/core`'s `isHeld` over the renamed judgements' outcome; no export changes, each remedy and skip reason is the same.
- `.changeset/core-signature-answer-from-signatures.md` (edited, one line): the second paragraph now names `signatureOutcomeFromSignatures` and `actedOutcomeFromEvents` as answering the outcome the leaf's verdict row gives for what the fixture port answers, as a `Result` with no Effect; the sentence that each fixture's layer and judgement read one lookup is kept, and the first paragraph, front matter and closing line are untouched.

## Verification

- Task 1's three checks: ASCII (re-run with a BSD-safe `[^ -~]` count, 0 in all three files, since `grep -P` is unsupported by the macOS grep and the stated check would have passed on a grep error), front matter count 1, closing sentence count 1.
- `97-check.mjs changesets` exit 0; `scan-ids` exit 0; `unchanged` exit 0 (372 files of 23 paths equal the base); `97-check.mjs commit` exit 0.
- `pnpm exec changeset status --since=<phase_base>` exit 0, listing all nine fixed packages under minor.
- The commit holds exactly the three `.changeset/` paths, one trailer. `.changeset/config.json`, every manifest and every `CHANGELOG.md` are untouched; `changeset version` was never run.

## Commits

| Commit | Subject |
| ------ | ------- |
| `bf3b3d28` | `chore(97-14): add the breaking core changeset and the devtools patch changeset` |

## Deviations from Plan

**1. [Rule 3 - Blocking] The ASCII check in Task 1's `<verify>` cannot run on this host**
- **Found during:** Task 1 verify
- **Issue:** `/usr/bin/grep -P` is not supported by the macOS grep; the negated command passes on the usage error, so it proves nothing.
- **Fix:** ran `LC_ALL=C /usr/bin/grep -c '[^ -~]'` on the three files (0 each); the phase judge's own `nonAscii` check also passed. No file changed.
- **Commit:** none

**Total deviations:** 1 (verification tooling). **Impact:** none on the files.

## Known Stubs

None.

## Threat Flags

None. Release text only; no code, endpoint or schema.

## Self-Check: PASSED

- Files: the two added changesets and the edited one exist.
- Commit: `bf3b3d28` is an ancestor of `HEAD`.
