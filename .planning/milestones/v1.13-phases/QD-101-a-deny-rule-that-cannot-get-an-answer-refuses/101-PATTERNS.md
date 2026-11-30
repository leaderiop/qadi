# Phase 101: A deny rule that cannot get an answer refuses - Pattern Map

**Mapped:** 2026-11-27
**Files analyzed:** 22 (code, test, spec, docs)
**Analogs found:** 21 / 22 (all paths are git-tracked source under packages/, spec/, features/, apps/, .planning/). One gap: no retained-older-wire-version precedent (below).

Line numbers were read this session unless marked "grep".

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/core/src/LeafNeeds.ts` (`isUndetermined`) | utility (closed table) | transform | `LEAF_VERDICTS` in the same file, :376-388; Phase 100 `ShortCircuit.ts` :62-94 | exact |
| `packages/core/src/Decision.ts` (`Trace`, `TraceSchema` optional field) | model | transform | `label`/`reason` optional fields, :26-40 and :76-88 | exact |
| `packages/core/src/Walk.ts` (`denyFor`, `denyMarked`, `step`, `evaluateRules`, composites) | service | request-response | `deny` :89-103 in the same file; Phase 100 100-PATTERNS Walk section | exact |
| `packages/core/src/SinkWire.ts`, `SinkCodec.ts`, `DecisionWire.ts` (version 3) | model/codec | transform | `WIRE_VERSION`/`WIRE_VERSIONS` :48-73; `checkVersion` `SinkCodec.ts` :441-462 | role-match (see gap) |
| `packages/core/src/TraceDiff.ts` (new `TraceDifference` member) | model | transform | `ReasonChanged` :53-60; union :117-124 | exact |
| `packages/devtools/src/react/WhatIfTable.tsx` (`wording` row) | component | transform | `wording` record :219-232 | exact |
| `packages/devtools/src/model/Inspect.ts`, `PolicyTree.tsx` | service/component | transform | `reason: node.trace?.reason` Inspect.ts :118 | exact |
| `packages/core/src/Explanation.ts` (`foldAligned`) | service | transform | itself :244-281 (`AlignedNode.trace`) | exact |
| `packages/core/src/Predicate.ts` (`Judged` pass) | service | transform | `effectiveCombining`/`effectiveEffect` arm near :494-500 | role-match |
| `packages/react/src/HydrationEngine.ts` (`PAYLOAD_VERSION` 3) | service | request-response | :121, `checkVersion` :198 | exact |
| `packages/core/test/TraceOracle.ts` | test oracle | transform | itself (frozen oracle, dated reason) | exact |
| `packages/core/test/UndeterminedDeny.test.ts` (new) | test | request-response | `packages/core/test/ClosedUnionReaders.test.ts` | exact |
| `packages/core/test/helpers.ts` (`policyBuilders` :223-250, `policyArbitrary` :258) | test helper | transform | itself | exact |
| `packages/core/test/Predicate.test.ts` (INV-QD-018 property :894, row-by-row :~1009) | test | transform | itself | exact |
| `packages/predicate-sql/test/generators.ts`, `packages/predicate-prisma/test/generators.ts` | test helper | transform | `packages/core/test/helpers.ts` generators | role-match |
| `features/features/wire-versions/wire-versions.feature` + steps | test (BDD) | request-response | itself (:37, :52 "wire version 2" scenarios) | exact |
| `spec/decisions/214-*.md` (new) | docs/ADR | n/a | `spec/decisions/213-a-closed-union-policy-field-read-in-process-fails-closed.md` | exact |
| `spec/decisions/023-*.md`, `020-*.md`, `096-*.md` amendments | docs | n/a | `096` "Amendment (2026-11-14, ADR-QD-151, CCR-QD-429)" :308-310 | exact |
| `spec/behaviors/{15,16,18,31}-*.md`, `spec/models/09-acl.md`, `invariants.md`, `traceability.md`, `README.md` CCR row, `overview.md` | docs | n/a | Phase 100 100-PATTERNS "Spec analogs" (BEH-QD-112 shape, CCR-QD-480 row, INV-QD-428 row) | exact |
| `.changeset/core-undetermined-deny-refuses.md` (+ devtools/react/predicate-*) | docs | n/a | `.changeset/core-rule-effect-and-scope-fail-closed.md` | exact |
| `apps/website/src/content/docs/docs/reference/upgrading.md` (`## 0.13: ...`) | docs | n/a | `## 0.12: a port states its wire` :130 | exact |
| `.planning/phases/QD-101-*/101-mutation.mjs`, `101-RED-EVIDENCE.md` | tooling | batch | `100-mutation.mjs`, `100-RED-EVIDENCE.md` in the QD-100 dir | exact |

## Pattern Assignments

### `LeafNeeds.ts` `isUndetermined` (closed table, role: utility, transform)

**Analog:** `LEAF_VERDICTS` (:376-388) and `LeafOutcome` (:286-291). The union is exactly `Verdict | BinaryOutcome | RelationshipOutcome | ActedOutcome | SignatureOutcome`, so check `BinaryOutcome`/`RelationshipOutcome` members when writing the Record (RESEARCH assumption A3). Doc shape of `LEAF_VERDICTS`: "A missing row is TS2741, an extra one TS2353 ... Every row returns a string literal and allocates nothing".

```ts
export const LEAF_VERDICTS = {
  HasRelationship: (related) => (related === "Related" ? "Held" : related),
  HasActed: actedRow("Acted", "NotPerformed"),
  HasSignature: ({ matched, onFile }) =>
    matched ? "Held" : onFile === 0 ? "NoneOnFile" : "NoneMatching",
} satisfies LeafVerdicts;
```
Copy: `export const isUndetermined: Record<LeafOutcome, boolean> = { ... }` (RESEARCH Code Example 1), sitting beside it. Read by index, no `Object.hasOwn` needed (key is written by our own code, AGENTS.md 5a "third dispatch form"). No `switch`, no `Match` (SWITCH_BUDGET).

### `Decision.ts` `Trace` and `TraceSchema` (optional, omitted when absent)

**Analog:** the existing optional fields. Interface style (:26-40):
```ts
  /** Present only for `Labeled` nodes. */
  readonly label?: string | undefined;
```
Schema (:76-88):
```ts
      label: Schema.optional(Schema.String),
      reason: Schema.optional(Schema.String),
      visibleFields: Schema.optional(Schema.Array(Schema.String)),
      obligations: Schema.Array(Obligation),
```
Add `readonly undetermined?: true | undefined;` and `undetermined: Schema.optional(Schema.Literal(true))`. Spread order on the wire: put after `reason`. Add a `v4-api-smoke.test.ts` pin if `Schema.optional` vs `optionalKey` matters (A4). `makeDecision` copies `{ ...trace, allowed: false }` (:188-192) so an own property survives.

### `Walk.ts` (D-17 mechanical commit, then the walk)

**Analog for the helper:** `deny` :89-103 (note it always sets `visibleFields: undefined` and `obligations: NO_OBLIGATIONS`):
```ts
const deny = (policyTag: Policy["_tag"], reason: string,
  children: ReadonlyArray<Trace> = NO_CHILDREN, label?: string): Trace => ({
  policyTag, label, allowed: false, reason, children,
  visibleFields: undefined,
  // A denial permits nothing, so it conditions nothing.
  obligations: NO_OBLIGATIONS,
});
```
Add `denyMarked` and `denyFor` beside it exactly as RESEARCH Appendix A / Code Example 1 (production form needs no `as` once `Trace` declares the field). Commit 1 is only the leaf arms `deny(...)` -> `denyFor(...)` (D-17); `step`/`evaluateRules`/composites are plan 03 (Code Example 2). Reuse the Phase 100 `effectiveEffect(rule.effect)` comparisons already at `Walk.ts` (:775, :831); the new `step` builds on them. `firstUndeterminedPermit` is a function-local `let` inside `evaluateRules` (like `firstApplying`/`firstDecisive`), not module scope (MODULE_STATE_BUDGET). `evaluateRules`, `evaluateAllOf`, `evaluateAnyOf` stay `Effect.fnUntraced` (UNTRACED_BUDGET unchanged, no new site).

### Wire version 3 (`SinkWire.ts`, `SinkCodec.ts`, `DecisionWire.ts`, `HydrationEngine.ts`)

**Analog (write version and read set), `SinkWire.ts` :48-57:**
```ts
export const WIRE_VERSION = 2 as const;
export const WIRE_VERSIONS = [WIRE_VERSION] as const;
```
The doc already says the shape for this phase: "a reader that keeps an older version lists it here beside a schema for it (ADR-QD-151)". Target: `WIRE_VERSION = 3 as const; WIRE_VERSIONS = [2, 3] as const;` and update the `WireVersion` doc (:60-73, currently "It is the only one").

**Version check analog, `SinkCodec.ts` :441-462:** `isReadVersion = Schema.is(Schema.Literals(WIRE_VERSIONS))` and `checkVersion` returning `DecodeRefusal.UnsupportedVersion({ version, supported: WIRE_VERSIONS })`. It reads the read set already, so a `[2, 3]` set works unchanged.

**Schema analog, `SinkCodec.ts` :146-160:** `decisionV2Fields`/`obligationsV2Fields` use `version: Schema.Literal(WIRE_VERSION)`; the encoder sets it at :220-222 via `omitUndefined({ ...record, version: WIRE_VERSION })` (:196-203, mutates a fresh object, top-level only). Needs a per-version schema: a v2 record (no `undetermined` key) must decode, and the v3 literal must not make v2 records `Malformed`. Because `TraceSchema` is shared, a v2 trace simply never carries the key (optional), so the minimal shape is `version: Schema.Literals(WIRE_VERSIONS)` in the decode schema while the encoder writes `WIRE_VERSION`. Decide this in plan 04 and say so in the ADR.

**Gap (no analog):** there is no retained older wire version in the repo today. v1 was read until 0.11.0 and then refused (ADR-QD-096 amendment 2026-10-06; 1.1 history row). The closest precedent is that history plus `V2_OBLIGATIONS` as "the oracle" for a record that decodes with fields absent and re-encodes byte-identically (ADR-096 :296 area). Use that oracle style for the retained v2 fixture.

**BDD:** `features/features/wire-versions/wire-versions.feature` has scenarios at :37 ("wire version 2 naming no outcome") and :52 ("An audit row of wire version 2 reads back through decodeAuditEntry"); add a "version 3 with an undetermined trace" and a "version 2 still reads, as established" scenario in the same shape, tagged `@REQ-QD-032` as the file is.

**Hydration:** `HydrationEngine.ts:121` `const PAYLOAD_VERSION = 2;` and `checkVersion` :198 are separate from the sink wire; bump to 3 with its own compat statement (ADR-QD-078 convention).

### `TraceDiff.ts` new member + `WhatIfTable.tsx` wording row

**Analog member, :53-60 (copy shape):**
```ts
/** The node kept its verdict; the sentence explaining it changed. */
export interface ReasonChanged {
  readonly _tag: "ReasonChanged";
  readonly path: TracePath;
  readonly policyTag: Trace["policyTag"];
  readonly before?: string | undefined;
  readonly after?: string | undefined;
}
```
Add `UndeterminedChanged` with `before: boolean; after: boolean`, join the union at :117-124, emit it in `diffTraces` beside the reason comparison. **Wording row analog, `WhatIfTable.tsx` :219-232:**
```tsx
const wording: Record<TraceDifference["_tag"], string> = {
  VerdictChanged: "verdicts",
  ReasonChanged: "reasons",
  ...
  ChildCountChanged: "the path taken",
};
```
The `Record` makes a missing row a compile error; add `UndeterminedChanged: "whether the answer could be established"` (wording at Claude's discretion). Also `spec/overview.md` row (gate 13) and `TraceOracle.ts` update with a dated reason in the same commit. `TraceKey.ts` needs no change (RESEARCH Decision conflict 1).

### `Explanation.ts` / `Inspect.ts` / `PolicyTree.tsx`

**Analog:** `foldAligned` :279 over `AlignedNode` :244, which already carries `trace`; read `node.trace?.undetermined`. `Inspect.ts:118` already copies `reason: node.trace?.reason`; add `undetermined: node.trace?.undetermined === true` the same way (additive field, `NodeStatus` stays closed). Do not edit `renderExplanation` text (pinned by `knownCombiningText`; RESEARCH conflict 3). Do not parse `reason` (D-10).

### `Predicate.ts` `Judged` pass

**Analog:** the Rules arm near :494-500 (`effectiveEffect(rule.effect)` and `effectiveCombining(p.combining)`) for where row plans are pushed; the rest has no in-repo analog and follows RESEARCH Appendix B verbatim (use only existing `Predicate` tags; no new tag). Table read: `isUndetermined[outcome]` from `LeafNeeds.ts`, not a second list.

### `packages/core/test/UndeterminedDeny.test.ts` (new; Phase 100 three-reader pattern)

**Analog:** `packages/core/test/ClosedUnionReaders.test.ts`. Header style (:1-14): module doc naming the ADR and the readers, "Every value is built through `JSON.parse`, never a cast." Imports (:15-25):
```ts
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import { isAllowed } from "../src/Decision.ts";
import { evaluate } from "../src/Evaluate.ts";
import { explain, renderExplanation } from "../src/Explanation.ts";
import * as M from "../src/Matcher.ts";
import * as P from "../src/Policy.ts";
```
Also copy from Phase 100: `Rules.test.ts` :120-140 loop (compare `isAllowed(d)` and `d.trace.reason` against a reference policy) for the matrix cells; `it.effect` per cell, one helper that runs sequential and concurrent walks and `assert.deepStrictEqual`s the traces. A broken port is scripted with `scriptedPort(...)`, or the existing doubles `RelationshipResolverNever`, `DecisionHistoryUnknown` (PORT_DOUBLE_BUDGET: no hand-written failing layers). The headline case is RESEARCH Code Example 3.

**RED evidence analog:** `100-RED-EVIDENCE.md` header: `phase_base: <sha>`, "Every command below ran with stdin closed against a tree where `git diff <sha> -- packages/core/src packages/devtools/src` is empty", a case list (a)-(e) mapped to test titles, then per command: `pnpm vitest run <file> < /dev/null` exits 1, the counts (`231 failed, 8 passed of 239`) and "preserved-behaviour pins" (`-t "is kept"`). Mutation base taken first, committed separately (`docs(100-01): record the mutation base`).

### `packages/core/test/helpers.ts` generator extension

**Analog (:223-250 and :258):** `policyBuilders` is `Record<P.Policy["_tag"], FastCheck.Arbitrary<P.Policy>>` (a new tag is a compile error), e.g.
```ts
  HasActed: fieldsOption.map((o) => P.hasActed("raised", o)),
  Rules: FastCheck.tuple(
    FastCheck.array(
      FastCheck.tuple(node, FastCheck.boolean()).map(([c, permits]) =>
        permits ? P.permitWhen(c) : P.denyWhen(c)),
      { maxLength: 3 }),
    FastCheck.constantFrom<P.Combining>("FirstApplicable", "PermitOverrides", "DenyOverrides"),
  ).map(([rs, combining]) => P.rules(rs, { combining })),
```
Extend: draw an unscoped `hasActed`/`hasNotActed` under a history answering `Unknown`, `hasRelationship`, absent-reference attributes, `gte`/`lt` over `null`/missing/non-number cells, and a world layer that can answer `Unknown`. `Predicate.test.ts`'s `layer` never answers `Unknown` (RESEARCH), so the INV-QD-018 property at :894 is the RED test once the generator draws it. Use fast-check, not `effect/Arbitrary` (RESEARCH Alternatives). Port generator extension the same way for `packages/predicate-sql/test/generators.ts` and `packages/predicate-prisma/test/generators.ts`.

### ADR-QD-214 and amendments (spec)

**Analog (new ADR):** `spec/decisions/213-a-closed-union-policy-field-read-in-process-fails-closed.md` header, Document Control table (Document ID `QADI-ADR-214`, Revision 1.0, Effective Date 2026-11-27, Status "Accepted — completes ADR-QD-023", Change History "1.0 (2026-11-27): born (CCR-QD-493)"), then `## Context` etc. Add the filename kebab title; register in `spec/decisions/index.yaml` (213 is the latest, ls shows it). `ls spec/decisions` also shows 204 then 213, so 205-212 are absent here; do not run `next-id.mjs`.

**Analog (dated amendment note):** `096` file :308-310:
```
## Amendment (2026-11-14, ADR-QD-151, CCR-QD-429)

The version is now stated once ... The bytes are unchanged, and the original text above stands as written. See [ADR-QD-151](151-....md).
```
plus a Change History row prepended in the header (`1.7 (2026-11-27): amendment: ...`, same format as 1.6). Use that shape for ADR-QD-023 (the "never because something under it was unavailable" sentence is in its Consequences :198-199), ADR-QD-020 (dated note), and ADR-QD-096 (keep the next-version field omission deferred; the sentence to amend is at :302, "The next wire version, whatever moves it, omits the decision's duplicated fields"). Original text stands as written.

**Other spec files:** follow Phase 100's spec analog list (BEH-QD-112 shape in `15-rules.md` :59-68; CCR row in `spec/README.md` ~417 plus README Change History line 13; `traceability.md` row shape; INV-QD-445 is the last invariant, so INV-QD-446 goes after it at `spec/invariants.md:5024`; TypeScript fences in `spec/behaviors` are compiled, so use ```typescript only if it compiles, ```ts for listings).

### Changeset and upgrade guide (Breaking minor)

**Changeset analog:** `.changeset/core-rule-effect-and-scope-fail-closed.md`: frontmatter `"@qadi/core": patch` then one prose paragraph. Use `minor` for core with a "Breaking" lead sentence; separate files per touched package for react, devtools, predicate-sql/prisma if their renderers change. `.changeset/config.json` has a `fixed` group, so the bump moves together (documentation only).

**Upgrade guide analog:** `apps/website/src/content/docs/docs/reference/upgrading.md` sections are `## 0.12: a port states its wire` (:130) and `## 0.12: one per-port table builder` (:162). Add `## 0.13: a deny rule that cannot get an answer refuses` with the member example (RESEARCH Code Example 3) before and after, and how to restore the old reading explicitly. Wire section precedent: the same file's "Audit rows written before 0.10" passage (retained records), relevant to the v2 read note.

### Mutation scorer

**Analog:** `.planning/phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-mutation.mjs`. Copy to `101-mutation.mjs`; edit only: the header invocations, `GROUPS` file lists (core: `Walk`, `LeafNeeds`, `Decision`, `Explanation`, `Simplify`, `Predicate`, plus `TraceDiff`/`SinkCodec`/`SinkWire` if edited; devtools: `Inspect.ts`; predicate-sql/prisma groups only if their source changes) and the `100-mutation:` prefix in `fail`. Keep `--ignorePatterns .claude`, `record base|close`, `compare` (exit 1 when a close score is below base), the `git status --porcelain -- packages` guard and `phase_base` recording. Commands (from repo root, stdin closed, one at a time): `pnpm exec stryker run stryker.config.mjs --ignorePatterns .claude --mutate <files> < /dev/null`.

## Shared Patterns

### Closed table, written once
**Source:** `LEAF_VERDICTS` (`LeafNeeds.ts:376`), Phase 100 `ShortCircuit.ts` :62-94. **Apply to:** `isUndetermined`; every reader (walk arms, `explain`, `toPredicate`, `Inspect`) reads it, none restates it.

### Never read the reason string
**Source:** `AlignedNode.trace`, `Inspect.ts:118`. **Apply to:** explain, inspector, TraceDiff, Simplify property.

### Budgets and house rules
No new `switch` (SWITCH_BUDGET), no new `Effect.fnUntraced` (UNTRACED_BUDGET), no `as`/`!`/`any`, no `Record<string, unknown>`, no module-scope `let`, `.ts` extensions, `import * as X from "effect/X"`. A new value export is a `spec/overview.md` row (gate 13) and a `packages/core/test/surface.test.ts` line; a type-only export needs no surface line. Never edit `PortAccess.ts`. Use `scriptedPort` for broken ports in tests. Doc comments: one-line summary first, rationale after.

### Sequential vs concurrent
Deciding row selected by index after the loop, shared by both paths; every matrix cell asserts trace equality across both (RESEARCH Pattern 2).

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `SinkWire.ts`/`SinkCodec.ts` retained older version `[2, 3]` | codec | transform | No version is retained today; v1 was dropped in 0.11.0. Use ADR-QD-151's doc ("lists it here beside a schema for it") and the `V2_OBLIGATIONS` byte-identical oracle idea |
| `Predicate.ts` `Judged { holds, cannot }` pass | service | transform | New technique; follow RESEARCH Appendix B and the INV-QD-047 engine harnesses (`packages/predicate-sql/test/sqlEngines.ts`, `packages/predicate-prisma/test/prismaEngine.ts`) |

## Metadata

**Analog search scope:** packages/core/src and test, packages/devtools, packages/react/src, features/, spec/decisions, .changeset, apps/website upgrading.md, QD-100 phase dir
**Files scanned:** ~25 (targeted reads, plus RESEARCH and 100-PATTERNS in full)
**Pattern extraction date:** 2026-11-27
**Caveat:** line numbers for `spec/invariants.md`, `Predicate.ts` (~494-500), `Explanation.ts` and `HydrationEngine.ts` are from RESEARCH/100-PATTERNS (grep-level), not re-read; open them before editing. All named analog paths exist and are tracked (no `.gsd` mirror paths used).
