# ADR-QD-222 — The gates feed alone owns what has been asked

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-222                                                       |
> | Revision       | 1.2                                                                |
> | Effective Date | 2026-12-01                                                         |
> | Status         | Accepted — amends ADR-QD-169, ADR-QD-192, ADR-QD-198 and ADR-QD-205; amended 2026-12-05 (ADR-QD-241: the cadence is bounded, and the join keys by `gateKeyOf`) |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.2 (2026-12-05): Amendment note: the cadence is bounded to `[1, 600_000]` ms and the join keys by `gateKeyOf` (ADR-QD-241, ADR-QD-239, CCR-QD-536)<br>1.1 (2026-12-01): the close's scores and coverage (CCR-QD-502)<br>1.0 (2026-12-01): accepted (ARCH-147, CCR-QD-502)                  |

---

## Context

[ADR-QD-169](./169-the-questions-panels-two-host-inputs-are-one-feed.md) moved the questions thunk out of the diagnostics
poll and into the gates feed, and wrote its consequence: "A poll that stops still shows the questions, which the feed reads
on its own cadence." The code did not keep that sentence. A dead or starting diagnostics collector blanked the Questions tab
while the gates feed already held the rows.

**The cause.** The feed read the thunk, but the dock's join still waited for the poll's first sample. The questions store's key
folded `isUnsampled(shownReading.getSnapshot().status)` through `joinSourcesOf`'s flag, `fromAsked` turned that flag into
`QuestionsView.Unsampled`, and the panel rendered `Unsampled` as nothing. So a thunk that had been read was withheld while the
poll was `Starting`, and for good once the poll stopped before its first sample. The precedence between a supplied list and the
thunk was decided in the same join, so the feed read the thunk even when a supplied list would win, and ran host code whose
answer and failure could never be shown.

**A second coupling.** `feedInputsOf` crossed `diagnostics.intervalMillis` into the gates feed, which is the "one setting" of
[ADR-QD-192](./192-feeds-and-the-dock-model-take-inputs-only-through-configure.md), and `GatesFeed.ts` imported
`DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS` from `Diagnostics.ts` for its default. A questions test had to configure a diagnostics
double to pace its thunk.

**Measured on the phase base**, with the regressions written there first (`109-RED-EVIDENCE.md`, "Plan 02"), each seen failing
by its own assertion before any source changed:

- a thunk's rows with the poll `Starting`, and with the poll stopped before its first sample:
  `AssertionError: expected 'Unsampled' to equal 'Rows'`;
- no question source and a `Starting` poll: `AssertionError: expected 'Unsampled' to equal 'Absent'`;
- a supplied list at the dock: `AssertionError: expected 1 to equal +0` (the thunk was called once);
- the questions input paced by its own interval: `AssertionError: expected 2 to equal 1` (the diagnostics interval paced it).

The Questions tab's other half, the hydration block, is not part of the defect: its counts come from the poll, so its
`Pending` state before the first sample is correct ([ADR-QD-198](./198-the-hydration-block-is-a-model-row.md)).

## Decision

1. **The feed owns precedence.** `GatesFeedInputs` gains `supplied?: ReadonlyArray<AskedQuestionLike> | undefined`, questions
   asked elsewhere, usually a reading's. While it is defined the feed's `asked` is `AskedRead.Read({ questions: supplied })`;
   the thunk is neither read nor ticked, and the cadence is stopped. A `configure` that takes the list away reads the thunk in
   that same `configure` and restarts the cadence, as a newly handed thunk does. `completeGatesInputs` lists the field, so its
   declared `Required<GatesFeedInputs>` return type forces it (ADR-QD-192). The dock maps `held.reading?.questions` into it in
   `feedInputsOf`, which stays the one place the dock's inputs are mapped onto its feeds.
2. **The supplied branch keeps the previous `Read` only for the same array, and the thunk branch keeps its `Equal.equals`
   memo unchanged.** A thunk's answer is a fresh array on every call, so equality is the only way to tell it unchanged. A
   supplied list is a value the host holds, and the join read it by identity before this change; a fresh array that is equal
   to the held one must publish a `Read` of the list handed, or a consumer that holds the array it passed sees a different
   one back. This differs from the first wording of the decision, which memoised the supplied list with `Equal.equals` too,
   and the change was measured, not argued: in a scratch variant that replaced `previous.questions === supplied` with
   `Equal.equals(previous.questions, supplied)`, three rows failed, among them the feed's "a fresh list equal to the held one is
   read as the list handed" (`expected +0 to equal 1`) and `DockModel.characterisation.test.ts`'s fixed notification order,
   where a repeat `configure` that hands an equal fresh list no longer notified the questions store.
3. **`AskedRead`, `GatesSnapshot` and `RegistryRead` keep their members, names and shapes.** The feed's read state is its own
   `AskedRead`: `Unhanded | Read | Failed`. No "not read yet" member is added: a handed thunk is read inside the `configure`
   that hands it, before the feed publishes, and a test pins that ordering (a `configure` that hands a thunk publishes once,
   and that publish already carries the thunk's read).
4. **`joinQuestions(feed: GatesSnapshot)` takes the feed's snapshot and nothing else.** `JoinSources`, `joinSourcesOf`,
   `QuestionsView.Unsampled`, `QUESTIONS_UNSAMPLED`, `fromAsked`'s `unsampled` parameter and the panel's `Unsampled` arm are
   deleted, and nothing replaces them. `fromAsked` keeps its shape, a module-scope `Match.type` over `AskedRead` returning a
   function of the row builder, and its three arms read `Unhanded` as `Absent`, `Read` as `Rows` or `Empty`, and `Failed` as
   `Failed`. The registry half (`fromRegistry`, `askingOf`, `instances`) is unchanged.
5. **The questions store's only parent is the gates feed.** Its key is the feed's snapshot. It no longer reads `shownReading` or
   `isUnsampled`, so no poll status moves it, and the store count stays BEH-QD-700's. `isUnsampled` and `shownInputOf` stay,
   for the services key and the hydration key.
6. **`QuestionsView.Absent` means no question source was handed: neither a thunk nor a supplied list.** Its doc says so. The
   panel's copy for `Absent` is unchanged.
7. **`configure` keeps its step order, for the reason now stated.** The comment that justified the order, "whose publish joins
   through them", is false, because the join no longer reads the shown reading. The order still means one `configure`
   publishes one gates snapshot and reads no registry the host has just handed away, and the comment says that.
8. **The questions have their own cadence.** `DockModelInputs` gains `questionsIntervalMillis?: number | undefined`, the thunk's
   cadence, which is also a `DevtoolsDockProps` prop because the props extend the inputs. `completeDockInputs` lists it and
   `feedInputsOf` maps it to the gates feed's `intervalMillis`. `diagnostics.intervalMillis` no longer reaches the gates feed:
   diagnostics and questions are two sources with two cadences. `GatesFeed.ts` declares and exports
   `DEFAULT_QUESTIONS_INTERVAL_MILLIS = 2_000`, today's value with a new owner, named by the barrel's `GatesFeed.ts` value group
   and listed in `spec/overview.md`, and `GatesFeed.ts` stops importing `Diagnostics.ts`. `pnpm circular` after that move:
   `✔ No circular dependency found!` (`Processed 246 files (2.3s) (69 warnings)`).
9. **This is Breaking.** A host that set `diagnostics={{ intervalMillis }}` to pace its thunk sets `questionsIntervalMillis`
   instead. The changeset is `@qadi/devtools` minor and starts "**Breaking.**", states the fix (the questions show while the poll
   is starting, and after it stopped before sampling), and names `GatesFeedInputs.supplied` and the new constant as additive.
   The 0.13 part of the upgrade guide gains a section, "0.13: the questions have their own cadence, and a stopped poll no
   longer hides them".
10. **The characterisation amendments were asked of the owner and approved, and nothing else moved.** A pinned expectation is
    the owner's to change, so each move was put to the owner and approved on 2026-12-01.
    - **The first approval, "Approve all" (2026-12-01).** It named
      `QuestionsPanel.feed.characterisation.test.tsx`'s cells 3 ("thunk handed, poll starting"), 5 ("no thunk, poll starting")
      and 6 ("thunk handed, stopped before a sample"), whose `GOLDEN` entries now show the thunk's view (rows for 3 and 6, the
      `qadi-questions-absent` note for 5); `ConfigureFirstRender.characterisation.test.tsx`'s `STARTING` and `STARTING_B` lines;
      and `Gates.join.characterisation.test.ts`'s 96-cell golden, which loses its poll axis in two commits (first the twelve
      unsampled cells take their sampled twins' values, and a check shows the unsampled half equal to the sampled half cell for
      cell; then the axis is removed, 96 to 48 cells, the remaining 48 expected values byte-identical to the base table's
      sampled half).
    - **The second approval, "Approve all (Recommended)" (2026-12-01),** recorded in
      `.planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-owner-decision.json` with `decision: "approve"`.
      It was asked when the plan read the files and found three more moves. `approvedKeys` is `["questions absent, unsampled"]`,
      the key in `QuestionsPanel.characterisation.test.tsx`, which becomes the `Absent` view; `startingLine` is
      `questions=Rows`, the measured `STARTING`/`STARTING_B` value, because that test hands `questions: asked`, which corrects
      the `Absent` forecast of the first approval; `d5` is `"approved"`, so `DiagnosticsScreens.test.tsx`'s D5 shows the
      not-handed copy instead of withholding it; and cadence-only input additions (`questionsIntervalMillis` where a cell set only
      the diagnostics interval, expected values unchanged) are approved, of which the forecast needed none.
    - No other expected value in any characterisation moved. `109-characterisation-audit.mjs` holds every characterisation file
      under `packages/devtools/test` to exactly these moves against the phase base, and prints `ok` or `unchanged` for each.

## Alternatives rejected

- **Reading the thunk anyway and discarding the answer, as the dock did.** It runs host code whose answer and whose failure can
  never be shown: a thunk that throws would be called on every tick for a list that has already won. The feed states what it
  read, so it reads nothing it will not show.
- **An `AskedRead.Supplied` member.** No reader distinguishes the source: the panel renders the same rows for a supplied list
  and a thunk's answer. A member nobody reads is the shape Phase 99 deleted (`SIGNALS.resolved`), and adding it would break every
  host's exhaustive matcher for nothing. Reopen it only if the panel is asked to show where the questions came from.
- **Keeping the crossing of the diagnostics interval.** ADR-QD-192's "one setting" is the coupling this decision deletes, and it
  is why a questions test configured diagnostics.
- **A fixed cadence with no dock input.** The host would lose its lever, and what it set today would change silently.
- **Nesting the cadence into `questions: { read, intervalMillis }`.** It breaks every `questions={atoms.asked}` and every spread of
  `@qadi/react`'s feed for no gain; a sibling input leaves both unchanged.
- **An `Equal.equals` memo for the supplied list.** It moved what a consumer reads back: the published `Read` kept the held array
  where the host had handed a fresh equal one (decision 2, with the rows that fail).

## Effect modules checked

The installed `effect` (4.1.2) was read for a module that does each of these before code was written. Places are in
`node_modules/effect/src`.

| Module | Name | Read at | Verdict |
| ------ | ---- | ------- | ------- |
| `effect/Match` | `type`, `tagsExhaustive` | `Match.ts:364`, `:1406` | Used. `fromAsked` is a module-scope `Match.type<AskedRead>()` with `Match.tagsExhaustive`, so a fourth `AskedRead` member is a compile error and the three arms are the whole view. |
| `effect/Schedule` | `spaced` | `Schedule.ts:1527` | Used, unchanged. `Schedule.spaced(interval)` paces the thunk; the feed forks `sleep(interval)` and then the repeat only while a thunk is held and no list is supplied. |
| `effect/Equal` | `equals` | `Equal.ts:177-179` | Kept for the thunk's answer, which is a fresh array each call and needs structural equality. Not used for a held host list, which is compared by identity (decision 2). |

No other module fits: the feed's pacing, its memo and its closed read are each one of the three above, and no module states a
precedence between two optional inputs, which is one branch in `askedOutcome`.

## Consequences

**What a host sees.** The Questions tab shows a thunk's rows while the diagnostics poll is starting and after it stopped before
its first sample, where it showed nothing. With no question source handed it shows the not-handed copy at once, where it showed
nothing until the first sample. A supplied list never reads the thunk, and the thunk's cadence is not ticked while a list wins.

**What a host must change.** A host that set `diagnostics={{ intervalMillis }}` to pace its thunk sets `questionsIntervalMillis`
(or takes the two-second default, `DEFAULT_QUESTIONS_INTERVAL_MILLIS`). A host that never paced the thunk changes nothing, and a
host that spreads `useDevtoolsFeed()` into `<DevtoolsDock />` changes nothing. `@qadi/devtools` is a Breaking minor; the packed
install gate (`scripts/check-package-install.mjs`) proves the packed constant, the eleventh dock prop and the supplied list's
precedence through the closed exports map.

**Deleted, with nothing added in its place.** `JoinSources`, `joinSourcesOf`, `QuestionsView.Unsampled`, `QUESTIONS_UNSAMPLED`,
`fromAsked`'s flag, the panel's `Unsampled` arm, the diagnostics status crossing into the join and the diagnostics interval
crossing into the gates feed. None was exported from the root, so the root gains one name, the new constant.

**The tests that moved, by name** (the inventory in `109-RED-EVIDENCE.md`, "Plan 05" and "Plan 07"): in `DockModel.test.ts` M32,
J4 and the questions movers (the unsampled flag leaves `questionsMovers`; "the poll's status" and "the poll's stop before a
sample" join `questionsQuiet`); in `ConfigureRule.test.ts` CR22 and CR24; in `Gates.test.ts` the `sourcesWith` rows; in
`QuestionsPanel.thunk.test.tsx` Q1 to Q4; in `DockRegistryReads.test.tsx` the interval row; `Gates.join.mutation.test.ts` is
deleted because its only subject is gone; and the characterisation moves of decision 10. New: `GatesFeed.supplied.test.ts`,
`DockModel.questions.test.ts` and J6 ("the questions input is paced by its own interval, never by the diagnostics interval").

**Mutation and coverage, at the close.** The base is `109-mutation-base.json` (`Gates.ts`, `GatesFeed.ts` and `DockModel.ts`
each 100, 251 mutants) and `109-coverage-base.json`. The close, taken with the base's own invocation and alone on the tree, is
`109-mutation-close.json`: `Gates.ts` 100, `GatesFeed.ts` 100 and `DockModel.ts` 100, none below its base, and no mutant open on
any line the phase added (9 mutants on `Gates.ts`'s added lines, 32 on `GatesFeed.ts`'s and 3 on `DockModel.ts`'s, all killed).
The first close left one survivor in `GatesFeed.ts`, the `supplied` half of the cadence's stop condition; a test closed it
(`GatesFeed.supplied.test.ts`, "a supplied list leaves no pending sleep"), and the close was re-taken. No equivalent-mutant entry
was written. Coverage at the close (`109-coverage-close.json`, lines, branches, functions, statements): `Gates.ts` 100, 100, 100,
100; `GatesFeed.ts` 100, 100, 96, 100; `DockModel.ts` 100, 100, 100, 100; `QuestionsPanel.tsx` 100, 100, 100, 100, each equal to
its base, so above the 95 and 90 thresholds. `QuestionsPanel.tsx` is outside the mutation glob, so the panel characterisation is
its guard. The public surface moved by one name, `DEFAULT_QUESTIONS_INTERVAL_MILLIS` (a value of `@qadi/devtools`), with nothing
removed or re-kinded (`109-surface-close.json`).

## Related

- [ADR-QD-169](./169-the-questions-panels-two-host-inputs-are-one-feed.md), amended
- [ADR-QD-192](./192-feeds-and-the-dock-model-take-inputs-only-through-configure.md), amended
- [ADR-QD-198](./198-the-hydration-block-is-a-model-row.md), amended
- [ADR-QD-205](./205-the-gates-join-reads-the-feeds-closed-unions.md), amended
- [ADR-QD-047](./047-a-headless-devtools-model.md), kept
- [ADR-QD-185](./185-the-dock-models-computed-stores-are-derived-stores.md), kept
- BEH-QD-848 to BEH-QD-852 and INV-QD-451 to INV-QD-452, as the behaviour and invariant documents assign them

> **Note (2026-12-05, ADR-QD-241, CCR-QD-536).** The cadence is bounded: `questionsIntervalMillis` is an integer number of milliseconds in `[1, 600_000]` and anything else throws at `configure` before anything moves, in `completeDockInputs` and in the gates feed's `configure`. The join of the guards and the questions the feed owns keys by `gateKeyOf`, the policy's reference identity plus the resource's canonical key, in place of `Equal.equals` grouping ([ADR-QD-239](./239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md)). The text above is history and stays as written. See [ADR-QD-241](./241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md).
