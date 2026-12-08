# Phase 125: Policy work - Pattern Map

**Mapped:** 2026-12-08
**Files analyzed:** 34 new or modified (from 125-CONTEXT.md D-01 to D-40, 125-UI-SPEC.md and 125-THREAT-MODEL.md)
**Analogs found:** 32 / 34 (the exported-test TypeScript-parse property test and the golden byte-compare have only partial analogs)

Every analog path below is git-tracked source. 124-PATTERNS.md's analogs still hold for closed unions, `Effect.fn` span names,
sentences beside their model, the named barrel and the tablist. This map adds what is new in 125 and does not repeat 124.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/devtools/src/model/Pins.ts` (new: `Pin`, `PinPolicy`, `PinBadge`, `PinExpectation`, `PinTally`, `PinWire`) | model + codec | transform | `model/WhyNotRun.ts` (TaggedEnum results), `model/DiagnosticsWire.ts` (public `Schema` wire) | exact |
| pin session (`DockModel.pins`, D-06; in `Pins.ts` or `PinSession.ts`) | store/session | event-driven, batch | `model/WhyNotSession.ts` + `model/StatedRun.ts` | exact |
| `packages/devtools/src/model/PinsText.ts` | words | transform | `model/WhyNotText.ts`, `model/TimelineDiffText.ts` | exact |
| `packages/devtools/src/model/ExportTest.ts` (`exportTest`, `ExportSource`, `ExportedTest`) | pure model (codegen) | transform | `model/RawRecord.ts` (`rawRecordJson`, entry-only source), `model/WhatIf.ts` | role-match |
| `packages/devtools/src/model/ExportTestText.ts` | words | transform | `model/WhyNotText.ts` | exact |
| `packages/devtools/src/model/PolicyDiff.ts` (`policyDiff`, `DiffLimit`, `AffectedSubject`) | model effect | batch (paired sims) | `model/WhyNotRun.ts` `evaluateAllBranches`, `model/WhatIf.ts` `sweepPlan`/`compareOutcomes`, `model/TimelineDiff.ts` change classes | exact |
| chunk-and-frame runner (D-30, D-31; one function, two callers) | utility | batch | `model/FrameBatch.ts` + `DockModelOptions.nextFrame` (`DockModel.ts:415`) | role-match |
| `packages/devtools/src/model/PolicyDiffText.ts` | words | transform | `model/TimelineDiffText.ts` (scope lines, cards) | exact |
| `packages/devtools/src/model/ReplaySeed.ts` (`replaySeed`) | pure model | transform | `model/Replay.ts` `replayInput`, `model/Remedies.ts` `remedyEdits` | exact |
| `packages/devtools/src/model/ImpactReplay.ts` (`impactReplay`, `impactReplayPlan`, `ReplayResult`, `UnreplayableReason`) | model effect | batch | `model/WhyNotRun.ts` `calibrate` (lines 84-96) + `evaluateAllBranches` | exact |
| `packages/devtools/src/model/ImpactReplayText.ts` | words | transform | `model/TimelineDiffText.ts` | exact |
| `packages/devtools/src/model/Coverage.ts` (`Coverage`, `CoverageSource`) | store | event-driven (timeline accepts) | `model/ExternalStore.ts` `makeExternalStore`, `model/ModelBounds.ts` Ring rows | role-match |
| `packages/devtools/src/model/CoverageText.ts` | words | transform | `model/WhyNotText.ts` | exact |
| `packages/devtools/src/model/Remedies.ts` (mod: requirement's path, D-22) | model | transform | itself (`requirementCases` line 360) | self |
| `packages/devtools/src/model/DockText.ts` (mod: groups `pins`, `exportTest`, `diff`, `replay`, `coverage`) | words | — | itself (`DockText` interface line 25, value line 107) | self |
| `packages/devtools/src/model/DockSession.ts` (mod: `TabId` gains `"pins"`) | type | — | itself line 29 | self |
| `packages/devtools/src/model/ExplorerSession.ts` (mod: `ExplorerView` gains `"Diff"`) | session | — | itself line 39 | self |
| `packages/devtools/src/model/ModelBounds.ts` (mod: new rows) | config | — | itself (`ModelStoreName` line 60, `BoundsKey` line 90, `boundsOf` line 116) | self |
| `packages/devtools/src/model/DockModel.ts` (mod: `pins`, `coverage`, diff/replay sessions) | composition | — | itself lines 452-466, 579-622 | self |
| `packages/devtools/src/index.ts` (named barrel lines) | barrel | — | itself lines 262-269 (WhyNot group) | self |
| `packages/devtools-ui/src/PinStorage.ts` (new, D-02, D-03) | storage seam | file-I/O (Storage) | `packages/devtools-ui/src/Preferences.ts` | exact |
| `packages/devtools-ui/src/Mount.ts`, `mount/Eager.ts`, `mount/OnDemand.ts` (mod: storage choice) | mount | — | `Mount.ts:371-393` (`pageStorage` → `readPreferences` → sessions) | self |
| `packages/devtools-ui/src/Options.ts` (mod: `testExport`) | config | — | itself | self |
| `packages/devtools-ui/src/state/Tabs.ts` (mod: `pins`) | state | — | itself | self |
| `packages/devtools-ui/src/state/InspectorView.ts` (mod: `test` sub-view) | state | — | itself (`POSITION` line 20, `SUB_VIEW_LABELS`) | self |
| `packages/devtools-ui/src/state/StatusStrip.ts` (mod: pins tally item) | state | transform | itself | self |
| `packages/devtools-ui/src/state/{PinsView,DiffView,ReplayView,CoverageView}.ts` (new) | state (layout) | transform | `state/WhyNotView.ts`, `state/WhatIfView.ts` | exact |
| `packages/devtools-ui/src/dock/panels/{PinsPanel,DiffPanel,TestExportPanel}.tsx` (new); `PolicyExplorer`, `PolicyTree`, `Simulator`, `Inspector`, `RoleViewer`, `Popover`, `Shell` (mod) | component | render | `dock/panels/WhyNotPanel.tsx`, `RawJsonPanel.tsx`, `PolicyExplorer.tsx:35` | exact |
| `packages/devtools-ui/src/styles/Stylesheet.ts` (mod: `--qd-reached`, hatch, segment) | style | — | itself (`.qd-subtabs` line 209, `.qd-log-toolbar` line 152) | self |
| `packages/devtools/test/agreement/{AgreementFeature,runners}.ts` (mod: 4 members) | test | — | itself | self |
| `packages/devtools/test/exported/*.test.ts` goldens + regenerate test (D-12) | test | file-I/O | `packages/devtools-ui/test/host-kinds/HostKinds.test.tsx` (`node:fs` in test) | partial |
| exported-text TS-parse property test (D-11) | test | transform | `packages/devtools/test/model/TimelineDiff.test.ts` (`FastCheck`) + `scripts/lib/policy-walk-scan.mjs` (TS parse) | partial |
| `.planning/phases/QD-125-policy-work/spike/{criteria.json,verdict.mjs}` + `packages/devtools/spike/replay-source/` | spike | batch | `.planning/phases/QD-122-dock-island/spike/` | exact |
| `examples/plain-page/e2e/<policies>.spec.ts` (height pin) | e2e | — | `examples/plain-page/e2e/toolbar.spec.ts` | exact |

## Pattern Assignments

### `PinStorage.ts` (D-02, D-03, T-125-01, T-125-04)

**Analog:** `packages/devtools-ui/src/Preferences.ts` (whole file, 76 lines). Copy its shape; reuse `StorageLike` and `pageStorage` by import, do not restate.
```ts
export const PREFERENCES_KEY = "qadi:devtools-ui:preferences";
export type StorageLike = Pick<Storage, "getItem" | "setItem">;
const Stored = Schema.Struct({ v: Schema.Literal(1), placement: Schema.Literals(["bottom", "right"]), size: Schema.Finite, theme: ... });
const decoder = untrustedDecoder(Stored, { unknownKeys: "refuse" });
export const pageStorage: Effect.Effect<StorageLike | undefined> = Effect.try(() => globalThis.localStorage).pipe(
  Effect.orElseSucceed(() => undefined),
);
export const readPreferences = (storage) => storage === undefined ? Effect.succeed(undefined)
  : Effect.try(() => storage.getItem(PREFERENCES_KEY)).pipe(
      Effect.map((text) => text === null ? undefined : Result.getOrUndefined(Result.map(decoder.decodeText(text), ...))),
      Effect.orElseSucceed(() => undefined));
export const writePreferences = (storage, prefs) => storage === undefined ? Effect.void
  : Effect.try(() => storage.setItem(KEY, JSON.stringify({ v: 1, ... }))).pipe(Effect.ignore);
```
Differences 125 requires:
- Key `qadi:devtools-ui:pins`; envelope `{ v: 1, pins: Schema.Array(PinWire) }` with `PinWire` imported from `@qadi/devtools` and a `Schema.isMaxLength`-style count bound plus a text-length check before decode.
- A refusal is NOT `undefined` here: read answers a closed union `Empty | Stored { pins } | Unreadable { reason }` (map each `UntrustedRefusal` tag with `Match.tagsExhaustive`). Write is refused while the state is `Unreadable` (INV-QD-490); only `clearStored` writes.
- A second storage getter for `sessionStorage` (same `Effect.try(() => globalThis.sessionStorage)` form); the mount passes which, never an env read.
- `untrustedDecoder` adds no `UNTRUSTED_DECODE_BUDGET` row (the counted tokens are inside core). Do not call `Schema.decode*` or `JSON.parse` here.

Wiring: `Mount.ts:371-393` reads storage once at mount (`const storage = yield* pageStorage; const preferences = yield* readPreferences(storage);`) and hands `writePreferences` to the sessions; do the same for pins beside it. `Eager.ts:16`/`OnDemand.ts:243` choose the storage.

**Test analog:** `packages/devtools-ui/test/Preferences.test.ts` lines 1-30 (`holding(text)` stub `StorageLike`, `throwing` storage, `Effect.runSync`). Add hostile cases from T-125-01 and the version-2-unchanged case from T-125-04.

### `Pins.ts` model + codec (D-01, D-04)

- Closed unions as `Data.TaggedEnum` (WhyNotRun.ts:69-76 form):
```ts
export type EvaluateAllOutcome = Data.TaggedEnum<{ ... }>;
export const EvaluateAllOutcome = Data.taggedEnum<EvaluateAllOutcome>();
```
  Use for `PinPolicy` (`Named | Inline`), `PinOrigin`, `PinBadge`, `PinStoreState` (`Unreadable` etc.).
- `PinWire` is a public `Schema.Struct` like `DiagnosticsWire.ts` `PortCallWire` (`Schema.Literals`, `Schema.optionalKey`, `Schema.Finite`); a policy body goes through core's `Policy` schema, never a hand codec (AGENTS.md §7). Must be strict-decodable by `untrustedDecoder` (no `Record<string, unknown>`; closed literals).
- Pin id is a counter in the store (no `crypto.randomUUID`, AGENTS.md §6).
- Re-run trigger by `policyHashOf(policy)` (`core/src/PolicyCatalog.ts:116`, returns `Option`).

### Pin session (D-06) and the diff/replay/coverage sessions

**Analog:** `packages/devtools/src/model/WhyNotSession.ts` (header lines 1-25; state union lines 75-99; commands interface lines 101-110; deps lines 112-117).
```ts
export interface WhyNotSession extends ReadableStore<WhyNotState> {
  readonly evaluateAll: () => void;
  readonly verifyRemedies: () => void;
  readonly stop: () => void;
}
export interface WhyNotDeps {
  readonly selection: ReadableStore<{ readonly selection: Selection }>;
  readonly simulation: Pick<SimulationSession, "subscribe" | "getSnapshot" | ...>;
  readonly grant: ReadableStore<RemediesGrant>;
}
```
Each session owns one `makeStatedRun` (`StatedRun.ts:72-106`): `start({ starting, engine: (live) => ... })`, writes through `live.guard(...)`, `stop()`. The grant gate pattern (WhyNotSession header lines 11-14: the runner is not reached without `Granted`) is what D-15's strengthenings copy (T-125-13). The `Running { done, total }` state mirrors WhyNotSession's `Running`.

Composition in `DockModel.ts`: line 452 `const simulation = yield* makeSimulationSession(...)`, line 461 `const whyNot = yield* makeWhyNotSession({ selection: dock, simulation, grant: remediesGrant })`; bounds feed at lines 579-598 (`parents: [...]`, `whyNotBranches: listedBranches(whyNot.getSnapshot())`); grant propagation line 622. Add `pins`, `coverage`, diff/replay to the returned record (lines 651-666) and to the `DockModel` interface (lines 284-345).

### Runners: `PolicyDiff.ts`, `ImpactReplay.ts`, pin runs

**Analog:** `WhyNotRun.ts` `calibrate` (84-96) and `evaluateAllBranches` (124-168):
```ts
export const calibrate = Effect.fn("qadi.devtools.whyNot.calibrate")(function* (entry, input, source) {
  const simulated = yield* simulate(entry.decision.policy, input, { source });
  return matchesBaseline(baselineDiff(entry, simulated)) ? Option.none() : Option.some(refusalOf(...));
});
...
return yield* Effect.forEach(leaves, run).pipe(Effect.match({ onFailure: ..., onSuccess: ... }));
```
- Every evaluation is `simulate(policy, input, { source: fixtures })` (`Simulation.ts:43`) with the deterministic clock; never `Live`/`Snapshot` (INV-QD-491). `simulate` returns `Decided | Failed`, so failures stay their own class (INV-QD-006).
- Span names `qadi.devtools.pins.*`, `qadi.devtools.policyDiff.*`, `qadi.devtools.impactReplay.*`.
- Progress callback `RunProgress = (done, total) => void` (WhyNotRun.ts:60).
- Plan before run: `WhatIf.ts:168` `sweepPlan` (count + `causesIO`).
- Classification: reuse `TimelineDiff.ts` `DiffVerdict`/`ChangeKind` (lines 46-49) and its `changeOf`/`sameObligations`; field coverage via core `intersectFields` (`FieldLattice.ts:148`) and `sameVisibleFields` (228). Do not restate.
- Weakenings: `singleEdits(input)` (`Edits.ts:38`); strengthenings: `remedyEdits(policy, input)` (`Remedies.ts:108`) composed with `composeEdits` (`SimulationEdit.ts:84`), only under the grant.
- Calibration for replay: `diffTraces(T, T')` (`core/src/TraceDiff.ts:191`) empty + change classes agree.
- Chunking: `model/FrameBatch.ts` and the injected `nextFrame` (`DockModel.ts:415`, `readonly nextFrame?: Effect.Effect<void> | undefined`), falling back to `Effect.yieldNow`.

### `ReplaySeed.ts`

**Analog:** `Replay.ts` `replayInput` (line 75), `unseededByReplay` (52). Leaf requirement edits come from `Remedies.ts` only; `Remedies.ts`' `requirementCases` (line 360) gains the path. If that adds no counted identifier, `POLICY_WALK_BUDGET` (`scripts/check-house-style.mjs:5251-5258`, `Remedies.ts: 4`, `WhyNot.ts: 2`) is unchanged; `ReplaySeed.ts`, `PolicyDiff.ts`, `Coverage.ts` must count zero (S4). Coverage and structural diff read through core's `explain` (`Explanation.ts:467`) and `foldAligned` (279), and `inspect`/`flattenTree` (`Inspect.ts:123, 291`), keyed by `tracePathKey` (`core/src/TraceKey.ts:19`).

### `ExportTest.ts` (D-09 to D-11)

- Source refuses `Question` by type; analog `RawRecord.ts` `rawRecordJson` takes a `TimelineEntry` only (pinned in `packages/devtools/test/surface.tst.ts` line ~ "rawRecordJson refuses a Question", `NOT_CALLABLE_PIN_BUDGET` row `packages/devtools/test/surface.tst.ts: { callable: 1 }` at `check-house-style.mjs:1155`). The new negative pin either joins that file (callable count 1 → 3) or a new `packages/devtools/test/model/ExportTest.tst.ts` row; update the AGENTS.md §6 table in the same edit. `exportTest` returns a plain value, so a bare pin is valid.
- Emitted text targets: `fromJsonValue` (`core/src/Policy.ts:1057`), `scriptedPort` + `replyTable` (`core/src/PortDoubles.ts:44, 107`), `mergePorts` (`core/src/Ports.ts:234`). Every value through `JSON.stringify`.
- Goldens under `packages/devtools/test/exported/` are test scope: a failing port written as `scriptedPort(port, () => PortReply.fail(...))` costs no `PORT_DOUBLE_BUDGET` row (budget at `check-house-style.mjs:1296`); `HAS_CUSTOM_BUDGET` (line 620) stays untouched because a `HasCustom` leaf appears as JSON data, and `hasCustom(` must not appear. Test files must not mention `qadi.*` span keys or `qadi_*` metric ids outside titles.

### Text modules (`PinsText`, `ExportTestText`, `PolicyDiffText`, `ImpactReplayText`, `CoverageText`) and `DockText` groups

**Analog:** `TimelineDiffText.ts` lines 1-40 (header, `TimelineDiffCard`, interface), 108-134 (value object, `card(...)` helper, `counted(...)`). One interface + one `const xText: XText = {...}`; sentences built only from the value given. Labels go into `DockText.ts` (interface line 25, value line 107) as new groups. Island `state/` re-exports, never words its own.

### `state/Tabs.ts`, `state/InspectorView.ts`

`Tabs.ts`: `TAB_ORDER` (insert `"pins"` after `"simulator"`), `TAB_LABELS`, `TAB_COUNTS` (each `Record<TabId, …>` fails to compile until a row exists), `LAST` stays `"questions"`. `InspectorView.ts`: `SubView` union line 18, `POSITION` line 20, `SUB_VIEW_LABELS`; `inOrder` from `state/Words.ts:22`.

### Panels

`WhyNotPanel.tsx` imports (lines 13-19): `react` hooks, `type { DockModel } from "@qadi/devtools"`, layout from `../../state/*View.ts`, `focusWithRing` from `../Focus.ts`, `useStore` from `../Store.ts`. Copy-as-test copies `RawJsonPanel.tsx` (selectable `<pre>`, `Clipboard.ts` `copyText` at line 18 answering `CopyResult = "Copied" | "Unavailable" | "Refused"`). Explorer segment replaces the toggle at `PolicyExplorer.tsx:35-36` (`session.setView(...)`). No `innerHTML`, no `runSync` (`devtools-ui-renderer`); geometry through `style.setProperty`; hatch/shade as classes in `Stylesheet.ts`.

### Agreement corpus

`AgreementFeature.ts`: `export type AgreementFeature = "simulation" | "whatIf" | "replay" | "remedies" | "whyNot";` → full union with `pins | exportTest | policyDiff | impactReplay` (update its doc list). `runners.ts:283-289`:
```ts
export const runners: Record<AgreementFeature, Runner> = { simulation, whatIf: whatIfRows, replay, remedies, whyNot: whyNotRows };
```
Runner shape: `runners.ts:117-120` (`simulate(...).pipe(Effect.map((outcome) => [{ name, question, verdict: verdictOf(outcome) }]))`); `reference` (line 105) is `evaluate`'s verdict.

### Spike (D-21 to D-24)

**Analog:** `.planning/phases/QD-122-dock-island/spike/` (tracked): `criteria.json` (`host`, `judged_on`, `criteria[].id/title/inputs/measures[{name, op, bound, unit, scope}]`), `results.json`, `verdict.json`, and `verdict.mjs` (header: usage lines, `--self-test`, exit 0 on a miss, 2 when undecidable; lives in the phase dir so it re-runs after the spike code is deleted). For 125: S1-S5 as `criteria[]`, seeds in `inputs`; commit `criteria.json` before `packages/devtools/spike/replay-source/`.

### Plain-page height pin

**Analog:** `examples/plain-page/e2e/toolbar.spec.ts` (whole file): `test.use({ viewport: { width: 1280, height: 800 } })`, helpers `dock, grid, openDock` from `./dock.ts`, `locator.evaluate((node) => node.getBoundingClientRect().height)` against a constant, tab opened by `getByRole("tab", { name: /^Policies/ })`. Port 3231.

## Shared Patterns

- **Sealed evaluation:** only `simulate` under fixtures; agreement member per verdict-producing feature.
- **Stated run:** `makeStatedRun` per session; `live.guard` for writes; `Running { done, total }`.
- **Closed unions + module-scope `Match.tagsExhaustive`**; full-union edits for `TabId`, `ExplorerView`, `SubView`, `AgreementFeature`, `ModelStoreName`.
- **Untrusted text → `untrustedDecoder`** with `unknownKeys: "refuse"`; refusal is a state.
- **Surface obligations per new public name:** a line in `packages/devtools/src/index.ts` (value group then type group, module-path order; e.g. lines 262-269), a row in `spec/overview.md` (format of lines 1042-1046), a value line in `packages/devtools/test/surface.test.ts` (sorted list, e.g. lines 62-64 / 146-147), a type line in `packages/devtools/test/surface.tst.ts` (lines ~103-105), and a `DEVTOOLS_RUNTIME_PROBES` entry in `scripts/check-package-install.mjs` (line ~255) for each value; the same for `@qadi/devtools-ui` (`testExport` option) in its own surface files.
- **Budgets:** `POLICY_WALK_BUDGET` (5251) unchanged unless `Remedies.ts` identifiers move; `UNTRUSTED_DECODE_BUDGET` (871) unchanged; `HAS_CUSTOM_BUDGET` (620) unchanged; `PORT_DOUBLE_BUDGET` (1296) unchanged if goldens use `scriptedPort`; `MODULE_STATE_BUDGET` (1087) unchanged (pin id counter lives in a closure, not a module `let`); `NOT_CALLABLE_PIN_BUDGET` (1127) gains the `exportTest` pins, with AGENTS.md §6 table edited together.

## No Analog Found

| File | Reason |
|---|---|
| Exported-text parse property test | No test parses generated TS; use `typescript`'s `createSourceFile` directly in the test (scans in `scripts/lib/*-scan.mjs` show the API) with `FastCheck` as in `TimelineDiff.test.ts`. |
| Golden regenerate-and-compare | No existing byte-compare golden; `HostKinds.test.tsx` shows `node:fs` reads in test scope (allowed there). |

## Metadata

**Search scope:** `packages/devtools/src/model`, `packages/devtools/test/agreement`, `packages/devtools-ui/src`, `packages/core/src`, `scripts/`, `examples/plain-page/e2e`, `.planning/phases/QD-122-dock-island/spike`
**Pattern extraction date:** 2026-12-08
