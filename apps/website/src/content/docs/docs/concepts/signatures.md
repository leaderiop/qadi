---
title: Signatures
description: hasSignature is the policy tree's own e-signature check, reading a SignatureHistory port — decomposable and explainable, unlike hasCustom, but still refused by toPredicate.
records:
  - ADR-QD-058
---

`hasSignature` answers one narrow question: *does this [subject](/docs/reference/glossary/#subject) already have
a signature on file matching this meaning?* It is a `Policy` leaf like any
other — schema-derived, JSON-round-trippable, explainable — backed by its
own required service, `SignatureHistory`. This page is about that check.
It is deliberately not about how a signature gets produced in the first
place — that's capture, a separate concern covered on the
[E-Signatures](/docs/packages/audit/signatures/) page.

```ts
export const hasSignature: (meaning: string | SignatureMeaning, options?: SignatureOptions) => Policy;
```

## Check and capture are two different ports

<svg viewBox="0 0 680 170" width="100%" style="max-width: 680px" role="img" aria-label="Diagram: SignatureCapturePort, from the @qadi/audit package, captures a Signature at enforcement time, through an ObligationHandler. A SignatureLedger records it under the signer and the resource, and is read back as the SignatureHistory port. hasSignature, a @qadi/core policy leaf, only ever reads what SignatureHistory already holds. The capture and the check never talk to each other directly.">
  <defs>
    <marker id="sig-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--sl-color-gray-3)"/>
    </marker>
  </defs>
  <rect x="10" y="55" width="180" height="60" rx="7" fill="oklch(0.19 0.014 260)" stroke="var(--sl-color-hairline-light)"/>
  <text x="100" y="80" text-anchor="middle" font-family="var(--sl-font-mono, 'IBM Plex Mono', monospace)" font-size="11" fill="var(--sl-color-white)">SignatureCapturePort</text>
  <text x="100" y="97" text-anchor="middle" font-family="var(--sl-font, 'IBM Plex Sans', sans-serif)" font-size="10" fill="var(--sl-color-gray-3)">.capture() — @qadi/audit</text>
  <rect x="275" y="55" width="130" height="60" rx="7" fill="oklch(0.19 0.014 260)" stroke="var(--sl-color-accent)"/>
  <text x="340" y="80" text-anchor="middle" font-family="var(--sl-font-mono, 'IBM Plex Mono', monospace)" font-size="11" fill="var(--sl-color-white)">SignatureHistory</text>
  <text x="340" y="97" text-anchor="middle" font-family="var(--sl-font, 'IBM Plex Sans', sans-serif)" font-size="10" fill="var(--sl-color-gray-3)">port — @qadi/core</text>
  <rect x="490" y="55" width="180" height="60" rx="7" fill="oklch(0.19 0.014 260)" stroke="var(--sl-color-hairline-light)"/>
  <text x="580" y="80" text-anchor="middle" font-family="var(--sl-font-mono, 'IBM Plex Mono', monospace)" font-size="11" fill="var(--sl-color-white)">hasSignature(meaning)</text>
  <text x="580" y="97" text-anchor="middle" font-family="var(--sl-font, 'IBM Plex Sans', sans-serif)" font-size="10" fill="var(--sl-color-gray-3)">policy leaf — @qadi/core</text>
  <path d="M 190 85 L 275 85" fill="none" stroke="var(--sl-color-gray-3)" stroke-width="1" marker-end="url(#sig-arrow)"/>
  <text x="232" y="75" text-anchor="middle" font-family="var(--sl-font, 'IBM Plex Sans', sans-serif)" font-size="9" fill="var(--sl-color-gray-3)">ledger records</text>
  <path d="M 490 85 L 405 85" fill="none" stroke="var(--sl-color-gray-3)" stroke-width="1" marker-end="url(#sig-arrow)"/>
  <text x="448" y="75" text-anchor="middle" font-family="var(--sl-font, 'IBM Plex Sans', sans-serif)" font-size="9" fill="var(--sl-color-gray-3)">reads</text>
  <text x="340" y="145" text-anchor="middle" font-family="var(--sl-font, 'IBM Plex Sans', sans-serif)" font-size="10" fill="var(--sl-color-gray-3)">Capture runs once, at enforcement time, through an ObligationHandler; a SignatureLedger records it under (signer, resource).</text>
  <text x="340" y="160" text-anchor="middle" font-family="var(--sl-font, 'IBM Plex Sans', sans-serif)" font-size="10" fill="var(--sl-color-gray-3)">hasSignature only ever reads what's already there — trust-on-presence, no re-verification.</text>
</svg>

A default-scope `hasSignature` is resource-scoped: it asks `SignatureHistory`
for `(subjectId, resourceId)` and needs a resource with a string `id`, else it
fails with `MissingResourceId`. A signature captured while a duty is discharged
is recorded under that same pair, so it answers the document it was captured
for and no other (see [E-Signatures](/docs/packages/audit/signatures/)).

`SignatureHistory` has one method,
`signaturesFor({ subjectId, resourceId?, meaning?, signerRole? })`,
mirroring `DecisionHistory`'s shape exactly. The shape is shared, but the
meaning of `scope: "Any"` is not: for `hasSignature` it reads only the
signatures on file subject-wide (recorded for no resource), whereas for
`hasActed` it means any resource. The evaluator passes the
`meaning` and `signerRole` a `HasSignature` node requires as context, so the
[port](/docs/reference/glossary/#port)'s span says what was asked, locally or when served; a store answers with
every signature on file whatever they say, and the evaluator does the matching. Its default,
`SignatureHistoryNone`, answers with an empty list — no signatures on file, so
`hasSignature` denies. Unlike `DecisionHistory`'s `ActedResult`, there's no
third "unknown" value here, and `not(hasSignature(...))` grants on the empty
list, as `not` of any denying leaf does. Wire the port wherever a [policy](/docs/reference/glossary/#policy)
negates a signature requirement.

The devtools simulator does not use that default for a signature request its
capture never saw: it fails with `SignatureHistoryUnavailable`, because an edit
to a policy's `meaning` or `signerRole` asks a question the real store may
answer differently, and an empty list would turn that guess into an allow under
`not(...)`.

```typescript
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  allOf,
  currentSubjectLayer,
  enforce,
  EvaluationIdLive,
  makeSubject,
  hasPermission,
  hasSignature,
  permission,
  signatureHistoryFromSignatures,
  portsLayer,
} from "@qadi/core";

const publish = permission("doc", "publish");

// hasSignature never captures a signature — it only asks whether one is
// already on file. Something else (typically @qadi/audit) put it there.
const mayPublish = allOf([hasPermission(publish), hasSignature("approved")]);

const services = Layer.mergeAll(
  portsLayer({
    // The default scope is the resource: the signature is on file for u1 AND doc-1.
    SignatureHistory: signatureHistoryFromSignatures([
      { subjectId: "u1", resourceId: "doc-1", meaning: "approved" },
    ]),
  }),
  EvaluationIdLive,
);

declare const doPublish: Effect.Effect<void>;

const program = doPublish.pipe(
  enforce(mayPublish, { resource: { id: "doc-1" } }),
  Effect.provide(currentSubjectLayer(makeSubject({ id: "u1", permissions: ["doc:publish"] }))),
  Effect.provide(services),
);
// → runs: u1 holds doc:publish and has an "approved" signature on file for doc-1.
```

## Decomposable, unlike `hasCustom`

`hasSignature` and [`hasCustom`](/docs/concepts/custom-predicates/) are both
escape-hatch-shaped — each depends on a service outside the closed [matcher](/docs/reference/glossary/#matcher)
vocabulary — but they land in different places:

| | `hasCustom` | `hasSignature` |
| - | - | - |
| What the leaf carries | an opaque registered `name` | public `meaning`/`signerRole`/`scope` fields |
| `explain()` | names the check, can't see inside it | fully decomposes it, scope-aware |
| `toPredicate` | refused — opaque, external logic | refused — external port, same shape as `hasRelationship`'s refusal, not `hasCustom`'s |

Both end up outside the [translatable subset](/docs/reference/glossary/#translatable-subset) `@qadi/predicate-sql`/
`@qadi/predicate-prisma` compile, but for different reasons: `hasCustom` is
opaque by design, while `hasSignature`'s fields are public — it's refused
because a signature lookup is keyed by subject/resource through an external
port and can't fold into a resource-independent expression, the same reason
`hasRelationship` is refused, not because anything about it is hidden.

`SignatureHistory` became `EvaluationServices`'s **seventh required**
member — the ninth service overall, after the two optional ones,
`DecisionCache` and `DecisionSink`. A wired-but-unreachable store fails with
`SignatureHistoryUnavailable` rather than answering with an empty list —
failure, not denial, same as every other [resolver](/docs/reference/glossary/#resolver) in this library.

The full requirement set is in the design records below.
For capture — how a `Signature` actually gets produced, and
`@qadi/audit`'s `SignatureCapturePort` — see
[E-Signatures](/docs/packages/audit/signatures/).
