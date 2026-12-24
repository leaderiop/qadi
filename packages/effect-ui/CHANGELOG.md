# @qadi/effect-ui

## 0.13.0

### Minor Changes

- 631a15e: `@qadi/effect-ui` is a new package that binds Qadi to Effect UI (`effect/ui`, peer `effect ~4.2.0`), reading every decision through `@qadi/core`. It exports the subject: `SubjectState`, the schema (and type) of the state a binding keeps for it (`undefined` until it is known, then the subject's key and the subject as a redacted wire form); `QadiSubject`, the read-only shared value components read through `qadiReads`; `SetSubject`, the one command that writes it, whose args hold the subject redacted so the message log never prints it; and `subjectInitialValue`, which seeds it through `AtomRegistry.layerOptions({ initialValues })`. It exports the decision query: `QadiDecision` (its arguments' type is `DecisionArgs`), a query keyed by subject key, policy reference and optional resource; `decisionLayer(catalog, { role, evaluate, disclose?, onSeedSuperseded? })` (its options' type is `DecisionLayerOptions`), which answers it with a required `role`, interrupts an entry asked for another subject, and in the server role turns every failure into an interrupt so no failed decision is ever stored; and `localEvaluation(services)` (an evaluation's type is `DecisionEvaluation`), which evaluates in the same process and fails closed without a subject. It adds `remoteEvaluation({ url })`, the documented browser choice: entries asked within a 5 millisecond window go out as one `POST` of a `DecisionsRequest` through the ambient `HttpClient`, at most 100 rows each, batched per subject key and policy reference, and each entry is completed on its own from its reply row by id, so a missing row, an undecodable reply, a failed request or one that has not answered within 10 seconds fails only the entries it concerns with `DecisionUnavailable("Evaluation")`, and a reply for another subject interrupts the batch. It adds the two ways a component asks a decision: `decision(ref, { resource? })`, a `query` entry that is never restored from history and drops the previous subject's answer on a switch, and `decisions(ref, { resources })`, a `queryMany` entry that is never restored from history; both build their arguments from the asking subject's key alone (`qadiReads.qadiAsking`, the page's subject but for a development sandbox), so a component whose `reads` lack `qadiReads` does not compile, and an unknown subject disables the entry. A resource reaches them only as a `ProjectedResource` (the type), made by `projectFor(catalog, ref, resource)`: core's projection for the ref's policy, then the wire form, with a `Date`, a `bigint` or a `NaN` a typed refusal and never a throw, and a projection made for one policy refused for another (the policy's name is carried in an invariant phantom field beside a `Projected` brand). It adds the readers a view uses to turn a decision result into what it renders, each pure, each reading through `@qadi/core`'s `outcomeOf` with the subject state as its last parameter, and an unknown subject reading as pending: `gate(result, arms, subject)` renders the arm the result selects (`GateArms`, with `allowed` required and `denied`, `obligated`, `pending` and `failed` optional, an omitted arm rendering `undefined`): a first ask and a re-check are `pending`, a failure is `failed` else `denied`, a denial is `denied`, an allow with a binding obligation is `obligated` else `denied` (never a plain allow), and any other allow is `allowed`; the `denied` arm, standing in for a failure or an obligated allow, receives that outcome (`DeniedOutcome`). `isAllowed(result, subject)` is true only for an allow with nothing binding left, `visibleOf(result, subject)` is an allow's visible fields, and `isVisible(result, field, subject)` is true when an allow shows that field; an allow carrying a binding obligation is not visible, so `visibleOf` is `undefined` and `isVisible` false for it, and an advisory-only allow still shows its fields. `decisionAt(results, ref, row, subject)` reads one row of a `decisions` list by the args recomputed from the subject's key, the reference and the row, never by position: a row the list does not hold, an unanswered one and an unknown subject read as pending, so after a subject switch every row reads pending and none shows the last subject's allow. A waiting seed reads as its verdict only for the subject key it was decided for. `Can` and `Cannot` are the headless components most views use: each owns one decision query and reads the shared subject, and a consumer places one as `Can(h, { props: { policy, resource? }, view })`, whose `view` receives `{ result, subject, render }`, where `render` is `gate` for that result and subject. `Can`'s `render` requires `allowed`; `Cannot`'s requires `denied`, takes optional `pending` and `failed` (`CannotArms`), and renders nothing for an allow, an obligated one included. A gate's `resource` prop is a plain `ResourceWire`, a `ProjectedResource` made for any one policy included, because a component's props are not generic per instance and decoding a prop cannot show which policy a resource was projected for. It adds the re-check of a hydrated page: `RecheckOnAdoption`, a component the app places once under its root, which on the first edge after the page adopts its server render, and only on a hydrated page, invalidates `QadiDecision` by query so every hydrated seed is asked again on its first watch (an app that does not place it leaves its seeds un-rechecked until they go stale); `RecheckDecisions`, a command with no arguments that lists `QadiDecision` in its `invalidates`, to re-check on demand, the way a mutation that can change a decision does by listing it in its own; and `onSeedSuperseded`, an option of `decisionLayer`'s client role called with a `SeedSuperseded` (the policy reference, the resource, the seed and the answer) when a re-check's verdict differs from its seed, a throw from it contained and logged as one warning naming the thrown value, so the entry keeps the decision it evaluated, counted by core's `hydrationRechecksTotal` and `hydrationMismatchesTotal`. It adds `readPageState(text)`, the one parse of a server page's state: an `Effect` that never fails and answers a `PageStateReading`, `Adopt({ state })` (the decoded renderer state, branded `PageState`) or `Fresh({ refusal, entries })`, whose `PageStateRefusal` is closed over `NotJson`, `TooDeep`, `Malformed`, `Static`, `ForeignSubject` and `Failure`. A client adopts the server render whole or reads nothing from it: any disagreement (another subject's entry, a seed naming another key than its arguments, a failure, a static render, decision entries with no `"server"` marker beside them, a payload nested past the bound) refuses the whole payload, and each refusal is counted as one hydration drop in `@qadi/core`'s `qadi_hydration_dropped_total` before it is returned, under a reason: `MalformedPayload`, `PayloadTooDeep`, `PayloadSubjectMismatch`, `StaticPayload` or `PayloadWithFailure`, so the devtools hydration block shows it. A refused page is rendered fresh by the app, which hands no state to hydration and so asks every gate for itself. The guide, with examples that compile against the package, is the `@qadi/effect-ui` page of the docs site.
- 7260366: `decisionLayer` takes an optional `gates`, a registry from `@qadi/core`'s `makeGateRegistry`, so the dock lists the gates a page renders. It is opt-in and client-only: each mounted `Can` and `Cannot` is listed as one `"effect-ui"` instance holding the policy reference its prop names, with its state from the one `outcomeOf` read, and leaves the registry when it unmounts. A change of its state ends that registration and starts the next, under a fresh id and at the end of the registry's order, so a registry listener hears two notifications for it, an id is not stable across a state change and a lens pick held by id does not survive one; with no `gates`, a registry with no writer or the server role, nothing registers. The dock joins such a gate to the React guard that asks the same question on the same resource.

  A page state the client refuses is now counted as one hydration drop in `@qadi/core`'s `qadi_hydration_dropped_total`, under `MalformedPayload`, `PayloadTooDeep`, `PayloadSubjectMismatch`, `StaticPayload` or `PayloadWithFailure`, and the adopted entries, the re-checks and the mismatches are written to core's other hydration counters, where the dock's hydration block reads them. `qadi_effect_ui_page_state_refusals_total` is not declared.

- 7260366: A `Can` or `Cannot` registered through `decisionLayer({ gates })` now writes `decisionId`, the evaluation id of the decision it renders (`@qadi/core`'s `decisionIdOf`), so the dock links it to its log row and flashes it when it is decided again. It renders no marker element and hands the registry `element: undefined`, so the dock lists it as not locatable (headless, it has no node of its own) and the lens draws no box for it; the render is the same whether or not it is registered. With no `gates`, a registry with no writer or the server role, nothing registers, as before.

  Upgrade: nothing to change in a gate. A test that compares a registered instance whole includes `decisionId`. ADR-QD-243.

- 7260366: The decision layer has a development-only override seam (ADR-QD-248). `@qadi/effect-ui` gains an internal `#sandbox` import condition, shaped like `@qadi/devtools-ui`'s: under `development`, a client-role `decisionLayer({ gates })` registers a seam that can hold an override, and under every other condition it registers none. While an override is set, every `Can`, `Cannot` and `decision` entry is decided in the override's own services under a subject key minted for that activation, and never through the host's `evaluate`, its decisions route or `SetSubject`. A hydration seed of the real subject is never read for it, and the hydration counters do not move. The override ends when it is left, when the page's own subject changes and when the decision layer's scope closes.

  `sandboxSeamOf(gates)` is the one new export: the seam of the decision layer built over a gate registry, `undefined` outside development, for a layer built without `gates` and when none is built over the registry. The seam's type is package-private.

  The seam also tells the island who the page is (`yourself()`), announces an end the page makes (`subscribe(listener)`), asks a held `Rechecking` question again once it has an answer (`reask(key)`) and answers whether a key is one it minted for an activation in its layer's life (`owns(key)`), which the island reads so it does not take its own sandbox's key, the current one or an earlier one, for a change of subject; none of them is exported. `@qadi/effect-ui` is an optional peer of `@qadi/devtools-ui`; nothing here needs an upgrade.

  The sandbox never moves the page's own subject (CR-C-01, BEH-QD-1034). `QadiSubject` stays the page's real subject for the whole of a sandbox, so a host query keyed on `h.reads.qadiSubject` is asked once, not again because a sandbox started, switched or ended. `qadiReads` gains a second member, `qadiAsking`, a read-only value the binding keeps private to itself: the sandbox's subject while one is set, else `QadiSubject`. `decision`, `decisions`, `Can`, `Cannot` and the headless readers (`gate`, `isAllowed`, `decisionAt`, `visibleOf`, `isVisible`) are built from it, so the `reads` an entry's `args` receive (`Asker`'s `reads`, package-private) is now `{ qadiAsking }`, not `{ qadiSubject }`.

  Upgrade: a component that lists `reads: qadiReads` and passes `h.reads.qadiSubject` to a reader should pass `h.reads.qadiAsking`, which is the same value outside a sandbox and the sandbox's key inside one, so a reader is handed the key its entry was asked for; nothing else changes, and a hand-written `reads` object that picked only `qadiSubject` for a component that asks decisions adds `qadiAsking`. Host code that reads the page's own subject keeps `qadiSubject`.

  The seam's refusals are a closed `SandboxKeyUnavailable` reason: `SubjectRefused`, `KeyNotMinted` (the key is made with Web Crypto, so a page opened over plain `http` on an address that is not `localhost` is refused) and `NoBinding`, which `enter` answers once the decision layer's scope has closed; an `enter` whose key was still being minted at the close is discarded and leaves nothing set. A failed answer is an answer for the re-ask (a `Rechecking` hold on a faulted question re-asks), the re-ask waits on the entry's own change stream in the override's scope, and leaving asks the host nothing again however long the sandbox lasted.

### Patch Changes

- b8f5cb8: A hydrated page with a `Can` or a `Cannot` re-checks its seeds by itself. Each gate issues the start-up re-check from `init`, and only the first to run after adoption invalidates the decisions, so a page of many gates re-checks once and a fresh page issues no extra fetch. `RecheckOnAdoption` is still exported, for a page that asks only through `decision` or `decisions`. When such a page places neither and a held seed is re-checked late by anything else, the client layer logs one warning per build.
- 7260366: The dock model's timeline feed keeps its drop ledger honest: a timeline listener that reconfigures the feed no longer leaks the old read's loss into the new read's ledger, a source that fails with live records waiting for a frame folds them instead of dropping them uncounted, and `bounds` follows a restart, a flush that changes nothing and a fold while the view is paused. An Effect UI `Can` or `Cannot` registers the state its render reads from the moment it mounts, not after its start-up re-check answers. A gate registry whose id already reads like a disambiguated one (`x~1`) no longer lets a later registration overwrite a live entry.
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
