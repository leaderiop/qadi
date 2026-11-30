# ADR-QD-208 — The configure prologue owns the held input

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-208                                   |
> | Revision       | 1.0                                            |
> | Effective Date | 2026-11-28                                     |
> | Status         | Accepted — amends ADR-QD-169, ADR-QD-192, ADR-QD-196 and ADR-QD-200; keeps ADR-QD-191, ADR-QD-194 and ADR-QD-099 |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.0 (2026-11-28): new (ARCH-142, CCR-QD-487); amended in place the same day after review: the memo takes the read as a thunk and does not clear its key before the host code runs, and CP9 and RE1 to RE5 are added; in the last review each `Failed` is associated with the key that decided it, a read the host code overtakes with a configure of its own publishes nothing, and RE6 to RE10 are added |

---

## Context

The three devtools feeds (timeline, diagnostics, gates) build their `configure` from one package-private prologue,
`makeConfigure` in `ConfigurePrologue.ts` ([ADR-QD-200](./200-one-scoped-run-that-states-its-stop.md) decision 4). The prologue
stated the order of a configure but not the state the order governs, and three rules were written more than once around it.

- **Each feed restated the held cell.** Each declared its own `let held`, handed the prologue a reader of it, a setter and
  `closed: runs.closed`, and read `held` itself everywhere outside `configure`. The prologue's rule was five callbacks, two of
  them the cell's accessors, so a feed could hold an input the prologue had not compared, and the one write the order depends on
  (before the steps, after the sameness) was stated by the prologue and carried out by each feed.
- **The unchanged-pair rule was written twice.** `DiagnosticsFeed.show` and `GatesFeed.publish` each compared the two parts of
  the snapshot held and built a new one only when a part moved.
- **The kept-failure rule was written twice.** `GatesFeed.readRegistry` and `readAsked` each kept a key variable, cleared it at
  the top of a read, set it on a failure and kept the previous `Failed` when the key repeated.

[ADR-QD-192](./192-feeds-and-the-dock-model-take-inputs-only-through-configure.md) states the per-field rule over inputs and the
order of a configure; [ADR-QD-169](./169-the-questions-panels-two-host-inputs-are-one-feed.md) states the private failure key;
[ADR-QD-196](./196-the-diagnostics-feed-folds-its-reading-as-a-value.md) states that an unchanged pair is dropped. None of them
said where each rule is decided, because each was decided in several places. The question this decision answers is where each
of the three lives once.

## Decision

Nothing public moves: `@qadi/devtools`' two named barrels, its `exports` map and every public name, kind and signature are as
they were. Every name added, retyped or deleted here is package-private ([ADR-QD-099](./099-entry-points-are-a-closed-list.md)).
Eight commits touch `packages/devtools/src`: four refactor commits (the pair writer, the prologue move, the gates snapshot's
publish through the writer, and the memo) and four review fixes to the gates feed (the memo's key, twice, the read a nested
configure overtakes, and its token compared by identity). A fifth phase commit, before them, added the characterisation pins and
changed tests only. `pnpm circular` judged each of the five phase commits and each review fix that touches `packages/` acyclic
(244 files, no cycle), read from a clone of its own sha; the review fixes add no file and no import.

### The prologue owns the cell and the closed guard

`makeConfigure(owner, rule, steps)` returns `{ configure, held }`. The interface, in full (a reference listing, fenced `ts`
because the module is package-private and an example could not import it):

```ts
export interface ConfigureOwner {
  readonly closed: () => boolean;
}
export interface ConfigureRule<Raw, Held> {
  readonly initial: Held;
  readonly complete: (raw: Raw) => Held;
  readonly same: (held: Held, wanted: Held) => boolean;
}
export interface Configured<Raw, Held> {
  readonly configure: (raw: Raw) => void;
  readonly held: () => Held;
}
export const makeConfigure: <Raw, Held>(
  owner: ConfigureOwner,
  rule: ConfigureRule<Raw, Held>,
  steps: (wanted: Held, before: Held) => void,
) => Configured<Raw, Held>;
```

- **The owner is the run, passed whole.** Each feed hands over the run it already built (`reads` from `makeStatedRun`, `runs`
  from `makeStatedRun` or `makeSupersedingRun`), which has `closed`. "A configure after close reads nothing" is decided by the
  first line of `makeConfigure`'s returned `configure`, over the owner's `closed`, so no feed writes `closed: runs.closed` and the
  fact that a scope has closed stays the run's alone.
- **The rule is the three facts a feed varies**: its first inputs (`initial`), its one normaliser (`complete`) and what "the
  same" means for it (`same`). `held` and `hold` left the rule because the cell is the prologue's. The gates feed's retry of a
  failed watch stays its own sameness callback, `(a, b) => sameFields(a, b) && watchFailure === undefined`, with its one-line
  comment, as [ADR-QD-192](./192-feeds-and-the-dock-model-take-inputs-only-through-configure.md) decision 5 states.
- **The write order is `configure`'s own lines.** In `makeConfigure`'s returned `configure`: the closed guard, the normaliser,
  `before` read from the cell, the sameness, the write of `wanted`, then the steps. "The held inputs are written once, between
  the sameness and the steps" is decided by that function, and the cell is a closure-local `let` that nothing else writes and
  that only `held()` reads, so a configure nested in a step compares against the outer call's wanted inputs and is the last to
  write ([ADR-QD-192](./192-feeds-and-the-dock-model-take-inputs-only-through-configure.md)'s order, unchanged). A configure
  after close calls nothing past the guard, not even the normaliser, so a refused input is not thrown after close.
- **`held()` is the one reader.** A feed reads its inputs through it everywhere outside `configure`: the timeline's `plan`, the
  diagnostics' `restart` (once, into a local, before it tests it), the gates' `readAsked` and `cadence`. A step that must see a
  nested configure reads `held()` when it runs; the steps keep `(wanted, before)`.
- **No finalizer was added, moved or reordered.** The run's finalizer and the gates feed's release finalizer, registered before
  the run, are untouched, and so is their registration order. `DockModel.ts`, `StatedRun.ts`, `SupersedingRun.ts` and `Gates.ts`
  are byte-identical to the base.
- **What the types refuse, exactly.** A fresh rule literal that names `hold`, `held` or `closed` is a compile error at the call,
  an excess property of a literal written there; a rule value built elsewhere and passed in is checked structurally and is not
  claimed to be refused. `Configured` holds `configure` and `held` and nothing else, and `ConfigureRule`, `Configured` and
  `ConfigureOwner` each have a golden `toBe` pin.
- **Inference.** `Held` is inferred from `initial` and `complete` for all three feeds. The diagnostics feed's `complete` is
  annotated `Required<DiagnosticsOptions> | undefined` so that `initial: undefined` widens to it.

### The unchanged pair is written once, by a writer over the parts

`makePairWriter(store, first, second, build)` in `ExternalStore.ts` returns `(a, b) => void`. "An unchanged pair publishes
nothing and builds nothing" is decided by that returned function: it reads the held snapshot, compares each part with `===`, the
identity `set` uses, and calls `build` and `set` only when a part moved. A fresh part equal by value to the held one is a change,
as it is for `set`.

- **Exactly two parts, by type.** `second` is typed `never` unless `first` and `second` between them name every key of the
  snapshot, so a snapshot type with a third field, and one key named twice, are each a compile error at the call (TS2345, on the
  second key), and a field added to `DiagnosticsSnapshot` or `GatesSnapshot` cannot go uncompared. That is
  [ADR-QD-192](./192-feeds-and-the-dock-model-take-inputs-only-through-configure.md) decision 2's "a field added fails the
  compile", applied to the snapshot side. It is a claim about calls of the writer, not about snapshots built elsewhere.
- **The two call sites** are `show` in `DiagnosticsFeed.ts`, `makePairWriter(view, "status", "reading", (status, reading) =>
  ({ status, reading }))`, and `publish` in `GatesFeed.ts`, `makePairWriter(store, "registry", "asked", snapshotOf)`. No other
  hand comparison of two snapshot parts remains in `src/model`.
- **The writer is exported from `ExternalStore.ts` only**, never from a barrel, as `sameFields` and `callAll` are, and the
  module's header lists it among the mechanics the file owns.
- **The cost on the poll cadence, measured.** On a scratch clone of the base (node v26.13.0, 2·10^5 warm-up calls and then
  2·10^6 timed calls per form, three runs): comparing the two parts of a held snapshot costs **1.0 to 4.0 ns** per call and
  allocates nothing; `sameFields` over a freshly built two-field snapshot costs **160.6 to 165.6 ns** per call and allocates the
  literal, two `Object.entries` arrays with their tuples and a `Map`. `show` runs on each accepted diagnostics sample (default
  `DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS`, 2 000 ms), on each start and on each stop; `publish` on each gates tick whose answer
  moved, each registry notification and each moving configure. Both forms are negligible at those cadences, under 10^-7 of an
  interval, and the writer keeps the cost the hand comparison had. The decision rests on "build only on change" and on the
  closed key typing, not on speed.

### The kept failure is written once, by a memo per source

`makeFailureMemo(isFailed, failedOf)` in `GatesFeed.ts` returns `(previous, read) => value`, where `read` is a thunk of the source's `Result`, and "the previous failure is kept
while its key repeats" is decided by that returned function. The feed builds two instances in `makeGatesFeed`'s body,
`registryFailures` and `askedFailures`, so each source has its own key.

- **The key decides and the reason never does.** The reason is the throw's text with its stack, and two throws of one failure
  from two call paths differ there and agree on the key. Keeping the previous reference lets the store notify nothing.
- **Each `Failed` the memo builds is associated with the key that decided it**, in a `WeakMap` local to the memo, and a read
  compares a new failure with the key of the previous `Failed` it was handed and with no other. A read the host code makes in
  turn (a thunk that configures the feed, a registry whose `instances()` does) therefore cannot move the key the read around it
  compares with: the key belongs to the object, and the memo holds no variable for a nested read to set, so the re-entrancy
  cases need no ordering rule. A memo with one closure key and no association keeps a nested read's `Failed` in the store while
  its key is the outer read's, so a later failure under the outer key returns the stored one, and RE8 turns red on that form.
  The association is consulted only when the previous read is a `Failed` (`isFailed(previous)`), so after a success a new
  `Failed` is built. What stops a memo from remembering across reads is that check, and a variant that keeps a closure-held
  `Failed` and returns it when the key repeats turns the "failure, then success, then the same failure" row red for both
  sources. A nested read that fails under the key of the held failure finds that failure's key and returns it, and the outer
  read does the same, so nothing is published; RE4 and RE5 pin that. The read is still handed to the memo as a thunk, and
  nothing depends on the order the memo runs it in.
- **The key stays private.** It lives in the memo's association; `RegistryRead.Failed` and `AskedRead.Failed` in `Gates.ts` carry
  `reason` alone, as [ADR-QD-169](./169-the-questions-panels-two-host-inputs-are-one-feed.md) decision 3 states. An unreadable
  key (an error whose `name` getter throws) is one key, `UNREADABLE_KEY`, so two such throws keep the first `Failed`.
- **A read's outcome is an `effect/Result`.** `registryOutcome` and `askedOutcome` return `Result.succeed(read)` or
  `Result.fail(stated(thrown))`, and the memo narrows with `Result.isSuccess`, so success-or-failure is the module's union and
  not a local one. The memo's type argument is explicit (`makeFailureMemo<RegistryRead>`): `RegistryRead.$is("Failed")` is typed
  over `unknown`, and without the argument `R` infers as `unknown` (TS2322 at both reads).
- The memo holds no mutable variable, and the one `let` the gates feed gains, a token, is inside `makeGatesFeed`, so
  `MODULE_STATE_BUDGET` is unchanged. The steps still watch, then read the thunk and fork the cadence, then publish, so the
  cadence fork stays before `publish` ([ADR-QD-200](./200-one-scoped-run-that-states-its-stop.md) decision 4).
- **A read the host code overtakes publishes nothing.** A read of the registry or the thunk is host code, and host code can
  call `configure`, whose steps publish the snapshot of the inputs it now holds. The token in `makeGatesFeed` is a fresh object made
  at the start of each configure's steps; the steps, `onRegistry` and `tick` each read it before their reads and publish only
  when it is the same object afterwards, compared by identity, so a nested configure's snapshot is not overwritten by the stale answer of the read around it. The
  base published that answer, so the snapshot could name a registry the feed had stopped watching, or a thunk it did not hold,
  until that source next changed. When the nested configure ran inside the outer thunk's read, the outer steps' `cadence()` call
  that follows supersedes the run the nested one started and forks one run over the inputs the feed holds, so the held thunk
  is read once for each interval (RE7).
  RE6 and RE7 pin it for a configure, RE9 for a registry notification and RE10 for a tick.

### The `effect` modules checked

The installed `effect` was read for a module that does each job before any code was written.

- **`MutableRef` for the cell.** Rejected. It fits as a box with `get` and `set`, but it adds nothing a closure-local `let` lacks:
  the cell must not be shared, only its reader escapes, and every other cell in this package is a closure-local `let`
  (`makeExternalStore`'s `current`, `makeDerivedStore`'s `held`). A `MutableRef` would put a writer in a value the feed could
  reach.
- **`Ref` and `SubscriptionRef`.** Rejected: both are effectful, and `configure` is synchronous, called from React and from
  listeners.
- **`Equivalence`'s struct combinator and `Optic`, for the pair.** Rejected: both compare or replace over a snapshot that
  already exists, so each builds the snapshot before comparing, and neither states "build only on change".
- **`effect/Result` for a read's outcome.** Used, as above.

### The net, the base pins and the rows

- **The net.** Every file under `packages/devtools/test/` at the base except `ConfigurePrologue.test.ts` and
  `ExternalStore.tst.ts` is byte-identical from the base to the close, none deleted or renamed: the feeds' own tests,
  `ConfigureRule.test.ts` and `ConfigureInputs.tst.ts` (neither imports the prologue), and every react test that drives a feed
  through a hook. The write-after variant turns 43 `DevtoolsDock.test.tsx` rows red, which is why the net is not narrowed to the
  feeds' own files.
- **Two base pins, green on the unchanged code and held unedited across the move.**
  `ConfigureHeld.characterisation.test.ts` (CH1 to CH6) pins what each feed holds after a configure nested in a step and after the
  scope closed; `GatesFeed.failures.test.ts` (GF1 to GF8) pins each gates source's kept failure, a table of two sources by four
  cases (the same failure twice, a different one, a failure then a success then the same failure, and an unreadable key).
- **Each pin was seen failing on a variant, before and after the move.** The variant that writes the cell after the steps turned
  197 of 2092 devtools tests red on the base, none of them a diagnostics-feed model test, because the diagnostics steps take
  `wanted` and read the cell only in `restart` and in the next configure; CH1 is the row that catches it there, with CH2 and CH3.
  The variant that moves the closed guard after the normaliser turns CH4 red, and the one that deletes the guard turns CH4, CH5
  and CH6 red. The four memo variants (compare the reason, keep whatever the key, remember across reads, let the key's read
  throw) each turned their pair of rows red on the base, and again written against the memo. The same prologue variants were
  re-applied to the new prologue body and turned the same rows red, and a variant that gives the rule `hold` back turned the
  prologue's type pins red.
- **The prologue's contract keeps its ids.** `ConfigurePrologue.test.ts`'s CP1 to CP9 assert what a caller observes (`held()`
  before and after, what the steps received and saw through `held()`, what was thrown, and whether the feed's own code was
  reached), counted and never ordered. CP1, CP2, CP3, CP5, CP6 and CP7 are retargeted with their titles; CP4 and CP8 are
  renamed, CP8 to the reader's own property; CP9 is new. The old CP8's property, the order of the calls, is held by CP1 to CP4
  and CP9 together (closed before the normaliser, the normaliser before the comparison, the comparison before the write, the
  write before the steps, and the write only for an input the gate calls different: CP9 gives the gate a sameness that calls
  an unequal input the same, which `held()` reads as it was only while the write follows the gate). Keeping the ids keeps every citation of a CP row true. The pair writer's rows are PW1 to PW7 in
  `ExternalStore.pairWriter.test.ts`, and `ExternalStore.tst.ts` gains three type tests (the accepted two-field call, the
  refused third field and the refused repeated key), each refusal a `@ts-expect-error` beside its accepted twin, so no
  callable-pin budget row moves.

## What enforces it

These run in `pnpm check`:

- **The order of a configure, and what it holds** is decided by `makeConfigure`'s returned `configure`, and held by CP1 to CP9
  in `packages/devtools/test/model/ConfigurePrologue.test.ts` by behaviour, by `CH1` to `CH6` through each feed, and by
  `StatedRun.characterisation.test.ts`'s SC12 for a closed timeline.
- **The prologue's shape** is pinned by `packages/devtools/test/model/ConfigurePrologue.tst.ts`: the three goldens and the
  refusal of a fresh rule literal naming `hold`, `held` or `closed`, each beside its accepted twin.
- **An unchanged pair publishes nothing and builds nothing** is decided by `makePairWriter`'s returned function and held by PW1
  to PW7 and by `ExternalStore.tst.ts`'s two refusals.
- **The previous failure is kept while its key repeats** is decided by `makeFailureMemo`'s returned function and held by GF1 to
  GF8, and by RE1 to RE10 in `packages/devtools/test/model/GatesFeed.reentry.test.ts`: a read the host code makes from inside the
  registry's read or the thunk's states the failure of the source held last (RE1, RE2), a failed part carries its reason and
  no key (RE3), a nested read that fails under the held failure's key notifies nothing and keeps the held `Failed` (RE4,
  RE5), a read that configures the feed with a source that reads fine leaves the snapshot on the source the feed holds, in a
  configure, a registry notification and a tick (RE6, RE7, RE9, RE10), and the failure a nested read stored is not kept for a
  later failure under the key of the read around it (RE8).
- **No file moved and no import cycle formed**: `pnpm circular` reads 244 files and no cycle at each of the five phase commits, and at the close, and
  the public surface is identical, by `node scripts/check-api-surface.mjs` (943 names) and by the built surface compared with the
  base's snapshot, so `spec/overview.md` and `AGENTS.md` are unedited.
- **The earlier checks the move changes** are named by script and kept honest by the phase's ledger of them: the pinned
  prologue-shape row of `87-check.mjs` looks for `.held(` and `.hold(` calls in the prologue and turns red at the prologue
  commit, and the `gatesfeed-body-held` row of `92-check.mjs` turns red at the same commit over the gates feed's rule literal,
  and its reasons grow at the publish commit (a new import of `ExternalStore.ts`) and at the memo commit (a new import of
  `effect/Result`). Each is a computed row keyed on the subject of the commit that moves it. Every other run of the earlier
  checks reads as it did, measured against the base.
- **Mutation and coverage** are held over the five touched files by the phase's own scorer, with the same invocation at the base
  and at the close.

No standing rule scans the feeds for a held copy of their inputs or a second hand comparison. A feed that added its own `let
held`, or compared a snapshot's parts by hand, would duplicate a rule, and the net and the base pins catch the duplication the
moment it changes behaviour; it crosses no trust boundary. The record of the audit rows is a standing budget because only the
codec may mark a row ([ADR-QD-207](./207-the-audit-files-that-dodge-a-cycle-fold-into-their-owners.md)), and the join's
"stated once" rule is held by a check of its own change ([ADR-QD-205](./205-the-gates-join-reads-the-feeds-closed-unions.md)):
this is the second kind. A `[configure-held]` budget in `scripts/check-house-style.mjs`, with a table in `AGENTS.md`, was
considered and rejected for that reason, so a later change that wants it argues against a recorded one.

INV-QD-419 was re-read and left unchanged, because it states the stated run's stop, which `start` in `StatedRun.ts` decides and
this decision does not touch.

## Consequences

- **A reader of the held inputs finds one cell, in one module.** A feed cannot hold an input its prologue did not compare, and
  no feed restates the closed guard or a setter.
- **A field added to a two-part snapshot is a compile error at the writer's call**, until the writer's keys name it.
- **The failure key has one home per source**, and a third source would be one more instance of the memo.
- **No behaviour moved**, with two exceptions (2026-11-28). A read nested in the read of a held failure that fails under the same
  key publishes no transient `Failed`: the base cleared the key before the host code ran, so that nested read built a
  new `Failed` and notified, and the outer read put the held one back and notified again; the final snapshot was the same. And a
  read the host code overtakes with a configure of its own publishes nothing: the base published its stale result over the
  nested configure's snapshot, so the snapshot could name a registry or a thunk the feed did not hold, and the key the memo
  kept belonged to the `Failed` it decided, not to whichever read ran last. Every
  existing devtools test except the prologue's contract file and the three type tests added to `ExternalStore.tst.ts` passes
  unedited, and the public
  surface is identical (943 names). A patch changeset says so for the packed tarball, whose `ConfigurePrologue.d.ts`,
  `ExternalStore.d.ts` and the three feeds' declarations change.
- **Six statements are new** (BEH-QD-811 to BEH-QD-814 state the prologue's cell, a nested configure, the pair writer and the
  memo; INV-QD-435 and INV-QD-436 state the one cell and the two single homes), and their enforcement is the closure, the tests
  above and the phase's own checks, stated as such.

## Alternatives considered

- **Keep `closed` in the rule.** Rejected: it is not a fact the feeds vary, and every feed would keep restating `closed:
  runs.closed`.
- **Make `makeConfigure` an Effect that adds its own finalizer to set a closed flag.** Rejected: that is a second statement of
  the scope's closure beside the run's, and it adds a finalizer whose order against the run's, and against the gates feed's
  release finalizer, would have to be argued anew. No finalizer is added, moved or reordered.
- **Build `configure` inside the stated run.** Rejected: the gates feed has a superseding run and no stated run
  ([ADR-QD-200](./200-one-scoped-run-that-states-its-stop.md) decision 4).
- **Pass the reader to the steps as a third argument as well.** Rejected: one reader, reached one way.
- **Reuse `sameFields` for the pair** (`if (!sameFields(store.getSnapshot(), next)) store.set(next)`). Rejected: it needs the
  snapshot built first on every call and allocates five objects per call, where the rule is "compare the parts, build only on
  change".
- **A parts tuple or record as the writer's argument, or reader functions in place of keys.** Rejected: a tuple or a record is
  an allocation per call on the no-op path, and a typed key says the same with less and cannot read a value that is not a field.
- **A `makePairStore` store kind.** Rejected: the feeds' stores are plain `makeExternalStore`s read by `useSyncExternalStore`, and
  a second store kind for one write rule is a second set of mechanics.
- **A generic n-part writer.** Rejected: both snapshots have exactly two parts, and a third would be a design change to its
  snapshot that the key typing makes a compile error until someone decides it.
- **The failure key stored by the caller, as a pure helper over `previousKey`.** Rejected: it keeps two `let` key variables and
  states "take the key before the host code runs" twice.
- **One closure key and a guard on the publish alone.** Rejected: the guard keeps the nested read's `Failed` in the store while
  the closure key is the outer read's, so RE8 turns red; the key has to belong to the `Failed` it decided.
- **A `try` and `catch` inside the memo over a thunk.** Rejected: the registry's watch failure is a `Stated` computed when
  `subscribe` threw, not a throw of this read, and throwing it again would render its reason per read.
- **A local tagged union for a read's outcome, or a `key` field on the public `Failed` members.** Rejected: `effect/Result` is
  that union, and the key is a comparison detail that no reader needs.
- **Delete CP1 to CP8 for a new series.** Rejected: every citation of a CP row would be stale between the move and the records,
  and the earlier records check would fail for those commits for no gain.
- **One commit for all four code changes, or the prologue move before the pair writer, or a transitional prologue with both
  signatures.** Rejected: each change needs its own proof and madge verdict, the move before the writer would edit `show` and
  its rule in one diff and the gates feed twice more, and a second signature is a second prologue.
- **A standing `[configure-held]` budget.** Rejected, as above.
- **Amendments only, with this number left unused.** Rejected: [ADR-QD-200](./200-one-scoped-run-that-states-its-stop.md)
  decision 4 recorded the five-callback interface this decision replaces, so a reader needs one decision to find by its own
  number, and each superseded sentence carries a dated note that points here.

---

_Related: [ADR-QD-099](./099-entry-points-are-a-closed-list.md) · [ADR-QD-169](./169-the-questions-panels-two-host-inputs-are-one-feed.md) · [ADR-QD-191](./191-a-timeline-store-owns-its-capacity.md) · [ADR-QD-192](./192-feeds-and-the-dock-model-take-inputs-only-through-configure.md) · [ADR-QD-194](./194-a-run-of-calls-applies-every-call-whatever-one-throws.md) · [ADR-QD-196](./196-the-diagnostics-feed-folds-its-reading-as-a-value.md) · [ADR-QD-200](./200-one-scoped-run-that-states-its-stop.md) · BEH-QD-811 to BEH-QD-814 · INV-QD-435 and INV-QD-436_
