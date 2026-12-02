# Architecture Patterns: v1.15 Effect UI Binding

**Domain:** Effect-native authorization library (pnpm monorepo) gaining a second UI binding
**Researched:** 2026-12-02
**Scope:** how the settled design (`.planning/milestones/v1.15-CONTEXT.md`) integrates with the code that exists. No design decision is reopened.
**Confidence:** HIGH for every repo fact (read from source, file:line). MEDIUM for `effect@4.2.0` API shape (names taken from the context file and spot-checked in the unpacked package). Items marked **DECISION** are integration gaps the design does not cover.

Phase numbers follow `.planning/PROJECT.md`: 115 Effect 4.2, 116 Core, 117 HTTP, 118 Binding, 119 Example.

---

## 0. Findings that change the plan (read first)

These are things the context file does not mention and a planner would hit mid-phase. Ordered by blast radius.

### F-A. `DecisionOutcome` already exists in `@qadi/core` and means something else (blocks Phase 116)

`packages/core/src/DecisionRecord.ts:59` declares `export type DecisionOutcome = Decided | Failed` (the sink record's outcome). `packages/core/src/index.ts:115` exports it. The name `DecisionOutcome` that moves from react (`packages/react/src/DecisionOutcome.ts:76` type, `:85` `Data.taggedEnum` const) is a second, unrelated type with a value half. Two exports of one name from one barrel do not compile.

Importers of the **sink** `DecisionOutcome` (the ones a rename touches):
- core src: `DecisionRecord.ts:59,71`, `SinkCodec.ts:63,186,254-264`, `SinkEmit.ts:19,87`, `index.ts:115`; bench `packages/core/bench/SinkRecord.bench.ts`.
- core tests: `DecisionSink.test.ts`, `SinkRecord.tst.ts`.
- devtools src: `model/Verdict.ts:20,82`, `model/SimulationSession.ts:47,99`, `model/Replay.ts:25,137,150`, `model/Inspect.ts:34`, `model/WhatIf.ts`, `model/Simulation.ts`, `react/Simulator.tsx`.
- devtools tests: `SimulationSource`, `Simulation`, `WhatIf`, `ReviewSimulationConformance`, `Replay`, `Capture` (all `test/model/`), `test/react/WhatIfTable.test.tsx`.
- features: `features/features/devtools-simulator/devtools-simulator.steps.test.ts:52,176,213-217`.
- `SinkCodec.ts:186` has a module-private `const outcomeOf` for the wire. It is not exported, so it does not collide with the moved public `outcomeOf`, but rename it in the same pass so grep stays honest.

**Recommendation:** rename the sink type (`Decided | Failed`) to `EvaluationOutcome`. That keeps every name in the owner's settled design (`DecisionOutcome<E>`, `outcomeOf<E>`, `gate`, `decisionAt`) and costs one mechanical, type-checked commit (about 25 files, no behaviour). Do it as Phase 116 plan 1, before any move, so the moves land on a clean namespace. Breaking, which the owner allows. Record in the ADR that amends 017/093.

### F-B. The covered re-check collides with ADR-QD-218's pending-subject window in `@qadi/react` (decision needed in Phase 116)

The new rule: `outcomeOf` reads a *waiting* result whose value is a server seed as the seed's verdict. The design says "only safe with `dropPrevious`". `@qadi/react` has no `dropPrevious`: an atom keeps its previous value across a subject change.

- `packages/react/src/DecisionOutcome.ts:155-156` `awaitingSubject(result, pending)` marks a settled result `AsyncResult.waiting(result)` while the registry still holds the previous subject, so `outcomeOf` reads `Rechecking` (ADR-QD-218). If the held value is a `Success(SeededAllow)` from the **previous** subject and `outcomeOf` now reads waiting seeds as their verdict, the new subject sees `Allowed` for one render. That is the exact over-permission ADR-QD-217/218 exist to prevent.
- Tests that pin the old rule and will go red by design: `packages/react/test/DecisionOutcome.test.ts:267` ("never reads a waiting result as an answer"), `:364-368` ("reads Pending for a first ask and Rechecking for anything else while pending"), the table rows at `:186-193`, and likely `HydrationConformance.test.ts`, `Hydration.lifetime.test.ts`, `QadiProvider.pending.test.tsx`.

The context file lists ADR-QD-218 among the ADRs to amend, so the owner expects a change here. The plan must say how the two compose. Smallest composition that keeps ADR-218 intact: `awaitingSubject` (stays in react) must not mark a `Success(seed)` as a plain waiting success. It must either drop the seed (map to `AsyncResult.waiting(AsyncResult.initial())`, reads `Pending`, fail-closed) or the covered rule must be keyed so a pending-subject mark opts out. Per the standing memory rule, changing a RED regression expectation needs the owner's approval once; the property tests at `:267` and `:364` are such expectations.

### F-C. The Decision-to-seed projection (`VERDICTS` table) must move with the seeds, or the new wire duplicates ADR-QD-157

`packages/react/src/HydrationEngine.ts:343-386` holds the closed `VERDICTS` table (`entry`, `seed`, `claim` rows per verdict), `:479` `rebuild`, `:497` `entryAgrees` (INV-QD-170: a disclosed trace must agree with the claimed verdict). The context says `ClientDecisionWire` is "built from existing fields" and `Schema.decodeTo` the classes. Without extracting that table, effect-ui's server role needs its own Decision-to-seed mapping and its own agreement check: the second-copy defect AGENTS.md section 7 exists to prevent.

**Recommendation:** extract the row table and the agreement rule from `HydrationEngine.ts` into core's moved `SeededDecision.ts` (or the new `ClientDecisionWire.ts`). React's engine and effect-ui both call it. This is the single biggest hidden cost of "move SeededAllow/SeededDeny".

### F-D. `decisionsRoute` needs a wire envelope in core, or `@qadi/http` stops being an adapter

The precedent is the port routes: the question codec, the reply union and the answering logic are core's (`packages/core/src/PortRemote.ts:1-30`, `PortWire.ts`), `PortRoutes.ts:1-18` says "Only an adapter... this module speaks HTTP and nothing else (ADR-QD-036)", and the client half in `RemotePorts.ts` builds only a `send`. The context lists three codecs (`ResourceWire`, `AuthSubjectWire`, `ClientDecisionWire`) but not the batch request/reply envelope (`{ policy: PolicyRefWire, resources: ResourceWire[] }[]` to per-row result or refusal) nor the shared route path.

**Recommendation:** add a fourth core module for the envelope (suggested name `DecisionsWire.ts`: request, reply, closed refusal union, `DECISIONS_ROUTE_PATH`) plus the server-side answering function (`answerDecisions(catalog)(body)`, never fails, mirrors `answerRemotely`). `decisionsRoute` in http and `remoteEvaluation` in effect-ui are then two adapters at that seam, exactly as `PortRoutes.ts` and `RemotePorts.ts` are. Keeping the path in core means effect-ui does not depend on `@qadi/http` (a server package) just to spell a URL.

### F-E. `definePolicies` content hash: sync or Effect

`Policy.toJson`/`toJsonValue` are `Schema.encodeEffect` (`packages/core/src/Policy.ts:977,1046`), and `effect/crypto` digests are async (WebCrypto). "Hash computed once per policy object" and a typed sync `ref(name)` imply a sync hash. **Recommendation:** hash `canonicalKey(policy)` text (`PortKey.ts:504`, sync, deterministic, stack-safe) with `effect/Hash`'s `Hash.string` (sync, 32-bit), memoised in a module-scope `const WeakMap<Policy, string>` (precedent: `Policy.ts:1384` `depthMemo`; a `const` is not counted by `MODULE_STATE_BUDGET`). 32 bits is enough because the hash detects client/server catalog drift and authenticates nothing: the server always resolves a ref to its own policy and a mismatch fails closed. If the planner wants cryptographic strength, `definePolicies` becomes an Effect needing the `Digest` service, which contradicts the settled sync API. Flag to the owner rather than deciding silently.

### F-F. Where `SubjectState` lives

`@qadi/testing` gets `subjectState` (context: "`makeSeededAllow`, `makeSeededDeny`, `subjectState`"), but `SubjectState` is declared in effect-ui, and testing cannot depend on effect-ui (effect-ui's tests depend on testing; `packages/testing/package.json` depends only on core). **Recommendation:** testing's `subjectState` returns the structural object (`{ key, subject: Option<Redacted<AuthSubject>> }`, all core/effect types); effect-ui pins equality with a tstyche `expect<ReturnType<typeof subjectState>>().type.toBe<SubjectState>()` (effect-ui devDepends on testing, as http does).

### F-G. Remaining small ones

- `Hydration.tst.ts` mixes moved pins (`ClientDecision` union, `isAllowed` rejects it, `permits`, seed-field constructor input, lines 44-58 and 106+) and staying pins (`dehydrateDecisions`, `HydrationDrop`). Split it. The negative pin `expect(isAllowed).type.not.toBeCallableWith(anyDecision)` moves with its positive twin to `packages/core/test/SeededDecision.tst.ts`, so `NOT_CALLABLE_PIN_BUDGET` row `packages/react/test/Hydration.tst.ts` (`scripts/check-house-style.mjs:1024`, callable 1) moves to a core row, and AGENTS.md section 6's table row moves with it, in the same commit.
- `check-house-style.mjs:1631` matches a rule's `files` by exact path (`rule.files.includes(rel)`). The effect-ui import-list rule covers a whole directory, so the rule engine needs a prefix form (or the rule is its own block like the barrel check) plus a planted self-test like `react-free-write-side` (`:3880-3905`).
- A new public package must start at the fixed-group version (`0.12.0`, `scripts/check-publish-status.mjs` `[fixed-group]`) and join `.changeset/config.json`'s `fixed` array.

---

## 1. Recommended architecture

### Package graph after the milestone

```
                          @qadi/core  (hub; effect peer ^4.0.0)
   ┌──────────┬───────────┬────┴─────┬───────────┬────────────┐
   │          │           │          │           │            │
@qadi/react  @qadi/http  @qadi/testing  ... (audit, devtools, promise, predicate-*)
(atoms,       (decisionsRoute          (+ makeSeededAllow,
 hooks)        beside port routes)       makeSeededDeny, subjectState)
   │
   └── imports moved names from @qadi/core (no longer exports them)

@qadi/effect-ui  (NEW; peer effect ~4.2.0 via catalog peerUi)
   depends on: @qadi/core (workspace:^)   devDeps: @qadi/testing
   imports of effect: effect/ui and effect/ui/testing only among ui subpaths
   does NOT depend on @qadi/http, @qadi/react

examples/effect-ui-*  (NEW, private; imports effect/ui/html, @qadi/http, @qadi/effect-ui)
```

### Layering inside core after the milestone

```
leaf       SeededDecision.ts   (moved; classes, ClientDecision, permits, isSeeded, disclosure + seed field structs)
leaf       DecisionOutcome.ts  (moved; AsyncResult read; outcomeOf<E>, currentDecision)   <- first effect/reactivity import
           PolicyCatalog.ts    (new)   SubjectKey.ts (new)   ResourceProjection.ts (new)
wire       ClientDecisionWire.ts, AuthSubjectWire.ts, ResourceWire.ts, DecisionsWire.ts  (new; Schema, strict decode via untrustedDecoder)
evaluate   decideEach (beside decide/check or in a ResourceSet.ts mirroring SubjectSet.ts)
```

### Component boundaries

| Component | Responsibility | Communicates with |
|-----------|---------------|-------------------|
| `@qadi/core` `SeededDecision.ts` | what a server-rendered decision is on a client (seed classes, `ClientDecision`, `permits`) | `DecisionWire.ts`, `Decision.ts`; read by `DecisionOutcome.ts`, react, effect-ui |
| `@qadi/core` `DecisionOutcome.ts` | the one read of a decision result (five outcomes; covered re-check) | `effect/reactivity/AsyncResult`, `SeededDecision.ts` |
| `@qadi/core` `PolicyCatalog.ts` | name to policy; `name#hash` references; fail-closed resolve | `Policy.ts`, `PortKey.ts` (canonical text) |
| `@qadi/core` `SubjectKey.ts` | `id#digest` of the whole subject, optionally keyed | `AuthSubject.ts`, `PortKey.ts`, `effect/crypto` |
| `@qadi/core` `ResourceProjection.ts` | which resource paths a policy reads | `LeafNeeds.ts` (`LEAF_NEEDS`), `Matcher.ts`, `Policy.ts` (`foldPolicyCases`) |
| `@qadi/core` wire modules | JSON forms for subject, resource, client decision, batch envelope | `UntrustedDecode.ts`, `DecisionWire.ts` |
| `@qadi/core` `decideEach` | evaluate one policy over many resources, per-row `Result`, never fails | `evaluate` (`Evaluate.ts`), `CurrentSubject` |
| `@qadi/http` `decisionsRoute` | HTTP adapter: session subject in, `answerDecisions` out, `no-store` | `enforceSubject` (`AuthorizeRequest.ts`), core envelope |
| `@qadi/react` | atoms/hooks; keeps `subjectPending`/`awaitingSubject`; reads moved names from core | `@qadi/core` |
| `@qadi/effect-ui` | Query, layer, asking, reading, headless Can/Cannot, page state | `@qadi/core`, `effect/ui` |

---

## 2. Question 1: the moves from `@qadi/react` to `@qadi/core`

### 2.1 Per-name table

All current files are in `packages/react/src`. "Importers" = every other file that names it. Tests that import by relative path (`../src/...`) move or are rewritten to import from `@qadi/core`.

| Name | Current file:line | Importers: src | Importers: tests | Importers: examples / features / docs | Must move with it |
|------|-------------------|----------------|------------------|----------------------------------------|-------------------|
| `DecisionResult` | `DecisionOutcome.ts:63` | `hooks.ts:14`, `useGate.ts:33`, `QadiAtoms.ts:29`, `index.ts:19` | `QadiProvider.pending.test.tsx`, `GateWriter.useGates.test.tsx:35`, `DecisionOutcome.test.ts:40`, `DecisionOutcome.tst.ts:12`, `hooks.rerender.test.tsx:35`, `v4-reactivity-smoke.test.ts`, `Hydration.test.ts:38` | website `docs/packages/react/hooks.md`, `scripts/check-house-style.mjs` (comments) | needs `ClientDecision`, `EvaluationError` (already core). Becomes `DecisionResult<E = EvaluationError>` |
| `DecisionOutcome` (type + `Data.taggedEnum` const) | `DecisionOutcome.ts:76,85` | `useGate.ts:33`, `components.tsx:13` (`$match` at `:141`), `index.ts:18` | `DecisionOutcome.test.ts:40`, `.tst.ts:12`, `GateWriter.useGates.test.tsx`, `hooks.test.tsx`, `hooks.rerender.test.tsx`, `HydrationConformance.test.ts`, `surface.test.ts:22` | website `hooks.md:84`, `concepts/hydration-reactivity.md:67`, `spec/appendices/react-integration.md:172`, `spec/behaviors/09-react.md:198`, `packages/react/README.md:53` | **collides with core's sink `DecisionOutcome` (F-A)**. Generic `<E>` needs `Data.TaggedEnum.WithGenerics<1>`; `Failed: { cause: Cause<E> }`. `GateWriter.ts:97` doc names the `GateState` tie, which `DecisionOutcome.tst.ts` pins both ways (both sides now in core) |
| `outcomeOf` | `DecisionOutcome.ts:128-129` | `useGate.ts:34`, `index.ts:18` (`hooks.ts`/`components.tsx` only in comments) | `HydrationConformance.test.ts:55`, `GateWriter.useGates.test.tsx:36`, `hooks.rerender.test.tsx:36`, `DecisionOutcome.test.ts`, `.tst.ts`, `QadiProvider.pending.test.tsx`, `hooks.test.tsx`, `GateRegistry.test.tsx`, `surface.test.ts:33`; core: `MissingResourceName.test.ts`; audit: `AdmissionOrder.characterisation.test.ts`; devtools: `remedyAgreement.ts`, `RemedySignatureConformance`, `RemedyActedConformance` (these three name a *different* `outcomeOf`: verify, likely only a word hit) | `examples/nextjs-newsroom/src/client/Guards.tsx:13,38`; website `hooks.md:84`, `hydration-reactivity.md:67`; `spec/appendices/react-integration.md:172` | `AsyncResult`, `SeededDecision.ts` (verdict `Match`), the five-outcome table |
| `currentDecision` | `DecisionOutcome.ts:169` | `index.ts:18` | `HydrationConformance`, `Hydration.lifetime`, `hooks.test.tsx`, `DecisionOutcome.test/.tst`, `HydrationPayload`, `HydrationCounts`, `v4-reactivity-smoke`, `DeveloperSignalReporters.test.tsx`, `Hydration.test.ts:39`, `surface.test.ts:27` | `examples/nextjs-newsroom/src/client/Invalidation.tsx:16,23`, `app/edge/invalidate/page.tsx`, `test/seed.test.tsx:32,58`; website `hydration-reactivity.md:67` | follows `outcomeOf` |
| `ClientDecision` | `SeededDecision.ts:136` | `DecisionOutcome.ts:48`, `SeededQuestion.ts:46`, `hooks.ts:18` (`useDecisionSuspense`, `:63`), `index.ts:62-65` | `DecisionOutcome.test/.tst`, `Hydration.tst.ts` | website `docs/packages/react/hydration.md`, `hooks.md` | `Allow`/`Deny` (core), the two seed classes |
| `SeededAllow`, `SeededDeny` | `SeededDecision.ts:113,121` | `DecisionOutcome.ts` (type), `components.tsx:14,71` (`SeededDeny` in `DeniedNode`), `HydrationEngine.ts:75,376,386`, `index.ts:59` | `HydrationConformance`, `Hydration.lifetime`, `HydrationPlan`, `hooks.test.tsx`, `DecisionOutcome.test/.tst`, `DeveloperSignals.test.ts:22`, `HydrationPayload`, `HydrationEngine.test.ts:27`, `HydrationEvent.test.ts:36`, `SeededQuestion.test.ts:23`, `surface.test.ts:25-26`, `Hydration.tst.ts`, `SeedRecordAgreement.test.ts:47`, `Hydration.test.ts` | `examples/nextjs-newsroom/test/seed.test.tsx:95`, `e2e/ssr.spec.ts:191` (strings), `Divergent.tsx` (comment); website `hydration.md`, `hooks.md`, `reference/upgrading.md:724,733` | `AllowSeedFields` (`:89`), `DenySeedFields` (`:99`), `AllowDisclosure` (`:43`), `DenyDisclosure` (`:55`), `ALLOW_WITHHELD` (`:70`), `DENY_WITHHELD` (`:78`), the `Withheld` struct (`:29`) |
| `permits` | `SeededDecision.ts:165` | `DeveloperSignals.ts:47,97`, `SeededQuestion.ts:47,58`, `index.ts:59` | `DecisionOutcome.test`, `HydrationPayload:36`, `QadiAtoms.test.ts:32`, `SeededQuestion.test.ts:23`, `surface.test.ts:34`, `Hydration.tst.ts:39` | `examples/nextjs-newsroom/src/client/SuspenseDemo.tsx:24,34`; `spec/appendices/react-integration.md:337,411` | `verdictOf` `Match` (`:139`) |
| `isSeeded` | `SeededDecision.ts:168` | `DecisionOutcome.ts`, `components.tsx` (comment `:66`), `index.ts:59` | `hooks.test.tsx`, `HydrationPayload:36`, `HydrationRender.test.tsx`, `QadiProvider.test.tsx`, `surface.test.ts:30`, `SeedRecordAgreement:47`, `Hydration.test.ts:37` | website `hooks.md:168` | `seededOf` `Match` (`:148`) |

Names the context file does not list but that **must** move or be exported by core (react's `HydrationEngine.ts:75` imports them across the package boundary after the move, and imports cross packages only through the root, AGENTS.md section 1/9): `AllowSeedFields`, `DenySeedFields`, `ALLOW_WITHHELD`, `DENY_WITHHELD`, and the `VERDICTS` rows (F-C). Each is a new core public name, so each is a barrel line, an `spec/overview.md` row and (for values) a `surface.test.ts` line. `AllowDisclosure`/`DenyDisclosure` are already public from react; they re-home.

**Stays in react:** `subjectPending` (`DecisionOutcome.ts:142`), `awaitingSubject` (`:155`). They need `subjectsEqual` (`SubjectAtom.ts:97`), which is react-private. `useGate.ts:34` and `hooks.ts:15` keep importing them locally. Shrink `packages/react/src/DecisionOutcome.ts` to those two (keep the file name or rename to `SubjectPending.ts`; the budget row follows the name).

`SeededDecision.ts` is deleted from react. The 10 react src files that import it or `DecisionOutcome.ts` change their import to `@qadi/core` (named import from the root, no namespace import): `components.tsx:13-14`, `hooks.ts:14,18`, `useGate.ts:33-34`, `QadiAtoms.ts:29`, `DeveloperSignals.ts:46-47`, `HydrationEngine.ts:74-75`, `HydrationEvent.ts:79`, `SeededQuestion.ts:46-47`, `DecisionOutcome.ts:47-49`, `index.ts:18-19,59-65`.

### 2.2 Where they land in core

- `packages/core/src/SeededDecision.ts`: the whole react file, verbatim plus the `VERDICTS` table (F-C). Imports `DecisionWire.ts` (`DecisionWireAllow`/`DecisionWireDeny`, already core), `Decision.ts` types, `Identity.ts`. Leaf, no cycle (`pnpm circular` counts type edges; `Errors.ts` does not import it).
- `packages/core/src/DecisionOutcome.ts`: `DecisionResult<E>`, `DecisionOutcome<E>`, `outcomeOf<E>`, `currentDecision`. Imports `effect/reactivity/AsyncResult` (first in core), `SeededDecision.ts`, `type EvaluationError` from `Errors.ts`. The file name is fine once F-A renames the sink type.
- Barrel: two new named groups in `packages/core/src/index.ts` in module-path order (after `DecisionLog.ts`, before `DecisionRecord.ts` alphabetically: `DecisionOutcome.ts` then `DecisionRecord.ts`; `SeededDecision.ts` after `Role.ts` and before `SecurityLabel.ts`? Order is case-sensitive ASCII by path; the `named-barrel` rule will tell). Values then types, names in order.

### 2.3 Does core's first `effect/reactivity` import collide with a rule or budget?

No rule forbids it.
- `grep reactivity scripts/check-house-style.mjs` finds only the planted self-test fixture at `:3880`. `.oxlintrc.json` has no restriction. `tsconfig.base.json:66-70` turns `unstableApiUsage` off. The same `effect` peer range (`catalog:peer`, `^4.0.0`) already serves react's `AsyncResult` use.
- `core/package.json` has `"sideEffects": false`; the barrel stays tree-shakeable. A consumer of core alone (http, audit) now has the `AsyncResult` module in its dependency graph but only bundles it if it reaches the import.
- AGENTS.md section 13 is react-scoped prose ("`@qadi/react` is a binding over `effect/reactivity`"). It stays true; the amendment is to the sentence "Read decisions through `outcomeOf`", which now names core as the home, and to the `DECISION_READ_BUDGET` paragraph.

**Budget rows and gates that change:**

| Gate / budget | File:line | Change |
|---------------|-----------|--------|
| `DECISION_READ_BUDGET` | `check-house-style.mjs:697-710` | `packages/react/src/DecisionOutcome.ts: 3` splits. Today 3 = `AsyncResult.isInitial(` + `result.waiting` (in `outcomeOf`, `:129`) + `AsyncResult.waiting(` (in `awaitingSubject`, `:156`, matched by `\.waiting\b`). After: `packages/core/src/DecisionOutcome.ts: 2 + n` (n = whatever the covered-seed branch reads; count it, do not guess) and the react file `: 1`. `SeededQuestion.ts: 2` unchanged. |
| `DECISION_READ_BUDGET_NAMES` | `:718-721` | core `["outcomeOf"]`, react `["awaitingSubject"]`, `SeededQuestion.ts ["makeSeededQuestion"]` unchanged. The check is a declaration regex `(?:const\|function)\s+name` per file (`:1998-2008`), so the names must be declared where the row says. |
| Scan scope | `:1555-1562` | scans every `packages/*/src` line, so `packages/effect-ui/src` is covered with no edit: `gate`, `decisionAt`, `visibleOf` must read through `outcomeOf` or fail the gate. That is the intended enforcement. |
| Doc-fence trigger | `scripts/lib/raw-decision-read.mjs:31` `IMPORTS_QADI_REACT` | widen to `@qadi/(react\|core\|effect-ui)`. I simulated the widened pattern over every fence in `spec/`, the website docs and package READMEs: **0 hits**, so widening breaks no existing fence. Also reword the header comment (`:7`), the report text (`:101,103`), `check-doc-examples.mjs:38-44`, `check-website-doc-examples.mjs:20`. |
| `surface.test.ts` | `packages/react/test/surface.test.ts:19-45` | remove `DecisionOutcome`, `SeededAllow`, `SeededDeny`, `currentDecision`, `isSeeded`, `outcomeOf`, `permits` from `ROOT_VALUES` (7 lines). |
| `surface.test.ts` | `packages/core/test/surface.test.ts` | add the same 7 plus every new core value (`definePolicies`, `subjectKeyOf`, `resourceKeyProjection`, `decideEach`, the codecs, the extracted seed helpers). |
| Gate 13 `check-api-surface.mjs` | reads `spec/overview.md` | the 7 value rows and 5 type rows (`DecisionResult`, `ClientDecision`, `SeededDecision`, `AllowDisclosure`, `DenyDisclosure`) leave `### @qadi/react` (`overview.md:569-612`, rows `:580-581,598-601`) and enter core's tables. STALE and MISSING both fail until done. |
| `NOT_CALLABLE_PIN_BUDGET` | `check-house-style.mjs:1024` and AGENTS.md section 6 table | `packages/react/test/Hydration.tst.ts` row moves to `packages/core/test/SeededDecision.tst.ts` (F-G). |
| Mutation | `stryker.react.mjs:70-80` `mutate` list; `stryker.config.mjs:81-84` | remove `packages/react/src/DecisionOutcome.ts` (keep only if the shrunken file still carries `awaitingSubject`; keep it, it decides). Core's run mutates `packages/core/src/**/*.ts`, so the moved logic is in core's 80% gate automatically; **its tests must move to core** or every moved mutant survives. `DoD` row 22's prose (`definitions-of-done.md:~row 22`) names the file list and must be edited; `check-dod-table.mjs` checks the command and threshold, not the prose. |
| Coverage | `vitest.config.ts` thresholds | moved code is now under `packages/core/src/**` (95%). It carries its tests with it, so it should hold; verify, because react held it at 90%. |
| Docs gates 9 and 23 | compile fences | files importing moved names from `@qadi/react`: website `hooks.md:84,168`, `concepts/hydration-reactivity.md:67`, `reference/upgrading.md:724,733`, `spec/appendices/react-integration.md:172,337,411`, `spec/behaviors/09-react.md:198`, `packages/react/README.md:53`. Multi-line imports will surface as compile errors; run the gate. |
| `AGENTS.md` | section 13 and section 7 | section 13 "Read decisions through `outcomeOf`" and the `DECISION_READ_BUDGET` paragraph name `@qadi/react`/`DecisionOutcome.ts`; section 7's third bullet (hydration seed fields, ADR-QD-157) names `SeededDecision.ts` as react's. Edit both. Also `unused: GateState` doc in `GateState.ts:3` says "`@qadi/react`'s `GateRenderState` is this type": still true. |
| ADR amends | owner list | 017, 093, 028, 039, 218 (see F-B), 143, 217. |

React consumers outside `packages/`: `examples/nextjs-newsroom/src/client/Guards.tsx:13`, `SuspenseDemo.tsx:24`, `Invalidation.tsx:16`, `test/seed.test.tsx:32` import moved names from `@qadi/react`: change to `@qadi/core` (the example depends on both already, `package.json`). `features/` has no importer of a moved react name (`gate-instances` and `hydration-counts` steps import `@qadi/react` for other names; confirm by typecheck). `packages/devtools` has no dependency on `@qadi/react` (`package.json` lists core and testing only); its `DecisionOutcome` hits are the sink type (F-A).

---

## 3. Question 2: where each new core export lives

### 3.1 `definePolicies` / `PolicyCatalog`

New `packages/core/src/PolicyCatalog.ts`, beside `Policy.ts` (imports `Policy.ts` types and `PortKey.ts`'s `canonicalKey`). It exports `definePolicies`, `PolicyCatalog`, the `PolicyRefWire` schema (`name#hash` string) and a typed `PolicyRef<Name>`.
- `ref(name)`: `Name extends keyof Record`, so an unknown name is a compile error. Returns the string `name#hash`.
- `resolve(ref)`: returns `Option`/`Result`; unknown name or hash mismatch fails closed (the `UnknownPolicy` reason). Own-key lookup only (`Object.hasOwn`, the `FieldLattice.ts` / `UntrustedDecode.ts:204` precedent), so `constructor`/`__proto__` names miss.
- Hash: F-E (sync `Hash.string` over `canonicalKey` text, `WeakMap` memo).
- Style: plain functions and a `Data`/interface record, no `Context.Service` (a catalog is a value passed to `decisionsRoute(catalog)` and `decisionLayer(catalog, ...)`). If a service is wanted for effect-ui, define it there beside its layer.

### 3.2 `subjectKeyOf`

New `packages/core/src/SubjectKey.ts`, beside `AuthSubject.ts`. Text: `requestKey({ id, roles, permissions, attributes })` or `walkKey` under a named bound (`PortKey.ts:309,531`). Its `Set` handling is "the sorted multiset of members' keys" (`PortKey.ts:20-22`), which already gives sorted roles and sorted permissions with no new sorting code, and it refuses unkeyable attributes (functions, cycles, symbols) with a typed `KeyRefusal`, which here must fail closed (no key, no decision). Do **not** hand-roll `JSON.stringify` (the module header lists the collisions that replaced).

Runtime-neutral hashing, no `node:crypto` (and `no-node-builtin-import` would refuse it): **`effect/crypto`, which the installed `effect@4.1.2` already ships** (`node_modules/effect/src/crypto/{Digest,Mac,WebCrypto,SecureRandom}.ts`; confirmed present in 4.2.0 too).
- `Mac.Mac` service: `sign(key, data) => Effect<Uint8Array, CryptoError>`, with `Mac.key(Mac.hmacSha256, bytes)` building an opaque key from the server secret. Layer: `Mac.layerWebCrypto` (needs `SecureRandom.layerWebCrypto`).
- `Digest.Digest` service for the unkeyed case: `digestHex(Digest.sha256, bytes)`. Layer: `Digest.layerWebCrypto`.
- Both run on `globalThis.crypto.subtle` through the `WebCrypto` `Context.Reference` (`WebCrypto.ts`), so Node 22, Bun, Deno, Workers and browsers all work; a test provides `WebCrypto.layer(...)`.
- Hex via `effect/encoding/Hex`.
- So `subjectKeyOf` is an **Effect** with `Mac | Digest` requirements, not a sync function. "Memoised per subject object": a module-scope `const WeakMap<AuthSubject, Effect/Promise>`; it is a `const`, so `MODULE_STATE_BUDGET` does not count it. Memoise the resulting string, not the Effect, so the memo does not retain fiber state.
- Caveat to record in the spec: `crypto.subtle` exists only in secure contexts in browsers. The server computes keys; the browser reads the key from the `qadi_subject` cookie (settled), so this only bites `localEvaluation` served over plain HTTP outside localhost.
- Output format `${subject.id}#${hex}`; add a branded `SubjectKey` type and an `AuthSubjectWire` round trip. Property tests: key is order-independent over roles/permissions, changes when any role, permission or attribute changes, differs between keyed and unkeyed.

### 3.3 `resourceKeyProjection`

New `packages/core/src/ResourceProjection.ts`, beside `LeafNeeds.ts`. A `foldPolicyCases(policy, cases)` (`Policy.ts:1286`) with `leafCases` for the ten leaves (`:1225`) and six composite arms that union children. Per leaf, read the `LEAF_NEEDS` row (`LeafNeeds.ts:175-186`):
- `own === "Resource"` (only `HasResourceAttribute`): path = `leaf.attribute`.
- `matcher === true`: the matcher's `ResourceRef` paths.
- `resourceId !== "Never"` (`HasRelationship` Always; `HasActed`/`HasNotActed`/`HasSignature` ByScope): needs `id` (`resourceIdOf`, `Resource.ts:32`, reads a string `id`).
- `HasCustom`: its row says `Nothing/false/Never` (`:183`), which would read as "needs nothing". It must be an explicit `Whole` arm. `foldPolicyCases` makes the arm compile-checked, but a *new* leaf with a `Nothing` row would silently project to `None`; that fails closed (the server sees less and denies), still note it in the spec.
- Nested path (`a.b`): project the whole top-level key `a` (settled). `{}` is not `undefined` (settled): `None` means "send no resource at all", `Paths([])`... must not collapse to it.

**Gap:** the matcher's `ResourceRef` paths are not reachable today. `referencesResource` (`Matcher.ts:623`) answers a boolean through the private `refOf` (`:507-ish`, module-private) and `referencesRef` (`:599`). Add `resourcePathsOf(matcher): ReadonlyArray<string>` in `Matcher.ts` beside it, folded through `foldMatcher` with `refOf`, so it shares the lockstep guarantee (`matcherChildrenOf` makes a new tag a compile error for all three walkers). Export it package-privately; only `ResourceProjection.ts` imports it.

### 3.4 `decideEach`

Two valid homes; recommend **`Qadi.ts`, directly beside `decide` (`:71`) and `check` (`:83`)**, because it is a reporting function (obligations are read off the decision, nothing discharges) and that file's header (`:1-17`) is the reporting/enforcing line. Its doc comment must say why it is not `filter` (`:327-348`): `filter` is an enforcer and deliberately fails the whole call so an already-discharged obligation is never paired with a lost row ("JA-04"); `decideEach` reports, so per-row isolation is correct. The conceptual twin is `decideSubjects` (`SubjectSet.ts:141-190`), which also reports and isolates per element; this is its transpose (many resources, ambient subject). A separate `ResourceSet.ts` mirroring `SubjectSet.ts` is acceptable if the file would crowd `Qadi.ts`.

Shape: `Effect.fn("qadi.decideEach")(function* (policy, resources, options?) { ... Effect.forEach(resources, (resource) => Effect.result(evaluate(policy, { ...options, resource }))) })`, sequential, `options.concurrency` governing each element's children only (BEH-QD-108, the `decideSubjects` choice at `:171`). Never fails; error type `never`; requires `EvaluationServices` (incl. `CurrentSubject`), like `decide`. Uses `Effect.result` and `Result` (AGENTS.md section 6). Note the repo precedent for a per-row outcome is the tagged enum `SubjectOutcome` (`SubjectSet.ts:99`); the settled `Result<Decision, EvaluationError>` deviates deliberately, which is fine.

Touches: a new `decideEachSpan` in `EvaluationSpan.ts` (precedent `decideSubjectsSpan`, `:211-215`, key `qadi.subject_count`), so a new key `qadi.resource_count` is declared there once (rule `[span-key-source]`); the golden in `EvaluationSpan.contract.test.ts` gains literals, so `SPAN_KEY_LITERAL_BUDGET["packages/core/test/EvaluationSpan.contract.test.ts"]` (`check-house-style.mjs:3233+`, now 96; `subject_count` occupies two at `:454,495`) and AGENTS.md section 6's table row change together. Add `decideEach` to `Qadi.ts`'s doc header list and the barrel's `Qadi.ts` group (`index.ts:485-498`), `spec/overview.md`, `surface.test.ts`. Add a tstyche pin file only if a negative pin is wanted (then a `NOT_CALLABLE_PIN_BUDGET` row).

### 3.5 The wire codecs

Reference points: `SinkRecordFields.ts` (fields stated once as a `Schema.Struct`, the record class typed by its `Type`; `:1-24`), `DecisionWire.ts:40-67` (`DecisionWireAllow/Deny`, the `common` field set), `UntrustedDecode.ts:224` `untrustedDecoder`.

| Codec | New file | Built from | Decode path | Budget |
|-------|----------|------------|-------------|--------|
| `ResourceWire` | `ResourceWire.ts` | `Schema.Record(String, Json)` with a bound | `untrustedDecoder(..., { unknownKeys: "refuse" })`; depth guard is `MAX_DECODE_DEPTH` (`UntrustedDecode.ts:65`); size bound is the codec's own (the "bounded JSON") | none unless it uses `Schema.decode*` |
| `AuthSubjectWire` | `AuthSubjectWire.ts` | `AuthSubject` fields; roles/permissions as **sorted** string arrays; `makeRoleName` re-brand (`AuthSubject.ts` comment on brands) | set-from-array needs a transformation; if it is `Schema.decodeTo`, it is a counted token | row if it contains `Schema.decode*` |
| `ClientDecisionWire` | `ClientDecisionWire.ts` | union of `DecisionWireAllow/Deny` (full evaluation, decodes to `Allow`/`Deny` through `decodeDecision`) and the seed structs (`AllowSeedFields`/`DenySeedFields`, F-C) decoding to `SeededAllow`/`SeededDeny` | `Schema.decodeTo` per class + the `entryAgrees` check (INV-QD-170); no `Redacted` inside (settled) | **new row `packages/core/src/ClientDecisionWire.ts: n`** |
| batch envelope | `DecisionsWire.ts` (F-D) | `PolicyRefWire`, `ResourceWire`, `ClientDecisionWire`, closed refusals | decoded only through `untrustedDecoder` | none if no `Schema.decode*` |

**`UNTRUSTED_DECODE_BUDGET`** (`check-house-style.mjs:738-751`): the counted token is `/\bonExcessProperty\b|\bexceedsJsonDepth\b|\bSchema\.decode\w*|\bJSON\.parse\b/g` (`:~760`). Every `Schema.decodeTo`, `Schema.decodeUnknown*`, `Schema.decode` in the new files is one count. Add a row per file with such a token, a matching `UNTRUSTED_DECODE_BUDGET_NAMES` entry (`:757-763`, the declaration the tokens belong to, e.g. `ClientDecisionWire`) and a row in AGENTS.md section 7a's table (`[untrusted-decode-table]`). Prefer one codec file with several transformations over four files each needing a row. `Schema.encode*` is not counted. Anything that parses text must go through `untrustedDecoder(...).decodeText`, never `JSON.parse` (one counted token away from a budget failure, and a depth-guard bypass: INV-QD-305).

**13th `Schema.TaggedError` (`DecisionUnavailable`, reasons `"Evaluation" | "UnknownPolicy"`).** `SCHEMA_ERROR_BUDGET` is keyed to `packages/core/src/Errors.ts: 12` (`:643-645`) and AGENTS.md section 4 table lists the twelve. It crosses a codec boundary (the batch reply and page state), which is the section 4 test, so put it in core `Errors.ts`: budget 12 to 13, one new table row, "Twelve" prose to "Thirteen", `[schema-error-table]` checks the name. It is not an `EvaluationError`/`QadiError` member (like `AccessDeniedPublic`), so `ERROR_CODES` (`Errors.ts:459`) needs no row. If instead it lives in effect-ui, `SCHEMA_ERROR_BUDGET` needs a new file key and the table row names effect-ui; core is cleaner because `answerDecisions` produces it.

---

## 4. Question 3: `decisionsRoute` in `packages/http/src`

### Placement

New `packages/http/src/DecisionsRoute.ts`, sibling of `PortRoutes.ts`, plus a path function. It is **neither** `guardApi` nor `addGuardedRoute`: those enforce a permission/policy at the edge (`GuardApi.ts`, `GuardRoute.ts:99-146`) and register in `PermissionRegistry` (`PermissionRegistry.ts`). `decisionsRoute` is a presentation endpoint that answers about the session's own subject and applies no edge policy, which is exactly `portRoutesUnguarded`'s mode (`PortRoutes.ts:~150-186`) and `enforceSubject` (`AuthorizeRequest.ts:~215`, "the subject-only mode: extracts the subject, logs an extraction failure, provides `CurrentSubject`, runs `handler`, applying no policy").

Recommended body (mirrors `PortRoutes.ts`):
- `HttpRouter.add("POST", decisionsPath(prefix), (request) => enforceSubject(answerWithResponse, () => questionOf.pipe(Effect.flatMap(answerDecisions(catalog)), Effect.map(respond)))(request))`. `answerDecisions` is core (F-D); `respond` sets `Cache-Control: no-store` like `PortRoutes.ts:~75` and a status table closed over the refusal union (`REFUSAL_STATUS` pattern, `:~46`, so a new refusal is a compile error).
- A broken credential store fails closed with the existing extraction projection and log line (`extractSubject`, `AuthorizeRequest.ts:~78`); an anonymous request is answered as `anonymous` (`SubjectExtractor.ts:~99`), which is what "logged out = evaluated, denied" needs.
- Registers nothing in `PermissionRegistry` (no permission exists), same as the unguarded port routes.
- Whether to go through `unguardedRoutes` (`UnguardedRoute.ts`, which logs the "serving X unguarded" warning once and requires a `reason`) is a **DECISION**: the settled signature is `decisionsRoute(catalog)` with no `reason`. Recommend calling `HttpRouter.add` directly and documenting that the route is presentation-only by design, not "unguarded" in the sense the warning exists for.
- Address module: `decisionsPath(prefix)` with default `/qadi/decisions`, in core with the envelope (F-D) so `remoteEvaluation` imports it from `@qadi/core`. If it must be http-public instead, follow `DevtoolsRouteAddress.ts` (public, imports nothing, so a browser bundle pulls no router); do not copy `PortRouteAddress.ts`'s package-private shape, because the client here is a different package.
- Barrel: `packages/http/src/index.ts` is a pure `export *` list in path order (`:6-19`); add `DecisionsRoute.ts` (and the address module) alphabetically. Every name exported is a row in `spec/overview.md` `### @qadi/http` (`:627`); keep package-private helpers unexported.

### Trust boundary to state in the spec

The resource arrives from the client, so `decisionsRoute` answers "what would this policy say about *this claimed resource*". That is acceptable only because it is presentation; enforcement stays on `addGuardedRoute`/`guardApi` which load the real resource server-side (INV-QD-032). Say so in the behaviour doc and in AGENTS.md's new Effect UI section so nobody later gates a mutation on a decisions answer.

### Gates and tests touched
- `packages/http/test/DecisionsRoute.test.ts` (round trip through `HttpRouter.toWebHandler`, the `http.test.ts` shape), `DecisionsRoute.tst.ts` (if negative pins, then `NOT_CALLABLE_PIN_BUDGET` rows, `check-house-style.mjs:1013-1018` for the http precedent).
- `stryker.http.mjs` mutates `packages/http/src/**/*.ts` already, so it is in the 80% gate with no config change. Coverage entry `packages/http/src/**` is 90%.
- Gate 14 packs http; no manifest change. `packages/http/package.json` already depends on core.

---

## 5. Question 4: `@qadi/effect-ui` scaffolding: every file a new package touches

Compared against `@qadi/http` (pure barrel, server) and `@qadi/react` (named barrel). Effect UI is browser-and-server but imports no DOM API, so use plain `tsconfig.base.json`, not `tsconfig.react-base.json` (`DOM`/`jsx`, justified for rendering packages only).

### 5.1 New files

| File | Content / model |
|------|-----------------|
| `packages/effect-ui/package.json` | copy `@qadi/http`'s; `version` **`0.12.0`** (fixed group); `"dependencies": { "@qadi/core": "workspace:^" }`; `peerDependencies: { "effect": "catalog:peerUi" }`; `devDependencies`: `@effect/vitest`, `@qadi/testing: workspace:^`, `effect: catalog:`, `typescript`, `vitest`, `fast-check`; `exports: { ".": {types, bun, import, default} }` only (closed list, AGENTS.md section 9; gate 13 `ENTRY`); `sideEffects: false`; `files: [lib, src, README.md]`; scripts `build/prepack/typecheck/test` as http; `engines.node >=22.12.0`. |
| `packages/effect-ui/tsconfig.json` | `{ "files": [], "references": [{ "path": "./tsconfig.src.json" }] }` |
| `packages/effect-ui/tsconfig.src.json` | http's: extends `../../tsconfig.base.json`, `include ["src/**/*.ts"]`, `composite`, `outDir ./lib`, `rootDir ./src`, `tsBuildInfoFile ./.tsbuildinfo`, `references: [{ "path": "../core/tsconfig.src.json" }]`. Every project-wide scan (module-state scan, `[audit-row-record-scan]`) reads `packages/*/tsconfig.src.json`; a file outside one fails. |
| `packages/effect-ui/vitest.config.ts` | http's: alias `@qadi/core` and `@qadi/testing` to `src/index.ts`; `test: { name: "effect-ui", include: ["test/**/*.test.ts"] }`. No DOM environment needed for Story/Scene/Play (`effect/ui/testing` `TestHost`). The root `vitest.config.ts` `projects: ["packages/*"]` discovers it. |
| `packages/effect-ui/src/index.ts` | **named barrel** (modules in path order; values then one type group per module; AGENTS.md section 9). Starts with the first real export; an empty package fails gate 14 check 3 ("provided no runtime exports"). |
| `packages/effect-ui/src/*.ts` | suggested modules: `QadiSubject.ts` (SubjectState, `UiAtom.share`, `SetSubject`, `subjectInitialValue`, `qadiReads`), `QadiDecision.ts` (the `Query.Service("qadi/Decision")`), `DecisionLayer.ts` (`decisionLayer`, role), `RemoteEvaluation.ts`, `LocalEvaluation.ts`, `DecisionBatcher.ts` (grouped `RequestResolver`, 5 ms, 100/batch), `Asking.ts` (`decision`, `decisions`), `Reading.ts` (`gate`, `isAllowed`, `decisionAt`, `visibleOf`, `isVisible`; **only** through core's `outcomeOf`), `CanCannot.ts`, `Recheck.ts` (`RecheckDecisions`), `PageState.ts` (`readPageState`). Tag ids namespaced `"qadi/..."`; services as `Context.Service` with a `...Shape` interface; layers as top-level consts (AGENTS.md sections 2-3). |
| `packages/effect-ui/test/surface.test.ts` | the `ROOT_VALUES` list (precedent `packages/react/test/surface.test.ts`). AGENTS.md section 9's "four packages that have a `surface.test.ts`" becomes five. |
| `packages/effect-ui/test/*.test.ts`, `*.tst.ts` | Story/Scene/Play with `TestHost.layer()` and `TestClock`; tstyche pins; every negative pin is a row in `NOT_CALLABLE_PIN_BUDGET` with a positive twin. |
| `packages/effect-ui/README.md`, `CHANGELOG.md` | as siblings (`files` lists README). |
| `stryker.effect-ui.mjs` | **recommended**, copy of `stryker.react.mjs`: `vitest.dir: packages/effect-ui`, `mutate` = `Reading.ts`, `PageState.ts`, `DecisionBatcher.ts` (mutate what decides, the `stryker.react.mjs:1-45` argument: a surviving mutant in `gate`/`decisionAt` is an over-permission, in `readPageState` a trusted bad payload), `thresholds.break: 80`, `reports/mutation-effect-ui/`. Adding it forces: `package.json` `mutation` script chain, a new DoD row (`definitions-of-done.md`, numbering shifts: website/publish rows move), and `check-dod-table.mjs` checks all three. It also needs `.github/workflows/check.yml` artifact path `reports/mutation-effect-ui/` (`:185-190`) and the comment at `:156`. Skip only if the owner declines mutation for the binding; the precedent says do it. |
| `.changeset/<name>.md` | one per changed public package (core, react breaking, http, testing, effect-ui). |

### 5.2 Modified files

| File | Edit |
|------|------|
| `pnpm-workspace.yaml` | add `catalogs.peerUi: { effect: ~4.2.0 }` beside `catalogs.peer` (`:35-37`); the dev catalog stays `effect: latest`. Phase 115: `pnpm update -r --no-save effect @effect/vitest @effect/platform-node @effect/atom-react` (`--no-save` is mandatory, `:7-8`). |
| `tsconfig.json` | add `{ "path": "packages/effect-ui" }` (typecheck graph; gate 14 check 0 reads it, `check-package-install.mjs:~226`). |
| `tsconfig.build.json` | add `{ "path": "packages/effect-ui/tsconfig.src.json" }` (publish graph; same check). |
| `tsconfig.base.json` | add `"@qadi/effect-ui": ["./packages/effect-ui/src/index.ts"]` to `paths` (`:46-56`); the comment there says every public package is listed. |
| `tsconfig.test.json` | no edit (globs `packages/*/src|test|bench`). Note `tsconfig.tstyche.json` inherits it, so tstyche selects the new `*.tst.ts` automatically; `pnpm test:tstyche` fails unless `tstyche --listFiles` agrees with the walk in `scripts/lib/type-tests.mjs`. |
| `vitest.config.ts` | `coverage.exclude` add `packages/effect-ui/src/index.ts` (`:~15`); `thresholds` add `"packages/effect-ui/src/**": 90/90/90/90` (the file's own comment says each package needs its own entry). |
| `scripts/check-house-style.mjs` | `NAMED_BARRELS` (`:2786-2792`) add `packages/effect-ui/src/index.ts`; new import-list rule (F-G: prefix support + planted self-test); `SCHEMA_ERROR_BUDGET` (`:643`) if the error is not in core; `UNTRUSTED_DECODE_BUDGET` rows only if effect-ui itself decodes with `Schema.decode*` (it should not: `readPageState` goes through `untrustedDecoder`); `NOT_CALLABLE_PIN_BUDGET` rows for each negative pin; `DECISION_READ_BUDGET` needs no row (a raw read there must fail). |
| `scripts/lib/extract-code-fences.mjs` | `PACKAGE_PATHS` (`:57-69`) add `"@qadi/effect-ui": ["../packages/effect-ui/src/index.ts"]`. Both doc-fence gates (9, 23) resolve imports through this one map; a fence importing the new package fails to compile without it. |
| `scripts/lib/raw-decision-read.mjs` | widen trigger (section 2.3). |
| `scripts/check-api-surface.mjs` | no code edit (it discovers `packages/*/package.json`). It fails until `spec/overview.md` has the Packages row (`overview.md:46-58`), a `### @qadi/effect-ui` table under "The other packages" (`:563`), and any intentionally unlisted export in "Not listed above" (`:941`). If effect-ui had a second entry point, the "Entry points" table (`:953`); it must not. |
| `scripts/check-package-install.mjs` | no edit needed for discovery (`readdirSync(packages)`, `:~218`): it packs, extracts, links third-party deps from the root `node_modules` (`link()`, `:~358`), imports every public package (check 3, `:~395`) and asserts runtime exports. Needs root `effect` at 4.2.0 (Phase 115) so `effect/ui` resolves. Add a small effect-ui consumer slice to check 4 if you want a typed consumer of the packed declarations (optional; `REACT_RUNTIME_PROBES` at `:~172` is the model). |
| `.changeset/config.json` | add `"@qadi/effect-ui"` to the `fixed` array (required by `check-publish-status.mjs` `[fixed-group]`). |
| `spec/overview.md`, `spec/README.md`, `spec/traceability.md`, `spec/behaviors/35-effect-ui.md` + `spec/behaviors/index.yaml`, `spec/decisions/*` + `index.yaml`, `spec/invariants.md`, `features/features/**.feature` (`@REQ-QD-NNN`) | spec first (Phase 118 starts with it); ids from `scripts/next-id.mjs`. TypeScript fences in behaviour docs are compiled by gate 9. |
| `AGENTS.md` | section 4 table + prose (thirteen), 6 (budget tables: callable pins, span key literal, decision read), 7a row if `ClientDecisionWire.ts` has `Schema.decode*`, 9 (barrel count, surface lists), 13 (budget split, an Effect UI section), 16 (the "currently eight" public packages count becomes nine, and effect-ui is listed in `workspace:^` dependents). |
| `README.md` (`:389`, `:402`), `apps/website` | package table row; docs page + `astro.config.mjs:48-60` sidebar entry; `apps/website/src/content/docs/docs/packages/effect-ui.md`. `check-website-doc-examples` compiles its fences. |
| `package.json` (root) | `mutation` chain (if stryker config added); `example` script (section 5.3). |
| `.github/workflows/check.yml` | only the mutation artifact paths (`:185-190`); do not add steps (the workflow runs `pnpm check` and nothing else). |
| `features/package.json`, `features/tsconfig*.json` | only if BDD steps import `@qadi/effect-ui`. |

### 5.3 The example app (Phase 119)

`examples/effect-ui-*/` is picked up by `pnpm-workspace.yaml`'s `examples/*`. It is not in `tsconfig.json`; its own `check` script is its gate. `pnpm example` today is `pnpm --filter @qadi/example-nextjs check` (root `package.json`), one step in the DoD table (row 15, `check-dod-table.mjs:56-60`: `pnpm --filter ...` is not expanded). To gate the new example **without** renumbering the table, change it to one command with two filters: `pnpm --filter @qadi/example-nextjs --filter @qadi/example-effect-ui check`, and edit row 15's command text to match. A second `&&` would add a row and renumber 16-28.

The example may import `effect/ui/html` and `HtmlServerHttp` (the package may not); it runs one `HttpRouter` carrying `renderToHtml`'s own handler (per-request subject), `decisionsRoute(catalog)`, and an `addGuardedRoute`/`guardApi` route. Vite for the client bundle (`effect/ui/html/HtmlServerViteDocument`). Browser tests: Playwright as the Next example does; Play and SSR tests under vitest.

---

## 6. Question 5: data flow and build order

### 6.1 Data flow

```
 request ──► own HttpRouter handler (per request)
              │  SubjectExtractor.extract(request)  ->  AuthSubject
              │  subjectKeyOf(subject[, secret])    ->  SubjectKey  (Effect: Mac|Digest)
              │  Set-Cookie: qadi_subject=<key>; Cache-Control: private, no-store
              ▼
   HtmlServer.renderToHtml(App, props)   [layers: decisionLayer(catalog,{role:"server", evaluate: localEvaluation(services)}),
              │                           AtomRegistry.layerOptions({ initialValues: subjectInitialValue(identity) })]
              │   components ask:  decision(ref, {resource}) / decisions(ref,{resources})
              │   -> QadiDecision Query rows = Effect.request, grouped RequestResolver per (subject, policy)
              │   -> catalog.resolve(ref) (fail closed)  -> decideEach(policy, resources)  [core]
              │   -> per row Result<Decision,...> -> seed projection (trace withheld; F-C) -> ClientDecisionWire (encoded)
              │   server role: an evaluation failure INTERRUPTS (stores nothing, ships no failure)
              ▼
   page.state  (Models + settled queries; every QadiDecision entry names the same SubjectKey)
   HtmlServer.serializeState(page.state)  in <script type="application/json" id="state">
              │            document sent with  Cache-Control: private, no-store
              ▼
 browser: text of #state
   readPageState(text)        core untrustedDecoder: depth guard, strict qadi entries, all entries same SubjectKey
              │               refusal -> fresh client render, reported with a count
              ▼
   HtmlHydrate.hydrate(App, props, root, state)       adopts DOM, Models, query results (seeds)
              │   registry initial value: SubjectState{ key from qadi_subject COOKIE, never from page state or props }
              ▼
   outcomeOf reads Success(SeededAllow) -> Allowed(seed)   [first frames, no flash]
              │
   decisionLayer({role:"client"}) invalidates QadiDecision ONCE at startup (RecheckDecisions)
              │   result is Success(seed, waiting:true)  -> covered re-check reads the seed's verdict (dropPrevious semantics)
              │   a waiting CLIENT answer stays Rechecking  (never shown as allow)
              ▼
   fetcher -> remoteEvaluation({url}) -> grouped RequestResolver (5 ms window, <=100 rows)
              │   interrupts if the registry's key != the args' key (no SubjectChanged failure)
              ▼
   POST /qadi/decisions   cookie session            Cache-Control: no-store
              │   enforceSubject: subject from the SESSION, never the body
              │   decode envelope (untrustedDecoder) -> catalog.resolve(ref) -> decideEach(policy, resources)
              ▼
   ClientDecisionWire rows -> Query success -> gate()/decisionAt()/visibleOf() through outcomeOf
              │   onSeedSuperseded fires when the client answer differs from the seed
```

Cross-cutting invariants the flow depends on, each needing a test or gate (settled): the subject key is not in props or page state as the browser's source of truth (F2); entries must agree (F2); no recursive args (F3); `restore: false` and no persist (F13); a failed evaluation never ships (server interrupts, F-flow).

### 6.2 Build order (dependency-respecting)

**Phase 115: Effect 4.2** (nothing else can start; effect-ui needs `effect/ui`, gate 14 links root `effect`)
1. Move the dev catalog to 4.2.0 (`--no-save` update), add `catalogs.peerUi`, run `v4-api-smoke.test.ts` and add pins for APIs later phases rely on: `effect/crypto` `Mac`/`Digest`/`WebCrypto`, `AsyncResult.success(_, { waiting })`, `Hash.string`. Full `pnpm check` green (this is a cross-cutting bump, expect lockstep fallout in `@effect/vitest`, `@effect/atom-react`).

**Phase 116: Core** (strictly in this order; items 5-8 are mutually independent)
1. Rename the sink `DecisionOutcome` to `EvaluationOutcome` (F-A). Mechanical, own commit.
2. Move `SeededDecision.ts` to core with its tests (`DecisionOutcome.test` seed parts, `SeededDecision.tst.ts` split from `Hydration.tst.ts`, `HydrationSeedFields.test.ts`), react imports from core. Extract `VERDICTS` + `entryAgrees` (F-C). Barrels, overview rows, `surface.test.ts` lines, pin-budget row move, same commit.
3. Move `DecisionOutcome.ts` (`outcomeOf<E>`, `currentDecision`, `DecisionResult<E>`) with the covered re-check; resolve F-B (owner approval for the amended property tests); split `DECISION_READ_BUDGET` and its names; widen the doc-fence trigger; amend ADRs. React keeps `subjectPending`/`awaitingSubject`.
4. `ClientDecisionWire.ts` (+ `UNTRUSTED_DECODE_BUDGET` row and names, AGENTS section 7a row) and `AuthSubjectWire`, `ResourceWire`; round-trip property tests.
5. `PolicyCatalog.ts` (`definePolicies`, `PolicyRefWire`).
6. `SubjectKey.ts` (`subjectKeyOf`; needs 4's `AuthSubjectWire` only for the wire, not the hash).
7. `Matcher.ts` `resourcePathsOf` then `ResourceProjection.ts`; property tests (projection never under-reads: evaluating with the projected resource equals evaluating with the whole one, for every policy a generator produces).
8. `decideEach` + `decideEachSpan` + span-literal budget row.
9. `DecisionsWire.ts` envelope + `answerDecisions` + 13th Schema error + `SCHEMA_ERROR_BUDGET` 12 to 13 + AGENTS section 4 (depends on 4-8).
10. `@qadi/testing`: `makeSeededAllow`, `makeSeededDeny` in `Fixtures.ts` (need only 2). `subjectState` waits for effect-ui's `SubjectState` (F-F) and lands in Phase 118.

**Phase 117: HTTP** (needs 116.9). `DecisionsRoute.ts` + address, round-trip and refusal tests, overview rows, `GuardRoute`-style tst only if needed.

**Phase 118: Binding** (spec first)
1. Spec and ADRs (`35-effect-ui.md`, policy-reference keying ADR, binding ADR).
2. Scaffold the package (all of 5.1/5.2) with the first real export, so gates 13/14 and the barrel rule are green from the first commit; add the import-list rule with its self-test now, not at the end.
3. The two prototypes the context requires, before any structure that depends on them: (a) one `RequestResolver` window per page; (b) `decisionAt`'s Pending rule for `queryMany`. Confirm the headless invocation against `ai-docs/src/90_ui/03_headless`.
4. `QadiSubject.ts` and `subjectState` (testing).
5. `QadiDecision` + `decisionLayer` (server role, `localEvaluation`), then `remoteEvaluation` and the batcher.
6. `Asking.ts`, then `Reading.ts` (`gate`, `decisionAt`; mutation target), then headless `Can`/`Cannot`, `RecheckDecisions`, `readPageState`.
7. `stryker.effect-ui.mjs` + DoD row (if adopted), coverage entry.

**Phase 119: Example app.** After 118; add the `pnpm example` multi-filter change last, once the example's own `check` is green locally.

Why this order: effect-ui depends on every core export; core's moves must precede the new core exports because the seeds and `outcomeOf` are what `ClientDecisionWire` and `decideEach` consumers read; http needs the core envelope; the example needs all three. The `DecisionOutcome` rename goes first because every later core commit names the moved type.

---

## 7. Gate and budget matrix (one place)

| Change | Gate / budget | Edit |
|--------|---------------|------|
| rename sink `DecisionOutcome` | gate 13 (overview rows), `surface` (type only, none) | rename in `spec/overview.md`; no value list change |
| move seeds + outcome | `DECISION_READ_BUDGET`, `_NAMES`; doc-fence trigger; gate 13; both `surface.test.ts`; `NOT_CALLABLE_PIN_BUDGET`; `stryker.react.mjs` mutate list; DoD row 22 prose; named barrels (react and core) | section 2.3 |
| `ClientDecisionWire` etc. | `UNTRUSTED_DECODE_BUDGET` + `_NAMES` + AGENTS 7a table (`[untrusted-decode-table]`) | add rows |
| `DecisionUnavailable` | `SCHEMA_ERROR_BUDGET` (12 to 13) + AGENTS 4 table (`[schema-error-table]`) + prose | edit all three together |
| `decideEach` span | `[span-key-source]`, `SPAN_KEY_LITERAL_BUDGET` (`EvaluationSpan.contract.test.ts` 96 + n) + AGENTS 6 table | edit both |
| `subjectKeyOf`, `definePolicies` memo | `MODULE_STATE_BUDGET` (none: `const WeakMap`), `no-node-builtin-import` (satisfied via `effect/crypto`), `no-ambient-uuid`/clock (no `Date`) | none |
| any new `Effect.fnUntraced` | `UNTRACED_BUDGET` | do not add; use `Effect.fn` |
| any new `switch` | `SWITCH_BUDGET` | use `Match.tagsExhaustive` or an own-key table |
| any new negative tstyche pin | `NOT_CALLABLE_PIN_BUDGET` + `[not-callable-control]` positive twin | add rows (file path keyed) |
| metrics (if effect-ui or core adds one) | `METRIC_ID_LITERAL_BUDGET`, `[metric-table]` in `spec/behaviors/25-inspection.md` | declare once, list once |
| new package | gates 13, 14 (check 0 both graphs, 1-4); changeset `fixed`; `PACKAGE_PATHS`; `NAMED_BARRELS`; coverage; stryker + DoD | section 5 |
| import-list rule for effect-ui | `RULES` engine (`files` exact match, `:1631`) | extend + planted self-test |
| example gate | DoD row 15 text | multi-filter command |
| `hasCustom(` anywhere new | `HAS_CUSTOM_BUDGET` | `ResourceProjection` handles `HasCustom` as `Whole`; do not call `hasCustom` outside core/testing |

---

## 8. Patterns to follow

### Pattern 1: core owns the codec and the answering logic; adapters only carry bytes
**What:** `answerRemotely`/`askRemotely` in core, `PortRoutes.ts`/`RemotePorts.ts` in http (`PortRemote.ts:1-30`).
**When:** `answerDecisions` (core) with `decisionsRoute` (http) and `remoteEvaluation` (effect-ui) as the two adapters. Keeps ADR-QD-036 intact and the wire testable without HTTP.

### Pattern 2: a closed table makes a new case a compile error
**What:** `LEAF_NEEDS` (`LeafNeeds.ts:175`), `VERDICTS`, `FieldLattice.ts` own-key table.
**When:** the projection per leaf, the refusal-to-status map, the verdict-to-seed rows. Prefer `Match.type<T>().pipe(Match.tagsExhaustive(...))` at module scope; no `switch` (section 5a).

### Pattern 3: report versus enforce
**What:** `decide`/`check`/`decideSubjects` report and isolate per element; `filter` enforces and fails whole.
**When:** `decideEach` reports (isolates); nothing in effect-ui or the route may treat a decisions answer as enforcement.

### Pattern 4: fail closed at every unknown
Unknown catalog name, hash mismatch, unkeyable subject, over-size resource, refused envelope, missing subject: each is a typed refusal that renders `denied`/`pending`, never an allow (INV-QD-006: failure is not denial, so a failure stays `Failed`, not `Denied`).

---

## 9. Anti-patterns to avoid

- **A second Decision-to-seed mapping in effect-ui.** Extract and share `VERDICTS` (F-C).
- **`JSON.stringify` or a sorted-array hack for the subject key.** Use `requestKey`/`canonicalKey`; a hand-rolled key collides values `Equal` tells apart (`PortKey.ts` header).
- **Reading `AsyncResult` state in effect-ui** (`.waiting`, `.previousSuccess`, `isSuccess`). `DECISION_READ_BUDGET` will fail the build; use `outcomeOf`.
- **Importing `effect/ui/html` or `/kit` in the package.** The import-list rule exists for this; the example is the only place.
- **`node:crypto`, `Buffer`, `process`, `Date.now()`** in `packages/*/src` (`no-node-builtin-import`, `no-ambient-*`). Use `effect/crypto`, `Clock`.
- **A `static layer` or `.Default` on a new service.** Top-level `const` layers (section 3).
- **Putting `SubjectState` logic in `@qadi/testing` by importing effect-ui.** Structural return plus a tstyche equality pin (F-F).
- **Letting the covered re-check apply to `awaitingSubject`-marked results** (F-B).
- **Mounting `decisionsRoute` behind no subject extractor.** The session subject is the only subject; the body names none (the `PortRoutes.ts:16-18` contract).

---

## 10. Scalability considerations

| Concern | 100 users | 10K users | 1M users |
|---------|-----------|-----------|----------|
| Page state size | tree-keyed entry 737 B vs ref 114 B (measured, settled); refs | 400 entries ~ 650 KB tree-keyed; refs make it ~100 KB | keep `decisions()` batched; `Paths` projection keeps resource args small |
| Server evaluation per re-check | one batch per (subject, policy), <=100 rows, 5 ms window | `DecisionCache` (core) coalesces identical questions; cache key is a snapshot of the question (`Question.ts`, ADR-QD-216) | cache per-resource keys explode with whole-resource keys: the projection (`Paths`) is what bounds the key length; keep `QUESTION_KEY_BOUND` refusals visible as non-cached, not failed |
| HMAC per request | negligible | memoised per subject object; one digest per session render | WebCrypto HMAC is async; compute once per request and put the result in the cookie, do not recompute per query |
| Mutation / CI time | core's Stryker run is already the longest (37 min in CI history, `check.yml:41-50`) and the moved logic joins it; mutation runs only on release PRs | n/a | n/a |

---

## 11. Sources

All local, HIGH confidence unless noted.
- Settled design: `/Users/mohammadalmechkor/Projects/Perso/qadi/.planning/milestones/v1.15-CONTEXT.md`; `.planning/PROJECT.md` (phase numbers 115-119).
- Conventions: `AGENTS.md` sections 1-17; `scripts/check-house-style.mjs` (budgets at `:476,643,697,738,991,1631,2786,3233`; rules `:170`); `scripts/lib/raw-decision-read.mjs`, `scripts/lib/extract-code-fences.mjs`; `scripts/check-api-surface.mjs`, `scripts/check-package-install.mjs`, `scripts/check-dod-table.mjs`, `scripts/check-publish-status.mjs`; `spec/overview.md` (`:46-58,563-612,941,953`); `spec/process/definitions-of-done.md`.
- Source read: `packages/react/src/{DecisionOutcome,SeededDecision,HydrationEngine,SubjectAtom,index}.ts`; `packages/core/src/{index,DecisionRecord,DecisionWire,Qadi,SubjectSet,Evaluate,Question,LeafNeeds,Matcher,Policy,PortKey,AuthSubject,Resource,UntrustedDecode,SinkRecordFields,GateState,PortRemote}.ts`; `packages/http/src/{index,GuardRoute,PermissionRegistry,AuthorizeRequest,PortRoutes,UnguardedRoute,RemotePorts,PortRouteAddress,DevtoolsRouteAddress,DecisionStreamRoute,SubjectExtractor,NoResource}.ts`; package manifests and tsconfigs; `vitest.config.ts`, `stryker.*.mjs`, `.changeset/config.json`.
- `effect@4.1.2` installed (`node_modules/effect/src/crypto/*`: MEDIUM-HIGH, read directly) and `effect@4.2.0` unpacked package (`src/crypto/{Mac,Digest,WebCrypto}.ts`, `src/ui/index.ts`, `ai-docs/src/90_ui/09_server/{10_server-rendering,20_hydration}.ts`): treated as data. The `effect/ui` API names above come from the context file and were spot-checked, not exercised.

## 12. Gaps to address in phase research

- Exact `n` for the covered-seed branch's raw reads in the new core `outcomeOf` (needs the written code).
- Whether `AuthSubjectWire` can avoid `Schema.decodeTo` (affects the number of `UNTRUSTED_DECODE_BUDGET` rows).
- Whether `effect/ui`'s `Query.Service` accepts a custom `dropPrevious` on `queryMany` (the context says it does not; prototype (b)).
- `effect/crypto` is `@stability unstable` in 4.1/4.2; add `v4-api-smoke` pins in Phase 115 so a minor bump cannot move it silently.
- Whether `decisionsRoute` should log the "unguarded" warning (section 4 DECISION).
