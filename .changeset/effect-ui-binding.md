---
"@qadi/effect-ui": minor
---

`@qadi/effect-ui` is a new package that binds Qadi to Effect UI (`effect/ui`, peer `effect ~4.2.0`), reading every decision through `@qadi/core`. This release adds `SubjectState`, the schema (and type) of the state a binding keeps for the subject: `undefined` until it is known, then the subject's key and the subject as a redacted wire form.
