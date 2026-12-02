# Phase 109: The gates feed alone owns "what has been asked" - Context

**Gathered:** 2026-12-01. This was a smart discuss in autonomous mode. Every decision below was made autonomously on 2026-12-01, under the owner's standing instruction of 2026-11-22: "do not ask me, you are in the autonomous mode. always pick the most complete and clean solutions not the simplest. we don't care about the complexity. Qadi should be very clean". It also follows D8 in `.planning/phases/_WAVE18-CONTEXT.md`.

There is one exception. The characterisation amendments in D-17 were asked of the owner, who approved them on 2026-12-01 ("Approve all"), because changing a pinned expectation is the owner's call.
**Status:** Ready for planning

<domain>
## Phase Boundary

**The defect.** A dead diagnostics collector blanks the Questions tab while the gates feed holds the rows. That contradicts ADR-QD-169's consequence: "A poll that stops still shows the questions, which the feed reads on its own cadence."

**The cause.** ADR-QD-169 moved the questions thunk out of the diagnostics poll and into the gates feed. The join still waits for the poll's first sample:
- `DockModel.ts` folds `isUnsampled(shownReading.getSnapshot().status)` into the join's key.
- `Gates.ts` turns that fold into `QuestionsView.Unsampled`.
- The panel renders `Unsampled` as nothing.

So a thunk that has already been read is withheld:
- while the poll is `Starting` (cell 3 of the panel characterisation);
- for good once the poll stops before its first sample (cell 6).

**What this phase does.** It makes the gates feed the one module that answers "what has been asked, and from where":
- The precedence moves into the feed: a supplied list wins over the thunk.
- The feed's read state is its own `AskedRead`.
- The thunk's cadence becomes the feed's own setting.

**What is deleted, with nothing added in their place:**
- `JoinSources`, `joinSourcesOf`, `QuestionsView.Unsampled` and the panel's `Unsampled` arm;
- the diagnostics status crossing into the join;
- the diagnostics interval crossing into the gates feed.

The hydration block on the same tab keeps its own poll-dependent `Pending` state (ADR-QD-198), because the hydration counts do come from the poll.

The code was read at HEAD `2284f3d1`, the v1.14 roadmap commit on `arch-wave-18`, off `main` at `184fcf26`. The phase base is the parent of the first Phase 109 commit.

**The join, in `packages/devtools/src/model/Gates.ts` (464 lines):**
- `GatesView` is at ≈307-314.
- `QuestionsView` is at ≈316-331: `Unsampled | Absent | Empty | Rows | Failed`. `Unsampled` is documented as "no sample has been taken yet, which the panel renders as nothing at all".
- `QuestionsSnapshot` is at ≈333-339.
- `JoinSources` is at ≈341-364, a two-member union over `{ feed, supplied, unsampled }`.
- `joinSourcesOf(feed, supplied, pollUnsampled)` is at ≈366-373.
- The `QUESTIONS_*` constants, including `QUESTIONS_UNSAMPLED`, are at ≈375-381.
- `fromRegistry` is at ≈409-421.
- `fromAsked(read)(unsampled, rowOf)` is at ≈428-436. `Unhanded` and `Read` return `QUESTIONS_UNSAMPLED` while unsampled. `Failed` is stated regardless.
- `joinQuestions(sources)` is at ≈452-464. It branches on `sources.supplied`.

**The feed, in `packages/devtools/src/model/GatesFeed.ts` (303 lines):**
- `GatesFeedInputs { gates?, questions?, intervalMillis? }` is at 44-49. Its doc says `intervalMillis` "Defaults to `DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS`".
- `completeGatesInputs` is at 58-62.
- The feed imports `DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS` from `./Diagnostics.ts` (line 32).
- `askedOutcome` is at ≈186-199: it calls the thunk, compares with `Equal.equals`, and keeps the previous `Read`.
- `cadence()` is at ≈262-276. It stops the run when no thunk is held; otherwise it forks `sleep(interval)` and then `Schedule.spaced(interval)`.
- The configure step is at ≈278-300. It re-reads the asked read and restarts the cadence when `questions` or `intervalMillis` moved.
- The thunk is read inside the `configure` that hands it, before the feed publishes. A handed thunk is never "not read yet".

**The wiring, in `packages/devtools/src/model/DockModel.ts` (423 lines):**
- `DockModelInputs.questions`'s doc (≈132-139) says it is read "on the diagnostics cadence".
- `completeDockInputs` is at ≈177-186.
- `feedInputsOf` (≈204-212) maps `intervalMillis: inputs.diagnostics?.intervalMillis` into the gates feed. This is ADR-QD-192's "one setting".
- `shownInputOf` (≈273-282) returns `{ reading, unsampled: isUnsampled(status) }` for the services and hydration keys.
- The questions derived store (≈341-355) has parents `[gatesFeed, shownReading]` and key `joinSourcesOf(gatesFeed.getSnapshot(), held.reading?.questions, isUnsampled(shownReading.getSnapshot().status))`.
- `configure`'s step list (≈380-401) carries the comment "The gates apply their inputs before the shown reading refreshes, whose publish joins through them".
- `DevtoolsDockProps extends DockModelInputs` (`react/DevtoolsDock.tsx:72`), so a dock input is a dock prop.

**Elsewhere:**
- `packages/devtools/src/react/QuestionsPanel.tsx:179` renders `Unsampled` as `() => () => null`. Lines 180-186 render `Absent` under `qadi-questions-absent`.
- `DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS = 2_000` (`Diagnostics.ts:175`), exported from the package root.
- The barrel names `makeGatesFeed`, `GatesFeed` and `GatesFeedInputs`. It does **not** name `JoinSources`, `joinSourcesOf`, `QuestionsView` or `isUnsampled`, so deleting them changes no export.

**ADRs:**
- ADR-QD-169: decisions 4 and 7, and the consequence "A poll that stops still shows the questions".
- ADR-QD-205: `JoinSources` and the unsampled member.
- ADR-QD-198 decision 3: "The three predicates stay distinct". The questions guard is one of those three.
- ADR-QD-192: the interval crossing in `feedInputsOf`.
- INV-QD-343, INV-QD-357 and INV-QD-358 describe the feed and the join.

</domain>

<decisions>
## Implementation Decisions

### Binding milestone decisions (carried from Waves 15-17 and `_WAVE18-CONTEXT.md`; not re-decided)

- **D-01:** Work only on branch `arch-wave-18`, on the main tree, one phase at a time. No merge, push, tag, release, publish, `changeset version` or version-packages PR (WX-07).
  - Never `git add -A`. Stage paths by name.
  - Never stage these, which are the owner's uncommitted work or tool state: `.planning/config.json`, `.agents/`, `.codex/`, `.planning/state.json`, `assets/`, any `*.iter*.md`, and the untracked `.planning/milestones/**` review iterations.
  - Run every command from the repo root with `< /dev/null`.
  - Run vitest from the root with `--project devtools`.
  - In verify commands use `bash -c '…'` or `/usr/bin/grep`, because zsh's `grep` is aliased.
- **D-02:** Use only the reserved records: ARCH-147, ADR-QD-222, CCR-QD-502, BEH-QD-848..852 and INV-QD-451..452.
  - Never run `node scripts/next-id.mjs`.
  - Name every unused reservation in the CCR-QD-502 row ("Unused: …").
  - Pass `--date 2026-12-01`, or the real edit date, to `scripts/spec-revise.mjs`.
  - Make review-round spec fixes in place, within this phase's own unreleased revision.
- **D-03 (WX-06):** Every behaviour or type change is preceded by a test written on the phase base. It is RED there for a change, green for preserved behaviour.
  - Every new check is shown failing once. The scratch variant and the failing text are recorded in `109-RED-EVIDENCE.md`.
  - Every move records its `pnpm circular` verdict.
  - `pnpm check:pr < /dev/null` is green at the phase end (WX-01).
- **D-04:** Every commit ends with exactly one trailer, `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. `gsd-tools query commit` writes no trailer, so amend and check it with `%(trailers)`.
  - No D-number, plan-local id, requirement id or phase number may enter shipped source, a test title or a BDD scenario (WX-07).
  - A test title names a property.

### Area 1: Precedence lives in the feed (GOWN-02)

- **D-05: `GatesFeedInputs` gains `supplied`.**
  - The field: `readonly supplied?: ReadonlyArray<AskedQuestionLike> | undefined`. Its doc: questions asked elsewhere, usually a reading's; they win over `questions`, whose thunk is then neither read nor ticked.
  - `completeGatesInputs` lists it, so the declared `Required<GatesFeedInputs>` return type forces the field (ADR-QD-192).
  - The dock maps `held.reading?.questions` into it in `feedInputsOf`, which stays the one place the dock's inputs are mapped onto its feeds.
  - The name follows the vocabulary the code, tests and ADRs already use ("a supplied list wins over the thunk").
- **D-06: a supplied list wins inside the feed, and no host code runs for an answer that cannot be shown.**
  - While `supplied` is defined, the feed's `asked` is `AskedRead.Read({ questions: supplied })`. The existing memo keeps the previous `Read` while it is `Equal.equals` to the list.
  - The thunk is not called, and the cadence is stopped (`runs.stop()`).
  - A `configure` that takes the list away reads the thunk in that same configure and restarts the cadence, as a newly handed thunk does today.
  - Rejected: reading the thunk anyway and discarding the answer, as the dock does today (J5). It runs host code whose answer and failure can never be shown.
  - Rejected: an `AskedRead.Supplied` member. No reader distinguishes the source: the panel renders the same rows. A member nobody reads is the shape Phase 99 deleted (`SIGNALS.resolved`), and adding it would break every host's exhaustive matcher for nothing.
- **D-07: `AskedRead` and `GatesSnapshot` keep their members, names and shapes.**
  - The feed's read state is its own `AskedRead`: `Unhanded | Read | Failed`.
  - No "not read yet" member is added. A handed thunk is read inside the `configure` that hands it, before the feed publishes, and that ordering is pinned by a test.
  - `RegistryRead` is untouched.

### Area 2: The join reads the feed alone (GOWN-02, GOWN-03)

- **D-08: `joinQuestions(feed: GatesSnapshot): QuestionsSnapshot`.** The join takes the feed's snapshot and nothing else.
  - Deleted: `JoinSources`, `joinSourcesOf`, `QuestionsView.Unsampled`, `QUESTIONS_UNSAMPLED`, `fromAsked`'s `unsampled` parameter, and the panel's `Unsampled` arm (`QuestionsPanel.tsx:179`).
  - Nothing replaces them.
  - `fromAsked` becomes `(read) => (rowOf) => QuestionsView`: `Unhanded → Absent`, `Read → Rows | Empty`, `Failed → Failed`.
  - The registry half (`fromRegistry`, `askingOf`, `instances`) is unchanged.
- **D-09: the questions store's only parent is the gates feed.**
  - Its key is the feed's snapshot; it no longer reads `shownReading` or `isUnsampled`.
  - `isUnsampled` and `shownInputOf` stay, for the services and hydration keys. Those are ADR-QD-198's two remaining predicates: services unguarded, hydration `Pending` until sampled.
  - The store count is unchanged (BEH-QD-700).
- **D-10: `QuestionsView.Absent` means "no question source was handed: neither a thunk nor a supplied list".** Its doc is rewritten to say so. The panel's copy for `Absent` is unchanged.
- **D-11: `configure` keeps its step order. The comment that justified it for the join is rewritten.**
  - The join no longer reads the shown reading, so "whose publish joins through them" is false.
  - The order still means one `configure` publishes one gates snapshot and reads no registry the host has just handed away, and the comment says that.
  - `DockModelInputs.questions`'s doc stops saying "on the diagnostics cadence".

### Area 3: The questions' cadence is the feed's own (GOWN-02)

- **D-12: `DockModelInputs` gains `questionsIntervalMillis`.**
  - The field: `readonly questionsIntervalMillis?: number | undefined`, the thunk's cadence. Being a dock input, it is also a `DevtoolsDockProps` prop.
  - `completeDockInputs` lists it, and `feedInputsOf` maps it to the gates feed's `intervalMillis`.
  - `inputs.diagnostics?.intervalMillis` no longer reaches the gates feed. Diagnostics and questions are two sources with two cadences.
  - With this, a questions test needs no diagnostics double to pace the thunk.
  - Rejected: keeping the crossing (ADR-QD-192's "one setting"). It is the coupling the review deletes, and it is why questions tests configured diagnostics.
  - Rejected: a fixed cadence with no dock input. The host would lose its lever, and the behaviour would change silently.
  - Rejected: nesting the cadence into `questions: { read, intervalMillis }`. That breaks every `questions={atoms.asked}` and every spread of `@qadi/react`'s feed for no gain.
- **D-13: the feed defaults its cadence to its own constant.**
  - `GatesFeed.ts` declares and exports `DEFAULT_QUESTIONS_INTERVAL_MILLIS = 2_000`: today's value, with a new owner.
  - The barrel's `GatesFeed.ts` value group names it, with a `spec/overview.md` row (gate 13) and a line in `test/surface.test.ts`'s value list.
  - `GatesFeedInputs.intervalMillis`'s doc names it.
  - `GatesFeed.ts` stops importing `Diagnostics.ts`. Record the `pnpm circular` verdict.
- **D-14: this is Breaking.**
  - A host that set `diagnostics={{ intervalMillis }}` to pace the thunk must now set `questionsIntervalMillis`.
  - The changeset is `@qadi/devtools` minor, starting with "**Breaking.**". It also states the fix: questions are shown while the diagnostics poll is starting, or has stopped before sampling.
  - There is a new section in the 0.13 part of the upgrade guide, `apps/website/src/content/docs/docs/reference/upgrading.md`: "0.13: the questions have their own cadence, and a stopped poll no longer hides them".
  - `GatesFeedInputs.supplied` and the new constant are additive and are named in the same changeset.

### Area 4: Tests, the approved characterisation amendments, and evidence (GOWN-01, GOWN-03)

- **D-15: the base-first RED.** On the phase base, write a dock-model regression test that is RED there and green after. With a thunk handed:
  - (a) with a diagnostics layer that never builds (`Starting`), the questions store's view is `Rows` of the thunk's answer;
  - (b) with a collector that dies before its first sample (`Stopped`, not sampled), the same.
  - With no thunk and the poll `Starting`, the view is `Absent`.

  On the base each reads `Unsampled`. Record the RED in `109-RED-EVIDENCE.md`. A feed-level test pins precedence (D-06): with `supplied` handed, the thunk is called zero times and the cadence does not tick (`TestClock`). On the base it is a type-level RED, because `supplied` does not exist there; record that too.
- **D-16: the store-row tables in `DockModel.test.ts`.**
  - `questionsMovers` loses "the unsampled flag" (≈1449, ≈1775). The poll no longer moves the questions.
  - Its "the supplied questions" row stays a mover, now through the feed's input.
  - `questionsQuiet` gains "the poll's status": a `Starting → Live` flip and a `Starting → Stopped` stop publish nothing to the questions store, and `getSnapshot()` keeps its reference. Show it failing once against a scratch variant that keeps `shownReading` as a parent.
  - J4 ("a Starting poll withholds the thunk's rows…", ≈1579) is rewritten as the property it now states: a Starting poll does not withhold the thunk's rows.
  - J5 (≈1592) is restated at the feed: a supplied list wins, and the thunk is not read.
  - Rows in `Gates.test.ts`, `Gates.join.mutation.test.ts`, `Lens.adapter.test.tsx`, `DiagnosticsScreens.test.tsx` and the `questionsPanelInput.ts` / `questionsProp.ts` helpers follow the new signature.
- **D-17: approved characterisation amendments.** The owner approved these on 2026-12-01 ("Approve all"). They are recorded in ADR-QD-222 and the CCR-QD-502 row:
  - `test/react/QuestionsPanel.feed.characterisation.test.tsx`, cells 3 ("thunk handed, poll starting"), 5 ("no thunk, poll starting") and 6 ("thunk handed, stopped before a sample"). Each now shows the thunk's view: rows for 3 and 6, the `qadi-questions-absent` note for 5. The cell bodies stay as written and only the `GOLDEN` entries change. The header's "Never edited" sentence gains a dated note naming the approval.
  - `test/react/ConfigureFirstRender.characterisation.test.tsx`, the `STARTING` and `STARTING_B` lines (≈129-130). `questions=Unsampled` becomes the thunk's view, expected `questions=Absent` because no thunk is handed there. If the measured value differs, stop and record it; do not amend unasked.
  - `test/model/Gates.join.characterisation.test.ts`, Phase 92's 96-cell golden, loses its poll axis in two commits:
    - The first commit changes the expected values of exactly the 12 cells with the poll unsampled, nothing supplied and the thunk not failed, to their sampled twins' values. A check then shows the unsampled half equal to the sampled half, cell for cell.
    - The second commit removes the axis, 96 → 48 cells. The remaining 48 expected values are byte-identical to the base table's sampled half.
  - **Widened a second time (owner, 2026-12-01, "Approve all (Recommended)", asked at plan time).** The planner read the files and found three more moves. All are approved:
    - `test/react/QuestionsPanel.characterisation.test.tsx`, "questions absent, unsampled", becomes the `Absent` view.
    - The `STARTING`/`STARTING_B` value is the measured thunk's view, `questions=Rows…`, because that test hands `questions: asked`. This corrects the `Absent` forecast above.
    - `test/react/DiagnosticsScreens.test.tsx` D5 now shows the not-handed copy instead of withholding it.
    - Also approved: adding `questionsIntervalMillis` to a cell's inputs where it set only the diagnostics `intervalMillis`, with expected values unchanged.
  - **No other expected value in any characterisation may move.** One that does stops the phase and is recorded; it is not amended.
- **D-18: the join golden keeps its supplied axis, through the dock's real path.**
  - Its adapter composes the feed's precedence and `joinQuestions`: a feed configured with the cell's registry, thunk and supplied list, read once, then joined. It is not a replica of either.
  - The adapter is the only part of that file allowed to change besides D-17's amendment.
  - The asked axis is produced through the feed's own thunk: none, `() => []`, `() => listed`, and a throwing thunk. The registry axis is produced through `makeGateRegistryDouble` and a throwing double.
  - Write the expected values as literals, as Phase 92's D-08 required.
- **D-19: mutation and coverage.**
  - Take `109-mutation-base.json` at the phase base for `Gates.ts`, `GatesFeed.ts` and `DockModel.ts` (`stryker.devtools.mjs` measures `src/model/**`), and compare at close with the same invocation. No touched file's score falls; a drop is closed with a test (WX-05).
  - `QuestionsPanel.tsx` is outside the mutation glob, so the panel characterisation is its guard.
  - Take coverage at base and close.

### Area 5: Records (GOWN-04)

- **D-20: ADR-QD-222, "The gates feed alone owns what has been asked".** It records:
  - precedence, read state and cadence in the feed;
  - the deletions in D-08;
  - the new dock input and constant (D-12, D-13);
  - the owner's approval of the D-17 amendments, quoted with its date;
  - the options rejected in D-06 and D-12.

  Dated amendment notes go on:
  - ADR-QD-169: decision 7, "the join is pure over the feed's snapshot alone"; and the consequence "a poll that stops still shows the questions", which is now true.
  - ADR-QD-205: `JoinSources` is gone and the join takes the snapshot.
  - ADR-QD-198 decision 3: the questions guard is gone, so two predicates remain, services and hydration, and they stay distinct.
  - ADR-QD-192: the interval no longer crosses from the diagnostics to the gates.

  Update `spec/decisions/index.yaml`.
- **D-21: the other records.**
  - The CCR-QD-502 row.
  - BEH-QD-848..852 and INV-QD-451..452 for: the questions view is decided by the feed alone; a supplied list wins and the thunk is then not read; the questions' cadence is the feed's own; a stopped or starting poll does not hide the questions.
  - INV-QD-343, INV-QD-357 and INV-QD-358 are restated where they name the poll's status or the crossed interval. Update traceability.
  - `spec/overview.md` rows for the new constant, and the source cells that name `JoinSources`/`joinSourcesOf`.
  - Behaviour docs (`spec/behaviors/28-devtools-screens.md` and siblings) that describe "Unsampled" questions or the shared cadence are corrected, with no placeholder ids.

### Claude's Discretion

- Where the base-first RED test lives: `DockModel.test.ts`, or a new `DockModel.questions-poll.test.ts` if that keeps the RED isolated from passing suites.
- The exact wording of the new BEH and INV entries.
- Whether `fromAsked` stays a module-scope `Match.type` returning a closure, or returns the view directly once the `unsampled` parameter is gone. The cleaner shape is the latter: `(read, rowOf) => view` over a module-scope matcher.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `makeFailureMemo` (GatesFeed.ts ≈125-137) already keeps a previous `Read`/`Failed` by key or equality. A supplied `Read` goes through the same `askedFailures` path, so no second memo is needed.
- `makeSupersedingRun`'s `runs.stop()` already ends the cadence when no thunk is held. A supplied list takes the same branch.
- `makeConfigure`, with `sameFields` over the complete record, compares the new `supplied` field by identity for free once `completeGatesInputs` lists it.
- `makeGateRegistryDouble` (`test/gateRegistryDouble.ts`) and `questionsProp` (`test/react/questionsProp.ts`) are the existing test helpers.

### Established Patterns
- Closed unions with module-scope `Match.type(...).pipe(Match.tagsExhaustive(...))` matchers (AGENTS.md §5a).
- One normaliser per input record, with a declared `Required<…>` return type (ADR-QD-192).
- Characterisation files hold their expected tables byte for byte; only an adapter changes (Phase 92 D-07/D-27).
- Key-row tables (`questionsMovers` / `questionsQuiet`) pin what moves a derived store and what does not.

### Integration Points
- `feedInputsOf` (DockModel.ts) is the one place dock inputs reach the feeds: `supplied` and `questionsIntervalMillis` go there.
- `index.ts`'s `GatesFeed.ts` value group gains `DEFAULT_QUESTIONS_INTERVAL_MILLIS` (named barrel, AGENTS.md §9). `test/surface.test.ts` gains it, and `spec/overview.md` gains its row.
- `DevtoolsDockProps extends DockModelInputs`, so the new input is a dock prop with no React change.

</code_context>

<specifics>
## Specific Ideas

- The review that is this phase's source: `.planning/phases/_WAVE18-REVIEW.html`, candidate 1 (Strong). "It is a live contradiction of an accepted ADR with a visible failure… deletes code (a union, a fold, a view state, a crossed interval) and adds none".
- The review counted only cells 5-6 of the panel characterisation. Reading the goldens found cell 3 too, plus the two `ConfigureFirstRender` lines and Phase 92's poll axis. All were approved before this context was written.

</specifics>

<deferred>
## Deferred Ideas

- A `Supplied` member that tells the panel where the questions came from: rejected in D-06. Reopen only if the panel is asked to show the source.
- None of the services or hydration keys change in this phase. Their poll-dependence is correct (ADR-QD-198).

</deferred>
