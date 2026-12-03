---
"@qadi/effect-ui": minor
---

`@qadi/effect-ui` is a new package that binds Qadi to Effect UI (`effect/ui`, peer `effect ~4.2.0`), reading every decision through `@qadi/core`. This release adds the subject: `SubjectState`, the schema (and type) of the state a binding keeps for it (`undefined` until it is known, then the subject's key and the subject as a redacted wire form); `QadiSubject`, the read-only shared value components read through `qadiReads`; `SetSubject`, the one command that writes it, whose args hold the subject redacted so the message log never prints it; and `subjectInitialValue`, which seeds it through `AtomRegistry.layerOptions({ initialValues })`.
