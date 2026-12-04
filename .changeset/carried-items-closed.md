---
"@qadi/core": patch
"@qadi/devtools": patch
"@qadi/react": patch
---

Documentation only. The feed input types say to memoise each input, since each is compared by identity. The React README warns against wrapping Qadi's atoms in `@effect/atom-react`'s `RegistryProvider` under `<Activity>`. The port key walk states its one residual exactly. No behaviour changes.
