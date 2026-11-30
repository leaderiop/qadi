---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
verified: 2026-11-30T07:59:17Z
status: passed
score: 9/9 must-haves verified
covered_files:
  - ".changeset/core-missing-resource-name-stated-once.md"
  - ".changeset/http-missing-resource-id-relation-optional.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-01-PLAN.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-01-SUMMARY.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-02-PLAN.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-02-SUMMARY.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-03-PLAN.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-03-SUMMARY.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-04-PLAN.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-04-SUMMARY.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-05-PLAN.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-05-SUMMARY.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-06-PLAN.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-06-SUMMARY.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-07-PLAN.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-07-SUMMARY.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-08-PLAN.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-08-SUMMARY.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-09-PLAN.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-09-SUMMARY.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-10-PLAN.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-10-SUMMARY.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-11-PLAN.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-11-SUMMARY.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-12-PLAN.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-12-SUMMARY.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-13-PLAN.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-13-SUMMARY.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-14-PLAN.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-14-SUMMARY.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-15-PLAN.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-15-SUMMARY.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-16-PLAN.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-16-SUMMARY.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-17-PLAN.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-17-SUMMARY.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-18-PLAN.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-18-SUMMARY.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-19-PLAN.md"
  - ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-19-SUMMARY.md"
  - "AGENTS.md"
  - "apps/website/src/content/docs/docs/reference/upgrading.md"
  - "packages/core/src/DecisionHistory.ts"
  - "packages/core/src/Errors.ts"
  - "packages/core/src/PortAccess.ts"
  - "packages/core/src/PortDescription.ts"
  - "packages/core/src/Predicate.ts"
  - "packages/core/src/RelationshipResolver.ts"
  - "packages/core/src/ScopedLeaf.ts"
  - "packages/core/src/SignatureHistory.ts"
  - "packages/core/src/Walk.ts"
  - "packages/core/test/LeafReadUnion.tst.ts"
  - "packages/core/test/MissingResourceName.test.ts"
  - "packages/core/test/PortAccess.test.ts"
  - "packages/core/test/PortAccess.tst.ts"
  - "packages/http/test/MissingResourceIdBody.test.ts"
  - "scripts/check-house-style.mjs"
  - "scripts/check-package-install.mjs"
  - "spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md"
covered_digest: "v4:sha256:02c8c8e48900e4a62043e55e830ba4d146c7b8198cff8255397dcf186c8fa91c"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 9/9
  previous_head: c84fc705
  head: f8a95067
  reason: "stale: later phase 99 commits changed covered files"
  files_moved:
    - "apps/website/src/content/docs/docs/reference/upgrading.md"
    - "packages/core/src/DecisionHistory.ts"
    - "packages/core/src/SignatureHistory.ts"
    - "scripts/check-package-install.mjs"
  gaps_closed: []
  gaps_remaining: []
  regressions: []
---

# Phase 98: One leaf read keyed by leaf tag — Verification Report

**Phase Goal:** One leaf read keyed by leaf tag and derived from the port descriptions' `asks` either lands, keeping every port read traced and every read's typing and passing the benchmark gate, or the full unification closes as a recorded rejection with the measurement attached; either way the missing-resource name is stated once per port.
**Verified:** 2026-11-29 (HEAD `c84fc705`, phase base `1e791b03`); re-verified 2026-11-30T07:59:17Z at HEAD `f8a95067`
**Status:** passed
**Re-verification:** Yes. The report was stale because phase 99 commits changed four covered files. Every truth still holds at HEAD; see "Re-verification at HEAD f8a95067" below.

98-CONTEXT.md's orchestrator review corrects two roadmap lines. Phase 98 does have a live defect: a non-string leaf name made a read die or a judgement throw. And the phase is Breaking: `MissingResourceId.relation` is now `Schema.optional`. Both corrections are applied here.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | (SC1, LREAD-01) The bench pre-registration came before any number. It holds the workloads, including the new `HasCustom` and acted-overload workloads, the noise rule and the patch SHAs. Both runs used `ab.sh`/`analyze.mjs`. | ✓ VERIFIED | `Evaluate.bench.ts` has 41 `bench(` calls, and `bench/workloads.txt` has 41 lines. `shasum` of `slice.patch` and `keyed-read.patch` equals their `.sha256` sidecars. `98-check.mjs close` (its `bench` mode checks commit order, metas and the held bench file) exits 0. |
| 2 | (SC2, LREAD-02) The verdict decides the phase. It is `lands`, and the five per-port reads are gone. Every leaf now reads through `LEAF_READS`/`readLeaf`, from `Walk.ts` and `Predicate.ts`. | ✓ VERIFIED | `analysis-slice.txt` ends `# gate: pass` (geomean −0.05, worst 3.4). `analysis-keyed.txt` ends `# gate: pass` (geomean 0.52, worst 4.7). A word-grep for `readAttribute\|askActed\|askRelationship\|askCustom\|askSignature` finds no match in any `packages/*/src`. `Walk.ts` calls `readLeaf` at :182, :240, :257, :275 and :338, and `Predicate.ts` at :587 and :591. |
| 3 | Each scoped and custom entry is its port's own `Effect.fn(span)`. The attribute entry keeps its spanless subject hit. | ✓ VERIFIED | `leafRead` = `Effect.fn(d.span)(…)`, and every entry is built at module scope (`PortAccess.ts` `LEAF_READS`, `actedLeafRead`, `resolveAttribute`). `HasAttribute` checks `isOwnKey` before it calls `resolveAttribute`. Behaviour tests pass: `Evaluate.test.ts` "an attribute the subject carries emits no span", the same title in `Predicate.test.ts`, and PortAccess.test.ts's local-vs-served span table and readAttribute block. The targeted run had 10 files and 995 tests, all passing. |
| 4 | The typing holds. An `Any`-scoped acted read cannot fail with `MissingResourceId`. Relationship, custom and signature leaves admit no `"toPredicate"`, including when a leaf is typed as a union. | ✓ VERIFIED | `PortAccess.tst.ts` has `toBe` pins for every result type, the `AnyActedLeaf` one included, plus 3 translator-refusal negative pins, each with a positive twin. `LeafReadUnion.tst.ts` pins the union and the union-tag object. `AdmittedBy`/`RefusedByTag` distribute over the tag. `node scripts/run-tstyche.mjs` exits 0 in both passes: 88 files, 495 tests. |
| 5 | No `fnUntraced` or `switch` was added, and the budgets agree with AGENTS.md. | ✓ VERIFIED | A grep of the added src lines finds no `as`/`switch`/`fnUntraced`/`any`/`async`/module `let`. `check-house-style.mjs` exits 0 ("3 declared switch(es)"). `NOT_CALLABLE_PIN_BUDGET` is `PortAccess.tst.ts` 6→9 (`8434de02`, with AGENTS.md) and `LeafReadUnion.tst.ts` 2 (`cfb3b402`/`b1bd7a37`, each with AGENTS.md). No `PORT_DOUBLE_BUDGET` or `SPAN_KEY_LITERAL_BUDGET` value moved. |
| 6 | (SC3, LREAD-03) The `MissingResourceId` name is stated once per port, as `leafName`. `relation` is not renamed: it is optional and absent for a non-string name. The http body and gate 14 agree. | ✓ VERIFIED | `ScopedName.leafName` is declared at `PortDescription.ts:162`. It is stated once on each of `decisionHistoryPort:330`, `relationshipResolverPort:374` and `signatureHistoryPort:331`. `requireResourceId(…, named, leaf)` calls it only on failure, and every caller passes the description. `Errors.ts:116` reads `relation: Schema.optional(Schema.String)`, with `isName = Schema.is(Schema.String)`. `MissingResourceName.test.ts` covers reads, judgements and evaluate with `hasOwn` checks. `MissingResourceIdBody.test.ts` passes (body `{ _tag }` only, 500). `check-package-install.mjs` compiles `Extract<…["relation"], undefined>` and `hasOwn(bare, "relation") === false`. |
| 7 | (SC4, LREAD-04) Every former per-read test survives as a row with its own literal expectations. | ✓ VERIFIED | `98-check.mjs rows --close` reports "682 base titles of 16 files, each with its fate, every assertion and literal kept or named, none open in a changed file". Spot check: the five per-port defect `it`s became rows of "a read's defect error is its port description's", each with a literal `deepStrictEqual` against `<port>.defect(...)`. |
| 8 | (SC5, LREAD-05) ADR-QD-211 records the verdict. ADR-QD-203, 109, 134 and 189 are amended. The changesets, the guide and the overview agree. | ✓ VERIFIED | `211-one-leaf-read-keyed-by-leaf-tag.md` holds both `# gate:` records verbatim and `verdict: lands`. Each of 109/134/189/203 has a dated 2026-11-29 note, a revision bump and an `index.yaml` status. Two **Breaking** minor changesets exist (core, http). `upgrading.md` gains `## 0.13: MissingResourceId may omit relation`, with a compiled fence. `spec/overview.md` is unchanged: no export was added or removed, and api-surface is 946. BEH-QD-826..830, INV-QD-441/442, CCR-QD-490 and ARCH-145 are all present in the spec registers. |
| 9 | (WX-01) The merge gate is green at HEAD, and the phase's own judges pass. | ✓ VERIFIED | The orchestrator reported `pnpm check:pr` exit 0. Re-run here: house-style 0, tstyche 0, `pnpm circular` 244 files with no cycle, targeted vitest 995/995, `98-check.mjs close` "27 checks pass on one HEAD", earlier-checks "139 runs, all match their rows". |

**Score:** 9/9 truths verified (0 present, behavior-unverified)

The evidence column above is the initial verification at `c84fc705`. The results at HEAD `f8a95067`, with current line numbers, are in the next section.

## Re-verification at HEAD f8a95067

`verification.status` read this phase as stale. Phase 99 commits changed four covered files after `c84fc705`:

| Covered file | Later commits (`git log c84fc705..HEAD -- <file>`) |
|--------------|-----------------------------------------------------|
| `packages/core/src/DecisionHistory.ts` | `c07ac920` fix(99): make each guarded read of a judgement carry every member its ask reads; `2562040b` fix(99): place the compile error of an ask's unguarded read where it lands; `336c0eed` fix(99): state that the fixture asks refuse a whole leaf written inline; `fa4f4053` refactor(99-11): ask each port with the leaf members the judgement read |
| `packages/core/src/SignatureHistory.ts` | `c07ac920`, `2562040b`, `336c0eed`, `fa4f4053` (same four) |
| `scripts/check-package-install.mjs` | `fa4f4053` |
| `apps/website/src/content/docs/docs/reference/upgrading.md` | `336c0eed` |

No other covered file has changed since `c84fc705`. That includes `PortAccess.ts`, `Walk.ts`, `Predicate.ts`, `ScopedLeaf.ts`, `PortDescription.ts`, `Errors.ts`, `RelationshipResolver.ts`, AGENTS.md, `check-house-style.mjs`, ADR-QD-211, both phase-98 changesets and the covered tests. Under `packages/*/test` and `packages/core/bench`, the only change since then is a new file, `FixtureJudgementMembers.tst.ts` (96 lines added). No test was deleted.

**What phase 99 changed:** the acted and signature asks, and the `ScopedName` of their two ports, now take a `Pick` of the leaf's members (`event | scope`, or `meaning | signerRole | scope`) where they took the whole leaf. The two fixture judgements now ask with their guarded `members` record and no longer build a `read` copy with `_tag` restated. `check-package-install.mjs` gains two consumer asserts that use the `Pick` form. `upgrading.md` gains a `## 0.13: the acted and signature asks take the members they read` section (ADR-QD-212). None of this touches the keyed read's runtime path. `PortAccess.ts` is unchanged, and the judgements are off the evaluation path.

| # | Truth | At HEAD | How it was checked |
|---|-------|---------|--------------------|
| 1 | Bench pre-registration before any number | ✓ holds | `Evaluate.bench.ts` still has 41 `bench(` calls, and `workloads.txt` still has 41 lines. The sha256 of all three patches (`slice`, `keyed-read`, `keyed-read-tests`) equals its sidecar. No bench file changed since `c84fc705`. `98-check.mjs close` was not re-run, per the re-verification brief. |
| 2 | Verdict `lands`; the five per-port reads are gone; every leaf reads through `readLeaf` | ✓ holds | Both analyses still end `# gate: pass`. A word-grep for the five deleted names in `packages/*/src` finds nothing. `readLeaf` is still called at `Walk.ts:182/240/257/275/338` and `Predicate.ts:587/591`. |
| 3 | Scoped and custom entries are their port's `Effect.fn(span)`; the attribute hit stays spanless | ✓ holds | `PortAccess.ts` is unchanged since `c84fc705`. The span tests pass in the targeted vitest run: core `MissingResourceName`, `PortAccess`, `Evaluate`, `Predicate`, `DecisionHistory`, `SignatureHistory` and `SinkCodec`, 7 files, 981/981. |
| 4 | Typing: `Any` acted read cannot fail with `MissingResourceId`; no `"toPredicate"` for relationship, custom or signature leaves, unions included | ✓ holds | `node scripts/run-tstyche.mjs` exits 0. The two passes are 90 files with 507 tests (+1 skipped) and 90 files with 506 tests (+2 skipped), and `PortAccess.tst.ts` and `LeafReadUnion.tst.ts` pass in both. |
| 5 | No `fnUntraced` or `switch` added; budgets agree with AGENTS.md | ✓ holds | `node scripts/check-house-style.mjs` exits 0: "667 file(s) clean (3 declared switch(es), 90 type-test file(s))". The phase-99 diff of the covered src adds only `Pick` types, `satisfies GuardedMembers<…>` and doc comments. It adds no `as`, `switch`, `fnUntraced` or `any`. |
| 6 | `MissingResourceId` name stated once per port as `leafName`; `relation` optional, not renamed; http body and gate 14 agree | ✓ holds | `leafName` is declared at `PortDescription.ts:163` and stated once per port at `DecisionHistory.ts:343` (`leaf.event`), `RelationshipResolver.ts:374` (`leaf.relation`) and `SignatureHistory.ts:347` (`leaf.meaning`). It is now typed over the `Pick` of the members it reads. `requireResourceId` (`ScopedLeaf.ts:89-90`) calls it only on failure and sets `relation` only for a string. Its callers are `PortAccess.ts:375`, `DecisionHistory.ts:480` and `SignatureHistory.ts:512`, and each passes its port description. `Errors.ts:116` still reads `relation: Schema.optional(Schema.String)`. `check-package-install.mjs:800/805` still compile the `Extract<…["relation"], undefined>` and `hasOwn(bare, "relation") === false` checks. `MissingResourceName.test.ts` passes, and so does `http MissingResourceIdBody.test.ts` (1/1). |
| 7 | Every former per-read test survives as a row | ✓ holds | No test file under `packages/core/test` or `packages/http/test` changed or was deleted since `c84fc705`; the only change is one new `.tst.ts`. The row ledger the close judge certified is therefore intact. `rows --close` was not re-run, per the brief. |
| 8 | ADR-QD-211, the amendments, the changesets and the guide agree | ✓ holds | ADR-QD-211 and both phase-98 changesets are unchanged. `upgrading.md:1513` still has `## 0.13: MissingResourceId may omit relation`. The new phase-99 section sits after it and cites ADR-QD-212. It does not contradict phase 98: `relation` stays optional, and `leafName` stays one per port. |
| 9 | The merge gate is green, and the phase's judges pass | ✓ holds (targeted) | At HEAD: house-style exit 0, tstyche exit 0 in both passes, targeted vitest 982/982 (core 981, http 1). `pnpm check:pr`, `pnpm circular` and `98-check.mjs close` were not re-run here: the re-verification brief allows targeted read-only runs only. |

**Earlier info findings, at HEAD:** the two equivalent-mutant rows (`DecisionHistory.ts:457` and `SignatureHistory.ts:492`, which restated `_tag`) are **resolved**. Phase 99 (`fa4f4053`, `c07ac920`) removed the `read` copy, and `_tag: "HasActed"` and `_tag: "HasSignature"` no longer appear in either file. The stale test-title and comment names of deleted reads are unchanged, and they remain info only.

**Score at HEAD:** 9/9.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `packages/core/src/PortAccess.ts` | `LEAF_READS`, `leafRead`, `readLeaf`, `AdmittedBy`/`RefusedByTag` | ✓ VERIFIED | Substantive and wired: Walk and Predicate are its only src callers. The implementation signature indexes `LEAF_READS[tag]` with no `as`. |
| `packages/core/src/ScopedLeaf.ts` | `requireResourceId(scoped, id, named, leaf)` | ✓ VERIFIED | Lazy `leafName` and `isName` guard. Called from `readScoped` and both judgements. |
| `packages/core/src/PortDescription.ts` | `ScopedName<L>` | ✓ VERIFIED | Required by `readScoped`'s `d` parameter. |
| `packages/core/src/Errors.ts` | `relation` optional | ✓ VERIFIED | Not renamed. |
| Port modules (DecisionHistory, RelationshipResolver, SignatureHistory) | `leafName` stated once | ✓ VERIFIED | At `c84fc705`, the site refusal at `DecisionHistory.ts:461` read `leafName`. At HEAD it is `:473`, on the guarded `members`. |
| Tests (`MissingResourceName.test.ts`, `PortAccess.tst.ts`, `LeafReadUnion.tst.ts`, `MissingResourceIdBody.test.ts`) | Characterisation and pins | ✓ VERIFIED | All green, and green again at HEAD. |

### Key Link Verification

| From | To | Via | Status |
|------|----|-----|--------|
| `Walk.ts` (5 sites) and `Predicate.ts` (2 sites) | `readLeaf` | import from `./PortAccess.ts` | WIRED |
| `LEAF_READS` scoped entries | `readScoped` → `requireResourceId` → `d.leafName` | `leafRead(port, route)` | WIRED |
| `actedOutcomeFromEvents` / `signatureOutcomeFromSignatures` | `requireResourceId(…, <port>Port, read)` | direct call | WIRED. At HEAD the last argument is `members`, not `read`. |
| `MissingResourceId` class | `@qadi/http` `MissingResourceIdResponse` and `SinkCodec` | class is the schema (ADR-QD-060) | WIRED: http body test and SinkCodec round-trip pass |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Reads, judgements, spans, http body | `pnpm exec vitest run` on 10 targeted core and http files | 995 passed | ✓ PASS |
| Call-type pins, both `floatingEffect` passes | `node scripts/run-tstyche.mjs` | 88 files, 495 passed | ✓ PASS |
| Budgets agree with AGENTS.md | `node scripts/check-house-style.mjs` | 664 files clean | ✓ PASS |
| No cycle | `pnpm circular` | 244 files, none | ✓ PASS |
| Phase judges | `98-check.mjs close`, `rows --close` | exit 0 | ✓ PASS |
| (HEAD f8a95067) Reads, judgements, spans, codec | `pnpm exec vitest run --project core` with `MissingResourceName`, `PortAccess`, `Evaluate`, `Predicate`, `DecisionHistory`, `SignatureHistory` and `SinkCodec` | 7 files, 981 passed | ✓ PASS |
| (HEAD f8a95067) http body | `pnpm exec vitest run --project http packages/http/test/MissingResourceIdBody.test.ts` | 1 passed | ✓ PASS |
| (HEAD f8a95067) Type pins | `node scripts/run-tstyche.mjs` | exit 0; 90 files per pass | ✓ PASS |
| (HEAD f8a95067) House style | `node scripts/check-house-style.mjs` | exit 0; 667 files clean | ✓ PASS |

### Probe Execution

Step 7c: not applicable. The phase declares no `probe-*.sh`; its judges, run above, are `98-check.mjs` and `98-earlier-checks.mjs`.

### Requirements Coverage

| Requirement | Description | Status | Evidence |
|-------------|-------------|--------|----------|
| LREAD-01 | Bench pre-registration before any number | ✓ SATISFIED | Truth 1 |
| LREAD-02 | Verdict decides; landed keeps tracing, typing and the gate | ✓ SATISFIED | Truths 2–5 |
| LREAD-03 | Name stated once per port; `relation` not renamed | ✓ SATISFIED | Truth 6 |
| LREAD-04 | Rows survive; budgets move only with AGENTS.md | ✓ SATISFIED | Truths 5, 7 |
| LREAD-05 | ADR-QD-211; amendments; changeset only if code lands | ✓ SATISFIED | Truth 8 |
| WX-01..07 | Cross-cutting | ✓ SATISFIED | Truth 9, plus the house-style and forbidden-token checks |

REQUIREMENTS.md and ROADMAP.md still show LREAD-01..05 and Phase 98 as pending/unchecked. That is phase-close bookkeeping for the orchestrator, not a gap.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `packages/core/src/DecisionHistory.ts` | 457 | The guarded copy restates `_tag: "HasActed"`, which nothing reads. A StringLiteral mutant survives. | ℹ️ Info | Runtime-equivalent. It is named in `98-REVIEW-MEASURES.md`, not in `98-mutation.mjs`'s `EQUIVALENT`, and is carried to phase 99's small finds. **Resolved at HEAD `f8a95067`**: phase 99 removed the copy. |
| `packages/core/src/SignatureHistory.ts` | 492 | The same, for `_tag: "HasSignature"` | ℹ️ Info | Same as above. **Resolved at HEAD `f8a95067`.** |
| `packages/core/test/Evaluate.test.ts` | 263, 463, 555, 732 | Comments name the deleted `readAttribute`/`askRelationship`/`askSignature`/`askCustom` | ℹ️ Info | Stale prose in tests only, no behavioural effect. |
| `packages/core/test/DecisionHistory.test.ts:339`, `SignatureHistory.test.ts:382,468`, `PortAccess.test.ts` row names, `bench/Evaluate.bench.ts:148` | — | Titles, row names and comments still say `askActed`/`askSignature`/`readAttribute` | ℹ️ Info | The ledger kept these titles on purpose (D-14: rows keep their titles' meaning). They now name functions that no longer exist. |

No TBD, FIXME or XXX marker was found in the phase's src files.

### Human Verification Required

None.

### Gaps Summary

There are no gaps. The keyed read landed on a measured `lands` verdict. After the landing, the review changed `PortAccess.ts` in types only (`AdmittedBy`); its runtime is still the measured patch. The judgement edits are off the evaluation path. Every port read stays traced. The typing facts are pinned, including union-typed leaves. The missing-resource name is one `leafName` per scoped port, and the live defect is closed typed. Records, changesets and the upgrade guide agree.

The info items above are advisory: two equivalent survivors carried to phase 99, and stale names of deleted reads in test titles and comments.

At HEAD `f8a95067`, phase 99 narrowed the acted and signature asks and `leafName` to a `Pick` of the members they read. That keeps the name stated once per port and removes the two equivalent survivors. No phase-98 truth regressed.

---

_Verified: 2026-11-29T21:15:00Z; re-verified 2026-11-30T07:59:17Z at HEAD f8a95067_
_Verifier: Claude (gsd-verifier)_
