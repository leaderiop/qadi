# @qadi/devtools

## 0.13.0

### Minor Changes

- 7260366: **Breaking.** A third grant, why-not (ADR-QD-249). `DevtoolsCapability` gains `"whyNot"`, so `Grants` has a `whyNot` row, `grantsOf` asks for it and `DEVTOOLS_CAPABILITIES` lists three; the island probes `/__why-not` once per poll beside the other two. `devtoolsServer` (`@qadi/devtools/server`) takes `whyNot?: { permission, policy? }` and mounts the route `@qadi/http`'s `whyNotRoute` serves, an exact empty `204` to a viewer holding both the read permission and the why-not permission, and in production only when `allowInProduction` names `"whyNot"` as well; naming it without the option throws when the preset is built, and a why-not permission equal to the read permission throws `DevtoolsPermissionShared`. The dock shows why-not to every reader as before; the grant is read by `qadi mcp`'s `explain` tool.

  Upgrade: a `Grants` value you build gains `whyNot` (`grantsOf` builds every row), a table keyed by `DevtoolsCapability` and an exhaustive match over it gain the `whyNot` case, and a host that wants an agent to read why-not adds `whyNot` to `devtoolsServer`'s options. A host that only mounts the dock needs nothing.

  **Breaking.** The diagnostics answer declares its deployment (ADR-QD-249). A server built by `devtoolsServer` writes `deployment` (`"development"` or `"production"`) onto every diagnostics answer, and `makeDiagnosticsRead` takes it as an option (a reading no preset built writes no key). `fetchDiagnostics` answers it beside the reading (its `Read` answer carries `reading` and `deployment`) as a `Deployment`, which is `Development`, `Production` or `Undeclared` when the key is absent, read from the server's answer and never from the address it was reached at. `@qadi/devtools` exports `Deployment`. The diagnostics wire is decoded strictly, so a client of an earlier release refuses an answer that carries the key.

  Upgrade: upgrade a server and every devtools client that reads it together. A `RemoteDiagnostics` `Read` value you build (a test double of `fetchDiagnostics`) gains `deployment` (`Deployment.Undeclared()` keeps what an older server meant), and a reader that destructures it may read the new member.

  **Breaking.** A result says which draft it was measured under. `MeasuredUnder` gains an optional `draft`, the name of the in-memory draft a run measured (set by `qadi mcp --dev-writes`, absent for a run over the host's own policies), so a result over a draft is never read as one over the loaded policy. It is not a stale reason: `staleReasonsOf` never compares it.

  Upgrade: a structural copy of `MeasuredUnder` (a hand-written type that must stay equal to it) adds `readonly draft?: string | undefined`; a `MeasuredUnder` you build needs nothing.

  **Breaking.** The dock model gains the command index, the model half of the caused-by join (ADR-QD-249, DVJOIN-02). `DockModelInputs` gains `commands`, a thunk answering a `CommandIndex` (`{ coversFrom, byTrace }`, the Commands a host recorded keyed by the trace id each started), which the model reads when a record arrives and on the questions interval and holds at its newest `COMMAND_INDEX_BOUND` (500); `DockModel` gains `commands`, a store of what it holds (`undefined` without the input), which notifies only when the host answers a different index, and `ModelBounds` gains a `commands` row, a `Ring` of capacity 500. `causedBy(record, index)` answers a `CausedBy`: `Command { name, path }`, `NoCommandRecorded`, `NotRecording` or `Untraced` (a record with no trace id), never a blank and never "no cause", by the trace id alone and never by a time window. `dockText` gains `joins`, the cause column's and the trace chip's words. A host builds the index from its `MessageLog`; on an Effect UI page `devtoolsTimeTravel` builds it and `devtoolsMount` passes it, so a host adds nothing. A model given `commands` publishes the same timeline, rows and verdicts as one without it.

  Upgrade: a hand-built `DockModel` or a test double of one gains `commands`, a `ModelBounds` you build gains `commands`, and a hand-built `DockText` gains `joins`. A host that only mounts the dock needs nothing.

  **Breaking.** The words a dock and a terminal share are stated once, in the `*Text` modules. `DockText` gains `verdicts`, `nodeStates`, `resourceText`, `ids` and `subViews` (the Inspector's sub-view labels), `WhyNotText` gains `headings` and `skippedRemedy`, and `PolicyDiffText` gains `questionParts`, `fieldsWords`, `obligationWords` and `leadParts` (a row's lead parts, its branch read from the side the change happened on), so the island, `qadi explain` and the MCP tools word one state one way.

  Upgrade: a hand-built `DockText`, `WhyNotText` or `PolicyDiffText` gains the members above, read from `dockText`, `whyNotText` or `policyDiffText` where you have no words of your own. A host that only mounts the dock needs nothing.

  `@qadi/devtools` also exports what a terminal and an agent read without a dock. Nothing existing changes in them.

  - `logLine(entry)` and `LogLine`: one row's cells, read once for the dock's Log and `qadi tail`.
  - `CatalogueWire`, `decodeCatalogue(text)`, `CATALOGUE_TEXT_BOUND` (1,000,000 characters) and `CatalogueWireRead`: a catalogue file as data, decoded through core's `untrustedDecoder` after a length check and never thrown; `Decoded` carries a `Required<Catalogue>` (both `policies` and `roles`), and `Refused` only its stage.
  - `cliText` and `CliText`: every sentence the CLI prints and the served page shows, among them the startup refusals (`cliText.startup.tooManyUpstreams`, `listenFailed`, `devWritesRefused`, the catalogue's and the pins file's stage), the MCP mode line (`cliText.startup.mcpMode`) and the served page's own (`cliText.page`).
  - `simulate` and `SimulationOptions`: one sealed run over fixtures, the Simulator's, for a host with no dock.
  - `runPins` and `PIN_TEXT_BOUND`: every pin of a list run once, as the pins model runs it, which `qadi mcp`'s `run_assertions` answers.
  - `RemedyRun` and `remedyRunOf`: the remedy verification of one recorded denial, planned with its evaluation count before it runs.
  - `whoCanRun`, `WhoCanRunOptions` and `WhoCanResult`: the who-can run with no record of what it was measured under, which `qadi mcp`'s `who_can` answers; `whoCan` is that run plus `measured`, and its `WhoCanOptions` now extends `WhoCanRunOptions`, so a value of it is unchanged.

- 81cb9cc: A "does not reproduce this decision" refusal now says more than its two verdicts. The `NotCalibrated` member of `EvaluateAllOutcome` and of `RemedyReport` gains an optional `difference`, `{ _tag: "Differs" | "NotCompared", sentence }`, and `whyNotText.calibrationRefusal` takes it as an optional second argument. `Differs` is carried where the two verdicts are the same and names the first differing node by its quoted label and path with both readings. `NotCompared` says a redacted record was not compared and what it lacks, lists no field to supply, and its fix asks for a record whose resource was kept. A compared record whose verdicts differ reads as before.
- 7260366: 0.13: a `credentials` option states whether the devtools requests carry cookies. `MountDevtoolsOptions` (and so `QadiDevtools`' props and `devtoolsMount`' args) takes `credentials?: "omit" | "same-origin" | "include"`, which the mount hands to the decision stream, the diagnostics poll and the on-demand probe alike; `"include"` with the server's `cors: { origins, credentials: true }` is how a dock on another origin authenticates by session cookie. `sourceFromStream` and `fetchDiagnostics` take the same option.

  `fetchDiagnostics` now lays `cache: "no-store"` and `redirect: "manual"` over a `FetchHttpClient.RequestInit` in the caller's context instead of replacing it, so a host's other fields (and its `credentials`) are kept; before, they were dropped from every probe and poll. A `headers` effect that dies answers `Unreachable` instead of ending the probe or freezing the poll. The on-demand mount probes again when `url`, `headers` or `credentials` change during a probe, and reports a throwing `onLoad` to the page's error handler instead of dropping it.

- 81cb9cc: A run with `Slow` or `Timeout` armed always finishes. Under the deterministic clock such a fault used to sleep on a test clock nothing advanced, so the Simulator, the matrix and who-can never ended and `Run` stayed disabled until a reload. The clock now moves to the end of an injected delay without waiting: `Slow` decides with the delay as its virtual duration and `Timeout` fails with the port's typed error. A host port's own timer under the live source still waits its real time, so a healthy port is not timed out. Changing the clock, the source or the armed faults now ends a run in flight.

  `dockText.views.words` gains `virtual`, the words for a virtual duration.

  Upgrade: a hand-built `DockText` adds `views.words.virtual: (millis: number) => string`. Nothing else needs a change.

- ac7578f: **Breaking.** `Diagnostics` has no `questions` field. It is one reading of what the poll samples: `wiring`, `activity`, `hydration` and `portCalls`. The poll never sampled questions, so a reader of `reading.questions` on a sampled reading read `undefined`, and on `mergeReading`'s result read the list a supplied reading carried.

  `DiagnosticsReading.questions` and the dock's Questions tab are unchanged: a list a reading supplies is still listed, and still wins over the dock's `questions` input. Code that read `questions` from a `Diagnostics`, including the reading the dock model's `diagnostics` readout holds, reads it from the `DiagnosticsReading` it supplied or from the dock model's `questions` store.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 7260366: **Breaking.** 0.13: the React dock is replaced by the island. `DevtoolsDock` and `DevtoolsDockProps` are removed from `@qadi/devtools/react`, with no alias; that entry keeps the hooks over the feeds (`useTimeline`, `useTimelineStore`, `useDiagnostics`, the simulation session's hooks) and their types. The dock is now `@qadi/devtools-ui`'s island, and its options are the old props field for field, plus `shell`.

  What reads differently in the dock: its tabs are a `tablist` with arrow keys, and the tab that was "React" is "Guards"; an empty log explains its cause (no source, a refused or stopped stream, a connection being retried, a process with no `DecisionSink`) and its fix, where it said "No decisions to show."; a Services card for a service that is not a port reads "not a port" where it read "never called".

  The headless model gains `connection`, a store of `ConnectionView` (what the source is doing), and the explanation of an empty or failed dock (`DockExplanation`, `explanationText`, `explanationFix`, `explanationAlert`, `StoppedFeed`), the gate-to-decision link (`GateDecisionLink`, `gateDecisionLink`, `gateLinkReason`, `explanationTopOf`, `redecidedGates`, whose memory is held per gate key, `gateKeyOf`, so an Effect UI gate that re-registers under a new instance id when its decision changes still flashes), and makes public the reading names the island paints from: `policyLabel`, `displayOfGateState`, `isLocatable`, `locatableIds`, `heldIndex`, `heldValue`, `HydrationDropsView`, `unwiredHydration`, `readOutcome`, `CallsView`, `CallRow`, `CardTone`, `PortCardRow`, `erasedInputOf`, `grantPath`, `roleSummary`, the stop ledger (`StopLedger`, `announcesStop`, `noStops`, `recordStop`, `stoppedKey`), `DisplayState`, `FAILURE_IS_NOT_A_DENIAL`, `displayOfNodeStatus`, `displayOfVerdict`, `withheldSentence`, `isChanged`, `makeExternalStore` and `ExternalStore`.

  Upgrade: `DevtoolsDock` is gone. Use `mountDevtools` from `@qadi/devtools-ui` on any host, `QadiDevtools` from `@qadi/devtools-ui/react` in React (the same props), or `devtoolsMount` from `@qadi/devtools-ui/effect-ui` in Effect UI. See "0.13: the React dock is replaced by the island" in the upgrade guide, `/docs/reference/upgrading/`.

- 7260366: No dock word is written in place: `dockText` gains two groups, `panels` and `views` (INV-QD-478, ADR-QD-246, ADR-QD-248). `dockText.panels` holds every word the shell, the Log, the Inspector, the Policies, Roles, Services, Guards and Simulator panels and the guard popover spelled in their own source, and `dockText.views` the sentences, labels and accessible names the island's `state/` modules composed (the announcer's, the strip's, the what-if table's, the guard popover's), so a CLI or an MCP server reads the same words as the dock. Each text is the one the dock drew before, moved, except where a correction below says otherwise.

  Corrections the keyboard journeys found: every dock button label reads in sentence case; a matrix cell's accessible name (`matrixText.cellName`) leads with the visible verdict word, `ALLOW` or `DENY`, and an owing allow's duties follow it, so the name contains the label a speech user reads off the screen; the Log's counts line groups thousands as the tab does; and a Log that has heard from its source and holds no decision says it is waiting until the Silent card.

  Upgrade: `dockText.diff.unavailable.full`, the sentence the `Diff` segment's `title` carried, is removed, because the segment now carries its sentence once, by `aria-describedby`; a host that read it reads `dockText.diff.unavailable.visible` instead. Three `cliText.refusals` sentences end with their fix, visible to a script that matches them: `redirected` (`; pass the URL the redirect leads to`), `startup.headersLine` (`; write the line as Name: value, or delete it`) and `startup.headerFlag` (`; pass it as --header 'Name: value'`). `useDiagnosticsStatus`, which no barrel exported, is removed.

  The Log's pause toggle keeps one name: `dockText.log.live` and `dockText.log.paused` are replaced by `dockText.log.pause` (`Pause`), and `aria-pressed` alone says whether the Log is paused.

- 7260366: **Breaking.** 0.13: the dock model explains a decision. Four pure readings of a recorded entry are public, each answering a closed union and each with its sentences beside it, so the dock, a script and a report print the same words, and none of them computes a verdict: every verdict and every re-run is `@qadi/core`'s `evaluate`, through the sealed simulation environment.

  `whyNot(entry)` lists every branch that could have allowed a denial, measured and open ones first, each saying what holds it, with the blockers (a deny row that matched, a negation that held, a deny row that could not be established) kept apart, a bound of fifty branches stating what it left out, and `NotADenial` or `Undisclosed` for an entry that is not one; `whyNotText` words it. `WhyNotSession`, the dock model's new `whyNot` store (`WhyNotState`), runs "Evaluate all branches" and remedy verification one run at a time through `simulate`, calibrated first against a replay of the whole policy and refusing (`CalibrationRefusal`) when it does not reproduce the recorded decision; a remedy is `VerifiedAllow`, `RestsOnUnsupplied` (its answer rests on `fields` the record does not carry, or on what `beyond` names), `DoesNotSuffice` or `CouldNotVerify` (`RemedyResult`, `RemedyReport`, `VerifiedRemedy`, `EvaluateAllOutcome`). `traceView(entry, log)` reads the evaluation and its port calls as `Timed`, `NotRetained` or `NoEvaluation`, `sequenceOf` projects the same value into lanes and messages, and `traceText` words both. `timelineDiff(timeline, a, b, dropped)` lists every question whose decision changed between two marked points, with its own scope (`TimelineDiff`, `PolicyComparison`, `ChangedQuestion`, `dropsBetween`, `timelineDiffText`). `rawRecordJson(entry)` is `encodeSinkRecordString` of the record the sink received, byte for byte, and `erasedText` says what its redaction took out.

  The remedies grant is a probe of a server route: `fetchRemediesGrant` answers `Granted` only for an exact `204` (`RemediesGrant`), `devtoolsServer` takes a `remedies: { permission, policy? }` option that mounts `/__remedies` behind its own permission and the read policy together (in production only when `allowInProduction` names `"remedies"`, and naming it without the option throws), and `DockModel` gains `remediesGrant` and `whyNot` stores and a `remediesGrant` input, absent reading `NotGranted`. A port-call row gains a closed `outcome` (`PortCallOutcome`: `Answered`, or `Failed` with `Error`, `Defect` or `Interrupted` and no error text), and the diagnostics wire carries it.

  `dockText` is the dock's own words (the Changes cards and buttons, the mark and compare labels and reasons, the Raw JSON view's lead and copy results, the page pause's labels and sentences and the trace columns), so the island, a CLI and an MCP server print the same ones.

  `WhyNotState.Running` gains `evaluateAll` and `evaluated`, the plan and last result `Ready` held, so a view paints the same lists through a remedies run; a hand-built `Running` states both.

  Breaking: `PortCallLog.evaluationSpans`, a list of span ids, is now `evaluations`, a list of `EvaluationRow`s (`spanId`, `at`, `durationMillis`, `outcome`), so a remote reading answers the server's calls and no longer `NotCollected` for every server record; `TabId` gains `"changes"` (the dock has eight tabs, `Changes` third); `DockModel` gains the two stores, and a hand-built `DockModel` or a test double gains them too; `TimelineStore` gains the required `live`, a store of the timeline as it has arrived whatever a pause shows (told before the shown one), so a hand-built `TimelineStore` gains it too; and a dock model without the grant computes no remedy: the Simulator's what-if runs with `remedies: false`, and `SimulationSession` gains `setRemedies`, `seededFrom`, `prepared` and `described` (its init gains `remedies`, absent deriving them as before).

  Upgrade: replace `log.evaluationSpans?.includes(id)` with `log.evaluations?.some((row) => row.spanId === id)`; add the `changes` case wherever a `TabId` is matched; and, to show remedies, give `devtoolsServer` a `remedies` option, since without it no `/__remedies` route exists and the dock shows none. A host that never read these needs nothing. See "0.13: the dock explains a decision, and remedies need a grant" in the upgrade guide, `/docs/reference/upgrading/#013-the-dock-explains-a-decision-and-remedies-need-a-grant`.

- 7260366: **Breaking.** One grant concept replaces the remedies grant (ADR-QD-248). `RemediesGrant` and `fetchRemediesGrant` are removed; `Grant`, `Grants`, `grantsOf`, `DevtoolsCapability`, `DEVTOOLS_CAPABILITIES` and `fetchGrant(capability, options)` take their place, and `DockModelInputs.remediesGrant` and the model's `remediesGrant` store are now `grants`, a `Grants` row with one `Grant` per capability (`"remedies"` and `"whoCan"`), each `NotGranted` when absent. The island probes every capability once per poll at its own route, in one fiber, and grants only an exact `204`; a mount with no `url` grants every capability, as it granted remedies, and no mount option grants.

  `devtoolsServer` takes `whoCan` (the who-can grant behind its own permission): `whoCan?: { permission, policy? }` mounts `/__who-can`, an exact empty `204` to a viewer holding both the read permission and the who-can permission (the policy you give replaces that default), the guard's `403` to everyone else. In development it is mounted when the option is given, and in production only when `allowInProduction` names `"whoCan"` as well; naming it without the option throws when the preset is built. The route answers no subjects and computes nothing: who-can is the dock's, over candidates the dock holds.

  Upgrade: read `grants.remedies` where `remediesGrant` was read, pass `grants: grantsOf(() => Grant.Granted())` (or one `Grant` per capability) where you passed `remediesGrant`, and call `fetchGrant("remedies", options)` where you called `fetchRemediesGrant(options)`. Add `whoCan` to `devtoolsServer`'s options to keep who-can (its permission, and the remedies one, must differ from the read permission: equal permissions throw `@qadi/http`'s `DevtoolsPermissionShared` when the preset is built), and the `whoCan` case wherever `DevtoolsRoute` (from `@qadi/http`) is matched, as `allowInProduction` now accepts it. A host that does not use who-can needs nothing.

  **Breaking.** The dock model gains the matrix (ADR-QD-248). `DockModel` gains a `matrix` member (a `MatrixSession`) and `DockModelInputs` gains an optional `subjects` (a `SubjectDirectory`, the host's list of subjects, read only once the who-can grant is held); `configure` reads one input more, and the model holds one store more, so its `ModelBounds` gain a `matrix` row and a `candidates` row. `TabId` gains `"access"` after `"pins"`, and `DockText` gains the `access`, `matrix` and `whoCan` label groups. `@qadi/devtools` also exports the names to ask and read a matrix without the dock: `accessMatrix`, `matrixPlan`, `candidatesOf`, `candidateKeyOf`, `subjectsByActions`, `fieldsBySubjects`, `matrixText`, `staleReasonsOf`, `NotRunCell`, `GridCell` and their types.

  A stopped run draws its whole grid: `SubjectsByActions.rows[].cells` are `GridCell`s (`MatrixCell | NotRunCell`), the cells a stopped run never reached being `NotRunCell.NotRun()` (no verdict, nothing to explain), and `FieldCell` gains a `NotRun` member for them. Candidates are unique by construction: `candidatesOf` keeps an equal typed subject (`Equal.equals` on the whole subject) once, gives a typed subject that shares an id with an earlier, different one an `ordinal` (`CandidateSubject.Typed.ordinal`, absent on the first of an id), and `candidateKeyOf(candidate)` is the key every lookup goes by, so two typed subjects with one id are two keys. A result's `MeasuredUnder` holds the `catalogue` it read, not a hash (`catalogueHash` is gone), and staleness compares it, and the candidates' whole subjects, with `Equal`: a typed or directory subject changed under its id marks a held result stale. `SimulationSession.seedFrom` takes an optional `capture`, the answers a `Snapshot` cell was measured on, so `Open in Simulator` re-runs on the snapshot the cell read. `dockText` gains `fields`, the chip editors' accessible names (`add`, `remove`), which every panel reads.

  Upgrade: a switch over `FieldCell` gains a `NotRun` arm, a reader of `SubjectsByActions` handles `NotRunCell` (or reads through `fieldsBySubjects`), a `MeasuredUnder` you build gives `catalogue` where it gave `catalogueHash`, a hand-built `DockText` gains `fields`, a lookup keyed by a candidate's subject id goes by `candidateKeyOf(candidate)`, and a `seedFrom` call may pass `capture`. A hand-built `DockModel` or a test double of one gains `matrix`, a `ModelBounds` you build gains `matrix` and `candidates`, and a table you key by `TabId` or a `DockText` you build gains its `access` row or group; a host that only mounts the dock needs nothing. Pass `subjects` to `configure` to let the matrix and who-can name your subjects; without it they offer the declared roles, no role and the subjects the viewer types.

  **Breaking.** The dock model gains who-can (ADR-QD-248). `DockModel` gains a `whoCan` member (a `WhoCanSession`), asking the matrix's question of the same candidates under the who-can grant and answering three lists, never a total, so its `ModelBounds` gain a `whoCan` row; without the grant it runs nothing and holds nothing, and a withdrawal drops its answer. `@qadi/devtools` exports `whoCan`, `whoCanPlan`, `whoCanText`, `wayIn`, `whyNotOf` and the who-can types.

  Upgrade: a hand-built `DockModel` or a test double of one gains `whoCan`, and a `ModelBounds` you build gains `whoCan`; a host that only mounts the dock needs nothing.

  **Breaking.** The dock model gains port faults (ADR-QD-248). `DockModel` gains a `faults` member (a `FaultsSession`), the one list of armed faults, at most one per port, that the matrix, who-can and the Simulator read, so its `ModelBounds` gain a `faults` row. A result records the faults it ran under in `MeasuredUnder.faults`, `StaleReason` gains `"faults"` and `WhoCanLimit` gains `FaultsActive`, so a faulted answer is never read as a real one; the Simulator's question gains `faults`, and `Slow` under a `Live` source is refused with the model's sentence. Pins, the policy diff, impact replay, an exported test, why-not's evaluate-all and a remedy verification take no faults. `@qadi/devtools` exports `PortFault`, `FaultSet`, `InjectedFault`, `SlowNeedsAnAnswer`, `applyFaults`, `faultApplies`, `faultsText` and the `FaultsSession` and `FaultsText` types.

  Upgrade: a hand-built `DockModel` or a test double of one gains `faults`, a `ModelBounds` you build gains `faults`, a `MeasuredUnder` you build gains `faults` (`NO_FAULTS` is not exported; build an empty `HashMap`), and a switch over `StaleReason` or `WhoCanLimit` gains its new member; a host that only mounts the dock needs nothing.

  **Breaking.** The dock model gains the sandbox's lane (ADR-QD-248). `DockModel` gains a `sandboxLane` member (a `SandboxLane`), the one store the sandbox's decisions reach, each with the origin it was decided under, bounded at 500 and read by no traffic consumer, so its `ModelBounds` gain a `sandboxLane` row. `@qadi/devtools` exports `sandboxLayer`, which decides a guard from fixtures or a snapshot in the sealed environment with the lane's sink and a cache that holds the questions the viewer held, `Sandbox`, `SandboxSource` (no `Live` member), `Hold`, `Holds`, `SandboxOrigin`, `SandboxLane`, `SandboxLaneEntry`, and the sandbox's words, `sandboxText` and `SandboxText`.

  Upgrade: a hand-built `DockModel` or a test double of one gains `sandboxLane`, and a `ModelBounds` you build gains `sandboxLane`; a host that only mounts the dock needs nothing.

  `@qadi/devtools` also exports `listHolds(holds, registered)`: the held keys of a sandbox in the order the guards registered, then any held key no guard has registered, by key, so a dock lists holds without ordering them itself. Nothing existing changes.

  `@qadi/devtools` also exports `candidateSubjectOf(candidate)`: the one `AuthSubject` a `CandidateSubject` stands for, the mapping the matrix, who-can and the Simulator already decide by, so a dock hands a binding the subject it evaluated. Nothing existing changes.

  **Breaking.** `TabId` gains `"sandbox"` between `"access"` and `"questions"`, so the closed union has eleven members, and `dockText` gains a `sandbox` block (the tab, `Start sandbox`, `Reset sandbox`, the segment labels) while `sandboxText.tab` gains `startRefusedNoBinding`, `subjectRefused` and `keyNotMinted`. Upgrade: a table keyed by `TabId` gains its `sandbox` row and an exhaustive match over it an arm; a hand-built `DockText` or `SandboxText` gains the members; a test that counts the dock's tabs expects eleven.

  `rawRecordJson`'s parameter is wider: it takes a `TimelineEntry` or a `SandboxLaneEntry` (and nothing else), and a lane entry's copy names the sandbox it was decided under. A call that passed a `TimelineEntry` compiles and answers as before. Summary of the dock model's stores this release adds or renames: `grants` (renamed from `remediesGrant`), `matrix`, `whoCan`, `faults` and `sandboxLane`, with a `ModelBounds` row each (and `candidates`); `RemediesGrant` and `fetchRemediesGrant` are removed.

- ac7578f: **Breaking.** The feeds and the dock model take their inputs only through `configure`, and `configure` changes nothing when no input moved. Eight changes:

  - `makeTimelineFeed`, `makeDiagnosticsFeed` and `makeGatesFeed` take no argument. A host that passed inputs builds the feed bare and calls `configure` with them; a bare feed is the feed built with `{}` (for the diagnostics feed, `undefined`, which is off), and `configure(inputs)` after it reaches what building with `inputs` reached.
  - A `configure` in which no input moved changes nothing: it publishes nothing, restarts nothing and reads no host code, so a registry's `instances()`, a questions thunk and a source are each read only when their input moved. The dock is configured on every host commit and so reads nothing a host did not move.
  - An omitted input and one holding `undefined` are one input, and a capacity is compared by the bound it means, so an omitted capacity and `DEFAULT_TIMELINE_CAPACITY` are equal.
  - A failed gate-registry watch is retried by any `configure`. A registry that mends without announcing stays `Failed` until it announces, until a tick whose questions changed joins it, or until a `configure` moves an input; a `configure` that moves nothing does not read it, where any `configure` read it before.
  - A reader subscribed to a feed or to the dock before its first `configure` hears that `configure`'s publishes, where a feed built with its inputs published nothing to anyone. A headless host configures a feed before it subscribes; `useTimeline`, `useDiagnostics` and `DevtoolsDock` configure before they publish, so a component sees none of them.
  - `DiagnosticsOptions` accepts `undefined` for each of `layer`, `collector` and `intervalMillis`, so a host that forwards an optional value needs no conditional spread.
  - `DevtoolsDockProps` is the dock model's eight inputs plus its two host props, `unknownParents` and `onInvalidate`, each accepting `undefined`; the dock's inputs are declared once and the hook's separate, package-private input type is deleted.
  - `makeSimulationSession` and `useSimulationSession` are unchanged: the session has no `configure`, and its input is read once when it is built.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 2716def: **Breaking.** The root's headless interface is the three feeds, `makeTimelineFeed`, `makeDiagnosticsFeed` and `makeGatesFeed`, each built in a scope. `makeTimelineStore`, `runSource`, `makeDiagnosticsStore`, `runDiagnostics`, `noDiagnostics` and the `DiagnosticsStore` type are no longer importable. `DiagnosticsDockOptions` is `DiagnosticsOptions` on both entries, it is not generic, and it takes `intervalMillis` where it took a `schedule`. A hand-fed timeline is `makeTimelineFeed()` and its `accept`. A stop's `reason` is a `Cause.pretty` trace and must not cross a trust boundary.

  A shell without React now gets the stop detection the runners lacked: each feed states when it has stopped, with a restart, and the dock reads the same feeds. A `configure` on a feed whose scope has closed does nothing, on the timeline feed as on the other two.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 0f96ec5: **Breaking.** `sourceFromEventSource`'s `onMalformed(frame, refusal)` receives `@qadi/core`'s `DecodeRefusal` as decoded, not a word. Each word maps to a tag:

  - `not-json` → `NotJson`
  - `too-deep` → `TooDeep`
  - `not-a-record` → `Malformed`
  - `unsupported-version` → `UnsupportedVersion`
  - `inconsistent` → `Inconsistent`

  `not-a-record` named both a bare record and a record the wire does not describe; both are now `Malformed`. A bare record's `message` is the decoder's own, a missing `environment`, and a record the wire does not describe carries the record decoder's. Match on `refusal._tag`, or show `describeDecodeRefusal(refusal)`.

  **Breaking.** `MalformedReason` is removed, with no alias. The default warning keeps its message, `qadi/devtools: a frame was not a decision record`, and is annotated `qadi.refusal` (the tag) instead of `qadi.reason`; a log query filtering on `qadi.reason` filters on `qadi.refusal` by tag.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 7260366: **Breaking.** The dock model is public, incremental, batched and bounded, and its inputs are checked.

  `GateInstanceLike` and `GateRegistryLike` are removed: the dock reads `@qadi/core`'s `GateRegistry` and `GateInstance`, so a host passes `atoms.gates` or the feed's `gates` as before and nothing else needs importing. `QuestionsSnapshot` gains a required `groups` (the live guards grouped by `gateKeyOf`, so an Effect UI gate joins the React guard that asks the same question, an unkeyable guard is listed alone and a hash collision is flagged, never merged silently).

  A backlog or a live chunk now publishes once: `TimelineStore.acceptMany(records)` folds a batch in one pass, a subscriber is told once for a 5,000-record backlog, and a listener that throws on a batch ends the read with the whole batch already in the snapshot where it used to end it after the first record. `questionsIntervalMillis` and the diagnostics `intervalMillis` must be an integer from `MIN_INTERVAL_MILLIS` (1) to `MAX_INTERVAL_MILLIS` (600000) or absent; anything else throws at `configure` before anything moves.

  New: `makeDockModel(options?)` and every type its members name (`DockModelOptions`, `DockSnapshot`, `LensSession`, `LensSnapshot`, `GateGroup`, `GatesView`, `QuestionsView` and the rest of the list in the package's overview), so a host builds the model in a `Scope` and drives it with `configure` with nothing rendered. `makeTimelineFeed` and `makeDockModel` take `{ nextFrame }`, an effect that completes at the host's next frame: absent, a chunk is folded as it arrives; present, live records wait in a pending batch bounded at the timeline's capacity and fold once per frame. `DockModel.drops` states what the read lost by stage (`serverQueue`, `disconnectGap`, `clientRing`, `backgrounded`) with `dropTotal` and `describeDrops`, an unknown stage never reading as zero, and the dock shows it beside the stop notice only when something was lost. `DockModel.bounds` states each store's bound and how full it is (`Ring`, `Mirror` or `Fixed`).

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 7260366: **Breaking.** The dock model does policy work. Five readings are public, each answering a closed union with its sentences beside it (`pinsText`, `exportTestText`, `policyDiffText`, `impactReplayText`, `coverageText`), so the dock, a script and a report print the same words, and none of them computes a verdict: every verdict and every re-run is `@qadi/core`'s `evaluate`, through `simulate` under `Fixtures`, so none reaches a host's port, sink or cache.

  Pins. A `Pin` is a question the Simulator could run plus its origin: the question as data, the policy as a name and the hash it was pinned at (only when the catalogue declares it, resolved through the declared policies for its badge, its replay and its export) or as an inline body, an optional `Allow` or `Deny` expectation, and nothing a run captured. `PinSession` is the dock model's new `pins` store (`PinRow`, `PinsSnapshot`, `PinBadge`, `PinTally`, `PinExpectation`, `PinAssertion`, `PinOrigin`, `PinPolicy`, `PinUnresolvedReason`), bounded at 200. `PinWire` is the one codec of a pin; `decodeStoredPins` is the only reader of the stored list (`PinStorageRead`: `Empty`, `Stored`, `Unreadable`, `Unavailable`, never throwing, a refused value never written over) and `encodeStoredPins` its writer; `PinStorage`, `PinStorageMode` and `PinStorageRefusal` describe the store a host may supply, whose `changed(listener)` is how it tells the session that the page's value moved (another tab's write), so the session adopts that list and never writes over one it has not seen. A pin's id is an integer from 1 to 2^52, and a stored list that repeats an id is refused whole.

  Export. `exportTest(source, options?)` writes a question as an `@effect/vitest` file in this repository's own style (`ExportSource`: `Decision`, `Pin`, `Pins`; `ExportedTest`: `Exported` or `NotExportable`, with `ExportPlaceholder`, `ExportTestOptions`, `TestExportCatalog`, `NotExportableReason`). A value a redaction erased or a replay could not seed is a named stand-in, and a case whose question the dock's own run does not give the asserted outcome for is written `it.effect.skip`, as is an unasserted pin whose question does not end in a decision.

  The diff. `policyDiff(loaded, draft, questions, options?)` lists the widenings, narrowings and failures of a draft over a stated set of questions, each row one branch with the subjects it reaches (`AffectedSubject`) and one witness, which is the question that was built and run, named by one phrase (`policyDiffText.subject`: `omar without role editor`, `omar with role reader`, `any subject holding role contractor`). It states what it cannot say as a closed `DiffLimit` list shown with every result, and never says there is no new access. `policyDiffPlan` states the cost first, `PolicyDiffSession` and `PolicyDiffState` run it chunked and cancellable, and `DiffBase`, `DiffQuestion`, `DiffRow`, `DiffFailure`, `StructuralChange` and the rest name its parts. A strengthened question (a subject granted a role it lacks) exists only under the remedies grant. An earlier revision is the one first seen earlier (`PolicySighting.firstAt`), a result survives a change to the questions it asked and is marked `stale` with how many changed (a change to the draft, the base, the revision or the grant drops it), and Stop keeps and classifies the pairs that finished.

  Coverage. The dock model's `coverage` store counts which nodes recorded decisions reached, per policy revision and within a stated bound (`Coverage`, `RevisionCoverage`, `NodeCoverage`, `CoverageSource`, `CoverageStore`), and `neverAsked(coverage, roles)` lists the declared permissions and roles no reached leaf named (`NeverAsked`). It counts a record once, when the timeline's fold admitted it, keeps what its reads lost in `lost`, and says a draft serves no decisions.

  Replay. `impactReplay(draft, plan, options?)` asks how a draft would have answered the decisions the timeline holds (`impactReplayPlan`, `replaySeed`, `ImpactReplayReport`, `ReplayResult`, `ReplaySeed`, `UnreplayableReason`, `ImpactReplaySession`, `ImpactReplayState`). It calibrates each record first and runs the draft only on a record whose recorded leaves reproduce the recorded decision. Its reach is measured and is not total: every denied `HasRelationship` and `HasActed` record and every `HasNotActed` record does not reproduce and reads `Unreplayable` with a reason, never an answer, and an allowed `HasRelationship` or `HasActed` record is answered; the report always states how many records it replayed of how many, counting only the records the draft was compared on.

  `dockText` gains the groups `pins`, `exportTest`, `diff`, `replay` and `coverage`, and the text modules gain the sentences the dock's announcements and views use (`pinsText.unseededParts` and `announce.pinnedFromWithheld`, `exportTestText.failed`, `policyDiffText.stale`, `impactReplayText.cancelledAnnouncement` and `finishedAnnouncement`, `coverageText.draft`, `dockText.pins.reasons.notOpenable`).

  Breaking: `TabId` gains `"pins"` (the dock has nine tabs); `ExplorerView` gains `"Diff"`; `DockModel` gains `pins`, `policyDiff`, `impactReplay`, `coverage` and a `declared` reading, and a hand-built `DockModel` or a test double gains them too; `ModelBounds` gains the rows `pins`, `policyDiff`, `impactReplay`, `coverage`, `storedPins` and `coverageNodes`; `DockModelOptions` gains `pinStorage` (absent, pins are kept in memory); `DockText` gains the five groups; `PinStorage` requires `changed`; `PolicySighting` gains `firstAt`; `Coverage`'s two readings gain `lost`; `PolicyDiffState.Done` and `Cancelled` gain `stale`; `ImpactReplayText.summary` takes `calibrated`, and `ReplayedParts.window` is `windows`; and `ImpactReplayReport.window` and `ReplayEnvironment.replayed` now count the records the draft was compared on.

  Upgrade: add the `pins` case wherever a `TabId` is matched and the `Diff` case wherever an `ExplorerView` is matched; give a hand-built `DockModel` or a double the new members (a store is a `ReadableStore` plus its commands), a hand-built `ModelBounds` its six rows, and a hand-built `DockText` its five groups, a `PinStorage` of your own a `changed` (a store only this session writes returns `() => () => undefined`), a hand-built `PolicySighting`, `Coverage` or `PolicyDiffState` its new members, and a caller of `impactReplayText.summary` or `scope.replayed` the new arguments; and, to keep pins beyond the dock's life, hand `makeDockModel` a `pinStorage` (the island does, so a host mounting it needs nothing). A host that never matched these needs nothing.

- 2716def: **Breaking.** `PortActivity.port` is now `PortName`, `@qadi/core`'s union of the registry's ports, not `string`. `portActivity` reads one entry per registry port, so a word written to a port metric outside the registry is no longer reported, and a misspelt port is a compile error.

  The Services panel's cards are now computed by the dock model, and every word, `data-testid` and attribute on the tab is unchanged.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 7260366: A record's port calls join its decision by span, and the diagnostics reading has a wire. A `PortCall` row gains `traceId`, `spanId` and `parentSpanId`, and `callsOf(record, log)` answers `RecordCalls`: `Calls{ calls }` or `NotRetained{ reason }`, with `reason` one of `CacheHit`, `Coalesced`, `Evicted` or `NotCollected`. An empty list of calls now appears only when the collector saw the evaluation and it asked no port, so a cache hit, a coalesced waiter or an evicted record reads "calls not retained" and not "made none". The collector keeps `DEFAULT_PORT_CALL_CAPACITY` (200) calls against the log's 500 records, and a record past that reads `Evicted`.

  `DiagnosticsWire`, `makeDiagnosticsRead` and `decodeDiagnostics` are the diagnostics route's two ends: the read projects each port-call row by the audience's `Redaction` before it is encoded and sends a failed wiring build as `Failed` with no text, and the client decodes through `@qadi/core`'s `untrustedDecoder`, refusing an undeclared key as a typed `Result`, never a throw. `SourceRead` gains `dropped`, read from `@qadi/core`'s `DroppedRecords`. Additive: the timeline and the dock read as before.

- 2716def: **Breaking.** `questions` is no longer a field of `DiagnosticsDockOptions` (the dock's `diagnostics` prop and `useDiagnostics`) or of `DiagnosticsOptions` (`runDiagnostics`). It is `DevtoolsDock`'s own `questions` prop, beside `gates`, read on its own cadence. A host that wrote `diagnostics={{ …, questions }}` writes `questions={…}`.

  A questions input that throws is now stated in the React panel ("The questions handed to the dock threw, so what has been asked cannot be shown: …") and the diagnostics poll keeps running, where before it stopped and every tab's reading froze. `DiagnosticsReading.questions`, for a reading taken elsewhere, is unchanged. With `@qadi/react`'s feed, `<DevtoolsDock {...feed} />` needs no edit.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 9c85c38: **Breaking.** The dock's questions have their own cadence, `questionsIntervalMillis`, which defaults to the new `DEFAULT_QUESTIONS_INTERVAL_MILLIS` (two seconds). `diagnostics.intervalMillis` no longer paces them, so a host that set it to pace its questions sets `questionsIntervalMillis` instead; a host that set it to pace the poll changes nothing.

  The Questions tab now shows the questions while the diagnostics poll is starting, and after the poll stopped before its first sample, where before it showed nothing: the gates feed alone reads what has been asked.

  Additive: `GatesFeedInputs.supplied`, a list of questions asked elsewhere that wins over `questions`, whose thunk is then neither read nor ticked, and `DEFAULT_QUESTIONS_INTERVAL_MILLIS`.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 7260366: 0.13: the server half of devtools is one call. `@qadi/devtools/server` is a new entry point, with `devtoolsServer(options)` and its types `DevtoolsServerOptions`, `DevtoolsDeployment` and `DevtoolsServer`. It returns `{ layer, routes, ingest }` synchronously: one decision log and one port-call collector, made once per call and shared by `layer` (the log's `DecisionSink` and the collector's tracer) and `routes` (the guarded stream, backlog, permission-registry and diagnostics routes). `redact`, `permission` and `deployment` are required with no default, and `deployment: "production"` does not compile without a non-empty `allowInProduction`, which names the only routes a production server mounts (the rest answer 404; a named route still answers 403 to a reader without the permission). An untyped caller's bad option throws an `Error` at the call that names the field. `@qadi/http` becomes an optional peer dependency, used only by `./server`, so a headless consumer's graph does not hold it.

  `fetchDiagnostics`, `FetchDiagnosticsOptions` and `RemoteDiagnostics` read the diagnostics route with one request and answer a closed union (`Read`, `Refused { status }`, `Unreachable`); it never fails in its error channel. The diagnostics wire gains two optional keys, `environment` and `epoch`, written both or neither, so a reading names the log it came from and the dock's foreign-log case is exact: a reading from another process is named by that process's label, and the baseline is retaken when the epoch changes. A body without the keys decodes as before.

  Upgrade: nothing breaks. A server that built `makeDecisionLog` and `devtoolsRoutes` by hand keeps working, and may be replaced by `devtoolsServer`. See "0.13: devtools in two calls, and the dock loads on demand in production" in the upgrade guide, `/docs/reference/upgrading/`.

- 7260366: **Breaking.** `sourceFromEventSource` and `DecisionEventSource` are removed; `sourceFromStream` replaces them. `EventSource` cannot send an `Authorization` header and reports a refusal and a dropped connection as the same silent `error`, so a viewer could not tell "you were refused" from "the network blinked" and a token had nowhere to go but the URL. `sourceFromStream({ url, httpClient })` fetches through the host's `HttpClient` layer (`FetchHttpClient.layer` in a browser, so the model stays runtime-neutral), reads the frames with `effect/encoding/Sse` and decodes them through `@qadi/core`'s `decodeDecisionStream`, so the prelude, `syncTimeout`, `capacity` and merge semantics are the old source's.

  `headers` is an `Effect` of `Headers.Input`, run once per connection attempt so a refreshed token is used on the next attempt; a token never goes in the URL. Cookies for a cross-origin stream go through `FetchHttpClient.RequestInit`'s `credentials: "include"`, which covers every case `EventSource` did. A construction refusal is now prefixed `sourceFromStream:`, and `onMalformed` still receives `(frame, refusal)`. The read gains `connections`, each a `SourceConnection` whose `current` and `changes` are a `SourceState`: `Connecting`, `Connected`, `Refused{ status }` (terminal and never retried: 401, 403 and every other 4xx but 408 and 429) or `Disconnected{ cause }` (retried with a capped, jittered backoff and `Last-Event-ID`: 408, 429, 5xx and network errors), so a status strip can be a total match over it.

  Replace `sourceFromEventSource({ url })` with `sourceFromStream({ url, httpClient: FetchHttpClient.layer })`; the examples and the website do. See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 2716def: **Breaking.** `ingest(timeline, stored)` takes `@qadi/core`'s `StoredRecord` envelope, and a `Source`'s backlog and live stream carry envelopes, so code that built a flat record for them builds `new StoredRecord({ environment, record })` instead. The timeline's rows and `entryKey` are unchanged.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- ac7578f: **Breaking.** A timeline store owns its capacity, so the store a host holds is the one the read feeds, and a refused capacity changes nothing. Eight changes:

  - `TimelineStore` gains the required `resize(capacity): boolean`, so an object a host writes as a `TimelineStore`, a test double or a wrapper, needs one. It answers `false` and changes nothing for the capacity the store already holds, throws before anything moves for a capacity the timeline refuses, and for any other capacity empties the timeline at the new bound, releases a pause, publishes once and answers `true`.
  - `feed.timeline` is the feed's one store for the feed's life, and a capacity change is that store's `resize`. A subscription on `feed.timeline` survives a capacity change and hears the emptied timeline, where the feed handed out a forwarder over a store it replaced.
  - An omitted capacity and `DEFAULT_TIMELINE_CAPACITY` are one bound, so moving between them keeps the timeline and reads nothing again.
  - A capacity the timeline refuses (a negative number, a fraction, `NaN`, an infinity, a string or a bigint) throws from `configure` before the inputs, the timeline or the read move, so a later `configure` compares with the inputs the feed held and a `restart` reads the source the feed held.
  - The dock applies a `capacity` whole or not at all. A refused one throws before any other input moves, and what a timeline listener throws on a capacity change is rethrown once the catalogue, roles, ports, gates, diagnostics and shown reading are applied.
  - A zero-capacity timeline returns the identical timeline for a record it cannot keep, so its store notifies no subscriber and the feed tells its timeline listeners nothing for it.
  - `useTimelineStore` follows a changed `capacity`: it empties the same store at the new bound, releases a pause and keeps the store, and a re-render with the same capacity keeps its entries.
  - `clear` empties the store at the capacity it holds, which is the one it was last resized to.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 81cb9cc: **Breaking.** Why not states only what the record and your input support, and points only at a way in that exists.

  A record names its subject by id only, so "Evaluate all branches" now reads a leaf over roles, permissions, attributes, relationships, history or signatures that nobody supplied as not measured: it names the field, which is yours to supply in the Simulator. Under a `Live` or `Snapshot` source a custom predicate needs the subject's roles, permissions and attributes listed. A field listed and left empty is an answer of none, and `FieldView.emptied` says so.

  A blocker leads the why-not summary and the guard's closest line only when it holds every branch. Otherwise the first open branch leads and the summary says how many more are blocked. Each branch says what holds it (`WhyNotBranch.blockedBy`), through nested alternatives and by each table's own combining, and `Denied.omittedBlocked` counts the held ones among the branches the bound left out. No distance is said beside a held denial.

  A remedy is verified, or said not to suffice, only when nothing outside the form could turn its answer: `RemedyResult` gains `RestsOnUnsupplied { verdict, fields, beyond }`. `fields` names what the record does not carry and you could supply; `beyond` what no field holds: `RoleGrants` ("with role X" adds the name only), `DerivedRelationships` and `PredicateInputs`. Under a `Live` or `Snapshot` source the relationship, event or signature a remedy adds is answered before your own port, so the edit is run. A negation is named with what it negates, and a record a server reduced says what it lacks instead of listing fields to supply.

  `EvaluateAllOutcome.Evaluated` gains `unsupplied`, a list of `{ path, label, fields }`; `InspectNode` gains `precedence`; `whyNotText` gains `notSupplied`, `closest`, `blockedBy` and `part`; and `dockText` gains `views.guards.closestBlockedBy` and `fields.none`.

  Upgrade: a hand-built `Evaluated` states `unsupplied` (an empty list is the old reading), a hand-built `WhyNotBranch` adds `blockedBy` (empty for an open branch), a hand-built `InspectNode` adds `precedence`, a hand-built `FieldView` adds `emptied`, a hand-built `WhyNotText` adds `notSupplied`, `closest`, `blockedBy` and `part`, a hand-built `RestsOnUnsupplied` states `fields` and `beyond`, a hand-built `DockText` adds `views.guards.closestBlockedBy: (blocker: string) => string` and `fields.none`, and an exhaustive match over `RemedyResult` adds `RestsOnUnsupplied`. Spread `whyNotText` or `dockText` where you have no words of your own.

- 4451011: **Breaking.** `DevtoolsDock`'s `gates` prop takes the gate registry (`@qadi/core`'s `GateRegistry`: `instances()` and `subscribe()`), usually `atoms.gates` or the feed's `gates`, where it took an array of instances. An array no longer compiles. The dock subscribes to the registry in its own scope for as long as it is mounted, and pairs each asked question with the guards asking it at one moment, so a host no longer re-renders to feed the dock.

  The dock reads core's registry type directly, so `@qadi/devtools` declares no structural copy of it. The React panel's message for a missing registry now names `atoms.gates`: "Pass gates — usually atoms.gates, from @qadi/react — to list who is asking."

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

### Patch Changes

- b8f5cb8: Documentation only. The feed input types say to memoise each input, since each is compared by identity. The React README warns against wrapping Qadi's atoms in `@effect/atom-react`'s `RegistryProvider` under `<Activity>`. The port key walk states its one residual exactly. No behaviour changes.
- e95a349: **Breaking.** `KeyRefusal` gains `TooLarge`, with the `path` where the walk was and the `limit` it passed, and `describeKeyRefusal` writes it as "<where>: too large to key within <limit> code units"; an exhaustive match over `KeyRefusal` stops compiling until the arm is added.

  Every port's request key now walks under a bound of 262,144 UTF-16 code units, four times the decision cache's question bound, so a request whose text would pass it is refused in time proportional to the bound. It used to be keyed in full or, for a value whose size lies (a proxy claiming 2^32 - 1 elements, an endless `Set`), abort the process. Two host values stay outside that promise, each named in the upgrade guide: a proxy that fabricates millions of own keys can still exhaust a small heap, and a deep nest of `Set`s or `Map`s takes time in proportion to its depth. Within the bound, plain data keys to the same text as before. A host value that is not plain data, such as one that answers differently on different reads, may now key or refuse differently: a `Date` whose `getTime` or `toISOString` disagrees with its own time is refused as unkeyable; an array whose `length` is a bigint rather than a number is refused as unreadable; a `Map` whose iterator yields an entry that is not a key and value pair is refused as unreadable; a `Set` or `Map` whose size disagrees with its members, the number its iterator yields, is refused as unkeyable; and a proxy whose list of own keys changes from one listing to the next is keyed by the one list it gives first. A custom predicate's key reads its subject inside the same guard, so a subject whose getter throws is refused as unreadable instead of throwing.

  A history fixture and a scripted or tabled double fail a refused request with the port's own typed error carrying the sentence, never a default answer. Devtools capture serves the live port and records nothing for it, and a replay of such a request fails naming the refusal. The devtools patch is its comments naming the new refusal.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- b8f5cb8: `decodeDecisionStream` and `sourceFromStream` throw at the call for a `syncTimeout` that is not a finite, non-negative duration. An infinite wait held every prelude frame while a server never sent `synced`. Zero is still accepted.
- 631a15e: `@qadi/core` exports `thrownName`, a caught value's name or type for a log line: an `Error`'s `name` when it is an identifier of at most 64 characters, otherwise the value's `typeof`, and `unknown` where reading either throws. It never returns any part of a message and never throws. `@qadi/devtools`' source reads it in place of its own copy, with the same names.
- 7260366: **Breaking.** The sink wire is version 1, read alone. `WIRE_VERSION` is `1` and `WIRE_VERSIONS` is `[1]`, typed `readonly [1]`; `encodeSinkRecord`, `decodeSinkRecord`, `decodeStoredRecord`, `@qadi/audit`'s `decodeAuditEntry` and `@qadi/devtools`' source write and read that one version. Every other version, 2, 3 and 4 included, and a record with no `version`, is refused as `UnsupportedVersion` carrying `supported: [1]`. A record written by any earlier build, an audit row included, is not readable, which is acceptable because Qadi is pre-release and nothing durable has been stored at an earlier version; a reader of this release that meets one refuses it by its version, loudly, and does not guess.

  Version 1 is the shape the wire has now: a record's outcome is one tagged value (`Decided`, `Failed` or `Withheld`), a trace may carry the optional `undetermined` mark, and a record may carry the optional `traceId`, `spanId`, `policyRef` and `erased` keys. It states `erased` because a redacted record's resource and text positions mean something different from an original's, and a reader that ignored the key would show a redacted record as the original; ADR-QD-096's rule for the future stands, so a change to the content a record carries needs a new version.

  `WIRE_VERSIONS`'s type narrows from `ReadonlyArray<2>` to `readonly [1]`. Replace a literal `2` or `3` in a `supported` check or a pinned fixture with `1`, re-encode any stored record with this release's `encodeSinkRecord`, and upgrade every reader before a writer reaches it. See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- e95a349: `decodeDecisionStream` and `sourceFromStream` take an optional `capacity`, defaulting to `DEFAULT_LOG_CAPACITY` (500), the server's own bound. A reader's live half is a sliding queue of that many live frames, so a reader more than `capacity` live frames behind loses the oldest it has not pulled, silently, as the server's subscription does. The backlog sent before `synced` is never truncated: when `synced` arrives within `syncTimeout` the backlog arrives whole; when it does not, there is no backlog, and its frames arrive live under the same bound.

  A `capacity` that is not a positive integer (zero, negative, fractional, `NaN`, `Infinity`) throws when `decodeDecisionStream` is called or when `sourceFromStream` builds its source, never inside the stream.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 2716def: A listener that throws on the emptied timeline a `configure` with a new `capacity` publishes no longer stops the timeline being refilled: the read starts, from the same source or a new one, and what the listener threw is rethrown once the read has started. If the timeline was `Stopped` and a status listener also throws on the `Reading` that read publishes, that throw escapes instead, replaces the timeline listener's, and no read is started.
- 5784bbd: A capture keeps a broken port's own text, the cause it reported or, for a custom predicate, its reason, so a failing custom predicate is captured and replayed with its reason where it carried the predicate's name; a failure with no text of its own is captured with an empty message, not its error's tag; a cause that cannot be described is captured with `a value that could not be described` (it was captured as nothing, or as the old angle-bracketed words). The timeline and diagnostics feeds, the diagnostics wiring read and the policy explorer render a run's cause with `causeMessage`, so a run that dies with a value that cannot be rendered is stated as stopped or failed with those words instead of leaving the panel on its last reading, and the explorer shows those words instead of throwing; a throw the gates feed cannot render reads as those words, not a sentence of its own.
- ac7578f: The dock applies every input whatever a host listener on any of its stores throws, on `configure` and on each record the timeline accepts (a throw a listener makes on a record still ends the read that handed it over, and the timeline status says `Stopped`): the timeline, the sightings rail, the roles, the simulation's ports, the gates, the diagnostics and the shown reading are each applied, and what the listeners threw is rethrown after the last step, one value as itself and several as one `AggregateError` in step order, where a step whose own listeners threw more than once contributes one nested `AggregateError`, never flattened. A listener that throws on a status that announces work no longer keeps the work from starting: the timeline read, the diagnostics poll and the simulation run start, and the throw is rethrown once they have. The timeline feed's `configure` with a new `capacity` rethrows a timeline listener's throw and a status listener's throw on the `Reading` as one `AggregateError`, the timeline's first, where a status throw used to replace the timeline listener's and leave no read started. No export changes.
- 184fcf2: No export changes. The devtools feeds' configure prologue holds each feed's inputs and is the one place they are written, one writer publishes a two-part snapshot only when a part moved, and the gates feed keeps each source's previous failure in one memo.
- 4451011: The wiring report and the services panel read whether a port is defaulted from `@qadi/core`'s `isPortDefault`, not from the port's name. A wrapper that spreads a default now reads defaulted whatever it is called, and one that builds a fresh object reads as a real adapter even when its name starts with a default's. The panel's wording is unchanged.
- 2716def: A feed listener that throws no longer stops the others: every listener is called, and then what they threw is rethrown, one value as itself and several as one `AggregateError`.
- 184fcf2: No export changes. RegistryRead, AskedRead and GatesSnapshot are declared beside the gates join, which reads them directly; their names, kinds and import path from the package root are unchanged.
- ac7578f: The React panel's highlight lens behaves differently in seven ways. No export changes: the lens session and the panel's props are package-private.

  - A pick is kept when the reader leaves the React panel and comes back. Its row is marked again on the return, with no second scroll, where the pick was forgotten on every tab round trip.
  - A picked row scrolls into view once per pick, when the pick is made, and not again when the panel remounts or its guards change.
  - Pressing a question's highlight while picking ends picking and draws that question's guards, where picking stayed on with the highlight drawn.
  - A pointer moving inside the guard already drawn redraws nothing, where each move drew the same overlay again.
  - A click made from the keyboard while picking is placed by the control it was made on, where it was placed by its coordinates, which a browser may report as the page's corner.
  - A reveal not yet taken is dropped when the reader leaves the panel, starts picking again or presses a highlight, where it waited and scrolled the row into view whenever the row next appeared.
  - The document listeners for the pick are added once per picking session, where they were removed and added again whenever the listed guards changed.

  Leaving the panel still ends picking and clears the highlight.

- ac7578f: The React panel's highlight lens reads the listed guards from one subscription to the questions store and from the store itself when an event arrives, where the panel read the store and handed the guards to the lens a second time. The dock's two stop notices, the lens session and the dock's internal hand-over of inputs each state their rule once. Nothing a host renders, receives or calls changes. No export changes.
- bbd3a5c: No export changes. The headers of both entry points say what adding a public name takes: a value is listed in `test/surface.test.ts`, a type in `test/surface.tst.ts`.
- bbd3a5c: The Simulator's broken-run message is the text the timeline and diagnostics feeds give for a stop (the first line of a defect is the error itself, a value that cannot be described reads as `a value that could not be described`), shown as a scrolling preformatted block like the stopped box's reason, where it was a `Cause(...)` wrapper in a plain line. A timeline read, a live stream or a diagnostics collector whose own work interrupts itself reads stopped, where it showed reading, starting or live with nothing running; an interruption from outside (a newer start, a stop, the scope closing) still never stops a feed. A simulation run that fails outside its own result read, and used to stay running with nothing running, reads broken. No export changes.
- 184fcf2: No export changes. Before a feed is built, the dock reads that feed's own initial snapshot, the same value by reference, so the hand-over from the pre-build readout to the built feed is not seen as a change. A stopped feed's notice takes its copy, test ids and focus target from one row per feed; every string, test id, focus target and role is unchanged. The snapshots shared by every feed or pre-build readout that shows them are frozen with every value they hold: the diagnostics `Off` and `Starting` snapshots and their reading, the empty timeline a store built with no capacity starts from, the timeline's reading status, and the unwired and pending hydration views. A write to one now throws in strict mode instead of changing what every other reader shows; their types were always `readonly`, so a TypeScript caller is unaffected.
- 184fcf2: The remedy sweep reads whether a signature or history requirement is held through `@qadi/core`'s `isHeld`, over the outcome the two fixture judgements return, and the matcher check reads it the same way. No export changes, and each remedy and each skip reason is the same.
- 5784bbd: The remedy table asks core whether a fixture signature or event meets the leaf. An `Any`-scope event remedy is offered only where the leaf does not already hold and skipped only where no row could be built, and a check the signature or history port refuses is skipped with its refusal rather than offered a row, and a row, subject or resource that cannot be read is skipped with what was thrown, where it had thrown out of the sweep. Nothing else on screen changes.
- 0f96ec5: The simulator's remedy table and its session commands (`choosePolicy`, `edit`), the policy rail and the inspector no longer throw when a policy compares an attribute with a bigint or a circular value. Such a remedy is still offered, labelled with the bigint's digits and `n` (`10n`) or, for a value with no JSON form, with the words `a value with no JSON form`, which carry none of the value. An object whose `toJSON` gives nothing, labelled `undefined` before, now takes those words. The remedy label reads through `@qadi/core`'s `valueLabel`, and the search text and the simulator form through its `valueText`.
- e95a349: The policy tree and `inspect` show a rule row whose effect is outside the closed union as `deny`, the effect it is evaluated as, instead of the raw value (or a crash for a non-string), and remedies read the same `effectiveEffect` from `@qadi/core`.
- bbd3a5c: A stop notice's box derives its own key and records the announced stop through state its dock holds for each feed; the announced alert is unchanged. No export changes.
- 7260366: `sourceFromStream`: a `headers` effect that fails or dies (a throwing token read) is a connection attempt that could not be made. The source reports `Disconnected` with a `Transport` cause and asks again after its usual backoff; before, the failure ended the connection loop and left the stream stranded in `Connecting`.
- bbd3a5c: The dock's hydration block is decided by the dock model, as the Services tab's port cards are: which of its three states it shows, the re-check rate sentence, the raised drops and the scope sentence are one view the model serves, and the panel renders what it is given. The dock's frame follows the poll's status alone, so a poll that moved only the counts no longer re-renders it. Nothing a host renders, receives or calls changes. No export changes.
- 81cb9cc: A port call in the Trace no longer reads as starting `+-1 ms`. The record and the call's span read two clocks that can disagree by about a millisecond; a start before the evaluation now reads `+0 ms`.
- e95a349: The inspector reads the undetermined mark from the trace, never from the reason text. `InspectNode.undetermined` is true on a denying node whose answer could not be established, the policy tree shows a muted "could not be established" marker beside it (only where statuses are shown), and the What-If table words a change of the mark alone as a change of whether the answer could be established. The timeline reads the sink wire's current version. The fixed group bumps every package to the highest level in the release, here the `@qadi/core` minor.
- 7260366: The dock model's timeline feed keeps its drop ledger honest: a timeline listener that reconfigures the feed no longer leaks the old read's loss into the new read's ledger, a source that fails with live records waiting for a frame folds them instead of dropping them uncounted, and `bounds` follows a restart, a flush that changes nothing and a fold while the view is paused. An Effect UI `Can` or `Cannot` registers the state its render reads from the moment it mounts, not after its start-up re-check answers. A gate registry whose id already reads like a disambiguated one (`x~1`) no longer lets a later registration overwrite a live entry.
- 0f96ec5: The simulator session, the timeline feed and the diagnostics feed now run through one internal module, so a restart issued from inside a feed's own notification, or from a run's synchronous start, leaves the newest run live where before it could leave the feed or the session idle with a stale run behind it. A stop with no run in flight does nothing a host can see. No exported name, type or behaviour otherwise changes, so no code needs to change.
- Updated dependencies [b8f5cb8]
- Updated dependencies [81cb9cc]
- Updated dependencies [bbd3a5c]
- Updated dependencies [4451011]
- Updated dependencies [631a15e]
- Updated dependencies [2716def]
- Updated dependencies [e95a349]
- Updated dependencies [7260366]
- Updated dependencies [631a15e]
- Updated dependencies [631a15e]
- Updated dependencies [2716def]
- Updated dependencies [7260366]
- Updated dependencies [5784bbd]
- Updated dependencies [631a15e]
- Updated dependencies [184fcf2]
- Updated dependencies [7260366]
- Updated dependencies [7260366]
- Updated dependencies [4451011]
- Updated dependencies [9c85c38]
- Updated dependencies [184fcf2]
- Updated dependencies [bbd3a5c]
- Updated dependencies [e95a349]
- Updated dependencies [631a15e]
- Updated dependencies [bbd3a5c]
- Updated dependencies [7260366]
- Updated dependencies [e95a349]
- Updated dependencies [7260366]
- Updated dependencies [631a15e]
- Updated dependencies [e95a349]
- Updated dependencies [7260366]
- Updated dependencies [631a15e]
- Updated dependencies [5784bbd]
- Updated dependencies [184fcf2]
- Updated dependencies [2716def]
- Updated dependencies [631a15e]
- Updated dependencies [b8f5cb8]
- Updated dependencies [5784bbd]
- Updated dependencies [631a15e]
- Updated dependencies [e95a349]
- Updated dependencies [2716def]
- Updated dependencies [0f96ec5]
- Updated dependencies [631a15e]
- Updated dependencies [7260366]
- Updated dependencies [e95a349]
- Updated dependencies [0f96ec5]
- Updated dependencies [ed48882]
- Updated dependencies [7260366]
- Updated dependencies [4451011]
- Updated dependencies [b8f5cb8]
- Updated dependencies [631a15e]
- Updated dependencies [7260366]
- Updated dependencies [184fcf2]
- Updated dependencies [5784bbd]
- Updated dependencies [bbd3a5c]
- Updated dependencies [631a15e]
- Updated dependencies [7260366]
- Updated dependencies [7260366]
- Updated dependencies [2716def]
- Updated dependencies [5784bbd]
- Updated dependencies [7260366]
- Updated dependencies [7260366]
- Updated dependencies [0f96ec5]
- Updated dependencies [4451011]
- Updated dependencies [2716def]
- Updated dependencies [2716def]
- Updated dependencies [7260366]
- Updated dependencies [4451011]
- Updated dependencies [4451011]
- Updated dependencies [4451011]
- Updated dependencies [0f96ec5]
  - @qadi/core@0.13.0
  - @qadi/http@0.13.0

## 0.12.0

### Minor Changes

- b655b3b: **Breaking.** A `Decision` is constructed from its trace, and a record or seed whose copies disagree is refused (ARCH-32, ADR-QD-106). `Allow` and `Deny` stored the verdict, `visibleFields`, `obligations` and `reason` beside the trace that already held them, and nothing compared the two: a version-2 record whose `Allow` said `allowed: false` in its trace, or whose fields or duties differed from the trace root's, decoded and re-encoded unchanged, and a `Disclosed` hydration seed had the same gap.

  `@qadi/core`: `new Allow({ ...stamp, trace })` and `new Deny({ ...stamp, trace })` take a stamp (`evaluationId`, `subjectId`, `durationMillis`) and a trace of their verdict (`AllowingTrace`, `DenyingTrace`) and derive `visibleFields`, `obligations` and `reason` from it; passing one of those, or a trace not known to allow or deny, no longer compiles. New `makeDecision(stamp, trace)`, `DecisionStamp`, `isAllowingTrace`, `isDenyingTrace`, and `decisionDisagreement(claim, trace)` with `DecisionClaim` and the closed `DecisionDisagreement`. `decodeDecision` returns `Result<Decision, DecisionDisagreement>`. `decodeSinkRecord` refuses a decision that contradicts its own trace, or whose `evaluationId`, `subjectId` or policy tag contradict its record, as the new `DecodeRefusal.Inconsistent { disagreement }`, so an exhaustive match over `DecodeRefusal` needs an `Inconsistent` arm. The wire bytes do not change; a record written by `evaluate` is unaffected.

  `@qadi/react`: a `Disclosed` hydration seed that disagrees with its own trace is dropped as `MalformedEntry`.

  `@qadi/devtools`: `MalformedReason` gains `"inconsistent"`, so an exhaustive consumer needs a new arm.

- b655b3b: **Breaking.** A port is answered remotely through its description (ARCH-31, ADR-QD-107). A browser that re-checks a seeded decision needs its ports answered by a server, and every host wrote both halves by hand: the newsroom example answered a relationship or history outage with `200 "Unknown"` (a denial, and under `not(...)` a grant), answered a malformed question, answered the cookie's subject under the asked subject's name, read an unrecognised 2xx body as `"Unknown"`, and left a served read invisible.

  `@qadi/core`: `PortDescription` gains a required `wire: PortWire<Args, A>`, so a hand-built description without one no longer compiles. `PortInterpreter` (and `@qadi/devtools`' `PortCallInterpreter`) gains `"remote"`, so an exhaustive match over it needs an arm. New: `answerRemotely`, `askRemotely`, `remotePorts`, `servingFor`, `PortServing`, `PortServingOf`, `PortWire`, `PortWireReply`, `PortWireRefusal`, `RemotePortFailure`, `RemotePortError`, `describeRemotePortFailure`, `DecodedQuestion`, `servedPortCallsTotal` (`qadi_port_served_calls_total`) and `RelationshipDepth`. `RelatedResult` and `ActedResult` are now schema-derived consts with the same types. A served read goes through `servePortRead`, which opens the port's span with `qadi.interpreter = "remote"`. The question carries its subject and `answerRemotely` refuses any subject but the session's; a store outage reaches the asker as the port's own typed error with a `RemotePortError` cause and no server cause text.

  `@qadi/http`: new `portRoutes`, `portRoutesUnguarded`, `PortRoutesOptions`, `PORT_REPLY_STATUS` (a `POST <prefix>/<PortName>` route per served port, `no-store`, status from a closed table) and `remotePortsLayer`, `RemotePortsOptions` (the client half over `HttpClient`).

  `@qadi/devtools`: the Services panel labels a served call `served`.

- b655b3b: **Breaking (`@qadi/http`, `@qadi/devtools`):** the decision stream's protocol words are declared once, in `@qadi/core`. `DecisionStreamEvent` (`"backlog" | "synced" | "message"`), `DecisionRecordEvent` (`"backlog" | "message"`) and `DecisionStreamSynced` are new core exports; `@qadi/http` no longer exports `DecisionFrameEvent` or `DecisionStreamSynced`, and `@qadi/devtools` no longer exports `DecisionEventName`. Migration: import `DecisionRecordEvent`, `DecisionStreamSynced` and `DecisionStreamEvent` from `@qadi/core`. `DecisionStreamSynced` now refuses a `backlog` that is not a non-negative integer. The bytes on the wire are unchanged (ADR-QD-097 amendment).
- b655b3b: **Breaking.** `@qadi/devtools` exports its stores, its host wiring and ADR-QD-047's timeline readings, and nothing else. Both barrels used to export every name each module declared (245 across the two entry points, of which an application used about a dozen); they now name what a shell crosses, so 87 names released in 0.11.0 are no longer importable (56 from `@qadi/devtools`, 31 from `@qadi/devtools/react`). 24 more were added since 0.11.0 and never released. No alias is kept.

  Removed from `@qadi/devtools`: the simulator's mechanics (`simulate`, `simulationLayer`, `whatIf`, `sweepPlan`, `SimulationOptions`, `WhatIfOptions`, `SimulationSource` and its members with `fixtures`, `snapshot`, `live`, `causesIO`, `portsOf`, `capturing`, `replayLayer`, `emptyAnswers`, `answerCount`, `compareOutcomes`, `isChanged`, `changedRows`, `composeEdits`, `applyEdits`, `editParts`, `remedyEdits`, `satisfyingValue`, `Synthesised`, `RemedySweep`, `singleEdits`, `pairEdits`, `sameEdge`, `sameEvent`, `PairSweep`, `DEFAULT_MAX_PAIRS`, `Replay`, `replayInput`, `baselineDiff`, `matchesBaseline`, `unseededByReplay`, `subjectOf`, `evaluationOptionsOf`, `ResolvedSource`, `resolveSource`, `sourceOptions`, and the `SimulationForm` codecs); the screens' readings (`RoleNode`, `RoleSummary`, `roleSummary`, `grantPath`, `decidingSet`, `GateGroup`, `GateStateCount`, `GATE_STATES`, `gateGroups`, `isLocatable`, `locatableIds`, `instancesAsking`, `policyLabel`, `policiesSeen`). Removed from `@qadi/devtools/react`: the panels with their props (`DecisionLog`, `Inspector`, `FieldsPanel`, `ObligationList`, `PolicyExplorer`, `PolicyTree`, `QuestionsPanel`, `RoleViewer`, `ServicesPanel`, `Simulator`, `WhatIfTable`, `VerdictTag`, `EnvironmentTag`) and the lens (`GateBox`, `isMeasurable`, `boxOf`, `boxesOf`, `drawLens`, `clearLens`, `gateIdAt`, `useLens`, `Lens`).

  Migration: `simulate`, `whatIf` and `sweepPlan` become a session built in a scope, `yield* makeSimulationSession(...)`, with `run("Run")`, `run("Sweep")` and `getSnapshot().plan`; `fixtures`, `snapshot`, `live` and `capturing` become `session.chooseSource(...)` and `session.setPorts(...)`; `replayInput` and `baselineDiff` become `session.seed(entry)` with `getSnapshot().policy` and `.baseline`; the panels become `DevtoolsDock`; `roleSummary`, `gateGroups` and the lens have no replacement, being screen internals. The barrels now name their exports, and a type a public signature names stays public (ARCH-40, ADR-QD-047 and ADR-QD-099 amended).

- c392315: **Breaking.** `Baseline`'s `Checked` arm now carries `reading` (`BaselineReading`), decided when the baseline is checked, so code that builds a `Baseline` by hand must add it. The simulation snapshot reads the sentence from `baseline.reading`.

  The timeline states a dying read. `TimelineStatus` is `Reading` or `Stopped { reason }`, exported from `@qadi/devtools/react`, and `useTimeline()` returns `status` and a `restart` that reads the same source again from the start. A read that has been replaced no longer writes late entries into the new one.

  The dock shows a stopped timeline above the log, inspector, policies and simulator screens, with a Restart timeline button, so a screen that reads the timeline no longer looks merely empty.

  The dock's focus targets draw their own focus ring, and the Restart buttons read the body colour inside an amber border. `runSource` accepts any value with an `accept` method, not only a whole timeline store.

- e0365e0: **Security fix:** a what-if replay no longer decides from a request its capture never saw, on any port. Before, a replay miss on `AttributeResolver`, `RelationshipResolver`, `DecisionHistory` or `CustomPredicate` answered the port's fail-closed default (`undefined`, `Unknown`, `Unknown`, `false`). That denied the leaf that asked, so under `not(...)` it became an allow the real store might not give. A miss now fails with the port's own typed error (`AttributeResolveError`, `RelationshipResolveError`, `DecisionHistoryUnavailable`, `CustomPredicateError`), under the leaf and under its negation alike, with a cause that says the request was not captured (ADR-QD-129). A port added to `@qadi/core`'s registry fails closed on a miss with no edit.

  `SignatureHistory` already did this: a `hasSignature` node's `meaning` and `signerRole` are part of the signature request key, so a what-if that edits either asks a request the capture cannot answer. The empty list it used to answer denied `hasSignature` but granted `not(hasSignature(...))`; that request fails as `SignatureHistoryUnavailable`.

  A request whose key `@qadi/core` refuses (a function or circular custom-predicate param, for example) is passed to the live port unrecorded during a capture, and fails with the port's typed error on replay.

  What you will see: a Snapshot replay of a partial capture shows a failed row, "not captured", for every question the live run did not ask, where it used to show a decision.

- b655b3b: Adds `runDiagnostics`, `makeDiagnosticsStore`, `DiagnosticsStore`, `Diagnostics`, `DiagnosticsOptions`, `WiringRead`, `noDiagnostics` and `DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS` to the model, and `useDiagnostics` and `DiagnosticsDockOptions` to `@qadi/devtools/react`, so a host no longer writes the loop that keeps the dock's Services and React panels current. `DevtoolsDock` takes a `diagnostics` prop (`layer`, `collector`, `questions`, `intervalMillis`) and samples on a schedule: a handed layer is built once while the dock is mounted and released on unmount, a reading keeps its identity while unchanged, and a layer that fails to build is stated on the Services panel instead of leaving it blank. The `wiring`, `activity`, `portCalls`, `hydration` and `questions` props are unchanged and take precedence field by field, for a reading taken elsewhere. `ServicesPanelProps.wiring` is now a `WiringRead` (breaking for a host that renders `ServicesPanel` directly: wrap a report in `WiringRead.Read({ report })`), and `AskedQuestionLike` is declared in the model and still re-exported from `@qadi/devtools/react` (ADR-QD-047 amendment).
- c392315: **Breaking.** `useTimeline` reads its source in a scope it holds, as the dock does, so it follows its component's lifetime. A StrictMode remount, or a hidden-then-shown `<Activity>`, builds a fresh timeline: `paused` returns to `false` and the source is read again (a backlog refills; a live-only stream starts empty). A capacity change keeps the returned `store` and empties and re-reads it, where it used to return a new store. The signature is unchanged.

  **Breaking.** `useDiagnostics` returns `{ status, reading }`, where it returned the reading itself. Read `reading.hydration` and the other fields from `reading`. `status` is `Off`, `Starting`, `Live` or `Stopped { reason, sampled }`, so a sampler that died is visible instead of a reading that stopped changing. A remount, or a hidden-then-shown `<Activity>`, starts a fresh run.

  Adds `DiagnosticsStatus` and the `DiagnosticsSnapshot` type to `@qadi/devtools/react`. `DiagnosticsDockOptions` is unchanged and is now declared in the model. The dock states the sampler's status on the Services and React screens and offers a restart when it stopped.

- b655b3b: **Breaking.** `DevtoolsDock`'s `wiring`, `activity`, `portCalls`, `questions` and `hydration` props are one `reading` prop of a new `DiagnosticsReading`, merged over what `diagnostics` samples by a new `mergeReading`, field by field: a field the reading carries wins, one it omits falls through to the sample. Its `wiring` is a `WiringRead` (not a bare `WiringReport`), so a reading from another process can state a failed read. Migrate `wiring={report}` to `reading={{ wiring: WiringRead.Read({ report }) }}` and the others to the same-named field of `reading`. `hydrationMismatches` is removed from `DevtoolsDock` and from `QuestionsPanel` (with the panel's legacy mismatch branch): pass `hydration`, or let `diagnostics` sample it, and read `hydration.mismatched`. No alias is kept. `DevtoolsDock` goes from fourteen props to nine (ARCH-44, reverses the layout half of ARCH-24's D-24-c, BEH-QD-323).
- b655b3b: **Breaking.** A port's description now states its span's attributes, and `@qadi/devtools` reads them from there. `PortDescription` gains a required `attributes` field (a question annotated before the call, an answer annotated after it, and `disclose`) and a seventh, defaulted type parameter; this only affects code that constructs a description, which the closed registry leaves to tests. `@qadi/core` adds `decodePortSpan`, `PortSpanAttributes`, `PortSpanAttributesLike`, `PortSpanRow`, `PortSpanRowOf`, `SpanOf`, `SpanValue`, `SpanFields`, `SpanKey`, `SpanStruct`, `SpanType`, `PortInterpreter` and `SignatureAnswer`. Every span field is a string, a number or a boolean, so a field that could hold a resolved attribute's value does not compile (INV-QD-044), and the sentinel search now also runs under `toPredicate`. The wire is unchanged.

  `@qadi/devtools`: a decoded port row now carries `attempts` (the per-call count a retrying wrapper wrote and nothing read), and a signature row its `scope` and `resourceId`; the Services panel shows both. A field outside its closed union (`scope`, a history or relationship answer) now reads as absent, and a row's optional fields are absent rather than `undefined`. `PortCallOf` and `WiredServiceName` are added. `wiringReport`'s five port rows are the registry's, in its order (`AttributeResolver`, `DecisionHistory`, `RelationshipResolver`, `CustomPredicate`, `SignatureHistory`, then `EvaluationId`, `CurrentSubject`, `DecisionCache`, `DecisionSink`), so the Services cards reorder; `PortReport.port` is a closed union and `PortReport` gains `defaulted`, which says a port is its description's fail-closed default or a wrapper around it. The card says `defaulted — <name>` in the warning tone for such a port, and `if defaulted: …` for a wired one (ADR-QD-094 and ADR-QD-051 amendments).

- c392315: **Breaking.** The `SimulationClock` type is removed. Import `EvaluationClock` from `@qadi/core` instead; it has the same members, `"live" | "deterministic"`.

  The simulation is now built on core's `evaluationEnvironment` with `shadow: "sinkAndCache"`. What it seals is unchanged.

- b655b3b: The simulator's state is a headless session, and its form is a round-tripping codec. New: `makeSimulationSession` (an `Effect` that needs a `Scope`: the session owns its runs in that scope, and closing it interrupts the run in flight) and the `SimulationSession` store (with `resolveSource`, `sourceOptions` and the snapshot types), the `SimulationForm` codecs (`attributeCodec`, `edgeCodec`, `eventCodec`, `signatureCodec`, `roleCodec`, `permissionCodec`), and, from `@qadi/devtools/react`, `useSimulationSession` (which builds the session in a scope the component owns) and `useSimulationSnapshot`. Fixed: a chosen `Live` source with no `ports` (or `Snapshot` with no capture) is refused as a typed state instead of answering from fixtures; a run left behind by a policy change or a re-seed is dropped instead of landing under another policy or another row's baseline; the "what if" sweep runs the evaluations the cost line states (the pairs toggle was ignored); fixture edges and events keep their subject, a relation containing a colon is not split, and a string value that reads as a number is shown quoted; signatures are editable in the Fixtures card; and the dock keeps the simulator's form, capture and result across tab switches. A capture is dropped when the host's `ports` change. `SimulationSnapshot.policy` is a `PolicyChoice`: `Empty`, `Listed` (with its current index), `Evicted` (held, no longer listed) or `Seeded` (the policy of a replayed row). Its first three arms are `HeldChoice`'s, which is exported as a type (`HeldChoice<A>`), and the explorer's `ExplorerShown` carries the same three beside its `Draft`.

  The session also holds the form's chips. `SimulationSession` gains `addChip(field, text)`, which commits typed text by that field's codec and answers with the reason when it is refused (`ChipAdded`: a blank commit is now refused as "nothing to add" rather than ignored), `removeChip(field, index)`, and `SimulationSnapshot.fields`, the form's reading field by field. `SimulationSession` also gains `replay(entry)`, the reviewer's act of replaying a row: it re-seeds on every call, even for the row last seeded, while `seed(entry)` stays the host's prop-driven path and leaves an edited form alone when re-run with the same row. New types: `SimulationField`, `FieldView`, `ChipView`, `ChipAdded`. `UnseededField` gains `key: SimulationField`, the field's key beside its label. Each simulation input field is now described once, and the weakenings, the remedies, the subject rename, the replay's unseeded list, the fixture ports and the chip commands are derived from that description.

  **Fix:** the what-if sweep never offered to drop a signature fixture, so a `hasSignature` allow was swept to a table that could not say whether the signature was load-bearing; it now drops each element of every field the form edits. A `hasSignature` requirement is now answered with the signature its node names, and a `hasCustom` requirement, which no remedy can be built for, is named in `skipped` with its reason instead of being passed over in silence.

  **Breaking:** `EditKind` gains `DropSignature` and `AddSignature`, so an exhaustive match over `EditKind` needs two more arms. A remedy that sets a subject attribute the input already holds now puts the replaced attribute last in the record (`{ a: 1, b: 2 }` set `a` to `9` gives `{ b: 2, a: 9 }`), as the form's own attribute editor always did. The subject card's attribute editor is captioned "subject attributes" (it was "attributes"), matching the replay's list; its test id `qadi-subject-attributes` is unchanged, but a test selecting its input by `aria-label="Add attributes"` must select `Add subject attributes`.

- aab8757: The simulator is a view of its session, and a session owns its runs in a scope. `makeSimulationSession` now returns an `Effect` that needs a `Scope`: a newer run or a superseding command (choosing a policy, a re-seed, a replay, a change of ports) interrupts the run in flight at once, so a superseded Live run stops asking the application's resolvers before the command returns, and closing the scope interrupts it and leaves the session inert. `run(kind)` is a command (it returns `void`; there is no Effect to fork). `reap`, `hasRetired` and `dispose` are removed. `SimulationSessionView` is `{ session, snapshot }`, and `useSimulationSession` returns `undefined` until its session exists (it builds it in a scope the component owns and closes it on unmount).

  `SimulationSession` gains `setAction(text)` (an empty text removes the action) and `choosePolicyAt(position)` (the select's `selectedIndex`, chosen from `snapshot.policyMenu`); its snapshot gains `policyMenu` and `cost`, a checked `baseline` carries its `reading`, and a finished run carries its `reading`. New types: `PolicyMenu`, `PolicyMenuOption`, `SweepCost`, `BaselineReading`, `RecordOutcome`, `ObligationState`. The screen computes none of what it shows, so what the dropdown lists, the cost line, the baseline sentence and a result's reading are now under the model's mutation gate.

  The session interface has not been released yet (it arrives in the same release as `simulation-session.md`), so no released consumer is broken.

- b655b3b: `renderTrace` and `diffTraces` no longer overflow the stack on a trace evaluated under a large `maxDepth`: a decision that evaluated fine used to turn into a raw `RangeError` when its trace was rendered or diffed (about 1,483 and 2,186 levels). `renderTrace` caps indentation at the new `RenderTraceOptions.indentLimit` (default 64, the default `maxDepth`): a line deeper than that keeps 64 levels of indent and is prefixed `(depth N) `, so rendering changes only for a trace deeper than 64 levels, and `indentLimit: Infinity` restores the old format. `@qadi/core` adds `foldTrace` and `TraceCases` (the stack-safe, case-wise walk for a caller-held trace), `foldAligned` and `AlignedNode` (an explanation folded with the trace of one evaluation, once per position, so a subtree shared by identity keeps its own trace and key) and `tracePathKey` (a `TracePath`'s `"$.0.2"` address). `@qadi/devtools` adds `describeTracePath`; `inspect` is now an adapter over `foldAligned`, its output is unchanged, and the package no longer carries a copy of the fold loop (ADR-QD-101).

### Patch Changes

- b655b3b: Adds `foldPolicyCases`, `foldMatcherCases` and `foldExplanationCases`, with `PolicyCases`, `MatcherCases`, `ExplanationCases`, `RuleResult`, `RowResult`, `LeafPolicy`, `LeafMatcher`, `leafCases` and `leafMatcherCases`. Each arm receives its children in the tag's own shape: a wrapper's one child is a value of the result type, not an array, and a `Rules` or `Table` row arrives paired with its condition's result, so a missing arm or an arm that treats a wrapper's child as an array is a compile error. `foldPolicy`, `foldMatcher` and `foldExplanation` are unchanged and remain the form for a fold that treats children alike. `simplify`, `explain`, `renderExplanation`, `toPredicate` and `@qadi/devtools`' remedy derivation fold case-wise, which deletes seven "expected exactly one child" helpers and five `Rules` length checks that no input could reach (ADR-QD-090 amendment).
- 965ff14: A reconnect to `/__decisions` during the backlog no longer loses records (ARCH-60). The backlog was sent in decision order (by `at`) while a reconnect resumed after the last event id the client saw, so whenever decision order and arrival order differed (overlapping evaluations, any record ingested from an edge function) a client cut off mid-backlog resumed past records it had never received, with no error. A reconnect after the backlog also re-sent records the client had. The backlog now travels in cursor order, so a reconnect loses and repeats nothing (BEH-QD-349, INV-QD-250).

  `@qadi/core`: the stream's order has one owner, `DecisionStream.ts`. Added: `encodeDecisionStream` (a log read as transport-free frames, the backlog in cursor order, one `synced`, then live), `decodeDecisionStream` (frames read back into a backlog, presented in `storedRecordOrder`, or none, and a live stream), `DecisionStreamFrame`, `EncodeDecisionStreamOptions`, `ReceivedFrame` and `DecisionStreamRead`. Both are codec-free: the record's bytes and the refusal words are the caller's. `DecisionStreamEvent`, `DecisionRecordEvent`, `DecisionStreamSynced`, `formatLogCursor` and `parseLogCursor` are declared in that module now, under the same names.

  **Breaking (`@qadi/http`):** `frame`, `syncedFrame` and `decisionFrames` are removed, with no aliases. Use `@qadi/core`'s `encodeDecisionStream` and write each frame yourself. `decisionStreamRoute`, `decisionBacklogRoute`, the record bytes, both refusal warnings, both span names and `onRefused` are unchanged.

  `@qadi/devtools`: `sourceFromEventSource` is the `EventSource` adapter over `@qadi/core`'s `decodeDecisionStream`. Its signature, `SourceRead`, `onMalformed` and what it prints are unchanged.

  The order is the server's: a fixed reader connected to a server older than this release still loses records on a reconnect during the backlog. Upgrade the server.

- b655b3b: Every developer signal `@qadi/react` raises now goes through one module, and the meaning of each hydration drop reason is stated once, in `@qadi/core`.

  `@qadi/react`: `QadiProvider` takes `onDeveloperSignal` (type `ProviderSignalReporter`), told `{ _tag: "InstrumentedInProduction" }`, `{ _tag: "AtomsReplaced" }` or `{ _tag: "UnwritableGateRegistry" }` (type `ProviderSignal`, a closed union). Supplying it replaces the development console warning for all three and runs in production, as `onHydrationMismatch` does; without it the warnings are unchanged. **Breaking, for a test double only:** `HydrationDrop` gains a required `wholePayload: boolean`, so a hand-built `HydrationDrop` literal must add it. The default warning for a payload refused whole now reads "hydrateDecisions refused the payload (N decision(s) in it): …" instead of "did not seed 0 decision(s)" beside a counter that read one, and `MalformedPayload`'s sentence now also names the structural depth guard. Every other console message is byte-identical.

  `@qadi/core`: `hydrationDropMeaning(reason)` returns `{ summary, remedy }` for a `HydrationDropReason` (`HydrationDropMeaning`), and `isHydrationDropReason(word)` narrows a metric key to one. The console prints `remedy`; the devtools panel shows `summary`.

  `@qadi/devtools`: the hydration panel reads each reason's sentence from `hydrationDropMeaning`; the text is unchanged.

- b655b3b: `useDevtoolsFeed(extra)` and `runtimeLayer(atoms, registry)`: hand the devtools dock everything it reads off the atom set in one call. `useDevtoolsFeed` returns `gates`, `onInvalidate` and a `diagnostics` (your `extra` plus a `layer` and `questions`) to spread onto `<DevtoolsDock {...feed} />`; the layer is the provider's own built runtime context, mounted for the dock's run, so the dock's wiring read sees the decision cache your guards filled and no stateful layer needs hoisting out of the atom set. Setting `layer` or `questions` in `extra` is a compile error. `DevtoolsFeed` and `DevtoolsDiagnosticsFeed` are exported types. `@qadi/devtools` gains no API (documentation and doc comments only), and still has no dependency on `@qadi/react` (ADR-QD-053, BEH-QD-327, ARCH-34).
- b655b3b: An obligation row whose decision never arrived (an orphan) now shows the subject, action and resource id its record carries, and the text filter searches them. A row written before the record named its question renders as it did.
- 965ff14: **Fix:** the role viewer draws every role correctly.

  - A distinct role that shares a name with another is its own row. Before, the second one was marked "already reached above".
  - A deep inheritance chain renders. Before, a 20,000-deep chain threw `RangeError: Maximum call stack size exceeded`.
  - A role reached by a second path, as in a diamond, is one row marked "already reached above" and linked to its first occurrence. Its subtree is drawn once, under that first occurrence. Before, the viewer drew the subtree again under every repeat, so a chain of stacked diamonds drew a number of rows exponential in its length.

  The viewer now draws the role walk from `@qadi/core`'s `roleWalk` as flat, indented rows. Nothing exported changed.

- aab8757: The dock's stores are one internal model: a new decision, a new catalogue or new ports reach every screen together, and an unchanged prop resets nothing. Nothing changes for hosts.
- 965ff14: **Fix:** replaying the same timeline row again re-seeds the simulator, even after another policy was chosen from the rail or the form was edited. Before, the second "Replay in simulator" on a row did nothing and the simulator kept the other policy. The dock's tab, log filters and selected row moved into an internal session with it; nothing changes for hosts.
- e9c7afc: `renderExplanation` no longer throws on a policy built in code whose `fieldStrategy` or `combining` is outside its closed union (an unknown string, a key `Object.prototype` supplies such as `"toString"`, or `""`). It names the value verbatim and says what the evaluator does with it — an `allOf`/`anyOf` exposes no fields and is evaluated fail-closed, a rule table is walked under `DenyOverrides` — including for an empty or one-part composite, which used to render its part's fields though none are granted. `@qadi/devtools`' `inspect` marks such a value "(outside the union, evaluated fail-closed)" instead of showing it bare (ADR-QD-092, amended 2026-10-06).
- 1721a42: The dock keeps the policy explorer's chosen policy, a pasted or simplified draft, the Tree/JSON view and an unloaded paste when you switch tabs and come back, and the role viewer keeps its role. What the explorer shows moved into a model the dock owns; no exported name changed.

  Three explorer defects are fixed with it: loading a paste now ends a preview of the previous policy, so `apply` applies the tree on screen; a paste's refusal is cleared once its text or the shown policy changes; and an unloaded paste survives switching to the tree and back.

- aab8757: Internal: the inspector and the simulator render one failure sentence (ARCH-77). The text that a failed check is not a denial was written in both panels; it is now one constant in the headless verdict model. The rendered text is unchanged.
- b655b3b: `@qadi/devtools`' hydration panel reads the five hydration counts from the default metric registry, where `@qadi/react` writes them. At effect 4.0.0 a metric looks its registry up on every update, so under a host-wired `MetricRegistry` the panel read zero while the counts were rising (ADR-QD-052's "cannot diverge whatever a host wires" was written for a release candidate). A host that exports metrics from its own registry must export these five from the default one.
- b655b3b: The simulator and the policy explorer keep the policy you chose when new decisions reorder the rail, and the role viewer keeps its role when a host rebuilds the list. A policy that leaves the rail stays chosen and is marked "no longer in the log" instead of being swapped for a neighbour, and the first policy shown is held so the default does not follow the newest decision either. `SimulationSession.choosePolicy` takes the policy instead of an index and `PolicyChoice` gains an `Evicted` member; both were added after the last release, so no released API changes. `catalogueOf` lists structurally equal declared policies once, under the first declared name, as BEH-QD-211 already required.
- b655b3b: `@qadi/core` exports `PortFixtureData`, `PortFixtures`, `PORT_FIXTURES` and `fixturePortsLayer`: each port's fixture builder as one table closed over `PortName` (a port added to the registry without a row is a compile error), and the one place fixture data becomes an environment. `CustomPredicate`'s fixture is fixed verdicts by name. `@qadi/devtools`' Fixtures simulation builds its ports through it instead of its own copy of the data-to-layer map; behaviour is unchanged (ADR-QD-094, ARCH-42).
- b655b3b: A port's request key now covers every argument the port receives, and two requests share a key exactly when every argument is `Equal.equals` (ADR-QD-094, ARCH-65). `relationshipResolverPort.key` includes the clamped `depth`, and `customPredicatePort.key` includes the resource and the whole subject (roles, permissions, attributes). Devtools' capture and replay no longer answer a depth-1 relationship ask with a depth-3 capture, a custom predicate on one resource with another resource's answer, or a what-if that dropped a role with the answer given to the original subject (a stale allow).

  The key is no longer JSON text. JSON keyed a `Date` like its ISO string, `NaN` and `±Infinity` like `null`, `{ a: undefined }` like `{}`, a `Set` like an array and a `Map` like its entry pairs, and threw on a bigint or a cycle, so a replay or a `replyTable` could answer one question with another's answer. Every port now keys through one kind-tagged, deterministic, stack-safe encoding that agrees with `Equal.equals` (the identity `Question` and `DecisionCache` already used) over primitives, `Date`, `RegExp`, arrays, plain objects, `Set` and `Map`; a subclass of one of those containers keys as its base class. One limit: an object marked `Equal.byReference` keys by its structure, because a replay cannot preserve identity.

  **Breaking:** `PortDescription.key` returns `Result<string, KeyRefusal>` instead of `string`. A request holding a value outside the domain (a cycle, a function, a symbol, a throwing getter, a value that implements `Equal` itself, any other class instance) is refused with a typed `KeyRefusal` (`Circular | Unkeyable | Unreadable`, with the path where it sits) instead of throwing or colliding. Every key's text changes, and `CapturedAnswers` maps key with them; no key was ever persisted or sent on a wire, so nothing needs migrating. Migration: match the `Result` (`Result.match(port.key(args), { onSuccess, onFailure })`) and use the success text as a map key, never the `Result` itself.

  New: `KeyRefusal`, `UnkeyableKind` and `describeKeyRefusal` (one sentence per refusal).

  `replyTable` matches a request by its key's text; a request whose key is refused fails with the port's own typed error (cause: `describeKeyRefusal`) and is never answered from the table, and an entry whose key is refused is left out. `signatureHistoryFromSignatures` fails a refused query with `SignatureHistoryUnavailable` instead of answering an empty list.

  The key text changed again for four ports (ARCH-69, ADR-QD-133): `attributeResolverPort`, `relationshipResolverPort`, `decisionHistoryPort` and `signatureHistoryPort` now key as `canonicalKey` over their wire question, derived by `makePortDescription` rather than listed by hand, so a field the question carries can no longer be left out of the key. `customPredicatePort`'s key is unchanged. The text is in-process only, so nothing needs migrating; `PortDescription`'s type is unchanged.

- e0365e0: A port states what it serves, and the pass-through port enumerations are gone (ARCH-53, ADR-QD-114).

  **Breaking (`@qadi/core`):** `mapPorts` is removed. `tabulatePorts(f)` takes the same visitor and returns the same `PortLayers`, because it now has a layer form beside its uniform one; replace `mapPorts(f)` with `tabulatePorts(f)`. `PortLayerVisitor` stays. `mapPorts` was published in 0.10.0.

  `fixturePortsLayer` takes one argument, and `PortFixtures` is now per port `{ answers?, layer? }`: a `layer` wins over `answers`, and neither means the port's fail-closed default. Both were added after 0.11.0 (ARCH-42) and are unreleased, so no published consumer is affected. `@qadi/testing` has no API change: `TestLayerOptions.ports` crosses to core as it is. `@qadi/devtools` has no behaviour change.

  `PortDescription` gains a required `serving` (`PortServingFacet`: the allowlist word, the asked name, and the admit and declare functions), and `PortWire.asked` moves to `serving.asked`. `PortServing` and `PortServingOf` keep their shape and are now declared in `PortServing.ts`, with the same `@qadi/core` import; `PortServingFacet` is new. A hand-built description (rare, because the registry is closed) states `serving`. These were added after 0.11.0 by ARCH-31 and are unreleased, so they are not marked breaking: no published release carries the shapes they change.

  A port also states the request each policy leaf asks it (ARCH-70, ADR-QD-134): `PortDescription.asks`, a `LeafRequests<P>` with one `(leaf, site) => request` per policy tag the port reads, where `site` is a `ReadSite` (the subject asking and the resource asked about). Every read builds its request through it and `servingFor` reads the name a leaf asks from the same request, so the facet keeps no leaf map of its own. `ServedLeaves` (unreleased, from this changeset's `PortServingFacet`) is replaced by `LeafRequests`; `ReadSite`, `LeafOf` and `AskedOf` are new.

  **Breaking (`@qadi/core`):** `PortDescription` takes the request as far as a site supplies it as a type parameter (`P`, defaulting to `Args`) and an exact `Asks`, and requires `asks`. A hand-built description (rare, because the registry is closed) must state `asks`. `PortDescription` shipped in 0.10.0, so this one is marked breaking.

- aab8757: **Internal:** the simulator's source availability (which of Fixtures, Snapshot and Live can be had, and why) and the rule that a Live run captures, which is what makes Snapshot available, now live in one function in the source module, and the simulator's session stores its result instead of working both out itself. No public name or behaviour changes.
- c392315: The policy paste box says when the text is not JSON ("The text is not JSON: …", with the parser's message), instead of printing a schema message.
- 965ff14: The dock no longer shows a denial and a failure alike. In the questions panel a failed guard and a denied guard were drawn in the same colour; a failed guard is now amber, and a denied guard red and bold. In the policy tree a denied node's mark was drawn in the amber the dock reserves for errors; it is now red. Every panel (the verdict tag, the questions panel and the policy tree) takes its verdict colour, weight and label from one treatment, in which a denial is solid and a failure outlined, so the two never look alike; a guard state the dock does not know is shown by its own name, muted (ARCH-67, BEH-QD-429). The Inspector and the Simulator read a decision's outcome and obligation state through one reading, and what they show is unchanged (BEH-QD-430).
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [965ff14]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [965ff14]
- Updated dependencies [c392315]
- Updated dependencies [e9c7afc]
- Updated dependencies [965ff14]
- Updated dependencies [965ff14]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [e0365e0]
- Updated dependencies [c392315]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [aab8757]
- Updated dependencies [e0365e0]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [965ff14]
- Updated dependencies [c392315]
- Updated dependencies [c392315]
- Updated dependencies [aab8757]
- Updated dependencies [e0365e0]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [c392315]
  - @qadi/core@0.12.0

## 0.11.0

### Minor Changes

- 9d9f249: One wire format: this release reads and writes only the formats 0.10 writes — record wire version 2, `{ environment, record }` stream envelopes, and `version: 2` hydration payloads. Every older format is refused, and each refusal is reported with its own reason (ADR-QD-096, ADR-QD-097 and ADR-QD-078, amended 2026-10-06; INV-QD-099 retired).

  **Migration — read this first. Audit rows written before 0.10 (wire version 1, no `version` key) are no longer readable. Before upgrading anything that reads an audit store, re-encode every pre-0.10 row as version 2 with 0.10.x: read it with `decodeAuditEntry` and write it back with `encodeAuditEntry` from `@qadi/audit@0.10`, which reads version 1 and writes version 2. A row that is not migrated is refused by this release as `UnsupportedVersion` with `version: undefined`. It is reported, never skipped, never upgraded.** A peer on 0.9 or earlier, such as a forwarding sender or a `/__decisions` server, writes version-1 records and bare frames. **It must upgrade (0.10 or later is enough). There is no compatibility path.** A deployment that is entirely on 0.10 has nothing else to migrate. The website's "Upgrading to 0.11" page has the full guide.

  - **Breaking (`@qadi/core`):** `decodeSinkRecord`/`decodeSinkRecordString` read wire version 2 only. A record with no `version` (a pre-0.10, version-1 record), or with any version other than 2, is refused as `DecodeRefusal.UnsupportedVersion`. `version` is `undefined` when absent. The record is never upgraded and never given a sentinel subject or an outcome. The pre-0.5 `failed.code` tolerance went with the version-1 reader. A JSON value that is not an object is still `Malformed`. `SinkRecordJson` is now the version-2 encoded type alone, not a union of versions. `WireVersion` narrows to `2` and `WIRE_VERSIONS` to `[2]`; both stay exported, because `UnsupportedVersion.supported` reports them.
  - **Breaking (`@qadi/core`):** `DecodeStoredRecordOptions` is removed, along with its deprecated `legacyEnvironment` (scheduled for removal when it shipped). `decodeStoredRecord` and `decodeStoredRecordString` take no options, and a bare record (what a server older than 0.10 sends) is refused as `Malformed`.
  - **Breaking (`@qadi/audit`):** `AuditEntry.record` is version-2 bytes only. A store adapter no longer needs to narrow on `"version" in entry.record`. `decodeAuditEntry` refuses a pre-0.10 row as `UnsupportedVersion` (see the migration above). `AuditArchive`'s `archiveVersion` stays `"1"`, and an archive bundled before 0.10 is migrated entry by entry.
  - **Breaking (`@qadi/devtools`):** `sourceFromEventSource` loses `legacyEnvironment`. A bare frame is reported as `"not-a-record"`, and a version-1 record as `"unsupported-version"`. A `message` frame that arrives before `synced` no longer ends the prelude wait as a sign of an "older server". Every server since 0.10 sends the prelude first, so such a frame is delivered live. `syncTimeout` still bounds the wait for a server whose prelude has not arrived, which leaves the backlog absent.
  - **Breaking (`@qadi/react`):** `hydrateDecisions` reads `version: 2` payloads only, as scheduled when 0.10 deprecated the older reader. A payload with no `version` (the format 0.9 and earlier wrote) is dropped whole as `UnsupportedPayloadVersion`, counted and reported like any other unsupported version, and the client re-decides those questions. `DehydratedDecisionsV1`, `DehydratedEntryV1` and `DehydratedPayload` are removed. `hydrateDecisions` and `QadiAtoms.hydrate` take `DehydratedDecisions`.

### Patch Changes

- Updated dependencies [9d9f249]
  - @qadi/core@0.11.0

## 0.10.0

### Minor Changes

- 1fd8700: `toPredicate` now reads its ports the way `evaluate` does, and stops asking where `evaluate` stops (ADR-QD-077, INV-QD-058). This is a behaviour change; every change is in the fail-safe direction (an error, never a widening — INV-QD-018 is unchanged).

  - A port that **dies** during `toPredicate` (throws, `Effect.die`) now fails with that port's own typed error — `AttributeResolveError` or `DecisionHistoryUnavailable` — instead of surfacing as an untyped defect, so `Effect.retry` and `Effect.catchTag` around `toPredicate` see it, exactly as they do around `evaluate`.
  - Translation now **stops asking ports** where `evaluate` does: an `allOf` at its first constant denial, an `anyOf` (under `fieldStrategy: "First"`) at its first constant allow, a rule table at the rule nothing later can override. A policy that previously failed because a port behind an already-decisive constant failed may now succeed. It never admits differently.
  - A **refusal now wins over a port failure** in the same tree: `PolicyNotTranslatable` and `PolicyTooDeep` are decided from the tree alone, before any port is asked, so `allOf([hasAttribute(…), hasCustom(…)])` refuses with `HasCustom` rather than surfacing the attribute store's error first, and a policy refuses for every subject or for none. `MissingAction` is still raised when translation reaches the node that needs an action.
  - New metric `predicatePortCallsTotal` (`qadi_predicate_port_calls_total`, keyed by the new closed `PredicatePortName`) counts `toPredicate`'s port calls. `portCallsTotal` keeps counting the evaluator's only, with its description unchanged.
  - Port spans (`qadi.attribute`, `qadi.acted`, …) gain a `qadi.interpreter` annotation, `"evaluate"` or `"toPredicate"`, and `toPredicate`'s reads now emit them. A test asserting an exact span attribute set must include the new key.
  - `@qadi/devtools`: `PortCall` gains `interpreter` and `PortActivity` gains `translationCalls`, so the Services screen tells a translation's reads from an evaluation's. `PortActivity.translationCalls` is a required field — a hand-built `PortActivity` needs it.

- 1fd8700: Policy, `Explanation` and `Matcher` walkers now fold through one stack-safe seam, and nesting depth is a property of the policy rather than of who is asking (ADR-QD-090, INV-QD-037, INV-QD-090). **Breaking, in the fail-safe direction** — a policy that used to evaluate can now be refused, never the other way round:

  - **`evaluate` rejects an over-deep policy before visiting any node.** A policy deeper than `maxDepth` now fails with `PolicyTooDeep` whichever subject asks and whatever its branches would have short-circuited past. Before, `anyOf([hasRole("editor"), deepChain])` with `maxDepth: 1` evaluated for an editor (the first child allowed, so the deep branch was never reached) and failed for everyone else. `policyDepth(p) <= n` now holds _exactly when_ `evaluate(p, { maxDepth: n })` does not raise `PolicyTooDeep`; INV-QD-037 said so but only the forward direction was true. A caller whose policy sits near the bound and relied on short-circuiting must raise `maxDepth`.
  - **Matcher nesting counts toward `maxDepth`.** A `HasAttribute` or `HasResourceAttribute` leaf contributes the nesting of its matcher, so `policyDepth(hasAttribute("tags", someMatch(eq(…))))` goes from `0` to `1`. This bounds `evaluateMatcher`'s native recursion, which a 5,000-deep in-memory matcher used to overflow as a defect. A policy near `maxDepth` that nests matchers may need a larger one.
  - **`toPredicate` reports `PolicyTooDeep` before the fields refusal.** A policy that is both too deep and field-restricting is now always `PolicyTooDeep`; it used to be `PolicyNotTranslatable` or `PolicyTooDeep` depending on child order.
  - **No `maxDepth` a caller supplies can turn a decision into a defect.** `evaluate(labeled^5000(…), { maxDepth: Infinity })` used to fail with a `Die` carrying a `RangeError`; `Not`, `Obliged` and `Labeled` now build their child lazily, and `toPredicate`'s refusal pass and translation are stack-safe too.
  - **Every pure walk over a caller-held tree is stack-safe.** `renderExplanation(explain(not^n(…)))` overflowed at about n = 734, `referencesAction`/`referencesResource` and `explain` over a deep matcher had no guard, and `@qadi/devtools`' `inspect` (about 1,759 levels), `remedyEdits`/`sweepPlan`/`whatIf` (about 2,000, 256 for `rules`) and `satisfyingValue` recursed natively. All now complete at 100,000 levels and 250,000 children.
  - **A cyclic policy throws instead of hanging.** Only in-process mutation can build one.
  - New exports: `foldPolicy`, `fieldsOf`, `POLICY_TAGS` (`Policy.ts`), `foldExplanation` (`Explanation.ts`), `foldMatcher`, `matcherDepth` (`Matcher.ts`). `POLICY_TAGS` is derived from the schema union and replaces two hand-written copies; `fieldsOf` is the node's own `fields` restriction. `TreeFold.ts`'s `foldTree` is reachable only as the `@qadi/core/TreeFold` subpath, deliberately not in the barrel.

- 1fd8700: Each evaluation port is described once, and its wrappers, fail-closed default, test doubles and environment are derived from that description (ADR-QD-094, INV-QD-095).

  - **Every port has the full wrapper set.** `decisionHistoryRetrying`, `decisionHistoryBounded`, `decisionHistoryTimingOut`, `signatureHistoryRetrying`, `signatureHistoryBounded`, `signatureHistoryTimingOut` and `customPredicateTimingOut` are new, so a hung history or signature store no longer holds an evaluation open with no deadline. Every retrying wrapper annotates `qadi.attempts` on the caller's span. Each wrapper's retry now re-invokes the port's method on every attempt rather than re-running the effect the first call returned.
  - **Port descriptions.** `attributeResolverPort`, `relationshipResolverPort`, `customPredicatePort`, `decisionHistoryPort` and `signatureHistoryPort` state each port's name, method, span, typed-error constructors, request key and fail-closed answer. New types `PortDescription`, `PortShape`, `PortReply`, `PortScript`, `PortSpanName`.
  - **Doubles.** `scriptedPort` answers, fails with the port's own error, dies or throws per request, and falls back to the fail-closed answer; `recordingPort` records a real port's requests without absorbing failures; `replyTable` keys a script by the port's request key. Each logs requests as typed tuples.
  - **Registry and environments.** `PortTypes`, `PORTS`, `PortServices`, `PortLayers`, `PortOverrides`, `DescriptionOf` and the `ServiceOf`/`ShapeOf`/`ArgsOf`/`AnswerOf`/`ErrorOf` helpers; `portsLayer(overrides)` gives every port its fail-closed default unless named, and order no longer matters (overriding by merging after `EvaluationServicesNone` used to keep the default when the override came first); `mapPorts`, `mergePorts`, `decoratePorts`, `forEveryPort`, `tabulatePorts`. `EvaluationServices` is now `CurrentSubject | EvaluationId | PortServices`, the same union as before.
  - **Breaking (`@qadi/core`):** `RetryingPortName` and `TimingOutPortName` are removed; use `PortName`. `qadi_port_retries_total` and `qadi_port_timeouts_total` now preregister all five ports. Their descriptions are unchanged, so no metric registry key moved. `@qadi/core/RetryingLayer` is gone; its helpers live in `@qadi/core/PortDerivation`.
  - **Breaking (`@qadi/testing`):** `failingAttributeResolver`, `failingRelationshipResolver`, `failingDecisionHistory`, `failingCustomPredicate`, `failingSignatureHistory`, `recordingAttributeResolver`, `recordingCustomPredicate`, `recordingSignatureHistory`, `edgeRelationshipResolver`, `eventDecisionHistory`, `CallRecorder`/`makeCallRecorder` and the `SignatureInput` re-export are removed. Use `scriptedPort(<port>Port, () => PortReply.fail(cause)).layer` for a failing port and `recordingPort(<port>Port, layer)` for a recording one. `TestLayerOptions`' `attributeResolver`/`relationshipResolver`/`decisionHistory`/`customPredicate`/`signatureHistory` become one `ports` option keyed by port name (`{ ports: { AttributeResolver: layer } }`), which wins over the matching data option. The `attributes`/`relationships`/`history`/`signatures` options now build core's fixtures, so the implementation names a wiring panel shows for them change (`attributeResolverFromRecord`, …). `qadiReviewLayer` is typed `Layer<StandingEvaluationServices>`, the same set as before.
  - **Breaking (`@qadi/devtools`):** `CapturedAnswers` is keyed by port name (`AttributeResolver`, `RelationshipResolver`, `DecisionHistory`, `CustomPredicate`, `SignatureHistory`) instead of `attributes`/`relationships`/`history`/`custom`/`signatures`; `attributeKey`, `relationshipKey`, `historyKey`, `customPredicateKey` and `signatureHistoryKey` are removed, so use each port description's `key`. Capture and replay keys are unchanged. `PortActivity` gains a required `timeouts` field read from `qadi_port_timeouts_total`, and the Services screen shows it.

- 1fd8700: One decision log replaces the ring, the feed and their pairing: a process's sink, its backlog and its live stream in one value, with every retained record reaching a reader exactly once (ADR-QD-097, INV-QD-100).

  **Rollout.** `/__decisions` frames are now `{ environment, record }` envelopes. A devtools panel older than this release reads every frame from a newer server as `not-a-record` (reported through `onMalformed`, never shown mislabelled): upgrade the panel with the server. A newer panel reading an older server's bare frames labels them with `legacyEnvironment` when given, and reports them otherwise.

  - **`@qadi/core` — `makeDecisionLog({ environment, capacity? })`** returns a `DecisionLog`: `layer` (the `DecisionSink`), `ingest`, `snapshot`, `clear`, a scoped `read` (`{ backlog, live }`) and `readEntries(after?)` (each record with its `LogCursor`). One `capacity` (default `DEFAULT_LOG_CAPACITY = 500`, a positive integer — zero is refused) bounds the backlog and a reader's lag. `ingest` reaches live readers as well as the backlog, which is what makes an aggregator's `Edge` record visible to a reader already watching. A record made while a reader connects is never lost or repeated; the documented ring + feed recipe lost every such record.
  - **`@qadi/core` — the stored-record envelope.** `StoredRecordJson`, `encodeStoredRecord`/`encodeStoredRecordString` and `decodeStoredRecord`/`decodeStoredRecordString` (with `DecodeStoredRecordOptions.legacyEnvironment`, deprecated, kept for one minor) carry the producer's environment beside the unchanged record wire. Also new: `storedRecordOrder` (the one order a stored record is read in), `LogCursor`, `LogEntry`, `DecisionLogEntries`, `formatLogCursor`, `parseLogCursor`, `DecisionLogRead`, `DecisionLogReader`. `Stamped`, `StoredRecord`, `StoredDecisionRecord`, `StoredObligationRecord` and `stampRecord` now live in `DecisionRecord.ts`; their import from `@qadi/core` is unchanged.
  - **Breaking (`@qadi/core`):** `decisionSinkRing`, `decisionSinkFeed`, `DEFAULT_RING_CAPACITY` and `DEFAULT_FEED_CAPACITY` are removed.

    ```ts
    // before
    const ring = decisionSinkRing({ environment: "Server", capacity: 500 });
    const feed = Effect.runSync(decisionSinkFeed({ capacity: 256, replay: 32 }));
    const sink = decisionSinkAll([ring.layer, feed.layer]);
    // after
    const log = Effect.runSync(makeDecisionLog({ environment: "Server", capacity: 500 }));
    const sink = log.layer; // ring.snapshot → log.snapshot, ring.ingest → log.ingest
    ```

  - **Breaking (`@qadi/http`):** `decisionStreamRoute(permission, policy, log, options?)` takes a `DecisionLogReader` (a `DecisionLog`), not a `Stream`: `decisionStreamRoute(p, policy, feed.stream)` becomes `decisionStreamRoute(p, policy, log)`. Each connection receives the log's backlog as `event: backlog` frames, one `event: synced` frame (`{"backlog":n}`, `DecisionStreamSynced`), then live frames; every record frame carries its cursor as its SSE `id`, and a reconnect's `Last-Event-ID` from the same log is sent only what it missed. `frame(event, cursor?)` and `decisionFrames(entries, options?)` change signature accordingly; `DecisionFrameEvent` and `syncedFrame` are new.
  - **`@qadi/http` — `decisionBacklogRoute(permission, policy, log, options?)`** serves the backlog as a JSON array of envelopes at `/__decisions/backlog`, guarded with no unguarded variant and listed by `/__permissions`.
  - **Breaking (`@qadi/devtools`):** a `Source` is one scoped `read` — `{ read: Effect<SourceRead, never, Scope> }` with `SourceRead = { backlog?, live }` — so the past and the future are handed over together. A `DecisionLog` is a `Source` as it is, and `sourceFromFeed` is removed: `sourceFromFeed({ stream, environment, backlog })` becomes the log itself. `sourceFromEventSource` loses `environment` (each frame names its producer), gains `legacyEnvironment` (deprecated) and `syncTimeout` (default two seconds), reads the server's prelude as its backlog, and its `DecisionEventSource` registers `onEvent` per `DecisionEventName` (`"backlog" | "synced" | "message"`) instead of `onMessage`. A hand-built `Source` (`{ backlog: Effect, live }`) becomes `{ read: Effect.succeed({ backlog, live }) }`. `DEFAULT_TIMELINE_CAPACITY` is `DEFAULT_LOG_CAPACITY`.

- 1fd8700: `@qadi/audit`: the circuit breaker's half-open probe protocol now lives inside `CircuitBreaker.withPermit`, and three defects found while moving it are fixed.

  **Fixes.** A probe interrupted while `stage()` was in flight used to hold its claim until the half-open age-out, doubling recovery time to twice `resetTimeoutMs`; the claim is now released on every exit from the moment it is taken. A write failure settling on an already-`Open` breaker no longer re-announces an `Open` transition (over-counting `qadi_audit_circuit_breaker_transitions_total`) or restarts the open window. A write's outcome now counts only toward the window that admitted it, so a late failure from before a trip cannot reopen a newer half-open window. Comments and BEH-QD-251 no longer claim that a caller's interruption of a write reaches the breaker; it is not a store failure.

  **Breaking, for `@qadi/audit/CircuitBreaker` subpath imports only.** The `CircuitBreaker` interface is now `status` plus `withPermit`; `recordSuccess`, `recordFailure`, `claimProbe` and `releaseProbe` are no longer members. `Permit`, `Admitted` and `Refused` are new exports. `@qadi/audit`'s barrel and `AuditDecisionSinkLive` behave as before.

- 1fd8700: **Breaking (`@qadi/react`).** A server-rendered decision is now its own type, not a fabricated `Allow`/`Deny`.

  Hydration used to rebuild a seed into a core `Allow`/`Deny`, which needs a trace and a deny reason, so both were made up whenever the server withheld them: a single-node trace with the reason `"hydrated"` (which `<Can fallback={(deny) => deny.reason}>` rendered), and a root of `"AllOf"` for a payload with no trace. A seed is now a `SeededAllow` or `SeededDeny` carrying a tagged `disclosure` (`Withheld`, or `Disclosed` with the server's own trace and reason), and a decision atom holds a `ClientDecision = Allow | Deny | SeededAllow | SeededDeny`.

  What changes for you:

  - `DecisionResult`, `currentDecision`'s return type and `useDecisionSuspense` now name a `ClientDecision`. `isAllowed` from `@qadi/core` rejects one on purpose; read the verdict with the new `permits`, and tell a seed from this client's own evaluation with `isSeeded`.
  - `DeniedNode`'s function receives `Deny | SeededDeny`. A `SeededDeny` has no `reason` or `trace` of its own, so narrow with `isSeeded` before reading either.
  - **Fail-closed note.** Code comparing `decision._tag === "Allow"` keeps compiling and now treats a seeded allow as not allowed. That is never a grant — the page may flash again — but it is a behaviour change; move to `permits`.
  - `HydrationMismatch.seeded` is a `SeededDecision`.
  - The dehydrated payload is `version: 2`, and each entry nests a `decision` derived from `@qadi/core`'s new `DecisionWire`. `hydrateDecisions` still reads the format that predates `version` (typed `DehydratedDecisionsV1`, deprecated, removed in the next minor release), always seeding it `Withheld`. Any other version is dropped as `UnsupportedPayloadVersion`.
  - `hydrateDecisions` never throws: a value that is not an envelope is dropped as `MalformedPayload`. A disclosed trace whose root is not the entry's own policy is dropped as `MalformedEntry`.
  - `UnregisteredAtoms` is removed from the closed drop-reason union (`ClientHydrationDropReason`, `hydrationDropReasons`), and `UnsupportedPayloadVersion` and `MalformedPayload` are added. An exhaustive `Match` over the reasons stops compiling until it handles them.
  - `QadiAtoms` gains `hydrate`, the seeding capability `hydrateDecisions` delegates to. A spread copy or wrapper of an atom set now seeds the same questions its original does, instead of being refused whole.
  - `HydrateOptions.onDropped` receives `HydrationDrop<unknown>`: the entries are what failed to decode.

  `@qadi/core` gains `DecisionWire`/`DecisionWireAllow`/`DecisionWireDeny`, `encodeDecision`/`decodeDecision` (the decision's wire form, moved out of `SinkCodec` — `SinkRecordWire`'s bytes are unchanged, but a `Deny` without a `reason`, or an `Allow` with one, is now refused on decode instead of being given an invented `"denied"`), `projectVisible` (the body of `project` after its verdict check) and `subjectEquivalence` (the structural subject equality `DecisionCache` already used). `@qadi/react`'s `subject` atom now uses it, so a nested attribute object that is equal by structure no longer re-runs every mounted decision.

  `@qadi/devtools` reads the same five hydration metrics unchanged; its drop-reason table follows the new set.

- 1fd8700: The decision-record wire is versioned, a decision's outcome on it is exclusive, and a reader ignores envelope metadata it does not know (ADR-QD-096, INV-QD-098, INV-QD-099).

  **Rollout — read this first. This release writes wire version 2, and a reader on an earlier release refuses it. Upgrade every _reader_ of decision records — devtools panels, aggregators, audit tooling, anything that decodes another process's records or another deployment's audit rows — to this version before any _writer_ (`decisionSinkForwarding`, `decisionStreamRoute`, `AuditDecisionSinkLive`).** The change was planned as three releases — readers of both versions first, then writers defaulting to version 2 with a `wireVersion: 1` option to hold a lagging fleet, then the option's removal — and ships as one, so there is no option to hold a writer at version 1: the order above is the only lever. A process that reads its own records (the in-process devtools, a store written and read by one deployment) is unaffected.

  - **Two wire versions, both read.** Version 1 is the wire every earlier release wrote (no `version` key; the outcome as `decided` or `failed`), and is read for good, so audit rows written by any earlier release — including `@qadi/audit` 0.3/0.4 rows whose error still carries the `code` 0.5.0 dropped — keep reading. Version 2 adds `version: 2` and carries the outcome as one tagged value, `outcome: { _tag: "Decided", decision } | { _tag: "Failed", error }`; it is what every sender now writes. Any other `version` is refused as `UnsupportedVersion`. `WireVersion` (`1 | 2`) and `WIRE_VERSIONS` are exported.
  - **A newer sender's extra envelope field no longer refuses the record.** A top-level key a reader does not declare is ignored; a key it does not declare anywhere nested — inside the policy, the trace, the decision or the error — is still refused.
  - **Breaking (`@qadi/core`):** a decision record naming neither outcome, or both, is now refused as `Malformed` instead of decoding to an invented `MissingResource` error (indistinguishable by `ACL004` from a real resolver failure) or a silently chosen `decided`. `DecodeRefusal` gains `UnsupportedVersion { version, supported }`, so an exhaustive match over it needs an arm. `SinkRecordJson` is the closed union of version-1 and version-2 bytes, and a consumer of `send`'s value reading `decided`/`failed` must read version 2's `outcome` instead (or narrow on `"version" in json`).
  - **Breaking (`@qadi/audit`):** `AuditEntry.record` is that union: new rows are version 2, and a store adapter reading `entry.record.decided` directly must narrow on `"version" in entry.record`. `decodeAuditEntry` reads both versions with the same leniency and strictness as the core decode; it is the one re-parse path — the `AuditEntry` schema alone silently strips a typo inside a stored policy. `AuditArchive`'s `archiveVersion` stays `"1"`.
  - **Breaking (`@qadi/http`):** frames on `/__decisions` carry version-2 records.
  - **Breaking (`@qadi/devtools`):** `MalformedReason` gains `"unsupported-version"`: a server newer than the panel, fixed by upgrading the panel.

- 1fd8700: The decision-record codec owns the whole wire in both directions, so every sink makes one call and emits the same bytes (ADR-QD-095, INV-QD-096, INV-QD-097).

  - **Four operations.** `encodeSinkRecord(record)` returns `Result<SinkRecordJson, SinkRecordNotEncodable>` and `encodeSinkRecordString(record)` the same as text; `decodeSinkRecord(input: unknown)` and `decodeSinkRecordString(text)` return `Result<SinkRecord, SinkRecordNotDecodable>`. None of them throws. A refusal names its reason and, outbound, the path it was found at: `EncodeRefusal` is `Circular`, `TooDeep`, `NonFinite`, `Unrepresentable`, `Opaque` or `EncodeFailed`; `DecodeRefusal` is `NotJson`, `TooDeep` or `Malformed`. Both errors join `QadiError` (`ACL019`, `ACL020`).
  - **Breaking (`@qadi/core`):** `toWire`, `fromWireUnsafe`, `isJsonSafe`, `isRecordJsonSafe`, `encodeRecord`, `encodeRecordSync`, `decodeRecordWire`, `decodeRecord`, `EvaluationErrorSchema` and `SinkRecordWire` are removed. Use `encodeSinkRecord`/`encodeSinkRecordString` and `decodeSinkRecord`/`decodeSinkRecordString`; `SinkRecordJson` is the encoded wire's schema and type. `decisionSinkForwarding`'s `send` receives a `SinkRecordJson`, and a record that cannot be encoded never reaches it: `onFailure` receives the `SinkRecordNotEncodable` (with no `onFailure`, a log line distinct from a send failure's). `QadiError` gains two members, so an exhaustive match over it needs two more arms.
  - **Breaking (`@qadi/http`):** `frame`'s failure value is the `SinkRecordNotEncodable`. A refused record drops only its own frame and is reported through the new `DecisionStreamOptions.onRefused`, or a warning naming the refusal, its path and the evaluation. `decisionFrames` (the route's body stream) is exported for tests.
  - **Breaking (`@qadi/audit`):** `AuditEntry.record` is now the encoded JSON form (`SinkRecordJson`), so a store persists `JSON.stringify(entry)` as it is and gets exactly the bytes the decision stream and forwarding emit; a store reading `entry.record.failed` as a class instance must change. Read rows back with the new `decodeAuditEntry(input)`, which is depth-guarded and returns `Result<{ entry, record }, SinkRecordNotDecodable>`. `AuditEntryNotEncodable` gains `refusal`, and `reason` is now that refusal as a sentence.
  - **Breaking (`@qadi/devtools`):** `MalformedReason` gains `"too-deep"`: a frame nested past the decode bound, which a current sender refuses to emit, so it means an older or foreign sender.

  **Wire.** For the same record, decision-stream frames and audit rows now carry an `Error` cause as `{ name, message }` where they used to carry `{}`, matching forwarding byte for byte; any other cause is normalised through `Schema.Defect()` (a cycle dropped, a `bigint` as `"10n"`) instead of being refused. A property whose value is `undefined` now crosses as absent instead of refusing the record. `Decided` records are byte-identical to before.

  **Fixed.**

  - A resolver `cause` with a reference cycle (an HTTP client's error) or a `bigint` no longer ends every `/__decisions` subscriber's stream.
  - Such a `Failed` record no longer reaches an audit store's `JSON.stringify` and throws, so an attribute-store outage no longer trips the audit breaker and drops the healthy rows after it.
  - A policy about 5,000 levels deep no longer makes forwarding's encode throw and get reported as a send failure; it is refused as `TooDeep`.
  - A record nested past what every receiver decodes (an evaluation under a raised `maxDepth`) is refused at the sender instead of being sent and then refused by every receiver.
  - A `Map`, `Set`, `RegExp`, binary array, `URL` or `Error` inside a resource is refused with its path instead of being persisted and streamed as `{}`.
  - A deeply nested stored audit row is refused as `TooDeep` by `decodeAuditEntry` instead of dying with a `RangeError`.

### Patch Changes

- 1fd8700: Never offer a remedy whose value the matcher rejects.

  `satisfyingValue` read each matcher backwards to a witness, and some of those witnesses did not satisfy the matcher they came from: `gte(Infinity)`, `gte(-Infinity)` and `gte(NaN)` offered the bound itself, `eq(literal(NaN))` offered `NaN`, and `eq(literal(undefined))` offered `undefined`. The remedies panel then showed rows that would not have helped. Every leaf witness is now checked with `@qadi/core`'s `judgeMatcher` before it is offered, and declined with the reason "the synthesised value does not satisfy the matcher" when it does not hold.

- 1fd8700: **Breaking (`@qadi/react`).** The gate registry is owned by the atom set, not the process.

  Every instrumented `QadiProvider` used to write its guards into one module-scope map, so two atom sets listed each other's guards, and two hydrated React roots (which derive `useId` from tree position and so mint the same id) silently replaced a still-mounted guard of the other. Each atom set now owns a registry, `atoms.gates`, beside `atoms.asked()`, and registration is a handle only `@qadi/react` can reach. A colliding id is kept, disambiguated as `<id>~<n>`, and reported once (`onGateIdCollision`, or a development warning naming `identifierPrefix`); `data-qadi-gate` still carries React's own id.

  Removed, with no shim: `gateInstances`, `subscribeGates`, `registerGate`, `updateGateState` and `clearGatesUnsafe`. Added: `makeGateRegistry`, `GateRegistry`, `GateRegistryOptions`, `useGateInstances`, `QadiAtoms.gates`, `QadiAtomsOptions.onGateIdCollision` and `QadiProviderProps.gates` (hand one registry to several atom sets; it must come from `makeGateRegistry()`). `QadiContextValue` gains `gates`. `QadiAtoms` gains a required `gates` member, so a hand-written `QadiAtoms` test double stops compiling.

  Migration:

  ```ts
  // before
  useSyncExternalStore(subscribeGates, gateInstances, gateInstances);
  // after, inside the provider
  const gates = useGateInstances();
  // after, outside it
  useSyncExternalStore(atoms.gates.subscribe, atoms.gates.instances, atoms.gates.instances);
  ```

  `clearGatesUnsafe()` in a test becomes "build a fresh atom set per test".

  `@qadi/devtools` is unchanged in behaviour; its empty-state text now names `useGateInstances()`.

- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
  - @qadi/core@0.10.0

## 0.9.0

### Minor Changes

- ab38290: `effect` is now a peer dependency (`^4.0.0`, stable Effect v4) instead of an
  exactly pinned runtime dependency, and `@qadi/react` declares `@effect/atom-react` as a peer too.
  Install them yourself: `pnpm add @qadi/core effect`. The public API is made of Effect classes, so the peer
  guarantees a single copy in your dependency tree.

  The minimum Effect version is now stable `4.0.0`. Since rc.118 the modules Qadi imports live outside
  `unstable/` (`effect/http`, `effect/http-api`, `effect/reactivity`, `effect/encoding`,
  `effect/persistence`, `effect/devtools`), and a single build cannot import both spellings. Stable
  `4.0.0` also changed `Effect.partition` to return `[passes, fails]` (it was `[fails, passes]`) and tightened
  `Schema.brand`'s tag type; `decideSubjects`/`filterSubjects` and the `@qadi/core` brands are adapted.
  Projects on a release candidate must upgrade to `4.0.0`.

### Patch Changes

- Updated dependencies [ab38290]
  - @qadi/core@0.9.0

## 0.8.0

### Patch Changes

- be76b5b: `@qadi/audit`: `AuditDecisionSinkLive`'s staging-commit-failure path now logs a warning like its two sibling loss paths already did, instead of being silent except for a metric.

  `@qadi/devtools`: `PolicyExplorer`'s paste-box decode-failure message is now a readable, path-prefixed sentence instead of a raw `SchemaError` dump of the whole `Policy` union.

- 2ac15c3: Declare the internal `@qadi/core` (and, for `@qadi/devtools`, `@qadi/testing`) dependency as `workspace:^` instead of `workspace:*`. `pnpm publish` converts `workspace:*` into an exact version pin in the published tarball, so a consumer that already has an older `@qadi/core` on a compatible version gets a second, separately-resolved copy installed alongside it the moment any of these packages bump — two nominally-different instances of the same package, which TypeScript cannot always reconcile when a value's inferred type spans both (surfaced downstream as `TS2883: The inferred type ... cannot be named without a reference to ...`). `workspace:^` still gets fully resolved by `pnpm publish` (verified via `scripts/check-package-install.mjs`, no `workspace:`/`catalog:` protocol reaches the packed manifest) — it just publishes a caret range instead of an exact pin, so a consumer's own compatible `@qadi/core` continues to satisfy it in place.
- Updated dependencies [be76b5b]
  - @qadi/core@0.8.0

## 0.7.0

### Patch Changes

- c7aecf1: Bump `effect` to `4.0.0-rc.116` (and its lockstep catalog siblings `@effect/atom-react`, `@effect/platform-node`, `@effect/vitest`). No public API or runtime behavior changes for any `@qadi/*` package — confirmed by diffing the published `4.0.0-rc.115`/`4.0.0-rc.116` tarballs directly and grepping every changed symbol against this codebase's own source.
- Updated dependencies [c7aecf1]
  - @qadi/core@0.7.0

## 0.6.3

### Patch Changes

- @qadi/core@0.6.3

## 0.6.2

### Patch Changes

- @qadi/core@0.6.2

## 0.6.1

### Patch Changes

- `0.6.0` was published from a checkout where `pnpm build` had never been run, so all 9 tarballs shipped `src/` and `package.json` only — no `lib/`, no `.d.ts`, no `index.js`. `0.6.0` could not be unpublished (no OTP access at the time), so it stays on the registry as a known-broken release; `npm deprecate` points installers at `0.6.1` instead. This release ships the intended build output, no source changes otherwise.

  Root cause fixed: each public package now has a `prepack` script (`pnpm -w run build`, not a package-local `tsc -b` — `@qadi/testing`, `@qadi/audit`, etc. depend on other workspace packages and a local-only build would not rebuild them) that runs automatically before `npm pack`/`npm publish`/`pnpm pack`/`pnpm publish`, so this can no longer happen regardless of which checkout the publish step runs from.

- Updated dependencies
  - @qadi/core@0.6.1

## 0.6.0

### Minor Changes

- 47e5683: `effect` bumped from `4.0.0-rc.112` to `4.0.0-rc.115` (`4.0.0-rc.113` shipped a broken `.d.ts` bundle — missing `Match`/`Schema` type exports — fixed in `rc.115`).

  **Breaking: the minimum supported Node version is now `>=22.12.0`, up from `>=20.19.0`.** This is forced by the bump: `@effect/vitest@4.0.0-rc.115` requires `vitest@^5.0.0`, and `vitest` 5 does not run on Node 20 at any patch level. There is no path that keeps both effect's newest rc and Node 20 support — see ADR-QD-074. If you run these packages on Node 20, stay on `effect@4.0.0-rc.112` and the previous published version until you can move to Node 22.12+.

  No public API changed. Internal-only: `effect/testing/FastCheck` was removed upstream, so this repo's own tests depend on `fast-check` directly now; `vitest`'s benchmark API moved to a `test`-context fixture, so `packages/core/bench/*.bench.ts` were ported to the new shape; `@stryker-mutator/vitest-runner` doesn't yet support `vitest` 5's `testNamePattern` change ([stryker-js#6210](https://github.com/stryker-mutator/stryker-js/issues/6210)), so it's patched via `pnpm patch` to backport the pending upstream fix (dev-only, not part of the published packages).

### Patch Changes

- Updated dependencies [47e5683]
  - @qadi/core@0.6.0

## 0.5.0

### Minor Changes

- Resolved all 202 findings from a full-codebase audit (2026-09-06), plus the two follow-up human-decision items it surfaced. Correctness fixes, spec-consistency corrections, and hardening spanning every package — no single public API change dominates; see the merged PRs (#28-#32) for the itemized findings.
- Resolved all 191 Low/Info findings from a second full-codebase audit (2026-09-07, issue #49), including several genuine correctness fixes surfaced along the way:
  - `Neq` now denies whenever either resolved operand is `undefined` (including the both-absent case), matching `Eq`'s existing fail-closed stance — previously matched on one side being absent (H2).
  - `projectAt` (`FieldPath.ts`) walks an explicit stack instead of the call stack, closing a stack-overflow on deeply-nested field specs.
  - The untrusted-decode depth guard is now shared between `Policy.ts` and `SinkCodec.ts` (H6), and the circuit breaker releases its probe claim on abnormal exit (H4).
  - `predicate-prisma`'s compiler constant-folds vacuous AND/OR identities so they never nest (C1); `predicate-sql`/`predicate-prisma` guard non-finite bounds so both interpreters agree.
  - `DecisionCache`'s coalesced-waiter interruption path was closed; its `maxDepth` key issue was confirmed already fixed.

  Also: spec-consistency sweeps across every behavior/invariant/traceability document, gate-blind-spot closures (dod-table, api-surface, doc-examples, mutation-upload), and house-style/BDD cleanup.

- Effect built-in adoption sweep (`packages/core` and downstream consumers), each replacing a hand-rolled equivalent: `EvaluationServicesNone` is now actually used at its ~37 call sites instead of being hand-retyped; `Effect.provideService` replaces `currentSubjectLayer` construction on the per-request path; `Schema.Finite`/`Schema.is` tighten `Predicate.ts`'s bounds and `isSecurityLabel`; `Array.dedupeWith`/`groupBy`, `Record.fromIterableWith`, `Struct.omit` replace hand-rolled equivalents in `Obligation.ts`/`Gates.ts`/`Pairing.ts`/`Permission.ts`/`Edits.ts`; `Metric.frequency`'s `preregisteredWords` option is now set on the frequencies that lacked it, and the circuit breaker's state is a tagged frequency instead of a 0/1/2 gauge; `resetTimeoutMs` is `Duration.Input`; `toWire`'s per-record encode uses `Schema.encodeSync` where the input is provably total.

  **Behavior change**: `decideSubjects`/`filterSubjects` (`SubjectSet.ts`) now use `Effect.partition` and never fail outright — a subject whose evaluation breaks is reported in a `failures` array instead of discarding every other subject's decision in the batch. `Qadi.filter`'s enforcement-path semantics are unchanged (still fail-fast, per `@qadi/promise`'s own contract and INV-QD-006).

### Patch Changes

- Smaller fixes and consolidation rounding out this release:
  - `@qadi/audit`'s `encodeAuditEntry` now guards the whole record (`isRecordJsonSafe`) instead of `resource` alone — a circular or `BigInt`-valued `HasCustom.params` previously sailed past the guard and threw uncaught at the store write.
  - `@qadi/react`'s `Hydration.ts` now decodes with `UNTRUSTED_DECODE_OPTIONS`, refusing an excess property on a dehydrated entry or its embedded policy instead of silently stripping it.
  - `SinkCodec.ts`'s `toWire`/`fromWire`/`isRecordJsonSafe` dispatch is now `Match.tagsExhaustive` instead of a ternary/`if` chain — a third `SinkRecord` tag is now a compile error instead of a silent fall-through.
  - Five hand-built one-shot test gates now use `Latch`; `TestClock.testClockWith` replaces a cast-requiring fixture pattern; five duplicated `CollectingTracer` test helpers are consolidated into one shared `@qadi/testing` implementation.
  - The docs' flagship error-handling example now uses `Effect.catchTag` instead of `_tag ===` narrowing.

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @qadi/core@0.5.0

## 0.4.0

### Patch Changes

- **`@qadi/devtools`**: deduped the waiting/failure ladder in `components.tsx`
  — a decision panel could render conflicting waiting and failure states for
  the same question at once; the ladder now reflects exactly one state per
  question.

  **`@qadi/react`**: a decision atom's suspense promise is now resolved
  exactly once, when the decision actually settles. Previously a
  time-of-check-to-time-of-use gap could leave a suspended component waiting
  on a promise that had already settled, or resolve one twice.

- Updated dependencies
- Updated dependencies
  - @qadi/core@0.4.0

## 0.3.0

### Minor Changes

- fd63503: New package: `@qadi/devtools`, the surface for the decision data plane.

  Two entry points. `@qadi/devtools` is the **headless model** — three source
  adapters (`sourceFromRecords`, `sourceFromFeed`, `sourceFromEventSource`), the
  `Timeline` fold that merges them, and a subscribable `TimelineStore` — with no
  React anywhere in it. `@qadi/devtools/react` adds one `useSyncExternalStore`
  hook and computes nothing, so a server-side aggregator can consume the model
  without a UI and `react` is an _optional_ peer dependency.

  The model is what absorbs a feed that promises nothing. `EventSource` reconnects
  by itself and a feed may be replaying, so a record arrives twice; a merge
  interleaves two clocks, so records arrive out of order; and an obligation
  outcome is emitted after `evaluate` returned, so the two halves of one story
  arrive backwards. All of that is handled here and nowhere else, and everything
  downstream may assume entries are ordered, unique and joined.

  Three things it deliberately does **not** do: it never collapses a server
  decision and its client re-check, because sharing an evaluation id is the whole
  pairing story; it never lets a bad frame take down the panel, because a panel is
  what you are looking at when something is already wrong; and it never decides
  CORS, because a browser reading a separate API origin is a deployment's call.

  `onMalformed` reports _why_ a frame was dropped — `"not-json"` is a broken
  transport, `"not-a-record"` is a protocol mismatch — because they have different
  fixes and a reader that cannot tell them apart debugs the wrong one.

  The model joins the mutation gate at core's threshold, through a second Stryker
  configuration (`stryker.devtools.mjs`); it currently sits at 100% with no
  survivors. Three separate rounds of it found dead code rather than weak tests: a
  sequence-number tie-break that stable sorting already provided, a three-way
  comparator whose `-1` and `0` were the same answer to the only question asked of
  it, and two redundant guards. All four were deleted rather than pinned.

- f356c73: Screens 1 and 2 — the decision log and the inspector — in a dock the host
  mounts.

  `DevtoolsDock` renders a chronological table of every record from every wired
  sink, with the environment as a badge on the row rather than a mode of the tool:
  the cross-environment story is what the timeline exists to show, and a switcher
  would hide exactly that. Clicking a row opens the inspector; clicking a pair
  badge moves to the partner in either direction.

  Three rendering rules are tests rather than conventions, because each is a
  conclusion a reviewer acts on:
  - **An `EvaluationError` is ERROR, never DENY.** The three classes differ in
    treatment — tinted, solid, outlined — not only in hue, so the distinction
    survives a reader who cannot tell the colours apart.
  - **A short-circuited node reads "never resolved".** Rendering it as a cross
    would say the policy rejected something it never examined.
  - **A trace truncated below the root reads "not disclosed".** That is a
    disclosure boundary rather than a defect, and it is distinguishable from
    short-circuiting because a composite that short-circuits always evaluates its
    first child.

  The inspector states what it cannot know rather than guessing: per-duty
  obligation state is unobservable — a handler receives the whole set and reports
  once — an absent `cache` is worded differently from `"miss"`, and a selection
  dropped by capacity says the buffer moved on rather than silently emptying. A
  denial gets no field panel at all, because `Deny` carries neither
  `visibleFields` nor `obligations`: it permits nothing, so it has nothing to
  narrow and nothing it can oblige.

  Nothing runs on import. The package declares `"sideEffects": false`, so a module
  whose only job is a side effect would be droppable — an overlay that installed
  itself would vanish in the production build nobody tests. Styles are inline
  objects for the same reason and because there is no CSS pipeline to put them in.

  **Three of the six topologies still have no rendered surface.** A backend-only
  service, a serverless function and a replicated server have nowhere to host an
  in-page dock. Their decisions are reachable at `/__decisions` and the model that
  merges them imports no React, so a served page or a CLI is a second shell over
  the same model — but neither is written, and the documents say so.

- d251db4: Four more screens: the policy explorer, the role viewer, services and cache, and
  the React panel rescoped to questions.

  **The policy rail is observed, not registered.** Every `DecisionRecord` already
  carries the `Policy` it evaluated, so the policies an application uses are in the
  log — `policiesSeen` groups them by `Equal.equals` (structural for plain objects,
  the same property `Atom.family` relies on) and counts their verdicts. An optional
  `catalogue` prop adds names and the policies that have not run yet. No registry,
  no registration call sites, no service whose only consumer is a panel.

  **A structural view states no verdict.** `inspect(policy, undefined)` marks every
  node `NeverResolved`, which reads truthfully in the _inspector_ as "this branch
  was short-circuited" and would say a rule was skipped when it was never run. One
  `PolicyTree` component serves both screens so the difference lives in one place.

  **A required port is never called unwired.** Five of the seven services are in
  `EvaluationServices` — a program that has not provided them does not run — so the
  card reports _defaulted to a fail-closed implementation_ and carries what that
  costs. `name?` says which implementation is behind each port; `portActivity`
  says whether anything ever reached it, read with zero wiring. Those are opposite
  problems with the same symptom.

  **No "acyclic ✓".** A by-value `Role` cannot express a cycle, so the check is
  vacuous there; a tick would report a check that never ran. The screen says why
  there is nothing to report instead.

  **The React panel is keyed by question.** Ten `<Can policy={isAdmin}>` in
  different places are one atom — the library cannot tell them apart, and a panel
  listing ten rows would invent a distinction the architecture does not have. The
  screen says so, because a reader counting rows against their component tree
  would otherwise conclude it is broken.

  `@qadi/core` now exports `portCallsTotal` and `portRetriesTotal`, which existed
  as internal scaffolding and are what makes the "wired but never reached" answer
  possible.

  Two things are deferred with their reasons named: the **simulator**, which runs
  evaluations inside a debug panel rather than reading records and needs a clock
  `@qadi/testing` does not wire; and the **CLI** for the three deployments with no
  browser page, which ADR-QD-049 records as the chosen second shell.

- 1a0d767: The subject simulator — the seventh devtools screen, and the only one that
  **runs** an evaluation rather than reading records.

  Run a policy against a subject you describe, vary that description a grant at a
  time to find which grant the answer turns on, and — starting from a decision the
  application actually made — check whether your reconstruction reproduces it.

  **A simulation is sealed.** `Effect.provide` adds to a context and cannot remove
  from one, so supplying the five services `evaluate` requires does not stop it
  finding an optional one already in scope — and it reads two optionally. Left
  unshadowed, a what-if sweep of eight edits writes eight fabricated decisions into
  your real log and eight entries into your real cache, indistinguishable on screen
  from decisions somebody asked for. `simulationLayer` shadows `DecisionSink` and
  `DecisionCache` in every mode, `CurrentSubject` is excluded from a live layer by
  type, and both are asserted rather than assumed.

  **Three answer sources.** `Fixtures` (what you typed), `Snapshot` (real answers
  captured once and replayed) and `Live` (your own resolvers, opt-in by passing a
  `ports` layer to the dock). A sweep of N edits costs N in-memory folds on
  fixtures, N live sweeps on `Live`, and one live run plus N folds on a snapshot —
  which is why `Snapshot` exists and why the panel warns, with a count, before any
  sweep that performs lookups.

  **What-if runs in both directions.** Dropping each grant in turn answers the
  question a reviewer holding an _allow_ has; it is silent for one holding a
  _denial_, since no removal turns a denial into an allow. So the sweep also reads
  the policy for what it asks for and offers each of those, including attribute
  values read backwards out of the matcher that demands them — and says which
  requirements it could not build a remedy for, and why.

  **Replay says what it could not seed.** A `DecisionRecord` names the subject by
  id and carries what your ports answered only inside its trace, so the grants are
  your hypothesis. The panel names every field it left blank, and refuses to claim
  a match where the record cannot attest to one — a truncated payload or a failed
  row cannot vouch for agreement it never recorded.

  New in `@qadi/testing`: **`TestLayerOptions.clock`**. `qadiTestLayer(subject,
  { clock: "test" })` wires a `TestClock`, so `durationMillis` is reproducible
  outside a test runner that happens to supply one. The ids were already
  deterministic and the clock was not, which is half a determinism claim — and it
  survived unnoticed because `@effect/vitest` hands `it.effect` a `TestClock`
  anyway.

- ab7301b: A guard can say that it exists, and the devtools can point at it.

  `QadiProvider` takes `instrument`, off by default. With it on, every `<Can>`,
  `<Cannot>`, `useCan`, `useDecision` and `useDecisionSuspense` records its policy,
  its resource and what it rendered, and the two component guards wrap their output
  in a `display: contents` span — which generates no box, so no layout changes.

  The React panel lists those under each question and offers two directions:
  **highlight**, which draws over every guard asking a question, and **pick**, which
  outlines the guard under the pointer and selects its row. A guard that rendered
  nothing is still pointed at, which is the answer to "why is this button missing".

  This reverses a documented conclusion. The panel previously said a per-instance
  view was unobtainable, on the grounds that `Atom.family` keys structurally and so
  ten gates on one policy are one atom. That is true of the _atom layer_ and does
  not follow for components; the panel is still keyed by question, with the guards
  listed underneath.

  Nothing is a breaking change. `instrument` defaults to `false`, and off means no
  registration and no wrapper element — the DOM is byte for byte what it was.

- f1c6aa5: Hydration is counted at both ends, and every refusal names its reason.

  `dehydrateDecisions` and `hydrateDecisions` returned their entries and forgot
  them, so the only hydration number a panel could show was the mismatch count —
  and the host had to accumulate that itself. Five metrics now count what crosses
  the network, readable with no wiring through `hydrationActivity`.

  `hydrateDecisions` had three silent exits: a payload naming another subject, an
  atom set `makeQadiAtoms` did not build, and an entry whose policy would not
  decode. All three returned quietly, which is indistinguishable from a page with
  nothing to hydrate. It gains an optional `onDropped` carrying the reason, with a
  development-mode warning by default — the shape `dehydrateDecisions` and
  `onHydrationMismatch` already use.

  The metric declarations are exported from `@qadi/core` rather than restated in
  each package, because `Metric`'s registry key includes the description string: a
  reader re-declaring one with a description that differs by a word gets its own
  registry entry and reads zero, with no error raised.

  Nothing is a breaking change. `hydrateDecisions`'s new parameter is optional, and
  the devtools dock's `hydrationMismatches` prop still works and is shown when the
  new `hydration` prop is absent.

- 0649129: See what your ports were asked, not only that they were asked.

  `qadi_port_calls_total` could tell you an attribute store had been consulted
  ninety-one times and nothing else — its frequency is keyed on the port name, and
  deliberately so, because an attribute name is unbounded and a metric keyed on one
  grows an entry per distinct attribute for the life of the process.

  **In `@qadi/core`**, resolving an attribute through the port now emits a
  `qadi.attribute` span, and `qadi.acted` and `qadi.hasRelationship` carry what they
  asked and what came back: the subject, the attribute or event or relation, the
  resource where there is one, and the answer.

  An attribute the **subject** carries emits nothing — that path asks no port, and
  charging the commonest branch for a debug view would be the wrong trade. Short-
  circuiting is untouched: a branch never reached still performs no lookup and now
  emits no span either.

  **The resolved value is never recorded.** `hasActed` and `hasRelationship` answer
  with closed three-valued enums, safe to report. An attribute resolves to arbitrary
  data and a span attribute reaches whatever backend you wired, so `qadi.resolved`
  is a boolean saying a value came back — never the value. This is the line
  `dehydrateDecisions` already draws with `includeTrace`.

  Costs +4.7 µs on a resolver **miss**, measured against a resolver that answers
  synchronously from a record — an upper bound, since that port costs nothing. Most
  of it is the span rather than the annotations, and it is the same cost the other
  two ports have always paid. If it matters to you, the cheapest fix is to put the
  attribute on the subject, where it measurably costs nothing.

  **In `@qadi/devtools`**, `collectPortCalls()` reads those spans back:

  ```ts
  const collector = collectPortCalls();
  // provide `collector.layer` where your evaluations run
  const log = yield * collector.snapshot;
  ```

  Hand `log` to `<DevtoolsDock portCalls={log} />` and the Services panel lists what
  each port was actually asked, beside the counts it already showed. The two are
  differently scoped and the panel says which is which: the counts come from metrics
  and are process-wide, the calls come from spans and are the recent ones this
  collector saw.

  The collector **wraps** the tracer already in scope rather than replacing it, so
  mounting the dock does not turn your application's tracing off. It is bounded at
  200 calls and reports what it dropped.

### Patch Changes

- Updated dependencies [efa3435]
- Updated dependencies [dc767f2]
- Updated dependencies [d251db4]
- Updated dependencies [a61dadc]
- Updated dependencies [f1c6aa5]
- Updated dependencies [50bf38a]
- Updated dependencies [2227e5e]
- Updated dependencies [39b7cbe]
- Updated dependencies [0649129]
- Updated dependencies [f03d75c]
- Updated dependencies [0363a5a]
- Updated dependencies [e2a44d9]
- Updated dependencies [73508bb]
- Updated dependencies [0363a5a]
  - @qadi/core@0.3.0
