---
"@qadi/devtools": minor
---

"Evaluate all branches" no longer states a denial that rests on a field the record does not carry. A record names its subject by id only, so a leaf over roles, permissions, attributes, relationships, history or signatures that nobody supplied now reads as not measured, names the field and is yours to supply in the Simulator; once supplied it is evaluated. Where a deny row or a negation blocks, the why-not summary names it first and states a branch's distance only as what remains without it.

`EvaluateAllOutcome.Evaluated` gains `unsupplied`, a list of `{ path, label, fields }`; `whyNotText` gains `notSupplied`; and `dockText.views.guards` gains `closestBlockedBy`.

Upgrade: a hand-built `Evaluated` states `unsupplied` (an empty list is the old reading), a hand-built `WhyNotText` adds `notSupplied: (leaf, fields) => string`, and a hand-built `DockText` adds `views.guards.closestBlockedBy: (blocker: string) => string`. Nothing else needs a change.
