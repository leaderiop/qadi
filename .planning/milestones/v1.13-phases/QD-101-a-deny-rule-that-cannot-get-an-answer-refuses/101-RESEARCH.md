# Phase 101: A deny rule that cannot get an answer refuses - Research

**Researched:** 2026-11-27
**Domain:** Effect v4 authorization library: rule-table walk, trace wire format, `toPredicate` compilation and its SQL/Prisma renderers
**Confidence:** HIGH for the walk, the wire and the spike results (code read at HEAD and exercised); MEDIUM for the gates (`ab.sh` usage for a committed change is reasoned, not run); the spike files were temporary and are deleted (see Appendix).

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
Copied from `101-CONTEXT.md` `## Implementation Decisions` (D-01 to D-18). Where research found one wrong or impossible as worded, `## Decision conflicts` says so and proposes a replacement; everything else is applied as written.

- **D-01:** The per-outcome table, owner rule applied. A leaf denial is *undetermined* exactly when its outcome is one of: `HasRelationship` -> `Unknown`; `HasActed` and `HasNotActed` -> `Unknown` (both polarities); `HasAttribute` / `HasResourceAttribute` -> the matcher verdict `ReferenceAbsent` or `Incomparable` (composite matchers included: the mark follows the verdict the leaf already reports). Every other denial is *established*: `NotHeld`, `ValueAbsent` (owner D2), `Unrelated`, `NotPerformed`/`Performed`, `NoneOnFile` (owner D2), `NoneMatching`, and the binary leaves (`HasPermission`, `HasRole`, `HasAction`, `HasCustom`). Consequence stated in the ADR: `denyWhen(hasSignature(...))` with no signature store reads `NoneOnFile` and does not apply. A failing lookup stays a failure (INV-QD-006), never an undetermined verdict.
- **D-02:** One closed table, written once. `isUndetermined` is a closed `Record` over the leaf outcomes in `LeafNeeds.ts` beside `LEAF_VERDICTS`, read by the walk's leaf arms, `explain` and `toPredicate`. A missing outcome is a compile error (TS2741). No new `switch` (`SWITCH_BUDGET`), no `Schema.is` on the hot path.
- **D-03:** The mark lives on `Trace` as an optional field `undetermined?: true`, present only on a denying node, omitted when absent (every established trace is byte-identical to today's). Rejected: a walk-internal bit with the wire byte-identical.
- **D-04:** Wire consequence: bump each version that embeds `TraceSchema`. `TraceSchema` gains the optional field (`Schema.optional`, encoded only when present). `WIRE_VERSION` (`SinkWire.ts:48`, 2 -> 3) and `@qadi/react`'s hydration `PAYLOAD_VERSION` (`HydrationEngine.ts:121`, 2 -> 3) move, each with its compat statement; `@qadi/http`'s `AccessDenied` body takes the field through the shared schema. Research confirms the exact set of version constants and readers; the BDD `wire-versions.feature` and golden fixtures move in the same plan. `TraceOracle.ts` changes in the same commit with a dated reason; `TraceDiff`, `TraceKey` and `renderTrace` read the mark.
- **D-05:** Propagation: the mark over-approximates Kleene logic over the answers the walk already evaluates and never evaluates past where the walk stops today. Leaf: D-01. `AllOf`: marked iff its first denying child is marked. `AnyOf`: marked iff any child is marked. `Labeled`, `Obliged`: copy the child's mark. `Not`: unchanged (ADR-QD-020). `Rules`: D-07. Soundness property: if Kleene over the evaluated answers says "undetermined", the node is marked; the converse is not required (order-dependence recorded in the ADR).
- **D-06:** An undetermined Deny row is treated as an applying Deny row for combining. `DenyOverrides`: decisive. `FirstApplicable`: first applicable row. `PermitOverrides`: an applying Permit anywhere still wins; when none applies it can be the deciding row. The deciding row is selected by index, shared by the sequential and concurrent paths. Reason reads `rules[i] could not be established` (exact English at Claude's discretion; names the row, never claims wiring is the cause, INV-QD-029). A refusal carries neither fields nor obligations. An undetermined Permit row stays "not applying".
- **D-07:** A `Rules` node's denial is marked when an evaluated undetermined answer could have turned it into an allow: its deciding row is an undetermined Deny row; or nothing applied and an evaluated Permit row was undetermined; or a determined Deny row decided while an evaluated undetermined Permit row would have overridden or preceded it (`PermitOverrides`: any; `FirstApplicable`: one at a lower index; `DenyOverrides`: none). The reason text for the last two cases is unchanged; only the mark is added.
- **D-08:** The matrix test: combining (3) x row effect {Deny, Permit} x condition {undetermined, applies, does not apply}, each run sequential and concurrent with traces compared for equality, plus the two RED regressions of DENY-02 per leaf kind (relationship `Unknown`, acted `Unknown` with `scope: "Any"` under `DecisionHistoryUnknown`, `ReferenceAbsent`, `Incomparable`), and the ADR-QD-020 pins (`permitWhen(not(hasRelationship("banned")))` still permits unwired; `denyWhen(not(hasRelationship(...)))` refuses, the newsroom shape).
- **D-09:** `ValueAbsent` and `NoneOnFile` inside a Deny row do not apply. Tests pin both, and these pass **unchanged**: the `15-rules.md:220` example, the website `rule-tables` page (`locked`), `sealedRows` in `features/step-definitions/PredicateWhenSteps.ts:44`, `Predicate.test.ts:781-870`. A test that has to change to pass is a finding, not an edit.
- **D-10:** `explain` reads the mark, never the reason text. An undetermined Deny row renders as "could not be established" in `renderExplanation`'s wording and in the aligned tree (`foldAligned` gains the mark), and the devtools inspector (`Inspect.ts`, `PolicyTree.tsx`) shows it from the aligned node. Leaf sentences keep their current text.
- **D-11:** `Simplify.ts` preserves (allowed, undetermined). INV-QD-024 is restated over the pair. Every rewrite that replaces a sub-policy which can be undetermined with a constant or a determined form is removed or restricted; a property over generated policies whose generators draw undetermined answers pins it.
- **D-12:** The spike runs first and decides, per leaf shape, between carrying "undetermined" exactly (option C) and refusing (option R). Preference: (1) translation-time undetermined as an explicit `Undetermined` plan result that `formulaFor` consumes; (2) per-row undetermined as the `Judged { holds, cannot }` pair from existing `Predicate` tags, if it renders through both renderers and the differential holds; (3) option R (`PolicyNotTranslatable`, new named reason) only for a shape where C fails. No new `Predicate` tag. `HasRelationship`, `HasSignature`, `HasCustom`, `Obliged` stay refused by `compileTree`.
- **D-13:** The differential property runs `evaluatePredicate` against `evaluate` on generated policies whose generators draw undetermined answers inside Deny rows. Use `effect/Arbitrary` only if it generates the port-backed leaves and `HasCustom`; otherwise fast-check, extending `packages/core/test/helpers.ts`'s `policyArbitrary`.
- **D-14:** Decision record first. ADR-QD-214 holds the table, propagation, combining rule, mark location and wire consequence, the `toPredicate` decision with the spike's evidence, and the recorded consequences. ADR-QD-023 is amended so its "never because something under it was unavailable" sentence is true; ADR-QD-020 gets a dated note. Plan 1 writes the record and the RED regressions before any source edit.
- **D-15:** Ids reserved 2026-11-27: ADR-QD-214, CCR-QD-493, INV-QD-446, BEH-QD-837, BEH-QD-838, BEH-QD-839. Edited: `15-rules.md`, `16-predicates.md`, `31-predicate-compilation.md`, `18-explanation.md`, `spec/models/09-acl.md`; INV-QD-017, 018, 020, 024, 029, 031, 040, 058; traceability. An unused reserved id is named unused in the CCR row. Do not run `next-id.mjs` again unless a plan needs one more id.
- **D-16:** Changesets and upgrade guide. `@qadi/core` minor (Breaking) with an upgrade-guide entry showing the member example before and after and how to restore the old reading explicitly. Patches for `@qadi/react`, `@qadi/devtools`, and `@qadi/predicate-sql`/`@qadi/predicate-prisma` if their renderers change. Docs and the newsroom example are swept. Nothing is released.
- **D-17:** Mechanical first commit: the leaf arms' `deny(...)` -> `denyFor(...)`.
- **D-18:** Gates. A/B against the phase base with `ab.sh` on the existing rules and composite workloads. No new `switch`, no new `Effect.fnUntraced`, no `as`/`!`/`any`. Mutation base and close on every touched core file, same invocation both ends with `--ignorePatterns .claude`, no drop. `pnpm check:pr` green at close; gate 14 still passes.

### Claude's Discretion
- The exact English of "could not be established" sentences (names the row or leaf, says the answer could not be established, never claims a cause the port cannot know).
- The exact name of the leaf helper (`denyFor` or similar) and of the closed table (`isUndetermined` or similar), each written once.
- How the matrix test is laid out, provided every cell runs both sequential and concurrent.

### Deferred Ideas (OUT OF SCOPE)
- Exact Kleene three-valued composition (evaluating past an undetermined `AllOf` child).
- `not(...)` laundering undeterminedness (ADR-QD-020): pinned with a test, not changed.
- A per-rule strictness option on `denyWhen`.
- Composite-matcher inner absence (D-08-b): the mark follows the composite's own verdict; unchanged.
- Out of scope also (Phase Boundary): edits to `PortAccess.ts` (v1.12 Phases 97/98 own it).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| DENY-01 | Decision record before code: per-outcome table, owner D2 applied | Closed table and its home `LeafNeeds.ts` (Standard Stack, Code Examples 1); ADR-QD-214 content list (Plan split, plan 01); spike evidence (Appendix) |
| DENY-02 | RED regressions on the phase base | Per-leaf RED cases and the existing test that already encodes the INV-QD-018 agreement (Validation Architecture, Wave 0) |
| DENY-03 | `evaluate`: an undetermined Deny row refuses under DenyOverrides and FirstApplicable | `step` change and `evaluateRules` end-of-table rule validated by the patched-walk spike (Code Examples 2) |
| DENY-04 | `ValueAbsent` / `NoneOnFile` still "does not apply"; named tests unchanged | `UNDETERMINED` table rows `false` for both; test locations (Validation Architecture); not yet run against the patched walk (Open Question 4) |
| DENY-05 | `explain` shows the row as "could not be established" without parsing `reason` | `foldAligned`/`AlignedNode`, `InspectNode`, `TraceDiff` (Architecture Patterns 4); D-10 cannot be done in `renderExplanation` as worded (Decision conflicts 3) |
| DENY-06 | `toPredicate` and both renderers agree with `evaluate` | Option C spike: 1500 policies x 10 rows, 0 mismatches; PGlite + SQLite 800 engine checks, 0 mismatches; Prisma 594 checks, 0 mismatches, 6 typed refusals |
| DENY-07 | Spec chain moves in the same phase | Spec chain inventory and sweep list (Architecture Patterns 6) |
| AX-01..AX-08 | Cross-cutting | Gates and budgets (Common Pitfalls, Validation Architecture, Plan split close plan) |
</phase_requirements>

## Summary

The defect is one line in `Walk.ts`: `step` (`:769-783`) returns `false` for any non-allowed condition trace, so a Deny row whose condition could not be answered is skipped and a later Permit wins. The fix is a mark on the denying `Trace`, set by a closed per-outcome table at the leaf arms, propagated by `AllOf`/`AnyOf`/`Labeled`/`Obliged`/`Rules`, and consumed by `step` (an undetermined Deny row counts as applying) and by the end of `evaluateRules` (the reason and the D-07 mark). I built this on a private copy of the walk and ran it differentially against a hand-written reference translator on 1500 generated policies x 10 rows: sequential and concurrent traces were identical, an unmarked trace equalled the old trace, and the design held. Two consequences to carry into the ADR: the change is **not monotone under `Not`** (a `not(rules(...))` whose Deny row is now refused newly allows; 9 of 1500 generated policies did this), and a `null` resource cell on `gte`/`lt` is `Incomparable` (undetermined) while a missing key is `ValueAbsent` (not).

`toPredicate` option C (`Judged { holds, cannot }`) is expressible with the existing `Predicate` tags, and it renders and agrees on every real engine: `@qadi/predicate-sql` on PGlite and `node:sqlite` (800 compile-and-query checks, 0 refused, 0 mismatches) and `@qadi/predicate-prisma` over SQLite (594 checks, 0 mismatches). The one shape that needs option R is a Prisma query that asks "is this NOT NULL column present?" for a reference that resolved absent; Prisma's existing guard refuses it with the typed `NullOnNonNullableColumn` (6 of 300 policies), which is a refusal, not a divergence. The differential is not vacuous: removing the per-column `cannot` term gives 49 mismatches, removing the per-row `present` guard gives 17.

Three of the locked decisions need an amendment before planning: D-04 names `TraceKey` as a reader (it only addresses paths; `TraceDiff`'s closed union is the real reader and needs a new member plus a devtools wording row), D-04's bump triggers ADR-QD-096's own "next wire version" commitment (it must be honoured or amended explicitly), and D-10 cannot be done inside `renderExplanation` because that function takes no trace. D-11 needs no source change in `Simplify.ts`.

**Primary recommendation:** Implement the mark exactly as D-03/D-05/D-06/D-07 state (the spike proves them), bump `WIRE_VERSION` to 3 while still reading 2 and amend ADR-QD-096 to keep its field-omission deferred, and implement `toPredicate` as one uniform `Judged { holds, cannot }` pass rather than D-12's two-tier "plan result plus Judged" (Decision conflicts 6).

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Deciding whether a leaf answer is undetermined | `@qadi/core` `LeafNeeds.ts` | - | One closed table beside `LEAF_VERDICTS`, read by every interpreter |
| Propagating the mark and combining rows | `@qadi/core` `Walk.ts` | `ShortCircuit.ts` (decisive effect) | The single walk; sequential and concurrent paths share `step` |
| Carrying the mark across a process boundary | `@qadi/core` `Decision.ts` `TraceSchema`, `SinkWire`/`SinkCodec`/`DecisionWire` | `@qadi/react` `HydrationEngine`, `@qadi/http` `AccessDenied` body | The trace is the codec's schema; every embedder bumps its version |
| Showing the row as "could not be established" | `@qadi/core` `Explanation.ts` (`foldAligned`) | `@qadi/devtools` `Inspect.ts`, `PolicyTree.tsx`, `WhatIfTable.tsx` | `explain` has no trace; the aligned tree and the inspector read the mark |
| Compiling to a row filter that agrees | `@qadi/core` `Predicate.ts` | `@qadi/predicate-sql`, `@qadi/predicate-prisma` (no source change expected) | Renderers keep their exhaustive matches because no new tag is added |
| Spec, docs, changesets | `spec/`, `apps/website`, `.changeset/` | `examples/nextjs-newsroom` | Gated by `check:pr` steps (spec gates, website, example) |

## Standard Stack

No new package. Everything is already installed; nothing is added or removed.

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `effect` | 4.1.2 (installed; `pnpm-lock.yaml` pins it) | `Match`, `Schema`, `Effect.fn`, `Arbitrary` | The repo's only runtime dependency family [VERIFIED: AGENTS.md `effect@4.1.2` sentence in section 4] |
| `vitest` + `@effect/vitest` | vitest v5.1.0 (printed by `pnpm vitest run`) | Unit, property and differential tests | The repo runner |
| `fast-check` | the repo's existing dev dependency (imported as `fast-check` in `Predicate.test.ts` and the engine tests) | Generators | Used by `policyArbitrary`, `generators.ts` in both predicate packages |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `@electric-sql/pglite`-backed `PgliteEngine`, `node:sqlite` `SqliteEngine` (`packages/predicate-sql/test/sqlEngines.ts`) | in-repo harness | Real PostgreSQL and SQLite engines for INV-QD-047 | The `toPredicate` plan's engine differential |
| `@prisma/adapter-better-sqlite3` `PrismaEngine` (`packages/predicate-prisma/test/prismaEngine.ts`) | in-repo harness | Real Prisma 7.10 engine | Same |
| Stryker (`stryker.config.mjs`, `stryker.devtools.mjs`, `stryker.predicate-sql.mjs`, `stryker.predicate-prisma.mjs`) | in-repo | Mutation base/close | Per D-18 |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| fast-check `policyArbitrary` | `effect/Arbitrary` `Arbitrary.schema(Policy)` | It does generate all 16 policy tags including `HasCustom` (66 occurrences in 300 samples) and every port-backed leaf (`HasRelationship` 39, `HasActed` 48, `HasNotActed` 54, `HasSignature` 38) [VERIFIED: spike run, `Arbitrary.sampleEffect(Arbitrary.schema(Policy), { count: 300, seed: 5 })`], but it is **not** a fast-check arbitrary (`FastCheck.sample(Arbitrary.schema(Policy))` throws `this.arb.generate is not a function`; it runs through `Arbitrary.sampleEffect`/`checkEffect`), and its leaves draw random attribute names, roles and strings, so a generated policy almost never meets a configured resolver answer or row. D-13 says "use it only if it generates the port-backed leaves and `HasCustom`": it does, but it does not draw the *answers*, which is what INV-QD-018 broke on three times. Use fast-check. |

**Installation:** none.

**Version verification:** no package is installed or changed this phase.

## Package Legitimacy Audit

No external package is installed, added, upgraded or removed by this phase. The three harness dependencies named above are already in `pnpm-lock.yaml`. `Package Legitimacy Gate` not run: nothing to check. Packages removed due to SLOP: none. Packages flagged SUS: none.

## Architecture Patterns

### System Architecture Diagram

```
 policy + question
        |
        v
  evaluate (Walk.ts walk) --------------------------------------------+
        |                                                              |
   leaf arm: outcome = LEAF_VERDICTS[...]                              |
        |                                                              |
        +-- allowed? --yes--> allow trace (unchanged)                  |
        |                                                              |
        +-- denied --> denyFor(tag, outcome, reason)                   |
                         isUndetermined[outcome] ? marked : plain      |
                                  |                                    |
   composites copy / combine the mark:                                 |
     AllOf: first denying child's mark   AnyOf: any child's mark       |
     Labeled/Obliged: child's mark       Not: never marked (ADR-QD-020)|
     Rules: step() counts a marked Deny-effect row as applying;        |
            evaluateRules marks per D-07                               |
                                  |                                    |
                                  v                                    |
                  Trace { allowed:false, undetermined?: true }         |
                                  |                                    |
     +----------------+-----------+------------+----------------+      |
     v                v                        v                v      |
  Decision wire    explain/foldAligned     TraceDiff        Hydration  |
  WIRE_VERSION 3   AlignedNode.trace       new member       payload 3  |
  (reads 2 and 3)  Inspect.ts NodeStatus   WhatIfTable row  (Disclosed)|
                                                                       |
 toPredicate(policy)  <--- same table, same combining rule ------------+
   run(): port leaves -> Judged constants; column leaves -> Judged(Compare, cannot)
   formulaFor(): Judged -> holds formula;  Plan -> compileTree -> Predicate
   renderers: predicate-sql (PG, SQLite), predicate-prisma (unchanged matches)
```

### Recommended Project Structure
```
packages/core/src/
  LeafNeeds.ts       # + isUndetermined closed Record<LeafOutcome, boolean>, beside LEAF_VERDICTS
  Decision.ts        # Trace + TraceSchema gain `undetermined?: true`
  Walk.ts            # denyFor, step, evaluateRules, AllOf/AnyOf/Labeled/Obliged copy
  Predicate.ts       # Judged pass in run/formulaFor (see Appendix)
  TraceDiff.ts       # one new TraceDifference member
  Explanation.ts     # AlignedNode / foldAligned carry the mark
  SinkWire.ts, SinkCodec.ts, DecisionWire.ts   # WIRE_VERSIONS = [2, 3]
packages/react/src/HydrationEngine.ts           # PAYLOAD_VERSION 3
packages/devtools/src/model/Inspect.ts          # InspectNode.undetermined
packages/devtools/src/react/{PolicyTree,WhatIfTable}.tsx
```

### Pattern 1: A closed table, written once (D-02)
**What:** `isUndetermined: Record<LeafOutcome, boolean>` exhaustive over `LeafOutcome`. `LeafOutcome` is the union at `LeafNeeds.ts:286`: `export type LeafOutcome = | Verdict | BinaryOutcome | RelationshipOutcome | ActedOutcome ...` [VERIFIED: packages/core/src/LeafNeeds.ts:286-290, read this session; the remaining members of the union (the signature outcome) continue past line 290 and were read earlier]. `Verdict` is `"Held" | "NotHeld" | "ValueAbsent" | "ReferenceAbsent" | "Incomparable"` [VERIFIED: packages/core/src/Compare.ts:47].
**When to use:** every leaf arm that denies.
**Example:** Code Examples 1.

### Pattern 2: A conservative, index-selected deciding row (D-06/D-07)
**What:** `step` keeps one `Applied { index, rule, trace, undetermined }`; the deciding row is picked by index after the loop, so the sequential loop (`:769-783` onwards) and the concurrent `Effect.exit` path give identical traces. Current `step` [VERIFIED: packages/core/src/Walk.ts:769-783]:

```ts
  const step = (index: number, rule: Rule, trace: Trace): boolean => {
    children.push(trace);
    if (!trace.allowed) return false;

    const applied: Applied = { index, rule, trace };
```

### Pattern 3: A mark that is a field, not a reason string (D-03)
**What:** `Trace` today has `policyTag`, optional `label`, `allowed`, optional `reason`, `children`, ... [VERIFIED: packages/core/src/Decision.ts:26-40]. `makeDecision` copies a denial as `{ ...trace, allowed: false }` [VERIFIED: packages/core/src/Decision.ts:188-192], so an own `undetermined: true` property survives the root copy. That is why a `WeakSet<Trace>` would not work and a field does.
**Typing note:** the spike used `as Trace` and `(child as any)` only because it patched a copy against the unmodified `Trace` type. With the field declared on `Trace` (`readonly undetermined?: true | undefined`, the same optional-field style as `label?: string | undefined`), a plain object literal with `undetermined: true` type-checks, so production code needs no `as` (AX-04).

### Pattern 4: Where `explain`, devtools and diff read the mark (D-10, D-04)
- `Explanation.ts` `foldAligned` (`:279`) walks `AlignedNode` (`:244`), which already carries the matching `trace`; the mark is read from `node.trace?.undetermined` there. `explain` itself takes no subject or trace and `renderExplanation` renders the policy only, so the mark cannot be shown from the static explanation (Decision conflicts 3).
- `packages/devtools/src/model/Inspect.ts` maps `AlignedNode` to `InspectNode` (it already copies `reason: node.trace?.reason`); `InspectNode` gets an additive `undetermined` field; `NodeStatus` is the closed `"Allowed" | "Denied" | "NeverResolved"` and stays unchanged (an undetermined denial is still `Denied`; the new field distinguishes it, which avoids touching every `NodeStatus` reader).
- `TraceDiff.ts` `diffTraces` compares `allowed`, `reason`, fields and obligations only [VERIFIED: closed `_tag` list at packages/core/src/TraceDiff.ts:42,54,63,72,81,90,110: `VerdictChanged`, `ReasonChanged`, `PolicyTagChanged`, `LabelChanged`, `ChildCountChanged`, `FieldsChanged`, `ObligationsChanged`]. A mark-only change (same verdict and reason, rows 2 and 3 of D-07's marking) would diff as nothing, so a member such as `UndeterminedChanged` is required. `packages/devtools/src/react/WhatIfTable.tsx:219` is `wording: Record<TraceDifference["_tag"], string>`, so the new member is a compile error there until it has a row. `packages/core/test/TraceOracle.ts` carries a frozen `oracleDiffTraces`/`oracleRenderTrace`/`traceArbitrary`; it changes in the same commit with a dated reason.
- `TraceKey.ts` is path text only; it needs no change (Decision conflicts 1).

### Pattern 5: The wire (D-04)
[VERIFIED: packages/core/src/SinkWire.ts:48, :57; packages/react/src/HydrationEngine.ts:121]
```ts
export const WIRE_VERSION = 2 as const;
export const WIRE_VERSIONS = [WIRE_VERSION] as const;
const PAYLOAD_VERSION = 2;
```
`SinkCodec.ts` pins `version: Schema.Literal(WIRE_VERSION)` in `decisionV2Fields` and `obligationsV2Fields`. `DecisionWireAllow`/`DecisionWireDeny` embed `TraceSchema` and `encodeDecision` passes `trace: decision.trace`. The hydration payload carries a trace only in `Disclosed` (`HydrationEngine.ts:370`, `:379`). `@qadi/http`'s `AccessDenied` is a `Schema.TaggedError` with `trace: TraceSchema` (`Errors.ts:221`), so its response body takes the field through the shared schema; `AccessDeniedPublic` drops `trace` and needs nothing. `@qadi/audit`'s `archiveVersion` is the bundle's own format version, "not the wire version of its entries" (`AuditArchive.ts:129`), so it does not move.

The ADR-QD-096 rule for the future is at `spec/decisions/096-...md:142-146` (a trace content change needs a new version) and its 2026-10-08 amendment at `:302` says the next wire version omits the decision's duplicated fields. Both are cited from my earlier reading; the planner should re-read them when writing the amendment (Decision conflicts 2).

### Pattern 6: Spec chain and docs sweep (DENY-07)
- New: `spec/decisions/214-...md` (ADR-QD-214), CCR-QD-493, INV-QD-446 (after INV-QD-445 at `spec/invariants.md:5024`), BEH-QD-837/838/839.
- Edited: ADR-QD-023 (the sentence is in its Consequences, `spec/decisions/023-combining-algorithms.md:198-199`: "A `Deny` rule denies because it applied, never because something under it was unavailable."), ADR-QD-020 (dated note), `spec/models/09-acl.md:174-181` (same sentence at `:180-181`), `spec/behaviors/15-rules.md` (the owner-decision example near `:220` stays), `16-predicates.md`, `18-explanation.md`, `31-predicate-compilation.md`; INV-QD-017 `:509`, 018 `:548`, 020 `:688`, 024 `:912`, 029 `:1140`, 031 `:1247`, 040 `:1688`, 058 `:2627` (line numbers from my earlier reading of `spec/invariants.md`); `spec/traceability.md`; `spec/overview.md` if the `TraceDifference` member or any export changes (gate 13).
- Docs: `apps/website/src/content/docs/docs/concepts/rule-tables.md`, `concepts/enforcement.md`, `packages/core/advanced.md`, `reference/glossary.md`, `reference/models.md` (the pages that mention `denyWhen`/deny rows), and `reference/upgrading.md`, whose sections are headed `## 0.12: ...` [VERIFIED: grep of headings in apps/website/src/content/docs/docs/reference/upgrading.md]; `packages/core/package.json` is `"version": "0.12.0"`, so the next minor is `0.13`, hence a `## 0.13: ...` section [ASSUMED: heading convention continues]. `.changeset/` holds 78 notes (precedent: `.changeset/core-rule-effect-and-scope-fail-closed.md`); `.changeset/config.json` has a `fixed` group of all nine public packages, so one bump level applies to all of them together (the per-package "patch" lines in D-16 are therefore documentation only; the group releases at the highest level) [VERIFIED: .changeset/config.json head].
- Example: `examples/nextjs-newsroom/src/domain/policies.ts:89` is `denyWhen(labeled("legal has not signed it off", not(hasActed("legal-review", { scope: "Resource" }))))`. It refuses today through `Not` and keeps refusing: `not` of a marked denial allows, so the Deny row applies. The other deny row (`:73`, the embargo, a derived resource attribute) reads `ValueAbsent` when absent, which is established. A sweep still has to read every deny row in the example and the docs; I did not.

### Anti-Patterns to Avoid
- **A second statement of the table** in `Explanation.ts` or `Predicate.ts` (the defect class Phase 100 closed). Read `isUndetermined`.
- **Encoding translation-time undetermined as a `False` constant** (it flips to `True` under `negate`). Use `holds = False, cannot = True`; `Not` reads only `holds`, so `Not(undetermined)` is `True`, which is ADR-QD-020's established-true.
- **A new `switch`** in `Walk.ts`/`Matcher.ts` (`SWITCH_BUDGET` is exact). The table form and `Match` are available.
- **Evaluating past an undetermined `AllOf` child** to settle it exactly: spends ports INV-QD-005 forbids.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Which outcomes are undetermined | A `switch` or per-interpreter list | `Record<LeafOutcome, boolean>` beside `LEAF_VERDICTS` | TS2741 on a missing outcome; one statement |
| Omitted-when-absent wire field | A hand-built object projection | `Schema.optional` on `TraceSchema` and `SinkCodec.ts`'s `omitUndefined` | The strict decoder (`onExcessProperty: "error"`) is the contract (AGENTS.md 7a) |
| Reading untrusted trace JSON | A new decoder | `untrustedDecoder` (AGENTS.md 7a) | Budgeted token counts; no new `Schema.decode*` outside the listed files |
| A broken port in a test | A hand-written failing layer | `scriptedPort(...)` (`PORT_DOUBLE_BUDGET`) | Budgeted |
| A real engine for the agreement | A JavaScript model of SQL | The three existing engine harnesses | The model-vs-engine split is why INV-QD-047 exists |
| Comparing the sequential and concurrent walks | Two hand copies | One helper that runs both and `assert.deepStrictEqual`s the traces | Phase 100's `ClosedUnionReaders.test.ts` pattern |

**Key insight:** every defect in this area was a second statement of one fact. The table, the combining rule and the wire field each exist once.

## Runtime State Inventory

Not a rename/refactor/migration phase in the sense of Step 2.5, but it changes a persisted wire shape, so the categories are answered:

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | Audit rows written by `@qadi/audit` hold version-2 decision records (retained) [CITED: upgrading.md "Audit rows written before 0.10"]. A version-3 writer must not strand them | Keep reading v2 (`WIRE_VERSIONS = [2, 3]`); a v2 trace has no mark and decodes as established. Code edit plus a retained-v2 fixture; no data migration |
| Live service config | None found: no external service config embeds a trace field | None, checked by grep for `TraceSchema` consumers (Pattern 5) |
| OS-registered state | None | None |
| Secrets/env vars | None | None |
| Build artifacts | `packages/*/lib` and the packed tarballs are rebuilt; gate 14 packs and installs each public package | Run gate 14 (`pnpm spec:package`) at close |

## Common Pitfalls

### Pitfall 1: The change is not monotone under `Not`
**What goes wrong:** a monotonicity property ("the new walk never allows more than the old walk") fails: `not(rules([denyWhen(U), permitWhen(P)]))` used to deny (the rules allowed through the Permit row, `Not` inverted it) and now allows (the rules deny because the Deny row is undetermined, `Not` inverts that).
**Why it happens:** ADR-QD-020 keeps `not(undetermined)` as established-true. The spike's first run failed exactly this property; 9 of 1500 generated policies hit it.
**How to avoid:** restrict the monotonicity assertion to policies with no `Not`, and pin the `Not` case as a named, expected consequence in ADR-QD-214.
**Warning signs:** a generated counterexample containing `Not` over a `Rules` node.

### Pitfall 2: `null` cell versus missing key
**What goes wrong:** a resource `{ level: null }` is `Incomparable` on `gte` (`judgeMatcher(M.gte(3), null, ctx)` returned `Incomparable`; `undefined` returned `ValueAbsent` [VERIFIED: spike run, `judgeMatcher` through `packages/core/src/Matcher.ts`]), so a Deny row on `level >= 3` now refuses for a `null` level and does not for a missing one.
**Why it happens:** `Compare.ts:69-70,79-81,97-99,112-114` return `ValueAbsent` only for `undefined`.
**How to avoid:** state it in ADR-QD-214 and the BEH; generators must draw `null`, missing and non-number cells. The SQL renderers agree because their NULL guards map a SQL `NULL` to the JavaScript `null` the reference reads (INV-QD-047), so a `NULL` column is undetermined there too; the in-process differential and the three engines all passed on the 48-row universes that hold `null` levels.

### Pitfall 3: The `present` guard
**What goes wrong:** the translator's per-row `cannot` for a range comparison is `and([present, negate(Gte), negate(Lt)])`. Without `present` a *missing* key (not representable in SQL, but representable in the in-process reference) is treated as undetermined: 17 mismatches in 1500 policies.
**How to avoid:** `presentWith(column, v) = or([Compare(column, Eq, v), Compare(column, Neq, v)])` with `v` a finite bound. It uses only existing tags.

### Pitfall 4: A deciding row named by index under `PermitOverrides`
**What goes wrong:** with no applying Permit, the by-index deciding row can be an undetermined Deny row even when a determined Deny row also applies; the reason names the first one.
**How to avoid:** the outcome is unchanged (deny); record it in the ADR as the safe direction, and make the matrix test assert the reason per cell.

### Pitfall 5: The wire bump drags ADR-QD-096's next-version commitment with it
See Decision conflicts 2.

### Pitfall 6: Prisma refusal for a NOT NULL column with an absent reference
**What goes wrong:** `hasResourceAttribute("tenantId", eq(subject("manager")))` with a subject lacking `manager` is `ReferenceAbsent` for every row; `cannot = present(tenantId)` renders `tenantId = NULL OR tenantId <> NULL`, which `compilePrismaWhere` refuses with `PredicateNotRenderable: NullOnNonNullableColumn` when the column is declared NOT NULL (6 of 300 policies in the spike; 0 with the true declaration when the shape is absent).
**How to avoid:** treat it as option R for that shape on Prisma only, as D-12(3) allows: the refusal is typed and names the cause. Do not weaken the guard. (Open Question 2 offers a refinement.)

### Pitfall 7: Budgets and gates
No new `switch`, no new `Effect.fnUntraced`, no `as`/`!`/`any`, no module-scope `let`, no `Record<string, unknown>`. A new export (`isUndetermined`, `denyFor` if exported, a `TraceDifference` member) is a `spec/overview.md` row (gate 13) and, for a value name in `@qadi/core`, a line in `packages/core/test/surface.test.ts`. A new negative type pin is a `NOT_CALLABLE_PIN_BUDGET` row. A new `qadi.` span key or metric id literal in a test is budgeted; this phase adds none.

## Code Examples

### 1. The closed table and `denyFor` (validated by the spike; production form is `as`-free)
```ts
// LeafNeeds.ts, beside LEAF_VERDICTS. Row order follows the LeafOutcome union.
export const isUndetermined: Record<LeafOutcome, boolean> = {
  Held: false, NotHeld: false, ValueAbsent: false, ReferenceAbsent: true, Incomparable: true,
  Unrelated: false, Unknown: true, Performed: false, NotPerformed: false,
  NoneOnFile: false, NoneMatching: false,
};
// Walk.ts, beside deny(): the mark is an own property only when set.
const denyFor = (tag: Policy["_tag"], outcome: LeafOutcome, reason: string): Trace =>
  isUndetermined[outcome] ? denyMarked(tag, reason) : deny(tag, reason);
```
Note `Unknown` is shared by the relationship, acted and signature outcomes; for the signature leaf `NoneOnFile` and `NoneMatching` are the answers and both are `false` (D-01). The spike table had exactly these eleven keys and typechecked against the spike's copy; the planner must confirm the real `LeafOutcome` has no additional member (the signature outcome's full list continues past `LeafNeeds.ts:290`) [ASSUMED for the exact member set; the closed `Record` makes a miss a compile error].

### 2. `step` and the end of `evaluateRules` (spike-validated)
```ts
const effect = effectiveEffect(rule.effect);
const undeterminedRow = !trace.allowed && trace.undetermined === true;
if (!trace.allowed && !(undeterminedRow && effect === "Deny")) {
  if (undeterminedRow) firstUndeterminedPermit ??= index;   // D-07 bookkeeping
  return false;
}
const applied = { index, rule, trace, undetermined: !trace.allowed };
// after the loop
if (decidingRule === undefined)
  return firstUndeterminedPermit !== undefined ? denyMarked("Rules", "no rule applied", children)
                                               : deny("Rules", "no rule applied", children);
if (effectiveEffect(decidingRule.rule.effect) === "Deny") {
  if (decidingRule.undetermined)
    return denyMarked("Rules", `rules[${decidingRule.index}] could not be established`, children);
  const marked = firstUndeterminedPermit !== undefined &&
    (decisiveEffect === "Permit" ||
     (decisiveEffect === undefined && firstUndeterminedPermit < decidingRule.index));
  return marked ? denyMarked("Rules", `rules[${decidingRule.index}] denied`, children)
                : deny("Rules", `rules[${decidingRule.index}] denied`, children);
}
```
`firstUndeterminedPermit` is a function-local `let` inside `evaluateRules` (not module scope), like the existing `firstApplying`/`firstDecisive`. Composite arms: `AllOf` copies the denying child's mark, `AnyOf` sets a fold flag when any denied child is marked (`AnyOfFold` gains `undetermined: boolean`), `Obliged` and `Labeled` copy the child's mark. In the spike the `Labeled` arm (an object literal at `Walk.ts:438-452`) took a conditional spread.

### 3. The member example (headline RED test and upgrade-guide before/after)
```ts
rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))],
      { combining: "DenyOverrides" })
// RelationshipResolverNever: before = allowed, after = denied ("rules[0] could not be established")
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `step` treats any non-allowed condition as "does not apply" | An undetermined Deny row applies | This phase | Fail-closed for Deny rows, as ADR-QD-023 states |
| `Trace` has no determinacy | `undetermined?: true` | This phase | Wire version 3 |

**Deprecated/outdated:** none. `Effect.catchTags` object form and `Effect.fnUntraced` additions are banned by house rules, not changed here.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The upgrade-guide heading convention is `## 0.13: ...` for the next minor | Pattern 6 | Cosmetic; one heading |
| A2 | `ab.sh` is run for a committed change by passing the reverse diff (`git diff HEAD <phase_base> -- packages/`) as `<patch>` with head label "new" and patched label "base" | Validation Architecture | The A/B arms are swapped or the script refuses; the executor reads `scripts/bench/ab.sh` usage and Phase 59/66/67 records first |
| A3 | The real `LeafOutcome` has exactly the eleven members in the spike table | Code Examples 1 | A twelfth member is a TS2741 compile error, caught immediately |
| A4 | `Schema.optional` (not `optionalKey`) is the right v4 spelling for "omitted when absent, never `undefined`" | Pattern 5 / D-04 | A wrong choice either admits `undefined` on the wire or refuses an absent key; `v4-api-smoke.test.ts` pins v4 APIs, add a pin there |
| A5 | Running the existing suite against the patched walk keeps D-09's named tests green | DENY-04 | I ran the spike on a private copy of the walk, not the repo's own tests; see Open Question 4 |
| A6 | `ab.sh` rounds: 6 per arm is enough; the script needs an even count of at least 4 | Validation Architecture | Noise; re-run with more rounds |

## Open Questions

1. **Honour or amend ADR-QD-096's "next wire version omits the decision's duplicated fields"?**
   - What we know: D-04 forces a version 3; ADR-QD-096 says the next version omits those fields.
   - What's unclear: whether the owner wants both changes in one wire step.
   - Recommendation: bump to 3 with only the trace field, keep reading 2, and amend ADR-096 to say the omission stays deferred. Combining them doubles the blast radius of a phase whose point is a fail-closed fix.
2. **Can the Prisma NOT NULL refusal be avoided?**
   - What we know: 6 of 300 generated policies refuse with the typed `NullOnNonNullableColumn`.
   - What's unclear: whether the translator may take the column's nullability (it does not today; the renderer does).
   - Recommendation: accept the typed refusal (option R for the shape); do not widen the translator's inputs in this phase.
3. **Which unit does `denyFor` take for the matcher leaves?** The spike passes the `Verdict` itself (`denyFor("HasAttribute", verdict, ...)`), which needs `Verdict` to be a member of `LeafOutcome` (it is, `LeafNeeds.ts:286-287`). No question beyond naming.
4. **Run the repository's own suite against the patched walk.** I did not. The first plan after the mechanical commit must run `pnpm vitest run` on `packages/core` and the BDD suite and list every test that changes, expecting only those the spike explains (a deny row whose condition was undetermined). Anything else is a finding (D-09).
5. **`renderExplanation` static text.** Whether to add a sentence to the Rules wording ("a Deny row whose condition cannot be established applies") or leave the pinned `knownCombiningText` sentences alone and show the mark only in the aligned tree and the inspector. Recommendation: leave them (D-10 as amended in Decision conflicts 3).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node + pnpm | everything | yes | tests ran under vitest v5.1.0 | - |
| PGlite and `node:sqlite` | `@qadi/predicate-sql` engine tests | yes (in-process) | ran 800 checks | - |
| Prisma client + `better-sqlite3` adapter | `@qadi/predicate-prisma` engine tests | yes (`packages/predicate-prisma/prisma/generated/` exists; `globalSetup.ts` regenerates it) | ran 594 checks | - |
| Docker, Postgres server | - | not needed | - | - |
| `bash`, `git apply` | `scripts/bench/ab.sh` | yes (script present) | - | - |
| Stryker | mutation base/close | yes (configs present); in this linked worktree `.claude/*` are symlinks to another checkout, so the sandbox copy dies without `--ignorePatterns .claude` [CITED: `100-mutation.mjs` header] | - | - |

**Missing dependencies with no fallback:** none.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest v5.1.0 with `@effect/vitest`; tstyche for type pins; cucumber BDD (`pnpm test:bdd`); Stryker for mutation |
| Config file | repo root vitest workspace; `stryker.config.mjs`, `stryker.devtools.mjs`, `stryker.predicate-sql.mjs`, `stryker.predicate-prisma.mjs` |
| Quick run command | `pnpm vitest run packages/core/test/Rules.test.ts < /dev/null` (from the repo root; from inside `packages/core` vitest fails with "Cannot read properties of undefined (reading 'config')") |
| Full suite command | `pnpm check:pr < /dev/null` (`node scripts/run-check.mjs --skip-mutation`) |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| DENY-02/03 | member example refuses under `RelationshipResolverNever`; acted `Unknown` scope Any under `DecisionHistoryUnknown`; `ReferenceAbsent`; `Incomparable` | unit, sequential and concurrent | `pnpm vitest run packages/core/test/UndeterminedDeny.test.ts` | no, Wave 0 (new file) |
| DENY-03 | matrix: 3 combinings x 2 effects x 3 conditions, trace-equal across paths | unit matrix | same file | no, Wave 0 |
| DENY-04 | `ValueAbsent`/`NoneOnFile` in a Deny row do not apply; the four named locations unchanged | existing tests | `pnpm vitest run packages/core/test/Predicate.test.ts`; `pnpm test:bdd`; `pnpm spec:examples` | yes (verify against the patched walk, Open Question 4) |
| DENY-05 | aligned tree and inspector carry the mark; `diffTraces` reports a mark-only change | unit | `pnpm vitest run packages/core/test/TraceAlignment.test.ts packages/devtools/test/model/Inspect.test.ts packages/core/test/TraceDiff.test.ts` | partly; new rows Wave 0 |
| DENY-06 | `evaluatePredicate` agrees with `evaluate` on generated policies drawing undetermined answers; engines agree | property + real engines | `pnpm vitest run packages/core/test/Predicate.test.ts packages/predicate-sql/test/EngineAgreement.test.ts packages/predicate-prisma/test/EngineAgreement.test.ts` | exists: the INV-QD-018 property at `Predicate.test.ts:894` is the RED test (its `layer` never answers `Unknown`, so extend the generator first) |
| DENY-01/07 | spec chain, ids, claims, overview | gates | `pnpm spec:verify:strict`, `pnpm spec:gates`, `pnpm spec:claims`, `pnpm spec:api`, `pnpm spec:examples`, `pnpm spec:website-examples` | yes |
| D-04 | v2 still read, v3 written, hydration payload 3, mark round-trips; a v2 reader of a marked trace names a version | unit + BDD | `pnpm vitest run packages/core/test/SinkCodec*.test.ts`; `pnpm test:bdd` (`features/features/wire-versions/wire-versions.feature`) | yes; fixtures Wave 0 |
| D-11 | `evaluate(simplify(p))` agrees with `evaluate(p)` on `allowed` and the root mark | property | `pnpm vitest run packages/core/test/Simplify.test.ts` | exists; add property |

### Sampling Rate
- **Per task commit:** the single test file the task owns, from the repo root.
- **Per wave merge:** `pnpm vitest run packages/core` plus the touched packages.
- **Phase gate:** `pnpm check:pr < /dev/null` green, `ab.sh` on the four rules workloads (below), mutation `compare` exit 0.

### Wave 0 Gaps
- [ ] `packages/core/test/UndeterminedDeny.test.ts` — RED regressions on the phase base plus the matrix; record the failing text in a `101-RED-EVIDENCE.md` (Phase 100's `100-RED-EVIDENCE.md` is the format: a `phase_base:` line, each command, its failure).
- [ ] A generator extension in `packages/core/test/helpers.ts` (`policyBuilders` at `:224-250`, `policyArbitrary`) that draws: unscoped `hasActed`/`hasNotActed` under a history that answers `Unknown`; `hasRelationship`; a subject-side and a resource-side attribute whose reference is absent; `gte`/`lt` over `null`, missing and non-number cells; Deny rows containing each; `Rules` under all three combinings; a world layer that can answer `Unknown`. `Predicate.test.ts`'s `layer` never answers `Unknown`.
- [ ] The same extension for `packages/predicate-sql/test/generators.ts` and `packages/predicate-prisma/test/generators.ts`, or a shared builder, so the engines draw the cases.
- [ ] `100-mutation.mjs` copied to `101-mutation.mjs` (new file lists), base taken before any source edit.
- [ ] A negative-pin file only if a new type pin is added (budgeted).

**A/B (D-18).** Workloads in `packages/core/bench/Evaluate.bench.ts`: "rules FirstApplicable — 8, last applies", "rules DenyOverrides — 8 permits", "rules PermitOverrides — 8 denies", "deep rules — 10 nested" (`:504-507`), plus the composite workloads and the concurrency one (`:601`). Usage: `scripts/bench/ab.sh <patch> <outdir> <rounds> <head-label> <patched-label> <bench-file> <test-name-pattern>`, rounds even and at least 4, `packages/` clean, host not busy; `node scripts/bench/analyze.mjs` reads the output [VERIFIED: scripts/bench/ab.sh header]. The determined path's only added work is one table read per leaf denial and one `undetermined === true` read per `step` on a non-allowed trace, so the expected result is no change.

**Mutation (D-18).** Same two invocations at base and close, one at a time, stdin closed, nothing else running (the exact commands are the header of the Phase 100 record):
`pnpm exec stryker run stryker.config.mjs --ignorePatterns .claude --mutate <core files> < /dev/null`, and the same for `stryker.devtools.mjs` (`Inspect.ts`), and for `stryker.predicate-sql.mjs`/`stryker.predicate-prisma.mjs` only if those packages change. Core group: `Walk.ts`, `LeafNeeds.ts`, `Decision.ts`, `Explanation.ts`, `Simplify.ts`, `Predicate.ts`, plus `TraceDiff.ts`, `SinkCodec.ts`, `SinkWire.ts` if edited. A run may exit 1 on `thresholds.break` with its report written; that is a measurement. Phase 100 closed with core 98.23 overall.

## Security Domain

`security_enforcement` is on (`.planning/config.json`: `"security_enforcement": true`, `"security_asvs_level": 1`, `"security_block_on": "high"`).

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | - |
| V3 Session Management | no | - |
| V4 Access Control | yes | This phase is the control: a Deny row that cannot be answered refuses (fail closed); `Not` pinned; sequential and concurrent paths identical |
| V5 Input Validation | yes | Strict decode of the trace field through `untrustedDecoder` and `Schema.optional`; `onExcessProperty: "error"` is why a version bump is needed |
| V6 Cryptography | no | - |
| V7 Error handling and logging / disclosure | yes | The reason says an answer "could not be established" and never names a cause (INV-QD-029); `AccessDeniedPublic` still omits `trace`; hydration carries a trace only when `Disclosed` |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Fail-open: unanswered Deny row permitted | Elevation of privilege | The mark and `step`; RED regressions per leaf kind |
| Fail-open through `not(undetermined)` | Elevation of privilege | Pinned as ADR-QD-020 behaviour with a test; the newsroom shape pinned the other way |
| Sequential/concurrent divergence | Tampering | One shared `step`, deciding row by index, traces compared in the matrix |
| `toPredicate` silently permitting what `evaluate` refuses | Elevation of privilege | The differential on real engines; a typed refusal where a shape cannot be carried |
| Old reader mis-reading a marked trace as established | Tampering | Version bump; a strict v2 reader refuses by version, not by excess key |
| Cause disclosure in the reason text | Information disclosure | Fixed wording that names the row only |

## Decision conflicts

1. **D-04 names `TraceKey` as a reader; it is not one.** `TraceKey.ts` addresses a node by path text only [VERIFIED: earlier read; it holds no `allowed`, `reason` or mark]. The readers that must see the mark are `TraceDiff.ts` (closed `TraceDifference` union, `diffTraces` compares `allowed`, `reason`, fields and obligations only), `Decision.ts` `renderTrace`/`foldTrace`/`decisionDisagreement`, and `TraceOracle.ts`. **Replacement:** replace "`TraceKey`" with "`TraceDiff` (a new `TraceDifference` member, a `WhatIfTable` wording row at `WhatIfTable.tsx:219`, a `spec/overview.md` row, the oracle)". Without the new member a mark-only change diffs as no difference, which hides the very change this phase introduces from the What-If table.
2. **D-04's bump (2 -> 3) is consistent with ADR-QD-096's rule but trips its commitment.** The rule (`096-...md:142-146`) says a trace content change needs a new version; the 2026-10-08 amendment (`:302`) says the *next* version omits the decision's duplicated fields. An optional field with no bump would contradict the rule, so the bump stands. **Replacement:** write `WIRE_VERSIONS = [2, 3]` (today `[WIRE_VERSION]`), write version 3, read both (a v2 record has no mark and decodes as established), keep a retained v2 fixture and the BDD scenario, and amend ADR-QD-096 so the field omission stays deferred (or do it deliberately in this phase; I recommend the amendment, Open Question 1). Hydration `PAYLOAD_VERSION` 2 -> 3 is separate and has its own `checkVersion` (`HydrationEngine.ts:198`).
3. **D-10 as worded cannot be done in `renderExplanation`.** `explain` takes no subject or trace, so there is no node to carry a mark. **Replacement:** the mark is read through `foldAligned`/`AlignedNode.trace`, the inspector (`InspectNode` gets an additive `undetermined`; `NodeStatus` stays closed) and the `Rules` reason text; the static combining sentences stay (they are pinned by `knownCombiningText` tests and BDD), with the extra sentence offered as Open Question 5.
4. **D-11: `Simplify.ts` needs no source change.** No rewrite there changes the mark; the work is the INV-QD-024 restatement over (allowed, undetermined) and a property whose generator draws undetermined answers. Do not edit `Simplify.ts` unless the property finds a counterexample.
5. **D-05 has a consequence it does not state: non-monotone under `Not`** (Pitfall 1). Record it in the ADR and pin it. Also a `null` cell is undetermined on `gte`/`lt` while a missing key is not (Pitfall 2).
6. **D-12's two-tier plan (an `Undetermined` plan result for translation-time, `Judged` for per-row) is unnecessary.** One `Judged { holds, cannot }` handles both: a translation-time undetermined leaf is `{ holds: False, cannot: True }`, constants fold in `and`/`or`, and `Not` reads only `holds` so it stays established-true. It also satisfies D-12's "never a `False` constant that flips under `negate`" because `cannot` is a separate formula. **Replacement:** implement the single `Judged` pass (Appendix B); record per shape in the ADR: all spiked shapes are option C; option R only for the Prisma NOT NULL / absent-reference shape (typed refusal, Pitfall 6) and for the tags `compileTree` already refuses.
7. **D-16's per-package "patch" bumps** do not release separately: `.changeset/config.json` lists a `fixed` group of all nine public packages, so they move together at the highest level. Write the changesets per touched package anyway (AX-07) and say so in the notes.

## Plan split (waves and file ownership)

Rule: no two plans in a wave touch the same file. Each plan commits atomically; none commits `.planning/milestones` with `git add -A`.

| Wave | Plan | Owns (files) | Depends on |
|------|------|--------------|------------|
| 1 | **01 Record, RED, mutation base** | `spec/decisions/214-*.md` (new), `spec/decisions/023-*.md`, `spec/decisions/020-*.md` (dated note), `spec/decisions/096-*.md` (amendment, Decision conflicts 2); `packages/core/test/UndeterminedDeny.test.ts` and its generator extension in `packages/core/test/helpers.ts`; `.planning/phases/QD-101-*/101-RED-EVIDENCE.md`, `101-mutation.mjs`, `101-mutation-base.json` | none; the mutation base is taken before any source edit |
| 2 | **02 Mechanical and the field** | `packages/core/src/LeafNeeds.ts` (`isUndetermined`), `packages/core/src/Decision.ts` (`Trace`, `TraceSchema`), `packages/core/src/Walk.ts` (`denyFor`, `denyMarked`, leaf arms only: D-17, one commit) | 01 |
| 3 | **03 The walk** | `packages/core/src/Walk.ts` (`step`, `evaluateRules`, `AllOf`/`AnyOf`/`Labeled`/`Obliged` copy), `packages/core/src/ShortCircuit.ts` only if needed | 02 |
| 3 | **04 The wire** | `packages/core/src/SinkWire.ts`, `SinkCodec.ts`, `DecisionWire.ts`, `TraceDiff.ts`, `packages/core/test/TraceOracle.ts`, `packages/react/src/HydrationEngine.ts`, `features/features/wire-versions/wire-versions.feature` and its steps, golden fixtures, `packages/core/test/surface.test.ts` if a value name is added | 02 (disjoint from 03) |
| 4 | **05 explain, inspector, Simplify** | `packages/core/src/Explanation.ts`, `packages/devtools/src/model/Inspect.ts`, `packages/devtools/src/react/PolicyTree.tsx`, `WhatIfTable.tsx`, their tests, `packages/core/test/Simplify.test.ts` property | 03, 04 |
| 4 | **06 toPredicate and renderers** | `packages/core/src/Predicate.ts`, `packages/core/test/Predicate.test.ts` (the INV-QD-018 property goes green), `packages/predicate-sql/test/*`, `packages/predicate-prisma/test/*` (generators and a refusal case) | 03 (disjoint files from 05) |
| 5 | **07 Spec, docs, changesets, upgrade guide** | `spec/behaviors/{15,16,18,31}-*.md`, `spec/models/09-acl.md`, `spec/invariants.md`, `spec/traceability.md`, `spec/overview.md`, `.changeset/*.md`, `apps/website/src/content/docs/docs/...` (the five pages and `reference/upgrading.md`), the newsroom example read | 03-06 |
| 6 | **08 Close** | A/B outputs, `101-mutation-close.json` and `compare`, `101-VERIFICATION`-style evidence, `pnpm check:pr < /dev/null`, gate 14 | all |

Notes. Plan 03 must keep the first commit of plan 02's mechanical form separate so the v1.12 Phases 97/98 rebase resolves in one place (D-17). If plan 05 or 06 is found to need a file the other owns, serialise them.

## Sources

### Primary (HIGH confidence)
- Repository at HEAD (`audit-fixes`), read and exercised this session: `packages/core/src/{Walk,LeafNeeds,Compare,Decision,DecisionWire,SinkWire,SinkCodec,TraceDiff,TraceKey,Explanation,Simplify,ShortCircuit,Predicate,RenderablePredicate,Matcher}.ts`, `packages/react/src/HydrationEngine.ts`, `packages/devtools/src/{model/Inspect.ts,react/WhatIfTable.tsx,react/PolicyTree.tsx}`, `packages/core/test/{TraceOracle,helpers,Predicate.test,Rules.test,ClosedUnionReaders.test}.ts`, `packages/predicate-sql/test/sqlEngines.ts`, `packages/predicate-prisma/test/prismaEngine.ts`, `scripts/bench/ab.sh`, `.changeset/config.json`, `spec/decisions/{020,023,096,151}`, `spec/invariants.md`.
- `node_modules/effect/src/Arbitrary.ts` (`schema`, `sampleEffect`, `checkEffect`: `Arbitrary.ts:423`, `:820`, `:855`) for the AX-03 check: the closest native module for generators is `effect/Arbitrary`, which does not return a fast-check arbitrary, so the existing fast-check harness stays.
- Spike results (temporary, deleted): differential 1500 policies x 10 rows, 0 mismatches; `nocolumn` 49, `nopresent` 17; PGlite+SQLite 800 checks, 0 refused, 0 mismatches; Prisma/SQLite 594 checks, 0 mismatches, 6 `NullOnNonNullableColumn` refusals; `Arbitrary.schema(Policy)` tag counts.

### Secondary (MEDIUM confidence)
- `100-mutation.mjs` header and the Phase 100 summaries for the mutation and gate procedure (read, not re-run).

### Tertiary (LOW confidence)
- None used.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH, nothing new.
- Architecture: HIGH for the walk, the table and the translator (built and run); MEDIUM for the wire amendment (the ADR text was read earlier, re-read it when writing).
- Pitfalls: HIGH for 1 to 3 and 6 (observed), MEDIUM for 4.

**Not checked:** the repo's own tests against the patched walk (the spike used a private copy); the Prisma run with undeclared nullability (my harness passed no `nullable` and tripped before reaching the renderer); `ab.sh` for a committed change; every deny row in the website pages, docs and examples; the full member set of the signature outcome; `Schema.optional` vs `optionalKey` on `TraceSchema`.

**Research date:** 2026-11-27
**Valid until:** 2026-12-27, or until v1.12 Phase 97/98 lands in `Walk.ts`/`PortAccess.ts`.

## Appendix A: the walk patch (spike, applied to a private copy of `Walk.ts`; the spike used `as` only to avoid editing `Trace`)

```ts
// Added above `attributeReason`; production form declares `undetermined?: true | undefined` on Trace instead of casting.
const denyMarked = (policyTag, reason, children = NO_CHILDREN, label?) =>
  ({ policyTag, label, allowed: false, reason, children,
     visibleFields: undefined, obligations: NO_OBLIGATIONS, undetermined: true });
const denyFor = (policyTag, outcome, reason) =>
  isUndetermined[outcome] ? denyMarked(policyTag, reason) : deny(policyTag, reason);

// Leaf arms: deny(policy._tag, ACTED_DENIAL[outcome](...))            -> denyFor(policy._tag, outcome, ...)
//            deny("HasRelationship", RELATIONSHIP_DENIAL[outcome](...)) -> denyFor("HasRelationship", outcome, ...)
//            deny("HasAttribute", attributeReason(...))               -> denyFor("HasAttribute", verdict, ...)
//            deny("HasResourceAttribute", attributeReason(...))       -> denyFor("HasResourceAttribute", verdict, ...)
// Obliged: marked iff child marked.  Labeled: spread `{ undetermined: true }` iff child marked.
// AllOf:   marked iff the denying child is marked.
// AnyOf:   AnyOfFold { undetermined: boolean }, set when any denied child is marked; finishAnyOf marks iff set.
// Rules:   step() and the end of evaluateRules exactly as in Code Examples 2.
```

## Appendix B: the option C translator (spike; every rule uses only existing `Predicate` tags)

```ts
interface Judged { readonly holds: Predicate; readonly cannot: Predicate }
const UNDETERMINED: Judged = { holds: FALSE, cannot: TRUE };          // translation-time undetermined
const presentWith = (column, v) => or([Compare(column, "Eq", v), Compare(column, "Neq", v)]);

// Column leaf (Compare/MemberOf): holds = the leaf; cannot:
//   value undefined, or a range op with a non-finite bound:  presentWith(column, null)   // every present cell is undetermined
//   Gte / Lt with finite bound v:  and([presentWith(column, v), negate(Gte v), negate(Lt v)])
//   Eq / Neq / In:                 FALSE
// Port leaves (role, permission, action, subject-side attribute, unscoped acted): J(constant(isHeld(outcome))),
//   or UNDETERMINED when isUndetermined[outcome]. Resource-scoped history, HasRelationship, HasSignature,
//   HasCustom, Obliged: refused, as compileTree refuses them today.
// Labeled: child.   Not: { holds: negate(child.holds), cannot: FALSE }.
// AllOf:  for each child in order: cannots.push(and([...prefixHolds, child.cannot])); prefixHolds.push(child.holds);
//         stop after a constant-False holds.   -> { holds: and(prefix), cannot: or(cannots) }
// AnyOf:  -> { holds: or(hs), cannot: and([or(cs), negate(or(hs))]) }   (stops at an allow only when the strategy stops)
// Rules:  A_i = effect Deny ? or([h_i, c_i]) : h_i.   D = or over Deny rows k of and([c_k, ...negate(A_j) for earlier Deny rows j]).
//         anyPermitCannot = or(c_i over Permit rows).
//   PermitOverrides: h = or(permit h_i);                 cannot = and([negate(h), or([D, anyPermitCannot])])
//   DenyOverrides:   anyDeny = or(deny A_i); h = and([negate(anyDeny), or(permit h_i)])
//                    cannot = or([D, and([negate(anyDeny), negate(or(permit h_i)), anyPermitCannot])])
//   FirstApplicable: h = or(permit rows i: and([...negate(A_j) for j < i, h_i]))
//                    decidedDenyMarked = or(deny rows i: and([...negate(A_j) j<i, A_i, or([c_i, ...c_j of Permit rows j<i])]))
//                    noneApplied = and([...negate(A_i) all rows, anyPermitCannot]);  cannot = or([decidedDenyMarked, noneApplied])
// toPredicate result = root.holds.
```

The files themselves (`Spike101Walk.ts`, `Spike101Translate.ts`, `Spike101.test.ts`, and the SQL/Prisma/Arbitrary harnesses) were temporary and are removed from the worktree; copies of the first three are in the session scratchpad (`/private/tmp/claude-502/-Users-mohammadalmechkor-Projects-Perso-qadi/71eb4113-763b-403a-9772-235da836f8ea/scratchpad/`), which a reboot may clear, so treat Appendices A and B as the durable record.
