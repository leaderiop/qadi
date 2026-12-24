# ADR-QD-052 — Hydration is counted, and the counter is declared where both ends can see it

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-052                                   |
> | Revision       | 1.7                                            |
> | Effective Date | 2026-10-08                                     |
> | Status         | Accepted; amended 2026-11-10 (one hydration event, projected once); amended 2026-11-10 (generalised by ADR-QD-123); amended 2026-11-22 (each end's onDropped default read from its signal's row, ADR-QD-184); amended 2026-11-27 (ADR-QD-206: the outcome vocabulary is three closed unions, each with its own emitter); amended 2026-12-05 (ADR-QD-240: a second writer of the default registry) |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.7 (2026-12-05): Amendment note: Effect UI registers its gates and writes its hydration counters to the default registry, with two payload drop rows (ADR-QD-240, CCR-QD-536)<br>1.6 (2026-11-27): a dated note: the outcome vocabulary is the sum of three closed unions, projected by emitDehydrate, emitHydrate and emitRecheck, and the engine joins the react Stryker run (ADR-QD-206, CCR-QD-485)<br>1.5 (2026-11-22): Amendment: each end's onDropped default is read from its signal's row (ADR-QD-184, CCR-QD-463)<br>1.4 (2026-11-10): generalised by ADR-QD-123 — the rule written here for the hydration metrics is the rule for every `qadi_*` metric (ARCH-61, CCR-QD-401)<br>1.3 (2026-11-10): amended — every hydration outcome is one HydrationEvent projected once by HydrationEvent.ts; a refusal is counted at least once; UnencodablePolicy; the Context.empty() confinement file is HydrationEvent.ts (HydrationCounts.ts deleted) (ARCH-60, INV-QD-045, INV-QD-251, CCR-QD-398)<br>1.2 (2026-10-08): amended: at effect 4.0.0 a metric looks its registry up on every update; writer and reader agree because both name the default registry, not because a metric remembers one (ARCH-45 I8, CCR-QD-269)<br>1.1 (2026-10-04): The drop-reason set changes — `UnregisteredAtoms` removed, `UnsupportedPayloadVersion` and `MalformedPayload` added; the five metrics, their ids and descriptions are unchanged (ADR-QD-078, CCR-QD-156)<br>1.0 (2026-08-24): Initial release (CCR-QD-072) |

---

## Context

The devtools React panel showed one hydration number and admitted, on screen,
that the other two were unobtainable: *"Dehydrated and re-checked counts are not
obtainable: hydration returns its entries and does not retain them, and nothing
counts re-evaluations."* The one it did show was accumulated by the **host**,
which had to count its own `onHydrationMismatch` calls, because `@qadi/react`
had no counter of its own.

Exploring that turned up something the gap note had not recorded, and it is the
larger half of this decision.

**Hydration had four exits by which an entry could be discarded, and only one of
them was announced.** `dehydrateDecisions` reported the entries it dropped for
belonging to another subject — added in CCR-QD-057, whose behaviour text called
it "the last quiet failure left in hydration". It was not. `hydrateDecisions`
could:

- return `[]` because the payload named a different subject,
- return `[]` because the atom set was not built by `makeQadiAtoms`,
- skip an entry whose policy did not decode, with a bare `continue`,

and in all three cases say nothing whatever. The page then re-decided everything
from scratch, which is the *correct* behaviour and is also exactly what a page
with nothing to hydrate does. There is no symptom.

The claim in CCR-QD-057 was made after closing the exit somebody had gone
looking for. Nothing had enumerated them, which is why this decision states the
property as a conservation law ([INV-QD-045](../invariants.md)) rather than as a
list of the cases known today.

## Decision

> **Generalised by [ADR-QD-123](./123-a-metric-is-declared-once.md).** The rule drawn below from the
> registry key — a contract whose key includes a prose string has to be declared once and imported —
> is not specific to hydration. It is the rule for every `qadi_*` metric, with a table that lists
> them all and a gate that checks it.

**Every entry hydration gains or loses is counted, and every exit is announced.**

Five metrics, and a reason carried on the reporter:

| Metric | Type | Meaning |
| ------ | ---- | ------- |
| `qadi_hydration_dehydrated_total` | counter | entries a server put into a payload |
| `qadi_hydration_seeded_total` | counter | entries a client took out of one |
| `qadi_hydration_dropped_total` | frequency | entries lost, by `HydrationDropReason` |
| `qadi_hydration_rechecks_total` | counter | seeded questions answered again by this client |
| `qadi_hydration_mismatches_total` | counter | those whose verdict disagreed |

**The declarations live in `@qadi/core`, and that is not a filing decision.**
`@qadi/react` writes them and `@qadi/devtools` reads them, and the two packages
do not depend on each other — `QuestionsPanel.tsx` already records that
`@qadi/devtools` "does not depend on `@qadi/react` and should not start for one
type". The metric registry is the only thing they share.

> **Amended in CCR-QD-646 ([ADR-QD-256](./256-a-payload-is-counted-once-however-often-a-first-render-runs.md)).**
> The client's seeded and dropped counts move once per payload, not once per call: React may run a first
> render's hydration several times.

The obvious alternative is for the reader to re-declare the metrics by id, the
way an OTLP consumer needs no import from its producer. **It compiles and reads
zero forever.** `Metric`'s registry key is `type:id:description` (`makeKey` in
`effect/Metric`), so a description differing by a word gives the reader its own
registry entry, with no error raised anywhere. A contract whose key includes a
prose string cannot be restated; it has to be declared once and imported.

That has a consequence for a note already in this repository. `PortMetrics.ts`
records that its `description` strings "survive mutation testing… nothing reads
them back, so no test can distinguish a metric carrying one from a metric
carrying none". True there; **false for these five**, where a description is
half the key. `HydrationMetrics.test.ts` pins each id, type and description for
that reason.

**Two counters, not two keys on one frequency.** `Metric.frequency` increments
by exactly one per call, so a thousand-entry payload would be a thousand map
writes on a server's render path. `Metric.counter` takes the number. The drops
stay a frequency because *which* reason is the whole diagnosis, and because that
path only runs when something is already wrong.

> **Amended in CCR-QD-156 ([ADR-QD-078](./078-a-seed-is-its-own-type-and-the-payload-is-versioned.md)).**
> The reason set is now seven: `ForeignSubject`, `PayloadSubjectMismatch`,
> `MalformedEntry`, `UndecodablePolicy`, `EntryTooDeep`, `UnsupportedPayloadVersion`
> and `MalformedPayload`. `UnregisteredAtoms` is gone — the atom set owns the seed
> capability, so the situation cannot arise — and the two new ones are
> whole-payload refusals. The five metrics are untouched: the same ids, types and
> descriptions, so the registry key (`type:id:description`) is unchanged and a
> reader still sees the same metric objects. Only the frequency's pre-registered
> key set moved, and `preregisteredWords` follows `hydrationDropReasons`
> automatically.

**The drop reasons are a closed union, pre-registered at zero.** Closed for the
cardinality reason `PortMetrics.ts` gives for keying on a port name. Pre-
registered so a reader gets the key set off the metric rather than restating it,
and so an unraised reason reads as *did not happen* rather than as *this build
does not know about it* — a healthy system and a build that has lost a reason
must not look identical.

**The write side is `updateUnsafe`, off a fiber.** `dehydrateDecisions` and
`hydrateDecisions` are documented as pure and synchronous, and their callers are
a server rendering a page and a client's first render. Neither has an Effect
runtime, so `Metric.update` — which is an `Effect` — is unavailable to them.
Making both functions effectful would change a public API from sync to
effectful for a debug view. `HydrationCounts.ts` confines the
`Context.empty()` boundary to one named file, as `HydrationWarning.ts` confines
`console` and `process.env`.

**`hydrateDecisions` gains an `onDropped` carrying a reason**, the third
reporter in this package with the same shape: development-mode warning by
default, replaced outright by a supplied callback which then runs in production.
A reason rather than a count because the three causes have three different fixes
— a cache-key bug on the server, a wiring mistake in the call, version skew
between the ends — and a number cannot tell a developer which they have.

> **Amendment (2026-11-10, one hydration event, projected once — ARCH-60,
> CCR-QD-398).** The decision stands; how a count is made changes, because two
> exits broke INV-QD-045 while every call site counted for itself.
>
> - **Every hydration outcome is one closed `HydrationEvent`** (`Dehydrated`,
>   `LeftOut`, `PayloadRefused`, `EntriesDropped`, `Seeded`, `Rechecked`),
>   planned inside the engine (`dehydrateWith`, `hydrateWith`,
>   `makeSeededQuestion`) and projected once, by `emitHydration` in
>   `packages/react/src/HydrationEvent.ts`, to the five metrics and then to the
>   reporter. It counts before it announces, and it is the only writer of the
>   five metrics. The engine calls no counter.
> - **A refusal is counted at least once, whatever its reason.** A zero-entry
>   `PayloadSubjectMismatch` counted zero; the rule is now the `PayloadRefused`
>   arm of the projection, not a default each call site may forget.
> - **`UnencodablePolicy` joins the dehydrate side** (`DehydrationDropReason`,
>   `hydrationDropReasons`, `hydrationDropMeaning`), a new key on
>   `qadi_hydration_dropped_total`: `dehydrateDecisions` encoded with
>   `encodeSync` and threw on a policy the constructors build and the schema
>   refuses (a non-finite bound, a fractional depth). The entry is now a `LeftOut`
>   event, so dehydration is total and the entry is counted.
> - **The `Context.empty()` confinement moved with the writes.**
>   `HydrationCounts.ts` is deleted; the paragraph above that names it now holds
>   for `HydrationEvent.ts`, and the default-registry rule of the ARCH-45
>   amendment below is unchanged.
> - **A reporter observes; it cannot change an outcome** (INV-QD-251). Both
>   ends' `onDropped` take one `HydrationDrop` shape (12-03's checkpoint answer,
>   `option-a`: "One `HydrationDrop` type for both ends (Breaking dehydrate
>   `onDropped`); `HydrationEvent.ts` joins the react Stryker run").

> **Note (2026-11-27, ADR-QD-206, CCR-QD-485).** The outcome vocabulary is `HydrationEvent`, the sum of three closed unions,
> `DehydrateEvent` (`Dehydrated`, `LeftOut`), `HydrateEvent` (`PayloadRefused`, `EntriesDropped`, `Seeded`) and
> `RecheckEvent` (`Rechecked`), and it has no constructor of its own. `emitHydration` is replaced by `emitDehydrate`,
> `emitHydrate` and `emitRecheck`, each over its own side with one required hook slot and each the only writer of that side's
> metrics; the count rules and the count-then-announce order are those of the amendment above. `dehydrateWith`, named there,
> is folded into `dehydrateDecisions`, and `HydrationEngine.ts` joins the react Stryker run beside `HydrationEvent.ts`
> ([ADR-QD-206](./206-hydration-is-tested-through-its-plan.md)).

> **Amendment (2026-11-22, ADR-QD-184, CCR-QD-463).** The decision stands. Each end's
> default is now its signal's row in `SIGNALS` (`DehydrationDropped` and
> `HydrationDropped`), which `reporterFor` resolves with the row's condition, development
> only, and under the row's option, `onDropped`. So the dehydrate default cannot be paired
> with the hydrate row: a call site hands `reporterFor` the row, never a default. Each end
> still resolves its reporter once per call
> ([ADR-QD-184](./184-developer-signal-reporters-are-resolved-through-one-table.md)).

## Consequences

**The panel stops admitting to a gap.** All four counts, the disagreement rate,
and one row per drop reason that fired, with the sentence saying what it means.

**The re-check block in `QadiAtoms` loses its `report !== undefined` guard.**
That guard existed so an atom set with no reporter "reads exactly the atoms it
read before — no reporter, no added dependency, no change", and counting has to
happen whether or not a reporter is wired. `get.once` keeps the promise the
guard was protecting, because it registers no dependency — and it is the honest
read there in any case: the seed is already spent in that branch, so re-running
on a later seed change could not change the answer.

**The counts are process-wide**, as the port counts are, and the two ends count
different populations: a server builds payloads for many clients and a browser
seeds payloads it did not build. `unaccountedEntries` therefore **refuses the
subtraction** where it would go negative, rather than reporting "−4
unaccounted" and sending a reader after a bug that is not one.

**A registry cannot scope these**, and it is worth knowing before someone tries.
The writer is off fiber and always updates the default registry
(`Context.empty()`), so there is nothing for a test or a host to scope; the cost
is that every test assertion here is a delta rather than an absolute.

> **Amended (ARCH-45 I8, effect 4.0.0).** This paragraph used to say a `Metric`
> memoises its hooks on the metric object at first touch, so the first registry to
> reach it owns it, and that a writer and a reader "sharing one metric object
> cannot diverge whatever a host wires". At 4.0.0 that is false: the key is
> memoised per metric object, but the **registry is looked up on every update**
> (`effect/Metric` `hook`). A reader that followed its fiber's registry, under a
> host that wired its own `MetricRegistry`, read zero while `@qadi/react` wrote
> into the default one (probed: host registry stayed at 0 after an off-fiber +3,
> default registry read 3). Writer and reader now agree **by construction**: the
> writer names `Context.empty()`, and `@qadi/devtools`' `hydrationActivity` reads
> with `valueUnsafe(Context.empty())`. A host that exports metrics from its own
> registry must export these five from the default one. A fresh registry now
> isolates an *on-fiber* metric (ARCH-42), but not these off-fiber ones.

## Alternatives considered

**Returning counts from the two functions.** They already return their entries,
and a caller could count those — which is what the panel's old prop asked every
host to do. It cannot see the *dropped* ones, which is the half that matters,
and it makes every host responsible for wiring a number back to a panel.

**A dependency from `@qadi/devtools` on `@qadi/react`.** Rejected before this
increment and still rejected: the devtools model is consumable by a backend
aggregator with no React in it.

**Re-declaring the metrics in the reader.** The design this decision started
with. It fails silently on a description typo, which is the worst available
failure for a diagnostic feature.

**Counting entries rather than announcing exits.** A count says three entries
were lost; it does not say a policy shape stopped decoding. Both, or the feature
answers the easier question.

> **Note (2026-12-05, ADR-QD-240, CCR-QD-536).** The default registry has a second writer. `@qadi/effect-ui`'s `HydrationCounts.ts` writes
> the five hydration counters there as `@qadi/react`'s `HydrationEvent.ts` does, with an off-fiber write under `Context.empty()`, so a host
> `MetricRegistry` on the fiber cannot detach the dock's reader and "both ends name the default registry" holds for both bindings. The
> two on-fiber `Metric.update` calls in effect-ui's `DecisionLayer.ts` move into that module, and an allow-list rule, `effect-ui-hydration-counts`,
> keeps it the only effect-ui module that names the counters ([ADR-QD-240](./240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md)).
