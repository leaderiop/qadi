# Deferred items

## From plan 126-09

- `bash spec/scripts/verify-traceability.sh --strict` fails `§4 test files -> disk`: `spec/traceability.md` still names `packages/devtools/test/model/RemediesGrant.test.ts` (the BEH-QD-978 and INV-QD-485 rows and the test index), which plan 06 deleted when its cases moved into `packages/devtools/test/model/Grants.test.ts`. Out of scope for plan 09; the next plan that edits those rows should point them at `Grants.test.ts`. Every other strict check passed.
  status: acknowledged

## Found in plan 17 (not caused by it)

- `packages/devtools/test/surface.tst.ts` lines ~707-712 pin `keyof MatrixSession` and `keyof WhoCanSession` to the member lists
  of plan 12, and `pnpm test:tstyche packages/devtools` fails on both. Plan 16 added members to those sessions
  (`addSubjectChip`, `removeSubjectChip`, `observed`, `remedyPlan`, ...) without updating the pins; plan 17 changed neither interface.
  A value-pin expectation: the owner decides, or the plan that owns the session surface (plan 18) states the new member lists.
  status: acknowledged

## Found in plan 25 (not caused by it)

- `examples/plain-page` e2e, production build (`pnpm build` then `playwright test e2e/a11y.spec.ts e2e/isolation.spec.ts`): the open-dock axe scan
  fails on the Simulator tab (an `incomplete` color-contrast result on `.qd-sim-label` under `qadi-subject-attributes`, partially obscured), and the
  320 px isolation scan fails on the Access tab (the dock body's `scrollWidth` is 2246 against a client width of 320). Both tabs are earlier plans'
  and neither fails on a path plan 25 touches. Plan 25 raised both specs' tab counts to eleven and, with a throwaway copy of each spec that visits the
  Sandbox tab alone (deleted after), found the production Sandbox tab (one sentence) clean under axe in both schemes and not scrolling sideways at 320 px.
  The Sandbox tab under a development build is not covered by that e2e (it serves the production build).
  status: acknowledged

### Fixed after plan 25

- The Access tab's 320 px overflow is fixed in `d80b52037`: the cause was the Access form's `<select>` (a long option, such as a whole resource id,
  gave it a 2202 px width inside an `inline-flex` field), not the matrix grid; the field and its select now have `min-width: 0`.
- The Simulator's `incomplete` color-contrast result is fixed in the commit that follows `d80b52037` as an accepted-undecided row in
  `examples/plain-page/e2e/a11y.spec.ts`: nothing overlaps the label; the form is taller than the dock body, so the scroll edge (the viewport's bottom
  edge) cuts the label of the row it reaches, and axe cannot hit-test the cut part. The same class as the accepted `.qd-ink--deny` row.
- Superseded by owner decision (2026-12-10, "Check by position"): the Simulator item, and the `.qd-ink--deny` row it matched, are now accepted by measured
  geometry and no selector. `examples/plain-page/e2e/a11y.spec.ts` accepts a `partially obscured` color-contrast result only when the page shows that the
  node's box straddles the client-box edge of a scrolling ancestor (or the viewport) and every sampled point of its part inside that box hits the node, a
  descendant or one of its own ancestors (a scroll clip, not another element). A node inside every scroll box, or covered by another element, still fails;
  proven with a throwaway overlay test (deleted).
  status: acknowledged

### Found by plan 28

- `pnpm exec tsc -p tsconfig.test.json` (the second half of `pnpm typecheck`) is red on four test files of earlier plans of this phase, none touched by plan 28:
  `packages/devtools-ui/test/dock/LaneLog.test.ts:159`, `packages/devtools-ui/test/state/InspectorView.test.ts:136` and `packages/devtools/test/model/RawRecord.test.ts:48`
  build a `FaultSet` from a `HashMap<string, ...>` (the key type is the closed port-name union), and `packages/devtools-ui/test/dock/Shell.test.ts:583` renders
  `Dock` without the `lane` prop plan 27 made required. A later plan (or plan 36's gate run) must fix them; they are type errors only, the suites pass.
  status: resolved
  **Fixed by plan 29 (first task):** the three `FaultSet`s are built with `HashMap.fromIterable<PortName, PortFault>` and `Shell.test.ts` passes a `makeLaneSession(dock.model.sandboxLane)` lane; no assertion changed, `pnpm exec tsc -p tsconfig.test.json` exits 0.
