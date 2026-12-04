---
phase: QD-118-binding
plan: 10
subsystem: effect-ui-decision
tags: [effect-ui, remote-evaluation, request-resolver, batching, decisions-route, per-entry-completion]

requires:
  - phase: QD-118
    provides: plan 09's DecisionEvaluation/DecisionEvaluator shapes, decisionLayer, keyless seeds, subjectMismatchesTotal
provides:
  - "remoteEvaluation({ url }): a DecisionEvaluation<HttpClient.HttpClient>, the browser's documented choice"
  - "makeDecisionBatcher (package-private): the one grouped resolver, built once per layer build, 5 ms window, 100 per batch, string key"
  - "Per-entry completion: every row matched by id, every other path Evaluation, a reply for another subject an interrupt counted once per batch"
  - "ScriptedEndpoint fixture and the completion matrix; prototype (a) retired"
affects: [readers plan, page-state plan, hydration plan, EUI-06]

plan_head_before: 965fec54d692b3b8b3e459487887861860ba9fee
plan_head_after: 057ed6b7707c3ef1bb4ef8a0c7f00f1d5ca09448
actuals:
  tokens: 117000
  tasks: 3
  commits: 3

tech-stack:
  added: ["@qadi/http as an effect-ui devDependency (workspace link only)"]
  patterns:
    - "A grouped resolver is built in the effect an evaluation is, once per layer build, never per call"
    - "A batch's reply is read once into a closed Reading (Answered, Refused, Unread) and a hoisted Match.tagsExhaustive returns the completion for its batch"
    - "Entry.completeUnsafe is idempotent, so one Effect.ensuring after the whole batch body completes any entry still open with Evaluation"
    - "A test's fetch double decodes the posted bytes with Schema and answers from a script; no promise chain in the binding"

key-files:
  created:
    - packages/effect-ui/src/DecisionBatcher.ts
    - packages/effect-ui/test/DecisionBatcher.test.ts
    - packages/effect-ui/test/RemoteEvaluation.test.ts
    - packages/effect-ui/test/fixtures/ScriptedEndpoint.ts
  modified:
    - packages/effect-ui/package.json
    - packages/effect-ui/vitest.config.ts
    - packages/effect-ui/src/Evaluation.ts
    - packages/effect-ui/src/index.ts
    - packages/effect-ui/test/surface.test.ts
    - packages/effect-ui/test/fixtures/Policies.ts
    - pnpm-lock.yaml
    - spec/overview.md
    - spec/behaviors/35-effect-ui.md
    - spec/traceability.md
    - spec/README.md
    - .changeset/effect-ui-binding.md
  deleted:
    - packages/effect-ui/test/prototypes/ResolverWindow.test.ts

key-decisions:
  - "A batch-wide subject mismatch adds one to subjectMismatchesTotal per batch, not per entry; BEH-QD-891's completion table records it"
  - "The reply is read through HttpClientResponse.json and decodeDecisionsAnswer alone, whatever the status, so DecisionBatcher.ts holds no UNTRUSTED_DECODE_BUDGET token"
  - "Completion is total by construction: the Match returns a completion per reading and one Effect.ensuring completes any open entry with Evaluation (completeUnsafe ignores a second completion)"
  - "The window stays 5 ms: prototype (a) took the 'yes' branch, so no number is amended"

requirements-completed: [EUI-06]

coverage:
  - id: D1
    description: "Three rows asked in one render pass reach @qadi/http's real decisionsRoute as one POST and each entry gets its own verdict"
    requirement: EUI-06
    verification:
      - kind: integration
        ref: "packages/effect-ui/test/RemoteEvaluation.test.ts#three rows asked in one pass are one POST, each answered"
        status: pass
    human_judgment: false
  - id: D2
    description: "An unknown ref is not sent; a session for another subject has its entry interrupted (the route's 403 SubjectMismatch)"
    requirement: EUI-06
    verification:
      - kind: integration
        ref: "packages/effect-ui/test/RemoteEvaluation.test.ts (two tests)"
        status: pass
    human_judgment: false
  - id: D3
    description: "200 rows for one subject and policy are two POSTs of 100; no rows no POST; two policies and two normalization forms of a key are separate batches"
    requirement: EUI-06
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/DecisionBatcher.test.ts (four tests under how many requests a page's rows cost)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Rows matched by id: a reversed reply, a missing row failing only its entry, an extra or duplicate row ignored, a row's UnknownPolicy its own failure"
    requirement: EUI-06
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/DecisionBatcher.test.ts (four tests under a reply is matched to its entries by id)"
        status: pass
    human_judgment: false
  - id: D5
    description: "An undecodable reply, a body decoding to no answer, a non-Answered body, a transport failure and a 5xx each complete every entry with Evaluation through one never-retried POST"
    requirement: EUI-06
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/DecisionBatcher.test.ts (five tests under a reply that is not an answer)"
        status: pass
    human_judgment: false
  - id: D6
    description: "A reply naming another subject key and Refused SubjectMismatch interrupt every entry of the batch and are counted once; no scripted reply leaves an entry waiting"
    requirement: EUI-06
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/DecisionBatcher.test.ts (two mismatch tests, and the every-scripted-case test over 15 scripts)"
        status: pass
    human_judgment: false
  - id: D7
    description: "Records: prototype (a) retired with its row naming the batcher's tests, BEH-QD-891's completion table and corrected listing, traceability and README rows, overview row, changeset; merge gate green"
    verification:
      - kind: other
        ref: "node scripts/spec-revise.mjs --check; verify-traceability.sh --strict (21 PASS, 0 FAIL); pnpm check:pr exit 0"
        status: pass
    human_judgment: false

duration: 24min
completed: 2026-12-03
status: complete
---

# Phase QD-118 Plan 10: Remote evaluation through one grouped resolver Summary

**`remoteEvaluation({ url })` sends the rows asked within a 5 ms window as one `POST` per batch (at most 100 rows, grouped by subject key and policy reference) through one `RequestResolver.makeGrouped` built once per layer build, reads every reply only through `decodeDecisionsAnswer`, and completes each entry on its own by row id: a missing row, an undecodable body, a refusal, a transport failure or a 5xx fails only the entries it concerns with `DecisionUnavailable("Evaluation")`, and a reply for another subject interrupts the whole batch and is counted once.**

## Performance

- **Duration:** 24 min (approximate; the start was not stamped)
- **Started:** 2026-12-03T11:58:00Z (approximate)
- **Completed:** 2026-12-03T12:22:16Z
- **Tasks:** 3
- **Files:** 4 created, 12 modified, 1 deleted

## Accomplishments

- `DecisionBatcher.ts`: `makeDecisionBatcher(url)` (`Effect.fn("qadi.effect_ui.decision_batcher")`) captures the ambient `HttpClient` and builds the resolver with `makeGrouped({ key: subject|policy })`, `setDelay("5 millis")` and `batchN(DECISIONS_MAX_ROWS)`. A batch encodes a `DecisionsRequest` through `HttpClientRequest.schemaBodyJson`, executes it, reads `response.json` whatever the status, and decodes with `decodeDecisionsAnswer`. A hoisted `Match.tagsExhaustive` over the reading (`Answered`, `Refused`, `Unread`) returns the completion for the batch. The file holds no `JSON.parse`, no `Schema.decode*`, and the house-style `[untrusted-decode]` budget is untouched.
- `remoteEvaluation` (`Evaluation.ts`): a `DecisionEvaluation<HttpClient.HttpClient>` that maps the batcher onto `DecisionEvaluator`; exported from the barrel with its `surface.test.ts` line and `spec/overview.md` row.
- End to end through `@qadi/http`'s real `decisionsRoute` (served with `HttpRouter.toWebHandler`, reached through `FetchHttpClient.Fetch`): three rows asked in one pass are one POST and each gets its own verdict. `packages/http` is unchanged (`git status --porcelain packages/http` prints nothing).
- Completion matrix through a scripted endpoint (16 `it.effect` tests), prototype (a) retired, BEH-QD-891 gains the per-entry completion table and its listing is corrected to the as-built `localEvaluation(Layer<StandingEvaluationServices>)` / `DecisionEvaluation<Scope.Scope>`.

## Matrix test titles

`DecisionBatcher.test.ts`:

- 200 rows for one subject and policy are two POSTs of 100
- no rows send no POST
- rows of two policies for one subject are two batches, one POST per policy
- two subject keys differing only in normalization form are two batches
- a reversed reply answers each row by its id
- a missing row fails only its entry with Evaluation
- an extra or duplicate row is ignored
- a row's UnknownPolicy is that entry's own failure
- an undecodable reply completes every entry with Evaluation
- a body that decodes to no answer completes every entry with Evaluation
- a non-Answered body completes every entry with Evaluation
- a transport failure completes every entry with Evaluation
- a 5xx completes every entry with Evaluation
- a reply naming another subject key interrupts every entry and is counted once
- Refused SubjectMismatch interrupts every entry and is counted once
- no scripted reply leaves an entry waiting after the window (15 scripts: answered, no rows, another subject, rows twice, unknown ids only, not JSON, empty 502, 503, transport, and each of the six refusal reasons)

`RemoteEvaluation.test.ts`: three rows asked in one pass are one POST, each answered; an unknown ref is not sent; a session for another subject interrupts the entry, which the route would refuse as SubjectMismatch.

## Task Commits

1. **Task 1 (tracer): end to end, three rows in one pass are one POST to the real route** - `62c7c10a` (feat)
2. **Task 2: every entry completed on its own, the completion matrix** - `5943dc1c` (feat)
3. **Task 3: retire prototype (a), records, changeset** - `057ed6b7` (test)

The trailer check printed `1` after each. Tracer gate: Task 1's vitest, `pnpm typecheck`, `check-house-style.mjs`, `pnpm spec:api` and `pnpm circular` passed before Task 2 started.

## TDD record (Task 2)

The tracer needed a resolver that cannot leave an entry open, so Task 1 already shipped the whole completion design (the plan's Task 1 text had it complete matched rows only, and Task 2 the rest). The matrix therefore passed 15 of 15 on its first run and a true RED state did not exist. In its place, the tests were checked for discrimination by mutating `DecisionBatcher.ts` and restoring it (the file was byte-compared after each):

| Mutation | Tests that failed |
| -------- | ----------------- |
| match a reply row by position instead of by id | "a reversed reply answers each row by its id", "a missing row fails only its entry with Evaluation" |
| drop the check that the reply's key is the batch's | "a reply naming another subject key interrupts every entry and is counted once" |
| treat `Refused SubjectMismatch` as any other refusal | "Refused SubjectMismatch interrupts every entry and is counted once" |
| let a repeated id overwrite the first row | "an extra or duplicate row is ignored" |
| group by subject key only | "rows of two policies for one subject are two batches, one POST per policy" |

## Evidence

`pnpm check:pr` last lines (`reports/118-10-check-pr.log`), exit 0 on the first run (no `EngineAgreement` timeout):

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

`spec-revise --check` and `verify-traceability.sh --strict` (21 PASS, 0 FAIL) pass. Acceptance greps: `makeGrouped` in `packages/effect-ui/src` only in `DecisionBatcher.ts`; `decodeDecisionsAnswer` there 3 times; `JSON.parse|Schema.decode` there 0; `it.effect(` in `DecisionBatcher.test.ts` 16; `ResolverWindow.test.ts` gone; the Prototype outcomes section names `DecisionBatcher.test.ts` once; `packages/http` clean.

`pnpm install` changed `pnpm-lock.yaml` by three added lines (the `@qadi/http` workspace link for effect-ui) and removed none.

## Deviations from Plan

**1. [Rule 3 - blocking] `packages/effect-ui/vitest.config.ts` gained an `@qadi/http` alias.** Not in `files_modified`. Tests resolve workspace packages to source through that map (as `@qadi/core` and `@qadi/testing` do); without it `@qadi/http` resolves to an unbuilt `lib/`. Committed in `62c7c10a`.

**2. [Plan wording] `test/fixtures/Policies.ts` gained `ownDoc`.** Not in `files_modified`. The end-to-end test needs rows of one policy whose verdicts differ (`hasResourceAttribute("ownerId", eq(subjectId()))`); the existing role policies cannot. Existing policies and their refs are unchanged. Committed in `62c7c10a`.

**3. [Plan wording] Task 1 shipped the full completion design, not only matched rows.** The completion is total by construction (a `Match` returns each reading's completion; one `Effect.ensuring` completes any open entry), so there was no useful half-way state to commit. Task 2 added the scripted endpoint and the matrix, and its RED step was replaced by the mutation check above.

**4. [Rule 1 - type error] the row-to-exit step uses `Predicate.isTagged`, not `Match.tagsExhaustive`.** `Exit` is an `Effect`, so `Match.tagsExhaustive` unified arms returning `Exit.succeed`/`Exit.fail` into an `Effect` (TS2322). The reading-level dispatch stays a hoisted `Match.tagsExhaustive`.

**5. [Plan wording] the plan's extra test.** One test beyond the plan's list pins the policy half of the group key ("rows of two policies for one subject are two batches"), the only mutation of the key the plan's list would not have caught.

**Total deviations:** 1 blocking, 1 type-error fix, 3 plan-wording notes. **Impact:** no existing expectation, budget row, rule or plant changed. The one pinned table touched is spec text: row (a) of the Prototype outcomes table (Evidence cell), as the plan directs.

## Issues Encountered

A first end-to-end run of the third `RemoteEvaluation` test failed with a 500 from the route. The cause was in the test (a `bob` import I had removed while the extractor still used it), found by logging the defect from a temporary local patch to `packages/http/src/DecisionsRoute.ts`, which was restored byte for byte from a copy before any commit (`git status --porcelain packages/http` empty). Not a route defect.

## Known Stubs

None. The client role's re-check (`onSeedSuperseded`) stays a later plan's declared work; BEH-QD-891's listing still shows it.

## Threat Flags

None. T-118-26: a reply under another key and `Refused SubjectMismatch` each interrupt every entry, counted once (two tests, one end to end through the route's real 403). T-118-27: the reply is read only through `decodeDecisionsAnswer`, rows are matched by id (reversed, missing and duplicate tests). T-118-28: a final `Effect.ensuring` completes any open entry, and the 15-script matrix asserts none is left waiting. T-118-SC: no package installed, only a workspace link.

Two limits worth knowing, not defects of this plan: the POST has no timeout of its own (a hung connection leaves its entries pending until the browser gives up; the plan names no timeout), and the group key joins subject and policy with `|`, which the layer's guard 1 makes harmless (every entry that reaches an evaluator already carries the registry's key, and each row carries its own policy).

## Next Phase Readiness

The readers plan can ask decisions through `remoteEvaluation` or `localEvaluation` behind one `decisionLayer`. EUI-06 is complete: the last plan declaring it has its tests and the merge gate green.

## Self-Check: PASSED

The four created files exist; commits `62c7c10a`, `5943dc1c`, `057ed6b7` are ancestors of HEAD; `check evaluation-scope --commits-only` resolves; `pnpm check:pr` exit 0; `spec-revise --check` and `verify-traceability.sh --strict` pass.

---
*Phase: QD-118-binding*
*Completed: 2026-12-03*
