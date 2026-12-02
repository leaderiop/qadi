# Phase 114: The resource-scoped read, gathered into ScopedLeaf - Context

**Gathered:** 2026-12-02. This context comes from a smart discuss in autonomous mode. Every decision below was made autonomously on 2026-12-02 under the owner's standing instruction of 2026-11-22: "do not ask me, you are in the autonomous mode. always pick the most complete and clean solutions not the simplest. we don't care about the complexity. Qadi should be very clean". It also follows D6 and D8 in `.planning/phases/_WAVE18-CONTEXT.md`. Compatibility was never the tiebreaker. No grey-area question was put to anyone.

**The decision: a recorded rejection.** The gather is not raised. The phase closes with ADR-QD-227, CCR-QD-507 and dated notes on ADR-QD-203, ADR-QD-211 and ADR-QD-189. No code changes, and SCOPE-02 is marked superseded (SCOPE-01, roadmap success criterion 1).
- **Why, in two lines:** of the four facts the goal names, three already have one home. The live read is `readScoped`, one function for all three ports. The scope predicate is `isResourceScoped`. The id per scope is `scopedResourceIdOf` plus `requireResourceId`, the last two shared by the read and both fixture judgements.
- What is left is the `Any`/`Resource` span choice, two 1-line ternaries and two 1-line literals, and a 4-step judgement skeleton in two places. `ScopedLeaf.ts` cannot own the live read and stay a leaf, and a gather would delete no agreement test. No new scoped port is planned.

**This phase is not conditional.** Phase 113 planned two branches, with a machine-read verdict gating each, because its question was behavioural and only a probe could answer it. Phase 114's question is structural. The import graph, the file:line counts and the ADRs already in force decide it, and running code would add nothing. So the decision is made here, there is one plan list and no verdict file. Plan 1 re-verifies the evidence at the phase base, and a stop condition (D-15) covers the case where the base differs.

**Status:** Ready for planning. No owner approval is needed (see the section of that name).

<domain>
## Phase Boundary

**No live defect** ("no (speculative)", review rank 6). The review's claim is that the resource-scoped read is "one concept, 7 files". It also claims the route is written twice, once for the live read and once for the fixture judgement, and that agreement tests exist only to keep the two in step. Its own test: "worth raising only if a new scoped port is planned".

**What this phase does.**
1. Re-verifies the evidence ledger (D-07) at the phase base, read-only.
2. Records the rejection with its evidence in ADR-QD-227, with every rejected option written down (D-11).
3. Adds a dated note to ADR-QD-203 (item 6, and item 7's last sentence), ADR-QD-211 and ADR-QD-189, each pointing at ADR-QD-227 and stating that it stands (SCOPE-03).
4. Writes CCR-QD-507, which names every unused reservation, and the `index.yaml` and traceability rows. At the close, SCOPE-01 and SCOPE-03 are marked complete and SCOPE-02 superseded.

**What this phase does not do.** It touches nothing in `packages/`, `scripts/`, `AGENTS.md`, `.changeset/`, `stryker*.mjs`, `spec/behaviors/`, `spec/invariants.md` or `spec/overview.md`. It runs no bench, mutation or coverage comparison: no `src` file moves, so WX-05 is vacuous and ADR-QD-203's bench gate is not reopened.

**Constraints that are findings (roadmap; not re-decided):**
- `ScopedLeaf.ts`, `PortAccess.ts`, `LeafNeeds.ts` (except `isHeld` and `LeafOutcome`) and `PortDescription.ts`'s `ScopedName` are not in `packages/core/src/index.ts`. `actedOutcomeFromEvents` (`index.ts:84`) and `signatureOutcomeFromSignatures` (`index.ts:572`) **are** public, exported from their port modules, and `@qadi/devtools`' `model/Remedies.ts` (24, 36) reads them. The roadmap's "no export changes are expected" therefore held only for a gather that left the judgements' declaring module alone. Recorded in D-09(e).
- AGENTS.md §5: the traced port reads stay `Effect.fn` (ADR-QD-051). `readScoped` and `requireResourceId` open no span (ADR-QD-134). Neither moves here.
- ADR-QD-203 is benchmark-gated ("Reopening the routing needs a new measurement", line 324, answered for the keyed table by ADR-QD-211's run). The rejection does not reopen the routing, so `pnpm bench` is **not** run. Planning notes require the plan to say so.
- The post-111 judgement step (`judgementOf`, `LEAF_JUDGEMENTS`, `LEAF_TRACE`/`LEAF_JUDGED`; ✓ LJUDG) is read, not reopened. The scoped route ends where the judgement step begins: `readScoped` returns the port's answer, and `LEAF_VERDICTS`/`judgementOf` turn it into an outcome in the interpreters.

The code was read at HEAD `de5b290d` on `arch-wave-18`, after Phase 113's completion and off `main` at `184fcf26`. The phase base is the parent of the first Phase 114 plan commit. Line numbers are against `de5b290d`; plan 1 re-verifies them at the base.
</domain>

<decisions>
## Implementation Decisions

### Binding milestone decisions (carried from Waves 15-18, `_WAVE18-CONTEXT.md` and Phases 109-113; not re-decided)

- **D-01:** Work only on branch `arch-wave-18`, on the main tree. No merge, push, tag, release, publish, `changeset version` or version-packages PR (WX-07).
  - Never `git add -A` or `git add .`. Stage paths by name.
  - Never stage `.planning/config.json`, `.planning/state.json`, `.agents/`, `.codex/`, `assets/`, any `*.iter*.md`, or anything under `.planning/milestones/**`.
  - Run commands from the repo root with `< /dev/null`. In verify commands, use `bash -c '…'` or `/usr/bin/grep`; zsh's `grep` is aliased.
- **D-02:** Use only the reserved records: ARCH-152, ADR-QD-227, CCR-QD-507, BEH-QD-873..877, INV-QD-461..462.
  - Checked free at `de5b290d`: none of the ten ids appears in `spec`, `packages/*/src`, `packages/*/test`, `scripts`, `features`, `AGENTS.md` or `.changeset`.
  - The highest ids in `spec/` are ADR-QD-226 (file `226-…`; `index.yaml` aside), CCR-QD-506, BEH-QD-867 and INV-QD-458.
  - The shared reservation file (`$(git rev-parse --git-common-dir)/qadi-reserved-ids.json`) reads `{ CCR: 507, ADR: 227, BEH: 877, INV: 462 }`, so this block is the last one reserved, and it is reserved.
  - Never run `node scripts/next-id.mjs`.
  - Pass `--date 2026-12-02` (or the real edit date) to `scripts/spec-revise.mjs`.
  - ADR-QD-227's Document ID is `QADI-ADR-227` (gate 10, `check-adr-index`).
- **D-03 (WX-06):** Nothing moves, so there is nothing to characterise. A rejection adds no check to the repo, so nothing has to be shown failing once.
  - Plan 1's evidence re-check (D-15) is a planning step, not a repo check.
  - `pnpm check:pr < /dev/null` is green at the phase end (WX-01). It runs `pnpm circular`, and its "No circular dependency found" line is quoted as the record that `ScopedLeaf.ts` is still a leaf.
- **D-04:** Every commit ends with exactly one trailer, `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. `gsd-tools query commit` writes no trailer, so amend and check with `git log -1 --format=%(trailers)`.
  - WX-07 holds trivially, since no shipped source, test title or BDD scenario changes. Spec prose may cite ADR, CCR and ARCH ids as it always does.
- **D-05 (constraints that are findings):** no new file anywhere under `packages/`, and no barrel, `exports` or `spec/overview.md` change. Nothing from WX-04's list can be added, because no source is edited.

### Area 1: Gather or reject (SCOPE-01)

- **D-06: reject. Decided autonomously, 2026-12-02, on the evidence in D-07..D-10.** The phase closes as a recorded rejection: ADR-QD-227, "The resource-scoped read stays where it is" (wording at Claude's discretion). It has no code change.
  - Weighed honestly against "complete over simple": the owner's preference favours the design that leaves Qadi cleanest, not the one with fewer edits.
  - A gather here would add indirection (a generic judgement over five per-port callbacks, or a new module above the ports) while deleting about 4 duplicated lines and no test (D-08).
  - It would also break two standing properties: `ScopedLeaf.ts` stays a leaf (ADR-QD-203 item 7, ADR-QD-211), and each fixture judgement sits beside the module-private lookup its layer reads (ADR-QD-189 decisions 2-3).
  - A gather that adds indirection without removing duplication is not the more complete design, so the rejection is the cleaner outcome for the codebase as it is.
  - D6's "speculative" and the review's own test (no new scoped port planned, D-10) point the same way. They are corroboration, not the reason.

- **D-07: the evidence ledger at `de5b290d`.** These are the four facts the goal names, where each lives today, and how many copies exist.

  | Fact | Where it is written | Copies | Who reads it |
  |---|---|---|---|
  | Scope predicate | `ScopedLeaf.ts:53` `isResourceScoped` (`scope !== "Any"`) | **1** (+1 narrowing guard, below) | `ScopedLeaf.ts:78, 112`; `PortAccess.ts:312, 322` (`scopedCall` `resourceScoped`) |
  | Narrowing guard | `PortAccess.ts:573, 576` `AnyActedLeaf` / `isAnyActedLeaf` (`scope === "Any"`) | 1 restatement of the negation | `Predicate.ts:38-39, 409, 484` (`toPredicate` plans only an `Any` acted leaf); equivalence pinned by `ClosedUnionReaders.test.ts:277-290` |
  | Id per scope (request) | `ScopedLeaf.ts:75-78` `scopedResourceIdOf` | **1** | `DecisionHistory.ts:216` (`askedActed`), `SignatureHistory.ts:183` (`signatureAsks`); `RelationshipResolver.ts:236` uses `resourceIdOf` (row `Always`, no `Any` scope) |
  | Id check + `MissingResourceId` | `ScopedLeaf.ts:94-117` `requireResourceId` | **1** | `PortAccess.ts:375` (`readScoped`), `DecisionHistory.ts:480`, `SignatureHistory.ts:512` |
  | Name the error carries | `ScopedName.leafName` (`PortDescription.ts:166`), one per scoped description: `DecisionHistory.ts:343`, `SignatureHistory.ts:347`, `RelationshipResolver.ts:374` | 1 per port, by design (ADR-QD-211) | `requireResourceId` |
  | Live read (route) | `PortAccess.ts:359-386` `readScoped`, over `scopedCall` (`308-324`) typed from `LEAF_NEEDS` rows (`LeafNeeds.ts:98, 110-118, 179-184`) through `ScopedLeafTag`/`ScopedPort`/`ScopedCall` (`PortAccess.ts:222-305`) | **1** for all three ports | `LEAF_READS` entries (`actedLeafRead` `594-598`, and the relationship and signature entries) |
  | `Any`/`Resource` choice in the span | `DecisionHistory.ts:183` and `SignatureHistory.ts:142` `query.resourceId === undefined ? "Any" : "Resource"`; span schema `Schema.Literals(["Any", "Resource"])` at `DecisionHistory.ts:165`, `SignatureHistory.ts:123`; `readScoped`'s override `scope: "Resource"` at `PortAccess.ts:379` | **2 + 2 lines**, plus `Policy.ts:79` `HistoryScope` (the policy schema, a different fact) | each port's `pose` (a description fact, ADR-QD-109/203) |
  | Fixture judgement | `DecisionHistory.ts:454-485` `actedOutcomeFromEvents` (32 lines); `SignatureHistory.ts:492-517` `signatureOutcomeFromSignatures` (26 lines); none for relationships | 2, sharing a 4-step order (guarded members, guarded `asks`, `requireResourceId`, lookup and row) | `Remedies.ts` (devtools), public (`index.ts:84, 572`) |

  - `ScopedLeaf.ts` is 117 lines. It imports `Errors.ts`, `Resource.ts`, and types from `Identity.ts` and `PortDescription.ts`. It is imported by `DecisionHistory.ts`, `SignatureHistory.ts`, `PortAccess.ts` and `Explanation.ts`.
  - `PortAccess.ts:218-386` is 169 lines. Most of it is doc comment, and the rest is the derived types that make a reclassified leaf a compile error (ADR-QD-203 item 6).

- **D-08: what a gather would delete and add (forecast ledger).**
  - **Delete:** the two span ternaries and the two span literal declarations, about 4 lines, and `isAnyActedLeaf`'s 1-line body if it became `!isResourceScoped(leaf)`. The two judgements' shared step order would save about 6 lines each, if written once.
  - **Add:** one of the shapes in D-11 (i)-(iii). Each adds a generic over at least five per-port parameters, or a new module, plus exported package-private lookups.
  - **Agreement tests deleted:** **none**. `DecisionHistory.test.ts:337` ("answers as askActed over the fixture layer does, on every case of the product", 136 cases), `SignatureHistory.test.ts:466` (the signature twin, 1168 cases) and `LeafRowAgreement.test.ts:292-386` compare a pure `Result` judgement with the `Effect` read over the fixture layer. Those stay two executions under any gather. One is synchronous for `WhatIf`'s `derive`; the other runs `readScoped`, the span and the layer. ADR-QD-189 lists the first two by title as what enforces its decision 2.
  - **Net:** roughly 4-16 lines deleted against a larger addition, and no test deleted. The criterion "a gather that adds indirection without removing duplication is not more complete" applies.

- **D-09: the review's premises, re-checked.**
  - (a) **"The scoped route is written twice."** Only partly. The request (`asks`), the id rule (`scopedResourceIdOf`) and the id check (`requireResourceId`) are written once and called by both the read and the judgements. That was ADR-QD-134, then ADR-QD-203 item 7, then ADR-QD-211, each of which already gathered a piece. What differs is the execution: an `Effect` port call under a span versus a pure fixture lookup. ADR-QD-189 kept that difference on purpose, rejecting "evaluate the one leaf through `fixturePortsLayer` from the remedy table".
  - (b) **"Agreement tests exist only to keep the copies in step."** No. They hold Remedies' answer equal to the evaluator's over the same rows (ADR-QD-189, "What enforces it"). That property survives every gather. See D-08.
  - (c) **"`isAnyActedLeaf = ¬isResourceScoped` is held only by a test."** Corrected: `isAnyActedLeaf` has a production reader, `Predicate.ts:484`, as the type guard that narrows to `AnyActedLeaf` for the `AskActed` plan (`Predicate.ts:409`). Only its *equivalence* with `isResourceScoped` is held by a test (`ClosedUnionReaders.test.ts:277`, "a leaf scope test is one test: isAnyActedLeaf is the negation of isResourceScoped (ADR-QD-213)"). `isResourceScoped` returns `boolean` and cannot narrow, which is why the guard exists.
  - (d) **"`ScopedLeaf.ts` is already cycle-free."** True, and only because it imports no port module and no registry. `readScoped` needs `readPort` and `annotateQuestion` (PortAccess-private values), and `scopedCall`'s type needs `PortTypes`/`DescriptionOf` (the registry, whose module value-imports all five port modules) and `LEAF_NEEDS` (`LeafNeeds.ts`, which value-imports `DecisionHistory.ts` for `ACTED_ROWS`).
    - The port modules value-import `ScopedLeaf.ts`, so owning the live read closes `ScopedLeaf.ts → (Ports/LeafNeeds) → DecisionHistory.ts → ScopedLeaf.ts`.
    - `pnpm circular` is `madge --circular --extensions ts,tsx packages/*/src` with no `.madgerc`. `detective-typescript@14.1.2` defaults `skipTypeImports` to false, so an `import type` edge counts too.
    - This is the cycle ADR-QD-203 item 7 and ADR-QD-211 name as the reason the judgements call `requireResourceId` from the port modules.
  - (e) **"No export changes."** The judgements are public names declared in the port modules. Moving them elsewhere would change the module their barrel group names, and AGENTS.md §9's named barrel would move a line. That is not Breaking by name, but it is a public-surface edit the roadmap did not foresee.

- **D-10: the roadmap's test, weighed.** Is a new scoped port planned? **No.**
  - Checked: `.planning/ROADMAP.md`, `.planning/PROJECT.md`, `.planning/MILESTONE-CONTEXT.md`, `.planning/MILESTONE-CONTEXT.devtools.md` and `.planning/STATE.md` name none. The only "scoped" items are past phases (22, 37, 87) and this one.
  - The registry is closed at five ports, of which three are scoped (`ScopedPort` derived, ADR-QD-203 item 6).
  - If a fourth scoped port is ever added, the derived types already make the compiler ask for its `scopedCall` row, its `ScopedName` and its `asks`. That is where a gather would earn its keep, so it is deferred to that phase.
  - "Speculative" stands as the review labelled it: no defect, no failing property, and nothing a consumer can observe would change.

- **D-11: the options rejected (each is written into ADR-QD-227's "Alternatives considered").**
  - (i) **Gather everything into `ScopedLeaf.ts`: the live read, both judgements, the `Any`/`Resource` choice and the predicate.** Rejected.
    - It needs the registry, `LEAF_NEEDS` and `readPort` in a module the port modules import, which closes a madge cycle (D-09 d). Breaking the cycle means the port modules stop importing `ScopedLeaf.ts`, which moves `requireResourceId` and `scopedResourceIdOf` out to a new leaf. That is a rename of today's arrangement, not a gather.
    - It also reopens ADR-QD-203's routing, which needs a new bench run (ADR-QD-203 line 324).
  - (ii) **A new module above the ports (for example a "scoped route" module) holding `readScoped` and both judgements, with `ScopedLeaf.ts` kept as the leaf.** Rejected.
    - The judgements would leave the port modules and their module-private lookups (`actedLookup`, `signatureLookup`). Those lookups would then have to be exported package-wide, which breaks ADR-QD-189 decision 3: one module-private lookup is read by both the layer and the judgement, so they cannot answer differently.
    - The two public names would change declaring module (D-09 e).
    - ADR-QD-167 already rejected a sibling module on the leaf path.
    - The agreement tests stay (D-08), so nothing is deleted to pay for the module.
  - (iii) **A generic judgement skeleton (`judgeScoped`) in `ScopedLeaf.ts`, called by both judgements.** Rejected.
    - It is acyclic only by passing in, per port, the guarded members record, the members-refusal error, the site refusal, `asks`, the lookup with its failure, and the row. That is at least five callbacks to save about 6 lines per judgement.
    - The per-port `satisfies GuardedMembers<Parameters<typeof asks…>[0]>` chain (ADR-QD-189, ADR-QD-211) must stay per port anyway.
    - The two judgements' site refusals differ: acted carries `event`, signature carries nothing. So the skeleton would carry an optional field rule for one caller.
    - It adds indirection without removing duplication.
  - (iv) **A partial tidy that keeps the rejection.**
    - The tidy: a shared request-scope helper for the two `pose` ternaries, the span `Literals` read from `Policy.ts`'s `HistoryScope`, and `isAnyActedLeaf`'s body reading `!isResourceScoped`.
    - Rejected for this phase. Roadmap success criterion 1 fixes a recorded rejection as "no code change".
    - The `pose` projection is each description's own per-port fact (ADR-QD-109's `pose`/`disclose`, ADR-QD-203), and it states the *request's* scope (id present or not), not the leaf's, so it is not the predicate restated.
    - Re-pointing the span literals at the policy schema couples a tracer-facing span vocabulary to the policy codec.
    - The guard's body is already pinned equal to the predicate by a test.
    - Listed under Deferred for a phase that next touches these spans.
  - (v) **A probe or bench before deciding, as Phase 113 did.** Rejected. The question is structural: imports, line counts and which ADRs stand. A runtime probe cannot change its answer, and a bench measures a change this phase does not make.
  - (vi) **Gather only the relationship port's route.** Rejected as moot. The relationship port has no fixture judgement and no `Any` scope (`LEAF_NEEDS` row `Always`). Its whole scoped route is already `readScoped`'s `AlwaysCall` row (`PortAccess.ts:314-317`).

### Area 2: The records (SCOPE-01, SCOPE-03)

- **D-12: ADR-QD-227, "The resource-scoped read stays where it is" (wording at Claude's discretion).** `spec/decisions/227-<slug>.md`, Revision 1.0, Effective Date 2026-12-02. Status: "Accepted — re-checks ADR-QD-203 item 6 and ADR-QD-211; ADR-QD-189 and ADR-QD-134 stand".
  - **Context:** the review's candidate 6, quoted, and its own test.
  - **Decision:** not gathered, and decided at the discuss step, not by a probe.
  - **Evidence:** D-07's ledger re-verified at the base (file:line as found there), D-08's delete/add forecast, and D-09's five premises.
  - **Alternatives considered:** D-11 (i)-(vi), each with its reason.
  - **Consequences:**
    - nothing in code;
    - the three ADRs stand;
    - the condition under which the gather becomes worth raising, a fourth scoped port, is named together with what that phase should do first: a scratch-clone `pnpm circular` and `tsc -b` per candidate, as ADR-QD-203's spike did, and ADR-QD-203's bench gate if the routing moves.
  - **Enforcement:** none new. `pnpm circular` (in `check:pr`) holds that `ScopedLeaf.ts` stays a leaf. `ClosedUnionReaders.test.ts:277` holds the guard's equivalence. The agreement tests D-08 names hold the judgement equal to the read.
  - Cite ADR-QD-051, 109, 134, 163, 167, 189, 203, 211 and 213.
  - Add the `spec/decisions/index.yaml` entry.
- **D-13: dated notes on the three ADRs (SCOPE-03: "amended or cited as standing", and both are done).** Each note reads "(2026-12-02, ADR-QD-227, CCR-QD-507)", says the decision was re-checked and stands, and gives one sentence of why. Each ADR's revision is bumped with `spec-revise --date 2026-12-02`, and no decision text changes.
  - **ADR-QD-203** (1.1 → 1.2): a note under item 6 (or under the reopening rule beside the 2026-11-29 note): the derived `ScopedPort`/`scopedCall` and the one `readScoped` stand; the gather into `ScopedLeaf.ts` was considered and rejected; the routing is not reopened and the bench gate of record is unchanged.
  - **ADR-QD-211** (1.0 → 1.1): a note under "`requireResourceId` takes the naming fact": the per-port `ScopedName` and `ScopedLeaf.ts`'s leaf status stand; the rejected "entry in `scopedCall`" reason (a cycle through the port modules) still holds and is the reason D-11 (i) fails.
  - **ADR-QD-189** (1.11 → 1.12): a note under decision 3: the judgements stay beside their module-private lookups and their agreement tests stay; a gather would have exported the lookups.
  - ADR-QD-134 is cited in ADR-QD-227 without a note, since its one-read rule is untouched. The same goes for ADR-QD-213, whose `"Any"`-only-wide rule is untouched.
- **D-14: the other records.**
  - **`spec/README.md`:** a Document History entry and the **CCR-QD-507** row:
    - "ARCH-152: the resource-scoped read is not gathered into `ScopedLeaf.ts` (ADR-QD-227); ADR-QD-203, ADR-QD-211 and ADR-QD-189 noted as standing; no code change";
    - "Unused: BEH-QD-873, BEH-QD-874, BEH-QD-875, BEH-QD-876, BEH-QD-877, INV-QD-461, INV-QD-462".
    - ADR-QD-227 and ARCH-152 are used.
  - **`spec/traceability.md`:** one ADR-QD-227 row in the ADR table (the ADR-QD-226 row at line 701 is the model). No test row, because no test is added.
  - **No BEH, INV, behaviour-doc or invariant edit.** No observable behaviour or invariant changes. Spending a BEH number on "the read is not gathered" would number a decision, not a behaviour; Phase 113 rejected the same thing (113 D-17).
  - **`.planning/REQUIREMENTS.md`, at the close:** SCOPE-01 and SCOPE-03 complete; SCOPE-02 "Superseded (ADR-QD-227: the scoped route stays where it is; recorded rejection)". The traceability table rows match.
  - **No changeset**, because no package changes. **No mutation, coverage or bench run** (WX-05 vacuous; D-03).
- **D-15: the plan list. One plan; the phase ends at its records plan, as the roadmap's planning note says.**
  - **114-01, the records.** Spec and planning files only.
    1. **Record the phase base.** It is the parent of 114-01's first commit.
    2. **Re-verify D-07 at the base** with `/usr/bin/grep -n` commands, and quote their output in the summary. The ledger rows to check:
       - `isResourceScoped`, `scopedResourceIdOf` and `requireResourceId` in `ScopedLeaf.ts`, and every call site of each;
       - `readScoped` and `scopedCall`;
       - the two ternaries and two literals;
       - the two judgements;
       - the `isAnyActedLeaf` reader in `Predicate.ts`;
       - the three agreement titles;
       - the importers of `ScopedLeaf.ts`;
       - the port modules' value import of `ScopedLeaf.ts`.
    3. **Stop condition:** stop and return to discuss if the base shows any of:
       - a fourth scoped port;
       - a third fixture judgement;
       - `readScoped` written twice;
       - `ScopedLeaf.ts` importing a port module;
       - an agreement test that compares two copies of one pure function.

       Line drift alone is not a stop.
    4. **Write the records:** ADR-QD-227, the three notes, `index.yaml`, traceability and the CCR row.
    5. **Run `pnpm check:pr < /dev/null`** and quote the gate 10, 11, 12, 13 and `circular` lines.
    6. **At the close,** verify that `git diff <base> -- packages scripts AGENTS.md .changeset 'stryker*.mjs' spec/overview.md spec/behaviors spec/invariants.md` is empty, and write `114-CLOSE.md` with that empty diff as its evidence.
  - The phase-close bookkeeping (REQUIREMENTS, ROADMAP, PROJECT, STATE) follows the orchestrator's usual close, not a source plan.
  - Rejected: a separate evidence plan before the records. It would be a read-only plan with no artifact the records plan does not already quote.

### Area 3: Verdicts

- **D-16: Breaking verdict: not Breaking.** No package changes: no export, type, span, metric, wire byte or behaviour moves. No changeset and no upgrade-guide entry. Rejected: a patch changeset "for the record". Changeset policy gives none to a change with no package edit.
- **D-17: budgets unchanged.** `UNTRACED_BUDGET`, `SWITCH_BUDGET`, `PORT_DOUBLE_BUDGET`, `SPAN_KEY_LITERAL_BUDGET`, `NOT_CALLABLE_PIN_BUDGET` and every other budget and AGENTS.md table are untouched. `node scripts/check-house-style.mjs` runs inside `check:pr` and is expected unchanged.
- **D-18: surface unchanged.** `node scripts/surface-diff.mjs` is not needed, because no `src` file changes. If the planner wants a number for the close, 954 at Phase 113's close is the reference.

## Owner approvals needed (orchestrator asks once)

**None.** The phase closes as a recorded rejection with no code change. It moves no characterisation, RED test or existing test expectation, and adds no test. WX-06's amendment clause has nothing to apply to.

If the D-15 stop condition fires and the decision is reopened, the reopened discuss step lists its own forecast moves. The likely candidates would be the `ClosedUnionReaders.test.ts:277` describe, if `isAnyActedLeaf` were removed, and `FixtureJudgementMembers.tst.ts`, if the judgements' members moved. None is forecast now.

### Claude's Discretion

- The wording of ADR-QD-227's title, slug and prose, of the three dated notes and of the CCR row, within D-12..D-14.
- Where exactly each dated note sits inside its ADR (under the decision it re-checks, or beside an existing dated note).
- The grep commands plan 1 uses to re-verify D-07, provided each ledger row is checked and quoted.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `scripts/spec-revise.mjs` bumps an ADR's revision and Change History; pass `--date 2026-12-02`.
- `spec/decisions/226-the-seeds-standing-and-the-registrys-subject-record-stay-two.md` is the model for a recorded-decision ADR: Context, Decision, Evidence, Alternatives, Consequences, and what enforces it. Commit `77dbaf85` (113-05) is the model for the records diff: `spec/README.md`, the ADR, `index.yaml` and `traceability.md`.
- ADR-QD-203's "The spike: each candidate, measured" table is the method a future reopening should use: a scratch clone, `pnpm circular` and `tsc -b` per candidate.

### Established Patterns
- A speculative candidate may close as a recorded rejection with an ADR and a CCR whose row names every unused reservation (`_WAVE18-CONTEXT.md` D6, WX-02; Phase 113 Branch N is the precedent).
- Superseded requirements are marked at the close, citing the ADR (Phase 113: SADM-02/03).
- The scoped route has been gathered three times already, one piece at a time:
  - ADR-QD-134 (ARCH-70): one `readScoped`, and `asks` on the description;
  - ADR-QD-203 items 6-7 (ARCH-137): `ScopedPort` derived from the rows, and the route typed by the row;
  - ADR-QD-211 (ARCH-145): the name on the description, and `requireResourceId` taking it.

  This phase's ledger (D-07) is what those left: only per-port facts and two interpreters that ADR-QD-189 keeps apart on purpose.

### Integration Points
- `spec/decisions/227-*.md` (new);
- `spec/decisions/203-*.md`, `211-*.md` and `189-*.md` (dated notes);
- `spec/decisions/index.yaml`;
- `spec/traceability.md`;
- `spec/README.md` (Document History and the CCR-QD-507 row);
- `.planning/REQUIREMENTS.md` (at the close).

Nothing else.

</code_context>

<specifics>
## Specific Ideas

- **The review's diagram counted seven files for "one concept".** Most of those files hold a per-port fact by design:
  - `PortDescription.ts`'s `ScopedName` and each description's `leafName` (ADR-QD-211);
  - `LeafNeeds.ts`'s `resourceId` column (ADR-QD-163/203);
  - each port's `pose` (ADR-QD-109).

  A per-port fact held per port is not duplication. The concept's shared logic already lives in `ScopedLeaf.ts`, 117 lines, and in `readScoped`, 28 lines.
- **What is left are two interpreters, not two copies.** The fixture judgements and the live read run the same request, the same id check and the same lookup (the fixture layer's), in two executions. ADR-QD-189 chose those executions: synchronous for Remedies, and traced through the port for the evaluator. The agreement tests are what make that choice safe, so they are the cost of a deliberate decision, not a symptom of an accidental one.
- **One premise of the review was wrong as worded.** `isAnyActedLeaf` has a production reader. What a test holds is its equivalence with `isResourceScoped`. ADR-QD-227 records the correction so a future reading does not repeat it.

</specifics>

<deferred>
## Deferred Ideas

- **The gather itself, if a fourth scoped port is planned** (the review's own test). That phase starts from ADR-QD-227's Consequences:
  - a scratch-clone spike of D-11 (i)-(iii) with `pnpm circular` and `tsc -b`;
  - ADR-QD-203's bench gate if `readScoped` moves;
  - a characterisation of the live read and the fixture judgement under `Any` and `Resource`, written on its base.
- **The partial tidy, D-11 (iv), for whichever phase next touches the history or signature span:** a shared request-scope projection for the two `pose` ternaries, the two span `Literals` declarations, and `isAnyActedLeaf` reading `!isResourceScoped` by source. Each is a 1-line change with span goldens to re-run (`EvaluationSpan.contract.test.ts`, `PortSpan.test.ts`), and none is worth a phase alone.
- Retitling `ClosedUnionReaders.test.ts:277`'s describe, which carries "(ADR-QD-213)". It predates WX-07, and this phase edits no test.

</deferred>
