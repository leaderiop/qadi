---
phase: QD-114-the-resource-scoped-read-gathered-into-scopedleaf
reviewed: 2026-12-02T00:00:00Z
depth: standard
files_reviewed: 7
files_reviewed_list:
  - spec/decisions/227-the-resource-scoped-read-stays-where-it-is.md
  - spec/decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md
  - spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md
  - spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md
  - spec/decisions/index.yaml
  - spec/traceability.md
  - spec/README.md
findings:
  critical: 0
  warning: 0
  info: 3
  total: 3
status: issues_found
---

# Phase QD-114: Code Review Report

**Reviewed:** 2026-12-02
**Depth:** standard
**Files Reviewed:** 7
**Status:** issues_found

## Summary

This is a spec-only phase. `git diff fb978bbf HEAD -- packages scripts AGENTS.md .changeset` is empty, so no code moved. I checked ADR-QD-227's claims against the code at HEAD, which equals the base for `packages/`.

- **Citations.** Every file:line, symbol, import and test title in ADR-QD-227's ledger holds. This covers:
  - the `ScopedLeaf.ts`, `PortAccess.ts`, `DecisionHistory.ts`, `SignatureHistory.ts`, `RelationshipResolver.ts`, `Explanation.ts`, `Predicate.ts`, `LeafNeeds.ts` and `index.ts` lines;
  - the four value importers of `ScopedLeaf.ts`;
  - the three doc-comment-only matches;
  - the three agreement-test titles (the "answers as \ askActed…" strings resolve through the line continuation);
  - the `ClosedUnionReaders.test.ts:277` describe.
- **Cycle argument.** It holds, and I ran it rather than trusting the claim.
  - A scratch copy of `packages/core/src` with `import type { LEAF_NEEDS } from "./LeafNeeds.ts"` added to `ScopedLeaf.ts` makes `madge --circular --extensions ts,tsx` report `LeafNeeds.ts > DecisionHistory.ts > ScopedLeaf.ts`.
  - An `import type { PortTypes } from "./Ports.ts"` reports `DecisionHistory.ts > ScopedLeaf.ts > Ports.ts` and `ScopedLeaf.ts > Ports.ts > SignatureHistory.ts`.
  - Madge is the repo's `pnpm circular` command, there is no `.madgerc`, and a type-only import counts as an edge.
  - `readPort` and `annotateQuestion` are module-private `const`s in `PortAccess.ts` (lines 93, 197).
- **Alternatives and premises.** Alternatives (i) to (vi) match D-11, and premises (a) to (e) match D-09 (with the PATTERNS corrections applied).
- **Notes on 203, 211 and 189.** `git diff` shows each ADR gains only a revision bump, a Change History entry and one blockquote note. No decision text is touched. The revision and Change History entries agree, and `node scripts/spec-revise.mjs --check` passes.
- **CCR-QD-507.** The row's Unused list is BEH-QD-873..877 and INV-QD-461..462, exactly what D-02 reserved. ARCH-152, ADR-QD-227 and CCR-QD-507 are the used ones. A grep finds none of the seven unused ids anywhere outside `spec/README.md`.
- **Traceability.** The ADR-QD-227 row has the same shape as the ADR-QD-226 row at line 701, with the same ADR-link, summary, links and CCR cells. `index.yaml`'s status string equals the ADR's Status text. All relative links in ADR-QD-227 resolve.

No Critical or Warning issues. Three Info items follow. None changes the verdict or the decision to reject. Necessity assessment is not applicable, because there is no reachable code to assess.

## Info

### IN-01: Traceability row states a deletion forecast the ADR never states

**File:** `spec/traceability.md:702`
**Issue:** The row says a gather "would delete no agreement test and about four to sixteen lines". ADR-QD-227's forecast (lines 74-76) gives about four lines, plus `isAnyActedLeaf`'s one-line body, plus about six lines per judgement for two judgements. That sums to roughly 4 to 17, and the ADR states no total. The "16" comes from `114-CONTEXT.md` D-08, which the spec reader cannot see. A spec reader who checks the figure against the ADR cannot reproduce it.
**Fix:** Either drop the figure from the row ("a few lines") or state the total in ADR-QD-227's forecast paragraph, for example "roughly four to seventeen lines".

### IN-02: `requireResourceId` range in the ledger stops before the function ends

**File:** `spec/decisions/227-the-resource-scoped-read-stays-where-it-is.md:60`
**Issue:** The row cites `ScopedLeaf.ts:94-112` for `requireResourceId`. The function spans 94-117, with 112 being only the `if` that tests the scope. `114-CONTEXT.md` D-07 correctly says 94-117. The other facts in the row (the `leafName` read at 113) fall inside the range the ADR gives as ending at 112. A reader opening line 112 sees an `if` that ends mid-body.
**Fix:** Change `94-112` to `94-117`.

### IN-03: ADR-QD-167 is cited as precedent for a different "sibling module"

**File:** `spec/decisions/227-the-resource-scoped-read-stays-where-it-is.md:122`
**Issue:** Alternative (ii) says "ADR-QD-167 already rejected a sibling module on the leaf path". ADR-QD-167's rejected "sibling module" (167, line 67) is a second file holding each leaf's row next to the judgement in `LeafNeeds.ts`. It is not a module above the ports holding `readScoped`. The literal wording is true, but a reader can take it as precedent on this exact question. The real reasons ADR-QD-227 gives are the exported lookups (breaking ADR-QD-189 decision 3) and the changed declaring module of two public names, and those carry the rejection without 167.
**Fix:** Reword to "ADR-QD-167 rejected a sibling module for the same reason, splitting one leaf's facts across two files", or drop the sentence.

---

_Reviewed: 2026-12-02_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
