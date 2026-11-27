---
"@qadi/core": minor
---

**Breaking.** A `Deny` row of a rule table whose condition cannot be established now refuses, where it used to be read as "does not apply" and a later `Permit` row won. A condition cannot be established when a relationship or a history the ports cannot answer is asked (`hasRelationship`, `hasActed`, `hasNotActed` with no resolver or history wired, or one that answers unknown), when a comparison's reference is absent, or when the value is present and has no order against the bound. Under `DenyOverrides` and `FirstApplicable` the row decides and the walk stops there, in `evaluate`, in `toPredicate` and in `explain`; under `PermitOverrides` an applying `Permit` row still wins, and when none applies the denial names the undetermined row instead of "no rule applied". A missing attribute and nothing on file still mean the rule does not apply, and a lookup that fails still fails the table.

```ts
rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))], {
  combining: "DenyOverrides",
});
// Before: with no relationship resolver wired, a member was allowed.
// Now: a Deny whose reason is "rules[0] could not be established".
```

To keep the old reading for a deliberate case, state it as a condition that holds when the lookup cannot answer, for example one permit row `allOf([not(hasRelationship("blocked")), hasRole("member")])` (`not` over an unanswered lookup is established, as before), or wire the port so the question has an answer.

**One shape now allows where it refused.** `not(rules([denyWhen(U), permitWhen(P)]))` used to refuse, because the table permitted through `P` and `not` inverted that. While `U` has no answer the table now refuses, and `not` still reads a denial as established (ADR-QD-020), so it inverts that refusal into an allow, in `evaluate` and in `toPredicate` alike. Under `PermitOverrides` an applying `P` still wins inside the table, so the negation still refuses there. Audit every `not(...)` whose child is a rule table with a `Deny` row, and state it as a table of its own where an open question must not permit.

**A composite matcher answers for itself, unchanged in this release.** `fieldMatch`, `someMatch`, `everyMatch` and `size` report an inner reference that is absent, or an inner value that is not comparable, as "does not hold", so a `Deny` row over one is established and does not apply, where the same comparison written directly against the field refuses. Compare the field directly where an open question must refuse.

`Trace` gains `undetermined`, an optional `true` present only on a denying node whose answer could not be established; an established trace is byte-identical to what it was, and a decoded trace whose allowing node carries the mark is refused as malformed. The public `DecisionWire` and `encodeDecision` carry the same optional `undetermined` field with no version of their own, so a reader that decodes them strictly must upgrade before a writer. The sink wire now writes version 3 and reads versions 2 and 3, so a retained version-2 record still decodes (as established) and a reader of the previous release refuses a version-3 record as an unsupported version: upgrade readers before writers. The `AccessDenied` class schema carries the mark; the `@qadi/http` response body is `AccessDeniedPublic`, which still carries no trace, so no response body carries it. `diffTraces` gains `UndeterminedChanged` (a new `TraceDifference` member, exported as a type) for a change of the mark alone, `renderTrace` says "could not be established" on a marked node, and `renderExplanation` says that a `Deny` row whose condition cannot be established applies.

The fixed group releases all nine packages together at this minor.
