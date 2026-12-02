---
phase: QD-114-the-resource-scoped-read-gathered-into-scopedleaf
phase_base: fb978bbf27a58af65a2e2dfe9ea693757260da80
stop: no
---

# Phase 114 evidence: the scoped-read ledger re-verified at the phase base

Base commit `fb978bbf27a58af65a2e2dfe9ea693757260da80`, branch `arch-wave-18`, the parent of this plan's first commit. The code
paths are those of `de5b290d` (every commit between is a `.planning` commit). Every command ran from the repository root with stdin
closed. The full raw output is in `reports/114-01-ledger.txt` and `reports/114-01-stop.txt` (untracked).

No line number drifted from the context's ledger or the pattern map's expected output: each match below is on the line the pattern
map expected. The only differences in kind are the corrections in the second section.

## Ledger at the base

### 1. The scope predicate, the id rule and the id check, with every reader

Command: `/usr/bin/grep -n "isResourceScoped\|scopedResourceIdOf\|requireResourceId" packages/core/src/*.ts`

```
packages/core/src/DecisionHistory.ts:51:import { requireResourceId, scopedResourceIdOf } from "./ScopedLeaf.ts";
packages/core/src/DecisionHistory.ts:216:    resourceId: scopedResourceIdOf(leaf, site.resource),
packages/core/src/DecisionHistory.ts:480:    yield* requireResourceId(members, query.resourceId, decisionHistoryPort, members);
packages/core/src/Explanation.ts:27:import { isHistoryScope, isResourceScoped } from "./ScopedLeaf.ts";
packages/core/src/Explanation.ts:554:  !isResourceScoped(leaf)
packages/core/src/PortAccess.ts:55:import { isResourceScoped, requireResourceId } from "./ScopedLeaf.ts";
packages/core/src/PortAccess.ts:312:    resourceScoped: isResourceScoped,
packages/core/src/PortAccess.ts:322:    resourceScoped: isResourceScoped,
packages/core/src/PortAccess.ts:375:    const found = requireResourceId(RESOURCE_SCOPED, resourceId, d, leaf);
packages/core/src/ScopedLeaf.ts:53:export const isResourceScoped = (leaf: ScopedLeaf): boolean => leaf.scope !== "Any";
packages/core/src/ScopedLeaf.ts:75:export const scopedResourceIdOf = (
packages/core/src/ScopedLeaf.ts:78:): ResourceId | undefined => (isResourceScoped(leaf) ? resourceIdOf(resource) : undefined);
packages/core/src/ScopedLeaf.ts:94:export function requireResourceId<L>(
packages/core/src/ScopedLeaf.ts:100:export function requireResourceId<L>(
packages/core/src/ScopedLeaf.ts:106:export function requireResourceId<L>(
packages/core/src/ScopedLeaf.ts:112:  if (isResourceScoped(scoped) && resourceId === undefined) {
packages/core/src/SignatureHistory.ts:56:import { requireResourceId, scopedResourceIdOf } from "./ScopedLeaf.ts";
packages/core/src/SignatureHistory.ts:183:      resourceId: scopedResourceIdOf(leaf, site.resource),
packages/core/src/SignatureHistory.ts:512:    yield* requireResourceId(members, query.resourceId, signatureHistoryPort, members);
```

(The grep also matched doc comments at `DecisionHistory.ts:434`, `PortAccess.ts:282, 326, 338, 354, 587`, `PortDescription.ts:159`,
`ScopedLeaf.ts:11-16, 61`, `SignatureHistory.ts:472` and `Walk.ts:683`; they are omitted here and are in the raw report.)

One definition each: `isResourceScoped` at `ScopedLeaf.ts:53`, `scopedResourceIdOf` at `ScopedLeaf.ts:75`, `requireResourceId` at
`ScopedLeaf.ts:94-112` (three overloads and one body). Readers of `isResourceScoped`: `ScopedLeaf.ts:78, 112`, `PortAccess.ts:312, 322`
and `Explanation.ts:554`.

### 2. The live read and its table

Command: `/usr/bin/grep -n "const readScoped\|const scopedCall\|readScoped(" packages/core/src/PortAccess.ts`

```
307:const scopedCall: { readonly [K in ScopedPort]: ScopedCall<K> } = {
359:const readScoped = <K extends ScopedPort>(
597:    readScoped(d, interpreter, leaf, d.asks[leaf._tag](leaf, { subject, resource })),
643:      readScoped(d, interpreter, leaf, d.asks.HasRelationship(leaf, { subject, resource })),
653:      readScoped(d, interpreter, leaf, d.asks.HasSignature(leaf, { subject, resource })),
```

`readScoped` is defined once and called by the acted, relationship and signature entries.

### 3. The two span ternaries, the two span literals and `readScoped`'s override

Command: `/usr/bin/grep -n 'query.resourceId === undefined ? "Any" : "Resource"\|Schema.Literals(\["Any", "Resource"\])' packages/core/src/DecisionHistory.ts packages/core/src/SignatureHistory.ts`

```
packages/core/src/DecisionHistory.ts:165:    scope: Schema.optionalKey(Schema.Literals(["Any", "Resource"])),
packages/core/src/DecisionHistory.ts:183:    scope: query.resourceId === undefined ? "Any" : "Resource",
packages/core/src/SignatureHistory.ts:123:    scope: Schema.optionalKey(Schema.Literals(["Any", "Resource"])),
packages/core/src/SignatureHistory.ts:142:    scope: query.resourceId === undefined ? "Any" : "Resource",
```

Command: `/usr/bin/grep -n 'scope: "Resource"' packages/core/src/PortAccess.ts`

```
327:const RESOURCE_SCOPED = { scope: "Resource" } as const;
379:        scope: "Resource",
```

### 4. The narrowing guard and its production reader

Command: `/usr/bin/grep -n "AnyActedLeaf" packages/core/src/PortAccess.ts packages/core/src/Predicate.ts`

```
packages/core/src/PortAccess.ts:508: * only as its port does, so an {@link AnyActedLeaf} read keeps `toPredicate`'s
packages/core/src/PortAccess.ts:573:export type AnyActedLeaf = ActedLeaf & { readonly scope: "Any" };
packages/core/src/PortAccess.ts:575:/** Whether an acted leaf asks about the subject alone, as the type {@link AnyActedLeaf}. */
packages/core/src/PortAccess.ts:576:export const isAnyActedLeaf = (leaf: ActedLeaf): leaf is AnyActedLeaf => leaf.scope === "Any";
packages/core/src/Predicate.ts:38:import { isAnyActedLeaf, readLeaf } from "./PortAccess.ts";
packages/core/src/Predicate.ts:39:import type { AnyActedLeaf } from "./PortAccess.ts";
packages/core/src/Predicate.ts:409:  | { readonly _tag: "AskActed"; readonly leaf: AnyActedLeaf }
packages/core/src/Predicate.ts:484:    isAnyActedLeaf(leaf)
```

`isAnyActedLeaf` has a production reader, `Predicate.ts:484`, as the guard that narrows to `AnyActedLeaf` for the `AskActed` plan
(`Predicate.ts:409`).

### 5. The two fixture judgements and their module-private lookups

Command: `/usr/bin/grep -n "export const actedOutcomeFromEvents\|export const signatureOutcomeFromSignatures\|const actedLookup\|const signatureLookup" packages/core/src/DecisionHistory.ts packages/core/src/SignatureHistory.ts`

```
packages/core/src/DecisionHistory.ts:391:const actedLookup = (
packages/core/src/DecisionHistory.ts:454:export const actedOutcomeFromEvents = (
packages/core/src/SignatureHistory.ts:408:const signatureLookup = (
packages/core/src/SignatureHistory.ts:492:export const signatureOutcomeFromSignatures = (
```

Both lookups are `const`, not exported. Public names: `/usr/bin/grep -n "actedOutcomeFromEvents\|signatureOutcomeFromSignatures" packages/core/src/index.ts`
prints `84:  actedOutcomeFromEvents,` and `572:  signatureOutcomeFromSignatures,`. Third judgement:
`/usr/bin/grep -n "export const .*OutcomeFrom" packages/core/src/RelationshipResolver.ts` prints nothing (exit 1).

### 6. The per-port scoped name, one per scoped description, and the relationship id reader

Command: `/usr/bin/grep -n "leafName" packages/core/src/*.ts`

```
packages/core/src/DecisionHistory.ts:343:  leafName: (leaf) => leaf.event,
packages/core/src/DecisionHistory.ts:473:        const event = decisionHistoryPort.leafName(members);
packages/core/src/PortAccess.ts:350: * The name `MissingResourceId` carries is the description's own `leafName`
packages/core/src/PortDescription.ts:167:  readonly leafName: (leaf: L) => string;
packages/core/src/RelationshipResolver.ts:374:  leafName: (leaf) => leaf.relation,
packages/core/src/ScopedLeaf.ts:88: * port's description, whose `leafName` states the event, the relation or the meaning
packages/core/src/ScopedLeaf.ts:113:    const name = named.leafName(leaf);
packages/core/src/SignatureHistory.ts:347:  leafName: (leaf) => leaf.meaning,
```

Three declarations: `DecisionHistory.ts:343`, `RelationshipResolver.ts:374`, `SignatureHistory.ts:347`. Command:
`/usr/bin/grep -n "resourceIdOf" packages/core/src/RelationshipResolver.ts` prints `39:import { resourceIdOf } from "./Resource.ts";` and
`236:      resourceId: resourceIdOf(site.resource),`.

### 7. `ScopedLeaf.ts` is a leaf, and who imports it

Command: `/usr/bin/grep -n "^import" packages/core/src/ScopedLeaf.ts`

```
28:import * as Result from "effect/Result";
29:import * as Schema from "effect/Schema";
30:import { MissingResourceId } from "./Errors.ts";
31:import type { ResourceId } from "./Identity.ts";
32:import type { ScopedName } from "./PortDescription.ts";
33:import { resourceIdOf } from "./Resource.ts";
34:import type { Resource } from "./Resource.ts";
```

No port module, no `Ports.ts`, no `PortAccess.ts`, no `LeafNeeds.ts`. The grep for those names in the file counts 5 lines
(`ScopedLeaf.ts:8, 17, 20, 26, 50`), all inside the doc comment.

Command: `/usr/bin/grep -n "ScopedLeaf.ts" packages/core/src/*.ts`

```
packages/core/src/DecisionHistory.ts:51:import { requireResourceId, scopedResourceIdOf } from "./ScopedLeaf.ts";
packages/core/src/Explanation.ts:27:import { isHistoryScope, isResourceScoped } from "./ScopedLeaf.ts";
packages/core/src/PortAccess.ts:55:import { isResourceScoped, requireResourceId } from "./ScopedLeaf.ts";
packages/core/src/PortAccess.ts:354: * `UNTRACED_BUDGET`. The one id test is `requireResourceId` (`ScopedLeaf.ts`),
packages/core/src/PortDescription.ts:159: * (`requireResourceId`, `ScopedLeaf.ts`), and in the acted judgement's site
packages/core/src/SignatureHistory.ts:56:import { requireResourceId, scopedResourceIdOf } from "./ScopedLeaf.ts";
packages/core/src/Walk.ts:684: * (`ScopedLeaf.ts`), called from `PortAccess.ts`'s `readScoped`, which opens no
```

The `PortDescription.ts:159`, `PortAccess.ts:354` and `Walk.ts:684` matches are doc comments. `RelationshipResolver.ts` does not match at all.

### 8. The cycle chain's first link

Command: `/usr/bin/grep -n "ACTED_ROWS" packages/core/src/LeafNeeds.ts`

```
24:import { ACTED_ROWS } from "./DecisionHistory.ts";
454:  HasActed: (answer) => judgementOf(ACTED_ROWS.HasActed(answer)),
455:  HasNotActed: (answer) => judgementOf(ACTED_ROWS.HasNotActed(answer)),
```

`LeafNeeds.ts` value-imports `DecisionHistory.ts`, which value-imports `ScopedLeaf.ts` (item 7). The `pnpm circular` line at the close is
the record that `ScopedLeaf.ts` is still a leaf.

### 9. The agreement and equivalence tests

Commands and output:

```
/usr/bin/grep -n "askActed over the fixture layer" packages/core/test/DecisionHistory.test.ts
339:askActed over the fixture layer does, on every case of the product",
/usr/bin/grep -n "answers as" packages/core/test/SignatureHistory.test.ts
467:    "answers as \
/usr/bin/grep -n "^describe" packages/core/test/LeafRowAgreement.test.ts
292:describe("a signature leaf's outcome is the same through the port read, the fixture judgement and the span", () => {
346:describe("an acted leaf's outcome is the same through the port read, the fixture judgement and the span", () => {
/usr/bin/grep -n "isAnyActedLeaf is the negation" packages/core/test/ClosedUnionReaders.test.ts
277:describe("a leaf scope test is one test: isAnyActedLeaf is the negation of isResourceScoped (ADR-QD-213)", () => {
```

The two titles wrap with a `\` continuation, so each starts one line before its matched second line: the acted title starts at
`DecisionHistory.test.ts:338` ("answers as askActed over the fixture layer does, on every case of the product") and the signature title at
`SignatureHistory.test.ts:467` ("answers as askSignature over the fixture layer does, on every case of the product", its continuation on
`468`; `sed -n '464,470p'` shows the `it.effect(` on 466).

## Corrections to the context ledger

- **`Explanation.ts` is a fourth reader of `isResourceScoped`.** `Explanation.ts:27` imports it and `Explanation.ts:554`
  (`!isResourceScoped(leaf)`, in `scopeText`) reads it. The context's ledger lists `ScopedLeaf.ts:78, 112` and `PortAccess.ts:312, 322`
  only. One predicate, still one home; the verdict does not move.
- **The value importers of `ScopedLeaf.ts` are four**: `DecisionHistory.ts:51`, `SignatureHistory.ts:56`, `PortAccess.ts:55` and
  `Explanation.ts:27`. Two of the three scoped port modules (`DecisionHistory.ts`, `SignatureHistory.ts`) import it. `RelationshipResolver.ts`
  does not, and reads `resourceIdOf` from `Resource.ts` (`RelationshipResolver.ts:236`) because its row is `Always` and it has no `Any` scope.
- **The `PortDescription.ts` and `Walk.ts` matches are comments** (`PortDescription.ts:159`, `Walk.ts:684`, and `PortAccess.ts:354`), not
  imports.
- **`isAnyActedLeaf` has a production reader**, `Predicate.ts:484`; what a test holds is its equivalence with `isResourceScoped`
  (`ClosedUnionReaders.test.ts:277`).
- **The agreement tests' title lines**: `DecisionHistory.test.ts:338-339`, `SignatureHistory.test.ts:467-468`,
  `LeafRowAgreement.test.ts:292` and `:346`.

## Stop condition

Each check's command, output and expected value. A check that differs from its expected value in kind fires the stop; none does.

| Check | Command | Output | Expected |
| ----- | ------- | ------ | -------- |
| S1 (a fourth scoped port), `scopedCall` keys | `sed -n '/^const scopedCall/,/^};/p' packages/core/src/PortAccess.ts \| /usr/bin/grep -cE '^  [A-Za-z]+: \{'` | 3 | 3 |
| S1, `leafName:` declarations | `/usr/bin/grep -lE '^\s+leafName:' packages/core/src/*.ts \| wc -l` | 3 | 3 |
| S2 (a third fixture judgement) | `/usr/bin/grep -hE '^export const [A-Za-z]+OutcomeFrom[A-Za-z]+ = ' packages/core/src/*.ts \| wc -l` | 2 | 2 |
| S2, relationship port | `/usr/bin/grep -c "OutcomeFrom" packages/core/src/RelationshipResolver.ts` | 0 | 0 |
| S3 (`readScoped` written twice) | `/usr/bin/grep -rnE '(const\|function) readScoped\b' packages/*/src \| wc -l` | 1 | 1 |
| S4 (`ScopedLeaf.ts` imports a port module) | ledger item 7's import lines | `effect/Result`, `effect/Schema`, `./Errors.ts`, `./Identity.ts`, `./PortDescription.ts`, `./Resource.ts` | no port module, `Ports.ts`, `PortAccess.ts` or `LeafNeeds.ts` |
| S5 (a pure-versus-pure agreement test), port-read side | `/usr/bin/grep -c "readLeaf(" packages/core/test/{DecisionHistory,SignatureHistory,LeafRowAgreement}.test.ts` | 5, 2, 4 | at least 1 each |
| S5, pure side | `/usr/bin/grep -cE "actedOutcomeFromEvents\|signatureOutcomeFromSignatures"` over the same three files | 14, 15, 4 | at least 1 each |

`stop: no`. Each agreement test compares a pure `Result` judgement with the `Effect` read over the fixture layer (`readLeaf`); none
compares two copies of one pure function.

## Gate lines at the base

```
house-style: 684 file(s) clean (3 declared switch(es), 92 type-test file(s))
api-surface: 949 export(s) documented across 9 package(s)
```

Commands: `node scripts/check-house-style.mjs < /dev/null` and `node scripts/check-api-surface.mjs < /dev/null`, last line of each.

## Reserved ids

`$(git rev-parse --git-common-dir)/qadi-reserved-ids.json`, parsed:

```json
{"CCR":507,"ADR":227,"BEH":877,"INV":462}
```
