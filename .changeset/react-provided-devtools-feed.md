---
"@qadi/react": minor
---

0.13: `useProvidedDevtoolsFeed()` and its type `ProvidedDevtoolsFeed`. The hook reads the enclosing `QadiProvider` without throwing: it answers `undefined` outside a provider, and inside one the provider's `gates`, `questions`, `onInvalidate`, `diagnostics` (`{ layer }`) and subject key. It is what `<QadiDevtools url="/api" />` from `@qadi/devtools-ui/react` reads, so a host no longer spreads `useDevtoolsFeed()` into the element. `useDevtoolsFeed(extra)` is unchanged, and still requires a provider.

Upgrade: nothing breaks. See "0.13: devtools in two calls, and the dock loads on demand in production" in the upgrade guide, `/docs/reference/upgrading/`.
