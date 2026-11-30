---
"@qadi/core": patch
---

No export changes. The `HasActed` and `HasNotActed` asks and the `leafName` of `decisionHistoryPort`, and the `HasSignature` ask and the `leafName` of `signatureHistoryPort`, accept a value holding only the leaf members the asks read: `event` and `scope` for `decisionHistoryPort`, and `meaning`, `signerRole` and `scope` for `signatureHistoryPort`. A caller that has those members no longer builds a whole leaf to ask. A whole leaf is still such a value, so every call that compiled still compiles.
