---
"@qadi/devtools": minor
---

**Breaking.** Why not states only what the record and your input support, and points only at a way in that exists.

A record names its subject by id only, so "Evaluate all branches" now reads a leaf over roles, permissions, attributes, relationships, history or signatures that nobody supplied as not measured: it names the field, which is yours to supply in the Simulator. Under a `Live` or `Snapshot` source a custom predicate needs the subject's roles, permissions and attributes listed. A field listed and left empty is an answer of none, and `FieldView.emptied` says so.

A blocker leads the why-not summary and the guard's closest line only when it holds every branch. Otherwise the first open branch leads and the summary says how many more are blocked. Each branch says what holds it (`WhyNotBranch.blockedBy`), through nested alternatives and by each table's own combining, and `Denied.omittedBlocked` counts the held ones among the branches the bound left out. No distance is said beside a held denial.

A remedy is verified, or said not to suffice, only when its answer rests on nothing the record lacks: `RemedyResult` gains `RestsOnUnsupplied { verdict, fields }`.

`EvaluateAllOutcome.Evaluated` gains `unsupplied`, a list of `{ path, label, fields }`; `InspectNode` gains `precedence`; `whyNotText` gains `notSupplied`, `closest` and `blockedBy`; and `dockText` gains `views.guards.closestBlockedBy` and `fields.none`.

Upgrade: a hand-built `Evaluated` states `unsupplied` (an empty list is the old reading), a hand-built `WhyNotBranch` adds `blockedBy` (empty for an open branch), a hand-built `InspectNode` adds `precedence`, a hand-built `FieldView` adds `emptied`, a hand-built `WhyNotText` adds `notSupplied`, `closest` and `blockedBy`, a hand-built `DockText` adds `views.guards.closestBlockedBy: (blocker: string) => string` and `fields.none`, and an exhaustive match over `RemedyResult` adds `RestsOnUnsupplied`. Spread `whyNotText` or `dockText` where you have no words of your own.
