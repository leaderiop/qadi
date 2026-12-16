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
- ✅ **v1.15 Effect UI Binding** — Phases 115-119, plus inserted 119.1 (completed 2026-12-04; branch `effect-ui` off `main` at `9c85c380`; not merged, not released) — [archive](milestones/v1.15-ROADMAP.md)
- 🚧 **v1.16 Devtools Enhancement** — Phases 120-128 (in progress; roadmap created 2026-12-04; branch `devtools`; no release without the owner's request)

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

<details>
<summary>✅ v1.15 Effect UI Binding (Phases 115-119, plus 119.1) — COMPLETED 2026-12-04 (not released)</summary>

- [x] Phase 115: Effect 4.2 (2/2 plans) — completed 2026-12-03
- [x] Phase 116: Core (11/11 plans) — completed 2026-12-03
- [x] Phase 117: HTTP (3/3 plans) — completed 2026-12-03
- [x] Phase 118: Binding (19/19 plans) — completed 2026-12-03
- [x] Phase 119: Example app (9/9 plans) — completed 2026-12-04
- [x] Phase 119.1: Address tech debt: v1.15 review items (INSERTED) (11/11 plans) — completed 2026-12-04

Full details: [milestones/v1.15-ROADMAP.md](milestones/v1.15-ROADMAP.md) · requirements:
[milestones/v1.15-REQUIREMENTS.md](milestones/v1.15-REQUIREMENTS.md) · audit:
[milestones/v1.15-MILESTONE-AUDIT.md](milestones/v1.15-MILESTONE-AUDIT.md)

</details>

## v1.16 Devtools Enhancement (Phases 120-128)

### Overview

Qadi's devtools go from "seven screens that work once fifteen things are wired correctly" to a tool a team adopts in two
lines, trusts in production-like environments, uses from any host (React, Effect UI, a plain page, a terminal, an agent),
and that answers the questions policy authors ask: why not, who can, what changes if I ship this draft, and what is not
tested. It adds no evaluator: every feature evaluates through `evaluate` in the sealed environment (ADR-QD-004).

The order is safety first. The denial-reason leak is closed (shipped first as its own PR off `main`), records become
self-describing and redactable at the one place they reach a sink, and losses are counted (120). The model goes public,
incremental and bounded, and the gate registry contract moves to core (121). The dock becomes an island in a shadow root
(122), gets its two-call presets and a production-safe default (123), and then gains features that are pure models first
and views second: explaining (124), policy work (125), exploring (126). A second shell, `@qadi/cli`, hosts a read-only MCP
server over the same models (127). Verification closes the milestone (128).

Phases run in numeric order (owner-approved, 2026-12-04). The per-phase "Depends on" lines name the content reasons, so a
planner can see what may move: 123's server half (DVPRE-01) needs only 120 and 121.

Shared rules for every phase (project conventions, not extra requirements):
- A phase ends with `pnpm check:pr` green, its spec records (ADR, BEH, INV, CCR, `spec/overview.md` rows, changesets) written
  in its last plan, and a re-verify of any earlier phase whose files it edited. Ids are reserved with `scripts/next-id.mjs`.
- A changed RED or characterisation expectation needs the owner's approval first (standing rule, even in autonomous mode).
- Every new public name gets a named-barrel line, an overview row (gate 13), a `surface.test.ts` value line and a packed probe
  in gate 14; a new decode site, `Schema.TaggedError`, `let`, `any` or `Effect.fnUntraced` is a reviewed edit to its budget.
- Write against the installed `effect@4.2.0` declarations, not external docs. No bump of `effect`, Playwright or Vite.

### Phase Summary

- [x] **Phase 120: Data plane** - Records carry ids and the policy ref, are redacted once per sink, streams re-authorize, losses at the server are counted, and a browser or CLI subscribes with headers and typed refusals (completed 2026-12-05)
- [x] **Phase 121: Model** - The dock model is incremental, batched, bounded and public; one gate registry contract in core serves both bindings; every drop is counted by stage (completed 2026-12-05)
- [x] **Phase 122: Dock island** - `mountDevtools` renders the dock in a shadow root on any host, keyboard and screen-reader usable, with self-explaining states and a finished lens (completed 2026-12-06)
- [x] **Phase 123: Presets and production** - Two calls adopt devtools; the server refuses to build without redaction and permission; production loads nothing before the probe answers 200 (completed 2026-12-07)
- [x] **Phase 124: Explaining** - Why-not with verified remedies, a per-decision trace with port-call timing, and a timeline diff (completed 2026-12-08)
- [x] **Phase 125: Policy work** - Pinned checks, export as an `@effect/vitest` test, a semantic policy diff that flags new access, impact replay of a draft, and a coverage overlay (completed 2026-12-09)
- [x] **Phase 126: Exploring** - A permissions matrix, who-can, and development-only view-as and fault injection through the sealed environment (completed 2026-12-11)
- [x] **Phase 127: Beyond the browser** - `@qadi/cli` (`tail`, `explain`, `devtools`, `mcp`) hosting a read-only MCP server with redaction at its boundary, and Effect DevTools and `MessageLog` joins (completed 2026-12-14)
- [x] **Phase 128: Verification** - Keyboard journeys on a 5,000-record backlog in development and production builds, axe in the shadow root, a large-feed benchmark, a UI review and the docs (completed 2026-12-16)

### Phase Details

### Phase 120: Data plane

**Goal**: A decision record leaves the process self-describing and redacted for its audience, a stream never outlives its authorization, and a browser or CLI can subscribe to it with headers and typed refusals.
**Depends on**: Nothing (first phase). DVDATA-01's fix ships first as its own PR off `main`; this phase verifies it is on this branch and keeps its pins.
**Requirements**: DVDATA-01, DVDATA-02, DVDATA-03, DVDATA-04, DVDATA-05, DVDATA-06, DVDATA-08, DVDATA-09, DVDATA-10, DVDATA-11
**Success Criteria** (what must be TRUE):
  1. Under the default loggers at `MinimumLogLevel` Debug, a collecting tracer sees no denial reason on any span event, from core's denial line or from `@qadi/http`'s `logDenial`; a `v4-api-smoke` canary fails if `Logger.tracerLogger` changes behaviour.
  2. Every decision record a sink receives carries its decision id, trace id, evaluate span id and `name#hash` policy ref as optional keys; the wire is renumbered to version 1 and read alone, every other version refused as `UnsupportedVersion` with `supported: [1]`, because nothing has been released or stored (owner decision 2026-12-05, 120-CONTEXT.md D-24).
  3. A host declares redaction once per sink; the evaluator and decision cache still see the real question, a redacted record states what it erased (classes and counts), a generative test finds no erased value in any encoded exit (record, reason and failure text, port spans, HTTP body, devtools exports), and a redaction that fails yields a minimal record, never the original.
  4. An open decision stream is re-authorized by default (Breaking, with a changeset and upgrade note), and a page on an allowlisted origin can subscribe cross-origin with headers while any other origin gets no CORS headers and preflight is answered ahead of the guard.
  5. A fetch-based source reports a 403 as a terminal `Refused { status }` and a dropped connection as `Disconnected { cause }` retried with capped backoff and `Last-Event-ID`; the diagnostics reading is served on a guarded route and decoded through `untrustedDecoder`; a port call joins its decision by parent span, and a cache hit or coalesced waiter reads "calls not retained", never an empty list.
**Notes**:
  - Write a short threat model before planning (redaction's six exits, SSE, CORS). Plan 1 answers `WIRE_VERSION` against ADR-QD-096 and ARCH-85 (default: additive optional keys, no bump) and decides keyed HMAC versus no hash for low-entropy ids.
  - DVDATA-01 opens with its RED test and fixes both lines (`Lifecycle.ts` and `QadiHttpError.ts` `logDenial`, AccessDenied branch). If the separate PR has not reached this branch, this phase lands it first.
  - Verify two LOW items from research: `HttpMiddleware.cors` option names at 4.2.0, and whether `decisionCacheLayer`'s coalesced compute inherits the leader's span on every path.
  - Internal order: reason-leak pins, then ids with `policyRef` and `erased` and `Redaction` in `SinkEmit`, then core's dropped count from cursor `seq` gaps, then `@qadi/http` (reauth, CORS, diagnostics route), then the devtools source, port-call join and diagnostics client. The viewer-facing drop ledger (DVDATA-07) is Phase 121.
  - Research suggests settling the Playwright host route here: it has no requirement of its own and Phase 122's spike and Phase 128 both need it.
**Plans**: 18/18 plans complete

Plans:
- [x] 120-01 (W1): Confirm DVDATA-01's reason-leak pins under Debug, run `pnpm example` on macOS, record the three Playwright routes and correct PROJECT.md's Fedora line.
- [x] 120-02 (W1): Reserve every phase id by role and write the four ADRs (wire version 4, redaction, devtools routes, source), amending the ADRs they touch.
- [x] 120-03 (W2): Write the BEH and INV text across the http, sink, inspection, stream, timeline and port-call behavior docs.
- [x] 120-04 (W3): Move the wire to version 4 with the optional id, `policyRef` and `erased` fields, and add the version-4 goldens.
- [x] 120-05 (W4): Stamp span ids from a host tracer and `policyRef` from declared catalogs (`DeclaredPolicies`, `policyHashOf`).
- [x] 120-06 (W5): Add the `Withheld` record outcome and the devtools readings of it.
- [x] 120-07 (W6): Build `Redaction.ts`: the closed redaction value, `redactRecord`, `redactPortRow` and the minimal record, judged by a generative test.
- [x] 120-08 (W7): Route every sink delivery through one function that applies the sink's redaction, with a house rule holding it there.
- [x] 120-09 (W8): Count dropped records once in core from cursor `seq` gaps, with `Unknown` after an unrecoverable gap.
- [x] 120-10 (W9): Turn stream reauthorization on by default and serve the diagnostics route, with redacted HTTP bodies.
- [x] 120-11 (W9): Build `sourceFromStream` with closed connection states, capped backoff and `Last-Event-ID` resume.
- [x] 120-12 (W10): Answer devtools routes with an exact-origin CORS allowlist ahead of the guard.
- [x] 120-13 (W10): Drive the decision-log scenarios through the new source, port the EventSource tests and remove `sourceFromEventSource`.
- [x] 120-14 (W11): Move the newsroom example, gate 14's probe, the READMEs and the website to `sourceFromStream`.
- [x] 120-15 (W11): Join port calls to their decision by parent span; "not retained" is a reason, never an empty list.
- [x] 120-16 (W12): Put the diagnostics reading on a closed wire, redacted per audience and decoded through `untrustedDecoder`.
- [x] 120-18 (W13): Drop wire versions 2 and 3 and renumber the current wire to version 1, read alone; every other version is refused.
- [x] 120-17 (W14): Overview rows, gate-14 probes, changesets with the three Breaking upgrade notes, traceability, and a green `pnpm check:pr`.

### Phase 121: Model

**Goal**: The dock's headless model is public, incremental and bounded, both bindings feed one gate registry contract in core, and every lost record is counted by stage.
**Depends on**: Phase 120 (ids and policy ref on records, the `seq`-gap count, the source states)
**Requirements**: DVMOD-01, DVMOD-02, DVMOD-03, DVMOD-04, DVMOD-05, DVMOD-06, DVMOD-07, DVMOD-08, DVDATA-07
**Success Criteria** (what must be TRUE):
  1. A 5,000-record backlog opens in one bulk insert in under 100 ms, and `pnpm bench` shows pairing cost flat from 500 to 5,000 entries, with the old pairing kept in tests as a differential oracle.
  2. Every model store is bounded and reports its capacity and occupancy, and a `questionsIntervalMillis` outside its range is refused.
  3. A viewer sees how many records were lost and at which stage (server queue, disconnect gap, client ring, backgrounded batch), reads "unknown" after an unrecoverable gap and never "0 dropped", and retention eviction is not counted as a drop.
  4. A host calls `makeDockModel` from the package's public surface and drives it with no rendering, ADR-QD-193's lens-session rule is respected or amended in the same change, and an agreement corpus shows every devtools feature's verdict equals `evaluate`'s for the same question.
  5. A React guard and an Effect UI `Can`/`Cannot` both appear in the dock's gate list through one registry contract in `@qadi/core` keyed by `PolicyRef`, and `@qadi/effect-ui` writes hydration counters the dock reads.
**Notes**:
  - DVDATA-07 is mapped here, not to Phase 120: two of its four stages (client ring, backgrounded batch) exist only once this phase's batching and bounded stores do, so this is the first phase that can deliver the whole requirement. Phase 120 supplies the server-queue and disconnect-gap stages.
  - Pairing, batching and bounded stores are standard patterns. Pre-register the two benchmark criteria (flat 500 to 5,000; backlog under 100 ms) before the code.
  - The gate registry reversal needs an ADR amending ADR-QD-080, ADR-QD-140 and ADR-QD-053 plus the `react-free-write-side` rule; the writer is reachable only from the registry a binding is handed. The join becomes ref-keyed, which changes characterisation cells that pin today's structural join: the owner approves each before it changes.
  - Keep `GateRegistry.ts` a leaf (`pnpm circular`), and make `surface-diff.mjs` list exactly the moved names. `makeDockModel` going public amends ADR-QD-099.
**Plans**: 20/20 plans complete

Plans:
- [x] 121-01 (W1): Reserve every phase id by role and write the gate-registry and Effect UI ADRs, amending the ADRs they touch.
- [x] 121-02 (W2): Write the model ADR, commit the pre-registered benchmark workloads and criteria, and add the bench criteria reader with its self-test as a gate.
- [x] 121-03 (W3): Snapshot the surface and build the gate registry contract in `@qadi/core` as a leaf (`GateRegistry.ts`, `GatePolicy`, `gateKeyOf`, `gateWriterFor`), with its house rule.
- [x] 121-04 (W4): Re-point `@qadi/react` to core's registry: the atom set, guards, barrel, react tests, react overview rows, gate-14 probes and doc fences.
- [x] 121-05 (W5): Retype the dock to core's `GateInstance`/`GateRegistry` and bring the crossing consumers (gate-instances steps, nextjs example, gate 14's literal) with it.
- [x] 121-06 (W6): Reshape devtools' own test fixtures, helpers and type pins to core's contract, and run every gate green.
- [x] 121-07 (W7): Join guards by `gateKeyOf`, flag key collisions, and label groups from the declared catalogue.
- [x] 121-08 (W8): Register Effect UI's `Can`/`Cannot` into a supplied core registry through `decisionLayer({ gates })`.
- [x] 121-09 (W9): Count Effect UI hydration in the default registry and turn page-state refusals into two hydration drop rows.
- [x] 121-10 (W10): Copy today's pairing and ingest into tests as a differential oracle with a generative property.
- [x] 121-11 (W11): Pair incrementally through a pair index the timeline store keeps, judged against the oracle.
- [x] 121-12 (W12): Insert a backlog in one `acceptMany` call that publishes once.
- [x] 121-13 (W13): Batch live records per frame through an injected frame effect and a bounded pending batch.
- [x] 121-14 (W14): Run the pairing and backlog benchmarks against the pre-registered criteria and record the verdicts in the model ADR.
- [x] 121-15 (W15): Count lost records by stage in a drop ledger and show it in the dock's timeline notice.
- [x] 121-16 (W16): Report every model store's bound and occupancy through a `bounds` store.
- [x] 121-17 (W17): Refuse polling intervals outside 1 to 600,000 ms at every configure.
- [x] 121-18 (W18): Make `makeDockModel` and every type it names public, reach the lens through the model, and prove two bindings in one question.
- [x] 121-19 (W19): Build the agreement corpus every verdict-producing devtools feature runs against `evaluate`.
- [x] 121-20 (W20): Write the behaviours, invariants, traceability, changesets and upgrade notes, compare the surface, and run `pnpm check:pr` green.

### Phase 122: Dock island

**Goal**: A host on React, Effect UI or a plain page mounts the dock into a shadow root, and everyone can use it by keyboard and screen reader and understand an empty state.
**Depends on**: Phase 121 (the public model), Phase 120 (source states and the diagnostics reading that the self-explaining states read)
**Requirements**: DVISL-01, DVISL-02, DVISL-03, DVISL-04, DVISL-05, DVISL-06, DVISL-07, DVISL-08, DVISL-09
**Success Criteria** (what must be TRUE):
  1. The renderer is chosen by a spike whose criteria were committed before it ran (5,000-row log interactive at 50 and 500 records/s, a gzip budget against the measured floor, Story/Play coverage of the shell, keyboard and axe inside the shadow root), and an ADR records the outcome, the island's package home and its `effect` peer range.
  2. `mountDevtools(element, options)` mounts into an open shadow root on a React, an Effect UI and a plain page with no style leaking in or out, starting as a collapsed pill that resizes, docks bottom or side, toggles from the keyboard by key code, and needs no host spacer.
  3. Tabs are a `tablist` with arrow keys, the log is a virtualized `grid` that stays interactive on 5,000 rows with roving focus, `aria-rowcount`/`aria-rowindex` and a throttled live region, and the dock follows `prefers-color-scheme`.
  4. Each empty or error state names its cause from the `Wiring` report: no source, connected but silent, refused 403, sink absent, another process's log.
  5. The lens works end to end (toolbar toggle, hover outline by verdict, pick popover, "Open in inspector", gate-to-decision link, a flash when a guard re-decides) with its overlay painted outside the dock's shadow root and hit-testing through open shadow roots; `<QadiDevtools>` is a thin React wrapper at `@qadi/devtools-ui/react` beside an Effect UI wrapper at `@qadi/devtools-ui/effect-ui`; and the island's renderer imports are a closed set enforced by a house-style rule, with no `effect/ui` import reaching the headless model.
**Notes**:
  - Research flag: the renderer spike opens the phase, with a pre-approved fallback. If Effect UI fails a committed criterion the island is React in a shadow root, a recorded and acceptable outcome. The `mountDevtools(el, options)` API is the same either way, and view logic stays in the headless model. Measured floors: 104 KB gz (Effect UI), 89 KB gz (React). A dev-versus-production diff on one scenario is part of the spike.
  - Default for the package home: a separate package on the `peerUi ~4.2.0` catalog, since one package has one `peerDependencies.effect`; fall back to a subpath only if a published-install probe in gate 14 shows no breakage. Either edits `tsconfig.build.json`, the `spec/overview.md` entry table and gates 13 and 14.
  - Also settle shadow-root focus and ARIA in the target browsers, and the CSP and `adoptedStyleSheets` fallback. Open root only (a closed root breaks Playwright, axe and the lens).
  - If Effect UI wins, `effect/ui` and `effect/ui/kit` imports in the island directory are a closed set (a new rule, an AGENTS section and an ADR for the `kit` widening); the lens moves to `devtools/lens`, pure.
  - UI spec starts from the interactive example in `.planning/devtools-enhancement/index.html`; run `/gsd-ui-phase 122` first.
**Plans**: 35/35 plans complete

Plans:
- [x] 122-01 (W1): Reserve every phase id, write the island ADR with its pre-registered spike criteria and `criteria.json`, the decision-id ADR, and rewrite DVISL-08's home.
- [x] 122-02 (W2): Snapshot the phase's surface and publish every model name the island reads that is not public today.
- [x] 122-03 (W3): Give the model a public `connection` store read from the source's state.
- [x] 122-04 (W4): Compute one closed `DockExplanation` in the model, with its text, fix and alert.
- [x] 122-05 (W5): Add `GateInstance.decisionId` and `decisionIdOf`, written by both bindings from the read their render uses, with core, react and effect-ui green.
- [x] 122-06 (W6): Make registered Effect UI gates locatable through a marker, stopping for the owner if the unregistered render would change.
- [x] 122-32 (W6): Publish `decisionIdOf` through gates 13 and 14, give every remaining `GateInstance` literal its `decisionId`, and run the full gate.
- [x] 122-07 (W7): Link a gate to its decision and detect re-decided gates in the model.
- [x] 122-08 (W3): Scaffold `@qadi/devtools-ui`: both build graphs, test and mutation configs, options, and the renderer seam.
- [x] 122-09 (W4): Add the island's tokens, adopted stylesheet, preferences and keyboard toggle.
- [x] 122-10 (W5): Write the shell, tabs, pill and status strip as pure state.
- [x] 122-11 (W5): Write the log grid's window, focus and follow rules and the throttled announcer as pure state.
- [x] 122-12 (W8): Close the island's import set with `devtools-ui-imports` and make it a gated public package.
- [x] 122-13 (W8): Build the renderer-free lens: shadow-root geometry, top-layer overlay, its stylesheet rules, flash and driver.
- [x] 122-14 (W9): Spike A: verify `@axe-core/playwright`, build the harness with proven dev and prod builds, and the Effect UI candidate with Story/Play coverage.
- [x] 122-15 (W10): Spike B: the React candidate and both bundles' gzip measurement.
- [x] 122-16 (W11): Spike C: real-browser measurements, the mechanical verdict, the ADR addendum, and the spike's deletion.
- [x] 122-17 (W12): The chosen renderer's shell and its stylesheet rules, with `mountDevtools` public.
- [x] 122-18 (W13): The log tab as a virtualized grid with the self-explaining empty state.
- [x] 122-19 (W14): The Inspector panel and the stop cards.
- [x] 122-33 (W15): The Policies, Roles and Services panels with the card, spacing and wrap leftovers.
- [x] 122-20 (W16): The Simulator and Guards panels, the lens toggle, and the pick popover.
- [x] 122-21 (W17): Port the shell, log, stop and announcement tests, with a mapping table.
- [x] 122-22 (W18): Port the panel tests, with a mapping table.
- [x] 122-23 (W18): Port the Guards, lens and questions tests and the devtools-screens steps, with a mapping table.
- [x] 122-24 (W19): Close the renderer's import set, refuse `runSync` and HTML sinks, and on Effect UI write the kit ADR and canary.
- [x] 122-25 (W20): The thin wrappers `QadiDevtools` and `devtoolsMount`, and the invariant that every host mounts through `mountDevtools`.
- [x] 122-26 (W21): The Next.js example on `QadiDevtools` with no spacer, shadow-piercing e2e, and the UI-review leftovers audit.
- [x] 122-27 (W22): The Effect UI example serves a decision stream and mounts the dock; e2e proves the lens on a `Can`.
- [x] 122-28 (W23): A plain hostile page proves isolation, CSP, keyboard, axe, the computed styles and the host-modal behaviour.
- [x] 122-29 (W24): Remove the old React dock export with every old test that imports it, and rewrite the compiled fences and comments that named it.
- [x] 122-34 (W25): Delete the old dock's view files, lens, theme and private hooks with their remaining mapped tests and budget rows.
- [x] 122-30 (W26): Write the island's behaviours, invariants, traceability and devtools-spec claims.
- [x] 122-35 (W27): AGENTS.md §13b and the updated §1, §6, §9, §13, §16, then the full gate.
- [x] 122-31 (W28): READMEs, website page, changesets, the surface compare, and `pnpm check:pr`.

**Cross-cutting constraints:** <!-- gsd:generated -->
- The executor follows `verdict.json` and writes `branch:` and `struck:` first in the SUMMARY

**UI hint**: yes

### Phase 123: Presets and production

**Goal**: A team adopts devtools in two calls, and a production deployment cannot expose it by accident.
**Depends on**: Phase 122 (the island, for the client preset and on-demand loading); the server half (DVPRE-01) needs only Phases 120 and 121
**Requirements**: DVPRE-01, DVPRE-02, DVPRE-03, DVPRE-04, DVPRE-05
**Success Criteria** (what must be TRUE):
  1. `devtoolsServer({ environment, capacity, redact, permission, policy })` returns `{ layer, routes, ingest }` (ADR-QD-245: `ingest` is the served log's own, for a host that aggregates another runtime's records, as the Next example's Edge route does) and owns the per-process log; omitting `redact` or `permission` does not compile, and a host that declares production without `allowInProduction` gets a refusal at build time.
  2. A host adopts the dock with `<QadiDevtools url=… />` or `mountDevtools` alone: the preset owns the feed, source, merge, subject-keyed rebuild, role graph and layout.
  3. In production the dock chunk is fetched only after the diagnostics probe answers 200; a 403 never fetches it, no instrument registry appears on `globalThis`, and a sentinel check proves the production bundle holds no dock code before the toggle.
  4. Each example gates the dock and `instrument` by build mode and shows devtools in two calls.
  5. The public surface is frozen behind the presets, and gate 14's consumer compiles exactly the two-call setup.
**Notes**:
  - Production-ness cannot be read in library source (AGENTS section 6 bans `process.env`), so safety is a property of the data route: production is a host-declared input plus package `exports` conditions. Examples gating is convenience, not the control.
  - Write a short threat model before planning. Assert the CSP behaviour of constructable stylesheets under a strict CSP here (and again in 128). Standard patterns beyond that.
**Plans:** 21/21 plans complete

Plans:
**Wave 1**
- [x] 123-01-PLAN.md (W1): Reserve the ids, write the presets ADR and its five amendments, and snapshot the surface with the expected diff.

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 123-02-PLAN.md (W2): The decision log's epoch and the diagnostics wire's two identity keys.
- [x] 123-03-PLAN.md (W2): The `no-global-write` house-style rule, with plants for every write form.

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 123-04-PLAN.md (W3): `fetchDiagnostics` and `RemoteDiagnostics`, and the dock model's exact foreign-log identity.

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 123-05-PLAN.md (W4): `@qadi/devtools/server`'s `devtoolsServer`: one log, routes by deployment, `ingest`, refusals at the call.

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 123-06-PLAN.md (W5): The server preset's compile-time refusals as budgeted negative pins, and its exact-shape pins.
- [x] 123-07-PLAN.md (W5): The `url` preset on the eager mount: the stream, the merge and the diagnostics poll.

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 123-08-PLAN.md (W6): The role graph from the catalogue, the explicit `MountDevtoolsOptions`, and `DevtoolsHandle.open`.

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 123-09-PLAN.md (W7): The subject-keyed rebuild on the eager mount.

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 123-10-PLAN.md (W8): The React preset: `useProvidedDevtoolsFeed` and `QadiDevtools` reading the provider.

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 123-11-PLAN.md (W9): The Effect UI preset: `devtoolsMount`'s flat args and the questions derived from gates and a catalog.

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 123-12-PLAN.md (W10): The `#mount` condition and the on-demand mount: probe, literal import, `onLoad`.

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 123-13-PLAN.md (W11): The on-demand mount's edges: one probe in flight, races, subject changes, focus.

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 123-14-PLAN.md (W12): Gate 14: the sentinel closure, both resolutions, the on-demand run and the two-call consumer.

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 123-15-PLAN.md (W13): The plain page: on demand through the preview probe, the three CSP cases, the sentinel and the global diff.

**Wave 14** *(blocked on Wave 13 completion)*
- [x] 123-16-PLAN.md (W14): The Next newsroom in two calls: the server preset pinned per process and `<QadiDevtools url="/api" />`.

**Wave 15** *(blocked on Wave 14 completion)*
- [x] 123-17-PLAN.md (W15): The Next newsroom's production e2e on a 3299 copy: on demand by permission, the network sentinel and the global diff.

**Wave 16** *(blocked on Wave 15 completion)*
- [x] 123-18-PLAN.md (W16): The Effect UI newsroom in two calls, its sentinel, production e2e and global diff.

**Wave 17** *(blocked on Wave 16 completion)*
- [x] 123-19-PLAN.md (W17): Behaviours, invariants, traceability, devtools-spec claims and AGENTS.md.

**Wave 18** *(blocked on Wave 17 completion)*
- [x] 123-20-PLAN.md (W18): READMEs, the stability split, website pages, upgrade guide and changesets.

**Wave 19** *(blocked on Wave 18 completion)*
- [x] 123-21-PLAN.md (W19): The surface compare, the re-verify of phases 120 to 122, the roadmap's `ingest` note, and the merge gate.

### Phase 124: Explaining

**Goal**: Someone looking at a decision can see why it came out that way, what would change it, and what changed between two points in time.
**Depends on**: Phase 122 (views land in the island), Phase 120 (ids, parent-span port-call join), Phase 123 (the devtools permission model the remedies sit behind)
**Requirements**: DVEXP-01, DVEXP-02, DVEXP-03, DVEXP-04, DVEXP-05, DVEXP-06, DVEXP-07
**Success Criteria** (what must be TRUE):
  1. For a Deny the inspector opens on why-not: every branch that could have allowed, closest first; a short-circuited branch says so and offers to evaluate all branches, through `evaluate`.
  2. Why-not shows remedies, each verified by re-evaluation, and only to a viewer holding their own permission.
  3. A decision's trace shows the evaluate span then its port calls with duration, cache hit or miss and failure (exact under `TestClock`), and toggles to a sequence view drawn from the same data.
  4. Selecting two log points lists every question whose decision changed, with both explanations, and in an Effect UI host the timeline can pause the page at a past log point.
  5. Log rows show the ids, the policy ref and what was erased, and "Copy raw JSON" equals the record the sink received.
**Notes**:
  - Pure models first (WhyNot, TraceView, TimelineDiff), views after, so the island, CLI and MCP render the same value. No second evaluator: nothing pattern-matches policy tags to compute a verdict.
  - Standard patterns; no research. DVEXP-06 is Effect UI–host-only and the first thing to defer if schedule pressure appears (keep the diff).
**Plans**: 28/28 plans complete
**UI hint**: yes

Plans:

**Wave 1**
- [x] 124-01-PLAN.md (W1): Spec first: the reserved ids, ADR-QD-246 and its amendments, behaviour 38, invariants, traceability, the base sha and the pre-stated surface diff.

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 124-02-PLAN.md (W2): `PortReply.After`, a scripted port answer after a duration.
- [x] 124-03-PLAN.md (W2): Port-call outcomes and evaluation rows on the log, the reading and the diagnostics wire.
- [x] 124-04-PLAN.md (W2): `POLICY_WALK_BUDGET`: no second evaluator, enforced.
- [x] 124-05-PLAN.md (W2): `whyNot` and `whyNotText`: every branch that could have allowed, closest first.
- [x] 124-06-PLAN.md (W2): `timelineDiff` and `timelineDiffText`: the questions that changed between two log points.
- [x] 124-07-PLAN.md (W2): `rawRecordJson` and `erasedText`: the sink's record, byte for byte.

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 124-08-PLAN.md (W3): `traceView`, `sequenceOf` and `traceText`: one record's evaluation and port calls, exact under `TestClock`.
- [x] 124-09-PLAN.md (W3): Evaluate all branches through `simulate`, calibrated first, sealed.

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 124-10-PLAN.md (W4): Verified remedies and the why-not agreement member.

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 124-11-PLAN.md (W5): The `@qadi/devtools` barrel, overview rows and surface pins for the explaining models.

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 124-12-PLAN.md (W6): `remediesRoute`, the `remedies` devtools route and `devtoolsServer`'s option.
- [x] 124-15-PLAN.md (W6): The Inspector's sub-views, its header, Raw JSON and the clipboard.

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 124-13-PLAN.md (W7): The remedies grant on the client: the probe, the model store and the Simulator gated.

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 124-14-PLAN.md (W8): The why-not session in the dock model.

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 124-16-PLAN.md (W9): The Why not view, remedies for a granted viewer and absent for a refused one.

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 124-17-PLAN.md (W10): The Trace view: the waterfall and the sequence from one value.
- [x] 124-18-PLAN.md (W10): The lens popover's closest branch.

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 124-19-PLAN.md (W11): The log's id, policy and erased columns, and marking points A and B.

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 124-20-PLAN.md (W12): The Changes tab: what changed between two points, both explanations side by side.

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 124-23-PLAN.md (W13): The newsrooms: granted remedies, the reader-only auditor's absence of remedies, and Why not on a real denial.
- [x] 124-24-PLAN.md (W13): Gate 14 probes for every new name outside time travel, and the island's mutation scope.

**Wave 14** *(blocked on Wave 13 completion)*
- [x] 124-25-PLAN.md (W14): Behaviour 38 as built (all but the time-travel sections), invariants, traceability, the devtools spec and AGENTS.md.
- [x] 124-26-PLAN.md (W14): READMEs, changesets, website pages and the upgrade section.

**Wave 15** *(blocked on Wave 14 completion; the D-18 deferral unit, plans 21, 22 and 28, starts here)*
- [x] 124-21-PLAN.md (W15): The time-travel canary, then the development-only layer, `Recorded`, the `#timeTravel` condition and its public names; or the deferral record and the spec put in the deferred state.

**Wave 16** *(blocked on Wave 15 completion; skipped if `124-21-DEFERRAL.md` exists)*
- [x] 124-22-PLAN.md (W16): Pausing an Effect UI page at a past log row, and every resume path.

**Wave 17** *(blocked on Wave 16 completion; skipped if `124-21-DEFERRAL.md` exists)*
- [x] 124-28-PLAN.md (W17): The page pause on the Effect UI newsroom, and its spec, docs and changeset as built.

**Wave 18** *(blocked on Wave 17 completion)*
- [x] 124-27-PLAN.md (W18): The surface compare against the list for the path the unit took, the re-verify of phases 120 to 123, and the merge gate.

### Phase 125: Policy work

**Goal**: A policy author can pin the checks they care about, export them as tests, see what a draft would newly allow, replay it against recorded decisions, and see what the session never exercised.
**Depends on**: Phase 124 (explanation and trace models), Phase 121 (the model and agreement corpus), Phase 122 (views)
**Requirements**: DVPOL-01, DVPOL-02, DVPOL-03, DVPOL-04, DVPOL-05
**Success Criteria** (what must be TRUE):
  1. A pinned check survives reload per origin, updates its badge on a policy edit, re-runs only when an edit touches it, and with an expectation becomes an assertion counted in a pass/fail tally.
  2. A decision or the pins export as an `@effect/vitest` test with core fixture builders (and `scriptedPort` for a recorded port failure, ADR-QD-247 rev 1.11) that compiles in the devtools suite, contains no cast, and writes an erased value as a typed placeholder.
  3. A semantic diff of a draft against the loaded policy lists widenings and narrowings separately and names the subjects each widening affects; a property test proves every single-step weakening is reported, the limits are stated, and only evaluation claims new access.
  4. Impact replay of a draft against recorded decisions lists only the flips with the share changed; each result is `Same`, `Changed`, `Unreplayable` or `Failed`, "replayed X of Y" with the window and drop count is always shown, a calibration replay runs first, and the work is chunked and cancellable.
  5. A coverage overlay shades the policy nodes reached this session, hatches the unreached, lists unused roles and permissions, and says "this session".
**Notes**:
  - Order: pins before export, diff before replay. Impact replay opens with a replay-source spike under pre-registered criteria: seed fixtures from recorded leaf verdicts, evaluate the draft through the real evaluator, count the rest `Unreplayable { reason }` (attribute leaves cannot be rebuilt from spans). A verdict that no usable source exists is a stop back to the owner, not a silent drop of DVPOL-04.
  - Reuse `SimulationSession` for pins and the `Edits` weakening sweep with `FieldLattice` for the diff. Mind `PORT_DOUBLE_BUDGET` and `HAS_CUSTOM_BUDGET` (exported text holds no literal `hasCustom(` token).
**Plans**: 34/34 plans complete

Plans:
**Wave 1**
- [x] 125-01-PLAN.md — Base sha and surface snapshot, the CCR ledger, ADR-QD-247 and the spike's pre-registered `criteria.json`

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 125-02-PLAN.md — Four ADR amendments, behaviour document 39 (BEH-QD-994 to 1017), INV-QD-490 to 496, the two expected surface files

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 125-03-PLAN.md — `Pins.ts`: the pin schema, `PinStorage` seam, `decodeStoredPins`/`encodeStoredPins`, `makePin`

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 125-04-PLAN.md — `PinSession.ts`: rows, tally, badges, re-run by policy hash, write-or-hold storage, sealed runs

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 125-05-PLAN.md — `PinsText`, `DockText.pins`, and the 20 pin names published

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 125-06-PLAN.md — `DockModel.pins`, the pins bounds rows, pin commands, the `pins` agreement member

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 125-07-PLAN.md — The island's `PinStorage.ts` (second key, localStorage eager / sessionStorage on-demand) and hostile-store tests

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 125-08-PLAN.md — The `Pins` tab: `PinsView`, `PinsPanel`, status strip, styles, nine-tab pins updated

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 125-09-PLAN.md — `Pin question` in the Simulator, the Inspector and the lens popover

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 125-10-PLAN.md — `ExportTest.ts`: the template, literal emitter, `NotExportable`, catalog form, first goldens

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 125-11-PLAN.md — Export placeholders and reproduce-or-skip, parse and no-leak properties, the negative type pins

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 125-12-PLAN.md — Thirteen export goldens, `ExportTestText`, the `exportTest` agreement member, 9 names published

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 125-13-PLAN.md — The Inspector's `Test` sub-view, Pins-tab export, and the sixteenth mount option `testExport`

**Wave 14** *(blocked on Wave 13 completion)*
- [x] 125-14-PLAN.md — `ChunkedRun.ts` and the `policyDiff` tracer with its plan and bound

**Wave 15** *(blocked on Wave 14 completion)*
- [x] 125-15-PLAN.md — `OutcomeChange.ts` shared with the timeline diff; fields, obligations, failures, grouping, structural changes

**Wave 16** *(blocked on Wave 15 completion)*
- [x] 125-16-PLAN.md — `DiffQuestions.ts`: the question set in order, and the remedies grant gating strengthenings

**Wave 17** *(blocked on Wave 16 completion)*
- [x] 125-17-PLAN.md — Corpus arbitraries, property tests P1 and P2, and the `policyDiff` agreement member

**Wave 18** *(blocked on Wave 17 completion)*
- [x] 125-18-PLAN.md — `PolicyDiffSession` (stated, cancellable) and `PolicyDiffText` with `DockText.diff`

**Wave 19** *(blocked on Wave 18 completion)*
- [x] 125-19-PLAN.md — `ExplorerView` gains `Diff`, `DockModel.policyDiff`, its bounds row, 14 diff names published

**Wave 20** *(blocked on Wave 19 completion)*
- [x] 125-20-PLAN.md — The Diff view: `Tree | JSON | Diff` segment, `DiffPanel`, both explanations, the grant shown and refused

**Wave 21** *(blocked on Wave 20 completion)*
- [x] 125-21-PLAN.md — `Coverage.ts`: counted from timeline accepts, per revision, through eviction, bounded, pins source

**Wave 22** *(blocked on Wave 21 completion)*
- [x] 125-22-PLAN.md — `neverAsked`, `CoverageText`, `DockText.coverage`, 9 coverage names published

**Wave 23** *(blocked on Wave 22 completion)*
- [x] 125-23-PLAN.md — The coverage overlay and row, the Roles tab's never-asked section, and the plain-page toolbar height pin

**Wave 24** *(blocked on Wave 23 completion)*
- [x] 125-24-PLAN.md — The replay-source spike: candidate source, ground truth, S1 to S5 measured into `results.json`

**Wave 25** *(blocked on Wave 24 completion)*
- [x] 125-25-PLAN.md — The spike's verdict by script, the ADR's `Measured` addendum, the spike deleted, the stop on a miss

**Wave 26** *(blocked on Wave 25 completion)*
- [x] 125-26-PLAN.md — (only if the spike ships) `ReplaySeed.ts` and `ImpactReplay.ts`: two passes, every refusal, sealed

**Wave 27** *(blocked on Wave 26 completion)*
- [x] 125-27-PLAN.md — (only if the spike ships) `ImpactReplaySession`, `ImpactReplayText`, bounds row, `impactReplay` agreement member

**Wave 28** *(blocked on Wave 27 completion)*
- [x] 125-28-PLAN.md — (only if the spike ships) Seed upgrades for pins, export and the diff; 12 replay names and probes

**Wave 29** *(blocked on Wave 28 completion)*
- [x] 125-29-PLAN.md — (only if the spike ships) The replay section of the Diff view, its scope always shown

**Wave 30** *(blocked on Wave 29 completion)*
- [x] 125-30-PLAN.md — Gate-14 probes for every new value and `testExport`, and both devtools mutation runs

**Wave 31** *(blocked on Wave 30 completion)*
- [x] 125-31-PLAN.md — Effect UI newsroom end-to-end proof, and the Next newsroom's specs from a 3299/3298 throwaway config

**Wave 32** *(blocked on Wave 31 completion)*
- [x] 125-32-PLAN.md — Records as built: behaviour 39, invariants, traceability, moved counts, devtools screens, AGENTS.md 13/13b

**Wave 33** *(blocked on Wave 32 completion)*
- [x] 125-33-PLAN.md — READMEs with compiled examples and two changesets with inline upgrade notes

**Wave 34** *(blocked on Wave 33 completion)*
- [x] 125-34-PLAN.md — Close: surface compare by the spike's path, re-verify phases 120 to 124, every gate step, mutation
**UI hint**: yes

### Phase 126: Exploring

**Goal**: A developer can ask who can do what, see the app as another subject, and force states and faults, and none of the last two is reachable outside development.
**Depends on**: Phase 124 and Phase 125 (explanations and the sealed-environment patterns), Phase 121 (agreement corpus), Phase 122 (views)
**Requirements**: DVEXR-01, DVEXR-02, DVEXR-03, DVEXR-04
**Success Criteria** (what must be TRUE):
  1. A permissions matrix (subjects by actions, fields by subjects) shows Allow, Deny or Allow-with-obligation cells computed in batch through `decideEach`, opens a cell's explanation on click, and uses snapshot data unless live evaluation is chosen with its cost shown.
  2. Who-can lists allowed subjects with their granting path and denied ones with their closest path, through `decideSubjects`, only to a viewer holding its own permission, with live ports an explicit opt-in.
  3. View-as (development only) re-decides the guards as a chosen subject through the sealed environment, shows a persistent banner, persists nothing, tags its records, has no server route, and is refused outside development.
  4. Forced states and port faults (fail, kill, timeout, slow per port; hold Pending or Rechecking per question) run through `scriptedPort` in the sealed environment only, list the active faults with a one-click reset, and are refused outside development.
**Notes**:
  - Write a threat model before planning: who-can and why-not are enumeration oracles, and view-as and fault injection must never wrap the live layer. View-as goes last and honours the subject-key rule (INV-QD-463).
**Plans**: 38/38 plans complete

Plans:
- [x] 126-37-PLAN.md
- [x] 126-38-PLAN.md

**Wave 1**
- [x] 126-01-PLAN.md — Base sha and surface snapshot, the CCR ledger, ADR-QD-248, and the amendments of ADR-QD-146 and ADR-QD-246

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 126-02-PLAN.md — Behaviour document 40 (BEH-QD-1019 to 1042), INV-QD-497 to 504, and the expected surface list (69 lines)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 126-03-PLAN.md — Core's seal completed: `EvaluationShadowing` becomes `"none" | "sealed"` (sink, cache, metrics, spans, logs), with its pins and changeset

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 126-04-PLAN.md — The 19 export goldens, agreement runners and source tests on the new seal; the four span-count tests behind the owner's approval

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 126-05-PLAN.md — `whoCanRoute` and the `"whoCan"` devtools route, `devtoolsServer({ whoCan })`, the packed consumer and the http changeset

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 126-06-PLAN.md — `Grants.ts`: one closed grant concept and `fetchGrant` replace `RemediesGrant`; the model's `grants` input and store

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 126-07-PLAN.md — The island probes every capability per poll; the Diff reads `grants.remedies`; READMEs, website and the upgrade section

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 126-08-PLAN.md — `Candidates.ts` (candidate subjects, `CANDIDATE_BOUND`, the subject directory) and `MeasuredUnder.ts` (staleness)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 126-09-PLAN.md — `Matrix.ts`: the matrix question, cells, plan and `accessMatrix` through `decideEach`, sealed, with its agreement member

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 126-10-PLAN.md — `MatrixText.ts`, `MatrixSession.ts`, the `matrix` store and bounds row, and the matrix names published

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 126-11-PLAN.md — `wayIn` and `whyNotOf` extracted; `WhoCan.ts` through `decideSubjects`, its limits, seal test and agreement member

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 126-12-PLAN.md — `WhoCanText.ts`, `WhoCanSession.ts` under the who-can grant, withdrawal clearing, the `whoCan` store and names published

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 126-13-PLAN.md — The Access tab, the `dock-panel-words` rule, and the `subjects` mount option (seventeen options)

**Wave 14** *(blocked on Wave 13 completion)*
- [x] 126-14-PLAN.md — The matrix view: regions, plan sentence, run states, styles and focus

**Wave 15** *(blocked on Wave 14 completion)*
- [x] 126-15-PLAN.md — The matrix grid: roving cells, the detail pane with the Simulator's explanation, and `Open in Simulator`

**Wave 16** *(blocked on Wave 15 completion)*
- [x] 126-16-PLAN.md — The Who can view: limits before lists, absence without the grant, the directory control and the withdrawal announcement

**Wave 17** *(blocked on Wave 16 completion)*
- [x] 126-17-PLAN.md — `PortFaults.ts`: faults as scripted doubles, the source table, faults in `simulate`, evidence closed by type, seal and agreement

**Wave 18** *(blocked on Wave 17 completion)*
- [x] 126-18-PLAN.md — The `faults` store, `FaultsText.ts`, `measuredUnder.faults`, staleness, evidence unchanged, and the fault names published

**Wave 19** *(blocked on Wave 18 completion)*
- [x] 126-19-PLAN.md — The faults UI: the shared fault list, the strip's `faults` item with `Reset faults`, and `Under faults` headers

**Wave 20** *(blocked on Wave 19 completion)*
- [x] 126-20-PLAN.md — `Sandbox.ts`, `SandboxLane.ts`, `SandboxText.ts`: the sealed sandbox layer, holds as latches, the lane, seal and agreement

**Wave 21** *(blocked on Wave 20 completion)*
- [x] 126-21-PLAN.md — The island's `#sandbox` condition, the `sandbox-dev-only` rule, gate 14 under both conditions and the bundle sentinel

**Wave 22** *(blocked on Wave 21 completion)*
- [x] 126-22-PLAN.md — The React seam: `#sandbox`, the override atom set in its own registry, end paths, the seed rule, gate 14

**Wave 23** *(blocked on Wave 22 completion)*
- [x] 126-23-PLAN.md — The Effect UI seam: `#sandbox`, the per-activation HMAC key, `sandboxSeamOf`, zero route requests, gate 14

**Wave 24** *(blocked on Wave 23 completion)*
- [x] 126-24-PLAN.md — The island's sandbox controller wired to both bindings: holds, every end path, nothing persisted, the off module

**Wave 25** *(blocked on Wave 24 completion)*
- [x] 126-25-PLAN.md — The Sandbox tab and the strip's sandbox item: start, sections, the production sentence, announcements and focus

**Wave 26** *(blocked on Wave 25 completion)*
- [x] 126-26-PLAN.md — The sandbox banner: its own shadow root on the top layer, host-rule resistance, the block size the dock yields to

**Wave 27** *(blocked on Wave 26 completion)*
- [x] 126-27-PLAN.md — Lens holds and the Log's sandbox lane, the inspector's origin line, and copied JSON carrying the lane tag

**Wave 28** *(blocked on Wave 27 completion)*
- [x] 126-28-PLAN.md — View-as headless: candidate subjects, rebuild on switch, the seed rule in both bindings, no server route

**Wave 29** *(blocked on Wave 28 completion)*
- [x] 126-29-PLAN.md — View-as in the Sandbox tab: the grouped subject select, directory subjects under the grant, focus and widths

**Wave 30** *(blocked on Wave 29 completion)*
- [x] 126-30-PLAN.md — Mutation scopes and the per-file check at 80, wired into `pnpm mutation`

**Wave 31** *(blocked on Wave 30 completion)*
- [x] 126-31-PLAN.md — Plain page e2e on 3231: the matrix, who-can by grant, faults, width pins 1 to 3, production absence

**Wave 32** *(blocked on Wave 31 completion)*
- [x] 126-32-PLAN.md — Effect UI newsroom e2e on 3221/3222: every exploring feature in development, banner pin 4, production absence

**Wave 33** *(blocked on Wave 32 completion)*
- [x] 126-33-PLAN.md — Next newsroom e2e from the throwaway 3299/3298 config: view-as, a hold, the seed rule, production absence

**Wave 34** *(blocked on Wave 33 completion)*
- [x] 126-34-PLAN.md — Records: behaviours and invariants as built, traceability, ADR, overview, devtools-spec screens and claims, AGENTS.md

**Wave 35** *(blocked on Wave 34 completion)*
- [x] 126-35-PLAN.md — READMEs, website pages, six changesets and the upgrade guide; phases 120 to 125 re-verified

**Wave 36** *(blocked on Wave 35 completion)*
- [x] 126-36-PLAN.md — The final full gate: the surface compare equal to the 69 stated lines, every check step, the examples, mutation
**UI hint**: yes

### Phase 127: Beyond the browser

**Goal**: The same models serve a terminal, an agent and Effect's own tools, and none of them can see more than the browser could.
**Depends on**: Phase 120 (the wire and redaction), Phase 122 (the island bundle `qadi devtools` serves), Phases 124 to 126 (the models the commands and tools mirror)
**Requirements**: DVCLI-01, DVCLI-02, DVCLI-03, DVCLI-04, DVMCP-01, DVMCP-02, DVMCP-03, DVJOIN-01, DVJOIN-02
**Success Criteria** (what must be TRUE):
  1. `qadi tail <url>` streams decisions with custom headers, taking a token through `Config.redacted` and never from argv, and `qadi explain <url> <decision>` prints the decision's explanation and why-not.
  2. `qadi devtools <url…>` serves the pre-bundled island locally and proxies one or more streams with headers, bound to loopback with a per-run secret and Host/Origin checks.
  3. `qadi mcp <url>` runs an MCP server over stdio with `list_decisions`, `explain`, `check`, `who_can`, `simulate`, `run_assertions` and `diff_policy`: each output validates against a `Schema`, stdout carries only JSON-RPC, redaction is enforced at its boundary, record content arrives in fenced, control-stripped, length-capped untrusted fields, permissions are checked server-side with `who_can` and why-not behind their own, and draft-editing tools exist only when the server starts with `--dev-writes` against a development server, never through a tool argument.
  4. `@qadi/cli` ships as a package: `src` stays runtime-neutral (its bin imports only `@effect/platform-node` subpaths, under a budget row), it declares Node `>=22.19.0`, gate 14 checks the bin (shebang, executable, `--help` offline) and the island asset in the tarball, ADR-QD-049 is amended, and gate 12's absence claims for the CLI retire.
  5. A decision's trace-id chip copies and identifies the decision's trace for Effect DevTools (development only), proven to be the same trace, and in an Effect UI host a decision shows the command that caused it, joined through a `MessageLog` fanout by trace id.
**Notes**:
  - The joins (criterion 5) are separable from the rest and the first thing to defer if schedule pressure appears.
  - Write a threat model before planning: MCP is a prompt-injection and disclosure channel (`readOnlyHint` is advisory; read-only is a construction-time property), and the proxy is a credentialed open proxy without the loopback bind and per-run secret.
  - Research flags: `effect/ai/McpServer` and `effect/cli` are `@stability unstable` at 4.2.0 (write against the installed declarations; `protocols` is required on `McpServer.layerStdio`); the `redis` peer of `@effect/platform-node` and the Node floor (CLI e2e skips below it); bundling `effect/ui` for the island asset (LOW; pick esbuild or Vite 8 and ship it in `files`).
  - Take the AGENTS section 16 new-package checklist: `tsconfig.build.json` and `tsconfig.json`, vitest config and coverage threshold, a Stryker config, `exports`, `spec/overview.md`, README. `effect` is a regular `~4.2.0` dependency of the CLI (an app), a conscious exception recorded in an ADR.
**Plans**: 38/38 plans complete

**Wave 1**
- [x] 127-01-PLAN.md — Base sha and surface snapshot, the CCR ledger, ADR-QD-249 and ADR-QD-250, ADR-QD-049 rev 1.1

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 127-02-PLAN.md — Behaviour document 41 (BEH-QD-1043 to 1072), INV-QD-506 to 516, and the expected surface lists (17 lines, 13 if the joins are deferred)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 127-03-PLAN.md — The `whyNot` capability, `whyNotRoute` and the preset's `whyNot` option, gated in production

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 127-04-PLAN.md — The diagnostics reading names its `deployment` (`Development | Production | Undeclared`)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 127-05-PLAN.md — `logLine` and `LogLine` in `@qadi/devtools`; the island's log row reads them

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 127-06-PLAN.md — `cliText` and the new dock and why-not words, every sentence the CLI and the served dock share

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 127-07-PLAN.md — `CatalogueWire`, `decodeCatalogue` and `CATALOGUE_TEXT_BOUND`: a catalogue file decoded through `untrustedDecoder`

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 127-08-PLAN.md — The `packages/cli` skeleton: the bin, `qadiCommand`, the vitest project, the Node-floor helper, DVCLI-04 amended

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 127-09-PLAN.md — The `cli-imports` rule, the empty `CLI_BIN_BUDGET`, the policy-walk prefix, AGENTS section 13c

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 127-10-PLAN.md — The bin-only package in gates 13 and 14 (check 3l), the Commands table, the fixed release group

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 127-11-PLAN.md — Exit codes and teardown, credentials through `Config.Redacted`, the shared flags, `stryker.cli.mjs`

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 127-12-PLAN.md — The upstream client and probe, the fixture upstream and the secret search

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 127-13-PLAN.md — `terminalSafe`, the escapes and caps, `Untrusted` and its fence, the hostile corpus

**Wave 14** *(blocked on Wave 13 completion)*
- [x] 127-14-PLAN.md — `qadi tail`: backlog, live lines, states and colour

**Wave 15** *(blocked on Wave 14 completion)*
- [x] 127-15-PLAN.md — `qadi explain`: the explanation, why-not and remedies under their grants

**Wave 16** *(blocked on Wave 15 completion)*
- [x] 127-16-PLAN.md — The upstreams strip item in the island

**Wave 17** *(blocked on Wave 16 completion)*
- [x] 127-17-PLAN.md — The island asset: the Vite build, the session read, the config decoder, the sentinel and gate 14's asset check

**Wave 18** *(blocked on Wave 17 completion)*
- [x] 127-18-PLAN.md — `qadi devtools`, part one: the loopback listener, the per-run secret, the guards, the page and the config route

**Wave 19** *(blocked on Wave 18 completion)*
- [x] 127-19-PLAN.md — `qadi devtools`, part two: the proxy's route table, headers, redirects and streaming

**Wave 20** *(blocked on Wave 19 completion)*
- [x] 127-20-PLAN.md — `qadi devtools`, part three: several upstreams by environment, and the catalogue file

**Wave 21** *(blocked on Wave 20 completion)*
- [x] 127-21-PLAN.md — The MCP core: stdio server, stderr logger, the read toolkit, the grant table, the redaction boundary, `list_decisions`

**Wave 22** *(blocked on Wave 21 completion)*
- [x] 127-22-PLAN.md — `--redact`, the input decoding, the sentinel property and the annotations pin

**Wave 23** *(blocked on Wave 22 completion)*
- [x] 127-23-PLAN.md — The MCP `explain` tool

**Wave 24** *(blocked on Wave 23 completion)*
- [x] 127-24-PLAN.md — The MCP `check` and `simulate` tools over fixtures through the published `simulate`

**Wave 25** *(blocked on Wave 24 completion)*
- [x] 127-25-PLAN.md — The MCP `who_can` and `run_assertions` tools

**Wave 26** *(blocked on Wave 25 completion)*
- [x] 127-26-PLAN.md — The MCP `diff_policy` tool, the exact read-only tool list, the counting-upstream seal, the agreement member `mcp`

**Wave 27** *(blocked on Wave 26 completion)*
- [x] 127-27-PLAN.md — `--dev-writes`: the mode decided at construction, the draft toolkit over an in-memory overlay

**Wave 28** *(blocked on Wave 27 completion)*
- [x] 127-28-PLAN.md — Call bounds: deadline, rate, concurrency and a text-free call log; every CLI bound pinned

**Wave 29** *(blocked on Wave 28 completion)*
- [x] 127-29-PLAN.md — Spawned-bin proofs: the MCP stdout discipline, `tail` under SIGINT, the proxy's guards over a real socket

**Wave 30** *(blocked on Wave 29 completion)*
- [x] 127-30-PLAN.md — The newsroom's browser proof of `qadi devtools` against its production server

**Wave 31** *(blocked on Wave 30 completion)*
- [x] 127-31-PLAN.md — Joins, part one: the failing-first proof that a Command's trace reaches its decision (or the joins defer here), then `CommandIndex`, `causedBy`, `dockText.joins`, `DockModelInputs.commands` (deferrable with 32 to 34)

**Wave 32** *(blocked on Wave 31 completion)*
- [x] 127-32-PLAN.md — Joins, part two: the recorder's index, `#joins`, the cause column and line, out of production four ways

**Wave 33** *(blocked on Wave 32 completion)*
- [x] 127-33-PLAN.md — Joins, part three: the trace chip, effect's DevTools layer in the newsroom, the same-trace proof, DVJOIN-01 amended

**Wave 34** *(blocked on Wave 33 completion)*
- [x] 127-34-PLAN.md — Joins, part four: the browser proof in development and the absence in two production builds

**Wave 35** *(blocked on Wave 34 completion)*
- [x] 127-35-PLAN.md — Records: behaviours and invariants as built, traceability, the ADRs, gate 12's retired claims, AGENTS.md

**Wave 36** *(blocked on Wave 35 completion)*
- [x] 127-36-PLAN.md — READMEs, four changesets and the upgrade guide, and a re-verify of phases 120 to 126

**Wave 37** *(blocked on Wave 36 completion)*
- [x] 127-37-PLAN.md — The mutation runs, each new pure module at 80 on its own, and the measured tree recorded

**Wave 38** *(blocked on Wave 37 completion)*
- [x] 127-38-PLAN.md — The final gate: the surface compare, every `check` step, the three examples, mutation on the shipped tree

### Phase 128: Verification

**Goal**: Every claim above is exercised in a real browser by keyboard, accessible, fast on a large feed, reviewed and documented.
**Depends on**: Phases 120 to 127
**Requirements**: DVVER-01, DVVER-02, DVVER-03, DVVER-04, DVVER-05
**Success Criteria** (what must be TRUE):
  1. Playwright journeys cover every tab by keyboard on a 5,000-record backlog, in both a development and a production build, and run in `pnpm check` with the DoD table updated in the same change.
  2. axe reports no violation inside the dock's open shadow root.
  3. A large-feed benchmark runs under `pnpm bench`.
  4. A `/gsd-ui-review` pass runs on the dock and each finding is fixed or recorded.
  5. The website documents the presets, the island, the CLI and the MCP server, and `spec/devtools-spec/`, `spec/behaviors/28-devtools-screens.md` and the ADRs match what shipped.
**Notes**:
  - Standard patterns once the host route is fixed. Both a development and a production project are required (the production build runs with `effect/ui` development checks off; the development project exercises them), with namespaced fixtures per test, `retries: 0` in the gate, named wait states, and never `networkidle` on a stream.
  - Joining `pnpm check` is an edit to `check` and `spec/process/definitions-of-done.md` together (gate 11); prefer folding it into the existing `pnpm example` step so `check:pr` is not lengthened. Expect four or more earlier phases to read stale as later phases edit their files, and budget the re-verifies.
**Plans**: 40/40 plans complete

**Wave 1**
- [x] 128-01-PLAN.md — Records: base sha, surface snapshot and timing baseline, ADR-QD-251 with the pre-registered `feed.criteria.json`, the UI ledger

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 128-02-PLAN.md — Records: BEH-QD-1076 to 1079, INV-QD-517 to 519, ADR-QD-034's bench note

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 128-03-PLAN.md — The wait migration: named states and one `quietFor` per example, the 32 sites moved (Next from the 3299/3298 copy)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 128-04-PLAN.md — The `e2e-waits` house rule, `E2E_QUIET_BUDGET` and its AGENTS.md table, every form planted

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 128-05-PLAN.md — The plain page's development build on 3232, two Playwright projects, the sentinel's `--development` mode, DoD row 17

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 128-06-PLAN.md — The 5,000-record backlog over the real stream, deterministic and namespaced per test

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 128-07-PLAN.md — The journeys' step judge (seen failing) and the shell journeys: open, tabs, toolbar, host modal

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 128-08-PLAN.md — Journeys: Log on 5,042 rows, the Inspector's five sub-views, Changes

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 128-09-PLAN.md — Journeys: Policies (diff, replay, coverage), Roles, Services

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 128-10-PLAN.md — Journeys: Simulator and Pins

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 128-11-PLAN.md — Journeys: Access, the development and production Sandbox, Guards, and a linked gate on the page

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 128-12-PLAN.md — Journey: the lens and its popover on a linked gate, the production geometry, the journey map

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 128-13-PLAN.md — Axe in every root, part one: the shared helper with the banner root, a scan at every journey state

**Wave 14** *(blocked on Wave 13 completion)*
- [x] 128-14-PLAN.md — Axe in every root, part two: the explanation cards, the long log, a run in progress, the lens overlay

**Wave 15** *(blocked on Wave 14 completion)*
- [x] 128-15-PLAN.md — Forced colours: Table A rules, the closed classification in both directions, `aria-current` on the rail

**Wave 16** *(blocked on Wave 15 completion)*
- [x] 128-16-PLAN.md — Forced colours in Chromium (J-FC), the arbiter's corrections

**Wave 17** *(blocked on Wave 16 completion)*
- [x] 128-17-PLAN.md — One description carrier, part one: the Log's id, cause and erased cells, J-AT (owner approval 1)

**Wave 18** *(blocked on Wave 17 completion)*
- [x] 128-18-PLAN.md — One description carrier, part two: the copy button, the Diff segment, the Lens button (owner approval 1)

**Wave 19** *(blocked on Wave 18 completion)*
- [x] 128-19-PLAN.md — Reflow at 320 px and in the 280 px side dock, the tablists' overflow cue, the Log at 720 to 900 px

**Wave 20** *(blocked on Wave 19 completion)*
- [x] 128-20-PLAN.md — Focus on open after the renderer's first commit, `FOCUS_FRAMES` removed (owner approval 2)

**Wave 21** *(blocked on Wave 20 completion)*
- [x] 128-21-PLAN.md — The Effect UI newsroom: the cross-host pass in both projects, the pause and the joins by keyboard

**Wave 22** *(blocked on Wave 21 completion)*
- [x] 128-22-PLAN.md — The CLI-served page by keyboard and axe, two upstreams, the production absences

**Wave 23** *(blocked on Wave 22 completion)*
- [x] 128-23-PLAN.md — The criteria reader's `--measures` form, its self-test cases, DoD row 34

**Wave 24** *(blocked on Wave 23 completion)*
- [x] 128-24-PLAN.md — The large-feed harness under `pnpm bench` on 3233, every pre-registered scope measured

**Wave 25** *(blocked on Wave 24 completion)*
- [x] 128-25-PLAN.md — The first measured run, each miss fixed with a test and a re-run or written as a known gap, ADR-QD-251 Measured and ADR-QD-242's revision

**Wave 26** *(blocked on Wave 25 completion)*
- [x] 128-26-PLAN.md — The UI review with screenshots, the ledger checked

**Wave 27** *(blocked on Wave 26 completion)*
- [x] 128-27-PLAN.md — The review's fix wave: every BLOCKER and WARNING fixed with a test, every minor fixed or recorded

**Wave 28** *(blocked on Wave 27 completion)*
- [x] 128-28-PLAN.md — Website: the presets and the island pages

**Wave 29** *(blocked on Wave 28 completion)*
- [x] 128-29-PLAN.md — Website: the new CLI and MCP page, its sidebar line, the v1.16 upgrade sections

**Wave 30** *(blocked on Wave 29 completion)*
- [x] 128-30-PLAN.md — Spec reconciliation: `spec/devtools-spec/`, BEH 36 and BEH 37, the claims ledger

**Wave 31** *(blocked on Wave 30 completion)*
- [x] 128-31-PLAN.md — Spec reconciliation: BEH 28, first half

**Wave 32** *(blocked on Wave 31 completion)*
- [x] 128-32-PLAN.md — Spec reconciliation: BEH 28, second half

**Wave 33** *(blocked on Wave 32 completion)*
- [x] 128-33-PLAN.md — Spec reconciliation: BEH 38 and BEH 39

**Wave 34** *(blocked on Wave 33 completion)*
- [x] 128-34-PLAN.md — Spec reconciliation: BEH 40 and BEH 41

**Wave 35** *(blocked on Wave 34 completion)*
- [x] 128-35-PLAN.md — Spec reconciliation: ADR-QD-239 to ADR-QD-246

**Wave 36** *(blocked on Wave 35 completion)*
- [x] 128-36-PLAN.md — Spec reconciliation: ADR-QD-247 to ADR-QD-251

**Wave 37** *(blocked on Wave 36 completion)*
- [x] 128-37-PLAN.md — Gate records: DoD rows 16 and 17, AGENTS.md section 13b, traceability, READMEs, changesets

**Wave 38** *(blocked on Wave 37 completion)*
- [x] 128-38-PLAN.md — Re-verification, part one: each earlier phase's status and moved files recorded, the stale ones handed to the orchestrator's verifiers

**Wave 39** *(blocked on Wave 38 completion and the orchestrator's re-verifications)*
- [x] 128-39-PLAN.md — Re-verification, part two: all eight earlier phases `passed`, and only their reports changed

**Wave 40** *(blocked on Wave 39 completion)*
- [x] 128-40-PLAN.md — The final gate: surface compare equal by exit status, every `check` step, the three examples, mutation on the shipped tree

## Progress

**Execution Order:** Phases execute in numeric order: 120 → 121 → 122 → 123 → 124 → 125 → 126 → 127 → 128

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 120. Data plane | 18/18 | Complete    | 2026-12-05 |
| 121. Model | 20/20 | Complete    | 2026-12-05 |
| 122. Dock island | 35/35 | Complete    | 2026-12-06 |
| 123. Presets and production | 21/21 | Complete    | 2026-12-07 |
| 124. Explaining | 28/28 | Complete    | 2026-12-08 |
| 125. Policy work | 34/34 | Complete    | 2026-12-09 |
| 126. Exploring | 38/38 | Complete    | 2026-12-11 |
| 127. Beyond the browser | 38/38 | Complete    | 2026-12-14 |
| 128. Verification | 40/40 | Complete    | 2026-12-16 |
