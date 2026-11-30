# Phase 97: The signature answer goes into the one verdict row - Context

**Gathered:** 2026-11-28 (smart discuss, autonomous mode. Every decision below was decided autonomously on 2026-11-28
under the owner's standing instruction of 2026-11-22: "do not ask me, you are in the autonomous mode. always pick the
most complete and clean solutions not the simplest. we don't care about the complexity. Qadi should be very clean", and
under the wave's D6 in `.planning/phases/_WAVE17-CONTEXT.md`. This is the milestone's one **Breaking** phase: `@qadi/core`'s
public surface changes. Nothing is released: the changeset is written, never versioned or published.)
**Status:** Ready for planning

<domain>
## Phase Boundary

`askSignature` turns the signature list into `{ matched, onFile }` (`SignatureAnswer`, built by `signatureAnswerOf`), and
`LEAF_VERDICTS.HasSignature` then turns that into a `SignatureOutcome`. `signatureAnswerFromSignatures` is a second producer
of the pass-through, and devtools' `Remedies` re-decides "held" from it (`answer.matched`, `answer === "Acted"`) outside the
row INV-QD-353 says both interpreters read. The phase puts the signature outcome and the row `(leaf, signatures) -> outcome`
in the leaf `SignatureMatch.ts`; `askSignature` returns the port's own answer (the signature list); the two fixture
judgements return the row's outcome; `Remedies` reads "held" only through one exported core function (`isHeld`). The acted
twin is in scope (D-01), without a new module. Nothing outside a leaf's row then decides "held" for a signature or acted leaf.

Code read at HEAD `ab61a511` (Phase 96 complete, `arch-wave-17`; `main` at `d2cc3e06`). The phase base is the parent of the
first Phase 97 commit. Line numbers are from the probe clones of that tree; the planner re-reads them at the phase base.

- **The pass-through today.** `SignatureMatch.ts` holds `signatureMatches` and `signatureAnswerOf(signatures, meaning,
  signerRole) -> { matched, onFile }` (return type written inline because `SignatureHistory.ts` imports the module and madge
  counts a type-only import as an edge). `SignatureHistory.ts` declares `SignatureAnswer` (lines 108-122, doc says the span
  does not read it) and `signatureAnswerFromSignatures` (lines 464-496). `PortAccess.ts` `askSignature` (≈590-606) reads the
  list with `readScoped` and returns `signatureAnswerOf(...)`. `LeafNeeds.ts` imports `SignatureAnswer` (a type-only import
  from `SignatureHistory.ts`, which is the edge the roadmap wants dropped), declares `ActedOutcome`, `SignatureOutcome`,
  `actedRow`, and `LEAF_VERDICTS.HasSignature: ({ matched, onFile }) => matched ? "Held" : onFile === 0 ? "NoneOnFile" :
  "NoneMatching"`. `Walk.ts` `evaluateHasSignature` calls `LEAF_VERDICTS.HasSignature(answer)`.
- **The span.** The signature span's `disclose` (`SignatureHistory.ts` ≈160) reads the signatures and the request's
  requirement through `signatureMatches`, never the answer, so a served read leaves the same `qadi.matched` and `onFile`
  stays off the span (ADR-QD-109). That stays true and untouched.
- **Readers of the three names** (`/usr/bin/grep -rlE` over the tree, excluding `.planning`, `lib`, `node_modules`):
  `packages/core/src/{SignatureHistory,DecisionHistory,LeafNeeds,SignatureMatch,PortAccess,ScopedLeaf,index}.ts`,
  `packages/devtools/src/model/Remedies.ts`, `packages/core/test/{SignatureHistory,DecisionHistory,LeafNeeds,surface}.test.ts`,
  `fixtureJudgement.ts`, `SignatureHistory.tst.ts`, `DecisionHistory.tst.ts`, `scripts/check-package-install.mjs` (the gate-14
  probe: import lines 572 and 610, calls at 733, 744, 759), `spec/overview.md`, `spec/invariants.md`, `spec/traceability.md`,
  `spec/README.md`, `spec/behaviors/{06-services,29-devtools-simulator}.md` and `spec/decisions/{058,094,189}-*`. No
  `features/` step reads the answer (none of the step files matched), so the roadmap's "features/ port-call steps if they
  read it" is empty.
- **Remedies re-decides "held" three times, not two.** `Remedies.ts` ≈605 (`answer === "Acted"`), ≈635 (`answer.matched`) and
  ≈181 in `checked` (`judgeMatcher(...) !== "Held"`, a matcher `Verdict` compared by hand). The third is the same class of
  defect and is in scope (D-12).
- **Surface at the base: 943 exports** (`node scripts/check-api-surface.mjs`, gate 13). After the decisions below: **946**
  (+`isHeld`, `LeafOutcome`, `SignatureOutcome`, `ActedOutcome`; -`SignatureAnswer`; the two fixture judgements are renamed,
  not added). The research range was 942-946; this is the exact figure, measured on a prototype clone.
- **TS2883 did not reproduce** in the prototype even with the outcome types unexported, but `Remedies` needs `isHeld` and
  `LeafOutcome` public regardless, and a public function whose return names a type that is not exported is a defect by the
  repo's own rule (ADR-QD-099 keeps *modules* private, not the types a public signature names), so all four are exported.
</domain>

<decisions>
## Implementation Decisions

All decided autonomously; each lists the alternatives rejected.

### Binding milestone decisions and run rules (carried from Waves 15-17 and Phases 92-96; not re-decided)

- **D-00 (carried).** Reserved numbering: ARCH-144, ADR-QD-210, CCR-QD-489, BEH-QD-821..825, INV-QD-439..440.
  `node scripts/next-id.mjs` is never run. No id, D-number or phase number enters shipped source, test titles or BDD scenarios
  (WX-07); no phase-relative wording ("until now", "no longer", "previously", "this phase", "any more") enters shipped source,
  comments, test titles or spec text outside change history. Nothing added from: `as`, `!`, `any`, `switch`,
  `Effect.fnUntraced`, `async`, ambient `console`/`process.env`/clock, `Record<string, unknown>`, `// Stryker disable`, a
  module-scope `let`. A budget changes only together with its AGENTS.md table in one commit. Closed unions, never `old | "New"`.
  Run every command with `< /dev/null`; `/usr/bin/grep`. Probes only on scratch clones. Nothing committed to
  `.planning/milestones` with `git add -A`.
- **D-00a (carried lessons, each decided here as a rule of this phase).** (1) Proof reads only the table's code commits and
  every commit touching `packages/` (review fixes included) has a madge line from a clone of its own sha, through a planned
  optional row; post-review measures go in `97-REVIEW-MEASURES.md` through an optional row; a judge edit after the review has
  the optional row `chore(97-NN): correct a phase judge after the review`. (2) The records judge checks that each record names
  its deciding declaration in the record's own field (an invariant's `**Source**:` paragraph, a behavior's `Decided by`
  sentence), never anywhere in its section: port phase 96's corrected `judgeRecordsClose` (`1e1918c3`) and its five-case
  self-test. (3) A pinned status or record line names every decision the phase amends or notes (D-27). (4) A standing gate rule
  ships with its own plant-and-expect self-test inside `scripts/check-house-style.mjs` (D-24). (5) Identity tokens or closed
  records over counters; an equivalent survivor is listed by name with its reason (D-31). (6) A scratch clone used by a judge
  gets the local branch refs the base check reads (`arch-wave-16`, and the phase's own base ref): `git clone` copies only the
  remote-tracking refs of a local path, so each clone runs `git branch -f arch-wave-16 <sha>` for every ref the judge names, and
  the variant clones are made from the phase scratch clone with `git clone --local` followed by the same `branch -f` loop
  (D-33). (7) The wording rule above, checked by `97-check.mjs scan-ids` over the added lines.

### Area 1: Scope and the row (SROW-02, SROW-03)

- **D-01. The acted twin is in scope, and it needs no new module.** The roadmap lists `ActedMatch.ts` as optional. Remedies
  re-checks the acted outcome at ≈605 by the same hand-written comparison, and leaving it out would leave a second reader
  outside the row, the exact defect the phase closes. But `ActedResult` (the schema) already lives in `DecisionHistory.ts`, the
  acted row (`actedRow`) is a function of `ActedResult` alone, and the acted judgement already lives in the same module, so the
  row, `ActedOutcome` and the judgement have one natural home with no cycle (prototype: `DecisionHistory.ts` imports nothing
  from `LeafNeeds.ts`; `LeafNeeds.ts` already imported its type). A new `ActedMatch.ts` would be a leaf holding three
  declarations for one reader's convenience and a module with no mutation base. Rejected: a new `ActedMatch.ts` (symmetry with
  `SignatureMatch.ts` is cosmetic: the signature row has its own module because `signatureMatches` was already there and
  `SignatureHistory.ts` imports it); acted out of scope with the ADR recording why (leaves `Remedies` ≈605 deciding "held").
- **D-02. The signature outcome and its row live in `SignatureMatch.ts`.** `export type SignatureOutcome = "Held" |
  "NoneOnFile" | "NoneMatching"` and `export const signatureOutcomeOf = (leaf, signatures) => SignatureOutcome`, where `leaf`
  is `Extract<LeafPolicy, { readonly _tag: "HasSignature" }>`. The body is `signatureMatches(signatures, leaf.meaning,
  leaf.signerRole) ? "Held" : signatures.length === 0 ? "NoneOnFile" : "NoneMatching"`; `signatureMatches` and its trust-on-presence
  semantics (ADR-QD-058) are unchanged. The module imports only `import type` from `Policy.ts` and `Signature.ts` (prototype:
  `pnpm circular` clean, 244+ files, and `SignatureMatch.ts` stays a leaf). `signatureAnswerOf` is deleted. Rejected: the row in
  `LeafNeeds.ts` called from `SignatureHistory.ts` (`LeafNeeds > SignatureHistory` is a cycle, probed); an `outcome` field built
  beside `matched` (a second place that decides).
- **D-03. The acted row and `ActedOutcome` move to `DecisionHistory.ts`.** `ActedOutcome = "Held" | "Unknown" | "Performed" |
  "NotPerformed"` is declared beside `ActedResult`; the two rows are one closed record `ACTED_ROWS = { HasActed, HasNotActed }`
  built by a private `actedRow(wanted, opposite)` whose overloads keep the narrow answer (`Exclude<ActedResult, "Unknown">`)
  mapping to a narrow outcome, so the fixture judgement's type stays `"Held" | "NotPerformed"` without a cast. `LEAF_VERDICTS`
  takes `HasActed: ACTED_ROWS.HasActed` and `HasNotActed: ACTED_ROWS.HasNotActed`. Rejected: keeping `actedRow` in `LeafNeeds.ts`
  (the fixture judgement would then import `LeafNeeds.ts` from a port module, the cycle D-02 avoids); a single generic row
  taking the polarity at the call (a mutant of the polarity would be equivalent in the type system).
- **D-04. `LeafNeeds.ts` drops its `SignatureHistory.ts` import.** It imports `ACTED_ROWS`/`ActedOutcome` from
  `DecisionHistory.ts` and `signatureOutcomeOf`/`SignatureOutcome` from `SignatureMatch.ts`; `LeafVerdictRows.HasSignature`
  becomes `(leaf, signatures: ReadonlyArray<Signature>) => SignatureOutcome`, and `LEAF_VERDICTS.HasSignature = signatureOutcomeOf`.
  `LeafOutcome` stays the union of every outcome a row gives, now assembled from outcome types declared where their rows live.
  `Walk.ts` imports `ActedOutcome` and `SignatureOutcome` from those homes and `evaluateHasSignature` calls
  `LEAF_VERDICTS.HasSignature(policy, signatures)`. No `switch`, no `Effect.fnUntraced` is added or touched
  (`SWITCH_BUDGET` and `UNTRACED_BUDGET` unchanged).
- **D-05. `askSignature` returns the port's own answer.** It is `return yield* readScoped(signatureHistoryPort, "evaluate",
  leaf, request, leaf.meaning)`: a `ReadonlyArray<Signature>`. The span's `disclose` already reads the signatures, so the
  span keeps `qadi.matched` and `onFile` stays off it. `askSignature` is not in the barrel (ADR-QD-099), so this is not
  itself a public change. Phase 98 starts from this shape (the raw port answer), which is why it shares the three files.
  Rejected: a thin `askSignature` that still wraps the list (a pass-through with a new name).
- **D-06. Matched is computed twice by design, and says so.** The row calls `signatureMatches` and the span's `disclose` calls
  `signatureMatches`, one function, two readers (ADR-QD-109). INV-QD-439 states that exactly these two read it, and the
  agreement characterisation (D-14) pins that they cannot differ. Rejected: threading the row's outcome into the span (the
  served read makes no row, it only sees the wire answer).

### Area 2: The fixture judgements and the exported names (SROW-03, SROW-04)

- **D-07. The fixture judgements return the row's outcome and are renamed.** `signatureAnswerFromSignatures` becomes
  `signatureOutcomeFromSignatures(signatures, leaf, site): Result<SignatureOutcome, MissingResourceId |
  SignatureHistoryUnavailable>` and `actedAnswerFromEvents` becomes `actedOutcomeFromEvents(events, leaf, site):
  Result<Exclude<ActedOutcome, "Unknown" | "Performed">, ...>`, i.e. `"Held" | "NotPerformed"` (a fixture never answers
  `Unknown`, and `Performed` is the other polarity's). Each reads its one lookup and applies its row, so the fixture layer and
  the judgement cannot answer differently (ADR-QD-189's promise, now stated in the row's terms). **Provenance found while
  probing:** `signatureAnswerFromSignatures` and `actedAnswerFromEvents` are not in `@qadi/core@0.12.0` (checked against
  the tag); they were added by ADR-QD-189 and ship in the pending 0.13 changeset `core-signature-answer-from-signatures.md`.
  Only `SignatureAnswer` was released (0.12.0 re-exports `SignatureHistory.ts` whole). So the released Breaking change is the
  removal of `SignatureAnswer`; the two renames are changes to unreleased names (D-21). Rejected: keep the names and re-type
  them (a function called `...Answer` that returns an outcome); a boolean `...Holds` (ADR-QD-189 rejected the collapse);
  return the row *and* the old answer (two shapes for one question).
- **D-08. `isHeld` and `LeafOutcome` are the exported way to read "held".** `isHeld(outcome: LeafOutcome): outcome is "Held"` and
  `type LeafOutcome` (both in `LeafNeeds.ts`) are exported from the barrel by name (`export { isHeld } from "./LeafNeeds.ts"`,
  `export type { LeafOutcome } from "./LeafNeeds.ts"`), keeping the barrel named per module (§9). Effect has no existing
  module for "an outcome equals `Held`": `Predicate`/`Equal` would be `outcome === "Held"` written again at each caller, the
  hand comparison the phase removes, and `Match.tag` does not apply to a string-literal union. `Compare.ts`'s `holds` (a
  `Verdict` guard, not exported) is not widened to the whole union, because `LeafOutcome` is a different, larger closed union.
  The `LeafNeeds.test.ts` barrel test that lists `isHeld` as not exported is edited to drop that one name (D-16).
  Rejected: exporting the whole `LEAF_VERDICTS` table (a host could then call rows with a wrong answer); a boolean
  `heldBy(outcome)` (equal to `isHeld` without the narrowing).
- **D-09. `SignatureOutcome` and `ActedOutcome` are exported types.** Needed by the signatures of the two public judgements and
  by any host that switches over an outcome, named in the barrel per module (`SignatureMatch.ts` is a module with one public
  type, so the barrel gains `export type { SignatureOutcome } from "./SignatureMatch.ts"`; `ActedOutcome` joins
  `DecisionHistory.ts`'s existing value group's type group). `SignatureMatch.ts` stays out of the barrel as a module
  otherwise (ADR-QD-099: `signatureMatches` and `signatureOutcomeOf` are not importable).
- **D-10. The final surface count is 946** (D-0 facts). `spec/overview.md` changes in one commit with the barrel: two renamed
  rows, one new row (`isHeld`, `LeafOutcome`), one merged type row (`SignatureOutcome`, `ActedOutcome`) replacing
  `SignatureAnswer`'s; `packages/core/test/surface.test.ts` gains `isHeld`, `actedOutcomeFromEvents`,
  `signatureOutcomeFromSignatures` in its value list (types have no line there, §9) and loses the two old names. Gate 13 is
  presence-only and `surface-diff` compares kind only, so neither catches a changed signature: the catches are
  `pnpm typecheck`, the compiled spec fences, the leaf and signature tests, and gate 14's probe (D-18).
- **D-11. `Remedies` reads "held" only through `isHeld`, and the outcome is never collapsed.** At ≈605 the acted branch binds
  `outcome` from `actedOutcomeFromEvents` and returns `undefined` (no remedy needed) when `isHeld(outcome)`; at ≈635 the
  signature branch does the same. The `Result.mapError(..., skipReason)` paths stay as they are, so a refusal is still a
  skip with its reason; an acted `Unknown` is never read as "not held" because the fixture judgement cannot produce it and
  `isHeld` is a total guard over the union. The `RemedySweep` doc names the new function names. Rejected: `outcome === "Held"`
  at the call (the hand comparison again); mapping the outcome to the remedy's own boolean (ADR-QD-189's rejected collapse).
- **D-12. `Remedies.ts` ≈181 goes through `isHeld` too.** `judgeMatcher(node, value, context) !== "Held"` becomes
  `!isHeld(judgeMatcher(...))`: a `Verdict` is a member of `LeafOutcome`, so no new export is needed, and the file then holds
  no hand comparison of an outcome with `"Held"`. Rejected: leaving it (a third re-decision the roadmap did not count);
  exporting `Compare.ts`'s `holds` (one more name for a case `isHeld` covers).

### Area 3: The characterisation and the tests (SROW-01)

- **D-13. The base carries the characterisation first, green, with a RED proof after.** Plan 01-10 write on the phase base,
  before any source change: (a) one core agreement test over the product `{matched, unmatched, empty list} x {signerRole
  absent, present-and-equal, present-and-different} x {Resource, Any scope} x {site with resource id, without}` that reads
  the same fixture rows through `askSignature` over `signatureHistoryFromSignatures`, through `signatureAnswerFromSignatures`,
  and through the span's `qadi.matched`, and asserts each against a **literal** per-row expectation, never against another
  reader; (b) the same for the acted twin over `{Acted, NotActed, Unknown}` x both polarities x scope; (c) a devtools
  characterisation of `Remedies` per outcome (held: no remedy; none on file; none matching; acted `NotPerformed`) and the
  skip paths (`MissingResourceId`, the unreadable-row refusals), asserting the literal remedy or skip reason. The existing
  `SignatureHistory.test.ts`/`DecisionHistory.test.ts` agreement (`disagreement` over `fixtureJudgement.ts`) and the two
  conformance files already cover the product against the port; the new rows add the literal expectations and the span, which
  the existing ones do not read. All green on the base, then held byte-identical (D-15).
- **D-14. Where each row lives.** Core: one new file `packages/core/test/LeafRowAgreement.test.ts` (title names the behavior,
  not an id) holding the signature and acted agreement tables, so the file the move edits least is the one that pins the
  move. Devtools: `packages/devtools/test/model/Remedies.outcomes.test.ts`, only for the per-outcome and skip rows the existing
  `Remedies.test.ts` (literal rows for signature/acted remedies and skip paths already there) and the conformance files do not
  name; the plan's first task is a gap list against `Remedies.test.ts` and `LeafNeeds.test.ts` titles, and a row already
  present is cited, not duplicated. Every row has its own literal expectation (WX-06).
- **D-15. Held byte-identical means the ledger.** `97-ROWS.md` records the base titles of every edited test file (as 96); the
  characterisation files are never edited after the base commit except to rename a symbol (the base-pin judge:
  `base-pins-held` reads the file at the base commit and the close and allows only the import-line and renamed-identifier
  diff the table lists, as 96 did for its two kind-change pins).
- **D-16. The tests that change, found by running the prototype (core project, 37 failing tests in 6 files):**
  `DecisionHistory.test.ts`, `SignatureHistory.test.ts`, `LeafNeeds.test.ts` (the `ActedResult`-answer rows become outcome
  rows and the barrel list loses `isHeld`), `PortFacts.characterisation.test.ts`, `PortRemote.test.ts` (both read the answer
  `askSignature` used to return) and `surface.test.ts`. Plus type tests `SignatureHistory.tst.ts`, `DecisionHistory.tst.ts`
  and `LeafNeeds.tst.ts` (`LeafVerdictOf<"HasActed">` imports `ActedOutcome` from its new home) and the shared helper
  `fixtureJudgement.ts` (its doc names the old functions). The devtools suite passes untouched on the prototype (the
  conformance files compare against the port, not the old shape). A changed expectation here is a *move* of an assertion,
  never a weakened one; a RED expectation amendment still needs the owner (standing preference), so any row whose literal
  expectation changes value (not shape) is reported, not edited.
- **D-17. The renamed title and its quotes.** The `.tst.ts` test "signatureAnswerFromSignatures answers a SignatureAnswer or
  exactly its two failures" becomes "signatureOutcomeFromSignatures answers a SignatureOutcome or exactly its two failures"
  and the acted one "actedOutcomeFromEvents answers Held or NotPerformed, or fails as the history read fails". Quotes to
  move with them, found by grep: `spec/behaviors/06-services.md` lines 621 and 623, `spec/decisions/189-*.md` lines 183 and
  185 (a dated amendment, because 189's Pinned text is its record), `spec/traceability.md` line 616 and line 614 (the acted
  one). **The roadmap's `traceability.md:568` is wrong** (568 is ADR-QD-187's row); and the roadmap's "three spec quotes" is
  six lines in three files (two titles). The `97-check.mjs` `quotes` mode greps the old title across `spec/` and fails if any
  remains outside change history.
- **D-18. Gate 14's probe moves with the surface.** `scripts/check-package-install.mjs` imports the two functions at 572 and
  610 and calls them at ≈733, 744, 759; it is updated to the new names and also exercises `isHeld` on a returned outcome, so
  the packed `.d.ts` is checked by a TypeScript consumer; the gate already fails if an export it probes is left uncalled.

### Area 4: Records (SROW-05, WX-02)

- **D-19. ADR-QD-210** (`spec/decisions/210-the-signature-answer-goes-into-the-one-verdict-row.md`, Rev 1.0, born here). It
  records the row's home, the acted decision (D-01 with its rejected alternatives), `isHeld`'s home and why no Effect module
  fits, the span's `qadi.matched`/no-`onFile` rule, the finding that the two fixture names are unreleased (D-07), and the
  Breaking scope. CCR-QD-489 is the change row in `spec/README.md`; ARCH-144 closes in `traceability.md`.
- **D-20. Amendments, each in the amended document's own dated section.** ADR-QD-167 (the row's table now includes the
  fixture judgements: "the one row both interpreters and the fixture judgements read"); ADR-QD-189 (the judgements return the
  row's outcome; its quoted titles change) ; INV-QD-353 (the same sentence). Dated notes only (no rewrite): ADR-QD-058 (its
  2026-11-23 amendment names `signatureAnswerOf`), ADR-QD-094 (names `SignatureAnswer`). ADR-QD-109 is **not** amended: it
  names neither deleted symbol, and its `qadi.matched` rule is exactly what D-06 keeps.
- **D-21. BEH and INV.** `spec/behaviors/06-services.md` gains BEH-QD-821 (a signature leaf's row is a function of the leaf
  and the signatures, in `SignatureMatch.ts`), BEH-QD-822 (an acted leaf's rows are one closed record beside `ActedResult`),
  BEH-QD-823 (the fixture judgements answer the row's outcome, closed unions), BEH-QD-824 (`askSignature` hands the walk the
  port's answer; the span says `qadi.matched` and never `onFile`), BEH-QD-825 (`Remedies` reads "held" through `isHeld` and
  keeps its skip reasons). `spec/invariants.md` gains INV-QD-439 (no reader outside a leaf's row decides "held" for a signature
  or acted leaf; the row and the span's `disclose` are the only two readers of `signatureMatches`) and INV-QD-440
  (`SignatureMatch.ts` is a leaf: it imports no port module and not `LeafNeeds.ts`; a standing rule enforces it, D-24).
  The `06-services.md:531-543` API listing (a ` ```ts ` fence, uncompiled) is rewritten to the new signatures, and any
  ` ```typescript ` fence naming the old functions in `29-devtools-simulator.md` or `06-services.md` is updated so the doc
  gate compiles.
- **D-22. The upgrade guide gets one new `## 0.13:` section.** The heading version is verified: `@qadi/core` and
  `@qadi/devtools` are at `0.12.0` (the tags exist), the changeset pack is for the 0.13 minor, and the page's last section is
  `## 0.13: a port states its span name and its fixture` (≈1423, file ends ≈1465). The new section is appended after it:
  `## 0.13: SignatureAnswer is removed, and the fixture judgements answer a leaf's row outcome`, with a before/after table
  (the `ActedEvent` section at ≈1166 is the model: a one-paragraph statement, a `| Change | Before | After |` table, "The decision
  is ADR-QD-210" link) and a compiled ` ```typescript ` example reading `isHeld(signatureOutcomeFromSignatures(...))`.
  The `Remedies`-side change needs no guide text (package-private reading).
- **D-23. The pending changeset is edited, and a Breaking one is added.** `.changeset/core-signature-answer-from-signatures.md`
  (unreleased) names `signatureAnswerFromSignatures` and `actedAnswerFromEvents` as new in 0.13, so its second paragraph is
  rewritten to name the new functions (a rename of an unreleased name leaves nothing to migrate from). A new
  `.changeset/core-signature-answer-is-the-row-outcome.md`: `"@qadi/core": minor`, opening **Breaking.** per the repo's
  convention (`**Breaking.** ...` first word), stating `SignatureAnswer` is removed, that nothing replaces it for a host
  (a host that read `matched`/`onFile` reads `signatureOutcomeFromSignatures`' outcome, or the signature list itself),
  that `isHeld`, `LeafOutcome`, `SignatureOutcome` and `ActedOutcome` are new, and ends "See the 0.13 section of the upgrade
  guide, `/docs/reference/upgrading/`." plus `.changeset/devtools-remedies-reads-held-from-core.md` (`"@qadi/devtools":
  patch`, no export change). All nine packages are `fixed`, so the minor moves them together; nothing is versioned.

### Area 5: The standing rule (INV-QD-440, lesson 4)

- **D-24. One standing rule, `[signature-row-leaf]`, with its own self-test in `scripts/check-house-style.mjs`.** It reads
  `packages/core/src/SignatureMatch.ts` through the TypeScript parse the other rules use and refuses an import whose specifier is
  not one of `./Policy.ts` or `./Signature.ts` (type-only) or that is a port module or `./LeafNeeds.ts`; it refuses an
  empty or missing file (as 96's `[rule-file-missing]`). `[signature-row-leaf-self-test]` plants six refused lines
  (a `./LeafNeeds.ts` import, a `./SignatureHistory.ts` import, a `./PortAccess.ts` import, a dynamic `import()`, a template-literal
  specifier, an `import type` from a port module) and three allowed ones, and pins `raw: true` and the exact `files` list, as 96's
  self-test does. AGENTS.md gains one line in §9's neighbourhood (a single added line, as 96). Madge alone is not enough: a
  leaf importing a port module without closing a loop passes `pnpm circular` and still stops being a leaf. Rejected: madge
  only (a forward edge is invisible); a `no-restricted-imports` oxlint override (the repo's rules live in the house-style
  script, and the plant-and-expect proof must be in the same file).

### Area 6: Commit order and the per-commit proof

- **D-25. The commit table** (each plan's rows; `<D>` is the phase directory; "code" marks a commit touching `packages/`):

| Plan | Subject | Paths | |
| ---- | ------- | ----- | - |
| 01 | `docs(97-01): record the mutation base` | `<D>97-mutation.mjs`, `<D>97-mutation-base.json` | required |
| 02 | `docs(97-02): record the coverage base` | `<D>97-coverage-base.json` | required |
| 02 | `docs(97-02): record the surface base` | `<D>97-surface-base.json` (943) | required |
| 03 | `chore(97-03): add the phase check's shared modes` | `<D>97-check.mjs`, `<D>97-RED-EVIDENCE.md` | required |
| 04 | `chore(97-04): add the phase check's net, rows, shape and proof modes` | `<D>97-check.mjs` | required |
| 05 | `docs(97-05): record the base titles of the edited test files` | `<D>97-ROWS.md` (plus `97-check.mjs` only on a title-reader defect) | required |
| 05 | `docs(97-05): record the phase check's shared modes seen failing` | `<D>97-RED-EVIDENCE.md` | required |
| 06 | `chore(97-06): add the phase check's barrel, stryker, changesets, rule, quotes, records and close modes` | `<D>97-check.mjs` | required |
| 06 | `docs(97-06): record the phase check's phase modes seen failing` | `<D>97-RED-EVIDENCE.md` | required |
| 07 | `chore(97-07): add the earlier-phase checks` | `<D>97-earlier-checks.mjs` | required |
| 08 | `chore(97-08): correct the earlier-phase ledger the rehearsal falsified` | `<D>97-earlier-checks.mjs` | optional |
| 08 | `docs(97-08): record the earlier-phase checks seen failing` | `<D>97-RED-EVIDENCE.md` | required |
| 09 | `test(97-09): pin the signature and acted rows against the port and the span` | `packages/core/test/LeafRowAgreement.test.ts`, `<D>97-ROWS.md` | required, code |
| 09 | `test(97-09): pin what Remedies does per outcome and per skip` | `packages/devtools/test/model/Remedies.outcomes.test.ts`, `<D>97-ROWS.md` | required, code |
| 09 | `docs(97-09): record the base rows' proof` | `<D>97-COMMITS.md`, `<D>97-RED-EVIDENCE.md` | required |
| 10 | `docs(97-10): record the base rows seen failing` | `<D>97-RED-EVIDENCE.md` | required |
| 11 | `chore(97-11): make the signature row's leaf-ness a standing rule` | `scripts/check-house-style.mjs`, `AGENTS.md` | required, code-free but gate |
| 11 | `docs(97-11): record the rule's proof and its variants seen failing` | `<D>97-COMMITS.md`, `<D>97-RED-EVIDENCE.md` | required |
| 12 | `refactor(97-12)!: the signature and acted rows are the answer a fixture judgement gives` | `packages/core/src/{SignatureMatch,LeafNeeds,SignatureHistory,DecisionHistory,PortAccess,Walk,index}.ts`, `packages/devtools/src/model/Remedies.ts`, the core and devtools tests of D-16, `packages/core/test/surface.test.ts`, `spec/overview.md`, `scripts/check-package-install.mjs`, `<D>97-ROWS.md` | required, code |
| 12 | `docs(97-12): record the move's proof` | `<D>97-COMMITS.md`, `<D>97-RED-EVIDENCE.md` | required |
| 13 | `docs(97-13): record the moved rows seen failing across the move` | `<D>97-RED-EVIDENCE.md` | required |
| 14 | `chore(97-14): add the breaking core changeset and the devtools patch changeset` | the two new changesets and the edited pending one | required |
| 15 | `docs(97-15): record the signature row decision` | `spec/decisions/210-*.md`, `spec/decisions/index.yaml`, `spec/README.md`, `spec/traceability.md` | required |
| 15 | `docs(97-15): note the decisions the move amends` | `spec/decisions/{167,189,058,094}-*.md`, `index.yaml`, `spec/README.md` | required |
| 15 | `docs(97-15): state that nothing outside a leaf's row decides held` | `spec/behaviors/06-services.md`, `spec/behaviors/29-devtools-simulator.md` (only if a fence names an old symbol), `spec/invariants.md`, `spec/traceability.md`, `spec/README.md` | required |
| 16 | `docs(97-16): add the 0.13 upgrade-guide entry` | `apps/website/src/content/docs/docs/reference/upgrading.md` | required |
| 17 | `test(97-17): kill the open mutants of the row files` | `<D>97-RED-EVIDENCE.md` plus optional test paths | optional, code |
| 17 | `docs(97-17): record the mutation close` | `<D>97-mutation-close.json` (and `97-mutation.mjs` only when `EQUIVALENT` changes) | required |
| 18 | `docs(97-18): record the coverage close` | `<D>97-coverage-close.json` | required |
| 18 | `chore(97-18): reconcile the earlier-phase ledger with the landed commits` | `<D>97-earlier-checks.mjs` | optional |
| 18 | `docs(97-18): record the review fixes' madge verdicts` | `<D>97-RED-EVIDENCE.md` | optional |
| 18 | `docs(97-18): record the measures re-taken after the review` | `<D>97-REVIEW-MEASURES.md` | optional |
| 18 | `chore(97-18): correct a phase judge after the review` | at least one of `97-check.mjs`, `97-earlier-checks.mjs`, `97-mutation.mjs`, `97-01-PLAN.md` | optional |

  The three optional rows at the end are the carried lessons (D-00a-1). **Why one code commit (row 12) for the move:** the
  public type `SignatureAnswer` leaves, `Remedies` imports the renamed functions, and gate 14's probe, `overview.md` and
  `surface.test.ts` must agree with the barrel in the same commit (SROW-04), so every split compiles against a half-moved
  state; an intermediate that kept `SignatureAnswer` alive beside the row would be code written to be deleted. The
  characterisation (09) and the rule (11) land first so the move is proven against green, literal rows. Rejected: a staged
  move over three commits (each stage needs a temporary shim, and the madge verdict of a stage is not the phase's).
- **D-26. Per-commit proof.** `pnpm circular < /dev/null` from a clone of each code commit's own sha (09 and 12 and any kill
  or review-fix commit), the verdict recorded in `97-RED-EVIDENCE.md`; the base verdict is taken once at plan 01 (it is the
  repository's HEAD figure). `pnpm check:pr < /dev/null` green at the end (WX-01), mutation runs only through `97-mutation.mjs`
  (never a full `pnpm mutation`).
- **D-27. The pinned status line names every decision.** ADR-QD-210's `Status` is pinned verbatim by the judge as
  `Accepted - amends ADR-QD-167, ADR-QD-189; notes ADR-QD-058, ADR-QD-094; amends INV-QD-353`, and each of those four
  documents' own Status carries the matching dated entry; the judge checks the line against the list of documents the commit
  table's amendment commit edits, so a decision amended or noted and not named, or named and not edited, fails.

### Area 7: Measures

- **D-28. Mutation, core.** `stryker.config.mjs` is the committed configuration and is never edited. `97-mutation.mjs` spreads
  it and overrides `mutate` (the five files this phase edits: `SignatureMatch.ts`, `LeafNeeds.ts`, `SignatureHistory.ts`,
  `DecisionHistory.ts`, `PortAccess.ts`), `ignoreStatic` and the JSON report path, in two groups as in 96: `normal`
  (`ignoreStatic: true`) and `static` (`ignoreStatic: false`), because `LEAF_VERDICTS`, `ACTED_ROWS` and `LEAF_NEEDS` are
  module-scope tables and `ignoreStatic` hides them, so only tests that run them protect them and the `static` pass is the
  only place those mutants are seen. Fact from the probe: the five files instrument **440 mutants** and the initial test run is
  2441 tests in about 35 s (base figures per file are taken at plan 01, not guessed here). The close rule is the 96 one:
  a file's score does not fall, a score that fell only because killed mutants were deleted passes, a new open mutant never
  passes, and every Ignored mutant of the `normal` close on a changed line is Killed in `static` or named by `EQUIVALENT`.
  **How the clone runs:** the scorer symlinks the root `node_modules` and copies each `packages/*/node_modules` with
  `verbatimSymlinks` (a first probe that linked only the root failed the dry run with "Cannot find package 'fast-check'").
- **D-29. Mutation, devtools.** The same scorer, a second configuration spreading `stryker.devtools.mjs` (it measures
  `packages/devtools/src/model/**` only), `mutate: ["packages/devtools/src/model/Remedies.ts"]`, the two groups. The base is
  taken before the move; a close score below it is closed with a test, never re-baselined (WX-05). `RENAMED` is empty (the
  functions rename, the files do not), except that the row declarations move between files: the core scorer compares
  **pooled** across the five files in `static`, as 96 pooled its two, because `actedRow` leaves `LeafNeeds.ts` for
  `DecisionHistory.ts`, so a per-file score would read the move as a fall.
- **D-30. Coverage.** `97-coverage-base.json` and `-close.json` take the core and devtools totals with path-filtered runs (never
  `--project`, which measures no file under the root include, as 96 found); core must stay at least 95, devtools at least 90,
  every touched file compared with its base covered/total by cross-multiplication.
- **D-31. Equivalent survivors are named, not silenced.** The design avoids counters on purpose: the row returns identity
  tokens (a closed union), so a mutant changing `NoneOnFile` to `NoneMatching` is killed by the literal rows. Two expected
  equivalents are listed in `EQUIVALENT` with reasons if the close shows them: `signatures.length === 0` versus
  `signatures.length < 1` (the same predicate on a non-negative integer), and the `actedRow` overload's non-selected branch.
  A survivor on the `Unknown` arm of `actedRow` is **not** equivalent (it is the three-valued port's contract) and must be killed.

### Area 8: The phase tooling

- **D-32. Same four tools as 96, adapted.** `97-check.mjs` (modes: `scan-ids`, `net`, `rows`, `shape`, `proof`, `barrel`,
  `stryker`, `changesets`, `rule`, `quotes`, `records`, `close`, with `--self-test` driving every judge with planted inputs);
  `97-earlier-checks.mjs` (tree-reading checks of earlier phases' claims, now including **phase 96's**: the React-free write side
  rule and the gate-facts record; a prediction row per earlier check names how the move changes it, e.g. phase 90-95 ledgers that
  read `LeafNeeds.ts` or the signature fixture names); `97-mutation.mjs` (D-28/29, with `landed` checks for the commits);
  `97-ROWS.md` (the ledger), `97-RED-EVIDENCE.md`, `97-COMMITS.md`. New modes beyond 96: `quotes` (D-17) and `rule` for D-24.
  The records judge is the corrected one (D-00a-2).
- **D-33. Scratch variants and their clones.** Each variant is a clone of the phase scratch clone at the tested commit, made
  with `git clone --local` and given the refs by `git branch -f <name> <sha>` for each ref the base check reads (the failure
  that sank a 96 run was a missing `arch-wave-16`). **The variants, shown failing once each, text recorded:** at the base
  (D-13 rows must go red): (a) `signatureAnswerOf` ignores `signerRole`; (b) the fixture judgement ignores it; (c) the span's
  `disclose` ignores it; (d) `onFile` mis-counted (`length + 1`). After the move: (e) the row ignores `signerRole`
  ("invert `signerRole` in the row only", the roadmap's variant, is **necessary but not sufficient**: after the move the
  evaluator and the fixture share the row, so inverting it leaves them agreeing and only the span differing; it is caught only
  because D-13's literal rows pin `NoneMatching` for a role mismatch, and the variant must be shown caught by the literal row and
  by the span comparison separately), (f) `NoneOnFile` and `NoneMatching` swapped, (g) `isHeld` returning `true` for `Unknown`
  at `Remedies` (acted `Unknown` is not "not held"), (h) `SignatureMatch.ts` importing `./LeafNeeds.ts` (the rule, D-24),
  (i) `Remedies` back to `answer`-style `=== "Held"` (the `quotes`/`shape` judge).

### Claude's Discretion

- File name of the core agreement test (`LeafRowAgreement.test.ts` is a default; any name that says what it pins).
- The exact prose of BEH-QD-821..825 and INV-QD-439..440, within the field-naming rule of D-00a-2.
- Whether the gap list of D-14 leaves the devtools characterisation file empty (then the cited existing rows are the record
  and the commit is dropped, the row is "required if the gap list is non-empty").
- The order of the devtools and core test edits inside plan 12.
</decisions>

<canonical_refs>
## Canonical References

### Scope and requirements
- `.planning/ROADMAP.md` Phase 97 and Phase 98; `.planning/REQUIREMENTS.md` SROW-01..05, WX-01..07; `.planning/PROJECT.md`;
  `.planning/research/SUMMARY.md` (rows 192-194, 209-213, 222); `.planning/phases/_WAVE17-CONTEXT.md` (D6).
- `.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/` (`96-CONTEXT.md`, `96-REVIEW-DISPOSITION.md`,
  `96-VERIFICATION.md`, `96-REVIEW-MEASURES.md`, `96-01-PLAN.md` commit table, `96-check.mjs`, `96-mutation.mjs`).

### Spec
- `spec/decisions/167-*` (the one row), `189-*` (the fixture judgements; lines 65, 183, 185), `058-*`, `094-*`, `109-*`
  (span `disclose`, `qadi.matched`, no `onFile`); `spec/invariants.md` INV-QD-353, INV-QD-397;
  `spec/behaviors/06-services.md` (≈479, 531-563, 621-623), `spec/behaviors/29-devtools-simulator.md`,
  `spec/traceability.md` (614, 616), `spec/overview.md` (the Entry rows and "Not listed above" table).
- `apps/website/src/content/docs/docs/reference/upgrading.md` (the `ActedEvent` entry at ≈1166 as the model).
- `AGENTS.md` §4-§6, §9, §11-§12, §15-§16.

### Code
- `packages/core/src/{SignatureMatch,LeafNeeds,PortAccess,SignatureHistory,DecisionHistory,Walk,ScopedLeaf,index}.ts`;
  `packages/devtools/src/model/Remedies.ts`; the tests of D-16; `packages/devtools/test/model/{Remedies,RemedySignatureConformance,
  RemedyActedConformance,RemedyTotality}.test.ts`; `scripts/check-package-install.mjs`, `scripts/check-house-style.mjs`,
  `scripts/check-api-surface.mjs`; `stryker.config.mjs`, `stryker.devtools.mjs`.
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `signatureMatches` (the match rule, trust-on-presence) and `LEAF_VERDICTS`/`isHeld`/`LeafOutcome` already exist; the phase
  moves rows and exports a guard, it adds no new matching logic.
- `fixtureJudgement.ts`'s `disagreement` product (sites, rows, untyped values) is the base for D-13's rows.
- 96's `judgeRecordsClose` (corrected), `[react-free-write-side-self-test]` and `96-mutation.mjs` scorer are the templates.

### Established Patterns
- A port module imports only leaves; a leaf imports types only; `LeafNeeds.ts` is the table both interpreters read (INV-QD-353).
- Prototype measured on scratch clones: `pnpm circular` clean with the row in `SignatureMatch.ts` and the acted rows in
  `DecisionHistory.ts`; api-surface 943 -> 946; core tests: 37 failures in 6 files, all expected; devtools suite passes;
  typecheck clean after importing `SignatureOutcome` from `SignatureMatch.ts` and `ActedOutcome` from `DecisionHistory.ts`
  in `Walk.ts` (the first compile hit TS2304/TS2459 from the moved types).

### Integration Points
- Phase 98 reads the post-97 `askSignature` (raw port answer) and bases its benchmark on this phase's close commit.
</code_context>

<specifics>
## Specific Ideas

- **Facts that contradict the roadmap text:** (1) `signatureAnswerFromSignatures` and `actedAnswerFromEvents` are **not in
  `@qadi/core@0.12.0`**; they are unreleased 0.13 additions of ADR-QD-189, so the released Breaking surface is `SignatureAnswer`
  alone. (2) The test-title quote is at `traceability.md:616` (and the acted title at `:614`), not `:568`, and it is six
  lines in three spec files, not "three quotes". (3) `Remedies.ts` re-decides held a third time at `:181`. (4) No `features/`
  step reads the answer. (5) The exact count is 943 -> 946. (6) `ActedMatch.ts` is unnecessary (D-01). (7) The gate-14
  probe names the two functions at five lines, not only an import.
- **The row's own docs state the present fact**, never history ("the outcome of a signature leaf: held, none on file, none
  matching"), the lesson-7 rule.
- Decision count: 35 (D-00, D-00a and D-01 to D-33) in 9 groups (one carried-rules block plus Areas 1-8).
</specifics>

<deferred>
## Deferred Ideas

- A single keyed leaf read from the port descriptions' `asks` belongs to Phase 98 (its spike decides code or recorded rejection).
- Moving `Compare.ts`'s `holds` onto the whole `LeafOutcome` union and exporting it instead of `isHeld`: rejected for now (D-08),
  revisit only if a third union needs a held guard.
- A `switch`-free refactor of `evaluateNode` and `judgeMatcher` stays under `SWITCH_BUDGET`.
</deferred>
