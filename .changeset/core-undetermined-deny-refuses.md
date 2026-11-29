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

To say "unknown means allow" for a deliberate case, wire the port so the question has an answer (a relationship resolver or a decision history that answers `Related`, `Unrelated`, `Performed` or `NotPerformed`), or compare the field directly. No spelling of the policy turns an unanswered question into an allow. `not(...)` over such a question and a `Deny` row over a composite matcher refuse too: see the note on `not` and composite matchers.

`Trace` gains `undetermined`, an optional `true` present only on a denying node whose answer could not be established; an established trace is byte-identical to what it was, and a decoded trace whose allowing node carries the mark is refused as malformed. The public `DecisionWire` and `encodeDecision` carry the same optional `undetermined` field with no version of their own, so a reader that decodes them strictly must upgrade before a writer. The sink wire now writes version 3 and reads versions 2 and 3, so a retained version-2 record still decodes (as established) and a reader of the previous release refuses a version-3 record as an unsupported version: upgrade readers before writers. The `AccessDenied` class schema carries the mark; the `@qadi/http` response body is `AccessDeniedPublic`, which still carries no trace, so no response body carries it. `diffTraces` gains `UndeterminedChanged` (a new `TraceDifference` member, exported as a type) for a change of the mark alone, `renderTrace` says "could not be established" on a marked node, and `renderExplanation` says that a `Deny` row whose condition cannot be established applies.

The fixed group releases all nine packages together at this minor.
