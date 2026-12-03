# @qadi/effect-ui

Effect UI binding for [`@qadi/core`](https://www.npmjs.com/package/@qadi/core).
Decisions asked as queries and read through core.

```sh
pnpm add @qadi/effect-ui @qadi/core effect
```

## What it is, and what it is not

A binding over `effect/ui`, which is `@stability unstable` and may change in a minor
release of `effect`, so this package peers `effect ~4.2.0` and not the caret range the
other packages use. A decision's state is read through `@qadi/core`'s `outcomeOf`, never
directly, so a decision being re-checked is not a decision.

**A decisions allow is presentation, never enforcement.** It decides what a page shows,
and the server still enforces every request itself (`addGuardedRoute`, `guardApi`).

**A hydrated page re-checks its seeds once you place `RecheckOnAdoption`.** A seed a server
rendered is a projection, never this client's answer. A layer cannot re-check it, so place
`RecheckOnAdoption(h, { props: {} })` once under your root: after the page adopts its server
render it re-checks every hydrated decision (and, on a page that was not hydrated, does
nothing). An app that does not place it leaves its seeds un-rechecked until they go stale.
Pass `onSeedSuperseded` to `decisionLayer`'s client role to hear of each seed whose verdict
changed, and list `QadiDecision` in the `invalidates` of any mutation that can change a
decision, or issue `RecheckDecisions`, to re-check on demand.

The binding grows over the milestone that builds it; this release exports `SubjectState`,
the state kept for the subject. The contract of each part is in
[`spec/behaviors/35-effect-ui.md`](https://github.com/leaderiop/qadi/blob/main/spec/behaviors/35-effect-ui.md).
