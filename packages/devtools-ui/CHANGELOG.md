# @qadi/devtools-ui

## 0.13.0

### Minor Changes

- 7260366: 0.13: a `credentials` option states whether the devtools requests carry cookies. `MountDevtoolsOptions` (and so `QadiDevtools`' props and `devtoolsMount`' args) takes `credentials?: "omit" | "same-origin" | "include"`, which the mount hands to the decision stream, the diagnostics poll and the on-demand probe alike; `"include"` with the server's `cors: { origins, credentials: true }` is how a dock on another origin authenticates by session cookie. `sourceFromStream` and `fetchDiagnostics` take the same option.

  `fetchDiagnostics` now lays `cache: "no-store"` and `redirect: "manual"` over a `FetchHttpClient.RequestInit` in the caller's context instead of replacing it, so a host's other fields (and its `credentials`) are kept; before, they were dropped from every probe and poll. A `headers` effect that dies answers `Unreachable` instead of ending the probe or freezing the poll. The on-demand mount probes again when `url`, `headers` or `credentials` change during a probe, and reports a throwing `onLoad` to the page's error handler instead of dropping it.

- 7260366: `DevtoolsLoad`'s `Failed` stage is now `"probe" | "chunk" | "options"`. A dock whose model refuses the options it is handed at load (a bad `capacity`, say) is reported as `Failed { stage: "options" }` instead of `"chunk"`; its error, which names the field, still reaches the page's error handler. A host that matched `stage: "chunk"` to catch every post-probe failure should match `"options"` too; a failed import is still `"chunk"`.
- 7260366: **Breaking.** The mount gains an eighteenth option, `upstreams` (ADR-QD-249). `MountDevtoolsOptions` gains `upstreams`, the labels of the servers a dock served by `qadi devtools` reads, each a scheme, host and prefix and never a credential; with two or more the status strip adds `{n} upstreams · grants from upstream 1 of {n}` after the source item, saying the dock is merged and its grants are the first server's. It is host code, never read from the page, and not a model input. More than `MAX_UPSTREAMS` (16) labels is refused by name before anything moves.

  Upgrade: a structural copy of the options type (a hand-written type that must stay equal to `MountDevtoolsOptions`) adds `readonly upstreams?: ReadonlyArray<string> | undefined`. A host that does not serve the dock through `qadi devtools` needs nothing.

  **Breaking.** The joins: a decision is tied to its trace and to the Command that caused it, in development only (ADR-QD-249, DVJOIN-01, DVJOIN-02). An internal `#joins` import condition resolves to the live joins under `development` and to an off module under every other one, so a production bundle holds neither, and the Log reads as before there. In development the Inspector shows a record's trace id as a chip with `Copy for Effect DevTools`, which copies the full id Effect DevTools shows and says how the copy ended (`Copied`, `Unavailable`, `Refused`, with `Select trace id` to select it by hand); it never claims to open Effect DevTools. On an Effect UI page with `devtoolsTimeTravel()`, the recorder indexes the page's Commands by trace id and `devtoolsMount` hands the index to the dock, so the Log gains a tenth column, `cause`, and the Inspector a `caused by` line: the Command's name and path, `none recorded`, or `not covered`. `DevtoolsTimeTravel`'s service (`@qadi/devtools-ui/effect-ui`) gains `commands`, the recorder's index. A React host and a plain page hand no index, and keep nine columns.

  Upgrade: a host that provides `DevtoolsTimeTravel` itself (a test double, say) gains `commands`, a thunk answering a `CommandIndex` (`() => ({ coversFrom: 0, byTrace: new Map() })` answers an empty one). A development end-to-end spec on an Effect UI page that counts the Log's columns expects ten. A host that only adds `devtoolsTimeTravel()` and mounts the dock needs nothing.

- 81cb9cc: The Why not tab's refusal cards, for evaluate-all and for remedies, name what differs when the replay reached the same verdict as the record, and say that a redacted record was not compared.
- 7260366: **Breaking.** 0.13: the dock explains a decision. Selecting a denied row opens the Inspector on a new **Why not** view, which lists the blockers and every branch that could have allowed, closest first, and offers "Evaluate all branches" with the count of evaluations and whether they reach your stores stated first. The Inspector has four sub-views in a labelled `tablist` ("Decision views"): Why not (only for a recorded denial), Explanation (the view every other entry opens on, and the panels a denied row used to open on), Trace (a waterfall of the evaluation and its port calls, or the same numbers as a sequence) and Raw JSON (the record as the sink received it, with "Copy raw JSON" and a selectable block for where the Clipboard API is refused). The lens popover for a denied gate shows the closest branch, and never a remedy.

  The Log grid has nine columns: the `evaluation` column is now `id` (its cell carries the trace and span ids in its description) and a `policy` column follows it, showing the record's policy ref or `inline`, with the columns giving way by the dock's own width (`policy` below 720 px, `ms` and `id` below 560 px, `pair` below 400 px). A mark on a record whose redaction took something out lists what. The dock has a third-place **Changes** tab, eight tabs in all: `m` in the Log marks the selected row as point A, `c` compares the selected row with it (both are buttons too, and follow one rule), and the tab lists every question whose decision changed between the two, with both explanations side by side and what the diff cannot know.

  **Remedies need a grant.** The dock shows a remedy only when the server says the viewer may: with `url` the mount probes `/__remedies` once per activation and per `subjectKey`, and only an exact `204` grants. Without the grant there is no remedy section, button or text in the page, in Why not or in the Simulator, whose what-if remedy rows no longer render for a dock mounted with `url` and no grant. A dock with no `url` reads as granted, as its read side does.

  Upgrade: a host that wants remedies gives `devtoolsServer` a `remedies` option (its own permission; the route's default policy requires the read policy as well) and, in production, names `"remedies"` in `allowInProduction`; a host that does nothing now shows no remedy in a dock mounted with `url`. A test or an end-to-end spec that reads the explanation tree of a denied row selects the Explanation sub-view first, one that counts the Log's columns or the dock's tabs expects nine and eight, and one that reads remedy rows in the Simulator needs the grant. See "0.13: the dock explains a decision, and remedies need a grant" in the upgrade guide, `/docs/reference/upgrading/#013-the-dock-explains-a-decision-and-remedies-need-a-grant`.

- 7260366: **Breaking.** The dock gains an **Access** tab and the mount a seventeenth option (ADR-QD-248). `Access` sits between `Pins` and `Guards`, so the dock has ten tabs; with no policy to ask about (the catalogue names none and the Simulator holds none) it shows one card that says so and names its fix. Every word of the tab is `@qadi/devtools`' (`dockText` and the `matrixText` and `whoCanText` sentences), and a house rule, `dock-panel-words`, refuses an English word written in a panel.

  `MountDevtoolsOptions`, and `devtoolsMount`'s args, gain `subjects`, the host's list of subjects (`{ list(limit) }`). The mount hands it to the model and never calls it, at mount or on a `configure`: the dock reads it only when the viewer presses `Load directory subjects`, only under the who-can grant, and a read that fails is shown as a failure, not an empty list. A `subjects` that is not a record with a `list` function is refused by name before anything moves.

  Upgrade: a test or an end-to-end spec that counts or reads the dock's tabs expects ten and finds `Access` ninth, before `Guards`; a structural copy of the options type (a hand-written type that must stay equal to `MountDevtoolsOptions`) adds `readonly subjects?: SubjectDirectory | undefined`. A host that does not use the Access tab needs nothing.

  `@qadi/effect-ui` is an optional peer of `@qadi/devtools-ui` (ADR-QD-248): the Effect UI wrapper, `@qadi/devtools-ui/effect-ui`, reads the decision layer's sandbox seam through it, and a host that renders with React or a plain page installs the island without it. Upgrade: an Effect UI host already has `@qadi/effect-ui`; nothing else changes.

  **Breaking.** The dock gains a **Sandbox** tab (ADR-QD-248, BEH-QD-1039): `Sandbox` sits between `Access` and `Guards`, so the dock has eleven tabs, and the tab reads `on` while a sandbox is active. It starts the sandbox from `Start sandbox`, decides as yourself on fixtures or a snapshot, lists the port faults and the held questions, and ends with `Reset sandbox`; the status strip leads with `sandbox` while it is on. Outside development the tab is one sentence and no control. Upgrade: a test or an end-to-end spec that counts the dock's tabs expects eleven.

  Port faults are armed under the `development` condition only (ADR-QD-248, INV-QD-501): there the Simulator's and the Access tab's `Show port faults` disclosure and the Sandbox tab's list arm them, and a production dock draws no fault control and arms none, while the matrix and who-can run there unfaulted.

  While a sandbox is active the page carries a **sandbox banner** (ADR-QD-248, BEH-QD-1038): a region labelled `Devtools sandbox` on the top layer, outside the dock, in a shadow root of its own, with the sandbox's words and a `Reset sandbox` control, visible whether the dock is open or collapsed and over a host's `!important` rules. The dock and the lens legend start under it, and a pick's popover is held below it; the banner is gone with every way the sandbox ends. It exists only under the `development` condition and a production bundle holds no part of it. `dockText.sandbox` gains `bannerRegion`.

  Patch-level fixes from the phase's review ship with the two minors above and change no export. The Access matrix draws a stopped run's unfinished cells as not run; picking an observed resource adds the resource the log recorded, whole and with its real id; two typed subjects with one id are two candidates with two keys; the who-can row's `Stop verifying` stops the session's verification; the lane's operator is the id part of the host's subject key, so no digest reaches the origin line or the raw JSON; an end the binding announced just before a rebuild is said once by the region that is on screen; an Effect UI host's own earlier sandbox key is not read as a change of subject; the subject card and chip editor take their labels from `dockText.fields`; the Simulator's fault list mints its id per mount; and the dock's row header width, corner stacking, tabular figures and selected who-can row follow the UI review. An Effect UI sandbox that cannot make its key says that a page needs a secure context for it.

- 7260366: `@qadi/devtools-ui` is a new package: the Qadi devtools dock as an island. `mountDevtools(element, options)` mounts the dock into one open shadow root on any element and returns `{ configure, unmount }`; `QadiDevtools` from `@qadi/devtools-ui/react` and `devtoolsMount` from `@qadi/devtools-ui/effect-ui` are thin wrappers that only forward to it. The options are the dock model's inputs plus `unknownParents`, `onInvalidate` and `shell` (`placement`, `theme`, `toggleKey`, `styleNonce`). The dock starts collapsed to a pill, toggles with Alt+Shift+Q by key code, keeps its placement, size and theme in local storage, writes no inline style (a page under `style-src 'self'` renders it styled) and renders with React 19, the renderer a pre-registered spike chose (ADR-QD-242). Peers: `react` and `react-dom` `>=19.2.4`, `effect ~4.2.0`.

  Upgrade: a host that rendered `DevtoolsDock` from `@qadi/devtools/react` installs this package and renders `QadiDevtools` with the same props, or calls `mountDevtools` on an element. See `/docs/packages/devtools-ui/`.

- 7260366: **Breaking.** The dock does policy work. It draws the readings `@qadi/devtools` now exports and decides nothing: every verdict and re-run is `@qadi/core`'s `evaluate`, through `simulate` under `Fixtures`, so nothing the dock runs reaches a host's port, sink or cache.

  A new **Pins** tab, the eighth of nine (its label carries the count), lists the questions you kept, each with a badge, an expectation (None, Allow or Deny, which makes it an assertion), **Open in Simulator**, **Rename pin**, **Remove pin** and **Copy as test**, with a tally and, while a draft is held, a second badge for each pin the draft touches. **Pin question** is a button in the Simulator, in the Inspector for a Log row and in a gate's popover. The Inspector gains a fifth sub-view, **Test**: the decision, a pin or every asserted pin (**Export pins**) written as an `@effect/vitest` test in a selectable block with **Copy as test**, **Select test** and **Hide test**. `MountDevtoolsOptions` is sixteen options: `testExport` is `{ catalog: { module, exportName } }`, where your policy catalogue lives, so an exported test imports a named policy instead of embedding its JSON.

  The Policies tab's Tree/JSON toggle is now a `Tree | JSON | Diff` segment. **Diff** needs a held draft or a second revision, runs the diff (cost stated first, **Stop the diff** to interrupt) and lists what the draft would newly allow, no longer allow and could not answer, each row one branch with the subjects it reaches and a witness with both explanations side by side, always with its limits (a result stays when only the questions it asked have moved, with one line saying how many and offering a re-run, and **Stop the diff** keeps the questions that finished); every subject is named by one phrase, so a row never names a subject its question did not ask about. Below the limits **Replay decisions** asks how the draft would have answered the timeline's recorded decisions: a record it cannot reproduce reads **Unreplayable** with its reason and is never answered, and the summary states how many it replayed of how many (counting only the records it compared) and what it covers on one line. The end of a diff or replay run a press started is announced by the dock's shell, whichever panel is mounted when it ends. A **Coverage** toggle shades the nodes recorded decisions reached and hatches the rest, with every node saying which in words, and the Roles tab lists **Never asked this session**.

  Pins are kept under a second page-storage key, `qadi:devtools-ui:pins`, beside `qadi:devtools-ui:preferences`: in `localStorage` under the eager mount (the `development` condition) and in `sessionStorage` under the on-demand mount (every other condition), read at the mount and again when another tab of the origin changes the key (the `storage` event; two tabs converge and neither writes over a list it has not seen, though a write made before the event arrives can still lose to it), always through the untrusted decoder, and never written over when unreadable until the viewer clears them. Any script on the origin can read and write the key. A `subjectKey` change keeps the list.

  Breaking: the dock has nine tabs, with `Pins` between `Simulator` and `Guards`; the Inspector has five sub-views, `Test` last; the Policies tab's view control is a three-way segment where it was a toggle; `MountDevtoolsOptions` gains `testExport`; and the on-demand mount, which wrote only the preferences key to `localStorage` before, now also writes `sessionStorage` for the pins.

  Upgrade: a test or an end-to-end spec that counts or reads the dock's tabs expects nine and finds `Pins` eighth; one that counts the Inspector's sub-views expects five; one that switches the Policies tab between its Tree and JSON views selects them from the `Tree | JSON | Diff` segment; and a host with a strict storage policy or a test that asserts the page's storage untouched allows the second key (`localStorage` or `sessionStorage` by mount). To export a named policy by import, pass `testExport: { catalog: { module, exportName } }` (the module specifier is written into the text as given, so make it the path from where your exported tests live to the catalogue module); without it a named policy is embedded as JSON. A host that never did any of these needs nothing.

- 7260366: **Breaking.** 0.13: the client half of devtools is one call, and a production build loads the dock on demand.

  `MountDevtoolsOptions` is now the explicit list of fifteen options: `url`, `headers`, `credentials`, `source`, `catalogue`, `gates`, `questions`, `questionsIntervalMillis`, `diagnostics`, `ports`, `onInvalidate`, `capacity`, `shell`, `subjectKey` and `onLoad`. Given `url`, the mount streams `<url>/__decisions`, polls `<url>/__diagnostics`, merges the stream with an in-process `source`, and builds the role graph from `catalogue.roles` itself. `unknownParents` and `reading` are removed, and are no longer options; a host that passed `unknownParents` from `resolveRoleGraph` passes `catalogue` and drops the call. `DevtoolsHandle` gains `open()`, which opens a collapsed dock. A change of `subjectKey` closes the dock's run and draws the next subject's over a fresh stream, so no record of one subject shows under the next.

  `devtoolsMount` takes the options as flat arguments (`devtoolsMount({ url: "/api", gates, catalog, subjectKey })`) in place of `devtoolsMount({ options })`, and given `gates` and `catalog` and no `questions` it derives the asked questions from the gate registry. `QadiDevtools` reads the enclosing `QadiProvider` (through `@qadi/react`'s `useProvidedDevtoolsFeed`), an explicit prop winning, so `<QadiDevtools url="/api" />` is the whole React setup; it works without a provider too.

  **The default resolution is on demand.** The package's `#mount` import condition yields the eager mount under `development` only, and the on-demand mount under every other condition (a production build, Node without flags, an unknown toolchain, a test runner that does not set `development`; Vitest and other Vite-based runners do). The on-demand mount draws nothing and holds only the toggle-chord listener; the chord, or `open()`, probes the diagnostics route under `url`, and only an exact 200 whose body decodes loads the dock, once, by a dynamic import. Every outcome is told to `onLoad` as a `DevtoolsLoad` (`Loaded`, `Refused { status }`, `Failed { stage }`); the library prints nothing. A toolchain that sets `development` in a production build gets the eager mount, which is the host's duty to catch: the renderer carries the sentinel `qadi-dock-renderer`, and the example builds fail when a statically loaded chunk holds it. Under `style-src 'self'` the dock renders styled; the `<style>` fallback for a root without constructed stylesheets needs `shell.styleNonce`. Neither mount writes to a global object.

  `@qadi/http` is now a dependency of this package (the mount reads its `devtoolsPath`), and `@qadi/react` an optional peer, read only by `@qadi/devtools-ui/react`.

  Upgrade: replace `<QadiDevtools unknownParents={...} {...feed} />` with `<QadiDevtools url="/api" />` inside the provider (add `catalogue` for the role graph), `devtoolsMount({ options })` with `devtoolsMount({ ...options })`, and pass `url` where you passed a stream source. A host that mounted the dock in production and expected the pill at load now sees nothing until the chord's probe answers 200; pass `onLoad` to observe it. See "0.13: devtools in two calls, and the dock loads on demand in production" in the upgrade guide, `/docs/reference/upgrading/`.

- 7260366: An Effect UI host can pause its page at a log row. `devtoolsTimeTravel(options?)` from `@qadi/devtools-ui/effect-ui` records the page into a log of 1,000 entries (`TimeTravelOptions.size` changes it) and registers its roots, and the `DevtoolsTimeTravel` service carries the pause to the dock. With it, the Inspector gains **Pause page here**: the page paints as it was when the dock first held that row, through Effect UI's frozen copy, which runs no Command, query, fetch, subscription or element mount, so nothing on a paused page can act. The status strip leads with `page paused at {time}` and a **Resume page** button, the lens is off while paused, and the page resumes on that button, a collapse, an unmount and a `subjectKey` change, one pause at a time. A host that keeps its own log composes the two with `MessageLog.fanout`, and mounts the dock in a root of its own, because pausing hides the paused root's container.

  The layer resolves through the package `imports` condition `#timeTravel` to the real one under `development` and to an empty one under every other condition, so a production bundle has no pause, and a React host has none either. New names: `devtoolsTimeTravel`, `DevtoolsTimeTravel` and the type `TimeTravelOptions`. Nothing existing changes.

- 81cb9cc: The Simulator shows a virtual duration as virtual: a run on the deterministic clock that an armed delay moved reads "600000 virtual ms" and says it counts the delays slept, where it read "not measured". A run that slept nothing still reads as not measured.

  Upgrade: nothing to change.

- 81cb9cc: The Why not tab shows a leaf it could not measure as not measured, naming the field the record does not carry, instead of counting it as denied. A branch that something holds says `blocked by:` and what, and the guard popover's closest line reads "Blocked by: …" only when every branch is held. A remedy that rests on what the record does not carry, on what an added role or relationship may bring, or on what a custom predicate reads, says "not certain" and why, in the warning ink, and under a `Live` or `Snapshot` source the fix it adds is really run. A field whose last value was removed shows `none`, and the trace table's `takes` cell no longer wraps.

### Patch Changes

- 81cb9cc: A policy tree puts "could not be established" in brackets after a node's reason, so the two no longer read as one sentence.
- 7260366: The dock, read by keyboard and by axe in two builds, with the corrections that reading found (ADR-QD-251, BEH-QD-1076 to BEH-QD-1079, INV-QD-517 to INV-QD-519). No option, export or entry point changes.

  **Forced colours.** Every state the dock draws by colour (the verdict tags and dots, the trace bars, the selected log row and policy, a pressed button, an unreached policy node, the tab underline) now has a rule in system colours with a cue that is not colour, and a closed classification in `ForcedColours.test.ts` requires one for every state modifier the stylesheet adds. A pressed button keeps its label, which the system `Canvas` backplate hid, and the Policies rail marks its selected button with `aria-current`.

  **One description carrier.** An element described by `aria-describedby` no longer also carries a `title`: the Log's id, cause and erased-resource cells, the trace copy button, the unavailable `Diff` segment and the described Lens button. A pointer user loses the hover tooltip on those, and reads the same sentence where it already stands whole: the Inspector's id, cause and erased lines, the copy button's own result line, the reason shown beside the `Diff` segment, and the status strip's pause and guards items. The status strip's items keep their `title`, which is their only carrier.

  **Reflow and the overflow cue.** Both tablists (the dock's sections and the Inspector's sub-views) show that they scroll, with an edge shade at each end that has more behind it, and the dock reflows at 320 px and in the 280 px side dock: the panel is the one scroller under the toolbar and strip, every scroller leaves a focus ring its room, the Log keeps its policy track whole, and a chip editor or the `Policy JSON` textbox that takes focus is scrolled into view.

  **Focus on open.** Opening the dock focuses the selected tab after the renderer's first commit, on a 5,042-row log as on an empty one, and a rebuilt dock that held focus takes it at its new commit; no frame count decides it any more.

  Smaller corrections the journeys found: `Clear filters` and `Remove {chip}` put focus on the input they emptied, `Show decision` selects the Log's row and stops it following its tail, a Simulator run says its verdict once in the polite region, a pressed role chip says so with `aria-pressed`, every dock button reads in sentence case, and the dock's words come from `@qadi/devtools`' `dockText`.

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
- Updated dependencies [81cb9cc]
- Updated dependencies [2716def]
- Updated dependencies [5784bbd]
- Updated dependencies [ac7578f]
- Updated dependencies [184fcf2]
- Updated dependencies [7260366]
- Updated dependencies [4451011]
- Updated dependencies [81cb9cc]
- Updated dependencies [ac7578f]
- Updated dependencies [7260366]
- Updated dependencies [7260366]
- Updated dependencies [2716def]
- Updated dependencies [7260366]
- Updated dependencies [7260366]
- Updated dependencies [4451011]
- Updated dependencies [ac7578f]
- Updated dependencies [184fcf2]
- Updated dependencies [2716def]
- Updated dependencies [ac7578f]
- Updated dependencies [ac7578f]
- Updated dependencies [0f96ec5]
- Updated dependencies [7260366]
- Updated dependencies [bbd3a5c]
- Updated dependencies [bbd3a5c]
- Updated dependencies [7260366]
- Updated dependencies [2716def]
- Updated dependencies [7260366]
- Updated dependencies [184fcf2]
- Updated dependencies [2716def]
- Updated dependencies [9c85c38]
- Updated dependencies [184fcf2]
- Updated dependencies [5784bbd]
- Updated dependencies [0f96ec5]
- Updated dependencies [e95a349]
- Updated dependencies [7260366]
- Updated dependencies [7260366]
- Updated dependencies [bbd3a5c]
- Updated dependencies [2716def]
- Updated dependencies [7260366]
- Updated dependencies [bbd3a5c]
- Updated dependencies [ac7578f]
- Updated dependencies [81cb9cc]
- Updated dependencies [e95a349]
- Updated dependencies [81cb9cc]
- Updated dependencies [4451011]
- Updated dependencies [631a15e]
- Updated dependencies [b8f5cb8]
- Updated dependencies [7260366]
- Updated dependencies [7260366]
- Updated dependencies [7260366]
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
- Updated dependencies [0f96ec5]
- Updated dependencies [4451011]
- Updated dependencies [2716def]
- Updated dependencies [2716def]
- Updated dependencies [7260366]
- Updated dependencies [4451011]
- Updated dependencies [4451011]
- Updated dependencies [e95a349]
- Updated dependencies [ac7578f]
- Updated dependencies [631a15e]
- Updated dependencies [2716def]
- Updated dependencies [184fcf2]
- Updated dependencies [b8f5cb8]
- Updated dependencies [7260366]
- Updated dependencies [7260366]
- Updated dependencies [631a15e]
- Updated dependencies [18aee42]
- Updated dependencies [5784bbd]
- Updated dependencies [e95a349]
- Updated dependencies [9c85c38]
- Updated dependencies [184fcf2]
- Updated dependencies [184fcf2]
- Updated dependencies [b8f5cb8]
- Updated dependencies [bbd3a5c]
- Updated dependencies [631a15e]
- Updated dependencies [7260366]
- Updated dependencies [17c6864]
- Updated dependencies [bbd3a5c]
- Updated dependencies [17c6864]
- Updated dependencies [ac7578f]
- Updated dependencies [5784bbd]
- Updated dependencies [5784bbd]
- Updated dependencies [7260366]
- Updated dependencies [4451011]
- Updated dependencies [e95a349]
- Updated dependencies [631a15e]
- Updated dependencies [0f96ec5]
- Updated dependencies [e95a349]
- Updated dependencies [4451011]
- Updated dependencies [0f96ec5]
- Updated dependencies [0f96ec5]
  - @qadi/core@0.13.0
  - @qadi/devtools@0.13.0
  - @qadi/react@0.13.0
  - @qadi/http@0.13.0
  - @qadi/effect-ui@0.13.0
