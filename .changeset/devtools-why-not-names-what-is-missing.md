---
"@qadi/devtools": minor
---

**Breaking.** Why not states only what the record and your input support, and points only at a way in that exists.

A record names its subject by id only, so "Evaluate all branches" now reads a leaf over roles, permissions, attributes, relationships, history or signatures that nobody supplied as not measured: it names the field, which is yours to supply in the Simulator. Under a `Live` or `Snapshot` source a custom predicate needs the subject's roles, permissions and attributes listed. A field listed and left empty is an answer of none, and `FieldView.emptied` says so.

A blocker leads the why-not summary and the guard's closest line only when it holds every branch. Otherwise the first open branch leads and the summary says how many more are blocked. Each branch says what holds it (`WhyNotBranch.blockedBy`), through nested alternatives and by each table's own combining, and `Denied.omittedBlocked` counts the held ones among the branches the bound left out. No distance is said beside a held denial.

A remedy is verified, or said not to suffice, only when nothing outside the form could turn its answer: `RemedyResult` gains `RestsOnUnsupplied { verdict, fields, beyond }`. `fields` names what the record does not carry and you could supply; `beyond` what no field holds: `RoleGrants` ("with role X" adds the name only), `DerivedRelationships` and `PredicateInputs`. Under a `Live` or `Snapshot` source the relationship, event or signature a remedy adds is answered before your own port, so the edit is run. A negation is named with what it negates, and a record a server reduced says what it lacks instead of listing fields to supply.

`EvaluateAllOutcome.Evaluated` gains `unsupplied`, a list of `{ path, label, fields }`; `InspectNode` gains `precedence`; `whyNotText` gains `notSupplied`, `closest`, `blockedBy` and `part`; and `dockText` gains `views.guards.closestBlockedBy` and `fields.none`.

Upgrade: a hand-built `Evaluated` states `unsupplied` (an empty list is the old reading), a hand-built `WhyNotBranch` adds `blockedBy` (empty for an open branch), a hand-built `InspectNode` adds `precedence`, a hand-built `FieldView` adds `emptied`, a hand-built `WhyNotText` adds `notSupplied`, `closest`, `blockedBy` and `part`, a hand-built `RestsOnUnsupplied` states `fields` and `beyond`, a hand-built `DockText` adds `views.guards.closestBlockedBy: (blocker: string) => string` and `fields.none`, and an exhaustive match over `RemedyResult` adds `RestsOnUnsupplied`. Spread `whyNotText` or `dockText` where you have no words of your own.
