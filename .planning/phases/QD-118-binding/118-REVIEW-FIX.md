---
phase: QD-118-binding
fixed_at: 2026-12-03T00:00:00Z
review_path: .planning/phases/QD-118-binding/118-REVIEW.md
iteration: 1
findings_in_scope: 5
fixed: 5
skipped: 0
status: all_fixed
---

# Phase QD-118: Code Review Fix Report

**Fixed at:** 2026-12-03
**Source review:** .planning/phases/QD-118-binding/118-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 5 (WR-01 to WR-05)
- Fixed: 5 (WR-01 to WR-05); WR-01 and WR-02 were first held for owner approval and fixed after it (iteration 1, second pass)
- Skipped: 0

**Verification ran** in the main checkout (`workflow.use_worktrees` is `false`), not an isolated worktree:
`pnpm check:pr` exit 0 after the first three commits (`reports/118-fix-check-pr.log`) and exit 0 again after the WR-02 and WR-01 redesign commits (`reports/118-fix2-check-pr.log`).

## Fixed Issues

### WR-03: A hung decisions POST leaves entries pending forever

**Files modified:** `packages/effect-ui/src/DecisionBatcher.ts`, `packages/effect-ui/test/DecisionBatcher.test.ts`, `spec/behaviors/35-effect-ui.md`, `.changeset/effect-ui-binding.md`
**Commit:** 5e263dbb
**Applied fix:** The request and its body read are bounded by `Effect.timeout("10 seconds")` inside the pipeline, before `catchCause`, so a stalled request is a transport failure and every batched entry completes with `DecisionUnavailable("Evaluation")` (fail-closed). The query's existing 5 second refetch rule then asks again. The bound is a module constant and not a `remoteEvaluation` option (nobody asked for a knob; no new surface, no barrel or overview change). BEH-QD-891 states the 10 second bound in its requirement, the completion table and the pinned-by text; spec revision 1.23.
**Test added:** "a request that never answers completes every entry with Evaluation once the bound passes, and not before" (an `HttpClient` that never replies, `TestClock`, `pollUnsafe` at 9 seconds and at 11 seconds). Seen red before the fix: the fibers were still open after the bound.

### WR-04: The re-check is gated on a marker the page payload controls

**Files modified:** `packages/effect-ui/src/PageState.ts`, `packages/effect-ui/test/PageState.test.ts`, `spec/behaviors/35-effect-ui.md`, `.changeset/effect-ui-binding.md`
**Commit:** 169d244a
**Applied fix:** `readPageState` refuses the whole payload when `qadi/Decision` entries are present (a non-empty list) and the `qadi/HydrationMarker` entry is not exactly one settled tuple answering `"server"` (absent, `"client"`, empty, repeated, not a list). A marker with no decisions is adopted whatever it says. Refusal tag chosen: the existing `Malformed`, because a payload whose seeds come without the server's marker is not what the server writes. So the closed `PageStateRefusal` union, the metric series and `25-inspection.md` are untouched. BEH-QD-896 gains the requirement and the as-built text; spec revision 1.24.
**Tests added:** "decision entries with no server marker beside them are Malformed, so a page cannot opt out of the re-check" (control: the real marker adopts; absent, `"client"`, empty, two tuples, non-list each refused, counting 2 entries) and "a marker with no decision entries is adopted whatever it says". Seen red before the fix.

### WR-05: A throwing `onSeedSuperseded` turns a successful evaluation into a defect

**Files modified:** `packages/effect-ui/src/DecisionLayer.ts`, `packages/effect-ui/test/hydration/StartupRecheck.test.ts`, `spec/behaviors/35-effect-ui.md`, `.changeset/effect-ui-binding.md`
**Commit:** 970fa61f
**Applied fix:** The callback runs under `Effect.try(...).pipe(Effect.ignore)`, so a throw is contained and the entry keeps the decision it evaluated. BEH-QD-891 and BEH-QD-895 state it; spec revision 1.25.
**Test added:** "a callback that throws does not lose the decision it was told about", through the real hydration harness (added an optional `throwing` field to its `Run`; no existing expectation changed). Before the fix the third gate rendered nothing (`a:allowedb:denied`); after it, `a:allowedb:deniedc:denied`. Seen red first.

### WR-01: Brand minted by an overload cast, and the gate prop schema mints the brand on decode

**Files modified:** `packages/effect-ui/src/Gates.ts`, `packages/effect-ui/src/Asking.ts`, `packages/core/src/PolicyCatalog.ts`, `packages/effect-ui/test/Gates.tst.ts`, `packages/effect-ui/test/Asking.tst.ts`, `packages/core/test/PolicyCatalog.tst.ts`, `spec/behaviors/35-effect-ui.md`, `spec/behaviors/19-hydration.md`, `spec/overview.md`, `spec/traceability.md`, `.changeset/effect-ui-binding.md`, `.changeset/core-policy-catalog.md`
**Commits:** 30a2b163 (gate prop), 88a8628f (brand redesign)
**Applied fix, in two steps:**
1. A gate's `resource` prop schema is the plain `ResourceWire`, so decoding no longer stamps the `ProjectedResource` brand. A projection `projectFor` cut is a `ResourceWire` and is still accepted (BEH-QD-894). Type pin added to `Gates.tst.ts`, seen red first.
2. After owner approval of a public-type change, the overload-minted brands are replaced. The first attempt (a generic `Brand.nominal<…>()` over a brand key holding `N`) cannot compile, because `Brand.Unbranded<B>` stays unresolved while a brand key is open (TS2345). So `N` is no longer in a brand key: `PolicyRefOf<N>` is `PolicyRefWire & Brand<"NamedPolicyRef"> & NamesPolicy<N>` and `ProjectedResource<Ref>` is `ResourceWire & Brand<"Projected"> & ProjectedForPolicy<PolicyNameOf<Ref>>`, where the phantom is an optional field typed `(name: N) => N` (invariant, type-only, no value has it). Both brands are made by one generic `Brand.nominal` constructor each (`refFor<N>()`, `projectedForPolicy<N>()`): no overload, no `as`, no disguised cast. The concrete brand key keeps plain refs and plain wire objects out; the invariant phantom keeps one policy's ref or projection out of another's slot, as before. BEH-QD-882, BEH-QD-892, the `overview.md` row, traceability and both changesets are updated.
**Existing pins and tests:** none changed. Every existing negative and positive pin (`Asking.tst.ts`, `Gates.tst.ts`, `PolicyCatalog.tst.ts`, `Reading.tst.ts`) and test passed unedited. Added assignability pins (each with a twin) that a ref or projection for one policy is no other's and that a plain `PolicyRefWire` or `ResourceWire` is neither. These are regression pins and passed on first run, since the old design also refused them. No `NOT_CALLABLE_PIN_BUDGET` row moved.

### WR-02: `ClientDecisionWireKeyless`'s static `Encoded` type still admits a `subjectKey`

**Files modified:** `packages/core/src/ClientDecisionWire.ts`, `packages/core/src/DecisionsWire.ts`, `packages/core/test/ClientDecisionWire.tst.ts` (new), `packages/core/test/ClientDecisionWire.test.ts`, `scripts/check-house-style.mjs`, `AGENTS.md`, `.changeset/core-decisions-wire.md`, `spec/behaviors/19-hydration.md`, `spec/traceability.md`
**Commit:** d5b3300b
**Owner-approved budget change 2→4:** `UNTRUSTED_DECODE_BUDGET`'s `packages/core/src/ClientDecisionWire.ts` row (and its AGENTS.md section 7a table row, whose "Why" now names the keyless arms) goes from 2 to 4 `Schema.decodeTo` tokens: the keyed and the keyless arm of each verdict, all still run only through `untrustedDecoder`. No other pinned row moved: no `NOT_CALLABLE_PIN_BUDGET` row (the new `.tst.ts` has positive pins only), no other budget.
**Applied fix:** four non-generic arms over shared field structs and one decode getter per verdict. A keyless arm's `Encoded` has no `subjectKey`, and encoding a keyed seed through it is refused (`transformEffect` failing, as a key is on decode). `answerOf` in `DecisionsWire.ts` now encodes through the new `encodeKeylessDecision` (module-exported, out of the barrel), which is the type hole the review named surfacing as a compile error. BEH-QD-886 and its pinned-by text, the traceability rows and the `core-decisions-wire` changeset are updated.
**Tests added:** `ClientDecisionWire.tst.ts` (`ClientDecisionWireKeyless["Encoded"]["subjectKey"]` is `undefined`, twin: the keyed seed's is `string | undefined`), seen red first, and "ClientDecisionWireKeyless encode" in `ClientDecisionWire.test.ts`.

---

_Fixed: 2026-12-03_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_

## Iteration 2 (2026-12-03)

The iteration-2 review (118-REVIEW.md, `iteration: 2`) verified WR-02, WR-03 and WR-05 and the WR-01 brand redesign, and found one new warning in the WR-04 fix:

| Finding | Status | Commit | Change |
|---------|--------|--------|--------|
| WR-01 (iter 2): the server marker was accepted under any args key, while `RecheckOnAdoption` peeks `{}`, so a decoy key suppressed the re-check | fixed | 7a862b82 | `markedByServer` requires `entry[0] === "{}"`; the test pins the shipped key as `{}` and refuses a decoy `["x", 0, "server", …]` (seen red first: `expected 'Adopt' to equal 'Malformed:2'`); BEH-QD-896 states the key (spec 1.27) |

IN-06 (a swallowed `onSeedSuperseded` throw leaves no log or metric) and IN-01..IN-05 remain info, out of fix scope.
