# Roadmap: Qadi

## Milestones

- ✅ **v1.0 Arch Wave 5** — Phases 1-9 (shipped 2026-11-09) — [archive](milestones/v1.0-ROADMAP.md)
- 🚧 **v1.1 Arch Wave 6** — Phases 10-20 (all phases complete 2026-11-10; merged to `main` in #155; not archived as a GSD milestone; not released)
- ✅ **v1.2 Arch Wave 7** — Phases 21-29 (completed 2026-11-12; not released) — [archive](milestones/v1.2-ROADMAP.md)
- ✅ **v1.3 Arch Wave 8** — Phases 30-36 (completed 2026-11-13; not released) — [archive](milestones/v1.3-ROADMAP.md)
- ✅ **v1.4 Arch Wave 9** — Phases 37-42 (completed 2026-11-14; not released) — [archive](milestones/v1.4-ROADMAP.md)
- ✅ **v1.5 Arch Wave 10** — Phases 43-52 (completed 2026-11-16; not released) — [archive](milestones/v1.5-ROADMAP.md)
- ✅ **v1.6 Arch Wave 11** — Phases 53-61 (completed 2026-11-19; not released) — [archive](milestones/v1.6-ROADMAP.md)
- ✅ **v1.7 Arch Wave 12** — Phases 62-68.1 (completed 2026-11-22; not released) — [archive](milestones/v1.7-ROADMAP.md)
- ✅ **v1.8 Arch Wave 13** — Phases 69-76 (completed 2026-11-23; not released) — [archive](milestones/v1.8-ROADMAP.md)
- ✅ **v1.9 Arch Wave 14** — Phases 77-80 (completed 2026-11-24; not released) — [archive](milestones/v1.9-ROADMAP.md)
- ✅ **v1.10 Arch Wave 15** — Phases 81-84 (completed 2026-11-25; not released) — [archive](milestones/v1.10-ROADMAP.md)
- ✅ **v1.11 Arch Wave 16** — Phases 85-91 (completed 2026-11-27; not released) — [archive](milestones/v1.11-ROADMAP.md)
- ✅ **v1.12 Arch Wave 17** — Phases 92-99 (completed 2026-11-30; not released) — [archive](milestones/v1.12-ROADMAP.md)
- ✅ **v1.13 Audit Fixes** — Phases 100-108, plus inserted 101.1 (completed 2026-11-29; not merged, not released; worktree `audit-fixes` off `origin/main` at `d2cc3e06`) — [archive](milestones/v1.13-ROADMAP.md)
- 🚧 **v1.14 Arch Wave 18** — Phases 109-114 (in progress; branch `arch-wave-18` off `main` at `184fcf26`; not merged, not released)

## Phases

<details>
<summary>✅ v1.0 Arch Wave 5 (Phases 1-9) — SHIPPED 2026-11-09</summary>

- [x] Phase 1: HTTP request enforcement, ARCH-46 (5/5 plans) — completed 2026-11-08
- [x] Phase 2: One port read, ARCH-47 (4/4 plans) — completed 2026-11-08
- [x] Phase 3: Audit archive facts, ARCH-48 (3/3 plans) — completed 2026-11-08
- [x] Phase 4: Gate instrumentation hook, ARCH-49 (4/4 plans) — completed 2026-11-08
- [x] Phase 5: Decision log over HTTP, ARCH-50 (2/2 plans) — completed 2026-11-08
- [x] Phase 6: Dehydration in the engine, ARCH-51 (2/2 plans) — completed 2026-11-08
- [x] Phase 7: One port route address, ARCH-52 (3/3 plans) — completed 2026-11-08
- [x] Phase 8: Port serving from the registry, ARCH-53 (6 plans, 08-05 skipped by design) — completed 2026-11-09
- [x] Phase 9: Sink record projection, ARCH-54 (4/4 plans) — completed 2026-11-09

</details>

<details>
<summary>🚧 v1.1 Arch Wave 6 (Phases 10-20) — all phases complete 2026-11-10; merged as #155; not archived as a GSD milestone</summary>

### Overview

Wave 6 resolves the nine candidates of the 2026-11-10 architecture review and recovers the **lost 2026-10-13 wave**.
That wave's plans were implemented but never merged. Its commits were recovered from the reflog and pinned as
`rescue/wave5-1013`, and its still-live defects (two security, one data loss, several crashes) are re-verified on
`1721a42` in `.planning/phases/_SALVAGE.md`. Phases 11–13 port that work onto the merged codebase. Phases 14–20
are the review's deepenings: defects first, then the top recommendation (one role-graph walk), then the
exploratory ones. Shared rules for every phase: `.planning/phases/_SHARED-CONTEXT.md`.

**Execution order: phases run strictly one at a time, in numeric order (10 → 20).** Every phase's records plan edits the
same spec registers (CCR tail, invariants, traceability, `index.yaml`, `overview.md`, devtools behaviour docs), and several
phases hold a package intentionally red between their first and last plan; `use_worktrees` is false. The per-phase
"Depends on" lines name the *content* reasons; the serial order is the operational rule.

### Phases

- [x] **Phase 10: Planning reconciliation** - Make `.planning/` match `main`: supersede the lost tracker, decide its tracking, and clear the orphan build output (no ARCH id)
- [x] **Phase 11: Lost-wave security** - Port the signature-ledger keyed store and the guardApi closed access plan; both fix live privilege defects (ARCH-59)
- [x] **Phase 12: Lost-wave integrity** - Port the decision-stream order owner and the one-value hydration outcome; fix record loss on reconnect and SSR crashes (ARCH-60)
- [x] **Phase 13: Lost-wave gaps** - Port the public-endpoint denial log, the simulation field table, the evaluation metrics module, test gaps and doc defects (ARCH-61)
- [x] **Phase 14: Audit sink deadline** - The audit sink bounds every store call and the breaker sees hangs; the audit doubles become scriptable (ARCH-62)
- [x] **Phase 15: Dock session** - The dock's tab, filters, selection and replay become a headless session; replaying the same row re-seeds (ARCH-63)
- [x] **Phase 16: One role-graph walk** - One traversal in core backs every role walk, including the devtools tree (ARCH-64)
- [x] **Phase 17: Injective request key** - `PortKey` becomes a kind-tagged injective encoding for all five ports; the replay miss policy is decided (ARCH-65)
- [x] **Phase 18: Devtools HTTP surface** - The stream, backlog and registry routes share one address rule with the devtools client (ARCH-66)
- [x] **Phase 19: Verdict presentation** - One verdict-treatment module and one headless outcome reading in devtools (ARCH-67)
- [x] **Phase 20: DecisionCache shared computation** - Reproduce #64; if it reproduces, extract the single-flight regime and fix it (ARCH-68)

### Phase Details

### Phase 10: Planning reconciliation
**Goal**: Nothing under `.planning/` claims a status that `main` contradicts, and no orphan build output suggests modules that don't exist.
**Depends on**: Nothing (first phase)
**Requirements**: REC-01, REC-02, REC-03, REC-04, XC-01
**Success Criteria** (what must be TRUE):
  1. Every `.planning/milestones/archive-pre-gsd/architecture/ARCH-46…57-*.md` has a disposition status that names a wave-6 phase, a commit on main, `obsolete` or `deferred`.
  2. `.planning/milestones/archive-pre-gsd/architecture/README.md` opens with the superseded banner and links `_SALVAGE.md`.
  3. The orphan-`lib` finder loop returns nothing after the repo's clean/build.
  4. The tracking decision for `.planning/milestones/archive-pre-gsd/architecture/` is applied and `git status` reflects it.
**Plans**: 3 plans

Plans:
- [x] 10-01 (W1): Make the untracked 2026-10-13 tracker stop claiming work is on `main`.
- [x] 10-02 (W1): Remove the stale build output the lost wave left in `packages/*/lib/`, through the repo's own clean and build scripts (D-03), so nobody grepping `lib/` finds modules…
- [x] 10-03 (W2): Take the one human decision this phase has (D-02: track, ignore or archive the old tracker), apply it so `git status` shows it, confirm the milestone's lost-wave note… ⛳ checkpoint

### Phase 11: Lost-wave security
**Goal**: A signature never grants beyond the resource it was captured for, and `guardApi` never serves an endpoint it didn't vet.
**Depends on**: Phase 10 (soft: records only)
**Requirements**: SEC-01, SEC-02, SEC-03, SEC-04, SEC-05, SEC-06, XC-01..06
**Success Criteria** (what must be TRUE):
  1. The `{id: 7}` signature probe denies on another resource, and the discharge is refused with nothing stored (RED on `1721a42`).
  2. The B1/B2/B4 guardApi probes each answer 500 with one log line; a mis-wired prefix fails closed with a 500, and a correctly wired prefixed API lists exactly `GET /v1/a` (RED on `1721a42`).
  3. `SignatureLedger.test.ts`'s subject-wide assertion is inverted, not deleted.
  4. No lost-wave spec id (ADR-QD-108..110, CCR-QD-383..391, BEH-QD-334..336, INV-QD-242..244) appears in a ported line.
  5. `pnpm check:pr` is green, with the ADR, CCR and changesets recorded (Breaking where an export is removed).
**Plans**: 7 plans

Plans:
- [x] 11-01 (W1): Close the live over-grant: a signature captured while discharging an obligation on a resource whose id is not a string is stored subject-wide today (`resourceIdOf`…
- [x] 11-02 (W1): Close the live guardApi bypass: the middleware decides membership by the string `group/endpoint` (`endpointMemberKey`, `packages/http/src/AuthorizeRequest.ts:41-56`,…
- [x] 11-03 (W2): Make the signature ledger a keyed store, so the read rule that 11-01's fix depends on ("a resource-scoped query sees only its own resource
- [x] 11-04 (W2): Finish the guardApi port: make the plan the only reader of access declarations, and make the docs say what the code now does.
- [x] 11-05 (W3): Give ledger adapters a way to prove the one obligation 11-03 left them: `entriesAt(key)` answers exactly the entries appended under `key`, byte for byte.
- [x] 11-06 (W4): Record Phase 11 in the spec: two ADRs, the behaviour/invariant/traceability corrections, the overview rows that close gate 13, and the CCR rows.
- [x] 11-07 (W5): Finish Phase 11: the changesets and upgrade notes, the sweep for reused lost ids, and the full PR gate.

### Phase 12: Lost-wave integrity
**Goal**: The decision stream never loses a record across a reconnect, and hydration never crashes a render or miscounts because of a policy shape or a host reporter.
**Depends on**: Phases 10 and 11 (serialised: 10 cleans `lib/` and rewrites plan references; 11 appends to the same spec registers — CCR tail, invariants, traceability, overview, ADR index)
**Requirements**: INT-01, INT-02, INT-03, INT-04, INT-05, INT-06, XC-01..06
**Success Criteria** (what must be TRUE):
  1. The mid-backlog reconnect probe receives every record exactly once (RED on `1721a42`).
  2. `dehydrateDecisions` on `gte(NaN)`, `gte(-Infinity)` and `depth: 1.5` returns, with the entry dropped and counted.
  3. A throwing `onDropped` or `onHydrationMismatch` leaves the seeded and counted results identical to a non-throwing one.
  4. A zero-entry subject mismatch moves the counter by at least one.
  5. `pnpm check:pr` is green, with records and changesets in place.
**Plans**: 5 plans

Plans:
- [x] 12-01 (W1): The decision stream's WRITER: give the backlog's wire order and resume cursor one owner in `@qadi/core` and stop a reconnect during (or after) the backlog losing or… ⛳ checkpoint
- [x] 12-02 (W2): The decision stream's READER: move the prelude/timeout/live rules from `@qadi/devtools` into core's `decodeDecisionStream`, prove writer and reader agree with two…
- [x] 12-03 (W1): Make a hydration outcome one value, counted once and reported once, and make every host reporter unable to change it (INT-04, INT-05, INT-06). ⛳ checkpoint
- [x] 12-04 (W2): Make dehydration total and give its drop hook the shape 12-03's checkpoint chose
- [x] 12-05 (W3): Record Phase 12 in the normative spec, the public overview, the website and the changesets

### Phase 13: Lost-wave gaps
**Goal**: Every remaining live row of the lost wave is fixed, ported or recorded obsolete, and placeholders can no longer ship.
**Depends on**: Phases 11 and 12 (13-01/13-08 edit the http enforcement files 11 changes; 13-10 edits files 12 touches)
**Requirements**: GAP-01 … GAP-12, XC-01..06
**Success Criteria** (what must be TRUE):
  1. The public-endpoint denial probe logs one line; the enforcement matrix has a public-endpoint row.
  2. The simulation sweep offers `DropSignature`; `hasSignature`/`hasCustom` show a remedy or a named skip.
  3. Renaming an evaluation metric id fails every test that reads it, including the negative ones.
  4. `grep -rn "ADR-QD-NEXT" packages/*/src packages/*/test` is empty, and the new gate refuses one.
  5. The rescue-branch deletion checkpoint has been answered.
**Plans**: 13 plans

Plans:
- [x] 13-01 (W1): Port the one live part of lost ARCH-47 (`b0b9363`, its C3 defect, tasks T3/T4) onto current `main`: a `publicEndpoint` handler's own `guard` denial is logged exactly…
- [x] 13-02 (W1): Fix the two live defects of lost ARCH-48 (`950977f`, its T1 and T2), test-first, on current `main`: the simulation sweep cannot drop a signature (`DropSignature` is…
- [x] 13-03 (W2): Port the deepening of lost ARCH-48 (`950977f`, its T3–T8) onto current `main`: one closed field table from which the sweep, the remedies' grants, the rename, the…
- [x] 13-04 (W3): Finish the lost ARCH-48 port (`950977f`, T9–T12) on current `main`: the session gains chip commands and a `fields` view derived from the table, the Simulator renders… ⛳ checkpoint
- [x] 13-05 (W1): Port the core half of lost ARCH-56 (`d089c1d`, T2–T4 and T7) onto current `main`: one exported `EvaluationMetrics` module the core writers write through, and typed…
- [x] 13-06 (W2): Port the audit and compiler half of lost ARCH-56 (`d089c1d`, T5–T6): their metrics become typed, package-private reads, so the same vacuous-negative defect 13-05…
- [x] 13-07 (W3): Port the gate and record half of lost ARCH-56 (`d089c1d`, T1/T8/T9): three house-style rules that keep metrics declared once and read by reference, the…
- [x] 13-08 (W2): Close the http half of lost ARCH-57 (`4b1ed49`) on current `main`: pin both unguarded-route logging cadences with tests (GAP-08, lost T3), then port the two ARCH-57…
- [x] 13-09 (W2): The 13-D core tests: the precedence pin (GAP-07), the batch-under-cache-and-sink tests from lost ARCH-57 `4b1ed49` (GAP-09, test half
- [x] 13-10 (W4): 13-E, part 1: resolve every numbering placeholder (the placeholder row of GAP-11) and make the class un-reintroducible (GAP-12).
- [x] 13-11 (W5): Write Phase 13's shared registers once, after every content plan has landed: invariants, traceability, overview, ADR index, and the CCR register.
- [x] 13-12 (W6): Close Phase 13: the merge gate (`pnpm check:pr`, the derived PR gate — `scripts/run-check.mjs --skip-mutation`), a scoped mutation comparison for the files whose… ⛳ checkpoint
- [x] 13-13 (W2): 13-E, part 2 (split from 13-10 for size): the GAP-11 doc defects other than the placeholders, and lost ARCH-57 L4 (seven stale citations, two tense fixes) and L5…

### Phase 14: Audit sink deadline
**Goal**: A hung audit store can neither stall a decision nor keep the breaker closed.
**Depends on**: Phase 13 (13-C touches the audit metrics and `CircuitBreaker.ts`)
**Requirements**: AUD-01, AUD-02, AUD-03, AUD-04, AUD-05, XC-01..06
**Success Criteria** (what must be TRUE):
  1. With a trail write of `Effect.never`, `decide` settles within the deadline under `TestClock` (RED on `1721a42`).
  2. With `failureThreshold: 1`, the first hung write opens the breaker, and later writes are `Skipped`.
  3. `grep` finds no hand-written failing audit port layer in `packages/audit/test`; `driveExit.ts`'s mode table is gone.
  4. `pnpm check:pr` is green, with the ADR/BEH amendment and changeset in place.
**Plans**: 7 plans

Plans:
- [x] 14-01 (W1): Settle the phase's one human decision and prove the defect, before any source changes. ⛳ checkpoint
- [x] 14-02 (W2): Give the shipped audit doubles a per-call script (D-05): each call to `write`, `stage` or `commit` is answered by a reply from a closed union — Ok, Fail, Die,…
- [x] 14-03 (W3): Bound every audit store call by a deadline the sink owns, and count a deadline as a failed attempt.
- [x] 14-04 (W4): Rewrite every hand-built audit port in the audit tests as a scripted double, and delete `driveExit.ts`'s mode table (D-06).
- [x] 14-05 (W5): Close the door behind 14-04: refuse a hand-built audit port layer or error in tests, and remove (or demote) the legacy fail options, per the 14-01 decision (D-07).
- [x] 14-06 (W6): Write Phase 14's spec records: ADR-QD-126, the ADR-QD-044/056 amendments, the BEH-QD-251 amendment, BEH-QD-379/380, the INV-QD-035 note, traceability and CCR-QD-404.
- [x] 14-07 (W7): Close Phase 14: the package-facing docs, the changeset, the PROJECT.md decision row, the per-file mutation comparison and `pnpm check:pr`.

### Phase 15: Dock session
**Goal**: The dock's navigation is a headless session, and replay is an act that always re-seeds.
**Depends on**: Phase 13 (13-B edits `SimulationSession.ts`/`Simulator.tsx`)
**Requirements**: DOCK-01, DOCK-02, DOCK-03, DOCK-04, DOCK-05, XC-01..06
**Success Criteria** (what must be TRUE):
  1. The test "replay A → choose another policy → replay A" shows A's policy (RED on `1721a42`).
  2. `DevtoolsDock.tsx` contains no `useState` for tab, filters, selection or seed.
  3. The session's rules are tested in `test/model/` without rendering.
  4. `pnpm check:pr` is green; gate 12 is green.
**Plans**: 4 plans

Plans:
- [x] 15-01 (W1): Fix the replay-same-row defect at its root: replaying is a command on the simulation session, not a prop React may skip.
- [x] 15-02 (W2): Build the headless dock session: the dock's tab, filters, selection and the readings derived from them, as a store a test can drive without React (D-02).
- [x] 15-03 (W3): Make `DevtoolsDock` a view of the dock session: no React state for tab, filters, selection or replay
- [x] 15-04 (W4): Write Phase 15's records and close the phase green: the ADR-QD-047 amendment, BEH-QD-389/390, INV-QD-107's sources, traceability, CCR-QD-405, the changeset, a…

### Phase 16: One role-graph walk
**Goal**: The role-inheritance walk exists once, so identity keying, stack safety and first-path-wins cannot drift again.
**Depends on**: Phase 13 (soft: 13-10 fixes the stale citation in `Role.ts`; rebase on it)
**Requirements**: ROLE-01, ROLE-02, ROLE-03, ROLE-04, ROLE-05, XC-01..06
**Success Criteria** (what must be TRUE):
  1. Distinct same-named roles, a 20,000-deep chain and 20 stacked diamonds all render correctly in the devtools tree (RED on `1721a42`).
  2. `Role.ts` contains one traversal; the four former walkers are projections of it.
  3. The INV-QD-038 property test passes over random DAGs.
  4. The bench shows no flatten regression beyond noise, and a `fromRoles` improvement.
**Plans**: 4 plans

Plans:
- [x] 16-01 (W1): Give the role graph one traversal and make the devtools tree its first projection, fixing the devtools defects: the tree keys `seen` on `self.name`… ⛳ checkpoint
- [x] 16-02 (W2): Turn core's three hand-written walkers into projections of the traversal 16-01 added, and make `fromRoles` walk once.
- [x] 16-03 (W3): Finish ROLE-03 on screen.
- [x] 16-04 (W4): Record Phase 16 and run the full gate.

### Phase 17: Injective request key
**Goal**: Two port requests share a key exactly when they are the same request, and devtools replay cannot fail open on a miss.
**Depends on**: Phase 13 (13-B edits `Replay.ts`)
**Requirements**: KEY-01, KEY-02, KEY-03, KEY-04, KEY-05, XC-01..06
**Success Criteria** (what must be TRUE):
  1. The key property test passes (RED on `1721a42` for Date, NaN, Infinity, undefined keys and Set).
  2. No port description writes `JSON.stringify` for its key.
  3. Replay of a capture miss on every port follows the decided policy, with one test per port.
**Plans**: 6 plans

Plans:
- [x] 17-01 (W1): Ask the phase's one human question (D-04, KEY-04) and record the answer where the later plans read it: what does `@qadi/devtools`' replay answer for a request the… ⛳ checkpoint
- [x] 17-02 (W1): Write the phase's regression tests first and see them fail on the phase base (D-01, XC-06): the key law as a property over values chosen to collide, the totality of…
- [x] 17-03 (W2): Make the request key injective and total (D-02, D-03
- [x] 17-04 (W3): Handle the key's `Result` at every consumer (KEY-01, KEY-03), against the tree as Phases 11 and 13 left it: a refused request fails closed with the port's own typed…
- [x] 17-05 (W4): Implement the human's D-04 answer (KEY-04): what a devtools Snapshot replay answers for a request its capture never saw, on every port, with one test per port proving…
- [x] 17-06 (W5): Record the phase in the normative spec (D-05, KEY-05, XC-02) and prove the merge gate (XC-01): amend ADR-QD-094's key law, write ADR-QD-129 for the replay miss…

### Phase 18: Devtools HTTP surface
**Goal**: The devtools routes and their client agree on one address that a host can prefix.
**Depends on**: Phases 11, 12 and 13 (they edit `PermissionRegistry.ts`, the stream routes and the unguarded-route constructor 13-08 adds)
**Requirements**: SURF-01, SURF-02, SURF-03, SURF-04, XC-01..06
**Success Criteria** (what must be TRUE):
  1. The round trip under `/x/devtools` passes for stream, backlog and registry.
  2. Neither example hard-codes `__decisions` or `__permissions`.
**Plans**: 3 plans

Plans:
- [x] 18-01 (W1): Give the devtools HTTP routes (the decision stream, its JSON backlog and the permission registry) one address rule that a host can prefix, shared with the client that… ⛳ checkpoint
- [x] 18-02 (W2): Prove the shared address end to end with the real devtools reader, and move both examples onto it (SURF-02, SURF-04).
- [x] 18-03 (W3): Record Phase 18 in the spec, the overview, the website and a changeset, then prove the tree with `pnpm check:pr` (XC-01..XC-06

### Phase 19: Verdict presentation
**Goal**: Every devtools panel shows a verdict through one treatment, and each screen's panels come from one outcome reading.
**Depends on**: Phases 13 and 15 (the Simulator and dock change there first)
**Requirements**: VIEW-01, VIEW-02, VIEW-03, VIEW-04, XC-01..06
**Success Criteria** (what must be TRUE):
  1. A Denied row and a Failed row have different treatments (RED on `1721a42`).
  2. `allowOf` and the Simulator's inline narrowing are gone; the Inspector has its own test file.
**Plans**: 3 plans

Plans:
- [x] 19-01 (W1): Give every verdict on screen one treatment (D-01, D-02
- [x] 19-02 (W2): Read a decision record's outcome and obligation state once, into a closed union both screens consume (D-03
- [x] 19-03 (W3): Record Phase 19 in the normative spec (D-04, XC-02) and prove the merge gate (XC-01): two behaviours, two invariant notes, the devtools-spec statement, the…

### Phase 20: DecisionCache shared computation
**Goal**: The #64 regime is either shown unreachable or pinned and fixed at a seam that can test it with plain keys.
**Depends on**: Phase 13 (13-C/13-D touch `DecisionCache.ts`)
**Requirements**: CACHE-01, CACHE-02, CACHE-03, CACHE-04, XC-01..06
**Success Criteria** (what must be TRUE):
  1. A RED #64 test exists, or a written finding shows it unreachable (and the phase ends there).
  2. If reproduced: the existing cache tests pass unchanged and the #64 test is green.
**Plans**: 4 plans

Plans:
- [x] 20-01 (W1): Reproduce the issue-#64 follow-up gap as a RED test through `DecisionCache`'s current interface, before any extraction (D-01, CACHE-01). ⛳ checkpoint
- [x] 20-02 (W2): Extract `DecisionCache`'s single-flight protocol into a package-private module with its own seam (D-02, CACHE-02), behaviour-preserving, so the #64 gap can be pinned…
- [x] 20-03 (W3): Pin the #64 follow-up gap at the new seam and close it (CACHE-03): an abandoned shared computation leaves the in-flight table in the same step that abandons it, so…
- [x] 20-04 (W4): Record Phase 20 in the normative spec (D-04, XC-02) on whichever branch D-01 took, and prove the merge gate (XC-01).

### Progress (v1.1)

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 10. Planning reconciliation | 3/3 | Complete | 2026-11-10 |
| 11. Lost-wave security | 7/7 | Complete | 2026-11-10 |
| 12. Lost-wave integrity | 5/5 | Complete | 2026-11-10 |
| 13. Lost-wave gaps | 13/13 | Complete | 2026-11-10 |
| 14. Audit sink deadline | 7/7 | Complete | 2026-11-10 |
| 15. Dock session | 4/4 | Complete | 2026-11-10 |
| 16. One role-graph walk | 4/4 | Complete | 2026-11-10 |
| 17. Injective request key | 6/6 | Complete | 2026-11-10 |
| 18. Devtools HTTP surface | 3/3 | Complete | 2026-11-10 |
| 19. Verdict presentation | 3/3 | Complete | 2026-11-10 |
| 20. DecisionCache shared computation | 4/4 | Complete | 2026-11-10 |

</details>

<details>
<summary>✅ v1.2 Arch Wave 7 (Phases 21-29) — COMPLETED 2026-11-12 (not released)</summary>

- [x] Phase 21: Port request derived from its description, ARCH-69 (5/5 plans) — completed 2026-11-11
- [x] Phase 22: One scoped port read, ARCH-70 (4/4 plans) — completed 2026-11-11
- [x] Phase 23: Sink record fields stated once, ARCH-71 (4/4 plans) — completed 2026-11-11
- [x] Phase 24: Simulation source preparation, ARCH-72 (3/3 plans) — completed 2026-11-11
- [x] Phase 25: Session-only Simulator, ARCH-73 (5/5 plans) — completed 2026-11-11
- [x] Phase 26: Headless dock model, ARCH-74 (6/6 plans) — completed 2026-11-11
- [x] Phase 27: Bare-route module, ARCH-75 (3/3 plans) — completed 2026-11-11
- [x] Phase 28: Gate registry dependency, ARCH-76 (5/5 plans) — completed 2026-11-11
- [x] Phase 29: Small restated facts, ARCH-77 (3/3 plans) — completed 2026-11-12

Full details: [milestones/v1.2-ROADMAP.md](milestones/v1.2-ROADMAP.md) · requirements:
[milestones/v1.2-REQUIREMENTS.md](milestones/v1.2-REQUIREMENTS.md) · audit:
[milestones/v1.2-MILESTONE-AUDIT.md](milestones/v1.2-MILESTONE-AUDIT.md)

</details>

<details>
<summary>✅ v1.3 Arch Wave 8 (Phases 30-36) — COMPLETED 2026-11-13 (not released)</summary>

- [x] Phase 30: One strict-decode module, ARCH-78 (9/9 plans) — completed 2026-11-12
- [x] Phase 31: A reset supersedes its claims, ARCH-79 (5/5 plans) — completed 2026-11-12
- [x] Phase 32: Evaluation options and services stated once, ARCH-80 (4/4 plans) — completed 2026-11-12
- [x] Phase 33: One sealed evaluation layer, ARCH-81 (6/6 plans) — completed 2026-11-12
- [x] Phase 34: Diagnostics as the dock model's seventh store, ARCH-82 (9/9 plans) — completed 2026-11-12
- [x] Phase 35: The atom set owns its eviction sweep, ARCH-83 (7/7 plans) — completed 2026-11-12
- [x] Phase 36: Carried spec debt and stale records, CCR-QD-427 (14/14 plans) — completed 2026-11-13

Full details: [milestones/v1.3-ROADMAP.md](milestones/v1.3-ROADMAP.md) · requirements:
[milestones/v1.3-REQUIREMENTS.md](milestones/v1.3-REQUIREMENTS.md) · audit:
[milestones/v1.3-MILESTONE-AUDIT.md](milestones/v1.3-MILESTONE-AUDIT.md)

</details>

<details>
<summary>✅ v1.4 Arch Wave 9 (Phases 37-42) — COMPLETED 2026-11-14 (not released)</summary>

- [x] Phase 37: A scoped run that a newer run supersedes, ARCH-84 (9/9 plans) — completed 2026-11-14
- [x] Phase 38: The sink wire version stated once, ARCH-85 (4/4 plans) — completed 2026-11-14
- [x] Phase 39: Each hydration drop reason stated once, with its kind, ARCH-86 (5/5 plans) — completed 2026-11-14
- [x] Phase 40: Core owns describing a decode refusal, ARCH-87 (Breaking, devtools) (9/9 plans) — completed 2026-11-14
- [x] Phase 41: One guarded value-to-text function, ARCH-88 (6/6 plans) — completed 2026-11-14
- [x] Phase 42: A seeded question builds its own computing atom, ARCH-89 (5/5 plans) — completed 2026-11-14

Full details: [milestones/v1.4-ROADMAP.md](milestones/v1.4-ROADMAP.md) · requirements:
[milestones/v1.4-REQUIREMENTS.md](milestones/v1.4-REQUIREMENTS.md) · audit:
[milestones/v1.4-MILESTONE-AUDIT.md](milestones/v1.4-MILESTONE-AUDIT.md)

</details>

<details>
<summary>✅ v1.5 Arch Wave 10 (Phases 43-52) — COMPLETED 2026-11-16 (not released)</summary>

- [x] Phase 43: One handover module behind the enforcement entry points, ARCH-90 (Breaking, core, promise) (8/8 plans) — completed 2026-11-16
- [x] Phase 44: The hydration seed's fields stated once, ARCH-91 (Breaking, react) (6/6 plans) — completed 2026-11-16
- [x] Phase 45: The audit circuit breaker as one transition function, ARCH-92 (Breaking, audit) (8/8 plans) — completed 2026-11-16
- [x] Phase 46: The sink emitter reports what it contains, ARCH-93 (7/7 plans) — completed 2026-11-16
- [x] Phase 47: Port facts read from the description, ARCH-94 (7/7 plans) — completed 2026-11-16
- [x] Phase 48: Audit reports core's refusal and derives "lost", ARCH-95 (Breaking, audit) (8/8 plans) — completed 2026-11-16
- [x] Phase 49: Gates as the dock model's eighth store, one gate-state vocabulary, ARCH-96 (Breaking, react, devtools) (9/9 plans) — completed 2026-11-16
- [x] Phase 50: What a leaf needs from the request, stated once, ARCH-97 (8/8 plans) — completed 2026-11-16
- [x] Phase 51: Policy tag arity stated once, ARCH-98 (5/5 plans) — completed 2026-11-16
- [x] Phase 52: Core owns the predicate compile shell, ARCH-99 (5/5 plans) — completed 2026-11-16

Full details: [milestones/v1.5-ROADMAP.md](milestones/v1.5-ROADMAP.md) · requirements:
[milestones/v1.5-REQUIREMENTS.md](milestones/v1.5-REQUIREMENTS.md) · audit:
[milestones/v1.5-MILESTONE-AUDIT.md](milestones/v1.5-MILESTONE-AUDIT.md)

</details>

<details>
<summary>✅ v1.6 Arch Wave 11 (Phases 53-61) — COMPLETED 2026-11-19 (not released)</summary>

- [x] Phase 53: One module owns "the value a leaf compares", ARCH-100 (core; closes the predicate interpreter's own-property fail-open) (8/8 plans) — completed 2026-11-18
- [x] Phase 54: LeafNeeds turns every leaf's answer into a verdict, ARCH-101 (8/8 plans) — completed 2026-11-18
- [x] Phase 55: A port card is a model row, not a view join, ARCH-102 (devtools) (9/9 plans) — completed 2026-11-18
- [x] Phase 56: The gate-registry watch becomes the dock model's third feed, ARCH-103 (devtools) (13/13 plans) — completed 2026-11-18
- [x] Phase 57: untrustedDecoder states the envelope's unknown-key policy, ARCH-104 (Breaking, core, audit, react) (11/11 plans) — completed 2026-11-19
- [x] Phase 58: A stored record is its envelope in memory too, ARCH-105 (Breaking, core, http, devtools) (9/9 plans) — completed 2026-11-19
- [x] Phase 59: Admission produces the one walk environment, ARCH-106 (benchmark gate passed) (10/10 plans) — completed 2026-11-19
- [x] Phase 60: Devtools' headless interface is the feeds, ARCH-107 (Breaking, devtools) (8/8 plans) — completed 2026-11-19
- [x] Phase 61: DecisionCache is asked only the question, ARCH-108 (Breaking, core) (7/7 plans) — completed 2026-11-19

Full details: [milestones/v1.6-ROADMAP.md](milestones/v1.6-ROADMAP.md) · requirements:
[milestones/v1.6-REQUIREMENTS.md](milestones/v1.6-REQUIREMENTS.md) · audit:
[milestones/v1.6-MILESTONE-AUDIT.md](milestones/v1.6-MILESTONE-AUDIT.md)

</details>

<details>
<summary>✅ v1.7 Arch Wave 12 (Phases 62-68.1) — COMPLETED 2026-11-22 (not released)</summary>

- [x] Phase 62: Type pins that can fail, ARCH-109 (8/8 plans) — completed 2026-11-20
- [x] Phase 63: The packed-install gate probes every new public name, ARCH-110 (5/5 plans) — completed 2026-11-20
- [x] Phase 64: One throwing listener cannot silence the rest, ARCH-111 (devtools patch) (5/5 plans) — completed 2026-11-20
- [x] Phase 65: Only `admit` builds an `Admitted`, ARCH-112 (benchmark gate passed) (6/6 plans) — completed 2026-11-20
- [x] Phase 66: The decoder reads only what it declares, ARCH-113 (core patch; benchmark gate passed) (5/5 plans) — completed 2026-11-20
- [x] Phase 67: No equivalent mutants, no magic race bound, ARCH-114 (7/7 plans) — completed 2026-11-21
- [x] Phase 68: Hygiene and recorded close-outs, ARCH-115 (15/15 plans) — completed 2026-11-21
- [x] Phase 68.1: Address tech debt, DEBT-01..06 (INSERTED after the first audit) (9/9 plans) — completed 2026-11-22

Full details: [milestones/v1.7-ROADMAP.md](milestones/v1.7-ROADMAP.md) · requirements:
[milestones/v1.7-REQUIREMENTS.md](milestones/v1.7-REQUIREMENTS.md) · audit:
[milestones/v1.7-MILESTONE-AUDIT.md](milestones/v1.7-MILESTONE-AUDIT.md)

</details>

<details>
<summary>✅ v1.8 Arch Wave 13 (Phases 69-76) — COMPLETED 2026-11-23 (not released)</summary>

- [x] Phase 69: One total thrown-value-to-message module, ARCH-116 (core minor) (9/9 plans) — completed 2026-11-22
- [x] Phase 70: Hydration's drop events come from its buckets, ARCH-117 (react patch) (7/7 plans) — completed 2026-11-22
- [x] Phase 71: Developer-signal reporters resolved through one table, ARCH-118 (react patch) (8/8 plans) — completed 2026-11-22
- [x] Phase 72: A derived store behind the dock model's stores, ARCH-119 (8/8 plans) — completed 2026-11-22
- [x] Phase 73: One pure reconcile for gate registration, ARCH-120 (7/7 plans) — completed 2026-11-23
- [x] Phase 74: The simulation session's policy choice split from its runs, ARCH-121 (7/7 plans) — completed 2026-11-23
- [x] Phase 75: A declared span shape for the evaluate family, ARCH-122 (core minor, Breaking; checkpoint decided autonomously) (9/9 plans) — completed 2026-11-23
- [x] Phase 76: Remedies uses core's signature match, ARCH-123 (core and http minor, Breaking; a change, not a rejection) (8/8 plans) — completed 2026-11-23

Full details: [milestones/v1.8-ROADMAP.md](milestones/v1.8-ROADMAP.md) · requirements:
[milestones/v1.8-REQUIREMENTS.md](milestones/v1.8-REQUIREMENTS.md) · audit:
[milestones/v1.8-MILESTONE-AUDIT.md](milestones/v1.8-MILESTONE-AUDIT.md)

</details>

<details>
<summary>✅ v1.9 Arch Wave 14 (Phases 77-80) — COMPLETED 2026-11-24 (not released)</summary>

- [x] Phase 77: An audit row is a value only its codec makes, ARCH-124 (audit minor, Breaking) (7/7 plans) — completed 2026-11-24
- [x] Phase 78: `TimelineStore` owns its capacity, ARCH-125 (devtools minor, Breaking) (11/11 plans) — completed 2026-11-24
- [x] Phase 79: Feeds and the dock model take inputs only through `configure`, ARCH-126 (devtools minor, Breaking) (17/17 plans) — completed 2026-11-24
- [x] Phase 80: The highlight lens is a headless session; `instrument` resolved, ARCH-127 (react minor, Breaking; devtools patch) (13/13 plans) — completed 2026-11-24

Full details: [milestones/v1.9-ROADMAP.md](milestones/v1.9-ROADMAP.md) · requirements:
[milestones/v1.9-REQUIREMENTS.md](milestones/v1.9-REQUIREMENTS.md) · audit:
[milestones/v1.9-MILESTONE-AUDIT.md](milestones/v1.9-MILESTONE-AUDIT.md)

</details>

<details>
<summary>✅ v1.10 Arch Wave 15 (Phases 81-84) — COMPLETED 2026-11-25 (not released)</summary>

- [x] Phase 81: The dock model applies every input whatever a listener throws, ARCH-128 (devtools patch; live defect) (11/11 plans) — completed 2026-11-25
- [x] Phase 82: `QadiProvider`'s registry has one owner for its lifetime, ARCH-129 (react patch; live defect) (10/10 plans) — completed 2026-11-25
- [x] Phase 83: The diagnostics feed folds its reading as a value, ARCH-130 (devtools minor, Breaking) (11/11 plans) — completed 2026-11-25
- [x] Phase 84: `useConfigured` requires `configure`, and the review's small finds, ARCH-131 (devtools patch) (13/13 plans) — completed 2026-11-25

Full details: [milestones/v1.10-ROADMAP.md](milestones/v1.10-ROADMAP.md) · requirements:
[milestones/v1.10-REQUIREMENTS.md](milestones/v1.10-REQUIREMENTS.md) · audit:
[milestones/v1.10-MILESTONE-AUDIT.md](milestones/v1.10-MILESTONE-AUDIT.md)

</details>

<details>
<summary>✅ v1.11 Arch Wave 16 (Phases 85-91) — COMPLETED 2026-11-27 (not released)</summary>

- [x] Phase 85: The dock's hydration block is a model row, ARCH-132 (devtools patch) (11/11 plans) — completed 2026-11-25
- [x] Phase 86: `QadiProvider`'s registry lifetime has a React-free owner, ARCH-133 (react patch) (8/8 plans) — completed 2026-11-25
- [x] Phase 87: One scoped run that states its stop, ARCH-134 (devtools and core patches) (11/11 plans) — completed 2026-11-25
- [x] Phase 88: `StoppedBox` keys itself and owns the announce-once rule, ARCH-135 (devtools patch) (10/10 plans) — completed 2026-11-26
- [x] Phase 89: One admission step for a host's audit batch, ARCH-136 (audit patch) (11/11 plans) — completed 2026-11-26
- [x] Phase 90: The remaining per-port facts live on the port description, ARCH-137 (core minor, Breaking) (16/16 plans) — completed 2026-11-26
- [x] Phase 91: Named barrels, and visibility-only files folded away, ARCH-138 (core, react, audit, devtools patches) (21/21 plans) — completed 2026-11-27

Full details: [milestones/v1.11-ROADMAP.md](milestones/v1.11-ROADMAP.md) · requirements:
[milestones/v1.11-REQUIREMENTS.md](milestones/v1.11-REQUIREMENTS.md) · audit:
[milestones/v1.11-MILESTONE-AUDIT.md](milestones/v1.11-MILESTONE-AUDIT.md)

</details>

<details>
<summary>✅ v1.12 Arch Wave 17 (Phases 92-99) — COMPLETED 2026-11-30 (not released)</summary>

- [x] Phase 92: The gates join reads the feed's closed unions, ARCH-139 (devtools patch) (16/16 plans) — completed 2026-11-27
- [x] Phase 93: Hydration is tested through its plan, ARCH-140 (react patch) (18/18 plans) — completed 2026-11-27
- [x] Phase 94: The audit files that dodge a cycle fold into their owners, ARCH-141 (audit patch) (22/22 plans) — completed 2026-11-27
- [x] Phase 95: The configure prologue owns the held input, ARCH-142 (devtools patch) (21/21 plans) — completed 2026-11-28
- [x] Phase 96: Gate-kind facts live beside `GateKind`, ARCH-143 (react patch) (19/19 plans) — completed 2026-11-28
- [x] Phase 97: The signature answer goes into the one verdict row, ARCH-144 (core minor, Breaking; devtools patch) (18/18 plans) — completed 2026-11-28
- [x] Phase 98: One leaf read keyed by leaf tag, ARCH-145 (core and http minors, Breaking) (19/19 plans) — completed 2026-11-29
- [x] Phase 99: The review's small finds, ARCH-146 (core minor, Breaking; react and devtools patches) (15/15 plans) — completed 2026-11-30

Full details: [milestones/v1.12-ROADMAP.md](milestones/v1.12-ROADMAP.md) · requirements:
[milestones/v1.12-REQUIREMENTS.md](milestones/v1.12-REQUIREMENTS.md) · audit:
[milestones/v1.12-MILESTONE-AUDIT.md](milestones/v1.12-MILESTONE-AUDIT.md)

</details>

<details>
<summary>✅ v1.13 Audit Fixes (Phases 100-108, plus 101.1) — COMPLETED 2026-11-29 (not released)</summary>

- [x] Phase 100: A rule effect or leaf scope outside its union fails closed (core, devtools patches) (6/6 plans) — completed 2026-11-27
- [x] Phase 101: A deny rule that cannot get an answer refuses (core minor, Breaking) (15/15 plans) — completed 2026-11-27
- [x] Phase 101.1: `not(...)` and a composite matcher keep a Deny row's "can't answer" (INSERTED; core, Breaking) (10/10 plans) — completed 2026-11-28
- [x] Phase 102: The decision cache is keyed on a snapshot (core, react patches) (11/11 plans) — completed 2026-11-28
- [x] Phase 103: A hydration seed is never served to another subject (react patch) (15/15 plans) — completed 2026-11-28
- [x] Phase 104: Children see `Rechecking` while a subject change is pending (react patch) (10/10 plans) — completed 2026-11-28
- [x] Phase 105: The audit circuit breaker never abandons a live probe (audit patch) (8/8 plans) — completed 2026-11-28
- [x] Phase 106: Audit staging has its own breaker (audit) (22/22 plans) — completed 2026-11-29
- [x] Phase 107: `decodeDecisionStream` buffers with a bound (core, devtools) (11/11 plans) — completed 2026-11-29
- [x] Phase 108: A port request key refuses a host value it cannot walk within a budget (core minor, devtools patch) (12/12 plans) — completed 2026-11-29

Full details: [milestones/v1.13-ROADMAP.md](milestones/v1.13-ROADMAP.md) · requirements:
[milestones/v1.13-REQUIREMENTS.md](milestones/v1.13-REQUIREMENTS.md) · audit:
[milestones/v1.13-MILESTONE-AUDIT.md](milestones/v1.13-MILESTONE-AUDIT.md)

</details>

## 🚧 v1.14 Arch Wave 18 (Phases 109-114)

### Overview

Wave 18 resolves the six candidates of the 2026-11-30 architecture review, one phase each, strictly serial, in the order the review ranked them, and every candidate ends in a change or a recorded decision. The review was scoped to the hot spots of the last twelve milestone merges (the devtools model, react hydration, the core leaf path, the audit sink) and checked against `spec/decisions` 001 to 221. Phase 109 is the wave's one contradiction with the spec and the only phase that changes what a user sees: ADR-QD-169 moved the questions thunk into the gates feed, but the join still waits for the diagnostics poll's first sample, so a dying diagnostics collector blanks the Questions tab while the feed holds the rows (devtools; its RED test is the wave's one owner-approved change to characterisations: panel cells 3, 5 and 6, two `ConfigureFirstRender` lines and the Phase 92 join golden's poll axis). Phase 110 gives the audit sink one guarded store call, so the probe bound cannot differ from the deadline and the permit interface shrinks (audit). Phase 111 states a leaf's judgement once, with its undetermined bit carried by the type, for `evaluate` and `toPredicate` alike (core). Phase 112 makes `planHydration` return the verified seeds as values instead of planting them (react). Phase 113 folds the per-question seed standing into the registry's subject history, **opens with a probe of ADR-QD-217's reset residual and may close as a recorded decision** (react). Phase 114 gathers the resource-scoped read into `ScopedLeaf.ts`, **is speculative and may close as a recorded rejection** (core). `.planning/phases/_WAVE18-CONTEXT.md` holds the decisions, order, reserved ids and per-phase evidence, and `.planning/phases/_WAVE18-REVIEW.html` is the review; they are the planner's primary input. No milestone research was run (owner, 2026-12-01): `.planning/research/` holds Wave 17's files and is not this wave's input. Branch `arch-wave-18`, off `main` at `184fcf26` (v1.12 merged as #173, v1.13 as #172). No dependency or version changes: every API the wave needs is installed.

**The six phases and their order are fixed (2026-12-01).** Scope (all six), order and research (skipped) are the owner's decisions; nothing is added, merged, split or reordered, whatever the `fine` granularity setting would suggest: each review candidate is one phase (D1). Phase directories (`.planning/phases/QD-<N>-<kebab-title>`) are created by the discuss and plan steps, not by this roadmap.

**Standing direction (owner, unchanged):** the cleanest, most complete design wins, not the simplest, and the project is not in production, so compatibility is never the tiebreaker. Nobody is asked: each grey area is decided at its phase's discuss step and recorded there as decided, with the rejected options. The changeset policy carries from v1.12 (a patch per edited public package; none for package-private moves; a **Breaking** minor and an upgrade-guide entry for a Breaking change). Nothing is released or published, no version-packages PR is merged, and the branch is not merged and not pushed. Public names near the wave, for the Breaking calls the plans make: `@qadi/core` exports `isHeld` and `LeafOutcome` from `LeafNeeds.ts` (Phase 111 touches that module); `@qadi/devtools` exports `AskedRead`, `RegistryRead`, `GatesSnapshot`, `GatesFeed` and `GatesFeedInputs` (Phase 109); nothing the audit breaker, the hydration planner, `SeedStanding`, `SubjectAtom` or `ScopedLeaf` declares is in a barrel (Phases 110, 112, 113 and 114 are package-private unless a plan finds otherwise).

Order: the gates feed (109), the audit store call (110), the leaf judgement (111), the hydration planner (112), seed admission (113), then the scoped read (114). **Execution order: phases run strictly one at a time, in numeric order (109 → 114).** Every records plan edits the same spec registers (CCR tail, invariants, traceability, `index.yaml`, `overview.md`, behaviour docs) and `use_worktrees` is false, so each phase depends on the previous one. **109, 110, 111 and 112 open with a characterisation or a RED test on the phase base; 113 opens with a probe; 114 opens with its discuss-step decision.**

**Decisions** (`_WAVE18-CONTEXT.md`, all locked):

| Decision | Phase | What it fixes |
|----------|-------|---------------|
| D1 | all | All six review candidates become phases (owner, 2026-12-01) |
| D2 | all | Research skipped at milestone level (owner); `.planning/research/` is Wave 17's and is not input |
| D3 | all | Order 109 → 114, strictly serial, in the review's rank: 111 before 114 (both edit `LeafNeeds.ts` and `PortAccess.ts`); 112 before 113 (both edit the seed path: `HydrationEngine.ts`, `SeededQuestion.ts`, `QadiAtoms.ts`) |
| D4 | all | Branch `arch-wave-18` off `main` at `184fcf26`; no merge, no push, no release |
| D5 | 109 | Cells 5 and 6 of `QuestionsPanel.feed.characterisation.test.tsx` ("5 no thunk, poll starting", "6 thunk handed, stopped before a sample") change on purpose to match ADR-QD-169 ("a poll that stops still shows the questions"); owner-approved 2026-12-01, recorded in the phase's ADR and CCR row; no other cell of that file changes |
| D6 | 114 | Speculative: closing as a recorded rejection (ADR + CCR, no code change) is an acceptable outcome; the review's own test is "worth raising only if a new scoped port is planned" |
| D7 | 113 | Re-check ADR-QD-217's reset residual (note 1.5) before committing to the merge; if the two records are not redundant, the phase closes as a recorded decision |
| D8 | all | Every other choice is decided at its phase's discuss step under the standing instruction and recorded there as decided, with the rejected options |

**Grey areas each phase's discuss step decides** (the requirements leave them open; none is decided here):

| Phase | Decided at the discuss step |
|-------|-----------------------------|
| 109 | Where the feed's read state and cadence live, and how a stopped or dying poll is told from a never-started one; whether `GatesSnapshot` or `GatesFeedInputs` change shape (a Breaking minor with an upgrade-guide entry if so); a new ADR-QD-222 or ADR-QD-169 amended with 222 named unused |
| 110 | The module's name and seam (package-private; no join to core's port registry, which ADR-QD-126 rejected); how the probe bound is derived from the deadline so a mismatch cannot be written; a new ADR-QD-223 or a one-line amendment of ADR-QD-126 |
| 111 | The step's home (`LeafNeeds.ts` or `PortAccess.ts`; no new file, ADR-QD-167); the closed outcome's shape, and whether the public `isHeld` and `LeafOutcome` move (a Breaking minor with an upgrade-guide entry if so) |
| 112 | The `[question, seed]` pair's type; whether `HYDRATION_SEAM_BUDGET`'s count moves (then with its AGENTS.md table, in one commit); a new ADR-QD-225 or ADR-QD-206 amended with 225 named unused |
| 113 | The probe's verdict (proceed, or close as a recorded decision); if proceeding, which subject arms of `stepSeedIn` and which `Unclaimed`/`Held`/`Spent` rows go |
| 114 | Gather the scoped route into `ScopedLeaf.ts`, or a recorded rejection with the rejected option written down |

**Every phase** carries the seven cross-cutting requirements (WX-01..07): `pnpm check:pr < /dev/null` green at the end of each phase; its ADR (or "Unused" in its CCR row), CCR, BEH/INV and traceability records using only its reserved numbers, never `node scripts/next-id.mjs`; `spec/overview.md` names every added export and drops every removed one (gate 13), and gate 14 probes every changed public signature; no new `as`, `!`, `any`, `switch`, `Effect.fnUntraced`, `async`/`await` in src, ambient `console`/`process.env`/clock, `Record<string, unknown>`, `// Stryker disable` or module-scope `let`, and a budget changes only together with its AGENTS.md table in one commit; coverage held (core at least 95 percent, the others at least 90) and the Stryker score of every touched file re-taken per phase at the phase base and at close with the same invocation (a `RENAMED` map for moves), a drop closed with a test and never re-baselined; a characterisation or regression test written on the phase base before any behaviour change (RED for a change, green for preserved behaviour; a RED expectation is amended only with the owner's approval, which Phase 109's characterisation amendments already have), every new check shown failing once with its scratch variant and failing text recorded, every move recording its `pnpm circular` verdict; no D-numbers, plan-local ids or phase numbers in shipped source, test titles or BDD scenarios, and nothing released, published, pushed or merged, and nothing under `.planning/milestones` staged with `git add -A`. House rules, verify-command hygiene and the Stryker procedure are in `.planning/phases/_SHARED-CONTEXT.md`, overridden where `_WAVE18-CONTEXT.md` says so. A record's plan is the phase's last plan. Tooling carry-overs: zsh `grep` is an alias, so use `bash -c` or `/usr/bin/grep`; never `git add -A` (untracked `*-REVIEW*.iter*.md`, `.agents/` and `.codex/`); `spec-revise.mjs` needs `--date`; every line number in this wave is against `184fcf26` and must be re-read at each phase base.

**Soft edges** (from `_WAVE18-CONTEXT.md` and the files each phase edits; serial order covers all of them):

| Edge | Strength | Reason |
|------|----------|--------|
| 111 → 114 | hard | both edit `LeafNeeds.ts` and `PortAccess.ts`; 114's scoped route is read against the post-111 judgement step |
| 112 → 113 | hard | both edit the seed path (`HydrationEngine.ts`, `SeededQuestion.ts`, `QadiAtoms.ts`); 113 reads the post-112 seed path |
| 109, 110 | independent | `@qadi/devtools` and `@qadi/audit` share no source with the rest; serial order only |
| all | serial order | every records plan edits the same spec registers (CCR tail, invariants, traceability, `index.yaml`, `overview.md`) |

**Numbering reserved for v1.14** (the whole block is held in the shared reservation file, `$(git rev-parse --git-common-dir)/qadi-reserved-ids.json`, set to CCR 507, ADR 227, BEH 877, INV 462 on 2026-12-01; never run `node scripts/next-id.mjs` while executing these phases, because every call writes a reservation; name an unused reservation "Unused:" in the phase's CCR row; an amendment of an existing ADR leaves its new ADR number unused and says so; pass `--date 2026-12-01`, or the real date of the edit, to `spec-revise`). Next free on `184fcf26`: ADR-QD-222, CCR-QD-502, BEH-QD-848, INV-QD-451. Highest ARCH is ARCH-146; ARCH-147 to 152 are this wave's. ADR Document IDs equal the file number (gate 10).

| Phase | ARCH | ADR-QD | CCR-QD | BEH-QD | INV-QD |
|---|---|---|---|---|---|
| 109 | 147 | 222 | 502 | 848–852 | 451–452 |
| 110 | 148 | 223 | 503 | 853–857 | 453–454 |
| 111 | 149 | 224 | 504 | 858–862 | 455–456 |
| 112 | 150 | 225 | 505 | 863–867 | 457–458 |
| 113 | 151 | 226 | 506 | 868–872 | 459–460 |
| 114 | 152 | 227 | 507 | 873–877 | 461–462 |

**Out of scope** (recorded, not planned): the per-port `*Retrying`/`*Bounded`/`*TimingOut` exports (one-line derivations and public interface, ADR-QD-094); deleting `Evaluate.ts` (it is the public `evaluate` name); merging the hydration drop vocabulary (ADR-QD-152/183/206 reject the obvious merges); devtools' `*Like` copies of react types (ADR-QD-053, checked by the example's dock-wiring test); `SimulationSession`'s setters (ADR-QD-192 decision 11); a shared child-walk driver for Walk/Predicate (ADR-QD-073, measured and rejected; Phase 111 leaves composites alone); a new module for the leaf judgement or the hydration planner (ADR-QD-167 and ADR-QD-206 rejected sibling modules); joining the audit store call to core's port registry (ADR-QD-126; Phase 110 does not reopen it); upgrading any dependency; formatting with `oxfmt` (AGENTS.md §17); merge, release or publish. Carried forward as future work: aligning `@qadi/react`'s swallowing gate registry with ADR-QD-177's rethrow contract; structural (deep) identity for feed inputs; exporting the lens session from `@qadi/devtools`' barrel; the upstream `@effect/atom-react` `RegistryProvider`, which has the same dispose-in-cleanup shape as the defect v1.10 Phase 82 fixed; `QadiProvider`'s three instrumentation decisions, testable only by rendering; the generic `QuestionBook`'s error message naming `makeQadiAtoms: maxTrackedQuestions`.

### Phases

- [x] **Phase 109: The gates feed alone owns "what has been asked"** - The feed owns precedence, read state and cadence, so a dying diagnostics collector no longer blanks the Questions tab; `JoinSources`, `joinSourcesOf` and `QuestionsView.Unsampled` are deleted (ARCH-147, devtools; the one phase that changes what a user sees; the approved characterisation amendments change on purpose) (completed 2026-12-01)
- [x] **Phase 110: One guarded store call for the audit sink** - A package-private module owns permit, deadline and probe bound with a closed `shed | failed | ok` result, held three times; the sink keeps only the order stage → write → commit and the probe-bound mismatch cannot be written (ARCH-148, audit) (completed 2026-12-02)
- [x] **Phase 111: A leaf's judgement, stated once for both interpreters** - One judgement step returns a closed outcome with its undetermined bit carried by the type, and the `evaluate` and `toPredicate` leaf arms only translate it (ARCH-149, core; opens with a golden over every leaf tag and outcome) (completed 2026-12-02)
- [x] **Phase 112: The hydration planner returns seeds; it doesn't plant them** - `planHydration` takes no lookup and returns `[question, seed]` pairs beside its events, and `hydrateWith` is the one place that opens, holds and emits (ARCH-150, react; opens with a RED test) (completed 2026-12-02)
- [x] **Phase 113: One seed-admission rule, not two state machines** - The registry's subject history alone decides whose seed it is and the per-question state shrinks to "answered yet", or the phase closes as a recorded decision after re-checking ADR-QD-217's reset residual (ARCH-151, react; opens with a probe) (completed 2026-12-02)
- [x] **Phase 114: The resource-scoped read, gathered into ScopedLeaf** - `ScopedLeaf.ts` owns the live read, the fixture judgement, the `Any`/`Resource` choice and the scope predicate for the three scoped ports, or the phase closes as a recorded rejection (ARCH-152, core; speculative) (completed 2026-12-02)

### Phase Details

### Phase 109: The gates feed alone owns "what has been asked"

**Goal**: The Questions tab shows the rows the gates feed holds whether or not the diagnostics poll ever sampled, because the feed alone owns precedence, read state and cadence and the diagnostics status never reaches the questions join.
**Live defect**: yes (devtools; ADR-QD-169 moved the questions thunk into the gates feed, but the join still waits for the diagnostics poll's first sample, so a dying diagnostics collector blanks the Questions tab while the feed holds the rows; cell 6 of the characterisation pins that empty panel).
**Breaking**: yes, decided at discuss (109-CONTEXT D-14): `GatesSnapshot` gains `supplied`, `joinQuestions` takes the snapshot, and `QuestionsView.Unsampled` goes, so this is a Breaking `@qadi/devtools` minor with a 0.13 upgrade-guide section. The planning-time forecast was "not expected" (`QuestionsView`, `JoinSources`, `joinSourcesOf` and `isUnsampled` are not in the `@qadi/devtools` barrel; `GatesSnapshot`, `GatesFeed` and `GatesFeedInputs` are, so a changed shape there is a Breaking minor with an upgrade-guide entry per WX-03; otherwise a patch). Fixes the contradiction with ADR-QD-169; amends ADR-QD-205 (the unsampled member) and ADR-QD-198 ("three predicates stay distinct").
**Depends on**: Nothing in v1.14 (first phase; serial order).
**Requirements**: GOWN-01, GOWN-02, GOWN-03, GOWN-04. Cross-cutting: WX-01, WX-02, WX-03, WX-04, WX-05, WX-06, WX-07
**Packages**: `@qadi/devtools` (`model/DockModel.ts`, `model/Gates.ts`, `model/GatesFeed.ts`, `react/QuestionsPanel.tsx`, `QuestionsPanel.feed.characterisation.test.tsx`, the Gates and DockModel tests, `spec/behaviors`, `spec/overview.md`, a changeset per the policy)
**Records**: ARCH-147; ADR-QD-222 (new, or ADR-QD-169 amended and 222 named unused; ADR-QD-205 and ADR-QD-198 amended; the owner's 2026-12-01 approval of the characterisation amendments (panel cells 3, 5 and 6, the two `ConfigureFirstRender` lines, the join golden's poll axis) recorded here and in the CCR row); CCR-QD-502; BEH-QD-848 to 852; INV-QD-451 to 452
**Evidence** (`_WAVE18-CONTEXT.md`, at `184fcf26`; re-verify at the phase base): `DockModel.ts` ≈206-213, ≈281 (`unsampled: isUnsampled(snapshot.status)`) and ≈346-355 (`joinSourcesOf(…, isUnsampled(shownReading.getSnapshot().status))`); `Gates.ts` ≈319-325 (`QuestionsView.Unsampled`), ≈353-373 (`JoinSources`, `joinSourcesOf(…, pollUnsampled)`) and ≈431-451; `GatesFeed.ts` ≈261-299; `QuestionsPanel.tsx` ≈179. After: precedence (supplied list over thunk), read state and cadence sit in the gates feed; the diagnostics poll feeds only the diagnostics cards; blast radius stays inside `@qadi/devtools`.

**Success Criteria** (what must be TRUE):
  1. A regression test written on the phase base is RED there and green after: with a questions thunk handed and the diagnostics poll starting, or stopped (or dying) before its first sample, the Questions tab shows the feed's rows; the characterisation cells that pin the withheld list change to that outcome with the owner's 2026-12-01 approval recorded in the phase's ADR and CCR row (panel cells 3, 5 and 6, the `STARTING`/`STARTING_B` lines of `ConfigureFirstRender.characterisation.test.tsx`, and the Phase 92 join golden's poll axis: 12 cells change, 84 keep their values), and every other characterisation value stays unedited and green (GOWN-01).
  2. The gates feed owns precedence (a supplied list wins over the thunk), its own read state and its own cadence; the diagnostics status no longer crosses into the questions join, and the dock model's questions store reads only the gates feed (GOWN-02).
  3. `JoinSources`, `joinSourcesOf`, `QuestionsView.Unsampled` and `isUnsampled`'s use in the join are deleted with no replacement union added, the panel's unsampled render path goes with them, and the Questions tests need no diagnostics double (GOWN-03).
  4. ADR-QD-222 records the phase (or ADR-QD-169 is amended and 222 named unused in CCR-QD-502), ADR-QD-205 and ADR-QD-198 are amended, the affected BEH/INV entries, overview rows and named-barrel groups move with it, and `pnpm circular` stays clean (GOWN-04).

**Planning notes**: Plan 1 is the base: the RED test and the approved characterisation amendments (panel cells 3, 5 and 6, two `ConfigureFirstRender` lines, the join golden's poll axis), with the approval recorded, and the Stryker base of the touched model files. The discuss step decides the grey areas above. Constraints that are findings: v1.12's Phase 92 recorded that `Gates.ts` importing `GatesFeed.ts` closes a cycle even as `import type`, so any new home for the read state is checked with `pnpm circular` before the move; ADR-QD-205's unsampled member and ADR-QD-198's "three predicates stay distinct" are amended, not silently contradicted; the Questions tests lose their diagnostics double, so deleting it is part of the proof. Stryker: `stryker.devtools.mjs` measures `Gates.ts` and `DockModel.ts`; a changed or new module with no base is held to no `Survived` and no `NoCoverage`.
**Plans**: 12/12 plans complete

Plans:
**Wave 1**
- [x] 109-01-PLAN.md — the instruments: the Stryker, coverage and surface bases and the base suites, before any change

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 109-02-PLAN.md — the regressions written on the base and seen RED; the join golden's 12 unsampled cells flipped to their sampled twins

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 109-03-PLAN.md — the characterisation audit, the forecast of every move, and the owner's decision on the moves the approval does not name (checkpoint)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 109-04-PLAN.md — tracer: a supplied list wins inside the gates feed, end to end from the dock, and the thunk is not read

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 109-05-PLAN.md — the join reads the feed's snapshot alone; `JoinSources`, `joinSourcesOf` and `Unsampled` deleted; the approved amendments

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 109-06-PLAN.md — the join golden loses its poll axis, 96 cells to 48

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 109-07-PLAN.md — the questions' own cadence: `questionsIntervalMillis` and `DEFAULT_QUESTIONS_INTERVAL_MILLIS`; the `pnpm circular` verdict

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 109-08-PLAN.md — gate 14 probes, the example, the Breaking changeset and the 0.13 upgrade section

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 109-09-PLAN.md — ADR-QD-222, the amendments of ADR-QD-169, 192, 198 and 205, and the CCR-QD-502 row

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 109-10-PLAN.md — BEH-QD-848..852, INV-QD-451..452, the restated entries, traceability and overview rows

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 109-11-PLAN.md — the mutation, coverage and surface closes

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 109-12-PLAN.md — the phase-close audits and `pnpm check:pr`

**UI hint**: no (the Questions tab renders the same rows with the same markup; the unsampled render path is deleted and a dead diagnostics poll no longer blanks the tab; no visual change)

### Phase 110: One guarded store call for the audit sink

**Goal**: A store call from the audit sink is guarded in exactly one place (permit, deadline placed inside the attempt, probe bound equal to its own deadline by construction, a closed `shed | failed | ok` result), and the sink keeps only the order stage → write → commit.
**Live defect**: no.
**Breaking**: no (`@qadi/audit`; the breaker and the sink's internals are not in the barrel, so no export changes are expected and the changeset follows the policy, expected a patch). Fits ADR-QD-219 (three breakers, three instances) and keeps ADR-QD-158's `step`; ADR-QD-126 gets a one-line amendment on where `bounded` lives. Does not reopen ADR-QD-126's rejected "join core's port registry".
**Depends on**: Phase 109 (serial order only; `@qadi/devtools` and `@qadi/audit` share no source).
**Requirements**: SCALL-01, SCALL-02, SCALL-03, SCALL-04. Cross-cutting: WX-01, WX-02, WX-03, WX-04, WX-05, WX-06, WX-07
**Packages**: `@qadi/audit` (`AuditDecisionSinkLive.ts`, `CircuitBreaker.ts`, one new package-private module, the sink and breaker tests, the new module's own test, `spec/behaviors`, a changeset per the policy)
**Records**: ARCH-148; ADR-QD-223 (new, or ADR-QD-126 amended on where `bounded` lives and 223 named unused; ADR-QD-219 cited); CCR-QD-503; BEH-QD-853 to 857; INV-QD-453 to 454
**Evidence** (`_WAVE18-CONTEXT.md`, at `184fcf26`; re-verify at the phase base): `AuditDecisionSinkLive.ts` ≈192-315: `commitEntry` ≈243, `stageEntry` ≈269 and `attemptWrite` ≈300 each repeat `breaker.withPermit`, a match on `Refused | Admitted`, `bounded(call)` inside `admitted.attempt` (ADR-QD-126 D-03, restated in four comments), `Exit.isFailure`, then `shed | failed | ok`. `CircuitBreaker.ts` ≈100-188: `probeBound` ≈108 (`= storeCallTimeout` is an unchecked convention; the tests use `Duration.zero`), `Admitted.probe`, and `generation` ≈133. After: the probe-bound mismatch cannot be written, the permit interface shrinks, and the deadline matrix moves out of the 656-line sink test.

**Success Criteria** (what must be TRUE):
  1. A characterisation written on the phase base pins, for each of commit, stage and write, the outcome matrix (refused → shed, deadline exceeded → failed, store failure → failed, success → ok) and the probe's bound, and is green before and after (SCALL-01).
  2. One package-private module owns a guarded store call (permit, deadline placed inside the attempt, probe bound equal to its own deadline by construction, a closed three-way `shed | failed | ok` result), the sink holds three instances of it and keeps only the order stage → write → commit (SCALL-02).
  3. The "probe bound = store-call timeout" convention can no longer be broken: the bound is not a separately supplied value (a scratch variant that supplies one is shown failing), the permit interface no longer exposes `probe` or `generation` to the sink, and ADR-QD-158's `step` is unchanged (SCALL-03).
  4. The deadline matrix moves from the sink test into the guarded call's own test and the sink test keeps the ordering cases; ADR-QD-223 records the phase (or ADR-QD-126 gets its one-line amendment and 223 is named unused in CCR-QD-503), ADR-QD-219 is cited, and ADR-QD-126's rejected "join core's port registry" stays rejected (SCALL-04).

**Planning notes**: Plan 1 is the characterisation and the Stryker base of `AuditDecisionSinkLive.ts` and `CircuitBreaker.ts`. Constraints that are findings: no join to core's port registry (the audit ports stay outside it, ADR-QD-126), no `Effect.fnUntraced` (`UNTRACED_BUDGET`), no `switch` (`SWITCH_BUDGET`), and the audit port doubles stay scripted through `AuditPortReply` (`AUDIT_HAND_LAYER_BUDGET` is empty today and stays so); the moved matrix keeps every case as a row with its own literal expectation; a new module records its `pnpm circular` verdict.
**Plans**: 12/12 plans complete

Plans:
- [x] 110-01 (W1): Record the phase base: the Stryker base of the sink, the breaker and the absent guarded-call module, the coverage and surface bases, and the base suites
- [x] 110-02 (W2): Characterise, on the base, every audit store call's outcomes and its probe's bound for write, stage and commit, with the discrimination recorded
- [x] 110-03 (W3): The characterisation audit, and the BRKR-04 adapter reading probe and generation from the span and the transitions metric (owner-approved, 2026-12-01)
- [x] 110-04 (W4): Tracer: the package-private guarded store call, wired through the sink's commit path
- [x] 110-05 (W5): The trail and staging calls go through guarded store calls; the sink keeps only the order stage, write, commit
- [x] 110-06 (W6): The guarded call's own deadline, bound and refusal rows; the deadline matrix moves out of the sink test (owner-approved, 2026-12-01)
- [x] 110-07 (W7): Refuse a separately supplied bound (type pin) and gate the breaker's construction to the guarded call (`[guarded-store-call]`)
- [x] 110-08 (W8): The breaker hands out a permit that carries only its attempt; `step` unchanged
- [x] 110-09 (W9): ADR-QD-223 and dated amendments to ADR-QD-126, ADR-QD-158 and ADR-QD-219; open CCR-QD-503
- [x] 110-10 (W10): BEH-QD-853..857, INV-QD-453..454, traceability, the patch changeset, CCR-QD-503 completed
- [x] 110-11 (W11): Mutation, coverage and surface closes against the base
- [x] 110-12 (W12): Rerun the phase audits and `pnpm check:pr` at the phase head

**UI hint**: no

### Phase 111: A leaf's judgement, stated once for both interpreters

**Goal**: A leaf's judgement (held, not held, undetermined or error, with the undetermined bit) is decided in one step whose closed outcome carries the bit in its type, so `evaluate` and `toPredicate` only translate it and neither can drop the undetermined mark.
**Live defect**: no (correct today only because some outcomes happen to be binary).
**Breaking**: decided at plan time (`@qadi/core`; `isHeld` and `LeafOutcome` are public from `LeafNeeds.ts`, so a change to either is a Breaking minor with an upgrade-guide entry per WX-03; otherwise a patch). ADR-QD-163 D-2 (the absence check stays separate), D-5 (`evaluateNode` stays the budgeted switch), ADR-QD-167 (no sibling module) and ADR-QD-073 (the composite driver) stand untouched; AGENTS.md §5's traced port reads stay.
**Depends on**: Phase 110 (serial order only; `@qadi/audit` and `@qadi/core` share no touched source). Phase 114 depends on this phase's settled files.
**Requirements**: LJUDG-01, LJUDG-02, LJUDG-03, LJUDG-04. Cross-cutting: WX-01, WX-02, WX-03, WX-04, WX-05, WX-06, WX-07
**Packages**: `@qadi/core` (`Walk.ts`, `Predicate.ts`, `LeafNeeds.ts`, `PortAccess.ts`, the leaf tests and type pins, `spec/behaviors`, `spec/overview.md` if `isHeld` or `LeafOutcome` move, a changeset per the policy)
**Records**: ARCH-149; ADR-QD-224 (new; ADR-QD-163 and ADR-QD-167 cited as standing); CCR-QD-504; BEH-QD-858 to 862; INV-QD-455 to 456 (the INV/BEH entries naming the per-arm order restated)
**Evidence** (`_WAVE18-CONTEXT.md`, at `184fcf26`; re-verify at the phase base): `Walk.ts` ≈115-116, ≈201-304 and ≈345-414 (about 10 arms); `Predicate.ts` ≈151, ≈471-497 and ≈717-724 (about 6 arms); `LeafNeeds.ts`; `PortAccess.ts` ≈630-682. Each arm restates `absenceOf → errorOf → readLeaf → LEAF_VERDICTS[tag]` and, in `evaluate`, then chooses `deny` or `denyFor`, which decides whether the undetermined mark (ADR-QD-214/215) survives. After: `evaluate` maps outcome → sentence, `toPredicate` maps outcome → fold, and the leaf matrix is tested once.

**Success Criteria** (what must be TRUE):
  1. A golden written on the phase base pins, for every leaf tag and every outcome (held, not held, undetermined, error), both `evaluate`'s decision and trace mark and `toPredicate`'s fold, and is green before and after (LJUDG-01).
  2. One judgement step, homed in `LeafNeeds.ts` or `PortAccess.ts` with no new file (ADR-QD-167), returns a closed outcome together with its undetermined bit, carried by the type; the absence check stays separate (ADR-QD-163 D-2) (LJUDG-02).
  3. The `evaluate` and `toPredicate` leaf arms only translate that outcome and no arm chooses between `deny` and `denyFor`, so an arm that drops the undetermined mark fails to compile (a scratch variant shown failing); `evaluateNode` stays the budgeted switch (`SWITCH_BUDGET` unchanged), the traced port reads stay `Effect.fn`, and ADR-QD-073 is untouched (LJUDG-03).
  4. The leaf matrix is tested once against the judgement step, not twice through each interpreter; ADR-QD-224 records the phase, and the INV/BEH entries naming the per-arm order move with it (LJUDG-04).

**Planning notes**: Plan 1 is the golden, green on the base, and the Stryker base of `Walk.ts`, `Predicate.ts`, `LeafNeeds.ts` and `PortAccess.ts`. Constraints that are findings: `evaluateNode` and the two matcher switches are the budgeted three (`SWITCH_BUDGET`), and the three untraced composite functions are the budgeted `Effect.fnUntraced` (`UNTRACED_BUDGET`); neither count moves. The absence check keeps its own place; the judgement step does not read it.
**Plans**: 13/13 plans complete

Plans:
- [x] 111-01 (W1): Record the phase base: the Stryker base of the five leaf-path files with the static credit, the coverage and surface bases, the base suites, and the bench gate fixed before any timing with its A/A run
- [x] 111-02 (W2): The golden on the base: every leaf tag and outcome through `evaluate` (decision, sentence, mark) and `toPredicate` (fold and negated fold), five discriminations, and the mapping of the old leaf matrix (owner-approved, 2026-12-02)
- [x] 111-03 (W3): The characterisation audit, each rule seen failing
- [x] 111-04 (W4): Tracer: the judgement type, its constant table and accessor, and the acted leaves through `LEAF_TRACE` and `LEAF_JUDGED` end to end
- [x] 111-05 (W5): The permission, role, action and attribute leaves through the judgement; `toPredicate`'s second reading of the bit removed
- [x] 111-06 (W6): The relationship, custom and signature leaves; `denyFor` and `LEAF_UNDETERMINED` deleted and the deny family restricted to composite tags
- [x] 111-07 (W7): Dropping or misplacing the bit shown not to compile (six scratches), and positive pins of each outcome's kind
- [x] 111-08 (W8): The matrix tested once: each kind's two translations, and the old leaf matrix retired into the golden (owner-approved, 2026-12-02)
- [x] 111-09 (W9): ADR-QD-224 and dated amendments to ADR-QD-167, ADR-QD-210, ADR-QD-214 and ADR-QD-215; open CCR-QD-504
- [x] 111-10 (W10): BEH-QD-858..862, INV-QD-455..456, the restated entries, traceability, the patch changeset, CCR-QD-504 completed
- [x] 111-11 (W11): Mutation (with the proven static credit), coverage and surface closes against the base
- [x] 111-12 (W12): The bench gate on the finished phase; ADR-QD-224 Rev 1.1 and the ADR-QD-163 re-measure amendment
- [x] 111-13 (W13): Rerun the phase audits and `pnpm check:pr` at the phase head

**UI hint**: no

### Phase 112: The hydration planner returns seeds; it doesn't plant them

**Goal**: Planning a hydration payload has no side effect: `planHydration` takes no lookup and returns the verified seeds as values beside its events, and `hydrateWith` is the one place that opens book entries, holds seeds and emits.
**Live defect**: no (ADR-QD-206 calls the planner pure and it is not: planning opens book entries and writes the seed `WeakMap`; the planner is package-private and called once per hydration, so no public path repeats the side effect the RED test pins).
**Breaking**: no (`@qadi/react`; `planHydration` and `hydrateWith` are not in the barrel and `dehydrateDecisions` and `hydrateDecisions` keep their signatures, so no export changes are expected and the changeset follows the policy, expected a patch). Consistent with ADR-QD-206 (the planner is the tested surface and is called pure); no new planner module (ADR-QD-206 rejected one).
**Depends on**: Phase 111 (serial order only; `@qadi/core` and `@qadi/react` share no touched source). Phase 113 depends on this phase's settled files.
**Requirements**: HSEED-01, HSEED-02, HSEED-03, HSEED-04. Cross-cutting: WX-01, WX-02, WX-03, WX-04, WX-05, WX-06, WX-07
**Packages**: `@qadi/react` (`HydrationEngine.ts`, `QadiAtoms.ts`, `SeededQuestion.ts`, `test/support/hydrationPlan.ts`, the `Hydration*` tests, AGENTS.md §13's `HYDRATION_SEAM_BUDGET` table only if the count moves, `spec/behaviors`, a changeset per the policy)
**Records**: ARCH-150; ADR-QD-225 (new, or ADR-QD-206 amended and 225 named unused); CCR-QD-505; BEH-QD-863 to 867; INV-QD-457 to 458
**Evidence** (`_WAVE18-CONTEXT.md`, at `184fcf26`; re-verify at the phase base): `HydrationEngine.ts` ≈572-586, ≈587 (`planHydration(seedFor, payload, subject)`), ≈652 (`seeded.push(seedFor(…).hold(rebuild(…)))`) and ≈693-698 (`hydrateWith`); `QadiAtoms.ts` ≈309-315 (`lookup = book.open`): planning opens book entries (`asked()` and capacity) and writes the seed `WeakMap`, so planning a payload twice plants two seeds; `test/support/hydrationPlan.ts` holds the recording lookup double this removes.

**Success Criteria** (what must be TRUE):
  1. A test written on the phase base is RED there and green after: planning the same payload twice opens no book entry and holds no seed, and only `hydrateWith` does (HSEED-01).
  2. `planHydration` takes no lookup and returns the verified seeds as values (`[question, seed]` pairs) beside its events, and `hydrateWith` is the one place that opens book entries, holds seeds and emits (HSEED-02).
  3. `test/support/hydrationPlan.ts`'s recording lookup double is deleted and the plan tests assert seeds as values; `HYDRATION_SEAM_BUDGET` and its AGENTS.md table are unchanged, or change together in one commit if the count moves (HSEED-03).
  4. ADR-QD-225 records the phase (or ADR-QD-206 is amended and 225 named unused in CCR-QD-505), and no new planner module is added (HSEED-04).

**Planning notes**: Plan 1 is the RED test and the Stryker base of `HydrationEngine.ts`, `QadiAtoms.ts` and `SeededQuestion.ts`. Constraints that are findings: the planners and the three emitters are called only from the files `HYDRATION_SEAM_BUDGET` lists, and `[hydration-seam-calls]` reads each entry point's own body for both of its calls, so a moved call must keep both; `hydrateDecisions → atoms.hydrate → hydrateWith` is the hop that keeps the seed slot private (ADR-QD-039/080) and stays; the drop vocabulary is not merged (ADR-QD-152/183/206).
**Plans**: 11/11 plans complete

Plans:
- [x] 112-01 (W1): Record the phase base: the Stryker base of the three react files, coverage by counts, the surface, the structure counts and the base suites (no bench gate)
- [x] 112-02 (W2): Check the seed-window premise on the base, then the base-first RED test: planning one payload twice opens no question and holds no seed
- [x] 112-03 (W3): The characterisation audit over the hydration tests, each rule seen failing
- [x] 112-04 (W4): Tracer: `planHydration` returns `[question, seed]` values with no lookup, the lookup takes the question, `hydrateWith` holds then emits; the RED test green
- [x] 112-05 (W5): The conformance hydrate side reads seeds from the plan and drives a real atom set (owner-approved, 2026-12-02)
- [x] 112-06 (W6): The engine and seed-field tests moved likewise, the golden's resource row retitled, the recording lookup deleted (owner-approved, 2026-12-02)
- [x] 112-07 (W7): Positive type pins of the planner's parameters, the plan's seeds and the lookup's question, each seen failing
- [x] 112-08 (W8): ADR-QD-225 and dated amendments to ADR-QD-206, 149, 212, 039 and 078; open CCR-QD-505
- [x] 112-09 (W9): BEH-QD-863..867, INV-QD-457..458, the restated entries, traceability, the patch changeset, CCR-QD-505 completed
- [x] 112-10 (W10): Mutation, coverage and surface closes against the base; ADR-QD-225 Rev 1.1
- [x] 112-11 (W11): The phase's close audits and `pnpm check:pr` at the phase head

**UI hint**: no

### Phase 113: One seed-admission rule, not two state machines

**Goal**: Whose seed a hydrated question holds is decided by one rule, the registry's subject history, with the per-question state reduced to "answered yet"; or, if re-checking ADR-QD-217's reset residual shows the two records are not redundant, the phase closes as a recorded decision saying so.
**Live defect**: no.
**Breaking**: no (`@qadi/react`; `SeedStanding.ts`, `SubjectAtom.ts` and `SeededQuestion.ts` are not in the barrel, so no export changes are expected; a patch changeset if code lands, none for a recorded decision). Amends ADR-QD-217(c), whose split argument predates revision 1.3; `MODULE_STATE_BUDGET` and the AGENTS.md §13 note on `SubjectAtom.ts`'s `WeakMap` are updated only if they move.
**Depends on**: Phase 112 (hard: both edit the seed path, `HydrationEngine.ts`, `SeededQuestion.ts` and `QadiAtoms.ts`).
**Requirements**: SADM-01, SADM-02, SADM-03, SADM-04. Cross-cutting: WX-01, WX-02, WX-03, WX-04, WX-05, WX-06, WX-07
**Packages**: `@qadi/react` (`SeedStanding.ts`, `SubjectAtom.ts`, `SeededQuestion.ts`, `SeedStanding.test.ts`, the 103/104 regression rows, AGENTS.md §6's `MODULE_STATE_BUDGET` and §13 note only if they move, `spec/behaviors`, a changeset per the policy only if code lands)
**Records**: ARCH-151; ADR-QD-226 (the outcome: an amendment of ADR-QD-217(c) if the merge lands, or the recorded decision with the residual's evidence and the rejected option if it does not); CCR-QD-506 (names any reservation left unused, including BEH and INV numbers a recorded decision does not need); BEH-QD-868 to 872; INV-QD-459 to 460
**Evidence** (`_WAVE18-CONTEXT.md`, at `184fcf26`; re-verify at the phase base): `SeedStanding.ts` ≈60-161 (`Unclaimed | Held | Spent` plus `SubjectsHeld`, `stepSeedIn`); `SubjectAtom.ts` ≈62-140 (the per-registry `WeakMap` record, AGENTS.md §13); `SeededQuestion.ts` ≈220-265 (`read` folds the subject in first). ADR-QD-217 revision 1.3 added the per-registry record over revision 1.0's per-question standing, and the record appears to cover every subject case the standing covers: found by reading, not by probe, which is why the phase opens with the probe.

**Success Criteria** (what must be TRUE):
  1. Before any code change, a probe test on the phase base re-checks ADR-QD-217's reset residual (note 1.5) and records whether the per-registry subject record and the per-question standing are redundant; if they are not, the phase closes as a recorded decision (ADR-QD-226 and CCR-QD-506, no code change) and SADM-02 and SADM-03 are marked superseded (SADM-01).
  2. If the records are redundant, the seed tests (the 103/104 regression rows and `SeedStanding.test.ts`'s subject cases) pass unedited against one rule: the registry's subject history alone decides whose seed it is (SADM-02).
  3. If the records are redundant, the per-question state shrinks to "answered yet" (spent once, announced once), `SubjectsHeld` and the subject arms of `stepSeedIn` are deleted, and `SeedStanding.test.ts` shrinks accordingly (SADM-03).
  4. ADR-QD-226 records the outcome, either way: amending ADR-QD-217(c) when the merge lands, or recording the decision and the residual's evidence when it does not; `MODULE_STATE_BUDGET` and the AGENTS.md §13 note on `SubjectAtom.ts`'s `WeakMap` are updated only if they move (SADM-04).

**Planning notes**: Plan 1 is the probe, written on the phase base and kept whichever way it falls; its verdict decides whether plans for SADM-02 and SADM-03 exist at all. Constraints that are findings: the seed tests must pass unedited if the merge lands (an edited expectation is a RED amendment and needs the owner's approval, WX-06); the one rebindable module-scope name in `@qadi/react` is `DeveloperSignals.ts`'s latch, and the subject record is a module-scope `const` `WeakMap` keyed by the registry (ADR-QD-217), so neither budget moves unless a plan says why; the phase runs after 112 so it reads the post-112 seed path.
**Plans**: 6/6 plans complete

Plans:
- [x] 113-01 (W1): the probe on the phase base: one characterisation row per scenario, the verdict over the fixed reference rule, `113-PROBE.md` frontmatter naming the branch (both branches)
- [x] 113-02 (W2): Branch R, gated: the mutation, coverage and surface bases, the characterisation audit, then one admission rule (`admitSeed`, `Open | Spent`) test-first with every unedited seed row green, or the fall-through to Branch N
- [x] 113-03 (W3): Branch R, gated: the seed modules' comments for one rule, `pnpm circular`, house-style, and the mutation and coverage close
- [x] 113-04 (W4): Branch R, gated: ADR-QD-226 (one seed-admission rule), CCR-QD-506, BEH-QD-868/869, INV-QD-459/460, the restated records and the `@qadi/react` patch
- [x] 113-05 (W5): Branch N (or a fall-through), gated: ADR-QD-226 (the two records stay two), CCR-QD-506 with the unused ids, ADR-QD-217's note, BEH-QD-845 and INV-QD-022 naming the probe
- [x] 113-06 (W6): the close, both branches: the close script over every commit and the tree, and `pnpm check:pr` with gates 10 to 13 quoted

**UI hint**: no

### Phase 114: The resource-scoped read, gathered into ScopedLeaf

**Goal**: The resource-scoped read (live read, fixture judgement, the `Any`/`Resource` choice and the scope predicate for decision history, signature history and relationships) is written once in `ScopedLeaf.ts`; or, if the discuss step finds it is not worth raising without a new scoped port planned, the phase closes as a recorded rejection with the rejected option written down.
**Live defect**: no (speculative).
**Breaking**: no (`@qadi/core`; `ScopedLeaf.ts` is not in the barrel and spans are unchanged, so no export changes are expected; a patch changeset if code lands, none for a recorded rejection). Reopens ADR-QD-203 item 6 and ADR-QD-211, touches ADR-QD-189 (fixture judgements kept off the layer).
**Depends on**: Phase 113 (serial order), and Phase 111 (hard: both edit `LeafNeeds.ts` and `PortAccess.ts`).
**Requirements**: SCOPE-01, SCOPE-02, SCOPE-03. Cross-cutting: WX-01, WX-02, WX-03, WX-04, WX-05, WX-06, WX-07
**Packages**: `@qadi/core` (only if gathered: `ScopedLeaf.ts`, `LeafNeeds.ts`, `PortAccess.ts`, `PortDescription.ts`, `DecisionHistory.ts`, `SignatureHistory.ts`, `RelationshipResolver.ts`, the agreement tests, `spec/behaviors`, a changeset per the policy; a recorded rejection touches only `spec/` and `.planning/`)
**Records**: ARCH-152; ADR-QD-227 (the decision with the rejected option; ADR-QD-203 item 6, ADR-QD-211 and ADR-QD-189 amended or cited as standing); CCR-QD-507 (names any reservation left unused, including the BEH and INV numbers a recorded rejection does not need); BEH-QD-873 to 877; INV-QD-461 to 462
**Evidence** (`_WAVE18-CONTEXT.md`, at `184fcf26`; re-verify at the phase base): `LeafNeeds.ts` ≈96-118 and ≈173-184 (`resourceId` column); `PortAccess.ts` ≈218-386 (about 170 lines of types) and ≈576; `ScopedLeaf.ts`; `PortDescription.ts` ≈166 (`ScopedName`); `DecisionHistory.ts` ≈183 and ≈454-485 (`"Any"`/`"Resource"`); `SignatureHistory.ts` ≈142 (the same ternary); `RelationshipResolver.ts` ≈374 (`leafName`); `isAnyActedLeaf = ¬isResourceScoped` is held only by a test. The scoped route is written twice (live read, fixture judgement) and agreement tests exist only to keep the copies in step; `ScopedLeaf.ts` is already cycle-free.

**Success Criteria** (what must be TRUE):
  1. The discuss step decides between gathering the scoped route into `ScopedLeaf.ts` and a recorded rejection (the review's test: worth it only if a new scoped port is planned), and ADR-QD-227 records the decision with the rejected option; a recorded rejection closes the phase with no code change and SCOPE-02 marked superseded (SCOPE-01).
  2. If gathered, a characterisation written on the phase base pins the live read and the fixture judgement of decision history, signature history and relationships under both `Any` and `Resource`, green before and after, and `ScopedLeaf.ts` owns the live read, the fixture judgement, the `Any`/`Resource` choice and the scope predicate for all three (SCOPE-02, WX-06).
  3. If gathered, the three ports' copies (`DecisionHistory.ts`, `SignatureHistory.ts`, `RelationshipResolver.ts`) and the agreement tests that only keep two copies in step are deleted, `isAnyActedLeaf` is removed or read by source, `pnpm circular` stays clean and spans are unchanged (SCOPE-02).
  4. Either way, ADR-QD-203 item 6, ADR-QD-211 and ADR-QD-189 are amended or cited as standing, and the CCR row names any reservation left unused (SCOPE-03).

**Planning notes**: There is no code in plan 1: the discuss step takes the gather-or-reject decision first, and a recorded rejection ends the phase at its records plan. Constraints that are findings if gathered: AGENTS.md §5's traced port reads stay `Effect.fn` (ADR-QD-051 treats the spans as product observability); `ScopedLeaf.ts` must stay a leaf (`pnpm circular`); `requireResourceId` (ADR-QD-134) opens no span of its own and keeps that; ADR-QD-203 is benchmark-gated (v1.12 recorded it as "benchmark-gated, settled"), so reopening its item 6 is read against that gate and the plan states whether `pnpm bench` is run; the post-111 judgement step is read, not re-opened.
**Plans**: 1/1 plans complete

Plans:
- [x] 114-01 (W1): the records of a recorded rejection: the phase base and the scoped-read ledger re-verified at it (with the stop condition), ADR-QD-227 with its index entry, traceability row and CCR-QD-507 (BEH-QD-873..877 and INV-QD-461..462 named unused), dated notes on ADR-QD-203, ADR-QD-211 and ADR-QD-189, and `pnpm check:pr` with gates 10 to 13 and `pnpm circular` quoted

**UI hint**: no

### Progress (v1.14)

**Execution Order:**
Phases execute in numeric order: 109 → 110 → 111 → 112 → 113 → 114

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 109. The gates feed alone owns "what has been asked" | 12/12 | Complete    | 2026-12-01 |
| 110. One guarded store call for the audit sink | 12/12 | Complete    | 2026-12-02 |
| 111. A leaf's judgement, stated once for both interpreters | 13/13 | Complete    | 2026-12-02 |
| 112. The hydration planner returns seeds; it doesn't plant them | 11/11 | Complete    | 2026-12-02 |
| 113. One seed-admission rule, not two state machines | 6/6 | Complete    | 2026-12-02 |
| 114. The resource-scoped read, gathered into ScopedLeaf | 1/1 | Complete    | 2026-12-02 |
