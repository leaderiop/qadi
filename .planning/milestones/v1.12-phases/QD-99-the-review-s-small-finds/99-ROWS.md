# Rows ledger: the base titles of the edited test files

Every title that each of the seventeen title-bearing edited test files holds at `phase_base`, one row per title in source order (a
`describe` row stands before the titles it holds), each with the fate it has now. A title is a `describe`, `it` or `test` call. The rows
were written from `node <D>99-check.mjs rows --inventory <file>`, file by file, in the order of the run rules' `EDITED_TESTS` list.
`99-check.mjs rows` judges this file against the titles at `phase_base` and at HEAD, in both directions, and `rows --close` refuses a fate
still `open` in a file that changed since `phase_base`. A title written as a call or as a template with a substitution (`row.title`,
`title`, `tag`, `in ${environment}`, `payload #%i`) is one call site that the runner expands into several tests; it is listed once, as
written.

The seventeen files, each under its package's `test/`:

- react: `DeveloperSignalReporters.test.tsx`, `DeveloperSignals.test.ts`, `DeveloperSignals.tst.ts`, `Hydration.test.ts`,
  `Hydration.tst.ts`, `HydrationConformance.test.ts`, `HydrationCounts.test.ts`, `HydrationEngine.test.ts`, `HydrationEvent.test.ts`,
  `HydrationPayload.test.ts`, `HydrationPlan.test.ts`, `SeededQuestion.test.ts`, `UntrustedSeams.test.ts`, `HydrationSeedFields.test.ts`
- devtools: `model/ExternalStore.test.ts`, `react/useSimulationSession.test.tsx`, `react/Simulator.broke.test.tsx`

`packages/react/test/support/hydrationPlan.ts` is an edited test file too, and it holds no title, so it has no row here. A file not in
table one gets its base-title block in the commit that first edits it, read from `phase_base` with `node <D>99-check.mjs rows --inventory
<file>`. A file of table one that is never edited keeps every fate `open` and stays byte-identical to `phase_base`. A file whose only change
is its import declarations (an importer of the moved hydration vocabulary or the moved seed lookup) has its rows set to `kept`, because no
title or body of it changes.

A row of table one reads `| <file> | <base title> | <fate> | <target or reason> |`, where the fate is one of:

- `open`: the file is unchanged since `phase_base`
- `kept`: the title is in the file at HEAD
- `retargeted`: the title is in the file at HEAD and asserts the same property over the changed module
- `renamed`: the property is the same and the title changed; the target names the new title
- `moved`: the test lives in another file; the target names the file and the title as `<file> :: <title>`
- `deleted`: the property is gone or held elsewhere; the target gives the reason and names what holds it in backticks

The four tables are: one, the base titles with their fates; two, the titles the phase adds (`| File | Added title | Reason |`); three, the
existing rows that table-driven outcomes and skips are cited from (`| Outcome or skip | Cited title | File |`); four, the assertions a title
loses (`| File | Title | Removed assertion | Reason |`).

The ledger rule: every commit that edits a title-bearing test file sets, in that same commit, the fate of each base title of that file here,
and lists each title it adds, absent at `phase_base`, in table two.

The assertion rule: a title that is kept, retargeted, renamed or moved never loses an assertion unless table four names it by file, title and
the exact assertion text, with the reason; `rows` judges that in both directions, so a line still in the title that a row says is gone fails,
and a line gone with no row fails. A move of an assertion is never a weakening.

The literal rule: a `kept` or `open` title keeps every literal expectation its body held at `phase_base`. A row whose literal expectation
would change value, not shape, is reported to the owner and not edited.

Cross-check at `phase_base`, measured in plan 05: each file's reader count against the runners' own collection. vitest's
`pnpm exec vitest list --project <pkg> <file> --json` (its default, static parse) lists exactly the reader's `it` and `test` calls, at the
same lines, in every one of the fifteen vitest files, and the `describe` paths of its names are the reader's `describe` rows. Its runtime
collection (`--staticParse=false`) differs only where a call site with no fixed text expands: see the plan 05 summary. tstyche ran 7 tests
and 15 assertions for `DeveloperSignals.tst.ts` and 9 tests and 32 assertions for `Hydration.tst.ts`, in both passes, the reader's counts.

## Base titles

| File | Base title | Fate | Target or reason |
| ---- | ---------- | ---- | ---------------- |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | makeQadiAtoms: onHydrationMismatch and onGateIdCollision | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a superseded seed with no reporter warns once in development, and the decision settles | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a superseded seed with no reporter says nothing in production | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a returning onHydrationMismatch is told the mismatch once in production, and nothing is written to the console | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a throwing onHydrationMismatch is named in development, and the re-check and the mismatch are counted | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a throwing onHydrationMismatch is named in production, and the re-check and the mismatch are counted | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | three registrations of one gate id with no reporter warn once in development | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | three registrations of one gate id with no reporter say nothing in production | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a returning onGateIdCollision is told the id once in production, and nothing is written to the console | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | makeGateRegistry: onIdCollision | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | three registrations of one id with no reporter warn once in development, in the exact words | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | dehydrateDecisions: onDropped | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | an entry for another subject with no reporter warns once in development | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | an entry for another subject with no reporter says nothing in production | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a returning onDropped is told the left-out entry once in production, and nothing is written to the console | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a throwing onDropped is named in ${environment}, and the payload is written without the entry and the drop counted | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | hydrateDecisions: onDropped | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a malformed entry with no reporter warns once in development | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a payload for another subject with no reporter warns once in development, naming the payload whole | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a malformed entry with no reporter says nothing in production | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a returning onDropped is told the entry once in production, and nothing is written to the console | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a throwing onDropped is named in ${environment}, and the good entry is still seeded and the drop counted | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | QadiProvider: onDeveloperSignal | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | an instrumented provider in development with no reporter writes nothing to the console | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a throwing onDeveloperSignal told an instrumented provider rendered in production is named | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | replacing the atoms prop with no reporter warns once in development | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | replacing the atoms prop with no reporter says nothing in production | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a throwing onDeveloperSignal told the atoms prop was replaced is named in development | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a throwing onDeveloperSignal told the atoms prop was replaced is named in production | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | an unwritable gate registry under instrument with no reporter warns once in development | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | an unwritable gate registry under instrument with no reporter says nothing of the registry in production | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a throwing onDeveloperSignal told of an unwritable gate registry is named in development | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a throwing onDeveloperSignal under instrument in production is named once for each signal it is told | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | when each reporter is resolved | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | an atom set built in development keeps its console default after the environment turns to production | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a registry built in development keeps its console default after the environment turns to production | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a registry built in production stays silent after the environment turns to development | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | hydrateDecisions reads the environment at each call, not when its atom set was built | kept | |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a reporter supplied on a later render is the one told the next signal | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | DeveloperSignals | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | the sentence each signal says by default | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | SeedSuperseded | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | GateIdCollision | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | DehydrationDropped | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | HydrationDropped, entry by entry | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | HydrationDropped, the payload whole | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | InstrumentedInProduction | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | AtomsReplaced | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | UnwritableGateRegistry | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | when the default speaks | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | the four hydration defaults are absent in production, and a supplied reporter replaces them | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | the two development-only provider signals are silent in production | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | InstrumentedInProduction's default is silent in development, whoever asks | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | a row's condition holds in the environment it names and in no other | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | a supplied provider reporter replaces the default and hears every signal | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | the developer-signal table | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | agrees with a written-out statement of it, row by row | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | contains a supplied reporter under its entry point's option, for every entry point of every row | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | a supplied reporter that throws (ReporterThrew, INT-04) | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | in ${environment} | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | title | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | a thrown non-Error is named by its string form | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | a thrown value whose toString and message cannot be read is named by the placeholder | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | a thrown Error whose message cannot be read is named by the placeholder alone | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | a thrown Error whose message is not a string is named by its string form alone | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | a thrown object that is not an Error is named by its string form, whatever its message field | kept | |
| `packages/react/test/DeveloperSignals.test.ts` | a thrown Error whose message is the number 42 is named once, as Error: 42 | kept | |
| `packages/react/test/DeveloperSignals.tst.ts` | the table has one row per developer signal, written out | kept | |
| `packages/react/test/DeveloperSignals.tst.ts` | a table missing a row is refused | kept | |
| `packages/react/test/DeveloperSignals.tst.ts` | only InstrumentedInProduction may speak once per process | kept | |
| `packages/react/test/DeveloperSignals.tst.ts` | ReporterName is every option an entry point reports under, written out | kept | |
| `packages/react/test/DeveloperSignals.tst.ts` | a row refuses an entry point it does not name | kept | |
| `packages/react/test/DeveloperSignals.tst.ts` | the hydrate row refuses the dehydrate reporter | kept | |
| `packages/react/test/DeveloperSignals.tst.ts` | only a row with a condition is asked whether it holds | kept | |
| `packages/react/test/Hydration.test.ts` | dehydrateDecisions | kept | |
| `packages/react/test/Hydration.test.ts` | carries the verdict, the visible fields and the obligations | kept | |
| `packages/react/test/Hydration.test.ts` | WITHHOLDS the trace and the denial reason by default | kept | |
| `packages/react/test/Hydration.test.ts` | discloses the trace only when asked | kept | |
| `packages/react/test/Hydration.test.ts` | drops an entry belonging to a different subject | kept | |
| `packages/react/test/Hydration.test.ts` | SAYS WHAT IT DROPPED, rather than shipping a short payload in silence | kept | |
| `packages/react/test/Hydration.test.ts` | says nothing when nothing was dropped | kept | |
| `packages/react/test/Hydration.test.ts` | warns on the console when no reporter is supplied | kept | |
| `packages/react/test/Hydration.test.ts` | says nothing in a production build unless a reporter was supplied | kept | |
| `packages/react/test/Hydration.test.ts` | an empty entry list yields an empty payload, not a crash | kept | |
| `packages/react/test/Hydration.test.ts` | hydrating an empty payload seeds nothing and reports no mismatch (EC-06) | kept | |
| `packages/react/test/Hydration.test.ts` | survives a round trip through JSON | kept | |
| `packages/react/test/Hydration.test.ts` | hydrateDecisions | kept | |
| `packages/react/test/Hydration.test.ts` | seeds a decision the first render can already read | kept | |
| `packages/react/test/Hydration.test.ts` | seeds through a policy that was serialized and re-parsed | kept | |
| `packages/react/test/Hydration.test.ts` | REFUSES A PAYLOAD MADE FOR ANOTHER SUBJECT, and does not throw | kept | |
| `packages/react/test/Hydration.test.ts` | drops an entry whose policy does not decode | kept | |
| `packages/react/test/Hydration.test.ts` | drops an entry whose durationMillis is not a number | kept | |
| `packages/react/test/Hydration.test.ts` | drops an entry whose obligations is not an array | kept | |
| `packages/react/test/Hydration.test.ts` | drops an entry whose disclosed trace does not match the shape | kept | |
| `packages/react/test/Hydration.test.ts` | reports a malformed non-policy field under its own reason | kept | |
| `packages/react/test/Hydration.test.ts` | refuses an entry carrying an excess, unrecognized field rather than silently accepting it | kept | |
| `packages/react/test/Hydration.test.ts` | refuses a policy carrying an excess, unrecognized field rather than silently accepting it | kept | |
| `packages/react/test/Hydration.test.ts` | drops an entry nested past MAX_DECODE_DEPTH rather than raising a raw RangeError | kept | |
| `packages/react/test/Hydration.test.ts` | still seeds a policy nested well within MAX_DECODE_DEPTH | kept | |
| `packages/react/test/Hydration.test.ts` | a hydrated denial reads as a denial, not as pending | kept | |
| `packages/react/test/Hydration.test.ts` | DOES NOT LET A HYDRATED ALLOW OUTLIVE A CLIENT RE-CHECK THAT DENIES | kept | |
| `packages/react/test/Hydration.test.ts` | a spread copy of the atom set seeds the real questions | kept | |
| `packages/react/test/Hydration.test.ts` | a hand-built double seeds only what its own `hydrate` returns | kept | |
| `packages/react/test/Hydration.test.ts` | keeps a seed across a collection that lands before the first read | kept | |
| `packages/react/test/Hydration.test.ts` | still covers the window before this client can answer | kept | |
| `packages/react/test/Hydration.test.ts` | keeps the server's evaluation id, for correlation | kept | |
| `packages/react/test/Hydration.test.ts` | uses the disclosed trace when one was shipped | kept | |
| `packages/react/test/Hydration.test.ts` | seeds an allow that restricts nothing | kept | |
| `packages/react/test/Hydration.test.ts` | tolerates a hand-crafted payload missing everything optional | kept | |
| `packages/react/test/Hydration.test.ts` | drops a hand-crafted allow missing its obligations, which version 2 requires | kept | |
| `packages/react/test/Hydration.test.ts` | seeds a resource-scoped decision under the right atom | kept | |
| `packages/react/test/Hydration.test.ts` | hydration mismatch | kept | |
| `packages/react/test/Hydration.test.ts` | REPORTS a server allow this client denies | kept | |
| `packages/react/test/Hydration.test.ts` | carries the client's reason, which is the diagnosis | kept | |
| `packages/react/test/Hydration.test.ts` | reports the reverse direction too, with no reason to give | kept | |
| `packages/react/test/Hydration.test.ts` | says nothing when the two agree | kept | |
| `packages/react/test/Hydration.test.ts` | says nothing when nothing was seeded | kept | |
| `packages/react/test/Hydration.test.ts` | A FAILURE IS NOT A DISAGREEMENT | kept | |
| `packages/react/test/Hydration.test.ts` | reports ONCE PER QUESTION, not once per re-evaluation | kept | |
| `packages/react/test/Hydration.test.ts` | reports once per REGISTRY, not once per atom set (tickets 140, 142) | kept | |
| `packages/react/test/Hydration.test.ts` | warns on the console when no reporter is supplied | kept | |
| `packages/react/test/Hydration.test.ts` | SAYS NOTHING IN A PRODUCTION BUILD | kept | |
| `packages/react/test/Hydration.test.ts` | an explicit reporter still runs in a production build | kept | |
| `packages/react/test/Hydration.test.ts` | reports a resource-scoped disagreement with its resource | kept | |
| `packages/react/test/Hydration.test.ts` | a re-check continues the server's evaluation | kept | |
| `packages/react/test/Hydration.test.ts` | carries the seeded evaluation id into the client's own answer | kept | |
| `packages/react/test/Hydration.test.ts` | mints its own id when there is no seed to continue | kept | |
| `packages/react/test/Hydration.test.ts` | a re-check that settles asynchronously | kept | |
| `packages/react/test/Hydration.test.ts` | REPORTS a server allow this client denies | kept | |
| `packages/react/test/Hydration.tst.ts` | ClientDecision is the closed union of four cases | kept | |
| `packages/react/test/Hydration.tst.ts` | isAllowed from core rejects a ClientDecision | kept | |
| `packages/react/test/Hydration.tst.ts` | permits reads the verdict of every case | kept | |
| `packages/react/test/Hydration.tst.ts` | a denied fallback is handed an evaluated or a seeded denial | kept | |
| `packages/react/test/Hydration.tst.ts` | dehydrateDecisions' signature and options are pinned (ARCH-51) | kept | |
| `packages/react/test/Hydration.tst.ts` | one HydrationDrop shape for both ends' onDropped (ARCH-60, D-53-b option-a) | kept | |
| `packages/react/test/Hydration.tst.ts` | the client's reasons are partitioned into whole-payload and per-entry | kept | |
| `packages/react/test/Hydration.tst.ts` | the payload and entry groups, written out | kept | |
| `packages/react/test/Hydration.tst.ts` | a seed's constructor input is its verdict's seed fields plus the subject (ADR-QD-157) | kept | |
| `packages/react/test/HydrationConformance.test.ts` | dehydrateDecisions: a plan becomes counts and reports | kept | |
| `packages/react/test/HydrationConformance.test.ts` | tag | kept | |
| `packages/react/test/HydrationConformance.test.ts` | row.title | kept | |
| `packages/react/test/HydrationConformance.test.ts` | inside each report its reason and every earlier one are counted and the written entries are not yet | kept | |
| `packages/react/test/HydrationConformance.test.ts` | a throwing reporter changes neither the payload nor a count, and is named under onDropped once | kept | |
| `packages/react/test/HydrationConformance.test.ts` | hydrateWith: a plan becomes counts and reports | kept | |
| `packages/react/test/HydrationConformance.test.ts` | tag | kept | |
| `packages/react/test/HydrationConformance.test.ts` | row.title | kept | |
| `packages/react/test/HydrationConformance.test.ts` | inside each report its reason and every earlier one are counted and the seeded entries are not yet | kept | |
| `packages/react/test/HydrationConformance.test.ts` | a throwing reporter changes neither the seeds nor a count, and is named under onDropped once | kept | |
| `packages/react/test/HydrationConformance.test.ts` | a seeded question read by the client: a re-check becomes counts and a report | kept | |
| `packages/react/test/HydrationConformance.test.ts` | tag | kept | |
| `packages/react/test/HydrationConformance.test.ts` | row.title | kept | |
| `packages/react/test/HydrationConformance.test.ts` | inside the report both re-check counters have already moved | kept | |
| `packages/react/test/HydrationConformance.test.ts` | a throwing reporter changes neither the client's answer nor a count, and is named under onHydrationMismatch once | kept | |
| `packages/react/test/HydrationCounts.test.ts` | counting what crosses the network | kept | |
| `packages/react/test/HydrationCounts.test.ts` | counts the entries a payload carries | kept | |
| `packages/react/test/HydrationCounts.test.ts` | counts kept entries, not offered ones | kept | |
| `packages/react/test/HydrationCounts.test.ts` | counts a foreign-subject drop against its own reason | kept | |
| `packages/react/test/HydrationCounts.test.ts` | counts the entries a client seeds | kept | |
| `packages/react/test/HydrationCounts.test.ts` | ACCOUNTS FOR EVERY ENTRY OFFERED TO dehydrateDecisions | kept | |
| `packages/react/test/HydrationCounts.test.ts` | ACCOUNTS FOR EVERY ENTRY IN A PAYLOAD hydrateDecisions IS HANDED | kept | |
| `packages/react/test/HydrationCounts.test.ts` | accounts for a payload refused whole | kept | |
| `packages/react/test/HydrationCounts.test.ts` | counts an empty payload as nothing, not as a failure | kept | |
| `packages/react/test/HydrationCounts.test.ts` | a payload that seeds nothing says so | kept | |
| `packages/react/test/HydrationCounts.test.ts` | announces a payload made for another subject | kept | |
| `packages/react/test/HydrationCounts.test.ts` | announces a payload whose version this client does not read | kept | |
| `packages/react/test/HydrationCounts.test.ts` | announces a payload that is not an envelope | kept | |
| `packages/react/test/HydrationCounts.test.ts` | announces entries whose policy did not decode | kept | |
| `packages/react/test/HydrationCounts.test.ts` | reports undecodable entries once, not once each | kept | |
| `packages/react/test/HydrationCounts.test.ts` | still seeds the entries that did decode | kept | |
| `packages/react/test/HydrationCounts.test.ts` | counts each refusal against its own reason | kept | |
| `packages/react/test/HydrationCounts.test.ts` | counts an entry nested past the structural depth guard against its own reason | kept | |
| `packages/react/test/HydrationCounts.test.ts` | warns on the console when no reporter is supplied | kept | |
| `packages/react/test/HydrationCounts.test.ts` | names a different cause for each reason | kept | |
| `packages/react/test/HydrationCounts.test.ts` | a refused payload says the payload was refused, not that zero decisions were lost | kept | |
| `packages/react/test/HydrationCounts.test.ts` | says nothing in production unless a reporter was supplied | kept | |
| `packages/react/test/HydrationCounts.test.ts` | counts a refusal even where nothing reports it | kept | |
| `packages/react/test/HydrationCounts.test.ts` | counting re-checks | kept | |
| `packages/react/test/HydrationCounts.test.ts` | counts a seeded question this client answers for itself | kept | |
| `packages/react/test/HydrationCounts.test.ts` | does not count a question that was never seeded | kept | |
| `packages/react/test/HydrationCounts.test.ts` | counts a disagreement against both counters, so the pair is a rate | kept | |
| `packages/react/test/HydrationCounts.test.ts` | counts an agreement as a re-check and not as a mismatch | kept | |
| `packages/react/test/HydrationCounts.test.ts` | counts once per question, however often it is read | kept | |
| `packages/react/test/HydrationCounts.test.ts` | counts with no mismatch reporter wired | kept | |
| `packages/react/test/HydrationEngine.test.ts` | dehydrateDecisions and hydrateWith: both directions through the engine (ARCH-51) | kept | |
| `packages/react/test/HydrationEngine.test.ts` | keeps the first subject's entries, counts and reports the rest, and round-trips | kept | |
| `packages/react/test/HydrationEngine.test.ts` | discloses only when the engine is told to include the trace | kept | |
| `packages/react/test/HydrationEngine.test.ts` | a refused payload is always counted (INV-QD-045, ARCH-60) | kept | |
| `packages/react/test/HydrationEngine.test.ts` | a payload naming no subject yet carrying entries is refused whole, its entries handed back | kept | |
| `packages/react/test/HydrationEngine.test.ts` | dehydrate never throws (INT-03) | kept | |
| `packages/react/test/HydrationEngine.test.ts` | ${name} is left out as UnencodablePolicy and reported once; the rest is written | kept | |
| `packages/react/test/HydrationEngine.test.ts` | the default names the reason's remedy, never the policy | kept | |
| `packages/react/test/HydrationEngine.test.ts` | a foreign and an unencodable entry: onDropped is called once per reason | kept | |
| `packages/react/test/HydrationEvent.test.ts` | HydrationEvent | kept | |
| `packages/react/test/HydrationEvent.test.ts` | Dehydrated | kept | |
| `packages/react/test/HydrationEvent.test.ts` | moves the dehydrated counter by its count and nothing else, and announces nothing | kept | |
| `packages/react/test/HydrationEvent.test.ts` | LeftOut | kept | |
| `packages/react/test/HydrationEvent.test.ts` | counts each entry against its reason and hands the leftOut hook one partial drop | kept | |
| `packages/react/test/HydrationEvent.test.ts` | counts an unencodable policy against its own key and announces it to the same hook | kept | |
| `packages/react/test/HydrationEvent.test.ts` | counts nothing for no entries: leaving nothing out is not a refusal | kept | |
| `packages/react/test/HydrationEvent.test.ts` | PayloadRefused | kept | |
| `packages/react/test/HydrationEvent.test.ts` | counts a refusal carrying nothing as one, and tells the hook the payload was refused whole | kept | |
| `packages/react/test/HydrationEvent.test.ts` | counts every entry it carried when it carried more than one | kept | |
| `packages/react/test/HydrationEvent.test.ts` | counts a refused version against its own key | kept | |
| `packages/react/test/HydrationEvent.test.ts` | counts a payload nested past the bound against its own key | kept | |
| `packages/react/test/HydrationEvent.test.ts` | EntriesDropped | kept | |
| `packages/react/test/HydrationEvent.test.ts` | counts exactly the entries given, and tells the hook it was not the whole payload | kept | |
| `packages/react/test/HydrationEvent.test.ts` | counts nothing for no entries | kept | |
| `packages/react/test/HydrationEvent.test.ts` | counts the other two entry reasons against their own keys | kept | |
| `packages/react/test/HydrationEvent.test.ts` | Seeded | kept | |
| `packages/react/test/HydrationEvent.test.ts` | moves the seeded counter by its count and nothing else, and announces nothing | kept | |
| `packages/react/test/HydrationEvent.test.ts` | Rechecked | kept | |
| `packages/react/test/HydrationEvent.test.ts` | moves the re-check counter alone for an agreement, and calls no hook | kept | |
| `packages/react/test/HydrationEvent.test.ts` | moves both counters for a disagreement and tells the mismatch hook once | kept | |
| `packages/react/test/HydrationEvent.test.ts` | order and absence | kept | |
| `packages/react/test/HydrationEvent.test.ts` | counts before it announces | kept | |
| `packages/react/test/HydrationEvent.test.ts` | an event with no hook still counts | kept | |
| `packages/react/test/HydrationPayload.test.ts` | hydrateDecisions never throws, whatever it is handed | kept | |
| `packages/react/test/HydrationPayload.test.ts` | payload #%i | kept | |
| `packages/react/test/HydrationPayload.test.ts` | a payload that is not an envelope is dropped as MalformedPayload, and reported | kept | |
| `packages/react/test/HydrationPayload.test.ts` | returns, and accounts for every entry it could see, over arbitrary JSON | kept | |
| `packages/react/test/HydrationPayload.test.ts` | the payload is versioned | kept | |
| `packages/react/test/HydrationPayload.test.ts` | writes version 2 | kept | |
| `packages/react/test/HydrationPayload.test.ts` | drops a version it does not read, counting and reporting it by name | kept | |
| `packages/react/test/HydrationPayload.test.ts` | refuses a payload from before `version` existed, whole, as UnsupportedPayloadVersion (0.11.0) | kept | |
| `packages/react/test/HydrationPayload.test.ts` | refuses a pre-version payload as UnsupportedPayloadVersion even when an entry is malformed — it is never read entry by entry | kept | |
| `packages/react/test/HydrationPayload.test.ts` | each whole-payload refusal reason is raised by the producer its row names | kept | |
| `packages/react/test/HydrationPayload.test.ts` | each row's producer refuses the payload whole under that row's reason, once | kept | |
| `packages/react/test/HydrationPayload.test.ts` | what a seed carries is what the server decided | kept | |
| `packages/react/test/HydrationPayload.test.ts` | %s survives dehydrate, JSON and hydrate | kept | |
| `packages/react/test/HydrationPayload.test.ts` | a Disclosed trace naming another root than the entry's policy is dropped as malformed | kept | |
| `packages/react/test/HydrationPayload.test.ts` | a Disclosed seed that contradicts its own trace is dropped (ARCH-32) | kept | |
| `packages/react/test/HydrationPayload.test.ts` | %s | kept | |
| `packages/react/test/HydrationPayload.test.ts` | an evaluated, disclosed entry whose trace root is changed in one duplicated field is dropped | kept | |
| `packages/react/test/HydrationPayload.test.ts` | an evaluated decision, disclosed, still seeds (the control) | kept | |
| `packages/react/test/HydrationPayload.test.ts` | dehydrateDecisions' output is pinned byte for byte (ARCH-51) | kept | |
| `packages/react/test/HydrationPayload.test.ts` | withholds the trace and the reason by default | kept | |
| `packages/react/test/HydrationPayload.test.ts` | discloses the trace and the reason under includeTrace | kept | |
| `packages/react/test/HydrationPlan.test.ts` | planDehydration returns the payload and each left-out entry once, in declared order | kept | |
| `packages/react/test/HydrationPlan.test.ts` | row.title | kept | |
| `packages/react/test/HydrationPlan.test.ts` | planHydration returns each entry drop once, in declared order, and the seeds | kept | |
| `packages/react/test/HydrationPlan.test.ts` | row.title | kept | |
| `packages/react/test/HydrationPlan.test.ts` | planHydration refuses a payload whole with exactly one event and no seeds | kept | |
| `packages/react/test/HydrationPlan.test.ts` | row.title | kept | |
| `packages/react/test/HydrationPlan.test.ts` | each plan collects into its own buckets | kept | |
| `packages/react/test/HydrationPlan.test.ts` | a second hydration plan names only its own entries | kept | |
| `packages/react/test/HydrationPlan.test.ts` | a second dehydration plan names only what it left out | kept | |
| `packages/react/test/SeededQuestion.test.ts` | makeSeededQuestion, through a real atom runtime | kept | |
| `packages/react/test/SeededQuestion.test.ts` | counts the question live before its computation reads the subject, once per computation | kept | |
| `packages/react/test/SeededQuestion.test.ts` | announces a disagreement once per registry, not once per question | kept | |
| `packages/react/test/SeededQuestion.test.ts` | reads the seed while the subject is unknown, and drops it once the client answers | kept | |
| `packages/react/test/SeededQuestion.test.ts` | carries the seed's evaluation id into the client's own evaluation (BEH-QD-186) | kept | |
| `packages/react/test/SeededQuestion.test.ts` | a seed given after the first read does not re-run the computation | kept | |
| `packages/react/test/SeededQuestion.test.ts` | an unhydrated question leaves no grant node, after a computation has run | kept | |
| `packages/react/test/SeededQuestion.test.ts` | a seed slot gives each registry its own grant | kept | |
| `packages/react/test/SeededQuestion.test.ts` | returns one grant atom for a question and a distinct grant per call | kept | |
| `packages/react/test/SeededQuestion.test.ts` | reads the decision of the grant a registry was given | kept | |
| `packages/react/test/SeededQuestion.test.ts` | reads none in a registry given no grant, and creates no node for it | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | hydrateDecisions | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | a valid payload with one entry -> seeded 1, no drop | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | 5 -> MalformedPayload | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | null -> MalformedPayload | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | {} -> UnsupportedPayloadVersion | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | [] -> MalformedPayload (an array is not an object, so it never reaches the version check) | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | version 3 -> UnsupportedPayloadVersion | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | a shallow excess envelope key -> MalformedPayload | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | an excess envelope key holding a value nested past the bound -> PayloadTooDeep | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | an array payload nested past the bound -> PayloadTooDeep (the guard runs first) | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | nested past the bound and version 3 -> PayloadTooDeep, the guard first | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | a subjectId value nested past the bound -> PayloadTooDeep | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | a valid envelope with entries: [] -> nothing seeded, nothing dropped | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | a payload with no entries key -> MalformedPayload | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | the subjectId of another subject -> PayloadSubjectMismatch | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | three entries, the middle one nested past the bound -> seeded 2, EntryTooDeep (each entry on its own) | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | an entry 60,000 deep -> EntryTooDeep, no throw (the entries slot is not walked by the envelope decode) | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | an entry the guard admits by exactly one frame -> seeded; one frame deeper -> EntryTooDeep | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | an entry with an excess key -> MalformedEntry | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | an entry whose policy has an unknown _tag -> UndecodablePolicy | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | one entry of each of the three entry reasons -> the three reasons in the order they arrive | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | the hydration payload per policy: refuse (KEYP-05, D-11) | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | H1 a shallow unknown envelope key -> MalformedPayload, nothing seeded | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | H2 an unknown envelope key 266 deep -> PayloadTooDeep, nothing seeded | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | H3 an excess key inside an entry -> MalformedEntry | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | H4 an excess key inside an entry policy -> UndecodablePolicy | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | H5 5, null and [] -> MalformedPayload | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | H6 two unknown envelope keys -> MalformedPayload, nothing seeded: refusing is not refusing the first | kept | |
| `packages/react/test/UntrustedSeams.test.ts` | H7 an unknown key nested under a kept value of an entry -> MalformedEntry, nothing seeded | kept | |
| `packages/react/test/HydrationSeedFields.test.ts` | every wire field is classified as disclosed or withheld | kept | |
| `packages/react/test/HydrationSeedFields.test.ts` | the wire structs' keys are exactly the disclosed and the withheld ones | kept | |
| `packages/react/test/HydrationSeedFields.test.ts` | the engine withholds exactly the fields this file classifies as withheld | kept | |
| `packages/react/test/HydrationSeedFields.test.ts` | a seed keeps every disclosed wire field (BEH-QD-556, INV-QD-333) | kept | |
| `packages/react/test/HydrationSeedFields.test.ts` | PROPERTY: every wire field the payload discloses reaches the seed | kept | |
| `packages/react/test/HydrationSeedFields.test.ts` | a seed's fields are the wire's (ARCH-91) | kept | |
| `packages/react/test/HydrationSeedFields.test.ts` | an allow sent without visibleFields seeds without the key, and [] seeds as [] | kept | |
| `packages/react/test/HydrationSeedFields.test.ts` | the payload's bytes are pinned (ADR-QD-157) | kept | |
| `packages/react/test/HydrationSeedFields.test.ts` | an allow with every field visible | kept | |
| `packages/react/test/HydrationSeedFields.test.ts` | an allow with visibleFields | kept | |
| `packages/react/test/HydrationSeedFields.test.ts` | an allow with obligations | kept | |
| `packages/react/test/HydrationSeedFields.test.ts` | a deny | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | makeExternalStore | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | returns the initial value, and the same reference until something changes | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | notifies once when set to a different reference | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | does not notify when set to the reference it already holds | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | publish notifies even when the reference is unchanged | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | stops notifying a listener once it unsubscribes, and only that one | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | calls every later listener when an earlier one throws | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | rethrows two thrown values as one AggregateError holding both in call order, with the fixed message | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | rethrows a single thrown value itself once every listener ran, undefined and null included | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | decides by how many threw, not by what: two undefined throws are an AggregateError of two | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | keeps an AggregateError a listener throws as one value: alone it is rethrown itself, beside another it is one element | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | with no throw, calls every listener once in subscription order and throws nothing | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | does not call a listener removed during the notification before its turn | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | calls a listener added during the notification in the same pass | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | holds the new value before any listener runs, and keeps it when one throws | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | never reads what a listener throws: a value whose every trap throws comes back by identity, alone and beside another | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | makeDerivedStore | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | the first compute runs at construction and notifies no listener | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | each field of a three-field key moved alone recomputes and notifies once | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | a one-field and a five-field key each recompute once when one field moves | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | an unchanged key calls neither the compute nor any listener | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | a repeat trigger after a change calls neither the compute nor a listener | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | a key that loses a field holding undefined counts as changed | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | a key that gains a field counts as changed | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | a key that swaps a field for another holding undefined counts as changed | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | a key with an inherited enumerable field compares equal to itself | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | a key differing only in an inherited, non-enumerable or symbol-keyed field is equal | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | a compute that returns the held reference notifies nothing | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | a throwing compute commits nothing and the next trigger recomputes | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | a listener that calls refresh during its notification hears it once | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | refresh recomputes once for a key input that is not a parent | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | a listener added to either parent after construction reads the new value | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | one throwing listener: the rest run and the parent rethrows that value | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | two throwing listeners: the rest run and the parent rethrows one AggregateError | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | after the scope closes nothing is read or computed and each parent is released | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | a parent whose subscribe throws leaves no earlier parent subscribed after close | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | a release that throws leaves no later parent subscribed and fails the close | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | two throwing releases fail the close with one AggregateError holding both | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | makeDerivedStore is built under a span named for it | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | sameFields and sameFieldsOrAbsent | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | sameFields holds for two fresh records with the same field values and fails when one field differs | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | sameFieldsOrAbsent holds for two absent inputs | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | sameFieldsOrAbsent tells an absent input from an empty record on either side | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | sameFieldsOrAbsent compares two present records field by field | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | sameElements | kept | |
| `packages/devtools/test/model/ExternalStore.test.ts` | a list holding NaN is the same as itself, though no element of it equals itself | kept | |
| `packages/devtools/test/react/useSimulationSession.test.tsx` | the component that owns a session's scope | kept | |
| `packages/devtools/test/react/useSimulationSession.test.tsx` | keeps a run alive through StrictMode's double mount, and stops it on unmount | kept | |
| `packages/devtools/test/react/useSimulationSession.test.tsx` | the scope a build that threw had already filled | kept | |
| `packages/devtools/test/react/useSimulationSession.test.tsx` | is closed, not left open behind the error | kept | |
| `packages/devtools/test/react/useSimulationSession.test.tsx` | a hidden-then-shown tree (React's Activity) | kept | |
| `packages/devtools/test/react/useSimulationSession.test.tsx` | never leaves a child holding the closed session its owner replaced | kept | |
| `packages/devtools/test/react/useSimulationSession.test.tsx` | useSimulationSession | kept | |
| `packages/devtools/test/react/useSimulationSession.test.tsx` | is nothing before its session exists, then a view of it | kept | |
| `packages/devtools/test/react/useSimulationSession.test.tsx` | seeds the session when its seed prop arrives, and not before | kept | |
| `packages/devtools/test/react/Simulator.broke.test.tsx` | the stopped box reason | kept | |
| `packages/devtools/test/react/Simulator.broke.test.tsx` | SB1 the stopped box shows its reason in a labelled focusable pre whose style is the reason style | kept | |
| `packages/devtools/test/react/Simulator.broke.test.tsx` | a broken simulation | kept | |
| `packages/devtools/test/react/Simulator.broke.test.tsx` | SB2 a broken simulation shows its message in a labelled focusable pre | kept | |
| `packages/devtools/test/react/Simulator.broke.test.tsx` | SB3 the broken simulation pre holds the message exactly, its first line the error | kept | |
| `packages/devtools/test/react/Simulator.broke.test.tsx` | SB4 the broken simulation pre has the stopped box reason style | kept | |

## Added titles

| File | Added title | Reason |
| ---- | ----------- | ------ |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | an atom set built in development keeps its mismatch default after the environment turns to production | the moment one entry point resolves one row's reporter, no row covered it |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | dehydrateDecisions reads the environment at each call | the moment one entry point resolves one row's reporter, no row covered it |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a reporter supplied on a later render is the one told the next production-instrumentation signal | the moment one entry point resolves one row's reporter, no row covered it |
| `packages/react/test/DeveloperSignalReporters.test.tsx` | a reporter supplied on a later render is the one told the next unwritable-registry signal | the moment one entry point resolves one row's reporter, no row covered it |
| `packages/react/test/HydrationVocabulary.tst.ts` | the hydration vocabulary at the package root | the shape a consumer reads from the root, held through the move |
| `packages/react/test/HydrationVocabulary.tst.ts` | HydrationDrop defaults its reason to the hydrate side's and carries the reason, the entries and whether the payload was refused whole | the shape a consumer reads from the root, held through the move |
| `packages/react/test/HydrationVocabulary.tst.ts` | HydrationDropReporter is the hook handed one drop of the same entry and reason | the shape a consumer reads from the root, held through the move |
| `packages/react/test/HydrationVocabulary.tst.ts` | HydrationMismatch carries the question, the server's seed and this client's decision | the shape a consumer reads from the root, held through the move |
| `packages/react/test/HydrationVocabulary.tst.ts` | HydrationMismatchReporter is the hook handed one mismatch | the shape a consumer reads from the root, held through the move |
| `packages/react/test/HydrationVocabulary.tst.ts` | DecisionEntry carries the policy, an optional resource and the decision | the shape a consumer reads from the root, held through the move |
| `packages/devtools/test/model/PreBuildSnapshot.test.ts` | the pre-build snapshot | the pre-build snapshot is the built feed's own, by reference |
| `packages/devtools/test/model/PreBuildSnapshot.test.ts` | a bare diagnostics feed shows the snapshot the readout without options shows | the pre-build snapshot is the built feed's own, by reference |
| `packages/devtools/test/model/PreBuildSnapshot.test.ts` | a feed handed options shows first the very snapshot the readout with options shows | the pre-build snapshot is the built feed's own, by reference |
| `packages/devtools/test/model/PreBuildSnapshot.test.ts` | a bare timeline feed's status shows the snapshot the pre-build status shows | the pre-build snapshot is the built feed's own, by reference |
| `packages/devtools/test/model/PreBuildSnapshot.test.ts` | a bare timeline feed's store shows the very snapshot the pre-build store shows | the pre-build snapshot is the built feed's own, by reference |
| `packages/devtools/test/model/PreBuildSnapshot.test.ts` | a bare dock's hydration store shows the very snapshot the view gives a reading with no hydration | the pre-build snapshot is the built feed's own, by reference |
| `packages/devtools/test/model/PreBuildSnapshot.test.ts` | a recompute that keeps the hydration view unwired keeps the very snapshot and notifies no listener | a nullary view kept is one constant, so no listener is told |
| `packages/devtools/test/model/ExternalStore.test.ts` | idleStore | the one statement of a store before its feed exists |
| `packages/devtools/test/model/ExternalStore.test.ts` | an idle store answers one value on every read, never calls a listener, and its release can be called twice | the one statement of a store before its feed exists |
| `packages/devtools/test/react/useSimulationSession.test.tsx` | the first pass reads no snapshot and the pass after the session exists reads its snapshot | the placeholder before the session exists |
| `packages/devtools/test/react/StopNotices.characterisation.test.tsx` | the diagnostics notice as it renders | the notice's copy, ids, focus and roles as the base renders them, held through the move |
| `packages/devtools/test/react/StopNotices.characterisation.test.tsx` | Off renders the empty polite region alone | the notice's copy, ids, focus and roles as the base renders them, held through the move |
| `packages/devtools/test/react/StopNotices.characterisation.test.tsx` | Starting renders the waiting copy inside the polite region | the notice's copy, ids, focus and roles as the base renders them, held through the move |
| `packages/devtools/test/react/StopNotices.characterisation.test.tsx` | Live renders the empty polite region alone | the notice's copy, ids, focus and roles as the base renders them, held through the move |
| `packages/devtools/test/react/StopNotices.characterisation.test.tsx` | a sampled stop with an empty reason renders the alert with the sampled body and Restart, and no reason block | the notice's copy, ids, focus and roles as the base renders them, held through the move |
| `packages/devtools/test/react/StopNotices.characterisation.test.tsx` | a sampled stop with a reason renders the labelled reason block between the alert and Restart | the notice's copy, ids, focus and roles as the base renders them, held through the move |
| `packages/devtools/test/react/StopNotices.characterisation.test.tsx` | an unsampled stop with an empty reason renders the alert with the unsampled body and Restart, and no reason block | the notice's copy, ids, focus and roles as the base renders them, held through the move |
| `packages/devtools/test/react/StopNotices.characterisation.test.tsx` | an unsampled stop with a reason renders the labelled reason block between the alert and Restart | the notice's copy, ids, focus and roles as the base renders them, held through the move |
| `packages/devtools/test/react/StopNotices.characterisation.test.tsx` | Restart puts focus on the screen root that carries the diagnostics status | the notice's copy, ids, focus and roles as the base renders them, held through the move |
| `packages/devtools/test/react/StopNotices.characterisation.test.tsx` | a second mount of the same diagnostics stop announces nothing | the notice's copy, ids, focus and roles as the base renders them, held through the move |
| `packages/devtools/test/react/StopNotices.characterisation.test.tsx` | the timeline notice as it renders | the notice's copy, ids, focus and roles as the base renders them, held through the move |
| `packages/devtools/test/react/StopNotices.characterisation.test.tsx` | Reading renders nothing | the notice's copy, ids, focus and roles as the base renders them, held through the move |
| `packages/devtools/test/react/StopNotices.characterisation.test.tsx` | a stop with an empty reason renders the slot, the alert and Restart, and no reason block | the notice's copy, ids, focus and roles as the base renders them, held through the move |
| `packages/devtools/test/react/StopNotices.characterisation.test.tsx` | a stop with a reason renders the labelled reason block between the alert and Restart | the notice's copy, ids, focus and roles as the base renders them, held through the move |
| `packages/devtools/test/react/StopNotices.characterisation.test.tsx` | Restart puts focus on the dock body | the notice's copy, ids, focus and roles as the base renders them, held through the move |
| `packages/devtools/test/react/StopNotices.characterisation.test.tsx` | a second mount of the same timeline stop announces nothing | the notice's copy, ids, focus and roles as the base renders them, held through the move |
| `packages/core/test/FixtureJudgementMembers.tst.ts` | the members each fixture judgement asks with | the members a fixture judgement reads, RED until the asks take them |
| `packages/core/test/FixtureJudgementMembers.tst.ts` | the acted ask of HasActed takes the event and the scope the judgement reads | the members a fixture judgement reads, RED until the asks take them |
| `packages/core/test/FixtureJudgementMembers.tst.ts` | the acted ask of HasNotActed takes the event and the scope the judgement reads | the members a fixture judgement reads, RED until the asks take them |
| `packages/core/test/FixtureJudgementMembers.tst.ts` | the decision-history port names a leaf from the event and the scope the judgement reads | the members a fixture judgement reads, RED until the asks take them |
| `packages/core/test/FixtureJudgementMembers.tst.ts` | the signature ask takes the meaning, the signer role and the scope the judgement reads | the members a fixture judgement reads, RED until the asks take them |
| `packages/core/test/FixtureJudgementMembers.tst.ts` | the signature-history port names a leaf from the meaning, the signer role and the scope the judgement reads | the members a fixture judgement reads, RED until the asks take them |
| `packages/core/test/FixtureJudgementMembers.tst.ts` | a signature leaf's outcome reads the meaning and the signer role alone | the members a fixture judgement reads, RED until the asks take them |

## Cited rows

| Outcome or skip | Cited title | File |
| --------------- | ----------- | ---- |

## Removed assertions

| File | Title | Removed assertion | Reason |
| ---- | ----- | ----------------- | ------ |
