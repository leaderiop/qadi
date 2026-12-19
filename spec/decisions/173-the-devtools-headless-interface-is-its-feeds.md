# ADR-QD-173 — The devtools headless interface is its feeds

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-173                                   |
> | Revision       | 1.7                                            |
> | Effective Date | 2026-11-19                                     |
> | Status         | Accepted — amends ADR-QD-047, ADR-QD-099, ADR-QD-169; applies ADR-QD-137; amended 2026-11-20 (ADR-QD-177: every listener is called); amended 2026-11-21 (the port cards stay package-private); amended 2026-11-24 (the feeds take their inputs only through configure, ADR-QD-192); amended 2026-11-30 (ADR-QD-212: each placeholder is built by one idle store and is the built feed's own value by reference); amended 2026-12-05 (ADR-QD-241: the headless interface is the feeds and the model); amended 2026-12-05 (ADR-QD-242: the headless interface is the model, and the island is one shell over it) |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.7 (2026-12-05): Note: amended by ADR-QD-242 (CCR-QD-544)<br>1.6 (2026-12-05): Amendment note: the headless interface is the feeds and the model, `makeDockModel` public with its options (ADR-QD-241, CCR-QD-536)<br>1.5 (2026-11-30): note: each placeholder is built by one idle store and is the built feed's own value by reference (ADR-QD-212, CCR-QD-491)<br>1.4 (2026-11-25): amendment: the diagnostics engine takes a sink, and its options are declared in Diagnostics.ts (ARCH-130, ADR-QD-196, CCR-QD-475)<br>1.3 (2026-11-24): amended by ADR-QD-192 (CCR-QD-471)<br>1.2 (2026-11-21): amendment: the port cards stay package-private, and a headless consumer reads the diagnostics feed's reading (ARCH-115, CCR-QD-459)<br>1.1 (2026-11-20): amendment — every listener is called (ARCH-111, ADR-QD-177, CCR-QD-455)<br>1.0 (2026-11-19): Initial release (ARCH-107, CCR-QD-451) |

---

## Context

`@qadi/devtools`' root exported two raw pairs: `makeTimelineStore` with `runSource`, and `makeDiagnosticsStore` with
`runDiagnostics`. A headless shell had to build the store, fork the runner, supersede it on a change and watch it for a stop
itself. The modules that already do exactly that, `model/TimelineFeed.ts`, `model/DiagnosticsFeed.ts` and
`model/GatesFeed.ts`, were package-private, because ADR-QD-047's amendment 1.6 (2026-10-08) fixed the root's list before the
feeds existed (amendments 1.13 and 1.15, 2026-11-12, and ADR-QD-169's decision 1 then called them package-private).

That left three faults:

- **A false claim.** The README said `runDiagnostics` and `makeDiagnosticsStore` were "the same loop without React". They
  lacked the stop detection whose absence was the defect amendment 1.13 fixed, so a headless poll that died stayed `Live`
  forever, and the React dock said so while the root's runner could not.
- **Two ways to read one poll, one of them unwatched.** The dock read the diagnostics through a scoped feed with a closed
  status. A shell reading them through the root's runner read them with none.
- **Two option shapes and a translator for one poll.** `DiagnosticsOptions<ROut, E>` (`layer`, `collector`, `schedule`) was
  the engine's; `DiagnosticsDockOptions` (`layer: Layer<never, unknown>`, `collector`, `intervalMillis`) was the feed's;
  `runOptions` turned the second into the first.

## The checkpoint

The owner decided (HDLS-01, 2026-11-19) to **pursue** the change, with **all three feeds public** and **one option shape**
(D-01, D-02, D-03). There is no rejection record.

## Decision

1. **The three feeds are the root's headless interface (D-02).** `makeTimelineFeed`, `makeDiagnosticsFeed` and
   `makeGatesFeed` are exported from `@qadi/devtools`, with the tagged enums and the handle and input types a caller names:
   `TimelineStatusReadout`, `DiagnosticsStatus`, `DiagnosticsSnapshot`, `DiagnosticsReadout`, `RegistryRead`, `AskedRead`,
   `GatesSnapshot` and the rest. Each is built in the caller's scope, so closing the scope ends the read (applies
   [ADR-QD-137](./137-a-devtools-session-owns-its-runs-through-a-scope.md)). The dock model builds the same three, so a
   headless shell reaches everything the dock shows.
2. **The runners leave the root (D-04).** `makeTimelineStore`, `runSource`, `makeDiagnosticsStore`, `runDiagnostics`,
   `noDiagnostics` and the `DiagnosticsStore` type are not exported from either entry. Their modules stay, package-private, as
   the feeds' engines. A type the feeds' handles still name stays exported (`TimelineFeed.timeline` is a `TimelineStore`).
3. **One option shape, `DiagnosticsOptions` (D-03, D-15).** It is `{ layer?: Layer<never, unknown>; collector?;
   intervalMillis? }`, declared once beside the engine that reads it in `DiagnosticsStore.ts`, so no feed to store import
   cycle forms. The feed, `useDiagnostics`, the dock's `diagnostics` prop and the model input take it unchanged, and
   `runOptions` is deleted. `schedule` goes, because the feed restarts its poll when the interval changes and that needs a
   value it can compare. `DiagnosticsDockOptions` and the generic `DiagnosticsOptions<ROut, E>` are gone. `@qadi/devtools/react`
   re-exports the new name.
4. **The input type names stay (D-14).** `TimelineFeedInputs` and `GatesFeedInputs` keep their names beside
   `DiagnosticsOptions`.
5. **The idle placeholders stay private.** `idleTimeline` and the like exist so the React shell can render before a feed is
   built; a headless shell builds the feed in its scope and has no pass-before-build.

> **Note (2026-11-30, ADR-QD-212, CCR-QD-491).** The placeholders stay private. Each is built by one idle store,
> `idleStore` in `model/ExternalStore.ts`, and each holds the built feed's own value by reference: `diagnosticsOff` and
> `diagnosticsStarting`, the timeline's `READING` and its one empty timeline at the default bound, and the hydration view's
> `Unwired` constant, so the hand-over from a placeholder to the built feed is no change ([ADR-QD-212](./212-five-small-facts-each-stated-once-where-it-is-read.md)).

6. **No entry point is added.** The feeds go in the existing root `.`; the `exports` map and the overview's "Entry points"
   table are unchanged, and the only non-root entry is still `@qadi/devtools/react` ([ADR-QD-099](./099-entry-points-are-a-closed-list.md)).
7. **A stop's `reason` must not cross a trust boundary (D-17).** The public `Stopped.reason` and `Failed.reason` are a
   `Cause.pretty` trace: it names source frames and layer internals. A shell that forwards it to a browser, a log sink another
   tenant reads or a client response is disclosing them; the README and BEH-QD-637 say so.
8. **D-16: the feed's equivalent survivor guard is removed.** `if (before !== undefined) off();` in `configure(undefined)`
   was an equivalent mutant's host: its mutation survived because test F26 already pins the behaviour the guard protects
   (`configure(undefined)` on an off feed changes and notifies nothing). It was measured against the base before it was
   removed, and the file's mutation score rose.

## Alternatives considered

- **Keep the pairs beside the feeds.** Two ways to read one poll, one of them unwatched, and the README's claim stays
  false or the pair grows a stop detector of its own and becomes the feed.
- **Export only the timeline and diagnostics feeds.** The gates feed is how the questions panel's input is read; leaving it
  out means a headless shell can show everything but the questions. D-02 rejected it.
- **Keep `schedule`.** The feed compares the option to decide whether to restart; a `Schedule` has no equality.
- **Rename the input types** (`TimelineFeedInputs`, `GatesFeedInputs`). A rename with no reader to benefit (D-14).
- **Alias `DiagnosticsDockOptions` to `DiagnosticsOptions`.** A deprecated alias is the compatibility this project does not
  keep in a 0.x minor, and it leaves two names for one shape.

## Consequences

- **Breaking** for `@qadi/devtools` (0.x minor, one changeset). The six retired names stop being importable;
  `DiagnosticsDockOptions` is `DiagnosticsOptions` on both entries; `DiagnosticsOptions` takes `intervalMillis` for `schedule`
  and is not generic. Each is a compile error, not a silent change. `@qadi/react` changes nothing.
- The README's headless section builds the feeds and handles every status with `Match.tagsExhaustive`.
- Gate 13 (`check-api-surface.mjs`) fails until `spec/overview.md` names every added export and drops every removed one.
- Gate 14 (`check-package-install.mjs`) builds a `makeTimelineFeed` from the packed root and asserts its `Reading` status,
  compiled with `skipLibCheck: false`, so the shipped feed declarations are type-checked (D-09, D-18).
- The mutation floor held: `DiagnosticsFeed.ts` rose from 0.9540 to 0.9863, with D-16's removed guard and `runOptions`'
  spreads gone, and the other four model files stayed at 1 (D-10; the static-ignored mutants are Killed in an
  `ignoreStatic: false` run, ADR-QD-167 Rev 1.1).
- D-12's exception: `QuestionsPanel.feed.characterisation.test.tsx` took a type-name edit of exactly lines 26 and 66
  (`DiagnosticsDockOptions` to `DiagnosticsOptions`), its goldens and assertions unchanged, by owner decision.
- ADR-QD-047's amendment 1.6 and its 1.13 and 1.15 "package-private" feeds, ADR-QD-099's named list and ADR-QD-169's
  decision 1 are each amended in a dated paragraph; none is rewritten.

## Amendment (2026-11-20, ADR-QD-177, CCR-QD-455): every listener is called

This decision named no rule for a listener on a feed's `subscribe`. The rule lived in BEH-QD-638 and the feeds' docs,
which asked a host's listener never to throw. [ADR-QD-177](./177-one-throwing-listener-cannot-silence-the-rest.md)
replaces it: every listener is called, and what they threw is rethrown out of whatever published, one value as itself
and several as one `AggregateError`
([BEH-QD-656](../behaviors/28-devtools-screens.md#beh-qd-656-a-throwing-listener-does-not-silence-the-others)). The
feeds, their names and their types are unchanged.

## Amendment (2026-11-21, ARCH-115, CCR-QD-459): the port cards stay package-private

The port cards the dock's Services tab shows are not part of this interface. `portCards`, the view types it returns and
`isUnsampled` stay package-private in `PortCards.ts`: a card is the dock's join of its inputs for one panel at one
moment ([ADR-QD-168](./168-a-port-card-is-a-model-row.md)), so its shape is the dock's to change. A headless consumer
reads what the cards are made from, the diagnostics feed's reading: `makeDiagnosticsFeed`'s
`DiagnosticsSnapshot.reading` carries the wiring read (`wiring`), the port activity (`activity`) and the call log
(`portCalls`), and `WiringRead`, `PortActivity` and `PortCallLog` are root exports. The cards are not rebuilt from it
for the consumer, which joins those inputs as it needs. No export is added or removed.

## Amendment (2026-11-25, ARCH-130, CCR-QD-475): the diagnostics engine takes a sink, and its options are declared in Diagnostics.ts

Decision 2 named `makeDiagnosticsStore` and the `DiagnosticsStore` type among the runners whose modules stay as the feeds'
engines. `makeDiagnosticsStore` and the `DiagnosticsStore` type are removed. The diagnostics engine is `runDiagnostics`, which
takes a package-private `DiagnosticsSink` (`{ accept }`, as `runSource` takes one), and the diagnostics feed folds each sample
into the one snapshot it publishes
([ADR-QD-196](./196-the-diagnostics-feed-folds-its-reading-as-a-value.md)). Decision 3's `DiagnosticsOptions` is declared in `Diagnostics.ts`, the module's name after the
store left it, beside the engine that reads it; the text above names the file it had then. The runners stay out of both
barrels, and so do the sink and `foldReading`. Everything else in the decision stands.

## Related

[ADR-QD-047](./047-a-headless-devtools-model.md), [ADR-QD-099](./099-entry-points-are-a-closed-list.md),
[ADR-QD-137](./137-a-devtools-session-owns-its-runs-through-a-scope.md),
[ADR-QD-169](./169-the-questions-panels-two-host-inputs-are-one-feed.md), BEH-QD-636..640, INV-QD-365, INV-QD-366,
[ADR-QD-177](./177-one-throwing-listener-cannot-silence-the-rest.md), BEH-QD-656, INV-QD-373.

[ADR-QD-196](./196-the-diagnostics-feed-folds-its-reading-as-a-value.md) — the diagnostics engine's sink and the renamed module.

> **Amended 2026-11-24 (CCR-QD-471): the three feeds take their inputs only through `configure`.**
> Decision 1 named the feeds' constructors with their inputs. `makeTimelineFeed`, `makeDiagnosticsFeed` and
> `makeGatesFeed` take no argument and build bare in the caller's scope, and an input reaches a feed only through its
> `configure`, which applies one per-field rule to a complete record of its inputs: a `configure` in which no input moved
> publishes nothing, restarts nothing and reads no host code, the gates feed's retry of a failed watch excepted
> ([ADR-QD-192](./192-feeds-and-the-dock-model-take-inputs-only-through-configure.md)). Decision 3's `DiagnosticsOptions`
> accepts `undefined` for each of its fields, and decision 8's `configure(undefined)` on a feed that is already off still
> publishes nothing. A shell that subscribes before its first `configure` hears that configure's publishes, so it
> configures first. Context and Alternatives considered keep their history.

> **Note (2026-12-05, ADR-QD-241, CCR-QD-536).** The headless interface is the feeds and the dock model. `makeDockModel(options?)` is public, with `DockModelOptions = { nextFrame?: Effect.Effect<void> }`, and a host builds it in a `Scope`, drives it with `configure` and reads its stores with no rendering. `makeTimelineFeed` takes the same option, absent meaning one `acceptMany` per stream chunk. Every type a `DockModel` member names is public. The text above is history and stays as written. See [ADR-QD-241](./241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md).

> **Note (2026-12-05, ADR-QD-242, CCR-QD-544).** The headless interface is the model (`makeDockModel`) and its feeds, and the island, `mountDevtools` in `@qadi/devtools-ui`, is one shell over it: it reads the model's public names only, so every name a shell reads from the model is in the devtools root's named list. The text above is history and stays as written. See [ADR-QD-242](./242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md).
