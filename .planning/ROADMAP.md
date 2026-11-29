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
- 🚧 **v1.13 Audit Fixes** — Phases 100-107, plus inserted 101.1 (in progress; worktree `audit-fixes` off `origin/main` at `d2cc3e06`; runs in parallel with v1.12, Phases 92-99 on `arch-wave-17`)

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

## 🚧 v1.13 Audit Fixes (Phases 100-107, plus 101.1)

### Overview

Milestone v1.13 fixes the eight findings of the 2026-11-27 whole-repo audit, one phase each (F1 to F8). Every finding is a live defect or a fail-open, so every phase opens with a regression test written on its phase base and seen RED (the failing text recorded), then makes it green; a case that must not change is pinned by a test that is green on the base and after. Phases are numbered from **100**: Phases 92-99 belong to v1.12 (Arch Wave 17) on `arch-wave-17` and are never used here. The order is `research/SUMMARY.md`'s: 100 a rule `effect` or leaf `scope` outside its union fails closed (F4, core); 101 a deny rule that cannot get an answer refuses (F1, core, **Breaking**); 102 the decision cache is keyed on a snapshot (F2, core); 103 a hydration seed is never served to another subject (F3, react); 104 children see `Rechecking` while a subject change is pending (F7, react); 105 the audit circuit breaker never abandons a live probe (F5, audit); 106 audit staging has its own breaker (F6, audit, **Breaking**); 107 `decodeDecisionStream` buffers with a bound (F8, core and devtools). F4 goes before F1 because F1's `step` reads F4's normaliser (one rewrite of the same lines, not two); F5 goes before F6 because F6 reuses F5's fixed transition function; F3 goes before F7 because both change the provider's subject handling and F7's mapping must not re-serve a seed during the pending window. F5 and F6 are kept apart on purpose (F6 is Breaking, F5 is a pure patch).

Sources: `.planning/milestones/v1.13-CONTEXT.md` (findings, decisions, rejected options) and `.planning/research/` (STACK, FEATURES, ARCHITECTURE, PITFALLS, SUMMARY). Where they disagree, `SUMMARY.md`'s "Corrections to v1.13-CONTEXT.md" wins: F6 is Breaking (CONTEXT said F1 only); F2 also replaces `SharedComputation`'s in-flight `HashMap`; F8's sliding buffer can eat the backlog prelude, so only the live half is bounded; F3's enforcement point is `read`, not `hydrate`; F7 compares with `subjectEquivalence`, never `===`. `REQUIREMENTS.md` is the contract: 35 phase-specific requirements plus 8 cross-cutting.

**Where it runs.** Worktree `audit-fixes` (branch `audit-fixes`) off `origin/main` at `d2cc3e06`, in parallel with v1.12 (Phases 92-99 on `arch-wave-17`, a different worktree that is never touched from here). No dependency or version changes: every API the milestone needs is installed (effect 4.1.2, react-dom 19.3.1, fast-check 4.10.2). Nothing is released, published, pushed or merged, and no version-packages PR is merged.

**Owner decisions (2026-11-27)**, recorded in `REQUIREMENTS.md`:

| Decision | Phase | What it fixes |
|----------|-------|---------------|
| D1 | all | All eight findings are in scope, one phase each, numbered from 100 (92-99 are v1.12's) |
| D2 | 101 | In a Deny row, `ValueAbsent` (a missing attribute) and `NoneOnFile` mean **the rule does not apply**. Only a real "can't answer" refuses: relationship `Unknown`, acted `Unknown`, `ReferenceAbsent`, `Incomparable`. This closes the one open owner decision in `SUMMARY.md`, so F1 is unblocked and `denyWhen(hasAttribute("status", eq("suspended")))` keeps its documented meaning |
| D3 | 101, 102, 103, 107 | Four should-have parts are in scope: F1's column leaves in `toPredicate` and the SQL and Prisma renderers; F3's provider-side refusal (enforced in `read`); F2's bench and `ab.sh` A/B; F8's `@qadi/devtools` `Source.ts` queue and `early` array |
| D4 | all | Prefer an Effect-native module over new code (AX-03); the cleanest, most complete design wins; Breaking changes are fine (the project is not in production), so compatibility is never the tiebreaker |
| D5 | all | Every other choice is decided at its phase's discuss step and recorded there as decided, with the rejected options |

**Breaking phases:** 101.1 (`@qadi/core`, folded into the same unreleased 0.13 minor as 101: `not(...)` over an undetermined Deny row, and a Deny row over a composite matcher with an absent or incomparable inner value, now refuse), 101 (`@qadi/core` minor: a Deny row that could not be established used to be skipped and now refuses; the undetermined mark may widen `Trace`'s wire form; upgrade-guide entry) and 106 (`@qadi/audit` minor: `StageShed` and `CommitShed` join closed outcome unions that `onOutcome` consumers match exhaustively, plus a new `UnwrittenRow` word and a second breaker metric; upgrade-guide entry). Phases 100, 102, 103, 104, 105 and 107 are patches.

**Execution order: phases run strictly one at a time, in numeric order (100 → 101 → 101.1 → 102 … 107)** unless the owner reorders for the v1.12 rebase (see Sequencing below). Every records plan edits the same spec registers (CCR tail, invariants, traceability, `index.yaml`, `overview.md`, behaviour docs, `.changeset/`) and `use_worktrees` is false, so each phase depends on the previous one operationally. Hard edges that any reorder keeps: 100 before 101, 105 before 106, and 103 before 104 (soft).

**Sequencing against v1.12.** Five of the eight phases edit files v1.12 is rewriting. The shared spec registers conflict textually whatever the order.

| Phase | Files at risk | v1.12 phases | Conflict |
|-------|---------------|--------------|----------|
| 100 | `Walk.ts` `step`, `Policy.ts`, `Predicate.ts`, `Explanation.ts`, `ScopedLeaf.ts`, devtools `Remedies.ts`; `PortAccess.ts` is not edited | 97, 98 (leaf arms, `PortAccess.ts`) | low |
| 101 | `Walk.ts` leaf arms (`deny` becomes `denyFor`), `LeafNeeds.ts`, `Predicate.ts`, `Explanation.ts`, `Simplify.ts`, `Trace` | 97, 98 | high but mechanical: land the leaf-arm edits as one commit so the rebase resolves in one place |
| 101.1 | `Walk.ts` (`Not`), `Matcher.ts` (composite arms), `Predicate.ts`, `Explanation.ts`, `Simplify.ts` | 97, 98 | medium: run it with 101, before the v1.12 rebase |
| 102 | `DecisionCache.ts`, `SharedComputation.ts`, `Question.ts` | none | none |
| 103 | `SeededQuestion.ts` (`read`, `AnnounceState`) | 93, 99 | HIGH: keep the diff inside `read` and `AnnounceState`, no signature change |
| 104 | `QadiProvider.tsx`, `useGate.ts`, `DecisionOutcome.ts` | 96 (`useGate.ts`) | HIGH |
| 105 | `CircuitBreaker.ts` | none | none |
| 106 | `AuditDecisionSinkLive.ts`, `AuditWriteOutcome.ts`, `UnwrittenRow.ts`, `AuditWriteReport.ts` | 94 (folds `unwrittenRow` into `AuditWriteOutcome.ts`) | HIGH |
| 107 | `DecisionStream.ts`, devtools `Source.ts` | none | none |

So the low-conflict order is **100, 101, 102, 105, 107 first**, then rebase onto v1.12 before **103, 104, 106**; if v1.12 will not merge soon, run those three last and expect conflicts in `SeededQuestion.ts`, `useGate.ts` and `AuditWriteOutcome.ts`. The owner chooses; the numeric order is the default.

**Numbering.** The first ids of this milestone are already reserved: **ADR-QD-213, CCR-QD-492, INV-QD-445, BEH-QD-836** (v1.12 holds up to 212, 491, 444, 835). Phase 100 starts from them (a phase that needs no ADR names its ADR "Unused" in its CCR row, AX-02). Every later phase reserves its own ids with `node scripts/next-id.mjs` at the phase's start; it reads every worktree, so v1.12's ids are never reused, and a gap is tolerated while a duplicate is not. The roadmap step itself runs no `next-id`.

**Research flags** (a spike or a measurement decides the design before it is committed; every phase also opens with its RED test):

| Phase | Flag |
|-------|------|
| 101 | **Spike first** for `toPredicate`'s column leaves: carry "undetermined" into the compiled filter (a `Judged { holds, cannot }` pair, no new `Predicate` member) or refuse such Deny rows with a new `PolicyNotTranslatable` reason, rendered through `predicate-sql` and `predicate-prisma` and checked by a differential property. **Decision record before any code** (the per-outcome table, the propagation rule through `AllOf`/`AnyOf`/`Labeled`/`Obliged`/nested `Rules`, where the undetermined mark lives and its wire-version consequence) |
| 102 | **Bench first**: `DecisionCache.bench.ts` hit rows and `scripts/bench/ab.sh` plus `analyze.mjs` on the phase base decide whether the policy part of the key is memoised in a `const WeakMap` (no workload above +5%, geometric mean at most +2%) |
| 105 | Pick design A (no age-out while a probe is claimed, release on every exit) or B (a claimed probe ages out only at its own bound, derived inside the sink) at discuss. Research recommends B, because an uninterruptible store call outlives `timeoutOption` and a probe that never settles must still be released |
| 106 | Commit-leg and metric design at discuss: the commit as its own attempt on the staging breaker, the metric shape (`qadi_audit_staging_circuit_breaker_transitions_total`, declared once, a row in `25-inspection.md`), and whether any public staging option is added |
| 107 | A RED test with a prelude larger than the planned capacity decides sliding-only against the pull-based fallback (`Stream.toPull` or `Stream.peel` for the prelude); whether a drop is counted or silent is decided at discuss (`Queue` has no drop hook in 4.1.2) |
| 100, 103, 104 | Standard patterns, no phase research (100 follows `effectiveCombining`; 103 and 104 follow once the subject-change harness exists, after the render-sequence and lifecycle suites are run first) |

**Every phase** carries the eight cross-cutting requirements (AX-01, AX-02, AX-03, AX-04, AX-05, AX-06, AX-07, AX-08): `pnpm check:pr < /dev/null` green at the end of each phase; its ids reserved and its ADR (or "Unused" in its CCR row), CCR, BEH, INV and traceability records written; the installed effect 4.1.2 checked for a native module before new code is written, named with `file:line` or dismissed in one line; no new `as`, `!`, `any`, `switch`, `Effect.fnUntraced`, `async`/`await` in src, ambient `console`/`process.env`/clock, `Record<string, unknown>`, `// Stryker disable` or module-scope `let`, and a budget changes only together with its AGENTS.md table in one commit; coverage held (core at least 95 percent, the others at least 90) and the Stryker score of every touched file re-taken at the phase base and at close with the same invocation (a drop closed with a test, never re-baselined); a regression test written on the phase base (RED for the change, green for preserved behaviour, under `TestClock` where time matters, the failing text recorded); `spec/overview.md` naming every added export and dropping every removed one (gate 13), gate 14 probing every changed public signature, and a changeset per edited public package (a patch, a minor for 101 and 106); no D-numbers, plan-local ids or phase numbers in shipped source, test titles or BDD scenarios, and nothing released, published, pushed or merged, nothing under `.planning/milestones` staged with `git add -A`, and the `arch-wave-17` worktree never touched. House rules are `AGENTS.md`; a record's plan is the phase's last plan.

**Out of scope** (recorded, not planned): refusing a Deny row on a missing attribute or `NoneOnFile` (owner decision D2); a per-rule strictness option on `denyWhen`; `Cache`, `RcMap`, `HashMap` or `Data.Class` as the F2 store (they key by Effect's identity-cached, unseeded `Hash`, which keeps the defect); deep-freezing or `structuredClone` in `questionOf`; only refusing `resetTimeoutMs < 2 × storeCallTimeout`; skipping staging while the trail breaker is open (it is the recovery path); upgrading any dependency; formatting with `oxfmt` (AGENTS.md §17); merge, release or publish. Carried forward as future work: exact Kleene three-valued composition if F1's record chooses first-denial provenance; the O(N³) obligation merge; `subject(...)` references ignoring `AttributeResolver`; audits of `@qadi/devtools`, `@qadi/testing`, `examples/`, `apps/` and `scripts/`, which the audit did not read.

### Phases

- [x] **Phase 100: A rule effect or leaf scope outside its union fails closed** - One normaliser per fact, in the pattern of `effectiveCombining`, makes an effect other than `"Permit"` a Deny and a scope other than `"Any"` Resource, and `evaluate`, `toPredicate` and `explain` read it alike (F4, core) (completed 2026-11-27)
- [x] **Phase 101: A deny rule that cannot get an answer refuses** - A Deny row whose condition is undetermined refuses in `evaluate`, and `toPredicate`, `explain` and the SQL and Prisma renderers agree; opens on a decision record and a spike (F1, core; Breaking) (completed 2026-11-27)
- [x] **Phase 101.1: `not(...)` and a composite matcher keep a Deny row's "can't answer"** - `not` over an undetermined Deny row refuses instead of inverting it, and `fieldMatch`/`someMatch`/`everyMatch`/`size` carry an inner absent reference or incomparable value out as undetermined; the Phase 101 review's WR-01 and WR-02 (core; Breaking; INSERTED 2026-11-27) (completed 2026-11-28)
- [x] **Phase 102: The decision cache is keyed on a snapshot** - `DecisionCache` and `SharedComputation` key on a `canonicalKey` string in a native `Map`, so an object changed in place cannot serve a stale Allow and colliding keys cannot slow a lookup; opens on a bench (F2, core) (completed 2026-11-28)
- [x] **Phase 103: A hydration seed is never served to another subject** - `read` spends the seed on a subject change to a different id and on defined to `undefined`, and a seed for X never reaches Y (F3, react) (completed 2026-11-28)
- [x] **Phase 104: Children see `Rechecking` while a subject change is pending** - While the provider's subject prop and the registry's subject differ, every surface reports `Rechecking`, with no render-phase write (F7, react) (completed 2026-11-28)
- [x] **Phase 105: The audit circuit breaker never abandons a live probe** - The transition function does not age out a claimed probe before the probe's own bound, whatever the config, and a probe that never settles is still released (F5, audit) (completed 2026-11-28)
- [x] **Phase 106: Audit staging has its own breaker** - Stage and commit run under their own breaker instance, outside the trail permit, with shed outcomes and a never-silent guarantee (F6, audit; Breaking) (completed 2026-11-29)
- [x] **Phase 107: `decodeDecisionStream` buffers with a bound** - The backlog prelude is drained whole and the live half goes through a sliding bounded queue, in core and in devtools' `Source.ts` (F8, core and devtools) (completed 2026-11-29)
- [x] **Phase 108: A port request key refuses a host value it cannot walk within a budget** - Every port request key walks under a budget, and a proxied array claiming length 2^32−1 is refused typed instead of aborting the process (Phase 102 finding, core) (completed 2026-11-29)

### Phase Details

### Phase 100: A rule effect or leaf scope outside its union fails closed

**Goal**: A rule whose `effect` is outside its union is a Deny, and a leaf whose `scope` is outside its union is read as "this resource", and `evaluate`, `toPredicate` and `explain` read the same normalised fact instead of each comparing the raw value.
**Live defect**: yes. `Walk.ts:831` treats anything that is not `"Deny"` as Permit and `ScopedLeaf.ts:37` treats anything that is not `"Resource"` as Any, so an unknown effect allows; `toPredicate` (`Predicate.ts:525-545`) and `explain` (`Explanation.ts:690`, `:395`, `:402`, `:418`) disagree with `evaluate`. Unknown `combining` and `fieldStrategy` values already fail closed (`ShortCircuit.ts:93`, `FieldLattice.ts:353`).
**Breaking**: no (`@qadi/core` patch with one new export, `effectiveEffect`; `@qadi/devtools` patch for `Remedies.ts` and the aligned-tree readers).
**Depends on**: Nothing (first phase of v1.13).
**Order note**: It lands the normaliser that Phase 101's `step` reads.
**Requirements**: EFFX-01, EFFX-02, EFFX-03, EFFX-04. Cross-cutting: AX-01, AX-02, AX-03, AX-04, AX-05, AX-06, AX-07, AX-08
**Packages**: `@qadi/core` (`Policy.ts`, `Walk.ts`, `Predicate.ts`, `Explanation.ts`, `ScopedLeaf.ts`, `index.ts`, their tests), `@qadi/devtools` (`Remedies.ts`, aligned-tree readers), `spec/behaviors`, a changeset per edited package. `PortAccess.ts` is not edited (v1.12 Phases 97 and 98 own it).
**Records**: the first reserved ids (ADR-QD-213 new or named Unused, CCR-QD-492, INV-QD-445, BEH-QD-836 onward).

**Success Criteria** (what must be TRUE):
  1. A regression written on the phase base is RED: `rules([{ condition, effect: <out of union> }])` allows today for each of `"deny"`, `"Xor"`, `"toString"`, `"__proto__"`, a number and `undefined`, each value built without `as` (for example through `JSON.parse`), and a `HasActed` or `HasSignature` leaf with an out-of-union `scope` is read subject-wide by `evaluate` but as "this resource" by `explain`; the failing text is recorded (EFFX-01).
  2. After the phase, `evaluate` denies every row whose effect is not `"Permit"` (an unknown-effect row is decisive under each combining algorithm) and reads every scope other than `"Any"` as Resource (EFFX-02, EFFX-03).
  3. `toPredicate` and `explain` agree with `evaluate` on every out-of-union value: one test per value in each of the three readers, and `explain` names an out-of-union effect verbatim and never throws on a non-string (EFFX-03, EFFX-04).
  4. The two normalisers are written once (`effectiveEffect` in `Policy.ts`, exported; `isResourceScoped` in `ScopedLeaf.ts`), and a scan of the named readers (`Walk.ts` `step` and its deciding branch, `Predicate.ts` `compileTree` and `formulaFor`, `Explanation.ts`, devtools `Remedies.ts`, `ScopedLeaf.ts`) finds no comparison of its own against `"Permit"`, `"Deny"`, `"Resource"` or `"Any"` outside the normalisers (EFFX-02, EFFX-03). `PortReading.ts` reads a span-derived closed literal and is unchanged.

**Planning notes**: Standard pattern (the closed-table idiom `ShortCircuit.ts` already uses); no phase research. Normalise per row, once, so an unknown-effect row under `DenyOverrides` is decisive. `Schema.is` was considered and rejected (hot path; the rule is `!== "Permit"`, not membership). No new `switch` (`SWITCH_BUDGET`). `isResourceScoped` becomes `!== "Any"` and `Explanation.ts` `:395`, `:402`, `:418` use the same predicate, where today `isResourceScoped` and `isAnyActedLeaf` differ. This phase sets the three-reader test pattern Phase 101 reuses. Re-read every file at the Phase 100 base, not the audit's line numbers.
**Plans**: 6/6 plans complete

Plans:
- [x] 100-01 (W1): Record the mutation base of the six touched files first, then write the regressions (one per out-of-union value per reader, the twin properties, the devtools readers) and record their failing text on the unchanged source.
- [x] 100-02 (W2): `isRuleEffect` and `effectiveEffect` beside `RuleEffect`; the walk, the plan rows, the rendering and the aligned tree read them; `effectiveEffect` exported, listed and documented.
- [x] 100-03 (W3): `isResourceScoped` true for every scope but `"Any"`, `isHistoryScope` beside it, the three scope sentences read them; `PortAccess.ts` unedited.
- [x] 100-04 (W3): Devtools remedies read `effectiveEffect`; gate 14 probes it in the packed consumer.
- [x] 100-05 (W4): ADR-QD-213, BEH-QD-111/092/141/319, INV-QD-445 and its neighbours, traceability, the CCR-QD-492 row (BEH-QD-836 unused), two patch changesets.
- [x] 100-06 (W5): Mutation close against the base, the structural scan, and `pnpm check:pr`.

### Phase 101: A deny rule that cannot get an answer refuses

**Goal**: A Deny row whose condition cannot be established refuses, instead of being read as "not applying" so that a later Permit row wins, in `evaluate`, `toPredicate` and `explain` alike, with a missing attribute and "nothing on file" still meaning "the rule does not apply".
**Live defect**: yes (the most severe finding). `Walk.ts:768-780`: `step` returns `false` whenever `!trace.allowed`, so `rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))], { combining: "DenyOverrides" })` under the default `RelationshipResolverNever` allows a member; `hasActed` and `hasSignature` behave the same with no history wired. It contradicts ADR-QD-023 line 199 ("A `Deny` rule denies because it applied, never because something under it was unavailable"), `spec/models/09-acl.md:174-181` and `spec/behaviors/15-rules.md:52-56`, and no test in `Rules.test.ts` puts an unknown answer inside a deny row.
**Breaking**: yes (`@qadi/core` minor, with an upgrade-guide entry; `@qadi/predicate-sql` and `@qadi/predicate-prisma` patches if their renderers change). A policy that was allowed because a Deny row's condition was undetermined is now refused, and the undetermined mark may add an optional field to `Trace`'s wire form.
**Depends on**: Phase 100 (hard: `effectOf` lands first, so `step` is rewritten once). Owner decision D2 is applied, so nothing is blocked.
**Requirements**: DENY-01, DENY-02, DENY-03, DENY-04, DENY-05, DENY-06, DENY-07. Cross-cutting: AX-01, AX-02, AX-03, AX-04, AX-05, AX-06, AX-07, AX-08
**Packages**: `@qadi/core` (`Walk.ts`, `LeafNeeds.ts`, `Trace` and its schema, `Explanation.ts`, `Simplify.ts`, `Predicate.ts`, and, if the mark travels, the trace oracle, diff, key and renderer), `@qadi/predicate-sql`, `@qadi/predicate-prisma`, `@qadi/devtools` (any reader of `Trace`), `spec/` (ADR-QD-023 amended, a note in ADR-QD-020, `15-rules.md`, `09-acl.md`, `16-predicates.md`, `31-predicate-compilation.md`, `18-explanation.md`, INV-QD-017, 018, 020, 024, 029, 031, 040, 058, traceability), docs and the newsroom example sweep, an upgrade guide, a changeset.
**Records**: new ids from `node scripts/next-id.mjs` at the phase's start; a new ADR (the per-outcome table) and the ADR-QD-023 amendment; INV-QD-024 restated over (allowed, undetermined).
**Evidence** (audit, re-read at the phase base): the leaf results already separate the answers (`Unknown`, `ValueAbsent`, `ReferenceAbsent`, `Incomparable`, `NoneOnFile`); `Exists`'s `ValueAbsent` is its answer (`Matcher.ts:681-682`). Passing tests that must stay unchanged: `15-rules.md:220`, the website `rule-tables` page (`locked`), `sealedRows` in `features/step-definitions/PredicateWhenSteps.ts:44`, `Predicate.test.ts:781-870`.

**Success Criteria** (what must be TRUE):
  1. A decision record is written before any code, and the spec chain moves in the same phase: the per-outcome table (undetermined for a Deny row: relationship `Unknown`, acted `Unknown`, `ReferenceAbsent`, `Incomparable`; not undetermined: `ValueAbsent`, `NoneOnFile`), the propagation rule through `AllOf`/`AnyOf`/`Labeled`/`Obliged`/nested `Rules`, `not(...)` unchanged, where the mark lives with its wire-version consequence; ADR-QD-023 amended so its "never because something under it was unavailable" claim is true, the note in ADR-QD-020, the behaviour docs, the invariants and traceability, a `@qadi/core` minor changeset with an upgrade-guide entry, and the docs and example swept (DENY-01, DENY-07).
  2. The two RED regressions written on the phase base pass after the change: under `DenyOverrides` the member policy above is refused with `RelationshipResolverNever` and the `hasActed(…, { scope: "Any" })` deny row is refused under `DecisionHistoryUnknown`, as is an undetermined `ReferenceAbsent` or `Incomparable` comparison; `FirstApplicable` stops at an undetermined Deny row; `PermitOverrides` keeps its outcome but its reason names the undetermined row, not "no rule applied"; an undetermined Permit row stays "not applying"; and the sequential and concurrent rules paths give identical traces over combining × {deny, permit} × {undetermined, applies} (DENY-02, DENY-03).
  3. Within a Deny row a missing attribute and "nothing on file" still mean "does not apply": tests pin both, and the `15-rules.md:220` example, the website rule-tables page, the `sealedRows` BDD steps and the `Predicate.test.ts` sealed-row cases pass unchanged (DENY-04).
  4. `explain` shows an undetermined Deny row as "could not be established", in its wording and its aligned trace, without the inspector parsing `reason`, and `Simplify.ts` never turns an undetermined Deny condition into an established false (DENY-05).
  5. `toPredicate`, `@qadi/predicate-sql` and `@qadi/predicate-prisma` agree with `evaluate`: a spike has decided between carrying "undetermined" into the compiled filter and refusing such Deny rows with `PolicyNotTranslatable`, undetermined is never encoded as a constant that `negate` could turn into an allow, and a differential property over generators that draw undetermined answers inside Deny rows holds (`effect/Arbitrary` if it covers the leaves, otherwise fast-check) (DENY-06).

**Planning notes**: **Research flag: opens with the decision record and the `toPredicate` spike** (`/gsd-plan-phase --research-phase 101`). Suggested split: plan 1 the decision record and the RED regressions, plan 2 the walk, plan 3 `explain` and `Simplify`, plan 4 `toPredicate` and the renderers (gated on the spike), plan 5 the spec and docs sweep. Make the leaf-arm `deny` to `denyFor` edits one mechanical commit so the v1.12 Phase 97 and 98 rebase resolves in one place. Research recommends the undetermined mark lives on `Trace` as an optional, omitted-when-absent field (a walk-private return allocates per node on the hottest path, and `makeDecision` copies the root, so a `WeakSet<Trace>` side table cannot work); then the `PAYLOAD_VERSION` and `WIRE_VERSION` statement, `TraceOracle.ts` ("do not improve"), `TraceDiff`, `TraceKey` and `renderTrace` move in the same phase. The propagation rule is conservative first-denial provenance (never evaluate past a child: exact Kleene would spend port calls INV-QD-005 forbids and break `toPredicate`'s "asks no port the evaluator would not" rule); decide it in the record. Constraints that are findings: a `FALSE` constant for undetermined flips to `TRUE` under `negate` and re-opens the fail-open in SQL; no new `Predicate` tag (breaks both renderers); `HasRelationship`, `HasSignature`, `HasCustom` and `Obliged` are already refused by `compileTree`, so `toPredicate` work concerns attribute, unscoped acted and column leaves; a SQL `NULL` arrives as `null`, which `Compare.ts` treats as present; generators must draw undetermined answers or the agreement properties never exercise the fix (INV-QD-018 was broken three times that way); the determined path must stay free, so A/B against the phase base with `ab.sh`, not one noisy `pnpm bench`; no new `switch` (`SWITCH_BUDGET`) or `fnUntraced` (`UNTRACED_BUDGET`). Re-read every file at the Phase 101 base.
**Plans**: 15/15 plans complete

Plans:
- [x] 101-01 (W1): Mutation base of the eleven touched files first, then the RED regressions per leaf kind in evaluate, toPredicate and explain, the established-answer pins, and `policyArbitrary` drawing the answers.
- [x] 101-02 (W1): ADR-QD-214 (the per-outcome table, the mark and its wire, propagation, combining, toPredicate, consequences), ADR-QD-023/020/096 amendments, the CCR-QD-493 row so far.
- [x] 101-03 (W2): `isUndetermined`, `Trace.undetermined` and its schema field, the five leaf arms through `denyFor` in one mechanical commit.
- [x] 101-04 (W3): The rules walk: an undetermined Deny row applies, the `Rules` marking rule, composite propagation, the matrix, the soundness property, every changed test listed.
- [x] 101-05 (W3): Sink wire version 3 written, versions 2 and 3 read; v3 fixtures; core wire tests and BDD scenarios.
- [x] 101-06 (W3): Hydration payload version 3; react tests, BDD steps and the newsroom example.
- [x] 101-07 (W3): `UndeterminedChanged`, the What-If wording row, `renderTrace`/`decisionDisagreement` read the mark, the oracle moved with a dated reason.
- [x] 101-08 (W4): Audit, http and devtools read version 3 with the mark; the `AccessDenied` body carries it, `AccessDeniedPublic` does not.
- [x] 101-09 (W4): `InspectNode.undetermined` and the tree marker, the explanation's deny-row sentence, the Simplify (allowed, undetermined) property.
- [x] 101-10 (W4): toPredicate's `Judged { holds, cannot }` pass, per-row `cannot` with the present guard, three-engine agreement, the typed Prisma refusal.
- [x] 101-11 (W4): Spec wire and payload version prose (behaviours 19, 24, 25, 26, 27, 33, overview).
- [x] 101-12 (W5): BEH-QD-837..839, the ACL model, INV-QD-446 and the amended invariants, traceability, the completed CCR-QD-493 row.
- [x] 101-13 (W5): Gate 14 probes through the packed packages; changesets (core minor, react/devtools/audit patch).
- [x] 101-14 (W5): The 0.13 upgrade section, and the docs and example swept for deny rows and versions.
- [x] 101-15 (W6): Mutation close, the A/B bench of the determined path, the structural scans, `pnpm check:pr` and gate 14.

### Phase 101.1: `not(...)` and a composite matcher keep a Deny row's "can't answer" (INSERTED)

**Goal**: The two shapes Phase 101's review found still failing open now refuse: `not(...)` over a Deny row that could not be established, and a Deny row whose composite matcher hides an inner "can't answer". `evaluate`, `toPredicate` and `explain` agree on both.
**Live defect**: yes. WR-01: `not(rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))]))` under `RelationshipResolverNever` allows. Since ADR-QD-214 it is the one shape that newly allows (pinned at `UndeterminedDeny.test.ts:367`, `:803`). WR-02: `fieldMatch`, `someMatch`, `everyMatch` and `size` turn an inner `ReferenceAbsent` or `Incomparable` into "does not hold", so their Deny row does not apply and a later Permit row wins. That is the fail-open DENY-01 fixed for a bare comparison (pinned at `UndeterminedDeny.test.ts:296`).
**Breaking**: yes (`@qadi/core`, folded into the unreleased 0.13 minor Phase 101 opened, with entries added to its upgrade section; `@qadi/predicate-sql` and `@qadi/predicate-prisma` patches if their renderers change).
**Depends on**: Phase 101 (hard: `Trace.undetermined`, `isUndetermined` and the `Judged { holds, cannot }` pass).
**Requirements**: UNDT-01, UNDT-02, UNDT-03, UNDT-04. Cross-cutting: AX-01, AX-02, AX-03, AX-04, AX-05, AX-06, AX-07, AX-08
**Packages**: `@qadi/core` (`Walk.ts`, `Matcher.ts`, `Predicate.ts`, `Explanation.ts`, `Simplify.ts`), `@qadi/predicate-sql`, `@qadi/predicate-prisma`, `spec/` (ADR-QD-214 and ADR-QD-020 amended, `15-rules.md`, `16-predicates.md`, `18-explanation.md`, invariants, traceability), the 0.13 upgrade section, a changeset.
**Records**: new ids from `node scripts/next-id.mjs` at the phase's start.

**Success Criteria** (what must be TRUE):
  1. The RED regressions written on the phase base pass after the change. The WR-01 `not(...)` shape is refused under every combining that allowed it, and a Deny row over each composite matcher with an absent or incomparable inner value refuses. The tests at `UndeterminedDeny.test.ts:296`, `:367` and `:803` flip in the fix's commit, as the owner approved on 2026-11-27 (UNDT-01).
  2. A decision record comes before code: how `not` reads an undetermined child, and how each composite matcher carries the inner answer out. `ValueAbsent` and `NoneOnFile` stay "does not apply" (D2) (UNDT-02).
  3. `evaluate`, `toPredicate`, `explain`, `Simplify` and both renderers agree, and the differential property draws undetermined answers under `not` and inside composite matchers (UNDT-03).
  4. The spec chain, the changeset and the upgrade-section entries move in the same phase (UNDT-04).

**Planning notes**: Re-read `Walk.ts` (`Not` arm), `Matcher.ts` (`judgeMatcher`'s composite arms, under `SWITCH_BUDGET`) and `Predicate.ts`'s `Judged` pass at the phase base. Exact Kleene composition stays future work; the record decides whether `not` refuses only on a marked child or needs more. No new `switch`, `fnUntraced` or `Predicate` tag. A/B the determined path against the phase base with `ab.sh`.
**Plans**: 10/10 plans complete

Plans:
- [x] 101.1-01 (W1): Mutation base of the eight core files first, the three composite bench workloads, and generators that draw `not` over open answers and composites over absent, incomparable and mixed values.
- [x] 101.1-02 (W1): The new ADR (three-valued `not`, composites carry the inner answer out), ADR-QD-214 Revision 1.3 and the ADR-QD-020 amendment, the opened CCR row.
- [x] 101.1-03 (W2): RED regressions on the base for `not` and the composites, the widened over-approximation property, the kept pins, and the red window.
- [x] 101.1-04 (W3): Composite tracer: `VERDICT_UNDETERMINED` in `Compare.ts`, `judgeMatcher`'s four arms, the old-reading pins flipped, the reference property.
- [x] 101.1-05 (W4): `not` tracer: the walk's `Not` arm and `toPredicate`'s `Negation` together, every old-reading pin flipped (BDD included), the negation sentence, the edge pins.
- [x] 101.1-06 (W5): Spec chain: two new BEHs, BEH-QD-305/091/838/839 amended, INV-QD-446/024/014 restated, traceability.
- [x] 101.1-07 (W5): The Breaking `@qadi/core` changeset, the Phase 101 changeset corrected, the 0.13 upgrade section's refused shapes and rewrites.
- [x] 101.1-08 (W5): Prose sweep of website pages, spec models, remote ports and the newsroom comment, with every hit's disposition.
- [x] 101.1-09 (W6): The complete CCR row and ADR links, the mutation close, the A/B bench of record.
- [x] 101.1-10 (W7): Structural scans, the edge tally, `pnpm check:pr` with gate 14.

### Phase 102: The decision cache is keyed on a snapshot

**Goal**: `DecisionCache` and `SharedComputation`'s in-flight table are keyed on a string snapshot taken at lookup, so an object changed in place cannot serve an old answer and a flood of colliding keys cannot make a lookup slow.
**Live defect**: yes. `Question.ts:180-190` keeps the resource and subject by reference and `DecisionCache.ts:254-257` uses that live `Question` as the `HashMap` key, while Effect's `Hash.hash` caches each object's hash by identity: an Allow cached for `doc = {id:"d1", ownerId:"alice"}` is served again after `doc.ownerId = "bob"`, and a reused `AuthSubject` whose `attributes` change behaves the same. On an app-wide cache, Effect's string hash has no random seed, so client-controlled fields can all hash alike and make each lookup O(N).
**Breaking**: no (`@qadi/core` patch; the closed `CacheOutcome` wire schema is unchanged).
**Depends on**: Nothing hard (independent of `Walk.ts`; no v1.12 conflict). Serial order after Phase 101.
**Requirements**: CKEY-01, CKEY-02, CKEY-03, CKEY-04, CKEY-05. Cross-cutting: AX-01, AX-02, AX-03, AX-04, AX-05, AX-06, AX-07, AX-08
**Packages**: `@qadi/core` (`DecisionCache.ts`, `SharedComputation.ts`, `Question.ts` doc, a `questionKey` over `canonicalKey`, `DecisionCache.bench.ts`), `spec/behaviors/21-decision-cache.md`, a changeset.
**Records**: new ids from `node scripts/next-id.mjs` at the phase's start; INV-QD-030 (and 025, 033 if they move) restated; `Question.ts`'s INV-QD-030 paragraph replaced by the snapshot rule.

**Success Criteria** (what must be TRUE):
  1. Regressions written on the phase base are RED and green after: an Allow cached for `doc`, then `doc.ownerId` changed in place, misses and is re-evaluated; the same through a reused `AuthSubject` whose `attributes` change; and a set of colliding string keys no longer makes each lookup do O(N) structural compares (CKEY-01).
  2. `DecisionCache` and `SharedComputation`'s in-flight table are both keyed on a string built from `canonicalKey(question)` in a native `Map`: the `insertionOrder` `Chunk` is deleted and no Effect `HashMap` or `Hash` stays on the key path (CKEY-02).
  3. A question `canonicalKey` refuses (for example a class instance) runs uncached and uncoalesced and is reported as the existing `"miss"` outcome, and the closed `CacheOutcome` wire schema is byte-identical (CKEY-03).
  4. The key's cost is measured on the phase base and after with `scripts/bench/ab.sh` and `analyze.mjs`: no workload above +5 percent and a geometric mean of at most +2 percent, each policy's key memoised in a `const WeakMap` so cache hits do not get slower (CKEY-04).
  5. `Question.ts`'s INV-QD-030 paragraph and `21-decision-cache.md` state the snapshot rule and that mutating an object during an evaluation is out of contract, and the affected invariants and traceability move (CKEY-05).

**Planning notes**: **Research flag: bench first** (`DecisionCache.bench.ts` hit rows, `ab.sh`, `analyze.mjs`; one `pnpm bench` is not a measurement, about 30 percent run to run). Take the key once and synchronously at the top of `getOrCompute`. Constraints that are findings: `canonicalKey` (`PortKey.ts:144`) is injective, never throws and returns `Result<string, KeyRefusal>`, and it refuses every class instance (ORM entities, `URL`), so "do not cache" is common for hosts that pass entities and must keep the closed `CacheOutcome`; `Cache`, `RcMap`, `HashMap`, `MutableHashMap`, `Data.Class` and `Equal.byReference` all key by `Hash` or `Equal` and keep both bugs; the key is exponential for shared sub-trees (`allOf([x, x, x])`), so test a depth-20 shared node bounded, and a size cap yields refusal; the memo is a `const WeakMap` (`MODULE_STATE_BUDGET` stays unaffected); `SharedComputation`'s `HashMap` at `:159`, `:165`, `:434`, `:447` must also become a native `Map` or the flood survives. Re-read at the Phase 102 base.
**Plans**: 11/11 plans complete

Plans:
- [x] 102-01 (W1): Ids reserved, mutation base of the four key-path files on the untouched tree, the five bench workloads run on the base, the key-cost spike fixing `QUESTION_KEY_BOUND` and the storage shape.
- [x] 102-02 (W2): RED regressions on the base in three top-level describes (in-place change, colliding keys, refused question), the failing text, and the red window.
- [x] 102-03 (W2): The new ADR (snapshot key, refusal, memo, bound, tables, storage shape, AX-03 table), its index and trace, the opened CCR row, dated notes in ADR-QD-031/042/094/133.
- [x] 102-04 (W3): Tracer `walkKey` with a budget and `questionKey` with its policy memo; the walker's law and O(limit) rows; `questionKey`'s agreement, memo, bound, encoding and refusal properties.
- [x] 102-05 (W4): Tracer re-keying `DecisionCache` and `SharedComputation` on the snapshot in native Maps with every D-11 sentence in the same commit; the design's guards; the owner question only if an existing expectation moved.
- [x] 102-06 (W5): The A/B of record on its own patch; remedy 1 (outer-shape encoder) and Run 2 only if Run 1 failed.
- [x] 102-07 (W6): Remedy 2 (two-level keying) and Run 3 only if still failing; the owner question only if both remedies failed.
- [x] 102-08 (W7): Spec chain: BEH-QD-166/167/168 restated, three new BEHs, BEH-QD-189, six invariants restated, two new invariants, traceability.
- [x] 102-09 (W7): The website paragraph and the `@qadi/core` and `@qadi/react` patch changesets.
- [x] 102-10 (W8): The mutation close with the identical invocation, the completed CCR row and the ADR's links and verdict.
- [x] 102-11 (W9): Close scans, the 32-row edge tally, `pnpm check:pr`.

### Phase 103: A hydration seed is never served to another subject

**Goal**: A server-rendered seed made for subject X is never shown to a provider whose subject is Y, nor to nobody after a logout, and once spent it never comes back.
**Live defect**: yes. `SeededQuestion.ts:236-239`: `read` never compares `seeded.subjectId` with `get(subject)`, and `hydrate` checks the payload against the subject passed to `hydrate`, never the provider's. A page SSR'd for X with a seeded allow, then a subject change to Y (or to `undefined` on logout) before X's first browser-side check finishes, still serves the seed because the result is `Initial`; with `undefined` the check is `Effect.never`, so the stale allow stays up for good. It breaks INV-QD-022.
**Breaking**: no (`@qadi/react` patch).
**Depends on**: Phase 102 (serial order only; nothing hard).
**Order note**: It opens the subject-change test harness that Phase 104 reuses. High v1.12 conflict surface (v1.12's Phases 93 and 99).
**Requirements**: SEED-01, SEED-02, SEED-03, SEED-04. Cross-cutting: AX-01, AX-02, AX-03, AX-04, AX-05, AX-06, AX-07, AX-08
**Packages**: `@qadi/react` (`SeededQuestion.ts`, `stryker.react.mjs`, `packages/react/test`, `spec/behaviors/09-react.md`), a changeset.
**Records**: new ids from `node scripts/next-id.mjs` at the phase's start; INV-QD-022 and BEH-QD-151 restated.

**Success Criteria** (what must be TRUE):
  1. Regressions written on the phase base are RED and green after: a seed made for X is served after the subject becomes Y while X's first check is pending, and it is served indefinitely after the subject becomes `undefined` (SEED-01).
  2. `read` spends the seed when the current subject is defined and its id differs from `seeded.subjectId`, and when the subject goes from defined to `undefined`; a subject that is `undefined` from mount still serves the seed until it is defined; X to Y to X never brings the seed back (SEED-02).
  3. An end-to-end test through `QadiProvider` shows that a seed hydrated for one subject is never shown to a provider whose subject differs, and the render-sequence tests in `QadiProvider.test.tsx` pass unchanged (SEED-03).
  4. The pure spend rule sits in a file the React mutation gate measures, or that gate's file list is extended, and the touched files' Stryker scores do not fall (SEED-03).
  5. INV-QD-022 and BEH-QD-151 are restated, and `DECISION_READ_BUDGET` is unchanged (SEED-04).

**Planning notes**: Standard pattern once the harness exists; run the render-sequence and lifecycle suites first. Keep the diff inside `read` and `AnnounceState`, with no signature change, to limit the v1.12 conflict. The enforcement point is `read`: `hydrate` cannot see the provider's subject (it is not an argument, and `initialValues` are opaque on purpose, ADR-QD-039 and ADR-QD-149), so the `read` rule is what makes "hydrate against a differing provider is refused" true, shown by the one provider test; confirm at discuss. A `spent` flag goes in the existing per-registry `AnnounceState`; whether a registry recycle clears it is decided at discuss (spent-forever is the safe reading). Add no `AsyncResult` tokens (`DECISION_READ_BUDGET`). A naive `get(subject)` breaks the first frame when the subject is initially `undefined`. `stryker.react.mjs` lists files by name and does not mutate `SeededQuestion.ts`: put the pure rule in a mutated file or extend the list, and list unmeasured files with scratch variants. `effect/reactivity/Hydration` has no subject binding and no untrusted decode, so it does not replace the module (ADR-QD-039).
**Plans**: 15/15 plans complete (103-10 to 103-15 close the SEED-02 gap: the rule made literal, owner decision 2026-11-28)

Plans:
- [x] 103-01 (W1): Ids reserved, `103-mutation.mjs` with its floor command, the mutation base of `SeededQuestion.ts` on the untouched tree, and the render-sequence and lifecycle suites run green on the base.
- [x] 103-02 (W2): RED regressions on the base (the spend rows and the kept-cover rows in `SeededQuestion.test.ts`, the provider describe in `QadiProvider.seed.test.tsx`), the failing text, and the red window.
- [x] 103-03 (W2): The new ADR (enforcement in `read`, id comparison, the closed standing and its table, the subscribed read, silent spend, recycle, `hydrate` unchanged, the AX-03 table), its index and trace, the opened CCR row, dated amendments to ADR-QD-039 and ADR-QD-149.
- [x] 103-04 (W3): Tracer `SeedStanding.ts` and `read` wired to it, the RED rows turned green, the one owner-approved expectation amended; the owner question only if another expectation moved.
- [x] 103-05 (W4): `SeedStanding.test.ts` (every cell and the once-spent property), the per-registry guard, and `SeedStanding.ts` added to `stryker.react.mjs`.
- [x] 103-06 (W5): Spec chain: INV-QD-022 and INV-QD-317 restated, BEH-QD-151/152/517 restated, the new BEH, BEH-QD-750's recycle sentence, anchors carried, traceability.
- [x] 103-07 (W4): The website paragraph and the `@qadi/react` patch changeset.
- [x] 103-08 (W6): The mutation close with the identical invocation, the floor of `SeedStanding.ts`, the completed CCR row and the ADR's links.
- [x] 103-09 (W7): Close scans, the 35-row edge tally, `pnpm check:pr`.
- [x] 103-10 (gap W1): The gap's mutation commands and the base of `QadiAtoms.ts` on the untouched tree; ADR-QD-217's literal-rule note and ADR-QD-199's refresh note.
- [x] 103-11 (gap W2): RED rows for changes made while nothing reads the question (bare registry, provider, recycle, StrictMode, refresh), the one owner-approved flip, the gap's red window and evidence.
- [x] 103-12 (gap W3): Tracer `SubjectAtom.ts` keeping a per-registry record of the subjects held, `read` spending from it; the owner question only if another expectation moved; three comments.
- [x] 103-13 (gap W4): The fold, spend and composition tables, `SubjectAtom.test.ts`, `SubjectAtom.ts` added to `stryker.react.mjs`, the gap's mutation close and floor.
- [x] 103-14 (gap W5): BEH-QD-845/517, BEH-QD-067/750, INV-QD-022/317 and traceability literal again; the changeset and the website.
- [x] 103-15 (gap W6): The CCR row and the ADR's measured note, the gap's close scans and 16-row tally, `pnpm check:pr`.
**UI hint**: no (no markup, copy or test id changes; the seed rule and its provider test only)

### Phase 104: Children see `Rechecking` while a subject change is pending

**Goal**: From the render in which the provider's `subject` prop changes until the registry holds the new subject, no surface shows the previous subject's outcome, so a child that mounts in that render cannot act on it.
**Live defect**: yes. `QadiProvider.tsx:272-274` writes the subject to the registry in the provider's `useEffect`, and child effects run first: a child that mounts in the same render as a subject change from X to Y reads `useCan(adminPolicy) === true` from X, and its own `useEffect` runs before Y is committed.
**Breaking**: no (`@qadi/react` patch).
**Depends on**: Phase 103 (soft: the shared subject-change harness and `09-react.md`; the mapping must not re-serve a seed during the pending window).
**Order note**: High v1.12 conflict surface on `useGate.ts` (v1.12's Phase 96).
**Requirements**: SUBJ-01, SUBJ-02, SUBJ-03, SUBJ-04. Cross-cutting: AX-01, AX-02, AX-03, AX-04, AX-05, AX-06, AX-07, AX-08
**Packages**: `@qadi/react` (`QadiProvider.tsx`, `useGate.ts`, `DecisionOutcome.ts`, the gate scope, the surfaces named below), `examples/newsroom`, `spec/behaviors/09-react.md`, a changeset.
**Records**: new ids from `node scripts/next-id.mjs` at the phase's start; BEH-QD-067's "accepted one-frame window" text rewritten; INV-QD-094, 046 and 028 restated.

**Success Criteria** (what must be TRUE):
  1. A regression written on the phase base is RED and green after: a child that mounts in the same render as a subject change from X to Y reads `Rechecking`, not X's Allow, and so does not act on it in its own `useEffect` (SUBJ-01).
  2. While the provider's `subject` prop and the registry's subject differ, every surface reports `Rechecking` for every outcome other than `Pending`: `<Can>` and `<Cannot>`, `useCan`, `useProjected`, `useCans`, `useQuestions`, `useDecisionSuspense`, and the gate registry state (SUBJ-02).
  3. Subjects are compared with `subjectEquivalence`, never `===`: an inline subject recreated on every render does not flicker, and the registry's subject is read with a subscribed `useAtomValue`, with no render-phase write (SUBJ-02, SUBJ-03).
  4. The mapping lives beside `outcomeOf` in `DecisionOutcome.ts`, holds under StrictMode, `<Activity>` and SSR, and the newsroom example still passes `pnpm example` (SUBJ-03).
  5. The "accepted one-frame window" text in BEH-QD-067 (`09-react.md`) and the affected invariants are rewritten (SUBJ-04).

**Planning notes**: Standard pattern once Phase 103's harness exists. Hold the prop in a stable holder in `gateScope`. Map every non-`Pending` outcome to `Rechecking` while pending (the old subject's `Denied` and `Failed` are equally invalid). `awaitingSubject(outcome)` lives in `DecisionOutcome.ts`, the budgeted file also mutated by `stryker.react.mjs`; `DECISION_READ_BUDGET` is unchanged. `useAtomValue(atoms.subject)` (`@effect/atom-react`, a `useSyncExternalStore` snapshot) is the render-phase read; ticket 34 reverted a render-phase write and bisected the newsroom e2e, so run it. Tests need StrictMode, `<Activity>`, SSR and an inline-subject case, or they cannot fail. Re-read at the Phase 104 base.
**Plans**: 10/10 plans complete
**Wave 1**
- [x] 104-01-PLAN.md — ids reserved, the mutation scorer and the base of `DecisionOutcome.ts`, the base suites

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 104-02-PLAN.md — the RED regressions on the base (every surface, kept rows, the suspending reader) and the red window
- [x] 104-03-PLAN.md — the ADR for the pending mapping, its CCR row, and dated notes on ADR-QD-017, 093 and 195

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 104-04-PLAN.md — tracer: `subjectPending` and `awaitingSubject`, the gate scope's asked subject, the budget at 3 (owner checkpoint only if an existing expectation moves)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 104-06-PLAN.md — `useDecisionSuspense` reads the asked subject's decision while pending, one provider-held family per runtime (owner checkpoint only if an expectation moves)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 104-05-PLAN.md — the predicate's table, the marker's properties, the grouped read's identity
- [x] 104-07-PLAN.md — BEH-QD-067 and 068 restated, the new BEH, the three invariants, the guide
- [x] 104-08-PLAN.md — the website's hooks page, the `@qadi/react` patch changeset, the provider test's comment

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 104-09-PLAN.md — the mutation close, the fresh lines, the CCR row completed

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 104-10-PLAN.md — the close scans, requirement rows, edge tally and `pnpm check:pr`
**UI hint**: no (no markup, copy or test id changes; outcome mapping only)

### Phase 105: The audit circuit breaker never abandons a live probe

**Goal**: The breaker's transition function is correct whatever the configuration: a claimed probe is not aged out before the probe's own bound, so a healthy store that answers slowly can close the breaker.
**Live defect**: yes. `packages/audit/src/CircuitBreaker.ts:226-227`: the half-open age-out ignores `probeClaimed`, and a probe can run up to 2 × `storeCallTimeout` (`AuditDecisionSinkLive.ts:204`, `:231`). With `resetTimeoutMs: 5000` and a store that answers in about 3 s per stage and per write, the breaker ages out while the probe is still running and drops the probe's late `Success(oldGeneration)` (`:317`), forever, and every record is `Skipped`.
**Breaking**: no (`@qadi/audit` patch).
**Depends on**: Phase 104 (serial order only; nothing hard: pure, no v1.12 conflict).
**Order note**: Phase 106 depends on it.
**Requirements**: PROBE-01, PROBE-02, PROBE-03, PROBE-04. Cross-cutting: AX-01, AX-02, AX-03, AX-04, AX-05, AX-06, AX-07, AX-08
**Packages**: `@qadi/audit` (`CircuitBreaker.ts`, `AuditDecisionSinkLive.ts`, `stryker.audit.mjs`, `packages/audit/test`), `spec` (ADR-QD-158 amended, INV-QD-052, BEH-QD-251), a changeset.
**Records**: new ids from `node scripts/next-id.mjs` at the phase's start; ADR-QD-158 amended (its new ADR number named Unused if so).

**Success Criteria** (what must be TRUE):
  1. A pure regression over the breaker's transition function takes a clock argument, `resetTimeoutMs: 5000` and a probe still running at 5 s: it is RED on the phase base (the breaker re-opens and drops the late success, so it never closes) and green after (PROBE-01).
  2. The transition function stays correct whatever the configuration: a claimed probe is not aged out before the probe's own bound, an unclaimed half-open window still ages out, and a probe that never settles is still released, so the breaker cannot wedge half-open; the bound comes from one place inside the sink and is never a new user setting (PROBE-02).
  3. The `Duration.infinity` behaviour is stated and tested, exact-boundary table rows kill the mutants, and `stryker.audit.mjs` is re-taken with no touched file's score lower (PROBE-03).
  4. ADR-QD-158 is amended and INV-QD-052 and BEH-QD-251 are restated (PROBE-04).

**Planning notes**: Standard pattern (a pure `step` needs no `TestClock` for the table rows). **Decide at discuss between design A** (no age-out while a probe is claimed, plus a release on every exit of `withPermit`, not only `Exit.isFailure`, relying on `bounded`'s `storeCallTimeout`) **and design B** (`StateHalfOpen` gains a closed `Unclaimed | Claimed { at }` and `Rules` gains a `probeBoundMillis` derived inside the sink from `storeCallTimeout`; a claimed probe ages out at `now - claimedAt >= probeBoundMillis`). Research recommends B: an uninterruptible adapter outlives `timeoutOption` (1503 ms for a 100 ms timeout in a probe), and a probe that never settles must still be released or the breaker wedges half-open, with the same symptom and another cause. Either way: no `Infinity - x` arithmetic for `Duration.infinity` (no claimed age-out; the finalizer is the only release), rewrite the module header and `withPermit` docs, and pass the bound as a parameter so Phase 106 can change what a probe contains. Rejected in CONTEXT: only refusing `resetTimeoutMs < 2 × storeCallTimeout` at layer build (leaves the state machine wrong by itself).
**Plans**: 8/8 plans complete
**Wave 1**
- [x] 105-01-PLAN.md — the CCR id reserved, the mutation scorer and the base of `CircuitBreaker.ts` and `AuditDecisionSinkLive.ts`, the base suites

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 105-02-PLAN.md — the zero-bound fixture edit and the two RED regressions on the base (pure `step`, wired sink)
- [x] 105-03-PLAN.md — ADR-QD-158 amended (the claimed window, the single bound, the infinity fallback, effect modules checked), the CCR row opened

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 105-04-PLAN.md — tracer: the claimed-window age-out and the sink's bound end to end, then the claim's age-out test-first, the docs (owner checkpoint only if an existing expectation moves)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 105-05-PLAN.md — exact-boundary rows, pure, wired and at the sink, the infinity rows and the resolution tables

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 105-06-PLAN.md — BEH-QD-251, BEH-QD-379 and INV-QD-052 restated with dated notes, traceability, the `@qadi/audit` patch changeset

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 105-07-PLAN.md — the mutation close, the added lines, the CCR row completed

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 105-08-PLAN.md — the close scans, requirement rows, edge tally and `pnpm check:pr`

### Phase 106: Audit staging has its own breaker

**Goal**: A hung staging store cannot slow every decision: stage and commit run under their own breaker instance, outside the trail permit, and a record is never silently dropped.
**Live defect**: yes. `AuditDecisionSinkLive.ts:225`: `stageEntry` runs before the permit check, with no breaker, and `:133` awaits `commit` after the write. With a hung staging store every decision waits `storeCallTimeout` (5 s) on stage and again on commit, and an open trail breaker sheds none of it.
**Breaking**: yes (`@qadi/audit` minor, with an upgrade-guide entry). The closed outcome unions gain `StageShed` (on `WrittenStaging` and `UnwrittenStaging`) and `CommitShed` (on `WrittenStaging`), a new `UnwrittenRow` word, new `StagingLabel` words and a second breaker metric; `onOutcome` consumers match them exhaustively.
**Depends on**: Phase 105 (hard: it reuses the fixed transition function; the probe bound is a parameter).
**Order note**: High v1.12 conflict surface (v1.12's Phase 94 folds `unwrittenRow` into `AuditWriteOutcome.ts`): schedule after that lands or accept that it rebases over the new variants.
**Requirements**: STAGE-01, STAGE-02, STAGE-03, STAGE-04. Cross-cutting: AX-01, AX-02, AX-03, AX-04, AX-05, AX-06, AX-07, AX-08
**Packages**: `@qadi/audit` (`AuditDecisionSinkLive.ts`, `CircuitBreaker.ts`, `AuditWriteOutcome.ts`, `UnwrittenRow.ts`, `AuditWriteReport.ts`, its metric, `AuditLostAgreement.test.ts`, `SinkOptionChecks.ts` if an option is added), `spec/behaviors/25-inspection.md` (a metric row), BEH-QD-251, 252, 578-580, INV-QD-051, 052, 335, 341, ADR-QD-056, 126, 158 and 161, `spec/overview.md`, an upgrade guide, a changeset.
**Records**: new ids from `node scripts/next-id.mjs` at the phase's start.

**Success Criteria** (what must be TRUE):
  1. A regression written on the phase base is RED (with a hung staging store every decision waits `storeCallTimeout` on stage and again on commit, even while the trail breaker is open) and green after: once the staging breaker is open, decisions no longer wait on staging (STAGE-01).
  2. Staging (stage and commit) runs under its own breaker instance, with the same transition function and its own permit, outside the trail permit, and reports its own transitions metric, declared once with a row in `25-inspection.md` (STAGE-02).
  3. The closed outcome unions gain full `StageShed` and `CommitShed` variants with their `UnwrittenRow` and report words, and a record is never silently dropped: trail shed plus staging shed is `Lost`, reported, with the entry passed to `onOutcome`; a breaker-state matrix test and the never-silent property cover every combination (STAGE-03).
  4. A `@qadi/audit` minor changeset with an upgrade-guide entry ships, and the affected BEH, INV, ADR-QD-056, 126, 158 and 161 entries and the traceability move (STAGE-04).

**Planning notes**: **Research flag: commit-leg and metric design at discuss.** Reuse the same `makeCircuitBreaker` and `Effect.timeoutOrElse`/`timeoutOption`/`Effect.exit`; `Data.taggedEnum` for the new variants (the full closed union, never a widened one). A probe spans stage plus write today (2 × `storeCallTimeout`); moving stage out of the trail permit drops the trail bound to 1 × `storeCallTimeout`, so derive each bound in one place. Declare the second breaker's metric once, with its own id and description: a label on the existing metric was rejected, and a second `Metric.frequency` with the same id and another description reads zero. A leaked staging probe wedges staging half-open, so release on every exit. `Semaphore.withPermitsIfAvailable` is a bulkhead with no Open state (use it only if a staging concurrency cap is wanted). Tests script broken ports with `AuditTrailPortTest` and `AuditStagingPortTest` (`PORT_DOUBLE_BUDGET`, `AUDIT_HAND_LAYER_BUDGET`); `METRIC_ID_LITERAL_BUDGET` and `[metric-table]` apply; re-take mutation for the touched files. Rejected in CONTEXT: skipping `stage` while the trail breaker is open (staging is the recovery path in exactly that case).
**Plans**: 22/22 plans complete (10 gap closure plans, from the code review)
**Wave 1**
- [x] 106-01-PLAN.md — the ADR and CCR ids reserved, the mutation scorer and the base of the seven audit source files, the base suites

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 106-02-PLAN.md — the two RED regressions on the base: a record waits on a hung stage, and on a hung commit
- [x] 106-03-PLAN.md — the new ADR (audit staging runs under its own breaker), ADR-QD-056, 126, 158 and 161 amended, the CCR row opened

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 106-04-PLAN.md — tracer: `AuditPortReply.Held`, the live-probe regression re-scripted through the held trail write (owner-approved), its pins and budget row
- [x] 106-05-PLAN.md — tracer: the full unions with `StageShed` and `CommitShed`, the shed words, rows, clauses and counters

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 106-06-PLAN.md — tracer: a breaker is told its transitions metric; `trailBreakerTransitionsTotal` and `stagingBreakerTransitionsTotal` declared and listed

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 106-07-PLAN.md — tracer: staging under its own breaker, outside the trail permit; the regressions green; the one-deadline window (owner-approved); moved assertions classified

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 106-08-PLAN.md — the harnesses drive the shed leaves, the breaker-state matrix, the never-silent property and the staging breaker's edge rows
- [x] 106-10-PLAN.md — the changeset, the probe changeset corrected, the 0.13 upgrade section, the audit README and capabilities page

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 106-09-PLAN.md — the audit behaviours and invariants restated, traceability, ADR-QD-159 amended, the CCR row's revisions

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 106-11-PLAN.md — the mutation close of the seven files, killing rows if any, the CCR row completed

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 106-12-PLAN.md — the phase scans, the close record and `pnpm check:pr`

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 106-13-PLAN.md — RED: a hung commit at the default `failureThreshold` holds every record, on today's code

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 106-14-PLAN.md — tracer: stage and commit each under a breaker of their own, the commit after the trail permit; the moved assertions inventoried

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 106-15-PLAN.md — the two metrics pinned, three breakers shown independent, the harness's commit-shed scene, the suite green

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 106-16-PLAN.md — tracer: `AuditPortReply.HeldUninterruptibly`; the one-deadline window pinned on both sides

**Wave 14** *(blocked on Wave 13 completion)*
- [x] 106-17-PLAN.md — the commit breaker's count, reset and claim rows; the commit's permit not inside the trail's
- [x] 106-18-PLAN.md — ADR-QD-219 amended for three breakers; notes on ADR-QD-056, 126, 158, 159 and 161
- [x] 106-19-PLAN.md — the changeset, upgrade guide, audit README and capabilities page say two staging breakers

**Wave 15** *(blocked on Wave 14 completion)*
- [x] 106-20-PLAN.md — the behaviours, invariants, traceability, overview and the CCR row read three breakers

**Wave 16** *(blocked on Wave 15 completion)*
- [x] 106-21-PLAN.md — the mutation close re-taken, killing rows if any, the CCR row completed again

**Wave 17** *(blocked on Wave 16 completion)*
- [x] 106-22-PLAN.md — the close re-taken: scans, review findings, edges and `pnpm check:pr`

### Phase 107: `decodeDecisionStream` buffers with a bound

**Goal**: A reader that never drains cannot grow the decision stream's queue without bound, and the backlog and its `synced` marker are never truncated by the bound.
**Live defect**: yes (availability). `packages/core/src/DecisionStream.ts:255` is `Stream.toQueue(..., { capacity: "unbounded" })`, and `@qadi/devtools` `Source.ts` has its own `Queue.unbounded` (`:167-170`) and an unbounded `early` array; the server side is bounded with `PubSub.sliding` (`DecisionLog.ts:207`).
**Breaking**: no (`@qadi/core` patch with an optional validated `capacity`; `@qadi/devtools` patch).
**Depends on**: Nothing hard (additive; no file overlap with v1.12). Last by design: it is the lowest severity, and the prelude fallback may take its own time.
**Requirements**: FEED-01, FEED-02, FEED-03. Cross-cutting: AX-01, AX-02, AX-03, AX-04, AX-05, AX-06, AX-07, AX-08
**Packages**: `@qadi/core` (`DecisionStream.ts`), `@qadi/devtools` (`Source.ts`), `spec` (BEH-QD-201, 203, 314, 349, `26-decision-stream.md`), changesets.
**Records**: new ids from `node scripts/next-id.mjs` at the phase's start.

**Success Criteria** (what must be TRUE):
  1. Regressions written on the phase base: one RED (a reader that never drains grows its queue without bound), and one that pins that a prelude larger than the planned capacity, arriving in one chunk, never has its backlog or its `synced` marker truncated (FEED-01).
  2. Only the live half is bounded: the backlog prelude up to `synced` is drained whole, then live frames go through `Stream.toQueue` with `{ capacity, strategy: "sliding" }`, matching the server's `PubSub.sliding`, and the capacity is validated as a positive integer (FEED-02).
  3. `@qadi/devtools` `Source.ts`'s own unbounded queue and its `early` array are bounded by the same rule, with the drop counted or silent as decided at discuss (FEED-03).
  4. BEH-QD-201, 203, 314 and 349 and `26-decision-stream.md` are restated (FEED-03).

**Planning notes**: **Research flag: a RED reproduction of the prelude hazard decides the design.** `{ capacity: n }` alone is `"suspend"` (back-pressure), not a bound on loss, so the strategy must be `"sliding"` (`Stream.ts:21112`); sliding evicts the oldest, which before `synced` is the backlog (up to `DEFAULT_LOG_CAPACITY` = 500, then `synced`), so write the test with `capacity + k` backlog frames in one chunk before choosing sliding-only or the pull-based fallback (`Stream.toPull` or `Stream.peel` for the prelude, then the live half through the sliding queue). Whether a drop is silent (parity with the server) or counted is decided at discuss; `Queue` has no drop hook in 4.1.2. Tests must not assert wall-clock time (`TestClock`). The audit did not read `@qadi/devtools`, so grep every changed symbol and run the devtools tests. Re-read at the Phase 107 base.
**Plans**: 11/11 plans complete
**Wave 1**
- [x] 107-01-PLAN.md — the ADR, INV and CCR ids reserved, the two-group mutation scorer and the base of `DecisionStream.ts` and `Source.ts`, the base suites

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 107-02-PLAN.md — the core regressions red on the base, the prelude pins green, and the pins seen red against a scratch sliding-only reader
- [x] 107-03-PLAN.md — the new ADR (a decision stream reader bounds its live half, never its prelude), ADR-QD-097 amended, the CCR row opened

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 107-04-PLAN.md — the devtools regressions red on the base, the adapter's prelude pin, and the both-package RED proven exact

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 107-05-PLAN.md — tracer: `capacity` end to end, the pulled prelude and the sliding live queue, the moved-assertion inventory (owner only if needed)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 107-06-PLAN.md — the bound's edge rows and the `holdEarly` rows, coverage held
- [x] 107-07-PLAN.md — the two patch changesets, the 0.13 upgrade entry, the devtools page and README

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 107-08-PLAN.md — gate 14 probes `decodeDecisionStream` and `sourceFromEventSource` with `capacity` (its build and pack wait for 107-06's vitest)
- [x] 107-09-PLAN.md — BEH-QD-201, 203, 314 and 349 restated, the new invariant, traceability and overview rows

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 107-10-PLAN.md — the mutation close: both files no lower than their base, fresh mutants killed (owner only if a score stays below)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 107-11-PLAN.md — the close's scores in the ADR, the CCR row completed, `107-CLOSE.md`, and `pnpm check:pr` green

### Progress (v1.13)

**Execution Order:**
Phases execute in numeric order: 100 → 101 → 101.1 → 102 → 103 → 104 → 105 → 106 → 107 → 108 (the owner may reorder for the v1.12 rebase; see Sequencing)

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 100. A rule effect or leaf scope outside its union fails closed | 6/6 | Complete    | 2026-11-27 |
| 101. A deny rule that cannot get an answer refuses | 15/15 | Complete    | 2026-11-27 |
| 101.1. `not(...)` and a composite matcher keep a Deny row's "can't answer" | 10/10 | Complete    | 2026-11-28 |
| 102. The decision cache is keyed on a snapshot | 11/11 | Complete    | 2026-11-28 |
| 103. A hydration seed is never served to another subject | 15/15 | Complete    | 2026-11-28 |
| 104. Children see `Rechecking` while a subject change is pending | 10/10 | Complete    | 2026-11-28 |
| 105. The audit circuit breaker never abandons a live probe | 8/8 | Complete    | 2026-11-28 |
| 106. Audit staging has its own breaker | 22/22 | Complete    | 2026-11-29 |
| 107. `decodeDecisionStream` buffers with a bound | 11/11 | Complete    | 2026-11-29 |
| 108. A port request key refuses a host value it cannot walk within a budget | 12/12 | Complete    | 2026-11-29 |

### Phase 108: A port request key refuses a host value it cannot walk within a budget

**Goal**: No host value a port request holds can abort the process while its request key is computed: a value the key cannot walk within a budget is refused, typed, in time proportional to the budget.
**Live defect**: yes (availability). Port request keys go through `canonicalKey` (`PortKey.ts`) with no budget (`PortDerivation.ts` `key`, `CustomPredicate.ts` `key`); a proxied array claiming length 2^32−1 makes `arrayFrame` attempt `Array.from({ length })` and V8 aborts with `SIGABRT` (found in Phase 102, `102-04-SUMMARY.md` observation 2, `102-SECURITY.md` note). JSON cannot express such a value; host code can. The question key already walks under a budget (`walkKey`, ADR-QD-216).
**Breaking**: no (`@qadi/core` patch, unless discuss decides a refused key fails the request).
**Depends on**: Phase 102 (soft: the budgeted `walkKey` and its tests). Added by the owner on 2026-11-28 ("Add a phase to v1.13").
**Requirements**: PKEY-01, PKEY-02, PKEY-03. Cross-cutting: AX-01, AX-02, AX-03, AX-04, AX-05, AX-06, AX-07, AX-08
**Packages**: `@qadi/core` (`PortKey.ts`, `PortDerivation.ts`, `CustomPredicate.ts`, `PortDescription.ts`'s key contract), `spec`, a changeset.
**Records**: new ids from `node scripts/next-id.mjs` at the phase's start.

**Success Criteria** (what must be TRUE):
  1. A regression written on the phase base is RED (the process aborts, observed from a child worker) and green after: a port request holding a proxied array claiming length 2^32−1 is refused, typed (PKEY-01).
  2. Large arrays, large `Set`s and deep nesting in a port request refuse in time proportional to the budget, never to the value (PKEY-01, PKEY-02).
  3. Every port request key walks under a budget, a refusal goes through the port's existing key-refusal path (never a throw, never a defect), and the question key's text and budget are unchanged (PKEY-02).
  4. The budget and what a refused key does to the request are recorded in an ADR, and the affected BEH, INV, ADR entries, traceability and a changeset move (PKEY-03).

**Planning notes**: Reuse `walkKey` rather than a second walker; grep every `canonicalKey` caller (ports, `Question.ts`'s key over the tuple) and keep `canonicalKey`'s own signature unless discuss decides otherwise. Mutation covers `PortKey.ts` through the core gate; its floor must not fall. Re-read at the Phase 108 base.
**Plans**: 12/12 plans complete

Plans:
**Wave 1**
- [x] 108-01-PLAN.md — reserve the ids, record the mutation base of six files, run the base suites (wave 1)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 108-02-PLAN.md — thirteen in-process regressions red on the base, two preservation pins (wave 2)
- [x] 108-03-PLAN.md — the new ADR "A port request key walks under a budget"; ADR-QD-216/094/133 amended (wave 2)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 108-04-PLAN.md — eleven abort-class regressions in a child process; whole-suite RED proof (wave 3)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 108-05-PLAN.md — tracer: `requestKey`, `KeyRefusal.TooLarge`, read-once length, bounded copy, slot tally (wave 4)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 108-06-PLAN.md — the walk's edge rows, read-once pins, the bound's relation and worst case (wave 5)
- [x] 108-07-PLAN.md — Breaking changeset, 0.13 upgrade entry, devtools comments (wave 5)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 108-08-PLAN.md — the registry row over every port and position; fixture, double, capture and replay rows (wave 6)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 108-09-PLAN.md — behaviours, invariants, traceability, overview and the CCR row (wave 7)
- [x] 108-10-PLAN.md — gate 14 probes the four-member `KeyRefusal` and the shipped bound (wave 7)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 108-11-PLAN.md — mutation close at or above base (wave 8)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 108-12-PLAN.md — close record, scans and `pnpm check:pr` (wave 9)
