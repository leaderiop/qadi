# Phase 111: A leaf's judgement, stated once for both interpreters - Context

**Gathered:** 2026-12-02. This was a smart discuss in autonomous mode. Every decision below was made autonomously on 2026-12-02, under the owner's standing instruction of 2026-11-22: "do not ask me, you are in the autonomous mode. always pick the most complete and clean solutions not the simplest. we don't care about the complexity. Qadi should be very clean". It also follows D8 in `.planning/phases/_WAVE18-CONTEXT.md`. Compatibility was never the tiebreaker.

There are two exceptions. Two of the choices would change how existing characterisation or RED-era tests read or what they hold, and changing a pinned expectation is the owner's call. They are **not** decided here. They are listed under "Owner approvals needed (orchestrator asks once)" at the end of the decisions, each with a fallback the planner plans when no approval is recorded.
**Status:** Ready for planning (two items await the owner; each has a planned fallback)

<domain>
## Phase Boundary

**No live defect.** This is a deepening (review rank 3). Nothing a caller observes changes: no export, no type a consumer can name, no decision, no deny sentence, no trace mark, no predicate, no span, no metric and no error. It is correct today only because some outcomes happen to be binary.

**The problem.** Each interpreter's leaf arm restates the same sequence by hand: `absenceOf` → `errorOf` → `readLeaf` → `LEAF_VERDICTS[tag]` → `isHeld`, and then in `evaluate` it **chooses** between `deny` and `denyFor`. That choice decides whether the undetermined mark (ADR-QD-214/215) survives. Four arms (`HasPermission`, `HasRole`, `HasAction`, `HasCustom`) call `deny` and are right only because their rows can answer `Held | NotHeld` alone. `toPredicate`'s three `Constant` plans fold `isHeld(...)` to a boolean and drop the bit the same way, again right only because the outcome is binary. Nothing stops the next arm from calling `deny` over an outcome that can be `Unknown`, and nothing stops a translator arm from folding an open outcome to an established `False`.

**What this phase does.**
- One judgement step: each leaf's row answers a closed judgement, `Held | Refused | Undetermined`, carrying the outcome, with the undetermined bit carried by the judgement's tag and decided at the type level.
- The `evaluate` leaf arms only translate a judgement into a trace (sentence plus mark), and the `toPredicate` leaf arms only translate it into a fold. No arm chooses between `deny` and `denyFor`, and an arm that drops the mark does not compile.
- The leaf matrix (every tag, every answer, its judgement) is tested once, against the judgement step. A golden written on the base pins both interpreters end to end, green before and after.

**Constraints that are findings (roadmap; not re-decided):** ADR-QD-163 decision 2 (the absence check stays separate; the judgement step does not read it), decision 5 (`evaluateNode` stays the budgeted switch, `SWITCH_BUDGET` unchanged), ADR-QD-167 (no sibling module, so no new file), ADR-QD-073 (the three untraced composite functions and their driver untouched, `UNTRACED_BUDGET` unchanged), AGENTS.md §5 (the traced port reads in `PortAccess.ts` stay `Effect.fn`).

The code was read at HEAD `d6bc6c0d`, after Phase 110's completion on `arch-wave-18`, off `main` at `184fcf26`. The phase base is the parent of the first Phase 111 commit. Line numbers are against `d6bc6c0d`; re-verify at the base.

**`packages/core/src/LeafNeeds.ts` (398 lines):**
- `LEAF_NEEDS` (173-184), `absenceOf` (217-241), `errorOf` (243-253): ADR-QD-163's needs and absence rule. Untouched by this phase.
- `holdsRole`, `holdsPermission`, `holdsAction` (256-269): the port-free judgements. Untouched.
- `BinaryOutcome` (272), `RelationshipOutcome` (278), `LeafOutcome` (281-286), `isHeld` (296). `isHeld` and `LeafOutcome` are the module's only public names (`index.ts` 273-274; `spec/overview.md` row at 294; `test/surface.test.ts` 267 lists `isHeld`).
- `LeafVerdictRows` (308-333), `LeafVerdictOf` (339), `LeafVerdicts` (344), `LEAF_VERDICTS` (359-370): one row per leaf tag, each returning a string-literal outcome (ADR-QD-167). `HasActed`/`HasNotActed` are `ACTED_ROWS` (`DecisionHistory.ts`) and `HasSignature` is `signatureOutcomeOf` (`SignatureMatch.ts`), assigned directly (ADR-QD-210).
- `LEAF_UNDETERMINED: Record<LeafOutcome, boolean>` (390-398): the per-outcome undetermined table, spreading `Compare.ts`'s `VERDICT_UNDETERMINED` (`Record<Verdict, boolean>`, ≈70-76). A `boolean` value: it cannot narrow a type, which is why every caller must remember to consult it.

**Who reads the tables in `src`:** only `Walk.ts` and `Predicate.ts` read `LEAF_VERDICTS`, `LEAF_UNDETERMINED` and `isHeld`. `Matcher.ts`'s composite arms read `VERDICT_UNDETERMINED` (as `undeterminedLocal`, ≈641). `packages/devtools/src/model/Remedies.ts` reads the public `isHeld` (184, 614, 644) over `judgeMatcher` and the public fixture judgements `actedOutcomeFromEvents`/`signatureOutcomeFromSignatures`, never the tables.

**`packages/core/src/Walk.ts` (949 lines):**
- `allow` (65), `deny` (81), `denyMarked` (98), `denyOver` (106), `denyFor` (115-116, `LEAF_UNDETERMINED[outcome] ? denyMarked : deny`).
- Sentences: `DENIAL_TEXT` (153, attribute verdicts), `attributeReason` (160), `ACTED_DENIAL` (182), `RELATIONSHIP_DENIAL` (227), `SIGNATURE_DENIAL` (247), and four inline sentences in the switch (permission, role, action) and in `evaluateHasCustom`.
- Port arms, plain functions, not `Effect.fn` (the span belongs to the read): `evaluateActed` (201-213, `denyFor`), `evaluateHasRelationship` (258-270, `denyFor`), `evaluateHasCustom` (276-284, **`deny`**), `evaluateHasSignature` (294-304, `denyFor`).
- `evaluateNode` (332-), the budgeted switch. Leaf cases 345-414: `HasPermission` and `HasRole` (`deny`), `HasAttribute` (absence, then `readLeaf`, then `denyFor`), `HasResourceAttribute` (absence, `ownValue`, `denyFor`), `HasAction` (absence, `deny`), and the four delegations.

**`packages/core/src/Predicate.ts` (848 lines):**
- `Judged { holds, cannot }` (137-140), `established` (142), `UNDETERMINED` (145), `answered(outcome)` (151-152, `LEAF_UNDETERMINED[outcome] ? UNDETERMINED : established(constant(isHeld(outcome)))`).
- `Plan`'s `Constant { value: boolean }` (382). `compileTree`'s cases (440-): `HasRole` (471), `HasPermission` (473), `HasAction` (475-480) plan `Constant` from `isHeld(...)`, dropping the bit; `HasAttribute` plans `AskAttribute`; `HasResourceAttribute` plans `Column` through `columnJudged` (326-345), a symbolic per-row formula, not a leaf answer; acted leaves plan `AskActed` (scope `Any`) or refuse; relationship, custom and signature refuse.
- `run` (707-): `Constant` (714), `AskAttribute` (716-719) and `AskActed` (720-723) call `answered(LEAF_VERDICTS...)`; `NeedAction` (724) fails with `errorOf`.

**`packages/core/src/PortAccess.ts` (707 lines):** `LEAF_READS` (630-660) and `readLeaf` (668-682), each port's read its own `Effect.fn` named for the port's span. Nothing here judges an answer.

**The tests that pin the leaf matrix today:**
- `packages/core/test/LeafVerdict.test.ts` (500 lines): ADR-QD-167's base characterisation (VERD-03). "every leaf's answer through evaluate" (9 tests: decision, `trace.policyTag`, exact reason; **no mark column**) and "every leaf that folds, through toPredicate" (6 tests). Reads only `evaluate`, `toPredicate`, `evaluatePredicate`.
- `packages/core/test/LeafNeeds.test.ts` (446 lines): the `LEAF_VERDICTS` describe (297-401: rows per tag, acted polarities, relationship/custom/signature, role/permission/action, the attribute rows, `isHeld`) and the `LEAF_UNDETERMINED (ADR-QD-214)` describe (403-429). Also "evaluate and toPredicate agree where both apply (D-11)" (255-295), which pins absence agreement.
- `packages/core/test/LeafNeeds.tst.ts`: "the two acted rows have one type, and an acted row cannot answer NotHeld" (112-118, `LeafVerdictOf<"HasActed">` is `(answer: ActedResult) => ActedOutcome`), "an attribute row returns a verdict, not a boolean" (120-124), and `typeof LEAF_VERDICTS` is `LeafVerdicts` (132-135).
- `packages/core/test/UndeterminedDeny.test.ts` (1480 lines): ADR-QD-214/215. "the mark is set at the leaf and travels on the trace" (423-) holds per-leaf mark cells through `evaluate`; its three-valued reference model (`answerOf`, 644-645, and `readingOf`, 681-716) reads `LEAF_VERDICTS`, `LEAF_UNDETERMINED` and `isHeld` from `src`.
- `packages/core/test/LeafMatrix.test.ts`: the absence characterisation (ADR-QD-163). Out of this phase's scope; untouched.
- `packages/core/test/LeafRowAgreement.test.ts`: names `LEAF_VERDICTS` only in its header comment; reads outcomes through the port read, the fixture judgement and the span.

**ADRs read:** 073, 077, 091, 134, 163 (decisions 2 and 5; Consequences "a future change that moves `evaluateNode`'s leaf arms again starts from these numbers and re-measures"), 167 (one row per tag; alternatives rejected: sibling module, widened answer type, the walk keeping its own held test, an allocating `Opposite` outcome; rows allocate nothing; the `ignoreStatic` "prove, then credit" mutation refinement), 210, 214, 215.

**Spec entries naming the per-arm steps:** BEH-QD-606 (`05-evaluator.md`), BEH-QD-607 (`12-history.md`), BEH-QD-608 (`16-predicates.md`, "folds ... `isHeld`"), BEH-QD-609 (`06-services.md`), BEH-QD-610 (`04-matchers.md`), each "Pinned by `LeafVerdict.test.ts`"; INV-QD-353 (Source: "`Walk.ts` and `Predicate.ts` each call both"; Enforcement: the `LEAF_VERDICTS` describe), INV-QD-354 (Enforcement: "the twelve in `LeafVerdict.test.ts`"), INV-QD-446 (Source: "`LEAF_UNDETERMINED`, beside `LEAF_VERDICTS`, read by every interpreter"; "the leaf arms that set `Trace.undetermined`"); `spec/traceability.md` 382-383 and 737 (the `LeafVerdict.test.ts` row). BEH-QD-825 (`06-services.md`) names `isHeld` and pins it by the title "isHeld is true for Held only, and agrees with holds over the five verdicts", which this phase keeps unchanged.

</domain>

<decisions>
## Implementation Decisions

### Binding milestone decisions (carried from Waves 15-18 and `_WAVE18-CONTEXT.md`; not re-decided)

- **D-01:** Work only on branch `arch-wave-18`, on the main tree, one phase at a time. No merge, push, tag, release, publish, `changeset version` or version-packages PR (WX-07).
  - Never `git add -A` or `git add .`. Stage paths by name.
  - Never stage these, which are the owner's uncommitted work or tool state: `.planning/config.json`, `.planning/state.json`, `.agents/`, `.codex/`, `assets/`, any `*.iter*.md`, and the untracked `.planning/milestones/**` review iterations.
  - Run every command from the repo root with `< /dev/null`.
  - Run vitest from the root with `--project core` (and `--project devtools` for the one `Remedies` check in D-11).
  - In verify commands use `bash -c '…'` or `/usr/bin/grep`, because zsh's `grep` is aliased.
- **D-02:** Use only the reserved records: ARCH-149, ADR-QD-224, CCR-QD-504, BEH-QD-858..862 and INV-QD-455..456. Checked free at `d6bc6c0d`: the highest ids in `spec/` are ADR-QD-223, CCR-QD-503, BEH-QD-857 and INV-QD-454, and none of the reserved ids appears anywhere in `spec`, `packages`, `scripts`, `features`, `AGENTS.md` or `.changeset`; the shared reservation file holds CCR 507, ADR 227, BEH 877, INV 462.
  - Never run `node scripts/next-id.mjs`.
  - Name every unused reservation in the CCR-QD-504 row ("Unused: …").
  - Pass `--date 2026-12-02`, or the real edit date, to `scripts/spec-revise.mjs`.
- **D-03 (WX-06):** Every behaviour or type change is preceded by a test written on the phase base: RED there for a change, green for preserved behaviour.
  - This phase preserves behaviour, so its base test (the golden, D-17) is green on the base and stays green.
  - Every new check is shown failing once. The scratch variant and the failing text are recorded in `111-RED-EVIDENCE.md`.
  - `pnpm circular` is run and its verdict recorded (no file moves, D-24).
  - `pnpm check:pr < /dev/null` is green at the phase end (WX-01).
- **D-04:** Every commit ends with exactly one trailer, `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. `gsd-tools query commit` writes no trailer, so amend and check it with `%(trailers)`.
  - No D-number, plan-local id, requirement id or phase number may enter shipped source, a test title or a BDD scenario (WX-07). A test title names a property.
- **D-05 (constraints that are findings):**
  - No new file in `packages/core/src` (ADR-QD-167).
  - `evaluateNode` stays the budgeted `switch`, its case order unchanged; `judgeMatcher` and `resolveRef` untouched. `SWITCH_BUDGET` stays `Walk.ts: 1`, `Matcher.ts: 2`.
  - `evaluateAllOf`, `evaluateAnyOf`, `evaluateRules` untouched; `UNTRACED_BUDGET` stays `Walk.ts: 3`; ADR-QD-073 is not amended.
  - `PortAccess.ts`'s reads stay as they are (D-06). The absence check keeps its place before the read, and the judgement step does not read it (ADR-QD-163 decision 2).
  - Nothing from WX-04's list is added: no `as`, `!`, `any`, `switch`, `Effect.fnUntraced`, `async`/`await`, ambient clock or console, `Record<string, unknown>`, `// Stryker disable`, or module-scope `let`.

### Area 1: The judgement step, its shape and its home (LJUDG-02)

- **D-06: the step lives in `LeafNeeds.ts`; `PortAccess.ts` is not edited.**
  - The judgement is pure: it maps what a leaf's row reads to a closed answer. `LeafNeeds.ts` already holds the rows (ADR-QD-167) and the undetermined table (ADR-QD-214), so the step is those two stated as one.
  - Rejected: homing it in `PortAccess.ts` as a combined `readJudged` Effect. Four of the ten leaf tags read no port, and `toPredicate` judges `HasRole`, `HasPermission` and `HasAction` while it plans, outside any Effect. A combined step would need a second, synchronous entry for those, so the judgement would be stated twice. It would also put the meaning of an answer in the module whose header says each interpreter keeps "what to do with the answer" (ADR-QD-077).
  - Rejected: a sibling module (`LeafJudgement.ts`). ADR-QD-167 rejected it, and the roadmap forbids a new file.
  - `readLeaf` stays the one read and keeps its span. The arms keep two steps, the read (an Effect with a span) and the judgement (pure), and nothing else.
- **D-07: the judgement is a closed, three-member union that carries the outcome, and the bit is decided at the type level.**
  - Shape, with names at Claude's discretion: `LeafJudgement<O extends LeafOutcome>`, distributive over `O`. `{ _tag: "Held"; outcome: "Held" }` when `O` is `"Held"`; `{ _tag: "Undetermined"; outcome: O }` when `O` is in `UndeterminedOutcome`; `{ _tag: "Refused"; outcome: O }` otherwise.
  - `UndeterminedOutcome` is one type, `OpenVerdict | "Unknown"`, where `OpenVerdict = "ReferenceAbsent" | "Incomparable"` is declared in `Compare.ts`, because `Compare.ts` cannot import `LeafNeeds.ts` (ADR-QD-215).
  - So `LeafJudgement<RelationshipOutcome>` is `Held | Refused<"Unrelated"> | Undetermined<"Unknown">`, and `LeafJudgement<BinaryOutcome>` has **no** `Undetermined` member. A binary leaf cannot be marked, and an open one cannot be unmarked, by construction.
  - The error is not a judgement. A port's failure and `MissingResourceId` stay in the read's error channel, and an absence stays `absenceOf`/`errorOf`'s. Both interpreters propagate them unchanged (INV-QD-006: a failure is not a denial).
  - Rejected: a fourth `Failed` member. It would turn a failure into a value that a translator could fold as a denial, the defect INV-QD-006 exists against.
  - Rejected: a `{ outcome, undetermined: boolean }` pair. A boolean field narrows nothing, which is today's defect moved into a record.
  - Rejected: the bare outcome literal with a type-level partition and no tag. Each translator would then dispatch on 11 outcomes instead of 3 kinds, and the kind would still be re-derived per arm.
- **D-08: each row of `LEAF_VERDICTS` answers the judgement (owner approval OA-2; the fallback below is planned when no approval is recorded).**
  - Preferred, the complete design: `LeafVerdictRows`' return types become `LeafJudgement<…>` of today's outcome per tag. `LEAF_VERDICTS.HasRelationship(related)` answers, for example, `Undetermined<"Unknown">`. The table stays the one row per leaf tag (INV-QD-353), with the same keys, the same arguments and the same TS2741/TS2353/TS2322 discipline, so one call per arm is the whole judgement step.
  - `ACTED_ROWS` (`DecisionHistory.ts`) and `signatureOutcomeOf` (`SignatureMatch.ts`) keep answering outcomes, because the public fixture judgements `actedOutcomeFromEvents` and `signatureOutcomeFromSignatures` answer an outcome that `Remedies.ts` reads through `isHeld` (ADR-QD-189, ADR-QD-210). `LEAF_VERDICTS` wraps them in the judgement instead of assigning them. `SignatureMatch.ts`'s import list and the `signature-row-leaf` rule are untouched.
  - This changes what the `LEAF_VERDICTS` describe and two `LeafNeeds.tst.ts` row-type pins expect (OA-2).
  - **Fallback, planned when OA-2 has no recorded approval:** `LEAF_VERDICTS` is unchanged. A second table, `LEAF_JUDGES`, one row per tag, wraps each row (`(...args) => judgementOf(LEAF_VERDICTS.K(...args))`, ten hand-written lines), and the arms read only `LEAF_JUDGES`. `LEAF_UNDETERMINED` is kept with literal-typed rows (D-09), so its describe stays unchanged. The ADR records the fold into one table as deferred to the owner's answer, not rejected.
- **D-09: the per-outcome judgements are module-load constants, so a judgement allocates nothing.**
  - `LEAF_UNDETERMINED` is replaced by `LEAF_JUDGEMENTS`, one prebuilt judgement per `LeafOutcome`, typed `{ readonly [O in LeafOutcome]: LeafJudgement<O> }`. A row whose tag disagrees with the type-level classification is TS2322, and an outcome added to `LeafOutcome` is TS2741 until it says which kind it is.
  - A row computes its outcome as today and indexes this table, so the evaluation path gains no object per leaf (ADR-QD-167: "Rows allocate nothing"). `judgementOf<O>(o: O): LeafJudgement<O>` is the one accessor. It must typecheck with no `as`, through the indexed access of the mapped type.
  - `Compare.ts`'s `VERDICT_UNDETERMINED` keeps its name and its one reader, `Matcher.ts`'s composite arms. Its annotation becomes `{ readonly [V in Verdict]: V extends OpenVerdict ? true : false }`, so the value-level table and the type-level `OpenVerdict` cannot disagree. Its values are unchanged.
  - Rejected: keeping `LEAF_UNDETERMINED` beside `LEAF_JUDGEMENTS`. No `src` reader would be left, so it would be a second statement read only by tests.
- **D-10: the absence check stays separate and first.** `absenceOf` → `errorOf` keeps its place in each arm that has one (`HasAttribute`, `HasResourceAttribute`, `HasAction` in both interpreters), before any read or judgement, as ADR-QD-163 decision 2 states. The judgement step takes no `supplied`.
- **D-11: no public surface moves, so the change is not Breaking.**
  - `isHeld` keeps its signature `(outcome: LeafOutcome) => outcome is "Held"`. `LeafOutcome` keeps its exact member set and its declaration (`Verdict | BinaryOutcome | RelationshipOutcome | ActedOutcome | SignatureOutcome`).
  - `LeafJudgement`, `UndeterminedOutcome`, `OpenVerdict`, `LEAF_JUDGEMENTS` and `judgementOf` stay package-private: out of the barrel and the `exports` map (ADR-QD-099), so `spec/overview.md` (gate 13), `test/surface.test.ts` and gate 14's probes are unchanged. `LeafNeeds.test.ts`'s "the barrel" test is extended to name the new names as absent from it.
  - Verify at close that `git diff <base> -- packages/core/src/index.ts spec/overview.md packages/core/test/surface.test.ts` is empty, and that `pnpm --filter @qadi/devtools` tests still pass with `Remedies.ts` unchanged.
  - Rejected: publishing the judgement and retiring `isHeld`, a Breaking minor. `Remedies.ts` asks only "would this fixture row meet the leaf"; the undetermined bit has no meaning for a remedy, and the one public test it needs is the one it has.

### Area 2: `evaluate` translates a judgement into a trace (LJUDG-03)

- **D-12: one leaf-trace translator, a table indexed by the judgement's own tag.**
  - `Walk.ts` gains one table `LEAF_TRACE: { readonly Held: …; readonly Refused: …; readonly Undetermined: … }` and one function `leafTrace(policyTag, fields, judgement, sentence)` that reads `LEAF_TRACE[judgement._tag]`.
  - This is AGENTS.md §5a's third dispatch form (a table indexed by a tag its own code wrote; no `Object.hasOwn`, no fail-closed row). It is not `Match.value` (rebuilt per call on a per-leaf path) and not a hoisted `Match.type` (the arms close over per-call `fields` and `sentence`). It is not a `switch`.
  - Each entry's return type is fixed. `Held` gives an allowing `Trace`. `Refused` gives `EstablishedDenial` (`Trace & { readonly allowed: false; readonly undetermined?: undefined }`). `Undetermined` gives `MarkedDenial` (`Trace & { readonly allowed: false; readonly undetermined: true }`). An `Undetermined` entry that builds an unmarked trace is TS2322.
  - `sentence` is typed `(outcome: Exclude<O, "Held">) => string`, total over the arm's denying outcomes.
  - `denyFor` is deleted. `deny`, `denyMarked` and `denyOver` take `policyTag: Exclude<Policy["_tag"], LeafPolicy["_tag"]>`, so a leaf arm calling `deny("HasRelationship", …)` is TS2345. The only way to build a leaf's trace is from its judgement.
  - The `HasPermission`, `HasRole`, `HasAction` and `HasCustom` arms go through the same translator. Their judgements have no `Undetermined` member (D-07), so their traces are unchanged.
- **D-13: the arms keep their places and their sentences, byte for byte.**
  - `evaluateNode`'s cases, their order and the four extracted port arms (`evaluateActed`, `evaluateHasRelationship`, `evaluateHasCustom`, `evaluateHasSignature`) stay. They stay plain functions, not `Effect.fn`, because the span belongs to the read.
  - `ACTED_DENIAL`, `RELATIONSHIP_DENIAL`, `SIGNATURE_DENIAL`, `DENIAL_TEXT` and `attributeReason` keep every sentence. The four inline sentences become one-entry `NotHeld` sentence records beside the others, or stay inline as the arm's `sentence` argument (Claude's discretion). The golden (D-17) pins every sentence.
  - The `HasResourceAttribute` arm's `resource ?? NO_RESOURCE` and `ownValue` read is unchanged (ADR-QD-166).

### Area 3: `toPredicate` translates a judgement into a fold (LJUDG-03)

- **D-14: one fold translator, a table indexed by the judgement's tag, and the constant plans carry a judgement.**
  - `answered(outcome)` becomes `LEAF_JUDGED: { Held: …; Refused: …; Undetermined: … }`, read by `judged(judgement)`. `Held` gives `established(TRUE)`, `Refused` gives `established(FALSE)`, `Undetermined` gives `UNDETERMINED`.
  - The `Undetermined` entry's return type is `{ readonly holds: False; readonly cannot: True }` (the `Predicate` variants), so folding an open answer to an established `False` is TS2322.
  - `Plan`'s `Constant { value: boolean }` becomes a plan that carries the judgement (for example `Judged { judgement }`, or `Constant { judged: Judged }` built through `judged(...)`; Claude's discretion). The `HasRole`, `HasPermission` and `HasAction` planning arms judge through their rows and stop folding `isHeld(...)` to a boolean.
  - `run`'s `AskAttribute` and `AskActed` map the read's answer through the row and `judged`. `NeedAction` is unchanged (D-10).
  - The produced `Predicate` is unchanged for every input. A binary judgement gives the same `True`/`False` constant as today's `constant(isHeld(…))`, and the golden's not-fold column (D-17) shows the `cannot` half unchanged.
- **D-15: the column arm is out of scope.** `HasResourceAttribute` under `toPredicate` is not a leaf answer. It is a symbolic per-row formula (`columnPredicate`, `columnJudged`) whose `cannot` mirrors `Compare.ts` cell by cell (ADR-QD-091, ADR-QD-214), and it is held to `evaluate` by the existing agreement properties. No judgement exists at translation time to translate. `columnJudged` and `columnPredicate` are untouched.

### Area 4: A dropped mark fails to compile, shown once and kept (LJUDG-03)

- **D-16: three scratch variants are shown failing, and the compile-time facts are committed as positive type pins.**
  - Scratch (a): `evaluateHasRelationship` writes `isHeld(j) ? … : deny("HasRelationship", …)`. Expect TS2345 on `"HasRelationship"`.
  - Scratch (b): `LEAF_TRACE.Undetermined` returns `deny(...)`-shaped (unmarked). Expect TS2322.
  - Scratch (c): `LEAF_JUDGED.Undetermined` returns `established(FALSE)`. Expect TS2322.
  - Each is run with `pnpm typecheck < /dev/null` against a scratch edit that is reverted, never committed. The command, the diagnostic text and the revert are recorded in `111-RED-EVIDENCE.md`.
  - Committed pins in `packages/core/test/LeafNeeds.tst.ts`, positive only: `LeafJudgement<"Unknown">` is the `Undetermined` member; `LeafJudgement<"NotHeld">` is `Refused`; `LeafJudgement<BinaryOutcome>` has no `Undetermined` member (`Extract<…, { _tag: "Undetermined" }>` is `never`); `typeof LEAF_JUDGEMENTS` is the mapped type.
  - No negative `toBeCallableWith`/`toBeConstructableWith` pin is added, so `NOT_CALLABLE_PIN_BUDGET` and its AGENTS.md table are unchanged. If the planner finds a negative pin is the only way to state one fact, it adds the budget row and the AGENTS.md table row in one commit, with a positive twin (AGENTS.md §6).
  - Rejected: a house-style rule counting `deny(` calls in leaf arms. The type does it for free, and a text rule could not tell a leaf arm from a composite one.

### Area 5: Tests: the golden and the matrix tested once (LJUDG-01, LJUDG-04)

- **D-17: the base-first golden, green before and after, `packages/core/test/LeafJudgement.characterisation.test.ts`.** It is written on the phase base and reads only `evaluate`, `toPredicate`, `evaluatePredicate` and `P.not`, nothing from `LeafNeeds.ts`, `Walk.ts`, `Predicate.ts`, `PortAccess.ts` or `Compare.ts`, so it cannot agree with the code that moves. The base has no defect, so nothing in it is RED.
  - Rows: every leaf tag (both acted polarities, both acted scopes) × every outcome its row gives, plus the error outcomes: the port's typed failure for each port-reading leaf, scripted with `scriptedPort(…, () => PortReply.fail(…))` (no hand-built layer, `PORT_DOUBLE_BUDGET` unchanged); `MissingResourceId` for the resource-scoped leaves; and `MissingAction`/`MissingResource` for the three leaves with an absence.
  - `HasAttribute`/`HasResourceAttribute` cover `Held`, `NotHeld`, a `Neq` `NotHeld`, `ValueAbsent`, `ReferenceAbsent` and `Incomparable`, and one composite carrying an inner open answer out (ADR-QD-215).
  - `evaluate`'s columns per row: the decision, `trace.policyTag`, the exact reason, and the mark, read as the presence and value of the `undetermined` key ("an established node never carries the key at all"), or the failure's `_tag` and fields.
  - `toPredicate`'s columns per row where the leaf is translated: the refusal (its tag and reason) where it refuses; otherwise the `Predicate` of `toPredicate(leaf)` **and** of `toPredicate(P.not(leaf))`. The second column is what makes the `cannot` half observable: an undetermined leaf gives `False` under both, an established denial `False` then `True`. For `HasResourceAttribute`, also `evaluatePredicate` over the rows the cells name. And the failure's `_tag` where it fails.
  - Every cell carries a literal expectation, never a computed one. Fixtures reuse `LeafVerdict.test.ts`'s, so the cells D-20 retires can be matched one for one: subject `u1`, event `approve`, relation `owner`, resource id `doc-1`, custom name `c`, signature meaning `approved` and signer role `director`, role `editor`, permission `doc:read`, leaf action `write`.
  - Record it green on the base in `111-RED-EVIDENCE.md`. From then on it is a characterisation: its expected table is never edited, and only its adapter may change.
- **D-18: the leaf matrix is tested once, against the judgement step, in `LeafNeeds.test.ts`.**
  - One describe holds every leaf tag × every answer its row takes → its judgement (tag and outcome), as literal rows. Under D-08's preferred design, this is the `LEAF_VERDICTS` describe's cells re-expressed with the judgement's tag added (OA-2).
  - One describe holds `LEAF_JUDGEMENTS`: one judgement per outcome, exactly `Incomparable`, `ReferenceAbsent` and `Unknown` are `Undetermined`, and `ValueAbsent` and `NoneOnFile` are `Refused` (the owner rule of ADR-QD-214). Under the preferred design this is the `LEAF_UNDETERMINED (ADR-QD-214)` describe re-pointed (OA-2).
  - "has one row per leaf tag (a missing row is TS2741, an extra one TS2353)" and "isHeld is true for Held only, and agrees with holds over the five verdicts" stay byte for byte. BEH-QD-825 cites the second by title.
- **D-19: the interpreters are tested for their translation, once per judgement kind, not per leaf.**
  - `Walk.ts`'s translator: `Held` allows with the leaf's fields; `Refused` denies with the sentence and no `undetermined` key; `Undetermined` denies with the sentence and `undetermined: true`.
  - `Predicate.ts`'s translator: the three `Judged` pairs.
  - Both are driven through `evaluate` and `toPredicate` over one leaf per kind, since `Walk.ts` and `Predicate.ts` are package-private and export nothing for a unit test. They go in a describe of `LeafNeeds.test.ts` or a new small test file (Claude's discretion). Each case is a row with its own literal expectation.
- **D-20: what leaves the per-interpreter matrix (owner approval OA-1; the fallback below is planned when no approval is recorded).**
  - `LeafVerdict.test.ts` is the per-interpreter leaf matrix LJUDG-04 retires. Every one of its 15 tests' cells is a cell of D-17's golden with the same literal expectation.
  - The planner records the one-for-one mapping (old title and cell → golden row) in `111-RED-EVIDENCE.md` before deleting the file.
  - **Fallback, planned when OA-1 has no recorded approval:** `LeafVerdict.test.ts` stays unchanged. It reads only the public API, so it stays green. The ADR and CCR record LJUDG-04's retirement as "the matrix is tested once against the judgement step; the ADR-QD-167 characterisation is kept pending the owner".
- **D-21: what stays.**
  - `UndeterminedDeny.test.ts` keeps every test and expectation. It is ADR-QD-214/215's behaviour suite (combining, codec, explain, propagation), not the leaf matrix.
  - Its reference model's adapter `answerOf` is re-pointed at the judgement (`judgement._tag` → `T`/`F`/`U`) because `LEAF_UNDETERMINED` is gone. The model's semantics and every computed expectation are unchanged. This is an adapter edit and needs no approval.
  - `LeafMatrix.test.ts`, `LeafRowAgreement.test.ts` (one header comment line may be reworded), `FixtureJudgementLeaf.test.ts` and "evaluate and toPredicate agree where both apply (D-11)" stay byte for byte. That title's "(D-11)" predates this phase; see Deferred.

### Area 6: Measurement (WX-05, ADR-QD-163's re-measure clause)

- **D-22: mutation and coverage.**
  - Take `111-mutation-base.json` at the phase base with `stryker.config.mjs` (core), using the same `--mutate` list at base and close: `Walk.ts`, `Predicate.ts`, `LeafNeeds.ts`, `PortAccess.ts` and `Compare.ts`.
  - No touched file's score may fall. A drop is closed with a test and never re-baselined.
  - Expect ADR-QD-167's `ignoreStatic` effect. `LEAF_JUDGEMENTS` and the two translator tables are module-load sites, so mutants on them are Ignored, while `denyFor`'s and `answered`'s scored ternaries disappear. If `Walk.ts` or `Predicate.ts` falls only by that reclassification, apply ADR-QD-167's accepted "prove, then credit" rule: an evidence-only run with `ignoreStatic: false` over the identical list (the config not edited) must kill every after-run Ignored mutant, matched by mutator, line, column and replacement, with the survivor set unchanged. Otherwise nothing is credited.
  - Take coverage at base and close. Core must stay at least 95%.
- **D-23: a benchmark gate, because the leaf arms move.**
  - ADR-QD-163's Consequences require re-measuring before a change to `evaluateNode`'s leaf arms. Copy `.planning/milestones/v1.6-phases/QD-59-admission-produces-the-one-walk-environment/bench/ab.sh` into the phase dir.
  - Run `packages/core/bench/Evaluate.bench.ts` base, candidate, base, three runs each, with the patch applied and reversed around each candidate run.
  - Decide on the median of per-run minima. A workload is slower only when its delta exceeds `max(10%, the base's own spread)`.
  - The gate passes when no workload is slower, and `analysis.tsv`'s last line says so.
  - The judgement constants and the tag-indexed tables are chosen so that the per-leaf work is one extra indexed read. A failing gate is reported, not argued.
- **D-24: `pnpm circular`.** No file is added or moved. `Walk.ts` and `Predicate.ts` already import `LeafNeeds.ts`, which already imports `Compare.ts`. Record the verdict.

### Area 7: Records

- **D-25: a new ADR-QD-224, "A leaf's judgement is stated once for both interpreters".**
  - Chosen over amendments alone: this phase makes several decisions with rejected alternatives (the home, the union and its tag-carried bit, the error kept out, the translator tables, the restricted `deny`, the bench gate, and the two owner answers). ADR-QD-224 is therefore used.
  - It cites ADR-QD-163 decisions 2 and 5, ADR-QD-167 and ADR-QD-073 as standing. It quotes the owner's answers to OA-1 and OA-2 with their dates, or records the fallbacks taken. It holds the mutation and bench tables.
- **D-26: dated amendment notes.**
  - ADR-QD-167: the rows answer a judgement; the walk chooses its sentence from the judgement's outcome and its mark from its tag; `toPredicate` folds by tag; `isHeld` stays the public test.
  - ADR-QD-214: `LEAF_UNDETERMINED` became `LEAF_JUDGEMENTS`; no leaf arm chooses whether to mark.
  - ADR-QD-215: `VERDICT_UNDETERMINED`'s annotation, values unchanged.
  - ADR-QD-210: `LEAF_VERDICTS` wraps `ACTED_ROWS` and `signatureOutcomeOf` instead of assigning them; the fixture judgements still answer outcomes.
  - ADR-QD-163: Consequences' re-measure clause, satisfied by D-23's numbers.
  - Update `spec/decisions/index.yaml`. ADR-QD-073 and ADR-QD-077 are not amended.
- **D-27: the other records.**
  - The CCR-QD-504 row.
  - BEH-QD-858..862 and INV-QD-455..456, homed in `spec/behaviors/05-evaluator.md` / `16-predicates.md` and `spec/invariants.md`, covering:
    - every leaf's row answers a closed judgement, held, refused or undetermined, carrying its outcome;
    - `evaluate` translates a judgement into a trace, with the mark exactly the judgement's tag;
    - `toPredicate` translates a judgement into a fold;
    - a failure and an absence are never judgements;
    - the leaf matrix is tested once against the judgement step;
    - INV-QD-455: a leaf denial's mark is its judgement's, and no interpreter arm chooses it;
    - INV-QD-456: no leaf whose outcomes cannot be undetermined can be marked, and none that can be undetermined can be read as established, by type.

    Exact wording is at Claude's discretion. Name an unused id in the CCR row.
  - Restate in place, with dated notes: BEH-QD-606, 607, 608 ("folds … `isHeld`" becomes "folds by the judgement's tag"), 609 and 610 (each "Pinned by `LeafVerdict.test.ts`" becomes the golden and the judgement-step matrix, per OA-1's answer), INV-QD-353 (Source and Enforcement), INV-QD-354 (Enforcement's "twelve in `LeafVerdict.test.ts`"), and INV-QD-446 (Source's `LEAF_UNDETERMINED` sentence and "the leaf arms that set `Trace.undetermined`").
  - Check BEH-QD-837 and 839 for leaf-arm wording and restate if any names `denyFor` or `LEAF_UNDETERMINED`.
  - Traceability: rows 382, 383 and 737 updated; new rows for the new ids and the golden.
- **D-28: changeset.** One `@qadi/core` **patch**, `.changeset/core-leaf-judgement-stated-once.md`: "A leaf's answer is judged in one step… No export, type, decision, reason, mark or predicate changes." It is not Breaking (D-11), so there is no upgrade-guide entry.

## Owner approvals needed (orchestrator asks once)

**Owner answers, recorded 2026-12-02 (asked once by the orchestrator through AskUserQuestion):**

- **OA-1, 2026-12-02:** "Move them (Recommended)". Approved: `LeafVerdict.test.ts` is retired, and its 15 tests move into the golden with the same expected values. D-20's fallback is not taken.
- **OA-2, 2026-12-02:** "Change the form (Recommended)". Approved: one table. The `LEAF_VERDICTS` and `LEAF_UNDETERMINED` describes and the two `LeafNeeds.tst.ts` row-type pins expect the judgement wrapping the same outcome. D-08's fallback (`LEAF_JUDGES`) is not taken.

These are not decided here. Each changes what an existing characterisation or RED-era test holds. The planner plans the stated fallback unless the owner's approval is recorded before planning.

- **OA-1: retire `packages/core/test/LeafVerdict.test.ts`, ADR-QD-167's base characterisation (D-20).** Recommended answer: **approve ("Retire it; the golden holds every cell").**
  - Old: 15 tests asserting each leaf's decision, `trace.policyTag` and exact reason through `evaluate`, and its fold through `toPredicate`. New: the file is deleted. Every cell lives on, with the same literal expectation, as a row of `LeafJudgement.characterisation.test.ts`, which also adds the mark and the not-fold columns.
  - The tests:
    - "scope Resource: the polarity's own answer allows, Unknown denies, the opposite denies";
    - "scope Any: the same cells, with no resource in the request";
    - "Related allows; Unrelated and Unknown deny with distinct reasons";
    - "true allows, false denies naming the predicate";
    - "a matching signature allows; none on file and none matching are distinct denials";
    - "role and permission: held allows, a subject with none denies";
    - "action: the request's own verb allows, another denies naming both";
    - "subject side: Held, NotHeld, a Neq NotHeld, ValueAbsent, ReferenceAbsent and Incomparable";
    - "resource side: the same five verdicts and a Neq NotHeld";
    - "role and permission fold to the same answer evaluate gives";
    - "action folds against the request's action";
    - "a subject attribute folds True only for Held";
    - "scope Any history folds True exactly when the answer is the polarity's own";
    - "a leaf keyed by the row or by an external lookup is refused with its reason";
    - "a resource attribute compiles to a row filter that admits the rows evaluate allows".
  - Why it needs the owner: a characterisation is deleted, even though none of its expected values changes.
  - **Fallback:** D-20's fallback (kept unchanged).
- **OA-2: the rows answer a judgement, so the row tests expect a judgement (D-08, D-18).** Recommended answer: **approve ("One table; the row tests expect the judgement").**
  - `packages/core/test/LeafNeeds.test.ts`, describe `LEAF_VERDICTS`. The expected values change form from an outcome literal to a judgement whose outcome is that same literal:
    - "gives the two acted rows opposite polarities, and Unknown is never Held (ADR-QD-020)": `HasActed("Acted")` `"Held"` → `{ _tag: "Held", outcome: "Held" }`; `HasActed("NotActed")` `"NotPerformed"` → `{ _tag: "Refused", outcome: "NotPerformed" }`; `HasActed("Unknown")` `"Unknown"` → `{ _tag: "Undetermined", outcome: "Unknown" }`; the three `HasNotActed` cells likewise.
    - "answers a relationship, a custom predicate and a signature": `"Held"` / `"Unrelated"` / `"Unknown"` → `Held` / `Refused` / `Undetermined` judgements; custom `"Held"` / `"NotHeld"` → `Held` / `Refused`; signature `"Held"` / `"NoneOnFile"` / `"NoneMatching"` → `Held` / `Refused` / `Refused`.
    - "answers a role, a permission and an action from the subject and the request": seven cells, `"Held"` / `"NotHeld"` → `Held` / `Refused` judgements.
    - "gives the two attribute rows the matcher's own verdict (D-04)": each `want` verdict → its judgement, and the `judgeMatcher` agreement read through `.outcome`. The title drops "(D-04)" (WX-07).
    - Unchanged: "has one row per leaf tag (a missing row is TS2741, an extra one TS2353)" and "isHeld is true for Held only, and agrees with holds over the five verdicts".
  - `packages/core/test/LeafNeeds.test.ts`, describe `LEAF_UNDETERMINED (ADR-QD-214)` becomes the `LEAF_JUDGEMENTS` describe. The expected values hold, read as judgements:
    - "has one row per outcome, and exactly the three that leave a question open are true": keys stay the same 11; the open set `["Incomparable", "ReferenceAbsent", "Unknown"]` is read as `_tag === "Undetermined"`.
    - "reads a missing attribute and nothing on file as answers, not gaps (the owner rule)": `isFalse(LEAF_UNDETERMINED.ValueAbsent)` → `LEAF_JUDGEMENTS.ValueAbsent._tag === "Refused"`; `NoneOnFile` likewise.
  - `packages/core/test/LeafNeeds.tst.ts`:
    - "the two acted rows have one type, and an acted row cannot answer NotHeld": `LeafVerdictOf<"HasActed">` `(answer: ActedResult) => ActedOutcome` → `(answer: ActedResult) => LeafJudgement<ActedOutcome>`, and the refused `"NotHeld"` row becomes a row answering `judgementOf("NotHeld")`.
    - "an attribute row returns a verdict, not a boolean": the refused boolean row stays refused; the title becomes "an attribute row returns a judgement of a verdict, not a boolean".
  - Also affected, adapter only, with no expected value changed: `UndeterminedDeny.test.ts`'s `answerOf` (D-21).
  - Why it needs the owner: expected values in the row matrix and two type pins change form, though not meaning.
  - **Fallback:** D-08's fallback (a second `LEAF_JUDGES` table; every listed test unchanged).

### Claude's Discretion

- The judgement's member names (`Held | Refused | Undetermined` is the working name) and whether it is built as three generic interfaces or a `Data.TaggedEnum` with `WithGenerics`. Plain readonly object types suit constants built once at load.
- The names `LEAF_JUDGEMENTS`, `judgementOf`, `LEAF_TRACE`, `leafTrace`, `LEAF_JUDGED` and `judged`.
- Whether the four inline deny sentences become sentence records or stay inline arguments (D-13).
- The new constant plan's shape in `Predicate.ts` (D-14).
- Where D-19's translation cases live, and the golden's exact fixture grid beyond the cells LeafVerdict holds (D-17).
- The exact wording of the new BEH and INV entries, and which file homes each.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `LEAF_VERDICTS` already has one row per leaf tag with per-tag argument types (ADR-QD-167). D-08 changes only the return type, so every caller's arguments stay as they are.
- `VERDICT_UNDETERMINED` and `LEAF_UNDETERMINED` already state the classification exhaustively (`Record<…, boolean>`). D-09 moves that statement to the type level and keeps the values.
- `Predicate.ts`'s `established`, `UNDETERMINED`, `TRUE` and `FALSE` are exactly the three folds D-14's table needs.
- `Walk.ts`'s `allow`, `deny` and `denyMarked` are exactly the three traces D-12's table needs.
- `scriptedPort` with `PortReply.answer`/`PortReply.fail`, and `signatureHistoryFromSignatures`, script every port answer and failure the golden needs without a hand-built layer (`LeafVerdict.test.ts` already does).
- ADR-QD-163/172's `ab.sh` and analysis method, and ADR-QD-167's "prove, then credit" mutation evidence, are the precedents for D-22 and D-23.

### Established Patterns
- Closed keyed tables with compile-time completeness (`LEAF_NEEDS`, `LEAF_VERDICTS`, `LEAF_READS`) indexed by a tag the code itself wrote: AGENTS.md §5a's third dispatch form, no `switch`, no `Match.value` on a per-leaf path.
- Characterisation files hold their expected tables byte for byte, and only an adapter changes (Phase 92 D-07, Phase 109 D-17, Phase 110 D-18). Deleting or re-pointing pinned tests has needed the owner (Phase 110 OA-1/OA-2).
- Package-private names in `LeafNeeds.ts`, with `isHeld` and `LeafOutcome` the only public ones (ADR-QD-099, ADR-QD-210), and a barrel test that names what is absent.
- Positive tstyche pins for type facts. Negative `toBeCallableWith` pins are counted in `NOT_CALLABLE_PIN_BUDGET`.

### Integration Points
- `packages/core/src/LeafNeeds.ts`: the judgement type, `LEAF_JUDGEMENTS`, `judgementOf`, `LEAF_VERDICTS`' return types. `LEAF_UNDETERMINED` goes.
- `packages/core/src/Compare.ts`: `OpenVerdict` and `VERDICT_UNDETERMINED`'s annotation.
- `packages/core/src/Walk.ts`: the translator table, the restricted `deny` family, `denyFor` gone, and the nine leaf arms (seven sites plus two delegations) re-expressed.
- `packages/core/src/Predicate.ts`: the fold table, the constant plan, `answered` gone, `run`'s `Constant`/`AskAttribute`/`AskActed`.
- `packages/core/src/DecisionHistory.ts` and `SignatureMatch.ts`: unchanged, wrapped by `LEAF_VERDICTS`.
- Tests: the golden (new); `LeafNeeds.test.ts` and `LeafNeeds.tst.ts` (D-18, D-16, OA-2); `UndeterminedDeny.test.ts` (adapter); `LeafVerdict.test.ts` (OA-1).
- Spec: `spec/behaviors/{04,05,06,12,16}-*.md`, `spec/invariants.md` (INV-QD-353, 354, 446, new 455/456), `spec/traceability.md`, `spec/decisions/{163,167,210,214,215,224}-*.md`, `spec/decisions/index.yaml`, `spec/README.md` (the CCR-QD-504 row).
- Phase 114 depends on this phase's settled `LeafNeeds.ts` and `PortAccess.ts`. This phase leaves `PortAccess.ts`, `ScopedLeaf.ts` and `LEAF_NEEDS`' `resourceId` column untouched, so 114's surface does not move.

</code_context>

<specifics>
## Specific Ideas

- The source review is `.planning/phases/_WAVE18-REVIEW.html`, candidate 3: each arm restates `absenceOf → errorOf → readLeaf → LEAF_VERDICTS[tag]` and then chooses `deny` vs `denyFor`. It is "correct today only because some outcomes happen to be binary".
- Reading the code found the same latent defect on the translator side, which the review did not name. `toPredicate`'s three `Constant` plans fold `isHeld(...)` to a boolean, so a role, permission or action row that could ever answer an open outcome would fold to an established `False`. D-14 closes it by type, as D-12 closes the walk's.
- Reading the code also found that `HasResourceAttribute` under `toPredicate` is a column formula, not a leaf answer, so it is out of the judgement's reach by nature (D-15). The golden still pins it.
- The undetermined bit is decided per **outcome**, not per leaf. That is why it can live at the type level: the judgement type of a leaf's outcome union already says whether that leaf can be undetermined.

</specifics>

<deferred>
## Deferred Ideas

- `Remedies.ts` reading the judgement instead of `isHeld`: a remedy has no use for the undetermined bit, so `isHeld` stays its test (D-11). Revisit only if a remedy must tell an open leaf from a refused one.
- Existing test titles that carry plan-local ids: "evaluate and toPredicate agree where both apply (D-11)" in `LeafNeeds.test.ts`, and `LeafMatrix.test.ts`'s "every leaf's absences, INV-QD-011 and D-05". They predate WX-07 and are outside this phase's touched tests. A later hygiene change may retitle them. OA-2 retitles only the one test it already rewrites.
- A shared leaf-arm driver over `evaluateNode`'s leaf cases, analogous to the rejected composite driver (ADR-QD-073 addendum). It is not proposed: D-05 keeps the switch and its arms.

</deferred>
