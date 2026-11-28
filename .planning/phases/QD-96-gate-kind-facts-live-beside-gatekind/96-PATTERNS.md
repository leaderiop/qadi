# Phase 96: Gate-kind facts live beside `GateKind` - Pattern Map

**Mapped:** 2026-11-28
**Files analyzed:** 22 new/modified
**Analogs found:** 21 / 22 (all analog paths verified git-tracked: `scripts/check-house-style.mjs`, `packages/react/src/GateWriter.ts`; phase-95 files are tracked under `.planning/phases/`)

Line numbers are at HEAD `62ac160b` (react src unchanged since `b328166b`); the planner re-reads at the phase base.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `packages/react/src/GateWriter.ts` (add `KindFacts`, `KIND_FACTS`; drop `wraps`; edit `sameIdentity`, `reconcile`) | model/config (closed record) + service (reconcile) | transform | `packages/react/src/useGate.ts` 41-62 (the table being moved) | exact (it is the source) |
| `packages/react/src/useGate.ts` (import record, delete table, drop `wraps` from identity literal) | hook | request-response | itself, lines 28-62, 210-251 | exact |
| `packages/react/test/GateWriter.reconcile.test.ts` (2 new kind-change `it`s, element table, 3 retargeted rows, `changes` entry deleted) | test | event-driven (register log) | itself (`identity({...})` helper, `changes` table 334-339) | exact |
| `packages/react/test/GateWriter.reconcile.tst.ts` (drop `wraps` from literals, retarget `keyof` pin, add `wraps` negative) | test (type) | n/a | itself 63-90 | exact |
| `packages/react/test/GateWriter.test.tsx` (`identityFor` loses `wraps: false`, line 27) | test | request-response | itself | exact |
| `packages/react/test/GateKindFacts.tst.ts` (new) | test (type pins) | n/a | `packages/react/test/DeveloperSignals.tst.ts` 49-53 (`keyof typeof SIGNALS` both-ways pin) | role-match |
| `packages/react/test/GateKindFacts.test.ts` (new, one golden) | test | transform | `GateWriter.kinds.test.tsx` (the 8-kind table) | role-match |
| `scripts/check-house-style.mjs` (`react-free-write-side` RULES entry, `[rule-file-missing]`) | config/gate | batch | `no-port-span-key-literals`, lines 333-355 | exact |
| `AGENTS.md` §13 (one sentence) | doc | n/a | §6 `no-ambient-console` row (395), §13 bullets | role-match |
| `.changeset/react-gate-kind-facts-beside-gate-kind.md` | config | n/a | `.changeset/devtools-configure-prologue-owns-held-input.md` | exact |
| `96-check.mjs` | tooling | batch | `95-check.mjs` (3242 lines) | exact |
| `96-earlier-checks.mjs` | tooling | batch | `95-earlier-checks.mjs` (1087) | exact |
| `96-mutation.mjs` | tooling | batch | `95-mutation.mjs` (1225) | exact |
| `96-ROWS.md` | ledger | n/a | `95-ROWS.md` | exact |
| `96-RED-EVIDENCE.md` | ledger | n/a | `95-RED-EVIDENCE.md` (545) | exact |
| `96-COMMITS.md` | ledger | n/a | `95-COMMITS.md` | exact |
| `96-01-PLAN.md` commit-subject table | plan | n/a | `95-01-PLAN.md` 149-187 | exact |
| `96-surface-base.json`, `96-mutation-base/close.json`, `96-coverage-base/close.json` | data | n/a | `95-*.json` | exact |
| `spec/decisions/209-*.md` + `index.yaml`, notes on ADR 186/140/111/053 | spec | n/a | `spec/decisions/208-the-configure-prologue-owns-the-held-input.md` | exact |
| `spec/behaviors/09-react.md`, `spec/invariants.md`, `spec/traceability.md`, `spec/README.md` | spec | n/a | Phase 95's records commit (95-17/18 rows) | exact |

## Pattern Assignments

### `packages/react/src/GateWriter.ts` + `useGate.ts` (the record move)

**Analog (source to move):** `packages/react/src/useGate.ts` lines 41-62.

```ts
/** What each kind is, stated once. ... A `Record` over {@link GateKind}, so a ninth kind fails to
 *  compile until both are decided. */
const KIND_FACTS: Readonly<
  Record<GateKind, { readonly wraps: boolean; readonly grouped: boolean }>
> = {
  Can: { wraps: true, grouped: false },
  Cannot: { wraps: true, grouped: false },
  useCan: { wraps: false, grouped: false },
  useDecision: { wraps: false, grouped: false },
  useDecisionSuspense: { wraps: false, grouped: false },
  usePolicies: { wraps: false, grouped: true },
  useProjected: { wraps: false, grouped: false },
  // useQuestions row follows (grouped: true)
};
```

Target shape (D-11): `export interface KindFacts { readonly wraps: boolean; readonly grouped: boolean }` then `export const KIND_FACTS: Readonly<Record<GateKind, KindFacts>> = {...}` right after `GateKind` (GateWriter.ts 32-40). Eight literal rows, no helper, no `Partial`, no `satisfies`. Doc shape: one-line summary, then why. The one "only `Can` and `Cannot` wrap" sentence goes on `KindFacts.wraps`.

**Imports after the move** (`useGate.ts` 35-36 today):
```ts
import { reconcile } from "./GateWriter.ts";
import type { GateKind, GateWanted, GateWriter, Registered } from "./GateWriter.ts";
```
Add `KIND_FACTS` to the value import. Barrel (`src/index.ts` 23-30) is untouched: it names `makeGateRegistry` and the type group only, so `KIND_FACTS`/`KindFacts` stay out.

**Derive wraps** (`GateWriter.ts` ~300-323, 388): delete `readonly wraps: boolean;` from `GateIdentity`; change `sameIdentity` to
```ts
a.kind === b.kind && a.atom === b.atom && a.marker === b.marker
```
(update its doc: names `kind`, `atom`, `marker`; wrap fact is `KIND_FACTS[kind].wraps`, so no term). In `reconcile` replace
```ts
element: identity.wraps ? (identity.marker.current ?? undefined) : undefined,
```
with `KIND_FACTS[identity.kind].wraps ? (...) : undefined`, keeping the `?? undefined` comment. In `useGates` keep `const { wraps, grouped } = KIND_FACTS[kind]` (line ~210) and delete the `wraps,` line from the identity literal (~251). Direct index, no accessor, no `Object.hasOwn` (AGENTS §5a third dispatch form: table indexed by a tag the code wrote).

### `packages/react/test/GateKindFacts.tst.ts` (type pins)

**Analog:** `packages/react/test/DeveloperSignals.tst.ts` 49-53 (and header doc shape lines 1-12):
```ts
test("the table has one row per developer signal, written out", () => {
  expect<keyof typeof SIGNALS>().type.toBe<Tags>();
  expect<SignalTag>().type.toBe<Tags>();
});
```
Also `GateWriter.reconcile.tst.ts` 85-90 for the `keyof` style and its `@ts-expect-error` twin convention (negative beside an accepted twin; header lines 1-12 explain the twice-checked directive). Use `toBe` plus `toBeAssignableTo` each way for "both ways". Negatives on plain-value subjects only (no `not.toBeCallableWith`), so `NOT_CALLABLE_PIN_BUDGET` stays unchanged. Other `keyof typeof` precedents: `core/test/Errors.tst.ts`, `LeafNeeds.tst.ts`, `SinkRecord.tst.ts`.

### `GateWriter.reconcile.tst.ts` retarget (lines 80-90)

```ts
test("GateIdentity, GateWanted and Registered hold exactly their fields", () => {
  expect<keyof GateIdentity>().type.toBe<
    "kind" | "atom" | "wraps" | "policy" | "resource" | "marker"   // drop "wraps"
  >();
  expect<keyof GateWanted>().type.toBe<"identity" | "state">();
  expect<keyof Registered>().type.toBe<"identity" | "handle">();
});
```
Same title kept. Remove `wraps: true` from the literals at 63 and 75 (else TS2353 and unused-directive TS2578 at 79); add a "a GateIdentity literal with a wraps is refused" `@ts-expect-error` negative with the accepted twin being the same literal minus `wraps`.

### `GateWriter.reconcile.test.ts` (new rows)

Analog is the file itself: default `identity()` helper at 52-59 (`{ kind: "useCan", atom: {}, wraps: false, ... }`; drop `wraps`), element rows at 135/142/150, `changes` table at 334-339 and its title at 343-344. New `it`s copy the `changes`-row body: build two identities with `identity({ kind: "Can" })`, reconcile a two-entry map, assert the literal log `["unregister","a"], ["update","b","Pending"], ["register","a","Pending",undefined]` and the sibling's `Registered` kept by reference. Element table: new `describe("reconcile: the element by kind")` over the test's own literal list of eight kinds (`true` for `Can`/`Cannot`). Titles carry no ids (D-04).

### `GateKindFacts.test.ts` (golden)

**Analog:** `GateWriter.kinds.test.tsx` (one table of eight kinds asserting facts as literals). Single `expect(KIND_FACTS).toStrictEqual({ ...eight literal rows })`; literals typed by hand, never computed from the record. `KIND_FACTS` named once in this file (D-21 `literals` mode).

### `scripts/check-house-style.mjs` (`react-free-write-side`)

**Analog:** `no-port-span-key-literals`, lines 333-355 (a `files`-scoped, `raw: true`, zero-allowed RULES entry; long `//` comment states the why; the engine at 1505-1522 skips when `rule.files` lacks the file).

```js
{
  id: "no-port-span-key-literals",
  // ...why comment...
  files: ["packages/core/src/PortAccess.ts", /* ... */],
  skipLineComments: true,
  re: /["'`]qadi\.[a-z_]+["'`]/,
  message: "...",
  raw: true,
},
```
New entry: `files: ["packages/react/src/GateWriter.ts"]`, `skipLineComments: true`, `raw: true`, `re` matching `from`/`import` of `react`, `react-dom`, `@effect/atom-react` (optional subpath, any quote form; side-effect `import "react-dom/client"` and dynamic `import("...")` forms too, per D-15). Message names ADR-QD-140. `[rule-file-missing]`: no analog; add a loop over `RULES[].files` that fails when a listed file does not exist (the engine at 1514 silently `continue`s today). Place it beside the other bracketed-id checks near the RULES loop.

**AGENTS.md:** add the one sentence to §13 as a bullet; style analog is the `no-ambient-console` mention in §6 (line 395, "enforced by `<rule-id>` (ADR-...)"). No budget table (plain rule).

### `.changeset/react-gate-kind-facts-beside-gate-kind.md`

**Analog** `.changeset/devtools-configure-prologue-owns-held-input.md`:
```md
---
"@qadi/devtools": patch
---

No export changes. The devtools feeds' configure prologue holds ... 
```
Use `"@qadi/react": patch`, "No export changes." plus one sentence (D-38).

### Phase tooling (`96-check.mjs`, `96-earlier-checks.mjs`, `96-mutation.mjs`, ledgers)

Copy from the Phase 95 files in `.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/`:
- `95-check.mjs`: shared modes (`base`, `commit`, `unchanged`, `trailers`, `stray`, `scratch`, `variant`, `seen-failing`, `evidence`, `scan-ids`, `scan-forbidden`, `proof`, `circular --record --clone`, `rows`, `changesets`, `records`, `close`, `--self-test`); rewrite phase modes (`net-held`, `base-pins-held`, `literals`, `shape`, `comments`, `rule`, `barrel`, `stryker`).
- `95-earlier-checks.mjs`: extend ledger to Phase 95; three computed rows move (86/91 pinned checks on `GateWriter.reconcile.tst.ts`).
- `95-mutation.mjs`: trim; point `mutate` at `GateWriter.ts` + `useGate.ts` in a scratch config, add static-on pass; `stryker.react.mjs` untouched.
- `95-ROWS.md` format: `| <file> | <base title> | <fate> | <target or reason> |`, fates `open/kept/retargeted/renamed/moved/deleted`, plus an `added` heading.
- `95-COMMITS.md` block format: `## <sha> <subject>` then `- typecheck|build|house-style|vitest|tstyche|api-surface|surface-snapshot|surface-compare|circular: exit N | <last line>`. Phase 96 swaps in `vitest --project react` and `pnpm test:tstyche packages/react`; circular expects 244 files.
- `95-RED-EVIDENCE.md`: variant + failing text per check.
- `95-01-PLAN.md` lines 149-187: commit-subject table, columns `Plan | Subject | Paths (exactly)`, `<D>` abbreviation for the phase dir, optional-path rows for review-fix madge verdicts (`docs(NN-NN): record the review fixes' madge verdicts`) and re-take row (`docs(NN-NN): re-take the measures after the review`) present from the first plan. Phase 96 order per D-31: base rows, standing rule, facts beside the kind, wraps derived, changeset, records, close.

### Spec records

**Analog:** ADR-QD-208 (`spec/decisions/208-the-configure-prologue-owns-the-held-input.md`) for the new ADR-QD-209 and its Status line ("Accepted - amends ... ; keeps ..."), `spec/decisions/index.yaml` row, and the two note shapes of D-06. Phase 95's records rows (95-17, 95-18 in the commit table) show which files each commit stages.

## Shared Patterns

- **Package-private names:** import named from `./GateWriter.ts` with `.ts` extensions; `import type` for type-only (AGENTS §1). No namespace import of local modules.
- **Closed record, direct index:** AGENTS §5a third dispatch form; precedent `FieldLattice.ts` law table, `DeveloperSignals.ts` `SIGNALS`.
- **Forbidden on added lines:** `as`, `!`, `any`, `switch`, `Record<string, unknown>`, module-scope `let` (AGENTS §6; mapped by `scan-forbidden`).
- **Doc-comment shape:** one-line summary, rationale after.
- **Staging:** stage paths by name; never `.planning/config.json`, `README.md`, `.agents/`, `.codex/`, `*.iter*.md`, `.planning/milestones/`.

## No Analog Found

| File | Role | Reason |
|---|---|---|
| `[rule-file-missing]` check in `check-house-style.mjs` | gate | No existing check that a `RULES[].files` entry exists; the engine skips silently (line 1514). Write fresh, modelled on the file's other bracketed-id failures. |

## Metadata

**Analog search scope:** `packages/react/src`, `packages/react/test`, `scripts/check-house-style.mjs`, `AGENTS.md`, `.changeset/`, phase-95 directory.
**Not fully read:** the three 95 tooling scripts (copied wholesale, sizes only); ADR-208 and Phase 95 record commits (named, not excerpted).
**Note:** `packages/react/test/GateWriter.useGates.test.tsx` exists, is in the D-21 net, and does not mention `wraps` (grep clean).
**Pattern extraction date:** 2026-11-28
