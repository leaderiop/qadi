# Phase 111: A leaf's judgement, stated once for both interpreters - Pattern Map

**Mapped:** 2026-12-02
**Files analyzed:** ~20 (4 src modified, 0 new src, golden + 3 test edits + 1 delete, 1 tst, 4 phase scripts, ~12 records, changeset)
**Analogs found:** all. Line numbers at HEAD `d6bc6c0d` (re-verify at the phase base). Analog paths are git-tracked (`ab.sh`, `GuardedStoreCall.ts`, `SharedComputation.ts`, spec/decisions/223 checked).

## File Classification

| File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/core/src/LeafNeeds.ts` (mod) | closed rows + tables | transform | itself 272-398; `Compare.ts` 68 `VERDICT_UNDETERMINED` | exact |
| `packages/core/src/Compare.ts` (mod, annotation + `OpenVerdict`) | table | transform | itself 68 | exact |
| `packages/core/src/Walk.ts` (mod) | translator table + arms | request-response | `Walk.ts` 65-116, 196-304; `SharedComputation.ts` 120-134 | exact |
| `packages/core/src/Predicate.ts` (mod) | translator table + plan | transform | itself 135-152, 376-386, 468-481, 708-723 | exact |
| `packages/core/test/LeafJudgement.characterisation.test.ts` (new, base first) | characterisation golden | table | `packages/audit/test/StoreCallOutcomes.characterisation.test.ts`; `LeafVerdict.test.ts` (fixtures); `packages/core/test/PortFacts.characterisation.test.ts` | role-match |
| `packages/core/test/LeafNeeds.test.ts` (mod) | test | table | itself 297-429 | exact |
| `packages/core/test/LeafNeeds.tst.ts` (mod) | tstyche | n/a | itself 108-135 | exact |
| `packages/core/test/UndeterminedDeny.test.ts` (adapter only: `answerOf` ~644, `readingOf` ~681) | test | n/a | itself | exact |
| `packages/core/test/LeafVerdict.test.ts` (delete, OA-1 approved) | test | n/a | n/a | n/a |
| Walk/Predicate translation cases (D-19) | test | table | `LeafNeeds.test.ts` | role-match |
| `111-mutation.mjs`, `111-characterisation-audit.mjs` (phase scripts) | script | batch | `.planning/phases/QD-110-.../110-mutation.mjs`, `110-characterisation-audit.mjs` | exact |
| bench `ab.sh` + `analysis.tsv` | script | batch | `.planning/milestones/v1.6-phases/QD-59-admission-produces-the-one-walk-environment/bench/ab.sh`; target `packages/core/bench/Evaluate.bench.ts` | exact |
| `spec/decisions/224-*.md`, `index.yaml`, amendments 163/167/210/214/215 | record | n/a | `spec/decisions/223-one-guarded-store-call-for-the-audit-sink.md` | exact |
| CCR-QD-504 row, BEH-QD-858..862, INV-QD-455..456, traceability, restated 606-610/353/354/446 | record | n/a | Phase 110's CCR-QD-503 row (`spec/README.md`), BEH-QD-853..857 (`spec/behaviors/33-audit-pipeline.md`), INV-QD-453..454, `spec/invariants.md` | exact |
| `.changeset/core-leaf-judgement-stated-once.md` | changeset | n/a | `.changeset/audit-one-guarded-store-call.md` (use `"@qadi/core": patch`) | exact |

## Pattern Assignments

### `LeafNeeds.ts`: the judgement type, `LEAF_JUDGEMENTS`, `judgementOf`, wrapped rows

**Today** (`LeafNeeds.ts` 272-286, 296): `LeafOutcome` union and `isHeld` stay byte for byte.
```typescript
export type LeafOutcome = Verdict | BinaryOutcome | RelationshipOutcome | ActedOutcome | SignatureOutcome;
export const isHeld = (outcome: LeafOutcome): outcome is "Held" => outcome === "Held";
const binary = (held: boolean): BinaryOutcome => (held ? "Held" : "NotHeld");
```

**Rows to re-type** (308-333): change each `=> BinaryOutcome` etc. to `=> LeafJudgement<BinaryOutcome>`; same keys, same args.
```typescript
export interface LeafVerdictRows {
  readonly HasRelationship: (related: RelatedResult) => RelationshipOutcome;
  readonly HasActed: (answer: ActedResult) => ActedOutcome;
  ...
}
export type LeafVerdictOf<Tag extends string> = Tag extends keyof LeafVerdictRows ? LeafVerdictRows[Tag] : never;
export type LeafVerdicts = { readonly [K in LeafTag]: LeafVerdictOf<K> };
```

**Table to wrap** (359-370): rows become `(…) => judgementOf(<today's expression>)`. `ACTED_ROWS` and `signatureOutcomeOf` are wrapped, not edited (D-08).
```typescript
export const LEAF_VERDICTS: LeafVerdicts = {
  HasPermission: (leaf, subject) => binary(holdsPermission(subject, leaf)),
  HasRelationship: (related) => (related === "Related" ? "Held" : related),
  HasActed: ACTED_ROWS.HasActed,
  HasSignature: signatureOutcomeOf,
  ...
};
```

**Table to replace** (390-398). `LEAF_UNDETERMINED: Record<LeafOutcome, boolean>` becomes `LEAF_JUDGEMENTS` with a mapped-type annotation. Copy the closed-record shape and spread:
```typescript
export const LEAF_UNDETERMINED: Record<LeafOutcome, boolean> = {
  ...VERDICT_UNDETERMINED, Unrelated: false, Unknown: true, Performed: false,
  NotPerformed: false, NoneOnFile: false, NoneMatching: false,
};
```
Target form: `{ readonly [O in LeafOutcome]: LeafJudgement<O> }`, with prebuilt constants (no allocation per leaf, ADR-QD-167). Keep the doc comment's "owner rule" sentence (`ValueAbsent`/`NoneOnFile` are answers, so `Refused`).

**Conditional-type analog** for `LeafJudgement<O>`: `LeafVerdictOf` above (distributive conditional on a tag). `OpenVerdict = "ReferenceAbsent" | "Incomparable"` goes in `Compare.ts`; `VERDICT_UNDETERMINED` (line 68) is annotated `Record<Verdict, boolean>` today and becomes `{ readonly [V in Verdict]: V extends OpenVerdict ? true : false }`.

**Generic closed tagged union analog**, if `Data.TaggedEnum` is chosen (D-07 discretion; plain readonly object types are the better fit for constants):
`packages/audit/src/GuardedStoreCall.ts` 24-40
```typescript
export type StoreCallResult<A, E> = Data.TaggedEnum<{
  Shed: {};
  Failed: { readonly cause: Cause.Cause<E> };
  Ok: { readonly value: A };
}>;
interface StoreCallResultDefinition extends Data.TaggedEnum.WithGenerics<2> {
  readonly taggedEnum: StoreCallResult<this["A"], this["B"]>;
}
export const StoreCallResult = Data.taggedEnum<StoreCallResultDefinition>();
```
Caution: `Data.taggedEnum` constructors allocate; D-09 wants load-time constants, so prefer plain object types.

### `Walk.ts`: restricted `deny` family, `LEAF_TRACE`, `leafTrace`, arms

**Today** (65-116): `allow`, `deny`, `denyMarked`, `denyOver` take `policyTag: Policy["_tag"]`, and `denyFor` (115-116) is the arm's choice that D-12 deletes:
```typescript
const denyFor = (policyTag: Policy["_tag"], outcome: LeafOutcome, reason: string): Trace =>
  LEAF_UNDETERMINED[outcome] ? denyMarked(policyTag, reason) : deny(policyTag, reason);
```
Change `deny`/`denyMarked`/`denyOver`'s `policyTag` to `Exclude<Policy["_tag"], LeafPolicy["_tag"]>`; only `leafTrace` builds a leaf trace.

**Table indexed by a tag the code wrote**: `SharedComputation.ts` 120-134, the §5a third form:
```typescript
const afterReset: { readonly [S in Standing]: Exclude<Standing, "Live"> } = { ... };
const afterLastLeave: { readonly [S in Standing]: Exclude<Standing, "Live"> } = { ... };
// used: entry.standing = afterLastLeave[entry.standing];   (296)
```
`LEAF_TRACE` is `{ readonly Held: …; readonly Refused: …; readonly Undetermined: … }`, read `LEAF_TRACE[judgement._tag]`. No `Object.hasOwn`, no `switch`, no `Match.value`.

**Arm shape to replace** (`evaluateActed` 201-213, `evaluateHasRelationship` 258-270, `evaluateHasSignature` 294-304): plain functions around `Effect.map(readLeaf(...), …)`.
```typescript
Effect.map(readLeaf("evaluate", subject, policy, resource), (related) => {
  const outcome = LEAF_VERDICTS.HasRelationship(related);
  return isHeld(outcome)
    ? allow("HasRelationship", policy.fields)
    : denyFor("HasRelationship", outcome, RELATIONSHIP_DENIAL[outcome](subject, policy, resourceId));
});
```
New: `leafTrace("HasRelationship", policy.fields, LEAF_VERDICTS.HasRelationship(related), (o) => RELATIONSHIP_DENIAL[o](…))`. Keep `ACTED_DENIAL` (182), `RELATIONSHIP_DENIAL` (227), `SIGNATURE_DENIAL` (247) and `DENIAL_TEXT` (153) byte for byte; `sentence` is typed over `Exclude<O, "Held">`.

**The four `deny`-calling arms** to route through `leafTrace`: `evaluateHasCustom` (276-284, `deny("HasCustom", \`custom predicate '${policy.name}' returned false\`)`), and in `evaluateNode` (332-): `HasPermission` 345-349, `HasRole` 352-356, `HasAction` ~398-402, all of the form
```typescript
isHeld(LEAF_VERDICTS.HasPermission(policy, subject))
  ? allow("HasPermission", policy.fields)
  : deny("HasPermission", `subject lacks permission '${permissionKey(policy.permission)}'`)
```
`HasAttribute` (362-) and `HasResourceAttribute` (~379-) keep `absenceOf` then `errorOf` first (D-10), then `readLeaf`/`ownValue`, then `leafTrace`. `evaluateNode` stays the budgeted switch with case order unchanged; `evaluateAllOf/AnyOf/Rules` untouched. Imports at line 24 change from `LEAF_UNDETERMINED, LEAF_VERDICTS, absenceOf, errorOf, isHeld` to drop `LEAF_UNDETERMINED`.

### `Predicate.ts`: `LEAF_JUDGED`, `judged`, constant plan, `run`

**Today**:
- `Judged` 137-140, `established` 142, `UNDETERMINED` 145: `{ holds: FALSE, cannot: TRUE }`.
- `answered` 151-152 is replaced by the table.
```typescript
const answered = (outcome: LeafOutcome): Judged =>
  LEAF_UNDETERMINED[outcome] ? UNDETERMINED : established(constant(isHeld(outcome)));
```
- `Plan` 382: `{ _tag: "Constant"; value: boolean }`. It carries a judgement or a `Judged` instead (D-14).
- Planning arms 471, 473, 475-480 fold `isHeld(LEAF_VERDICTS.HasRole(p, subject))` to boolean. They must judge through the row.
- `run` 714-723:
```typescript
Constant: (p) => Effect.succeed(established(constant(p.value))),
AskAttribute: (p) => Effect.map(readLeaf("toPredicate", subject, p.leaf, undefined),
  (value) => answered(LEAF_VERDICTS.HasAttribute(p.leaf, value, context))),
AskActed: (p) => ... answered(LEAF_VERDICTS[p.leaf._tag](answer)),
NeedAction: (p) => Effect.fail(errorOf(p.absence)),   // unchanged (D-10)
```
`Undetermined` entry's declared return type is `{ readonly holds: False; readonly cannot: True }` (the `Predicate` variants) so `established(FALSE)` there is TS2322. `columnJudged`/`columnPredicate` (326-345) are untouched (D-15). Import line 35 loses `LEAF_UNDETERMINED`.

### `LeafJudgement.characterisation.test.ts` (new, written on base, green before and after)

**Analog:** `packages/audit/test/StoreCallOutcomes.characterisation.test.ts` 1-50: header states "never edited, only the adapter may change", literal table rows, drives only the public face, `isolatedMetrics` per row. Copy the header and the literal-row approach:
```typescript
/** ... It drives `AuditDecisionSinkLive` only ... so it runs unchanged whichever module guards the calls.
 * Every row is a literal table ... and the tables are never edited: only the adapter below may change. */
import { assert, describe, it } from "@effect/vitest";
```
For this phase, import only `evaluate`, `toPredicate`, `evaluatePredicate`, `P.not` (D-17). Reuse `LeafVerdict.test.ts`'s fixtures (u1, approve, owner, doc-1, `c`, approved/director, editor, `doc:read`, `write`) and its `scriptedPort(..., () => PortReply.fail(...))` use (no hand-built layer, `PORT_DOUBLE_BUDGET`). Read `LeafVerdict.test.ts` in full before writing: its 15 tests' cells must each be one golden row with the same literal. Record the one-for-one mapping in `111-RED-EVIDENCE.md` before deleting the file (OA-1). Closest core precedent for a base-first characterisation file: `packages/core/test/PortFacts.characterisation.test.ts`. Phase 92's join golden: not located by name; the planner should `git ls-files | /usr/bin/grep -i characterisation` for it if a second model is wanted.

### `LeafNeeds.test.ts` / `LeafNeeds.tst.ts`

- `LeafNeeds.test.ts` 297-401 (`LEAF_VERDICTS` describe) re-expressed as judgement cells (OA-2); 403-429 (`LEAF_UNDETERMINED (ADR-QD-214)`) becomes the `LEAF_JUDGEMENTS` describe; "has one row per leaf tag…" and "isHeld is true for Held only, and agrees with holds over the five verdicts" stay byte for byte (BEH-QD-825 cites the title). Extend "the barrel" test to name the new names absent. Leave 255-295 untouched.
- `LeafNeeds.tst.ts` 108-135 (read above): positive tstyche pins using `expect<T>().type.toBe<…>()` and `not.toBeAssignableFrom`. The two pins at 112-118 and 120-124 change form per OA-2. Add the four positive pins of D-16, e.g.
```typescript
expect<LeafVerdictOf<"HasActed">>().type.toBe<(answer: ActedResult) => LeafJudgement<ActedOutcome>>();
expect<Extract<LeafJudgement<BinaryOutcome>, { _tag: "Undetermined" }>>().type.toBe<never>();
```
No new negative `toBeCallableWith` pin (the AGENTS.md `NOT_CALLABLE_PIN_BUDGET` stays). If one becomes unavoidable, the model is `packages/devtools/test/model/Diagnostics.tst.ts` `Params<F>` plus a positive twin, and the budget row and AGENTS.md table row change in one commit.
- Compile-failure scratch variants (a)-(c) are not committed: run `pnpm typecheck < /dev/null`, record the diagnostic in `111-RED-EVIDENCE.md` (same format as `.planning/phases/QD-110-.../110-RED-EVIDENCE.md`).

### Phase scripts (copy and rename)

- `110-mutation.mjs`: copy as `111-mutation.mjs`. Edit the constants block (lines 25-37): `GROUPS` with the core report path and the five files `Walk.ts`, `Predicate.ts`, `LeafNeeds.ts`, `PortAccess.ts`, `Compare.ts`; `BASE_ABSENT = []`, `RENAMED = {}` (no file is created or moved), `FRESH_REQUIRED` as appropriate, `FLOOR`. Header usage: `pnpm exec stryker run stryker.config.mjs --mutate <the five files> < /dev/null`, then `record base|close`, `compare`, `fresh`, `coverage base|close`, `coverage compare`. `fresh` rejects open mutants on added lines, with `111-mutation-equivalent.json` entries argued. Add the `ignoreStatic` "prove, then credit" evidence run per D-22 (ADR-QD-167 is the precedent). Core coverage floor 95%.
- `110-characterisation-audit.mjs`: copy as `111-characterisation-audit.mjs`. Its shape: read `phase_base` from the mutation-base JSON, list per-file rules (`unchanged` / `ok <rule>` / `FAIL`), allow only the approved edits. For 111 the allowed edits: `LeafNeeds.test.ts` and `LeafNeeds.tst.ts` (OA-2 cells), `UndeterminedDeny.test.ts` (adapter only: `answerOf`/`readingOf`), deletion of `LeafVerdict.test.ts` (OA-1, with the mapping), and the new golden's expected table never edited after its first commit. `LeafMatrix.test.ts`, `LeafRowAgreement.test.ts` (a header comment line may change), `FixtureJudgementLeaf.test.ts` unchanged.

### Bench (re-measure clause, D-23)

Copy `.planning/milestones/v1.6-phases/QD-59-admission-produces-the-one-walk-environment/bench/ab.sh` into the phase dir. Target `packages/core/bench/Evaluate.bench.ts`: base, candidate, base, three runs each, patch applied and reversed around each candidate run. Decision on median of per-run minima; slower only if delta exceeds `max(10%, base spread)`. `analysis.tsv` last line states the verdict. A failing gate is reported, not argued. The main hazards are the module-load constants (no allocation) and the tag-indexed read (one extra indexed read per leaf).

### Records

- ADR-QD-224: copy structure of `spec/decisions/223-one-guarded-store-call-for-the-audit-sink.md`; add to `spec/decisions/index.yaml`. Cites 163 decisions 2 and 5, 167, 073 as standing; quotes OA-1 and OA-2 answers with their date (2026-12-02); holds mutation and bench tables. Dated amendment notes to 167, 214, 215, 210, 163 (D-26); do not amend 073 or 077.
- CCR-QD-504 row in `spec/README.md` (beside CCR-QD-503); name the unused reservations ("Unused: …"). Use `scripts/spec-revise.mjs --date 2026-12-02`; never `scripts/next-id.mjs`.
- BEH-QD-858..862 and INV-QD-455..456 in `spec/behaviors/05-evaluator.md` / `16-predicates.md` and `spec/invariants.md`. Restate in place with dated notes: BEH-QD-606..610, INV-QD-353/354/446. Traceability: rows 382, 383, 737 plus new rows. Check BEH-QD-837/839 for `denyFor`/`LEAF_UNDETERMINED` wording (`/usr/bin/grep -rn "denyFor\|LEAF_UNDETERMINED" spec packages scripts features`).
- Changeset: `"@qadi/core": patch`; no upgrade-guide entry.

## Shared Patterns

### Closed table keyed by a tag the code wrote (AGENTS.md §5a, third form)
**Source:** `packages/core/src/SharedComputation.ts` 120-134 and 296.
**Apply to:** `LEAF_JUDGEMENTS`, `LEAF_TRACE`, `LEAF_JUDGED`. Annotate with a mapped type so a missing key is TS2741, an extra one TS2353, a wrong-tagged one TS2322. No `switch`, no `Match.value`, no `as`.

### Errors never become judgements (INV-QD-006)
**Source:** `Walk.ts` arms (read's error channel passes through); `errorOf` (`LeafNeeds.ts` 243-253). The judgement step does not take `supplied` and `absenceOf` stays first in the three absence arms in both interpreters.

### Package-private names
**Source:** `LeafNeeds.ts` exposes only `isHeld` and `LeafOutcome` (`index.ts` 273-274). New names stay out of `index.ts`, `spec/overview.md`, `test/surface.test.ts`; verify `git diff <base> -- packages/core/src/index.ts spec/overview.md packages/core/test/surface.test.ts` is empty.

### House rules to carry into every plan
Namespace imports, `.ts` extensions, no `as`/`!`/`any`/`switch`/`Effect.fnUntraced`/`let`; `SWITCH_BUDGET` and `UNTRACED_BUDGET` unchanged; no D-numbers or plan ids in source, titles or scenarios; one `Co-Authored-By` trailer; stage paths by name; `pnpm circular` verdict recorded; `pnpm check:pr < /dev/null` green at the end.

## No Analog Found

| File | Role | Reason |
|---|---|---|
| `LeafJudgement<O>` distributive tagged type with an outcome payload | type | Nearest is `LeafVerdictOf` (conditional on a tag) plus `StoreCallResult` (generic tagged enum); no existing three-kind judgement type. Use RESEARCH-free design from CONTEXT D-07. |

## Metadata

**Analog search scope:** `packages/core/src`, `packages/core/test`, `packages/audit`, `.planning/phases/QD-110*`, `spec/decisions`.
**Files scanned:** ~25 read in part; `LeafVerdict.test.ts`, `PortFacts.characterisation.test.ts` and `Evaluate.bench.ts` were located but not read (planner should read `LeafVerdict.test.ts` in full for the golden's fixtures).
**Pattern extraction date:** 2026-12-02
