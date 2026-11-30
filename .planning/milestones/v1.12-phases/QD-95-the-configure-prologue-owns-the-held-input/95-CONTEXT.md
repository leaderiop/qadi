# Phase 95: The configure prologue owns the held input - Context

**Gathered:** 2026-11-27 (smart discuss, autonomous mode. Every decision below was decided autonomously on 2026-11-27
under the owner's standing instruction of 2026-11-22: "do not ask me, you are in the autonomous mode. always pick the
most complete and clean solutions not the simplest. we don't care about the complexity. Qadi should be very clean", and
under the wave's D6 in `.planning/phases/_WAVE17-CONTEXT.md`. Nothing here is Breaking: `@qadi/devtools`' two named
barrels, its `exports` map and every public name, kind and signature stay as they are. Every name this phase adds,
retypes or deletes is package-private.)
**Status:** Ready for planning

<domain>
## Phase Boundary

The three devtools feeds (timeline, diagnostics, gates) build their `configure` from one package-private prologue,
`makeConfigure(rule, steps)` in `packages/devtools/src/model/ConfigurePrologue.ts` (ADR-QD-200 D4). The prologue states the
order, but not the state it orders: each feed still declares its own `let held`, hands the prologue a `held` reader, a
`hold` setter and `closed: runs.closed`, and reads `held` itself outside `configure`. Two more rules are written twice:

- "An unchanged two-field snapshot publishes nothing": `DiagnosticsFeed.show` and `GatesFeed.publish` each compare the
  two parts of the snapshot held and build a new one only when a part moved.
- "Keep the previous failure while its key is the same": `GatesFeed.readRegistry` and `readAsked` each keep a key
  variable (`registryKey`, `askedKey`), clear it at the top of a read, set it on a failure and keep the previous `Failed`
  when the key repeats.

This phase moves the held cell and the closed guard into the prologue, which exposes a `held()` reader, so the rule
shrinks to the three facts each feed varies (its first inputs, its normaliser, its sameness); states the snapshot rule once
in `ExternalStore.ts` as a writer over the parts that builds only on change; and states the failure memo once in
`GatesFeed.ts`, one instance per source. Behaviour does not change: every existing devtools test except the prologue's own
contract file stays green and unedited, and the public surface is identical.

Code read at HEAD `52702b83` (Phase 94 complete, on `arch-wave-17` off `main` at `866622ef`). The phase base is the
parent of the first Phase 95 commit. Line numbers below are at `52702b83`; the planner re-reads them at the phase base.

- **The prologue.** `packages/devtools/src/model/ConfigurePrologue.ts` (49 lines, no imports).
  - The header (1-19) states the order and why: closed guard first (BEH-QD-636), normaliser second (ADR-QD-191), the
    identity gate a parameter, the held value written before the steps so a nested configure decides (ADR-QD-192).
  - `export interface ConfigureRule<Raw, Held>` (22-33): `closed`, `complete`, `held`, `same`, `hold`.
  - `export const makeConfigure = <Raw, Held>(rule, steps: (wanted, before) => void) => (raw) => void` (40-49); the body is
    seven lines: `if (rule.closed()) return; const wanted = rule.complete(raw); const before = rule.held(); if
    (rule.same(before, wanted)) return; rule.hold(wanted); steps(wanted, before);`.
  - Importers in `src`: exactly `TimelineFeed.ts`, `DiagnosticsFeed.ts` and `GatesFeed.ts`. `DockModel.ts` does not use it
    (its `configure` runs seven steps under ADR-QD-191/194 and is out of scope). No barrel names it.
- **The timeline feed.** `TimelineFeed.ts` (207 lines). `let held = completeTimelineInputs({})` (170); `plan()` reads
  `held.source` (179); the rule literal at 190-199 restates `closed: reads.closed`, `held: () => held`, `same: sameFields`,
  `hold: (wanted) => { held = wanted; }`; the steps are `callAll([() => timeline.resize(held.capacity), restart], …)`
  (200-204), each reading `held` when it runs.
- **The diagnostics feed.** `DiagnosticsFeed.ts` (233 lines). `let held: Required<DiagnosticsOptions> | undefined` (168);
  `show` (179-183) is the hand-written pair rule over `view`; the rule literal at 208-218 (`closed: runs.closed`, a
  `complete` that maps `undefined` to `undefined`, `held`, `same: sameFieldsOrAbsent`, `hold`); `restart` reads `held`
  (228-230). Its steps take `wanted`, not the cell.
- **The gates feed.** `GatesFeed.ts` (274 lines; Phase 92 moved the three unions out, so the roadmap's ≈281-291, ≈180-221
  and ≈223-227 are now the lines below).
  - State: `let held = completeGatesInputs({})` and `let registryNow = held.gates` (125-126), `watchFailure` (129),
    `registryKey` and `askedKey` (130-131).
  - `readRegistry` (148-169) and `readAsked` (171-189): the two failure memos, each with its own key variable.
  - `publish` (191-195): the hand-written pair rule over `store`.
  - `cadence` (231-244) reads `held.questions` and `held.intervalMillis`; `readAsked` reads `held.questions` (172).
  - The rule literal (249-259) with `same: (a, b) => sameFields(a, b) && watchFailure === undefined` and its one-line
    comment; the steps (260-271) watch, then read the thunk and fork the cadence, then publish (ADR-QD-200 D4: the cadence
    fork stays before publish, BEH-QD-733/744).
  - `stated(thrown)` (99-106) gives `{ reason, key }`; `key` is `name: message` for an `Error`, else the reason, and
    `UNREADABLE_KEY` when reading the key throws. `RegistryRead.Failed` and `AskedRead.Failed` (in `Gates.ts` since Phase
    92) carry `reason` only.
- **The store mechanics.** `ExternalStore.ts` (228 lines). `makeExternalStore` (94-118) with `set` (identity) and
  `publish`; `sameElements` (127); `sameFields` (153-160) allocates `Object.entries(a)`, `Object.entries(b)` and a `Map`
  per call; `sameFieldsOrAbsent` (169-172); `makeDerivedStore` (197-228) holds its own key in a closure-local `let held`.
  Its header says it owns the mechanics and each store keeps its policy (ADR-QD-047's split).
- **Tests.**
  - `test/model/ConfigurePrologue.test.ts` (161 lines, CP1-CP8) drives a recording rule and asserts the log of callback
    calls: CP1 closed, CP2 refusal, CP3 same, CP4 hold before steps, CP5 nested configure decides, CP6 the gate's argument
    order, CP7 a throwing step after the hold, CP8 the call order `closed, complete, held, same, hold, steps`.
  - `test/model/ConfigureRule.test.ts` (958 lines, CR1-CR24) and `test/model/ConfigureInputs.tst.ts` (127 lines) test
    the feeds and the normalisers. **Neither imports the prologue**, so neither needs an edit; they are part of the net.
  - Each feed's own files: `TimelineFeed.test.ts`, `TimelineFeed.listeners.test.ts`, `TimelineFeed.stop.test.ts`,
    `DiagnosticsFeed.test.ts`, `DiagnosticsFeed.characterisation.test.ts`, `DiagnosticsFeed.stop.test.ts`,
    `DiagnosticsFeed.superseded.test.ts`, `GatesFeed.test.ts` (G31-G49, T1-T10, GP2), `StatedRun.characterisation.test.ts`
    (SC12), `StatedRun.stores.test.ts`, `ExternalStore.test.ts`, `ExternalStore.callAll.test.ts`, `ExternalStore.tst.ts`.
  - Nested-configure pins that exist: CP5 (prologue), TF21/TF22/TF37 (timeline), F28/F29 (diagnostics, end state only),
    DL17 (dock). None pins that a nested diagnostics or gates configure leaves the feed **holding** the inner inputs.
- **Stryker.** `stryker.devtools.mjs` mutates `packages/devtools/src/model/**/*.ts` with `ignoreStatic: true`,
  `perTest`, break 80. Every touched file is measured. Last records: `ConfigurePrologue.ts` 7/7 (1 Ignored, the
  `makeConfigure` arrow), `TimelineFeed.ts` 26/26, `DiagnosticsFeed.ts` 51/51 (`87-mutation-close.json`); `GatesFeed.ts`
  121/121 (4 Ignored, `92-mutation-close.json`); `ExternalStore.ts` 84/84 (`81-mutation-close.json`).
- **Madge.** `pnpm circular` at `52702b83`: **244 files, no cycle** (68 warnings).
- **Spec that states the prologue, the pair rule or the memo** (lines at `52702b83`):
  - ADR-QD-192 decision 2 (`sameFields` is the one per-field rule, 55-63), decisions 5 and 7, and its 2026-11-25
    amendment "the configure prologue is one function" (320-327); ADR-QD-200 decision 4 (70-74) and "What enforces it"
    (148, "CP1 to CP8, the order of the prologue and what it reads"); ADR-QD-169 decision 3 (48-51, "Two throws compare
    by a key … private to the feed").
  - `spec/invariants.md`: INV-QD-403 (4748), INV-QD-404 (4760), INV-QD-419 (4966), INV-QD-420 (4978).
  - `spec/behaviors/28-devtools-screens.md`: BEH-QD-773 (4386), BEH-QD-745 (3730, CP5), BEH-QD-636 (2594, CP1 at
    2637-2640), BEH-QD-733 (3233), BEH-QD-755 (3893, "an unchanged pair publishing nothing"), BEH-QD-616 (2425) and
    BEH-QD-583 (2048, the failure key).

</domain>

<decisions>
## Implementation Decisions

### Binding milestone decisions and run rules (carried from Waves 15-17 and Phases 92-94; not re-decided)
- **D-01: Branch, staging and hygiene.** Work only on `arch-wave-17`, on the main tree, one phase at a time.
  - No merge, push, tag, release, publish, `changeset version` or version-packages PR (WX-07).
  - Never run `git add -A` or `git add .`. Stage paths by name.
  - Never stage `.planning/config.json`, the root `README.md`, `.agents/`, `.codex/`, `.planning/state.json`, `assets/`,
    any `*.iter*.md`, or anything under `.planning/milestones/`.
  - Run every command from the repo root with `< /dev/null`. Run vitest from the root with `--project devtools` (and
    `--project react`/`audit` only for the earlier checks' rows).
  - zsh's `grep` is aliased, so verify commands use `bash -c '…'` or `/usr/bin/grep`.
  - Variants and probes run only on scratch clones, never on the tree. Leave no scratch file in the repository.
- **D-02: Reserved records only (WX-02).** Use ARCH-142, ADR-QD-208, CCR-QD-487, BEH-QD-811..815 and INV-QD-435..436.
  - Never run `node scripts/next-id.mjs`.
  - Name every unused reservation in the CCR-QD-487 row ("Unused: …").
  - Pass `--date <real edit date>` to `scripts/spec-revise.mjs`.
  - Make review-round spec fixes in place, within this phase's own unreleased revision, with no second bump.
- **D-03: Characterise first, see every check fail (WX-06).**
  - Every behaviour or type claim this phase relies on is pinned by a test written against the unchanged code: green
    there for preserved behaviour. This phase changes no behaviour, so it writes no RED test.
  - A test of a new seam (`held()`, the pair writer) that only fails to compile on the base is not RED evidence (PITFALLS
    X-1.2). Its evidence is a scratch variant that turns it red.
  - Every new test, pin, phase-check mode and record check is seen failing once. The variant and the failing text are
    recorded in `95-RED-EVIDENCE.md`.
  - No existing expectation is amended. The owner's rule on RED regression expectations is not reached: no red
    expectation exists to change, and `ConfigurePrologue.test.ts`'s rows are green call-order rows retargeted to
    behaviour (D-20), each with a fate in `95-ROWS.md`.
  - Every code commit records its `pnpm circular` verdict, with its file count. `pnpm check:pr < /dev/null` is green at
    the phase end (WX-01).
- **D-04: Commits and ids (WX-07).**
  - Every commit ends with exactly one trailer line, `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
    `gsd-tools query commit` writes none, so amend, then read `%(trailers)`.
  - No D-number, plan-local id, requirement id (`CPRO-0\d`, `WX-0\d`), `95-\d{2}`, `QD-95` or "Phase 95" enters shipped
    source, a test title or a BDD scenario. A title names a property.
  - Existing row ids in titles (`CP1`, `G43`, `T2`) are history and stay; new rows take new ids of the file's own series.
- **D-05: Requirement marks.** Executors never mark a requirement complete. Requirements close at verification.
  - `phase.complete` also ticks the cross-cutting WX-01..07, which span Phases 92-99. The orchestrator resets them to
    Pending by hand in the same transition, as Phases 92-94 needed.
  - Write requirement lines as explicit id lists, never ranges.
- **D-06: The record-note shapes.** Phases 92-94's two shapes, which `95-check.mjs records` accepts and nothing else; the
  date equals the `--date` given to `spec-revise`.
  - An ADR gets a dated note that opens exactly `> **Note (YYYY-MM-DD, ADR-QD-208, CCR-QD-487).**`.
  - An INV or BEH restated in place gets a blockquote that opens exactly
    `> **Amended in CCR-QD-487 (ARCH-142, YYYY-MM-DD).**`.
  - Change history (old amendments, README CCR rows, CHANGELOG entries) is never rewritten.
- **D-07: Records say where a rule is decided in the code (Phase 92 review WR-01).** Every Source, Enforcement or ADR
  sentence names the function or declaration that decides the property:
  - "the held inputs are written once, between the identity gate and the steps" is decided by `makeConfigure`'s returned
    `configure` in `ConfigurePrologue.ts`, the only writer of its closure-local cell;
  - "a configure after close reads nothing" is decided by the same `configure`'s first line, over the owner's `closed`;
  - "an unchanged pair publishes nothing and builds nothing" is decided by `makePairWriter` in `ExternalStore.ts`;
  - "the previous failure is kept while its key is the same" is decided by `makeFailureMemo` in `GatesFeed.ts`.
- **D-08: Precise type claims (Phase 92 review WR-02).** Each claim states exactly what the type refuses (D-21, D-26):
  a rule literal that names `hold`, `held` or `closed` is refused as an excess property of a fresh literal, not of every
  value; `makePairWriter`'s refusal of a snapshot with a third field, and of one key named twice, is a compile error at
  the call; neither is a structural claim about values built elsewhere.
- **D-09: Titles a later commit renames are tracked (Phase 92 review IN-01).** `95-ROWS.md` and `95-check.mjs rows` list
  every `describe`/`it`/`test` title at the phase base in every test file this phase edits: `ConfigurePrologue.test.ts`
  and `ExternalStore.tst.ts`. Each title gets one fate: `kept`, `retargeted` (title identical, body changed), `renamed`
  (old title to new), `moved` (to `file :: title`) or `deleted` (with the reason and what holds the property now). The
  script fails on a base title with no fate.
- **D-10: Run every planning-time measurement on a scratch clone, and record it.** The facts in this document's Specific
  Ideas were measured on a `git clone --shared` of `52702b83` with linked `node_modules` (2026-11-27). The planner re-runs
  the probes it depends on at the phase base and records them in `95-RED-EVIDENCE.md` or `95-ROWS.md`.

### Area 1: The net and the base pins (CPRO-01)
- **D-11: The net is every existing devtools test file but two, unedited from the phase base to the close (CPRO-01).**
  Decided autonomously.
  - **The net** is every file under `packages/devtools/test/` at the phase base except `test/model/ConfigurePrologue.test.ts`
    (the prologue's contract, rewritten by D-20) and `test/model/ExternalStore.tst.ts` (which gains the pair writer's type
    pins, D-26). That includes the feeds' configure tests named by the roadmap (`ConfigureRule.test.ts`,
    `ConfigureInputs.tst.ts`, each feed's own files) and every react test that drives a feed through a hook.
  - `95-check.mjs net-held` asserts each net file byte-identical to the phase base at HEAD, and that no net file was
    deleted or renamed. New files are allowed beside them (D-12, D-25, D-30).
  - It stays green at every code commit: measured on the scratch prototype (D-10), the whole devtools project passes but
    for `ConfigurePrologue.test.ts`, 2084 of 2092 tests.
  - Rejected: naming only `ConfigureRule.test.ts` and each feed's `*Feed*.test.ts` as the net. The react suites drive the
    same `configure` through `useConfigured`, the write-after variant turns 43 `DevtoolsDock.test.tsx` rows red (D-13),
    and a narrower net would let one of them be edited to fit.
- **D-12: One new characterisation file of base pins through the feeds, landed on the phase base before any move
  (CPRO-01, WX-06).** Decided autonomously. `test/model/ConfigureHeld.characterisation.test.ts`, rows `CH1`… titled by
  property, green on the base and byte-identical from its birth commit to the close (`95-check.mjs base-pins-held`).
  - **A configure nested in a step decides what the feed holds, per feed.** The existing rows pin the end state of the
    run; these pin what is held after it, which is what the prologue's cell now carries:
    - diagnostics: a listener on the `Starting` that `configure(a)` publishes calls `configure(b)` once. Afterwards
      `restart()` polls `b`'s collector (not `a`'s), and `configure(a)` restarts the poll (it is not the held value);
    - gates: a listener on the snapshot the configure publishes calls `configure` once with another thunk. Afterwards the
      cadence reads the inner thunk, and `configure` with the inner inputs reads nothing (it is the held value);
    - timeline: a listener the configure notifies (built as TF21 and TF37 build theirs: `status.set(READING)` notifies
      nothing while the status is already `Reading`, so the row arranges a notification that fires) configures
      `{ source: b }` once. Afterwards `status.restart()` replays `b`, and `configure({ source: b })` starts no read.
  - **A configure after close reads nothing and holds nothing, per feed.** Through a feed "holds nothing" is observable
    only as "reads nothing": a `configure` after the scope closed, with a capacity the timeline refuses and with an input
    whose host code throws, does not throw, reads no registry, thunk or source and publishes nothing. SC12 already pins the
    timeline case; the new rows pin all three in one table. "Holds nothing" in the strict sense (the cell is unchanged) is a
    prologue property and is pinned by CP1 (D-20).
  - Rejected:
    - Adding the rows to `ConfigureRule.test.ts` or the feeds' files. They are the net (D-11).
    - Base pins written against the prologue's current interface. Its interface changes in this phase, so such a pin
      would be edited at the move and would hold nothing across it.
- **D-13: Each base pin is seen failing on the write-after variant, and the variant's reach is recorded (CPRO-01,
  WX-06).** The variant swaps the prologue's last two lines (`steps(wanted, before); rule.hold(wanted);`). Measured on the
  scratch clone (D-10): it turns **197 of 2092** devtools tests red, among them `ConfigurePrologue.test.ts` CP3, CP4, CP5,
  CP7 and CP8, 32 `TimelineFeed.test.ts` rows, 20 `GatesFeed.test.ts` rows, 19 `DockModel.listeners.test.ts` rows and
  43 `DevtoolsDock.test.tsx` rows, and **no diagnostics-feed model test**: the diagnostics steps take `wanted`, so its
  cell is read only by `restart` and by the next `configure`. The diagnostics `CH` rows are the first to catch it there.
  - Each `CH` row is seen failing under this variant on the base, and each "after close" row under a second variant that
    moves the closed guard after the normaliser. Both are recorded in `95-RED-EVIDENCE.md` with the failing text.
  - After the move (D-17) the same two variants are re-applied to the new prologue body and turn the same rows red
    again, recorded as a second block, so the pins are shown to bite across the move.
- **D-14: The two pins the research asks for already exist at the prologue level; the phase keeps them (CPRO-01).**
  CP5 is "a nested configure reads the newer held value" and CP1 is "a configure after close reads and holds nothing",
  both on the base. They are retargeted to the new interface by D-20 with their ids, so BEH-QD-745's and BEH-QD-636's
  citations keep pointing at a row that states the property.

### Area 2: The prologue owns the held cell and the closed guard (CPRO-02)
- **D-15: `makeConfigure(owner, rule, steps)` returns `{ configure, held }` (CPRO-02).** Decided autonomously.
  ```ts
  export interface ConfigureOwner { readonly closed: () => boolean }
  export interface ConfigureRule<Raw, Held> {
    readonly initial: Held;
    readonly complete: (raw: Raw) => Held;
    readonly same: (held: Held, wanted: Held) => boolean;
  }
  export interface Configured<Raw, Held> {
    readonly configure: (raw: Raw) => void;
    readonly held: () => Held;
  }
  export const makeConfigure: <Raw, Held>(
    owner: ConfigureOwner,
    rule: ConfigureRule<Raw, Held>,
    steps: (wanted: Held, before: Held) => void,
  ) => Configured<Raw, Held>;
  ```
  - **The owner is the feed's run, passed whole.** Each feed passes the run it already built (`reads` from
    `makeStatedRun`, `runs` from `makeStatedRun` or `makeSupersedingRun`), which has `closed`. So no feed writes
    `closed: runs.closed`, the closure fact stays the run's, and the guard (calling it first) is the prologue's. This is
    the roadmap's "owns the closed guard" with no second closed flag.
  - **The rule is the three facts a feed varies**: its first inputs, its one normaliser and its sameness. `held` and
    `hold` leave the rule, because the cell is the prologue's.
  - **`held()` is the one reader.** The feed reads its inputs through it everywhere outside `configure`: the timeline's
    `plan`, the diagnostics' `restart`, the gates' `readAsked` and `cadence`, and every step.
  - **The steps keep `(wanted, before)`.** The gates steps compare `wanted` with `before`; the diagnostics steps branch on
    `wanted`; a step that must see a nested configure reads `held()` when it runs (the timeline's resize and read).
  - Measured on the scratch prototype (D-10): `tsc -p packages/devtools/tsconfig.src.json --noEmit` exits 0, the devtools
    project is green but for the prologue's own file, `node scripts/check-house-style.mjs` reads 651 files clean and
    `pnpm circular` finds no cycle in 244 files. `Held` infers from `initial` and `complete` for all three feeds; the
    diagnostics `complete` is annotated `Required<DiagnosticsOptions> | undefined` so `initial: undefined` widens.
  - Rejected:
    - Keeping `closed` in the rule. It is not a fact the feeds vary; every feed would keep restating `closed: runs.closed`.
    - Making `makeConfigure` an Effect that adds its own finalizer to set a closed flag. That is a second statement of
      the scope's closure beside the run's, and it inserts a finalizer whose order against the run's (and against the gates
      feed's release finalizer, "registered before the run") would have to be argued anew. The roadmap forbids reordering
      the finalizers, and this would add one.
    - Building `configure` inside the stated run. The gates feed has a superseding run and no stated run (ADR-QD-200 D4).
    - Passing the reader to the steps as a third argument as well. One reader, reached one way.
    - `effect/MutableRef` for the cell (owner preference: check installed `effect` first). It fits, as a box with
      `get`/`set`, and is used only by test doubles in `core` and `audit`. It adds nothing a closure-local `let` lacks here:
      the cell must not be shared, only its reader escapes, and every other cell in this package is a closure-local `let`
      (`makeExternalStore`'s `current`, `makeDerivedStore`'s `held`). `Ref`/`SubscriptionRef` are effectful and
      `configure` is synchronous, called from React and from listeners. ADR-QD-208 records this.
- **D-16: The prologue writes the cell between the identity gate and the steps, and nothing else moves (CPRO-02).**
  The returned `configure` is, in order: `if (owner.closed()) return; const wanted = rule.complete(raw); const before =
  held; if (rule.same(before, wanted)) return; held = wanted; steps(wanted, before);`. The write-before-steps order of
  ADR-QD-192 is kept, so a configure nested in a step compares against the outer call's wanted inputs and is the last to
  write. The run's finalizer and the gates feed's release finalizer are not touched, and neither is their registration
  order. A configure after close calls nothing past the guard, not even the normaliser, so a refused input is not
  thrown after close (BEH-QD-636 as today).
- **D-17: Each feed's adoption, one commit for all three (CPRO-02).** Decided autonomously.
  - **Timeline:** `let held` goes; `const inputs = makeConfigure(reads, { initial: completeTimelineInputs({}), complete:
    completeTimelineInputs, same: sameFields }, () => callAll([() => timeline.resize(inputs.held().capacity), restart],
    …))`; `plan` reads `inputs.held().source`; the feed returns `configure: inputs.configure`.
  - **Diagnostics:** `let held` goes; `const { configure, held } = makeConfigure(runs, { initial: undefined, complete,
    same: sameFieldsOrAbsent }, steps)`; `restart` reads `held()` once into a local before it tests it.
  - **Gates:** `let held` goes and `registryNow` starts `undefined` (what `completeGatesInputs({}).gates` is); the rule
    keeps `same: (a, b) => sameFields(a, b) && watchFailure === undefined` with its one-line comment, so the failed-watch
    retry stays the gates feed's own sameness callback; `readAsked` and `cadence` read `inputs.held()`.
  - Each feed calls `makeConfigure` exactly once (the `87-check.mjs feeds-supply-only-engine` row stays green; measured).
  - The commit is one because the signature changes for all three: a transitional second signature would be a second
    prologue. It also retargets `ConfigurePrologue.test.ts` (D-20) and adds `ConfigurePrologue.tst.ts` (D-21).
- **D-18: No `let held`, `hold` or `closed:` survives in the feeds (CPRO-02).** `95-check.mjs shape` enforces, on the
  blanked code of `TimelineFeed.ts`, `DiagnosticsFeed.ts` and `GatesFeed.ts`: no `let held`, no `hold`, no `closed:`
  property, one `makeConfigure(` call whose first argument is the feed's run; and in `ConfigurePrologue.ts`: no `hold`,
  the rule's keys exactly `initial`, `complete`, `same`, the returned object's keys exactly `configure`, `held`, and the
  prologue still imports nothing.
- **D-19: The header of `ConfigurePrologue.ts` states the new ownership.** It keeps the order and each step's reason,
  and adds: the cell is the prologue's, written only by `configure`, between the gate and the steps, read only through
  `held()`; the owner's `closed` is the run's; and why the rule holds three facts. It names ADR-QD-208 beside ADR-QD-200 and
  ADR-QD-192. It still says package-private (ADR-QD-099).
- **D-20: `ConfigurePrologue.test.ts` tests behaviour, rows kept by id (CPRO-02).** Decided autonomously. The recording
  log goes. A row asserts what a caller can observe: `held()` before and after, what the steps received and saw through
  `held()` while they ran, what was thrown, and whether the feed's own code (the normaliser, the sameness, the steps) was
  reached at all, counted, never ordered.
  - CP1 `retargeted`: after close nothing past the guard is reached, even for input the normaliser would refuse, and
    `held()` is unchanged.
  - CP2 `retargeted`: a refused input throws the refusal; the sameness and the steps are not reached and `held()` is
    unchanged.
  - CP3 `retargeted`: an input the sameness calls the same runs no step and `held()` is unchanged; positive control as
    today.
  - CP4 `renamed`: a changed input is what `held()` reads inside the steps, and the steps receive it and the one before.
  - CP5 `retargeted`: a configure nested in a step decides: the inner call's sameness receives the outer wanted value,
    and `held()` afterwards is the inner value.
  - CP6 `retargeted`: the sameness receives the held value first and the wanted value second (a parameter's contract, so
    it stays a row).
  - CP7 `retargeted`: a step that throws reaches the caller, and `held()` is the input it was given.
  - CP8 `renamed`: from "the calls run in the order closed, complete, held, same, hold, steps" to a row on the reader:
    `held()` reads `initial` before any configure, the last held value after, and the same value inside and outside a
    step. The old row's property, the order, is held by CP1 to CP4 together (closed before the normaliser, the normaliser
    before the comparison, the comparison before the write, the write before the steps), and its `95-ROWS.md` fate says
    so.
  - Keeping CP1-CP8 keeps every spec citation of a CP id true (BEH-QD-773's "CP1 to CP8", BEH-QD-745's CP5, BEH-QD-636's
    CP1, ADR-QD-200's enforcement line), and keeps `87-check.mjs records`, which reads those pinned-by lists, green at every
    commit. New behaviour rows, if the planner needs any, take CP9 onward.
  - Rejected: deleting CP1-CP8 for a new series. Every citation would be stale between the move and the records plan, and
    `87-check.mjs records` would turn red for those commits for no gain.
- **D-21: The prologue's shape is pinned by type (CPRO-02).** A new `test/model/ConfigurePrologue.tst.ts`:
  - golden `toBe` pins of `ConfigureRule<R, H>` (exactly `initial`, `complete`, `same`), `Configured<R, H>` (exactly
    `configure`, `held`) and `makeConfigure`'s parameter list;
  - `@ts-expect-error` negatives, each beside its accepted twin, for a rule literal naming `hold`, one naming `held` and
    one naming `closed` (excess properties of a fresh literal, D-08).

  No negative `toBeCallableWith`/`toBeConstructableWith` pin is written, so `NOT_CALLABLE_PIN_BUDGET` and its AGENTS.md
  table are unchanged. Each pin is seen failing on a scratch variant that adds `hold` back to the rule.
- **D-22: `DockModel.ts`, `StatedRun.ts`, `SupersedingRun.ts` and `Gates.ts` are not edited.** `95-check.mjs unchanged`
  asserts all four byte-identical to the phase base at HEAD.

### Area 3: An unchanged two-part snapshot publishes nothing, stated once (CPRO-03)
- **D-23: `makePairWriter` in `ExternalStore.ts`: compares the parts, builds only on change (CPRO-03).** Decided
  autonomously.
  ```ts
  export const makePairWriter =
    <S, First extends keyof S, Second extends Exclude<keyof S, First>>(
      store: ExternalStore<S>,
      first: First,
      second: [Exclude<keyof S, First | Second>] extends [never] ? Second : never,
      build: (a: S[First], b: S[Second]) => S,
    ) =>
    (a: S[First], b: S[Second]): void => {
      const current = store.getSnapshot();
      if (current[first] === a && current[second] === b) return;
      store.set(build(a, b));
    };
  ```
  - **Identity per part, the same identity `set` uses.** No deep equality; a fresh but equal part is a change, as today.
  - **Builds nothing on an unchanged pair.** The only allocation is `build`'s, and only when a part moved.
  - **Exactly two parts.** A snapshot type with a third field is a compile error at the call (`second` becomes `never`),
    and so is one key named twice. Measured on scratch: both refused with TS2345, the two real call sites accepted. So a
    field added to `DiagnosticsSnapshot` or `GatesSnapshot` cannot go uncompared, which is ADR-QD-192 decision 2's
    "a field added fails the compile" applied to the snapshot side.
  - Exported from `ExternalStore.ts` only, never from a barrel, as `sameFields` and `callAll` are. The header gains it
    in the list of mechanics this file owns.
  - Rejected:
    - Reusing `sameFields` (`if (!sameFields(store.getSnapshot(), next)) store.set(next)`). It needs the snapshot built
      first on every call, so it builds even when nothing moved, and it allocates two `Object.entries` arrays, their
      tuples and a `Map` per call (D-24). The roadmap's criterion is "compare the parts, construct only on change".
    - A parts tuple or a parts record as the argument. Either is an allocation per call on the no-op path.
    - Reader functions (`(s) => s.status`) instead of keys. Typed keys say the same with less, and cannot read a value
      that is not a field of the snapshot.
    - `effect/Equivalence`'s struct combinator and `effect/Optic` (owner preference). Both compare or replace over
      snapshots that exist, so each builds the snapshot before comparing; neither states "build only on change".
    - A `makePairStore` store kind. The feeds' stores are plain `makeExternalStore`s read by `useSyncExternalStore`, and a
      second store kind for one write rule is a second set of mechanics.
- **D-24: The cost on the poll cadence is measured and stated (CPRO-03).** Measured on scratch (D-10), node 26, 2·10⁶
  calls after warm-up, three runs: comparing the two parts of a held snapshot costs **2-5 ns** per call and allocates
  nothing; `sameFields` over a freshly built two-field snapshot costs **≈180-190 ns** and allocates five objects. `show`
  runs on each accepted diagnostics sample (default interval `DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS` = 2 000 ms), on each
  start and on each stop; `publish` on each gates tick whose answer moved, each registry notification and each moving
  configure. Both forms are negligible at these cadences (under 10⁻⁷ of an interval); the writer keeps the base's cost
  exactly, and the decision rests on "build only on change" and the closed key typing, not on speed. ADR-QD-208 states
  the numbers, the cadence and this sentence, and the planner re-runs the measurement at the phase base and records it in
  `95-RED-EVIDENCE.md` as a measurement block (not a seen-failing block).
- **D-25: The two call sites (CPRO-03).** `DiagnosticsFeed.ts`: `const show = makePairWriter(view, "status", "reading",
  (status, reading) => ({ status, reading }))`, its comment kept ("one publish per transition, carrying status and reading
  together"). `GatesFeed.ts`: `const publish = makePairWriter(store, "registry", "asked", snapshotOf)`. No other hand
  comparison of two snapshot parts remains in `src/model` (`95-check.mjs shape`).
- **D-26: The writer is tested at its seam and pinned by type (CPRO-03).**
  - A new `test/model/ExternalStore.pairWriter.test.ts` (the file pattern of `ExternalStore.callAll.test.ts`), rows
    `PW1`…: an unchanged pair notifies no listener, keeps the snapshot's reference and calls `build` zero times; a moved
    first part, a moved second part and both each `set` once with `build` called once with the parts; a fresh but equal
    part is a change; a listener's throw follows the listener contract (rethrown, the value held).
  - Seen failing on scratch variants: the writer that always builds (the `build` count row), the writer that compares only
    the first part, and the writer that uses `publish` instead of `set` (the reference row).
  - `ExternalStore.tst.ts` gains the two refusals as `@ts-expect-error` negatives beside accepted twins (a third field;
    one key twice), so no callable-pin budget row. Each is seen failing on a variant that drops the key constraint.
- **D-27: Phase order inside the code (CPRO-03 before CPRO-02 before CPRO-04).** The pair writer lands first with the
  diagnostics call site (no gates edit), so the prologue move then touches the gates feed only at its rule literal, and
  every gates-only change comes last (D-32).

### Area 4: One failure memo per source in the gates feed (CPRO-04)
- **D-28: `makeFailureMemo` in `GatesFeed.ts`, module-scope, holding its key (CPRO-04).** Decided autonomously.
  ```ts
  const makeFailureMemo = <R>(isFailed: (read: R) => boolean, failedOf: (reason: string) => R) => {
    let key: string | undefined;
    return (previous: R, outcome: Result.Result<R, Stated>): R => {
      const previousKey = key;
      key = undefined;
      if (Result.isSuccess(outcome)) return outcome.success;
      key = outcome.failure.key;
      return isFailed(previous) && previousKey === key ? previous : failedOf(outcome.failure.reason);
    };
  };
  ```
  - **The memo compares the key, never `reason`.** `reason` is `causeMessage`'s per-throw text with its stack, so two
    throws of one failure from two call paths differ there and agree on the key.
  - **It keeps the previous reference** while the previous read is `Failed` and the key repeats, so the store notifies
    nothing.
  - **Every read forgets the key first**, success or failure, so the memo never outlives the read that set it.
  - **The key stays private.** It lives in the memo's closure; `RegistryRead.Failed` and `AskedRead.Failed` keep
    `reason` alone (`Gates.ts` unchanged, D-22), so no `key` reaches a public `Failed` member (INV-QD-429 kept).
  - **A read's outcome is an `effect/Result`** (owner preference: an Effect module states success-or-failure):
    `Result.succeed(read)` or `Result.fail(stated(thrown))`, narrowed by `Result.isSuccess`.
  - **Two instances**, built in `makeGatesFeed`'s body: `registryFailures = makeFailureMemo<RegistryRead>(RegistryRead.$is(
    "Failed"), (reason) => RegistryRead.Failed({ reason }))` and the `AskedRead` twin. The explicit type argument is
    needed (measured: `$is` is typed over `unknown`, and inference reads `R` as `unknown` without it). `registryKey` and
    `askedKey` are deleted.
  - Each `let key` is inside a function, so `MODULE_STATE_BUDGET` stays `DeveloperSignals.ts` 1.
  - Rejected:
    - The research's "key stored by the caller" (a pure helper over `previousKey`). It keeps two `let` key variables and
      restates "forget the key on every read" twice, which is the restatement this phase removes.
    - A `try`/`catch` inside the memo over a thunk that throws. The registry's watch failure is a `Stated` computed when
      `subscribe` threw, not a throw of this read; re-throwing it to fit would re-render its reason per read.
    - A local tagged union for the outcome. `effect/Result` is that union, installed and already used in this repository.
    - Adding a `key` field to the public `Failed` members. The roadmap forbids it, and the key is a comparison detail.
- **D-29: Each read becomes "outcome, then memo" (CPRO-04).** `readRegistry()` reads the previous registry read and
  returns `registryFailures(previous, registryOutcome(previous))`; `registryOutcome` keeps today's order exactly: a held
  `watchFailure` first (`Result.fail(watchFailure)`), then no registry (`UNWATCHED`), then `instances()` with the kept
  `Read` reference, and a throw is `Result.fail(stated(thrown))`. `readAsked` is the same shape over `askedOutcome`, with
  the thunk read through `inputs.held().questions` and the `Equal.equals` reference rule unchanged. `tick`, `onRegistry`,
  `watch`, `cadence` and the steps are otherwise unchanged; the steps still watch, then read the thunk and fork the
  cadence, then publish, so the cadence fork stays before publish (ADR-QD-200 D4, BEH-QD-733/744). The prototype of this
  shape passes every `GatesFeed.test.ts` row and the whole net (D-10).
- **D-30: The memo's table, on the base, through the feed (CPRO-04, WX-06).** Decided autonomously. A new
  `test/model/GatesFeed.failures.test.ts`, rows `GF1`…, green on the base and byte-identical from its birth commit to the
  close (`95-check.mjs base-pins-held`). The table is the test's own literal list: `Record<Source, …>` over the two sources
  (the registry: `instances()` throws, read by a `configure` and by a registry notification; the questions thunk: it
  throws, read by a `configure` and by a tick) × four cases:
  - **same twice:** two throws of `new Error("down")` from two call sites (different stacks, so different reasons): the
    second read keeps the first `Failed` by reference and notifies nothing;
  - **different:** a second throw with another message: a new `Failed` with the new reason, notified once;
  - **failure, then success, then the same failure:** the third read is a new `Failed`, not the first one by reference,
    and notifies;
  - **a throwing `name` getter:** an `Error` whose `name` getter throws, twice: the read does not throw, states `Failed`,
    and the second keeps the first by reference (both keys are `UNREADABLE_KEY`).
- **D-31: The table's variants (WX-06).** Each row is seen failing on the base under the variant that breaks its case,
  and again after the memo lands (D-32) under the same variant written against the memo, both recorded:
  - compare `reason` instead of the key: "same twice" turns red for both sources;
  - keep the previous `Failed` whatever the key: "different" turns red;
  - a memo that remembers the last `Failed` value across reads (instead of reading the snapshot's previous read): "failure,
    then success, then the same failure" turns red. Measured fact: dropping only the per-read clear does **not** turn that
    row red, because the snapshot's previous read is then a `Read` and a new `Failed` is built anyway; the clear protects
    against a memo that outlives its read, which this variant writes;
  - let the key's read throw out of `stated` (no `try`): "a throwing `name` getter" turns red.

  The planner confirms each pairing on a scratch clone before the rows land, and records any row a variant leaves green.

### Area 5: Commit order and the per-commit proof
- **D-32: Five code commits after the base pins, in this order, each complete.** Decided autonomously.
  1. **Base pins:** `ConfigureHeld.characterisation.test.ts` (D-12) and `GatesFeed.failures.test.ts` (D-30), green on the
     base, with their variants recorded (D-13, D-31). No `src` edit.
  2. **The pair writer and the diagnostics call site** (D-23, D-25, D-26): `ExternalStore.ts`, `DiagnosticsFeed.ts`,
     `ExternalStore.pairWriter.test.ts`, `ExternalStore.tst.ts`.
  3. **The prologue move** (D-15 to D-21): `ConfigurePrologue.ts`, the three feeds' rule literals and reads,
     `ConfigurePrologue.test.ts`, `ConfigurePrologue.tst.ts`. This is the first commit to touch `GatesFeed.ts`.
  4. **The gates feed's publish through the pair writer** (D-25).
  5. **The gates feed's failure memo** (D-28, D-29). `GatesFeed.ts` is last, as the roadmap asks.

  Each commit re-points every comment in `src` and `test` that names what it removed (`hold`, `rule.held`, `registryKey`,
  `askedKey`, "five callbacks"). Spec cells move in the records plan.
  - Rejected: one commit for all; the prologue move before the pair writer (the move would then edit `show` and its rule
    literal in one diff, and the gates feed twice more); a transitional dual-signature prologue.
- **D-33: The per-commit proof, recorded per commit (WX-01, WX-06).** After each code commit, recorded in
  `95-COMMITS.md` against that commit's SHA: `pnpm circular` (no cycle, **244** files at every commit: no file is created
  or deleted in `src`), `pnpm typecheck`, `pnpm build`, `node scripts/check-house-style.mjs`, `pnpm exec vitest run
  --project devtools`, `pnpm test:tstyche packages/devtools`, `node scripts/check-api-surface.mjs` (943) and
  `node scripts/surface-diff.mjs compare <95-surface-base.json> <snapshot>` (equal). `95-check.mjs proof` refuses a code
  commit with a step missing or red. The madge line is taken with `circular --record "<subject>" --clone` from a scratch
  clone of that commit's own SHA (Phase 94 review WR-04, `8834ec0a`).

### Area 6: Stryker, coverage, surface and changeset (WX-03, WX-05)
- **D-34: Mutation base and close over the five files, no `RENAMED` map (WX-05).** `95-mutation.mjs` is copied from
  `94-mutation.mjs` and trimmed to one devtools group:
  `pnpm exec stryker run stryker.devtools.mjs --mutate packages/devtools/src/model/ConfigurePrologue.ts,packages/devtools/src/model/ExternalStore.ts,packages/devtools/src/model/TimelineFeed.ts,packages/devtools/src/model/DiagnosticsFeed.ts,packages/devtools/src/model/GatesFeed.ts`,
  spelled out in `EXACT`, taken at the phase base on a quiet host before the base-pins commit, and at the close with the
  same invocation.
  - No file is created or deleted in `src`, so `RENAMED` is empty and each file is compared with itself.
  - `CROSS_CHECK` (printed, judged none): `ConfigurePrologue.ts` 7/7, `TimelineFeed.ts` 26/26 and `DiagnosticsFeed.ts`
    51/51 from `87-mutation-close.json`; `GatesFeed.ts` 121/121 from `92-mutation-close.json`; `ExternalStore.ts` 84/84
    from `81-mutation-close.json`. A re-take below its record is investigated before anything moves.
  - `CLOSE_CLEAN`: all five close with no open mutant (`Survived`, `NoCoverage`, `Timeout`). A drop is closed with a
    test, never re-baselined; `EQUIVALENT` holds only a reasoned, reviewed entry.
- **D-35: The static mutants on added lines are run by hand (WX-05).** `ignoreStatic` hides the `ArrowFunction`
  `() => undefined` mutant of each module-scope `const` arrow: `makeConfigure` (Ignored at the base too), `makePairWriter`
  and `makeFailureMemo`. At the close a scratch config spreading `stryker.devtools.mjs` with `ignoreStatic: false` runs over
  `ConfigurePrologue.ts`, `ExternalStore.ts` and `GatesFeed.ts`; every Ignored mutant on a line the phase added or
  changed must be Killed and is recorded in `EXAMINED` with its killing test, or proven unreachable in `STATIC_PROVEN`
  with a reason. The config is never committed.
- **D-36: Coverage (WX-05).** `95-coverage-base.json` and `95-coverage-close.json` hold the devtools total (at least 90)
  and the per-file figures of the five touched files. Nothing falls. Unmeasured, with the reason recorded: none of the
  touched files; `packages/devtools/src/index.ts` and `src/react/index.ts` are outside the `src/model/**` glob and are
  not edited.
- **D-37: Surface and changeset (WX-03).** No public name is added, removed or retyped.
  - `packages/devtools/src/index.ts` and `src/react/index.ts` (the two named barrels) are byte-identical to the base;
    `spec/overview.md` is unchanged; `surface.test.ts`/`surface.tst.ts` are net files (D-11).
  - api-surface stays 943, and `surface-diff` compare is equal after each code commit and at the close.
  - Gate 14 is unchanged; the packed `lib/model/ConfigurePrologue.d.ts`, `ExternalStore.d.ts` and the three feeds'
    `.d.ts` change.
  - **One changeset,** `.changeset/devtools-configure-prologue-owns-held-input.md`: `"@qadi/devtools": patch`, reading
    "No export changes." followed by one sentence: the package-private configure prologue holds each feed's inputs, and
    the snapshot no-op rule and the gates feed's failure memo are each stated once. Decided autonomously over WX-03's "none
    for package-private moves", for the reason Phase 94 D-29 gave: the packed tarball changes, and Phases 91-94 each
    shipped a patch reading "No export changes" for an internal move. The roadmap expects this patch.

### Area 7: Records (CPRO-05, WX-02)
- **D-38: ADR-QD-208 new, and three ADRs noted (CPRO-05).** Decided autonomously.
  - **ADR-QD-208, "The configure prologue owns the held input"**, Document ID 208, gate 10, an `index.yaml` row and
    Status "Accepted — amends ADR-QD-192 and ADR-QD-200; notes ADR-QD-169; keeps ADR-QD-191, ADR-QD-194 and
    ADR-QD-099". It records:
    - the interface of D-15 (as a ` ```ts ` listing, never ` ```typescript `: the module is package-private and a fence
      cannot import it), the owner as the run, and every rejected option of D-15;
    - the write order of D-16 and that no finalizer moved;
    - the pair writer of D-23, its key typing, and D-24's measured cost on the poll cadence, word for word in substance;
    - the failure memo of D-28, the key-not-reason rule, the per-read forget and what it protects (D-31's measured fact);
    - the `effect` checks: `MutableRef`, `Ref`/`SubscriptionRef`, `Equivalence`, `Optic` (each why not) and `Result`
      (used);
    - the net, the base pins and their variants (D-11 to D-14, D-30, D-31), and the CP row fates (D-20);
    - the earlier checks this phase moves (D-42).
  - **The notes,** each in D-06's shape with its `index.yaml` status line appended:
    - **ADR-QD-192**, under decision 2: the per-field rule over inputs stays `sameFields`; the snapshot side's no-op rule
      is `makePairWriter`, identity per part, building only on change, with exactly two keys by type; and under the
      2026-11-25 amendment on the prologue: the cell and the guard are the prologue's, and decisions 5 and 7's gate is the
      rule's `same` as before.
    - **ADR-QD-200**, under decision 4: the prologue is `makeConfigure(owner, rule, steps)` returning `configure` and
      `held`, the rule is `initial`, `complete`, `same`; and at "What enforces it": CP1 to CP8 test behaviour, plus
      `ConfigurePrologue.tst.ts` and `ConfigureHeld.characterisation.test.ts`.
    - **ADR-QD-169**, under decision 3: the private key is held by one memo per source, `makeFailureMemo`, which compares
      the key and never the reason.
  - The planner greps `spec/decisions/` for any other record naming `hold`, `rule.held`, `registryKey`, `askedKey`,
    "five callbacks" or the hand comparisons, and notes it.
  - Rejected: amendments only, with 208 named unused. ADR-QD-200 D4 recorded the five-callback interface, which this
    phase replaces, so a reader needs one decision to find by its own number.
- **D-39: INV, BEH and traceability (CPRO-05, WX-02).**
  - **Restated in place (D-06 shape):**
    - INV-QD-403 Source: the identity gate of `makeConfigure`'s `configure` returns before the cell is written and the
      steps run; the gates feed's `same` is unchanged. Enforcement adds the `CH` rows.
    - INV-QD-404 Source: `makeConfigure`'s `configure` calls the one normaliser before it compares; the rule's
      `complete`.
    - INV-QD-420 Source and Enforcement: the order is `configure`'s own lines over the owner's `closed` and the closure-local
      cell; CP1 to CP8 (behaviour), `ConfigurePrologue.tst.ts`, the `CH` rows and SC12.
    - BEH-QD-773: its requirements restated for the cell ("the prologue MUST write the held inputs before the steps run,
      and the feed MUST read them only through `held()`"), its title kept so every link holds; its pinned-by names CP1 to
      CP8 by what they now assert.
    - BEH-QD-745, BEH-QD-636: the CP5 and CP1 parentheticals say what the retargeted rows assert.
    - BEH-QD-733: "returns early on `sameFields(held, wanted) && watchFailure === undefined`" becomes "its sameness
      callback is …" (the gate is the prologue's).
    - BEH-QD-755 and BEH-QD-616: the Source of "an unchanged pair publishes nothing" and of the failure key names
      `makePairWriter` and `makeFailureMemo`; BEH-QD-616's pinned-by adds `GatesFeed.failures.test.ts`.
    - BEH-QD-583: re-read; amended only if it names a removed mechanism.
  - **INV-QD-419 is re-read and left unchanged.** It states the stated run's stop (`StatedRun.ts`'s `start`), which this
    phase does not touch. CCR-QD-487 says "INV-QD-419 re-read, unchanged: nothing it states moves", and `95-check.mjs
    records` asserts its section byte-identical to the base. See Specific Ideas, fact 4.
  - **Reserved ids, for new statements only.** The allocation; the planner may merge, and every unused id is named in
    CCR-QD-487:
    - BEH-QD-811: the prologue holds each feed's inputs: written only by `configure`, between the sameness and the steps,
      read only through `held()`; a configure after close reaches no feed code and holds nothing (D-15, D-16, D-20);
    - BEH-QD-812: a configure nested in a step decides what each feed holds: its restart and its next configure read the
      inner inputs (D-12);
    - BEH-QD-813: an unchanged two-part snapshot publishes nothing and builds nothing, and a snapshot of three parts or a
      key named twice does not compile (D-23, D-26);
    - BEH-QD-814: each gates source keeps its previous `Failed` while the failure's key repeats, compares the key and never
      the reason, forgets the key on every read, and states an unreadable key as one key (D-28, D-30);
    - BEH-QD-815: unused unless a statement above splits;
    - INV-QD-435: a feed holds no copy of its inputs: the one cell is the prologue's closure-local value, with no writer
      outside `configure`, so a feed cannot hold an input its prologue did not compare;
    - INV-QD-436: "an unchanged pair publishes nothing" and "the previous failure is kept while its key repeats" each have
      one home (`makePairWriter`, `makeFailureMemo`), and no public `Failed` carries a key.
  - **Enforcement of INV-QD-435/436** is the closure (no writer exposed, pinned by `ConfigurePrologue.tst.ts`'s golden of
    `Configured`), the tests above and `95-check.mjs shape`, stated as such: no standing gate scans the feeds for a held
    copy or a second hand comparison, as INV-QD-430 states for the join, and ADR-QD-208 says why (D-40).
  - **Traceability.** `spec/traceability.md` rows for BEH-QD-811..814 and INV-QD-435/436 naming the test files and the
    phase check; the INV-QD-403/404/420 rows re-read and re-pointed where they name CP rows by their old meaning.
  - **README.** The CCR-QD-487 row says "changeset: patch, No export changes", names the unused reservations and the
    re-read-unchanged INV-QD-419.
  - **Fences.** Every changed BEH listing is a requirement block or ` ```ts `; any ` ```typescript ` fence in `spec/`
    naming a changed symbol is updated with `check-doc-examples.mjs` green. One `spec-revise` pass per document.
- **D-40: No new standing house-style rule; the decision is recorded.** Decided autonomously. A breach of INV-QD-435
  (a feed adding its own `let held`) or INV-QD-436 (a second hand comparison) is a duplication that the net and the base
  pins catch the moment it changes behaviour, and it crosses no trust boundary. Phase 94's review (WR-01) promoted a
  phase-only check to a standing budget because that record was a trust boundary (only the codec may mark a row); Phase
  92's INV-QD-430 kept a phase-only check for a rule-stated-once property, and its review accepted it. This phase is the
  second case. ADR-QD-208 states the choice and the rejected alternative (a `[configure-held]` budget in
  `scripts/check-house-style.mjs` with an AGENTS.md table), so a later change that wants it argues against a recorded
  reason. `AGENTS.md` and every budget table are byte-identical to the base (`95-check.mjs unchanged`).

### Area 8: The phase tooling
- **D-41: `95-check.mjs`, Phase 94's pattern with its review lessons built in, a `--self-test`, every kept mode seen
  failing once (WX-01, WX-06, WX-07).** Line ranges are always taken from `git diff <phase_base>`, never absolute numbers.
  - **Commit and hygiene:** `base`, `commit` (rows of `PHASE_COMMITS` in `95-01-PLAN.md`, exact paths), `unchanged`
    (D-22, D-37, D-40, the net of D-11), `trailers`, `scratch`, `scratch-clean`, `variant`, `seen-failing` (vitest
    `--project devtools`; `.tst.ts` titles parsed).
  - **`evidence`, fence-aware from the first commit** (Phase 94 review WR-03): a passing run is read only from a real
    `- result:` line outside a code fence and below the first `## Plan` heading; a measurement block (D-24) satisfies no
    seen-failing token.
  - **`stray`, bound to every commit at a lower cost** (Phase 94 review WR-04 and its iteration-2 IN-03): every commit since
    the phase base is a table commit, or a metadata commit touching only `.planning/` documents that are not this phase's
    judges or ledgers, or a review-fix commit named in `95-REVIEW-DISPOSITION.md`'s table. A commit that touches a judge
    or ledger (`95-*.mjs`, `95-ROWS.md`, `95-RED-EVIDENCE.md`, `95-COMMITS.md`, the mutation and coverage records) must
    be a table commit or a `STRAY_EXPLAINED` entry with exactly its paths. So a review fix to `src`, `test` or `spec` is
    explained by the disposition table and needs no edit of the checker, while the judges stay bound. Decided
    autonomously; rejected: Phase 94's rule unchanged (every review fix needed a checker edit, IN-03), and a subject or
    trailer allowance (Phase 94 rejected it: a commit editing a judge could claim it).
  - `scan-ids` (D-04) and `scan-forbidden` (WX-04's list on added lines: `as`, `!`, `any`, `switch`, `Effect.fnUntraced`,
    `async`/`await`, ambient `console`/`process.env`/clock, `Record<string, unknown>`, `// Stryker disable`, a module-scope
    `let`).
  - **Phase modes:** `net-held` (D-11), `base-pins-held` (D-12, D-30), `shape` (D-18, D-25, D-28, D-29: no `let held`,
    `hold`, `closed:`, `registryKey`, `askedKey` or hand pair comparison in the three feeds; `makePairWriter` declared once
    and called only in the two feeds; `makeFailureMemo` declared once with two instances; the steps' cadence fork before
    `publish(`), `comments` (no line in `packages/devtools/src` or `test` names a removed symbol), `proof` (D-33),
    `circular` (`--record … --clone`), `barrel` (D-37), `stryker` (`stryker.devtools.mjs` unchanged and its glob covers the
    five files), `rows` (D-09), `changesets` (exactly D-37's), `records [--close]` (D-06, D-38, D-39, INV-QD-419
    byte-identical), `close`.
- **D-42: `95-earlier-checks.mjs`, Phase 94's design extended to Phase 94, with two rows this phase moves (measured).**
  - **What it runs:** every run `94-earlier-checks.mjs` ledgers for Phases 85-93; Phase 94's own `94-check.mjs` modes that
    read only the tree or Phase 94's own range (candidates to confirm on a clone: `foreign-held`, `shape`, `comments`,
    `stryker`, `records`); and `94-check.mjs --self-test`, `94-mutation.mjs --self-test` and `94-earlier-checks.mjs
    --self-test`. Phase 94's base is an ancestor of this branch, so its range-reading modes answer. Phase 94's standing
    rule `AUDIT_ROW_RECORD_BUDGET` lives in `scripts/check-house-style.mjs`, which `pnpm check:pr` runs, so the ledger
    does not repeat it.
  - **Dropped by name**, with Phase 94 D-06's reason (they would judge this phase's commits by Phase 94's rules):
    `94-check.mjs`'s `base`, `commit`, `unchanged`, `trailers`, `stray`, `scan-ids`, `scan-forbidden`, `changesets`,
    `rows`, `records --close`, `circular`, `fold`, `barrel`, `evidence` and `close`, plus every history, clone or `pnpm`
    mode `94-earlier-checks.mjs` already drops.
  - **This phase moves two rows. Measured on the scratch prototype against the base (D-10), 35 tree-reading runs of
    Phases 85-93 compared:**
    - `87-check.mjs prologue-shape` turns red at the prologue commit, with "makeConfigure never calls held(" and
      "makeConfigure never calls hold(" (its `PROLOGUE_ORDER` looks for `.held(` and `.hold(`);
    - `92-check.mjs gatesfeed-body-held` turns red at the prologue commit (the rule literal), and its reasons grow at the
      publish commit ("the import of ./ExternalStore.ts differs from the base's") and at the memo commit ("a new import of
      effect/Result").
    - Every other run reads the same on the prototype as on the base, `87-check.mjs feeds-supply-only-engine` and
      `87-check.mjs records` included.
  - Each moved row is a `computed` row keyed on the exact subject of the commit that moves it, copied byte for byte from
    the subject table of `95-01-PLAN.md`; reasons with a line number are normalised to `<n>`.
  - A rehearsal applies each code commit and the records commit to a clone and sees each computed row move as predicted,
    and sees `85-`, `87-` and `88-check.mjs records` (which read the BEH pinned-by lists of BEH-QD-636, 745 and 773) stay
    green after the records commit. A prediction that fails when its commit lands is corrected by a reviewed edit, never
    widened.
  - Keep the local `arch-wave-16` branch. The pinned rows read objects only it reaches.
- **D-43: `95-mutation.mjs`** per D-34 and D-35, copied from `94-mutation.mjs` with its `base`/`close`/`landed` modes,
  `CLOSE_CLEAN`, `EQUIVALENT`, `EXAMINED` and `STATIC_PROVEN`, an empty `RENAMED`, and its own `--self-test`.
- **D-44: Phase artefacts.** All live in the phase directory, none in `src`: `95-ROWS.md`, `95-RED-EVIDENCE.md`,
  `95-COMMITS.md`, `95-surface-base.json`, `95-mutation-base.json`, `95-mutation-close.json`, `95-coverage-base.json`,
  `95-coverage-close.json`.

### Claude's Discretion
- The plan count and wave split, within this order:
  1. Baselines: `phase_base`, mutation and coverage bases, the surface snapshot, the title inventory of the two edited test
     files, the madge verdict at 244, and D-24's measurement re-run.
  2. `95-check.mjs` with its self-test.
  3. `95-earlier-checks.mjs`, its ledger and the planted-clone rehearsal.
  4. The base pins (D-12, D-30), green, each seen failing (D-13, D-31).
  5. The pair writer (D-23 to D-26).
  6. The prologue move (D-15 to D-21), with the variants re-applied (D-13).
  7. The gates publish (D-25), then the gates memo (D-28, D-29), with D-31's second variant block.
  8. The changeset (D-37).
  9. Records (D-38, D-39).
  10. The close: the mutation close and the hand run (D-34, D-35), coverage, and `pnpm check:pr`.
- Exact test titles and row ids within D-04 and D-20 (CP ids kept; `CH`, `GF`, `PW` new series), and whether a table's
  rows loop over a literal list or are written out (a table is the test's own literal list, never the code's).
- Exact doc wording of the prologue header, the pair writer and the memo, within D-19 and D-07.
- The names `ConfigureOwner` and `Configured` may change if the planner finds a clearer pair, provided the shape of D-15
  stays and the type pins follow; `makePairWriter` and `makeFailureMemo` keep the house `make…` prefix.
- BEH and INV allocation within D-39.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope and requirements
- `.planning/ROADMAP.md`, "Phase 95": the goal, the five success criteria and the planning notes (constraints that are
  findings).
- `.planning/REQUIREMENTS.md`: CPRO-01..05 and WX-01..07.
- `.planning/phases/_WAVE17-CONTEXT.md`: D1-D6, the reserved numbering and the Phase 95 evidence (line numbers against
  `866622ef`; see Specific Ideas for the drift).
- `.planning/phases/_SHARED-CONTEXT.md`: house rules, verify-command hygiene and the XC-05 mutation procedure.
- `.planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-CONTEXT.md`, with its
  `94-check.mjs`, `94-earlier-checks.mjs`, `94-mutation.mjs`, `94-ROWS.md`, `94-RED-EVIDENCE.md` and
  `94-REVIEW-DISPOSITION.md` (WR-03 fence-aware evidence, WR-04 and IN-03 the stray rule and its cost): the pattern this
  phase copies (D-41 to D-43).
- `.planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-CONTEXT.md` and `92-check.mjs`
  (`gatesfeed-body-held`, which this phase moves), and INV-QD-430's phase-only enforcement (D-40).
- `.planning/milestones/v1.11-phases/QD-87-one-scoped-run-that-states-its-stop/87-check.mjs` (`prologue-shape`,
  `feeds-supply-only-engine`, `records` with `PINNED_KEPT`) and `87-mutation-close.json` (the base figures, D-34).

### Research
- `.planning/research/SUMMARY.md`: "Phase 95" (95-A, 95-B, 95-C and anti-features), the madge row for 95, disagreement 13
  (`sameFields` on a hot path), the Stryker row for `stryker.devtools.mjs`.
- `.planning/research/PITFALLS.md`: 95-A, 95-B, 95-C, X-1.2 (a seam test that only fails to compile is not RED), X-8.
- `.planning/research/ARCHITECTURE.md` and `FEATURES.md`: "Phase 95".

### Spec
- `spec/decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md` (decisions 2, 5, 7 and the
  2026-11-25 prologue amendment), `spec/decisions/200-one-scoped-run-that-states-its-stop.md` (decision 4 and "What
  enforces it"), `spec/decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md` (decision 3).
- `spec/decisions/191-a-timeline-store-owns-its-capacity.md` and `194-a-run-of-calls-applies-every-call-whatever-one-throws.md`
  (kept: the normaliser's refusal and `callAll`), `099-entry-points-are-a-closed-list.md` (kept).
- `spec/decisions/207-the-audit-files-that-dodge-a-cycle-fold-into-their-owners.md`: the format of a new ADR in this wave.
- `spec/invariants.md`: INV-QD-403, INV-QD-404, INV-QD-419, INV-QD-420, INV-QD-429 (no key on `Failed`), INV-QD-430
  (phase-only enforcement precedent).
- `spec/behaviors/28-devtools-screens.md`: BEH-QD-583, 616, 636, 733, 744, 745, 755 and 773.
- `AGENTS.md`: §3 (layers and mechanics beside their service), §5a (`Match`; no `switch` added), §6 (`MODULE_STATE_BUDGET`:
  a `let` inside a function is not counted; `NOT_CALLABLE_PIN_BUDGET`: `toBe` and `@ts-expect-error` are not callable
  pins), §8 (`make…`), §9 (two named barrels in `@qadi/devtools`, ADR-QD-099), §11-§12 (` ```ts ` is not compiled).

### Code
- `packages/devtools/src/model/ConfigurePrologue.ts`, `ExternalStore.ts`, `TimelineFeed.ts`, `DiagnosticsFeed.ts`,
  `GatesFeed.ts` (edited); `DockModel.ts`, `StatedRun.ts`, `SupersedingRun.ts`, `Gates.ts`, `src/index.ts`,
  `src/react/index.ts` (read only).
- `packages/devtools/test/model/ConfigurePrologue.test.ts` and `ExternalStore.tst.ts` (edited);
  `ConfigureRule.test.ts`, `ConfigureInputs.tst.ts`, each feed's tests, `StatedRun.characterisation.test.ts`,
  `ExternalStore.test.ts`, `ExternalStore.callAll.test.ts` and `test/helpers.ts` (`thrownBy`) (read only, the net).
- `stryker.devtools.mjs`, `scripts/surface-diff.mjs`, `scripts/check-api-surface.mjs`, `scripts/check-house-style.mjs`
  and `scripts/run-tstyche.mjs`.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `makeExternalStore`'s `set` (identity no-op) under the pair writer; `sameFields`/`sameFieldsOrAbsent` stay the inputs'
  sameness, passed as the rule's `same`.
- `effect/Result` (`succeed`, `fail`, `isSuccess`, `.success`, `.failure` in effect 4.1.2) for a read's outcome.
- `GatesFeed.ts`'s `stated`, `UNREADABLE_KEY`, `UNWATCHED`, `UNHANDED`, `snapshotOf` (the gates writer's `build`).
- `test/helpers.ts`'s `thrownBy`; `GatesFeed.test.ts`'s and `DiagnosticsFeed.test.ts`'s registry, thunk and collector
  fixtures (copied into the new files, since the net is not edited); `ConfigureRule.test.ts`'s "moved alone" table shape.
- `94-check.mjs`'s `circular --record --clone`, fence-aware `evidence`, `rows`, `records`, `seen-failing` and `variant`;
  `94-earlier-checks.mjs`'s ledger skeleton with `computed` rows; `94-mutation.mjs`'s `EXAMINED`/`STATIC_PROVEN`.

### Established Patterns
- Closure-local `let` cells behind readers (`makeExternalStore`, `makeDerivedStore`); module-scope `const` factories with a
  `make…` name; nothing module-scope is rebindable.
- Package-private mechanics exported from their module and never from a barrel ("as `sameFields` is").
- A feed's run is built before its prologue, and the gates feed registers its release finalizer before its run.
- Type pins as golden `toBe` plus `@ts-expect-error` negatives beside accepted twins (`ConfigureInputs.tst.ts`,
  `ExternalStore.tst.ts`), which no budget counts.
- Base characterisation in its own file, held byte-identical to the close by a phase mode (Phase 92's golden, Phase 94's
  `foreign-held`).

### Integration Points
- `ConfigurePrologue.ts`: the whole module.
- `ExternalStore.ts`: `makePairWriter` after `sameElements`, and the header's list of mechanics.
- `TimelineFeed.ts`: `let held` (170), `plan` (179), the rule literal and steps (190-204).
- `DiagnosticsFeed.ts`: `let held` (168), `show` (179-183), the rule literal (208-218), `restart` (228-230), the import line.
- `GatesFeed.ts`: imports (`effect/Result`, `makePairWriter`), state (125-131), the memo after `snapshotOf`, the two reads
  (148-189), `publish` (191-195), `cadence` (231-244), the rule literal and the returned `configure` (249-273).
- New tests: `ConfigureHeld.characterisation.test.ts`, `GatesFeed.failures.test.ts`, `ExternalStore.pairWriter.test.ts`,
  `ConfigurePrologue.tst.ts`; edited: `ConfigurePrologue.test.ts`, `ExternalStore.tst.ts`.
- `.changeset/`, and the `spec/` records of D-38 and D-39.

</code_context>

<specifics>
## Specific Ideas

- The owner's standing instruction is why:
  - D-15 moves the cell and the guard into the prologue rather than adding a helper beside the feeds' `let held`;
  - D-23 types the pair writer to exactly two keys, so a third snapshot field cannot go uncompared;
  - D-28 gives the memo its own key and one entry point instead of a pure helper beside two key variables;
  - D-34 and D-35 measure every touched file and hand-run the static mutants on added lines;
  - D-38 takes a new ADR over amendments only.
- **Facts measured for this context on a scratch clone of `52702b83` (2026-11-27)**, under
  `/private/tmp/claude-502/-Users-mohammadalmechkor-Projects-Perso-qadi/43cd82a0-8543-449b-b6d8-01de500ebaec/scratchpad/p95/`
  (session-scoped; the prototype's diff is `proto.diff` there). None was run on the tree.
  - **Base:** `pnpm circular` reads 244 files with no cycle; the devtools model tests read 1624/1624 in 66 files, and the
    devtools project 2092 tests.
  - **The write-after variant** turns 197 of 2092 devtools tests red (D-13 lists where), none in a diagnostics-feed model
    file.
  - **The prototype of D-15 to D-29** (prologue, pair writer, memo, all three feeds): devtools `tsc` exits 0; 2084 of
    2092 devtools tests pass, the 8 failures being CP1-CP8, whose recording rule no longer fits; house style reads 651 files
    clean; madge finds no cycle in 244 files.
  - **The pair writer's key typing:** a third field and a repeated key are each refused with TS2345; the two real call
    sites compile.
  - **`makeFailureMemo` needs its type argument:** without it `RegistryRead.$is("Failed")` makes `R` infer as `unknown`
    (TS2322 at both reads).
  - **Cost (D-24):** parts 2-5 ns/call, no allocation; `sameFields` over a built snapshot ≈180-190 ns/call.
  - **Earlier checks:** of 35 tree-reading runs of Phases 85-93, exactly two read differently on the prototype:
    `87-check.mjs prologue-shape` and `92-check.mjs gatesfeed-body-held`.
- **Facts that differ from the roadmap or research text** (the planner uses these):
  1. **`GatesFeed.ts` line numbers drifted.** Phase 92 moved the three unions out, so the roadmap's ≈281-291, ≈180-221 and
     ≈223-227 are now 249-259 (rule literal), 148-189 (the two reads) and 191-195 (`publish`). The timeline (190-199),
     diagnostics (208-218, `show` 179-183) and `sameFields` (153) numbers hold. Madge reads 244 files, not 246.
  2. **The two base pins the research asks for exist already** at the prologue level: CP1 (after close, reads and holds
     nothing) and CP5 (a nested configure reads the newer held value). What is missing is a feed-level pin that a nested
     diagnostics or gates configure leaves the feed holding the inner inputs; the write-after variant turns no
     diagnostics-feed model test red today (D-12 to D-14).
  3. **`ConfigureRule.test.ts` and `ConfigureInputs.tst.ts` do not import the prologue.** The research says they "follow"
     the rewrite; they need no edit and are held unedited as part of the net (D-11).
  4. **INV-QD-419 states nothing this phase changes.** The roadmap lists it among the restated invariants; it is the stated
     run's stop rule, and the stated run is untouched. It is re-read and left byte-identical, and CCR-QD-487 says so
     (D-39).
  5. **The roadmap names ADR-QD-192 D2 for the amendment**, which is the per-field inputs rule; the prologue itself is
     recorded in ADR-QD-192's 2026-11-25 amendment (of decisions 5 and 7). D-38 notes both places, and also ADR-QD-169
     decision 3 (the failure key), which the roadmap does not name.
  6. **Dropping the memo's per-read clear is not observable through the feed**: the snapshot's previous read is a `Read`
     after a success, so a new `Failed` is built either way. The "failure, then success, then the same failure" row guards a
     memo that remembers the last failure across reads (D-31).
  7. **Changeset:** WX-03's "none for package-private moves" conflicts with the roadmap's "expected a patch" and the 91-94
     precedent. D-37 takes the patch.
  8. **Two earlier-check rows move** (`87-check.mjs prologue-shape`, `92-check.mjs gatesfeed-body-held`); the roadmap does
     not mention them. D-42 ledgers both as `computed` rows.

</specifics>

<deferred>
## Deferred Ideas

- A standing house-style rule that the feeds hold no copy of their inputs and make no hand pair comparison
  (`[configure-held]`). D-40 keeps it a phase check, with the reason recorded in ADR-QD-208.
- `DockModel.configure`'s seven steps through the prologue. Out of scope by the roadmap (ADR-QD-191/194): the dock compares
  nothing itself and its steps are guarded by their targets.
- The pre-build placeholders (`idleDiagnostics`, `idleTimeline`, `idleTimelineStatus`) are Phase 99's (ARCH-146); this
  phase leaves them byte-identical in the files it edits.
- A generic n-part writer. Both snapshots have exactly two parts; a third part would be a design change to its snapshot,
  and the key typing makes it a compile error until someone decides it.

</deferred>
