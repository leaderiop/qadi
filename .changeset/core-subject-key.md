---
"@qadi/core": minor
---

`@qadi/core` now exports `SubjectKey`, the branded key naming one subject's identity and grants (`${id}#${digest}`, the digest 43 characters of unpadded base64url). `SeededAllow` and `SeededDeny` carry an optional `subjectKey` on the class, and the hydration payload entry is unchanged. `outcomeOf` and `currentDecision` take an optional second argument, the current subject key: a waiting seed reads as its verdict only when its `subjectKey` and that key are both present and equal, and as `Pending` otherwise. A waiting evaluated decision still reads `Rechecking`.

`subjectKeyOf` makes the key: `subjectKeyOf(subject)` returns `id#digest`, the digest being the SHA-256 of the subject's id, sorted roles, sorted permissions and attributes, and needs the `Digest` service from `effect/crypto`. `subjectKeyOf(subject, key)` takes a `Mac.Key` built once with `Mac.key(Mac.hmacSha256, bytes)` and gives the HMAC-SHA-256 form, which needs `Mac` and can also fail with a `CryptoError`; a `Mac.Key` of any other HMAC algorithm fails with an `InvalidKey` `CryptoError`, since its digest is not 43 characters. Roles, permissions and attributes may be built in any order, and an attribute that cannot be keyed (a function, a class instance, a cycle) fails with its `KeyRefusal` rather than yielding a key, and so does a subject whose key text would pass the port request-key bound (`TooLarge`), so an oversized subject cannot burn a request's CPU. The result is remembered per subject object. An unkeyed key is a SHA-256 of grants an attacker could guess, so use the keyed form where that matters.

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
