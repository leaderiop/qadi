# Phase 103: A hydration seed is never served to another subject - Pattern Map

**Mapped:** 2026-11-28
**Files analyzed:** 11 (new or modified, code/test/config; spec files listed at the end)
**Analogs found:** 11 / 11

All analogs verified git-tracked (`git ls-files`) except the phase-local 102 scripts, which are tracked under `.planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/`.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `packages/react/src/SeedStanding.ts` (new) | utility (pure table step) | transform | `packages/core/src/SharedComputation.ts` lines 100-133 (`Standing`, `afterReset`, `afterLastLeave`) | exact (table form) |
| `packages/react/src/SeededQuestion.ts` (mod) | atom / service | event-driven (reactivity) | itself, lines 76-95 and 192-240 | self |
| `packages/react/test/SeedStanding.test.ts` (new) | test | transform | `packages/react/test/DecisionOutcome.test.ts` | exact |
| `packages/react/test/SeededQuestion.test.ts` (mod) | test | event-driven | itself, lines 1-125 | self |
| `packages/react/test/QadiProvider.seed.test.tsx` (mod) | test | request-response (render) | itself, lines 1-110 | self |
| `stryker.react.mjs` (mod) | config | batch | itself, header 1-30 and `mutate` 60-67 | self |
| `.planning/phases/QD-103-.../103-mutation.mjs` (new) | script | batch | `.planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-mutation.mjs` | exact |
| `.planning/phases/QD-103-.../103-red-window.mjs` (new, optional) | script | batch | `.../QD-102-.../102-red-window.mjs` | exact |
| `.changeset/react-<slug>.md` (new) | config | none | `.changeset/react-registry-recycled-in-place.md` | exact |
| `spec/*` chain (ADR, INV-QD-022/317, BEH-QD-151/517/152/750 + one new BEH, traceability, README CCR, index.yaml) | doc | none | prior phase's ADR/CCR rows (not mapped; ids from `node scripts/next-id.mjs`) | n/a |

## Pattern Assignments

### `packages/react/src/SeedStanding.ts` (utility, transform)

**Analog:** `packages/core/src/SharedComputation.ts` lines 100-133 (the §5a "table indexed by a tag its own code wrote").

**Closed union, then table whose value type forbids a bad row** (SharedComputation.ts:110-131):
```typescript
type Standing = "Live" | "Superseded" | "Abandoned";

/** A reset: Live becomes Superseded; the other two stand. */
const afterReset: { readonly [S in Standing]: Exclude<Standing, "Live"> } = {
  Live: "Superseded",
  Superseded: "Superseded",
  Abandoned: "Abandoned",
};
```
Used as `entry.standing = afterReset[entry.standing];` (line 498). Copy: a doc comment per type and table that states why a table (a literal assignment would be an unkillable mutant), `readonly [S in X]` row type, no `switch`, no fail-closed row.

For `SeedStanding`, make it `Record<SeedStanding, (obs) => Step>` (one row function per standing, each returning `{ next, announce }`). Only import: `import type { SubjectId } from "@qadi/core";`. Do not export from `packages/react/src/index.ts`. No `AsyncResult` token (`DECISION_READ_BUDGET`). Doc-comment shape per AGENTS.md: one-line summary first, the why (ADR/BEH) after. Relative imports carry `.ts`.

### `packages/react/src/SeededQuestion.ts` (modify)

**Per-registry WeakMap state** (lines 76-95, 192-199). Rename `AnnounceState { announced: boolean }` to `SeedState { standing: SeedStanding }`; keep the "two providers each get their own first answer" doc paragraph:
```typescript
const announceState = new WeakMap<AtomRegistry.AtomRegistry, AnnounceState>();
const announceStateFor = (registry: AtomRegistry.AtomRegistry): AnnounceState => {
  const existing = announceState.get(registry);
  if (existing !== undefined) return existing;
  const created: AnnounceState = { announced: false };   // becomes { standing: "Unclaimed" }
  announceState.set(registry, created);
  return created;
};
```

**`read` shape to rewrite** (lines 201-240). Keep `get.addFinalizer(live());` first, then `get(subject)` (subscribed, D-04), then `const result = get(computed)`, compute `answered = !AsyncResult.isInitial(result)` (the file's one `isInitial`), call the step with `seededIn(get.registry)?.subjectId`, store `next` in `state.standing`, and if `announce` run the existing block (the one `isSuccess` + `isMismatch` + `emitHydration(HydrationEvent.Rechecked({ mismatch }), { mismatch: report })`, lines 218-232). Serve seed only when next standing is not `Spent` and result is Initial:
```typescript
const seeded = state.announced ? undefined : seededIn(get.registry);   // lines 238-239, replaced
return seeded === undefined ? result : AsyncResult.success(seeded);
```
Imports already present in the file (AsyncResult, Option, HydrationEvent, emitHydration, isMismatch); add `import { ... } from "./SeedStanding.ts";`. Rewrite the `:236-237` comment. `seededIn` (lines 161-166) stays, non-subscribing via `registry.getNodes().get(grantAtom)`.

### `packages/react/test/SeedStanding.test.ts` (test, transform)

**Analog:** `packages/react/test/DecisionOutcome.test.ts` (render-free; header comment at lines 1-10 states "test the graph, not the DOM"; imports `@effect/vitest`-free style: `import * as FastCheck from "fast-check"; import { afterEach, describe, expect, it, vi } from "vitest";` at lines 31-32, relative import `from "../src/DecisionOutcome.ts"` at line 33). Copy: header comment naming the rules asserted, a table of rows (one `it` per cell or `it.each`), one `FastCheck.assert(FastCheck.property(...))` for "once Spent, always Spent, never announces". Use `makeSubjectId` from `@qadi/core` for ids. No runtime needed.

### `packages/react/test/SeededQuestion.test.ts` (modify)

**Harness to copy** (lines 1-60): `makeRegistry` + `afterEach` dispose, `questionOf({report, live})` building a keepAlive `subject` atom and calling `makeSeededQuestion({ policy, resource: undefined, runtime, subject, report, live })`, `decisionIn(registry, q)` returning `result.value` only on `isSuccess`:
```typescript
const registry = makeRegistry({ initialValues: [q.seed.hold(allow), [subject, visitor]] });
registry.mount(q.read);
registry.set(subject, visitor);
assert.strictEqual(decisionIn(registry, q), allow);
```
New rows need a never-answering resolver: existing `runtime = Atom.runtime(EvaluationServicesNone)` (line 23) is synchronous, so for rows a-e build a second runtime like `QadiProvider.seed.test.tsx:58-62`: `Atom.runtime(Layer.merge(Layer.merge(EvaluationServicesNone, Layer.succeed(AttributeResolver, { resolve: () => Effect.never })), EvaluationIdLive))` with policy `hasAttribute("standing", eq(literal("good")))`, subjects `makeSubject({ id: "x" })` / `{ id: "y" }`, seed `new SeededAllow({ ..., subjectId: makeSubjectId("x") })` (shape at lines 12-18). Note the existing `allow`/`visitor`/`admin` all use id `u1`; these stay green (same-id keeps the seed).

**The one approved amendment, line 59-71** (owner approved 2026-11-28): change
```typescript
assert.deepStrictEqual(order, ["live", "release", "live after subject"]);
```
to `["live", "release", "live after subject", "release", "live after subject"]`, and update the comment above it (diamond: `read` depends on `subject` directly and through `computed`). Record the amendment in plan, ADR and summary. Row (f) reads `Metric.value(hydrationRechecksTotal)` (never find an id in `Metric.snapshot`; no `"qadi_..."` literal outside a title, `METRIC_ID_LITERAL_BUDGET`). Test titles: plain language, no phase/D/SEED ids (AX-08).

### `packages/react/test/QadiProvider.seed.test.tsx` (modify)

**Harness already there** (lines 51-69): `atomsResolvingBy`, `seededAllow`, `settle`, `turn`, `reader`, `standing` policy:
```typescript
const atomsResolvingBy = (resolve: () => Effect.Effect<unknown>) =>
  makeQadiAtoms(
    Layer.merge(Layer.merge(EvaluationServicesNone, Layer.succeed(AttributeResolver, { resolve })), EvaluationIdLive),
    { onHydrationMismatch: () => {} },
  );
const seededAllow = (atoms) =>
  hydrateDecisions(atoms, dehydrateDecisions([{ policy: standing, decision: serverAllow }]), reader);
```
Test shape (SD2, lines 95-110): `render(<QadiProvider atoms subject initialValues><Can policy pending fallback>allowed</Can></QadiProvider>)`, `await settle()`, `rerender`, `expect(screen.getByText(...))`. New cases (name them SD6/SD7 or plain titles per neighbours): (i) provider `subject={other}` (a `makeSubject({ id: "u2" })`) with the u1 payload, expect `pending`, never `allowed`; (ii) mount for `reader`, rerender to the other subject then back, `await settle()` after each, never `allowed` again. `serverAllow`'s `subjectId` is `u1` already.

### `stryker.react.mjs` (modify)

Header sentence in the existing shape (lines 20-27, e.g. "`RegistryLease.ts` is the one place a provider's registry is recycled, so a surviving mutant there is ... (ADR-QD-195)."): add "`SeedStanding.ts` is the one place a seed is spent, so a surviving mutant there is a seed shown to another subject or brought back (ADR-QD-<new>)." Update the opening list (lines 2-4) and the covering-tests list (lines 36-39) to add `SeedStanding.test.ts`. Append to `mutate` (lines 60-67):
```javascript
    "packages/react/src/RegistryOwner.ts",
    "packages/react/src/SeedStanding.ts",
```
`SeededQuestion.ts` is not added.

### `103-mutation.mjs` (script, batch)

**Analog:** `.planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-mutation.mjs`. Copy whole, changing: `102` to `103` in names/messages and the output file `103-mutation-${which}.json`; `GROUPS` to
```javascript
const GROUPS = [{
  report: "reports/mutation-react/mutation.json",
  files: ["packages/react/src/SeededQuestion.ts"],   // plus any other src file the plan touches with code
}];
```
header invocation to `pnpm exec stryker run stryker.react.mjs --ignorePatterns .claude --mutate packages/react/src/SeededQuestion.ts < /dev/null`. Keep: `measure` (refuses a report with files outside/missing from the group), `record base` refusing a dirty `git status --porcelain -- packages` and writing `phase_base`, `record close` writing `close_head`, `compare` exiting 1 when close score is below base (lines 24-97). The new `SeedStanding.ts` is not in the base (it is new); measure it separately at close via the plain `stryker run stryker.react.mjs` with floor "no Survived, no NoCoverage".

### `103-red-window.mjs` (optional)

**Analog:** `102-red-window.mjs` (lines 1-60 read): a `WINDOW` map `{ key: { file, describe, closedBy } }`, `check(report, opened)` over a vitest JSON report (fails on LOAD FAILURE, NO TESTS, or a failing test outside an opened describe), `--open`, `--self-test`. Keep the structure; point `WINDOW` at the new `SeededQuestion.test.ts` / `QadiProvider.seed.test.tsx` RED describes and `closedBy: "103-03"` (wiring plan).

### `.changeset/react-<slug>.md`

**Analog:** `.changeset/react-registry-recycled-in-place.md` (full text):
```markdown
---
"@qadi/react": patch
---

A `QadiProvider` hidden by an `<Activity>` ... no longer throws `registry is disposed`. ...
```
One file, e.g. `.changeset/react-seed-never-shown-to-another-subject.md`, `"@qadi/react": patch`, one paragraph: a seed is no longer shown to another subject or after a logout, and once spent never returns.

## Shared Patterns

### Seed standing rule and state per registry
**Source:** `packages/react/src/SeededQuestion.ts:192-199` plus `SeedStanding.ts` table. Applies to `read` only. A recycle keeps the registry object, so the `WeakMap` keeps `Spent` (D-07); no clearing code.

### Budgeted `AsyncResult` reads
`SeededQuestion.ts` keeps exactly one `AsyncResult.isInitial` and one `AsyncResult.isSuccess` (`DECISION_READ_BUDGET`, `scripts/check-house-style.mjs:642-652`). `SeedStanding.ts` takes the already-derived `answered` boolean.

### House style (AGENTS.md)
Namespace `effect/*` imports, `.ts` relative extensions, `import type` for types, no `as`/`!`/`any`, no `switch`, no `Date.now`/`console`, no node built-ins in `src`. Test titles carry no phase/requirement ids. Placeholder ids are forbidden; reserve with `node scripts/next-id.mjs` (one ADR, one CCR, one BEH).

## No Analog Found

None for code. Spec text (ADR, INV restatements, BEH rows) was not pattern-mapped; the planner should copy the format of the highest existing ADR (ADR-QD-216), CCR-QD-495 and BEH-QD-844 in `spec/`.

## Metadata

**Analog search scope:** `packages/react/src`, `packages/react/test`, `packages/core/src/SharedComputation.ts`, `stryker.react.mjs`, `.changeset`, `.planning/phases/QD-102-*`.
**Files read:** SeededQuestion.ts (60-245), SeededQuestion.test.ts (1-125), QadiProvider.seed.test.tsx (1-110), DecisionOutcome.test.ts (1-40), SharedComputation.ts (100-135), stryker.react.mjs, 102-mutation.mjs, 102-red-window.mjs (1-60), two changesets.
**Extraction date:** 2026-11-28
