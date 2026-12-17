# ADR-QD-247 — Policy work: pins, export as a test, a diff witnessed by evaluation, impact replay from recorded leaf verdicts, and session coverage

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-247                                                       |
> | Revision       | 1.12                                                               |
> | Effective Date | 2026-12-08                                                         |
> | Status         | Accepted — amends ADR-QD-246, ADR-QD-245, ADR-QD-242, ADR-QD-241; reads ADR-QD-002, ADR-QD-004, ADR-QD-055, ADR-QD-094, ADR-QD-146, ADR-QD-234, ADR-QD-235 |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.12 (2026-12-16): Note: the pins, diff and replay shapes as built (PinStorage's seven members, PolicyDiffState's seven, the two chunk sizes, ReplayResult's evaluationId, no PinDraftBadge, eighteen mount options), read against the code (CCR-QD-623)<br>1.11 (2026-12-09): Decided autonomously (code review of phase 125, groups B1, A and C): a pin id is an integer from 1 to 2^52 and a list that repeats one is refused whole; two tabs converge on the pins through the `storage` event, with the residual window stated; an unasserted pin is exported as running only when its question ends in a decision, every erased path is a placeholder and `reproduces` is the text's own comparison; an unresolved pin's "Open in Simulator" is disabled with its reason, a pin from a withheld record is announced, the end of a run is announced by the shell; D-10 stated as built (fixture builders, `scriptedPort` only for a recorded port failure); the spike's enforcement and the replaced stop record stated as they stand (CCR-QD-564)<br>1.10 (2026-12-09): Decided autonomously (code review of phase 125): an earlier revision is the one first seen earlier; a record whose seed does not calibrate is asked only behind the grant, as an unnamed synthesised question; a kept diff result is marked stale when its questions move; Stop classifies the pairs that finished instead of running them again; coverage counts what the timeline's fold admitted; a diff with no widening still says its narrowings; a draft's coverage says it has no decisions; the replay counts only the records it compared (CCR-QD-564)<br>1.9 (2026-12-09): Decided autonomously: a named pin resolves through the declared policies for both its badge and its export, and a diff witness is exactly the question built and run, named by one phrase (CCR-QD-564)<br>1.8 (2026-12-09): Surface: ten more names the replay unit's public signatures carry (ReplayBase, ReplayPass, ReplayWindow, ImpactReplayOptions, ReplayEnvironment, ReplayScope, ReplayPartial, ReplayPassName, ReplayPlanWords, ReplayedParts), 81 lines in all (CCR-QD-562)<br>1.7 (2026-12-09): Owner decision states the measured reach: allowed HasRelationship and HasActed records reproduce and are answered<br>1.6 (2026-12-09): Owner decision: the replay source ships as measured, overriding the spike's stop (CCR-QD-561)<br>1.5 (2026-12-09): Measured: the replay-source spike's verdict, stops: HasRelationship, HasActed and HasNotActed calibrated_share 0 against >= 0.9; the other 15 measures pass (CCR-QD-561)<br>1.4 (2026-12-09): Surface: seven more names the diff view needs (`DiffBase`, `DiffResult`, `QuestionSources`, `DiffCounts`, `LeadParts`, `QuestionParts`, `NodeLabels`) and `StructuralChange` is a type only, 71 lines and 59 if replay stops (CCR-QD-562)<br>1.3 (2026-12-08): Surface: the 64 pre-stated ADDED lines in compare form, 12 of them the replay unit's (52 if the spike stops it), and the shape changes the comparison cannot see (CCR-QD-562)<br>1.2 (2026-12-08): Consequences: the island owns two page-storage keys, preferences and pins, added alongside (CCR-QD-561)<br>1.1 (2026-12-08): Pre-registered criteria: the replay source's S1 to S5, their measures and bounds, and the decision rule, committed with spike/criteria.json before any spike code (CCR-QD-561)<br>1.0 (2026-12-08): accepted, with the pin, export, diff, replay, coverage and process decisions of Phase 125, their bounds and the replay-source spike's pre-registered criteria, stated before any source edit (CCR-QD-561) |

---

## Context

A policy author using the dock today can read a decision (`inspect`), ask why it was denied (`whyNot`), see what would change it
(verified remedies) and compare two points in time (`timelineDiff`). What the author cannot do is the work around a policy edit:
**keep the checks they care about** and see them break as they edit, **turn a check into a test** that CI runs, **see what a draft
would newly allow**, **see what a draft would have changed in the traffic already recorded**, and **see what the session never
exercised**. Phase 125 adds those five (DVPOL-01 to DVPOL-05).

Each is a place where a tool can say something false and be believed:

- A pin is kept in browser storage, where any script on the origin can write it and the next user of the browser can read it.
- An exported test is text a person commits and CI runs. Whatever a record or a pin held, a subject id, a resource value, a quote
  character, becomes permanent code, and an erased value must stay erased.
- "Widenings (0)" is read as "safe to ship". A diff that walks policy tags, or that is read as a proof, says it falsely
  (PITFALLS C5).
- "3 changed of 412" is read as production evidence, and a record carries no subject attributes and no port answers
  (ADR-QD-234), so a replay of one is a guess unless it is shown to be more.
- "Never asked this session" is read as "safe to delete".

The phase threat model (`T-125-01` to `T-125-21`, in the phase directory) names the assets: pins in page storage, the exported
text, the diff's verdicts, strengthened (synthesised) questions, the replay's answers, the recorded decisions, the host's ports,
sink and cache, and coverage. The rule of the phase is the rule of Phase 124 and of ADR-QD-004: **nothing in devtools computes a
verdict. Every answer comes from core's `evaluate`, run through `simulate` in the sealed environment (ADR-QD-146).**

## Decision

**Policy work is five models in `@qadi/devtools` (`Pins`, `ExportTest`, `PolicyDiff`, `ImpactReplay` with `ReplaySeed`, and
`Coverage`), their sentences beside them, rendered by the island, which decides nothing (INV-QD-478).** The decisions below are
Phase 125's D-01 to D-40. Each subsection names the decisions it states, the alternatives each rejected and why; a decision marked
"decided autonomously" was made under the owner's standing instruction (decide, prefer the complete and clean option, breaking
changes are fine because nothing is released, closed unions over widening), and the owner approved the six pre-phase expectation
changes listed under f. below.

### a. Pins (D-01 to D-08, DVPOL-01)

**A pin is a question the simulator could run, plus where it came from, and nothing captured (D-01).** A new public model,
`packages/devtools/src/model/Pins.ts`. A `Pin` holds a stable id (a counter in the pin store, never a random value), a label, the
policy it asks about, the `SimulationInput` (subject id, roles, permissions, subject attributes, action, resource and the fixture
rows), an optional expectation (`PinExpectation`: absent, `Allow` or `Deny`) and its origin.

| Part | Members |
| ---- | ------- |
| `PinPolicy` | `Named { name, pinnedAt }` for a policy a declared catalog or a record's `policyRef` names, holding the name and the hash it was pinned at and **no body**; `Inline { policy }` for a policy no catalog names, holding the body |
| `PinOrigin` | `Simulator`, `Decision { evaluationId }`, `Lens { decisionId }` |
| notes | `capturedFrom` states that the pin was made from a `Live` or `Snapshot` run and that it holds the form's fixtures, never the captured answers; `unseeded` states the fields a replay left unseeded (`unseededByReplay`), and after the replay source lands (h.) the recorded-leaf seed's |

There are three ways in: "Pin" on the Simulator's current question; "Pin" on a Log row or its Inspector, which pins
`replayInput(entry)`; and "Pin" in the lens popover, which pins the gate's linked decision exactly as the Log row does.

**`Pin` is the decoded type of a public schema, `PinWire` (schema-first, AGENTS.md section 7).** A pin crosses a trust boundary:
it is written to page storage and re-read from text any script on the origin can write, so the type and its codec are one
definition, the policy body through core's policy schema, and not two descriptions that drift. `PinWire` is public so Phase
127's pins resource decodes the same value (D-08).

**The pin store is persisted per origin through one more island storage key, and the trust boundary is the decoder (D-02).**
`packages/devtools-ui/src/PinStorage.ts` sits beside `Preferences.ts` and reuses its `StorageLike` and `pageStorage` shape. The
key is `qadi:devtools-ui:pins`; the value is a versioned envelope `{ v: 1, pins }`, written on every pin change and read at
mount and again when another tab of the origin changes the key (the `storage` event; two tabs converge, WR-A-06). `decodeStoredPins` (in `@qadi/devtools`) is the only reader. It checks the text length against `PIN_TEXT_BOUND` **before**
any decode, decodes through core's `untrustedDecoder` with `unknownKeys: "refuse"` and the depth guard, closed literals, and
checks the count against `PIN_BOUND`. It answers a closed value and never throws:

- `PinStorageRead = Empty | Stored { pins } | Unreadable { reason: PinStorageRefusal } | Unavailable { detail }`
- `PinStorageRefusal = OtherVersion | NotJson | TooDeep | TooMany { bound } | TooLong { bound } | Malformed`

Storage access runs in `Effect.try`; a blocked or throwing storage is `Unavailable`, leaves an empty, working pin list and the
dock says pins will not be kept.

**Which storage: `localStorage` under the development mount, `sessionStorage` under the on-demand mount, and a refused store is
never overwritten (D-03).** The eager (development) mount keeps pins across browser restarts, as a policy author expects. The
on-demand mount (every other `#mount` condition, which a production host serves to authorized viewers) keeps them for the tab
only, so a shared machine does not hand one viewer's questions to the next. The mount chooses and passes the choice in as
`PinStorage { mode, read, write, clear }` with `PinStorageMode = "Browser" | "Tab"`; nothing reads an environment at run time
(AGENTS.md section 6). A stored value that fails to decode is `Unreadable { reason }`, with a "Clear stored pins" control, and
the dock **writes nothing over it until the viewer clears it** (INV-QD-490), so a newer build's pins are not destroyed by an older
one. There is no pins file and no server storage in this phase (D-08): the pin codec is public, a file the dock writes or reads
is deferred to Phase 127, and server-side storage is a FEATURES anti-feature that would need a store and an auth model.

*Ids, duplicates and two tabs (decided autonomously, CCR-QD-564).* A pin's id is an integer from 1 to 2^52, so the counter's next id
(the greatest held, plus one) is exact and never rounds onto a held id, and a stored list that holds an id twice is refused whole as
`Malformed` and never written over (INV-QD-490): a session cannot address two pins by one id, and the run settles a pin by its job and
not by its id. `PinStorage` has a required `changed(listener)`, how a store tells the session that the page's value moved under it: the
island's store follows the `storage` event for its own backend and key, in the mount's scope, re-reads through `decodeStoredPins`
and calls the listener only when the text is not the one it last read or wrote, so the tab that wrote hears nothing. The session adopts
a list that decodes (a pin that came back as it held it keeps its badge and does not run again) and writes over none it has not seen;
a value it cannot read leaves the list as it was and stops writes, as at the mount. A write made before the event arrives can still
lose to the other tab's: the event is asynchronous, and the window is stated and not closed.

**Badge, re-run and expectation: one closed state per pin, and only a touching edit re-runs it (D-04).**

- `PinBadge = Pending | Allowed { fields, obligations } | Denied | Failed { error } | Unresolved { reason }`. `Unresolved` is a
  named policy no catalog or sighting knows yet, an inline body that no longer decodes, or a pin whose question cannot run (a
  missing action). A failure is never shown as a denial (INV-QD-006).
- A pin runs through `simulate` under `Fixtures` with its own input, never `Live` and never `Snapshot`, with the `deterministic`
  clock, sequentially, through one stated run owned by the pin store (`makeStatedRun`, ADR-QD-200). It causes no I/O.
- What re-runs a pin, and nothing else: the pin itself changes; the content of the policy it names changes (the name resolves to
  a revision whose `policyHashOf` differs from the hash it last ran against, including its first resolution after a reload); or
  the explorer's draft of that policy changes (D-05). A pin on another policy keeps its result, and a test counts the runs.
- `PinAssertion`: with an expectation the pin is an assertion, `Pass` when the badge is the expected verdict and `Fail`
  otherwise; an `Error` badge is `Fail` with the error stated, never a pass for an expected `Deny`.
- `PinTally = { passed, failed, pending, unresolved, unasserted }`, worded "12 ok · 1 fail" with the other counts after it,
  shown in the Pins tab and in the status strip while any pin is asserted.

*The run-rebuild reading (decided autonomously).* A new `subjectKey` closes a run (ADR-QD-245), so the next run's pin session
starts from the mount's current pin list and runs each pin once on its first resolution, exactly as after a reload. D-04's "a
subject switch re-runs nothing" is read as: within a run, nothing but a touching edit re-runs a pin, and a source change or
hydration runs no pin, because a pin carries its own subject and runs only against fixtures.

**A held draft shows its own verdict on the pins it touches (D-05).** When the explorer holds a draft over a policy, every pin
naming that policy (or, for an inline pin, holding a body `Equal` to the policy the draft was made from) runs again against the
draft and shows a second badge marked "draft", with its own tally ("draft: 11 ok · 2 fail"). Dropping the draft drops the second
badge. A pin pair is `PinDraftBadge`; the author's loop is edit, then see which assertions break.

**The pin store is a model session, and the Simulator is the pin editor (D-06).** `DockModel` gains a `pins` member, a store with
`subscribe` and `getSnapshot` and synchronous commands (`pin`, `unpin`, `expect`, `rename`, `clearStored`), built in the model's
scope like `simulation` and `whyNot`, running every pin with `simulate` through `makeStatedRun`. "Open in Simulator" reseeds the
existing `SimulationSession` with the pin's policy and input; "Update pin" in the Simulator writes the edited question back. The
`AgreementFeature` union gains `pins`, whose runner asserts a pin's badge equals `evaluate` of its question.

**A `Pins` tab (D-07)**, placed after `simulator`: the list with each pin's badge, draft badge, expectation toggle and origin, the
tally, "Open in Simulator", "Copy as test" and "Remove", an empty state that says how to pin, and the stored-pins refusal.
`TabId` gains `"pins"`.
*Decided autonomously (CCR-QD-564).* The tally is the panel's card title, on the line it shares with "Export pins". "Open in
Simulator" is `aria-disabled` with its reason for a pin whose policy cannot be put there (an undecodable body, an unknown name) and
opens a pin that only cannot run. A pin made from a record withheld from the viewer is made and announced as one whose outcome is not
its expectation, and the status strip's pins item is never healthy while an asserted pin cannot run. The end of a diff or replay run a
press started is announced once by the dock's shell, whichever panel is mounted when it ends.

Rejected: pinning a `Question` (a core value with the real subject, which the export rule forbids carrying out, and which no
record has); pinning a record's id only (the record is evicted, and a pin must outlive it); keeping a named policy's body (a pin
is meant to run against the current revision of its name, not a frozen copy); `effect/persistence`'s `KeyValueStore`
(`layerStorage`, `toSchemaStore`), which is `@stability unstable` at 4.2.0 and whose `toSchemaStore` decodes with `Schema`
directly, past `untrustedDecoder`'s depth guard and strict keys, which `UNTRUSTED_DECODE_BUDGET` exists to forbid; one key holding
preferences and pins together (a refused pin list would take the preferences with it); `localStorage` everywhere (production pins
outlive the viewer's session on a shared browser); `sessionStorage` everywhere (development pins would not survive a restart,
which the author loop wants); keying storage by a digest of `subjectKey` (a hash of a low-entropy id is the pseudonymisation
Phase 120 refused); re-running a pin only when the edited node is on its evaluated path (unsound under a non-`First` field
strategy and `Rules` ordering, and it needs a policy walk); re-running every pin on any edit (the success criterion is that only
the pins an edit touches re-run); replacing the current badge with the draft's (a draft is not the deployed policy); pins inside
the Simulator tab (pins come from three places and their tally is read from any tab).

### b. Export as a test (D-09 to D-13, DVPOL-02)

**`exportTest` is a public function in `@qadi/devtools` over a closed source that cannot hold a `Question` (D-09).**
`packages/devtools/src/model/ExportTest.ts`: `exportTest(source, options?)` returns `Effect.Effect<ExportedTest>`, because it runs
the written question through `simulate` first (the reproduce check below). `ExportSource = Decision { entry: TimelineEntry } |
Pin { pin } | Pins { pins }` (`Data.TaggedEnum`), and `ExportedTest = Exported { text, placeholders, left, reproduces } |
NotExportable { reason }`. `NotExportableReason` is closed: `Withheld`, `ObligationOnly`, `FailedWithoutTrace`,
`PolicyUnresolved` and `CatalogNameNotIdentifier`. `Pins` exports only pins with an expectation, each one `it.effect`, and `left`
counts the pins left out and why ("3 pins have no expectation"). A decision's expectation is its recorded verdict, stated in a
comment with its evaluation id. A negative type pin with its positive twin refuses a `Question` and a `SimulationQuestion` (a
`NOT_CALLABLE_PIN_BUDGET` row), the type-level form of INV-QD-493.

**The text's shape: house style, fixtures as core's fixture builders, the policy embedded or imported (D-10).**

- Imports: `import { describe, expect, it } from "@effect/vitest"`, `effect/*` as namespaces (AGENTS.md section 1) and named
  imports from `@qadi/core`. Each case is `it.effect(name, () => Effect.gen(function* () { ... }))`.
- The policy is by default embedded as a JSON value decoded by core's `fromJsonValue`, so it is the one codec's output
  (ADR-QD-002) and a `HasCustom` node appears as data, never as a `hasCustom(` call (ADR-QD-055's `HAS_CUSTOM_BUDGET` is not
  spent). When the host tells the dock where its catalog lives (`TestExportCatalog { module, exportName }`, the island's
  `testExport` mount option) and the policy has a declared name, the text imports that catalog and resolves the policy by name,
  so the CI test runs against the live policy and fails when it regresses; the hash it was exported at is a comment. The module
  specifier is emitted as a `JSON.stringify` literal and the export name must match one identifier pattern, else the result is
  `NotExportable { CatalogNameNotIdentifier }` (T-125-06).
- The subject and fixtures: `currentSubjectLayer` with the question's subject; each port the question has data for is core's own
  fixture builder over that data (`attributeResolverFromRecord`, `relationshipResolverFromEdges`, `decisionHistoryFromEvents`,
  `signatureHistoryFromSignatures`), merged with `mergePorts`; every other port its fail-closed default (`AttributeResolverNone`,
  `RelationshipResolverNever`, `DecisionHistoryUnknown`, `SignatureHistoryNone`, `CustomPredicateNone`), as `simulate` under
  `Fixtures` answers it. `scriptedPort` is written only for a recorded port failure
  (`scriptedPort(<port>Port, () => PortReply.fail(...)).layer`), the failing port having no stand-in. The run is core's `evaluate`
  inside `evaluationEnvironment` with the clock `simulate` used, so the exported case is the dock's run written out. *As built (2026-12-09, CCR-QD-564): the decision first read "fixtures as
  `scriptedPort(port, replyTable(port, [...]))` rows". Core's fixture builders are the public form and the goldens compile and
  pass with them, so no reply table is written.*
- The assertion is the verdict (`isAllowed`) and, for an allow, its visible fields and obligations, as `expect` calls.
- *Decided autonomously (CCR-QD-564).* `reproduces` is computed with exactly the comparison the text asserts, never a looser one. A pin
  with no expectation reproduces only when its question ends in a decision; one whose question cannot run is written `it.effect.skip`
  with that reason, and an unasserted case binds nothing it does not read, so the text compiles under `noUnusedLocals`. Every key of the
  record's `erased` paths is a placeholder, whether the redaction removed it or reduced it.
- Never in the text: `as`, a non-null `!`, `any`, `// @ts-` directives, `async`/`await`, and the token `hasCustom(`.

**Every value is emitted as a literal no input can break out of, and an erased or unseeded value is a typed placeholder
(D-11).** Every string and value from a record or a pin reaches the text only through `JSON.stringify` (a string literal or a
JSON value), never interpolated into code, a comment or an identifier. Identifiers are synthesised from one closed alphabet: the
prefix `stand_in_` and a counter (`stand_in_1`, `stand_in_2`, ..., decided autonomously: one closed prefix and a counter leave no
input a way into an identifier). A comment carries no record value; the only free text in comments is the dock's own words.
A value the sink's redaction erased (the record's `erased` paths) or a field the replay left unseeded becomes a top-level `const`
before the cases, typed with the stand-in's JSON type, with a doc comment saying which path and why (`Erased` or `Unseeded`) and
"replace with the real value": an `ExportPlaceholder`. The stand-in is chosen to reproduce the recorded outcome where the model
can show it does (the export runs the written question through `simulate` before it answers; `reproduces` states the result);
where it cannot, the case is written **`it.effect.skip`** with a comment naming each placeholder to fill, so a pasted file never
asserts a guess (T-125-08). A property test (D-11) feeds hostile strings (quotes, backticks, `${`, `*/`, line and paragraph
separators, `</script>`) through every value position and parses the output with TypeScript's parser: the syntax tree has exactly
the template's statements and calls, and no `AsExpression`, `NonNullExpression`, `TypeAssertion` or `AnyKeyword` node.

**Proven in the devtools suite by goldens that compile, lint and run (D-12).** Generated files for a closed set of cases (every
leaf tag of the corpus, a composite with fields and an obligation, a failing port, an erased resource field, a log row with
unseeded grants, a `HasCustom` leaf, the declared-catalog form against a fixture catalog in the test directory, and an asserted
pins suite) are committed under `packages/devtools/test/exported/`. A test regenerates each and compares it byte for byte; the
goldens run as ordinary `@effect/vitest` files, are type-checked by `pnpm typecheck` and pass every house-style test-scope rule
(`PORT_DOUBLE_BUDGET` included, because a failing port is a `PortReply.fail` script). The `AgreementFeature` union gains
`exportTest`, whose runner asserts a reproducing export's question gives `evaluate`'s outcome.

**"Copy as test" and "Export pins" go through the island's one clipboard module (D-13).** On a pin, on a Log row's Inspector (the
`Test` sub-view, beside Raw JSON) and as "Export pins" in the Pins tab; the text goes through `Clipboard.ts` (`Copied |
Unavailable | Refused`, announced in the polite live region) and is shown in a selectable preformatted block, as the Raw JSON view
is, with the placeholder list above it. No file download.

Rejected: taking a `SimulationQuestion` (it can hold a `Snapshot` source whose captured answers no sink projected); exporting
unasserted pins by asserting their current badge (that turns an observation into an assertion silently); rebuilding the policy as
builder calls (needs a policy walk under `POLICY_WALK_BUDGET`, a second rendering of the policy that can drift from the codec, and
a `hasCustom(` call for a custom leaf); a placeholder helper in `@qadi/testing` (a new public name and a dependency for what a
typed `const` says); leaving placeholders as a type error (the success criterion requires the output to compile); a file download
(the clipboard and a selectable block cover it).

**A named pin resolves through the host's declared policies, in its badge and in its export (decided autonomously, CCR-QD-564).**
A named pin holds a name and a hash and no body, so what runs is the policy the host's catalogue declares under that name. One
resolver, `policyNamed(declared, name)` in `Catalogue.ts` (the inverse of `policyNameOf`), serves the pin badge, the replay of a
pin and the export; `PinDeps.declared` and `ExportTestOptions.declared` are how a host states it (`DockModel.declared()` is the
dock's), and a sighting move is only the cue to read it again. The export therefore runs a named pin through `simulate` like an
inline one and states `reproduces` from that run, in the declared-catalogue form (the resolved body's `policyHashOf` as the hash
comment) when the host named a catalogue and embedded otherwise, and `Exported` carries `policies` (one `Embedded` or `Declared`
entry per case) so the island words its policy lines from the answer and keeps no rule of its own. A name the declared policies
lack is `PolicyUnresolved` in both places. A skipped case with no placeholder says the dock's own run did not give the asserted
outcome instead of asking for a placeholder there is none of. Rejected: the export keeping its own label-based lookup over
sightings (two resolvers that agree only until a label is ambiguous) and always skipping a named pin (the shipped defect).

### c. The semantic policy diff (D-14 to D-20, D-31, DVPOL-03)

**`policyDiff` runs paired evaluations and never gives a structural verdict (D-14).** `packages/devtools/src/model/PolicyDiff.ts`:
`policyDiff(loaded, draft, questions, options)` runs both policies through `simulate` (`Fixtures`, `deterministic` clock) on every
question of a stated set and classifies each pair with the timeline diff's change classes, shared rather than restated
(`TimelineDiff.ts`' `changeOf` and `sameObligations`, and core's `FieldLattice`):

- **Widening**: loaded `Deny`, draft `Allow`; or both allow and the draft's visible fields are not covered by the loaded ones
  (`!sameVisibleFields(intersectFields(draft, loaded), draft)`); or both allow and the draft drops an obligation the loaded allow
  carried. **Narrowing** is the mirror of each. Incomparable field sets are both a widening and a narrowing, listed in each.
- **Failures**, a third list: any pair where either side failed and the other did not. An `Allow` where the loaded policy failed
  is listed there and counted in the widenings' header as "allowed where the loaded policy failed", never folded into a denial
  (INV-QD-006).

The result is `PolicyDiff = Identical | Diffed { widenings, narrowings, failures, structural, limits, evaluated }` (`Identical`
when the two policies are `Equal`); a row is a `DiffRow` (and a failed pair a `DiffFailure`); the session adds `Planned`,
`Running { done, total }` and `Cancelled { partial }`; `Done` and `Cancelled` also carry `stale`, how many questions changed since the run
started, because a change of the Simulator's question, a pin or the timeline keeps a finished result and marks it, where a change of
the draft, the base, the revision or the grant drops it (decided autonomously). `policyDiff` tells the session each pair as it
finishes, so Stop classifies the pairs that finished at once (`diffOfPairs`, the one place a pair becomes a row) and runs nothing
again. `policyDiffPlan` states the plan before any run ("N questions, 2N
evaluations, no I/O"), as `sweepPlan` does.

**Which questions (D-15).** Each is a `DiffQuestion` carrying its subject id and where it came from.

- Base questions: the Simulator's current question, every pin's question, and the questions replayed from the timeline's records
  of the loaded policy on the recorded-leaf seed (D-27). A record whose seed does not calibrate is not a known question and is
  never named as the recorded subject: only with the remedies grant is it asked, as a synthesised question with no grants, on
  `replayInput(entry).input`, named "{id}, holding nothing the record could show" (decided autonomously).
- Weakenings: `singleEdits(base)` for each base question (the `Edits` sweep), which reveals nothing the viewer does not hold.
- Strengthenings **only with the remedies grant**: `remedyEdits(draft, base)` and `remedyEdits(loaded, base)`, each branch's
  combined fix composed as Phase 124 composes it, from each base question and from an empty subject with each observed action and
  resource. A strengthening built from the loaded policy is a recipe for access, which the remedies permission governs
  (INV-QD-485); this **amends ADR-QD-246's scope**: the remedies grant also gates the diff's synthesised questions. Without the
  grant none is built or run, the remedy builder is never called, and the limits say so (`StrengtheningWithheld`).
- Bounded: `DIFF_QUESTION_BOUND = 500` candidate questions, stated before the run, with `omitted` counted. The run is
  sequential and chunked (D-31 below) and cancellable.

**Each widening names the subjects it reaches (D-16).** Widenings are grouped by the draft branch that newly allows, as the
draft's trace names it (the path of the outermost allowing node under the draft, through `inspect`; the outermost first is the
default when two draft branches allow one witness), so one row is one way in. Each row lists `affected:
ReadonlyArray<AffectedSubject>`, with `AffectedSubject = Known { subjectId, from: "Pin" | "Simulator" | "Recorded" } |
Synthesised { grants }`, the latter described by the edit labels for a strengthened witness ("any subject holding role
contractor"). Each row keeps one witness with both outcomes, so the view opens both explanations side by side. Narrowings are
grouped the same way under the loaded policy's trace.

**The limits are a closed list the result always carries, and the words never say "no new access" (D-17).** `DiffLimit`:
`QuestionsOnly { evaluated, candidates }` (always), `Omitted { omitted, bound }`, `StrengtheningWithheld` (no remedies grant),
`Unsynthesisable { skipped }` (requirements `remedyEdits` could not build, with its reasons), `CustomAnsweredByDefault` (a
`HasCustom` leaf answers its fail-closed default under fixtures, `NO_CUSTOM_PREDICATE_FIELD`), `ClockFixed` (time and history
leaves answered at the deterministic clock) and `NoBase` (no known question, only synthesised ones). An empty widening list reads
"No widening found among N questions", with the limits under it; the phrase "no new access" appears nowhere in the dock's words
(T-125-12).

**Only an evaluated witness may claim new access, by type (D-18).** A widening can only be built from two `EvaluationOutcome`s
that `simulate` returned, in the runner's module. The structural part, `structural: ReadonlyArray<StructuralChange>`, lists the
nodes that differ between `explain(loaded)` and `explain(draft)`, aligned by path and read through core's explanation folds
(`foldExplanationCases`; no identifier `POLICY_WALK_BUDGET` counts, so no budget row moves). `StructuralChange` has no verdict in
its type and its sentences say "changed node", never "widening". The `AgreementFeature` union gains `policyDiff`, whose runner
re-evaluates every witness with `evaluate` and finds the classification.

**Two property tests, each stated with what it proves (D-19).**

- **P1, completeness over the sweep**: for generated pairs of a policy and a draft over the corpus arbitraries, every pair `(q,
  weakening of q)` in the base set on which `evaluate` finds a widening is reported, with that subject. The `Edits` sweep is the
  oracle (FEATURES N6).
- **P2, every single-step policy weakening is reported**: a closed generator of single-step weakenings of a policy (drop a part
  of an `allOf`, add a part to an `anyOf`, replace a role or permission name with one the base input holds, widen or remove a
  `fields` restriction, drop an obligation, remove a `Not` around a leaf that is denied, add a `Permit` row ahead of a `Deny` row)
  applied to corpus policies; with the remedies grant the diff reports at least one widening for each, verified by `evaluate`. A
  weakening whose witness needs a value `remedyEdits` reports as `Unsynthesisable` is excluded from P2 only when the result's
  limits name it, and the test asserts that naming.

**Where it shows: a `Diff` view of the Policies tab (D-20).** `ExplorerView` gains `"Diff"` beside `Tree` and `Json`, available
while the explorer holds a draft: the plan line and a Run control, then Widenings, Narrowings and Failures as three labelled lists
with counts, the structural changes collapsed under them, the limits always visible, and the impact replay section below (g.).
Two catalog revisions of one name (two sightings) can be compared the same way, the older as loaded, the older being the one first
seen earlier this session (`PolicySighting.firstAt`), so revisions that decide alternately keep their order.

**Two sessions, diff and replay apart (decided autonomously).** The diff session and the replay session are separate stores over
the held draft, so a spike stop (g.) leaves the diff session whole and no diff code depends on the replay's.

**One chunk-and-frame runner serves both (D-31).** `ChunkedRun.ts` is a package-private module with two callers, the diff and
the replay: chunks of a fixed size, each followed by the model's injected `nextFrame` (or `Effect.yieldNow` with no frame),
publishing progress per chunk, owned by one stated run, interruptible. One function, two callers.

Rejected: a structural tree diff as the answer (PITFALLS C5: `Not` polarity, `Rules` order and effects and field strategies are
misread); a satisfiability engine (an opaque judgement path, a FEATURES anti-feature); exhaustive enumeration of subjects
(unbounded); strengthenings without the grant (a recipe one click from a reader, the hole Phase 124 closed for the Simulator);
one session for diff and replay (a spike stop would then leave a half-built session).

**A diff witness is exactly the question built and run, and one phrase names it (decided autonomously, CCR-QD-564).**
`diffQuestions` builds a recorded question on its calibrated seed (`seedOf`, supplied by `PolicyDiffSession`, which owns one fork
per decision of the loaded policy and keeps each answer by the record) and builds every question derived from it, its
weakenings and its strengthenings, from that same input; `policyDiff` runs `input` as given and seeds nothing. A weakening carries
the grant it drops (`edit`) and a synthesised question the known question it was built on (`of`), so `AffectedSubject.Known` can
carry `edit` and `Synthesised` a `subjectId`, and `policyDiffText.subject(question)` is the one phrase (`omar`, `omar without
role editor`, `omar with role reader`, `any subject holding role reader`) the witness, the failure rows and the affected line all
use. Before this a row named the base subject whose weakened or strengthened question was the one run, which could be a subject
the loaded policy allows (INV-QD-478: the island paints what the model answered). No new public name. Rejected: a wording-only
fix in the island (a second rule for naming a subject) and seeding inside `policyDiff` (an effect hidden in the evaluator that a
witness could not be checked against).

### d. Impact replay (D-21 to D-33, DVPOL-04)

**The whole area is a deferral unit that ends at the spike's verdict (D-21, D-24).** It opens with a replay-source spike whose
criteria are committed before any spike code (the `Pre-registered criteria` section below). The spike harness
(`packages/devtools/spike/replay-source/`, outside `src`, `files` and `tsconfig.src.json`, run by a package script) is committed
after them, and git order is the proof. The harness writes `results.json`, and `verdict.mjs` computes the verdict from the two
files; nobody reads it off a chart. At the verdict the spike directory is deleted and its shape is described in a "Measured"
addendum to this record.

**The candidate source, stated exactly (D-22).** For a `Decided` record with policy `P`, trace `T`, action and resource:

1. **Base seed**: a `SimulationInput` with the record's subject id, action and resource, and no roles, permissions, attributes or
   fixture rows.
2. **Seed from recorded leaf verdicts**: for every leaf of `P` whose node in `T` is `Allowed`, the edit `remedyEdits` would build
   for that requirement is composed onto the seed (the requirement enumeration stays in `Remedies.ts`, which gains the
   requirement's path; its `POLICY_WALK_BUDGET` count moves only if its identifiers do, with its reason). A `Denied` or
   `NeverResolved` leaf gets no edit. A requirement with no edit (`Unsynthesisable`, a custom predicate, a leaf under `Not` or a
   deny row) leaves the seed short, and calibration decides.
3. **Calibration**: `simulate(P, seed)` under `Fixtures` and the `deterministic` clock; the record is calibrated only when
   `diffTraces(T, T')` is empty and the change classes agree (verdict, visible fields, obligations). Otherwise `Unreplayable {
   reason: DoesNotReproduce }`.
4. **The draft**: `simulate(D, seed)`. Every leaf the draft's trace evaluated must be `Equal` (structurally, by core's `Equal`) to
   a leaf `T` evaluated, or be a `HasAction` leaf, or a `HasResourceAttribute` leaf whose record resource erased nothing;
   otherwise `Unreplayable { reason: UnrecordedLeaf { count } }`, because its answer under the seed is a guess. A calibrated
   record whose draft run fails is `Failed { error }`. Else `Same` or `Changed { kind, before, after }` by the change classes.
5. **Refused before any run**: `Withheld`, a recorded failure (`RecordedFailure`), any erased resource field or erased subject id
   (`Erased`), and a record of another revision of the draft's base name (not in Y, counted, D-33).

*The soundness argument.* Calibration with an empty trace diff means every leaf `T` evaluated answers its recorded verdict under
the seed; a draft that consults only those leaves, or leaves the record determines, follows the same answers it would under the
real input, so its outcome is the one the real input gives.

**The result union and its reasons (D-25).** `ReplayResult = Same | Changed { kind, before, after } | Unreplayable { reason } |
Failed { error }` (`Data.TaggedEnum`), with `UnreplayableReason = Withheld | RecordedFailure | Erased | DoesNotReproduce |
UnrecordedLeaf { count }`, closed (a new reason is a full-union edit). A `Failed` result is never a `Same` and never a denial.

**`ImpactReplay.ts` and `ReplaySeed.ts`, public from `@qadi/devtools` (D-26).** `replaySeed(entry)` is the source: it answers a
`ReplaySeed` or the reason it cannot (the `UnreplayableReason`). `impactReplay(draft, entries, options)` runs the two passes, and
`impactReplayPlan` states the plan (Y, the counts excluded and why, no I/O) beside the sentences. `DockModel` gains an
`impactReplay` session over the explorer's held draft. The `AgreementFeature` union gains `impactReplay`, whose runner is S1's
comparison over the corpus, kept as a permanent test after the spike.

**The seed upgrades the two features that read records (D-27).** Once the source lands, a pin or an export made from a Log row
uses `replaySeed(entry)` when the record calibrates (fewer `Unseeded` placeholders, and the export reproduces) and `replayInput`
otherwise; and the diff's base questions from records are seeded inputs. Both changes are in the replay plans, after the spike.

**Calibration runs first, as its own pass (D-28).** Pass one seeds and calibrates every record in Y, chunked, and the view shows
"N of Y reproduce" before any draft runs; pass two runs the draft over the calibrated records only. A cancelled pass one runs no
draft.

**What is shown: only the flips, the share, and the scope every time (D-29).** The list holds `Changed` rows only (bounded by
`REPLAY_FLIP_BOUND = 200`, the omitted count stated; the counts stay exact), each opening the recorded explanation and the
draft's side by side. Above it, always, whatever the counts and including an empty result: "replayed X of Y recorded decisions of
`name` (revision `hash`) between `first` and `last`", the drop total from the `DropLedger` (`Exactly` or `AtLeast`, never "0
dropped" when unknown), the records of other revisions not replayed, and "the timeline holds the newest N; older decisions are not
in this replay". The share changed is `Changed / (Same + Changed)` with both numbers. `Unreplayable` is counted by reason and
`Failed` counted, each with an expandable list of evaluation ids. Times are the records' own clocks, labelled as such (a remote
clock is not the page's).

**Chunked off the paint path, cancellable, and never live (D-30).** Both passes run through one stated run owned by the session,
on `ChunkedRun.ts`: chunks of a fixed size (at most 100, fixed by the spike's measurement), each followed by the injected
`nextFrame`, publishing progress per chunk; "Cancel" interrupts the run and the result is `Cancelled` with the partial counts
labelled partial. Every evaluation is `simulate` under `Fixtures`, so replay reaches no host port and causes no I/O; the plan line
says so.

**Where it shows (D-32).** The Policies tab's `Diff` view has a "Replay against recorded decisions" section with its plan line,
Run and Cancel, the calibration line, the summary and the flips.

**Y is the base revision's decisions in the timeline now (D-33).** The records in Y are the timeline's decision records whose
policy is `Equal` to the draft's base (by `policyHashOf`); records of the same name under another hash are counted and named, not
replayed, so a flip is the draft's and not an earlier deploy's. Obligation records and orphans are not decisions and are not in
Y.

Rejected: seeding from `replayInput` alone (it leaves every grant unseeded, so almost no record would calibrate); answering an
unrecorded leaf from a fixture default (a guess presented as an answer); replaying records of every revision of the name (a flip
would then be an earlier deploy's); an unbounded flip list (the page would carry a number it cannot read); running the draft
before calibration (a record that does not reproduce would still be counted).

### e. Coverage (D-34 to D-36, DVPOL-05)

**Reached nodes come from recorded decisions, accumulated as they arrive, per policy revision (D-34).**
`packages/devtools/src/model/Coverage.ts`, public: a store fed by the records the timeline's fold admitted (`TimelineChange.admitted`),
so an evicted record has already been counted and a record the timeline already held is not counted again. Per policy identity (declared name, else inline hash) and revision hash it keeps each node's
path key (`tracePathKey`, the alignment `inspect` gives through `foldAligned`) with counts of `Allowed`, `Denied` and the
decisions that reached it (a `NodeCoverage`, collected in a `RevisionCoverage`; the store is `Coverage`); a node with no trace
node in any record is unreached. Failed, withheld and orphan records add nothing (no trace to read). Bounded with `omitted`
counted: `COVERAGE_REVISION_BOUND = 50` revisions and `COVERAGE_NODE_BOUND = 2,000` nodes per revision. "Reset coverage" starts a
new session window, stamped with its start. `CoverageSource = "Recorded" | "Pins"`: `Pins` shows what the asserted pins exercise
instead, from the pins' own runs; simulations of the Simulator, the diff and replay never count. `DockModel` gains `coverage`.

**Shaded, hatched, and readable without colour (D-35).** On the Policies tab's Tree view a "Coverage" toggle shades a reached node
and hatches an unreached one, both as stylesheet classes and custom properties through the CSSOM (no inline style, AGENTS.md
section 13b); every node's accessible description carries the words ("reached 42 times this session", "not reached this
session"), so the pattern is never the only signal. A revision with no decision this session reads "no decision of this revision
this session", and a draft, which serves none, says so (decided autonomously).

**Roles and permissions never asked about, and the words are honest (D-36).** `neverAsked` answers `NeverAsked = NoDeclaredRoles
| NoDecision | Listed { permissions, roles }`. In the Roles tab, a "Never asked this session" section lists declared permissions
(`flattenPermissions` over the catalogue's roles) that no reached `HasPermission` leaf named, and declared roles that no reached
`HasRole` leaf named and none of whose flattened permissions was asked. A leaf is read through the explanation's requirement
(`kind` and its key), never by matching prose, with a test pinning that a permission's requirement key equals `permissionKey`.
Without declared roles the section explains that the catalogue's roles are needed (`NoDeclaredRoles`), and a session with no
decision says so (`NoDecision`), so neither is a blank panel. The word "unused" is never shown without "this session"; the heading
is "Never asked this session" (INV-QD-496).

Rejected: recomputing coverage from the retained timeline (eviction would un-reach nodes); counting every simulation (the overlay
would claim traffic that never happened); matching a leaf by its label (prose); the word "unused" alone (read as dead code).

### f. Process, bounds and approvals (D-37 to D-40)

**Plan order (D-37).** Spec first (this record, with the spike's pre-registered criteria, the behaviour document
`spec/behaviors/39-devtools-policy-work.md`, the invariants, the surface snapshot and `criteria.json`; no `src` edit), then the pins
model, codec and words; pins storage, the `Pins` tab and the "Pin" actions; the export model and goldens; the export actions; the
diff model, the chunked runner and property tests; the diff view; the coverage model, its overlay and the Roles section; the
replay-source spike (a stop ends DVPOL-04's work there); the replay seed, impact replay and the upgrades; the replay section;
and examples and end-to-end proof, with the records last (BEH, INV and CCR rewritten as built, traceability, `spec/overview.md`,
`spec/devtools-spec/` claims, AGENTS.md sections 6 and 13b where they change, READMEs, changesets, the surface compare, the
Stryker scope for the new pure modules, and `pnpm check:pr` green). Everything else is ordered before the spike, so a stop leaves
pins, export, the diff and coverage complete.

**Examples and end-to-end proof (D-38).** The Effect UI newsroom, development only: a pin survives a reload and its badge flips
when the explorer's draft of its policy changes; "Copy as test" yields text equal to the golden shape; a draft that grants a role
reports a widening naming a known subject; replay shows "replayed X of Y" and a flip; coverage hatches an unreached branch; a
reader without the remedies grant sees the diff's `StrengtheningWithheld` limit. The Next example's specs run from throwaway
copies on port 3299, never port 3211; the plain page stays on 3231 and the Effect UI example on 3221.

**Ids and surface (D-39).** ADR-QD-247 is this record; BEH-QD-994 to BEH-QD-1017 are the behaviours of
`spec/behaviors/39-devtools-policy-work.md`, in D-39's order (pin content and origins, pin storage, badge and re-run,
expectation and tally, draft badges, the Pins tab, `exportTest` and its sources, the text's shape, placeholders and skips, export
actions, the diff's lists, its questions and the grant, affected subjects, limits and words, structural changes, the Diff view,
the replay source, calibration first, the result union, the summary and scope, chunking and cancel, coverage accumulation and
sources, never-asked roles and permissions, the coverage overlay). INV-QD-490 to INV-QD-496 state what holds them:

| Invariant | Statement |
| --------- | --------- |
| INV-QD-490 | the pin store is read only through `untrustedDecoder`, and a refused store is never overwritten |
| INV-QD-491 | pins, the diff and replay evaluate only through `simulate` under `Fixtures`: no host port, no sink or cache write |
| INV-QD-492 | exported text holds no cast, non-null assertion, `any` or `hasCustom(` token, and every value in it is a literal |
| INV-QD-493 | an export reads only a timeline entry or a pin, never a `Question` or captured answers, and an erased value stays erased |
| INV-QD-494 | only an evaluated witness claims a widening, and without the remedies grant no strengthened question is evaluated |
| INV-QD-495 | a replay answers `Same` or `Changed` only for a calibrated record whose draft consulted only recorded or record-determined leaves, and its summary always shows X of Y, the window and the drops |
| INV-QD-496 | coverage counts recorded decisions, or pin runs when chosen, and never says "unused" without "this session" |

Every new public name (`Pin`, `PinWire`, `PinBadge`, `PinTally`, `PinExpectation`, the pin session's types, `exportTest`,
`ExportSource`, `ExportedTest`, `policyDiff`, `PolicyDiff`, `DiffLimit`, `AffectedSubject`, `replaySeed`, `impactReplay`,
`ReplayResult`, `UnreplayableReason`, `Coverage`, `CoverageSource`, their plans and sentences, the `testExport` option) gets a
named-barrel line, a `spec/overview.md` row, a `surface.test.ts` value line for a value, a type pin where the package pins types
and a packed gate-14 probe. `node scripts/surface-diff.mjs snapshot` was taken before the first edit
(`125-surface-base.json`, from a build at the base sha in `125-01-base.sha`), and the last plan's compare equals the list this
record pre-states.

**Breaking changes ship as changesets with upgrade notes; nothing is released (D-40).** Breaking: `TabId` gains `"pins"`,
`ExplorerView` gains `"Diff"`, `DockModel` gains members, `MountDevtoolsOptions` gains `testExport`. Minor changesets for
`@qadi/devtools` and `@qadi/devtools-ui`; `@qadi/core` changes only if a plan finds a public name it must add, and then with its
own changeset.

**The bounds, and why each is its value** (decided autonomously; a `ModelBounds` row states each, as the other bounds are, and a
value past a bound is counted and stated, never truncated silently):

| Bound | Value | Reason |
| ----- | ----- | ------ |
| `PIN_BOUND` | 200 | A policy author's working set of pins; a screenful scrolls, and 200 sequential fixture runs cost less than a second. A stored list past it is refused as `TooMany { bound }` and not trimmed, so no pin is lost silently |
| `PIN_TEXT_BOUND` | 1,000,000 characters | A fifth of the typical 5 MB page-storage quota, leaving room for the preferences key and the host's own; one megabyte decodes in milliseconds, and the length is checked before `JSON.parse` so a 10 MB forged value never reaches the parser |
| `DIFF_QUESTION_BOUND` | 500 | Candidate questions per diff, that is at most 1,000 evaluations: ten chunks of 100 at the injected frame. More is more than a reviewer reads in one list; the omitted count and the bound are stated in the result |
| `COVERAGE_REVISION_BOUND` | 50 | Policy revisions kept per session: a session sees a handful of deploys of one name, and the bound caps memory when inline policies churn |
| `COVERAGE_NODE_BOUND` | 2,000 per revision | The agreement corpus's policies have under a hundred nodes; two thousand covers a policy of several hundred rules with room, and 50 revisions times 2,000 nodes caps the store |
| `REPLAY_FLIP_BOUND` | 200 | The flips listed, matching `TIMELINE_DIFF_BOUND = 200` (twice the grid's first screenful); the counts stay exact and the omitted count is stated |
| replay chunk | at most 100 | The size the spike's S5 measures against a 50 ms chunk p95, three frames at 60 Hz; fixed by the harness and recorded, never above 100 |

**The owner's two approval rounds (2026-12-08).** Existing expectations that change are approved and listed, so no plan has to
stop for them. *First round, before planning:* (1) the dock's tab list gains a `Pins` tab and `ExplorerView` gains `"Diff"`; (2)
the new model stores and bounds join the store-name pins and the agreement corpus gains `pins`, `exportTest`, `policyDiff` and
`impactReplay`; (3) `testExport` makes the mount's options sixteen, so Phase 123's fifteen-option pins become sixteen; (4) pins
persist under a second island storage key, `localStorage` under the development mount and `sessionStorage` under the on-demand
mount, so ADR-QD-242's one-key wording and its tests change. *Second round, after the UI contract:* (5) the Inspector gains a
fifth sub-view, `Test`; (6) the Policies explorer's single Tree/JSON toggle becomes a `Tree | JSON | Diff` segment. Any other
expectation change still needs the owner first. The spike's miss (a stop back to the owner) and the remedies permission gating
the diff's synthesised questions stand as decided.

## Pre-registered criteria

These criteria judge the replay source of d. (`replaySeed`: the base seed, the seed from recorded leaf verdicts, calibration and
the draft run). They are committed here and in `.planning/phases/QD-125-policy-work/spike/criteria.json` before any file under
`packages/devtools/spike/` exists; git order is the proof. They are judged in Node on the macOS dev host, with the repository's
pinned versions only (no bump), and every generator is seeded with the seeds in `criteria.json` (`20261208`, `125`, `4099`). The
harness writes `results.json`; `verdict.mjs` computes the verdict from the two files, and nobody reads it off a chart. A measure
with no value is a miss, bounds are inclusive, and a `records` entry is printed and never judged. All five are hard.

**S1, soundness.** Ground truth: every agreement-corpus question with its full input, plus 2,000 generated `(policy, input)`
pairs from the corpus arbitraries, each run through `evaluate` with a capturing sink under an identity redaction to produce its
record. For each record, five drafts from the closed generator of D-19's P2 (`drop-allOf-part`, `add-anyOf-part`,
`rename-role-or-permission`, `widen-or-remove-fields`, `drop-obligation`, `remove-not`, `permit-before-deny`) plus
`replace-leaf` (with another corpus leaf) and `negate-leaf`. For every `(record, draft)` the source's answer is compared with
`evaluate(draft)` on the record's true input. 100 erased and 50 withheld records are generated as well. Pass: `misclassified_pairs
== 0` (no pair where the source answers `Same` or `Changed` and its classification differs from the truth) and
`answered_on_refused_records == 0` (no `Same` or `Changed` answer for a withheld, failed or erased record).

**S2, calibration honesty.** Every record whose calibration trace differs from its recorded trace is `Unreplayable {
DoesNotReproduce }`, with zero exceptions: `uncalibrated_answered == 0`. At least 100 generated records are built to fail
calibration (a denied `HasAttribute` under `not`, a `HasCustom` leaf), and each of them is counted:
`built_to_fail_counted >= 100`.

**S3, usefulness.** With the draft equal to the record's own policy, `calibrated_share >= 0.6` over all generated records; and
for each leaf tag of `HasPermission`, `HasRole`, `HasAction`, `HasRelationship`, `HasActed`, `HasNotActed`, `HasSignature` and
`HasResourceAttribute`, `calibrated_share >= 0.9` over that tag's single-leaf corpus questions, the allowed and the denied
variant both. Over all `(record, draft)` pairs, `answered_share >= 0.3` (answered `Same` or `Changed`). The calibrated shares of
`HasAttribute` and `HasCustom` are measured and recorded, not judged.

**S4, no second evaluator.** The source's module, scanned by `scripts/lib/policy-walk-scan.mjs`, counts zero identifiers
(`policy_walk_identifiers == 0`); every verdict the harness reports is the return of `simulate`, and the harness imports no
`evaluate` outside its ground-truth file (`evaluate_imports_outside_ground_truth == 0`).

**S5, cost.** 5,000 records against one draft, both passes: `end_to_end_median_ms <= 10000` (median of 3 runs) and
`chunk_p95_ms <= 50` (the slowest chunk at p95), with the chunk size (at most 100 records) chosen by the harness and recorded
(`chunk_size`, recorded and not judged).

**The decision rule.** The source ships if and only if S1 to S5 all pass. Any miss is a stop back to the owner: the spike's
results and verdict go to the owner with the measured numbers, the impact replay plans are not executed, DVPOL-04 stays Pending,
and nothing replaces the source (no other source, no partial replay, no silent drop of the requirement) without the owner's
decision. **No criterion is retuned after a measurement.** Everything else in the phase is ordered before the spike, so a stop
leaves pins, export, the diff and coverage complete.

## Measured

The replay-source spike ran in plan 125-24 and `verdict.mjs` judged it in plan 125-25, from `criteria.json` and `results.json` alone
(neither edited after its commit, `git diff` clean against HEAD). **Verdict: `stops`.** Three S3 per-kind measures missed their
bound; every other measure passed. No criterion was retuned. The record of the stop was `125-25-STOP.md` in the phase directory (renamed `125-25-STOP-overridden.md`, see the Owner decision below).

**The source as measured.** `Source.ts`, kept as `.planning/phases/QD-125-policy-work/spike/Source.ts.txt`, built D-22's five
steps exactly: the base seed, the recorded-leaf edits composed with `composeEdits` (the requirement enumeration is
`remediesByPath`, `Remedies.ts`, where each requirement carries its `tracePathKey` path), calibration by an empty `diffTraces` and
an empty `changesOf`, the draft rule (`Equal` to a recorded leaf, or `HasAction`, or `HasResourceAttribute`), `Failed`, and the
refusals before any run (`Withheld`, `RecordedFailure`, `Erased`). Every verdict is the return of `simulate`. The spike had five
files beside the source (`truth.ts`, the only importer of `evaluate`; `records.ts`; `harness.spike.ts`; `vitest.config.ts`;
`tsconfig.json`) and was deleted with its package script (`spike:replay`).

| Criterion | Scope | Measure | Measured | Bound | Result |
| --------- | ----- | ------- | -------- | ----- | ------ |
| S1 | all | `misclassified_pairs` | 0 | `== 0` | pass |
| S1 | all | `answered_on_refused_records` | 0 | `== 0` | pass |
| S2 | all | `uncalibrated_answered` | 0 | `== 0` | pass |
| S2 | built_to_fail | `built_to_fail_counted` | 100 | `>= 100` | pass |
| S3 | all | `calibrated_share` | 0.6925 | `>= 0.6` | pass |
| S3 | HasPermission | `calibrated_share` | 1 | `>= 0.9` | pass |
| S3 | HasRole | `calibrated_share` | 1 | `>= 0.9` | pass |
| S3 | HasAction | `calibrated_share` | 1 | `>= 0.9` | pass |
| S3 | HasRelationship | `calibrated_share` | 0 | `>= 0.9` | **miss** |
| S3 | HasActed | `calibrated_share` | 0 | `>= 0.9` | **miss** |
| S3 | HasNotActed | `calibrated_share` | 0 | `>= 0.9` | **miss** |
| S3 | HasSignature | `calibrated_share` | 1 | `>= 0.9` | pass |
| S3 | HasResourceAttribute | `calibrated_share` | 1 | `>= 0.9` | pass |
| S3 | pairs | `answered_share` | 0.3310 | `>= 0.3` | pass |
| S4 | source_module | `policy_walk_identifiers` | 0 | `== 0` | pass |
| S4 | harness | `evaluate_imports_outside_ground_truth` | 0 | `== 0` | pass |
| S5 | median_of_3_runs | `end_to_end_median_ms` | 477.22 | `<= 10000` | pass |
| S5 | slowest_chunk | `chunk_p95_ms` | 2.26 | `<= 50` | pass |

Records, printed and never judged: `HasAttribute` `calibrated_share` 0.6262, `HasCustom` `calibrated_share` 0, and the chosen
`chunk_size` 25 (25, 50 and 100 were measured once each, and the smallest kept).

**Why the three missed.** Not noise. A recorded decision carries no port answers, and the seed has no relationship or history rows,
so the replay's port is unwired where the recorded one answered. A denied `HasRelationship` over a wired resolver says "subject has
no 'owner' relation" and is determinate; the replay says "no resolver could confirm the relation" and is undetermined. An allowed
`HasNotActed` is allowed because the history port answered "no events"; unwired, the replay denies. So `HasRelationship` and
`HasActed` calibrate every allowed question and no denied one, and `HasNotActed` neither variant. The seed cannot say "this port
answered nothing". (With ports left unwired in the truth as well, the same measure reads `HasRelationship` 1, `HasActed` 0.857 and
`HasNotActed` 0, recorded in `results.json` under `detail`; it is not the judged reading, because an unwired port in the truth is not
the corpus' own question shape.) `HasCustom` cannot be seeded at all (ADR-QD-055).

**Consequence (superseded by the Owner decision below).** The impact replay (plans 26 to 29) is not executed, DVPOL-04 stays Pending, and nothing replaces the source
without the owner's decision (the decision rule above). BEH-QD-1010 to BEH-QD-1014 and INV-QD-495 are marked stopped pending that
decision; the 52-line stopped surface applies.

**Owner decision (2026-12-09): ships as measured.** The owner overrode the stop. The source ships as measured, with the
verdict file left as computed (`stops`). A record that does not reproduce reads `Unreplayable { reason }` in every replay result,
as S2 already requires: that is every denied `HasRelationship` and `HasActed` record and every `HasNotActed` record, as measured.
An allowed `HasRelationship` or `HasActed` record reproduces and is answered; S1 and S2 show the source never answers differently
from `evaluate` and never answers a record that does not reproduce. "Replayed X of
Y" and each reason stay on screen. The impact replay (plans 26 to 29) is executed, DVPOL-04 is built, BEH-QD-1010 to BEH-QD-1014
and INV-QD-495 are rewritten as built, and the full surface applies. The stop record is kept as `125-25-STOP-overridden.md`.

## Surface

The names this phase adds are stated before the first source edit, as ADR-QD-246 did, in `scripts/surface-diff.mjs`'s compare form,
and are the same lines as `125-surface-expected.txt` in the phase directory. Nothing is removed and no name changes kind;
`@qadi/devtools-ui` and `@qadi/core` gain no name (the island's `testExport` option is a member of an existing type, held by a type
pin).

**The pre-stated surface diff.** `node scripts/surface-diff.mjs compare` from the snapshot taken before the phase's first edit
(`125-surface-base.json`, from a fresh `pnpm build` at the base sha in `125-01-base.sha`) to a snapshot of the final build must print
exactly these 81 lines, with no removal and no kind change:

```
ADDED @qadi/devtools AffectedSubject (both)
ADDED @qadi/devtools Coverage (type)
ADDED @qadi/devtools CoverageSource (type)
ADDED @qadi/devtools CoverageStore (type)
ADDED @qadi/devtools CoverageText (type)
ADDED @qadi/devtools DiffBase (both)
ADDED @qadi/devtools DiffCounts (type)
ADDED @qadi/devtools DiffFailure (type)
ADDED @qadi/devtools DiffLimit (both)
ADDED @qadi/devtools DiffQuestion (type)
ADDED @qadi/devtools DiffResult (type)
ADDED @qadi/devtools DiffRow (type)
ADDED @qadi/devtools ExportPlaceholder (type)
ADDED @qadi/devtools ExportSource (both)
ADDED @qadi/devtools ExportTestOptions (type)
ADDED @qadi/devtools ExportTestText (type)
ADDED @qadi/devtools ExportedTest (both)
ADDED @qadi/devtools ImpactReplayOptions (type)
ADDED @qadi/devtools ImpactReplayPlan (type)
ADDED @qadi/devtools ImpactReplayReport (type)
ADDED @qadi/devtools ImpactReplaySession (type)
ADDED @qadi/devtools ImpactReplayState (both)
ADDED @qadi/devtools ImpactReplayText (type)
ADDED @qadi/devtools LeadParts (type)
ADDED @qadi/devtools NeverAsked (both)
ADDED @qadi/devtools NodeCoverage (type)
ADDED @qadi/devtools NodeLabels (type)
ADDED @qadi/devtools NotExportableReason (type)
ADDED @qadi/devtools Pin (type)
ADDED @qadi/devtools PinAssertion (type)
ADDED @qadi/devtools PinBadge (both)
ADDED @qadi/devtools PinExpectation (type)
ADDED @qadi/devtools PinOrigin (both)
ADDED @qadi/devtools PinPolicy (both)
ADDED @qadi/devtools PinRow (type)
ADDED @qadi/devtools PinSession (type)
ADDED @qadi/devtools PinStorage (type)
ADDED @qadi/devtools PinStorageMode (type)
ADDED @qadi/devtools PinStorageRead (both)
ADDED @qadi/devtools PinStorageRefusal (both)
ADDED @qadi/devtools PinTally (type)
ADDED @qadi/devtools PinUnresolvedReason (both)
ADDED @qadi/devtools PinWire (both)
ADDED @qadi/devtools PinsSnapshot (type)
ADDED @qadi/devtools PinsText (type)
ADDED @qadi/devtools PolicyDiff (both)
ADDED @qadi/devtools PolicyDiffPlan (type)
ADDED @qadi/devtools PolicyDiffSession (type)
ADDED @qadi/devtools PolicyDiffState (both)
ADDED @qadi/devtools PolicyDiffText (type)
ADDED @qadi/devtools QuestionParts (type)
ADDED @qadi/devtools QuestionSources (type)
ADDED @qadi/devtools ReplayBase (type)
ADDED @qadi/devtools ReplayEnvironment (type)
ADDED @qadi/devtools ReplayPartial (type)
ADDED @qadi/devtools ReplayPass (type)
ADDED @qadi/devtools ReplayPassName (type)
ADDED @qadi/devtools ReplayPlanWords (type)
ADDED @qadi/devtools ReplayResult (both)
ADDED @qadi/devtools ReplayScope (type)
ADDED @qadi/devtools ReplaySeed (both)
ADDED @qadi/devtools ReplayWindow (type)
ADDED @qadi/devtools ReplayedParts (type)
ADDED @qadi/devtools RevisionCoverage (type)
ADDED @qadi/devtools StructuralChange (type)
ADDED @qadi/devtools TestExportCatalog (type)
ADDED @qadi/devtools UnreplayableReason (both)
ADDED @qadi/devtools coverageText (value)
ADDED @qadi/devtools decodeStoredPins (value)
ADDED @qadi/devtools encodeStoredPins (value)
ADDED @qadi/devtools exportTest (value)
ADDED @qadi/devtools exportTestText (value)
ADDED @qadi/devtools impactReplay (value)
ADDED @qadi/devtools impactReplayPlan (value)
ADDED @qadi/devtools impactReplayText (value)
ADDED @qadi/devtools neverAsked (value)
ADDED @qadi/devtools pinsText (value)
ADDED @qadi/devtools policyDiff (value)
ADDED @qadi/devtools policyDiffPlan (value)
ADDED @qadi/devtools policyDiffText (value)
ADDED @qadi/devtools replaySeed (value)
```

The twelve lines of the replay unit (`ReplaySeed`, `replaySeed`, `ImpactReplayPlan`, `ImpactReplayReport`, `ReplayResult`,
`UnreplayableReason`, `impactReplay`, `impactReplayPlan`, `ImpactReplaySession`, `ImpactReplayState`, `ImpactReplayText` and
`impactReplayText`) belong to the replay unit of d., which ships as measured by the owner's decision (see "Owner decision"); the
other 59 lines are `125-surface-expected-stopped.txt`, the surface the phase would have had if the unit had stopped.

**Ten names the first statement did not carry.** A public signature of the replay unit names ten types that are not among the twelve:
`ReplayBase`, `ReplayPass` and `ReplayWindow` and `ImpactReplayOptions` (the plan, the pass, the report's window and the run's options of
`ImpactReplay.ts`), `ReplayEnvironment` (a row of the report's `byEnvironment`), `ReplayScope`, `ReplayPartial` and `ReplayPassName` (what
the session's states carry), and `ReplayPlanWords` and `ReplayedParts` (what the words take). A type a consumer cannot name is a signature
it cannot write, so each is exported from the barrel as a type, and added to the expected lines above and to `125-surface-expected.txt`
(not to the stopped file) in the same change as the barrel lines (CCR-QD-562).

**Breaking shape changes** the surface comparison cannot see, because it tracks names and kinds only, and which type pins hold:

| Type | Change |
| ---- | ------ |
| `TabId` (`@qadi/devtools`) | gains `"pins"` |
| `ExplorerView` | gains `"Diff"` |
| `DockModel`, `DockModelInputs` | gain the `pins`, `policyDiff`, `impactReplay` and `coverage` members |
| `DockModelOptions` | gains the `pinStorage` option |
| `ModelBounds` | gains the pin, diff, replay and coverage rows |
| `DockText` | gains the groups `pins`, `exportTest`, `diff`, `replay` and `coverage` |
| `AgreementFeature` (test) | gains `pins`, `exportTest`, `policyDiff`, `impactReplay` |
| `MountDevtoolsOptions` (`@qadi/devtools-ui`) | gains `testExport`, the sixteenth option |
| `Remedies.ts` requirement | gains its path (an internal shape, no public name) |

> **As built, six details read against the code (2026-12-16, CCR-QD-623).** The decisions above held. Six sentences named a shape
> that the code, written later, states a little differently, and each old sentence is kept here:
>
> - D-05, "A pin pair is `PinDraftBadge`". There is no such name. A pin's row (`PinRow`, `packages/devtools/src/model/PinSession.ts`)
>   carries an optional `draft` part, a badge and its assertion, only while a draft touches the pin, and the snapshot carries the
>   draft's own tally (`draftTally`).
> - D-02 and D-03, "`PinStorage { mode, read, write, clear }`". The interface has seven members: `changed`, `hold` and `held` as well
>   (`packages/devtools/src/model/Pins.ts`). `changed` is the storage-event hook the "Ids, duplicates and two tabs" paragraph describes;
>   `hold` and `held` keep the list in the mount while the page's store is refused or unavailable, so a model rebuilt for another
>   subject starts from it.
> - D-14, "the session adds `Planned`, `Running { done, total }` and `Cancelled { partial }`". `PolicyDiffState` has seven members:
>   `Unavailable`, `Identical`, `Planned`, `Running`, `Cancelled`, `Done` and `RunFailed`
>   (`packages/devtools/src/model/PolicyDiffSession.ts`).
> - D-30, "chunks of a fixed size (at most 100, fixed by the spike's measurement)". The diff's chunk is 50 questions, 100
>   evaluations (`DIFF_CHUNK`, `PolicyDiff.ts`), which is what the bounds table's "ten chunks of 100" counts, and the replay's is 25
>   records (`REPLAY_CHUNK`, `ImpactReplay.ts`), the smallest the spike measured. Both are at most 100.
> - D-25, "`ReplayResult = Same | Changed { kind, before, after } | Unreplayable { reason } | Failed { error }`". Every member also
>   carries the record's `evaluationId` (`ImpactReplay.ts`).
> - The surface table's "`MountDevtoolsOptions` gains `testExport`, the sixteenth option". The options are eighteen now, `subjects`
>   the seventeenth and `upstreams` the eighteenth (ADR-QD-248, ADR-QD-249).

## Consequences

**Breaking, with changesets and upgrade notes** (the phase's last plans): the shape changes above. Nothing is released by this
record.

**Amended records.** ADR-QD-246 (the remedies grant also gates the diff's strengthenings), ADR-QD-242 (a second island storage key,
and `sessionStorage` under the on-demand mount), ADR-QD-241 (the model's new stores and bounds) and ADR-QD-245 (the `testExport`
mount option). Each gets a dated note naming this record, written by the plan that builds the change.

**The one identity change (the assumption-delta record).** The island owns two page-storage keys, `qadi:devtools-ui:preferences`
(placement, size and theme) and `qadi:devtools-ui:pins`, added alongside rather than merged, because a refused pin list must not
take the preferences with it (D-02). The storage backend is chosen by the mount (`localStorage` under the development mount,
`sessionStorage` under the on-demand mount), never read from an environment (D-03). A third key would be the point to replace the
per-key modules with one storage seam owning a closed set of keys.

**What a pin and a tally do not do** (T-125-20): a pin's expectation and the tally are presentation. Enforcement stays
`addGuardedRoute` and `guardApi`, which re-evaluate per request (AGENTS.md section 13a). Only the exported test, run in CI, is an
assertion anyone relies on.

**What the diff and replay do not do**: they never say there is no new access. A list of widenings is a list of evaluated
witnesses among a stated set of questions; the limits are always shown. A replay is a calibrated sample of the timeline's
retained decisions of one revision, and its summary says so every time.

## What enforces it

`INV-QD-490`: the `PinStorage` tests with a stub `Storage` (hostile values read as `Unreadable`, nothing written over them until
cleared) and the version-2 envelope test. `INV-QD-491`: tests that run each feature with a counting port layer and a real sink and
cache in scope and find zero calls and both untouched. `INV-QD-492` and `INV-QD-493`: the property test that parses every output
with TypeScript's parser, the negative type pins with their twins, the goldens, and Phase 120's erasing redaction generative test
extended with `exportTest`. `INV-QD-494`: the property tests P1 and P2, the `policyDiff` agreement member, the grant tests and the
newsroom end-to-end with a reader-only viewer. `INV-QD-495`: the spike's S1 to S5, judged once by `verdict.mjs` (stops; the harness is deleted),
with S1's comparison kept as the `impactReplay` agreement member, a permanent test, and the sentence tests including an empty result and an `AtLeast` total. `INV-QD-496`: the
coverage test past the timeline's capacity and the sentence tests. `POLICY_WALK_BUDGET` keeps its two files (no second
evaluator, INV-QD-486), gate 14 (`check-package-install.mjs`) resolves the packed packages under both `#mount` conditions, and the surface comparison must
equal the lines this record pre-states.

## Related

[ADR-QD-002](./002-schema-derived-policy-adt.md), [ADR-QD-004](./004-single-effect-evaluator.md),
[ADR-QD-055](./055-a-named-registered-custom-predicate.md), [ADR-QD-094](./094-a-port-is-described-once.md),
[ADR-QD-146](./146-one-evaluation-environment-states-its-shadowing.md),
[ADR-QD-235](./235-a-record-is-redacted-for-its-audience-at-the-one-delivery.md),
[ADR-QD-241](./241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md),
[ADR-QD-242](./242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md),
[ADR-QD-245](./245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md),
[ADR-QD-246](./246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md).
