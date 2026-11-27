# Rows ledger: the four test files the phase edits or deletes

Every `describe`, `it` and `test` title of `HydrationEvent.test.ts`, `HydrationDropEvents.test.ts`, `HydrationEngine.test.ts` and
`HydrationSeedFields.test.ts` at `phase_base`, with what became of it. A nested title is its describe path and its own title joined by
` › `; a row of a table that an `it(row.title, …)` runs is its `title:` text; a template title is one row for every title it expands to.
Checked by `node 93-check.mjs rows` (and `rows --close` at the close, where no fate may be `open`).

A row is `| File | Base title | Fate | Detail |`. The fate of a file's titles is set in the commit that edits or deletes that file, and no
earlier commit touches the ledger. The six fates and what each needs in its Detail cell:

- `open`: the file has not been edited yet; Detail is empty. A file that differs from `phase_base` may hold no `open` row.
- `kept`: the title is unchanged at HEAD and the body asserts what it did; Detail is empty.
- `retargeted`: the title is unchanged at HEAD and the body now makes a different call; Detail names the call it now makes.
- `renamed`: the title is gone and Detail says ``renamed to `<new title>` ``, a title of the file at HEAD.
- `moved`: the title is gone from this file and Detail says ``moved to `<file> :: <title>` ``, a title that exists at HEAD.
- `deleted`: the title is gone and Detail says `reason: <text>` and names, in backticks, the test or type that now holds the property.

## HydrationEvent.test.ts

Base titles: 23 (`packages/react/test/HydrationEvent.test.ts`)

| File | Base title | Fate | Detail |
| ---- | ---------- | ---- | ------ |
| HydrationEvent.test.ts | HydrationEvent | retargeted | its calls now go through the three per-side emitters (`emitDehydrate`, `emitHydrate`, `emitRecheck`) |
| HydrationEvent.test.ts | HydrationEvent › Dehydrated | retargeted | now calls `emitDehydrate([DehydrateEvent.Dehydrated(…)], hooks)` |
| HydrationEvent.test.ts | HydrationEvent › Dehydrated › moves the dehydrated counter by its count and nothing else, and announces nothing | retargeted | now calls `emitDehydrate([DehydrateEvent.Dehydrated(…)], hooks)` |
| HydrationEvent.test.ts | HydrationEvent › LeftOut | retargeted | now calls `emitDehydrate([DehydrateEvent.LeftOut(…)], hooks)` |
| HydrationEvent.test.ts | HydrationEvent › LeftOut › counts each entry against its reason and hands the leftOut hook one partial drop | retargeted | now calls `emitDehydrate([DehydrateEvent.LeftOut(…)], hooks)` |
| HydrationEvent.test.ts | HydrationEvent › LeftOut › counts an unencodable policy against its own key and announces it to the same hook | retargeted | now calls `emitDehydrate([DehydrateEvent.LeftOut(…)], hooks)` |
| HydrationEvent.test.ts | HydrationEvent › LeftOut › counts nothing for no entries: leaving nothing out is not a refusal | retargeted | now calls `emitDehydrate([DehydrateEvent.LeftOut(…)], hooks)` |
| HydrationEvent.test.ts | HydrationEvent › PayloadRefused | retargeted | now calls `emitHydrate([HydrateEvent.PayloadRefused(…)], hooks)` |
| HydrationEvent.test.ts | HydrationEvent › PayloadRefused › counts a refusal carrying nothing as one, and tells the hook the payload was refused whole | retargeted | now calls `emitHydrate([HydrateEvent.PayloadRefused(…)], hooks)` |
| HydrationEvent.test.ts | HydrationEvent › PayloadRefused › counts every entry it carried when it carried more than one | retargeted | now calls `emitHydrate([HydrateEvent.PayloadRefused(…)], hooks)` |
| HydrationEvent.test.ts | HydrationEvent › PayloadRefused › counts a refused version against its own key | retargeted | now calls `emitHydrate([HydrateEvent.PayloadRefused(…)], hooks)` |
| HydrationEvent.test.ts | HydrationEvent › EntriesDropped | retargeted | now calls `emitHydrate([HydrateEvent.EntriesDropped(…)], hooks)` |
| HydrationEvent.test.ts | HydrationEvent › EntriesDropped › counts exactly the entries given, and tells the hook it was not the whole payload | retargeted | now calls `emitHydrate([HydrateEvent.EntriesDropped(…)], hooks)` |
| HydrationEvent.test.ts | HydrationEvent › EntriesDropped › counts nothing for no entries | retargeted | now calls `emitHydrate([HydrateEvent.EntriesDropped(…)], hooks)` |
| HydrationEvent.test.ts | HydrationEvent › EntriesDropped › counts the other two entry reasons against their own keys | retargeted | now calls `emitHydrate([HydrateEvent.EntriesDropped(…)], hooks)` |
| HydrationEvent.test.ts | HydrationEvent › Seeded | retargeted | now calls `emitHydrate([HydrateEvent.Seeded(…)], hooks)` |
| HydrationEvent.test.ts | HydrationEvent › Seeded › moves the seeded counter by its count and nothing else, and announces nothing | retargeted | now calls `emitHydrate([HydrateEvent.Seeded(…)], hooks)` |
| HydrationEvent.test.ts | HydrationEvent › Rechecked | retargeted | now calls `emitRecheck(RecheckEvent.Rechecked(…), hooks)` |
| HydrationEvent.test.ts | HydrationEvent › Rechecked › moves the re-check counter alone for an agreement, and calls no hook | retargeted | now calls `emitRecheck(RecheckEvent.Rechecked(…), hooks)` |
| HydrationEvent.test.ts | HydrationEvent › Rechecked › moves both counters for a disagreement and tells the mismatch hook once | retargeted | now calls `emitRecheck(RecheckEvent.Rechecked(…), hooks)` |
| HydrationEvent.test.ts | HydrationEvent › order and absence | retargeted | its calls now go through the three per-side emitters |
| HydrationEvent.test.ts | HydrationEvent › order and absence › counts before it announces | retargeted | now calls its side's emitter (`emitHydrate([HydrateEvent.EntriesDropped(…)], { dropped })`, `emitHydrate`/`emitRecheck` with the side's one slot set to `undefined`) |
| HydrationEvent.test.ts | HydrationEvent › order and absence › an event with no hook still counts | retargeted | now calls its side's emitter (`emitHydrate([HydrateEvent.EntriesDropped(…)], { dropped })`, `emitHydrate`/`emitRecheck` with the side's one slot set to `undefined`) |

## HydrationDropEvents.test.ts

Base titles: 39 (`packages/react/test/HydrationDropEvents.test.ts`)

| File | Base title | Fate | Detail |
| ---- | ---------- | ---- | ------ |
| HydrationDropEvents.test.ts | all three entry reasons beside a good entry are three events in the declared order | moved | moved to `HydrationPlan.test.ts :: all three entry reasons beside a good entry are three events in the declared order` |
| HydrationDropEvents.test.ts | a malformed entry alone is one MalformedEntry event | moved | moved to `HydrationPlan.test.ts :: a malformed entry alone is one MalformedEntry event` |
| HydrationDropEvents.test.ts | a payload with nothing to drop reports nothing and seeds every entry | deleted | reason: each property now has its own seam, the plan row for its events and order and the conformance row for its counts; held by `HydrationPlan.test.ts` (a payload with nothing to drop seeds every entry under one Seeded event) and `HydrationConformance.test.ts` (the entries seeded are counted as seeded and nothing is announced) |
| HydrationDropEvents.test.ts | an entry nested past the bound alone is one EntryTooDeep event | moved | moved to `HydrationPlan.test.ts :: an entry nested past the bound alone is one EntryTooDeep event` |
| HydrationDropEvents.test.ts | an undecodable policy alone is one UndecodablePolicy event | moved | moved to `HydrationPlan.test.ts :: an undecodable policy alone is one UndecodablePolicy event` |
| HydrationDropEvents.test.ts | an entry whose trace disagrees with its policy alone is one MalformedEntry event | moved | moved to `HydrationPlan.test.ts :: an entry whose trace disagrees with its policy alone is one MalformedEntry event` |
| HydrationDropEvents.test.ts | EntryTooDeep precedes UndecodablePolicy when the input lists UndecodablePolicy first | moved | moved to `HydrationPlan.test.ts :: EntryTooDeep precedes UndecodablePolicy when the input lists UndecodablePolicy first` |
| HydrationDropEvents.test.ts | EntryTooDeep precedes UndecodablePolicy when the input lists EntryTooDeep first | moved | moved to `HydrationPlan.test.ts :: EntryTooDeep precedes UndecodablePolicy when the input lists EntryTooDeep first` |
| HydrationDropEvents.test.ts | MalformedEntry precedes UndecodablePolicy when the input lists UndecodablePolicy first | moved | moved to `HydrationPlan.test.ts :: MalformedEntry precedes UndecodablePolicy when the input lists UndecodablePolicy first` |
| HydrationDropEvents.test.ts | MalformedEntry precedes UndecodablePolicy when the input lists MalformedEntry first | moved | moved to `HydrationPlan.test.ts :: MalformedEntry precedes UndecodablePolicy when the input lists MalformedEntry first` |
| HydrationDropEvents.test.ts | EntryTooDeep precedes MalformedEntry when the input lists MalformedEntry first | moved | moved to `HydrationPlan.test.ts :: EntryTooDeep precedes MalformedEntry when the input lists MalformedEntry first` |
| HydrationDropEvents.test.ts | EntryTooDeep precedes MalformedEntry when the input lists EntryTooDeep first | moved | moved to `HydrationPlan.test.ts :: EntryTooDeep precedes MalformedEntry when the input lists EntryTooDeep first` |
| HydrationDropEvents.test.ts | a malformed and a disagreeing entry share one MalformedEntry event in input order | moved | moved to `HydrationPlan.test.ts :: a malformed and a disagreeing entry share one MalformedEntry event in input order` |
| HydrationDropEvents.test.ts | a disagreeing entry before a malformed one keeps input order in their shared event | moved | moved to `HydrationPlan.test.ts :: a disagreeing entry before a malformed one keeps input order in their shared event` |
| HydrationDropEvents.test.ts | two entries nested past the bound share one EntryTooDeep event | moved | moved to `HydrationPlan.test.ts :: two entries nested past the bound share one EntryTooDeep event` |
| HydrationDropEvents.test.ts | a value that is not an envelope is MalformedPayload with no entries and counts one | deleted | reason: each property now has its own seam, the plan row for its events and order and the conformance row for its counts; held by `HydrationPlan.test.ts` (a value that is not an envelope is one MalformedPayload event with no entries) and `HydrationConformance.test.ts` (a payload that is not an envelope still counts one drop, with no entries) |
| HydrationDropEvents.test.ts | an envelope with an excess key is MalformedPayload with the entries it showed | moved | moved to `HydrationPlan.test.ts :: an envelope with an excess key is MalformedPayload with the entries it showed` |
| HydrationDropEvents.test.ts | version 3 is UnsupportedPayloadVersion with every entry it carried | moved | moved to `HydrationPlan.test.ts :: version 3 is UnsupportedPayloadVersion with every entry it carried` |
| HydrationDropEvents.test.ts | a payload with no version is UnsupportedPayloadVersion | moved | moved to `HydrationPlan.test.ts :: a payload with no version is UnsupportedPayloadVersion` |
| HydrationDropEvents.test.ts | a subjectId nested past the bound is PayloadTooDeep | moved | moved to `HydrationPlan.test.ts :: a subjectId nested past the bound is PayloadTooDeep` |
| HydrationDropEvents.test.ts | another subject is PayloadSubjectMismatch with every entry, malformed ones included | moved | moved to `HydrationPlan.test.ts :: another subject is PayloadSubjectMismatch with every entry, malformed ones included` |
| HydrationDropEvents.test.ts | another subject with no entries is PayloadSubjectMismatch and counts one | deleted | reason: each property now has its own seam, the plan row for its events and order and the conformance row for its counts; held by `HydrationPlan.test.ts` (another subject with no entries is one PayloadSubjectMismatch event with no entries) and `HydrationConformance.test.ts` (a payload of another subject with no entries still counts one drop) |
| HydrationDropEvents.test.ts | entries with no subject are PayloadSubjectMismatch | moved | moved to `HydrationPlan.test.ts :: entries with no subject are PayloadSubjectMismatch` |
| HydrationDropEvents.test.ts | an empty payload with no subject reports and counts nothing | deleted | reason: each property now has its own seam, the plan row for its events and order and the conformance row for its counts; held by `HydrationPlan.test.ts` (an empty payload with no subject has no event at all) and `HydrationEvent.test.ts` (counts nothing for no entries) |
| HydrationDropEvents.test.ts | an empty payload for this subject reports and counts nothing | deleted | reason: each property now has its own seam, the plan row for its events and order and the conformance row for its counts; held by `HydrationPlan.test.ts` (an empty payload for this subject is one Seeded event of zero) and `HydrationEvent.test.ts` (moves the seeded counter by its count and nothing else, and announces nothing) |
| HydrationDropEvents.test.ts | hydrateWith reports each entry drop once and in declared order | moved | moved to `HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds` |
| HydrationDropEvents.test.ts | hydrateWith refuses a payload whole with exactly one event | moved | moved to `HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds` |
| HydrationDropEvents.test.ts | entries of one subject that all encode report nothing and write every entry | deleted | reason: each property now has its own seam, the plan row for its events and order and the conformance row for its counts; held by `HydrationPlan.test.ts` (entries of one subject that all encode are all written under one Dehydrated event) and `HydrationConformance.test.ts` (the entries written are counted as dehydrated and nothing is announced) |
| HydrationDropEvents.test.ts | an entry for another subject is one ForeignSubject event | moved | moved to `HydrationPlan.test.ts :: an entry for another subject is one ForeignSubject event` |
| HydrationDropEvents.test.ts | an entry whose policy does not encode is one UnencodablePolicy event | moved | moved to `HydrationPlan.test.ts :: an entry whose policy does not encode is one UnencodablePolicy event` |
| HydrationDropEvents.test.ts | ForeignSubject is reported before UnencodablePolicy whatever the input order | deleted | reason: each property now has its own seam, the plan row for its events and order and the conformance row for its counts; held by `HydrationPlan.test.ts` (ForeignSubject is listed before UnencodablePolicy when the foreign entry comes first, and last) and `HydrationConformance.test.ts` (inside each report its reason and every earlier one are counted and the written entries are not yet) |
| HydrationDropEvents.test.ts | an entry both foreign and unencodable is ForeignSubject only | moved | moved to `HydrationPlan.test.ts :: an entry both foreign and unencodable is ForeignSubject only` |
| HydrationDropEvents.test.ts | an unencodable first entry still names the subject | moved | moved to `HydrationPlan.test.ts :: an unencodable first entry still names the subject` |
| HydrationDropEvents.test.ts | no entries writes an empty payload and reports nothing | deleted | reason: each property now has its own seam, the plan row for its events and order and the conformance row for its counts; held by `HydrationPlan.test.ts` (no entries is an empty payload naming no subject and one Dehydrated event of zero) |
| HydrationDropEvents.test.ts | a single foreign-looking entry names its own subject and is written | moved | moved to `HydrationPlan.test.ts :: a single foreign-looking entry names its own subject and is written` |
| HydrationDropEvents.test.ts | dehydrateWith reports each left-out entry once and in declared order | moved | moved to `HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order` |
| HydrationDropEvents.test.ts | each call collects into its own buckets | moved | moved to `HydrationPlan.test.ts :: each plan collects into its own buckets` |
| HydrationDropEvents.test.ts | each call collects into its own buckets › a second hydration reports only its own drops | moved | moved to `HydrationPlan.test.ts :: each plan collects into its own buckets › a second hydration plan names only its own entries` |
| HydrationDropEvents.test.ts | each call collects into its own buckets › a second dehydration reports only what it left out | moved | moved to `HydrationPlan.test.ts :: each plan collects into its own buckets › a second dehydration plan names only what it left out` |

## HydrationEngine.test.ts

Base titles: 14 (`packages/react/test/HydrationEngine.test.ts`)

| File | Base title | Fate | Detail |
| ---- | ---------- | ---- | ------ |
| HydrationEngine.test.ts | dehydrateWith and hydrateWith: both directions through the engine (ARCH-51) | renamed | renamed to `dehydrateDecisions and hydrateWith: both directions through the engine (ARCH-51)` |
| HydrationEngine.test.ts | dehydrateWith and hydrateWith: both directions through the engine (ARCH-51) › keeps the first subject's entries, counts and reports the rest, and round-trips | renamed | renamed to `dehydrateDecisions and hydrateWith: both directions through the engine (ARCH-51) › keeps the first subject's entries, counts and reports the rest, and round-trips` |
| HydrationEngine.test.ts | dehydrateWith and hydrateWith: both directions through the engine (ARCH-51) › discloses only when the engine is told to include the trace | renamed | renamed to `dehydrateDecisions and hydrateWith: both directions through the engine (ARCH-51) › discloses only when the engine is told to include the trace` |
| HydrationEngine.test.ts | a refused payload is always counted (INV-QD-045, ARCH-60) | retargeted | its one remaining row now calls `dehydrateDecisions` |
| HydrationEngine.test.ts | a refused payload is always counted (INV-QD-045, ARCH-60) › a value that is not an envelope is refused whole and hands back no entries | moved | moved to `HydrationConformance.test.ts :: a payload that is not an envelope still counts one drop, with no entries` |
| HydrationEngine.test.ts | a refused payload is always counted (INV-QD-045, ARCH-60) › a payload naming another subject with no entries adds exactly one PayloadSubjectMismatch | moved | moved to `HydrationConformance.test.ts :: a payload of another subject with no entries still counts one drop` |
| HydrationEngine.test.ts | a refused payload is always counted (INV-QD-045, ARCH-60) › a payload naming no subject yet carrying entries is refused whole, its entries handed back | retargeted | now calls `dehydrateDecisions` to build its nameless payload; no conformance row makes this payload, so the row stays |
| HydrationEngine.test.ts | a throwing reporter changes nothing (INT-04, ARCH-60) | deleted | reason: each of its two rows is held by a conformance row, so the describe is empty; held by `HydrationConformance.test.ts` |
| HydrationEngine.test.ts | a throwing reporter changes nothing (INT-04, ARCH-60) › a throwing onDropped on hydrate still seeds the good entry and counts both | moved | moved to `HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports › a throwing reporter changes neither the seeds nor a count, and is named under onDropped once` |
| HydrationEngine.test.ts | a throwing reporter changes nothing (INT-04, ARCH-60) › a throwing onDropped on dehydrate still returns the payload and counts | moved | moved to `HydrationConformance.test.ts :: dehydrateDecisions: a plan becomes counts and reports › a throwing reporter changes neither the payload nor a count, and is named under onDropped once` |
| HydrationEngine.test.ts | dehydrate never throws (INT-03) | retargeted | its rows now call `dehydrateDecisions` |
| HydrationEngine.test.ts | dehydrate never throws (INT-03) › ${name} is left out as UnencodablePolicy, counted and reported once; the rest is written | renamed | renamed to `dehydrate never throws (INT-03) › ${name} is left out as UnencodablePolicy and reported once; the rest is written`; its count assertions are dropped, the conformance `LeftOut` rows hold the counts |
| HydrationEngine.test.ts | dehydrate never throws (INT-03) › the default names the reason's remedy, never the policy | retargeted | now calls `dehydrateDecisions` |
| HydrationEngine.test.ts | dehydrate never throws (INT-03) › a foreign and an unencodable entry: onDropped is called once per reason | retargeted | now calls `dehydrateDecisions`; its count assertions are dropped, the conformance `LeftOut` rows hold the counts |

## HydrationSeedFields.test.ts

Base titles: 12 (`packages/react/test/HydrationSeedFields.test.ts`)

| File | Base title | Fate | Detail |
| ---- | ---------- | ---- | ------ |
| HydrationSeedFields.test.ts | every wire field is classified as disclosed or withheld | kept |  |
| HydrationSeedFields.test.ts | every wire field is classified as disclosed or withheld › the wire structs' keys are exactly the disclosed and the withheld ones | kept |  |
| HydrationSeedFields.test.ts | every wire field is classified as disclosed or withheld › the engine withholds exactly the fields this file classifies as withheld | kept |  |
| HydrationSeedFields.test.ts | a seed keeps every disclosed wire field (BEH-QD-556, INV-QD-333) | retargeted | its rows now call `dehydrateDecisions` |
| HydrationSeedFields.test.ts | a seed keeps every disclosed wire field (BEH-QD-556, INV-QD-333) › PROPERTY: every wire field the payload discloses reaches the seed | retargeted | now calls `dehydrateDecisions` |
| HydrationSeedFields.test.ts | a seed's fields are the wire's (ARCH-91) | retargeted | its rows now call `dehydrateDecisions` |
| HydrationSeedFields.test.ts | a seed's fields are the wire's (ARCH-91) › an allow sent without visibleFields seeds without the key, and [] seeds as [] | retargeted | now calls `dehydrateDecisions` |
| HydrationSeedFields.test.ts | the payload's bytes are pinned (ADR-QD-157) | retargeted | its rows now call `dehydrateDecisions` |
| HydrationSeedFields.test.ts | the payload's bytes are pinned (ADR-QD-157) › an allow with every field visible | retargeted | now calls `dehydrateDecisions` |
| HydrationSeedFields.test.ts | the payload's bytes are pinned (ADR-QD-157) › an allow with visibleFields | retargeted | now calls `dehydrateDecisions` |
| HydrationSeedFields.test.ts | the payload's bytes are pinned (ADR-QD-157) › an allow with obligations | retargeted | now calls `dehydrateDecisions` |
| HydrationSeedFields.test.ts | the payload's bytes are pinned (ADR-QD-157) › a deny | retargeted | now calls `dehydrateDecisions` |
