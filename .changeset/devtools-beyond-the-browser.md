---
"@qadi/devtools": minor
---

**Breaking.** A third grant, why-not (ADR-QD-249). `DevtoolsCapability` gains `"whyNot"`, so `Grants` has a `whyNot` row, `grantsOf` asks for it and `DEVTOOLS_CAPABILITIES` lists three; the island probes `/__why-not` once per poll beside the other two. `devtoolsServer` (`@qadi/devtools/server`) takes `whyNot?: { permission, policy? }` and mounts the route `@qadi/http`'s `whyNotRoute` serves, an exact empty `204` to a viewer holding both the read permission and the why-not permission, and in production only when `allowInProduction` names `"whyNot"` as well; naming it without the option throws when the preset is built, and a why-not permission equal to the read permission throws `DevtoolsPermissionShared`. The dock shows why-not to every reader as before; the grant is read by `qadi mcp`'s `explain` tool.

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
