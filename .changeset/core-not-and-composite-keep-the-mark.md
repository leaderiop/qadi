---
"@qadi/core": minor
---

**Breaking.** `not(...)` over a condition that cannot be established, and a `Deny` row over a composite matcher whose inner answer is open, now refuse. Both used to turn a question nobody could answer into an answer: `not` read a refusal as "the condition is false" and allowed, and a composite read an absent reference as "does not hold", so the `Deny` row did not apply and a later `Permit` row won.

`not(...)` is three-valued. A child that is a marked denial (its condition could not be established) makes `not` deny, marked, with the reason `negated policy could not be established`; an established denial still allows; an allow still denies.

```ts
not(
  rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))], {
    combining: "DenyOverrides",
  }),
);
// Before: with no relationship resolver wired, the table refused and `not` allowed.
// Now: a Deny whose reason is "negated policy could not be established", marked.
```

```ts
not(hasActed(e));
// Before: with no decision history wired, allowed.
// Now: refuses, as `hasActed(e)` and `hasNotActed(e)` do while the history cannot answer.
```

A `Deny` row over `fieldMatch`, `someMatch`, `everyMatch` or `size` refuses when the inner reference is absent or the inner value is not comparable, as the same comparison written directly against the field already did.

```ts
rules([
  denyWhen(hasResourceAttribute("meta", fieldMatch("ownerId", eq(subject("manager"))))),
  permitWhen(hasRole("member")),
]);
// Before: for a subject with no `manager`, the Deny row did not apply and the member permit won.
// Now: a Deny whose reason is "rules[0] could not be established".
```

An inner value that is absent (a field or an element that is missing) is still an answer, and still means the row does not apply. `judgeMatcher` reports the carried verdict, `ReferenceAbsent` or `Incomparable`, for a composite that carries one; `evaluateMatcher` is unchanged, because neither verdict holds. `renderExplanation`'s negation sentence gains the clause `, and does not allow when that cannot be established`, so a test that pins the old sentence moves with it. `toPredicate` and `explain` agree with `evaluate`, and the marked node shows in `renderTrace`, `diffTraces` and the inspector without a new member.

The walk now never allows a policy the 0.12 walk refused.

No spelling of a policy restores "unknown means allow": `not(...)`, `permitWhen(not(...))` and `hasNotActed(...)` all refuse while the question has no answer. To say it, wire the port so the question has one (a relationship resolver, a decision history), or compare the field directly where an absent value is meant to pass.

The fixed group releases all nine packages together at this minor.
