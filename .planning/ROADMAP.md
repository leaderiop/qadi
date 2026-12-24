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
- ✅ **v1.16 Devtools Enhancement** — Phases 120-128 (completed 2026-12-17; branch `devtools`; not merged, not released) — [archive](milestones/v1.16-ROADMAP.md)
- 🚧 **v1.17 Website — Value and Truth** — Phases 129-137 (in progress; branch `website` off `main`, worktree `../qadi-website`; v1.16 Devtools Enhancement, phases 120-128, is merged in from `main`)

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

<details>
<summary>✅ v1.16 Devtools Enhancement (Phases 120-128) — COMPLETED 2026-12-17 (not released)</summary>

- [x] Phase 120: Data plane (18/18 plans) — completed 2026-12-05
- [x] Phase 121: Model (20/20 plans) — completed 2026-12-05
- [x] Phase 122: Dock island (35/35 plans) — completed 2026-12-06
- [x] Phase 123: Presets and production (21/21 plans) — completed 2026-12-07
- [x] Phase 124: Explaining (28/28 plans) — completed 2026-12-08
- [x] Phase 125: Policy work (34/34 plans) — completed 2026-12-09
- [x] Phase 126: Exploring (38/38 plans) — completed 2026-12-11
- [x] Phase 127: Beyond the browser (38/38 plans) — completed 2026-12-14
- [x] Phase 128: Verification (40/40 plans) — completed 2026-12-16

Full details: [milestones/v1.16-ROADMAP.md](milestones/v1.16-ROADMAP.md) · requirements:
[milestones/v1.16-REQUIREMENTS.md](milestones/v1.16-REQUIREMENTS.md) · audit:
[milestones/v1.16-MILESTONE-AUDIT.md](milestones/v1.16-MILESTONE-AUDIT.md)

</details>

## 🚧 v1.17 Website — Value and Truth (Phases 129-137)

### Overview

A developer who lands on qadi.dev learns within the hero what problem Qadi removes for them, can run a working authorized request from the docs (or a live playground) in minutes, and never meets a claim, version or code sample that is false against what npm ships. The milestone has four strands: a truth pass (every fact has one reader, and gates check the built site against it), a value pass (outcome-led landing, full inventory, an honest comparison, a Part 11 table), a live in-browser policy playground running the real `@qadi/core` build, and a docs pass that teaches. The 47 requirements are in `.planning/REQUIREMENTS.md`, with the owner's decisions of 2026-12-05 at its head; the research is `.planning/research/SUMMARY.md`.

Runs in the `website` worktree (`../qadi-website`, branch `website` off `main`) alongside v1.16 Devtools Enhancement (phases QD-120..128, now merged in from `main`). Phases start at 129 so ids never collide; never reuse 120-128 on this branch. No push, merge, release or publish without the owner's request.

**Execution order: numeric (129 → 137), with one relaxation and one hard gate.**
- 131 (docs versus npm) and 132 (playground core) do not depend on each other and may swap.
- **Phases 136 and 137 run only after v1.16 (branch `devtools`) has merged into `website`.** Plan 120-14 and the 0.13 upgrade notes edit the same pages, so every edit to a file v1.16 touches is held for that block, with one conflict-resolution point at the start of 136. The files known to overlap (`git diff main...devtools --name-only`, 2026-12-05): `apps/website/src/content/docs/docs/packages/devtools.md`, `apps/website/src/content/docs/docs/reference/upgrading.md` (and its sidebar label), `scripts/check-package-install.mjs`, `scripts/check-house-style.mjs`. Re-run that diff at the start of each phase.
- Shared files that both milestones append to (`package.json`'s `check`, the DoD table and its one-line change history, the README gate word, `STATE.md`, `ROADMAP.md`) are edited only in the last plan of the phase that needs them, right after `git fetch` and a dry-run merge of `devtools`. If v1.16 has already appended rows or steps, take the next free numbers and re-run `node scripts/check-dod-table.mjs`. `STATE.md` and `ROADMAP.md` conflicts resolve as append-only. Spec ids come from `scripts/next-id.mjs`, never hand-picked.

**Standing rules for every phase** (from the research, not requirements): a doc changes in the same commit as the behaviour it describes (`apps/website/PRODUCT.md`, `DESIGN.md`); no hand-typed count, version or package list in new copy (read it through `readFacts`); no copy that says "compliant", "certified" or "validated"; the site keeps a static build with no registry call and no `eval`.

| Phase | Area | v1.16-touched files edited | Research / spike |
|-------|------|----------------------------|------------------|
| 129 | `scripts/lib`, landing, `PRODUCT.md`, `DESIGN.md` | none | none; deploy root settled by the owner (monorepo root, facts read live at build) |
| 130 | `scripts/`, `package.json`, DoD, README | none beyond the shared append lines in the last plan | none (house gate skeleton; the count patterns are tuned on the real `dist/`) |
| 131 | Starlight banner, `scripts/lib/pack-sandbox.mjs`, doc-examples gate | none (`devtools.md` fences are only compiled, gate 14 is untouched) | banner mechanism on Starlight 0.42.10; pack time; the one-off 0.12.0 compile |
| 132 | `apps/website` playground route and engine | none | bundle and cold-start spike first |
| 133 | playground tabs and editor | none | where `diffTraces` lives; `@qadi/predicate-sql` and CodeMirror weight against the 200 KB budget |
| 134 | landing, `/compare`, `/features`, `/models`, packages index, Compliance | none | competitor cells re-verified on ship day; eCFR section numbers; the owner reads the Part 11 table |
| 135 | header, fonts, head, favicon, og:image, motion | none | browser check: Chromium, Firefox, Safari |
| 136 | docs content, gate 14 pack routine | `upgrading.md` and its sidebar label, `devtools.md` fences, `check-package-install.mjs` | none |
| 137 | devtools showcase | `devtools.md` | real dock captures from the example app |

### Phases

- [x] **Phase 129: Facts foundation and truth corrections** - Every version, package list, Node floor and gate count the site shows renders from one reader of its repo source, and every false claim the review found is corrected (completed 2026-12-05)
- [x] **Phase 130: Built-site gates** - A link gate and a claims gate over the built site run as `pnpm check` steps, so a broken link or a false claim fails before anyone reads it (completed 2026-12-05)
- [x] **Phase 131: Docs versus npm** - A "docs track main" banner on every docs page and doc examples compiled against the packed tarballs, with the gap to npm 0.12.0 measured once (completed 2026-12-05)
- [x] **Phase 132: Playground core** - On `/playground` a visitor edits a policy, a subject and a resource and sees the real `@qadi/core` decision, trace and explanation, safely, lazily and shareable by URL (completed 2026-12-06)
- [x] **Phase 133: Playground depth** - Assertions, a trace diff, a "who can do this?" tab, the compiled SQL `WHERE`, and an accessible highlighted editor (completed 2026-12-06)
- [x] **Phase 134: Landing value** - An outcome-led hero, the reader's problem first, everything visible through index pages, an honest `/compare`, one policy on three surfaces, and a Part 11 control table (completed 2026-12-07)
- [x] **Phase 135: Site UX** - No overlap at any width, readable hero code, bounded motion, a joined Arabic wordmark, one header everywhere, and a favicon and og:image on every page (completed 2026-12-07)
- [x] **Phase 136: Docs that teach** - After v1.16 merges: a runnable quickstart, the example walkthrough, an ordered Concepts sidebar, the missing guides, fixed examples and one pack routine (completed 2026-12-23)
- [x] **Phase 137: Devtools showcase** - After v1.16 merges: concrete debugging stories told with real captures of the dock, linked from the landing and from the devtools page (completed 2026-12-24)

### Phase Details

### Phase 129: Facts foundation and truth corrections

**Goal**: Every fact the site states (version, package set, Node floor, merge-gate count) renders from one reader of the repo source that owns it, and every false claim the 2026-12-05 review found is corrected, so a visitor never reads a number the repo contradicts and later copy has a single place to read facts from.
**Depends on**: Nothing (first phase of v1.17)
**Requirements**: FACT-01, FACT-02, FACT-03, FACT-04, FACT-05, FACT-06
**Research**: none. The deploy root is settled (the site builds from the monorepo root, so `readFacts` reads `packages/*` live); a missing source throws, and an empty derivation is a failure, not zero.
**Plan order (required)**: the shared readers first (`merge-gate.mjs`, `public-surface.mjs`, `website-facts.mjs`, lifted verbatim from the gates that own them, with both gates re-run to prove no behaviour change), then the hero-anchor fix in `check-publish-status.mjs` (and DoD row 27 in the same change) before any hero copy moves, then the landing and the corrections.
**Success Criteria** (what must be TRUE):
  1. The built landing shows the published version, all ten packages with `@qadi/effect-ui` marked "not yet on npm", the requirements (Node ≥22.12 and `effect@^4`, stated as needed by Promise users too) and the merge-gate count (the expanded step count of `pnpm check`); changing a source (a package's `engines`, a `check` step) and rebuilding changes the page, and a missing source fails the build instead of rendering zero (FACT-01, FACT-02).
  2. A text search of the built site finds none of the review's false claims: "24 checks" and "24 / 24", "nine packages", "Node 20+", "every roadmap item shipped", "No Effect required", "provably agree", the blog's "0.0.0 unpublished", and the compliance page's "five capabilities", "nothing silently lost" and its mutation-gate citation (FACT-03).
  3. Every landing code sample uses only real package-root exports and the samples agree: the hero uses `EvaluationServicesNone`, the obligations card drops `onObligations`, the roles code, its diagram and the screen-reader text describe the same graph, and the architecture deny scenario names the call its policy uses (FACT-04).
  4. Rewording the hero leaves `pnpm spec:publish-status` green because the gate no longer matches literal hero text, and DoD row 27 describes what the gate now checks; `node scripts/check-dod-table.mjs` passes (FACT-05).
  5. `apps/website/PRODUCT.md` and `DESIGN.md` match the repo as it stands when this phase closes: the ten-package set, no restated dependency version, no claim a later phase has to unmake (FACT-06).

**Plans**: 7/7 plans complete

Plans:
**Wave 1**
- [x] 129-01-PLAN.md (W1): Lift `expand`, the fixed-group reader and the root-surface reader into `scripts/lib/`, imported back by their gates with byte-identical output

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 129-02-PLAN.md (W2): `scripts/lib/website-facts.mjs` (`readFacts`) with a planted-input self-check, run inside `check-website-doc-examples.mjs`
- [x] 129-03-PLAN.md (W2): `check-publish-status.mjs` stops reading the homepage; DoD row 27 amended in the same commit

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 129-04-PLAN.md (W3): The homepage renders version, ten packages, requirements and gate count from facts; landing false claims corrected
- [x] 129-05-PLAN.md (W3): Compliance page, launch blog post, PRODUCT.md and DESIGN.md corrected

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 129-06-PLAN.md (W4): Compiled mirror for the hero and roles samples (`EvaluationServicesNone`, roles match the diagram)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 129-07-PLAN.md (W5): Landing name check, obligations label and deny scenario fixed, DoD row 25 amended, built-site claim search
**UI hint**: no

### Phase 130: Built-site gates

**Goal**: A broken link or a false claim in the built site fails `pnpm check` before anyone reads it, so the copy that phases 131-137 write is checked as it lands.
**Depends on**: Phase 129 (the claims gate compares the built site against `readFacts`)
**Requirements**: SGATE-01, SGATE-02, SGATE-03
**Research**: none. Both gates follow the house skeleton (named checks, `[check-name]` prefixes, empty-input failure, a planted-bad-input self-check); the count patterns are tuned on the real `dist/` for false positives. External links are not gated. The claims gate prints "no presets file, skipped" until Phase 132 adds its preset check, stated rather than silent.
**Plan order (required)**: the two scripts first, each runnable alone (`pnpm spec:website-links`, `pnpm spec:website-claims`) with anything they find on the current site fixed, never allow-listed; the wiring is the last plan of the phase and opens with `git fetch` and a (dry-run) merge of `devtools` so the new steps take the next free numbers (30 and 31 if v1.16 has appended nothing).
**Success Criteria** (what must be TRUE):
  1. The link gate exits non-zero, naming page and target, on a planted broken internal link, a planted missing `#fragment` and a planted docs page the sidebar does not reach; a built site that scans fewer links than a floor fails, so a zero-link run cannot pass (SGATE-01).
  2. The claims gate exits non-zero on a planted landing API name no package root exports, a planted count, version or Node literal that disagrees with the facts, and a planted banned phrase (compliant, certified, validated, compliance-ready, provably, guarantee, bulletproof, battle-tested) outside the allow-list of exact negated sentences; both gates pass on the current corrected site (SGATE-01, SGATE-02).
  3. Both gates run as separate `pnpm check` steps with matching DoD rows, the README gate count and a history line; `node scripts/check-dod-table.mjs` passes, each gate's self-check feeds it planted bad input and sees it refuse, and a full `pnpm check` is green with both in the chain (SGATE-03).

**Plans**: 4/4 plans complete

Plans:
**Wave 1**
- [x] 130-01-PLAN.md (W1): Link gate `pnpm spec:website-links` over `apps/website/dist` (broken links, fragments, sidebar orphans, a dated floor, 13-case self-check); `favicon.svg` and the obligations link fixed

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 130-02-PLAN.md (W2): Astro's floor lifted into `scripts/lib/website-runtime.mjs` (site build output unchanged); the link gate states the same skip, with a 6-case boundary self-check

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 130-03-PLAN.md (W3): Claims gate `pnpm spec:website-claims` (fact literals vs `readFacts`, landing API names, banned phrases with an exact-sentence allow-list, presets notice, 21-case self-check)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 130-04-PLAN.md (W4): Non-destructive `devtools` merge check, both gates wired as steps 30-31 with DoD rows, README count, CCR and revision lines; landing names get one owner; full `pnpm check` green
**UI hint**: no

### Phase 131: Docs versus npm

**Goal**: A reader of the docs can tell what npm ships from what `main` does, and every compiled doc example is checked against what a consumer would install from the packed tarballs, not against the source tree.
**Depends on**: Phase 129 (the banner reads the release facts). Independent of Phase 132.
**Requirements**: NPMD-01, NPMD-02, NPMD-03, NPMD-04
**Research**: yes. The first plan verifies which banner mechanism works on Starlight 0.42.10 (`routeMiddleware` banner data, with a `components.Banner` override as the fallback); pack time is measured here and a git-HEAD freshness stamp is added to the lib only if it hurts. `pack-sandbox.mjs` is a knowingly temporary second copy of gate 14's pack routine; gate 14 itself is not edited before Phase 136.
**Contingency (decided now)**: if a fence on `docs/packages/devtools.md` (a v1.16 page) fails against the packed `lib/*.d.ts`, the switch for that gate lands in Phase 136's first plan instead, NPMD-03 moves there with it, and the traceability table is updated. The gate is never left red and no fence is opted out.
**Success Criteria** (what must be TRUE):
  1. Every docs page shows a "docs track main" banner giving the last npm release (the fixed-group version) and the count of pending changes (changeset count); it disappears when the count is zero, and building makes no registry call (NPMD-01).
  2. The `@qadi/effect-ui` pages and the unreleased upgrade notes carry an "unreleased" notice and no copy-paste install line that would 404 on npm (NPMD-02).
  3. The doc-examples gate compiles every fence against tarballs packed from the commit, in its own sandbox, and fails on a planted fence that uses a name present in `packages/*/src` but absent from the packed declarations; it passes on the current docs (NPMD-03).
  4. The Getting Started examples are compiled once against `@qadi/core@0.12.0` and the result (which compile, which do not, the command and the date) is recorded in the phase summary (NPMD-04).

**Plans**: 7/7 plans complete

Plans:
**Wave 1**
- [x] 131-01-PLAN.md (W1): Docs banner from `readFacts` (`pendingChanges` from `.changeset/`, last npm release) through Starlight `routeMiddleware`, hidden at zero; facts self-check to 17 cases
- [x] 131-02-PLAN.md (W1): `scripts/lib/pack-sandbox.mjs` (temporary copy of gate 14's pack routine) and a non-exiting `compileScratch`; pack time measured, trial compile of every website fence against the tarballs, the contingency verdict recorded

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 131-03-PLAN.md (W2): `PageTitle` override adds a derived "Not on npm yet" caution notice on unreleased package pages; the effect-ui install fence becomes prose; banner and notice in the site palette (NPMD-02 package-page half only)
- [x] 131-04-PLAN.md (W2): Claims gate reads the banner's pending-change count and last-release version against the facts; three planted cases (56) and a stale-page proof
- [x] 131-07-PLAN.md (W2): `@qadi/effect-ui` barrel exports `HydrationMarker` and `StartupRecheck` type-only so its packed declarations can be named (TS2883); all 106 website fences compile against the ten tarballs; NPMD-03 back on Phase 131, the contingency withdrawn (D-19)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 131-05-PLAN.md (W3): Step 25 compiles every website fence against the ten packed tarballs with a planted src-only self-check; DoD rows 25 and 31 under Revision 1.32 and a reserved CCR

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 131-06-PLAN.md (W4): Getting Started compiled once against `@qadi/core@0.12.0`, each fence recorded; full `pnpm check` (or the stated fallback) and requirements marked on that evidence, NPMD-02 left for Phase 136
**UI hint**: yes

### Phase 132: Playground core

**Goal**: A visitor on `/playground` edits a policy, a subject and a resource and sees the decision, the trace and the explanation computed by the real `@qadi/core` build in the browser, with hostile input handled safely, the route loaded lazily within budget, and a state a visitor can share.
**Depends on**: Phase 130 (the claims gate evaluates the presets), Phase 129 (facts feed the version label). Independent of Phase 131.
**Requirements**: PLAY-01, PLAY-02, PLAY-03, PLAY-04, PLAY-05
**Research**: yes, and a spike opens the phase: the browser bundle and cold start; whether `fromJson`, `decide` and the subject layer yield a renderable trace; Vite resolving the built `@qadi/core` `lib/` (a `prebuild`/`predev` workspace build, not a dev alias to `src`); the public untrusted-decode seam for policy JSON. If the spike fails, the fallback is a viewer of scenarios pre-computed by the real evaluator.
**Plan order (required)**: spike, then the engine (a pure function of the policy text and the subject text that decodes only through core's untrusted-decode path and has no logic of its own), then the route, presets and share link, then the claims gate's preset check and the budget measurement.
**Success Criteria** (what must be TRUE):
  1. A visitor edits policy JSON, a subject and a resource, runs it (button or Ctrl+Enter) and sees the decision, the trace and the explanation; a test pins that the browser path returns the same decision as Node evaluation for every preset (PLAY-01).
  2. A wrong field, a policy nested 50,000 levels deep and a multi-megabyte string each produce a readable decode error, never a hang, a crash, a raw `RangeError` or code execution, and all output renders as text nodes (PLAY-02).
  3. Four to six presets are offered, including the landing's editor and anonymous scenarios and an "unwired resolver denies" case; the claims gate evaluates each preset in Node and fails when its expected decision differs (PLAY-03).
  4. A playground state can be shared by URL; opening a shared URL decodes it through the same guarded path, and a hostile or malformed fragment falls back to the default with a readable error (PLAY-04).
  5. The playground loads lazily on its own route within a 200 KB gzip budget and the landing bundle contains no Effect (both measured and recorded); the page labels the trace as the developer view and says it evaluates `main`; `PRODUCT.md` no longer says no evaluator exists (PLAY-05).

**Plans**: 10/10 plans complete

Plans:
**Wave 1**
- [x] 132-01-PLAN.md (W1): Spike, part 1: the walking skeleton (website depends on the built core, `/playground/` evaluates one scenario in a module worker, CSP meta), `scripts/lib/website-bundle.mjs` figures, and the Node-side criteria C1, C3, C4, C5, C6, C8 recorded

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 132-02-PLAN.md (W2): Spike, part 2: the website's Playwright harness (`e2e` script, `check` unchanged), C2 cold start and C7 CSP through the inline-script exits in the UI-SPEC's order

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 132-03-PLAN.md (W3): The spike verdict over C1 to C8; on a fail only, the build-time preset viewer, the harness, PRODUCT.md, requirements and roadmap brought into line, and a drift ledger (D-03)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 132-04-PLAN.md (W4): Engine pinned: the website vitest suite wired into `check` with the e2e step, equality with a core reference, refusals, the 65,536 bound at its edge, check order, failures, the hostile vectors timed, and the banned-sink scan with planted cases

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 132-05-PLAN.md (W5): Six presets, the full page for the decided path (build-time default, notes from the facts, shared view module), browser equals Node per preset, the landing tie, the landing proven Effect-free in the browser, and the UI-SPEC's preset 6 rows corrected

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 132-06-PLAN.md (W6): Playground in the site navigation (docs header and every standalone page, checked inside the nav element) and the navigation backstops in Playwright

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 132-07-PLAN.md (W7): Refusals marked on their field, every lifecycle state (20 s and 3 s caps, Crashed, no Worker), keyboard, focus, aria-busy, reduced motion, contrast, the hostile vectors through the UI and the 320px layout

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 132-08-PLAN.md (W8): Share by URL: `#preset=<id>` and `#v1.` (deflate-raw, URLSearchParams), the 32,768 cap counted on `location.hash` with its `#`, the guarded open with every refusal named, the clipboard fallback, and the too-large and no-compression lines

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 132-09-PLAN.md (W9): Claims gate `[presets]` (every preset evaluated in Node, the landing tie) and `[playground-budget]` / `[effect-isolation]` from `dist/`, each with planted cases and the first figures recorded

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 132-10-PLAN.md (W10): DoD rows 26 and 31 under Revision 1.34 with a reserved CCR, PRODUCT.md and DESIGN.md corrected, `pnpm check:pr` plus the separate mutation run (scratchpad script or the eight Stryker configs directly), PLAY-01 to PLAY-05 marked
**UI hint**: yes

### Phase 133: Playground depth

**Goal**: The playground grows from one decision into a policy workbench: several subjects checked at once, a diff of two traces, a "who can do this?" answer, the SQL a policy compiles to, and an editor that highlights JSON without trapping the keyboard.
**Depends on**: Phase 132
**Requirements**: PLAY-06, PLAY-07, PLAY-08, PLAY-09, PLAY-10
**Research**: yes. Where `diffTraces` lives and whether it imports without React; whether `@qadi/predicate-sql` bundles for the browser; what CodeMirror adds (lean CodeMirror measured at about 113 KB gzip) against the 200 KB budget, with loading the heavy pieces on demand as the stated option.
**Success Criteria** (what must be TRUE):
  1. An assertions table runs several subject and expected-decision rows at once and marks each row as matching or differing from the real decision (PLAY-06).
  2. A diff view compares two traces (`diffTraces`) and shows what changed between them (PLAY-07).
  3. A reverse-query tab answers "who can do this?" over a list of subjects through `decideSubjects` (PLAY-08).
  4. A SQL tab shows the policy compiled to a `WHERE` fragment through `toPredicate` and `@qadi/predicate-sql`; a policy that cannot compile shows a readable message, not a blank tab (PLAY-09).
  5. A CodeMirror editor highlights JSON and stays keyboard-accessible (Esc then Tab leaves it), the plain textarea remains the fallback, and the route still loads within Phase 132's 200 KB gzip budget with every tab and the editor, the recorded size showing it (PLAY-10).

**Plans**: 10/10 plans complete
**UI hint**: yes

Plans:
**Wave 1**
- [x] 133-01-PLAN.md (W1): The editor tracer: six exact CodeMirror/Lezer pins (release age of 14 days or more) and `@qadi/predicate-sql` added, with the lockfile diff checked; the lazy editor on the three JSON fields with the plain-text toggle; the bundle gate counts the `editor` and `worker` figures, adds `[editor-isolation]` and planted boundary cases, and records the real figure before any tab UI is built

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 133-02-PLAN.md (W2): The editor finished: Esc hints and aria wiring, the chunk states (loading, not loaded, one retry), the toggle's focus rules, refusal marks on the editors, and the CSP pinned with the editor loaded

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 133-03-PLAN.md (W3): Both field modes in e2e: `chromium` and `chromium-editor` projects, the field helpers, the textarea kept as the source of truth, and the 132 specs ported off direct textarea writes

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 133-04-PLAN.md (W4): The engine for every tab in the worker: `runSql`, `runAssertions`, `runWhoCan` and `makeDiffSession`, the closed `kind` dispatch, the shared limits, and the equality and hostile tests in Node and the worker

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 133-05-PLAN.md (W5): The tab strip and per-kind request lifecycle, the shared status block, and the SQL tab (fragment, parameters, constants, Not compilable), with `[presets]` holding both SQL answers

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 133-06-PLAN.md (W6): The Assertions tab: rows of subject and expected decision marked Matches, Differs, Refused or Failed, the 20-row cap, focus moves, and preset rows checked by `[presets]`

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 133-07-PLAN.md (W7): The Who can tab through `decideSubjects`: count line first, rows grouped allowed, denied, failed in input order, the 100-subject cap, preset lists checked by `[presets]`, and the Subjects field as the fourth editor

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 133-08-PLAN.md (W8): The Diff tab: pin a decided run in the worker, `diffTraces` rows with `flippedAt` called out first, every baseline sentence, and the baseline lost on a worker restart

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 133-09-PLAN.md (W9): Every tab equals Node for every preset, the hostile vectors through each new input at 320px, the nine layout backstops, the new contrast pairs and reduced motion

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 133-10-PLAN.md (W10): The finished route's budget figure recorded in the gate and DESIGN.md (checked to agree), D-20a cuts only under 8 KB of headroom, the sink scan's floor at 13 files, and the full website check and claims gate

### Phase 134: Landing value

**Goal**: A developer who lands on qadi.dev learns from the hero what problem Qadi removes, sees everything that ships without a longer page, can compare Qadi honestly with the alternatives, and finds the Part 11 control table on the Compliance page.
**Depends on**: Phase 129 and Phase 130 (the gates check the new copy as it lands), Phase 132 (the hero and the panel link the playground)
**Requirements**: LAND-01, LAND-02, LAND-03, LAND-04, LAND-05, LAND-06, LAND-07
**Research**: yes. Every competitor cell (CASL, Casbin, Oso, OPA, Cerbos, SpiceDB, OpenFGA) is re-verified the day it ships, Oso's open-source status in particular; Part 11 section numbers are re-checked against eCFR; the owner reads and approves the Part 11 table before it ships (a checkpoint).
**Plan order (required)**: plan 1 decides the landing section list, the page-length budget and the animated-region budget (target two, each with a pause control) before any copy, because adding sections and cutting length in separate plans is how the page gets worse; plan 2 is the mechanical, no-behaviour-change split of `index.astro` into one component per section; then the copy and the new routes. Phase 135 verifies the budgets.
**Success Criteria** (what must be TRUE):
  1. The hero states the outcome for the reader, with "Get started" (to the quickstart) as the main button, an install line and a link to the playground; section 01 is the reader's problem (checks scattered across handlers, denials nobody can explain, fields leaking, the UI and the API disagreeing), and the predecessor story has moved to the proof section or the blog (LAND-01, LAND-02).
  2. `/features`, `/models` and a packages index list everything with counts derived from the data; the landing shows a curated set with "All N" links and no "+N more" collapse remains; the Promise path is visible ("no Effect knowledge needed", `effect` still stated as a peer dependency) and `@qadi/effect-ui` is on the page; the landing stays within the page-length budget plan 1 set (LAND-03, LAND-04).
  3. `/compare` groups alternatives by architecture (embedded library: CASL, Casbin, Oso; sidecar decision service: OPA, Cerbos; Zanzibar-style service: SpiceDB, OpenFGA), each cell yes, partial or no with footnotes, carries a date stamp, includes rows where Qadi loses and ends with "when not to use Qadi" (LAND-05).
  4. A "one policy, three surfaces" panel shows one policy guarding a route, gating `<Can>` and compiling to SQL, using only exports a package root exports (LAND-06).
  5. The Compliance page has a Part 11 "control → Qadi supports / you provide" table with no empty "you provide" cell and no certification wording, check glyph or verdict green; it states that there is no tamper-evidence, that timestamps come from the host clock and that row immutability belongs to the store; the owner has reviewed it (LAND-07).

**Plans**: 11/11 plans complete
**UI hint**: yes

Plans:
**Wave 1**
- [x] 134-01-PLAN.md (W1): The budgets before any copy: today's landing measured in the suite's own condition, `landing-budget.js` (nine section ids from `pageSections`, two named regions, two derived pixel ceilings) and the `[landing-budget]` rules with planted cases, self-checked but not yet judging the page

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 134-02-PLAN.md (W2): The mechanical split of `index.astro` into one component per section, proved byte-identical with `cmp` and `diff -rq`

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 134-03-PLAN.md (W3): One policy, three surfaces in section 02 (route, `<Can>`, SQL computed at build from the preset) and the Promise callout, every line compiled against the packed packages; `[api-name]`, `[presets]` and the link gate's `#preset=` rule extended

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 134-04-PLAN.md (W4): `/packages/` and the one server-only package facts join the landing shares

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 134-05-PLAN.md (W5): `/features/` and `/models/` (with the static role DAG), the demo line in words, and `[index-count]`

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 134-06-PLAN.md (W6): `/compare/` with every competitor cell read from its primary source on the day, grouped by architecture, the rows Qadi loses, "When not to use Qadi", and `[compare-table]`

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 134-07-PLAN.md (W7): The two animated regions server-rendered with their pause controls, the typing animation and the rotating stars gone, the "Why one Schema" panel and the closing actions

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 134-08-PLAN.md (W8): Section chrome from one `SectionHead` component and the tightened spacing, no number changed

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 134-09-PLAN.md (W9): The one restructure commit: outcome hero, the reader's problem, curated sets with "All N" links, where it sits, the marquee, canvas, cycles and collapses deleted, nine sections, the footer, and `[landing-budget]` plus the height spec switched on

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 134-10-PLAN.md (W10): Contrast, type ramp, 320 px and the UI backstops across the landing and the new pages; DoD rows 25, 26, 30 and 31 under one Revision and one reserved CCR

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 134-11-PLAN.md (W11): The Part 11 table on Compliance from eCFR read on the day, the three disclosures, `[part11-table]`, and the blocking owner review (the phase's only non-autonomous plan)

### Phase 135: Site UX

**Goal**: The site looks and behaves as one product at every viewport width, in every engine and in every share preview.
**Depends on**: Phase 134 (the landing's final sections and hero code must exist before overlap, contrast, motion and length are fixed)
**Requirements**: SUX-01, SUX-02, SUX-03, SUX-04, SUX-05, SUX-06
**Research**: none. Browser behaviour of the Arabic wordmark is checked in Chromium, Firefox and Safari (not yet observed). The Arabic wordmark uses IBM Plex Sans Arabic; the exception to "three faces, three jobs" is recorded in `DESIGN.md` in the same change.
**Success Criteria** (what must be TRUE):
  1. From 360px to 1920px the scroll-spy label and the section rail never overlap content, every line of the hero code meets WCAG AA contrast, and no hero line wraps mid-token on mobile (SUX-01, SUX-02).
  2. The landing has at most two auto-animated regions, each with a pause control, honours `prefers-reduced-motion`, and its page length is within the budget Phase 134's first plan set (SUX-03).
  3. The Arabic wordmark قاضي renders with joined letters in Chromium, Firefox and Safari (IBM Plex Sans Arabic, `lang="ar"`, no letter-spacing), and `DESIGN.md` records it as the one exception (SUX-04).
  4. The header, with Home and Search, is the same on the landing, docs, blog and compliance pages, and the blog uses the brand fonts (SUX-05).
  5. `/favicon.svg` resolves, every page has an og:image showing the wordmark and title with no numbers baked in, and the site builds with no Starlight 404 warning (SUX-06).

**Plans**: 14/14 plans complete

Plans:
- [x] 135-01-PLAN.md — Self-hosted faces through Astro's Fonts API; three-engine heights; the hero code scrolls inside itself
- [x] 135-02-PLAN.md — The Arabic wordmark component; Firefox and WebKit projects; `[arabic-wordmark]`; Search, 404 and i18n trials
- [x] 135-03-PLAN.md — One standalone shell (`SitePage`) and one link list on every page
- [x] 135-04-PLAN.md — The blog on the shell in the brand faces; one head helper
- [x] 135-05-PLAN.md — The header at every width, docs parity, 44 px targets, `[site-header]`
- [x] 135-06-PLAN.md — Search on every header, indexed standalone pages, `#search`
- [x] 135-07-PLAN.md — The standalone mobile menu; the six-page check at 360 px
- [x] 135-08-PLAN.md — The section rail and its label; the hero-code matrix and contrast specs
- [x] 135-09-PLAN.md — Motion and page length in three engines; the spacing trim
- [x] 135-10-PLAN.md — Favicon, apple-touch icon, `[head-asset]`; the `canvaskit-wasm` checkpoint
- [x] 135-11-PLAN.md — Per-page og cards and `[og-meta]`
- [x] 135-12-PLAN.md — The branded 404 and `[build-warning]`
- [x] 135-13-PLAN.md — DESIGN.md, PRODUCT.md, the DoD rows, one CCR, the UAT file
- [x] 135-14 (gap closure, no PLAN file) — `disable404Route: true`: the build prints no 404 warning, `[build-warning]`'s allow-list is empty

**UI hint**: yes

### Phase 136: Docs that teach

**Goal**: After v1.16 (branch `devtools`) has merged into `website`, a new reader can run the quickstart, follow the example app, and find every concept, guide and term in teaching order. The phase opens with that merge (`git fetch`, merge `devtools`, resolve once, re-run the full `pnpm check`), so every edit to a file v1.16 touches happens here, after it and never before.
**Depends on**: v1.16 merged into `website` (hard dependency; this phase does not start without it), Phase 131 (the tarball gate and `pack-sandbox.mjs` that LEARN-01 and LEARN-08 use), Phase 135
**Requirements**: LEARN-01, LEARN-02, LEARN-03, LEARN-04, LEARN-05, LEARN-06, LEARN-07, LEARN-08, LEARN-09, NPMD-02
**NPMD-02 (split, 131-CONTEXT D-10)**: Phase 131 delivered the package pages. This phase owns the rest: the unreleased notice on the `0.13:` sections of `upgrading.md`, that page's `pnpm add @qadi/effect-ui …` line removed, and the live `[unpublished-install]` claims rule. NPMD-02 is checked here.
**Research**: none (content plus conflict resolution). Gate 14 adopts the shared pack routine here; if Phase 131 took the contingency, the tarball switch for the doc-examples gate lands in this phase's first plan after the merge.
**Success Criteria** (what must be TRUE):
  1. Getting Started is a runnable quickstart with Effect and Promise tabs that prints an allow and a deny, and the gate runs it against the tarball and asserts the printed decisions, so a quickstart that compiles but fails to run turns the gate red (LEARN-01).
  2. A walkthrough of `examples/nextjs-newsroom` is excerpted from the real files at build time (changing the example changes the page) and links `examples/http-advanced` as the next step, and the Concepts sidebar is in teaching order through explicit slugs, not alphabetical (LEARN-02, LEARN-03).
  3. Guides exist for error handling (`EvaluationError` versus `AccessDenied` and how each maps to HTTP), multi-tenancy, performance and caching, persisting policies (`fromJson`, roles live in code), testing, migration from hand-rolled checks, CASL or OPA, and an FAQ; every wrong example from the review is corrected, runnable-looking ` ```ts ` blocks are compiled examples, and every package page has an install line with peer ranges and opens with a minimal example (LEARN-04, LEARN-05).
  4. Spec ids and predecessor history are out of user prose (design-note asides or footer links), jargon links to the glossary on first use with port, obligation, sink and enforce versus report added, and "Upgrading to 0.11" is an unversioned "Upgrading" page split per version with unreleased versions marked and its sidebar label fixed (LEARN-06, LEARN-07).
  5. Gate 14 uses the shared pack-sandbox library so one pack routine remains, `llms.txt` is generated from the docs at build time, and a full `pnpm check` is green on the merged tree (LEARN-08, LEARN-09).

**Plans:** 15/15 plans complete
**UI hint**: yes

Plans:
- [x] 136-01-PLAN.md (W1): Baseline of the merged tree; the CLI floor, bin-only cases and gate-count presence
- [x] 136-02-PLAN.md (W2): Gate 14 on `scripts/lib/pack-sandbox.mjs`, output identical but for the sandbox path; the dead reuse branch goes
- [x] 136-03-PLAN.md (W3): Facts `peers`, `installAs`, `PackageInstall`; site-wide tabs, frames and copy button; core and promise open with it
- [x] 136-04-PLAN.md (W4): The other package pages; `[package-page-opening]`; `[unpublished-install]`; the NPMD-02 lines
- [x] 136-05-PLAN.md (W5): The runnable quickstart; `[quickstart-run]` and `[quickstart-hero]`; the 0.12.0 run
- [x] 136-06-PLAN.md (W6): The example-app walkthrough from real regions; `Excerpt`; `[excerpt-region]`
- [x] 136-07-PLAN.md (W7): Sidebar in teaching order; guides for error handling, testing, persisting policies, multi-tenancy, performance
- [x] 136-08-PLAN.md (W8): Migration guides (hand-rolled, CASL, OPA), the FAQ, `/compare/` links, `[playground-preset-link]`
- [x] 136-09-PLAN.md (W9): One unversioned Upgrading page split per version, `ReleaseStatus`, the 0.12 and 0.11 fences
- [x] 136-10-PLAN.md (W10): `[uncompiled-program]` and every remaining import-bearing ` ```ts ` fence; the review's catches
- [x] 136-11-PLAN.md (W11): Design records from the spec, spec ids out of the prose, `[spec-id-in-prose]`
- [x] 136-12-PLAN.md (W12): Design notes and `[predecessor-in-prose]`; four glossary entries; `[glossary-first-use]` and its links
- [x] 136-13-PLAN.md (W13): `llms.txt` from the docs (`starlight-llms-txt` 0.12.0), `[llms-txt]`, the claims gate reads them
- [x] 136-14-PLAN.md (W14): The og card refuses a title with a digit (owner checkpoint first)
- [x] 136-15-PLAN.md (W15): DoD rows, Revision 1.40 and one CCR; all 36 steps run one by one on the final tree

### Phase 137: Devtools showcase

**Goal**: A developer can see what Qadi's devtools do in concrete debugging stories told with real captures of the dock in the example app. It runs after v1.16 has merged into `website` (through Phase 136), because the dock it shows and `docs/packages/devtools.md` are v1.16's.
**Depends on**: Phase 136 (v1.16 merged and settled; the example walkthrough exists to link)
**Requirements**: DEVX-01, DEVX-02
**Research**: none. The captures come from running the example app with the merged devtools, with the command and date recorded.
**Success Criteria** (what must be TRUE):
  1. A devtools showcase page walks through four stories with real dock captures from the example app: "why was this denied?", "which port was slow or failed?", "what did the server render, and what did hydration change?" and "replay this decision with a different subject" (DEVX-01).
  2. The landing links to the showcase, and the devtools docs page opens with one of those stories before the reference material (DEVX-02).
  3. Every devtools feature the page names exists in the merged `@qadi/devtools`, and the page passes the link and claims gates (DEVX-01, DEVX-02).

**Plans:** 18/18 plans complete
**UI hint**: yes

Plans:
- [x] 137-01-PLAN.md (W1): A simulation under the deterministic clock always finishes, with an armed Slow or Timeout too
- [x] 137-02-PLAN.md (W1): The example's dock gets the client log and the real ports, and its false sentences go
- [x] 137-03-PLAN.md (W1): The capture, alt-text and image-weight rules as a tested library
- [x] 137-04-PLAN.md (W2): Why not names a field the record does not carry, and leads with the blocker
- [x] 137-05-PLAN.md (W3): The calibration refusal says what differs, in the dock, the CLI and the MCP answer
- [x] 137-06-PLAN.md (W4): The register, invariants, overview, matrix and docs of the dock fixes, proven together on built packages
- [x] 137-07-PLAN.md (W5): The walk of the four stories, the manifest and the first story's captures
- [x] 137-08-PLAN.md (W6): The eighteen captures, from one run, each measured and looked at
- [x] 137-09-PLAN.md (W7): The figure component, the devtools page's opening story, the showcase page and its links
- [x] 137-10-PLAN.md (W8): The landing link within its measured height, the rules wired into step 36 (`node scripts/check-website-claims.mjs`), the definition of done
- [x] 137-12-PLAN.md (W9): Why not leads with a way in no blocker holds, from core's own row order to every surface (CR-02)
- [x] 137-13-PLAN.md (W10): A remedy that rests on what the record lacks says so, never "verified" or "does not suffice" (CR-01, CR-03)
- [x] 137-14-PLAN.md (W11): The refusal names what differs or says nothing was compared; the source switch, the empty field, the duration (WR-01, WR-02, IN-05, IN-06)
- [x] 137-15-PLAN.md (W12): Spec, docs and changesets of the dock fixes, and the built packages proven in the three examples
- [x] 137-18-PLAN.md (W13): A remedy is certain only where nothing unknown could turn it, in every source, and its edit is run under live answers (CR-04 to CR-06, WR-04 to WR-08)
- [x] 137-16-PLAN.md (W14): The tenth capture and three corrected crops, then all twenty from one run
- [x] 137-17-PLAN.md (W15): The page, the package page's opening story and the landing link in the reviews' words
- [x] 137-11-PLAN.md (W16): Every affected step of the root `check`, one `pnpm coverage` on an idle machine, each touched mutation suite once, DEVX-01 and DEVX-02

### Progress (v1.17)

**Execution Order:**
Phases execute in numeric order: 129 → 130 → 131 → 132 → 133 → 134 → 135 → 136 → 137 (131 and 132 may swap; 136 and 137 wait for the v1.16 merge)

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 129. Facts foundation and truth corrections | 7/7 | Complete    | 2026-12-05 |
| 130. Built-site gates | 4/4 | Complete    | 2026-12-05 |
| 131. Docs versus npm | 7/7 | Complete    | 2026-12-05 |
| 132. Playground core | 10/10 | Complete    | 2026-12-06 |
| 133. Playground depth | 10/10 | Complete    | 2026-12-06 |
| 134. Landing value | 11/11 | Complete    | 2026-12-07 |
| 135. Site UX | 14/14 | Complete    | 2026-12-07 |
| 136. Docs that teach | 15/15 | Complete    | 2026-12-23 |
| 137. Devtools showcase | 18/18 | Complete    | 2026-12-24 |
