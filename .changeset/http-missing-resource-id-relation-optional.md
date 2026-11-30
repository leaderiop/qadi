---
"@qadi/http": minor
---

**Breaking.** `MissingResourceIdResponse` carries `relation` only when the error has it, following `@qadi/core`'s optional member, so a client that reads `relation` unconditionally finds it absent for a request whose leaf's name is not a string.

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
