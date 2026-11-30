---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
reviewed: 2026-11-28T16:45:00Z
depth: standard
files_reviewed: 43
files_reviewed_list:
  - .changeset/core-signature-answer-from-signatures.md
  - .changeset/core-signature-answer-is-the-row-outcome.md
  - .changeset/devtools-remedies-reads-held-from-core.md
  - AGENTS.md
  - apps/website/src/content/docs/docs/reference/upgrading.md
  - packages/core/src/DecisionHistory.ts
  - packages/core/src/LeafNeeds.ts
  - packages/core/src/PortAccess.ts
  - packages/core/src/ScopedLeaf.ts
  - packages/core/src/SignatureHistory.ts
  - packages/core/src/SignatureMatch.ts
  - packages/core/src/Walk.ts
  - packages/core/src/index.ts
  - scripts/lib/signature-leaf-scan.mjs
  - packages/core/test/DecisionHistory.id.test.ts
  - packages/core/test/DecisionHistory.test.ts
  - packages/core/test/DecisionHistory.tst.ts
  - packages/core/test/LeafNeeds.test.ts
  - packages/core/test/LeafNeeds.tst.ts
  - packages/core/test/LeafRowAgreement.test.ts
  - packages/core/test/PortFacts.characterisation.test.ts
  - packages/core/test/PortRemote.test.ts
  - packages/core/test/SignatureHistory.id.test.ts
  - packages/core/test/SignatureHistory.test.ts
  - packages/core/test/SignatureHistory.tst.ts
  - packages/core/test/fixtureJudgement.ts
  - packages/core/test/surface.test.ts
  - packages/devtools/src/model/Remedies.ts
  - scripts/check-house-style.mjs
  - scripts/check-package-install.mjs
  - spec/README.md
  - spec/behaviors/06-services.md
  - spec/behaviors/29-devtools-simulator.md
  - spec/decisions/020-decision-history-port.md
  - spec/decisions/058-hassignature-a-ninth-service-and-a-decomposable-leaf.md
  - spec/decisions/094-a-port-is-described-once.md
  - spec/decisions/167-each-leafs-answer-becomes-a-verdict-in-one-row.md
  - spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md
  - spec/decisions/210-the-signature-answer-goes-into-the-one-verdict-row.md
  - spec/decisions/index.yaml
  - spec/invariants.md
  - spec/overview.md
  - spec/traceability.md
findings:
  critical: 0
  warning: 0
  info: 3
  total: 3
  necessity: 0
status: issues_found
---

# Phase QD-97: Code Review Report (re-review iteration 3)

**Reviewed:** 2026-11-28T16:45:00Z
**Depth:** standard
**Files Reviewed:** 43
**Status:** issues_found

## Summary

I re-read the whole listed scope and checked the iteration 1 and 2 fixes. The source and gate changes hold. I found no critical or warning defects, only three info items about wording and placement.

**Fixes verified**
- **WR-01 (leaf rule reads the whole file).** The whole-file text reading `signatureLeafReaches` removes each single-line `import type` of `./Policy.ts` or `./Signature.ts`, then blanks strings. It refuses any `import`, `from` or `require` left, so it fails closed. Its self-test pins nine refused whole files, plus the refused lines and the allowed files.
- **Syntax-tree reading (429ec612).** `scripts/lib/signature-leaf-scan.mjs` runs through `runTypescriptChild` with a timeout and a `[signature-row-leaf-scan]` failure path. It is built like `barrel-scan.mjs`. The self-test uses a temp directory outside the repo, so a plant never touches the tree. Its 22 plants cover each form in both directions, including the regex-literal-with-a-quote case that blinds the text reading. I ran the scan on forms the plants do not cover. A bare `export type { … } from`, an `export * as ns from`, `import()` and `import("…")` types, an inline `type` modifier, `import type {}` and a Node-module import are all classified correctly.
- **Traceability row (ad6ab014).** The INV-QD-440 row, the invariant's Source line and ADR-QD-210 all describe the three readings as the code builds them.
- **Gates run on the current tree.** `check-house-style` is clean in about 1s. `pnpm typecheck`, `pnpm circular`, `spec:api` (946 exports), `spec:verify:strict` (21/21), `spec:gates` and `spec:examples` pass. `pnpm test:tstyche` passes. The six row, agreement and id test files pass (87 tests).

**Behaviour checked**
- `askSignature` returns the port's list, and the walk applies `LEAF_VERDICTS.HasSignature(policy, signatures)`.
- The span's `disclose` and the row share `signatureMatches`.
- `ACTED_ROWS` is a single writer for both polarities, and the overloaded `row` narrows a closed-world answer without a cast.
- `LEAF_VERDICTS` is annotated, and a `.tst.ts` pin holds its type exactly.
- `Remedies.ts` reads held through `isHeld` where it compared to `"Held"` or `"Acted"` before, so behaviour is unchanged.
- Dropping `SignatureAnswer` is a real break: it was exported from `@qadi/core@0.12.0`. Both renamed judgements are absent from that tag, so the upgrade guide's "only `SignatureAnswer` is the break" holds.
- No stale reference to a removed name is left outside history and amendment notes.
- No phase-relative wording or phase id appears in the changed source, comments or test titles.

## Info

### IN-01: `LeafRowAgreement.test.ts` header misdescribes its own readers

**File:** `packages/core/test/LeafRowAgreement.test.ts:5-10`
**Issue:** The header says `LEAF_VERDICTS` "is only how a reader turns the answer it got into an outcome" and that there are "four named adapters (and a span reader)". Neither matches the file.
- The port readers call `signatureOutcomeOf` (line 152) and `ACTED_ROWS[...]` (line 263) directly. `LEAF_VERDICTS` is not imported, so the file never exercises the `LEAF_VERDICTS` binding that the evaluator reads. `LeafNeeds.test.ts` covers that binding.
- There are four row readers and two span readers (`readSignatureThroughSpan`, `readActedThroughSpan`).

A reader trusting the header would believe the walk's table is covered here.
**Fix:** Reword the header to say the readers apply the row functions the table points at (`signatureOutcomeOf`, `ACTED_ROWS`), that the table binding is pinned in `LeafNeeds.test.ts`, and that there are two span readers.

### IN-02: The `signature-row-leaf` sentence sits inside the "not importable" paragraph in AGENTS.md section 9

**File:** `AGENTS.md:809`
**Issue:** The new sentence is appended with no blank line to the paragraph that ends "A module another package needs is exported from the barrel instead." That paragraph is about a package's `exports` map. The sentence is about one internal leaf module's import list. It reads as a continuation of the exports-map point, and it is one very long line next to the hand-wrapped prose around it.
**Fix:** Put it in its own paragraph, hand-wrapped at about ninety columns, as the neighbouring prose is.

### IN-03: The syntax-tree reading does not list a `/// <reference path>` directive

**File:** `scripts/lib/signature-leaf-scan.mjs:62-98`
**Issue:** The scan records only import and export statements, `import()`, `require()` and `import("…")` types. I probed it with a file holding `/// <reference path="./Z.ts" />` and a `declare module "./Z.ts" {}`. It returned an empty list for both. Neither creates a runtime import or a madge edge, so the leaf's cycle guarantee is not at risk. A path directive does pull another module's declarations into the file's types. The header says it lists "each place that reaches another module", which this omits.
**Fix:** Either state in the header and in ADR-QD-210 that a `/// <reference>` is out of scope because it is not a module dependency, or add the references from `file.referencedFiles` as a refused `reference` form with one plant. Stating it is the smaller change.

---

_Reviewed: 2026-11-28T16:45:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
