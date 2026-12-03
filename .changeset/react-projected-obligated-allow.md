---
"@qadi/react": minor
---

`useProjected` now projects `{}` for an allow that carries a binding (non-advisory) obligation, as it does for a denial, a failure and a pending decision: the component cannot discharge the duty, so none of the record is shown, which is how `@qadi/effect-ui`'s `visibleOf` and `isVisible` read it. Before, such an allow projected the fields its decision listed. An allow with only advisory obligations still projects its visible fields, and `useCan` is unchanged.
