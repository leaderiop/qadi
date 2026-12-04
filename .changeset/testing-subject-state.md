---
"@qadi/testing": minor
---

`@qadi/testing` now exports `subjectState({ key?, subject? })`, which builds the Effect UI binding's subject state from `@qadi/core`'s types alone. Every field is defaulted: `nobody`, in its wire form and redacted, under a fixed key that is not computed from the subject, so a test that needs the two to agree passes `subjectKeyOf`'s result.
