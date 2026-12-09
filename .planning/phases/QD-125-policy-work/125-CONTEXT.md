# Phase 125: Policy work - Context

**Gathered:** 2026-12-08
**Status:** Ready for planning
**Mode:** smart discuss. Every grey area was decided autonomously (`/gsd-autonomous`; the owner's standing rule: decide,
prefer the complete and clean option, breaking changes are fine because nothing is released, closed unions over widening,
no `Record<string, unknown>`, Effect-native modules from the installed `effect@4.2.0` first and named, no `node:*` and no
`process.env` in `packages/*/src`, never release or publish). Each decision records what was rejected. Items marked
"flagged for the owner" are decided here only as the default and are NOT approved by this file: the orchestrator asks the
owner once, before execution. The threat model is `125-THREAT-MODEL.md`; every mitigation it lists is a plan obligation.
Ids reserved for this phase with `scripts/next-id.mjs` on 2026-12-08 (D-39): ADR-QD-247, INV-QD-490 to INV-QD-496,
BEH-QD-994 to BEH-QD-1017. No CCR was reserved; the planner reserves each as a spec document changes.

<domain>
## Phase Boundary

A policy author can pin the checks they care about, export them as tests, see what a draft would newly allow, replay it
against recorded decisions, and see what the session never exercised. Requirements: DVPOL-01, DVPOL-02, DVPOL-03,
DVPOL-04, DVPOL-05.

In the phase:
- Pins (DVPOL-01): a pinned check is a question the dock re-runs through `simulate` under fixtures, stored per origin,
  with a badge that moves only when an edit touches its policy, an optional expectation, and a pass/fail tally; a new
  `Pins` tab, and "Pin" actions in the Simulator, the Log and the lens popover.
- Export as a test (DVPOL-02): `exportTest` in `@qadi/devtools` turns a decision, a pin or the asserted pins into the text
  of an `@effect/vitest` file whose fixtures are `scriptedPort` doubles, with no cast and no `hasCustom(` token, and an
  erased value written as a typed placeholder; committed goldens compile and run in the devtools suite.
- The semantic policy diff (DVPOL-03): a draft against the loaded policy, run as paired evaluations of both policies over a
  stated set of questions; widenings and narrowings listed apart, each with the subjects it reaches, its limits stated, and
  "new access" claimed only by an evaluated witness.
- Impact replay (DVPOL-04): opened by a replay-source spike under criteria committed before any spike code; if it passes,
  a draft is replayed against the recorded decisions of its base revision, calibrated first, chunked and cancellable, with
  `Same | Changed | Unreplayable | Failed` per record and "replayed X of Y" with the window and the drops always shown.
- Coverage (DVPOL-05): which nodes of each policy revision this session's recorded decisions reached, shaded and hatched
  on the Policies tree, and the roles and permissions no decision asked about, all labelled "this session".

Not in this phase: the matrix, who-can, view-as and fault injection (126); `@qadi/cli`, the MCP server, its pins file
resource and `run_assertions`, `diff_policy` (127, which consume this phase's models and words); keyboard journeys on a
5,000-record backlog, axe on every tab, the large-feed benchmark, the UI review and the website pages (128); a pins file
on disk and server-side pin storage (D-08, deferred).

Already settled, cited and not re-decided:
- A record carries its policy, trace, `subjectId`, `action`, `resource`, `cache`, `traceId`, `spanId`, `policyRef`
  (`name#hash`) and `erased`, and no subject attributes and no port answers (ADR-QD-234, ADR-QD-235; `Replay.ts`: "what a
  record cannot seed is the interesting half").
- A record is projected by its sink's `Redaction` at the one delivery (ADR-QD-235, `SINK_DELIVER_BUDGET`); an export reads
  only projected records, and `rawRecordJson` refuses a `Question` by type (AGENTS.md section 6, INV-QD-487).
- Every verdict in `@qadi/devtools` and `@qadi/devtools-ui` comes from core's `evaluate` through `simulate`, sealed by
  shadowing sink and cache (INV-QD-042, INV-QD-486, ADR-QD-146); `POLICY_WALK_BUDGET` allows a policy walk only in
  `Remedies.ts` (4) and `WhyNot.ts` (2) (ADR-QD-246).
- A trace and its explanation are aligned by core's `foldAligned`; a part with no trace node was never examined and reads
  `NeverResolved`, never as a denial (`Inspect.ts`, INV-QD-005). Failure is not denial (INV-QD-006).
- The simulator's sources are `Fixtures | Snapshot | Live`; a sweep is sequential, states its count and its I/O before it
  runs (`sweepPlan`), and a session owns its runs through one stated run (`makeStatedRun`, ADR-QD-200).
- `singleEdits` (the `Edits` weakening sweep), `remedyEdits` (strengthenings), `composeEdits`, `compareOutcomes`, and the
  timeline diff's change classes (`Allow | Deny | Error | Withheld`, then visible fields by `sameVisibleFields`, then
  obligations) exist and are reused, never restated.
- The remedies grant is a server answer behind its own permission; without it no remedy text exists and the remedy runner
  is never called (ADR-QD-246, INV-QD-485, 124 D-08 and D-09).
- The island persists only placement, size and theme, in one per-origin `localStorage` key, decoded through core's
  `untrustedDecoder` (`Preferences.ts`, ADR-QD-242). The renderer decides nothing; words live in `@qadi/devtools`
  (INV-QD-478, 124 D-25). The model injects its frame (`DockModelOptions.nextFrame`, 121 D-16) and every store is bounded
  and reported through `ModelBounds` (121 D-17).
- The agreement corpus: a closed `AgreementFeature` union with a `Record<AgreementFeature, runner>`, and a later
  verdict-producing feature joins it (121 D-28).
- A changed existing expectation (RED, characterisation, value or type pin) needs one owner approval first, even in
  autonomous mode (120 D-24, 122 D-39).
- A pre-registered spike commits its criteria before any spike code, computes its verdict mechanically, and records a
  miss as a miss, never retuned (122 D-02, D-03; 121 D-18).

</domain>

<decisions>
## Implementation Decisions

All decisions below were made autonomously on 2026-12-08 under the owner's standing instruction (see the Mode line).

### Area 1: Pins (DVPOL-01)

- **D-01 — A pin is a question the simulator could run, plus where it came from, and nothing captured.** A new public
  model `packages/devtools/src/model/Pins.ts`. A `Pin` holds: a stable id (a counter in the pin store, never a random
  value), a label, the policy it asks about (`PinPolicy`, a closed union: `Named { name, pinnedAt }` for a policy a
  declared catalog or a record's `policyRef` names, holding the name and the hash it was pinned at and no body;
  `Inline { policy }` for a policy no catalog names, holding the body), the `SimulationInput` (subject id, roles,
  permissions, subject attributes, action, resource and the fixture rows), an optional expectation (D-04), and its origin
  (`Simulator | Decision { evaluationId } | Lens { decisionId }`). Three ways in: "Pin" on the Simulator's current
  question; "Pin" on a Log row (or its Inspector), which pins `replayInput(entry)` with the replay's unseeded fields
  stated on the pin (`unseededByReplay`), and later the recorded-leaf seed (D-27); and "Pin" in the lens popover, which
  pins the gate's linked decision exactly as the Log row does. A pin made from a `Live` or `Snapshot` run pins the form's
  fixtures and never the captured answers, and says so on the pin. (decided autonomously)
  - Rejected: pinning a `Question` (a core value with the real subject, which the export rule forbids carrying out, and
    which no record has); pinning a record's id only (the record is evicted, and a pin must outlive it); keeping a named
    policy's body (a pin is meant to run against the current revision of its name, not a frozen copy).

- **D-02 — Pins persist per origin through one more island storage key, and the trust boundary is the decoder.** The
  pins live in `@qadi/devtools-ui/src/PinStorage.ts`, beside `Preferences.ts`, reusing its `StorageLike` and
  `pageStorage` shape: one key (`qadi:devtools-ui:pins`), a versioned envelope, written on every pin change and read once
  at mount. The text is untrusted input (any script on the origin can write it) and is decoded only through core's
  `untrustedDecoder` with `unknownKeys: "refuse"`, the depth bound, closed literals, a bounded pin count and a bounded text
  length (both `ModelBounds` rows, values and reasons the planner's). The pin's codec (`PinWire`, a `Schema` in
  `@qadi/devtools`, policy bodies through core's policy schema) is public so 127's pins resource decodes the same way.
  Storage access runs in `Effect.try`; a blocked or throwing storage leaves an empty, working pin list and the dock says
  pins will not be kept. (decided autonomously)
  - `effect/persistence`'s `KeyValueStore` (`layerStorage`, `toSchemaStore`) was considered and not used: it is
    `@stability unstable` at 4.2.0, and `toSchemaStore` decodes with `Schema` directly, past `untrustedDecoder`'s depth
    guard and strict keys, which `UNTRUSTED_DECODE_BUDGET` exists to forbid. The island's existing `Storage` seam
    already does the job.
  - Rejected: one key holding preferences and pins together (a refused pin list would take the preferences with it).

- **D-03 — Which storage: `localStorage` under the development mount, `sessionStorage` under the on-demand mount, and a
  refused store is never overwritten.** The eager (development) mount keeps pins across browser restarts, as a policy
  author expects; the on-demand mount (every other `#mount` condition, which a production host serves to authorized
  viewers) keeps them for the tab only, so a shared machine does not hand one viewer's questions to the next. The mount
  passes the choice; nothing reads an environment at run time (AGENTS.md section 6). A stored value that fails to decode
  (another version, a forged key, too long) is reported as `Unreadable { reason }` with a "Clear stored pins" control,
  and the dock writes nothing over it until the viewer clears it, so a newer build's pins are not destroyed by an older
  one. (decided autonomously)
  - Rejected: `localStorage` everywhere (production pins outlive the viewer's session on a shared browser);
    `sessionStorage` everywhere (development pins would not survive a restart, which DVPOL-01's author loop wants);
    keying storage by a digest of `subjectKey` (a hash of a low-entropy id is the pseudonymisation 120 D-10 refused).

- **D-04 — Badge, re-run and expectation: one closed state per pin, and only a touching edit re-runs it.**
  - Badge (`PinBadge`): `Pending | Allowed { fields, obligations } | Denied | Failed { error } | Unresolved { reason }`.
    `Unresolved` is a named policy no catalog or sighting knows yet, an inline body that no longer decodes, or a pin whose
    question cannot run (a missing action). A failure is never shown as a denial (INV-QD-006).
  - A pin runs through `simulate` under `Fixtures` with its own input, never `Live` and never `Snapshot`, so it causes no
    I/O and is deterministic (`clock: "deterministic"`), sequentially, through one stated run owned by the pin store.
  - What re-runs a pin, and nothing else: the pin itself changes (its input or its expectation); the content of the
    policy it names changes (the name resolves to a revision whose `policyHashOf` differs from the hash it last ran
    against, including its first resolution after a reload); or the explorer's draft of that policy changes (D-05). A
    pin on another policy keeps its result, and a test counts the runs. A subject switch, a source change and hydration
    re-run nothing, because a pin carries its own subject and runs only against fixtures.
  - Expectation (`PinExpectation`): absent, `Allow` or `Deny`. With one, the pin is an assertion: `Pass` when the badge
    is the expected verdict, `Fail` otherwise; an `Error` badge is `Fail` with the error stated, never a pass for an
    expected `Deny`.
  - Tally (`PinTally`): `{ passed, failed, pending, unresolved, unasserted }`, worded "12 ok · 1 fail" with the other
    counts after it, shown in the Pins tab and in the status strip while any pin is asserted.
  (decided autonomously)
  - Rejected: re-running only when the edited node is on the pin's evaluated path (unsound under a non-`First` field
    strategy and `Rules` ordering, and it needs a policy walk); re-running every pin on any edit (SC1 says only the pins
    an edit touches).

- **D-05 — A held draft shows its own verdict on the pins it touches.** When the explorer holds a draft over a policy
  (`ExplorerShown.Draft`), every pin naming that policy (or, for an inline pin, holding a body `Equal` to the policy the
  draft was made from) runs again against the draft and shows a second badge marked "draft", with its own tally
  ("draft: 11 ok · 2 fail"). Dropping the draft drops the second badge. This is the author's loop: edit, see which
  assertions break. (decided autonomously)
  - Rejected: replacing the current badge with the draft's (a draft is not the deployed policy).

- **D-06 — The pin store is a model session over `SimulationSession`'s engine, and the Simulator is the pin editor.**
  `DockModel` gains a `pins` member (a store with `subscribe`/`getSnapshot` and synchronous commands: `pin`, `unpin`,
  `expect`, `rename`, `clearStored`), built in the model's scope like `simulation` and `whyNot`. It runs every pin with
  `simulate`, as the session does, through `makeStatedRun`. "Open in Simulator" reseeds the existing `SimulationSession`
  with the pin's policy and input; "Update pin" in the Simulator writes the edited question back to that pin. The
  `AgreementFeature` union gains `pins`, whose runner asserts a pin's badge equals `evaluate` of its question.
  (decided autonomously)

- **D-07 — A `Pins` tab.** `TabId` gains `"pins"` (a closed-union edit in `@qadi/devtools`), placed after `simulator`:
  the list with each pin's badge, draft badge, expectation toggle and origin; the tally; "Open in Simulator", "Copy as
  test" (D-12) and "Remove"; an empty state that says how to pin (no blank panel); and the stored-pins refusal (D-03).
  Flagged for the owner: the tab list changes (see `<specifics>`). (decided autonomously)
  - Rejected: pins inside the Simulator tab (pins come from three places and their tally is read from any tab).

- **D-08 — No pins file and no server storage in this phase.** The pin codec is public (D-02), so 127's MCP pins
  resource and `run_assertions` read the same value; a file the dock writes or reads is deferred, and so is server-side
  storage (FEATURES anti-features). (decided autonomously)

### Area 2: Export as a test (DVPOL-02)

- **D-09 — `exportTest` is a pure function in `@qadi/devtools`, public, over a closed source that cannot hold a
  `Question`.** `packages/devtools/src/model/ExportTest.ts`: `exportTest(source, options?)` where `source` is
  `ExportSource = Decision { entry: TimelineEntry } | Pin { pin } | Pins { pins }` (`Data.TaggedEnum`), and the result is
  `Exported { text, placeholders, left }` or `NotExportable { reason }` (a withheld record, an orphan, a failed record
  with no trace, a pin whose policy is unresolved). `Pins` exports only pins with an expectation, each one `it.effect`,
  and `left` counts the pins left out and why ("3 pins have no expectation"). A decision's expectation is its recorded
  verdict, stated in a comment with its evaluation id. A negative type pin, with its positive twin, refuses a `Question`
  and a `SimulationQuestion` (a `NOT_CALLABLE_PIN_BUDGET` row). (decided autonomously)
  - Rejected: taking a `SimulationQuestion` (it can hold a `Snapshot` source whose captured answers no sink projected);
    exporting unasserted pins by asserting their current badge (that turns an observation into an assertion silently).

- **D-10 — The text's shape: house style, fixtures as `scriptedPort` doubles, the policy embedded or imported.**
  - Imports: `import { describe, expect, it } from "@effect/vitest"`, `effect/*` as namespaces (AGENTS.md section 1), and
    named imports from `@qadi/core`. Each case is `it.effect(name, () => Effect.gen(function* () { ... }))`.
  - The policy: by default embedded as a JSON value decoded by core's `fromJsonValue` (`yield* fromJsonValue({...})`), so
    the policy is the one codec's output (ADR-QD-002) and a `HasCustom` node appears as data, never as a `hasCustom(`
    call. When the host tells the dock where its catalog lives (`testExport.catalog: { module, exportName }`, a new mount
    option) and the policy has a declared name, the text imports that catalog and resolves the policy by name, so the CI
    test runs against the live policy and fails when it regresses; the hash it was exported at is a comment. The module
    specifier is emitted as a `JSON.stringify` literal and the export name must match one identifier pattern, else the
    result is `NotExportable`.
  - The subject and fixtures: `currentSubjectLayer` with the question's subject; each port the question has fixture
    rows for is `scriptedPort(port, replyTable(port, [...])).layer`, merged with `mergePorts`; every other port its
    fail-closed default, as `simulate` under `Fixtures` answers it. The run is core's `evaluate` inside
    `evaluationEnvironment` with the clock `simulate` used, so the exported case is the dock's run written out.
  - The assertion: the verdict (`isAllowed`), and for an allow its visible fields and obligations, as `expect` calls.
  - Never in the text: `as`, a non-null `!`, `any`, `// @ts-` directives, `async`/`await`, and the token `hasCustom(`.
  (decided autonomously)
  - Rejected: rebuilding the policy as builder calls (needs a policy walk under `POLICY_WALK_BUDGET`, a second rendering
    of the policy that can drift from the codec, and a `hasCustom(` call for a custom leaf).

- **D-11 — Every value is emitted as a literal no input can break out of, and an erased or unseeded value is a typed
  placeholder.**
  - Every string and value from a record or a pin reaches the text only through `JSON.stringify` (a string literal or a
    JSON value), never interpolated into code, a comment or an identifier. Identifiers are synthesised from a closed
    alphabet. A comment carries no record value; the only free text in comments is the dock's own words.
  - A value the sink's redaction erased (the record's `erased` paths) or a field the replay left unseeded becomes a
    top-level `const` before the cases, named from a closed alphabet, typed with the stand-in's JSON type, with a doc
    comment saying which path and why (`Erased` or `Unseeded`) and "replace with the real value". The stand-in is chosen to
    reproduce the recorded outcome where the model can show it does (the export runs the written question through
    `simulate` before it answers); where it cannot, the case is written `it.effect.skip` with a comment naming each
    placeholder to fill, so a pasted file never asserts a guess.
  - A property test feeds hostile strings (quotes, backticks, `${`, `*/`, line and paragraph separators, `</script>`)
    through every value position and parses the output with TypeScript's parser: the syntax tree has exactly the
    template's statements and calls, and no `AsExpression`, `NonNullExpression`, `TypeAssertion` or `AnyKeyword` node.
  (decided autonomously)
  - Rejected: a placeholder helper in `@qadi/testing` (a new public name and a dependency for what a typed `const`
    says); leaving placeholders as a type error (the SC requires the output to compile).

- **D-12 — Proven in the devtools suite, by goldens that compile, lint and run.** Generated files for a closed set of
  cases (every leaf tag of the corpus, a composite with fields and an obligation, a failing port, an erased resource
  field, a log row with unseeded grants, a `HasCustom` leaf, the declared-catalog form against a fixture catalog in the
  test directory, and an asserted pins suite) are committed under `packages/devtools/test/exported/`. A test regenerates
  each and compares it byte for byte; the goldens run as ordinary `@effect/vitest` files, are type-checked by
  `pnpm typecheck` and pass every house-style test-scope rule (`PORT_DOUBLE_BUDGET` included, because a failing port is a
  `PortReply.fail` script). The `AgreementFeature` union gains `exportTest`, whose runner asserts a reproducing export's
  question gives `evaluate`'s outcome. (decided autonomously)

- **D-13 — "Copy as test" and "Export pins" go through the island's one clipboard module.** On a pin, on a Log row's
  Inspector (beside Raw JSON) and as "Export pins" in the Pins tab; the text goes through `Clipboard.ts`
  (`Copied | Unavailable | Refused`, announced in the polite live region) and is shown in a selectable preformatted block
  as the Raw JSON view is, with the placeholder list above it. No file download. (decided autonomously)

### Area 3: The semantic policy diff (DVPOL-03)

- **D-14 — `PolicyDiff.ts`: paired evaluations, never a structural verdict.** `policyDiff(loaded, draft, questions,
  options)` in `@qadi/devtools` runs both policies through `simulate` (`Fixtures`, `deterministic` clock) on every
  question of a stated set (D-15) and classifies each pair with the timeline diff's change classes, shared rather than
  restated:
  - **Widening**: loaded `Deny`, draft `Allow`; or both allow and the draft's visible fields are not covered by the
    loaded ones (`!sameVisibleFields(intersectFields(draft, loaded), draft)`, `FieldLattice`'s own operations); or both
    allow and the draft drops an obligation the loaded allow carried.
  - **Narrowing**: the mirror of each.
  - Incomparable field sets are both a widening and a narrowing, listed in each.
  - **Failures**, a third list: any pair where either side failed and the other did not (`Allow` where the loaded policy
    failed is listed here and counted in the widenings' header as "allowed where the loaded policy failed", never folded
    into a denial, INV-QD-006).
  The result is closed: `Identical` (the two policies are `Equal`), or `Diffed { widenings, narrowings, failures,
  structural, limits, evaluated }`; the session adds `Planned`, `Running { done, total }` and `Cancelled { partial }`.
  (decided autonomously)
  - Rejected: a structural tree diff as the answer (PITFALLS C5: `Not` polarity, `Rules` order and effects and field
    strategies are misread); a satisfiability engine (an opaque judgement path, FEATURES anti-features).

- **D-15 — Which questions: the ones the dock knows, their weakenings, and, with the remedies grant, synthesised ones.**
  - Base questions: the Simulator's current question, every pin's question, and the questions replayed from the
    timeline's records of the loaded policy (`replayInput`, and after the replay source lands the recorded-leaf seed,
    D-27). Each carries its subject id and where it came from.
  - Weakenings: `singleEdits(base)` for each base question (the `Edits` sweep), which reveals nothing the viewer does not
    already hold.
  - Strengthenings, only with the remedies grant: `remedyEdits(draft, base)` and `remedyEdits(loaded, base)`, each
    branch's combined fix composed as 124 D-07 composes it, from each base question and from an empty subject with each
    observed action and resource. A strengthening built from the loaded policy is a recipe for access, which the remedies
    permission governs (INV-QD-485), so without the grant none is built or run and the limits say so (D-17).
  - Bounded: the candidate count is a `ModelBounds` row (value and reason the planner's), stated before the run as
    `sweepPlan` does ("N questions, 2N evaluations, no I/O"), with `omitted` counted; the run is sequential and chunked at
    the model's injected frame like replay (D-31), and cancellable.
  (decided autonomously)
  - Rejected: exhaustive enumeration of subjects (unbounded); strengthenings without the grant (a recipe one click from a
    reader, the hole 124 D-09 closed for the Simulator).

- **D-16 — Each widening names the subjects it reaches.** Widenings are grouped by the draft branch that newly allows,
  as the draft's trace names it (the path of the outermost allowing node under the draft, through `inspect`), so one row
  is one way in. Each row lists `affected: ReadonlyArray<AffectedSubject>`: `Known { subjectId, from: "Pin" |
  "Simulator" | "Recorded" }` for every base question (or weakening of one) whose subject the row reaches, and
  `Synthesised { grants }` described by the edit labels for a strengthened witness ("any subject holding role
  contractor"). Each row keeps one witness with both outcomes, so the view opens both explanations side by side, as the
  Changes tab does. Narrowings are grouped the same way under the loaded policy's trace. (decided autonomously)

- **D-17 — The limits are a closed list the result always carries, and the words never say "no new access".**
  `DiffLimit`: `QuestionsOnly { evaluated, candidates }` (always), `Omitted { omitted, bound }`,
  `StrengtheningWithheld` (no remedies grant), `Unsynthesisable { skipped }` (requirements `remedyEdits` could not build,
  with its reasons), `CustomAnsweredByDefault` (a `HasCustom` leaf answers its fail-closed default under fixtures,
  `NO_CUSTOM_PREDICATE_FIELD`), `ClockFixed` (time and history leaves answered at the deterministic clock), `NoBase` (no
  known question; only synthesised ones). An empty widening list reads "No widening found among N questions", with the
  limits under it; the phrase "no new access" appears nowhere in the dock's words. (decided autonomously)

- **D-18 — Only an evaluated witness may claim new access, by type.** A `Widening` can only be built from two
  `EvaluationOutcome`s that `simulate` returned, in the runner's module. The structural part (`structural`) lists the
  nodes that differ between `explain(loaded)` and `explain(draft)` aligned by path, read through core's explanation
  folds (no identifier `POLICY_WALK_BUDGET` counts, so no budget row moves); its type has no verdict and its sentences
  say "changed node", never "widening". The `AgreementFeature` union gains `policyDiff`, whose runner re-evaluates every
  witness with `evaluate` and finds the classification. (decided autonomously)

- **D-19 — Two property tests, both stated with what they prove.**
  - P1, completeness over the sweep: for generated pairs of a policy and a draft over the corpus arbitraries, every pair
    `(q, weakening of q)` in the base set on which `evaluate` finds a widening is reported, with that subject. The
    `Edits` sweep is the oracle, as FEATURES N6 asks.
  - P2, every single-step policy weakening is reported: a closed generator of single-step weakenings of a policy (drop a
    part of an `allOf`, add a part to an `anyOf`, replace a role or permission name with one the base input holds, widen
    or remove a `fields` restriction, drop an obligation, remove a `Not` around a leaf that is denied, add a `Permit` row
    ahead of a `Deny` row) applied to corpus policies; with the remedies grant, the diff reports at least one widening for
    each, verified by `evaluate`. A weakening whose witness needs a value `remedyEdits` reports as `Unsynthesisable` is
    excluded from P2 only when the result's limits name it, and the test asserts that naming.
  (decided autonomously)

- **D-20 — Where it shows: a `Diff` view of the Policies tab.** `ExplorerView` gains `"Diff"` (beside `Tree` and
  `Json`), available while the explorer holds a draft: the plan line and a Run control, then Widenings, Narrowings and
  Failures as three labelled lists with counts, the structural changes collapsed under them, the limits always visible,
  and the impact replay section below (D-32). Two catalog revisions of one name (two sightings) can be compared the same
  way, the older as loaded. Flagged for the owner: the explorer's view union changes (see `<specifics>`). (decided
  autonomously)

### Area 4: Impact replay (DVPOL-04)

- **D-21 — It opens with a replay-source spike whose criteria are committed before any spike code.** The first plan of
  the phase writes the criteria below into ADR-QD-247's "Pre-registered criteria" section and into
  `.planning/phases/QD-125-policy-work/spike/criteria.json`; the spike harness (`packages/devtools/spike/replay-source/`,
  outside `src`, `files` and `tsconfig.src.json`, run by a package script) is committed after them, and git order is the
  proof. The harness writes `results.json`, and `verdict.mjs` computes the verdict from the two files; nobody reads it off
  a chart. At the verdict the spike directory is deleted and its shape is described in the ADR's "Measured" addendum.
  (decided autonomously)

- **D-22 — The candidate source, stated exactly.** For a `Decided` record with policy `P`, trace `T`, action and
  resource:
  1. **Base seed**: a `SimulationInput` with the record's subject id, action and resource, and no roles, permissions,
     attributes or fixture rows.
  2. **Seed from recorded leaf verdicts**: for every leaf of `P` whose node in `T` is `Allowed`, the edit `remedyEdits`
     would build for that requirement is composed onto the seed (the requirement enumeration stays in `Remedies.ts`, which
     gains the requirement's path; its `POLICY_WALK_BUDGET` count moves only if the identifiers do, with its reason).
     A `Denied` or `NeverResolved` leaf gets no edit. A requirement with no edit (`Unsynthesisable`, a custom predicate,
     a leaf under `Not` or a deny row) leaves the seed short, and calibration decides.
  3. **Calibration**: `simulate(P, seed)` under `Fixtures` and the `deterministic` clock; the record is calibrated only
     when `diffTraces(T, T')` is empty and the change classes agree (verdict, visible fields, obligations). Otherwise
     `Unreplayable { reason: DoesNotReproduce }`.
  4. **The draft**: `simulate(D, seed)`. Every leaf the draft's trace evaluated must be `Equal` (structurally, by core's
     `Equal`) to a leaf `T` evaluated, or be a `HasAction` leaf, or a `HasResourceAttribute` leaf whose record resource
     erased nothing; otherwise `Unreplayable { reason: UnrecordedLeaf { count } }`, because its answer under the seed is
     a guess. A calibrated record whose draft run fails is `Failed { error }`. Else `Same` or `Changed { kind, before,
     after }` by the change classes.
  5. **Refused before any run**: `Withheld` (`Unreplayable { reason: Withheld }`), a recorded failure (`RecordedFailure`),
     any erased resource field or erased subject id (`Erased`), a record of another revision of the draft's base name
     (not in Y, counted, D-33).
  The soundness argument the ADR states: calibration with an empty trace diff means every leaf `T` evaluated answers its
  recorded verdict under the seed; a draft that consults only those leaves, or leaves the record determines, follows the
  same answers it would under the real input, so its outcome is the one the real input gives. (decided autonomously)

- **D-23 — The pre-registered criteria, in this exact form.** Judged in Node on the dev host (macOS), the repo's pinned
  versions, all generators seeded with the seeds written in `criteria.json`.
  - **S1, soundness (hard).** Ground truth: every agreement-corpus question with its full input, plus 2,000 generated
    `(policy, input)` pairs from the corpus arbitraries. Each is run through `evaluate` with a capturing sink under an
    identity redaction to produce its record. For each record, five drafts from the closed generator of D-19's P2 plus
    "replace a leaf with another corpus leaf" and "negate a leaf". For every `(record, draft)` the source's answer is
    compared with `evaluate(draft)` on the record's true input. Pass: zero pairs where the source answers `Same` or
    `Changed` and its classification differs from the truth, and zero `Same` or `Changed` answers for a withheld, failed
    or erased record (100 erased and 50 withheld records are generated for this).
  - **S2, calibration honesty (hard).** Pass: every record whose calibration trace differs from its recorded trace is
    `Unreplayable { DoesNotReproduce }`, with zero exceptions; at least 100 generated records are built to fail
    calibration (a denied `HasAttribute` under `not`, a `HasCustom` leaf), and each of them is counted.
  - **S3, usefulness (hard).** With the draft equal to the record's own policy: at least 60% of all generated records
    calibrate; and for each leaf tag of `HasPermission`, `HasRole`, `HasAction`, `HasRelationship`, `HasActed`,
    `HasNotActed`, `HasSignature` and `HasResourceAttribute`, at least 90% of that tag's single-leaf corpus questions
    calibrate, the allowed and the denied variant both. Over all `(record, draft)` pairs, at least 30% are answered
    `Same` or `Changed`. `HasAttribute` and `HasCustom` are measured and recorded, not judged.
  - **S4, no second evaluator (hard).** The source's module, scanned by `scripts/lib/policy-walk-scan.mjs`, counts zero
    identifiers; every verdict the harness reports is the return of `simulate` (the harness imports no `evaluate`
    outside its ground-truth file).
  - **S5, cost (hard).** 5,000 records against one draft, both passes (D-30): median of 3 runs at most 10,000 ms end to
    end, and the slowest chunk at p95 at most 50 ms, with the chunk size (at most 100 records) chosen by the harness and
    recorded.
  (decided autonomously)

- **D-24 — The decision rule, and the stop.** The source ships if and only if S1 to S5 all pass. Any miss is a stop back
  to the owner: the spike's results and verdict go to the owner with the measured numbers, the impact replay plans are
  not executed, DVPOL-04 stays Pending, and nothing replaces the source (no other source, no partial replay, no silent
  drop of the requirement) without the owner's decision. No criterion is retuned after a measurement. Everything else in
  the phase is ordered before the spike (D-37), so a stop leaves pins, export, the diff and coverage complete.
  (decided autonomously)

- **D-25 — The result union and its reasons.** `ReplayResult = Same | Changed { kind, before, after } | Unreplayable
  { reason } | Failed { error }` (`Data.TaggedEnum`), with `UnreplayableReason = Withheld | RecordedFailure | Erased |
  DoesNotReproduce | UnrecordedLeaf { count }` (closed; a new reason is a full-union edit). A `Failed` result is never a
  `Same` and never a denial. (decided autonomously)

- **D-26 — `ImpactReplay.ts` and `ReplaySeed.ts`, public from `@qadi/devtools`.** `replaySeed(entry)` (the source,
  answering a seed or the reason it cannot) and `impactReplay(draft, entries, options)` (the two passes), with the plan
  (`impactReplayPlan`: Y, the counts excluded and why, no I/O) and the sentences beside them. `DockModel` gains an
  `impactReplay` session over the explorer's held draft. The `AgreementFeature` union gains `impactReplay`, whose runner
  is S1's comparison over the corpus, kept as a permanent test after the spike. (decided autonomously)

- **D-27 — The seed upgrades the two features that read records.** Once the source lands, a pin or an export made from
  a Log row uses `replaySeed(entry)` when the record calibrates (fewer `Unseeded` placeholders, and the export reproduces),
  and `replayInput` otherwise; and the diff's base questions from records are seeded inputs. Both changes are in the
  replay plans, after the spike. (decided autonomously)

- **D-28 — Calibration runs first, as its own pass.** Pass one seeds and calibrates every record in Y, chunked, and the
  view shows "N of Y reproduce" before any draft runs; pass two runs the draft over the calibrated records only. A
  cancelled pass one runs no draft. (decided autonomously)

- **D-29 — What is shown: only the flips, the share, and the scope every time.** The list holds `Changed` rows only,
  each opening the recorded explanation and the draft's side by side. Above it, always, whatever the counts: "replayed X
  of Y recorded decisions of `name` (revision `hash`) between `first` and `last`", the drop total from the `DropLedger`
  (`Exactly` or `AtLeast`, never "0 dropped" when unknown), the records of other revisions not replayed, and "the
  timeline holds the newest N; older decisions are not in this replay". The share changed is `Changed / (Same + Changed)`
  with both numbers. `Unreplayable` is counted by reason and `Failed` counted, each with an expandable list of evaluation
  ids. Times are the records' own clocks, labelled as such (a remote clock is not the page's, PROJECT.md WR-65).
  (decided autonomously)

- **D-30 — Chunked off the paint path, cancellable, and never live.** Both passes run through one stated run owned by
  the session: chunks of a fixed size, each followed by the model's injected `nextFrame` (or `Effect.yieldNow` with no
  frame), publishing progress per chunk; "Cancel" interrupts the run and the result is `Cancelled` with the partial
  counts labelled partial. Every evaluation is `simulate` under `Fixtures`, so replay reaches no host port and causes no
  I/O; the plan line says so. (decided autonomously)

- **D-31 — The same chunking serves the diff.** D-15's run uses D-30's chunk-and-frame runner; one function, two
  callers. (decided autonomously)

- **D-32 — Where it shows.** The Policies tab's `Diff` view (D-20) has a "Replay against recorded decisions" section with
  its plan line, Run and Cancel, the calibration line, the summary and the flips. (decided autonomously)

- **D-33 — Y is the base revision's decisions in the timeline now.** The records in Y are the timeline's decision
  records whose policy is `Equal` to the draft's base (by `policyHashOf`); records of the same name under another hash are
  counted and named, not replayed, so a flip is the draft's and not an earlier deploy's. Obligation records and orphans
  are not decisions and are not in Y. (decided autonomously)

### Area 5: Coverage (DVPOL-05)

- **D-34 — Reached nodes come from recorded decisions, accumulated as they arrive, per policy revision.**
  `packages/devtools/src/model/Coverage.ts`, public: a store fed by the timeline's accepts (`acceptMany`'s batch), so an
  evicted record has already been counted. Per policy identity (declared name, else inline hash) and revision hash, it
  keeps each node's path key (`tracePathKey`, the alignment `inspect` gives through `foldAligned`) with counts of
  `Allowed`, `Denied` and the decisions that reached it; a node with no trace node in any record is unreached. Failed,
  withheld and orphan records add nothing (no trace to read). Bounded (revisions and nodes are `ModelBounds` rows) with
  `omitted` counted. "Reset coverage" starts a new session window, stamped with its start. A second source,
  `CoverageSource = Recorded | Pins`, shows what the asserted pins exercise instead, from the pins' own runs; simulations
  of the Simulator, the diff and replay never count. `DockModel` gains `coverage`. (decided autonomously)
  - Rejected: recomputing from the retained timeline (eviction would un-reach nodes); counting every simulation (the
    overlay would claim traffic that never happened).

- **D-35 — Shaded, hatched, and readable without colour.** On the Policies tab's Tree view a "Coverage" toggle shades a
  reached node and hatches an unreached one, both as stylesheet classes and custom properties through the CSSOM (no
  inline style, AGENTS.md section 13b); every node's accessible description carries the words ("reached 42 times this
  session", "not reached this session"), so the pattern is never the only signal. A revision with no decision this
  session reads "no decision of this revision this session". (decided autonomously)

- **D-36 — Roles and permissions never asked about, and the words are honest.** In the Roles tab, a "Never asked this
  session" section: declared permissions (`flattenPermissions` over the catalogue's roles) that no reached
  `HasPermission` leaf named, and declared roles that no reached `HasRole` leaf named and none of whose flattened
  permissions was asked. A leaf is read through the explanation's requirement (`kind` and its key), never by matching
  prose, with a test pinning that a permission's requirement key equals `permissionKey`. Without declared roles the
  section explains that the catalogue's roles are needed (no blank panel). The word "unused" is never shown without "this
  session"; the heading is "Never asked this session". (decided autonomously)

### Area 6: Views, names and records

- **D-37 — Plan order, and which plans need UI.** Headless plans (model, words, tests) and UI plans are separate; the UI
  plans need a UI-SPEC before planning (UI hint yes).
  1. Spec (headless): ADR-QD-247 with the spike's pre-registered criteria (D-21 to D-24), the behaviour document
     `spec/behaviors/39-devtools-policy-work.md` (BEH-QD-994 to BEH-QD-1017 as decided, before the code), INV-QD-490 to
     INV-QD-496, the surface snapshot, `criteria.json`. No `src` edit.
  2. Pins model, codec and words (headless; D-01, D-02, D-04 to D-06).
  3. Pins storage, the `Pins` tab and the "Pin" actions (UI; D-03, D-07).
  4. Export model and goldens (headless; D-09 to D-12).
  5. Export actions (UI; D-13).
  6. Diff model, the chunked runner, property tests (headless; D-14 to D-19, D-31).
  7. Diff view (UI; D-20).
  8. Coverage model (headless; D-34) and its overlay and Roles section (UI; D-35, D-36).
  9. The replay-source spike (headless; D-21 to D-24). A stop ends the phase's DVPOL-04 work here (D-24).
  10. Replay seed, impact replay and the upgrades (headless; D-22, D-25 to D-28, D-30, D-33).
  11. Replay section (UI; D-29, D-32).
  12. Examples and e2e (D-38), then records last: BEH/INV/CCR rewritten as built, traceability, `spec/overview.md`,
      `spec/devtools-spec/` claims (gate 12: `02-screens.md` Policies, Roles and Simulator sections, a new Pins screen),
      AGENTS.md sections 6 and 13b where they change, READMEs, changesets with upgrade notes, the surface compare,
      `stryker.devtools.mjs` and `stryker.devtools-ui.mjs` scope for the new pure modules, a re-verify of Phases 120 to
      124 for every file this phase touches, and `pnpm check:pr` green.
  (decided autonomously)

- **D-38 — Examples and end-to-end proof.** The Effect UI newsroom, development only: a pin survives a reload and its
  badge flips when the explorer's draft of its policy changes; "Copy as test" yields text equal to the golden shape; a
  draft that grants a role reports a widening naming a known subject; replay shows "replayed X of Y" and a flip;
  coverage hatches an unreached branch; a reader without the remedies grant sees the diff's `StrengtheningWithheld`
  limit. The Next example's specs run from throwaway copies on port 3299 as in 122-26 and 123 (never port 3211); the
  plain page stays on 3231 and the Effect UI example on 3221. (decided autonomously)

- **D-39 — Ids, names and surface.** Reserved: ADR-QD-247 ("Policy work: pins, export as a test, a diff witnessed by
  evaluation, impact replay from recorded leaf verdicts, and session coverage"), amending ADR-QD-246 (the remedies grant
  also gates the diff's strengthenings), ADR-QD-242 (a second island storage key, and `sessionStorage` under the
  on-demand mount), ADR-QD-241 (the model's new stores and bounds) and ADR-QD-245 (the `testExport` mount option);
  BEH-QD-994 to BEH-QD-1017 in `39-devtools-policy-work.md`, in this order: pin content and origins, pin storage, badge
  and re-run, expectation and tally, draft badges, the Pins tab, `exportTest` and its sources, the text's shape,
  placeholders and skips, export actions, the diff's lists, its questions and the grant, affected subjects, limits and
  words, structural changes, the Diff view, the replay source, calibration first, the result union, the summary and
  scope, chunking and cancel, coverage accumulation and sources, never-asked roles and permissions, the coverage overlay;
  INV-QD-490 (the pin store is read only through `untrustedDecoder` and a refused store is never overwritten), INV-QD-491
  (pins, the diff and replay evaluate only through `simulate` under `Fixtures`: no host port, no sink or cache write),
  INV-QD-492 (exported text holds no cast, non-null assertion, `any` or `hasCustom(` token, and every value in it is a
  literal), INV-QD-493 (an export reads only a timeline entry or a pin, never a `Question` or captured answers, and an
  erased value stays erased), INV-QD-494 (only an evaluated witness claims a widening, and without the remedies grant no
  strengthened question is evaluated), INV-QD-495 (a replay answers `Same` or `Changed` only for a calibrated record whose
  draft consulted only recorded or record-determined leaves, and its summary always shows X of Y, the window and the
  drops), INV-QD-496 (coverage counts recorded decisions, or pin runs when chosen, and never says "unused" without "this
  session"). The planner may re-title a BEH or INV and keeps its number; an unused number is a gap. Every new public name
  (`Pin`, `PinWire`, `PinBadge`, `PinTally`, `PinExpectation`, the pin session's types, `exportTest`, `ExportSource`,
  `ExportedTest`, `policyDiff`, `PolicyDiff`, `DiffLimit`, `AffectedSubject`, `replaySeed`, `impactReplay`,
  `ReplayResult`, `UnreplayableReason`, `Coverage`, `CoverageSource`, their plans and sentences, the `testExport` option)
  gets a named-barrel line, a `spec/overview.md` row, a `surface.test.ts` value line for a value, a type pin where the
  package pins types, and a packed gate-14 probe; `node scripts/surface-diff.mjs snapshot` before the first edit, and the
  last plan's compare equals the list the ADR pre-states. (decided autonomously)

- **D-40 — Breaking changes ship as changesets with upgrade notes; no release.** Breaking: `TabId` gains `"pins"`,
  `ExplorerView` gains `"Diff"`, `DockModel` gains members, `MountDevtoolsOptions` gains `testExport`. Minor changesets
  for `@qadi/devtools` and `@qadi/devtools-ui`; `@qadi/core` changes only if a plan finds a public name it must add, and
  then with its own changeset. (decided autonomously)

### Claude's Discretion
- Names: the pin session and its commands, the diff and replay sessions, the coverage store, the storage envelope's
  version field, the exported placeholder identifiers' alphabet, the Pins tab's word.
- The bounds and their reasons: stored pin count and text length, diff candidates, replay chunk size (at most 100, from
  the spike's measurement), coverage revisions and nodes.
- Whether the diff and replay sessions are one session over the held draft or two.
- How widenings group when two draft branches allow the same witness (the outermost first is the default).
- The behaviour document's internal headings, within the BEH order D-39 lists.

</decisions>

<canonical_refs>
## Canonical References

- `.planning/ROADMAP.md` (Phase 125: goal, success criteria, notes), `.planning/REQUIREMENTS.md` (DVPOL-01 to DVPOL-05)
- `.planning/PROJECT.md` (Validated and key decisions for Phases 120 to 124), `.planning/STATE.md`
- `.planning/phases/QD-124-explaining/124-CONTEXT.md` (D-04, D-05 to D-09, D-15, D-16, D-22, D-23, D-25),
  `124-THREAT-MODEL.md`
- `.planning/phases/QD-123-presets-and-production/123-CONTEXT.md` (D-06, D-11, D-12, D-17)
- `.planning/phases/QD-122-dock-island/122-CONTEXT.md` (D-02 to D-04 spike precedent, D-17, D-34, D-35, D-39)
- `.planning/phases/QD-121-model/121-CONTEXT.md` (D-16 frame, D-17 bounds, D-18 pre-registration, D-28 agreement corpus)
- `.planning/phases/QD-120-data-plane/120-CONTEXT.md` (D-08 to D-10 redaction, D-24 owner approval)
- `.planning/research/FEATURES.md` (N4 to N8), `.planning/research/PITFALLS.md` (C5, M1),
  `.planning/research/ARCHITECTURE.md` ("Replay source", feature models), `.planning/research/SUMMARY.md` (Phase 125)
- `AGENTS.md` (sections 1, 5, 5a, 6, 7a, 9, 10, 13, 13b, 15, 16)
- `spec/decisions/002-*.md` (the policy codec), `004-single-effect-evaluator.md`, `055-*.md` (`hasCustom`), `094-*.md`
  (`scriptedPort`), `146-one-evaluation-environment-states-its-shadowing.md`, `234-*.md`, `235-*.md`, `241-*.md`,
  `242-*.md`, `245-*.md`, `246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md`
- `spec/behaviors/24-decision-sink.md`, `25-inspection.md`, `28-devtools-screens.md`, `29-devtools-simulator.md`,
  `36-devtools-island.md`, `37-devtools-presets.md`, `38-devtools-explaining.md`; `spec/devtools-spec/02-screens.md`
  (Policies, Roles, Simulator)
- `node_modules/effect/dist/persistence/KeyValueStore.d.ts` (considered, D-02)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `packages/devtools/src/model/Simulation.ts` `simulate`, `simulationLayer`; `SimulationSession.ts` (the session, its
  stated run, `SimulationQuestion`); `SimulationSource.ts` (`fixtures`, `causesIO`); `SimulationInput.ts`;
  `SimulationFields.ts` (`FIELD_ORDER`, `fieldOps`, `NO_CUSTOM_PREDICATE_FIELD`, `FIXTURE_DATA`); `SimulationEdit.ts`
  (`composeEdits`, `applyEdits`); `StatedRun.ts` (`makeStatedRun`).
- `packages/devtools/src/model/Edits.ts` `singleEdits`, `pairEdits`; `Remedies.ts` `remedyEdits`, `satisfyingValue`,
  `requirementsOf` (the budgeted walk); `WhatIf.ts` `sweepPlan`, `compareOutcomes`, `whatIf`.
- `packages/devtools/src/model/Replay.ts` `replayInput`, `unseededByReplay`, `baselineDiff`, `matchesBaseline`,
  `erasedInputOf`; `Capture.ts` (captures, never pinned or exported).
- `packages/devtools/src/model/TimelineDiff.ts` (change classes `changeOf`, `sameObligations`, the policy identity
  `refOf`, to be shared rather than restated); `Inspect.ts` `inspect`, `flattenTree`, `NodeStatus`; `Catalogue.ts`
  `Catalogue`, `PolicySighting`; `RoleTree.ts`; `ExplorerSession.ts` (`ExplorerView`, `ExplorerShown.Draft`);
  `DropLedger.ts` `dropTotal`; `ModelBounds.ts`; `RemediesGrant.ts`; `WhyNotSession.ts` (a session shape to copy).
- `packages/core/src` `FieldLattice.ts` (`intersectFields`, `sameVisibleFields`, public through `Decision.ts`);
  `PortDoubles.ts` `scriptedPort`, `replyTable`; `PortDescription.ts` `PortReply`; `Policy.ts` `fromJsonValue`,
  `toJsonValue`; `PolicyCatalog.ts` `policyHashOf`, `definePolicies`; `TraceDiff.ts` `diffTraces`; `TraceKey.ts`
  `tracePathKey`; `EvaluationEnvironment.ts`; `Explanation.ts` `explain`, `foldAligned`, `Requirement.kind`;
  `UntrustedDecode.ts` `untrustedDecoder`.
- `packages/devtools-ui/src/Preferences.ts` (`StorageLike`, `pageStorage`, the decode-and-ignore pattern),
  `Clipboard.ts`, `state/Tabs.ts`, `state/WhatIfView.ts`, `state/WhyNotView.ts`, `state/ChangesSession.ts`,
  `dock/panels/*`, `mount/Eager.ts`, `mount/OnDemand.ts`.
- `packages/devtools/test/agreement/` (`AgreementFeature.ts`: `"simulation" | "whatIf" | "replay" | "remedies" |
  "whyNot"`, `corpus.ts` `LEAF_QUESTIONS` over core's ten leaf tags, `runners.ts`).

### Established Patterns
- Closed unions read with `Match.tagsExhaustive`; a result is a value, never an empty list standing for "unknown".
- Sealed evaluation through `simulate`; sweeps sequential; the count and the I/O stated before a run.
- A session is a store over `makeExternalStore`, built in the model's scope, owning one stated run.
- Untrusted text decoded only through `untrustedDecoder`; storage access in `Effect.try`; a refusal is a state.
- Sentences in `@qadi/devtools` beside their model; `devtools-ui/src/state/` lays out; the renderer paints.
- House rules read the syntax tree, plant their own violations and check budgets both ways with an AGENTS.md table.

### Integration Points
- `packages/devtools/src/index.ts` (named barrel), `packages/devtools/src/model/DockModel.ts` (members `pins`,
  `coverage`, the diff and replay sessions; `TabId`), `ExplorerSession.ts` (`ExplorerView`), `ModelBounds.ts` (rows).
- `packages/devtools-ui/src/Options.ts` (`testExport`), `mount/Eager.ts` and `mount/OnDemand.ts` (the storage choice),
  `state/Tabs.ts`, `dock/Shell.tsx`, `dock/panels/` (Pins, Diff, coverage overlay, Roles section).
- `scripts/check-house-style.mjs` (`POLICY_WALK_BUDGET` row for `Remedies.ts` if its count moves,
  `NOT_CALLABLE_PIN_BUDGET` rows for the new negative pins), `scripts/check-api-surface.mjs`,
  `scripts/check-package-install.mjs`, `scripts/check-devtools-claims.mjs`, `scripts/surface-diff.mjs`,
  `stryker.devtools.mjs`, `stryker.devtools-ui.mjs`.
- `examples/effect-ui-newsroom/` (development mount, e2e).

</code_context>

<specifics>
## Specific Ideas

- The Pins tab reads top-down: the tally ("12 ok · 1 fail · 2 pending"), then each pin as "role editor may edit doc-1 —
  expect Allow — Allowed ✓ · draft: Denied ✗", with "Open in Simulator", "Copy as test" and "Remove".
- The Diff view reads: "Run the diff: 41 questions, 82 evaluations, no I/O", then "Widenings (2)", each "a subject
  holding role contractor may now delete documents — reaches alice, bob (recorded)", with both explanations a click away;
  then "Narrowings (0)", "Failures (1)", and the limits, always visible.
- Impact replay reads: "Replayed 412 of 500 recorded decisions of docs.edit (revision 3fa2c1d0) between 10:02:11 and
  10:14:55 on the server's clock; 37 dropped (at least); 3 changed (0.7% of 412)", then the three flips.
- Exactness: the replay and diff runners are pinned under `it.effect` with the deterministic clock; the chunk boundary is
  observed through an injected frame that counts its calls.
- Port 3211 belongs to the owner's ssh tunnel; never kill it. Next specs run from throwaway copies on 3299 and are never
  committed.
- BEH-QD-1000 and above are the first four-digit behaviour ids. No script was found assuming three digits
  (`next-id.mjs` reads `\d+`); the spec plan confirms traceability sorting, anchors and the index read them.

**Flagged for the owner (not approved by this file):**
1. **D-07, a new `Pins` tab.** Existing pins of the tab list (`Tabs.ts`' order and labels, shell tests counting or
   ordering tabs, the e2e locators scoped to "Qadi devtools sections") change. Recommended: approve.
2. **D-20, `ExplorerView` gains `"Diff"`.** Existing exhaustive pins of the explorer's view union and explorer session
   tests change. Recommended: approve.
3. **D-06, D-26, D-34, new model stores and bounds.** The store-name pins (`ModelBounds.test.ts` `ROW_NAMES` and its
   whole-snapshot pins, devtools `surface.tst.ts` `keyof ModelBounds`, `DockModel.test.ts` and
   `DockModel.listeners.test.ts` store lists, `ConfigureInputs.tst.ts` `DockRecord` and its input count, `ConfigureRule`'s
   input-mover table) gain the pin, diff, replay and coverage stores, as 124's rounds A, B and E did. Recommended:
   approve as one class.
4. **D-09, D-10, `testExport` makes the mount's options sixteen.** 123 D-17's frozen preset pins (the options' type pin
   and the "fifteen options" wording in docs and tests) change. Recommended: approve.
5. **D-02, D-03, a second island storage key, and `sessionStorage` under the on-demand mount.** Any test or doc that
   states the island owns one key (`Preferences.ts`' `PREFERENCES_KEY` comment, `ADR-QD-242`) changes. Recommended:
   approve.
6. **D-06, D-12, D-18, D-26, the `AgreementFeature` union gains four members** (`pins`, `exportTest`, `policyDiff`,
   `impactReplay`); any pinned count of the corpus's features or comparisons changes. Recommended: approve.
7. **D-24, the spike may stop DVPOL-04.** Not an expectation change: if S1 to S5 do not all pass, the owner decides what
   happens to DVPOL-04; the phase does not choose another source.
8. **D-15, the remedies grant now also gates the diff's synthesised questions.** A reader-only viewer's diff is limited
   to known questions and their weakenings. This tightens ADR-QD-246's scope rather than changing an expectation;
   recorded for the owner because it narrows what DVPOL-03's "names the subjects each widening affects" can show without
   the grant. Recommended: approve.

**Owner approval, first round (2026-12-08, before planning):** the owner approved all four groups of pre-phase expectation changes this design needs:
(1) the dock's tab list gains a `Pins` tab and `ExplorerView` gains `"Diff"`, so every test and e2e locator that pins the tab list or the explorer's exhaustive views is updated;
(2) the new model stores and bounds join the store-name pins, and the agreement corpus gains `pins`, `exportTest`, `policyDiff` and `impactReplay`;
(3) the `testExport` mount option makes sixteen options, so phase 123's "fifteen options" type pins become sixteen;
(4) pins persist under a second island storage key (`localStorage` under the development mount, `sessionStorage` under the on-demand mount), so ADR-QD-242's "one key the island owns" wording and its tests change.
A plan `<precondition>` that waits on one of these approvals is satisfied by this record. Any OTHER pre-phase expectation change still needs the owner first. Items 7 (a spike miss stops back to the owner) and 8 (the remedies permission gates the diff's synthesised questions) stand as decided.

**Owner approval, second round (2026-12-08, after the UI contract):** the owner approved the two further pre-phase expectation changes 125-UI-SPEC.md needs: (5) the Inspector gains a fifth sub-view, `Test`, so every test that lists the four sub-views (`Why not`, `Explanation`, `Trace`, `Raw JSON`) gains it, and the sub-view tablist scrolls in its own box; (6) the Policies explorer's single Tree/JSON toggle becomes a `Tree | JSON | Diff` segment, so every test that pins that toolbar button changes. A plan `<precondition>` that waits on one of these is satisfied by this record.

**Owner approval, third round (2026-12-09, during plan 09):** the owner approved one further pre-phase expectation change: (7) `packages/devtools-ui/test/dock/Popover.test.ts`'s order test ("focuses the dialog on opening, never traps Tab, and orders its buttons link, primary, Close") changes its exact button list from `["Decision e1", "Open in inspector", "Close"]` to `["Decision e1", "Open in inspector", "Pin question", "Close"]`, because a linked gate's lens popover gains `Pin question` between `Open in inspector` and `Close` (125-UI-SPEC "Lens popover, linked gate"). Nothing else.

**Owner decision, fourth round (2026-12-09, after plan 25's verdict `stops`):** the owner chose to ship the replay source as measured, overriding the stop. every record that does not reproduce reads `Unreplayable { reason }` (as measured: every denied HasRelationship and HasActed record and every HasNotActed record; an allowed HasRelationship or HasActed record reproduces and is answered, soundly per S1); plans 26 to 29 execute; DVPOL-04 is built; BEH-QD-1010 to BEH-QD-1014 and INV-QD-495 are rewritten as built; the full surface (`125-surface-expected.txt`) applies. `spike/verdict.json` stays as computed (`stops`). Recorded in ADR-QD-247 ("Owner decision", rev 1.6). For plans 26 to 29, this record satisfies any precondition that the verdict reads `ships`; `125-25-STOP.md` is renamed `125-25-STOP-overridden.md`.

**Decided autonomously (2026-12-09, owner's standing instruction: cleanest complete fix, no stops):** two defects found in plan 31's e2e and confirmed by an Opus investigation are fixed before plan 34. (a) A Named pin's export resolves its name through one `Catalogue.ts` resolver over the host's `declared` catalogue, runs through `simulate` like an inline pin, and writes a running test (a missing name answers `PolicyUnresolved`); `PinSession` resolves named pins through the same resolver, so the badge and the export agree by construction. Rejected: keeping the always-skipped export (contradicts BEH-QD-1000/1001 and D-10). (b) A recorded question's derived diff questions are built from its calibrated seed, and every diff question carries one subject phrase (`{id}`, `{id} without role X`, `{id} with role X`, `any subject holding role X`) used by the witness, failure and affected lines, including D-16's weakening credit. Rejected: seeding the base alone (a weakening witness would still read as the bare subject).

</specifics>

<deferred>
## Deferred Ideas

- A pins file on disk and the MCP pins resource, `run_assertions` and `diff_policy` (127; the pin codec is public now).
- Server-side pin storage (FEATURES anti-feature; would need a store and an auth model).
- A file download for exported tests (the clipboard and a selectable block cover it now).
- Rebuilding exported policies as builder calls (needs a budgeted walk and a `hasCustom(` call; JSON through the codec
  and the declared-catalog import cover it).
- A form field for custom predicate answers, which would let pins, exports and replay script a `HasCustom` leaf (the
  limit is stated as `CustomAnsweredByDefault` and `Unsynthesisable`).
- Coverage counted from simulations of the Simulator, the diff and replay (rejected for now; `CoverageSource` is closed
  and a member would be added deliberately).
- Keyboard journeys, axe on the Pins tab and the Diff view, and the large-feed replay benchmark in a browser (128).
- If the spike stops: everything DVPOL-04 needs beyond the spike, pending the owner's decision (D-24).

</deferred>
</content>
</invoke>
