---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
plan: 09
subsystem: testing
tags: [characterisation, signature, acted, leaf-verdicts, span, literal-tables, remedies-gap-list, proof, madge]

requires:
  - phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
    provides: "97-check.mjs with base-pins-held, net-held, rows, proof and circular (plans 03 to 06), the rows ledger (plan 05), the ledger of earlier-phase checks (plans 07, 08)"
provides:
  - "packages/core/test/LeafRowAgreement.test.ts: 36 literal signature rows and 12 + 4 literal acted rows, each read through the port, the fixture judgement and the span, green on the unchanged source"
  - "the gap list of D-13(c) against the five devtools files: empty, so no Remedies.outcomes.test.ts; table three of 97-ROWS.md cites 16 existing rows"
  - "the proof block and the madge line of the base rows' commit"
affects: [97-10, 97-12, 97-15, 97-17, 97-18]

phase_base: cdb174c98b37620bcb9351b84a64e6c82e8a6446
plan_head_before: fb0d09b4c761efb6b354403e7659bb740cc18a39
plan_head_after: 7efde405da946c903cca4fc58fa53a7a330ea1bd
commits: 2

actuals:
  tokens: 6100
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns: ["a characterisation whose rows are one line each over a builder that derives the fixture and the leaf from the axes a row names, and whose expectation is a literal in the same line", "readers as named adapters over Effect, so the move edits their bodies and the imports above them and no row"]

key-files:
  created:
    - packages/core/test/LeafRowAgreement.test.ts
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-COMMITS.md
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-09-SUMMARY.md
  modified:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-ROWS.md
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-RED-EVIDENCE.md

key-decisions:
  - "The devtools characterisation is not written: every outcome and skip of D-13(c) is already pinned by a literal remedy or skip reason in an existing title, so table three of the rows ledger is the record (D-14)."
  - "The titles of the new core file are listed in the rows ledger as plain lines under 'Added titles', not as table-two rows, because `rows` refuses a table-two row for any file that is not one of the nine edited ones."

requirements-completed: []
requirements-addressed: [SROW-01, WX-06]

duration: 5 min
completed: 2026-11-28
status: complete
---

# Phase 97 Plan 09: The base rows Summary

**The signature and acted leaves are pinned on the unchanged source: 36 signature rows and 16 acted rows, each a one-line literal expectation read through `askSignature`/`askActed`, the fixture judgement and the span, 7 tests, green on the first run and shown to fail when a literal is flipped. The Remedies gap list is empty, so the devtools characterisation is cited, not written.**

## Performance

- **Tasks:** 3 (the tracer row, the full product and the acted twin with the ledger, the gap list and the proof records)
- **Commits:** `a0dce5a8 test(97-09): pin the signature and acted rows against the port and the span` and `7efde405 docs(97-09): record the base rows' proof` (the `commit` judge accepts both: the stated paths only, one trailer)
- **Files:** one test file created (386 lines), the rows ledger grown by 30 lines, the proof file created, the evidence file grown by 11 lines

## Task 1: the tracer

One signature row (matched list, signer role absent, `Resource`, a site with an id) was read through all three readers against a literal and run alone: 1 test, green on the unchanged source. oxlint and the test typecheck were clean, and the file carried no quoted span key and no `as` beyond `as const`.

## Task 2: the product, the acted twin, the ledger

**`LeafRowAgreement.test.ts`** holds two `describe` blocks and seven `it.effect` titles (nine titles in all, none carrying an id):

| Table | Rows | Readers | What a row says |
| ----- | ---- | ------- | --------------- |
| `EXPECTED_SIGNATURE_OUTCOMES` | 36 = 3 lists x 3 signer-role cases x 2 scopes x 2 sites | `readSignatureThroughPort`, `readSignatureThroughJudgement`, `readSignatureThroughSpan` | `Held` (matched, role absent or equal), `NoneMatching` (a list that meets neither the meaning nor the role), `NoneOnFile` (the empty list), or the literal failure `MissingResourceId` with no span answer (a `Resource` leaf at a site with no id: 9 rows) |
| `EXPECTED_ACTED_OUTCOMES` | 12 = 3 answers x 2 polarities x 2 scopes | `readActedThroughPort`, `readActedThroughJudgement` (the `HasActed` rows over a closed world, so 4 of the 12), `readActedThroughSpan` | `HasActed`: Acted to `Held`, NotActed to `NotPerformed`, Unknown to `Unknown`; `HasNotActed`: Acted to `Performed`, NotActed to `Held`, Unknown to `Unknown` |
| `EXPECTED_ACTED_WITHOUT_ID` | 4 | the same | a `Resource` acted leaf at a site with no id is `MissingResourceId` whether the store would say `Acted` or `Unknown`, and leaves no span answer |

The `Unknown` answer comes from `scriptedPort(decisionHistoryPort, () => PortReply.answer("Unknown"))`; no port is broken by hand. The span's matched value is read through `decodeSpan(signatureHistoryPort.attributes.answer, …)`, the history span's through `decisionHistoryPort.attributes.answer`; no span key is quoted. Every literal was derived from the specification's reading of a row (a signature on file is read subject-wide under `Any` and must be keyed to the site's resource under `Resource`; a role the leaf does not name is not compared), and no literal had to be changed for the code: all 7 tests were green on the first run.

The one title that reads one reader against another is "the span says matched exactly when the signature row holds": over the 36 rows the span's matched value is `true` exactly when the port read's outcome is `"Held"`, and a read that failed before the port answered counts as not matched.

**Failing direction.** Before the commit, two literals were flipped by hand in the working tree (`matched, equal, Resource, withId` from `Held` to `NoneMatching`, and `Unknown, HasNotActed, Any, withId` from `Unknown` to `NotPerformed`); the two tests that loop the tables failed on exactly those rows, with the row name in the message, and the file read green again from a copy. Plan 10 shows the base rows failing against source variants.

**Checks on the commit:** `rows` (210 titles of 9 files, the added titles listed), `net-held` (268 test files byte-identical), `scan-forbidden` (386 added lines), `scan-ids`, `base-pins-held` (the file's titles, its two pinned tables and everything but its imports and four adapters, as its birth commit made it), `trailers` (one trailer on every commit), `pnpm exec oxlint` and the test typecheck.

## Task 3: the Remedies gap list, the proof and the madge verdict

| D-13(c) outcome or skip | Pinned by (existing title) | File |
| ----------------------- | -------------------------- | ---- |
| a signature already held: no remedy | stays silent about a signature the fixtures already hold | `Remedies.test.ts` |
| an event already listed: no remedy; `hasNotActed` proposes nothing | stays silent about an edge or event the fixtures already list; proposes nothing for hasNotActed, whose remedy is a removal | `Remedies.test.ts` |
| none on file | offers the signature the policy names, built from its node; applies a signature remedy as the row the port answers from | `Remedies.test.ts` |
| none matching | offers a signature when the fixtures hold a different one | `Remedies.test.ts` |
| acted, not performed: the remedy names the event | offers an edge and an event, keyed to the resource in the check; offers an edge or event when the fixtures list a different one | `Remedies.test.ts` |
| `MissingResourceId` | declines a resource-scoped signature when the check names no resource id; declines an edge or an event when the check names no resource id; treats a non-string resource id as absent | `Remedies.test.ts` |
| unreadable-row refusals | a fixture row it cannot key is skipped with its refusal and offered no row, while core fails the read (signature and history); a row whose getter throws, a row that is a throwing proxy, a list that is a revoked proxy | `RemedySignatureConformance.test.ts`, `RemedyActedConformance.test.ts`, `RemedyTotality.test.ts` |

Each cited title pins a literal remedy label or a literal skip reason (read in the files, not assumed), so the **gap list is empty**: `Remedies.outcomes.test.ts` is not written and its commit is dropped. Table three of `97-ROWS.md` holds the 16 cited rows (one per outcome or skip above, the unreadable ones five), and `rows --close` reports nothing about table three (its only complaints are the open fates the move closes).

`proof --record` for the test commit passed 7 steps (typecheck, build, house-style, `vitest` 205 files and 5007 tests, tstyche 481 passed and 2 skipped, api-surface 943, surface compare equal at 948) and `circular --record --clone` found no cycle in 244 files; both are committed in the proof commit, with a `## Plan 09` section in the evidence file above the madge line. `proof` and `circular` exit 0 over the tree.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The ledger refuses a table-two row for a file that is not one of the nine edited ones**
- **Found during:** Task 2, adding the new file's titles to table two
- **Issue:** `97-check.mjs rows` reads a table-two row only for `EDITED_TESTS` and prints `has a row for LeafRowAgreement.test.ts, which is no edited test file`; the plan says to add every new title there and to run `rows`, and the `commit` judge needs `97-ROWS.md` in the commit.
- **Fix:** the nine titles are listed as plain lines under the empty table, with a sentence saying why (`base-pins-held` judges them from the birth commit), so `rows` passes and the commit holds the ledger. The judge was not edited (only plan 18's optional judge-correction commit may).
- **Files modified:** `97-ROWS.md`
- **Commit:** `a0dce5a8`

**2. [Rule 3 - Blocking] The commit was amended once to hold table three**
- **Found during:** Task 3, after the first test commit existed
- **Issue:** the gap list is empty, so the plan makes no devtools commit and table three has no commit of its own; the proof commit may hold only the two records, and the ledger is a path of the test commit.
- **Fix:** table three was written into `97-ROWS.md` and the test commit amended before any proof was recorded (`21fabe99` became `a0dce5a8`; same subject, same paths, one trailer).
- **Files modified:** `97-ROWS.md`
- **Commit:** `a0dce5a8`

**Total deviations:** 2 auto-fixed (both Rule 3). **Impact:** none on the characterisation; both concern where the ledger records the new file and the cited rows.

## Findings the next plans must know

- **Plan 10:** the three readers are `readSignatureThroughPort`, `readSignatureThroughJudgement` and `readSignatureThroughSpan` (plus `readActedThroughPort`, `readActedThroughJudgement`, `readActedThroughSpan`); variants (a) to (d) of the phase's base list should be caught by the literal tables in the loops ("every signature row reads as its literal outcome …", "every acted row reads as its literal outcome …") and the span ones by the span comparison and the missing-id title.
- **Plan 12:** `base-pins-held` allows the move to edit the imports and the bodies of `readSignatureThroughPort`, `readSignatureThroughJudgement`, `readActedThroughPort` and `readActedThroughJudgement` only. The span readers, `failed`, `signatureRow`, `actedRow`, `storeOf`, `MISSING_ID`, `EXPECTED_ACTED_WITHOUT_ID` and the types are held as written. They need no edit: the span readers ignore the read's result, and `askSignature` and `askActed` are called with the arguments they take today. The imports to change are `signatureAnswerFromSignatures` and `actedAnswerFromEvents` (renamed), and the bodies call `LEAF_VERDICTS.HasSignature`, `LEAF_VERDICTS.HasActed` and `LEAF_VERDICTS[row.leaf._tag]` with the port's answer today.
- **Plan 17 and 18:** the rows ledger holds the new file's titles as plain lines, not table-two rows; a later judge reading table two for it would find none by design.

## Known Stubs

None.

## Threat Flags

None. Only test files and phase records changed; no source file, no manifest and no network surface.

## Self-Check: PASSED

- `packages/core/test/LeafRowAgreement.test.ts`, `97-COMMITS.md` and this summary exist; `a0dce5a8` and `7efde405` are ancestors of HEAD and each is the only commit with its subject (`97-check.mjs commit` exits 0 for both).
- `rows`, `net-held`, `base-pins-held`, `proof`, `circular`, `scan-forbidden`, `scan-ids`, `trailers` and the earlier-phase ledger (`121 runs, all match their rows`) exit 0; nothing in `packages/*/src` changed since `phase_base`; the tree is clean in the paths the plan names; no `.vitest/` or `.stryker-tmp/` is left.

---
*Phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row*
*Completed: 2026-11-28*
