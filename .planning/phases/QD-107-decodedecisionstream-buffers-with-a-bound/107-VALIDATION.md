---
phase: "107"
slug: "decodedecisionstream-buffers-with-a-bound"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-11-29"
---

# Phase 107 — Validation Strategy

> Per-phase validation contract, seeded at plan time from `107-RESEARCH.md` § Validation Architecture and audited after execution (State A) on 2026-11-29. The code review (`107-REVIEW.md`, iterations 1 and 2) replaced the reader's design after plans 01 to 09: one forked collector fiber in place of the masked pull loop, and `makeHeld` (with `release`) in place of `holdEarly` (ADR-QD-220 revision 1.2). Every requirement (FEED-01..03, AX-01..08) and every plan must-have is mapped below to what exists at HEAD, by exact test title and file. One gap was found (the reader's span name was unpinned) and filled by one test, `b098d97c`. Every title cited was read from a vitest JSON report of the two suites at HEAD (`116 passed`, 0 failed, after `b098d97c`).

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (`@effect/vitest`, `it.effect`, `TestClock`), tstyche (type pins), Stryker mutation (`stryker.config.mjs` for core, `stryker.devtools.mjs` for devtools) |
| **Config file** | `vitest.config.ts` (root), `tsconfig.tstyche.json`, `stryker.config.mjs`, `stryker.devtools.mjs` |
| **Quick run command** | `pnpm vitest run packages/core/test/DecisionStream.test.ts packages/devtools/test/model/Source.test.ts < /dev/null` (from the repo root) |
| **Full suite command** | `pnpm check:pr < /dev/null` |
| **Estimated runtime** | quick a few seconds (TestClock, finite frames); full suite about 191 s |

---

## Sampling Rate

- **After every task commit:** the task's own `<automated>` command (usually the quick command)
- **After every plan wave:** `pnpm vitest run packages/core packages/devtools < /dev/null` and `pnpm test:tstyche < /dev/null`
- **Before `/gsd-verify-work`:** `pnpm check:pr < /dev/null` exit 0; `107-mutation.mjs compare` exit 0 (each Stryker run alone, never beside vitest)
- **Max feedback latency:** the quick command, a few seconds

---

## Per-Task Verification Map

Core = `packages/core/test/DecisionStream.test.ts`; devtools = `packages/devtools/test/model/Source.test.ts`. "Nested" = the describe `decodeDecisionStream — the prelude (ADR-QD-097) > the live half is bounded by capacity, the prelude never`; "upstream" = `decodeDecisionStream — the prelude (ADR-QD-097) > syncTimeout never interrupts the frames' upstream`; "held" = `makeHeld, the frames held while waiting for synced`; "lag" = `sourceFromEventSource > a reader's live lag is bounded by capacity, its prelude never`.

| Requirement | Behavior | Test Type | Automated Command | Tests at HEAD (exact titles) | Status |
|-------------|----------|-----------|-------------------|------------------------------|--------|
| FEED-01 | a reader that never pulls `live` keeps only the newest `capacity` live frames (RED on the base) | unit, core | quick command | nested: "a reader that has not pulled live keeps only the newest capacity live frames" (:441); "frames arriving one at a time to a reader that never pulls live are drained, and it keeps only the newest capacity" (:451, asserts `Queue.sizeUnsafe(source) === 0`); "more than capacity messages before synced: the live half keeps the newest capacity and no backlog frame is evicted" (:471); "more than capacity frames before syncTimeout: the backlog is absent and the live half keeps the newest capacity" (:492, `TestClock`) | ✅ green |
| FEED-01 | a one-chunk prelude larger than `capacity` arrives whole (green on base; red on a scratch sliding-only reader, `107-RED-EVIDENCE.md`) | unit, core | quick command | nested: "a prelude larger than capacity, in one chunk, arrives whole, and the live half after it is intact" (:576); "a prelude larger than capacity, in one chunk with more than capacity live frames after synced, keeps synced and the whole backlog" (:586) | ✅ green |
| FEED-01 | the same through a fake `DecisionEventSource` | unit, devtools | quick command | lag: "a reader that has not pulled live reads only the newest capacity records" (:302); "records arriving after the read, one at a time, to a reader that has not pulled live: it reads only the newest capacity" (:312); "a prelude larger than capacity arrives whole, and the live records after it are intact" (:355) | ✅ green |
| FEED-02 | only the live half is bounded, sliding, oldest dropped; exact edges | unit, core | quick command | nested: "exactly capacity live frames are all kept"; "capacity plus one live frames: the oldest is dropped"; "capacity 1 keeps only the newest live frame"; "an absent capacity keeps the newest DEFAULT_LOG_CAPACITY live frames"; "a reconnect's synced on the live half takes a slot before it is skipped"; "a reconnect's backlog frames arrive live, bounded with the rest"; "frames that end before synced: the backlog is absent and the newest capacity frames are live"; "synced last in its chunk: the live half is the held messages, then what follows"; "a prelude over several chunks is read whole before the live half starts"; "synced ends the wait at once: the read completes with the clock unmoved"; "a zero syncTimeout still reads the prelude the frames already hold" | ✅ green |
| FEED-02 | the timeout ends only the wait, never the collector (the review's CR-01 design) | unit, core | quick command | nested: "a timeout interrupts no read of the frames: nothing taken is lost, and the next frame is live"; upstream: "a Stream.unwrap source still opening when syncTimeout elapses is opened once"; "a concurrent stage with a slow element across syncTimeout delivers every record live"; "frames that die after synced end the live half with that defect"; "frames that die before synced end the wait: the read succeeds with no backlog, and the live half ends with that defect" | ✅ green |
| FEED-02 | `capacity` 0, -1, 1.5, NaN, Infinity refused at the call; 1 and absent accepted | unit, core | quick command | nested: "capacity ${capacity} is refused at the call, before anything runs" (five rows: 0, -1, 1.5, NaN, Infinity); "a refused capacity says why zero is refused"; "capacity 1 and an absent capacity are accepted at the call" | ✅ green |
| FEED-02 | the reader's span name `qadi.decisionStream.decode` did not move when `decodeDecisionStream` became a checking wrapper over `readFrames` | unit, core | quick command | `decodeDecisionStream — the prelude (ADR-QD-097)`: "a read opens the qadi.decisionStream.decode span" (:399, added by this audit, `b098d97c`) | ✅ green |
| FEED-02 | type pins: `capacity` on both options; result type unchanged | tstyche | `pnpm test:tstyche < /dev/null` | `packages/core/test/DecisionStream.tst.ts` "decodeRecord is required, and decoding needs a Scope and cannot fail" (the `capacity` assignability and `Effect.Effect<DecisionStreamRead, never, Scope.Scope>` pins); `packages/devtools/test/model/Source.tst.ts` "sourceFromEventSource's options and result: onMalformed receives core's DecodeRefusal" (`readonly capacity?: number`) | ✅ green (in `check:pr`) |
| FEED-03 | `Source.ts` checks `capacity` at construction, before `open`, and passes it to core | unit, devtools | quick command | lag: "capacity ${capacity} is refused at construction, before anything is opened" (five rows); "a refused capacity says why zero is refused"; "capacity 1 and an absent capacity are accepted at construction" | ✅ green |
| FEED-03 | the held frames (the old `early` array) are bounded: backlog plus `capacity`, linear, released after the read | unit, core | quick command | held: "under capacity every frame is held, in arrival order"; "exactly capacity messages are all held"; "one message over capacity drops the oldest message and keeps every backlog frame"; "the oldest message goes wherever it sits among backlog frames"; "capacity 1 holds only the newest message"; "a release lets every held frame go, and what is held after it starts afresh"; "backlog frames alone are never evicted, however many"; "100,000 backlog frames and capacity + 1000 messages are held in linear steps"; nested: "a read lets the frames of its prelude go once it is read, while the frames upstream keep running" | ✅ green |
| FEED-03 | spec restated (BEH-QD-201/203/314/349, INV-QD-449, ADR-QD-220 1.2, ADR-QD-097 1.6, CCR-QD-500, traceability, overview) | spec gates | `pnpm spec:verify:strict < /dev/null`; `node scripts/spec-revise.mjs --check < /dev/null` | INV-QD-449's Enforcement names every title above, checked against the HEAD titles on 2026-11-29 | ✅ green (in `check:pr`) |
| FEED-03 / AX-07 | gate 14 probes both option fields in the packed consumer | package | `pnpm spec:package < /dev/null` | `scripts/check-package-install.mjs`: "decodeDecisionStream keeps the newest capacity live frames", "decodeDecisionStream refuses a capacity of zero", "sourceFromEventSource keeps the newest capacity live frames", "sourceFromEventSource refuses a capacity of zero", "sourceFromEventSource refuses before it opens"; `DEVTOOLS_RUNTIME_PROBES` required present and called | ✅ green (in `check:pr`) |
| AX-05 | each mutated file closes no lower than its base | mutation | `node .planning/phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-mutation.mjs compare < /dev/null` | `DecisionStream.ts` 97.22 to 98.1, `Source.ts` 100 to 100; re-run by this audit over the recorded JSON: exit 0 | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

### Must-haves by plan

| Plan | Must-haves | Held by |
|------|-----------|---------|
| 107-01 | ids reserved once; `107-mutation.mjs` and the base record; `## Base suites` | `107-01-SUMMARY.md` (ADR-QD-220, INV-QD-449, CCR-QD-500); `107-mutation-base.json`; `107-RED-EVIDENCE.md` `## Base suites` |
| 107-02 | nine core RED by assertion, three green pins, scratch sliding-only red | the nested titles in the map above; `107-RED-EVIDENCE.md` `## RED (core)`, `## The prelude pins against a sliding-only reader`; edges FEED-01 boundary/precision and AX-06 adjacency/empty/encoding/ordering in `107-CLOSE.md` `## Edge tally` |
| 107-03 | ADR-QD-220, ADR-QD-097 amendment, index, traceability, README row | spec gates. Superseded at HEAD by the review: the `Effect.uninterruptibleMask` verdict and the "can lose that one element" sentence were replaced by ADR-QD-220 1.2's forked collector, which loses nothing (pinned by the upstream describe) |
| 107-04 | seven devtools RED, two green, the fake's `emit` | the lag titles above; `107-RED-EVIDENCE.md` `## RED (devtools)`, `## RED (both packages)` (sixteen red) |
| 107-05 | the fix; `capacity` default and refusal; silent drop; unbounded handoff; return type and span name unchanged; moved assertions listed | the map above; return type by the tstyche pin; span name by "a read opens the qadi.decisionStream.decode span" (this audit); moved assertion (`Source.tst.ts`, class a) in `107-RED-EVIDENCE.md` `## Moved assertions`. Superseded: `holdEarly` and the masked pull loop are now `makeHeld` and the collector; their rows run against `makeHeld` with the same expectations |
| 107-06 | eleven edge rows and six held-frame rows | the nested edge titles and the held describe above (now eight rows, with `release` and linear steps) |
| 107-07 | changeset, upgrade-guide entry, README and devtools page sentences | `.changeset/decision-stream-reader-bounds-its-live-half.md`; `pnpm spec:website-examples` compiles the After fence (in `check:pr`); wording fixed by WR-02 |
| 107-08 | gate 14 probes, each seen to fail when removed | `pnpm spec:package`; scratch-restored failing runs in `107-08-SUMMARY.md`; identity check tightened by `5dc47471` (IN-03) |
| 107-09 | BEH restatements, INV-QD-449, traceability §2–§4, overview | `pnpm spec:verify:strict`, `spec-revise.mjs --check`, `pnpm spec:examples`, `pnpm spec:api` (gate 13) |
| 107-10 | close mutation, `compare` and `fresh` exit 0, killing tests | `107-mutation-close.json`, `107-mutation-fresh.json`, `107-mutation-equivalent.json` (three argued equivalents); killing tests `1da601f5` |
| 107-11 | ADR consequences, `107-CLOSE.md` six scans, edge tally, `pnpm check:pr` exit 0 | `107-CLOSE.md`; `107-11-SUMMARY.md` `## Gate`: exit 0 at `6245efa3` (later commits touch only `.planning` and the one test of this audit) |

---

## Wave 0 Requirements

- [x] `107-mutation.mjs` and `107-mutation-base.json`, recorded before any source change
- [x] `107-RED-EVIDENCE.md`: base suites, the RED failing text, the sliding-only variant's failing text
- [x] an `emit` helper on the devtools test's `fakeEventSource`

---

## Manual-Only Verifications

All phase behaviors have automated verification. Notes, none an open coverage gap:

- IN-01 (accepted): the devtools "one at a time" row pins the lag bound, not the drain of `Source.ts`'s handoff queue. Pinning it there needs a test seam in shipped `Source.ts` (a source change, not made). Core's twin pins the drain on the same `Stream.fromQueue(<unbounded queue>)` shape (`Queue.sizeUnsafe(source) === 0`).
- IN-06 and IN-07 (accepted in `107-REVIEW.md`): a `live` consumer outside the closed scope receives the buffered frames before the interrupt; a `synced` routed after the deadline but before the reader resumes still yields a whole backlog. No caller depends on either, and nothing is lost.
- The edge tally's one "flagged, unresolved" row (FEED-02 unclassified, A1) keeps the plan's own disposition; its condition no longer exists at HEAD and is pinned by the upstream describe's "a Stream.unwrap source still opening when syncTimeout elapses is opened once" and "a concurrent stage with a slow element across syncTimeout delivers every record live".
- AX-03 and AX-08 are recorded scans, not tests: ADR-QD-220's Effect-modules `file:line` table (re-checked by the review) and `107-CLOSE.md` scans 4 and 6.

---

## Requirement Coverage

| Requirement | Classification | Evidence |
|-------------|----------------|----------|
| FEED-01 | COVERED | the FEED-01 rows above; RED on the base in `107-RED-EVIDENCE.md` (sixteen red by assertion, `f4e20b0b`, `46805eac`) |
| FEED-02 | COVERED | the FEED-02 rows above, including the review's collector rows and this audit's span-name row |
| FEED-03 | COVERED | the FEED-03 rows above; the handoff drain through core's twin (IN-01) |
| AX-01 | COVERED | `pnpm check:pr < /dev/null` exit 0 at `6245efa3` (`107-11-SUMMARY.md`); the quick command 116 passed after `b098d97c` |
| AX-02 | COVERED | ids reserved with `next-id.mjs`; `spec:verify:strict` and `spec-revise.mjs --check` in `check:pr` |
| AX-03 | COVERED | ADR-QD-220 `## Effect modules checked`, every `file:line` grep-confirmed (plan 107-03, re-checked by the review) |
| AX-04 | COVERED | house-style gate in `check:pr`; `107-CLOSE.md` scans 1 and 2 (140 added code lines, 0 forbidden constructs, no budget moved) |
| AX-05 | COVERED | coverage in `check:pr`; `107-mutation.mjs compare` exit 0 (re-run by this audit); `fresh` exit 0 with three argued equivalents |
| AX-06 | COVERED | `107-RED-EVIDENCE.md` (base suites, RED, the review's regressions); `TestClock` drives the timeout rows |
| AX-07 | COVERED | gate 13 (`spec:api`), gate 14 (`spec:package`), one patch changeset for `@qadi/core` and `@qadi/devtools` |
| AX-08 | COVERED | `107-CLOSE.md` scans 4 and 6; this audit's test title and commit carry no plan, phase, D-NN, FEED or AX id |

Requirement mapping: **11/11** COVERED. Gaps found 1 (MISSING: the span-name must-have of plan 107-05), resolved 1, escalated 0.

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 60s for the quick command
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-11-29

## Validation Audit 2026-11-29

| Metric | Count |
|---|---|
| Gaps found | 1 |
| Resolved | 1 |
| Escalated | 0 |
