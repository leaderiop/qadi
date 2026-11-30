# Phase 96: Gate-kind facts live beside `GateKind` - Context

**Gathered:** 2026-11-28 (smart discuss, autonomous mode. Every decision below was decided autonomously on 2026-11-28
under the owner's standing instruction of 2026-11-22: "do not ask me, you are in the autonomous mode. always pick the
most complete and clean solutions not the simplest. we don't care about the complexity. Qadi should be very clean", and
under the wave's D6 in `.planning/phases/_WAVE17-CONTEXT.md`. Nothing here is Breaking: `@qadi/react`'s barrel,
`GateKind`, `GateInstance`, `GateRegistry` and every public name, kind and signature stay as they are. Every name this
phase adds, retypes or deletes is package-private: `KIND_FACTS`, `KindFacts`, `GateIdentity` and `sameIdentity` are out of
the barrel and the `exports` map, ADR-QD-099.)
**Status:** Ready for planning

<domain>
## Phase Boundary

The per-kind gate facts, today a private table in the hooks module (`KIND_FACTS`, `useGate.ts`), become one closed record
keyed by `GateKind` in `GateWriter.ts`, the React-free write side, immediately after the type. `GateIdentity.wraps` and its
`sameIdentity` term are deleted, and `reconcile` reads the wrap fact from the kind, so a fact the kind decides cannot
disagree with the kind. The rule "only `Can` and `Cannot` wrap" is stated in one sentence, on the record's own field. The
phase also makes ADR-QD-140's "`GateWriter.ts` imports nothing from React" a standing rule, because the record's whole point
(GKIND-02: "in React-free code") rests on a claim that no script checks today. Behaviour does not change: `GateWriter.kinds.test.tsx`
and `GateRegistration.characterisation.test.tsx` stay green and unedited, and the public surface is identical.

Code read at HEAD `b328166b` (Phase 95 complete, on `arch-wave-17` off `main` at `866622ef`). The phase base is the parent of
the first Phase 96 commit. Line numbers below are at `b328166b`; the planner re-reads them at the phase base.

- **The type and the facts today.**
  - `packages/react/src/GateWriter.ts` (426 lines). `GateKind` is the eight-member string union at 32-40 (`Can`, `Cannot`,
    `useCan`, `useDecision`, `useDecisionSuspense`, `usePolicies`, `useProjected`, `useQuestions`), exported by the barrel
    as a type (`src/index.ts` 23-30 names `makeGateRegistry`, `GateInstance`, `GateKind`, `GateRegistry`,
    `GateRegistryOptions`, `GateRenderState` and nothing else from this module).
  - `GateInstance.element`'s doc (74-90) says "Present only for `Can` and `Cannot`, which have children to wrap" (line 77),
    the third statement of the rule.
  - `GateIdentity` (300-312): `kind`, `atom`, `wraps` (308), `policy`, `resource`, `marker`. `sameIdentity` (322-323) is
    `a.kind === b.kind && a.atom === b.atom && a.wraps === b.wraps && a.marker === b.marker`, with a doc that names the four
    fields (314-321). `reconcile` (363-393) reads `identity.wraps` at 388 to decide the registered `element`.
  - `GateWriter.ts` imports `@qadi/core` types and `./DeveloperSignals.ts` and nothing else. Nothing in it names React;
    `marker` is typed structurally as `{ readonly current: HTMLSpanElement | null }` so that no React type is needed.
  - `packages/react/src/useGate.ts` (279 lines). `KIND_FACTS` (51-62, doc 41-50) is a `Readonly<Record<GateKind, { wraps,
    grouped }>>` with eight rows; `useGates` reads `const { wraps, grouped } = KIND_FACTS[kind]` at 210, uses `grouped` for
    the id (238), `wraps` for the marker ref (245) and `wraps` again for the identity literal (251). The `useGates` doc says
    "the rule that only `Can` and `Cannot` wrap a marker" (195-196), the second statement. `useGate.ts` already imports
    `reconcile` and types from `GateWriter.ts` (35-36), so `useGate.ts -> GateWriter.ts` exists and the move adds no edge.
  - History: the table was in `GateWriter.ts` from ARCH-49 (ADR-QD-111 D-49-b) until ARCH-76 (ADR-QD-140 decision 3) moved
    it to `useGate.ts` with the hooks, when the only reader was `useGates`. The identity's `wraps` copy is why the registry
    side needed none of it. The phase moves it back down because there are now two readers, `reconcile` below and `useGates`
    above, and a fact two layers read lives in the lower one: `GateWriter.ts` cannot import `useGate.ts` (cycle).
- **Who reads the facts.** Exactly `useGate.ts` (`KIND_FACTS`) and `GateWriter.ts` (`wraps`, via the identity). No other
  file in `packages/*/src` names `KIND_FACTS`, `GateIdentity` or `sameIdentity`; `@qadi/devtools` reads `GateInstance.kind`
  and `.element` only and holds no copy of either fact (grep of `packages/devtools/src`, `testing`, `http`).
- **Tests.**
  - `GateWriter.kinds.test.tsx` (176 lines): one table of the eight kinds, each mounted through a real surface under
    `instrument`, asserting `instance.kind`, `instance.element !== undefined` and `id.includes("/")`; the last test pins
    BEH-QD-068's precision. It names no fact table and no `wraps`. `GateRegistration.characterisation.test.tsx` (620 lines)
    and `GateRegistry.test.tsx` name neither. **The net.**
  - `GateWriter.reconcile.test.ts` (379 lines, 4 describes, 17 `it`s; three `it(` titles start on the next line). Its
    default identity (52-59) is `{ kind: "useCan", atom: {}, wraps: false, ... }`; `:135` and `:142` override `wraps: true`
    on the `useCan` default and `:150` overrides `wraps: false`; the `changes` table (334-339) holds `["wraps", { wraps: true }]`
    at 337 and the title "re-registers when only atom, kind, wraps or marker changed, updating its sibling" at 343-344.
  - `GateWriter.reconcile.tst.ts` (91 lines, 5 `test`s): `wraps: true` in the two identity literals (63, 75), the `id`
    negative's `@ts-expect-error` at 79, and the `keyof GateIdentity` pin at 85-90.
  - `GateWriter.test.tsx` (158 lines, 1 describe, 9 `it`s): `identityFor`'s default carries `wraps: false` at 27.
- **Spec that states the rule or the table** (lines at `b328166b`):
  - `spec/decisions/186-gate-registration-is-one-keyed-reconcile.md` decision 2 ("the marker's element for a wrapping
    identity"), decision 3 ("`sameIdentity` compares exactly `kind`, `atom`, `wraps` and `marker`", 48-50) and "What enforces
    it"; `111-a-gate-writer-is-resolved-once-by-its-provider.md` (45, row D-49-b at 66, amendment bullet at 133);
    `140-a-gates-write-side-is-a-leaf-below-the-atom-set.md` decision 1 (65-68, `GateIdentity`, `sameIdentity`), decision 2
    (73-77, "a changed `atom`, `kind`, `wraps` or `marker` unregisters", "a wrapping identity registers its marker's
    element"), decision 3 (79-80, `KIND_FACTS` in `useGate.ts`) and the amendment's item 2 (159);
    `053-a-gate-can-be-found.md` (a decision, **not** a behaviour document: line 81 names `KIND_FACTS` beside `useGate.ts`).
  - `spec/behaviors/09-react.md`: BEH-QD-701 (pinned-by names "GateIdentity, GateWanted and Registered hold exactly their
    fields"), BEH-QD-702 (the requirement says "the same kind, atom, wraps and marker" and its pinned-by names the title
    "re-registers when only atom, kind, wraps or marker changed, updating its sibling").
  - `spec/invariants.md` INV-QD-391 (Source names `sameIdentity`; Enforcement lists the four `.tst.ts` titles). INV-QD-392 is
    about `useGateRegistrations`' ref and is untouched.
- **Stryker.** `stryker.react.mjs` mutates `DecisionOutcome.ts`, `QuestionBook.ts`, `HydrationEvent.ts`,
  `HydrationEngine.ts`, `SweepScheduler.ts`, `RegistryLease.ts` and `RegistryOwner.ts`. Neither `GateWriter.ts` nor
  `useGate.ts` is in it, so the roadmap's "Stryker does not measure these files" is true of the committed gate. A scratch
  config can still measure them (D-36), and the base figures are in Specific Ideas.
- **Madge.** `pnpm circular` at `b328166b`: **244 files, no cycle** (68 warnings), taken in the repository and in a scratch clone.
- **House style.** `node scripts/check-house-style.mjs` at `b328166b`: 655 files clean, 86 type-test files. `scripts/check-api-surface.mjs`: 943 exports.

</domain>

<decisions>
## Implementation Decisions

### Binding milestone decisions and run rules (carried from Waves 15-17 and Phases 92-95; not re-decided)
- **D-01: Branch, staging and hygiene.** Work only on `arch-wave-17`, on the main tree, one phase at a time.
  - No merge, push, tag, release, publish, `changeset version` or version-packages PR (WX-07).
  - Never run `git add -A` or `git add .`. Stage paths by name.
  - Never stage `.planning/config.json`, the root `README.md`, `.agents/`, `.codex/`, `.planning/state.json`, `assets/`, any
    `*.iter*.md`, or anything under `.planning/milestones/`.
  - Run every command from the repo root with `< /dev/null`. Run vitest from the root with `--project react`.
  - zsh's `grep` is aliased, so verify commands use `bash -c '...'` or `/usr/bin/grep`.
  - Variants and probes run only on scratch clones, never on the tree. Leave no scratch file in the repository.
- **D-02: Reserved records only (WX-02).** Use ARCH-143, ADR-QD-209, CCR-QD-488, BEH-QD-816..820 and INV-QD-437..438.
  - Never run `node scripts/next-id.mjs`.
  - Name every unused reservation in the CCR-QD-488 row ("Unused: ...").
  - Pass `--date <real edit date>` to `scripts/spec-revise.mjs`.
  - Make review-round spec fixes in place, within this phase's own unreleased revision, with no second bump.
- **D-03: Characterise first, see every check fail (WX-06).**
  - Every behaviour or type claim this phase relies on is pinned by a test written against the unchanged code: green there for
    preserved behaviour, red there for the one unit-level change (the wrap fact now comes from the kind, D-24).
  - A test of a new seam (the record, its golden, its type pins) that only fails to compile on the base is not RED evidence
    (PITFALLS X-1.2). Its evidence is a scratch variant that turns it red.
  - Every new test, pin, rule and phase-check mode is seen failing once. The variant and the failing text are recorded in
    `96-RED-EVIDENCE.md`.
  - No existing expectation is amended in the sense of the owner's RED-regression rule (no red expectation exists to change):
    the rows that change are green rows retargeted to a field that no longer exists, each with a fate in `96-ROWS.md` (D-25).
  - Every commit that touches `packages/` records its `pnpm circular` verdict, with its file count (D-34). `pnpm check:pr < /dev/null`
    is green at the phase end (WX-01).
- **D-04: Commits and ids (WX-07).**
  - Every commit ends with exactly one trailer line, the one the run's attribution states (Phase 95 used
    `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; the plan pins whichever line the orchestrator gives, once).
    `gsd-tools query commit` writes none, so amend, then read `%(trailers)`.
  - No D-number, plan-local id, requirement id (`GKIND-0\d`, `WX-0\d`), `96-\d{2}`, `QD-96` or "Phase 96" enters shipped
    source, a test title or a BDD scenario. A title names a property.
  - Existing row ids in titles stay as history. This phase's test files use titles without ids, as the files it edits do.
- **D-05: Requirement marks.** Executors never mark a requirement complete. Requirements close at verification.
  - `phase.complete` also ticks the cross-cutting WX-01..07, which span Phases 92-99. The orchestrator resets them to Pending by
    hand in the same transition, as Phases 92-95 needed.
  - Write requirement lines as explicit id lists, never ranges.
- **D-06: The record-note shapes.** Phases 92-95's two shapes, which `96-check.mjs records` accepts and nothing else; the date
  equals the `--date` given to `spec-revise`.
  - An ADR gets a dated note that opens exactly `> **Note (YYYY-MM-DD, ADR-QD-209, CCR-QD-488).**`.
  - An INV or BEH restated in place gets a blockquote that opens exactly `> **Amended in CCR-QD-488 (ARCH-143, YYYY-MM-DD).**`.
  - Change history (old amendments, README CCR rows, CHANGELOG entries) is never rewritten.
- **D-07: Records say where a rule is decided in the code (Phase 92 review WR-01).** Every Source, Enforcement or ADR sentence
  names the function or declaration that decides the property:
  - "a kind's wrap and grouped facts are stated once" is decided by `KIND_FACTS` in `GateWriter.ts`, a `Readonly<Record<GateKind, KindFacts>>`;
  - "an instance registers its marker's element exactly when its kind wraps" is decided by `reconcile`'s one read of
    `KIND_FACTS[identity.kind].wraps`;
  - "a changed kind re-registers" is decided by `sameIdentity`'s `a.kind === b.kind` term;
  - "the write side imports nothing from React" is decided by `[react-free-write-side]` in `scripts/check-house-style.mjs`.
- **D-08: Precise type claims (Phase 92 review WR-02).** Each claim states exactly what the type refuses: a record literal that
  omits a kind is refused (TS2741) and one that adds a key is refused as an excess property (TS2353) at the declaration; a
  `GateIdentity` literal that names `wraps` is refused as an excess property of a fresh literal, not of every value. Neither is
  a structural claim about a value built elsewhere.
- **D-09: Titles a later commit renames are tracked (Phase 92 review IN-01).** `96-ROWS.md` and `96-check.mjs rows` list every
  `describe`/`it`/`test` title at the phase base in every test file this phase edits: `GateWriter.reconcile.test.ts`,
  `GateWriter.reconcile.tst.ts` and `GateWriter.test.tsx`. Each title gets one fate: `kept`, `retargeted` (title identical,
  body changed), `renamed` (old title to new), `moved` (to `file :: title`) or `deleted` (with the reason and what holds the
  property now). The script fails on a base title with no fate. Three of the base titles start on the line after `it(`, so the
  title reader is cross-checked against vitest and tstyche as Phase 95's was.
- **D-10: Run every planning-time measurement on a scratch clone, and record it.** The facts in Specific Ideas were measured on
  a `git clone --shared` of `b328166b` (2026-11-28); the prototype's diff is the working tree of `p96/proto`. The planner re-runs
  the probes it depends on at the phase base and records them in `96-RED-EVIDENCE.md` or `96-ROWS.md`.

### Area 1: The record (GKIND-02)
- **D-11: One record holds both facts, `KIND_FACTS`, in `GateWriter.ts`, right after `GateKind` (GKIND-02).** Decided
  autonomously. `grouped` moves with `wraps`.
  ```ts
  export interface KindFacts {
    readonly wraps: boolean;
    readonly grouped: boolean;
  }
  export const KIND_FACTS: Readonly<Record<GateKind, KindFacts>> = { Can: { wraps: true, grouped: false }, ... };
  ```
  - **Why both.** The phase's own title is "the facts live beside the kind". Two tables keyed by one union are two ninth-kind errors,
    two places that decide one kind, and a record named "facts" that states half of them. `grouped` is a fact only the kind
    decides (the id shape, `useGates`' line 238), and ADR-QD-111 D-49-b already states "`KIND_FACTS` states wraps and grouped
    once per kind". `GateWriter.kinds.test.tsx` pins both facts in one table for the same reason.
  - **Why `GateWriter.ts`, not a new module.** `GateKind` is declared and exported there; `GateWriter.ts` is the React-free leaf
    below the atom set (ADR-QD-140) and is already below `useGate.ts`, so the move adds no edge (measured: madge 244, no cycle).
  - **Names.** `KIND_FACTS` keeps its name, so ADR-QD-111's and ADR-QD-053's citations of it stay true after their dated notes
    say where it lives. `KindFacts` is the row type. Both are exported from the module, never from the barrel (`src/index.ts` is
    byte-identical to the base).
  - **No identity-first alternative.** Keeping the facts on the identity (`GateIdentity.wraps`, today) is the defect.
  - Rejected: `wraps` beside the type and `grouped` left in `useGate.ts` (two tables, no gain: nothing in `GateWriter.ts` needs
    `grouped`, but nothing is harmed by it either, and the kind's id rule belongs with its other fact); a new module
    `GateKinds.ts` holding the union and the record (moving `GateKind` breaks the barrel line, ADR-QD-053/111/140's citations
    and 31 lines of imports for a file count of 245); a function `wrapsMarker(kind)` over a `Match` or an `||` of two literals
    (a closed `Match.exhaustive` is a second table beside `grouped`; an `orElse` or an `||` makes a ninth kind silently
    non-wrapping, the exact fail-open GKIND-02 forbids).
- **D-12: The record is closed by its annotation, with no `Partial`, no default row and no `satisfies` (GKIND-02).** Decided
  autonomously.
  - Measured on the prototype (D-10): a ninth `GateKind` member with no row is **TS2741** at the record's declaration ("Property
    'useNinth' is missing in type ... but required in type 'Readonly<Record<GateKind, KindFacts>>'"); a row for a kind that does
    not exist is **TS2353**; a `Partial<...>` annotation is refused at both readers (`reconcile` TS2532 "possibly undefined",
    `useGates` TS2339 twice); only the full annotation lets both readers compile.
  - A row is written out literally, `{ wraps: ..., grouped: ... }`, eight times. No helper builds rows, so no mutant of a helper
    exists and a reader sees the table. (Phase 95 lesson 4: prefer closed records over arithmetic where a mutant would be
    equivalent; the golden of D-28 kills the `{}` mutants that a boolean pair otherwise leaves equivalent.)
  - Per AGENTS.md section 5a's third dispatch form, a table indexed directly by a kind the code itself wrote needs no
    `Object.hasOwn` and no fail-closed row: `identity.kind` and `useGates`' `kind` are typed `GateKind` and come from literal
    call sites (`Can`, `Cannot` and the six hooks each name their kind), so the key cannot fall outside the union.
- **D-13: Both readers index the record directly; no accessor function (GKIND-03).** `reconcile` reads
  `KIND_FACTS[identity.kind].wraps`; `useGates` keeps `const { wraps, grouped } = KIND_FACTS[kind]`. Rejected: `wrapsMarker(kind)`
  or `isGrouped(kind)` accessors (a second name for one lookup, and each is a function a mutant can flip).
- **D-14: Installed `effect` was checked (owner preference); nothing fits better, and the reasons are recorded.** Checked in
  `effect@4.1.2`: `effect/Match` (`Match.type<GateKind>()` with `Match.whenOr` and `Match.exhaustive`): a function over the
  closed union, but a second construct beside `grouped`, and `Match.orElse` would be a default row; `effect/Record`
  (`Record.fromEntries` returns a widened `Record<string, ...>`, the shape the owner calls a hack; there is no `fromKeys` in
  4.1.2); `effect/Data.TaggedEnum` and `effect/Schema` literals (the union is a public string-literal type exported as
  `GateKind` and carried on `GateInstance.kind`; turning it into a tagged union would be a Breaking change for no fact the
  record does not already state). ADR-QD-209 states this.
- **D-15: The React-free claim becomes a standing house-style rule, `react-free-write-side` (GKIND-02).** Decided autonomously.
  ADR-QD-140 decision 1 says "`GateWriter.ts` imports nothing from React" and INV-QD-417 says the same of `RegistryOwner.ts`
  with "checked by no merge gate". GKIND-02 states "React-free code" as a success criterion and the phase moves a record into
  that file, so the claim is made true by a script.
  - **A `RULES` entry, not a budget and not a phase-only check.** The shape is `no-port-span-key-literals`'s: `files:
    ["packages/react/src/GateWriter.ts"]`, `raw: true`, zero allowed, `re` matching `from` or `import` of `react`,
    `react-dom` or `@effect/atom-react`, each with an optional subpath, in any quote form. Measured (D-10): the rule is clean on
    the prototype (656 files) and refuses all four planted forms, an `import type ... from "react"`, a multi-line `} from "react"`,
    a side-effect `import "react-dom/client"` and a dynamic `import("@effect/atom-react/Hooks")`, each on its own line.
  - **Why standing, against Phase 95's D-40.** That decision kept a phase-only check because a feed copying its input is a
    duplication that behaviour tests catch the moment it matters and that crosses no boundary. An import of React into the leaf
    is a layering break no behaviour test sees (the leaf still passes every test with `useRef` in it), it is one regex, and the
    mechanism (a `files` rule) exists. The cheaper the check, the less a recorded reason for skipping it is worth.
  - **One sentence in AGENTS.md section 13**, in the same commit as the rule (WX-04's spirit: a rule and its table move together;
    this is a plain rule, so there is no budget table): "`GateWriter.ts` is the React-free leaf below the atom set and imports nothing from `react`,
    `react-dom` or `@effect/atom-react` (`react-free-write-side`, ADR-QD-140)". `AGENTS.md` is otherwise byte-identical to the base.
  - **A listed file that goes missing must fail.** `files` rules skip silently when a listed file is absent, a weakness the
    existing rule shares; the commit adds a check that every `RULES[].files` entry exists (`[rule-file-missing]`), so a rename of
    `GateWriter.ts` cannot ungate the new name, and sees it fail on a scratch clone that renames the file.
  - Rejected: a phase-only `96-check.mjs` mode (it stops judging at the phase's close, and the claim is about every later
    change); adding `RegistryOwner.ts` to the same list now (it would restate INV-QD-417's "checked by no merge gate" and ADR-QD-199
    for a module this phase does not touch; it is one line when that phase comes, see Deferred).
- **D-16: The record's header and docs follow the doc-comment shape.** One-line summary first, the why after (AGENTS.md).
  `GateWriter.ts`'s module header names the facts and the rule beside the registry (it already says "React-free and below the
  atom set"); the `useGate.ts` header's "the marker rule" wording is re-pointed ("the kind's facts"). The one sentence of D-20
  lives on `KindFacts.wraps`.

### Area 2: `wraps` is derived, not stored (GKIND-03)
- **D-17: `GateIdentity` loses `wraps`, and `sameIdentity` compares `kind`, `atom` and `marker` (GKIND-03).** Decided autonomously.
  - `GateIdentity` is `kind`, `atom`, `policy`, `resource`, `marker`. `sameIdentity` is
    `a.kind === b.kind && a.atom === b.atom && a.marker === b.marker`, its doc names the three and says why the wrap fact needs
    no term: it is `KIND_FACTS[kind].wraps`, so it cannot differ while `kind` is equal.
  - Measured (D-10): with `GateIdentity.wraps` removed, `useGates`' identity literal loses one line and `tsc -b` on `src` is clean;
    madge reads 244 files, no cycle.
  - **The `kind` term must stay** (D-23): it is now the only term that makes a change of the wrap fact re-register.
- **D-18: `reconcile` reads the wrap fact from the kind in one place (GKIND-03).** `element:
  KIND_FACTS[identity.kind].wraps ? (identity.marker.current ?? undefined) : undefined`. The `?? undefined` comment stays.
  `useGates`' marker ref (`scope.writer !== undefined && wraps ? marker : undefined`) reads the same row: two readers of one
  record, no second statement.
- **D-19: Nothing observable changes.** The registered `element`, the ids, the notification counts and every render are
  unchanged for every production path, because `wraps` was always `KIND_FACTS[kind].wraps` there (`useGates` was the only
  builder of an identity). `GateInstance.element`'s public contract is unchanged.
- **D-20: "Only `Can` and `Cannot` wrap" is one sentence, on `KindFacts.wraps` (GKIND-03).** Decided autonomously.
  - **Where it is stated today (3):** `GateInstance.element`'s doc (`GateWriter.ts` 77), `KIND_FACTS`'s doc (`useGate.ts` 44-45) and
    `useGates`' doc (`useGate.ts` 195-196). After: `KindFacts.wraps` carries the sentence and the reason a hook is "enumerable and
    not locatable"; `GateInstance.element` keeps its consumer-facing consequence (a hook has no node of its own, so it is
    enumerable and not locatable) and points at `KindFacts.wraps` for which kinds, without naming them; `useGates`' doc says "the
    kind's facts". The eight rows are the data, not prose.
  - **Checked, not remembered.** `96-check.mjs shape` counts the lines of `GateWriter.ts` and `useGate.ts` whose prose names both
    `Can` and `Cannot` as the wrapping kinds (comments stripped of the rows) and requires exactly one. A phrase check is the
    cheapest honest one; the planner finalises the pattern on a scratch clone and records a variant that restores a second
    sentence (red).
  - Rejected: keeping the public doc's list of the two kinds (a consumer-facing sentence and a code-facing one are then two
    statements of one fact); a typed-doc technique (a tag that generates the docs) that the repository has no tooling for.

### Area 3: The tests (GKIND-01, GKIND-04)
- **D-21: The net is every react test but three, unedited from the phase base to the close (GKIND-01).** Decided autonomously.
  - The net is every file under `packages/react/test/` at the phase base except `GateWriter.reconcile.test.ts`,
    `GateWriter.reconcile.tst.ts` and `GateWriter.test.tsx` (the three the move must edit, D-25 and D-26), which includes
    `GateWriter.kinds.test.tsx` and `GateRegistration.characterisation.test.tsx` by name (GKIND-01) and `GateRegistry.test.tsx`,
    `hooks.rerender.test.tsx` and `support/trees.tsx`, which render gates.
  - `96-check.mjs net-held` asserts each net file byte-identical to the phase base at HEAD, and that none was deleted or renamed.
    New files are allowed beside them. Measured on the prototype: the whole react project passes (733 of 733) with the net untouched.
  - Two files of the net name `KIND_FACTS` never; `96-check.mjs literals` asserts that `GateWriter.reconcile.test.ts`,
    `GateWriter.test.tsx`, `GateWriter.kinds.test.tsx` and `GateRegistration.characterisation.test.tsx` do not name `KIND_FACTS`,
    and that `GateKindFacts.test.ts` names it once, as the subject of its golden (GKIND-04: "expected values are literals read from
    nothing the code under test computes").
- **D-22: Two kind-change rows land first, on the base, green (GKIND-01).** Decided autonomously. In
  `GateWriter.reconcile.test.ts`, as their own `it`s: "re-registers when the kind changes from useCan to Can, updating its
  sibling" and the reverse, "...from Can to useCan...". Each builds the first identity and the changed one with the file's
  `identity({...})` helper, changing `kind` alone (`{ kind: "Can" }`), reconciles a two-entry map, and asserts the literal log
  `["unregister","a"], ["update","b","Pending"], ["register","a","Pending",undefined]` (the marker is empty, so the element is
  `undefined` on both sides), and that the sibling's `Registered` is kept by reference.
  - **Green on the base through `kind` alone, and byte-identical after the move.** The row passes on the base because
    `sameIdentity` compares `kind`, whatever `wraps` says (the base's `{ kind: "Can", wraps: false }` pair cannot occur in
    production; it is the honest unit-level statement that the kind term alone carries the change). It is the same block of text
    after D-18, so `96-check.mjs base-pins-held` extracts each `it` block by title and requires it identical from its birth
    commit to the close.
  - **Both directions**, because the two kinds sit on either side of the wrap fact and a rewritten comparison that tests the
    wrap fact only (D-23, V2) is blind to exactly one of them on the base side.
  - Rejected: a third table entry in the existing `changes` loop (its title is renamed by D-25, so the base pin would not be
    byte-identical), and a new file with copied helpers (the file is edited anyway, so the helpers are in reach; Phase 95 needed a
    new file because its net was not to be edited).
- **D-23: Each base row is seen failing, and the variants are stated with what they leave green (GKIND-01, WX-06).**
  - **V1, drop the `kind` term** (`a.atom === b.atom && a.wraps === b.wraps && a.marker === b.marker` on the base): both new rows
    and the existing `kind` entry of the table turn red.
  - **V2, replace the `kind` term by the wrap fact** (`a.wraps === b.wraps` on the base; after the move
    `KIND_FACTS[a.kind].wraps === KIND_FACTS[b.kind].wraps`): on the base both new rows are red, because the default identity's
    `wraps` is `false` on both sides. **After the move V2 leaves the `useCan -> Can` rows green** (the facts differ) **and turns
    the existing `useCan -> useDecision` entry red**: the pair of rows, not either alone, bites it. The evidence file says so, so
    no row is credited with more than it pins.
  - Each is recorded on the base and again after the move, under the post-move spelling of the same variant.
- **D-24: The three element rows become `kind: "Can"` and `kind: "useCan"` rows, and one table of all eight kinds is added
  (GKIND-04).** Decided autonomously.
  - `:135` ("registers the marker's element for a wrapping identity that has one") becomes `identity({ kind: "Can", marker:
    markerOf(element) })`; `:142` (empty marker) `identity({ kind: "Can", marker: markerOf(null) })`; `:150` (the non-wrapping
    control) `identity({ kind: "useCan", marker: markerOf(element) })`. Titles say "wrapping kind" and "non-wrapping kind", a
    `renamed` fate each.
  - **Why the conversion is required.** Measured on the prototype with only the source moved and the tests untouched: `:135`
    fails (the `useCan` default no longer wraps) and, worse, **`:142` passes for the wrong reason** ("registers undefined for a
    wrapping identity whose marker is empty" is satisfied by a non-wrapping `useCan` with an empty marker), which is the roadmap's
    "passes for the wrong reason" made concrete. Only `kind: "Can"` makes `:142` test the empty-marker branch of a wrapping kind.
  - **The table.** A new `describe("reconcile: the element by kind")` with one `it`, "registers the marker's element for exactly
    the kinds that wrap", over the test's own literal list of the eight kinds with `true` for `Can` and `Cannot` and `false` for the
    other six, each with an `element` held by the marker. Expected values are literals; the list is the test's own, never the code's.
    On the base the `Can` and `Cannot` rows are **red** (the default identity's `wraps` is `false`), so it is the one RED row of the
    phase: recorded in `96-RED-EVIDENCE.md` by running the new `it` against the base source, before the move (the move commit
    carries it green; no red test is committed).
  - It also closes a hole the scratch Stryker run found at the base (Specific Ideas): `wraps: false -> true` on any of the six
    non-wrapping rows survives, because no unit row exercised a non-wrapping kind through the record.
- **D-25: One table entry is deleted, one title is renamed, and the ledger says why (GKIND-04).** Decided autonomously.
  - The `["wraps", { wraps: true }]` entry of `changes` is deleted: no path changes `wraps` without `kind` (it is `KIND_FACTS[kind].wraps`),
    and after D-17 the field does not exist. Its title, "re-registers when only atom, kind, wraps or marker changed, updating its
    sibling", is `renamed` to "re-registers when only atom, kind or marker changed, updating its sibling", and BEH-QD-702's pinned-by
    quotes the new title. The table's three remaining entries (`atom`, `kind`, `marker`) are unchanged.
  - `96-ROWS.md` records the old-title-to-new fate and the reason in one line: "the wrap fact is derived from the kind; the
    `useCan -> Can` rows (D-22) hold the property that a change of the fact re-registers."
  - **Fates at the base** (`96-ROWS.md` lists all 31 titles; every title not named here is `kept`):

    | File | Base title | Fate |
    | ---- | ---------- | ---- |
    | `GateWriter.reconcile.test.ts` | registers the marker's element for a wrapping identity that has one | renamed ("...for a wrapping kind that has one") |
    | `GateWriter.reconcile.test.ts` | registers undefined for a wrapping identity whose marker is empty | renamed ("...for a wrapping kind whose marker is empty") |
    | `GateWriter.reconcile.test.ts` | registers undefined for a non-wrapping identity even when its marker holds an element | renamed ("...for a non-wrapping kind even when...") |
    | `GateWriter.reconcile.test.ts` | re-registers when only atom, kind, wraps or marker changed, updating its sibling | renamed (D-25) |
    | `GateWriter.reconcile.tst.ts` | a GateIdentity literal without an id is accepted | retargeted (`wraps: true` out of the literal) |
    | `GateWriter.reconcile.tst.ts` | a GateIdentity literal with an id is refused | retargeted (same; D-26 on why this one is load-bearing) |
    | `GateWriter.reconcile.tst.ts` | GateIdentity, GateWanted and Registered hold exactly their fields | retargeted (the `keyof GateIdentity` pin, D-26) |
    | `GateWriter.test.tsx` | (all nine) | kept (the one-line `wraps: false` in `identityFor` is a helper edit) |

    Titles added by the phase are not base titles and take no fate; `96-check.mjs rows` lists them in a second table.
- **D-26: The `GateIdentity` pins are rewritten, and the `id` negative is shown to need its edit (GKIND-04).**
  - `keyof GateIdentity` becomes `"kind" | "atom" | "policy" | "resource" | "marker"`, in the same `test(...)` with the same title,
    so BEH-QD-701's and INV-QD-391's quotation of that title stays true. A `@ts-expect-error` negative, beside the existing accepted
    twin ("a GateIdentity literal without an id is accepted", which becomes the literal without `wraps`), refuses a literal that
    names `wraps`: "a GateIdentity literal with a wraps is refused".
  - **Measured (D-10): removing `wraps` from `GateIdentity` and leaving the two `.tst.ts` literals alone makes `tsc -p
    tsconfig.test.json` report TS2353 at both (63, 75) and an unused `@ts-expect-error` (TS2578) at 79.** The excess-property error
    moves to the first excess key, `wraps`, so the `id` negative stops refusing anything; once `wraps: true` is deleted from both
    literals it refuses `id` again. The edit is therefore not cosmetic, and the `id` negative's accepted twin must be the same
    literal minus `id`.
  - `GateWriter.test.tsx`'s `identityFor` loses `wraps: false` (27). Measured: the file's nine tests are unchanged and green.
  - These are `@ts-expect-error` and `toBe` pins, so `NOT_CALLABLE_PIN_BUDGET` and its AGENTS.md table are unchanged.
- **D-27: The record has its own type pins and its own golden, in two new files (GKIND-02, GKIND-04).** Decided autonomously.
  - `packages/react/test/GateKindFacts.tst.ts`: `keyof typeof KIND_FACTS` is `GateKind` (`toBe`, plus `toBeAssignableTo` each way
    so "both ways" is literal, not implied); `(typeof KIND_FACTS)[GateKind]` is `KindFacts` (no `undefined`, so no `Partial`);
    `typeof KIND_FACTS` is `Readonly<Record<GateKind, KindFacts>>`; `keyof KindFacts` is `"wraps" | "grouped"`; and a
    `@ts-expect-error` negative refuses a record missing a kind, beside an accepted twin.
  - **Measured: each pin bites** (D-10): an annotation `Record<string, KindFacts>` fails 3 of the 4 tests, `Partial<Record<...>>`
    2, a declaration with no annotation (`satisfies Partial`) that drops a row 3, and a `KindFacts` that gains a field 1.
    Both tstyche passes (rule off, rule on) pass on the prototype: 65 tests and 172 assertions across the 10 react type-test files.
  - `packages/react/test/GateKindFacts.test.ts`: one golden, `expect(KIND_FACTS).toStrictEqual({ ...eight literal rows })`.
    Measured on the base's table (D-36): the six `wraps: false -> true` mutants and the four `{}` mutants of the all-false rows
    survive a static-on Stryker run; the golden kills the `{}` ones (undefined is not `false` under `toStrictEqual`) and D-24's table
    kills the `wraps` ones.
  - Rejected: putting the pins in `GateWriter.reconcile.tst.ts` (that file pins the keyed reconcile; the record is its own subject,
    and the file's rewrite stays small); computing the golden from the code (it would be tautological, D-21).

### Area 4: Records (GKIND-05, WX-02)
- **D-28: ADR-QD-209 new, and four ADRs noted (GKIND-05).** Decided autonomously.
  - **ADR-QD-209, "The gate-kind facts live beside `GateKind`"**, Document ID 209, gate 10, an `index.yaml` row, Status "Accepted
    - amends ADR-QD-053, ADR-QD-111, ADR-QD-140 and ADR-QD-186; keeps ADR-QD-080 and ADR-QD-099" (the format of ADR-QD-208's
    status: **every decision that gets a dated note is named under "amends"**, Phase 95's lesson 2, so no later commit adds a
    name to a pinned line). It records: the record's type and home (D-11, D-12) and why `grouped` moves; the two readers and why
    a fact two layers read lives in the lower one; `wraps` derived (D-17, D-18) and why `sameIdentity` needs no wrap term, with
    the one behaviour-free caveat that the identity can no longer express a pair the kind forbids; the one sentence (D-20); the
    React-free rule and why it is standing against Phase 95's D-40 (D-15); the `effect` checks (D-14); the net, the base rows and
    each variant's reach (D-21 to D-24, including that V2 is blind to the `useCan -> Can` rows after the move); the row fates
    (D-25); the unmeasured files and the scratch measurement (D-36); and the earlier checks this phase moves (D-41).
  - **The notes,** each in D-06's shape with its `index.yaml` status line appended:
    - **ADR-QD-186**: decision 2 ("the marker's element for a wrapping identity" reads "for a wrapping kind") and decision 3
      (`sameIdentity` compares exactly `kind`, `atom` and `marker`); "What enforces it" gains `GateKindFacts.tst.ts` and the
      `useCan -> Can` rows.
    - **ADR-QD-140**: decision 1 (`GateIdentity` has no `wraps`; the module holds `KIND_FACTS`), decision 2 (a changed `atom`,
      `kind` or `marker` unregisters then re-registers; a wrapping kind registers its marker's element), decision 3 (`KIND_FACTS` is in
      `GateWriter.ts` again, read by `reconcile` and `useGates`), the amendment's item 2 (same wording as decision 2) and "`GateWriter.ts`
      imports nothing from React" gains its enforcement.
    - **ADR-QD-111**: the D-49-b row and the 2026-11-11 amendment's `useGates` bullet (the table lives in `GateWriter.ts`).
    - **ADR-QD-053**: the 2026-11-12 amendment's `KIND_FACTS` mention (line 81).
  - The planner greps `spec/decisions/`, `spec/behaviors/` and `spec/invariants.md` for any other record naming `KIND_FACTS`,
    `GateIdentity.wraps`, "wrapping identity" or "kind, atom, wraps and marker", and notes it. Measured at the base: only the four
    ADRs above, BEH-QD-702, BEH-QD-701 (title citation), INV-QD-391, and the README CCR rows that are history.
  - Rejected: ADR-QD-186 amended with 209 named unused (four decisions change, and a reader of ADR-QD-209 finds one record that
    says where the facts are and why; the owner's Phase 95 D-38 took the same path).
- **D-29: BEH and INV moves (GKIND-05, WX-02).**
  - **Restated in place (D-06 shape):**
    - BEH-QD-702: "the same kind, atom, wraps and marker" becomes "the same kind, atom and marker"; its pinned-by title becomes
      "re-registers when only atom, kind or marker changed, updating its sibling" and adds the two `useCan`/`Can` rows.
    - BEH-QD-701: its pinned-by lists the three `.tst.ts` titles unchanged (they are retargeted, not renamed); the requirement
      text needs no change. Re-read; a blockquote only if a sentence moved.
    - INV-QD-391: Source names `sameIdentity` as comparing `kind`, `atom` and `marker`, and `KIND_FACTS` as the home of the wrap
      fact; Enforcement adds the rewritten `keyof GateIdentity` pin and the `wraps` refusal.
  - **Reserved ids, for new statements only.** The allocation; the planner may merge, and every unused id is named in CCR-QD-488:
    - BEH-QD-816: an instance registers its marker's element exactly when its kind is `Can` or `Cannot`, whatever else its identity
      holds; the identity carries no wrap field (D-18, D-24);
    - BEH-QD-817: the per-kind facts are one closed record keyed by `GateKind` in React-free code; a ninth kind does not compile
      until it states both facts, and no `Partial` or default row is possible (D-11, D-12, D-27);
    - BEH-QD-818: a change of kind re-registers the instance, including across the wrap fact (`useCan -> Can` and back), so the
      element is read for the new kind (D-17, D-22);
    - BEH-QD-819 and BEH-QD-820: unused unless a statement above splits (the grouped id rule is already BEH-QD-068 and BEH-QD-705);
    - INV-QD-437: a kind's facts have one home and the identity carries none of them: no field of `GateIdentity` is a function of
      `kind`, and `KIND_FACTS` is a `Readonly<Record<GateKind, KindFacts>>`;
    - INV-QD-438: the gate write side imports nothing from React, and a script enforces it (`react-free-write-side`).
  - **Enforcement of INV-QD-437** is the compiler (the record's annotation and the identity's field pin), `GateKindFacts.tst.ts`,
    `GateKindFacts.test.ts`, D-24's table and `96-check.mjs shape`, stated as such; **INV-QD-438's** is the standing rule, a gate.
    The new BEHs live in `spec/behaviors/09-react.md` (BEH-QD-701 to 705 and 793 to 795 are there).
  - **Traceability.** `spec/traceability.md` rows for BEH-QD-816 to 818 and INV-QD-437 to 438 naming the test files, the rule and the
    phase check; the INV-QD-391 row re-read and re-pointed.
  - **README.** The CCR-QD-488 row says "changeset: patch, No export changes", names the unused reservations (BEH-QD-819, BEH-QD-820)
    and every document touched. **Fences.** Every changed BEH listing is a requirement block or a ` ```ts ` fence (the module is
    package-private; a ` ```typescript ` fence cannot import it); `check-doc-examples.mjs` stays green. One `spec-revise` pass per
    document.
- **D-30: The status line is pinned from the first commit (Phase 95 lesson 2).** `96-check.mjs records` pins ADR-QD-209's Status
  line verbatim (`ADR209_STATUS`), and asserts two ways that the decisions carrying a dated `ADR-QD-209` note are exactly those
  named under "amends". The judge and the earlier-checks row count move only with the table's own first records commit, never
  in a later "name every decision" commit.

### Area 5: Commit order and the per-commit proof
- **D-31: Commits, in this order, each complete (GKIND-01 to GKIND-05).** Decided autonomously.
  1. **Base rows** (D-22): the two `useCan`/`Can` `it`s in `GateWriter.reconcile.test.ts`; no `src` edit. Green on the base, each seen
     failing under D-23's variants.
  2. **The standing rule** (D-15): `scripts/check-house-style.mjs` (the `react-free-write-side` entry and `[rule-file-missing]`)
     and the one AGENTS.md sentence. Green on the base (the leaf already imports no React); seen failing on a clone that plants an
     import, and on a clone that renames `GateWriter.ts`. It lands before the move so the move happens under the rule.
  3. **The facts beside the kind** (D-11 to D-13, D-16, D-27): `KindFacts` and `KIND_FACTS` move to `GateWriter.ts`, `useGate.ts`
     imports them, `GateKindFacts.test.ts` and `GateKindFacts.tst.ts` are added. No `GateIdentity` change: behaviour and every
     existing test unchanged (green, unedited).
  4. **`wraps` derived from the kind** (D-17 to D-20, D-24 to D-26): `GateIdentity`, `sameIdentity`, `reconcile`, `useGates`'
     identity literal, the three edited test files, the element table, `96-ROWS.md`. One commit because the identity's type changes
     for the writer, the hook and three test files at once; a transitional second field would be a second place for the fact. The
     doc-sentence consolidation (D-20) rides here.
  5. **The changeset** (D-39).
  6. **Records** (D-28 to D-30): ADR-QD-209 and its notes, the BEH and INV moves, README and traceability.
  7. **Close:** the mutation and coverage records (D-36 to D-38) and `pnpm check:pr`.
  - Rejected: one commit for commits 3 and 4 (the pure move of a record is a reviewable diff on its own and a revert point; the
    derivation then touches a type); the rule after the move (the move would land with the claim unchecked); a base-rows commit
    merged into the move (the base rows would then never be seen green on the base).
- **D-32: The per-commit proof, recorded per commit (WX-01, WX-06).** After each code commit (the table's `code` rows), recorded in
  `96-COMMITS.md` against that commit's SHA: `pnpm circular` (no cycle, **244** files at every commit: no file is created or deleted
  in `packages/*/src`), `pnpm typecheck`, `pnpm build`, `node scripts/check-house-style.mjs`, `pnpm exec vitest run --project
  react`, `pnpm test:tstyche packages/react`, `node scripts/check-api-surface.mjs` (943) and `node scripts/surface-diff.mjs
  compare <96-surface-base.json> <snapshot>` (equal).
- **D-33: Review-fix commits are handled in the table from the first plan (Phase 95 lesson 1).**
  - `96-check.mjs proof` reads **only the table's code commits**; a commit outside the table that touches `packages/` is a review
    fix, named in `96-REVIEW-DISPOSITION.md` and judged by `stray`.
  - The **madge line is required for every commit that touches `packages/`**, table or review fix, each read by `circular --record
    "<subject>" --clone` from a clone of its own sha (Phase 94 review WR-04). The table already holds the row that records them,
    `docs(96-NN): record the review fixes' madge verdicts` (`96-01-PLAN.md`, `96-RED-EVIDENCE.md`, `96-earlier-checks.mjs`; optional path:
    only when a fix touches `packages/`), so recording a verdict needs no new table row and no judge edit after the loop.
  - The base-rows commit and the facts-beside-the-kind commit touch `packages/react/test` and `packages/react/src`; both are code
    commits with the full proof. The rule commit touches `scripts/` and `AGENTS.md` only and takes the same proof set but for the
    `circular` figure (unchanged by construction; the line is still recorded).
- **D-34: Test-only and measure-only records the review can make stale have a planned re-take row (Phase 95 lesson 3).** The table
  holds from the first plan `docs(96-NN): re-take the measures after the review` (optional path: only when a review fix changes
  `GateWriter.ts`, `useGate.ts` or a test of this phase; it holds `96-mutation-close.json`, `96-coverage-close.json` and
  `96-REVIEW-MEASURES.md`), so a post-review re-measure needs no judge edit. The close records (D-36, D-38) are the first take;
  this row is the second. A `test(96-NN): kill the open mutants of the gate files` row (optional) carries any test the close adds.
- **D-35: Evidence modes are fence-aware and the stray rule is Phase 95's (carried).** `evidence` reads a passing run only from a
  real `- result:` line outside a code fence and below the first `## Plan` heading; a measurement block satisfies no seen-failing
  token. `stray`: every commit since the phase base is a table commit, a metadata commit touching only `.planning/` documents that
  are not this phase's judges or ledgers, or a review-fix commit named in the disposition table; a commit touching a judge or ledger
  must be a table commit or a `STRAY_EXPLAINED` entry with exactly its paths.

### Area 6: Measures, surface and changeset (WX-03, WX-05)
- **D-36: Mutation is measured on a scratch config, never committed, and the committed config is not changed (WX-05).** Decided
  autonomously.
  - `stryker.react.mjs` is untouched and its `mutate` list does not hold `GateWriter.ts` or `useGate.ts`; both are listed as
    **unmeasured by the gate**, and the evidence is a scratch config spreading `stryker.react.mjs` with `mutate: [GateWriter.ts,
    useGate.ts]` and its own `jsonReporter` path, in a clone that holds real (copied, not symlinked) per-package `node_modules`
    (a symlinked `packages/react/node_modules` makes the sandbox fail to resolve `@testing-library/react`; measured).
  - `96-mutation.mjs` (copied from `95-mutation.mjs`, trimmed) records `base` at the phase base and `close` with the same
    invocation, plus a static-on pass (`ignoreStatic: false`) over both files, because `KIND_FACTS` is a module-scope literal and
    `ignoreStatic` hides it. Base figures (D-10) are in Specific Ideas.
  - `CLOSE_CLEAN`: no open mutant on a line the phase added or changed. `EQUIVALENT` holds one reasoned entry carried from the base:
    `useGate.ts:98` `if (writer === undefined) return;` to `if (false) return;`, which survives because with no writer `registered.current` is
    empty and the cleanup it would register unregisters nothing. The 10 `KIND_FACTS` survivors at the base (six `wraps` booleans, four
    `{}` rows) must be Killed at the close, by D-24's table and D-27's golden; if one is not, it is closed with a test, never
    re-baselined.
  - Rejected: joining `GateWriter.ts` to `stryker.react.mjs` in this phase. The base score is 88 of 88 killed (static-on), a good case
    for it, but it changes a release-gate config, `spec/process/definitions-of-done.md` row 22's wording and ADR-QD-025's list (Phase
    93's plan 13 did exactly that), which is a decision about the gate, not about the facts. Recorded in Deferred.
- **D-37: Coverage (WX-05).** `96-coverage-base.json` and `96-coverage-close.json` hold the react totals and the per-file figures of
  `GateWriter.ts` and `useGate.ts`, taken by the invocation Phase 95 used with `packages/react` swapped in
  (`pnpm exec vitest run packages/react/test --coverage.enabled --coverage.include='packages/react/src/**' --coverage.exclude=
  packages/react/src/index.ts --coverage.reporter=json-summary --coverage.reportsDirectory=<scratch>`). Base (measured): react
  lines 99.5, functions 98.68, branches 99.04, statements 99.54; `GateWriter.ts` 100 on all four; `useGate.ts` 100/100/92.85/100
  (its pre-existing branch gap is not this phase's). Nothing falls. Unmeasured with the reason: none of the touched `src` files;
  `scripts/check-house-style.mjs` is outside coverage, and its evidence is the planted variants (D-15).
- **D-38: Surface and changeset (WX-03).** No public name is added, removed or retyped.
  - `packages/react/src/index.ts` is byte-identical to the base; `spec/overview.md` is unchanged; `surface.test.ts` and `surface.tst.ts`
    are net files (D-21). api-surface stays 943, and `surface-diff` compare is equal after each code commit and at the close.
  - `KIND_FACTS` and `KindFacts` are exported from `GateWriter.ts` only. `named-barrel` refuses an index that names a module group
    outside the list, so the names cannot reach the barrel by accident; gate 14 is unchanged.
  - **One changeset,** `.changeset/react-gate-kind-facts-beside-gate-kind.md`: `"@qadi/react": patch`, reading "No export changes."
    followed by one sentence (the per-kind gate facts are stated once beside `GateKind`, and a gate's wrap fact is read from its kind
    instead of stored on its identity). Decided autonomously over WX-03's "none for package-private moves", for the reason Phases 93
    to 95 gave (the packed `lib/GateWriter.d.ts` changes, and each shipped a patch reading "No export changes"); the roadmap
    expects the patch. `96-check.mjs changesets` asserts exactly this one new changeset and no other.

### Area 7: The phase tooling
- **D-39: `96-check.mjs`, Phase 95's pattern with its review lessons built in, a `--self-test`, every kept mode seen failing once
  (WX-01, WX-06, WX-07).** Line ranges are always taken from `git diff <phase_base>`, never absolute numbers.
  - **Commit and hygiene:** `base`, `commit` (the table's rows, exact paths), `unchanged`, `trailers`, `stray` (D-35), `scratch`,
    `scratch-clean`, `variant`, `seen-failing` (vitest `--project react`; `.tst.ts` titles parsed), `evidence` (D-35), `scan-ids`
    (D-04), `scan-forbidden` (WX-04's list on added lines: `as`, `!`, `any`, `switch`, `Effect.fnUntraced`, `async`/`await`, ambient
    `console`/`process.env`/clock, `Record<string, unknown>`, `// Stryker disable`, a module-scope `let`).
  - **`unchanged`** asserts byte-identical to the base: `src/index.ts`, `spec/overview.md`, `stryker.react.mjs`, every other file of
    `packages/react/src` but `GateWriter.ts` and `useGate.ts`, `AGENTS.md` but its one added sentence (D-15), and the net (D-21).
  - **Phase modes:** `net-held` (D-21), `base-pins-held` (D-22, block text by title), `literals` (D-21), `shape` (D-11 to D-13, D-17,
    D-18, D-20: `KIND_FACTS` declared once with the exact annotation and eight literal rows; read in exactly `reconcile` and `useGates`;
    `GateIdentity`'s keys exactly the five; `sameIdentity` has exactly three terms; no `wraps` property survives on an identity; one
    prose sentence naming both wrapping kinds), `comments` (no line in `packages/react/src` or `test` names a removed symbol or says
    "wrapping identity"), `proof` (D-32), `circular` (`--record ... --clone`), `barrel` (D-38), `stryker` (`stryker.react.mjs`
    unchanged), `rows` (D-09), `changesets` (D-38), `rule` (D-15: the rule's entry, `[rule-file-missing]`, the AGENTS.md sentence),
    `records [--close]` (D-06, D-28 to D-30), `close`.
- **D-40: Pins and evidence for the rule.** `96-check.mjs rule` and `96-RED-EVIDENCE.md` hold: the planted `import type ... from
  "react"`, the multi-line, side-effect and dynamic forms (each red, text recorded) and the renamed-file clone (red through
  `[rule-file-missing]`).
- **D-41: `96-earlier-checks.mjs`, Phase 95's design extended to Phase 95, with three rows this phase moves (measured).**
  - **What it runs:** every run `95-earlier-checks.mjs` ledgers for Phases 85-94; Phase 95's own `95-check.mjs` modes that read only
    the tree or Phase 95's own range (candidates to confirm on a clone: `shape`, `comments`, `stryker`, `records` plain, `unchanged`
    where it reads only tree text); and the three `--self-test`s. Phase 95's base is an ancestor of this branch. Dropped by name, as
    Phase 95 D-42 dropped Phase 94's: `base`, `commit`, `trailers`, `stray`, `scan-ids`, `scan-forbidden`, `changesets`, `rows`,
    `records --close`, `circular`, `barrel`, `evidence`, `close` and every history, clone or `pnpm` mode.
  - **This phase moves three rows. Measured (D-10): `95-earlier-checks.mjs --measure` on a clone of the base and on the prototype
    (src move, three edited test files, two new, the rule), 90 rows each, differ in exactly three:** `86-pinned-check.mjs` gains
    "`packages/react/test/GateWriter.reconcile.tst.ts` is reported as M against its base, not unchanged", and `91-pinned-check.mjs` and
    `91-pinned-check.mjs --all-applied` each gain "`packages/react/test/GateWriter.reconcile.tst.ts`: differs from its base text at
    line 63". The two other edited test files are already `M` in those rows at the base and add no line; the new files are held by
    no earlier check. Every other row reads the same on the prototype as on the base.
  - Each moved row is a `computed` row keyed on the exact subject of the commit that moves it (the "`wraps` derived from the kind"
    code commit), copied byte for byte from the table; reasons with a line number are normalised to `<n>`. A rehearsal applies each
    code commit and the records commit to a clone and sees each computed row move as predicted, and sees the earlier `records` modes
    that read BEH or INV pinned-by lists stay green after the records commit; a prediction that fails when its commit lands is
    corrected by a reviewed edit, never widened.
  - **A clone has no local `arch-wave-16` branch** (only `origin/arch-wave-16`), so rows that need its objects print "the local
    arch-wave-16 branch is gone" on both sides of any clone comparison. Keep the local branch; run the real ledger from the main tree.
- **D-42: Phase artefacts.** All live in the phase directory, none in `src`: `96-check.mjs`, `96-earlier-checks.mjs`,
  `96-mutation.mjs`, `96-ROWS.md`, `96-RED-EVIDENCE.md`, `96-COMMITS.md`, `96-surface-base.json`, `96-mutation-base.json`,
  `96-mutation-close.json`, `96-coverage-base.json`, `96-coverage-close.json`, and (after the review) `96-REVIEW-DISPOSITION.md` and
  `96-REVIEW-MEASURES.md`.

### Claude's Discretion
- The plan count and wave split, within this order:
  1. Baselines: `phase_base`, the scratch mutation and coverage bases, the surface snapshot, the title inventory of the three
     edited test files, the madge verdict at 244.
  2. `96-check.mjs` with its self-test.
  3. `96-earlier-checks.mjs`, its ledger and the planted-clone rehearsal.
  4. The base rows (D-22), each seen failing (D-23).
  5. The standing rule (D-15), each variant seen failing (D-40).
  6. The facts beside the kind (D-11 to D-13, D-27), then `wraps` derived (D-17 to D-26), with D-23's variants re-applied and D-24's
     table seen red on the base.
  7. The changeset (D-38).
  8. Records (D-28 to D-30).
  9. The close: the scratch mutation close and the static-on pass (D-36), coverage (D-37), and `pnpm check:pr`.
- Exact test titles of the added rows, within D-04 (no ids); the exact wording of the one sentence of D-20 and the docs of D-16;
  the exact regex of `react-free-write-side` within D-15's measured forms; whether the element table loops over a literal list or is
  written out (the list is the test's own).
- The names `KindFacts` and `KIND_FACTS` may change if the planner finds a clearer pair, provided the shape of D-11 stays and the
  type pins follow.
- BEH and INV allocation within D-29.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope and requirements
- `.planning/ROADMAP.md`, "Phase 96": the goal, the five success criteria and the planning notes (constraints that are findings).
- `.planning/REQUIREMENTS.md`: GKIND-01..05 and WX-01..07.
- `.planning/phases/_WAVE17-CONTEXT.md`: D1-D6, the reserved numbering and the Phase 96 evidence (line numbers against `866622ef`; see
  Specific Ideas for the drift).
- `.planning/phases/_SHARED-CONTEXT.md`: house rules, verify-command hygiene and the XC-05 mutation procedure.
- `.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-CONTEXT.md`, with `95-check.mjs`, `95-earlier-checks.mjs`,
  `95-mutation.mjs`, `95-ROWS.md`, `95-RED-EVIDENCE.md`, `95-REVIEW-DISPOSITION.md` and the "after the code review" notes of
  `95-01-PLAN.md`'s commit table (the four lessons carried into D-30, D-33 and D-34): the pattern this phase copies (D-39 to D-42).
- `.planning/phases/QD-93-hydration-is-tested-through-its-plan/` (`93-check.mjs`, `93-mutation.mjs`): the react-package version of
  the same tooling (`stryker.react.mjs`, the react project, `check-api-surface`).

### Spec
- `spec/decisions/186-gate-registration-is-one-keyed-reconcile.md` (decisions 2, 3, "What enforces it"),
  `spec/decisions/140-a-gates-write-side-is-a-leaf-below-the-atom-set.md` (decisions 1 to 3, amendment item 2),
  `spec/decisions/111-a-gate-writer-is-resolved-once-by-its-provider.md` (D-49-b, the 2026-11-11 amendment),
  `spec/decisions/053-a-gate-can-be-found.md` (line 81, the 2026-11-12 amendment): the four decisions noted.
- `spec/decisions/080-a-gate-registry-belongs-to-its-atom-set.md` and `099-entry-points-are-a-closed-list.md` (kept),
  `199-a-providers-registry-lifetime-has-a-react-free-owner.md` and INV-QD-417 (the sibling React-free claim, Deferred),
  `208-the-configure-prologue-owns-the-held-input.md` (the format and status line of a new ADR in this wave), `203-the-remaining-per-port-facts-live-on-the-port-description.md`
  (a "facts live on the description" precedent; it states `no-port-span-key-literals`).
- `spec/behaviors/09-react.md`: BEH-QD-068 (via the kinds test), BEH-QD-701, 702, 705, 793 to 795. `spec/invariants.md`:
  INV-QD-391, INV-QD-392 (untouched), INV-QD-417. `spec/process/definitions-of-done.md` row 22 (the react mutation row; unchanged).
- `AGENTS.md`: section 1 (imports), section 5a (a table indexed by a tag the code wrote needs no `Object.hasOwn`), section 6 (forbidden
  list; `NOT_CALLABLE_PIN_BUDGET` is untouched), section 8 (naming), section 9 (barrels; ADR-QD-099), section 10 (tests; react at 90%),
  section 13 (React; the sentence of D-15 lands here), sections 11-12 (` ```ts ` is not compiled).

### Code
- `packages/react/src/GateWriter.ts` and `useGate.ts` (edited); `src/index.ts`, `DeveloperSignals.ts`, `hooks.ts`, `components.tsx`,
  `QadiAtoms.ts` (read only; `components.tsx` and `hooks.ts` name the six kinds by literal).
- `packages/react/test/GateWriter.reconcile.test.ts`, `GateWriter.reconcile.tst.ts`, `GateWriter.test.tsx` (edited);
  `GateKindFacts.test.ts` and `GateKindFacts.tst.ts` (new); `GateWriter.kinds.test.tsx`, `GateRegistration.characterisation.test.tsx`,
  `GateRegistry.test.tsx`, `GateRegistry.store.test.ts`, `hooks.rerender.test.tsx`, `support/gates.ts`, `support/trees.tsx` (the net).
- `scripts/check-house-style.mjs` (the `RULES` array, the `files`/`raw` shape of `no-port-span-key-literals` at 333, the rule loop at
  1500-1520), `stryker.react.mjs`, `scripts/surface-diff.mjs`, `scripts/check-api-surface.mjs`, `scripts/run-tstyche.mjs`.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `useGate.ts`'s `KIND_FACTS` rows, moved as written; the `Record.map` pass in `useGates` is unchanged.
- `GateWriter.reconcile.test.ts`'s `fakeWriter`, `identity`, `want`, `markerOf` and `nothing` helpers for the base rows and the
  element table; `GateWriter.kinds.test.tsx`'s per-kind table as the independent end-to-end net (element and id, all eight kinds).
- `no-port-span-key-literals` (`files`, `raw`, `skipLineComments`) as the shape of the new rule; `[stale-exemption]` as the shape of
  `[rule-file-missing]`.
- `95-check.mjs`'s `circular --record --clone`, fence-aware `evidence`, `rows`, `records`, `seen-failing`, `variant`, `stray`;
  `95-earlier-checks.mjs`'s ledger skeleton with `computed` rows; `95-mutation.mjs`'s `EXAMINED`/`STATIC_PROVEN`.

### Established Patterns
- A fact two layers read lives in the lower layer; `GateWriter.ts` is below `useGate.ts` and below the atom set.
- Closed records keyed by a literal union, annotated `Readonly<Record<Union, Row>>`, rows written out; no `Partial`, no default row.
- Type pins as golden `toBe` plus `@ts-expect-error` negatives beside accepted twins, which no budget counts.
- Base characterisation held byte-identical to the close by a phase mode; here by block text, because the rows share a file that
  the move edits.
- Package-private names exported from their module and never from a named barrel.

### Integration Points
- `GateWriter.ts`: `KindFacts` and `KIND_FACTS` after `GateKind` (32-40); `GateInstance.element`'s doc (74-90); `GateIdentity` and
  `sameIdentity` (300-323); `reconcile` (363-393).
- `useGate.ts`: the import line (35-36), the removed block (41-62), the header (1-25) and `useGates` doc (190-204), 210, 245, 251.
- `scripts/check-house-style.mjs`: the `RULES` array (before `no-effect-either`) and the stale-file check beside `[stale-exemption]`;
  `AGENTS.md` section 13.
- New tests: `GateKindFacts.test.ts`, `GateKindFacts.tst.ts`; edited: `GateWriter.reconcile.test.ts`, `GateWriter.reconcile.tst.ts`,
  `GateWriter.test.tsx`.
- `.changeset/`, and the `spec/` records of D-28 to D-30.

</code_context>

<specifics>
## Specific Ideas

- The owner's standing instruction is why:
  - D-11 moves both facts into one closed record rather than splitting `grouped` off;
  - D-12 makes a ninth kind a compile error by the annotation alone, and D-27 pins it both ways;
  - D-15 turns a claim that no script checked into a gate, and D-14 names what installed `effect` offers and why it does not fit;
  - D-24 converts the element rows to `kind: "Can"` rows and adds the eight-kind table, so a non-wrapping kind is pinned through the record;
  - D-36 measures the files the committed Stryker config leaves out, rather than listing them as unmeasured and moving on;
  - D-28 takes a new ADR over amendments only.
- **Facts measured for this context on scratch clones of `b328166b` (2026-11-28)**, under
  `/private/tmp/claude-502/-Users-mohammadalmechkor-Projects-Perso-qadi/43cd82a0-8543-449b-b6d8-01de500ebaec/scratchpad/p96/`
  (session-scoped; `base/` is the clean clone, `proto/` holds the prototype: `git diff` there is the prototype). None was run on the tree.
  - **Base:** `pnpm circular` reads 244 files with no cycle (in the repository and in the clone). The react project runs 46 files and 731
    tests, all green. `check-house-style` reads 655 files clean (86 type-test files); api-surface 943.
  - **The source move alone, tests untouched** (`KIND_FACTS` and `KindFacts` in `GateWriter.ts`, `wraps` out of `GateIdentity` and
    `sameIdentity`, `reconcile` reading the record, `useGate.ts` importing it): `tsc -b` on `src` exits 0; madge 244 files, no cycle;
    vitest `--project react` shows exactly **2 failures** (`GateWriter.reconcile.test.ts`: "registers the marker's element for a
    wrapping identity that has one" and "re-registers when only atom, kind, wraps or marker changed...") and **one row that passes for the
    wrong reason** ("registers undefined for a wrapping identity whose marker is empty"); `tsc -p tsconfig.test.json` reports **nine**
    diagnostics in three files: `GateWriter.reconcile.test.ts` 55, 135, 142, 150, 337 (TS2353), `GateWriter.reconcile.tst.ts` 63, 75 (TS2353)
    and 79 (TS2578, the `id` negative), `GateWriter.test.tsx` 27 (TS2353). `GateWriter.kinds.test.tsx` and
    `GateRegistration.characterisation.test.tsx` stay green and unedited.
  - **The full prototype** (those three test files edited per D-24 to D-26, `GateKindFacts.test.ts` and `.tst.ts` added, the rule of D-15):
    the react project reads **47 files and 733 tests, all green**; both tstyche passes pass (10 react type-test files, 65 tests, 172
    assertions); `pnpm lint` and `pnpm build` exit 0; `check-house-style` reads 656 files clean; api-surface 943; madge 244, no cycle.
  - **Ninth kind (D-12):** a member added to `GateKind` with no row is TS2741 at the record's declaration; an extra row is TS2353; a
    `Partial` annotation is TS2532 at `reconcile` and TS2339 twice in `useGates`.
  - **Pins bite (D-27):** the four variants of D-27 fail 3, 2, 3 and 1 of the 4 `GateKindFacts.tst.ts` tests.
  - **The rule (D-15):** clean on the prototype; refuses four planted forms on four lines.
  - **Scratch Stryker, base** (config spreading `stryker.react.mjs`, `mutate: [GateWriter.ts, useGate.ts]`, perTest, ignoreStatic true; ~46 s):
    158 mutants instrumented, 129 run; `GateWriter.ts` **85/85 killed**, `useGate.ts` **44/45** (the survivor is `useGate.ts:98`, D-36's
    equivalent). **Static-on** (`ignoreStatic: false`; ~75 s): `GateWriter.ts` 88/88; `useGate.ts` 11 survivors, the one above plus the
    **ten in `KIND_FACTS`**: six `wraps: false -> true` booleans on the non-wrapping rows (a hook's marker is never attached, so no
    registration test sees the difference) and four `{}` object-literal mutants on the all-false rows (`undefined` reads as `false`).
    D-24's table and D-27's golden kill them by construction; the close shows it.
  - **Coverage, base (D-37):** react lines 99.5, functions 98.68, branches 99.04, statements 99.54; `GateWriter.ts` 100/100/100/100;
    `useGate.ts` 100/100/92.85/100.
  - **Earlier checks (D-41):** `95-earlier-checks.mjs --measure`, 90 rows, base clone against prototype clone: three rows read
    differently, `86-pinned-check.mjs`, `91-pinned-check.mjs` and `91-pinned-check.mjs --all-applied`, each by one extra reason naming
    `GateWriter.reconcile.tst.ts`. No script in Phases 85-95 names `GateWriter`, `KIND_FACTS`, `GateIdentity` or `sameIdentity` (grep of
    every `.mjs` and `.cjs` under `.planning`); the two other edited test files are already `M` in those rows at the base.
- **Facts that differ from the roadmap or research text** (the planner uses these):
  1. **`spec/behaviors/053-a-gate-can-be-found.md` does not exist; it is `spec/decisions/053-a-gate-can-be-found.md`** (ADR-QD-053). The
     roadmap's package list puts it under `spec/behaviors`. The behaviours that state the registration rule are BEH-QD-701 and BEH-QD-702
     in `spec/behaviors/09-react.md`, and INV-QD-391 in `spec/invariants.md`.
  2. **More decisions name the facts than the roadmap lists.** The roadmap names ADR-QD-186 D3, ADR-QD-111 and ADR-QD-140 D3. ADR-QD-186
     also names the wrap in decision 2, ADR-QD-140 in decisions 1 and 2 and amendment item 2, ADR-QD-111 in three places, and ADR-QD-053
     names `KIND_FACTS` (line 81). D-28 notes all four, and the status names them all (Phase 95 lesson 2).
  3. **"Stryker does not measure these files" is true of the committed config, but a scratch run measures them cleanly** (85/85 and 44/45
     plus the static-on pass) and shows a real gap the conversion closes: six `wraps` mutants on non-wrapping kinds survive at the base.
     D-36 takes the measurement instead of listing the files as unmeasured only.
  4. **`GateWriter.reconcile.test.ts:135` and `:142` override `wraps: true`; `:150` overrides `wraps: false`** (the control row), and it
     is `:142`, not `:135`, that passes for the wrong reason when only the source moves (D-24). `:337` is the table entry and `:343-344` the
     title.
  5. **"Follow `GateWriter.test.tsx:27`"** is the one-line `wraps: false` of that file's `identityFor`: an edit, not a pattern to copy.
  6. **The `id` negative in `GateWriter.reconcile.tst.ts` stops refusing anything** if `wraps` is removed from `GateIdentity` and the two
     literals keep it: the unused `@ts-expect-error` at 79 fails the typecheck, so the failure is loud, but it is a third edit site the
     roadmap does not count (D-26).
  7. **A kind change is equally unreachable through the hooks** (each hook passes its kind as a literal), not only a `wraps`-only
     change; what separates them is that `kind` stays part of the identity `reconcile` is given, while `wraps` stops existing.
     D-22's rows state a unit-level property of that contract, not a production path.
  8. **Three earlier-check rows move** (`86-pinned-check.mjs`, `91-pinned-check.mjs` and `--all-applied`), because those checks hold
     `GateWriter.reconcile.tst.ts` byte for byte at their own bases; the roadmap does not mention them (D-41).
  9. **`useGate.ts`'s KIND_FACTS is not at "51-61"** but 51-62 with its doc at 41-50, and ADR-QD-140 decision 3 *moved* it there from
     `GateWriter.ts`, so this phase puts it back; the roadmap says the ADR "placed" it.
  10. **Nothing in the repository checks that `GateWriter.ts` is React-free** (no rule, no madge config, no tsconfig `types`
      restriction on the file), and INV-QD-417 says the same of `RegistryOwner.ts`. D-15 closes the first and defers the second.

</specifics>

<deferred>
## Deferred Ideas

- **Adding `RegistryOwner.ts` to `react-free-write-side`** (a rule renamed for its list, say `react-free-leaf`). It restates INV-QD-417's
  "checked by no merge gate" and ADR-QD-199's enforcement text, so it is a records change on a module this phase does not touch; it is one
  list entry plus those two notes when a phase on the registry owner picks it up. Phase 96 states this in ADR-QD-209 so the omission is
  recorded rather than silent.
- **Joining `GateWriter.ts` (and `useGate.ts`) to `stryker.react.mjs`.** The base score is 88/88 on `GateWriter.ts`, so the case is strong;
  it changes a release-gate config, `spec/process/definitions-of-done.md` row 22 and ADR-QD-025's list, which is a decision about the
  mutation gate. Phase 93's plan 13 is the template.
- **A generic "a closed record of facts keyed by a union" helper** shared with the other tables (`SPAN_KEYS`, the per-port facts of
  ADR-QD-203). Each table is annotated `Readonly<Record<Union, Row>>` already; a helper would add a name and no check the annotation lacks.
- **Deriving `GateKind` from the record** (`keyof typeof KIND_FACTS`). It would make the record the source of the union and drop the
  ninth-kind compile error (a new key would simply be a new kind); the owner's closed-union rule says the union is the source.
- **`useGate.ts` branch coverage (92.85)** and the `useGate.ts:98` equivalent mutant: pre-existing, not touched by the facts.

</deferred>
