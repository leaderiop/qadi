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
- ✅ **v1.14 Arch Wave 18** — Phases 109-114 (completed 2026-12-02; branch `arch-wave-18` off `main` at `184fcf26`; merged to `main` in #174; not released) — [archive](milestones/v1.14-ROADMAP.md)
- 🚧 **v1.15 Effect UI Binding** — Phases 115-119 (in progress; branch `effect-ui` off `main` at `9c85c380`)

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

<details>
<summary>✅ v1.14 Arch Wave 18 (Phases 109-114) — COMPLETED 2026-12-02 (not released)</summary>

- [x] Phase 109: The gates feed alone owns "what has been asked" (devtools; ARCH-147) (12/12 plans) — completed 2026-12-01
- [x] Phase 110: One guarded store call for the audit sink (audit; ARCH-148) (12/12 plans) — completed 2026-12-02
- [x] Phase 111: A leaf's judgement, stated once for both interpreters (core; ARCH-149) (13/13 plans) — completed 2026-12-02
- [x] Phase 112: The hydration planner returns seeds; it doesn't plant them (react; ARCH-150) (11/11 plans) — completed 2026-12-02
- [x] Phase 113: One seed-admission rule, not two state machines (react; ARCH-151; closed as a recorded decision, ADR-QD-226) (6/6 plans) — completed 2026-12-02
- [x] Phase 114: The resource-scoped read, gathered into ScopedLeaf (core; ARCH-152; closed as a recorded rejection, ADR-QD-227) (1/1 plan) — completed 2026-12-02

Full details: [milestones/v1.14-ROADMAP.md](milestones/v1.14-ROADMAP.md) · requirements:
[milestones/v1.14-REQUIREMENTS.md](milestones/v1.14-REQUIREMENTS.md) · audit:
[milestones/v1.14-MILESTONE-AUDIT.md](milestones/v1.14-MILESTONE-AUDIT.md)

</details>

## 🚧 v1.15 Effect UI Binding (Phases 115-119)

### Overview

Qadi supports Effect UI (`effect/ui`, shipped in `effect@4.2.0`) with a first-class `@qadi/effect-ui` package beside `@qadi/react`. A decision is an Effect UI query: the server renders it without its trace, the browser re-checks it at once, and it is never shown as an allow while it is being re-checked. Core gains the readers, keys, wire codecs and batch evaluation the binding needs, `@qadi/http` gains a batched decisions endpoint, and an example app shows the whole path.

The five phases and their order are fixed by the owner's settled design (`.planning/milestones/v1.15-CONTEXT.md`, 2026-12-02). Nothing is added, split, merged or reordered, whatever the `fine` granularity setting would suggest. The 38 requirements are in `.planning/REQUIREMENTS.md`, with the owner's decisions of 2026-12-02 at its head; the research is `.planning/research/SUMMARY.md`.

**Execution order: phases run strictly one at a time, in numeric order (115 → 119).** Each needs the one before it:
- The package needs `effect/ui`, which only 4.2.0 ships (115).
- The binding reads the decision readers, keys and wire that move into or arrive in core (116).
- The route needs core's decisions envelope (117).
- The binding's remote evaluation talks to the route (118).
- The example app needs all three (119).

Branch `effect-ui`, off `main` at `9c85c380` (v1.14 merged as #174). No push, merge, release or publish without the owner's request. The cleanest, most complete design wins; breaking changes are fine (nothing is in production).

| Phase | Packages | Breaking | Research |
|-------|----------|----------|----------|
| 115 | workspace (lockfile, `pnpm-workspace.yaml`, `v4-api-smoke`) | no | none |
| 116 | `@qadi/core`, `@qadi/react`, `@qadi/testing` | yes (`@qadi/react` stops exporting the moved names) | plan 3 only |
| 117 | `@qadi/http` | no | none |
| 118 | `@qadi/effect-ui` (new), `@qadi/testing` | no | yes; the prototypes run first |
| 119 | the examples | no | none |

### Phases

- [x] **Phase 115: Effect 4.2** - The workspace develops against `effect@4.2.0` with a named `peerUi` catalog, new smoke pins and a green full `pnpm check` (completed 2026-12-03)
- [x] **Phase 116: Core** - The decision readers move from `@qadi/react` into core with a covered re-check that never reads a stale or foreign allow, plus policy references, subject keys, resource projection, wire codecs, `decideEach` and the decisions envelope (completed 2026-12-03)
- [x] **Phase 117: HTTP** - `decisionsRoute(catalog)` serves batched decisions evaluated with the session's own subject, with `no-store` on every response (completed 2026-12-03)
- [x] **Phase 118: Binding** - `@qadi/effect-ui`: subject state, the decision query and layer, `decision`/`decisions`, readers, headless `Can`/`Cannot`, re-check and `readPageState`, built spec first (completed 2026-12-03)
- [x] **Phase 119: Example app** - An Effect UI app with server render, the subject cookie, hydration without a flash, a hidden denied action, a guarded route and a 200-row table (completed 2026-12-04)
- [x] **Phase 119.1: Address tech debt: v1.15 review items** (completed 2026-12-04)

### Phase Details

### Phase 115: Effect 4.2

**Goal**: The workspace develops against `effect@4.2.0`, the only version that ships `effect/ui`, and the full gate is green on it before any later phase lands.
**Depends on**: Nothing (first phase of v1.15)
**Requirements**: EF42-01, EF42-02, EF42-03
**Research**: none. The move is lockfile-only; a scratch copy on 4.2.0 already passed the test suite, the type tests, the BDD suite and the doc fences.
**Success Criteria** (what must be TRUE):
  1. `effect`, `@effect/vitest`, `@effect/atom-react` and `@effect/platform-node` resolve to 4.2.0 in `pnpm-lock.yaml` after a `--no-save` update; the only other change is the named `peerUi: ~4.2.0` catalog with its drift comment in `pnpm-workspace.yaml`; no catalog pin replaces `latest` and no package manifest changes (EF42-01).
  2. `v4-api-smoke` passes with pins for `effect/crypto` (`Mac`, `Digest`, `WebCrypto`), `AsyncResult.success(_, { waiting })`, `Hash.string` and the 4.2 `Cookies` shape (EF42-02).
  3. A full `pnpm check` (mutation, gates 11-14, website build and examples included) exits 0 on 4.2.0 (EF42-03).
  4. AGENTS.md's version mentions name 4.2.0, and a CCR row records the bump with no changeset (EF42-03).

**Plans**: 2/2 plans complete

Plans:
- [x] 115-01 (W1): Move the lockfile to effect 4.2.0 with the `peerUi` catalog (tracer: the `Cookies` pin passes on the installed 4.2.0), pin `effect/crypto`, the waiting `AsyncResult.success` and `Hash.string`, and record the move in AGENTS.md §4 and one CCR row (EF42-01, EF42-02, EF42-03)
- [x] 115-02 (W2): Prove the gate on 4.2.0: `pnpm check:pr`, then the full `pnpm check` with mutation, each ending `exit=0` on the final commit, fixing any failure at its root (EF42-03)

**UI hint**: no

### Phase 116: Core

**Goal**: `@qadi/core` owns everything an Effect UI binding needs: the decision readers moved out of `@qadi/react` with a covered re-check that never reads a stale or foreign allow, policy references, subject keys, resource projection, wire codecs, per-resource batch evaluation and the decisions envelope.
**Plan order (required)**: the sink rename first, because every later change names the moved type; then the moves (the seed records, then the decision readers with the covered re-check); then the rest (wire codecs, policy catalog, subject key, projection, `decideEach`, the decisions envelope, the testing fixtures). The catalog, subject key, projection and `decideEach` plans do not depend on each other; the envelope needs all four. Budget and table edits go into the first plan that needs them, not the last, because a missing row fails `pnpm check:pr` at once.
**Breaking**: yes. `@qadi/react` stops exporting the moved names with no deprecated re-export, so its changeset is a Breaking minor with an upgrade-guide section. The react tests that pinned the old held-seed rule are amended; the owner approved that on 2026-12-02.
**Depends on**: Phase 115
**Requirements**: CMOV-01, CMOV-02, CMOV-03, CMOV-04, CMOV-05, CWIRE-01, CWIRE-02, CWIRE-03, CWIRE-04, CWIRE-05, CWIRE-06, CWIRE-07, CWIRE-08, CWIRE-09
**Research**: needed for plan 3 only (the `outcomeOf` move with the covered re-check, read against ADR-QD-217 and ADR-QD-218, and the count of raw reads for `DECISION_READ_BUDGET`). The other plans follow existing precedents.
**Success Criteria** (what must be TRUE):
  1. The sink type is `EvaluationOutcome`, renamed in one commit with no behaviour change. `DecisionResult`, `DecisionOutcome`, `outcomeOf`, `currentDecision`, `ClientDecision`, `SeededAllow`/`SeededDeny`, `permits` and `isSeeded` import from `@qadi/core` and `@qadi/react` exports none of them. The verdict-to-seed table and the seed-agreement rule exist once, in core, and react's hydration engine calls them. `pnpm typecheck`, `pnpm circular`, gates 13 and 14 and both `surface.test.ts` lists agree. `DECISION_READ_BUDGET` is re-keyed, split, and counts the new reads in both directions, and the doc-fence raw-read trigger covers `@qadi/(react|core|effect-ui)` without tripping an existing fence (CMOV-01, CMOV-02, CMOV-05).
  2. A property test over {Initial, Success(seed or client), Failure with `previousSuccess`} × waiting × subject key equal or different shows: a mismatched or keyless waiting seed reads `Pending`, a waiting client answer reads `Rechecking`, and a failure never reads its `previousSuccess`. In `@qadi/react`, a held seed is dropped while a subject change is pending, so a previous subject's seed never reads `Allowed` (CMOV-03, CMOV-04).
  3. A tampered policy-reference hash, an unknown name and an unknown reference all fail closed. `subjectKeyOf` is order-independent, changes when any attribute changes, differs between keyed and unkeyed, and uses no Node built-in. Evaluating a resource cut to `resourceKeyProjection(policy)` gives the same decision as the full resource (CWIRE-01, CWIRE-02, CWIRE-03).
  4. Every verdict shape round-trips through its wire codec, decoded only through `untrustedDecoder`. An `undefined` and a `null` resource never share an encoded key, a resource and its JSON round trip encode identically, and a non-finite or non-JSON value gets a typed result, never a throw. A field-classification test fails when a decision-wire field is neither carried nor listed as withheld. `decideEach` returns a per-resource `Result` and never fails the whole call. `answerDecisions` never fails and replies with the evaluated subject key and per-row ids. `DecisionUnavailable` is the 13th `Schema.TaggedError`, with the `SCHEMA_ERROR_BUDGET`, `UNTRUSTED_DECODE_BUDGET`, `SPAN_KEY_LITERAL_BUDGET` and AGENTS.md rows updated in the same change. `@qadi/testing` exports `makeSeededAllow` and `makeSeededDeny` (CWIRE-04, CWIRE-05, CWIRE-06, CWIRE-07, CWIRE-08).
  5. `pnpm check:pr` exits 0, with changesets for core, react (Breaking) and testing, an upgrade-guide section whose before/after fences compile, and overview rows, behaviour docs, invariants and ADRs updated in the same changes (CWIRE-09).

**Plans:** 11/11 plans complete

Plans:
**Wave 1**
- [x] 116-01-PLAN.md — the sink's outcome type is renamed `EvaluationOutcome` (CMOV-01)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 116-02-PLAN.md — the seed records, the verdict table and the agreement rule move to core (CMOV-02)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 116-03-PLAN.md — the decision readers move to core unchanged; `DECISION_READ_BUDGET` split and the fence trigger widened (CMOV-02, CMOV-05)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 116-04-PLAN.md — the covered re-check: the seed's `SubjectKey`, `outcomeOf`'s current key, and react drops a held seed while a subject change is pending (CMOV-03, CMOV-04)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 116-05-PLAN.md — the wire codecs `ResourceWire`, `AuthSubjectWire` and `ClientDecisionWire` (CWIRE-04, CWIRE-05)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 116-06-PLAN.md — the policy catalog `definePolicies` and `PolicyRefWire` (CWIRE-01)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 116-07-PLAN.md — `subjectKeyOf`, keyed and unkeyed through `effect/crypto` (CWIRE-02)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 116-08-PLAN.md — `resourceKeyProjection` and `projectResource` (CWIRE-03)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 116-09-PLAN.md — `decideEach` and its declared span (CWIRE-06)

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 116-10-PLAN.md — the decisions envelope, `answerDecisions` and `DecisionUnavailable` (CWIRE-07)

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 116-11-PLAN.md — `@qadi/testing`'s seed fixtures, the testing changeset and the phase's full `pnpm check` (CWIRE-08, CWIRE-09)

**Cross-cutting constraints:** <!-- gsd:generated -->
- `pnpm check:pr < /dev/null` exits 0
- `pnpm example < /dev/null` (the newsroom typecheck, vitest, build and Playwright e2e) passes; a red e2e expectation stops the plan for the owner

**UI hint**: no

### Phase 117: HTTP

**Goal**: A browser can ask for a batch of decisions and get answers evaluated with the session's own subject only, so the presentation endpoint cannot be used to read another subject's decisions, and nobody mistakes its allow for enforcement.
**Depends on**: Phase 116 (core's decisions envelope and `answerDecisions`)
**Requirements**: DROUTE-01, DROUTE-02, DROUTE-03, DROUTE-04
**Research**: none. An adapter beside `PortRoutes.ts`; every pattern it uses exists.
**Success Criteria** (what must be TRUE):
  1. `decisionsRoute(catalog)` serves `POST` at core's route path through `answerDecisions`, registered directly and registering nothing in `PermissionRegistry`. A request whose subject key differs from the session's is refused with the evaluator spy never called (DROUTE-01).
  2. A route test through `HttpRouter.toWebHandler` shows `Cache-Control: private, no-store` and `Vary: Cookie` on every response: 200, 4xx and 5xx (DROUTE-02).
  3. A request of 101 rows, an oversize body and a 10 000-level-deep resource each get a typed refusal, never a `RangeError` or a 500 (DROUTE-03).
  4. The behaviour doc states that a decisions allow is presentation, not enforcement (enforcement stays `addGuardedRoute`/`guardApi`); the barrel line, overview rows and changeset land with it, and gates 13 and 14 pass (DROUTE-04).

**Plans**: 3/3 plans complete

Plans:
- [x] 117-01 (W1): `TooLarge` joins core's closed `DecisionsRefusal` as a transport's reason (tracer: a reply carrying it decodes, with the owner-approved pin and reason-list edits), the unkeyed-subject warning names its refusal's tag, the reader header counts four rules, and the route's ADR, BEH-QD-886's amendment, the CCR row and the core changeset (DROUTE-03, DROUTE-04)
- [x] 117-02 (W2): `decisionsRoute(catalog, options?)` in `@qadi/http` (tracer: alice's batch answered end to end with both headers), the session-only subject, nothing registered, both headers on 200/4xx/502/500 at once and twice, keyed and path options, type pins, then the behaviour section (presentation, not enforcement), README, overview, traceability and the http changeset (DROUTE-01, DROUTE-02, DROUTE-04)
- [x] 117-03 (W3): The caps end to end (tracer: 10 000-level resource `TooDeep`, 101 rows `TooManyRows`, past 262 144 bytes `TooLarge`, none a 500), the exact cap, cap before parsing, UTF-8 counting and a bad `maxBodyBytes`, then the records and `pnpm spec:api`, `pnpm spec:package` and `pnpm check:pr` (DROUTE-03, DROUTE-04)

**UI hint**: no

### Phase 118: Binding

**Goal**: An Effect UI app asks for, reads and gates on decisions through `@qadi/effect-ui`, and a decision is never shown as an allow while it is being re-checked, across subject switches, server render and hydration.
**Order (required)**: the spec first; then the scaffold and the import rule; then the five prototypes; then the code (subject, decision query and layer, `decision`/`decisions`, readers, `Can`/`Cannot`, `RecheckDecisions`, `readPageState`, then the docs). Gates 13 and 14 and the import rule are green from the scaffold's first commit, not added at the end.
**Depends on**: Phase 117 (remote evaluation calls the decisions route), Phase 116
**Requirements**: EUI-01, EUI-02, EUI-03, EUI-04, EUI-05, EUI-06, EUI-07, EUI-08, EUI-09, EUI-10, EUI-11, EUI-12, EUI-13
**Research**: needed. The prototypes are the research and run before any code that depends on them: one resolver window per page, `decisionAt`'s Pending rule for `queryMany`, a late-mounted gate against the startup re-check's timing, a `Redacted` in a model against server-render adoption, and Effect's hydrate-decode strictness. The headless invocation is confirmed against the guide.
**Success Criteria** (what must be TRUE):
  1. The spec, both ADRs and the AGENTS.md Effect UI section exist before the code. The package builds at `0.12.0` with gates 13 and 14 green. The import rule's planted self-test shows it refusing `effect/ui/html*`, `effect/ui/kit*`, internal and deep `effect/ui/<Module>` paths, and any `effect/ui` import in core, http, react and testing (EUI-01, EUI-02, EUI-03).
  2. Each of the five prototypes has its outcome recorded in the spec, and the ones that settle behaviour are pinned by a test: a page's fetches land in one resolver window (asserted with `TestQuery.fetches`), and `decisionAt`'s Pending rule for `queryMany` (EUI-04).
  3. `QadiSubject` is read-only and `SetSubject` is its only write (a type pin shows `QadiSubject.set` does not exist). `decision` and `decisions` are the only entry constructors, and their args require `reads.qadiSubject` and carry only the subject key. Through the real `decisionLayer`: a 200-row table issues two requests, a bad row fails only its own entry and never becomes a defect, a subject-key mismatch interrupts without a fetch loop, an unknown policy causes no retry storm, and the server role never ships a failure (EUI-05, EUI-06, EUI-07).
  4. The `gate` table covers every outcome and arm, obligated included. No frame reads `Allowed` after `SetSubject(B)`, and a `queryMany` subject switch reads `Pending` on every row. `DECISION_READ_BUDGET` refuses a raw read in the package, and a type pin shows `Cannot` requires `denied`. After adoption every hydrated seed is re-checked, a gate mounted later included, and `onSeedSuperseded` reports a changed answer (EUI-08, EUI-09, EUI-10).
  5. `readPageState` is the only parse of page state: a 50 000-level payload gets a typed refusal, one entry naming another subject key refuses the whole payload, static payloads are refused, and a refusal leads to a fresh client render reported with a count. A canary shows a sentinel subject attribute and a decision trace absent from serialized page state, the message log, history and every result snapshot. `subjectState` in `@qadi/testing` is pinned equal to the binding's type, `v4-ui-smoke` passes including the `peerUi` check, and the website page, README row, upgrade guide and changesets land (EUI-11, EUI-12, EUI-13).

**Plans**: 19/19 plans complete

Plans:
- [x] 118-01 (W1): The spec first (tracer: ids reserved, `35-effect-ui.md` with BEH-QD-889..897 and the prototype outcomes table), the two ADRs, INV-QD-464/465, AGENTS.md's Effect UI section, the behaviour-doc amendments and the CCR row (EUI-01)
- [x] 118-02 (W2): The `effect-ui-imports` house-style rule with its planted self-test (tracer: a real plant refused), the hydration-test allowance, `effect-ui-no-run-sync` (EUI-03)
- [x] 118-03 (W3): The package scaffold exporting `SubjectState` (tracer: build, barrel, surface test), gates 13 and 14, the fixed group, the mutation config and DoD row, AGENTS.md §9/§16 (EUI-02)
- [x] 118-04 (W4): Prototypes (a) resolver window and (b) `queryMany` switch as committed tests, and the drift canary with its `peerUi` line (EUI-04, EUI-13)
- [x] 118-05 (W5): The hydration harness (`test/hydration/`, happy-dom) and prototype (c), the late-mounted gate against the startup re-check (EUI-04)
- [x] 118-06 (W6): Prototypes (d) Redacted against server-render adoption and (e) hydrate-decode strictness, and the headless invocation, pinned in the drift canary (EUI-04)
- [x] 118-07 (W7): The subject: `QadiSubject`, `SetSubject`, `subjectInitialValue`, `qadiReads`, type pins, and `@qadi/testing`'s `subjectState` (EUI-05, EUI-13)
- [x] 118-08 (W8): Core carry-overs: the envelope-aware resource depth bound and keyless decisions reply rows (EUI-06)
- [x] 118-09 (W9): `QadiDecision`, `decisionLayer`, `localEvaluation`, the fetcher's three guards, the server role's interrupt, the refetch rule and the mismatch counter (EUI-06)
- [x] 118-10 (W10): `remoteEvaluation` through one grouped resolver (tracer: the real decisions route), the per-entry completion matrix, prototype (a) retired (EUI-06)
- [x] 118-11 (W11): `decision`, `decisions`, `projectFor` and `PolicyRefOf`, the entry constructors' type pins and the export enumeration (EUI-07, EUI-05)
- [x] 118-12 (W12): `gate`, `isAllowed`, `visibleOf`, `isVisible`, the gate table and the no-stale-allow Play test (EUI-08)
- [x] 118-13 (W13): `decisionAt`, the `queryMany` switch through the real layer, prototype (b) retired, the raw-read self-test's effect-ui plant (EUI-08)
- [x] 118-14 (W14): Headless `Can` and `Cannot`, every outcome through Scene/Story, the arm pins (EUI-09)
- [x] 118-15 (W15): `RecheckDecisions`, the client's startup re-check of every hydrated seed (a late gate included) and `onSeedSuperseded` (EUI-10)
- [x] 118-16 (W16): `readPageState`, its closed refusals, the refusal frequency and a fresh render on refusal (EUI-11)
- [x] 118-17 (W17): The canary: no subject attribute or trace in page state, the log, history or any result snapshot; `disclose` pinned (EUI-12)
- [x] 118-18 (W18): Four acceptance features and the traceability audit for the binding (EUI-01, EUI-05, EUI-08, EUI-11, EUI-12)
- [x] 118-19 (W19): The website page, README row, upgrade guide, the drift canary's completeness and the final changesets (EUI-13)

**Cross-cutting constraints:** <!-- gsd:generated -->
- `pnpm check:pr < /dev/null` exits 0

**UI hint**: no (the binding is headless; the example app in Phase 119 is the visual surface)

### Phase 119: Example app

**Goal**: A working Effect UI app shows the whole feature end to end: server-rendered decisions hydrate without a flash, a denied action is hidden, and enforcement stays with `@qadi/http`.
**Depends on**: Phase 118 (and Phase 117 for the decisions route)
**Requirements**: EXAPP-01, EXAPP-02, EXAPP-03, EXAPP-04
**Research**: none. Standard patterns once the binding exists. The example is the only consumer of `effect/ui/html`.
**Success Criteria** (what must be TRUE):
  1. The app renders on the server through its own per-request handler around `renderToHtml`, with a per-request registry, the `qadi_subject` cookie (`Secure`, `SameSite=Lax`, cleared on sign-out), and `private, no-store` plus `Vary: Cookie` on every seeded page. A concurrent test shows two subjects' pages each hold only their own decisions (EXAPP-01).
  2. A seeded decision causes no client fetch inside the window and its first frame matches the seed. A page for A loaded with B's cookie adopts no seed and starts `Pending`. A gate mounted later fetches (EXAPP-02).
  3. A denied action is hidden and a 200-row table is served in two requests. On the route guarded by `@qadi/http`, a forged projection that the decisions endpoint allows still gets 403, and a canary in a denied article body never reaches page state (EXAPP-03).
  4. Play and server-render tests cover sign-out (no `Allowed` frame) and back-after-switch (re-fetched as B). The newsroom example uses the core imports, and `pnpm example` runs both examples inside `pnpm check` (EXAPP-04).

**Plans**: 9/9 plans complete
- [x] 119-01-PLAN.md
- [x] 119-02-PLAN.md
- [x] 119-03-PLAN.md
- [x] 119-04-PLAN.md
- [x] 119-05-PLAN.md
- [x] 119-06-PLAN.md
- [x] 119-07-PLAN.md
- [x] 119-08-PLAN.md
- [x] 119-09-PLAN.md

**UI hint**: yes

### Progress (v1.15)

**Execution Order:**
Phases execute in numeric order: 115 → 116 → 117 → 118 → 119

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 115. Effect 4.2 | 2/2 | Complete    | 2026-12-03 |
| 116. Core | 11/11 | Complete    | 2026-12-03 |
| 117. HTTP | 3/3 | Complete    | 2026-12-03 |
| 118. Binding | 19/19 | Complete    | 2026-12-03 |
| 119. Example app | 9/9 | Complete    | 2026-12-04 |

### Phase 119.1: Address tech debt: v1.15 review items (INSERTED)

**Goal:** Every entry the v1.15 audit left in its `tech_debt` list is fixed or carries a recorded disposition: the decisions route names a defect's thrown value on its 500 line and reads only a body declared JSON; the effect-ui batcher groups by the pair of subject key and policy and a throwing `onSeedSuperseded` leaves a warning, both through one `thrownName` in core; the example ships no test hook, pins its redirect guard and two renders suspended at once, and meets its UI contract at every width; no test title carries a phase decision id, and a house-style rule keeps it so; the review ledgers and STATE.md say what was done.
**Requirements**: none. The scope is the v1.15 audit's `tech_debt` list (`.planning/v1.15-MILESTONE-AUDIT.md`), 21 rows in 119.1-11's disposition table.
**Success Criteria** (what must be TRUE):
  1. `@qadi/http`'s decisions route logs a defect as its one fixed line annotated `qadi.thrown` with core's `thrownName` and nothing of the message; refuses a request whose content type is not `application/json` as `Malformed` before reading the body; and ADR-QD-229 and BEH-QD-888 say that an empty body arrives as `null` and that `Vary: Cookie` is by design (117 IN-01, IN-02, IN-03).
  2. `@qadi/effect-ui`'s batcher groups by the pair (subject key, policy reference) under `Equal`, so a `|` in either cannot merge two subjects' batches; a throwing `onSeedSuperseded` logs one warning naming the thrown value; the Stryker header is current (118 IN-03, IN-05, IN-06). AR-118-01 stays the owner's accepted risk.
  3. The example's production bundle carries no `newsroomE2e` handle (pinned both ways); its redirect guard refuses control characters and backslashes itself; a test holds two renders suspended at once; its README and Playwright comment are accurate; its desk header sticks at 375px, cells have 8px padding, buttons answer hover; and the article's document title is its readable title, or, if the owner declines at the checkpoint, the UI-SPEC records the id-only title (119 IN-01..05, the UI review, the sticky header).
  4. No test title in the repository carries a `D-NN` phase decision id, and `scripts/check-house-style.mjs`'s `[no-planning-id]` rule, documented in AGENTS.md §11, refuses one (the milestone's D-04 item).
  5. The 21-row disposition table is filled with evidence; the 116, 117 and 119 review ledgers have no open row; STATE.md's stale and closed Blockers lines are struck with what closed them; CCR-QD-515 names the files the phase changed.
  6. `pnpm check:pr < /dev/null` is green on the phase's final tree, and nothing is released.
**Depends on:** Phase 119
**Plans:** 11/11 plans complete

Plans:
- [x] 119.1-01-PLAN.md
- [x] 119.1-02-PLAN.md
- [x] 119.1-03-PLAN.md
- [x] 119.1-04-PLAN.md
- [x] 119.1-05-PLAN.md
- [x] 119.1-06-PLAN.md
- [x] 119.1-07-PLAN.md
- [x] 119.1-08-PLAN.md
- [x] 119.1-09-PLAN.md
- [x] 119.1-10-PLAN.md
- [x] 119.1-11-PLAN.md
- [ ] TBD (run /gsd-plan-phase 119.1 to break down)
