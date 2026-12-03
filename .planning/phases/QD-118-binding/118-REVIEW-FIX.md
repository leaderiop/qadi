---
phase: QD-118-binding
fixed_at: 2026-12-03T00:00:00Z
review_path: .planning/phases/QD-118-binding/118-REVIEW.md
iteration: 1
findings_in_scope: 5
fixed: 3
skipped: 1
partial: 1
status: partial
---

# Phase QD-118: Code Review Fix Report

**Fixed at:** 2026-12-03
**Source review:** .planning/phases/QD-118-binding/118-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 5 (WR-01 to WR-05)
- Fixed: 3 (WR-03, WR-04, WR-05)
- Partially fixed: 1 (WR-01)
- Skipped: 1 (WR-02, needs owner approval)

**Verification ran** in the main checkout (`workflow.use_worktrees` is `false`), not an isolated worktree:
`pnpm check:pr` exit 0 (`reports/118-fix-check-pr.log`), run after all four commits.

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

## Partially Fixed

### WR-01: Brand minted by an overload cast, and the gate prop schema mints the brand on decode

**Files modified:** `packages/effect-ui/src/Gates.ts`, `packages/effect-ui/src/Asking.ts` (comment), `packages/core/src/PolicyCatalog.ts` (comment), `packages/effect-ui/test/Gates.tst.ts`, `spec/behaviors/35-effect-ui.md`, `.changeset/effect-ui-binding.md`
**Commit:** 30a2b163
**Status:** fixed for `Gates.ts`; not fixed for the two overloads (`projected` in `Asking.ts`, `nameRef` in `PolicyCatalog.ts`).

**Gates (fixed).** A gate's `resource` prop schema is now the plain `ResourceWire`, so decoding no longer stamps the `ProjectedResource` brand on arbitrary wire data. A projection `projectFor` cut is a `ResourceWire` and is still accepted, so the existing pin ("a gate's resource prop takes a projection made for any one policy") stays green. BEH-QD-894 (signatures and as-built text) and the changeset say so; spec revision 1.22. Type pin added: "a gate's resource prop is the plain wire form, not a brand the props cannot check" (`Component.Props<typeof Can>["resource"]` is `ResourceWire | undefined`). Seen red first.

**The overloads (not changed, reviewer's route does not compile).** The reviewer's generic wrapper (`<N>() => Brand.nominal<P<N>>()`) typechecks only to create the constructor. Calling it inside a function generic in `N`, which `projectFor<N>` and `definePolicies.ref<N>` are, fails with TS2345 on the installed `effect@4.2.0`: the constructor's parameter is `Brand.Unbranded<B>`, a conditional type TypeScript leaves unresolved while the brand key (`ProjectedFor:${N}`, `PolicyRef:${N}`) is open, so no wire object or text is assignable to it. I reproduced it in a scratch file and in both real call sites. The overloads stay, and their comments now give that exact reason (the previous comment's "cannot be made generic" was loosely worded). If the owner wants the overloads gone, the brand has to be redesigned so its key is not generic (a phantom type parameter instead of a template key), which is a public type change to `PolicyRefOf`/`ProjectedResource`; not attempted.

## Skipped Issues

### WR-02: `ClientDecisionWireKeyless`'s static `Encoded` type still admits a `subjectKey`

**File:** `packages/core/src/ClientDecisionWire.ts:74-124`
**Reason:** skipped: needs owner approval. The fix needs an existing budget row to change.
**Original issue:** the keyless arms are built by builders over `KeyField`, so `Encoded` keeps `subjectKey?: string` for rows that must carry none.

What I found:
- The reviewer's route, builders generic in the key field (`<K extends KeyField>(subjectKey: K)`), does not compile. The decode and encode getters cannot be typed against the key-dependent `View<…, K>` (TS2322/TS2339 in both getters), and the encode result cannot be proven assignable to `Encoded` for an open `K`.
- A working design exists: four non-generic arms (keyed and keyless, Allow and Deny) sharing the field structs, one decode getter per verdict and a keyless encode that refuses a keyed seed. With it `ClientDecisionWireKeyless["Encoded"]["subjectKey"]` is `undefined`, and `DecisionsWire.ts`'s `answerOf` stops compiling until it encodes through a new keyless encoder, `encodeKeylessDecision` (which is the type hole showing up, since it returned a keyed row type as a reply row). I implemented it, with a `.tst.ts` pin and a runtime test, and all tests and `pnpm test:tstyche` passed.
- It needs four `Schema.decodeTo` tokens in `ClientDecisionWire.ts`, and `UNTRUSTED_DECODE_BUDGET` (`scripts/check-house-style.mjs`) plus the AGENTS.md section 7a table row allow exactly 2 for that file: `[untrusted-decode] declares 2 untrusted-decode token(s), found 4`. Changing a budget row is not mine to do, so I reverted the whole change (no commit).
- Existing expectation: `packages/core/src/ClientDecisionWire.ts` count **2** ("each seed arm's `Schema.decodeTo`"). Proposed: **4** (the keyed and keyless arm of each verdict), in both the budget and the AGENTS.md table row, plus a core changeset. The tests and pin that go with it: `ClientDecisionWire.tst.ts` (`ClientDecisionWireKeyless["Encoded"]["subjectKey"]` is `undefined`, twin: the keyed seed's is `string | undefined`) and an `encodeKeylessDecision` test (a keyless seed encodes as its keyed form, a keyed seed is refused).
- The implementation is saved at `/private/tmp/claude-502/-Users-mohammadalmechkor-Projects-Perso-qadi/3af21816-922c-42b2-8bcb-cdeeb376e827/scratchpad/` (`CDW.sep.ts`, `DecisionsWire.sep.ts`, `ClientDecisionWire.tst.ts`); that location may be cleared.

---

_Fixed: 2026-12-03_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
