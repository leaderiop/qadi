# Rows ledger: the base titles of the edited test files

Every `describe`, `it` and `test` title that each of the three edited test files holds at `phase_base`, one row per title, each
with the fate it has now. `96-check.mjs rows` judges this file against the titles at `phase_base` and at HEAD, and `rows --close`
refuses any fate still `open`. A table-driven title is listed as written, once.

A row reads `| <file> | <base title> | <fate> | <target or reason> |`, where the fate is one of:

- `open`: the file is unchanged since `phase_base`
- `kept`: the title is in the file at HEAD
- `retargeted`: the title is in the file at HEAD and now asserts the same property over the changed module
- `renamed`: the property is the same and the title changed; the target names the new title
- `moved`: the test lives in another file now; the target names the file and the title
- `deleted`: the property is gone or held elsewhere; the target gives the reason and what holds it now

The ledger rule: the commit that first edits a file sets, in that same commit, the fate of every one of that file's base titles
here. A title the phase adds to a file, absent at `phase_base`, is listed in the second table by the commit that adds it.
The expected fates are fixed in advance: the four renames of `GateWriter.reconcile.test.ts` (three element rows by the wrapping
kind, and the row whose table loses its `wraps` entry), the three retargets of `GateWriter.reconcile.tst.ts` (the identity pins that
lose the `wraps` field) and every title of `GateWriter.test.tsx` kept (its `identityFor` helper loses one line, no title changes).

Cross-check at `phase_base` (the runners' own counts against this inventory): `GateWriter.reconcile.test.ts` 21 titles, 4
`describe` and 17 `it` (vitest ran 17, under 4 describes: 4, 3, 5 and 5); `GateWriter.reconcile.tst.ts` 5 titles, all `test`
(tstyche ran 5, in both passes); `GateWriter.test.tsx` 10 titles, 1 `describe` and 9 `it` (vitest ran 9, all under
`useGateRegistrations (one identity)`). The runners count tests and not describes: 17 + 9 + 5 = 31 runner tests, plus the 5
describes (4 + 1) the inventory also lists, is 36 rows.

## Base titles

| File | Base title | Fate | Target or reason |
| ---- | ---------- | ---- | ---------------- |
| GateWriter.reconcile.test.ts | reconcile: registering | open | |
| GateWriter.reconcile.test.ts | registers every wanted entry in map order, with its identity and its state | open | |
| GateWriter.reconcile.test.ts | keeps a live entry, updates it, and registers an id that was not live | open | |
| GateWriter.reconcile.test.ts | registers a new id with the wanted state, not Pending | open | |
| GateWriter.reconcile.test.ts | registers the policy and resource its identity carries | open | |
| GateWriter.reconcile.test.ts | reconcile: the element | open | |
| GateWriter.reconcile.test.ts | registers the marker's element for a wrapping identity that has one | open | |
| GateWriter.reconcile.test.ts | registers undefined for a wrapping identity whose marker is empty | open | |
| GateWriter.reconcile.test.ts | registers undefined for a non-wrapping identity even when its marker holds an element | open | |
| GateWriter.reconcile.test.ts | reconcile: keeping and updating | open | |
| GateWriter.reconcile.test.ts | tells the handle of a kept entry the wanted state | open | |
| GateWriter.reconcile.test.ts | keeps the entry when only the policy or the resource changed | open | |
| GateWriter.reconcile.test.ts | reconciling the same input twice keeps every entry and calls only update | open | |
| GateWriter.reconcile.test.ts | on a real registry a kept entry notifies once for a new state and not for the same | open | |
| GateWriter.reconcile.test.ts | returns a fresh map and does not mutate the live map it is given | open | |
| GateWriter.reconcile.test.ts | reconcile: unregistering | open | |
| GateWriter.reconcile.test.ts | on a real registry a changed identity keeps its id and reports no collision | open | |
| GateWriter.reconcile.test.ts | calls each live update or unregister in order, then each registration | open | |
| GateWriter.reconcile.test.ts | unregisters a dropped id and registers nothing | open | |
| GateWriter.reconcile.test.ts | unregisters everything for an empty wanted map | open | |
| GateWriter.reconcile.test.ts | re-registers when only atom, kind, wraps or marker changed, updating its sibling | open | |
| GateWriter.reconcile.tst.ts | reconcile takes the wanted registrations keyed by gate id | open | |
| GateWriter.reconcile.tst.ts | an array of wanted registrations is refused | open | |
| GateWriter.reconcile.tst.ts | a GateIdentity literal without an id is accepted | open | |
| GateWriter.reconcile.tst.ts | a GateIdentity literal with an id is refused | open | |
| GateWriter.reconcile.tst.ts | GateIdentity, GateWanted and Registered hold exactly their fields | open | |
| GateWriter.test.tsx | useGateRegistrations (one identity) | open | |
| GateWriter.test.tsx | registers on mount | open | |
| GateWriter.test.tsx | a state change updates in place: one notification, the same id | open | |
| GateWriter.test.tsx | an unchanged state makes no notification and keeps the id | open | |
| GateWriter.test.tsx | an equal-but-fresh policy with the same atom does not re-register | open | |
| GateWriter.test.tsx | a different atom re-registers | open | |
| GateWriter.test.tsx | GW-S1 under StrictMode a different atom re-registers with the non-strict notification count | open | |
| GateWriter.test.tsx | the writer going undefined unregisters | open | |
| GateWriter.test.tsx | unmount unregisters | open | |
| GateWriter.test.tsx | an undefined writer registers nothing | open | |

## Added titles

| File | Added title | Reason |
| ---- | ----------- | ------ |
| GateWriter.reconcile.test.ts | re-registers when the kind changes from useCan to Can, updating its sibling | the kind term carries a change across the wrap fact in both directions |
| GateWriter.reconcile.test.ts | re-registers when the kind changes from Can to useCan, updating its sibling | the kind term carries a change across the wrap fact in both directions |
