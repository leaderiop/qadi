---
"@qadi/devtools": minor
---

`devtoolsServer` takes `whoCan` (the who-can grant behind its own permission): `whoCan?: { permission, policy? }` mounts `/__who-can`, an exact empty `204` to a viewer holding both the read permission and the who-can permission (the policy you give replaces that default), the guard's `403` to everyone else. In development it is mounted when the option is given, and in production only when `allowInProduction` names `"whoCan"` as well; naming it without the option throws when the preset is built. The route answers no subjects and computes nothing: who-can is the dock's, over candidates the dock holds.

Upgrade: add `whoCan` to `devtoolsServer`'s options to keep who-can, and the `whoCan` case wherever `DevtoolsRoute` (from `@qadi/http`) is matched, as `allowInProduction` now accepts it. A host that does not use who-can needs nothing.
