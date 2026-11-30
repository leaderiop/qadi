---
"@qadi/core": minor
---

**Breaking.** `MissingResourceId.relation` is optional. It is absent exactly when the leaf's name (an acted leaf's event, a relationship leaf's relation, a signature leaf's meaning) is not a string, so a reader that takes `relation` unconditionally finds it absent there. A scoped read and its fixture judgement fail with that typed error where they threw or died before. A string name, the empty string included, is carried as the leaf holds it. The three resource-scoped port descriptions, `decisionHistoryPort`, `relationshipResolverPort` and `signatureHistoryPort`, each carry a `leafName` member: the name their leaves ask about, read from a leaf.

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
