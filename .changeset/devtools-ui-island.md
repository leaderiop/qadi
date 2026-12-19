---
"@qadi/devtools-ui": minor
---

`@qadi/devtools-ui` is a new package: the Qadi devtools dock as an island. `mountDevtools(element, options)` mounts the dock into one open shadow root on any element and returns `{ configure, unmount }`; `QadiDevtools` from `@qadi/devtools-ui/react` and `devtoolsMount` from `@qadi/devtools-ui/effect-ui` are thin wrappers that only forward to it. The options are the dock model's inputs plus `unknownParents`, `onInvalidate` and `shell` (`placement`, `theme`, `toggleKey`, `styleNonce`). The dock starts collapsed to a pill, toggles with Alt+Shift+Q by key code, keeps its placement, size and theme in local storage, writes no inline style (a page under `style-src 'self'` renders it styled) and renders with React 19, the renderer a pre-registered spike chose (ADR-QD-242). Peers: `react` and `react-dom` `>=19.2.4`, `effect ~4.2.0`.

Upgrade: a host that rendered `DevtoolsDock` from `@qadi/devtools/react` installs this package and renders `QadiDevtools` with the same props, or calls `mountDevtools` on an element. See `/docs/packages/devtools-ui/`.
