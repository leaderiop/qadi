---
"@qadi/testing": minor
---

`@qadi/testing` now exports `makeSeededAllow` and `makeSeededDeny`, with their input types `SeededAllowInput` and `SeededDenyInput`: each builds `@qadi/core`'s `SeededAllow` or `SeededDeny` from partial fields. The defaults are a fixed evaluation id, `nobody.id`, no duration, a `Withheld` disclosure and no `subjectKey`, so a default seed never covers a re-check. The fixtures check no agreement, so a test can build a disagreeing seed on purpose.
