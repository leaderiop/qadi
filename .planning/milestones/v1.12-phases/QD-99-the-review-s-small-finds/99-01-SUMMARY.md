---
phase: QD-99-the-review-s-small-finds
plan: 01
subsystem: testing
tags: [stryker, mutation, coverage, phase-judges]

requires:
  - phase: QD-98-one-leaf-read-keyed-by-leaf-tag
    provides: "98-mutation.mjs as corrected by 6b198ae1 (the RuntimeError rule), and the carried survivors and floors of 98-REVIEW-MEASURES.md"
provides:
  - "99-mutation.mjs: the phase scorer over three packages, two groups and ten files, with run, record, check base, compare, coverage, landed and self-test"
  - "99-mutation-base.json: phase_base and the measured mutation base of the ten files, normal and static"
affects: [99-02, 99-14, 99-15]

actuals:
  tokens: 46368
  tasks: 2
  commits: 1
plan_head_before: 90292c451c57269190bedf3ab86b4b62d24e4f4e
plan_head_after: c25ab812693994369a69b34d3d36cce33e01b4b2

tech-stack:
  added: []
  patterns:
    - "One scratch Stryker config per package, spreading the committed config and overriding only mutate, ignoreStatic and the JSON report path"
    - "Carried survivors named by file and line text, required present at the base and absent at the close, never equivalent"

key-files:
  created:
    - .planning/phases/QD-99-the-review-s-small-finds/99-mutation.mjs
    - .planning/phases/QD-99-the-review-s-small-finds/99-mutation-base.json
  modified: []

key-decisions:
  - "The scorer was ported whole from 98-mutation.mjs in one pass: Task 1's base modes and Task 2's close, compare, coverage and landed modes share the one plan commit the table allows, so the split is by task, not by commit"
  - "The record keeps 98's file shape: each file's Ignored list is `ignoredMutants` beside the `ignored` count"
  - "A run waits (polling every 30 s, printing once) while another Stryker or bench run is in progress, instead of refusing; it never signals that process"
  - "The leafName never-equivalent rule from 98 is kept, and the carried survivors' lines are added to it"
  - "The react coverage `touched` list leaves out `src/index.ts`, because the coverage command excludes it"

requirements-completed: []

coverage:
  - id: D1
    description: "The mutation base of the ten measured files, normal and static, measured on the unchanged tree by scratch configs and judged before it was committed"
    requirement: WX-05
    verification:
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-mutation.mjs check base (before the commit)"
        status: pass
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-mutation.mjs landed base"
        status: pass
    human_judgment: false
  - id: D2
    description: "The complete scorer, every judge planted in its self-test"
    requirement: WX-05
    verification:
      - kind: unit
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-mutation.mjs --self-test (self-test: 248 passed)"
        status: pass
      - kind: other
        ref: "pnpm exec oxlint .planning/phases/QD-99-the-review-s-small-finds/99-mutation.mjs (0 warnings, 0 errors)"
        status: pass
    human_judgment: false

duration: 19min
completed: 2026-11-29
status: complete
---

# Phase 99 Plan 01: The mutation scorer and its base Summary

**The phase scorer, ported from 98's: three packages with one scratch config each, two groups, ten files, the carried `_tag` survivors and their floors. The mutation base of all ten files is measured on the unchanged tree at `90292c45`, committed alone as the first plan commit.**

phase_base: 90292c451c57269190bedf3ab86b4b62d24e4f4e
base_record: c25ab812693994369a69b34d3d36cce33e01b4b2 (`docs(99-01): record the mutation base`, `99-mutation-base.json`)

## Performance

- **Duration:** about 19 min
- **Started:** 2026-11-29T21:40:53Z
- **Completed:** 2026-11-29T21:59Z
- **Tasks:** 2
- **Files modified:** 2 (created), plus this summary

## Accomplishments

- `phase_base` is `90292c45`. `2902beed` is its ancestor and nothing outside `.planning/` differs between them. `packages/` equals `bb827220`. The branch is `arch-wave-17`.
- `99-mutation.mjs` has these modes: `run <side> <pkg> <group>`, `record base|close`, `check base`, `compare`, `coverage base|close [--dir <path>]`, `landed base|coverage-base|surface-base|close|coverage-close`, `config-sha` and `--self-test`. It carries these constants unchanged from 98: `PACKAGES`, `GROUPS`, `CONFIG_TEMPLATE`, `EXACT`, `UNMEASURED_WHY`, `EQUIVALENT`, `RENAMED` (`{}`), `OUTSIDE_TEST_RUN`, and the `runtimeErrorMutants` classification from `6b198ae1`. `CARRIED_SURVIVORS` and `CARRIED_FLOORS` are new.
- 98's verdict, its pooling (`POOLED_ON_LANDS`, `verdictOf`, `pooledFor`) and the http coverage entry are gone. Coverage runs core (floor 95), then react (90), then devtools (90). It selects out the `the very snapshot` titles only while the 09 test commit exists and its fix commit does not.
- The base was measured: six passes, one after another, in scratch clones of `phase_base`. Then `record base` and `check base` ran, both read-only against the tree.
- The two `_tag` survivors carried from Phase 98 are present at the base, each Survived in both groups.

## The base record

Template hashes: react `4974e44d…`, devtools `f1d04caf…`, core `2faea187…` (the same as 98's core template). Each pass used the invocation `pnpm exec stryker run <S>/mutation-base-<pkg>-<group>/stryker.config.mjs`.

| Package | File | Group | Killed | Survived | NoCoverage | Timeout | Ignored | Valid | Score |
|---------|------|-------|--------|----------|------------|---------|---------|-------|-------|
| react | `HydrationEvent.ts` | normal | 36 | 0 | 0 | 1 | 10 | 37 | 37/37 |
| react | `HydrationEvent.ts` | static | 46 | 0 | 0 | 1 | 0 | 47 | 47/47 |
| react | `HydrationEngine.ts` | normal | 126 | 0 | 0 | 0 | 43 | 126 | 126/126 |
| react | `HydrationEngine.ts` | static | 163 | 0 | 0 | 0 | 0 | 163 | 163/163 |
| devtools | `model/DiagnosticsFeed.ts` | normal | 44 | 0 | 0 | 0 | 14 | 44 | 44/44 |
| devtools | `model/DiagnosticsFeed.ts` | static | 57 | 1 | 0 | 0 | 0 | 58 | 57/58 |
| devtools | `model/TimelineFeed.ts` | normal | 24 | 0 | 0 | 0 | 11 | 24 | 24/24 |
| devtools | `model/TimelineFeed.ts` | static | 33 | 2 | 0 | 0 | 0 | 35 | 33/35 |
| devtools | `model/TimelineStore.ts` | normal | 39 | 0 | 0 | 0 | 1 | 39 | 39/39 |
| devtools | `model/TimelineStore.ts` | static | 40 | 0 | 0 | 0 | 0 | 40 | 40/40 |
| devtools | `model/ExternalStore.ts` | normal | 94 | 0 | 0 | 0 | 3 | 94 | 94/94 |
| devtools | `model/ExternalStore.ts` | static | 97 | 0 | 0 | 0 | 0 | 97 | 97/97 |
| devtools | `model/HydrationView.ts` | normal | 41 | 0 | 0 | 0 | 0 | 41 | 41/41 |
| devtools | `model/HydrationView.ts` | static | 41 | 0 | 0 | 0 | 0 | 41 | 41/41 |
| core | `DecisionHistory.ts` | normal | 86 | 1 | 0 | 0 | 50 | 87 | 86/87 |
| core | `DecisionHistory.ts` | static | 132 | 1 | 0 | 0 | 0 | 133 | 132/133 |
| core | `SignatureHistory.ts` | normal | 123 | 2 | 0 | 0 | 39 | 125 | 123/125 |
| core | `SignatureHistory.ts` | static | 158 | 2 | 0 | 0 | 0 | 160 | 158/160 |
| core | `SignatureMatch.ts` | normal | 19 | 0 | 0 | 0 | 2 | 19 | 19/19 |
| core | `SignatureMatch.ts` | static | 21 | 0 | 0 | 0 | 0 | 21 | 21/21 |

`close_clean` lists the files with no open mutant in either group: react `HydrationEngine.ts`; devtools `TimelineStore.ts`, `ExternalStore.ts` and `HydrationView.ts`; core `SignatureMatch.ts`.

### Open mutants (normal group)

- `HydrationEvent.ts:228` Timeout, AssignmentOperator `index += 1` to `index -= 1`: `for (let index = 0; index < count; index += 1) {`
- `DecisionHistory.ts:457` Survived, StringLiteral to `""`: `const read: LeafOf["HasActed"] = { _tag: "HasActed", ...members };` (carried)
- `SignatureHistory.ts:492` Survived, StringLiteral to `""`: `const read: LeafOf["HasSignature"] = { _tag: "HasSignature", ...members };` (carried)
- `SignatureHistory.ts:414` Survived, ConditionalExpression to `false`: `row.resourceId === undefined ? undefined : makeResourceId(row.resourceId),` (in `EQUIVALENT`)

### Static survivors (`static_survivors`)

- react: `HydrationEvent.ts:228` Timeout, the same AssignmentOperator mutant as above.
- devtools: `DiagnosticsFeed.ts:163` Survived StringLiteral, the span name of `export const makeDiagnosticsFeed = Effect.fn("qadi.devtools.makeDiagnosticsFeed")(…`.
- devtools: `TimelineFeed.ts:165` Survived StringLiteral, the span name of `export const makeTimelineFeed = Effect.fn("qadi.devtools.makeTimelineFeed")(…`.
- devtools: `TimelineFeed.ts:154` Survived ArrowFunction to `() => undefined`: `subscribe: () => () => {},`.
- core: the two carried survivors and the `EQUIVALENT` ConditionalExpression, as in the normal group.

### Carried survivors

Both carried survivors are Survived in normal and static: `DecisionHistory.ts`' `HasActed` line and `SignatureHistory.ts`' `HasSignature` line, each a StringLiteral to `""`. With them taken out, the two files read exactly Phase 98's re-taken figures. `DecisionHistory.ts` reads 86/86 and 132/132, and `SignatureHistory.ts` reads 123/124 and 158/159. Those are `CARRIED_FLOORS`.

### EQUIVALENT carried from 98

- Carried: the `SignatureHistory.ts` ConditionalExpression to `false` on `row.resourceId === undefined ? undefined : makeResourceId(row.resourceId),`. The base holds it in both groups.
- Dropped: the `PortAccess.ts` StringLiteral on `need: "Always",`. `PortAccess.ts` is not one of the ten files, so no base mutant can match it.

### Ignored mutants by line text (normal group)

The static group runs each of these. Its counts are in the table above.

**react/src/HydrationEvent.ts** (10 Ignored, normal group):

- `Match.tagsExhaustive({`: ObjectLiteral x3
- `({ count }) =>`: ArrowFunction x2
- `({ reason, entries }) =>`: ArrowFunction x3
- `({ mismatch }) =>`: ArrowFunction
- `export const emitRecheck = (event: RecheckEvent, hooks: RecheckHooks): void => projectRecheck(event)(hooks);`: ArrowFunction

**react/src/HydrationEngine.ts** (43 Ignored, normal group):

- `const AllowEntry = Schema.TaggedStruct("Allow", AllowSeedFields.fields);`: StringLiteral
- `const DenyEntry = Schema.TaggedStruct("Deny", DenySeedFields.fields);`: StringLiteral
- `const DehydratedEntryWire = Schema.Struct({`: ObjectLiteral
- `decision: Schema.Union([AllowEntry, DenyEntry]),`: ArrayDeclaration
- `const DehydratedDecisionsWire = Schema.Struct({`: ObjectLiteral
- `Struct.assign({ entries: Schema.Array(Schema.Unknown) }),`: ObjectLiteral
- `const decodePolicy = untrustedDecoder(PolicySchema, { unknownKeys: "refuse" }).decode;`: ObjectLiteral, StringLiteral
- `const checkVersion = (input: unknown): Result.Result<unknown, PayloadVersionRefusal> =>`: ArrowFunction
- `const decodeEnvelope = untrustedDecoder(Envelope, {`: ObjectLiteral
- `unknownKeys: "refuse",`: StringLiteral
- `unwalked: ["entries"],`: ArrayDeclaration, StringLiteral
- `export const PAYLOAD_PRODUCERS = {`: ObjectLiteral
- `PayloadSubjectMismatch: "SubjectCheck",`: StringLiteral
- `UnsupportedPayloadVersion: "UnsupportedPayloadVersion",`: StringLiteral x2
- `MalformedPayload: "Malformed",`: StringLiteral
- `PayloadTooDeep: "TooDeep",`: StringLiteral
- `export const PAYLOAD_REASONS: { readonly [P in PayloadProducer]: ReasonRaisedBy<P> } = {`: ObjectLiteral
- `TooDeep: "PayloadTooDeep",`: StringLiteral
- `Malformed: "MalformedPayload",`: StringLiteral
- `SubjectCheck: "PayloadSubjectMismatch",`: StringLiteral
- `const decodeEntry = untrustedDecoder(DehydratedEntryWire, { unknownKeys: "refuse" }).decode;`: ObjectLiteral, StringLiteral
- `const entryDropReason = (refusal: UntrustedValueRefusal, malformed: EntryDropReason): EntryDropReason =>`: ArrowFunction
- `const VERDICTS: { readonly [V in WireVerdict]: Row<V> } = {`: ObjectLiteral
- `Allow: {`: ObjectLiteral
- `entry: (wire, includeTrace) => ({`: ArrowFunction x2
- `seed: (entry, subjectId) => new SeededAllow({ ...entry, subjectId }),`: ArrowFunction
- `claim: (entry) => ({ verdict: "Allow", visibleFields: entry.visibleFields, obligations: entry.obligations }),`: ArrowFunction
- `Deny: {`: ObjectLiteral
- `seed: (entry, subjectId) => new SeededDeny({ ...entry, subjectId }),`: ArrowFunction
- `claim: (_entry, disclosure) => ({ verdict: "Deny", reason: disclosure.reason, obligations: [] }),`: ArrowFunction
- `const rowOf = <V extends WireVerdict>(tag: V): Row<V> => VERDICTS[tag];`: ArrowFunction
- `const entryOf = <V extends WireVerdict>(wire: WireOf[V] & { readonly _tag: V }, includeTrace: boolean): EntryOf[V] =>`: ArrowFunction
- `const seedOf = <V extends WireVerdict>(entry: EntryOf[V] & { readonly _tag: V }, subjectId: SubjectId): SeedOf[V] =>`: ArrowFunction
- `const claimOf = <V extends WireVerdict>(`: ArrowFunction
- `const dehydrateDecision = (decision: Decision, includeTrace: boolean): DehydratedEntry["decision"] =>`: ArrowFunction
- `const dehydrateEntry = (entry: DecisionEntry, includeTrace: boolean): Option.Option<DehydratedEntry> =>`: ArrowFunction
- `const rebuild = (entry: DehydratedEntry, subjectId: SubjectId): SeededDecision =>`: ArrowFunction
- `export const hydrateDecisions = (`: ArrowFunction

**devtools/src/model/DiagnosticsFeed.ts** (14 Ignored, normal group):

- `export const diagnosticsOff: DiagnosticsSnapshot = {`: ObjectLiteral
- `export const diagnosticsStarting: DiagnosticsSnapshot = {`: ObjectLiteral
- `Match.tagsExhaustive({`: ObjectLiteral
- `Off: () => false,`: ArrowFunction
- `Starting: () => true,`: ArrowFunction
- `Live: () => false,`: ArrowFunction
- `Stopped: (stopped) => !stopped.sampled,`: ArrowFunction
- `const idle = (snapshot: DiagnosticsSnapshot): DiagnosticsReadout => ({`: ArrowFunction, ObjectLiteral
- `subscribe: () => () => {},`: ArrowFunction
- `getSnapshot: () => snapshot,`: ArrowFunction
- `export const idleDiagnostics = (options: DiagnosticsOptions | undefined): DiagnosticsReadout =>`: ArrowFunction
- `export const completeDiagnosticsOptions = (`: ArrowFunction
- `export const makeDiagnosticsFeed = Effect.fn("qadi.devtools.makeDiagnosticsFeed")(function* (): Effect.fn.Return<`: StringLiteral

**devtools/src/model/TimelineFeed.ts** (11 Ignored, normal group):

- `export const completeTimelineInputs = (`: ArrowFunction
- `const NO_SOURCE: Source = sourceFromRecords([]);`: ArrayDeclaration
- `export const idleTimeline: TimelineStore = {`: ObjectLiteral
- `subscribe: () => () => {},`: ArrowFunction x2
- `getSnapshot: () => IDLE_TIMELINE,`: ArrowFunction
- `resize: () => false,`: ArrowFunction
- `isPaused: () => false,`: ArrowFunction
- `export const idleTimelineStatus: TimelineStatusReadout = {`: ObjectLiteral
- `getSnapshot: () => READING,`: ArrowFunction
- `export const makeTimelineFeed = Effect.fn("qadi.devtools.makeTimelineFeed")(function* (): Effect.fn.Return<`: StringLiteral

**devtools/src/model/TimelineStore.ts** (1 Ignored, normal group):

- `export const runSource = Effect.fn("qadi.devtools.runSource")(function* (`: StringLiteral

**devtools/src/model/ExternalStore.ts** (3 Ignored, normal group):

- `export const sameElements = <A>(a: ReadonlyArray<A>, b: ReadonlyArray<A>): boolean =>`: ArrowFunction
- `export const sameFieldsOrAbsent = <K extends object>(`: ArrowFunction
- `export const makeDerivedStore = Effect.fn("qadi.devtools.makeDerivedStore")(function* <`: StringLiteral

**core/src/DecisionHistory.ts** (50 Ignored, normal group):

- `export const ActedResult = Schema.Literals(["Acted", "NotActed", "Unknown"]);`: ArrayDeclaration, StringLiteral x3
- `): ActedRow<O> {`: BlockStatement
- `export const ACTED_ROWS = {`: ObjectLiteral
- `HasActed: actedRow("Acted", "NotPerformed"),`: StringLiteral x2
- `HasNotActed: actedRow("NotActed", "Performed"),`: StringLiteral x2
- `>()("qadi/DecisionHistory") {`: StringLiteral
- `static readonly hasActed = (query: ActedQuery) =>`: ArrowFunction
- `{`: ObjectLiteral x2
- `scope: Schema.optionalKey(Schema.Literals(["Any", "Resource"])),`: ArrayDeclaration, StringLiteral x2
- `event: "qadi.event",`: StringLiteral
- `scope: "qadi.scope",`: StringLiteral
- `resourceId: "qadi.resource_id",`: StringLiteral
- `const actedSpan = portSpan({`: ObjectLiteral
- `answer: spanStruct({ answer: Schema.optionalKey(ActedResult) }, { answer: "qadi.answer" }),`: ObjectLiteral x2, StringLiteral
- `pose: ([query]: [query: ActedQuery]) => ({`: ArrowFunction
- `disclose: (answer: ActedResult) => ({ answer }),`: ArrowFunction
- `const askedActed = (`: ArrowFunction
- `const actedAsks = { HasActed: askedActed, HasNotActed: askedActed };`: ObjectLiteral
- `const actedServing: PortServingFacet<"DecisionHistory", [query: ActedQuery]> = {`: ObjectLiteral
- `allowlist: "open",`: StringLiteral
- `asked: ([query]) => query.event,`: ArrowFunction
- `admitted: (declaration) => declaration.events,`: ArrowFunction
- `declare: ({ names }) => ({ DecisionHistory: { events: names } }),`: ArrowFunction
- `const actedSpanName = "qadi.acted";`: StringLiteral
- `ScopedName<LeafOf["HasActed"] | LeafOf["HasNotActed"]> = {`: ObjectLiteral
- `...makePortDescription({`: ObjectLiteral
- `port: "DecisionHistory",`: StringLiteral
- `method: "hasActed",`: StringLiteral
- `wire: {`: ObjectLiteral
- `question: Schema.Struct({`: ObjectLiteral
- `toQuestion: ([query]) => ({`: ArrowFunction
- `fromQuestion: (question, subject): [query: ActedQuery] => [`: ArrowFunction
- `invoke: (shape) => (query) => shape.hasActed(query),`: ArrowFunction
- `make: (name, call) => ({ name, hasActed: call }),`: ArrowFunction
- `failure: ([query], cause) =>`: ArrowFunction
- `none: { name: "DecisionHistoryUnknown", answer: "Unknown" },`: ObjectLiteral, StringLiteral x2
- `leafName: (leaf) => leaf.event,`: ArrowFunction
- `export const actedOutcomeFromEvents = (`: ArrowFunction

**core/src/SignatureHistory.ts** (39 Ignored, normal group):

- `>()("qadi/SignatureHistory") {`: StringLiteral
- `static readonly signaturesFor = (query: SignatureQuery) =>`: ArrowFunction
- `const NO_SIGNATURES: ReadonlyArray<Signature> = Object.freeze([]);`: ArrayDeclaration
- `{`: ObjectLiteral x2
- `scope: Schema.optionalKey(Schema.Literals(["Any", "Resource"])),`: ArrayDeclaration, StringLiteral x2
- `meaning: "qadi.meaning",`: StringLiteral
- `scope: "qadi.scope",`: StringLiteral
- `signerRole: "qadi.signer_role",`: StringLiteral
- `resourceId: "qadi.resource_id",`: StringLiteral
- `const signatureSpan = portSpan({`: ObjectLiteral
- `answer: spanStruct({ matched: Schema.optionalKey(Schema.Boolean) }, { matched: "qadi.matched" }),`: ObjectLiteral x2, StringLiteral
- `pose: ([query]: [query: SignatureQuery]) => ({`: ArrowFunction
- `disclose: (`: ArrowFunction
- `const signatureAsks = {`: ObjectLiteral
- `HasSignature: (leaf: LeafOf["HasSignature"], site: ReadSite): [query: SignatureQuery] => [`: ArrowFunction
- `const signatureServing: PortServingFacet<"SignatureHistory", [query: SignatureQuery]> = {`: ObjectLiteral
- `allowlist: "opt-in",`: StringLiteral
- `declare: ({ asked }) => (asked ? { SignatureHistory: { signatures: "own-records" } } : {}),`: ArrowFunction
- `const signatureSpanName = "qadi.hasSignature";`: StringLiteral
- `ScopedName<LeafOf["HasSignature"]> = {`: ObjectLiteral
- `...makePortDescription({`: ObjectLiteral
- `port: "SignatureHistory",`: StringLiteral
- `method: "signaturesFor",`: StringLiteral
- `wire: {`: ObjectLiteral
- `question: Schema.Struct({`: ObjectLiteral
- `toQuestion: ([query]) => ({`: ArrowFunction
- `fromQuestion: (question, subject): [query: SignatureQuery] => [`: ArrowFunction
- `invoke: (shape) => (query) => shape.signaturesFor(query),`: ArrowFunction
- `make: (name, call) => ({ name, signaturesFor: call }),`: ArrowFunction
- `failure: ([query], cause) =>`: ArrowFunction
- `none: { name: "SignatureHistoryNone", answer: NO_SIGNATURES },`: ObjectLiteral, StringLiteral
- `leafName: (leaf) => leaf.meaning,`: ArrowFunction
- `export const signatureOutcomeFromSignatures = (`: ArrowFunction

**core/src/SignatureMatch.ts** (2 Ignored, normal group):

- `export const signatureMatches = (`: ArrowFunction
- `export const signatureOutcomeOf = (`: ArrowFunction

### Other checkouts

No Stryker or bench process from another checkout was running before or during any of the six passes. `pgrep` found none at the start, and the scorer's wait printed nothing. The passes took 34 s and 1 min 10 s (react), 1 min 33 s and 2 min 14 s (devtools), and 32 s and 4 min 11 s (core). Afterwards no `.stryker-tmp/` or `.vitest/` was left in the tree.

## Task Commits

1. **Task 1: Tracer: the phase base measured end to end** and **Task 2: the scorer's close, compare, coverage and landed modes**. Both are in `c25ab812` (`docs(99-01): record the mutation base`). The commit table allows one plan-01 commit, so both tasks land in it.

Tracer gate: `check base` passed when run again after Task 1 (auto mode), so expansion went ahead.

## Files Created/Modified

- `.planning/phases/QD-99-the-review-s-small-finds/99-mutation.mjs`: the phase scorer (1469 lines, self-test 248 cases).
- `.planning/phases/QD-99-the-review-s-small-finds/99-mutation-base.json`: the base record.

## Decisions Made

See key-decisions. Effect-native module check: not applicable. The scorer is a Node phase script under `.planning/` and is not shipped source, the same as 98's.

## Deviations from Plan

None. The plan was executed as written. Two choices of form are recorded under key-decisions: the record keeps 98's `ignoredMutants` field name, and a run waits on another Stryker run instead of exiting.

The commit table was checked against `98-01-PLAN.md`: its heading form and its columns `| Plan | Subject | Paths (exactly) | Kind |` match. Recounted, it holds 40 rows, 33 required and 7 optional.

## Issues Encountered

- `HydrationEvent.ts:228`'s Timeout mutant is open in both groups. `compare` holds both react files equal to their base by line text, mutator and replacement. If this mutant is killed instead of timing out at the close (Timeout depends on load), the react equality rule fails, even though the score did not fall. Plan 14 should run the close on a quiet machine.
- The three devtools static survivors sit in files plan 09 changes. `TimelineFeed.ts:154`'s `subscribe: () => () => {}` is the idle store that plan 09's `idleStore` replaces. If a static survivor remains on a changed line at the close, plan 14 must kill it with a test or name it in `EQUIVALENT`.

## User Setup Required

None. No external service configuration is required.

## Next Phase Readiness

Plan 02 is next: the coverage base (`coverage base`) and the surface base, both on the unchanged tree.

---
*Phase: QD-99-the-review-s-small-finds*
*Completed: 2026-11-29*

## Self-Check: PASSED

- FOUND: 99-mutation.mjs, 99-mutation-base.json
- FOUND: c25ab812 is an ancestor of HEAD
- `landed base`: ok; `--self-test`: 248 passed; oxlint clean
