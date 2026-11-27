# Wave 17 (v1.12): shared context for Phases 92–99

**Read first:** `.planning/phases/_SHARED-CONTEXT.md`. Its house rules, user preferences, verify-command hygiene and the
XC-05 mutation procedure all apply. **This file overrides only what it names:** the source, the base commit, the
numbering, the decisions and the per-phase evidence below.

**Source:** the 2026-11-27 architecture review,
`/private/tmp/claude-502/-Users-mohammadalmechkor-Projects-Perso-qadi/3d1453f7-cb7b-4d80-8449-7e5c9c91356e/scratchpad/architecture-review-20261127.html`
(session-scoped, outside the repo; it may be gone). Three read-only explorers walked the files most often changed across
the last seven milestone merges (devtools model/react; react hydration/gates/signals; core port reads and audit). Four
researchers then write `.planning/research/` (STACK, FEATURES, ARCHITECTURE, PITFALLS, SUMMARY). **SUMMARY.md is the
planner's primary input** once written. The milestone resolves all eight candidates, by a change or by a recorded
decision.

**Base commit:** the head of `arch-wave-17`, off `main` at `866622ef` (v1.11 merged as #166). Each phase's base is its
first commit's parent; that rule is unchanged from `_SHARED-CONTEXT.md`.

## Decisions (2026-11-27; locked)
- **D1 (scope, owner):** all eight review candidates become phases (92–99).
- **D2 (research, owner):** run; `.planning/research/` is this wave's research (it replaces Wave 16's files there).
- **D3 (order):** 92 → 99, strictly serial, in the review's rank. 92 before 95 (both edit `GatesFeed.ts`); 97 before 98
  (both edit `askSignature` in `PortAccess.ts`); 99 last (it edits files 93 and 95 settle: `DiagnosticsFeed.ts`,
  `TimelineFeed.ts`, `HydrationEvent.ts`, `DeveloperSignals.ts`, `StoppedBox.tsx`).
- **D4 (branch):** `arch-wave-17` off `main` at `866622ef`. No merge, no push, no release.
- **D5 (Phase 98):** opens with a benchmark spike against `pnpm bench`; AGENTS.md §5's traced port reads and ADR-QD-203's
  benchmark gate stand unless the spike's measurement and an ADR say otherwise. Closing the phase as a recorded
  rejection (ADR + CCR, no code change) is an acceptable outcome.
- **D6 (grey areas):** every other choice is decided at its phase's discuss step under the owner's standing instruction
  (take the most complete, clean design; breaking changes are fine with a **Breaking** changeset and an upgrade-guide
  entry) and recorded there as decided, with the rejected options. Wave-wide changeset policy carries over from Wave 16
  (one patch per edited public package; package-private moves need none).

## Execution order
Phases run strictly one at a time, in numeric order (92 → 99): every records plan edits the same spec registers, and
`use_worktrees` is false.

## Numbering reserved for v1.12
Next free on `866622ef`: ADR-QD-205, CCR-QD-484, BEH-QD-796, INV-QD-429. The highest ARCH id in use is ARCH-138
(ARCH-139…146 are this wave's).

**The whole block below is reserved** in the shared reservation file
(`$(git rev-parse --git-common-dir)/qadi-reserved-ids.json`), set to CCR 491, ADR 212, BEH 835, INV 444 on 2026-11-27.
- **Never run `node scripts/next-id.mjs` while executing these phases**: every call writes a reservation.
- If a reservation goes unused, name it in the phase's CCR row ("Unused: …"). A phase that needs no new ADR (an amendment
  of an existing one suffices) leaves its ADR number unused and says so.
- Pass `--date 2026-11-27` (or the real date of the edit) to `spec-revise`.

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

ADR Document IDs must equal the file number (gate 10).

## Per-phase evidence (from the review; line numbers against `866622ef`, re-verify before planning)

### Phase 92 (ARCH-139, devtools) — the gates join reads the feed's closed unions
- `packages/devtools/src/model/GatesFeed.ts` produces `RegistryRead` (`Unwatched | Read | Failed`) and `AskedRead`
  (`Unhanded | Read | Failed`) inside `GatesSnapshot`.
- `packages/devtools/src/model/DockModel.ts` ≈264–310: `registryInput`, `askedInput` (two `Match.type` projections into
  optional fields), `JoinKey { feed, supplied, unsampled }`, `joinInputOf`. The unsampled rule also at ≈409.
- `packages/devtools/src/model/Gates.ts` ≈305–372: `JoinInput` (`gates?`, `failed?` — "when set it wins, and `gates` is
  ignored"), `questionsViewOf`, `gatesViewOf`, `joinQuestions` (re-checks `input.failed === undefined` twice); unsampled
  read at ≈332.
- Tests: 19 `joinQuestions(...)` calls in `Gates.test.ts`; also `Lens.adapter.test.tsx`,
  `Lens.questions.characterisation.test.tsx`.
- ADRs: ADR-QD-162 (gates are the dock model's eighth store), ADR-QD-169 D6–7 (questions panel's two host inputs are one
  feed). Neither decided the record's shape.

### Phase 93 (ARCH-140, react) — hydration is tested through its plan
- `packages/react/src/HydrationEngine.ts`: `planDehydration` ≈437 and `planHydration` ≈603 are pure and return
  `{ value, events }`, private; `dehydrateWith` ≈493 passes `leftOut`; `hydrateWith` ≈714 passes `dropped`;
  `dehydrateDecisions` ≈737 is the same function under a second name (four test files use the private name).
- `packages/react/src/HydrationEvent.ts` ≈148: `HydrationHooks { leftOut?, dropped?, mismatch? }`; both planners are
  typed `ReadonlyArray<HydrationEvent>` (the full union), so a wrong-side event compiles, is counted, never reported.
- `packages/react/src/SeededQuestion.ts` ≈231 passes `mismatch`.
- 12 `Hydration*` test files (~3.9k lines) read deltas of the default metric registry
  (`test/HydrationDropEvents.test.ts` header: "a test cannot scope").
- ADRs: keeps ADR-QD-183's buckets and ARCH-60's projection table; reopens ADR-QD-078 / ARCH-51 ("private so a second
  caller can't skip the report") — ADR-QD-099's closed `exports` map keeps a package-private plan unreachable.

### Phase 94 (ARCH-141, audit) — fold the cycle-dodge files
- `packages/audit/src/CodecMade.ts` (59 lines): exports `markCodecMade` (≈30), `RowsRefusalCases` type (≈42),
  `isCodecMade` (≈58). Imported by `AuditEntry.ts` (≈46), `HostBatch.ts`, `ArchiveFacts.ts` (≈36).
- `HostBatch.ts` ≈75 `isCodecMadeRow`: a second guard because `CodecMade.ts` cannot name `AuditEntry`; it builds the
  `RowsRefusalCases` values (≈27–28) beside `NowRefusalCases`.
- `packages/audit/src/UnwrittenRow.ts` (40 lines): `UnwrittenTag` (≈24–29) restates `UnwrittenStaging`'s three tags
  structurally; `AuditWriteReport.ts` imports from both it and `AuditWriteOutcome.ts`; `UnwrittenRow.tst` pins the
  structural type.
- `AuditEntry.ts` imports nothing else from audit; `HostBatch.ts` already imports `AuditEntry`. The no-cycle claim is
  from reading imports; prove with `pnpm circular`.
- ADRs: ADR-QD-190, ADR-QD-202 D1 ("CodecMade stays a leaf"), ADR-QD-161 D3 (names the file); ADR-QD-204's fold table.

### Phase 95 (ARCH-142, devtools) — the configure prologue owns the held input
- `packages/devtools/src/model/ConfigurePrologue.ts`: `makeConfigure` takes five callbacks plus `steps`; body ≈5 lines;
  `ConfigurePrologue.test.ts` (161 lines) pins call order of `held`/`same`/`hold`.
- `held: () => held, hold: (wanted) => { held = wanted; }` and `closed: runs.closed` restated in `TimelineFeed.ts`
  ≈190–199, `DiagnosticsFeed.ts` ≈208–218, `GatesFeed.ts` ≈281–291.
- "An unchanged two-field snapshot publishes nothing" hand-written in `DiagnosticsFeed.show` ≈179–183 and
  `GatesFeed.publish` ≈223–227; `ExternalStore.ts` ≈153 `sameFields` already states it.
- `GatesFeed.readRegistry`/`readAsked` ≈180–221 repeat "keep the previous value when the failure key is the same" with
  two key variables.
- ADRs: ADR-QD-192 D2, ADR-QD-200 D4 (one prologue, not this interface).

### Phase 96 (ARCH-143, react) — gate-kind facts beside `GateKind`
- `packages/react/src/GateWriter.ts`: `GateKind` ≈32; `GateIdentity.wraps` ≈308; `sameIdentity` ≈323 compares `kind`,
  `atom`, `wraps`, `marker`; `reconcile` ≈388 reads `identity.wraps`.
- `packages/react/src/useGate.ts`: `KIND_FACTS` ≈51–61 (`wraps`, `grouped` per kind); `useGates` passes `wraps` twice
  (≈245, ≈251). `GateInstance.element`'s doc states the "only Can/Cannot" rule a third time.
- `test/GateWriter.reconcile.test.ts` ≈52 defaults `{ kind: "useCan", wraps: false }`, overrides `wraps: true`; ≈337 pins
  "re-registers when only wraps changed" (unreachable in production).
- ADRs: amends ADR-QD-186 D3 (compared fields); moves ADR-QD-111's `KIND_FACTS`; ADR-QD-140 (React-free below the atom
  set).

### Phase 97 (ARCH-144, core + devtools) — the signature answer goes into the one verdict row
- `packages/core/src/PortAccess.ts` ≈600–606: `askSignature` turns the list into `{ matched, onFile }` via
  `signatureAnswerOf`; the span's `disclose` calls `signatureMatches` separately.
- `packages/core/src/LeafNeeds.ts` ≈386 `LEAF_VERDICTS.HasSignature` turns that into an outcome; `LeafNeeds` imports a
  type from `SignatureHistory.ts` (≈119, ≈166). `SignatureMatch.ts`.
- `packages/devtools/src/model/Remedies.ts` ≈605, ≈635 re-check "held" with `answer === "Acted"` and `answer.matched` —
  a third reader outside INV-QD-353's "one row both interpreters read".
- ADRs: ADR-QD-167 (each leaf's answer becomes a verdict in one row), ADR-QD-189 (fixed the judgements' return types;
  rejected a boolean, not an outcome).

### Phase 98 (ARCH-145, core) — one leaf read keyed by leaf tag (spike first)
- `packages/core/src/PortAccess.ts`: `resolveAttribute`/`readAttribute` ≈439–467, `readActed` + `askActed` (2 overloads)
  ≈497–540, `askRelationship` ≈552, `askCustom` ≈568, `askSignature` ≈594 — each `port.asks[tag](leaf, { subject,
  resource })` → `readScoped`/`readUnscoped` under its own `Effect.fn(port.span)`.
- `MissingResourceId`'s name (`leaf.event` / `leaf.relation` / `leaf.meaning`) passed by hand at 3 sites here and at
  `DecisionHistory.ts` ≈397, `SignatureHistory.ts` ≈491.
- `packages/core/src/Walk.ts` four port arms: `evaluateActed` ≈185, `evaluateHasRelationship` ≈242, `evaluateHasCustom`
  ≈260, `evaluateHasSignature` ≈278.
- Constraints: AGENTS.md §5 (port reads stay traced `Effect.fn`; `UNTRACED_BUDGET`), ADR-QD-203 (benchmark before
  `scopedCall` moves), interpreter typing (relationship/custom/signature never take `"toPredicate"`). ADRs 109, 134, 203.
- `PortAccess.test.ts` has 25 per-read cases a leaf-tag table could replace.

### Phase 99 (ARCH-146, devtools + react) — the review's small finds
- Pre-build placeholders: `DiagnosticsFeed.ts` ≈122–137 `idleDiagnostics(options)` restates "options present ⇒
  `Starting`"; `TimelineFeed.ts` ≈142–157 `idleTimeline` (7-member inert `TimelineStore` copy), `idleTimelineStatus`;
  `QuestionsPanel.tsx` ≈94 `NO_HYDRATION`; `useSimulationSession.ts` ≈39–45. ADR-QD-173 D5 keeps placeholders private;
  ADR-QD-192 records the `Starting, Off, Starting` bug this coupling produced.
- Hydration vocabulary: `HydrationDrop`, `HydrationDropReporter`, `HydrationMismatch`, `HydrationMismatchReporter` live
  in `DeveloperSignals.ts`; `DecisionEntry` in `HydrationEvent.ts`; `HydrationSeedLookup` declared in the engine
  (≈721), implemented in `QadiAtoms.ts` (≈336), returns `SeedSlot` from `SeededQuestion.ts`. Re-export chain Engine ≈79
  → QadiAtoms ≈40 → index ≈42; stale "DeveloperSignals.ts stays out of the barrel" comments (Engine ≈77, QadiAtoms ≈38).
- `DeveloperSignals.ts` ≈293–299 `EntryFacts.resolved` / `Resolution` filled on every `SIGNALS` row (≈406–451), never
  read (only `.often` ≈490 and `.entries[entry].option` ≈508); `test/DeveloperSignals.test.ts` ≈137 admits it. ADR-QD-184
  D1.
- `StoppedBox.tsx`: 8 props; `FEEDS` table ≈55–60 keys test-id prefix and focus target, while lead/body/labels come from
  `TimelineNotice.tsx` and `DiagnosticsNotice.tsx`; header comment ≈7 half wrong. ADR-QD-197, ADR-QD-201.

## Looked shallow, earns its keep (do not reopen)
`makeDerivedStore`, `makeStatedRun`, `callAll`, `StopLedger`, `RegistryLease`/`RegistryOwner` (ADR-QD-199),
`scopedCall` (ADR-QD-203, benchmark-gated), `PortDerivation`, CircuitBreaker `step` (ADR-QD-158), `AuditWriteReport`,
the `LeafNeeds` tables, `HostBatch` admission order, `PAYLOAD_PRODUCERS`/`PAYLOAD_REASONS` (ADR-QD-183 D4),
`hydrateDecisions → atoms.hydrate → hydrateWith` (ADR-QD-039/080), `DevtoolsFeed.runtimeLayer`.
