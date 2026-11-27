# Phase 101: A deny rule that cannot get an answer refuses - Context

**Gathered:** 2026-11-27
**Status:** Ready for planning
**Mode:** `/gsd-autonomous` smart discuss. Every grey area below was **decided autonomously** on 2026-11-27 under the owner's standing instruction (memory `feedback-autonomous-mode-decides`): take the most complete and clean design, never the simplest, and record the rejected options. The one owner decision this phase rests on (D2: a missing attribute and "nothing on file" mean "the rule does not apply") was taken by the owner at milestone start and is applied, not reopened. Requirements: DENY-01..07 plus AX-01..08 (`.planning/REQUIREMENTS.md`). Research flag: the phase opens with the decision record and the `toPredicate` spike.

<domain>
## Phase Boundary

A Deny row whose condition cannot be established is read today as "does not apply", so a later Permit row wins. `Walk.ts` `step` returns `false` whenever `!trace.allowed` (the walk cannot tell "the condition is false" from "the condition could not be answered"), so `rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))], { combining: "DenyOverrides" })` allows a member under the default `RelationshipResolverNever`. `hasActed`/`hasNotActed` with no history wired behave the same, and so does a comparison whose reference is absent or whose value is not comparable. This contradicts ADR-QD-023 ("A `Deny` rule denies because it applied, never because something under it was unavailable"), `spec/models/09-acl.md:174-181` and `spec/behaviors/15-rules.md:52-56`.

This phase makes such a row refuse, in `evaluate`, `explain`, `Simplify` and `toPredicate` (with both renderers) alike, and records the rule. A missing attribute (`ValueAbsent`) and "nothing on file" (`NoneOnFile`) still mean "the rule does not apply" (owner decision D2).

Out of scope: changing `not(...)` (ADR-QD-020 keeps `not(undetermined)` as established-true; pinned, not changed), exact Kleene evaluation that spends port calls the walk does not spend today, a per-rule strictness option on `denyWhen`, and edits to `PortAccess.ts` (v1.12 Phases 97/98 own it).

</domain>

<decisions>
## Implementation Decisions

### Area 1: Which answers are "undetermined" (DENY-01)
- **D-01:** **The per-outcome table, owner rule applied.** A leaf denial is *undetermined* exactly when its outcome is one of:
  - `HasRelationship` → `Unknown` (no resolver could confirm, wired or not);
  - `HasActed` and `HasNotActed` → `Unknown` (no history available; both polarities, since `Unknown` is `Held` under neither row);
  - `HasAttribute` / `HasResourceAttribute` → the matcher verdict `ReferenceAbsent` or `Incomparable` (`judgeMatcher`'s verdict for the leaf, composite matchers included: the mark follows the verdict the leaf already reports, D-08-b unchanged).
  Every other denial is *established*: `NotHeld`, `ValueAbsent` (owner D2; `Exists`'s `ValueAbsent` is its own answer), `Unrelated`, `NotPerformed`/`Performed`, `NoneOnFile` (owner D2), `NoneMatching`, and the binary leaves (`HasPermission`, `HasRole`, `HasAction`, `HasCustom`: a custom predicate answers a boolean, and its error is a failure, not a verdict).
  - Consequence recorded in the ADR: `denyWhen(hasSignature(…))` with no signature store wired reads `NoneOnFile` and does not apply. That follows from D2 and is stated, not hidden.
  - A failing lookup stays a *failure* (INV-QD-006, `Rules.test.ts` "a broken lookup inside a condition fails the table"), never an undetermined verdict.
- **D-02:** **One closed table, written once.** `isUndetermined` is a closed `Record` over the leaf outcomes (the `LEAF_VERDICTS` / `ShortCircuit.ts` idiom), in `LeafNeeds.ts` beside `LEAF_VERDICTS`, read by the walk's leaf arms, `explain` and `toPredicate`. A missing outcome is a compile error (TS2741). No new `switch` (`SWITCH_BUDGET`), no `Schema.is` on the hot path.
  - *Rejected:* "anything not `Held`/`NotHeld` is undetermined" (it sweeps in `ValueAbsent`/`NoneOnFile` against D2); a per-interpreter list (two statements of one fact is the defect class Phase 100 just closed).

### Area 2: How the mark travels (DENY-01, DENY-03)
- **D-03:** **The mark lives on `Trace`** as an optional field, `undetermined?: true`, present only on a denying node and omitted when absent (so every established trace is byte-identical to today's).
  - Why on `Trace`: the mark must travel through `AllOf`/`AnyOf`/`Labeled`/`Obliged`/nested `Rules`; `explain` and the devtools inspector must show "could not be established" without parsing `reason` (INV-QD-040); a walk-private return value would allocate per node on the hottest path; an identity `WeakSet<Trace>` side table cannot work because `makeDecision` copies the root.
  - *Rejected:* walk-internal bit with the wire byte-identical (PITFALLS 4's default): it leaves `explain`, devtools and every audit record unable to tell the two denials apart, which is the gap DENY-05 names; the owner rule is "complete over simple".
- **D-04:** **Wire consequence: bump each version that embeds `TraceSchema`.** `TraceSchema` gains the optional field (`Schema.optional`, encoded only when present). A strict older reader (`onExcessProperty: "error"`) would refuse a new trace by an excess-property error; a version refusal names the cause instead. So `WIRE_VERSION` (`SinkWire.ts:48`, 2 → 3) and `@qadi/react`'s hydration `PAYLOAD_VERSION` (`HydrationEngine.ts:121`, 2 → 3) move, each with its compat statement; `@qadi/http`'s `AccessDenied` body takes the field through the shared schema. Research confirms the exact set of version constants and their readers, and the BDD `wire-versions.feature` and golden fixtures move in the same plan.
  - `TraceOracle.ts` ("do not improve") changes in the same commit with a dated reason; `TraceDiff`, `TraceKey` and `renderTrace` read the mark.
- **D-05:** **Propagation: the mark over-approximates Kleene logic over the answers the walk already evaluates, and never evaluates past where the walk stops today** (conservative first-denial provenance). Per node:
  - **Leaf:** D-01.
  - **`AllOf`:** denies at its first denying child (unchanged short-circuit); marked iff that child is marked.
  - **`AnyOf`:** denies only after every child denied (all evaluated); marked iff any child is marked (exact).
  - **`Labeled`, `Obliged`:** copy the child's mark.
  - **`Not`:** unchanged (ADR-QD-020): a denied child makes `Not` allow (no mark); an allowed child makes it deny, established.
  - **`Rules`:** D-07.
  - Soundness property (test): for every generated policy and answer set, if Kleene logic over the evaluated answers says "undetermined", the node is marked. The converse is not required: an `AllOf` stopping at an undetermined child may be marked where a later child would have settled it false; that refuses more, in the safe direction, and is recorded as order-dependence in the ADR.
  - *Rejected:* exact Kleene (continue past an undetermined `AllOf` child): it spends port calls INV-QD-005 forbids and breaks `toPredicate`'s "asks no port the evaluator would not" (INV-QD-017); recorded as deferred in REQUIREMENTS. Pure first-denial for `Rules` (mark = deciding row's mark only): it under-approximates Kleene for a nested `Rules` whose Permit row was undetermined, which re-opens the fail-open one level down.

### Area 3: The rules walk (DENY-02, DENY-03)
- **D-06:** **An undetermined Deny row is treated as an applying Deny row for combining.** In `step`: a row applies when its condition allowed, or when its condition is a marked denial and the row's evaluated effect (`effectiveEffect`, Phase 100) is `"Deny"`.
  - `DenyOverrides`: it is decisive; the walk stops there.
  - `FirstApplicable`: it is the first applicable row; the walk stops there.
  - `PermitOverrides`: an applying Permit anywhere still wins (outcome unchanged); when none applies, it can be the deciding row, so the reason names it instead of "no rule applied".
  - The deciding row is still selected by index, shared by the sequential and concurrent paths, so both give identical traces (ADR-QD-023, ADR-QD-026).
  - Its reason reads `rules[i] could not be established` (exact English at Claude's discretion, but it names the row and never claims wiring is the cause, INV-QD-029); a refusal carries neither fields nor obligations (unchanged).
  - An undetermined **Permit** row stays "not applying".
- **D-07:** **A `Rules` node's denial is marked** when an evaluated undetermined answer could have turned it into an allow: its deciding row is an undetermined Deny row; or nothing applied and an evaluated Permit row was undetermined; or a determined Deny row decided while an evaluated undetermined Permit row would have overridden or preceded it (`PermitOverrides`: any; `FirstApplicable`: one at a lower index; `DenyOverrides`: none, since a determined Deny row is decisive). The reason text for the last two cases is unchanged (`no rule applied`, `rules[i] denied`); only the mark is added.
- **D-08:** **The matrix test:** combining (3) × row effect {Deny, Permit} × condition {undetermined, applies, does not apply}, each run sequential and concurrent with traces compared for equality, plus the two RED regressions of DENY-02 per leaf kind (relationship `Unknown`, acted `Unknown` with `scope: "Any"` under `DecisionHistoryUnknown`, `ReferenceAbsent`, `Incomparable`), and the ADR-QD-020 pins (`permitWhen(not(hasRelationship("banned")))` still permits unwired; `denyWhen(not(hasRelationship(…)))` refuses, the newsroom shape).

### Area 4: Unchanged meanings (DENY-04)
- **D-09:** **`ValueAbsent` and `NoneOnFile` inside a Deny row do not apply.** Tests pin both, and these pass **unchanged**: the `15-rules.md:220` example, the website `rule-tables` page (`locked`), `sealedRows` in `features/step-definitions/PredicateWhenSteps.ts:44`, `Predicate.test.ts:781-870`. A test that has to change to pass is a finding, not an edit.

### Area 5: `explain` and `Simplify` (DENY-05)
- **D-10:** **`explain` reads the mark, never the reason text.** An undetermined Deny row renders as "could not be established" in `renderExplanation`'s wording and in the aligned tree (`foldAligned` gains the mark), and the devtools inspector (`Inspect.ts`, `PolicyTree.tsx`) shows it from the aligned node. Leaf sentences for undetermined answers keep their current text (they already say what could not be confirmed).
- **D-11:** **`Simplify.ts` preserves (allowed, undetermined).** INV-QD-024 is restated over the pair: for every environment, `evaluate(simplify(p))` and `evaluate(p)` agree on `allowed` and on the root's mark. Every rewrite that replaces a sub-policy which can be undetermined with a constant or a determined form is removed or restricted; a property over generated policies whose generators draw undetermined answers pins it.

### Area 6: `toPredicate` and the renderers (DENY-06)
- **D-12:** **The spike runs first and decides, per leaf shape, between carrying "undetermined" exactly (option C) and refusing (option R).** Preference order, recorded in the ADR:
  1. **Translation-time undetermined** (unscoped acted `Unknown`, subject-side attribute `ReferenceAbsent`/`Incomparable`, a column leaf whose reference resolves absent at translation): an explicit `Undetermined` plan result that `formulaFor` consumes. `DenyOverrides`: the whole table is `False`. `FirstApplicable`: the permits at and below the undetermined Deny row are dropped. `PermitOverrides`: unchanged outcome. Never encoded as a `False` constant for the row's condition (it flips to `True` under `negate` and re-opens the fail-open in SQL).
  2. **Per-row undetermined** (a column value that is not comparable): option C, the `Judged { holds, cannot }` pair built from existing `Predicate` tags (`cannot(Compare(op, c, v)) = and(negate(c), negate(complement(c)))`; `denyApplies = or(holds, cannot)`), if the spike renders it through `@qadi/predicate-sql` and `@qadi/predicate-prisma` and the differential property holds. A SQL `NULL` arrives as `null`, which `Compare.ts` treats as present; research states exactly which cells are undetermined per renderer.
  3. Where C fails for a shape, option R for that shape only: `PolicyNotTranslatable` with a new, named reason. Never a silent divergence.
  - **No new `Predicate` tag** (it breaks both renderers' exhaustive matches). `HasRelationship`, `HasSignature`, `HasCustom` and `Obliged` stay refused by `compileTree`.
- **D-13:** **The differential property** runs `evaluatePredicate` against `evaluate` on generated policies whose generators draw undetermined answers inside Deny rows (unwired ports, absent references, incomparable values). Use `effect/Arbitrary` (`Arbitrary.schema`) only if it generates the port-backed leaves and `HasCustom`; otherwise fast-check, extending `packages/core/test/helpers.ts`'s `policyArbitrary` (INV-QD-018 was broken three times by generators that never drew the case).

### Area 7: Spec chain, ids, release notes, gates (DENY-07, AX-01..08)
- **D-14:** **Decision record first.** New ADR-QD-214 holds the per-outcome table (D-01), the propagation rule (D-05, D-07), the combining rule (D-06), where the mark lives and its wire consequence (D-03, D-04), the `toPredicate` decision with the spike's evidence (D-12), and the recorded consequences (order-dependence, `hasSignature` unwired, `not(...)` unchanged). ADR-QD-023 is amended so its "never because something under it was unavailable" sentence is true; ADR-QD-020 gets a dated note. Plan 1 writes the record and the RED regressions before any source edit.
- **D-15:** **Ids (reserved 2026-11-27 with `scripts/next-id.mjs`):** ADR-QD-214, CCR-QD-493, INV-QD-446 (new: an undetermined Deny row refuses in every reader, and the mark is set exactly per D-01/D-05/D-07), BEH-QD-837, BEH-QD-838, BEH-QD-839 (new behaviours: the combining rule, the `explain` rendering, the `toPredicate` agreement). Edited: BEH in `15-rules.md`, `16-predicates.md`, `31-predicate-compilation.md`, `18-explanation.md`, `spec/models/09-acl.md`; INV-QD-017, 018, 020, 024 (restated over (allowed, undetermined)), 029, 031, 040, 058; traceability. An unused reserved id is named unused in the CCR row. Do not run `next-id.mjs` again in this phase unless a plan needs one more id.
- **D-16:** **Changesets and upgrade guide.** `@qadi/core` **minor** (Breaking: a policy that was allowed because a Deny row's condition was undetermined is now refused; the `Trace` wire gains an optional field and `WIRE_VERSION` moves) with an upgrade-guide entry that shows the member example before and after and how to restore the old reading explicitly (a `permitWhen`/`not(...)` form, or wiring the port). Patches for `@qadi/react` (payload version), `@qadi/devtools` (readers), and `@qadi/predicate-sql`/`@qadi/predicate-prisma` if their renderers change. Docs and the newsroom example are swept for any deny row the new rule changes. Nothing is released.
- **D-17:** **Mechanical first commit.** The leaf arms' `deny(...)` → `denyFor(...)` (the helper that sets the mark from `isUndetermined`) is one mechanical commit, so the v1.12 Phases 97/98 rebase resolves in one place.
- **D-18:** **Gates.** The determined path stays free: A/B against the phase base with `ab.sh` (not one noisy `pnpm bench`), on the existing rules and composite workloads. No new `switch` (`SWITCH_BUDGET`), no new `Effect.fnUntraced` (`UNTRACED_BUDGET`), no `as`/`!`/`any`. Mutation base and close on every touched core file (`Walk.ts`, `LeafNeeds.ts`, `Decision.ts`, `Explanation.ts`, `Simplify.ts`, `Predicate.ts`, and the predicate packages if touched), same invocation both ends with `--ignorePatterns .claude`, no drop. `pnpm check:pr` green at close; gate 14 still passes.

### Area 8: Decisions after research (decided autonomously 2026-11-27, from `101-RESEARCH.md` "Decision conflicts" and "Open Questions")
- **D-19:** **Readers of the mark (amends D-04):** `TraceKey` is not a reader (it addresses paths only). `TraceDiff.ts` gains a `TraceDifference` member for a mark-only change (otherwise the What-If table would hide it), with its `WhatIfTable.tsx` wording row and a `spec/overview.md` row; `Decision.ts` `renderTrace`/`foldTrace`/`decisionDisagreement` and `TraceOracle.ts` read it.
- **D-20:** **Wire versions (amends D-04, Open Question 1):** write `WIRE_VERSION` 3 and read both, `WIRE_VERSIONS = [2, 3]` (a retained v2 audit row has no mark and decodes as established); keep a v2 fixture and the BDD scenario. ADR-QD-096's "the next wire version omits the decision's duplicated fields" is amended to stay deferred, so this wire step carries only the trace field. Hydration `PAYLOAD_VERSION` 2 → 3 with its own `checkVersion`. *Rejected:* doing the field omission in the same step (doubles the blast radius of a fail-closed fix and is unrelated to F1).
- **D-21:** **`explain` (amends D-10, Open Question 5):** the mark is read through `foldAligned`/`AlignedNode`, the inspector (`InspectNode` gains an additive `undetermined`; `NodeStatus` stays closed) and the `Rules` reason. `renderExplanation`'s combining sentences **gain one truthful sentence** stating that a Deny row whose condition cannot be established applies (INV-QD-031: the explanation states the real policy); the `knownCombiningText` pins and BDD that assert the old text move with it, each change explained. *Rejected:* leaving the static text alone (it would describe a combining rule the evaluator no longer runs).
- **D-22:** **`Simplify.ts` (amends D-11):** no source change unless the (allowed, undetermined) property finds a counterexample; the work is the INV-QD-024 restatement and the property.
- **D-23:** **Recorded consequences (adds to D-05/D-14):** the change is not monotone under `Not` (`not(rules(…))` whose Deny row now refuses newly allows; ADR-QD-020 unchanged), and a SQL `NULL` cell is undetermined on `gte`/`lt` while a missing key is not. Both go in ADR-QD-214 and are pinned by tests.
- **D-24:** **`toPredicate` (replaces D-12's two tiers):** one `Judged { holds, cannot }` pass built from existing `Predicate` tags; a translation-time undetermined leaf is `{ holds: False, cannot: True }`; `Not` reads only `holds`. Option C for every spiked shape (1500 generated policies, PGlite, `node:sqlite` and Prisma over SQLite: 0 mismatches). Option R only for the Prisma NOT NULL column with an absent reference (the typed `NullOnNonNullableColumn` refusal, Open Question 2: the translator's inputs are not widened) and for the tags `compileTree` already refuses.
- **D-25:** **Changesets (amends D-16):** `.changeset/config.json` has a `fixed` group of all nine public packages, so they release together at the highest bump; one changeset per touched package is still written (AX-07), and the notes say so.
- **D-26:** **Generators (D-13 settled):** fast-check, extending `helpers.ts` `policyArbitrary` to draw the answers (resolver replies, history replies, absent references, incomparable values, `null` cells). `Arbitrary.schema(Policy)` covers every tag but is not a fast-check arbitrary and draws no answers.
- **D-27:** **Plan split:** the research's 8 plans in 6 waves (record + RED + mutation base; mechanical commit + field; walk ∥ wire; explain/inspector/Simplify ∥ toPredicate/renderers; spec/docs/changesets/upgrade guide; close), file ownership disjoint within a wave. The first plan after the mechanical commit runs `packages/core` and the BDD suite and lists every changed test; any change the new rule does not explain is a finding (D-09).

### Claude's Discretion
- The exact English of "could not be established" sentences, provided each names the row or leaf, says the answer could not be established, and never claims a cause the port cannot know.
- The exact name of the leaf helper (`denyFor` or similar) and of the closed table (`isUndetermined` or similar), provided each is written once.
- How the matrix test is laid out (one table test or a `describe` per combining), provided every cell runs both sequential and concurrent.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `LEAF_VERDICTS` (`LeafNeeds.ts:376`): every leaf already collapses to one closed outcome (`Verdict` in `Compare.ts:47`, `RelationshipOutcome`, `ActedOutcome`, `SignatureOutcome` at `LeafNeeds.ts:283`). The undetermined table sits beside it.
- `effectiveEffect` (`Policy.ts`, Phase 100) is what `step` already reads for a row's effect.
- `ShortCircuit.ts` `rulesDecisiveEffect`, `effectiveCombining`: the closed-table idiom and the combining decisive effect.
- Leaf denial sentences (`Walk.ts` `DENIAL_TEXT`, `ACTED_DENIAL`, `RELATIONSHIP_DENIAL`, `SIGNATURE_DENIAL`) already say "could not confirm" for the undetermined outcomes.
- `packages/core/test/ClosedUnionReaders.test.ts` (Phase 100): the three-reader test pattern this phase reuses; `helpers.ts` `policyArbitrary` for the agreement properties.
- `SinkCodec.ts` `omitUndefined`: the omitted-when-absent encoding for an optional wire field.

### Established Patterns
- One closed fact written once, read by every interpreter (Phase 100, ADR-QD-213).
- Deciding row selected by index through one shared `step`, used by the sequential loop and the concurrent `Effect.exit` path (ADR-QD-023, ADR-QD-026).
- RED regression on the phase base first, failing text recorded; mutation base before any source edit (Phase 100 plans 01 and 06).
- `toPredicate` asks no port the evaluator would not (INV-QD-017); `Predicate.ts` `run` turns port-answered leaves into `Constant`s and column leaves into `Compare`; `formulaFor` builds the combining formula.

### Integration Points
- `Walk.ts`: `step`, `evaluateRules`, `evaluateAllOf`, `evaluateAnyOf`, the leaf arms, `deny`.
- `Decision.ts`: `Trace`, `TraceSchema`, `makeDecision`, `renderTrace`; `TraceDiff.ts`, `TraceKey.ts`; `packages/core/test/TraceOracle.ts`.
- `SinkWire.ts` `WIRE_VERSION`; `packages/react/src/HydrationEngine.ts` `PAYLOAD_VERSION`; `@qadi/http` `AccessDenied` body.
- `Explanation.ts` (`foldAligned`, rule rendering); devtools `Inspect.ts`, `PolicyTree.tsx`.
- `Simplify.ts`; `Predicate.ts` (`compileTree`, `run`, `formulaFor`, `evaluatePredicate`); `RenderablePredicate.ts`; `packages/predicate-sql/src/index.ts` (`NullGuard`), `packages/predicate-prisma`.
- Spec: ADR-QD-023, ADR-QD-020, `15-rules.md`, `16-predicates.md`, `18-explanation.md`, `31-predicate-compilation.md`, `spec/models/09-acl.md`, invariants listed in D-15, traceability, `spec/overview.md` if an export changes.

</code_context>

<specifics>
## Specific Ideas

- The member example of DENY-02 is the headline RED test and the upgrade guide's before/after.
- The newsroom policy `denyWhen(not(hasRelationship(...)))` (`examples/nextjs-newsroom/src/domain/policies.ts:89`) is a shape to pin: it refuses today through `Not` and must keep refusing.
- Re-read every file at the Phase 101 base (HEAD after Phase 100), not the audit's or research's line numbers.

</specifics>

<deferred>
## Deferred Ideas

- Exact Kleene three-valued composition (evaluating past an undetermined `AllOf` child): deferred, recorded in REQUIREMENTS.
- `not(...)` laundering undeterminedness (ADR-QD-020): pinned with a test, not changed.
- A per-rule strictness option on `denyWhen`: out of scope (owner chose the global rule).
- Composite-matcher inner absence (D-08-b): the mark follows the composite's own verdict; unchanged.

</deferred>
