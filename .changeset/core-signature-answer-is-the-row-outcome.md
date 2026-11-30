---
"@qadi/core": minor
---

**Breaking.** `SignatureAnswer` is removed, and nothing replaces it for a host: it read `matched` or `onFile` only from a value the library built. A host that needs the answer reads the outcome `signatureOutcomeFromSignatures` returns, or the signature list itself. `actedOutcomeFromEvents` answers an outcome for history in the same way. `isHeld`, `LeafOutcome`, `SignatureOutcome` and `ActedOutcome` are new exports: `isHeld` is the one way to ask whether a leaf's outcome holds, and no other outcome, `Unknown` included, reads as held. The span still records `qadi.matched` and never a count of signatures.

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
