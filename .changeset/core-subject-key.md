---
"@qadi/core": minor
---

`@qadi/core` now exports `SubjectKey`, the branded key naming one subject's identity and grants (`${id}#${digest}`, the digest 43 characters of unpadded base64url). `SeededAllow` and `SeededDeny` carry an optional `subjectKey` on the class, and the hydration payload entry is unchanged. `outcomeOf` and `currentDecision` take an optional second argument, the current subject key: a waiting seed reads as its verdict only when its `subjectKey` and that key are both present and equal, and as `Pending` otherwise. A waiting evaluated decision still reads `Rechecking`.

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
