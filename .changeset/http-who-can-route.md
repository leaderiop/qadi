---
"@qadi/http": minor
---

**Breaking.** `@qadi/http` gains the who-can grant route. `whoCanRoute(permission, policy, options?)` (with `WhoCanRouteOptions`) mounts `GET /__who-can` (`devtoolsPath("whoCan", prefix)`), a guarded route that answers an exact `204` with no body, `cache-control: private, no-store` and `vary: Cookie` to a permitted subject and the guard's `403` to everyone else, whatever query it is sent. It is the grant and nothing more: it computes nothing and takes no subject, policy or resource, because who-can lists the subjects a policy admits and is an enumeration oracle. It lists itself in `PermissionRegistry` and sits inside the `devtoolsCors` allowlist.

`devtoolsRoutes` takes `whoCan?: { permission, policy? }` and mounts the route only when it is given. The policy defaults to the read policy and `hasPermission(permission)` together, so neither permission alone grants it.

Breaking: `DevtoolsRoute` gains `"whoCan"` (`devtoolsPath("whoCan")` is `/__who-can`), so an exhaustive match over it, or a `Record<DevtoolsRoute, …>`, gains a case, and `devtoolsCors` with no `routes` option now answers the who-can path too.

Upgrade: add the `whoCan` case wherever a `DevtoolsRoute` is matched or a table is keyed by it. A host that never matched the union and does not mount the route needs nothing.

Breaking: `@qadi/http` gains `DevtoolsPermissionShared`, a tagged error (`grant: "remedies" | "whoCan"`), and `devtoolsRoutes` throws it at the call when a `whoCan` or `remedies` permission equals the read permission, because the grant's default policy is the read policy and `hasPermission(permission)` together and one permission for both would give every reader the grant. `@qadi/devtools/server`'s `devtoolsServer` throws the same class and `@qadi/devtools/server` exports no copy of its own. Upgrade: give each grant a permission of its own; a host that wants the read permission to carry a grant omits the option.

