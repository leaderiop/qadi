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
- 🚧 **v1.12 Arch Wave 17** — Phases 92-99 (in progress)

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

## 🚧 v1.12 Arch Wave 17 (Phases 92-99)

### Overview

Wave 17 resolves the eight candidates of the 2026-11-27 architecture review, one phase each, strictly serial, in the order the review ranked them, and every candidate ends in a change or a recorded decision. There is no live defect in this wave: each phase removes a restated rule, a duplicate guard, a pass-through or an impossible state, with the observable behaviour pinned first by a characterisation that is green on the phase base (RED only where a change is named). Phase 92 makes the dock's gates join read the feed's closed unions directly (devtools); 93 tests hydration through its plan, with one closed event union and one required hook per side (react); 94 folds the audit files that exist only to dodge an import cycle into the modules that own their concepts (audit); 95 gives the configure prologue the held input and the closed guard, and states "an unchanged two-field snapshot publishes nothing" and the gates failure-key memo once (devtools); 96 puts the gate-kind facts beside `GateKind` and derives `GateIdentity.wraps` from the kind (react); 97 sends the signature answer straight into the one verdict row, the wave's only **Breaking** phase (core, devtools); 98 reads a leaf through one description-derived route, **opens with a benchmark spike and may close as a recorded rejection** (core); and 99 collects the review's small finds, last because it edits files 93 and 95 settle (devtools, react). `.planning/phases/_WAVE17-CONTEXT.md` holds the decisions and reserved ids; `.planning/research/` (STACK, FEATURES, ARCHITECTURE, PITFALLS, SUMMARY) is this wave's research, and `SUMMARY.md` ("Corrections to _WAVE17-CONTEXT.md") overrides the context file where they disagree and is the planner's primary input; the review HTML is session-scoped and may be gone. Branch `arch-wave-17`, off `main` at `866622ef` (v1.11 merged as #166). No dependency or version changes: every API the wave needs is installed (effect 4.1.2, React 19.3.1, TypeScript 7.0.2, madge 8.0.0).

**The eight phases and their order are fixed (2026-11-27).** Scope (all eight), order and research (run) are the owner's decisions; nothing is added, merged, split or reordered, whatever the `fine` granularity setting would suggest: each review candidate is one phase (D1).

**Standing direction (owner, unchanged):** the cleanest, most complete design wins, not the simplest, and the project is not in production, so compatibility is never the tiebreaker. Nobody is asked: each grey area is decided at its phase's discuss step and recorded there as decided, with the rejected options. Phase 97 is Breaking (`@qadi/core`'s `SignatureAnswer`, `signatureAnswerFromSignatures` and `actedAnswerFromEvents` change; a Breaking minor and an upgrade-guide entry); Phase 99 moves the homes of four public type names without changing the names; the public surface is 943 exports at the Phase 92 base and Phase 97 is the only phase that moves the count. The wave-wide changeset policy carries from v1.11 (a patch per edited public package; none for package-private moves). Nothing is released or published, no version-packages PR is merged, and the branch is not merged and not pushed.

Order: the gates join (92), hydration's plan (93), the audit folds (94), the configure prologue (95), the gate-kind facts (96), the signature row (97), the leaf read (98), then the small finds (99). **Execution order: phases run strictly one at a time, in numeric order (92 → 99).** Every records plan edits the same spec registers (CCR tail, invariants, traceability, `index.yaml`, `overview.md`, behaviour docs) and `use_worktrees` is false, so each phase depends on the previous one. **Phase 98 opens with a benchmark spike; 92, 93, 95 and 97 open with a characterisation (97 also with a madge verdict); 94 and 96 are standard patterns** (SUMMARY "Research Flags").

**Decisions** (`_WAVE17-CONTEXT.md`, all locked):

| Decision | Phase | What it fixes |
|----------|-------|---------------|
| D1 | all | All eight review candidates become phases (owner, 2026-11-27) |
| D2 | all | Research run; `.planning/research/` is this wave's research (owner) |
| D3 | all | Order 92 → 99, strictly serial, in the review's rank: 92 before 95 (both touch `GatesFeed.ts`; SUMMARY corrects this to head vs body); 97 before 98 (three shared files); 99 last (it edits files 93 and 95 settle) |
| D4 | all | Branch `arch-wave-17` off `main` at `866622ef`; no merge, no push, no release |
| D5 | 98 | Opens with a benchmark spike against `pnpm bench`; AGENTS.md §5's traced port reads and ADR-QD-203's benchmark gate stand unless the spike's measurement and an ADR say otherwise; closing as a recorded rejection (ADR + CCR, no code change) is an acceptable outcome |
| D6 | all | Every other choice is decided at its phase's discuss step under the standing instruction (a breaking change is fine with a **Breaking** changeset and an upgrade-guide entry) |

**Grey areas each phase's discuss step decides** (researchers disagree or the spec is silent; `research/SUMMARY.md` "Where the researchers disagree" carries each recommendation):

| Phase | Decided at the discuss step |
|-------|-----------------------------|
| 92 | The golden's size (36 cells vs 96 rows; research leans to 96 because 36 cannot tell a `Read` that is empty from one that lists guards, or supplied `[]` from absent); the home of the three unions (declared in `Gates.ts`, editing only `GatesFeed.ts`'s head, or a join module importing both; never `Gates.ts` importing `GatesFeed.ts`, which cycles even as `import type`); where the "unsampled" fold is exported from (`Gates.ts`, never the feed's own predicate, which also cycles) |
| 93 | A full closed union per side with `HydrationEvent = A \| B \| C` (the owner's closed-union preference) vs deriving each side with `Extract`/`Exclude` over the old union; a standing house-style rule vs a phase-script scan for "only the engine calls the planners" (the scan is the cheap default; a standing rule is a new budget with its own table row); whether `HydrationEngine.ts` joins `stryker.react.mjs` |
| 94 | None expected (acyclicity is measured, the move list is complete) |
| 95 | Reusing `sameFields` on the poll cadence (reconcilable: a store helper that takes the parts and constructs the snapshot only on change, with the cost stated in the ADR, after measuring `show` per sample) |
| 96 | Whether `grouped` moves with `wraps` (one closed record in `GateWriter.ts`, or `wraps` beside `GateKind` with `grouped`, a hook fact only `useGate.ts` reads, left where it is) |
| 97 | The acted twin's scope (`ActedMatch.ts`: research leans to include, as a second sub-plan once the signature row is green, held to no survivors; if out, the ADR says why one third reader is fixed and the other left); where the row lives and its exported names (outcome types, `isHeld` vs a purpose-named export, the judgement rename); the final api-surface count (943 to about 945, range 942 to 946) |
| 98 | The spike's scope: a full spike with a new `HasCustom` workload and an ADR, vs the slice only with a recorded rejection of the full unification and a sanity A/B (research: run the full spike small, expect a rejection, land the slice); whether `Effect.withSpan` carries the span attributes and stack frames `Effect.fn` does (unverified) |
| 99 | The four sub-plans' order (research: 99c, 99b, 99a, 99d); delete vs enforce `SIGNALS`' unread `resolved` (all three researchers lean to delete; the rejected option is recorded); the home of `HydrationSeedLookup` (`SeededQuestion.ts` beside `SeedSlot`, or the engine's private types) |

**Every phase** carries the seven cross-cutting requirements (WX-01..07): `pnpm check:pr < /dev/null` green at the end of each phase; its ADR (or "Unused" in its CCR row), CCR, BEH/INV and traceability records using only its reserved numbers, never `node scripts/next-id.mjs`; `spec/overview.md` names every added export and drops every removed one (gate 13), and gate 14 probes every changed public signature; no new `as`, `!`, `any`, `switch`, `Effect.fnUntraced`, `async`/`await` in src, ambient `console`/`process.env`/clock, `Record<string, unknown>`, `// Stryker disable` or module-scope `let`, and a budget changes only together with its AGENTS.md table in one commit; coverage held (core at least 95 percent, the others at least 90) and the Stryker score of every touched file re-taken per phase in `NN-mutation-base.json` at the phase base and at close with the same invocation (a `RENAMED` map for folds), a drop closed with a test and never re-baselined, unmeasured files listed per phase; a characterisation or regression test written on the phase base before any behaviour change (RED for a change, green for preserved behaviour) and every new check shown failing once, with its scratch variant and failing text recorded, every move recording its `pnpm circular` verdict; no D-numbers, plan-local ids or phase numbers in shipped source, test titles or BDD scenarios, and nothing released, published, pushed or merged. House rules, verify-command hygiene and the Stryker procedure are in `.planning/phases/_SHARED-CONTEXT.md`, overridden where `_WAVE17-CONTEXT.md` says so. A record's plan is the phase's last plan. Tooling carry-overs: `gsd-tools query commit` writes no co-author trailer (amend and read `%(trailers)` per phase close); zsh `grep` is an alias, so use `bash -c` or `/usr/bin/grep`; never `git add -A` (untracked `*-REVIEW*.iter*.md`, `.agents/` and `.codex/`); `spec-revise.mjs` needs `--date`; every line number in this wave is against `866622ef` and must be re-read at each phase base, with phase scripts taking ranges from `git diff <phase-base>`.

**Soft edges** (from `_WAVE17-CONTEXT.md`, `research/SUMMARY.md` and the files each phase edits; serial order covers all of them):

| Edge | Strength | Reason |
|------|----------|--------|
| 92 → 95 | soft | 92 produces the consumer shape 95 builds on; both can touch `GatesFeed.ts`, 92 only its head (and only if the unions move into `Gates.ts`), 95 its body, which is why 95 does `GatesFeed.ts` last |
| 93 → 99 | hard | 99's hydration-vocabulary move edits `HydrationEvent.ts`, `HydrationEngine.ts` and `SeededQuestion.ts`, which 93 settles |
| 95 → 99 | hard | 99's pre-build placeholders edit `DiagnosticsFeed.ts`, `TimelineFeed.ts` and `ExternalStore.ts`, which 95 settles |
| 97 → 98 | hard | three shared files (`PortAccess.ts`, `SignatureHistory.ts`, `Walk.ts`); the post-97 `askSignature` is the raw port answer, and 98's bench base is the Phase 97 close commit |
| 94, 96 | independent | no content edge; serial order only |
| 99 last | by design | justified by 93 and 95 alone (no earlier phase edits `StoppedBox.tsx`, and 92-98 do not edit `DeveloperSignals.ts`) |
| all → close | re-verify | 99 makes Phases 93, 95 and 96 stale; its last plan re-verifies them from v1.11's earlier-checks ledger |

**Numbering reserved for v1.12** (the whole block is held in the shared reservation file, `$(git rev-parse --git-common-dir)/qadi-reserved-ids.json`, set to CCR 491, ADR 212, BEH 835, INV 444 on 2026-11-27; never run `node scripts/next-id.mjs` while executing these phases, because every call writes a reservation; name an unused reservation "Unused:" in the phase's CCR row; an amendment of an existing ADR leaves its new ADR number unused and says so; pass `--date 2026-11-27`, or the real date of the edit, to `spec-revise`). Next free on `866622ef`: ADR-QD-205, CCR-QD-484, BEH-QD-796, INV-QD-429. Highest ARCH is ARCH-138; ARCH ids below 139 are never reused. ADR Document IDs equal the file number (gate 10).

| Phase | ARCH | ADR-QD | CCR-QD | BEH-QD | INV-QD |
|---|---|---|---|---|---|
| 92 | 139 | 205 | 484 | 796–800 | 429–430 |
| 93 | 140 | 206 | 485 | 801–805 | 431–432 |
| 94 | 141 | 207 | 486 | 806–810 | 433–434 |
| 95 | 142 | 208 | 487 | 811–815 | 435–436 |
| 96 | 143 | 209 | 488 | 816–820 | 437–438 |
| 97 | 144 | 210 | 489 | 821–825 | 439–440 |
| 98 | 145 | 211 | 490 | 826–830 | 441–442 |
| 99 | 146 | 212 | 491 | 831–835 | 443–444 |

**Out of scope** (recorded, not planned): a shared helper for the two envelope decodes (`SinkCodec`, `AuditEntry`; ADR-QD-170 makes each state its own unknown-keys policy); moving `scopedCall`/`readScoped` (ADR-QD-203, benchmark-gated and settled; Phase 98 keeps it as the inner route); merging `AuditPortReply` with core's `PortReply` (two vocabularies on purpose, ADR-QD-126); merging `RegistryLease`/`RegistryOwner` (ADR-QD-199); reducing `PAYLOAD_PRODUCERS`/`PAYLOAD_REASONS` (ADR-QD-183 D4); collapsing the `hydrateDecisions → atoms.hydrate → hydrateWith` hop (it keeps the seed slot private, ADR-QD-039/080); a shared child-walk driver for Walk/Predicate (ADR-QD-073); upgrading any dependency; formatting with `oxfmt` (AGENTS.md §17); merge, release or publish. Carried forward as future work: aligning `@qadi/react`'s swallowing gate registry with ADR-QD-177's rethrow contract; structural (deep) identity for feed inputs; exporting the lens session from `@qadi/devtools`' barrel; the upstream `@effect/atom-react` `RegistryProvider`, which has the same dispose-in-cleanup shape as the defect v1.10 Phase 82 fixed; `QadiProvider`'s three instrumentation decisions, testable only by rendering; the generic `QuestionBook`'s error message naming `makeQadiAtoms: maxTrackedQuestions`.

### Phases

- [x] **Phase 92: The gates join reads the feed's closed unions** - `joinQuestions` takes the feed's snapshot and decides each read with an exhaustive matcher, so `JoinInput` and its "failed wins" precedence go, the impossible registry-guards-and-failure state cannot be written, and "unsampled" is stated once (ARCH-139, devtools; opens with a golden over the full input space) (completed 2026-11-27)
- [x] **Phase 93: Hydration is tested through its plan** - Each side has its own closed event union and a required hook, so a wrong-side event fails to compile; the planners are the package-private test surface and events are asserted as values, with one conformance table per side keeping the counter side (ARCH-140, react) (completed 2026-11-27)
- [x] **Phase 94: The audit files that dodge a cycle fold into their owners** - The codec-made mark becomes module-private to `AuditEntry.ts`, `RowsRefusalCases` moves beside `HostBatch`'s builder and `unwrittenRow` into `AuditWriteOutcome.ts`, each fold proven acyclic by `pnpm circular` (ARCH-141, audit) (completed 2026-11-27)
- [x] **Phase 95: The configure prologue owns the held input** - `makeConfigure` owns the held cell and the closed guard, "an unchanged two-field snapshot publishes nothing" reuses `ExternalStore`'s `sameFields`, and `GatesFeed`'s two failure-key memos are one helper (ARCH-142, devtools) (completed 2026-11-28)
- [x] **Phase 96: Gate-kind facts live beside `GateKind`** - One closed React-free record keyed by `GateKind`, `GateIdentity.wraps` derived from `kind` and no longer stored or compared, and the unreachable "only wraps changed" rows gone (ARCH-143, react) (completed 2026-11-28)
- [x] **Phase 97: The signature answer goes into the one verdict row** - The row takes `(leaf, signatures)`, `SignatureAnswer` stops being a pass-through, and core's fixture judgements hand devtools' `Remedies` the row's outcome, so nothing outside the row decides "held" (ARCH-144, core + devtools; Breaking) (completed 2026-11-28)
- [x] **Phase 98: One leaf read keyed by leaf tag** - A benchmark spike decides whether one description-derived read replaces the per-port reads (a recorded rejection is an acceptable outcome), and the missing-resource name is stated once per port either way (ARCH-145, core; opens with a spike) (completed 2026-11-29)
- [x] **Phase 99: The review's small finds** - Pre-build snapshots stated once by each feed, the hydration vocabulary moved into `HydrationEvent.ts`, `SIGNALS`' unread `resolved` resolved, and `StoppedBox`'s copy joined to its table (ARCH-146, devtools + react) (completed 2026-11-30)

### Phase Details

### Phase 92: The gates join reads the feed's closed unions

**Goal**: The questions join reads the gates feed's closed unions directly, so the join's input cannot express the impossible "registry guards and registry failure together" state, no "failed wins" precedence is re-checked, and the "unsampled" rule is stated once.
**Live defect**: no.
**Breaking**: no (`@qadi/devtools`; `joinQuestions` is not exported and `RegistryRead`, `AskedRead` and `GatesSnapshot` keep their shape; the changeset follows the wave's policy, expected a patch with "No export changes"). Amends ADR-QD-162 or ADR-QD-169 D6-7 if no new ADR.
**Depends on**: Nothing in v1.12 (first phase; serial order).
**Requirements**: GJOIN-01, GJOIN-02, GJOIN-03, GJOIN-04, GJOIN-05. Cross-cutting: WX-01, WX-02, WX-03, WX-04, WX-05, WX-06, WX-07
**Packages**: `@qadi/devtools` (`model/Gates.ts`, `model/DockModel.ts`, `model/GatesFeed.ts` only if the unions move into `Gates.ts` and then only its head, `Gates.test.ts`, a `Gates.tst.ts` pin, `Lens.adapter.test.tsx`, `Lens.questions.characterisation.test.tsx`, `spec/behaviors`, `spec/overview.md`, a changeset per the policy)
**Records**: ARCH-139; ADR-QD-205 (new, or ADR-QD-162/169 amended and 205 named unused); CCR-QD-484; BEH-QD-796 to 800; INV-QD-429 to 430 (INV-QD-343, 357 and 358 restated)
**Evidence** (`research/SUMMARY.md`, at `866622ef`): `GatesFeed.ts:69-72` already produces the closed unions `RegistryRead` (`Unwatched | Read | Failed`) and `AskedRead` (`Unhanded | Read | Failed`) inside `GatesSnapshot`. `DockModel.ts` ≈264-310 holds `registryInput` and `askedInput` (two `Match.type` projections into optional fields), `JoinKey { feed, supplied, unsampled }` and `joinInputOf`; `Gates.ts` ≈305-372 holds `JoinInput` (`gates?`, `failed?`, "when set it wins"), `questionsViewOf`, `gatesViewOf` and `joinQuestions`, which re-checks `input.failed === undefined` twice. `Gates.test.ts` has 19 `joinQuestions(` calls (21 references), with two more calls in each of `Lens.adapter.test.tsx` and `Lens.questions.characterisation.test.tsx`; `surface.tst.ts:176` pins `joinQuestions` as not exported. madge: `Gates.ts` importing `GatesFeed.ts` closes a cycle (`Gates > GatesFeed`, `Diagnostics > Gates > GatesFeed`) even as `import type`, and `Gates.ts` calling `isUnsampled` from `DiagnosticsFeed.ts` cycles too (read, not run); the unions declared in `Gates.ts` is clean.

**Success Criteria** (what must be TRUE):
  1. A golden written on the phase base is green there and after: it pins `joinQuestions`' output for every combination of registry read, asked read, supplied questions and unsampled, separating a registry `Read` that is empty from one that lists guards and supplied `[]` from absent, and asserting both views' tags, the row count, each row's `asking` and the `instances` identity; a second base test pins that a `Starting → Live` status flip with supplied questions publishes nothing (GJOIN-01).
  2. `joinQuestions` takes the feed's snapshot (with the supplied questions and the folded unsampled flag) and decides `RegistryRead` and `AskedRead` with exhaustive module-scope matchers, and `registryInput`, `askedInput`, `joinInputOf` and the optional-field `JoinInput` with its "failed wins" precedence are gone (GJOIN-02).
  3. The state "registry guards and registry failure together" cannot be written: the `Gates.test.ts` row that builds it is now a type pin that it does not compile, its sibling failure rows keep their meaning as `RegistryRead.Failed` rows, and "unsampled matters only with nothing supplied, and withholds the thunk's read but not its failure" is stated once (GJOIN-03).
  4. `pnpm circular` stays clean (the join never imports `GatesFeed.ts` from `Gates.ts`, nor the feed's own unsampled predicate), the chosen home of the unions is recorded with its madge verdict, and the `DockModel` derived-store key keeps no optional field and the same snapshot reference when nothing moved (GJOIN-04).
  5. ADR-QD-205 (or ADR-QD-162 and 169 amended with 205 named unused), INV-QD-343, 357 and 358, the affected BEH entries, the overview rows and the named-barrel groups move together (GJOIN-05).

**Planning notes**: Research flag (light): plan 1 is the golden written green on the base function plus the status-flip recompute-count test, with a scratch-clone madge verdict on the chosen home (`/gsd-plan-phase --research-phase 92`). The discuss step decides the golden's size, the unions' home and where the unsampled fold is exported from (grey-area table); 92 may not touch `GatesFeed.ts`'s body, which 95 owns. Constraints that are findings: the precedence is questions read, then thunk failure, then unsampled, then absent; `AskedRead.Read` is withheld while unsampled but `Failed` is not; a supplied list makes both moot; `JoinKey` keeps `{feed, supplied, unsampled}` with `unsampled` already reduced (a raw status in the key recomputes on every flip); no field is added to the public `Failed` members; the join does not move into `GatesFeed.ts` (ADR-QD-162/169, INV-QD-343/357); moving the unions regroups barrel lines and needs a hand edit of the `spec/overview.md` `Source` cell (gate 13 does not check them). Stryker: `stryker.devtools.mjs` measures `Gates.ts` and `DockModel.ts` (score 1 since v1.8); a new join module, if any, has no base and is held to no `Survived` and no `NoCoverage`.
**Plans**: 16/16 plans complete

Plans:
- [x] 92-01 (W1): Tracer: measure the phase base end to end — phase_base, the scorer, the mutation base of the three model files, the coverage base and the built surface base.
- [x] 92-02 (W2): The phase check with every mode the later plans verify with, and its self-test.
- [x] 92-03 (W3): The three madge probes on scratch, and every kept mode of the phase check seen failing.
- [x] 92-04 (W4): The earlier-phase checks (85 to 91) against a ledger measured at phase_base.
- [x] 92-05 (W5): Every computed row of the earlier-phase checks rehearsed on a planted clone, and the script seen failing.
- [x] 92-06 (W6): The 96-cell golden of the join's inputs, green on the base.
- [x] 92-07 (W7): The status-flip quiet row, and it and the golden seen failing.
- [x] 92-08 (W8): Move the two reads and the snapshot into `Gates.ts` and regroup the barrel, with the madge verdict and surface compare.
- [x] 92-09 (W9): The join pin's RED, then the join reads the two reads through two matchers over the folded input; the dock model keyed by the fold; every call site moved.
- [x] 92-10 (W10): The rewrite's madge verdict, the rows ledger and the join's five variants.
- [x] 92-11 (W11): Type pins for the two impossible input states, the budget and AGENTS.md rows, the surface pins.
- [x] 92-12 (W12): ADR-QD-205, its index entry, the CCR-QD-484 row, and dated pointers on ADR-QD-162, 169, 185 and 198.
- [x] 92-13 (W13): BEH-QD-796 to 800, INV-QD-429 and 430, the restated invariants and their traceability.
- [x] 92-14 (W14): The overview Source cells, the completed CCR-QD-484 row, the devtools patch changeset.
- [x] 92-15 (W15): Mutation and coverage close against the base.
- [x] 92-16 (W16): Earlier-checks reconcile, `pnpm check:pr`, and the phase close.

**UI hint**: no (the questions panel renders the same rows; only where the join's input is decided moves)

### Phase 93: Hydration is tested through its plan

**Goal**: Hydration's rules are tested through its two pure plans: each side has its own closed event union and a required hook, so an event from the wrong side fails to compile, the planners are the package-private test surface with events asserted as values, and the counter side keeps one conformance table per side.
**Live defect**: no.
**Breaking**: no (`@qadi/react`; `dehydrateDecisions` and `hydrateDecisions` stay public, and `dehydrateWith`, the planners, `HydrationEvent` and `HydrationHooks` are not in the barrel; the changeset follows the wave's policy, expected a patch). Reopens ADR-QD-078 by amendment and keeps ADR-QD-183's buckets.
**Depends on**: Phase 92 (serial order only; `@qadi/react` and `@qadi/devtools` share no source). Phase 99 depends on this phase's settled files.
**Requirements**: HPLAN-01, HPLAN-02, HPLAN-03, HPLAN-04, HPLAN-05. Cross-cutting: WX-01, WX-02, WX-03, WX-04, WX-05, WX-06, WX-07
**Packages**: `@qadi/react` (`HydrationEngine.ts`, `HydrationEvent.ts`, `SeededQuestion.ts`, the `Hydration*` tests and `.tst` files, `DeveloperSignalReporters.test.tsx`, `stryker.react.mjs` if the discuss step adds the engine, `spec/behaviors`, a changeset per the policy)
**Records**: ARCH-140; ADR-QD-206 (new; ADR-QD-078 amended, ADR-QD-183's buckets kept); CCR-QD-485; BEH-QD-801 to 805; INV-QD-431 to 432 (INV-QD-045, 385 and 386 restated)
**Evidence** (`research/SUMMARY.md`, at `866622ef`): `HydrationEngine.ts` `planDehydration` (`:437-440`) returns `{ payload, events }` and `planHydration` (`:590-603`) returns `HydrationPlan { initialValues, events }`, both private and typed over the full `ReadonlyArray<HydrationEvent>`, so a wrong-side event compiles, is counted and is never reported. `dehydrateWith` (`:488`) is the same function as the public `dehydrateDecisions` under a second name (three test files import it: `HydrationDropEvents.test.ts:37`, `HydrationEngine.test.ts:22`, `HydrationSeedFields.test.ts:29`), and `hydrateWith` is at `:706`. `HydrationEvent.ts:134` has `Rechecked`, emitted by `SeededQuestion.ts:231` and by no plan, so there are three event sides and three hooks (`leftOut`, `dropped`, `mismatch`), not two. There are 13 `Hydration*` test files (10 `.test.ts(x)` and 3 `.tst.ts`, 4,445 lines); only four read metric deltas of the default registry, plus `DeveloperSignalReporters.test.tsx:162`.

**Success Criteria** (what must be TRUE):
  1. Each side's events form a full closed union (dehydrate, hydrate, and the re-check side `SeededQuestion` emits) and each side's emitter takes a required hook slot, so an event from another side fails to compile, pinned with `not.toBeAssignableTo` under both tstyche passes (HPLAN-01).
  2. `planDehydration` (`{ payload, events }`) and `planHydration` (`{ initialValues, events }`) are exported from `HydrationEngine.ts` for tests and stay unreachable through the barrel and the `exports` map, and a scan proves only the engine calls them in `src`; ADR-QD-078's "private so a second caller can't skip the report" is amended, not weakened (HPLAN-02).
  3. Tests assert plan events as values, and one conformance table per side keeps the counter side, read as deltas of the default metric registry (never a fresh `MetricRegistry`), including an emission-order row ("counted before announced") and a throwing-reporter row, each shown failing once by a scratch variant (HPLAN-03).
  4. The internal `dehydrateWith` is deleted and its three test importers retarget; the public `dehydrateDecisions`, its TSDoc contract and its `reporterFor` entry stay, and `hydrateWith` stays distinct from `hydrateDecisions` (HPLAN-04).
  5. ADR-QD-206 records the phase (ADR-QD-078 amended, ADR-QD-183's buckets kept), INV-QD-045, 385 and 386, the affected BEH entries and traceability move with it, and whether `HydrationEngine.ts` joins `stryker.react.mjs` is decided and recorded (HPLAN-05).

**Planning notes**: Research flag (moderate): plan 1 is a characterisation, the planner events mirrored as value assertions green on the unchanged planners plus the counter conformance tables. The discuss step decides the closed-union shape (a full union per side, per the owner's closed-union preference), a phase-script scan vs a standing house-style rule for "only the engine calls the planners", and whether `HydrationEngine.ts` joins the Stryker config (it costs run time and lowers the floor on a 777-line file). Constraints that are findings: a "required" hook is still `| undefined`, so pin that every tag of a side reaches its slot; a hydrate-side set must not claim `Rechecked`; read deltas only, never a fresh `MetricRegistry`, and no `it.concurrent`; no metric re-declaration or id literal in tests (`METRIC_ID_LITERAL_BUDGET` rows in `HydrationMetrics.test.ts` stay); `HydrationCounts.test.ts` and `HydrationEvent.test.ts` keep the counter side and kill `HydrationEvent.ts` mutants, so they stay intact; scratch variants for the conformance rows: drop one `updateUnsafe`, swap `Math.max(1, entries.length)`, announce before counting; `hydrateDecisions → atoms.hydrate → hydrateWith` is untouched (ADR-QD-039/080); the BDD `hydration-counts` feature imports only the public barrel. The planners do not move to a new `HydrationPlan.ts`, which would need the engine-private `HydrationSeedLookup`. Stryker: `stryker.react.mjs` covers six files and `HydrationEvent.ts` is among them; `HydrationEngine.ts` and `SeededQuestion.ts` are unmeasured, so list them and prove them with scratch variants.
**Plans**: 18/18 plans complete
- [x] 93-01-PLAN.md
- [x] 93-02-PLAN.md
- [x] 93-03-PLAN.md
- [x] 93-04-PLAN.md
- [x] 93-05-PLAN.md
- [x] 93-06-PLAN.md
- [x] 93-07-PLAN.md
- [x] 93-08-PLAN.md
- [x] 93-09-PLAN.md
- [x] 93-10-PLAN.md
- [x] 93-11-PLAN.md
- [x] 93-12-PLAN.md
- [x] 93-13-PLAN.md
- [x] 93-14-PLAN.md
- [x] 93-15-PLAN.md
- [x] 93-16-PLAN.md
- [x] 93-17-PLAN.md
- [x] 93-18-PLAN.md

**UI hint**: no (library behaviour only; no markup changes)

### Phase 94: The audit files that dodge a cycle fold into their owners

**Goal**: The two audit files that exist only to dodge an import cycle (`CodecMade.ts`, `UnwrittenRow.ts`) fold into the modules that own their concepts, with the codec-made mark module-private to `AuditEntry.ts` and one guard narrowing to `AuditEntry`, each fold proven acyclic.
**Live defect**: no.
**Breaking**: no (`@qadi/audit`; neither deleted file was ever in the barrel and the public surface is identical per `surface-diff`; the changeset follows the wave's policy, expected a patch). Amends ADR-QD-161 D3, ADR-QD-190 and ADR-QD-202 D1.
**Depends on**: Phase 93 (serial order only; independent of every other phase).
**Requirements**: AFOLD-01, AFOLD-02, AFOLD-03, AFOLD-04, AFOLD-05. Cross-cutting: WX-01, WX-02, WX-03, WX-04, WX-05, WX-06, WX-07
**Packages**: `@qadi/audit` (`AuditEntry.ts`, `HostBatch.ts`, `AuditWriteOutcome.ts`, `AuditWriteReport.ts`, `ArchiveFacts.ts`, `Retention.ts`, `AuditArchive.ts` comments, the deleted `CodecMade.ts` and `UnwrittenRow.ts`, `HostBatch.tst.ts`, `UnwrittenRow.tst.ts`, `spec/invariants.md`, `spec/traceability.md`, `spec/behaviors/33-audit-pipeline.md`, a changeset per the policy)
**Records**: ARCH-141; ADR-QD-207 (new, or the existing ADRs amended and 207 named unused); CCR-QD-486; BEH-QD-806 to 810; INV-QD-433 to 434 (ADR-QD-204's fold table gains the rows)
**Evidence** (`research/SUMMARY.md`, at `866622ef`): `CodecMade.ts` (59 lines) exports `markCodecMade`, the `RowsRefusalCases` type and `isCodecMade`; `HostBatch.ts:75` `isCodecMadeRow` is a second guard because `CodecMade.ts` cannot name `AuditEntry`, and `HostBatch.ts:23-31` holds `NowRefusalCases` and the `RowsRefusalCases` constructors. `RowsRefusalCases` is imported by `ArchiveFacts.ts:36`, `Retention.ts:29` and `test/HostBatch.tst.ts:16`. `UnwrittenRow.ts` (40 lines) restates `UnwrittenStaging`'s three tags as `UnwrittenTag`; `AuditWriteReport.ts` imports from it and from `AuditWriteOutcome.ts`. madge: the folded graph is clean (22 files, only edges removed). Spec cells to re-point: `invariants.md` 3391, 4046, 4629, 4641, 4956; `traceability.md` 273, 321, 322, 925; `behaviors/33-audit-pipeline.md` 669, 1225, 1291, 1329.

**Success Criteria** (what must be TRUE):
  1. The foreign-row characterisations stay green and unedited across the phase, with rows for `Object.create(AuditEntry.prototype)` and `structuredClone(row)` added on the base if absent (AFOLD-01).
  2. The codec-made mark is private to `AuditEntry.ts` (a `const` `WeakSet`, membership by `has`, never `instanceof`, no `let`, no `globalThis`), `markCodecMade` is not exported, one exported guard narrows to `AuditEntry`, and `HostBatch.ts`'s second guard `isCodecMadeRow` is gone; a scratch variant swapping `has` for `instanceof` turns a test red (AFOLD-02).
  3. `RowsRefusalCases` sits beside `NowRefusalCases` in `HostBatch.ts` with its importers re-pointed; `unwrittenRow`, `UnwrittenRow` and `LostWord` live in `AuditWriteOutcome.ts` over the real `UnwrittenStaging` and `UnwrittenTag` is deleted; `CodecMade.ts` and `UnwrittenRow.ts` no longer exist (AFOLD-03).
  4. Each fold is its own commit with `pnpm circular` clean, `pnpm build` and gate 14 green and the public surface identical (`surface-diff`), and the `UnwrittenRow` type pin fails if the parameter widens to `{ _tag: string }` (AFOLD-04).
  5. ADR-QD-207 (or the existing ADRs amended with 207 named unused) records the folds, ADR-QD-161 D3, ADR-QD-190 and ADR-QD-202 D1 are amended, ADR-QD-204's fold table gains the rows, and every spec cell and code comment naming a deleted file is re-pointed (AFOLD-05).

**Planning notes**: Standard patterns (skip research-phase): acyclicity is measured, so the work is spec re-pointing and holding the mutation score. Plan order: the foreign-row characterisation on the base, then each fold as its own commit (the mark into `AuditEntry.ts`; `RowsRefusalCases`; `unwrittenRow` with `LostWord`), with `pnpm circular`, `pnpm build` and `pnpm spec:package` after each, then the records. Constraints that are findings: the guard is `WeakSet.has` identity membership and never `instanceof`; the one-copy-per-loaded-module limit is stated once, beside the `WeakSet`; leave no type re-export behind (INV-QD-427); keep the `LostWord`-equals-`LostLabel["staging"]` row; `AuditWriteOutcome.tst.ts` keeps its 3 callable pins; a file rename edits `traceability.md` and the callable-pin table together; `.d.ts` naming (TS2883) and gate 14 check 3c apply to every fold. Stryker: `stryker.audit.mjs` measures every touched file; deleted-file mutants vanish under the removed-mutant rule, a new open mutant never passes, and the one static mutant of `CodecMade.ts` that ADR-QD-202 killed by hand must have its kill moved to `AuditEntry.ts`.
**Plans**: 22/22 plans complete
**Wave 1**
- [x] 94-01-PLAN.md — the phase base: the scorer and the mutation base over the nine touched audit files

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 94-02-PLAN.md — the coverage base, the built public surface and the base madge count

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 94-03-PLAN.md — the phase check `94-check.mjs`: its shared modes with their self-test, and the evidence file

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 94-04-PLAN.md — the phase check's phase modes: fold, rows, records and close, each planted in the self-test

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 94-05-PLAN.md — the base titles of the five touched test files, and every shared mode seen failing

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 94-06-PLAN.md — every phase mode seen failing on a scratch clone

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 94-07-PLAN.md — the three folds measured cumulatively on a clone of the base (`94-FOLDS.md` born)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 94-08-PLAN.md — Phases 85 to 92's earlier checks ported and ledgered at the base

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 94-09-PLAN.md — Phase 93's checks added to the earlier checks

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 94-10-PLAN.md — every predicted ledger move rehearsed, and the earlier checks seen failing

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 94-11-PLAN.md — a row's prototype, its imitation and its structured clone refused by all five readers, on the base

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 94-12-PLAN.md — fold 1: `RowsRefusalCases` beside `NowRefusalCases` in `HostBatch.ts`, with its proof

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 94-13-PLAN.md — fold 2: the codec-made record and its one guard in `AuditEntry.ts`, `CodecMade.ts` deleted, with its proof

**Wave 14** *(blocked on Wave 13 completion)*
- [x] 94-14-PLAN.md — the codec-made guard seen refusing each weakening at its new home

**Wave 15** *(blocked on Wave 14 completion)*
- [x] 94-15-PLAN.md — fold 3: the unwritten row over `UnwrittenStaging` in `AuditWriteOutcome.ts`, `UnwrittenRow.ts` deleted, with its proof

**Wave 16** *(blocked on Wave 15 completion)*
- [x] 94-16-PLAN.md — the unwritten row's identity pin and the phase check's full stages seen failing

**Wave 17** *(blocked on Wave 16 completion)*
- [x] 94-17-PLAN.md — the audit patch changeset, and the surface shown unchanged

**Wave 18** *(blocked on Wave 17 completion)*
- [x] 94-18-PLAN.md — ADR-QD-207 and the dated notes on ADR-QD-161, ADR-QD-190, ADR-QD-202 and ADR-QD-204

**Wave 19** *(blocked on Wave 18 completion)*
- [x] 94-19-PLAN.md — the behaviours, invariants and traceability restated where the record and the row live

**Wave 20** *(blocked on Wave 19 completion)*
- [x] 94-20-PLAN.md — the mutation close with the static mutants run by hand, and the optional kill commit

**Wave 21** *(blocked on Wave 20 completion)*
- [x] 94-21-PLAN.md — the coverage close, and the earlier-checks reconcile against the landed commits

**Wave 22** *(blocked on Wave 21 completion)*
- [x] 94-22-PLAN.md — `pnpm check:pr`, the earlier checks, and `94-check.mjs close`

**Cross-cutting constraints:** <!-- gsd:generated -->
- No scratch file is left: `scratch-clean --check` passes at the end of the plan (D-01)
- WX-06 adjacency: each failing block names the one edit that made its mode fail, and the same mode passes on the tree without the edit, so the failure is the edit's (D-03)

**UI hint**: no (library internals only)

### Phase 95: The configure prologue owns the held input

**Goal**: `makeConfigure` owns the held input cell and the closed guard, so the three feeds' `held` and `hold` copies go, and the two remaining restated rules (an unchanged two-field snapshot publishes nothing; keep the previous failure value while its key is the same) are each stated once.
**Live defect**: no.
**Breaking**: no (`@qadi/devtools`; the prologue is package-private and no `key` is added to the public `Failed` members; the changeset follows the wave's policy, expected a patch). Amends ADR-QD-192 D2 and ADR-QD-200 D4.
**Depends on**: Phase 94 (serial order); content edge to Phase 92 (soft: `GatesFeed.ts` head vs body). Phase 99 depends on this phase's settled files.
**Requirements**: CPRO-01, CPRO-02, CPRO-03, CPRO-04, CPRO-05. Cross-cutting: WX-01, WX-02, WX-03, WX-04, WX-05, WX-06, WX-07
**Packages**: `@qadi/devtools` (`model/ConfigurePrologue.ts`, `model/ExternalStore.ts`, `model/TimelineFeed.ts`, `model/DiagnosticsFeed.ts`, `model/GatesFeed.ts`, `ConfigurePrologue.test.ts`, `ConfigureRule.test.ts`, `ConfigureInputs.tst.ts`, `spec/behaviors`, a changeset per the policy)
**Records**: ARCH-142; ADR-QD-208 (new; ADR-QD-192 D2 and ADR-QD-200 D4 amended); CCR-QD-487; BEH-QD-811 to 815; INV-QD-435 to 436 (INV-QD-403, 404, 419 and 420 restated)
**Evidence** (`research/SUMMARY.md`, at `866622ef`): `ConfigurePrologue.ts` `makeConfigure` takes five callbacks plus `steps` and its body is about five lines; `ConfigurePrologue.test.ts` (161 lines) pins the call order of `held`, `same` and `hold`. `held: () => held`, `hold: (wanted) => { held = wanted; }` and `closed: runs.closed` are restated at `TimelineFeed.ts` ≈190-199, `DiagnosticsFeed.ts` ≈208-218 and `GatesFeed.ts` ≈281-291. "An unchanged two-field snapshot publishes nothing" is hand-written in `DiagnosticsFeed.show` ≈179-183 and `GatesFeed.publish` ≈223-227 while `ExternalStore.ts` ≈153 `sameFields` already states it; `GatesFeed.readRegistry` and `readAsked` ≈180-221 repeat "keep the previous value when the failure key is the same" with two key variables.

**Success Criteria** (what must be TRUE):
  1. The three feeds' configure tests stay green and unedited as the net, and a base test pins that the held input is written before the steps run (a configure nested in a step decides), shown failing by a scratch variant that writes it after (CPRO-01).
  2. `makeConfigure` owns the held cell and the closed guard and exposes a `held()` reader, its rule shrinks to the facts each feed really varies (initial, completion, sameness) with the gates feed keeping its failed-watch retry as its own sameness callback, the three `let held` copies and `hold` setters are gone, and `ConfigurePrologue.test.ts` tests behaviour rather than callback order (CPRO-02).
  3. "An unchanged two-field snapshot publishes nothing" is stated once in `ExternalStore` and used by `DiagnosticsFeed.show` and `GatesFeed.publish`, comparing parts and constructing the snapshot only on change, with its cost on the poll cadence stated in the ADR (CPRO-03).
  4. `GatesFeed`'s two failure-key memos are one helper that compares the failure key (never the per-throw `reason`) and keeps the previous reference, tested over both sources × {same twice, different, failure then success then the same failure, throwing `name` getter}; no `key` is added to the public `Failed` members and the cadence fork stays before publish (CPRO-04).
  5. ADR-QD-208 records the phase, ADR-QD-192 D2 and ADR-QD-200 D4 are amended, and INV-QD-403, 404, 419 and 420 and the affected BEH entries move with it (CPRO-05).

**Planning notes**: Research flag (light): plan 1 is two new pins on the base (a nested configure reads the newer held value; a configure after close reads and holds nothing) and the failure-memo table, plus measuring `show` per poll sample if `sameFields` is reused. The discuss step decides the `sameFields` reuse (reconcilable: a store helper over the parts that constructs only on change, plus the ADR statement). Constraints that are findings: write-before-steps is preserved, with the prologue writing the cell between `same` and the steps; the gates `same` keeps `sameFields(a, b) && watchFailure === undefined` as a callback and diagnostics keeps `sameFieldsOrAbsent`; feeds still read `held` outside `configure` through the reader; the run's finalizer is not reordered; compare the failure key, never `reason`; the memo is cleared each read, so failure → success → the same failure publishes again; `sameFields` allocates (`Object.entries` and a `Map`), so say so in the ADR; the cadence fork stays in `GatesFeed` (ADR-QD-200 D4, BEH-QD-733); `DockModel.configure` is untouched (seven steps, ADR-QD-191/194); no deep equality. Do `GatesFeed.ts` last inside the phase. Stryker: `stryker.devtools.mjs` measures `ConfigurePrologue.ts`, `ExternalStore.ts` and the three feeds.
**Plans**: 21/21 plans complete (sequential: one plan per wave, executed on the main tree)

Plans:
**Wave 1**
- [x] 95-01-PLAN.md — the phase base: the scorer and the mutation base over the five touched model files

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 95-02-PLAN.md — the coverage and surface bases, and the pair writer's cost measured on a scratch clone

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 95-03-PLAN.md — the phase check's shared modes (table, trailers, stray, scratch, variants, evidence, id scans)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 95-04-PLAN.md — the phase check's net, base-pin, rows, shape, comments and proof modes

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 95-05-PLAN.md — the base titles of the two edited test files, and the shared modes seen failing

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 95-06-PLAN.md — the phase check's barrel, stryker, changesets, records and close modes, and every phase mode seen failing

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 95-07-PLAN.md — the earlier-phase checks extended to Phase 94, with the rows this phase moves keyed on its subjects

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 95-08-PLAN.md — the earlier-phase checks rehearsed on a planted clone and seen failing

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 95-09-PLAN.md — the base pins: what each feed holds after a nested or a closed configure, and each gates source's kept failure

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 95-10-PLAN.md — the base pins seen failing on the base

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 95-11-PLAN.md — `makePairWriter`, adopted by the diagnostics feed, with its seam and type pins seen failing

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 95-12-PLAN.md — the prologue owns the held cell and the closed guard; the three feeds adopt it; CP rows by behaviour

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 95-13-PLAN.md — the held-input pins seen failing across the move

**Wave 14** *(blocked on Wave 13 completion)*
- [x] 95-14-PLAN.md — the gates snapshot published through the pair writer

**Wave 15** *(blocked on Wave 14 completion)*
- [x] 95-15-PLAN.md — `makeFailureMemo`, one per gates source, with its table seen failing against it

**Wave 16** *(blocked on Wave 15 completion)*
- [x] 95-16-PLAN.md — the devtools patch changeset

**Wave 17** *(blocked on Wave 16 completion)*
- [x] 95-17-PLAN.md — ADR-QD-208 and the dated notes on the decisions it amends

**Wave 18** *(blocked on Wave 17 completion)*
- [x] 95-18-PLAN.md — BEH-QD-811 to 814, INV-QD-435 and 436, and the restated records

**Wave 19** *(blocked on Wave 18 completion)*
- [x] 95-19-PLAN.md — the mutation close and the static hand run

**Wave 20** *(blocked on Wave 19 completion)*
- [x] 95-20-PLAN.md — the coverage close and the earlier-phase ledger reconciled

**Wave 21** *(blocked on Wave 20 completion)*
- [x] 95-21-PLAN.md — the merge gate, the phase close and the trailer rule over every commit

**UI hint**: no (headless feeds only)

### Phase 96: Gate-kind facts live beside `GateKind`

**Goal**: The per-kind gate facts are one closed record keyed by `GateKind` in React-free code, and `GateIdentity.wraps` is derived from `kind` instead of stored and compared, so a fact that the kind decides cannot disagree with it and the "only `Can`/`Cannot` wrap" rule is stated once.
**Live defect**: no.
**Breaking**: no (`@qadi/react`; `GateKind` is unchanged and the table and `GateIdentity` stay private; the changeset follows the wave's policy, expected a patch). Amends ADR-QD-186 D3, ADR-QD-111 and ADR-QD-140 D3.
**Depends on**: Phase 95 (serial order only; independent of every other phase).
**Requirements**: GKIND-01, GKIND-02, GKIND-03, GKIND-04, GKIND-05. Cross-cutting: WX-01, WX-02, WX-03, WX-04, WX-05, WX-06, WX-07
**Packages**: `@qadi/react` (`GateWriter.ts`, `useGate.ts`, `GateWriter.reconcile.test.ts`, `GateWriter.reconcile.tst.ts`, `GateWriter.test.tsx`, `GateWriter.kinds.test.tsx`, `GateRegistration.characterisation.test.tsx`, `spec/behaviors` including `053-a-gate-can-be-found.md`, a changeset per the policy)
**Records**: ARCH-143; ADR-QD-209 (new, or ADR-QD-186 amended and 209 named unused); CCR-QD-488; BEH-QD-816 to 820; INV-QD-437 to 438
**Evidence** (`research/SUMMARY.md`, at `866622ef`): `GateWriter.ts` has `GateKind` ≈32, `GateIdentity.wraps` ≈308, `sameIdentity` ≈323 comparing `kind`, `atom`, `wraps` and `marker`, and `reconcile` ≈388 reading `identity.wraps`; `useGate.ts` `KIND_FACTS` ≈51-61 holds `wraps` and `grouped` per kind, `useGates` passes `wraps` twice (≈245, ≈251), and `GateInstance.element`'s doc states the "only `Can`/`Cannot`" rule a third time. `GateWriter.reconcile.test.ts` ≈52 defaults `{ kind: "useCan", wraps: false }`, rows `:135/142/150` override `wraps: true` on a non-wrapping kind and `:337/:344` pins "re-registers when only wraps changed", which is unreachable in production; `GateWriter.reconcile.tst.ts:63/75/87` pins `keyof GateIdentity`. `053-a-gate-can-be-found.md:81` also names the table. ADR-QD-140 D3 placed `KIND_FACTS` in `useGate.ts`.

**Success Criteria** (what must be TRUE):
  1. `GateWriter.kinds.test.tsx` and `GateRegistration.characterisation.test.tsx` stay green and unedited, and a `useCan → Can` kind-change row is added on the base (GKIND-01).
  2. The kind facts are one closed record keyed by `GateKind` in React-free code (whether `grouped` moves with `wraps` is decided at discuss), and a ninth kind is a compile error (no `Partial`, no default row), pinned both ways (GKIND-02).
  3. `GateIdentity.wraps` and its `sameIdentity` term are removed, `reconcile` reads the wrap fact from the kind, and the "only `Can`/`Cannot` wrap" rule is stated once (GKIND-03).
  4. Test rows that built `wraps: true` on a non-wrapping kind become `kind: "Can"` rows rather than being deleted; only the unreachable "re-registers when only wraps changed" row is deleted, with its reason in the row ledger; the `keyof GateIdentity` pin is rewritten, not deleted; expected values are literals read from nothing the code under test computes (GKIND-04).
  5. ADR-QD-209 (or ADR-QD-186 amended with 209 named unused) records the phase, ADR-QD-186 D3, ADR-QD-111 and ADR-QD-140 D3 are amended, and the affected BEH and INV entries move with it (GKIND-05).

**Planning notes**: Standard patterns (skip research-phase): one table move, one field removal, three test files. The discuss step decides whether `grouped` moves with `wraps` (one record, or `wraps` beside the type and the hook-only `grouped` left in `useGate.ts`). Constraints that are findings: keep `react` out of `GateWriter.ts` by hand (ADR-QD-140; no script enforces it); the `wraps: true` element rows must become `kind: "Can"` rows or "non-wrapping registers undefined even when the marker holds an element" passes for the wrong reason; a ninth kind must still be TS2741, so no `Partial` and no `Object.hasOwn` default; pin `keyof typeof facts` equal to `GateKind` both ways; follow `GateWriter.test.tsx:27`; no new edge (`useGate.ts → GateWriter.ts` exists). Stryker does not measure these files, so the row ledger and scratch variants are the evidence, and the phase lists them as unmeasured.
**Plans**: 19/19 plans complete (sequential: one plan per wave, executed on the main tree)

Plans:
**Wave 1**
- [x] 96-01-PLAN.md — the phase base: the scorer and the mutation base of the two gate files

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 96-02-PLAN.md — the coverage and surface bases

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 96-03-PLAN.md — the phase check's shared modes (table, trailers, stray, scratch, variants, evidence, id scans)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 96-04-PLAN.md — the phase check's net, rows, shape, literals, comments and proof modes

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 96-05-PLAN.md — the base titles of the three edited test files, and the shared modes seen failing

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 96-06-PLAN.md — the phase check's barrel, stryker, changesets, rule, records and close modes, and every phase mode seen failing

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 96-07-PLAN.md — the earlier-phase checks extended to Phase 95, with the rows this phase moves keyed on its subjects

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 96-08-PLAN.md — the earlier-phase checks rehearsed on planted clones and seen failing

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 96-09-PLAN.md — the base rows: a change of kind re-registers across the wrap fact, both directions

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 96-10-PLAN.md — the base rows seen failing on the base

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 96-11-PLAN.md — the standing rule that the gate write side imports nothing from React

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 96-12-PLAN.md — `KindFacts` and `KIND_FACTS` beside `GateKind`, with their golden and both-ways pin

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 96-13-PLAN.md — the new tests and checks seen failing before the derivation

**Wave 14** *(blocked on Wave 13 completion)*
- [x] 96-14-PLAN.md — the wrap fact derived from the kind: `GateIdentity.wraps` and its `sameIdentity` term removed

**Wave 15** *(blocked on Wave 14 completion)*
- [x] 96-15-PLAN.md — the derived rows, the reader and the identity pins seen failing across the move

**Wave 16** *(blocked on Wave 15 completion)*
- [x] 96-16-PLAN.md — the react patch changeset

**Wave 17** *(blocked on Wave 16 completion)*
- [x] 96-17-PLAN.md — ADR-QD-209, the dated notes, and the BEH/INV records

**Wave 18** *(blocked on Wave 17 completion)*
- [x] 96-18-PLAN.md — the mutation close of the two gate files

**Wave 19** *(blocked on Wave 18 completion)*
- [x] 96-19-PLAN.md — the coverage close, the merge gate, the phase close and the trailer rule over every commit

**UI hint**: no (gate registration behaviour only; the rendered markup is unchanged)

### Phase 97: The signature answer goes into the one verdict row

**Goal**: The signature answer goes straight into the one verdict row, so `SignatureAnswer` stops being a pass-through, core's fixture judgements return the row's outcome, and devtools' `Remedies` reads "held" through core instead of re-deciding it, leaving nothing outside the row that decides "held".
**Live defect**: no.
**Breaking**: yes (`@qadi/core`: `SignatureAnswer`, `signatureAnswerFromSignatures` and `actedAnswerFromEvents` are public and change; a Breaking minor changeset, a `@qadi/devtools` patch and an upgrade-guide `## 0.13` entry). Amends ADR-QD-167, ADR-QD-189 and INV-QD-353.
**Depends on**: Phase 96 (serial order only). Phase 98 depends on this phase (hard: three shared files).
**Requirements**: SROW-01, SROW-02, SROW-03, SROW-04, SROW-05. Cross-cutting: WX-01, WX-02, WX-03, WX-04, WX-05, WX-06, WX-07
**Packages**: `@qadi/core` (`SignatureMatch.ts`, `LeafNeeds.ts`, `PortAccess.ts`, `SignatureHistory.ts`, `Walk.ts`, `DecisionHistory.ts` and a new `ActedMatch.ts` if the acted twin is in, their tests and `.tst` files, `test/surface.test.ts`, `spec/overview.md`, `spec/behaviors/06-services.md`, `features/` port-call steps if they read the answer, the gate-14 probe, a Breaking changeset and `apps/website/src/content/docs/docs/reference/upgrading.md`), `@qadi/devtools` (`model/Remedies.ts`, `RemedySignatureConformance.test.ts`, `RemedyActedConformance.test.ts`, a patch changeset)
**Records**: ARCH-144; ADR-QD-210 (new; ADR-QD-167, ADR-QD-189 and INV-QD-353 amended: "the one row" now includes the fixture judgements); CCR-QD-489; BEH-QD-821 to 825; INV-QD-439 to 440
**Evidence** (`research/SUMMARY.md`, at `866622ef`): `PortAccess.ts` ≈600-606 `askSignature` turns the list into `{ matched, onFile }` through `signatureAnswerOf` while the span's `disclose` calls `signatureMatches` separately; `LeafNeeds.ts` imports from `SignatureHistory.ts` (`:28`) and `LEAF_VERDICTS.HasSignature` (≈353, ≈386) turns that into an outcome; `SignatureHistory.ts:480-496` `signatureAnswerFromSignatures` is a second producer of the pass-through. `Remedies.ts:605` (`answer === "Acted"`) and `:635` (`answer.matched`) re-check "held", a third reader outside INV-QD-353's "one row both interpreters read". Public surface: `SignatureAnswer` (`index.ts:571`, overview `:292`), `signatureAnswerFromSignatures` (`index.ts:563`, overview `:279`) and `actedAnswerFromEvents` (`index.ts:84`, overview `:276`). madge: `SignatureHistory.ts` importing `LEAF_VERDICTS` from `LeafNeeds.ts` cycles; the row in the leaf `SignatureMatch.ts` is clean.

**Success Criteria** (what must be TRUE):
  1. On the base, an agreement test pins `askSignature`, the fixture judgement and the span over matched, unmatched, empty, `signerRole` present and absent, and `Any` vs `Resource`, and `Remedies` is characterised per outcome including its skip paths, with no flips (SROW-01).
  2. The signature outcome (held / none on file / none matching) and the row from `(leaf, signatures)` live in the leaf `SignatureMatch.ts`; `LEAF_VERDICTS.HasSignature` uses it, `LeafNeeds.ts` drops its `SignatureHistory.ts` import, `askSignature` returns the port's own answer, and `SignatureAnswer` and `signatureAnswerOf` are deleted, with `pnpm circular` clean (the judgement never imports `LeafNeeds.ts`) (SROW-02).
  3. Core's fixture judgement returns the row's outcome and `Remedies` reads "held" only through an exported core function, never as a boolean collapse (an acted `Unknown` is not "not held"); whether the acted twin (`ActedMatch.ts`) is in scope is decided at discuss, and if it is out the ADR records why (SROW-03).
  4. The Breaking `@qadi/core` change ships with a Breaking minor changeset and an upgrade-guide entry, and `spec/overview.md`, `core/test/surface.test.ts`, gate 14's probe and the three spec quotes of the renamed test title are updated together (SROW-04).
  5. ADR-QD-210 records the phase, ADR-QD-167, ADR-QD-189 and INV-QD-353 are amended, and two mutation baselines (core, and devtools `Remedies.ts`) are re-taken with no fall (SROW-05).

**Planning notes**: Research flag (deeper: cycle hazard and public surface): plan 1 is the agreement characterisation plus a scratch-clone madge verdict on the chosen home (`/gsd-plan-phase --research-phase 97`). The discuss step decides the acted twin's scope, the row's home and exported names, and the final api-surface count (grey-area table). Constraints that are findings: gate 13 is presence-only and `surface-diff` compares kind only, so only typecheck, the compiled spec fences (`06-services.md:536` names `SignatureAnswer`) and the signature and leaf tests catch a changed signature; outcome types and `isHeld` must be exported or `.d.ts` emission hits TS2883; `matched` is computed by the row and by `disclose` by design (ADR-QD-109: a served read leaves `qadi.matched`, and `onFile` stays off the span); `SignatureMatch.ts` semantics are unchanged (ADR-QD-058 trust-on-presence); `Remedies` must not collapse the outcome to a boolean (ADR-QD-189 rejected it) and keeps its `skipReason` paths; the test title "signatureAnswerFromSignatures answers a SignatureAnswer or exactly its two failures" is quoted in `06-services.md:621`, `189-...md:183` and `traceability.md:568` and is renamed with them; no `Effect.fnUntraced` or `switch` near `Walk.ts` (`UNTRACED_BUDGET`, `SWITCH_BUDGET`); scratch variant: invert `signerRole` in the row only. Stryker: core via `stryker.config.mjs` (`LEAF_VERDICTS` and `LEAF_NEEDS` rows are module-scope tables hidden by `ignoreStatic`, so only tests that run them protect them) and `Remedies.ts` via `stryker.devtools.mjs`; a new `ActedMatch.ts` has no base and is held to no survivors.
**Plans**: 18/18 plans complete (sequential: one plan per wave, executed on the main tree)

Plans:
**Wave 1**
- [x] 97-01-PLAN.md — the phase base: the scorer and the mutation base of the row files and `Remedies.ts`

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 97-02-PLAN.md — the coverage and surface bases

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 97-03-PLAN.md — the phase check's shared modes (table, trailers, stray, scratch, variants, evidence, id scans)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 97-04-PLAN.md — the phase check's net, rows (with the removed-assertion table), shape and proof modes

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 97-05-PLAN.md — the rows ledger at the base, and the shared modes seen failing

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 97-06-PLAN.md — the phase check's barrel, stryker, changesets, rule, quotes, records and close modes, and every phase mode seen failing

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 97-07-PLAN.md — the earlier-phase checks extended to Phase 96

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 97-08-PLAN.md — the earlier-phase checks rehearsed on planted clones and seen failing

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 97-09-PLAN.md — the base rows: the signature and acted rows against the port read, the fixture judgement and the span, and `Remedies` per outcome and skip

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 97-10-PLAN.md — the base rows seen failing on the unchanged source

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 97-11-PLAN.md — the standing rule that the signature row is a leaf

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 97-12-PLAN.md — the move: the signature and acted rows are the answer a fixture judgement gives (Breaking, one commit)

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 97-13-PLAN.md — the moved rows seen failing across the move

**Wave 14** *(blocked on Wave 13 completion)*
- [x] 97-14-PLAN.md — the Breaking core changeset and the devtools patch changeset

**Wave 15** *(blocked on Wave 14 completion)*
- [x] 97-15-PLAN.md — ADR-QD-210, the dated notes, and the BEH/INV records

**Wave 16** *(blocked on Wave 15 completion)*
- [x] 97-16-PLAN.md — the 0.13 upgrade-guide entry

**Wave 17** *(blocked on Wave 16 completion)*
- [x] 97-17-PLAN.md — the mutation close of the row files and `Remedies.ts`

**Wave 18** *(blocked on Wave 17 completion)*
- [x] 97-18-PLAN.md — the coverage close, the merge gate, the phase close and the trailer rule over every commit

**UI hint**: no (core and devtools model only; Remedies' text and treatment are unchanged)

### Phase 98: One leaf read keyed by leaf tag

**Goal**: One leaf read keyed by leaf tag and derived from the port descriptions' `asks` either lands, keeping every port read traced and every read's typing and passing the benchmark gate, or the full unification closes as a recorded rejection with the measurement attached; either way the missing-resource name is stated once per port.
**Live defect**: no.
**Breaking**: no (`@qadi/core`; `PortAccess.ts` is not in the barrel and no error field is renamed; a patch changeset only if code lands, none for a recorded rejection). Amends ADR-QD-203 and ADR-QD-109/134 where touched, and AGENTS.md §5/§6 only together with their budgets.
**Depends on**: Phase 97 (hard: three shared files, `PortAccess.ts`, `SignatureHistory.ts` and `Walk.ts`; the post-97 `askSignature` is the raw port answer, and the bench base is the Phase 97 close commit).
**Requirements**: LREAD-01, LREAD-02, LREAD-03, LREAD-04, LREAD-05. Cross-cutting: WX-01, WX-02, WX-03, WX-04, WX-05, WX-06, WX-07
**Packages**: `@qadi/core` (`PortAccess.ts`, the five port modules' descriptions, `Walk.ts`, `Predicate.ts`, `packages/core/bench/Evaluate.bench.ts` with the new workloads, `PortAccess.test.ts`, `PortAccess.tst.ts`, `scripts/bench/ab.sh` and `analyze.mjs` as tools, `spec/behaviors`, AGENTS.md §5/§6 tables only if a budget moves, a patch changeset only if code lands)
**Records**: ARCH-145; ADR-QD-211 (the verdict, code or recorded rejection; ADR-QD-203 and ADR-QD-109/134 amended where touched); CCR-QD-490; BEH-QD-826 to 830; INV-QD-441 to 442
**Evidence** (`research/SUMMARY.md`, at `866622ef`): there are five reads, not four: `readAttribute` (a different shape), `askActed` (two overloads), `askRelationship`, `askCustom` and `askSignature`, over seven leaf tags and five ports (`HasActed` and `HasNotActed` share one). The `MissingResourceId` name is passed by hand at five sites: `PortAccess.ts:504` (`leaf.event`), `:558` (`leaf.relation`), `:600` (`leaf.meaning`), `DecisionHistory.ts:397` and `SignatureHistory.ts:491`. `PortAccess.test.ts` has 23 `it.effect` sites in 760 lines (four of seven describe blocks are already tables); `PortAccess.tst.ts` has 6 callable pins; `Evaluate.bench.ts` has 37 `bench(` calls and no `HasCustom` workload. ADR-QD-203's benchmark text is `203-*.md:324` and its gate section `:150-210`. FEATURES' viability verdict: the full unification is not viable under AGENTS.md §5 and ADR-QD-203 without amending both, because ADR-QD-134 and ADR-QD-203 already took the leverage (`readScoped`, `readPort`, `port.asks[tag]`) and the signatures genuinely differ; the likely outcome is a recorded rejection plus the "name stated once" slice.

**Success Criteria** (what must be TRUE):
  1. Before any measurement a bench pre-registration is committed: the workloads file (including a new `HasCustom` workload and an acted-overload workload), the noise rule (median of per-run minima, no workload above +5%, geomean at most +2%) and the patch SHA; the base is the Phase 97 close commit and the run uses `scripts/bench/ab.sh` and `analyze.mjs` (LREAD-01).
  2. The spike's verdict decides the phase: either the keyed read lands, keeping each port read traced (AGENTS.md §5), every read's typing (`readAttribute`'s spanless subject hit, `askActed`'s overloads, no `"toPredicate"` for relationship, custom and signature) and the bench gate, or the full unification is closed as a recorded rejection with the measurement attached (LREAD-02).
  3. Either way the `MissingResourceId` name is stated once per port, replacing the five hand-passed spellings, after the unreadable-member cases are characterised on the base; the error's `relation` field (a `SinkRecord` codec field) is not renamed (LREAD-03).
  4. Every former per-read test case survives as a row with its own literal expectation, and `PortAccess.tst.ts`' callable pins, `PORT_DOUBLE_BUDGET` and `SPAN_KEY_LITERAL_BUDGET` counts change only together with their AGENTS.md tables in one commit (LREAD-04).
  5. ADR-QD-211 records the verdict (code or rejection), ADR-QD-203 and ADR-QD-109/134 are amended where touched, and a changeset ships only if code lands (LREAD-05).

**Planning notes**: **Research flag: plan 1 is the spike** (`/gsd-plan-phase --research-phase 98`), and its first commit is the pre-registration, before any number exists; the `HasCustom` and acted-overload workloads are committed as a base change before the base measurement, as v1.11's Phase 90 did. The discuss step decides the spike's scope (grey-area table). Constraints that are findings: one `pnpm bench` is not a measurement (about 30% run-to-run noise), so do one run of record and the gate is the verdict; `packages/` must be clean at the start and after each arm, the bench file tracked, the patch touching `packages/` only; `Effect.fn(name)` fixes its span name at definition, so a keyed read is five `Effect.fn(port.span)` or `Effect.withSpan`, whose attributes and stack frames versus `Effect.fn` are unverified and handled in the spike; `readAttribute` emits no span on a subject hit; `askActed` has two overloads so an `Any` read cannot fail with `MissingResourceId`; relationship, custom and signature take no interpreter; no `Effect.fnUntraced` (`UNTRACED_BUDGET`) and no `switch` (`SWITCH_BUDGET`); a generic keyed read breaks `Params<typeof f>`, so the pins move to `paramsOf(f)` with positive twins; `no-port-span-key-literals` means a table reads `port.span`; the name must be derived from one per-port description fact, not `serving.asked` (signature's is deliberately `() => undefined`), and `DecisionHistory.ts:393` omits a non-string `event` from the request, so characterise the unreadable-member cases (ADR-QD-189 D4, BEH-QD-410) before choosing the source. Stryker: `stryker.config.mjs` (`PortAccess.ts` 51/51 since v1.11; `Walk.ts`, `Predicate.ts` and the port descriptions are measured).
**Plans**: 19/19 plans complete (sequential: one plan per wave, executed on the main tree)

Plans:
**Wave 1**
- [x] 98-01-PLAN.md — the phase base: the scorer and the mutation base

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 98-02-PLAN.md — the coverage and surface bases

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 98-03-PLAN.md — the phase check's shared modes

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 98-04-PLAN.md — the phase check's remaining modes (rows, shape, names, bench, typing, landed, records with its parts and the read-name sweep, close)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 98-05-PLAN.md — the rows ledger at the base, and every phase mode seen failing

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 98-06-PLAN.md — the earlier-phase checks extended to Phase 97

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 98-07-PLAN.md — the four new bench workloads (custom, acted overload, translator, attribute hit), committed as a base change

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 98-08-PLAN.md — the call-type pins and the RED tests of what a read does with the leaf's name

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 98-09-PLAN.md — each pin and every RED test seen failing on scratch clones

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 98-10-PLAN.md — the spike, the slice typing gate and the bench pre-registration

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 98-11-PLAN.md — bench run of record 1 (the name slice), with the one conditional stop

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 98-12-PLAN.md — the name slice lands as refactor and fix commits, byte for byte from its patches

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 98-13-PLAN.md — bench run of record 2 and the verdict (lands or recorded rejection)

**Wave 14** *(blocked on Wave 13 completion)*
- [x] 98-14-PLAN.md — the keyed read lands (only on a `lands` verdict)

**Wave 15** *(blocked on Wave 14 completion)*
- [x] 98-15-PLAN.md — the two Breaking changesets (`@qadi/core`, `@qadi/http`)

**Wave 16** *(blocked on Wave 15 completion)*
- [x] 98-16-PLAN.md — the three spec commits under the verdict's branch (ADR-QD-211, amendments, behaviours and invariants)

**Wave 17** *(blocked on Wave 16 completion)*
- [x] 98-17-PLAN.md — the `## 0.13` upgrade-guide section

**Wave 18** *(blocked on Wave 17 completion)*
- [x] 98-18-PLAN.md — the mutation close

**Wave 19** *(blocked on Wave 18 completion)*
- [x] 98-19-PLAN.md — the coverage close, the optional reconcile and review rows, the merge gate and the phase close

**UI hint**: no (core internals and a benchmark only)

### Phase 99: The review's small finds

**Goal**: The review's four small finds are resolved: each feed's pre-build snapshot is stated once by the feed, the hydration vocabulary lives in `HydrationEvent.ts`, `SIGNALS`' unread `resolved` is deleted or enforced, and `StoppedBox`'s copy joins its `FEEDS` table.
**Live defect**: no.
**Breaking**: no (`@qadi/devtools` and `@qadi/react`; the names `HydrationDrop`, `HydrationDropReporter`, `HydrationMismatch` and `HydrationMismatchReporter` stay and only their homes move; two patch changesets, each "No export changes"). Amends ADR-QD-184 D6, ADR-QD-173 D5 and ADR-QD-201.
**Depends on**: Phase 98 (serial order); content edges to Phase 93 (`HydrationEvent.ts`, `HydrationEngine.ts`, `SeededQuestion.ts`) and Phase 95 (`DiagnosticsFeed.ts`, `TimelineFeed.ts`, `ExternalStore.ts`).
**Requirements**: FINDS-01, FINDS-02, FINDS-03, FINDS-04, FINDS-05. Cross-cutting: WX-01, WX-02, WX-03, WX-04, WX-05, WX-06, WX-07
**Packages**: `@qadi/react` (`DeveloperSignals.ts`, `HydrationEvent.ts`, `HydrationEngine.ts`, `SeededQuestion.ts`, `QadiAtoms.ts`, `index.ts` barrel groups, the 16 files importing from `DeveloperSignals.ts`, `DeveloperSignals.test.ts`, `spec/overview.md` `Source` cells, a changeset), `@qadi/devtools` (`model/DiagnosticsFeed.ts`, `model/TimelineFeed.ts`, `model/ExternalStore.ts`, `react/QuestionsPanel.tsx`, `react/useSimulationSession.ts`, `react/StoppedBox.tsx`, `react/TimelineNotice.tsx`, `react/DiagnosticsNotice.tsx`, a changeset)
**Records**: ARCH-146; ADR-QD-212 (new, or the existing ADRs amended and 212 named unused); CCR-QD-491; BEH-QD-831 to 835 (BEH-QD-695 amended); INV-QD-443 to 444 (INV-QD-387 amended)
**Evidence** (`research/SUMMARY.md`, at `866622ef`): `DeveloperSignals.ts` ≈293-299 `EntryFacts.resolved` and `Resolution` are filled on every `SIGNALS` row (≈406-451) and never read (only `.often` ≈490 and `.entries[entry].option` ≈508), and `DeveloperSignals.test.ts:130-141` admits it; the decision is ADR-QD-184 D6 (`:69`, admission `:115-118`). Sixteen files import hydration types from `DeveloperSignals.ts`; `HydrationDrop` and `HydrationDropReporter` already reach the barrel from it (`index.ts:20`), the mismatch pair through two re-export hops (Engine ≈79 → QadiAtoms ≈40 → `index.ts:42-43`), with stale "stays out of the barrel" comments at `HydrationEngine.ts:76-78` and `QadiAtoms.ts:38-39`; `HydrationSeedLookup` is declared in the engine (≈721) and implemented in `QadiAtoms.ts` (≈336), returning `SeedSlot`. Pre-build placeholders: `DiagnosticsFeed.ts` ≈122-137 `idleDiagnostics(options)`, `TimelineFeed.ts` ≈142-157 `idleTimeline` (a 7-member inert copy of `TimelineStore`), `QuestionsPanel.tsx` ≈94 `NO_HYDRATION`, `useSimulationSession.ts:39-45`; `surface.tst.ts:258-264` pins the three as not exported; ADR-QD-192 records the `Starting, Off, Starting` bug this coupling produced. `StoppedBox.tsx` has 8 props (`:63-80`), its `FEEDS` table (`:55-60`) keys only the test-id prefix and focus target while lead, body and labels come from the two notices, and its header comment (`:5-7`) is half wrong. madge: `HydrationEvent.ts` dropping every `DeveloperSignals.ts` import and `DeveloperSignals.ts` importing the four moved types is clean (20 files), only in that direction.

**Success Criteria** (what must be TRUE):
  1. `SIGNALS`' unread `resolved` field and its `Resolution` type are deleted or enforced (decided at discuss, the rejected option recorded), ADR-QD-184 D6, BEH-QD-695 and INV-QD-387 are amended, and `DeveloperSignals.ts` stays the one console-exempt file with its one `MODULE_STATE_BUDGET` row (FINDS-01).
  2. The hydration drop and mismatch reporter types move into `HydrationEvent.ts` and `DeveloperSignals.ts` imports them (never the reverse, no re-export from `DeveloperSignals.ts`), `HydrationSeedLookup` moves beside `SeedSlot` (or the decided home), the re-export chain and the stale "stays out of the barrel" comments go, `pnpm circular` stays clean and the public names are unchanged (FINDS-02).
  3. Each feed's pre-build snapshot is stated once by the feed (`idleDiagnostics`, `idleTimeline`, `NO_HYDRATION`, `useSimulationSession`'s placeholder), with a reference-identity row proving the pre-build snapshot is the built feed's initial snapshot, and the `Starting, Off, Starting` regression pinned first (FINDS-03).
  4. `StoppedBox`'s copy (lead, body, labels) joins its `FEEDS` table or one copy object and its header comment is corrected, with a base characterisation pinning every string, test id, focus target and role/aria of both notices (FINDS-04).
  5. ADR-QD-212 records the phase (or the existing ADRs are amended and 212 named unused), changesets ship for `@qadi/devtools` and `@qadi/react`, and the last plan re-verifies Phases 93, 95 and 96, which this phase makes stale (FINDS-05).

**Planning notes**: Plan it as four sub-plans, each with its own characterisation and revertible alone; the discuss step decides their order (research: 99c, 99b, 99a, 99d, shrinking `DeveloperSignals.ts` first), delete vs enforce `resolved` (all three researchers lean to delete: a table field no code reads is a claim nothing keeps true, timing is pinned by "when each reporter is resolved" in `DeveloperSignalReporters.test.tsx`, and enforcing needs a consumer that does not exist) and the `HydrationSeedLookup` home. Re-read every file at the Phase 99 base, not `866622ef`. 99b: any leftover `reporterFor` or `contain` import in `HydrationEvent.ts` re-closes the cycle; retarget the 16 importers in one mechanical commit; hand-edit the overview `Source` cells (gate 13 does not check them) and run `node scripts/surface-diff.mjs snapshot` then `compare`. 99a: derive `idleDiagnostics(options)` from the feed's own initial-state definition, derive `idleTimeline` from the interface or pin it to cover `keyof TimelineStore`, move `NO_HYDRATION` beside `HydrationView.Unwired()`, fix `useSimulationSession.ts:39-45`; an `idleStore` helper in `ExternalStore.ts` is optional; `DiagnosticsFeed.characterisation.test.ts` stays green. 99d: keep `FEEDS` closed over `StoppedFeed`; `pnpm test:bdd` is the test-id backstop; ADR-QD-197 and ADR-QD-201 (alert at mount, record at commit) are kept. Stryker: `stryker.devtools.mjs` measures `DiagnosticsFeed.ts`, `TimelineFeed.ts` and `ExternalStore.ts`; `stryker.react.mjs` measures `HydrationEvent.ts` (keep `HydrationEvent.test.ts` intact); `DeveloperSignals.ts`, `StoppedBox.tsx`, `QuestionsPanel.tsx` and `useSimulationSession.ts` are unmeasured, so list them and prove them with scratch variants. This phase stales 93, 95 and 96: copy v1.11's `91-earlier-checks.mjs` ledger and schedule re-verification in the last plan.
**Plans**: 15/15 plans complete (sequential: one plan per wave, executed on the main tree)
- [x] 99-01-PLAN.md
- [x] 99-02-PLAN.md
- [x] 99-03-PLAN.md
- [x] 99-04-PLAN.md
- [x] 99-05-PLAN.md
- [x] 99-06-PLAN.md
- [x] 99-07-PLAN.md
- [x] 99-08-PLAN.md
- [x] 99-09-PLAN.md
- [x] 99-10-PLAN.md
- [x] 99-11-PLAN.md
- [x] 99-12-PLAN.md
- [x] 99-13-PLAN.md
- [x] 99-14-PLAN.md
- [x] 99-15-PLAN.md

**UI hint**: no (the notices render the same strings, test ids, focus targets and roles; only where their copy lives moves)

### Progress (v1.12)

**Execution Order:**
Phases execute in numeric order: 92 → 93 → 94 → 95 → 96 → 97 → 98 → 99

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 92. The gates join reads the feed's closed unions | 16/16 | Complete    | 2026-11-27 |
| 93. Hydration is tested through its plan | 18/18 | Complete    | 2026-11-27 |
| 94. The audit files that dodge a cycle fold into their owners | 22/22 | Complete    | 2026-11-27 |
| 95. The configure prologue owns the held input | 21/21 | Complete    | 2026-11-28 |
| 96. Gate-kind facts live beside `GateKind` | 19/19 | Complete    | 2026-11-28 |
| 97. The signature answer goes into the one verdict row | 18/18 | Complete    | 2026-11-28 |
| 98. One leaf read keyed by leaf tag | 19/19 | Complete    | 2026-11-29 |
| 99. The review's small finds | 15/15 | Complete    | 2026-11-30 |
