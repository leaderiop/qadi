---
"@qadi/http": minor
---

**Breaking.** 0.13: the devtools routes gain a fifth, `/__remedies`, the grant behind which the dock shows remedies. `DevtoolsRoute` becomes `"decisions" | "backlog" | "permissions" | "diagnostics" | "remedies"`, and `devtoolsPath("remedies", prefix)` is its address.

`remediesRoute(permission, policy, options?)` mounts `GET /__remedies` through `addGuardedRoute`, so it lists itself in `PermissionRegistry` and a refused probe leaves the guard's one logged denial line. A permitted subject gets exactly `204` with no body, `cache-control: private, no-store` and `vary: Cookie`; a denied or anonymous request is the guard's `403`, and only `GET` is served. `RemediesRouteOptions` is `{ prefix? }`. It has no unguarded form. `devtoolsRoutes` takes `remedies: { permission, policy? }` (the policy defaulting to `hasPermission(permission)`) and mounts the route only when it is given: the read permission never grants remedies, and `cors` answers the new path's preflight like the others.

Upgrade: a host with a `Record<DevtoolsRoute, …>` or an exhaustive match over the route names gains the `"remedies"` case (the compiler lists it). A host that guards its routes by hand mounts nothing new until it passes `remedies`, and without it no `/__remedies` exists, so the dock of such a host shows no remedy. To offer remedies, give `devtoolsRoutes` or `devtoolsServer` a `remedies` option whose policy requires both the read permission and the remedies one. See "0.13: the dock explains a decision, and remedies need a grant" in the upgrade guide, `/docs/reference/upgrading/#013-the-dock-explains-a-decision-and-remedies-need-a-grant`.
