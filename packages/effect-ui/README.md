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

The binding grows over the milestone that builds it; this release exports `SubjectState`,
the state kept for the subject. The contract of each part is in
[`spec/behaviors/35-effect-ui.md`](https://github.com/leaderiop/qadi/blob/main/spec/behaviors/35-effect-ui.md).
