---
"@qadi/devtools": minor
"@qadi/devtools-ui": minor
---

0.13: a `credentials` option states whether the devtools requests carry cookies. `MountDevtoolsOptions` (and so `QadiDevtools`' props and `devtoolsMount`' args) takes `credentials?: "omit" | "same-origin" | "include"`, which the mount hands to the decision stream, the diagnostics poll and the on-demand probe alike; `"include"` with the server's `cors: { origins, credentials: true }` is how a dock on another origin authenticates by session cookie. `sourceFromStream` and `fetchDiagnostics` take the same option.

`fetchDiagnostics` now lays `cache: "no-store"` and `redirect: "manual"` over a `FetchHttpClient.RequestInit` in the caller's context instead of replacing it, so a host's other fields (and its `credentials`) are kept; before, they were dropped from every probe and poll. A `headers` effect that dies answers `Unreachable` instead of ending the probe or freezing the poll. The on-demand mount probes again when `url`, `headers` or `credentials` change during a probe, and reports a throwing `onLoad` to the page's error handler instead of dropping it.
