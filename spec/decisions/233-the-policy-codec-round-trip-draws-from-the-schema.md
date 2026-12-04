# ADR-QD-233 — The Policy codec's round-trip property draws its policies from the schema

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-233                                                       |
> | Revision       | 1.0                                                                |
> | Effective Date | 2026-12-04                                                         |
> | Status         | Accepted                                                           |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.0 (2026-12-04): accepted (CCR-QD-526)                            |

---

## Context

`Policy.test.ts`'s round-trip property is the standing guard against codec drift. Its generator
was a hand-written `FastCheck.oneof` list, about 147 lines, not keyed by tag, so a tag missing
from it compiled. Its own comments recorded three such losses found after the fact:
`HasResourceAttribute` (issue #67), `HasSignature` and `Labeled`. It drew 21 of the 33 tags the
schema holds: all 16 `Policy` tags, but only 3 of 12 `Matcher` tags and 2 of 5 `ValueRef` tags.

`effect/Arbitrary` (effect 4.2.0, `@stability unstable`) derives a generator from a schema.
Measured on `Arbitrary.schema(Policy)`: all 33 tags drawn, 0 of 3000 samples refused by the codec
(the brands are respected), 1000 runs in about 15 ms, depth comparable to the hand generator
(max 10 to 13).

The same measurement found that the schema admits an optional key present with the value
`undefined` (`fields`, `depth`, `signerRole`, `params`; the type says `fields?: … | undefined`),
which `toJson` drops. The policy means the same thing either way, so this is a normalisation the
property states, not a defect.

## Decision

1. **The round-trip property draws from `Arbitrary.schema(P.Policy)`** and runs through
   `Arbitrary.checkEffect`, 1000 runs at a fixed seed. A tag added at any level is drawn without
   editing the test.
2. **It compares the restored policy with the original as JSON carries it**
   (`JSON.parse(JSON.stringify(policy))`), the one normalisation: a key whose value is `undefined`
   is absent after the trip. It does not use `Schema.toEquivalence(Policy)`, which compares
   `Unknown` by reference and refuses structurally equal policies.
3. **Generators that need the test world's names stay hand-written and keyed by tag.**
   `helpers.ts`'s `policyArbitrary` and `matcherArbitrary` drive the evaluator, whose ports answer
   only the names the test world knows; 0 % of schema-drawn leaves use one. `SinkCodec.test.ts`'s
   record properties compose fast-check generators (hostile `params`, slots), so their policy
   generator stays fast-check and is keyed as `Record<Policy["_tag"], …>` instead, which reaches
   16 of 16 tags where it reached 9.
4. **`effect/Arbitrary` is used in test scope only.** It is unstable, and a change to it breaks a
   test, never a shipped package.

## Alternatives rejected

- **Key the hand-written round-trip generator by tag.** It would catch a missing `Policy` tag,
  but not a missing `Matcher` or `ValueRef` tag inside one, and it would stay 147 lines restating
  the schema.
- **Make the optional keys exact (`Schema.optionalKey`, no `| undefined`).** A breaking change to
  the public type for a difference with no meaning, and `params: unknown` would still admit
  `undefined`.
- **Use `Arbitrary.schema` for the evaluator generators.** Rejected by measurement (point 3).

## Consequences

- Two property engines are now in core's tests: fast-check, and `effect/Arbitrary` for this one
  property.
- A codec change that loses a value fails with a shrunk policy and a replay token. Checked by
  making `toJson` drop `Contains`'s value: caught on run 121, shrunk to
  `HasAttribute(…Contains(0))`. The old generator never drew `Contains`.
