# Deferred items

## From plan 126-09

- `bash spec/scripts/verify-traceability.sh --strict` fails `§4 test files -> disk`: `spec/traceability.md` still names `packages/devtools/test/model/RemediesGrant.test.ts` (the BEH-QD-978 and INV-QD-485 rows and the test index), which plan 06 deleted when its cases moved into `packages/devtools/test/model/Grants.test.ts`. Out of scope for plan 09; the next plan that edits those rows should point them at `Grants.test.ts`. Every other strict check passed.

## Found in plan 17 (not caused by it)

- `packages/devtools/test/surface.tst.ts` lines ~707-712 pin `keyof MatrixSession` and `keyof WhoCanSession` to the member lists
  of plan 12, and `pnpm test:tstyche packages/devtools` fails on both. Plan 16 added members to those sessions
  (`addSubjectChip`, `removeSubjectChip`, `observed`, `remedyPlan`, ...) without updating the pins; plan 17 changed neither interface.
  A value-pin expectation: the owner decides, or the plan that owns the session surface (plan 18) states the new member lists.

## Found in plan 25 (not caused by it)

- `examples/plain-page` e2e, production build (`pnpm build` then `playwright test e2e/a11y.spec.ts e2e/isolation.spec.ts`): the open-dock axe scan
  fails on the Simulator tab (an `incomplete` color-contrast result on `.qd-sim-label` under `qadi-subject-attributes`, partially obscured), and the
  320 px isolation scan fails on the Access tab (the dock body's `scrollWidth` is 2246 against a client width of 320). Both tabs are earlier plans'
  and neither fails on a path plan 25 touches. Plan 25 raised both specs' tab counts to eleven and, with a throwaway copy of each spec that visits the
  Sandbox tab alone (deleted after), found the production Sandbox tab (one sentence) clean under axe in both schemes and not scrolling sideways at 320 px.
  The Sandbox tab under a development build is not covered by that e2e (it serves the production build).
