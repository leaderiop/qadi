---
"@qadi/react": minor
---

An allow that carries a binding (non-advisory) obligation is no longer read as an allow by `useCan`, `Can` or `useProjected`, because a component cannot discharge the duty; this is how `@qadi/effect-ui`'s readers already read it. `useCan` is now `false` for it, `Can` renders its `fallback` (and nothing when `fallback` is a function, as there is no denial to hand it) instead of its children, and `useProjected` projects `{}` instead of the fields the decision listed. `Cannot` still renders nothing for an allow. An allow with only advisory obligations reads as before in all three.
