# Project Retrospective

*A living document updated after each milestone. Lessons feed forward into future planning.*

## Milestone: v1.0 — Arch Wave 5

**Shipped:** 2026-11-09
**Phases:** 9 | **Plans:** 33 | **Sessions:** not tracked

### What Was Built
- ARCH-46: one enforcement module for every `@qadi/http` request path, which fixed the missing `SubjectExtractionFailed` log on unguarded port routes (ENF-03).
- ARCH-47: one span projection per port (`pose`/`disclose`) and one `readPort` body, so local and served spans are equal.
- ARCH-48: `ArchiveFacts.ts` shared by the audit archive's writer and reader, plus the new `SequenceNumberInvalid` refusal.
- ARCH-49 to ARCH-52: single owners for gate instrumentation, decision-log HTTP, hydration in both directions, and the remote-port route address.
- ARCH-53: serving tables derived from a serving facet on each port description (ADR-QD-114), and `mapPorts` removed (Breaking).
- ARCH-54: `SinkEmit` owns every sink record, and the refusal vocabulary moved to `JsonRefusal.ts`.

### What Worked
- One phase per review finding, each with its own reserved ARCH/ADR/CCR numbers. Phases stayed independent, and an unused number was simply recorded as unused.
- Characterisation tests landed before the refactor moved anything (03-01's fast-check properties, 06-01's pinned outputs), so "behaviour unchanged" was proven, not asserted.
- The code-review → disposition → fix loop caught real defects after verification had passed: WR-01 in phases 02, 03, 07 and 09 (e.g. the obligation record being projected after the handler ran).
- The human checkpoint before amending ADR-QD-094 (Phase 8, D-01) kept the one cross-cutting design change deliberate.

### What Was Inefficient
- The literal `pnpm check:pr` could not run on the Fedora dev host (sudo-only `playwright install --with-deps`), so every phase spent effort on workarounds until Phase 06 found the podman Ubuntu container route.
- The full `pnpm check` (with mutation) does not fit the 60-minute CI job limit on the Node 26 leg, so "green CI" needed per-leg interpretation.
- Verification reports went stale whenever a later phase touched a file they covered. Four phases had to be re-verified at milestone close.
- Requirement ranges (`XC-01..05`) in ROADMAP could not be parsed by `phase.complete`, so traceability rows drifted (ENF-03 stayed unticked though satisfied).

### Patterns Established
- Package-private leaf modules (`AuthorizeRequest.ts`, `ArchiveFacts.ts`, `DecisionLogHttp.ts`, `PortRouteAddress.ts`, `JsonRefusal.ts`) as the home for one concept, kept out of the barrel per ADR-QD-099.
- An ADR only when a documented contract changes; otherwise a CCR row (Phases 5, 6, 7, 9).
- UAT checks that commands can settle are run by the agent (push + `gh workflow run check.yml`), not asked of the user.

### Key Lessons
1. Fix the dev-host merge-gate route before the first phase. A container that runs the literal gate saves a workaround in every phase.
2. Name requirements explicitly in ROADMAP (no ranges), so tooling can keep traceability honest.
3. Expect shared hot-spot files to invalidate earlier verification reports. Re-verify at close rather than treating stale as failed.
4. Run the review-fix loop even after verification passes. It found defects verification missed.

### Cost Observations
- Model mix: planning on opus; verification and plan checking on sonnet.
- Sessions: not tracked.
- Notable: 240 commits in two days. Four parallel re-verifications at close took about 1–2 minutes each.

---

## Milestone: v1.2 — Arch Wave 7

**Completed:** 2026-11-12 (not merged, not released)
**Phases:** 9 | **Plans:** 38 | **Tasks:** 75 | **Sessions:** one autonomous run (`/gsd-autonomous`), with context compactions

### What Was Built
- ARCH-69/70: a port's request key is derived from its wire question, and the request each policy leaf asks is stated once (`asks`). One `readScoped`, with one span, serves the three resource-scoped ports.
- ARCH-71: each sink record's fields are one `Schema.Struct`. The class, the v2 wire struct and the projection derive from it, and the wire stayed byte-identical.
- ARCH-72/73/74: `prepareSource` owns the simulation source rule. The Simulator is a scoped session that owns its runs through a `FiberHandle`, and the dock is one headless `makeDockModel`.
- ARCH-75: `addGuardedRoute` is the one bare guarded route constructor. The `/__permissions` routes moved out of the registry module.
- ARCH-76: the gate writer is a React-free leaf with a pure `reconcile`, and the test-only hook is deleted.
- ARCH-77: three facts are each stated once now: port name and span (`PortName.ts`), hydration's withheld fields, and devtools' failure sentence.

### What Worked
- Human decisions were answered up front, in one file (`_DECISIONS-v1.2.md`, D-01 for 22/23/25/28), so the run paused for the user only twice: the Phase 25 visual check and the tech-debt question.
- Each phase had a per-file Stryker baseline committed before any source change (WX-05). It caught real drops at phase end (`SimulationSession.ts`, `HydrationEngine.ts`) and at the milestone close (`SignatureHistory.ts`). Every drop was closed with a test, never by re-baselining.
- The review → fix → re-review loop found a warning in most phases after verification passed (e.g. Phase 29 WR-01, an ADR still naming the old home of `PortName`).
- Red tests committed before the refactor (26-01's sixteen dock rules, 25-01's 31 session tests) made "behaviour unchanged" checkable.

### What Was Inefficient
- `astro check` waited on an install prompt, and one `pnpm check:pr` run hung for 30 minutes before anyone noticed. The gate only runs reliably with stdin closed.
- Phases 21–23 went stale again because later phases touched the files their reports covered. They were re-verified at close, the same as v1.0.
- `phase.complete` could not update REQUIREMENTS.md's grouped traceability rows, so they were updated by hand again (v1.0's lesson 2, not applied to the table shape).
- `scripts/spec-revise.mjs` silently drops its document argument without `--date`.
- A network failure in 28-03 needed a resume.
- v1.1 was merged (#155) but never closed as a GSD milestone, which left its phases and requirements unarchived for v1.2's close to find.

### Patterns Established
- A decisions file answered before the run (`_DECISIONS-v1.2.md`). Each checkpoint plan quotes the human's words into its ADR.
- A mutation re-check at milestone close (`*-mutation-recheck.json`) on top of the per-phase check, because later phases can lower an earlier phase's file.
- A finding that only an untyped caller can reach is recorded as tech debt, not pinned by a test that would lock in the bad behaviour.

### Key Lessons
1. Close each milestone in GSD as soon as it merges. An unarchived milestone leaks into the next close.
2. Run `pnpm check:pr` with `< /dev/null` until gate 15's install prompt is fixed, and treat a step silent for more than 10 minutes as hung.
3. Make REQUIREMENTS traceability one row per ID, so `phase.complete` can tick it. A grouped table drifts every milestone.
4. Re-measure mutation for every touched file at close, not only per phase.

### Cost Observations
- Model mix: opus for the orchestrator and every subagent (planner, executor, reviewer, verifier).
- Sessions: one long autonomous run across several context compactions.
- Notable: 272 commits over two days. Stryker runs strictly one at a time, and they were the longest step of each phase close.

---

## Milestone: v1.3 — Arch Wave 8

**Completed:** 2026-11-13 (not merged, not released)
**Phases:** 7 | **Plans:** 54 | **Tasks:** 56 | **Sessions:** one autonomous run (`/gsd-autonomous`), with context compactions

### What Was Built
- ARCH-78: `untrustedDecoder` is the only strict decode of untrusted JSON; nine seams keep only their refusal mapping, and the unguarded `PolicyFromJson` path is gone.
- ARCH-79/80: `SharedComputation` owns staleness (closed claim `standing`), and evaluation options and services are each declared once.
- ARCH-81: one sealed `evaluationEnvironment` builder with a closed shadowing union, shared by `@qadi/testing` and devtools' Simulation.
- ARCH-82: diagnostics is the dock model's seventh store, with a closed status and no merge left in the view.
- ARCH-83: the atom set owns its eviction sweep (edge-triggered, deferred, once per episode); the provider forks nothing.
- Phase 36: the v1.2 spec debt closed, plus two live defects the debt work exposed: a hydration seed lost one macrotask after hydration, and a timeline feed whose death read as live.

### What Worked
- A ledger of every carried item, re-verified at the phase base (36-LEDGER.md, 37 rows), turned "clear the debt" into a checkable list. It also gave a third disposition, refuted, for findings that were wrong at the base.
- Phase 35 opened with a mechanism spike that ranked three candidates on six fixed criteria before any production code. The decision rule was written before the results, so the pick was not argued after the fact.
- Committing a pin of the AtomRegistry's removal timing before the seed fix caught the ordering hazard: a seed fix without the `subject` keepAlive would have shown a server allow forever (SD5).
- The code review loop still found a real issue after verification passed: a metric description claiming reads it does not count (WR-01). That finding overrode a ledger decision to keep it.

### What Was Inefficient
- Phases 30–35 went stale again at close, because Phase 36 touched files their reports covered. This is the third milestone in a row.
- 33 early commits went in without the Opus trailer (31 none, 2 Sonnet), because the SDK `commit` verb omits it and one fixer used its own model name. They were caught only at audit, too late to rewrite without breaking hash citations.
- An e2e pin (`Success,Initial+waiting,Success`) encoded a defect as a rule. The fix broke it, and the run had to stop for a user decision (D-20).
- `pnpm check:pr` still needs `< /dev/null` because of gate 15's install prompt.

### Patterns Established
- A ledger with a "Closed by" cell per carried item, plus an order check that each RED commit precedes its fix.
- A mechanism spike with fixed criteria and a ranking rule, for a phase marked speculative.
- Amend the trailer after every SDK `commit` call. Check `git log` for trailers per phase, not at audit.

### Key Lessons
1. Check commit trailers at each phase close. At milestone close, a rewrite would break every hash citation.
2. A test that pins an intermediate state should cite the rule that state comes from. `Initial+waiting` was a symptom, and nothing said so.
3. Expect the last phase to stale earlier verifications, and schedule the re-verify as part of the close rather than discovering it.

### Cost Observations
- Model mix: opus for the orchestrator and most subagents; sonnet for executors in some phases.
- Sessions: one long autonomous run across several context compactions.
- Notable: 333 commits over two days. Phase 36 alone had 14 plans, more than any earlier phase.

---

## Milestone: v1.4 — Arch Wave 9

**Completed:** 2026-11-14 (not merged, not released)
**Phases:** 6 | **Plans:** 38 | **Sessions:** one autonomous run (`/gsd-autonomous`), with context compactions

### What Was Built
- ARCH-84: one devtools module, `SupersedingRun.ts`, owns the scoped-run protocol that three stores had restated by hand.
- ARCH-85: the sink wire version is stated once (`WIRE_VERSION`), and everything else derives from it.
- ARCH-86: each hydration drop reason is stated once in core's `HYDRATION_DROP_TABLE` with its kind, and react's groups derive from it.
- ARCH-87: core describes a decode refusal. Devtools passes it through, which is the milestone's one Breaking change. Audit decodes a row once.
- ARCH-88: one guarded value-to-text function and one label rule in core, read by `explain` and by the devtools panels. This closes a live throw on a bigint or a cycle.
- ARCH-89: a seeded question builds its own computing atom in `SeededQuestion.ts`, tested on a real atom runtime.

### What Worked
- Each phase opened with a mutation baseline committed alone and first, on the untouched base. Every close compared against it with the same invocation, and nothing was re-baselined.
- In Phase 42, a human checkpoint came after spike evidence for all four options (lines moved, fakes removed, mutation delta). The user picked from measured options, not from argument.
- Trap tests were written on the base and shown red under a deliberate wrong edit before the code moved. That proved they bite (Phase 42's `get(grantAtom)` trap).
- The review loop again found real issues after verification passed: stale normative spec in Phase 42 (WR-01), the label rule written twice in Phase 41, and a test that could pass vacuously.

### What Was Inefficient
- Phases 38, 39 and 40 went stale at close, because later phases edited files their reports covered. This is the fourth milestone in a row. The re-verify was planned this time, but it still costs a verifier run per phase.
- Planning in Phase 41 found that core's `explain` had the same throw. That reopened CONTEXT after planning (D-13..D-16) and forced a re-plan.
- Plan verifies that count commits by subject prefix also counted each plan's own SUMMARY and state commits (42-02, 42-05). Executors had to check the guarded facts by hand.
- A mutation-after JSON written before the review fixes was not the latest recorded score. The milestone re-check had to read the review disposition instead.

### Patterns Established
- A milestone re-check of every touched file against its latest recorded score, in the last plan, with five Stryker runs one at a time.
- A cross-phase stale sweep in the last plan: no live record names a removed or moved name, and every citation resolves.
- Executor prompts are generated from a per-phase script with shared constraints plus per-plan reading and constraint files.

### Key Lessons
1. Record a post-review mutation figure as the phase's final score. Otherwise later comparisons read a pre-fix number.
2. A verify that counts commits should filter on content paths, not only the subject prefix.
3. When a planner finds the same defect in a second package, take it back to the user before planning. The fix's placement can change (Phase 41's core export).

### Cost Observations
- Model mix: opus for the orchestrator, planners and research; sonnet for executors, checkers, reviewers, fixers and verifiers.
- Sessions: one long autonomous run across several context compactions.
- Notable: 228 commits in about a day. Three human decisions (Phases 40, 41, 42), each asked once.

---

## Milestone: v1.5 — Arch Wave 10

**Completed:** 2026-11-16 (not merged, not released)
**Phases:** 10 | **Plans:** 71 | **Sessions:** one autonomous run (`/gsd-autonomous`), with context compactions

### What Was Built
- ARCH-90: one package-private `Handover.ts` behind every enforcement entry point. `guard` and `filter*` refuse a second `resource` at the type level (Breaking, core and promise).
- ARCH-91: the hydration seed's fields are derived from core's wire form, so a new wire field reaches the seed untouched (Breaking, react).
- ARCH-92: the audit breaker is one pure `step`. Options that cannot work (`NaN`, zero, negative) are refused when the layer is built (Breaking, audit).
- ARCH-93: `sinkEmitter` contains a failing or dying sink and reports it once, by name. A synchronous throw from `record` no longer kills `evaluate`.
- ARCH-94/95: port defaultedness is a mark, not a name. Audit reports core's `SinkRecordNotEncodable` and derives "lost" from durability (Breaking, audit).
- ARCH-96..99: one gate-state vocabulary, and gates as the dock model's eighth store (Breaking, react and devtools). Leaf request needs, stated once and benchmarked within noise. Policy tag arity, stated once. Core's `compilePredicate` shell, shared by both SQL dialects.

### What Worked
- The four silent defects went first, each with a RED test on the untouched base before any code moved.
- Phase 50 opened on its benchmark gate (3 + 3 interleaved runs, median of per-run minima) and only then planned the change. The rule "may end in a recorded rejection" kept it honest.
- Recording post-review mutation (`NN-mutation-review.json`) from Phase 51 on applied v1.4's lesson. The milestone gate then had the latest scores.
- The milestone audit fixed its own info findings (six in 43/44) instead of carrying them, then re-verified the phases they touched.

### What Was Inefficient
- Five phases went stale at close (43, 44, 45, 46, 48). Again the cause was later phases or the audit's fixes touching covered files.
- Backfilling `requirements-completed` into four SUMMARYs made those reports stale too, because SUMMARYs are covered inputs. Only a digest refresh was needed, but it cost a second pass.
- Plan-local ids (D-NN, BRKR-, EMIT-) leaked into shipped test titles and comments in most phases. About 20 remain as tech debt.
- Under zsh, an unquoted `$files` does not word-split. A fingerprint loop failed silently until it switched to `xargs`.

### Patterns Established
- A disposition file for every review, with each finding fixed, skipped with a reason, or refuted, and `open: 0` before close.
- Characterisation tests kept byte-identical across a refactor as before/after evidence (Phase 52's `CompileShell.test.ts`).
- One brief file per subagent in the scratchpad ("Read and follow …"), so prompts stay reviewable and reusable.

### Key Lessons
1. Write `requirements-completed` in each closing SUMMARY when the phase closes. A backfill at audit makes verification stale.
2. A plan-local id belongs in `.planning`, never in shipped source or test titles. The house-style gate should refuse it the way it refuses `ADR-QD-NEXT`.
3. Budget one re-verify per phase whose files a later phase touches. It has happened in every milestone so far.

### Cost Observations
- Model mix: opus for the orchestrator, planners and research. Sonnet for executors, checkers, reviewers, fixers, verifiers and the integration check.
- Sessions: one long autonomous run across several context compactions.
- Notable: 510 commits in about two days. Twelve discuss/research decisions, each answered once ("Accept all" or the recommended option). Tech debt accepted at the audit.

---

## Milestone: v1.6 — Arch Wave 11

**Completed:** 2026-11-19 (not merged, not released)
**Phases:** 9 | **Plans:** 83 | **Sessions:** one autonomous run (`/gsd-autonomous`), with context compactions

### What Was Built
- ARCH-100: one package-private `Operand.ts` owns the own-property read. This closed a live fail-open: the predicate reference interpreter's `row[p.column]` allowed a row that `evaluate` denies.
- ARCH-101: `LeafNeeds` turns every leaf's answer into a verdict, finishing ADR-QD-163.
- ARCH-102/103: a port card is a model row keyed by one `PortName`, and the gate-registry watch is the dock model's third scoped feed (Breaking, devtools and react).
- ARCH-104/105: `untrustedDecoder` takes a required unknown-key policy, and a stored record is its envelope in memory too (Breaking, core, http, devtools).
- ARCH-106: admission produces the one walk environment, typed by its row source. The phase opened on a benchmark gate, which passed with 0 of 35 workloads slower.
- ARCH-107/108: devtools' headless interface is its three feeds, and a `DecisionCache` is asked only the question while core runs the matching walk (Breaking, devtools and core).

### What Worked
- The three human checkpoints (59, 60, 61) were asked once each, before planning, with the evidence attached. All three were decided "pursue", and nothing was re-litigated afterwards.
- Each phase had a verbatim scan script with its SHA pinned in the plan. It caught out-of-scope edits and stale mutation evidence mechanically. Review rounds amended the scan in a `fix(NN)` commit instead of loosening it silently.
- Mutation evidence was dated by the newest commit touching either the after file or the static file. A re-run that leaves the after file byte-identical no longer looks stale.
- A type pin on an Effect-returning function goes through `Params<F>`, with a positive control and one deliberate break. This was learned in Phase 60 and applied from the start in Phase 61.

### What Was Inefficient
- Every review round that touched a source comment or a test forced a fresh Stryker run, plus a static run of about 4 minutes, and a commit. Phase 60 needed three, and Phase 61 two.
- Three phases (54, 56, 59) closed with `nyquist_compliant: false` left over from plan-phase's seed, although every row was green and the sign-off was ticked. The audit caught and corrected it.
- A plan's commit-shape verify compared a file to `phase_base` that an earlier plan of the same phase had created (61-03). The check's intent held, but the executor had to record a deviation.
- Gate 14's packed-install probe was extended for only one of the new public names, which is now carried as tech debt.

### Patterns Established
- Records name the party that sees each error. TS2559/TS2554 are what a caller gets, and TS2345/TS2322/TS2416 are what an implementer gets, each probed with `tsc` before it is written.
- An "owner decision → research → post-research decisions (D-11+)" sequence in CONTEXT. Choices left to discretion are recorded as decisions before planning, not left implicit.
- The review runs up to three iterations with a disposition file, and Info findings are fixed too when they cost no locked decision.

### Key Lessons
1. When a phase adds public names, its plan should extend gate 14's packed-install probe for every one of them, not a sample.
2. validate-phase must flip `nyquist_compliant` itself. A green map with a `false` flag is a recording slip that only an audit notices.
3. A commit-shape verify should compare against the commit that created the file when that commit belongs to the same phase, not against `phase_base`.

### Cost Observations
- Model mix: opus for the orchestrator, planners, research and reviewers. Sonnet for executors, fixers, auditors, verifiers and the integration check.
- Sessions: one long autonomous run across several context compactions.
- Notable: 436 commits in about two days. Three checkpoints and five discretionary choices were answered or recorded once. Tech debt was accepted at the audit.

---

## Milestone: v1.7 — Arch Wave 12

**Completed:** 2026-11-22 (not merged, not released)
**Phases:** 8 (62–68 and the inserted 68.1) | **Plans:** 60 | **Sessions:** one autonomous run (`/gsd-autonomous`), with context compactions

### What Was Built
- ARCH-109: negative type pins can fail. tstyche compiles with `floatingEffect` off, every negative pin has a passing same-subject twin, and the count is budgeted (`NOT_CALLABLE_PIN_BUDGET`).
- ARCH-110: gate 14 compiles every new public name through the packed `exports` map, and fails on an unprobed `make*Feed` or a vacuous probe.
- ARCH-111/112/113: one throwing devtools listener no longer silences the rest; only `admit` builds an `Admitted`; the decoder's `ignore` projection reads only declared keys. Two patch changesets, no Breaking change.
- ARCH-114/115: the two equivalent mutants and the race test's magic bound are gone, and every v1.6 close-out is a fix or a recorded decision.
- DEBT-01..06 (Phase 68.1): the bench harness balances arm order and fails loudly, the record scripts got corrected copies that re-checked every Phase 68 verdict, gate 14 bounds every child it starts, and all eight phases carry validated Nyquist records.

### What Worked
- Asking once when blocked. The busy host (load up to 177 from another session) was one question, "keep waiting"; after that the run waited in 30-minute windows and ran `check:pr` alone each time.
- Staleness as a script. `68-stale.mjs`/`68.1-stale.mjs` named exactly which phases a commit made stale, and a re-verify driver appended a section and replaced `covered_digest`, so the re-verification after the final inline fixes took minutes.
- A record keeps the tool that produced it. Phase 68's scripts stayed as recorded; corrected copies in 68.1 re-ran all ten verdicts, and none flipped.
- Nyquist validation by gate scripts and self-tests, not only vitest: all eight phases validated with zero gaps and no new tests.

### What Was Inefficient
- The first audit carried six fixable items, and fixing them took a whole inserted phase plus a second audit. The re-audit then carried five info findings that took one more inline round, `check:pr` and four re-verifications.
- `68.1-compare.mjs`'s fix regressed in review iteration 1 and needed a correct-by-construction rewrite (a parse-tree walk), then a third iteration; the iteration-3 fix had no fourth review.
- Long waits on a host shared with another session's vitest loop; one wait was killed by a signal with no output.

### Patterns Established
- A cross-cutting requirement (WX-*) is ticked only at the milestone audit; a phase-scoped tool (`phase.complete`) that ticks it is reverted.
- An info finding is checked against the codebase before fixing: IN-03's "convention" was the reviewer's misreading, and it needed no change.
- A gate's child process runs under the same timeout as every other child, and the server that child starts is killed with it. A first measurement caught an idle server and read the risk as narrow; a fourth review measured the busy case, which the gate's timeout actually hits, and the gate now kills that server.

### Key Lessons
1. Write the phase's record scripts with their own self-test that plants the defect class (rename, type-only edit) before trusting their verdicts.
2. Run the review's info findings at the end of the phase that raised them, not at the next audit; each deferral costs a `check:pr` and a re-verification sweep.
3. Keep `check:pr` alone on a quiet host; a run beside another vitest loop is not evidence.

### Cost Observations
- Model mix: opus for the orchestrator; sonnet for executors, fixers, checkers, verifiers, validation auditors and the integration check.
- Sessions: one long autonomous run across several context compactions.
- Notable: 383 commits in about three days; outside `.planning` only 78 files (+4,036 / −473) changed, most of it gate, test and spec work.

---

## Milestone: v1.8 — Arch Wave 13

**Shipped:** 2026-11-23 (completed; not merged, not released)
**Phases:** 8 (69–76) | **Plans:** 63 | **Sessions:** one autonomous run (`/gsd-autonomous`), with context compactions

### What Was Built
- ARCH-116: one total thrown-value-to-message rule (`thrownMessage`, `causeMessage`) exported by `@qadi/core`. Every "never throws" copy across core, http, react and devtools uses it, closing four live throw-throughs.
- ARCH-117/118: hydration's drop events come from its reason-keyed buckets, and every developer-signal reporter is resolved through one table, with the option-name drift fixed (two live defects).
- ARCH-119/120/121: three deepenings. The dock model's stores are derived stores, gate registration is one pure keyed `reconcile`, and the simulation session's policy choice is a pure seeded choice beside its runs.
- ARCH-122: the evaluate family's spans are declared once. A failed span says what was asked, and the outcome has one key, `qadi.outcome` (Breaking).
- ARCH-123: whether a fixture row meets a signature or acted leaf is core's answer. Remedies asks core, a refused value fails typed wherever it is read, and three unused classes are removed (Breaking).

### What Worked
- Defects first, each with RED on the phase base, then deepenings, then the tracer-visible change, then the speculative item. Every phase ended in a change; the speculative Phase 76 too, not a recorded rejection.
- Agreement and contract tests held to their first commit by a script (Phases 75 and 76). Review could reshape helpers and imports freely while the rows stayed provably untouched.
- The post-review mutation re-close found real gaps twice. In Phase 76, 12 survivors on review-written lines were unpinned path arguments, killed by exact-path rows; one equivalent survivor was recorded as moved rather than hidden.
- The security audit caught a provenance regression. A review fix had removed ADR-QD-189's statement that its decision was autonomous, and the ADR now says so again.

### What Was Inefficient
- Review rounds widened scope. Phase 76's totality rule grew from the two judgements to every fixture read and `remedyEdits` over three iterations, each needing its own mutation re-close.
- A later phase broke an earlier phase's record check (`75-contract-check.mjs`), and nothing noticed until the milestone close sweep. Phase checks are not part of `pnpm check`, so only a re-verification runs them.
- The GSD disposition ledger reconciles a fix report only in its own shape (frontmatter, `## Fixed Issues`, `###` headings), and a report in another shape read as open findings.

### Patterns Established
- At the close, re-run every phase's own record checks (contract, agreement, mutation compare), not only the gates. A later phase can break an earlier phase's guard without failing `check:pr`.
- Fixtures that run code as their module loads live in their own module, never in a helpers file that a held contract imports.
- A dependency behaviour the code relies on for totality gets a canary in `v4-api-smoke.test.ts` (Effect's `String(cause)`), shown failing once.
- A phase's summary names the requirements it completed in `requirements-completed`, even when the requirements were marked by hand. The audit's three-source cross-check reads that field.

### Key Lessons
1. Run every earlier phase's record scripts at each phase close, not only at the milestone close. A shared test helper is a cross-phase seam.
2. When a review fix edits a decision record, re-read its provenance sentence. A tidy-up can turn an autonomous decision into a claimed owner choice.
3. Keep a fix report in the shape the ledger parses from the first iteration. Reshaping it at the end costs a disposition re-run.

### Cost Observations
- Model mix: opus for the orchestrator; sonnet for executors, fixers, checkers, verifiers, auditors and the integration check.
- Sessions: one long autonomous run across several context compactions.
- Notable: 630 commits in about two days. Outside `.planning`, 198 files changed (+17,915 / −2,874). Ten changesets, three of them Breaking minors.

---

## Milestone: v1.9 — Arch Wave 14

**Shipped:** 2026-11-24 (completed; not merged, not released)
**Phases:** 4 (77–80) | **Plans:** 48 | **Sessions:** one autonomous run (`/gsd-autonomous`), with context compactions

### What Was Built
- ARCH-124: an audit row is a value only its codec makes. The row decodes envelope-first, and `archiveAuditTrail` refuses a row the codec did not make, so the package can no longer write an archive its own reader refuses (Breaking).
- ARCH-125: `TimelineStore` owns its capacity through `resize`; the feed's six-member forwarder, mirror store and abandoned subscription are gone (Breaking).
- ARCH-126: every devtools feed and the dock model are built bare and take inputs only through `configure`, under one per-field identity rule, and the dock's input type is stated once (Breaking).
- ARCH-127: the highlight lens is a headless `LensSession` the dock model owns as its tenth store, under the mutation gate; `useLens` is the document adapter; `QadiContextValue` drops the unread `instrument` (Breaking for `@qadi/react`).

### What Worked
- A characterisation written on the phase base and held there by a script (79's first render, 80's lens behaviours) let each change say exactly which behaviours it flips, with a declared-edit list checked against the base.
- Moving rules out of DOM handlers into a headless session put them under mutation for the first time. The first close found two survivors on `move`'s unread boolean, and the fix was to delete the return value.
- The third review iteration corrected the orchestrator: a reachability claim pushed in iteration 2 (a hover reaching `Idle` with a reveal armed) was shown unreachable by a user, and the spec now says headless only.
- Re-verification at the close found no real break this time (78 and 79 stale only through line moves), because each phase re-ran the earlier phases' record scripts at its own close.

### What Was Inefficient
- An executor ran `requirements.mark-complete` early and marked LENS-01/04 before their plans landed; it was reverted and the brief now forbids it.
- A `String.replace` with a replacement string turned `` $` `` into "the text before the match" and duplicated a plan's head; rebuilt with a function replacement.
- Spec text quoting a test by title went stale when review renamed the test. No gate compares a quoted title with the test it names; review caught it a round later.
- Phase scripts resolve paths from the repo root and fail when run from the phase directory, which read as a failure in two hand-backs.

### Patterns Established
- A one-shot UI effect (a row revealing itself once) is a command on the session that answers once and publishes nothing, not state a component reads.
- A capture-phase click listener decides consumption from the command's own answer, inside `try/finally`, so a throwing subscriber cannot leak a click the session already took.
- When a field is removed from a public context, keep the prop that drives behaviour and record why in the ADR, rather than removing both.

### Key Lessons
1. Never write string replacements with `String.replace(str, text)` when the text is arbitrary; use a function replacement.
2. A quoted test title in spec is a reference like any other; rename the test and the spec in the same commit.
3. When an orchestrator decision claims reachability, ask the reviewer to verify it against the framework's commit order before writing it into an ADR.

### Cost Observations
- Model mix: opus for the orchestrator; sonnet for executors, fixers, checkers, verifiers, auditors and the integration check.
- Sessions: one long autonomous run across several context compactions.
- Notable: 285 commits in about a day. Outside `.planning`, 98 files changed (+9,623 / −1,278). Five changesets, four of them Breaking minors.

---

## Milestone: v1.10 — Arch Wave 15

**Shipped:** 2026-11-25 (completed; not merged, not released; stacked on the unmerged v1.9)
**Phases:** 4 (81–84) | **Plans:** 45 | **Sessions:** one autonomous run (`/gsd-autonomous`), with context compactions

### What Was Built
- ARCH-128: the dock model applies every input whatever a listener throws, through one package-private `callAll` (one error rethrown as itself, two or more as one `AggregateError`); the sightings rail moves once; announced work starts whatever its listener throws (live defect).
- ARCH-129: `QadiProvider`'s registry has one owner for its lifetime; a headless `RegistryLease` recycles it in place, so a provider hidden in `<Activity>` past a macrotask never reaches a disposed registry (live defect).
- ARCH-130: the diagnostics feed holds its reading only in its snapshot, folded by a pure `foldReading`; the unread store and the never-sampled `Diagnostics.questions` are gone (Breaking).
- ARCH-131: `useConfigured` takes a value with its own `configure`; `LensSession` publishes through `ExternalStore.set`; `useLens` reads each fact once; one stop ledger per feed; `useTimeline`'s memo recorded as a rejection.

### What Worked
- Both live defects opened with a regression test seen RED on the phase base, and each part of the fix was shown load-bearing by a scratch variant (82's lease: every lifetime test red before, each piece of the recycle removed in turn).
- A `Configurable<I>` written as a function property rather than a method made the constraint contravariant; review asked for that choice to be pinned, and a fourth type refusal now fails if someone turns it back into a method.
- Re-verification at the close caught two stale phases (81 and 83) and found no break: every report from an earlier phase's record scripts traced to a later phase's committed record.
- The audit, integration check and both re-verifications ran in parallel, since they read different things.

### What Was Inefficient
- gsd-tools `query commit` writes no co-author trailer, so every tooling commit needed an amend. One missed amend in Phase 83 cost a rebuild of 12 local commits with `git commit-tree` and a remap of cited hashes.
- The review disposition ledger keys findings by id, and ids restart each iteration, so two iteration-1 findings in Phase 84 fell out and were recorded by hand.
- Plan verify steps that judge an existing commit (`84-check.mjs commit`) were run before the commit by some executors; later briefs had to say "after".
- A `check:pr` run under load average ~98 timed out an untouched test; it passed on a clean re-run with no change, disclosed in the SUMMARY.
- At the archive, `git add -A` on the moved phase directories picked up four untracked review backups (`*.iter*.md`); caught by the forbidden-file check before the commit.

### Patterns Established
- A hook that configures a value takes the value's own `configure` through a structural constraint, instead of an adapter argument per caller.
- A per-render inputs record that the value already compares field by field is not memoised; the rejection is recorded in the ADR with the test that shows an equal record publishes nothing.
- A notice's remount ledger lives in one hook called once per feed, keyed on that feed's own `restart`.

### Key Lessons
1. Amend the trailer immediately after every tooling commit, and check `%(trailers)` before moving on; a late fix rewrites history.
2. A review ledger must key findings by iteration and id together, or record dropped ids by hand.
3. Earlier phases' record scripts judge against their own base; give each a directive exemption (`"use client";`) the way 84's has, or expect explained reports at every later close.

### Cost Observations
- Model mix: opus for the orchestrator; sonnet for executors, fixers, checkers, verifiers, auditors and the integration check.
- Sessions: one long autonomous run across several context compactions.
- Notable: 226 commits in about a day. Outside `.planning`, 91 files changed (+5,870 / −723). Four changesets, one of them a Breaking minor.

---

## Milestone: v1.11 — Arch Wave 16

**Shipped:** 2026-11-27 (completed; not merged, not released; off `main` at `ac7578f3`)
**Phases:** 7 (85–91) | **Plans:** 88 | **Sessions:** one autonomous run (`/gsd-autonomous`), with context compactions

### What Was Built
- ARCH-132: the dock's hydration block is a model row worked out by a pure `hydrationView`; the dock frame reads only the poll's status.
- ARCH-133: `QadiProvider`'s registry lifetime has a React-free owner (`makeRegistryOwner`); the provider only forwards.
- ARCH-134: one stated run (`makeStatedRun`) owns publish-then-fork and one stop rule for three feeds, with one configure prologue shared with gates; `ForkHooks.onFailure` removed.
- ARCH-135: `StoppedBox` keys itself from a pure `StopLedger`; no ref is read during render.
- ARCH-136: a host's audit batch passes one admission step, each input read once, before any of the four entry points uses it.
- ARCH-137: each port's span and fixture live on its description and `ScopedPort` is derived from the leaf rows (Breaking `@qadi/core` minor).
- ARCH-138: core, react and audit take parser-checked named barrels; five visibility-only files fold into their concept's module, each proven acyclic; `surface-diff.mjs` holds the public surface identical.

### What Worked
- Phase 91 measured all ten fold candidates on scratch clones before moving anything: seven acyclic, three cycles, every verdict matching research, so no fold was attempted and backed out.
- A surface diff read from the built declarations (name and kind per export) made "the barrel change moved nothing" a checked fact rather than a claim, and it now runs as a merge step.
- The earlier-checks ledger, keyed on exact commit subjects, re-ran six phases' checks (87 runs) at the last close and named every expected move.
- Mutation drops were always closed with a test: `PortSpanEncode.ts` went from 17/21 at the base to 23/23 after the fold.
- The milestone audit re-verified the four phases later work had made stale (86, 87, 89, 90) in parallel, and found no break.

### What Was Inefficient
- Executor briefs forbade marking requirements, so plan SUMMARYs carry `requirements-completed: []`, and the audit had to cross-check 41 requirements by hand against each VERIFICATION table.
- Phase 90's validation record went stale after its own review round closed gaps; the audit caught it and fixed it in a separate commit.
- The Phase 91 fix round missed the barrel header comments (old three-edit wording) on its first pass; a second fixer pass and a fourth changeset were needed.
- `milestone.complete` wrote a MILESTONES entry of 88 SUMMARY one-liners; it was rewritten by hand into the curated shape.
- Re-verifiers wrote temporary files into the orchestrator's scratchpad against their brief (cleaned up, nothing lost).

### Patterns Established
- A house rule over file shape (a named barrel) is checked through the TypeScript parser, and every run plants one violation of each kind to see the rule refuse it.
- A fold that would add an import cycle is broken with a package-private structural type (`HydrationTarget`) rather than left as a separate visibility-only file.
- A packed declaration file is refused if it names a path outside its package or into `src/` (gate 14, check 3c).

### Key Lessons
1. Let executors mark the requirements their plan completes; withholding it moves the work to the audit and makes it manual.
2. A phase's validation record must be updated in the same round that closes its gaps, or the audit inherits a stale record.
3. Measure every structural move on a scratch clone before the real tree changes; it turns a risky refactor into replaying verdicts already seen.

### Cost Observations
- Model mix: opus for the orchestrator; sonnet for executors, fixers, checkers, verifiers, auditors and the integration check.
- Sessions: one long autonomous run across several context compactions.
- Notable: 455 commits over three days. Outside `.planning`, 221 files changed (+16,071 / −2,160). Thirteen changesets, one of them a Breaking minor.

---

## Milestone: v1.12 — Arch Wave 17

**Shipped:** 2026-11-30 (completed; not merged, not released; off `main` at `866622ef`)
**Phases:** 8 (92–99) | **Plans:** 148 | **Sessions:** one autonomous run (`/gsd-autonomous`), with context compactions

### What Was Built
- ARCH-139: the gates join reads the feed's closed unions through two exhaustive matchers; an impossible input cannot be written.
- ARCH-140: hydration has one closed event union and a required reporter per side, tested through its package-private plans.
- ARCH-141: the audit files that only dodged an import cycle fold into their owners; the codec's row record has one writer and one reader.
- ARCH-142: the configure prologue owns the held input and the closed guard; one pair writer, one failure memo.
- ARCH-143: gate-kind facts are one React-free record beside `GateKind`; `wraps` is derived.
- ARCH-144: the signature answer goes into the one verdict row; `SignatureAnswer` removed (Breaking `@qadi/core` minor).
- ARCH-145: a pre-registered benchmark decided that one `LEAF_READS` table read through `readLeaf` replaces the five per-port reads; `MissingResourceId.relation` optional (Breaking `@qadi/core` and `@qadi/http` minors).
- ARCH-146: the review's small finds, each stated once where it is read; the fixture asks take a `Pick` of what they read (Breaking `@qadi/core` minor).

### What Worked
- Phase 98's benchmark was pre-registered (workloads, noise rule and patch sha256s committed before any number), so the verdict `lands` was read, not chosen.
- Each phase's earlier-checks ledger, keyed on exact commit subjects, grew to 156 runs at the last close and named every expected move from a later phase.
- Review rounds went to three iterations where findings kept coming (phase 99: 12 fixes); the carried mutation survivors from phase 98 were removed by phase 99 rather than labelled.
- The integration check and six re-verifications ran in parallel at the audit and found no break.

### What Was Inefficient
- Phase judges refused true records several times (a revert record, a retitled heading, output cut at 64 KiB) and each needed its own correction row; a judge's own doc and its code drifted apart.
- `pnpm check` was red on the branch for a stretch of phase 99 (a CCR cited before its register row); caught at the phase close, not at the commit.
- Six of eight phases went verification-stale at the close because later phases edited files their reports covered; each re-verification found only planned moves.
- `milestone.complete` again wrote a MILESTONES entry of SUMMARY one-liners (130 lines); it was rewritten by hand into the curated shape.
- Plan SUMMARYs still carry sparse `requirements-completed`; v1.11's lesson to let executors mark them was not applied.

### Patterns Established
- A structural decision that could go either way opens with a pre-registered benchmark whose verdict a judge recomputes; a recorded rejection is an acceptable outcome.
- A function narrows its parameter to a `Pick` of the members it reads, held at the call sites by a non-exported `GuardedMembers<M>` `satisfies` check.
- A value only its codec may make is recorded in one module-private `WeakSet`, with a budget counting every token that names, reaches or imitates it.

### Key Lessons
1. Have the commit judge run the spec coverage step on any commit that edits `spec/`, so a citation before its register row fails at the commit rather than at the close.
2. Keep a phase judge's doc comment and its code in one place to check against each other; three of this wave's judge corrections were the code falling behind its own doc.
3. Apply the previous milestone's lessons in the briefs: marking requirements in SUMMARYs would have saved a manual cross-check again.

### Cost Observations
- Model mix: opus for the orchestrator and every subagent (executors, fixers, reviewers, verifiers, auditors, the integration check).
- Sessions: one long autonomous run across several context compactions.
- Notable: 592 commits over four days. Outside `.planning`, 208 files changed (+14,307 / −3,115). Thirteen changesets, four of them Breaking minors.
## Milestone: v1.13 — Audit Fixes

**Shipped:** 2026-11-29 (completed; not merged, not released; worktree `audit-fixes` off `origin/main` at `d2cc3e06`, in parallel with v1.12 on `arch-wave-17`)
**Phases:** 10 (100–108, with 101.1 inserted) | **Plans:** 120 | **Sessions:** one autonomous run (`/gsd-autonomous`), with context compactions

### What Was Built
- F4 (100): a rule effect or leaf scope outside its union fails closed, through one normaliser per fact.
- F1 (101, 101.1): a Deny row that cannot get an answer refuses in evaluate, toPredicate and explain, with sink wire v3. `not(...)` and composite matchers keep the mark (Breaking `@qadi/core` minor).
- F2 (102): the decision cache keys on a bounded string snapshot of the question. The owner accepted the measured cost.
- F3, F7 (103, 104): a hydration seed is never served to another subject, and children see `Rechecking` while a subject change is pending.
- F5, F6 (105, 106): the audit breaker keeps a claimed probe for its own bound, and stage and commit each get their own breaker.
- F8 (107): `decodeDecisionStream` bounds its live half through one forked collector.
- 108, added mid-milestone: every port request key walks under one budget and refuses, typed, a host value it cannot walk.

### What Worked
- Every phase opened with RED rows on its base, with the failing text recorded. Any change to a RED expectation went to the owner as one question, and the owner approved each.
- Review fix rounds were capped at 3, and the close was re-taken after each. Survivors were killed by new rows or by restructuring the code, never by arguing an equivalent. 108 ended at 100 on all six files.
- Phase 108's verification found a gap that review and security had not: a huge bigint stalled about 114 s. A shift-based size bound closed it, checked by a differential run of 81,373 comparisons against HEAD with 0 differences.
- The milestone audit's integration check confirmed every seam two phases shared, and the seven stale phases were re-verified in parallel.

### What Was Inefficient
- Phase 108 took three review rounds, a security fix and a verification fix. Each widened the set of lying host values that must refuse. A threat model naming "host value that lies about itself" up front would have caught them in planning.
- Plan SUMMARYs for 107 and 108 again carry `requirements-completed: []`, the lesson v1.11 recorded, so the audit cross-checked six requirements by hand.
- A fixer's wait loop counted its own parent process as a running Stryker and deadlocked. Wait loops must not match their own command line.
- `milestone.complete` again wrote an entry of every SUMMARY one-liner, rewritten by hand.

### Patterns Established
- The question key's fast path answers only where the budgeted walk would key the same text; everything else is handed to the walk. Equivalence is held by a differential run.
- A host value whose claims disagree with what it yields (length, size, time) is refused rather than keyed, because a key must never claim an equality `Equal` denies.
- No Node built-in in `packages/*/src`. A guarantee that would need one (spotting a proxy) is recorded as a named exception and an override, not met by an import.

### Key Lessons
1. Let executors list `requirements-completed`; this is the second milestone to pay for withholding it.
2. Give a phase that walks untrusted host values a threat model listing each way a value can lie, before planning.
3. Any wait-for-quiet loop must exclude itself from its own process match.

### Cost Observations
- Model mix: opus for the orchestrator; sonnet for executors, fixers, reviewers, auditors, verifiers and the integration check.
- Sessions: one long autonomous run across several context compactions.
- Notable: 673 commits over three days. Outside `.planning`, 237 files changed (+21,182 / −1,690). 15 changesets, two of them Breaking `@qadi/core` minors folded into the unreleased 0.13.

---

## Milestone: v1.14 — Arch Wave 18

**Shipped:** 2026-12-02 (completed; not merged, not released; branch `arch-wave-18` off `main` at `184fcf26`)
**Phases:** 6 (109–114) | **Plans:** 55 | **Sessions:** one autonomous run (`/gsd-autonomous`), with context compactions

### What Was Built
- 109 (devtools): the gates feed alone owns what has been asked; the join's old input types are deleted and a dead diagnostics collector no longer blanks the Questions tab.
- 110 (audit): one package-private guarded store call held three times; the sink states only the order, and a mismatched probe bound does not compile.
- 111 (core): a leaf's judgement stated once, translated by `evaluate` and `toPredicate`.
- 112 (react): the hydration planner returns seeds as values; `hydrateWith` alone plants them.
- 113 and 114: recorded decisions (ADR-QD-226, ADR-QD-227), each argued from a probe or a ledger re-read at the phase base.

### What Worked
- Speculative phases opened with a probe or an evidence ledger and were allowed to close as a recorded decision. Two did, with no code churn and no argument from memory.
- Characterisation and RED amendments went to the owner as one question each, before planning, so execution never stopped.
- The milestone audit fixed its own small findings (one comment, two stale ADR notes) rather than carrying them as debt.

### What Was Inefficient
- A Phase 109 coverage run hung for over a day before anyone noticed. The executor's shell kept waiting on it, and the user had to point it out.
- The audit's comment fix staled Phase 111's verification and forced a re-verify. Edits a later step makes to a phase's covered files carry that cost every time.
- SUMMARY files again carry `requirements-completed: []` (owner rule), so the audit cross-checked every requirement against VERIFICATION by hand.

### Patterns Established
- A phase that may close as a rejection records a machine-read `phase_base` and `stop` verdict in an evidence file before writing the ADR.
- A recorded decision lists its unused reserved ids in the CCR row, so the id ledger stays honest.

### Key Lessons
1. Long gate runs (coverage, Stryker) need a timeout and a liveness check; a silent hang costs more than a failure.
2. Fix in-audit findings before the re-verify sweep, not after, or budget one re-verify per touched phase.

### Cost Observations
- Model mix: opus for the orchestrator; sonnet for executors, fixers, reviewers, auditors, verifiers and the integration check.
- Sessions: one long autonomous run across several context compactions.
- Notable: 295 commits over two days. Outside `.planning`, 115 files changed (+7,628 / −2,258). 4 changesets, one `@qadi/devtools` minor.

## Milestone: v1.15 — Effect UI Binding

**Shipped:** 2026-12-04 (completed; not merged, not released; branch `effect-ui` off `main` at `9c85c380`)
**Phases:** 6 (115–119, 119.1 inserted) | **Plans:** 55 | **Sessions:** several interactive sessions, phase by phase

### What Was Built
- 115: the workspace on `effect@4.2.0`, a `peerUi: ~4.2.0` catalog and five new API pins, green with no fix.
- 116 (core): the decision readers and seed records moved in from `@qadi/react`, read by subject key; policy references, subject keys, resource projection, wire codecs, `decideEach` and the decisions envelope.
- 117 (http): `decisionsRoute`, `POST /__decide` for the session's own subject, `no-store` on every status.
- 118: `@qadi/effect-ui`, spec first, five prototypes before any binding code, a closed `effect/ui` import set as a house-style rule.
- 119: the Effect UI newsroom example in `pnpm check`, with 18 Chromium specs.
- 119.1: all 21 of the audit's tech_debt rows closed with a commit or a recorded disposition, and a new `[no-planning-id]` gate.

### What Worked
- The settled design (API draft 2 and the F1–F24 resolutions) was the owner's before any phase began, so strictly serial phases never re-opened scope.
- Prototypes ran as committed tests before the binding was built, and each took the branch the spec recorded, so the `effect/ui` behaviours the binding leans on are pinned by a drift canary rather than assumed.
- Inserting a tech-debt phase after the audit (119.1) instead of carrying 21 info items forward left every review ledger at `open: 0`.

### What Was Inefficient
- The audit ran before 119.1, so it is `tech_debt` on paper while every row is closed; the close needs the 119.1 disposition table to read it.
- 119.1's fixes edited files that phases 115–119 covered, so all five read stale at the close and the owner chose an override rather than five re-verifications.
- Several plan SUMMARYs (117, 118-08, 118-15, 119-02, most of 119.1) have no extractable one-liner, so the milestone entry's accomplishments were curated by hand.

### Patterns Established
- A binding over an `@stability unstable` upstream pins its peer with a tilde range and a drift canary over every upstream behaviour its source uses.
- A presentation-only allow (the decisions route, `isAllowed`) is stated as presentation in the spec, and enforcement stays on server-held resources.
- A phase-local decision id (`D-NN`) never goes in a test title; the gate refuses it.

### Key Lessons
1. Run the milestone audit after any inserted tech-debt phase, or re-run it, so the archived audit matches the close.
2. A tech-debt phase that touches files earlier phases covered should budget their re-verification in its last plan, or the close becomes an override.

### Cost Observations
- Model mix: opus for the orchestrator; sonnet for executors, reviewers, auditors and verifiers.
- Sessions: several interactive sessions over three days.
- Notable: 370 commits (2026-12-02 → 2026-12-04). Outside `.planning`, 345 files changed (+23,894 / −1,402). One new package; 18 changesets.

## Milestone: v1.16 — Devtools Enhancement

**Shipped:** 2026-12-17 (completed; not merged, not released; branch `devtools`)
**Phases:** 9 (120–128) | **Plans:** 272 | **Sessions:** one `/gsd-autonomous` run across many context windows

### What Was Built
- 120 (data plane): record ids and policy ref, per-sink redaction through one delivery path, default re-authorization, a dropped count by stage, a fetch-based stream source, CORS and diagnostics routes.
- 121 (model): incremental pairing, per-frame batches, bounded stores, a public dock model, the gate registry contract in core.
- 122–123: `@qadi/devtools-ui`, a React island in an open shadow root chosen by a pre-registered spike, with server and client presets and an on-demand production mount.
- 124–126: why not with verified remedies, trace and sequence views, Changes, time travel; pins, exported tests, semantic diff, impact replay, coverage; the matrix, who-can and a development-only sandbox.
- 127: `@qadi/cli` (`tail`, `explain`, `devtools`, `mcp`) and the caused-by joins.
- 128: browser journeys and axe on every tab in three hosts and two builds, a pre-registered benchmark, two UI review passes, every dock word in `dockText`, website docs.

### What Worked
- Pre-registration held: the spike's five criteria (Effect UI vs React) and the benchmark's F1–F7 were committed before any run, and the misses (C2/C4, F3/F6) were recorded rather than redefined.
- Owner approvals were asked once each and numbered (1–13 in phase 128), so later agents could cite them instead of re-asking.
- The model split (Opus plans, reviews and verifies; Sonnet executes and fixes) kept reviews independent of the code they read.
- The integration check found a real latent defect a green `pnpm check` could not: the newsroom's server build took its import conditions from `NODE_ENV`, not the build mode.

### What Was Inefficient
- Late fixes kept making earlier phases' verifications stale (phases 120–127 re-verified at 413f37554, five again at 8a0f27852, 127 at 5bb648689, five more at the audit): every shared file a close-out fix touched cost a verifier round.
- A browser regression (the Log toolbar wrapping beside the sandbox banner) slipped past the close-out because approval 13's rename was not re-run against the newsroom; only the audit's fixer run found it.
- Mutation runs of `@qadi/devtools` and `@qadi/devtools-ui` take over an hour each under load, which dominates the final gate.

### Patterns Established
- A build-only import condition (`#mount`, `#sandbox`, `#joins`, `#timeTravel`) keeps development code out of production bundles, held by a house-style rule, gate 14 and the bundle sentinel (now including server output).
- An axe undecided result is judged by measured pixel contrast, and only the judging is held byte-identical across example copies.
- A planning record is never read by a package's unit suite, because phase directories are archived at the close.

### Key Lessons
1. After any owner-approved wording or layout change, re-run every host's browser suite, not only the one the change was made for.
2. Batch late fixes before re-verifying: one re-verification round after the last fix is cheaper than one per fix.
3. Scan server bundles too: "a production bundle holds no X" must name every bundle a build emits.

### Cost Observations
- Model mix: Opus for the orchestrator, planners, checkers, reviewers, verifiers and auditors; Sonnet for executors, fixers, Nyquist and regression runs (Opus executors for one day while Sonnet was limited, owner-approved).
- Sessions: one autonomous run, resumed across many context windows and a few network and API-limit interruptions.
- Notable: 1,889 commits (2026-12-04 → 2026-12-17); outside `.planning`, 1,296 files changed (+203,276 / −19,698). Two new packages (`@qadi/devtools-ui`, `@qadi/cli`).

## Milestone: v1.17 — Website: Value and Truth

**Shipped:** 2026-12-24 (completed; not released, the site not deployed; branch `website`)
**Phases:** 9 (129–137) | **Plans:** 95 | **Sessions:** one `/gsd-autonomous` run in its own worktree, partly beside v1.16

### What Was Built
- 129–131: one facts reader, a links gate and a claims gate on the built site, docs measured against npm.
- 132–133: a playground on the real core, in a worker, inside a byte budget.
- 134–135: the landing, `/compare/`, the Part 11 table and one header at every width.
- 136–137: docs that teach, and the devtools showcase with real captures.

### What Worked
- Gates that read the built site, not the source, each proving itself on planted errors before it judges.
- Telling real debugging stories: writing them found product faults (a negative offset, a clock that never advanced, unclear why-not words) that the dock's own tests had not.
- An independent check of all 47 requirements at the audit: it found two facts only half true after nine green phase verifications.

### What Was Inefficient
- Mutation runs beside other heavy work: several stopped at their time limits and had to be explained or run again.
- One older test held a false sentence in place, so correcting the page needed the owner's approval.

### Patterns Established
- A page that waits for a release says so from the facts, and the notice disappears with the version bump.
- Throwaway Playwright configs move the ports, so the owner's own servers are never touched.

### Key Lessons
1. A gate knows only the sentences it was told about: one-line samples outside the compiled mirror went stale unseen.
2. A bin-only package breaks sentences that say "every package": state who the sentence is about.
3. A mutation score that rests on timeouts has to be read again with a longer limit before it is believed.

### Cost Observations
- Model mix: Opus for the orchestrator, planners, checkers, reviewers, verifiers and auditors; Sonnet for executors, fixers and regression runs.
- Notable: about 750 commits (2026-12-05 → 2026-12-24); outside `.planning`, 414 files changed (+50,571 / −7,070).

## Cross-Milestone Trends

### Process Evolution

| Milestone | Sessions | Phases | Key Change |
|-----------|----------|--------|------------|
| v1.0 | n/a | 9 | First GSD milestone; one phase per architecture-review finding |
| v1.2 | 1 (autonomous) | 9 | Decisions answered up front; per-file mutation baseline per phase (WX-05) and a re-check at close |
| v1.3 | 1 (autonomous) | 7 | A carried-debt ledger with a per-row closer; a mechanism spike with fixed criteria before a speculative phase |
| v1.4 | 1 (autonomous) | 6 | Spike evidence for every option before a human checkpoint; a milestone-wide mutation re-check and stale sweep in the last plan |
| v1.5 | 1 (autonomous) | 10 | Defects first with RED on base; a benchmark gate opening a phase; post-review mutation records; the audit fixes its own info findings |
| v1.6 | 1 (autonomous) | 9 | Pinned per-phase scan scripts; three human checkpoints asked once before planning; review fixes Info findings too, with a mutation re-run per round |
| v1.7 | 1 (autonomous) | 8 | Debt-only wave; an inserted cleanup phase after the first audit; staleness and re-verify as scripts; Nyquist validation by gate scripts and self-tests |
| v1.8 | 1 (autonomous) | 8 | Review-driven totality; first-commit contract and agreement checks; post-review mutation re-close per phase; close sweep re-runs each phase's record checks |
| v1.9 | 1 (autonomous) | 4 | Base-held characterisations with declared flips; headless sessions under the mutation gate; earlier phases' record scripts re-run at each phase close |
| v1.10 | 1 (autonomous) | 4 | Two live defects RED on base with load-bearing scratch variants; audit, integration and re-verifications run in parallel; review choices pinned by type refusals |
| v1.11 | 1 (autonomous) | 7 | Every structural move measured on scratch clones first; a declared-surface diff as a merge step; parser-checked named barrels; four stale phases re-verified in parallel at the audit |
| v1.12 | 1 (autonomous) | 8 | A pre-registered benchmark decides a structural phase; review rounds up to three; `Pick` parameters held by guarded call sites; six stale phases re-verified in parallel at the audit |
| v1.13 | 1 (autonomous) | 10 | Audit findings, each RED on base; review capped at 3 with a mutation re-close each round; differential equivalence runs; an override for a guarantee the runtime-agnostic rule forbids |
| v1.14 | 1 (autonomous) | 6 | Speculative phases open with a probe or ledger at the phase base and may close as a recorded decision; the audit fixes its own small findings |
| v1.15 | several (interactive) | 6 | A feature milestone from an owner-settled design; prototypes as committed tests before the binding; a tech-debt phase inserted after the audit; closed as an override |
| v1.16 | 1 (autonomous, many windows) | 9 | Pre-registered spike and benchmark criteria; numbered owner approvals; Opus/Sonnet split by role; every phase re-verified after the audit fixes; an integration check that found a latent build-condition defect |
| v1.17 | 1 (autonomous, own worktree) | 9 | Gates on the built site; a second milestone run beside another in its own worktree; an independent requirement check in place of re-running stale verifications |

### Cumulative Quality

| Milestone | Tests | Coverage | Zero-Dep Additions |
|-----------|-------|----------|-------------------|
| v1.0 | vitest 3974+559+42, e2e 30 (Phase 07 UAT run) | core ≥95%, others ≥90% (enforced) | 0 |
| v1.2 | vitest 4400 (core/react/http/devtools/audit at audit), tstyche 233, e2e 30 | core ≥95%, others ≥90% (enforced); no touched file's mutation score fell | 0 |
| v1.3 | vitest 200 files / 4917 tests, tstyche, e2e 30 | 99.47% statements / 99.75% lines overall; no measured file's mutation score fell | 0 |
| v1.4 | vitest 5139 tests, tstyche, e2e 30 | core ≥95%, others ≥90% (enforced); all 15 touched files at their latest recorded mutation score | 0 |
| v1.5 | vitest 231 files / 5656 tests (+568, +43), tstyche, e2e 30 | core ≥95%, others ≥90% (enforced); full `pnpm check` with mutation green, every Stryker run ≥ 80 | 0 |
| v1.6 | vitest core 2649 + devtools 1647 (at audit), tstyche, e2e 30 | core ≥95%, others ≥90% (enforced); every phase's scoped Stryker compare held (no touched file's score fell) | 0 |
| v1.7 | vitest 242 files / 5985 tests, BDD 568, tstyche 759 assertions (both passes) | core ≥95%, others ≥90% (enforced); no touched file's mutation score fell in any phase | 0 |
| v1.8 | vitest 255 files / 6363 tests, BDD 568, type tests 43, e2e 30, tstyche 863 of 869 assertions passed (both passes) | core ≥95%, others ≥90% (enforced); every phase's mutation compare passes after review (one recorded equivalent survivor) | 0 |
| v1.9 | vitest 6550 tests, BDD 568, examples 43, tstyche 77 files / 415 tests | 99.67% statements / 99.83% lines overall; every phase's mutation compare passes after review, the new LensSession at 52/52 | 0 |
| v1.10 | vitest 280 files / 6638 tests, BDD 568, examples 43, tstyche 78 files / 425 tests | 99.67% statements / 99.83% lines overall; every phase's mutation compare passes after review (LensSession 47/47, RegistryLease 28/28) | 0 |
| v1.11 | vitest 6981 tests (`check:pr` at `32f9c3ff`) | core ≥95%, others ≥90% (enforced); no touched file's mutation score fell (PortSpanEncode 23/23, ArchiveFacts 54/54, RegistryLease 28/28, StopLedger 12/12) | 0 |
| v1.12 | vitest core 3246, react 739, devtools 2150, http 312, audit 751 (at audit); tstyche 1098 | core 99.89 / react 99.5 / devtools 99.83 lines; no touched file's mutation score fell after review | 0 |
| v1.13 | vitest 314 files / 8,056 tests, BDD 570 (`check:pr` at `b1a9272c`) | 99.71% statements / 98.86% branches; no touched file's mutation score fell, 108's six files at 100 | 0 |
| v1.14 | vitest 337 files / 8,694 tests (post-merge gate after Phase 114) | core ≥95%, others ≥90% (enforced); no touched file's mutation score fell, every added-line mutant killed | 0 |
| v1.16 | vitest 697 files / 14,075 tests, BDD 608, tstyche 648, e2e plain page 146 (×3), Effect UI newsroom 79, Next 50 | 98.7% statements / 95.83% branches; mutation devtools-ui 91.27, devtools 92.38, per-file floors pass | 0 |
| v1.17 | vitest 14,229 tests, e2e website 941, plain page 146, Effect UI newsroom 79, Next 57 | thresholds met; mutation core 96.14, devtools 92.16, devtools-ui 92.29, cli 97.74 | 0 (CodeMirror is the private site's) |
| v1.15 | vitest plus 18 Chromium newsroom specs and `@qadi/effect-ui`'s suite (`check:pr` green on the final tree) | core ≥95%, others ≥90% (enforced), `@qadi/effect-ui` at 90%; full `pnpm check` with mutation green in Phases 115–119 | 0 |

### Top Lessons (Verified Across Milestones)

1. Re-verify at close: a later phase that touches shared files makes earlier verification stale (v1.0: 4 phases; v1.2: 3 phases; v1.3: 6 phases; v1.4: 3 phases; v1.5: 5 phases). v1.6 relied on each phase's own verifier plus the milestone integration check (2649 core and 1647 devtools tests at the audit head) instead of per-phase re-verification. v1.7 made it mechanical: a staleness script names the stale phases and a driver re-verifies them (63, 67, 68 and 68.1 after the final fixes). v1.8: six of eight phases went stale at the close (69–72, 74, 75), and re-verification found one real break, a phase's record check failing because a later phase edited a shared test helper. v1.9: two of four went stale (78, 79), only through line moves; no break, because each phase close re-ran the earlier phases' record scripts. v1.10: two of four went stale (81, 83), through later phases' real edits to shared files; no break, and every earlier-script report traced to a later phase's record. v1.11: four of seven went stale (86, 87, 89, 90); re-verified in parallel at the audit, no break. v1.12: six of eight went stale (92, 93, 95, 96, 97, 98); re-verified in parallel at the audit, no break. v1.15: five of six went stale (115–119), all through the inserted tech-debt phase 119.1's edits; not re-verified, closed as an owner-chosen override. v1.16: every earlier phase went stale at least once through phase 128's close-out and the audit fixes; all re-verified (in parallel, by fingerprint) before the close, no break.
2. Run review → fix after verification passes: it found warnings verification missed in every milestone.
3. Shape tooling inputs so tools can read them: v1.0's requirement ranges and v1.2's grouped traceability rows both forced hand edits.
