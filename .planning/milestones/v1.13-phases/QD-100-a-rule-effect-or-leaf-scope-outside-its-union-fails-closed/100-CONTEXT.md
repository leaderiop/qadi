# Phase 100: A rule effect or leaf scope outside its union fails closed - Context

**Gathered:** 2026-11-27
**Status:** Ready for planning
**Mode:** `/gsd-autonomous` smart discuss. Every grey area below was **decided autonomously** on 2026-11-27 under the owner's standing instruction (memory `feedback-autonomous-mode-decides`): take the most complete and clean design, never the simplest, and record the rejected options. Requirements: EFFX-01..04 plus AX-01..08 (`.planning/REQUIREMENTS.md`).

<domain>
## Phase Boundary

Two closed-union fields of a policy fail open when a policy built in code carries a value outside the union. Decode already rejects such values (ADR-QD-006), so only in-process policies reach these readers.

- **Rule `effect`:** `Walk.ts:775` (`step`'s decisive test) and `Walk.ts:831` (the deciding branch) compare against the raw value. Anything other than `"Deny"` acts as Permit, and an odd row is never decisive under `DenyOverrides`.
- **Leaf `scope`** on `HasActed`, `HasNotActed` and `HasSignature`: `ScopedLeaf.ts:37` makes anything other than `"Resource"` subject-wide, while `explain` (`Explanation.ts:395/402/418`) and `isAnyActedLeaf` (`PortAccess.ts:484`) treat anything other than `"Any"` as the resource.

This phase makes both fields fail closed, with one normaliser per fact read by every interpreter:

- an `effect` other than `"Permit"` is a Deny;
- a `scope` other than `"Any"` is Resource.

`evaluate`, `toPredicate` and `explain` then agree on every value, and so do the devtools readers. Out of scope: anything about undetermined conditions (Phase 101), and any edit to `PortAccess.ts` (v1.12 Phases 97/98 rewrite it).

</domain>

<decisions>
## Implementation Decisions

### Area 1: The two normalisers, and where they live
- **D-01:** **Rule effect: membership test and normaliser.**
  - `isRuleEffect(value: unknown): value is RuleEffect` is the membership test, written as `typeof value === "string"` plus an `Object.hasOwn` check against a closed table, so prototype keys are outside the union.
  - `effectiveEffect(effect: RuleEffect): RuleEffect` returns `effect === "Permit" ? "Permit" : "Deny"`. Strict equality against one literal is already safe for prototype keys and non-strings, so no table is needed there.
  - Names mirror `isCombining` / `effectiveCombining` (`ShortCircuit.ts:76-94`), so a reader recognises the pattern.
  - *Rejected:* `effectOf(rule)` (breaks the naming family); `Schema.is(RuleEffect)` on the hot path (`ARCHITECTURE.md`: it runs per row per evaluation, and the rule is a fail-closed comparison, not membership).
- **D-02:** **Location: both effect functions go in `Policy.ts`, beside `RuleEffect` (`Policy.ts:105`).**
  - `effectiveEffect` is exported from `@qadi/core`'s barrel, in the existing named `./Policy.ts` group, because `@qadi/devtools` `Remedies.ts` must read the same fact and cannot reach a package-private module.
  - `isRuleEffect` stays unexported. Only `Explanation.ts` needs it, and nothing outside core does (YAGNI).
  - *Rejected:* `ShortCircuit.ts` (its header keeps it out of the barrel on purpose, like `PortAccess.ts`, and making it part-public for one name blurs that); a devtools copy of the comparison (two statements of one fact is the defect being fixed).
  - Record in the ADR why the effect normaliser is public while `effectiveCombining` stays private: devtools reads effects but never combining.
- **D-03:** **Leaf scope: `isResourceScoped` becomes `leaf.scope !== "Any"`** in `ScopedLeaf.ts`.
  - Add `isHistoryScope(value: unknown): value is HistoryScope` there too (package-private, same membership idiom). `Explanation.ts` needs it to name an odd scope verbatim.
  - `isAnyActedLeaf` (`PortAccess.ts:484`, `=== "Any"`) is **not edited**. A test pins `isAnyActedLeaf(leaf) === !isResourceScoped(leaf)` for every value in the test list, so the two cannot drift until v1.12's rewrite can derive one from the other.
  - Update `ScopedLeaf.ts`'s header (lines 5-20) to say `"Any"` is the one wide value and anything else is about one resource.

### Area 2: Every reader goes through the normaliser (EFFX-03)
- **D-04:** **`Walk.ts`: normalise once per row.**
  - `step` compares `effectiveEffect(rule.effect) === decisiveEffect`, and the deciding branch tests `effectiveEffect(decidingRule.rule.effect) === "Deny"`.
  - Normalising only at the final branch is wrong. Under `DenyOverrides` an odd row would then not be decisive, so an earlier Permit row still wins (`ARCHITECTURE.md`'s "Patterns to avoid").
  - Keep the edit to the two comparisons. Phase 101 rewrites `step` and reads the same function.
- **D-05:** **`Predicate.ts`: one edit in `compileTree`'s `Rules` arm (`:494`):** `rules.push({ effect: effectiveEffect(rule.effect), plan: result })`. Everything downstream then sees only closed values: `formulaFor`'s filters (`:525/528`), its `FirstApplicable` arm (`:539`) and `run`'s `RuleTable` stop test (`:626/630`). No other line in the file compares an effect.
- **D-06:** **`Explanation.ts` keeps the raw value and names it.**
  - `Row.effect` stays as written (`:434`), as `Table.combining` does.
  - The renderer (`:691`) prints an in-union effect lower-cased. An out-of-union one is named verbatim with what it is evaluated as, through the existing `verbatim` helper. Example shape: `[0] deny (the effect "Xor" is outside the closed union and is evaluated as Deny) when …`. The exact wording is settled in the plan; the requirement is the value plus its evaluated meaning.
  - `explain` and `renderExplanation` never throw. This covers `42`, `true`, `{}`, `null`, `undefined` and prototype keys. `.toLowerCase()` runs only after `isRuleEffect` is true.
  - The scope sentences (`:395/402/418`) name an out-of-union scope verbatim and say it is read as `"Resource"`.
  - INV-QD-031 ("a rendering denotes exactly one policy") is why the value is named rather than folded silently. It follows CCR-QD-183.
- **D-07:** **`foldAligned`'s `AlignedNode.effect` (`:281`) becomes the effect the row is evaluated as.** It reads `effectiveEffect(row.effect)`, and the doc comment says so. Every reader of the aligned tree (devtools `Inspect.ts:121`, `PolicyTree.tsx:65-66` with its `.toLowerCase()`) then sees a closed value, never throws, and shows what the walk did. For in-union values nothing changes.
- **D-08:** **devtools `Remedies.ts:391`** filters Permit rows with `effectiveEffect(rule.effect) === "Permit"`, imported from `@qadi/core`.
- **D-09:** **devtools `PortReading.ts:67` stays unchanged.**
  - The requirement and the research named it, but it does not read a policy leaf. It reads a recorded port call's `scope`, which the port span derives from the request (`scope: query.resourceId === undefined ? "Any" : "Resource"`, `SignatureHistory.ts:155`, `DecisionHistory.ts:131`) and decodes through `Schema.Literals(["Any","Resource"])`. That value is closed by construction, so there is nothing to normalise.
  - This is recorded as a refinement of EFFX-03's list, decided autonomously. The scan in success criterion 4 covers leaf-scope and rule-effect readers.

### Area 3: Tests, RED first (EFFX-01, EFFX-04, AX-06)
- **D-10:** **RED cases on the phase base, each run once with its failing text recorded:**
  - (a) Under `DenyOverrides`, `rules([permitWhen(a), { condition: b, effect: X }])` with both conditions holding allows today. It must deny.
  - (b) `toPredicate` of `rules([{ condition: TRUE-ish, effect: X }, permitWhen(TRUE-ish)], { combining: "DenyOverrides" })` is TRUE today. It must be FALSE, agreeing with `evaluate`.
  - (c) `renderExplanation(explain(...))` throws on a non-string effect today (`row.effect.toLowerCase()`). It must name the value.
  - (d) `hasActed("viewed", { scope: X })` with a resource whose history lacks the event, while the subject viewed some *other* resource, allows today (read subject-wide). It must deny (read for this resource).
  - (e) The same for `hasSignature(…, { scope: X })`.
- **D-11:** **One test per value per reader.**
  - Values: `"Xor"`, `"deny"`, `""`, `"toString"`, `"constructor"`, `"__proto__"`, `"hasOwnProperty"`, `42`, `true`, `{}`, `null`, `undefined`.
  - Readers: `evaluate`, `toPredicate`, `explain`/`renderExplanation`, and the devtools readers (`Remedies`, `inspect`) for effect.
  - Scope runs over all three scoped leaves (`HasActed`, `HasNotActed`, `HasSignature`).
  - Build values without `as`, via `JSON.parse(JSON.stringify(raw))` (`undefined` via a parsed object lacking the key), as `Explanation.test.ts:657-675` and `Rules.test.ts:133` already do.
- **D-12:** **Agreement properties.**
  - Extend the existing evaluate/toPredicate agreement property in `Predicate.test.ts` so its generator can draw an out-of-union effect, and the scoped-leaf generators an out-of-union scope. Otherwise the property never exercises the fix: INV-QD-018 was broken three times by generators that did not draw the failing shape.
  - Add a table-driven test that `isAnyActedLeaf` equals `!isResourceScoped` for every value.
- **D-13:** **Decode still refuses every out-of-union value (R-F4-8).** The existing decode tests stay green and unchanged.

### Area 4: Spec chain, ids, release notes
- **D-14:** **ADR-QD-213:** "A closed-union policy field read in process fails closed." It states the family rule, which every reader follows: a value outside its union is read as the member that permits least.
  - Members: `combining` → `DenyOverrides` (CCR-QD-174), `fieldStrategy` → no fields (ADR-QD-092), `effect` → Deny (this phase), `scope` → Resource (this phase).
  - It records why `effectiveEffect` is public and the rest private, and that `PortAccess.ts` is pinned by a test rather than edited.
  - *Rejected:* only amending ADR-QD-092, which is about field strategies and would hide the general rule.
- **D-15:** **Behaviour and invariant edits:**
  - `15-rules.md` BEH-QD-111 gains the effect requirement ("an `effect` outside the union MUST decide as `Deny`, in `evaluate`, `toPredicate` and `explain` alike"), in the same form BEH-QD-112 uses for `combining`.
  - `12-history.md` gains the scope requirement on the scoped leaves' behaviour.
  - `18-explanation.md` and the explanation-totality invariant (`invariants.md` near line 750) extend "a `fieldStrategy` or `combining` outside its closed union … named verbatim" to `effect` and `scope`.
  - INV-QD-445 states the family rule as an invariant, with the agreement property and the per-value tests as enforcement.
  - Traceability rows, each document's Change History and revision, `spec/overview.md`'s row for `effectiveEffect` (gate 13: `check-api-surface.mjs`), and `packages/core/test/surface.test.ts`'s value list.
- **D-16:** **Ids:** use the reserved ADR-QD-213, CCR-QD-492, INV-QD-445 and BEH-QD-836. BEH-QD-836 may be named unused in the CCR row if the requirements amend existing BEH entries rather than add one. Do not run `scripts/next-id.mjs` in this phase.
- **D-17:** **Changesets:** a patch for `@qadi/core` (new export plus fail-closed reading; out-of-union values are unreachable through decode, so not Breaking) and a patch for `@qadi/devtools` (`Remedies` and aligned-tree reading).
- **D-18:** **Mutation:** re-take mutation on touched core files (`Policy.ts`, `ScopedLeaf.ts`, `Walk.ts`, `Predicate.ts`, `Explanation.ts`) and on `Remedies.ts` for devtools, at the phase base and at close with the same invocation. Exact-boundary rows kill the mutants. Gate 14 (`check-package-install.mjs`) must still pass with the new export.

### Claude's Discretion
- The exact English of the out-of-union effect and scope sentences, provided each names the value verbatim and what it is evaluated or read as, and never throws.
- How the per-value tests are grouped (one `describe` per reader, or one table driving all three readers), provided every value meets every reader.
- Plan split. Suggested: plan 1 is the RED tests plus normalisers plus core readers; plan 2 is the devtools readers plus the aligned-tree change; plan 3 is spec, ADR, changesets and mutation. Or two plans if the planner prefers.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ShortCircuit.ts:76-94` `isCombining` / `effectiveCombining` is the exact idiom to mirror: an `Object.hasOwn` membership table plus a fail-closed fallback, with the header explaining prototype keys (CCR-QD-174).
- `Explanation.ts:472` `verbatim(value)` names any value safely (quoted string, "an object", `String(x)`). `combiningText` (`:500-507`) is the sentence pattern for "outside the closed union and is evaluated as …".
- `FieldLattice.ts` `isFieldStrategy` and its fail-closed row are the other precedent of the family.
- Test patterns:
  - `Explanation.test.ts:652-730`: the RAW and NON_STRING lists, built via `JSON.parse`.
  - `Rules.test.ts:120-140`: out-of-union combining in `evaluate`.
  - `ShortCircuit.test.ts:22`: `BOGUS_VALUES`.
  - `Predicate.test.ts:850-870`: out-of-union values through `toPredicate`.

### Established Patterns
- **One fact, many readers:** a closed table or predicate read by `evaluate`, `toPredicate` and `explain`, so a disagreement is a compile error or a failing agreement property (ADR-QD-024, ADR-QD-077).
- **Decode is the first line:** `RuleEffect` and `HistoryScope` are `Schema.Literals` (`Policy.ts:79,105`), and decode rejects anything else (ADR-QD-006). Readers fail closed for in-process policies only.
- **No `as`, no `switch`, no new `fnUntraced`:** `SWITCH_BUDGET` and `UNTRACED_BUDGET` stay exact. `evaluateRules` stays `fnUntraced` and is not converted.

### Integration Points
- **`packages/core/src/Walk.ts`:** `step` (`:767-780`) and the deciding branch (`:831`).
- **`packages/core/src/Predicate.ts`:** the `compileTree` `Rules` arm (`:486-500`).
- **`packages/core/src/Explanation.ts`:**
  - `Row` (`:108-111`);
  - the `Rules` explain arm (`:431-436`);
  - the scope sentences (`:392-420`);
  - the `Table` render arm (`:686-695`);
  - `foldAligned` (`:270-284`) and the `AlignedNode` doc (`:225-239`).
- **`packages/core/src/ScopedLeaf.ts`:** `isResourceScoped` (`:37`) and its header.
- **`packages/core/src/Policy.ts`:** `RuleEffect` (`:105-106`) gains its two functions. `packages/core/src/index.ts` gains `effectiveEffect` in the `./Policy.ts` group, keeping names in order.
- **`packages/devtools/src/model/Remedies.ts:391`; `packages/devtools/src/react/PolicyTree.tsx:65-66`:** no code change needed once `AlignedNode.effect` is closed. Add a test that a non-string effect renders "deny when".
- **Read-only, must not be edited:** `packages/core/src/PortAccess.ts` (v1.12).

</code_context>

<specifics>
## Specific Ideas

- **Owner's milestone decisions (v1.13-CONTEXT.md, F4):** `effect !== "Permit"` denies; `scope !== "Any"` is Resource (narrower); `evaluate`, `toPredicate` and `explain` read the same predicate; one test per value.
- **Effect-native first (AX-03):**
  - `Schema.is` (`effect/Schema`, `Schema.ts:1461`) was checked. It is not used on the walk because it runs per row per evaluation, and the decided rule is a fail-closed comparison, not membership.
  - Membership uses the house's `Object.hasOwn` table idiom, which the existing `isCombining` / `isFieldStrategy` already use.
  - No Effect module does fail-closed literal normalisation. Record this in the plan with `file:line`.
- **v1.12 conflict surface:** low. `Walk.ts:831` is near v1.12 Phase 98's edits. Keep the `Walk.ts` diff to the two comparisons so a rebase resolves in one place.

</specifics>

<deferred>
## Deferred Ideas

- Making `effectiveCombining` / `isCombining` public too, for symmetry. Nobody outside core reads combining today.
- Deriving `isAnyActedLeaf` from `isResourceScoped` inside `PortAccess.ts`. That needs an edit to a file v1.12 is rewriting; the agreement test holds the line until then.

</deferred>
