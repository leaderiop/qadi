---
"@qadi/core": minor
---

**Breaking.** No export changes. The `HasActed` and `HasNotActed` asks and the `leafName` of `decisionHistoryPort`, and the `HasSignature` ask and the `leafName` of `signatureHistoryPort`, take a value holding only the leaf members the asks read: `event` and `scope` for `decisionHistoryPort`, and `meaning`, `signerRole` and `scope` for `signatureHistoryPort`. A caller that has those members no longer builds a whole leaf to ask. A whole leaf held as a value, in a variable for instance, is still such a value and compiles as it did. An object literal that names a member outside those, `_tag` or `fields` included, is refused as an excess property (TS2353): a call that wrote the whole leaf inline passes the leaf as a value, or drops the members the ask does not read.

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
