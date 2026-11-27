# Phase 100: A rule effect or leaf scope outside its union fails closed - Pattern Map

**Mapped:** 2026-11-27
**Files analyzed:** 14 (code, test, spec)
**Analogs found:** 14 / 14 (all paths below are git-tracked source under packages/ and spec/)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/core/src/Policy.ts` (add `isRuleEffect`, `effectiveEffect` beside `RuleEffect` :105) | utility | transform | `packages/core/src/ShortCircuit.ts` :62-94 | exact |
| `packages/core/src/ScopedLeaf.ts` (`isResourceScoped`, add `isHistoryScope`, header) | utility | transform | `ShortCircuit.ts` `isCombining`; `FieldLattice.ts` :375 | exact |
| `packages/core/src/Walk.ts` (:775, :831) | service | request-response | itself (two comparisons) | exact |
| `packages/core/src/Predicate.ts` (:494) | service | transform | `Predicate.ts` :497-500 (`effectiveCombining` at the same arm) | exact |
| `packages/core/src/Explanation.ts` (:281 foldAligned, :395/402/418, :691) | service | transform | `verbatim` :472, `combiningText` :500 | exact |
| `packages/core/src/index.ts` (`./Policy.ts` value group :~374) | config | n/a | existing group, alphabetical | exact |
| `packages/devtools/src/model/Remedies.ts` (:391) | service | transform | same line; import named from `@qadi/core` | exact |
| tests: `Rules.test.ts`, `Predicate.test.ts`, `Explanation.test.ts`, `ScopedLeaf` agreement, `DecisionHistory.test.ts`, `RemedyTotality.test.ts`, `surface.test.ts` | test | request-response | see below | exact |
| spec: ADR-QD-213, `15-rules.md`, `12-history.md`, `18-explanation.md`, `invariants.md`, `traceability.md`, `README.md` CCR-QD-492, `overview.md`, `.changeset/*.md` | docs | n/a | see below | role-match |

## Pattern Assignments

### `Policy.ts` normalisers (mirror `ShortCircuit.ts`)

Analog `packages/core/src/ShortCircuit.ts` lines 62-94 (header comment on prototype keys is lines 40-56 region; keep the same doc shape):
```ts
const DECISIVE_EFFECT_BY_COMBINING: Record<Combining, RuleEffect | undefined> = { ... };
export const isCombining = (value: unknown): value is Combining =>
  typeof value === "string" && Object.hasOwn(DECISIVE_EFFECT_BY_COMBINING, value);
export const effectiveCombining = (combining: Combining): Combining =>
  isCombining(combining) ? combining : "DenyOverrides";
```
Second precedent `FieldLattice.ts` 375-383:
```ts
export const isFieldStrategy = (value: unknown): value is FieldStrategy =>
  typeof value === "string" && Object.hasOwn(LAWS, value);
export const fieldStrategyLaws = (strategy: FieldStrategy): StrategyLaws =>
  isFieldStrategy(strategy) ? LAWS[strategy] : FAIL_CLOSED;
```
Apply: `isRuleEffect` needs a closed table (`Object.hasOwn`); `effectiveEffect = (e) => e === "Permit" ? "Permit" : "Deny"` needs no table. `RuleEffect` is at `Policy.ts:105-106`. Doc comments: one-line summary first, rationale after (AGENTS.md). Barrel: add `effectiveEffect` alphabetically in the value group ending at `index.ts:374` (`} from "./Policy.ts";`); `isRuleEffect` stays unexported.

### `ScopedLeaf.ts`
Current (:37): `export const isResourceScoped = (leaf: ScopedLeaf): boolean => leaf.scope === "Resource";` -> `leaf.scope !== "Any"`. Add package-private `isHistoryScope` with the same `Object.hasOwn` idiom. Note the `requireResourceId` overload at :48-58 takes `{ scope: "Resource" }`; it still works. Rewrite header lines 5-20 ("Any" is the one wide value). `isAnyActedLeaf` in `PortAccess.ts:484` is NOT edited; pin with a table test.

### `Walk.ts` (keep diff to two comparisons)
:775 `if (rule.effect === decisiveEffect)` -> `if (effectiveEffect(rule.effect) === decisiveEffect)`
:831 `if (decidingRule.rule.effect === "Deny")` -> `if (effectiveEffect(decidingRule.rule.effect) === "Deny")`
Import from `./Policy.ts` (named, `.ts` extension). `evaluateRules` stays `Effect.fnUntraced`.

### `Predicate.ts` :494
`rules.push({ effect: rule.effect, plan: result });` -> `effect: effectiveEffect(rule.effect)`. Same arm already does `combining: effectiveCombining(p.combining)` (:500) with its CCR-QD-174 comment; add a sibling comment.

### `Explanation.ts`
Sentence pattern, `combiningText` :500-507:
```ts
if (isCombining(self)) return knownCombiningText(self);
const walkedUnder = effectiveCombining(self);
return `the combining algorithm ${verbatim(self)} is outside the closed union and is ` +
  `evaluated under ${walkedUnder}, so ${knownCombiningText(walkedUnder)}`;
```
`verbatim` :472 (string -> `JSON.stringify`, object -> "an object", else `String`). Render arm :686-695 currently `row.effect.toLowerCase()` (throws on non-string): guard with `isRuleEffect(row.effect)` before lowercasing; else name `verbatim(row.effect)` plus "evaluated as Deny". Scope sentences :395/402/418: same via `isHistoryScope`, "read as \"Resource\"". `foldAligned` :281: `effect: node.explanation._tag === "Table" ? <row effect> : undefined` -> wrap row effect with `effectiveEffect` (guard undefined row: `rows[i]?.effect`); update `AlignedNode.effect` doc (:225-239) to "the effect the row is evaluated as". Import `isRuleEffect` from `./Policy.ts` (it must be exported from Policy.ts, just not from the barrel).

### `Remedies.ts` :391
`rows.filter(({ rule }) => rule.effect === "Permit")` -> `effectiveEffect(rule.effect) === "Permit"`; `import { effectiveEffect } from "@qadi/core";` (named import, no namespace).

## Tests (analogs)

- `Explanation.test.ts` 652-690: `RAW = ["Xor","toString","constructor","__proto__","hasOwnProperty",""]`, `combiningOf = (raw) => JSON.parse(JSON.stringify(raw))`, `NON_STRING = [["42","42"],["true","true"],["{}","an object"]]`. Extend with `effect`/`scope`, plus `"deny"`; `null`/`undefined` via parsed object lacking the key (comment at :674: null reads as absent in smart constructors, so hand-build the rule object via JSON.parse).
- `Rules.test.ts` 120-140: `it.effect` loop over bogus values, compare `isAllowed(d)` and `d.trace.reason` against the reference policy. Copy for RED (a) (Permit row + bogus-effect row, `DenyOverrides`; reference uses `denyWhen`).
- `ShortCircuit.test.ts:22` `BOGUS_VALUES` list.
- `Predicate.test.ts` 848-870 (out-of-union via `toPredicate`) and the property at :1009 "the two interpreters agree, row by row" (`FastCheck.sample(tree, {numRuns:120, seed:1024})`; rules generator ends ~:1000-1005 with `FastCheck.constantFrom("FirstApplicable" as const, ...)`). Extend the generator to draw an out-of-union effect (and scoped-leaf generators an out-of-union scope), else the property never exercises the fix. Constructing via JSON.parse, not `as const` casts of bogus values.
- Scoped-leaf history: `DecisionHistory.test.ts` :124-125, :163 (`leafOf("HasActed", hasActed("approved", { scope: "Resource" }))`, :184 untyped `JSON.parse('{"_tag":"HasActed",...,"scope":"Any"}')`), fixtures in `LeafFixtures.ts`/`helpers.ts`; signature analog is the `HasSignature` equivalent in `LeafVerdict.test.ts`/`Evaluate.test.ts` (grep `hasSignature`). RED (d)/(e): resource lacking the event while the subject viewed another resource.
- Devtools: `packages/devtools/test/model/RemedyTotality.test.ts`, `packages/devtools/test/remedyAgreement.ts`; inspect/PolicyTree render test: a non-string effect renders "deny when" (`PolicyTree.tsx:65-66`).
- `surface.test.ts`: add `"effectiveEffect"` to the `@qadi/core` value list (no existing `isFieldStrategy` line to copy; follow the list order).
- Table test: `isAnyActedLeaf(leaf) === !isResourceScoped(leaf)` over all values.

## Spec analogs

- BEH-QD-112 (`spec/behaviors/15-rules.md:59`, requirement at :68: "A `combining` value outside the union MUST decide as ..."): copy shape into BEH-QD-111 for `effect`. Bump Change History row (line 13 shape `1.1 (date): BEH-QD-112 — ... (ADR-QD-092, CCR-QD-174)`).
- ADR shape: `spec/decisions/092-field-strategy-meaning-lives-beside-the-lattice.md` (Document Control table, Revision, Status "Accepted — amends ...", amendment row). New file: `spec/decisions/213-<kebab-title>.md`, latest existing is 204 so check for 205-212 before choosing the filename (ids reserved, do not run next-id.mjs).
- Invariants: `spec/invariants.md` ~758 ("`fieldStrategy` or `combining` outside its closed union is tested for ...") and ~788, ~1266: extend to `effect` and `scope`; add INV-QD-445 (latest traceability is around INV-QD-428).
- CCR row: `spec/README.md` ~417 (`| CCR-QD-480 | date | \`spec/README.md\` Rev ... |` lists every document revised); also bump README Change History (line 13).
- `spec/traceability.md`: row shape per INV-QD-428 entry; Change History line 13.
- `spec/overview.md`: add `effectiveEffect` row (Policy.ts exports table); gate 13.
- Changesets: `.changeset/audit-named-barrel.md` shape: frontmatter `"@qadi/core": patch` then one prose paragraph. Two files (core, devtools).

## Shared Patterns

- Fail closed = member that permits least; normalise once per row at the reader, keep the raw value for `explain` and name it with `verbatim`.
- No `as`, no `switch`, no new `Effect.fnUntraced`; `Object.hasOwn` for membership (prototype keys).
- Never edit `PortAccess.ts`.

## No Analog Found

None. Note: `PortReading.ts:67` in devtools stays unchanged (closed by construction).

## Metadata

**Scope searched:** packages/core/src, packages/core/test, packages/devtools, spec/, .changeset
**Caveat:** line numbers for spec files and `surface.test.ts` were located by grep, not read in full; the planner should open them before editing.
