# Phase 98: One leaf read keyed by leaf tag - Context

**Gathered:** 2026-11-28 (smart discuss, autonomous mode. Every decision below was decided autonomously on 2026-11-28
under the owner's standing instruction of 2026-11-22: "do not ask me, you are in the autonomous mode. always pick the
most complete and clean solutions not the simplest. we don't care about the complexity. Qadi should be very clean", and
under the wave's D5 and D6 in `.planning/phases/_WAVE17-CONTEXT.md`. Breaking changes are allowed, compatibility is never
the tiebreaker, a closed union beats widening, no `Record<string, unknown>`, and an Effect-native module is checked for
first. Nothing is released: changesets are written, never versioned or published.)
**Status:** Ready for planning, after the orchestrator reads the review items below

## Orchestrator review (resolved 2026-11-29)

Facts read at HEAD `f890aa5b` that contradict a decision the orchestrator fixed or a roadmap line. Each decision below is
written in the closest correct form; nothing here was changed silently.

**Resolution, decided autonomously 2026-11-29 under the owner's standing instruction** (the most complete and clean design;
Breaking changes allowed with a Breaking changeset and an upgrade-guide entry). The orchestrator re-confirmed item 1 on the
built `@qadi/core`: `new MissingResourceId({ relation: 5 })` and `({ relation: undefined })` throw `Schema validation failed`,
`({ relation: "x" })` constructs. Accordingly:

- Item 1 is accepted: the phase carries a **live defect** (an untyped caller's non-string name turns a typed refusal into a
  throw or a die), and the roadmap's "Live defect: no" is corrected here. The defect is characterised RED on the base first.
- Item 2 is accepted with D-10's option (a): `MissingResourceId.relation` becomes `Schema.optional`, set only when the
  member's schema admits the value, following ADR-QD-189 D4's own precedent; the phase is **Breaking** for `@qadi/core` and
  `@qadi/http` (minor Breaking changesets, an upgrade-guide entry in the unreleased 0.13 section), and the roadmap's
  "Breaking: no" is corrected here. Option (b), pinning the throw and deferring the fix, is rejected: it ships a known
  fail-open-to-defect path for a phase, and the owner has said compatibility is never the tiebreaker.
- Items 3 to 6 are accepted as the corrected facts (six port-reading tags; four workloads and two runs of record; base
  typing pins first with `NOT_CALLABLE_PIN_BUDGET` 6 → 9 and its AGENTS.md §6 row in the same commit; the name read from the
  leaf, not the request). The one checkpoint in item 4 stays: if the name slice's own run fails ADR-QD-203's gate, the
  phase stops there for the owner, because LREAD-03 and a standing ADR gate then conflict.

1. **There is a live defect, and the roadmap says "Live defect: no".** A scoped read or a fixture judgement whose leaf's
   name member is not a string, at a site with no usable resource id, does not fail typed. Probed on the tree through Node's
   type stripping (read-only, scripts in `<S>/d98/probe2.ts`, `probe3.ts`): `actedOutcomeFromEvents` and
   `signatureOutcomeFromSignatures` **throw** `Error: Schema validation failed` for an `event`/`meaning` of `5`, a symbol,
   `undefined`, `null` or `{}` on a `Resource`-scoped leaf at a site with no resource id; `askActed`, `askSignature` and
   `askRelationship` **die** (`Cause.hasDies`) for the same leaf. The cause is one line: `new MissingResourceId({ relation })`
   (`ScopedLeaf.ts:74`) validates `relation: Schema.String` (`Errors.ts:112`). This breaks ADR-QD-189 decision 4 ("the fixture
   layer, the read over it and the judgement answer or fail with the port's own typed error and never throw or die"),
   BEH-QD-410's totality note, and AGENTS.md §4 ("an authorization decision must never become a defect"). It is reachable only
   from an untyped caller (a decoded policy holds strings).
2. **Fixing it the codebase's own way is Breaking; D-06 says a patch changeset with "No export changes."** ADR-QD-189 D4 is the
   precedent for exactly this class: `SignatureHistoryUnavailable.subjectId` and `DecisionHistoryUnavailable.event` became
   `Schema.optional`, set only when the member's schema admits the value, with a `@qadi/core` minor **Breaking** changeset, a
   `@qadi/http` minor **Breaking** changeset (`.changeset/http-port-error-members-optional.md`) and the upgrade-guide section at
   `upgrading.md:1166`. D-10 below applies the same rule to `MissingResourceId.relation` (not renamed, D-04 holds; made
   optional), so this phase becomes **Breaking** for `@qadi/core` and `@qadi/http` (`MissingResourceIdResponse` is the class,
   `QadiHttpError.ts:305`, `:350`). The 0.13 pack is unreleased, so this rides the same minor. **If the orchestrator declines the
   Breaking change**, the fallback is D-10's rejected option (b): pin the throw and the defect as found, green, and carry the fix
   to Phase 99 as a named item; the name slice then lands as the patch D-06 describes.
3. **Six port-reading leaf tags, not seven.** The descriptions' `asks` hold `HasAttribute` (`AttributeResolver.ts:132`),
   `HasActed` and `HasNotActed` (`DecisionHistory.ts:214`, one builder), `HasRelationship` (`RelationshipResolver.ts:228`),
   `HasCustom` (`CustomPredicate.ts:156`) and `HasSignature` (`SignatureHistory.ts:166`): six tags over five ports. D-01's
   "seven tags" and the roadmap's evidence line are off by one; the keyed read below is over the six.
4. **D-03's two workloads are four, and its one patch is two runs.** No workload reaches the translator's two reads
   (`Predicate.ts:587`, `:591`) or isolates `readAttribute`'s subject hit, and both are paths the keyed read changes
   (PITFALLS 98-B). And the name slice edits `readScoped`, the routing ADR-QD-203 gates ("Reopening the routing needs a new
   measurement", `203-*.md:324`), so it is measured too. D-05/D-06 pre-register both patches in one commit before any number,
   and make two runs of record. If the slice's own run fails its gate, D-06 stops the phase at one checkpoint, because LREAD-03
   ("either way") and ADR-QD-203's gate then conflict and no standing rule settles which wins.
5. **The typing gate has nothing to bite on today.** `PortAccess.tst.ts` (81 lines, 6 negative callable pins) pins none of the
   three typing facts D-02 names: no pin refuses `"toPredicate"` for relationship, custom or signature (those reads take no
   interpreter, so nothing states it), no pin reads `askActed`'s `AnyActedLeaf` overload (`Params<typeof askActed>` reads only
   the **last** overload, AGENTS.md §6), and `readAttribute`'s return type is unpinned. D-13 adds base pins first; that moves
   `NOT_CALLABLE_PIN_BUDGET` for `PortAccess.tst.ts` from 6 to 9, with the AGENTS.md §6 row in the same commit (D-05 allows it).
6. **The roadmap's `DecisionHistory.ts:393` "omits a non-string `event` from the request" is not what the code does.** At HEAD the
   request carries `leaf.event` raw (`askedActed`, `DecisionHistory.ts:204`); what omits a non-string event is the *error*
   (`DecisionHistoryUnavailable`, `:318-321` and `:444`). And `SignatureQuery.meaning` is `optional` in a public type
   (`SignatureHistory.ts:71`), so a name read from the request is `string | undefined` for signature. Both settle D-08: the name
   is read from the leaf, not the request.

<domain>
## Phase Boundary

The five port reads in `PortAccess.ts` already share their body (`readPort`, ADR-QD-109), their scoped route (`readScoped`,
ADR-QD-134/203) and their request (`port.asks[tag]`, ADR-QD-134). What each still carries by hand is a 6-10 line `Effect.fn`
wrapper and, for the three scoped ports, the name `MissingResourceId` names. The phase (1) builds the most complete keyed read
that could land, one table keyed by the six port-reading leaf tags, as a pre-registered patch, and lets two gates decide it:
typing and the bench; (2) either way states the missing-resource name once per scoped port, on its description, and makes the
read and the two judgements fail typed whatever the leaf's name holds.

Code read at HEAD `f890aa5b` (Phase 97 complete, `arch-wave-17`). The phase base is the parent of the first Phase 98 plan
commit; its `packages/` equals `f890aa5b`'s, since only `.planning/` commits sit between. The roadmap's line numbers predate
Phase 97; the ones below are HEAD's.

- **The five reads** (`PortAccess.ts`, 625 lines): `resolveAttribute` `Effect.fn(attributeResolverPort.span)` `:437-442` under
  `readAttribute` `:455-465` (a plain function: subject-first, so a subject hit opens no span); `readActed`
  `Effect.fn(decisionHistoryPort.span)` `:495-503` under `askActed`'s two overloads `:524-538` (`AnyActedLeaf` `:479` answers
  `Effect<ActedResult, DecisionHistoryUnavailable, DecisionHistory>`, no `MissingResourceId`; `isAnyActedLeaf` `:482`);
  `askRelationship` `:550-557`, `askCustom` `:566-576`, `askSignature` `:593-600` (the raw signature list, Phase 97 D-05), each
  its own `Effect.fn(<port>.span)`, the last three with `"evaluate"` fixed and no interpreter parameter. `servePortRead` `:621-625`
  is `readPort(d, "remote", args).pipe(Effect.withSpan(d.span))`. `readScoped` `:358-386` takes `relation: string` (`:363`) and
  calls `requireResourceId(RESOURCE_SCOPED, resourceId, relation)` (`:375`); `scopedCall` `:307-324`; `readUnscoped` `:400-404`.
- **The five hand-passed names**: `PortAccess.ts:502` (`leaf.event`), `:556` (`leaf.relation`), `:599` (`leaf.meaning`),
  `DecisionHistory.ts:448` and `SignatureHistory.ts:478` (`requireResourceId(leaf, query.resourceId, leaf.<name>)`). A sixth read
  of the leaf's name for an error: `DecisionHistory.ts:444` (`isEvent(leaf.event) ? { event: leaf.event } : {}` on the site
  refusal). `requireResourceId` is `ScopedLeaf.ts:58-76` (two overloads and the body; the construction at `:74`).
- **The name's possible sources**: the leaf (typed `string` on all three); `serving.asked` (`DecisionHistory.ts:225`
  `query.event`, `RelationshipResolver.ts:255` `request.relation`, `SignatureHistory.ts:188` `() => undefined`, deliberately);
  the request (`event` raw, `relation` raw, `meaning` optional in `SignatureQuery`).
- **Callers**: `Walk.ts` `evaluateActed` `:183` (call `:188`), `evaluateHasRelationship` `:240` (`:246`), `evaluateHasCustom`
  `:258` (`:263`), `evaluateHasSignature` `:276` (`:281`), `readAttribute` `:344` inside `evaluateNode`'s budgeted `switch`
  `:326`; `Predicate.ts` `readAttribute("toPredicate", …)` `:587` and `askActed("toPredicate", …, p.leaf, undefined)` `:591`.
  Tests importing the reads: `PortAccess.test.ts`, `PortAccess.tst.ts`, `PortFacts.characterisation.test.ts:58`,
  `PortRemote.test.ts:39`, `LeafRowAgreement.test.ts:25` (Phase 97's held base pin), `DecisionHistory.test.ts`,
  `SignatureHistory.test.ts`, `Evaluate.test.ts`; `features/features/port-calls/port-calls.steps.test.ts` imports
  `PortAccess.ts` too.
- **Tests and budgets.** `PortAccess.test.ts`: 760 lines, 23 `it.effect` sites, seven top-level `describe`s, four of them
  tables or loops (`:324` local-vs-served, `:559` the `MISSING` table over the three scoped ports, which already pins
  `MissingResourceId.relation` per port by literal, `:673` the 2x5 scope-by-site loop, `:713` readAttribute). Budgets at HEAD
  (`scripts/check-house-style.mjs`): `NOT_CALLABLE_PIN_BUDGET` `PortAccess.tst.ts` 6 (`:938`, AGENTS.md `:560`),
  `PORT_DOUBLE_BUDGET` `PortAccess.test.ts` 2 (`:1098`, no AGENTS table), `SPAN_KEY_LITERAL_BUDGET` `PortAccess.test.ts` 3
  (`:3082`, AGENTS.md `:500`), `UNTRACED_BUDGET` `Walk.ts` 3 (`:537`), `SWITCH_BUDGET` (`:449`). `no-port-span-key-literals` lists
  `PortAccess.ts` (`:346`).
- **Bench.** `packages/core/bench/Evaluate.bench.ts`: 621 lines, 37 `bench(` calls; the two scoped-heavy workloads (`:430-457`,
  `:514-518`) mix acted, relationship and signature leaves; no `HasCustom`, no `toPredicate`, no attribute hit. The harness:
  `scripts/bench/ab.sh <patch> <out> <rounds> <head-label> <patched-label> <bench-file> <pattern>` (even rounds >= 4,
  `packages/` clean before, between and after, patch touching `packages/` only, refuses a busy host) and
  `scripts/bench/analyze.mjs <out> <ref> <cand> <workloads>` (median of per-run minima, SLOWER above +5%, geomean <= +2%, the
  verdict the last `# gate:` line; a run holding a workload the file does not name is refused).
- **`Effect.fn` versus `Effect.withSpan`, read in `effect@4.1.2`** (`node_modules/effect/src/internal/effect.ts:1332-1410`,
  `:6281-6305`): `Effect.fn(name)` takes its name as a runtime value, so `Effect.fn(d.span)` built once per description at load
  is legal and keeps §5 literally; it captures a definition frame (`"<name> (definition)"`, the line `Effect.fn` was called on)
  and a call frame per call. `Effect.withSpan` adds one frame, from where `withSpan` is applied. Neither adds a span
  attribute; every attribute on a port span is `annotateSpan`'s. So the measurable difference of a builder-made `Effect.fn` is
  the **definition frame's location** (the builder's line for all five, not each read's own), which D-03 records.
- **Records at HEAD.** ADR-QD-203 bench gate `:150-209` (gate of record `:184-208`), "Reopening the routing needs a new
  measurement" `:324`; ADR-QD-134 `:108-109` (`relation` stays, names event, relation or meaning) and `:120` (the any-scope
  overload keeps `toPredicate`'s error type); ADR-QD-189 decision 4 (`:87-113`); BEH-QD-445 (`30-port-calls.md:314`), BEH-QD-717
  (`06-services.md:641`), BEH-QD-410 (`06-services.md:455`); INV-QD-425 (`invariants.md:5095`), INV-QD-426 (`:5107`). Surface
  946 (Phase 97 close); `pnpm circular` 244 files, clean (Phase 97 disposition).
</domain>

<decisions>
## Implementation Decisions

All decided autonomously on 2026-11-28; each lists the alternatives rejected.

### Binding milestone decisions and run rules (carried from Waves 15-17 and Phases 92-97; not re-decided)

- **D-00 (carried).** Reserved numbering: ARCH-145, ADR-QD-211, CCR-QD-490, BEH-QD-826..830, INV-QD-441..442.
  `node scripts/next-id.mjs` is never run; an unused number is named "Unused" in the CCR row. No id, D-number or phase number
  enters shipped source, test titles or BDD scenarios (WX-07); no phase-relative wording ("until now", "no longer",
  "previously", "this phase", "any more") enters shipped source, comments, test titles or spec text outside change history.
  Nothing added from: `as`, `!`, `any`, `switch`, `Effect.fnUntraced`, `async`, ambient `console`/`process.env`/clock,
  `Record<string, unknown>`, `// Stryker disable`, a module-scope `let`. A budget changes only together with its AGENTS.md
  table, in one commit. Closed unions, never `old | "New"`. Every command runs with `< /dev/null`; `/usr/bin/grep`. Probes
  only on scratch clones under `<S>` (outside the repository). Nothing under `.planning/milestones` is staged with
  `git add -A`; never `git add -A` at all (untracked `*-REVIEW*.iter*.md`, `.agents/`, `.codex/`). No push, merge or release.
- **D-00a (carried lessons, each a rule of this phase).** (1) Proof reads only the table's code commits; every commit touching
  `packages/` (review fixes included) has a `pnpm circular` line read from a clone of **its own sha**, through a planned
  optional row; post-review measures go in `98-REVIEW-MEASURES.md` through an optional row; a judge edit after the review has the
  optional row `chore(98-NN): correct a phase judge after the review`; the review ends in `98-REVIEW-DISPOSITION.md`, every
  finding with its disposition and source sha, plus an "Orchestrator findings outside the reviewed scope" section (97's shape).
  (2) The records judge checks that each record names its deciding declaration in the record's own field (an invariant's
  `**Source**:`, a behavior's `Decided by`), never anywhere in its section: port 96's corrected `judgeRecordsClose` and its
  five-case self-test, as 97 did. (3) A pinned status line names every decision the phase amends or notes (D-29).
  (4) A standing gate rule ships with its own plant-and-expect self-test inside `scripts/check-house-style.mjs`, and reads its
  file through TypeScript's parse from the start (97's review WR-01 and iteration-2 IN-01: a line or text reading missed split
  and regex-hidden forms). (5) Identity tokens or closed records over counters; an equivalent survivor is listed by name with its
  reason. (6) A scratch clone used by a judge gets the local refs the base check reads (`git branch -f <name> <sha>` for each),
  and variant clones are `git clone --local` of the phase scratch clone given the same refs. (7) The wording rule, checked by
  `98-check.mjs scan-ids` over the added lines.
- **D-00b (new lessons from 96-97, decided here as rules).** (8) A prototype runs with **declaration emit** (`pnpm exec tsc -b
  tsconfig.json`, not only `--noEmit`): 97's `satisfies LeafVerdicts` failed TS4023 only under emit, which its scratch prototype
  did not show. (9) A phase judge's table reader is self-tested on a row whose path is a bare root file (`AGENTS.md`) and on a
  barrel line the decisions require, the two 97 misreads corrected in `776474cb`. (10) A file held as its birth commit made it
  (`base-pins-held`) may change only by the import-line and renamed-identifier diff its ledger row lists; a keyed read landing
  edits `LeafRowAgreement.test.ts:25`'s import line only, and the earlier-checks ledger predicts it (D-31). (11) The prototype's
  failing-test list is measured by running it on a scratch clone, not estimated, and becomes the plan's list of moved tests.
  (12) Judges are ported from Phase 97's (`97-check.mjs`, `97-earlier-checks.mjs`, `97-mutation.mjs`), adapted, not rewritten.

### Area 1: The spike's scope and form (LREAD-02)

- **D-01. The keyed read is one module-scope table over the six port-reading leaf tags, each entry its port's own
  `Effect.fn(d.span)`, built once at load by one builder from the description.** In `PortAccess.ts`: a table whose key set is
  **derived** from the five descriptions' `asks` keys (a mapped type over `PortTypes`, so a tag added to any `asks` asks for its
  entry, TS2741), each entry made by one builder from the port's description and its route (`readScoped` for a scoped port,
  `readUnscoped` otherwise), and one generic accessor (`readLeaf(interpreter, subject, leaf, resource)`, the name is discretion)
  that indexes the table by `leaf._tag` (AGENTS.md §5a's third dispatch form: a table indexed by a tag its own code wrote). The
  per-tag types are one type-level table: the interpreter each tag admits (`"evaluate"` only for `HasRelationship`, `HasCustom`,
  `HasSignature`; `Interpreter` for the other three), the answer, the service and the error, where an `AnyActedLeaf` maps to an
  error channel without `MissingResourceId` (ADR-QD-134 `:120`). `HasAttribute`'s entry keeps the subject-first front outside its
  traced call, so a subject hit opens no span (INV-QD-044 note, `Evaluate.test.ts:2942`, `Predicate.test.ts:1689`). The five
  exported names (`readAttribute`, `askActed`, `askRelationship`, `askCustom`, `askSignature`) are **deleted**, not aliased;
  `Walk.ts` (five call sites) and `Predicate.ts` (two) call the accessor; `servePortRead` keeps `Effect.withSpan(d.span)` (it
  answers an already-routed question and is not a leaf read). No `as`, `!`, `any`, `switch`, `Effect.fnUntraced`.
  Rejected: **`Effect.withSpan(d.span)` for the entries** (an `Effect.fn(d.span)` built at load is possible, so the construct
  §5 names is kept literally; withSpan would need §5 amended for no gain); **a keyed read that keeps the five names as table
  aliases** (two names for one read, the "re-export so imports keep working" anti-feature, INV-QD-427's spirit); **leaving
  `readAttribute` out** (D-01 of the orchestrator takes all five; its front stays outside the span, which is what INV-QD-044
  needs, not a separate function); **a `Match` on the tag per call** (§5a: 1.6-7.7x a switch on a per-node path, and the tag
  table needs none); **a runtime admissibility check for `"toPredicate"`** (the refusal must stay a compile error, ADR-QD-055).
- **D-02. The verdict needs both gates, judged on the pre-registered patch only.** The typing gate: every base pin of D-13
  holds on the variant, re-expressed through `paramsOf(readLeaf)` with its positive twin and **the same arguments and
  expectation**, only the subject text changed (the judge maps each base pin to its variant pin); `pnpm exec tsc -b
  tsconfig.json` (emit, D-00b-8), `pnpm exec tsc -p tsconfig.test.json --noEmit`, `node scripts/run-tstyche.mjs` in both passes,
  `pnpm lint` (house style, no budget moved but `NOT_CALLABLE_PIN_BUDGET` as the moved pins require), `pnpm circular`, the core
  suite, all on a scratch clone with both spike patches applied. The bench gate: one run of record (D-06), the analysis's last
  `# gate:` line. Either failing closes the full unification as a recorded rejection in ADR-QD-211, the measurement attached and,
  for a typing failure, the compiler's text verbatim. Building the patch until it compiles under the house rules with the base
  pins held is construction; once its SHA is registered it is never edited, and no number is ever followed by an edit.
  Rejected: a typing gate of "it compiles" (the base has no pin on the three facts, item 5); a verdict from either gate alone.
- **D-03. The spike also records what a builder-made span is, against today's.** A probe on the scratch clone (a test file in the
  spike's test patch, never committed unless the read lands) reads, for one read of each of the six tags, at base and variant:
  the span name, its attribute map (via `collectingTracer`, compared with `deepStrictEqual`), the span count, and the
  `CurrentStackFrame` chain (names and the first frame line of each, from `Cause.pretty` of a forced port defect). Expected and
  recorded either way: attributes and names identical; the `(definition)` frame points at the builder's line. The record goes in
  `98-SPIKE.md` and the ADR. Rejected: arguing equivalence from the source read above (the research marked it MEDIUM; one
  probe settles it).
- **D-04. The spike is built on a scratch clone, as two patches, never on the tree.** `keyed-read.patch` touches
  `packages/core/src` only (what `ab.sh` applies, which must touch `packages/` only); `keyed-read-tests.patch` holds the moved
  tests and pins (`packages/core/test`, `features/` if `port-calls.steps.test.ts` reads a read). Both are built on a clone of the
  name slice's landed commit (D-07), since the slice lands first, and each has a `.sha256` sidecar. If the read lands, its
  landing commit's `packages/core/src` diff is **byte-equal** to `keyed-read.patch` (a `landed` judge), so what lands is what was
  measured.

### Area 2: The bench pre-registration and the runs of record (LREAD-01)

- **D-05. Base workloads first, as their own code commit, on the Phase 97 close source.** `test(98-07): add the custom, acted,
  attribute-hit and translator bench workloads` adds four `bench(` calls to `Evaluate.bench.ts` (37 -> 41), each built outside
  the benchmarked function like the existing ones: (a) `custom-heavy — allOf of 8 HasCustom leaves` (a registered predicate
  answering true; `askCustom`, `readUnscoped`); (b) `acted-heavy — allOf of 8 acted leaves, both polarities, Resource and Any`
  (`askActed`'s general overload through `evaluate`, id present); (c) `translate — toPredicate of an attribute miss and 4
  Any-scoped acted leaves` (the translator's `readAttribute("toPredicate")` and the `AnyActedLeaf` overload, `Predicate.ts:587`,
  `:591`); (d) `attribute-hit — allOf of 8 HasAttribute leaves the subject carries` (the spanless front). The exact titles are
  the planner's within these meanings; once committed they never change. The file is then held byte for byte (a judge).
  Rejected: the two workloads alone (items 4); a separate bench file (`ab.sh` runs one file, and a second gate file would split
  the record).
- **D-06. One pre-registration commit before any number, two runs of record, no re-run.** `docs(98-NN): pre-register the
  slice and keyed-read bench` holds, under `<D>bench/`: `workloads.txt` (the 41 `<title> :: <bench>` keys), `slice.patch` and
  `keyed-read.patch` with `.sha256` sidecars, and `98-BENCH.md`'s pre-registration section: the two patch SHAs, the base SHA of
  each run, the exact commands, the gate (median of per-run minima; no workload above +5%; geomean at most +2%; the verdict is the
  last `# gate:` line and nothing else), the rule that a failure on a workload the patch does not touch is still a failure and no
  run is repeated, and the machine notes (`node --version`, the CPU, `ab.sh`'s own quiet-host line). Run 1:
  `ab.sh <D>bench/slice.patch <S>/bench-slice 4 base slice packages/core/bench/Evaluate.bench.ts .` at the pre-registration
  commit. Run 2, after the slice lands: `ab.sh <D>bench/keyed-read.patch <S>/bench-keyed 4 slice keyed
  packages/core/bench/Evaluate.bench.ts .` at the slice's landed head. Each followed by `node scripts/bench/analyze.mjs <out>
  <ref> <cand> <D>bench/workloads.txt`; meta, analysis and the raw-run SHA-256 list recorded as `90-BENCH.md` did. **If run 1
  fails**, the slice does not land, run 2 is not made, and the phase stops at one orchestrator checkpoint (item 4). **If run 2
  fails**, the keyed read is a recorded rejection. Deviations from Phase 90, stated in the record: two runs, not one; no fallback
  variant after a failure (90's D-16 allowed re-measuring arm variants; D-02 forbids it). Rejected: **an A/A control** (the
  analyzer already records each workload's reference spread from the run of record, and an A/A that could fail invites exactly
  the re-run rule D-02 forbids); **measuring the slice not at all** (it edits `readScoped`'s signature, the routing ADR-QD-203
  `:324` binds); **one combined patch** (a rejection of the keyed read would then carry no measurement of the slice that lands).
- **D-07. The slice lands before the spike is measured, as the measured patch.** Its two code commits (D-11) together equal
  `slice.patch` in `packages/core/src` byte for byte (the `landed` judge). This keeps D-03's "the bench base is the workloads
  commit on the Phase 97 close" for run 1, and gives run 2 a head that is exactly base plus slice.

### Area 3: The missing-resource name, stated once (LREAD-03)

- **D-08. The name is one fact on each scoped port's description, a function of the port's own scoped leaves.** `PortDescription.ts`
  exports a small interface (default name `ScopedName<L>`, `{ readonly leafName: (leaf: L) => string }`, both names discretion);
  `decisionHistoryPort` (`(leaf) => leaf.event`, both acted tags), `relationshipResolverPort` (`(leaf) => leaf.relation`) and
  `signatureHistoryPort` (`(leaf) => leaf.meaning`) intersect it in their annotations and state it once. The two unscoped
  descriptions state nothing. `readScoped` requires `DescriptionOf<K> & ScopedName<ScopedLeafOf<K>>`, so a port that becomes
  scoped (a `LEAF_NEEDS` row reclassified, BEH-QD-790) is a compile error at its read until its description states the name.
  Rejected: **`serving.asked`** (the allowlist's name; signature's is `() => undefined` on purpose, ADR-QD-114); **the request's
  member** (`SignatureQuery.meaning` is optional in a public type, so the name would be `string | undefined`, and the error would
  be tied to the wire request, item 6); **a per-tag table beside the descriptions** (INV-QD-425: per-port facts live on the
  description); **a required member on all five** (unread on attribute and custom, so their mutants are unkillable, and it would
  restate `serving.asked` on four ports); **an entry in `scopedCall`** (the judgements live in port modules, which cannot import
  `PortAccess.ts` without a cycle); **a builder of the whole error, `(leaf) => MissingResourceId`** (three copies of the
  construction and its totality rule instead of one in `ScopedLeaf.ts`); **a property-name literal read as `leaf[key]`** (a
  string-keyed read typed only by widening).
- **D-09. `requireResourceId` takes the naming fact and calls it only on failure.** Its third parameter becomes the description's
  `ScopedName<L>` (typed structurally in `ScopedLeaf.ts`, which stays a leaf importing no port module); the name is computed
  only on the failing branch, so the hot path does no extra work (the bench of D-06 checks it). `readScoped` loses its
  `relation` parameter and passes `d`; the two judgements pass their own description; the acted judgement's site refusal
  (`DecisionHistory.ts:444`) reads the leaf's event through the same fact. No call site then spells `leaf.event`,
  `leaf.relation` or `leaf.meaning` as a name (a `names` judge scans the phase's added and kept lines of the five sites).
  Rejected: passing `d.leafName(leaf)` eagerly at each call site (work on every read, and the call site still names the fact).
- **D-10. A name that is not a string fails typed: `MissingResourceId.relation` is optional, set exactly when its schema admits
  the name** (ADR-QD-189 D4's rule, extended to the one codec error it left out). `Errors.ts:112` becomes
  `relation: Schema.optional(Schema.String)` (not renamed, D-04 of the orchestrator); `requireResourceId` builds
  `new MissingResourceId(isName(name) ? { relation: name } : {})` with `isName = Schema.is(Schema.String)` (the Effect-native guard
  `isEvent` already uses). `SinkCodec` and `@qadi/http`'s `MissingResourceIdResponse` follow, because the class is the schema
  (ADR-QD-060). Behaviour: the judgements stop throwing and the reads stop dying for such a leaf; every typed input is
  unchanged. Rejected: **(a) a string made from the value** (`String(name)` puts invented text where a host matches a name, and
  a symbol's description would leak); **(b) leave it and pin it as found** (keeps a throw where BEH-QD-410 and ADR-QD-189 promise
  none, and a defect where §4 forbids one; this is the fallback if the orchestrator declines, item 2); **(c) fail with the port's
  own error** (`RelationshipResolveError` requires `relation` and `resourceId`, neither available at a missing id, so it is not
  uniform); **(d) validate the leaf before routing** (a second read of the leaf, and a new refusal kind no record names).
- **D-11. Two code commits, refactor then fix, each byte-identical to its half of `slice.patch`.** `refactor(98-NN): state the
  missing-resource name once on each scoped port's description` (D-08, D-09: no behaviour change, every green row held) and
  `fix(98-NN)!: a scoped read and its judgement fail typed whatever the leaf's name holds` (D-10: the RED rows of D-12 turn green,
  `packages/http` tests if a body row moves). Rejected: one commit (the RED rows would then prove a refactor and a fix at once).
- **D-12. The unreadable-name cases are characterised on the base first, as one literal table.** A new
  `packages/core/test/MissingResourceName.test.ts` (title names the behaviour): for each scoped leaf tag (`HasActed`,
  `HasNotActed`, `HasRelationship`, `HasSignature`) x scope (`Resource`, `Any`, where `ByScope`) x site (no resource, id-less, a
  non-string id, a usable id) x name (`"approved"`, `5`, a symbol, `undefined`, `null`, `{}`), through the read (`evaluate`
  interpreter), the judgement (acted, signature) and one end-to-end `evaluate` row per port, each row with its literal
  expectation. **Green on base, held:** a string name gives `MissingResourceId` with `relation` that string; every row with a
  usable id or `Any` scope answers as today (probed: acted `5` with an id is `"NotPerformed"`, acted symbol with an id is
  `DecisionHistoryUnavailable`, signature symbol with an id is `"NoneOnFile"`). **RED on base:** each non-string name at
  `Resource` scope and no usable id; read: a typed `MissingResourceId` with `Object.hasOwn(e, "relation") === false`, judgement:
  the same as a `Result` failure, never a throw. One `@qadi/http` row decodes `MissingResourceIdResponse` without `relation`
  (RED on base). RED rows are run only by their fixing task's verify (`_SHARED-CONTEXT.md`). Rejected: extending the `MISSING`
  table in `PortAccess.test.ts` (a 2-row budget file, and the table is the span golden, not the totality one).

### Area 3a: The typing pins and the tests (LREAD-04)

- **D-13. Base typing pins, in `PortAccess.tst.ts`, before the spike.** `test(98-NN): pin each port read's call types` adds:
  three negative pins refusing `"toPredicate"` as the first argument of the relationship, custom and signature reads, each with
  its positive twin (same subject text, `[not-callable-control]`); `toBe` pins of each read's result type for a call, including
  the `AnyActedLeaf` call (`Effect<ActedResult, DecisionHistoryUnavailable, DecisionHistory>`, no `MissingResourceId`) and the
  general acted call (with it), and `readAttribute`'s. `NOT_CALLABLE_PIN_BUDGET` for the file 6 -> 9, `AGENTS.md:560` updated
  ("the five port reads ... and the three that admit no translator"), the script constant and its table input in the same
  commit. Each pin seen failing on a scratch variant (D-33). Rejected: pins only in the variant (the gate would compare against
  nothing on the base).
- **D-14. If the keyed read lands, every former per-read case survives as a row with its own literal expectation.**
  `PortAccess.test.ts`'s per-read `it.effect`s (the defect table `:146`, the one-body block `:244`, the scope loop `:673`, the
  readAttribute block `:713`) become one leaf-tag table whose rows keep their titles' meaning and their literals; the three
  tables already there keep their rows. `98-ROWS.md` records the base titles and maps each to its row (97's ledger). If it is
  rejected, `PortAccess.test.ts` is not restructured (no restructure without the code it mirrors), and only D-12's new table is
  added. `PORT_DOUBLE_BUDGET` (2) and `SPAN_KEY_LITERAL_BUDGET` (3) for the file are re-counted after the move; any change goes
  with its AGENTS.md table (`:500` for the span keys; `PORT_DOUBLE_BUDGET` has no table, only §6's prose) in the move's commit.
  New rows build span expectations through `encodeSpan`/`decodeSpan` and the description's structs, never a quoted key.

### Area 4: Records (LREAD-05, WX-02)

- **D-15. ADR-QD-211** (`spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md`, Rev 1.0). It records: the slice (the name fact,
  its rejected shapes, the totality rule and the live defect it closes, Breaking); the spike (its form, D-01), the typing gate's
  result, the span record of D-03, both bench records verbatim (meta, the `#` lines, the scoped and new workloads' rows,
  spreads), and the verdict, code or rejection, with the measurement attached either way. CCR-QD-490 in `spec/README.md`;
  ARCH-145 closes in `traceability.md`.
- **D-16. Amendments, each a dated section in the amended document.** ADR-QD-134 (`:108-109`: the name is its port
  description's fact and is absent when it is not a string); ADR-QD-189 (decision 4: the totality covers `MissingResourceId`);
  ADR-QD-203 (a dated note with the two new measurements; amended, not noted, if the keyed read lands, since its "Reopening ...
  needs a new measurement" is then answered); ADR-QD-109 only if the keyed read lands ("every read is one body": the entries are
  one builder's). INV-QD-425's Source gains the name fact; BEH-QD-445's first requirement, BEH-QD-717's one-check sentence and
  BEH-QD-410's note are restated in place. ADR-QD-060 is not amended (it is already the reason the class is the schema).
- **D-17. BEH and INV.** BEH-QD-826 (each scoped port's description states the name its leaves ask about; the read and both
  judgements read it there), BEH-QD-827 (a scoped read or judgement whose leaf's name is not a string fails with a
  `MissingResourceId` without `relation`, never a throw or a defect), BEH-QD-828 (each read's call types: the three
  evaluator-only reads admit no translator and an `Any`-scoped acted read has no `MissingResourceId`), BEH-QD-829 (every
  port-reading leaf is read through one table keyed by its tag, each entry its port's own traced span; **Unused** if rejected),
  BEH-QD-830 (`@qadi/http`'s body and a sink record carry a `MissingResourceId` without `relation`, in `23-http.md`).
  INV-QD-441 (the name `MissingResourceId` carries is stated once per scoped port, on its description; no read or judgement spells
  it), INV-QD-442 (a scoped read and its fixture judgement never throw or die on the leaf's name; `relation` is present exactly
  when the name is a string). Each names its deciding declaration in its own field (D-00a-2).
- **D-18. Changesets and the upgrade guide (the Breaking form, item 2).** `.changeset/core-missing-resource-name-stated-once.md`
  (`"@qadi/core": minor`, first word **Breaking.**: `MissingResourceId.relation` is optional, absent exactly when the leaf's name
  was not a string; a read and a judgement fail typed there instead of throwing or dying; ends "See the 0.13 section of the upgrade
  guide, `/docs/reference/upgrading/`.") and `.changeset/http-missing-resource-id-relation-optional.md` (`"@qadi/http": minor`,
  **Breaking.**, `MissingResourceIdResponse`, modelled on `http-port-error-members-optional.md`). If the keyed read lands it is
  package-private and needs no changeset of its own. One new upgrade-guide section appended after `upgrading.md:1467`'s (file ends
  `:1511`): `## 0.13: MissingResourceId may omit relation`, the `:1166` section as the model (a paragraph, a `| Change | Before |
  After |` table, the ADR link) and a compiled ` ```typescript ` example reading `relation` through a presence check. Gate 14's
  consumer (`scripts/check-package-install.mjs`) compiles a read of `MissingResourceId.relation` as `string | undefined` (WX-03).
  `spec/overview.md`: no export added or removed, so surface stays 946 (checked; its `MissingResourceId` mentions at `:465`,
  `:666` need no edit unless they state the member).

### Area 5: Commit order and the per-commit proof

- **D-19. The commit table** (`<D>` the phase directory; "code" touches `packages/`; the planner may merge plans but keeps
  subjects and order):

| Plan | Subject | Paths | |
| ---- | ------- | ----- | - |
| 01 | `docs(98-01): record the mutation base` | `<D>98-mutation.mjs`, `<D>98-mutation-base.json` | required |
| 02 | `docs(98-02): record the coverage base` | `<D>98-coverage-base.json` | required |
| 02 | `docs(98-02): record the surface base` | `<D>98-surface-base.json` (946) | required |
| 03 | `chore(98-03): add the phase check's shared modes` | `<D>98-check.mjs`, `<D>98-RED-EVIDENCE.md` | required |
| 04 | `chore(98-04): add the phase check's bench, typing, names, rows, shape and proof modes` | `<D>98-check.mjs` | required |
| 05 | `docs(98-05): record the base titles of the edited test files` | `<D>98-ROWS.md` | required |
| 05 | `docs(98-05): record the phase check's modes seen failing` | `<D>98-RED-EVIDENCE.md` | required |
| 06 | `chore(98-06): add the earlier-phase checks` | `<D>98-earlier-checks.mjs` | required |
| 06 | `chore(98-06): correct the earlier-phase ledger the rehearsal falsified` | `<D>98-earlier-checks.mjs` | optional |
| 06 | `docs(98-06): record the earlier-phase checks seen failing` | `<D>98-RED-EVIDENCE.md` | required |
| 07 | `test(98-07): add the custom, acted, attribute-hit and translator bench workloads` | `packages/core/bench/Evaluate.bench.ts` | required, code |
| 08 | `test(98-08): pin each port read's call types` | `packages/core/test/PortAccess.tst.ts`, `scripts/check-house-style.mjs`, `AGENTS.md`, `<D>98-ROWS.md` | required, code |
| 08 | `test(98-08): pin what a scoped read and its judgement do with the leaf's name` | `packages/core/test/MissingResourceName.test.ts`, the `packages/http/test` row, `<D>98-ROWS.md` | required, code |
| 08 | `docs(98-08): record the base commits' proof` | `<D>98-COMMITS.md`, `<D>98-RED-EVIDENCE.md` | required |
| 09 | `docs(98-09): record the base pins and rows seen failing` | `<D>98-RED-EVIDENCE.md` | required |
| 10 | `docs(98-10): record the spike's build and typing gate` | `<D>98-SPIKE.md`, `<D>spike/*` (outputs) | required |
| 10 | `docs(98-10): pre-register the slice and keyed-read bench` | `<D>bench/{workloads.txt,slice.patch,slice.patch.sha256,keyed-read.patch,keyed-read.patch.sha256,keyed-read-tests.patch,keyed-read-tests.patch.sha256}`, `<D>98-BENCH.md` | required |
| 11 | `docs(98-11): record the slice bench of record` | `<D>bench/slice.meta.txt`, `<D>bench/analysis-slice.txt`, `<D>98-BENCH.md` | required |
| 12 | `refactor(98-12): state the missing-resource name once on each scoped port's description` | `packages/core/src/{PortDescription,ScopedLeaf,PortAccess,DecisionHistory,SignatureHistory,RelationshipResolver}.ts`, tests D-11 moves, `<D>98-ROWS.md` | required, code |
| 12 | `fix(98-12)!: a scoped read and its judgement fail typed whatever the leaf's name holds` | `packages/core/src/{Errors,ScopedLeaf}.ts`, `scripts/check-package-install.mjs`, tests, `<D>98-ROWS.md` | required, code |
| 12 | `docs(98-12): record the slice's proof` | `<D>98-COMMITS.md`, `<D>98-RED-EVIDENCE.md` | required |
| 13 | `docs(98-13): record the keyed-read bench of record and the verdict` | `<D>bench/keyed-read.meta.txt`, `<D>bench/analysis-keyed.txt`, `<D>98-BENCH.md` | required |
| 14 | `refactor(98-14): read every port leaf through one table keyed by its tag` | `packages/core/src/{PortAccess,Walk,Predicate}.ts` (= `keyed-read.patch`), the tests of `keyed-read-tests.patch`, `scripts/check-house-style.mjs` + `AGENTS.md` (§5 prose naming the reads, §6 rows if a count moves), `<D>98-ROWS.md` | optional (only on a pass), code |
| 14 | `docs(98-14): record the keyed read's proof` | `<D>98-COMMITS.md`, `<D>98-RED-EVIDENCE.md` | optional (with the row above) |
| 15 | `chore(98-15): add the breaking core and http changesets` | the two changesets | required |
| 16 | `docs(98-16): record the keyed-read decision` | `spec/decisions/211-*.md`, `index.yaml`, `spec/README.md`, `spec/traceability.md` | required |
| 16 | `docs(98-16): note the decisions the phase amends` | `spec/decisions/{134,189,203}-*.md` (+`109` on a pass), `index.yaml`, `spec/README.md` | required |
| 16 | `docs(98-16): state the missing-resource name and its totality` | `spec/behaviors/{30-port-calls,06-services,23-http}.md`, `spec/invariants.md`, `spec/traceability.md`, `spec/README.md` | required |
| 17 | `docs(98-17): add the 0.13 upgrade-guide entry` | `apps/website/src/content/docs/docs/reference/upgrading.md` | required |
| 18 | `test(98-18): kill the open mutants of the touched files` | `<D>98-RED-EVIDENCE.md` plus optional test paths | optional, code |
| 18 | `docs(98-18): record the mutation close` | `<D>98-mutation-close.json` | required |
| 19 | `docs(98-19): record the coverage close` | `<D>98-coverage-close.json` | required |
| 19 | `chore(98-19): reconcile the earlier-phase ledger with the landed commits` | `<D>98-earlier-checks.mjs` | optional |
| 19 | `docs(98-19): record the review fixes' madge verdicts` | `<D>98-RED-EVIDENCE.md` | optional |
| 19 | `docs(98-19): record the measures re-taken after the review` | `<D>98-REVIEW-MEASURES.md` | optional |
| 19 | `chore(98-19): correct a phase judge after the review` | at least one of `98-check.mjs`, `98-earlier-checks.mjs`, `98-mutation.mjs`, `98-01-PLAN.md` | optional |

  Why plan 12 has two code commits and plan 14 one: the slice's refactor and fix are separately provable (D-11); the keyed
  read deletes five exported names that `Walk.ts`, `Predicate.ts` and eight test files import, so every split compiles against a
  half-moved state, and the landed diff must equal the measured patch (D-04). The verdict record (13) precedes the only optional
  code row (14), so the table states both outcomes up front and a rejection is not a failure of the plan (D5).
- **D-20. Per-commit proof.** `pnpm circular < /dev/null` from a clone of each code commit's own sha (07, both 08 code rows,
  both 12 code rows, 14, any kill or review fix), the verdict in `98-RED-EVIDENCE.md` against the base count (244 at the 97
  close, re-read at plan 01); the base verdict taken once at plan 01. `pnpm check:pr < /dev/null` green at the close (WX-01).
  Mutation runs only through `98-mutation.mjs`, never a full `pnpm mutation`. No bench run but the two of D-06; `pnpm
  bench:self-test` runs inside `check:pr`.

### Area 6: Measures

- **D-21. Mutation, core.** `98-mutation.mjs` spreads `stryker.config.mjs` (never edited) and overrides `mutate`, `ignoreStatic`
  and the report path, in two groups as 96/97 (`normal`, `ignoreStatic: true`; `static`, `false`, because `scopedCall`, the keyed
  table and the descriptions' facts are module-scope). The base covers every file the phase may touch, so a pass needs no second
  base: `PortAccess.ts`, `ScopedLeaf.ts`, `PortDescription.ts`, `Errors.ts`, `DecisionHistory.ts`, `SignatureHistory.ts`,
  `RelationshipResolver.ts`, `Walk.ts`, `Predicate.ts`. The close compares the touched ones; an untouched file's close equals its
  base (a judge). Starting figures from 97's re-taken measures: `PortAccess.ts` 51/51 normal, 74/75 static (the `EQUIVALENT`
  `"Always"` need literal, now `PortAccess.ts:315`), `DecisionHistory.ts` 74/74 and 119/119, `SignatureHistory.ts` 109/110 and
  143/144 (`:409`'s equivalent). The 96 close rule: no file's score falls, a fall only from deleted killed mutants passes, a new
  open mutant never passes, every Ignored mutant of `normal` on a changed line is Killed in `static` or named. If the keyed read
  lands, `PortAccess.ts` is compared **pooled** with `Walk.ts` and `Predicate.ts` in `static` (code moves between them), with a
  `RENAMED` map empty (no file renames). `UNMEASURED` is empty: every touched src file is under core's glob; `@qadi/http` gains a
  test only, no source.
- **D-22. Coverage.** `98-coverage-base.json`/`-close.json`, path-filtered runs (never `--project`): core >= 95, `@qadi/http`
  >= 90, each touched file's covered/total compared with its base by cross-multiplication.
- **D-23. Equivalent survivors are named, not silenced.** Expected candidates, listed in `EQUIVALENT` with reasons only if the
  close shows them: the `isName` guard's `Schema.is` replaced by `typeof name === "string"` (the same predicate, so equivalent
  only if Stryker makes that mutant; it does not, so none is pre-listed); the unscoped ports' absence of the fact is type-level.
  A survivor on the `leafName` of any of the three ports is **not** equivalent: D-12's rows pin each port's name by literal.

### Area 7: The phase tooling

- **D-24. Same four tools as 97, adapted** (D-00b-12). `98-check.mjs` modes: `scan-ids`, `scan-forbidden`, `net-held`,
  `rows`, `shape`, `proof`, `circular`, `commit`, `unchanged`, `trailers`, `stray`, `scratch`, `variant`, `seen-failing`,
  `evidence`, `records`, `close`, and new: `bench` (the pre-registration commit precedes every meta file, each meta's
  `patch_sha256` equals its sidecar and its `head:` the planned commit, the bench file is byte-equal to the workloads commit, the
  analysis's last `# gate:` line is the one the verdict quotes), `landed` (a landing commit's `packages/core/src` diff equals its
  patch byte for byte), `typing` (each base pin of D-13 has its variant pin with equal arguments and expectation), `names` (no
  name argument spells a leaf member at the five sites), with `--self-test` driving every judge on planted inputs.
  `98-earlier-checks.mjs` adds **Phase 97's** claims (the held `LeafRowAgreement.test.ts`, `[signature-row-leaf]`, surface 946,
  INV-QD-439/440) and Phase 90's routing claims (`readScoped` narrowing, ADR-QD-203's gate of record), each with a prediction row:
  the slice changes `readScoped`'s signature; a landed keyed read edits `LeafRowAgreement.test.ts:25`'s import line only.
- **D-25. Scratch variants, each shown failing once, text recorded.** Base pins: (a) `askRelationship` gains an `interpreter`
  parameter admitting `"toPredicate"` (the negative pin fails); (b) the `AnyActedLeaf` overload deleted (its `toBe` pin fails);
  (c) `readAttribute` opens a span on a subject hit (the existing `Evaluate.test.ts:2942` row fails). Name rows: (d) a port's
  `leafName` returns a constant; (e) `requireResourceId` ignores the scope; (f) after the fix, `relation: String(name)` (the
  `hasOwn` rows fail); (g) a judgement reading `leaf.event` raw again (`names`). Bench: (h) a meta whose `patch_sha256` differs
  from its sidecar, (i) a bench file edited after the workloads commit, (j) a meta whose `head:` precedes the pre-registration
  (`bench`). Keyed read: (k) an entry as `Effect.fnUntraced` (house style, `UNTRACED_BUDGET`), (l) a `switch` on the tag (`SWITCH_BUDGET`),
  (m) a landing commit whose diff differs from the patch by one byte (`landed`).

### Claude's Discretion

- The identifiers `ScopedName`, `leafName` and `readLeaf`, and the exact bench titles, within the meanings above.
- The name of `MissingResourceName.test.ts`, so long as it names the behaviour and not an id.
- The exact prose of BEH-QD-826..830 and INV-QD-441..442, within D-00a-2's field rule.
- Whether the end-to-end `evaluate` rows of D-12 live in the new file or in `Evaluate.test.ts` (the new file is the default:
  one place pins the totality).
- The plan boundaries of D-19, keeping its subjects and order.
</decisions>

<canonical_refs>
## Canonical References

### Scope and requirements
- `.planning/ROADMAP.md` "### Phase 98"; `.planning/REQUIREMENTS.md` LREAD-01..05, WX-01..07; `.planning/phases/_WAVE17-CONTEXT.md`
  (D5, D6, the Phase 98 block); `.planning/phases/_SHARED-CONTEXT.md` (RED-test hygiene, verify commands, XC-05).
- `.planning/research/SUMMARY.md` (`:52`, `:436-474`, `:565`, `:600-616`, `:628-631`), `FEATURES.md` (`:430-505`),
  `PITFALLS.md` (X-1 `:15`, X-3 `:41`, 98-A `:215`, 98-B `:222`, 98-C `:228`), `ARCHITECTURE.md` (`:235-275`).
- The bench precedent: `.planning/milestones/v1.11-phases/QD-90-the-remaining-per-port-facts-live-on-the-port-description/`
  (`90-BENCH.md`, `90-SPIKE.md`, `bench/`, `90-CONTEXT.md` D-16/D-16a, commit `c4349bf6` for the base workloads, `77a2209f` and
  `17aeb9ad` for the fixed patches).
- `.planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/` (`97-CONTEXT.md` Areas 6-8, `97-01-PLAN.md` commit
  table `:160`, `97-check.mjs` header, `97-REVIEW-DISPOSITION.md`, `97-REVIEW-MEASURES.md`).

### Spec
- `spec/decisions/203-*.md` (`:150-209`, `:324`), `134-*.md` (`:108-109`, `:120`), `109-*.md`, `189-*.md` (decision 4,
  `:87-113`), `094-*.md`, `060-*` (the class is the schema), `114-*` (`serving`).
- `spec/behaviors/30-port-calls.md` (BEH-QD-227 `:27`, BEH-QD-445 `:314`, BEH-QD-588, 789, 790), `06-services.md` (BEH-QD-410
  `:455`, 716 `:531`, 717 `:641`), `23-http.md`; `spec/invariants.md` (INV-QD-044, 288, 289, 425 `:5095`, 426 `:5107`).
- `apps/website/src/content/docs/docs/reference/upgrading.md` (`:1166` model, `:1467` last section).
- `AGENTS.md` §4, §5 (`:270`), §5a, §6 (`:500`, `:560`), §9, §11-§12, §15-§16.

### Code
- `packages/core/src/{PortAccess,PortDescription,ScopedLeaf,Errors,DecisionHistory,SignatureHistory,RelationshipResolver,
  AttributeResolver,CustomPredicate,Ports,PortDerivation,LeafNeeds,Walk,Predicate,SinkCodec}.ts`; `packages/http/src/QadiHttpError.ts`.
- `packages/core/test/{PortAccess.test,PortAccess.tst,PortFacts.characterisation.test,PortRemote.test,LeafRowAgreement.test,
  DecisionHistory.test,SignatureHistory.test,Evaluate.test,EvaluationSpan.tst}.ts`; `packages/core/bench/Evaluate.bench.ts`.
- `scripts/bench/ab.sh`, `scripts/bench/analyze.mjs`, `scripts/check-house-style.mjs`, `scripts/check-package-install.mjs`,
  `stryker.config.mjs`; `node_modules/effect/src/internal/effect.ts` (`fn` `:1332`, `withSpan` `:6281`).
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `readPort`, `readScoped`, `readUnscoped`, `scopedCall` and `servePortRead` stay; the keyed read is a builder over them.
- `isEvent = Schema.is(Schema.String)` (`DecisionHistory.ts:230`) and the `...(isX(v) ? { m: v } : {})` form at `:318-321` and
  `:444` are the totality pattern D-10 reuses; `ADR-QD-189` D4 is its record.
- `collectingTracer`, `scriptedPort`, `isolatedMetrics`, `HOSTILE_RECORDS` (core tests) and `EvaluationSpan.tst.ts`'s `paramsOf`
  (`:95`) are the test tools the pins and rows use.
- Phase 90's `bench/` layout and `90-BENCH.md` are the record's template; Phase 97's judges are the tooling's.

### Established Patterns
- A per-port fact is stated once on the description and read everywhere else (INV-QD-425); a new fact is a compile error where
  it is missing.
- A port module imports only leaves; `ScopedLeaf.ts` imports no port module (its header, `:18-20`).
- A codec error member is set only when its schema admits the value (ADR-QD-189 D4), and the class is the wire schema
  (ADR-QD-060), so `SinkCodec` and `@qadi/http` follow with no second schema.
- A bench claim is a pre-registered patch, one run, the analyzer's verdict (ADR-QD-203, Phase 90).

### Integration Points
- The slice touches `readScoped` and both judgements, which Phase 97 just settled; its rows sit beside 97's
  `LeafRowAgreement.test.ts`, which stays held.
- Phase 99 edits devtools and react only; nothing it touches reads the reads or `MissingResourceId.relation`.
</code_context>

<specifics>
## Specific Ideas

- **Facts that contradict or sharpen the roadmap:** (1) a live defect (item 1); (2) the phase is Breaking if the orchestrator
  accepts D-10 (item 2); (3) six tags, not seven (item 3); (4) four workloads and two runs (item 4); (5) the typing gate needed
  base pins (item 5); (6) `DecisionHistory.ts:393` reads differently at HEAD (item 6); (7) the five spellings are at
  `PortAccess.ts:502`, `:556`, `:599`, `DecisionHistory.ts:448`, `SignatureHistory.ts:478`, and a sixth leaf-name read for an error
  at `DecisionHistory.ts:444`; (8) "`Effect.fn` fixes its span name at definition" is not an obstacle: `Effect.fn(d.span)` at
  load is legal, and the one observable difference is the definition frame (D-03).
- The research expected a rejection of the full unification; this context makes no prediction. The pre-registration records
  none either, so the verdict reads only the gates.
- Shipped docs state the present fact ("the name a leaf of this port asks about"), never history (lesson 7).
- Decision count: 28 (D-00, D-00a, D-00b and D-01 to D-25) in 9 groups (one carried-rules block plus Areas 1-7 and 3a). The
  six "Orchestrator review needed" items are findings, not decisions.
</specifics>

<deferred>
## Deferred Ideas

- A leaf whose own member read **throws** (a getter on `leaf.event`) is outside BEH-QD-410's list (the leaf is a decoded policy
  or a typed one); not taken here.
- `Effect.withSpan` for the leaf reads: rejected (D-01); reopen only if a future read cannot be an `Effect.fn` at load.
- Recording the spike in `spec/process/house-rules-evidence.md` (FEATURES' differentiator): ADR-QD-211 holds it; a house-rules
  entry only if AGENTS.md §5's budget ever moves.
- A switch-free `evaluateNode` stays under `SWITCH_BUDGET`.
</deferred>
