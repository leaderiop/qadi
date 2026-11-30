---
phase: QD-107-decodedecisionstream-buffers-with-a-bound
verified: 2026-11-29T23:46:00Z
status: passed
score: 8/8 must-haves verified
covered_files: [".changeset/decision-stream-reader-bounds-its-live-half.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-01-PLAN.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-01-SUMMARY.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-02-PLAN.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-02-SUMMARY.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-03-PLAN.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-03-SUMMARY.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-04-PLAN.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-04-SUMMARY.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-05-PLAN.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-05-SUMMARY.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-06-PLAN.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-06-SUMMARY.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-07-PLAN.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-07-SUMMARY.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-08-PLAN.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-08-SUMMARY.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-09-PLAN.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-09-SUMMARY.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-10-PLAN.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-10-SUMMARY.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-11-PLAN.md",".planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-11-SUMMARY.md","apps/website/src/content/docs/docs/packages/devtools.md","apps/website/src/content/docs/docs/reference/upgrading.md","packages/core/src/DecisionStream.ts","packages/core/test/DecisionStream.test.ts","packages/core/test/DecisionStream.tst.ts","packages/devtools/README.md","packages/devtools/src/model/Source.ts","packages/devtools/test/model/Source.test.ts","packages/devtools/test/model/Source.tst.ts","scripts/check-package-install.mjs","spec/README.md","spec/behaviors/26-decision-stream.md","spec/behaviors/27-devtools-timeline.md","spec/decisions/097-a-decision-log-is-a-sink-and-its-own-history.md","spec/decisions/220-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md","spec/decisions/index.yaml","spec/invariants.md","spec/overview.md","spec/traceability.md"]
covered_digest: "v4:sha256:73a873204ccaeed6f97ff7a6178a8c9697927fcaf2952925410188f072472ad9"
behavior_unverified: 0
overrides_applied: 0
decision_coverage:
  honored: 12
  total: 12
  not_honored: []
re_verification:
  date: 2026-11-29
  reason: "covered files changed by a later v1.13 phase"
  head: f45e938a
  previous_verified_at: c52f479e
  later_commits_read: "c52f479e..HEAD over the covered files: phase 108 (ADR-QD-221, CCR-QD-501, INV-QD-450) edited upgrading.md, check-package-install.mjs, spec/README.md, spec/decisions/index.yaml, spec/invariants.md, spec/overview.md and spec/traceability.md (251b0177, d2391f92, 981cc2bc, b3f5b5c8, 8bfe2570, 02e73347, 51c56ce1 and the docs commits around them); the milestone close f45e938a moved the phase dir"
  outcome: "every truth still holds; 108 only added to the shared files; no source, test or ADR-220 line of 107 changed"
  previous_status: passed
  previous_score: 8/8
  gaps_closed: []
  gaps_remaining: []
  regressions: []
---

# Phase 107: `decodeDecisionStream` buffers with a bound — Verification Report

**Phase Goal:** A reader that never drains cannot grow the decision stream's queue without bound, and the backlog and its `synced` marker are never truncated by the bound.
**Verified:** 2026-11-29T14:19:54Z, at HEAD `c52f479e`
**Status:** passed
**Re-verification:** No. This is the first verification.

The shipped design is the one the review settled on (ADR-QD-220 revision 1.1, closed at 1.2). One forked collector reads the frames. `makeHeld` holds the prelude, and `release` lets it go. The live half is a `Queue.sliding(capacity)`. The masked pull loop, `holdEarly` and the literal `Stream.toQueue(…, { strategy: "sliding" })` call that the plans name were superseded by that review, so the must-haves that name them are judged against the shipped design. Two plan artifact patterns miss for this reason: `strategy: "sliding"` (107-05) and `holdEarly, the frames held while waiting for synced` (107-06). Both are design supersessions, not missing work.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1 | SC1. Regressions were written on the phase base: one RED (a reader that never drains grows its queue without bound), and one pinning that a prelude larger than capacity, arriving in one chunk, never loses its backlog or `synced` (FEED-01). | ✓ VERIFIED | `107-RED-EVIDENCE.md` records the base (`329d3a42`, `git diff -- packages` empty) and the failing text: core has 9 red tests (by assertion, none by timeout) and devtools has 7. The prelude pins are green on the base, and both go red against an uncommitted sliding-only scratch reader (`the backlog was truncated` and `synced was evicted`). `git log -S'capacity: 3, strategy'` is empty, so the scratch edit was never committed. The tests are present at HEAD: `DecisionStream.test.ts:441` and `:576`/`:587`, plus the devtools `a reader's live lag is bounded by capacity, its prelude never` describe. |
| 2 | SC2. Only the live half is bounded. The prelude up to `synced` is drained whole, then live frames go through a sliding queue of `capacity`, matching the server's `PubSub.sliding`. `capacity` is validated as a positive integer (FEED-02). | ✓ VERIFIED (shipped design) | `DecisionStream.ts:364` is `Queue.sliding(capacity)`, fed by `Queue.offerAllUnsafe` from one `forkScoped` collector (`:402-414`). This is what effect 4.1.2's `Channel.toQueue` does internally (`Channel.js:4411-4419`: `Queue.make({capacity, strategy})`, then `forkIn(runIntoQueue)`). Backlog frames go to `makeHeld`'s unbounded `backlog` array (`:323`) and are never evicted. Only messages ring at `capacity` (`:324-328`). On `synced`, the held messages plus the rest of the batch start the live queue (`:390-395`). Validation is at `:278-285` (`Number.isInteger && > 0`) and throws before any effect. Tests: `exactly capacity…`, `capacity plus one…`, `capacity 1…`, `an absent capacity keeps the newest DEFAULT_LOG_CAPACITY…`, and `capacity 0/-1/1.5/NaN/Infinity is refused at the call`. |
| 3 | SC3. `Source.ts`'s own unbounded queue and the `early` array are bounded by the same rule, with the drop silent as decided (FEED-03). | ✓ VERIFIED | `early` moved to core in ARCH-60 and is now `makeHeld`, which holds messages at `capacity`. The handoff queue stays `Queue.unbounded` (`Source.ts:177`), with the reason in a comment (D-08, ADR-QD-220): core's collector drains it continuously, because `collect` is synchronous and a sliding offer never suspends. Core's twin test asserts `Queue.sizeUnsafe(source) === 0` after 50 one-at-a-time frames (`DecisionStream.test.ts:451-469`). The devtools tests `records arriving after the read, one at a time…: it reads only the newest capacity` and `a prelude larger than capacity arrives whole` pass. `capacity` is validated at construction (`Source.ts:159-166`) and passed through (`:198`). The drop is silent, as stated in both doc comments and the changeset. |
| 4 | SC4. BEH-QD-201, 203, 314 and 349 and `26-decision-stream.md` are restated (FEED-03). | ✓ VERIFIED | `26-decision-stream.md` is at Rev 1.21. Its 1.20 entry restates BEH-QD-201, 314 and 349, its 1.21 entry restates 349 and 314, and the body cites ADR-QD-220 at `:38`, `:341` and `:655`. `27-devtools-timeline.md` is at Rev 1.18, restating BEH-QD-203 (`:120`). INV-QD-449 is new (`invariants.md:5384`, related to BEH-QD-201/203/314). ADR-QD-220 is new. ADR-QD-097 is at Rev 1.6, with an amendment that cross-references 220. Only its doc-control rows were removed, not accepted text. Every edited spec file's Revision equals the top entry of its Change History. |
| 5 | `syncTimeout` ends only the wait: no upstream effect is cut short or run twice, and no frame is lost to the timeout. This came from review CR-01. | ✓ VERIFIED | The collector is never interrupted by `Effect.timeoutOption(Deferred.await(waited))` (`:415`). The regressions `a Stream.unwrap source still opening when syncTimeout elapses is opened once` and `a concurrent stage with a slow element across syncTimeout delivers every record live` are TestClock-driven. Their RED is recorded on `bc9b3d7b`, and they pass at HEAD. |
| 6 | The held prelude is released once read, and the hold is linear (review WR-01, WR-03). | ✓ VERIFIED | `held.release()` is at `:423`. Tests: `a read lets the frames of its prelude go once it is read…` (a GC-reachability check) and `100,000 backlog frames and capacity + 1000 messages are held in linear steps`. All 8 `makeHeld` unit rows pass. |
| 7 | Neither touched file's mutation score falls, and coverage holds (AX-05). | ✓ VERIFIED | `DecisionStream.ts` went from 97.22 to 98.10 and `Source.ts` from 100 to 100 (`107-mutation-base.json`, `107-mutation-close.json` at `1da601f5`). No source file changed after `1da601f5` (`git log 1da601f5..HEAD -- packages/*/src` is empty), so the close measured the shipped code. There are 3 survivors, each argued equivalent in `107-mutation-equivalent.json`. Even counting the close's one `Timeout` as a survivor, the score is 154/158 = 97.47, which is still at or above the base. In the `check:pr` log, coverage for all files is 99.71% of statements and 98.85% of branches. |
| 8 | Gate 14 probes both changed signatures, overview rows name the option, and a changeset covers both packages (AX-07). | ✓ VERIFIED | `check-package-install.mjs`: `decodeDecisionStream keeps the newest capacity live frames`, `refuses a capacity of zero`, and `DEVTOOLS_RUNTIME_PROBES = ["sourceFromEventSource"]` with an absent-export check. The diff only widens the gate (one regex gained `\|\| DEVTOOLS_RUNTIME_PROBES.includes(key)`). In `spec/overview.md`, the two rows were edited in place, not added or removed. The changeset is `.changeset/decision-stream-reader-bounds-its-live-half.md`, a patch for `@qadi/core` and `@qadi/devtools`. |

**Score:** 8/8 truths verified (0 present but behavior-unverified). Every behavior-dependent truth (2, 3, 5, 6) has a named test that passed in this run.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/core/src/DecisionStream.ts` | bounded reader, validated `capacity` | ✓ VERIFIED | Substantive and exported via the barrel (`index.ts:118-132`). `makeHeld` and `readFrames` are not in the barrel. `verify.artifacts` 107-05 has one miss, `strategy: "sliding"`, which the review superseded with `Queue.sliding`. |
| `packages/devtools/src/model/Source.ts` | `capacity` validated and passed through | ✓ VERIFIED | `:159-166`, `:198` |
| `packages/core/test/DecisionStream.test.ts` | regressions, edge rows, held rows | ✓ VERIFIED | `verify.artifacts` 107-06 has one miss: the `holdEarly` title was renamed to `makeHeld, the frames held while waiting for synced`. This is a review supersession. |
| `packages/devtools/test/model/Source.test.ts` | devtools regressions | ✓ VERIFIED | 9 added tests, and no existing line was removed |
| `spec/decisions/220-…-never-its-prelude.md` | the new ADR | ✓ VERIFIED | Rev 1.2, Accepted, amends ADR-QD-097 |
| `.changeset/decision-stream-reader-bounds-its-live-half.md` | both patches | ✓ VERIFIED | |

The other plans' `verify.artifacts` results all pass (01: 3/3, 02: 2/2, 03: 3/3, 04: 2/2, 07: 2/2, 08: 1/1, 09: 3/3, 10: 2/2, 11: 2/2).

### Key Link Verification

`verify.key-links` passed on all 11 plans: 16 of 16 links verified.

| From | To | Via | Status |
| ---- | -- | --- | ------ |
| `Source.ts` `read` | `decodeDecisionStream` | `decodeDecisionStream(Stream.fromQueue(frames), { syncTimeout, capacity, decodeRecord })` (`:196-200`) | WIRED |
| `decodeDecisionStream` | `readFrames` | the validated `capacity` (`:286`) | WIRED |
| collector | `live` queue / `held` | `collect` → `Queue.offerAllUnsafe` / `held.hold` (`:384-399`) | WIRED |
| `DecisionStream.test.ts` | `../src/DecisionStream.ts` | relative import of `makeHeld` | WIRED |

### Data-Flow Trace (Level 4)

| Artifact | Data | Source | Real data | Status |
| -------- | ---- | ------ | --------- | ------ |
| `DecisionStreamRead.backlog` | the held `backlog` frames | the collector's `held.hold` on the upstream frames | yes | ✓ FLOWING |
| `DecisionStreamRead.live` | `Stream.fromQueue(live)` | the collector's `offerAllUnsafe` | yes | ✓ FLOWING |
| devtools `Source.read` | `EventSource` listeners → `Queue.offerUnsafe` → core | `open(url)` | yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Bound, prelude pins, validation, timeout, `makeHeld` | `pnpm vitest run packages/core/test/DecisionStream.test.ts packages/devtools/test/model/Source.test.ts < /dev/null` (no vitest or Stryker running beforehand) | 2 files, 116 of 116 passed | ✓ PASS |
| Full merge gate (caller evidence) | `pnpm check:pr < /dev/null` at `c52f479e` (log `scratchpad/checkpr-107.log`) | 313 files, 7932 tests, BDD 570, gate 14 `PASS: 21 FAIL: 0`; 18 of 19 steps ran, with mutation skipped | ✓ PASS |

### Probe Execution

No `scripts/*/tests/probe-*.sh` exists, and no phase document declares one. The step was skipped.

### Requirements Coverage

| Requirement | Description | Status | Evidence |
| ----------- | ----------- | ------ | -------- |
| FEED-01 | RED for an undrained reader, plus a one-chunk prelude pin | ✓ SATISFIED | Truth 1 |
| FEED-02 | Only the live half is bounded, and `capacity` is validated | ✓ SATISFIED | Truth 2 (shipped `Queue.sliding`, equivalent to `toQueue` sliding) |
| FEED-03 | Devtools is bounded by the same rule, the drop is silent, and the BEH entries are restated | ✓ SATISFIED | Truths 3, 4 |
| AX-01 | `check:pr` is green | ✓ SATISFIED | the `check:pr` log |
| AX-02 | Ids are reserved and recorded | ✓ SATISFIED | ADR-QD-220, CCR-QD-500 (`spec/README.md:429`), INV-QD-449, each declared once |
| AX-03 | The native module is named | ✓ SATISFIED | CONTEXT D-01 and the ADR-QD-220 modules table (`Queue.sliding`, `Channel.toQueue`, and the rejected `Stream.peel`, `Stream.buffer` and `Stream.callback`) |
| AX-04 | Nothing forbidden is added | ✓ SATISFIED | A scan of the added src lines finds no `as`, `!`, `any`, `switch`, `fnUntraced`, `async`, `console`, `process.env`, `Stryker disable` or module-scope `let`. The new `let`s are function-local, inside `makeHeld`. House-style is green in `check:pr`. |
| AX-05 | Coverage and mutation hold | ✓ SATISFIED | Truth 7 |
| AX-06 | RED on the base, under TestClock, with the text recorded | ✓ SATISFIED | Truth 1. Timing tests use `TestClock.adjust`. No test asserts wall-clock time. |
| AX-07 | Overview, gate 14, changeset | ✓ SATISFIED | Truth 8 |
| AX-08 | No planning ids, nothing released or pushed | ✓ SATISFIED | Added lines in tests, src, the changeset, the website and spec carry no `D-NN`, FEED, AX or 107 ids. The only `D-01`, `D-11` and `D-20` matches are pre-existing Change History text, with identical counts at the base. The branch has no upstream. No package `package.json` or `CHANGELOG.md` changed. `.planning/config.json`, `state.json` and `milestones` were never committed in the phase range. |

No requirement is orphaned: REQUIREMENTS.md maps only FEED-01..03 (plus the cross-cutting AX ids) to Phase 107.

### Prohibitions (plan `must_haves.prohibitions`, 33 statements)

Each was checked against repository evidence rather than SUMMARY claims:

- **Base before change:** the mutation-base commit `3a48c22b` touches only `107-mutation-base.json` and `107-mutation.mjs`. The first `packages/` commit is `f4e20b0b`, and the base JSON has one commit.
- **Ids and placeholders:** there are no plan, requirement, D-NN or `*-QD-NEXT` ids in added test titles, comments, src, the changeset or spec (pre-existing history excepted, as above). The changeset carries no spec id.
- **Tests not weakened:** no line was removed from `DecisionStream.test.ts` or `Source.test.ts`. The only `.tst.ts` change is the design-forced `Source.tst.ts` options row (`readonly capacity?: number;`) and its comment.
- **No scratch committed:** no commit introduces `capacity: 3, strategy`. `git stash list` holds no phase entry. Gate 14's diff only adds.
- **Barrels and overview:** `makeHeld`, `readFrames` and `holdEarly` are absent from `packages/core/src/index.ts`. Overview rows were edited in place, none added or removed.
- **Mutation discipline:** Stryker configs are unchanged, there is no `Stryker disable`, and the base JSON was never re-taken.
- **Release and staging:** no version or CHANGELOG change, no release commit (`b1e89063` is "release notes", a docs commit), no upstream, and REQUIREMENTS.md is not ticked.
- **Process-only statements, checked through their outcome (advisory, not authoritative on the process itself):**
  - "Stryker never ran beside vitest or another Stryker run" (107-01, 107-10): the close's only `Timeout` mutant does not lift the score; it would still be 97.47 against a 97.22 base if counted as a survivor. `Source.ts` has 0 timeouts.
  - "`next-id.mjs` was called once per kind": each of ADR-QD-220, CCR-QD-500 and INV-QD-449 is declared once, and no ADR-QD-221 exists.
  - "Revision rows were bumped only through `spec-revise.mjs`": every edited spec file's Revision matches the top entry of its Change History.

  None of the three is flagged, because each has deterministic outcome evidence. The process itself remains unobserved.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `packages/core/test/DecisionStream.test.ts` | 74-81 | an `async` GC helper with `new Promise`/`setTimeout(…, 0)` | ℹ️ Info | Test scope only. It mirrors `@qadi/react`'s `collect`, asserts no time, and lint is green. |
| `packages/devtools/src/model/Source.ts` | 177 | `Queue.unbounded` | ℹ️ Info | Intentional (D-08, ADR-QD-220). It is drained by core's collector and pinned by core's `Queue.sizeUnsafe(source) === 0` twin test. |

There are no TBD, FIXME, XXX, TODO or placeholder markers in the phase's src or tests.

### Decision Coverage

All 12 trackable CONTEXT.md decisions are honored by shipped artifacts (`check.decision-coverage-verify`: 12/12).

### Human Verification Required

None.

### Gaps Summary

There are none. The code delivers the goal:
- The live half is a `Queue.sliding(capacity)` that one never-interrupted collector feeds whether or not `live` is pulled, so an undrained reader holds at most `capacity` live frames.
- The prelude's backlog frames are held unbounded until `synced` (or the timeout), then released, so neither the backlog nor `synced` is ever truncated by the bound.
- Devtools inherits the bound through core, and its own handoff queue is kept drained.

Three things remain known and deliberate:
- The prelude is unbounded for at most `syncTimeout`. A client-side prelude cap is out of scope, as CONTEXT says.
- Review IN-06 (a consumer outside the closed scope sees buffered frames before the interrupt) was accepted as left.
- Review IN-07 ("no backlog" on timeout has a benign exception) was accepted as left.

---

## Re-verification (2026-11-29)

**Reason:** covered files changed by a later v1.13 phase (108, ADR-QD-221). **At:** HEAD `f45e938a`, branch `audit-fixes`. **Outcome:** passed, 8/8, no regression.

**What changed under the covered files since `c52f479e`:** seven files, all by phase 108, all additive for 107's content. `packages/core/src/DecisionStream.ts`, `packages/devtools/src/model/Source.ts`, `packages/core/test/DecisionStream.test.ts`, `packages/devtools/test/model/Source.test.ts` and both `.tst.ts` files have no commit in `c52f479e..HEAD`. The one other source change in that range is a comment-only edit to `packages/devtools/src/model/Capture.ts`, which 107 does not cover.

| Changed file | 108's edit | 107's content at HEAD |
| ------------ | ---------- | --------------------- |
| `apps/website/src/content/docs/docs/reference/upgrading.md` | +45 lines, no line removed: a new `## 0.13: a port request key refuses a value too large to key` section at the end | 107's `## 0.13: a decision stream reader keeps at most capacity live frames` is intact (`:1630`-`:1661`): the three changes, the before/after, `Omit capacity…`, and the ADR-QD-220 link |
| `scripts/check-package-install.mjs` | +28 lines, none removed: `describeKeyRefusal` joins `RUNTIME_PROBES`, new imports, a `KeyRefusal` match and an over-bound key probe (`:1301`-`:1323`) | 107's gate-14 lines are intact: `decodeDecisionStream` in `RUNTIME_PROBES` (`:146`), `DEVTOOLS_RUNTIME_PROBES = ["sourceFromEventSource"]` (`:162`), `decodeDecisionStream keeps the newest capacity live frames` and `refuses a capacity of zero` (`:906`, `:911`), and the `sourceFromEventSource` pair (`:950`, `:966`) |
| `spec/README.md` | Rev 1.455 to 1.467, change-history prefix, one new row CCR-QD-501 | the CCR-QD-500 row is unchanged (`:429`, 107's rev 1.455 text); no 107 line was removed |
| `spec/decisions/index.yaml` | ADR-QD-094, 133 and 216 status text amended for CCR-QD-501; new ADR-QD-221 entry | the ADR-QD-220 entry is untouched (`:677`, `Accepted — amends ADR-QD-097`) |
| `spec/invariants.md` | Rev 1.252 to 1.258, change-history prefix, the PortKey invariant and INV-QD-450 reworded | INV-QD-449 is untouched (`:5372`-`:5390`); none of the removed lines mentions 220, 449, `DecisionStream`, or BEH-QD-201, 203, 314 or 349 |
| `spec/overview.md` | Rev 1.156 to 1.157; `KeyRefusal` and `describeKeyRefusal` rows name `TooLarge` | the `decodeDecisionStream` row (`:324`) and the `sourceFromEventSource` row (`:871`) still name `capacity` |
| `spec/traceability.md` | Rev 1.364 to 1.371; PortKey, Question, PortKeyAbort and INV-QD-450 rows | the INV-QD-449 row (`:376`), the ADR-QD-220 row (`:576`) and the four DecisionStream and Source test rows (`:734`, `:735`, `:750`, `:751`) are intact |

**The 8 truths at HEAD:**

| # | Truth | Status | HEAD evidence |
| - | ----- | ------ | ------------- |
| 1 | SC1. Regressions on the base | ✓ VERIFIED | `107-RED-EVIDENCE.md` is unchanged. The regression tests are in `DecisionStream.test.ts` and `Source.test.ts`, which are byte-identical to the verified commit. The run below passes them. |
| 2 | SC2. Live half bounded, prelude whole, `capacity` validated | ✓ VERIFIED | `DecisionStream.ts:364` `Queue.sliding<ReceivedFrame, Cause.Done>(capacity)`; `:381` and `:386` `Queue.offerAllUnsafe(live, …)`; `:402` `Effect.forkScoped` (one collector); `makeHeld` at `:309` with a `backlog` array that is never evicted (`:314`, `:323`) and messages ringed at `capacity`; the validation at `:279` (`Number.isInteger(capacity) && capacity > 0`) |
| 3 | SC3. `Source.ts` under the same rule | ✓ VERIFIED | `Source.ts:159`-`:160` the default and the `Number.isInteger(capacity) && capacity > 0` check with `sourceFromEventSource: capacity must be a positive integer`; `:177` the handoff `Queue.unbounded<ReceivedFrame>()` drained by core's collector; `:198` `capacity` passed to `decodeDecisionStream`; the two gate-14 probes at `check-package-install.mjs:950` and `:966` |
| 4 | SC4. BEH-QD-201, 203, 314, 349 and `26-decision-stream.md` restated | ✓ VERIFIED | `spec/behaviors/26-decision-stream.md`, `27-devtools-timeline.md` and ADR-QD-220 and ADR-QD-097 are unchanged since the verified commit. INV-QD-449 is intact at `invariants.md:5372`, with its row at `traceability.md:376`. |
| 5 | `syncTimeout` ends only the wait | ✓ VERIFIED | `DecisionStream.ts` is unchanged. The `timeoutOption(Deferred.await(…))` wait sits beside the forked collector (`:402`-`:415`), and the two TestClock regressions pass. |
| 6 | The held prelude is released once read, and the hold is linear | ✓ VERIFIED | `held.release()` and the `makeHeld` rows are in the unchanged file and test. The `makeHeld`, GC-reachability and linear-step tests pass. |
| 7 | Mutation and coverage hold (AX-05) | ✓ VERIFIED | No 107 source or test file changed after the close measured it (`git log c52f479e..HEAD` over the four files is empty), so `107-mutation-close.json` still describes the shipped code. Mutation was not re-run, per the re-verification constraints. |
| 8 | Gate 14, overview rows and the changeset (AX-07) | ✓ VERIFIED | Gate-14 lines are intact and only added to (see the table above). The overview rows name `capacity` (`:324`, `:871`). `.changeset/decision-stream-reader-bounds-its-live-half.md` is unchanged. |

**The five source truths the caller asked about, by file and line at HEAD:**
- One forked collector that the sync timeout never interrupts: `DecisionStream.ts:402` `Effect.forkScoped`, and `:415` the `timeoutOption` on `Deferred.await(waited)` only.
- A prelude held whole up to `synced`: `makeHeld` (`:309`), where `backlog` frames go to the unbounded array (`:314`, `:323`) and `release` lets them go (`:423`).
- A live half of `Queue.sliding(capacity)`: `:364`.
- `capacity` validated: `:279`.
- Devtools `Source.ts` under the same rule: `:159`-`:160`, `:177`, `:198`.

**Tests run:** `pnpm vitest run packages/core/test/DecisionStream.test.ts packages/devtools/test/model/Source.test.ts < /dev/null`, after two quiet process checks 3 s apart (an earlier check had shown another session's vitest, which had finished before the run). Result: 2 files, 116 of 116 passed, the same count as the first verification. Neither the whole suite nor Stryker was run. Gate 14 was not re-run: it packs and installs packages, so its added 108 probes and 107's probes were checked by reading the file.

**covered_digest:** recomputed with `verification fingerprint` over the frontmatter's covered files. The 22 `.planning/phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-NN-{PLAN,SUMMARY}.md` paths were rewritten to `.planning/milestones/v1.13-phases/QD-107-decodedecisionstream-buffers-with-a-bound/…`, because the milestone close moved the phase dir. The 20 other paths are unchanged. The new digest is `v4:sha256:73a873204ccaeed6f97ff7a6178a8c9697927fcaf2952925410188f072472ad9`.

---

_Verified: 2026-11-29T14:19:54Z_
_Verifier: Claude (gsd-verifier)_
