---
phase: QD-96-gate-kind-facts-live-beside-gatekind
reviewed: 2026-11-28T00:00:00Z
depth: standard
files_reviewed: 20
files_reviewed_list:
  - .changeset/react-gate-kind-facts-beside-gate-kind.md
  - AGENTS.md
  - packages/react/src/GateWriter.ts
  - packages/react/src/useGate.ts
  - packages/react/test/GateKindFacts.test.ts
  - packages/react/test/GateKindFacts.tst.ts
  - packages/react/test/GateWriter.reconcile.test.ts
  - packages/react/test/GateWriter.reconcile.tst.ts
  - packages/react/test/GateWriter.test.tsx
  - scripts/check-house-style.mjs
  - spec/README.md
  - spec/behaviors/09-react.md
  - spec/decisions/053-a-gate-can-be-found.md
  - spec/decisions/111-a-gate-writer-is-resolved-once-by-its-provider.md
  - spec/decisions/140-a-gates-write-side-is-a-leaf-below-the-atom-set.md
  - spec/decisions/186-gate-registration-is-one-keyed-reconcile.md
  - spec/decisions/209-the-gate-kind-facts-live-beside-gatekind.md
  - spec/decisions/index.yaml
  - spec/invariants.md
  - spec/traceability.md
findings:
  critical: 0
  warning: 1
  info: 4
  total: 5
  necessity: 0
status: issues_found
---

# Phase QD-96: Code Review Report

**Reviewed:** 2026-11-28
**Depth:** standard
**Files Reviewed:** 20
**Status:** issues_found

## Summary

The source change is correct. `KIND_FACTS` moved verbatim into `GateWriter.ts`, and `useGate.ts` imports it and still uses `wraps` and `grouped`. `GateIdentity.wraps` and the `sameIdentity` term are gone. `reconcile` reads `KIND_FACTS[identity.kind].wraps`. The wrap fact was already derived from `kind` at the one construction site, so behaviour is unchanged. No stale reader of `identity.wraps` remains in `packages/*/src` or `packages/*/test`. `node scripts/check-house-style.mjs` runs clean (656 files). No `as`, `!`, `any`, `switch` or id wording was added to shipped source.

The one real defect is in the standing gate. The new `react-free-write-side` rule has no standing self-test, although INV-QD-438 describes which import forms it refuses and allows. The rest is wording and test-quality points.

## Warnings

### WR-01: INV-QD-438 and ADR-QD-209 assert enforcement of the rule that nothing in the repo exercises

**File:** `scripts/check-house-style.mjs:356-371` (rule), `scripts/check-house-style.mjs:3627-3645` (`[rule-file-missing]`); claim in `spec/invariants.md` INV-QD-438 "Enforcement"
**Issue:** INV-QD-438 says the gate "refuses the four forms a React import takes in that file" (type-only, multi-line `} from "react"`, side-effect `import "react-dom/client"`, dynamic `import("@effect/atom-react/Hooks")`) and "lets an import of `@qadi/core`, `./DeveloperSignals.ts` and `effect/reactivity/Atom` through". It also says a rename is `[rule-file-missing]`. The only thing that exercises those forms is the phase scratch file `.planning/phases/QD-96-.../96-check.mjs`. `check-house-style.mjs` has no plant-and-expect self-test for this rule or for `[rule-file-missing]`. The `named-barrel` rule does have one (`named-barrel-self-test`, around lines 2600-2780). If the regex or the `rule.files.includes(rel)` scoping is edited later, `pnpm check` stays green and the rule silently stops gating. A normative spec statement therefore rests on a throwaway script.
I ran the regex against forms. Real forms are caught: `import type`, `} from "react"`, `import "react-dom/client"`, `import("@effect/atom-react/Hooks")` and `export * from "react"`. Not caught: `require("react")`, `import x = require("react")` and a template-literal dynamic import (`` import(`react`) ``). The first two cannot occur in this ESM TypeScript package. The third is a real gap that the "in any form" wording of INV-QD-438 overstates.
`[rule-file-missing]` also accepts a rule with `files: []`, which then gates nothing and passes.
**Fix:** Add a small self-test to `check-house-style.mjs`, in the style of `namedBarrelPlants`. It would run `RULES.find(r => r.id === "react-free-write-side").re` over a fixed list of must-refuse and must-allow lines and fail with `[react-free-write-side-self-test]` on any mismatch. Extend the pattern with a backtick alternative, `["'`]`, or narrow the INV-QD-438 wording from "in any form" to the forms the pattern reads. Make `[rule-file-missing]` fail when `rule.files` is present but empty.

## Info

### IN-01: Phase-relative wording in a rule comment (confirmed)

**File:** `scripts/check-house-style.mjs:360`
**Issue:** The comment reads "...and until now the claim was a sentence in a decision and nothing else." It is phase-relative history, which AGENTS.md rules out for comments. The comment sits in the `react-free-write-side` rule entry.
**Fix:** State the present fact: "A React import into it is a layering break no behaviour test sees; ADR-QD-140's claim that the leaf is React-free is held by this rule alone."

### IN-02: Doc-comment reflow left ragged

**File:** `packages/react/src/GateWriter.ts:2-6`, `packages/react/src/useGate.ts:172-174`
**Issue:** Inserting the `KIND_FACTS` mention into the module header left a short line, "(`buildGateRegistry`), the one step", followed by a long one. Inserting "the kind's facts" into the `useGates` doc did the same with "ref, and registration. A one-question". The rest of the file wraps at about ninety columns.
**Fix:** Reflow both paragraphs. This is cosmetic.

### IN-03: Redundant and duplicated test code

**File:** `packages/react/test/GateKindFacts.tst.ts:15-19`, `packages/react/test/GateWriter.reconcile.test.ts:403-467`
**Issue:**
- In `GateKindFacts.tst.ts`, `expect<keyof typeof KIND_FACTS>().type.toBe<GateKind>()` already implies both `toBeAssignableTo` lines that follow it. Those two add no failure mode.
- The two kind-change tests ("useCan to Can" and "Can to useCan") are line-for-line copies that differ only in the two kind literals.
**Fix:** Drop the two redundant assertions. Fold the two re-registration tests into one table-driven test, `for (const [from, to] of [["useCan","Can"],["Can","useCan"]])`, as the neighbouring `changes` table does.

### IN-04: The `reconcile` element-by-kind test repeats the fact table it checks

**File:** `packages/react/test/GateWriter.reconcile.test.ts:156-179`
**Issue:** "registers the marker's element for exactly the kinds that wrap" is the test's own eight-row copy of `KIND_FACTS`, and `GateKindFacts.test.ts` holds a third copy. Independent goldens are deliberate (the file says the expected rows read nothing the code computes). A failure here shows only as an array diff of `{kind, log}` objects, so it is hard to see which kind regressed.
**Fix:** Optional. Use `it.each(kinds)` so each kind is its own named case.

---

_Reviewed: 2026-11-28_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
