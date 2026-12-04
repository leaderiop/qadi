---
"@qadi/core": minor
"@qadi/devtools": patch
---

`@qadi/core` exports `thrownName`, a caught value's name or type for a log line: an `Error`'s `name` when it is an identifier of at most 64 characters, otherwise the value's `typeof`, and `unknown` where reading either throws. It never returns any part of a message and never throws. `@qadi/devtools`' source reads it in place of its own copy, with the same names.
