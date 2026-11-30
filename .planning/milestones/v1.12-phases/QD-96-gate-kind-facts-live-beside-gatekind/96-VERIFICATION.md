---
phase: QD-96-gate-kind-facts-live-beside-gatekind
verified: 2026-11-30T07:58:52Z
status: passed
score: 7/7 must-haves verified
covered_files:
  - .changeset/react-gate-kind-facts-beside-gate-kind.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-01-PLAN.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-01-SUMMARY.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-02-PLAN.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-02-SUMMARY.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-03-PLAN.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-03-SUMMARY.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-04-PLAN.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-04-SUMMARY.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-05-PLAN.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-05-SUMMARY.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-06-PLAN.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-06-SUMMARY.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-07-PLAN.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-07-SUMMARY.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-08-PLAN.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-08-SUMMARY.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-09-PLAN.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-09-SUMMARY.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-10-PLAN.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-10-SUMMARY.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-11-PLAN.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-11-SUMMARY.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-12-PLAN.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-12-SUMMARY.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-13-PLAN.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-13-SUMMARY.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-14-PLAN.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-14-SUMMARY.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-15-PLAN.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-15-SUMMARY.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-16-PLAN.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-16-SUMMARY.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-17-PLAN.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-17-SUMMARY.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-18-PLAN.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-18-SUMMARY.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-19-PLAN.md
  - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-19-SUMMARY.md
  - AGENTS.md
  - packages/react/src/GateWriter.ts
  - packages/react/src/useGate.ts
  - packages/react/test/GateKindFacts.test.ts
  - packages/react/test/GateKindFacts.tst.ts
  - packages/react/test/GateWriter.reconcile.test.ts
  - packages/react/test/GateWriter.reconcile.tst.ts
  - packages/react/test/GateWriter.test.tsx
  - scripts/check-house-style.mjs
  - spec/behaviors/09-react.md
  - spec/decisions/209-the-gate-kind-facts-live-beside-gatekind.md
  - spec/invariants.md
covered_digest: "v4:sha256:6912d881d9b8d84c1171d8dddd6b0ce5b111ad9c174edf093a4f77e9a8174aac"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 7/7
  previous_head: f5aec1b1
  head: f8a95067
  reason: "stale for the v1.12 audit: later phases (97 to 99) moved covered files"
  moved_files:
    - AGENTS.md
    - packages/react/src/GateWriter.ts
    - scripts/check-house-style.mjs
    - spec/behaviors/09-react.md
    - spec/invariants.md
  gaps_closed: []
  gaps_remaining: []
  regressions: []
---

# Phase 96: Gate-kind facts live beside `GateKind` Verification Report

**Phase Goal:** The per-kind gate facts are one closed record keyed by `GateKind` in React-free code, and `GateIdentity.wraps` is derived from `kind` instead of stored and compared, so a fact the kind decides cannot disagree with it and the "only `Can`/`Cannot` wrap" rule is stated once.
**Verified:** 2026-11-28
**Status:** passed
**Re-verification:** Yes, at HEAD `f8a95067` (2026-11-30), after phases 97 to 99 moved covered files; originally verified at `f5aec1b1` (2026-11-28). See "Re-verification at HEAD f8a95067" below.

## Goal Achievement

### Observable Truths

| #   | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | SC1 / GKIND-01: `GateWriter.kinds.test.tsx` and `GateRegistration.characterisation.test.tsx` stay green and unedited; a `useCan -> Can` kind-change row exists | VERIFIED | `git diff 860c43e9 HEAD -- packages/react/test` lists only the five files the plan allows (the two new `GateKindFacts.*`, `GateWriter.reconcile.test.ts`, `.reconcile.tst.ts`, `GateWriter.test.tsx`); neither net file is touched. `GateWriter.reconcile.test.ts` holds "re-registers when the kind changes from useCan to Can ..." and the reverse, each asserting the literal log `unregister a / update b / register a ... undefined`. `pnpm exec vitest run --project react`: 47 files, 735 tests pass. `96-check.mjs net-held` and `base-pins-held` are among the 61 close checks. |
| 2 | SC2 / GKIND-02: the facts are one closed `Readonly<Record<GateKind, KindFacts>>` in React-free `GateWriter.ts`; a ninth kind is a compile error, pinned both ways, no `Partial`, no default row | VERIFIED | `GateWriter.ts` lines 43-81: `KindFacts { wraps; grouped }` and `export const KIND_FACTS: Readonly<Record<GateKind, KindFacts>>` with eight literal rows right after `GateKind`; no helper, no `Partial`, no `Object.hasOwn`. `GateKindFacts.tst.ts` pins `keyof typeof KIND_FACTS` = `GateKind`, row type = `KindFacts`, whole = `Readonly<Record<GateKind, KindFacts>>`, `keyof KindFacts`, and a `@ts-expect-error` record missing `useQuestions` beside its complete twin. `GateKindFacts.test.ts` is an eight-row literal `toStrictEqual` golden. `node scripts/run-tstyche.mjs`: 87 files, 481 passed, 2 skipped (both passes). |
| 3 | SC3 / GKIND-03a: `GateIdentity.wraps` and its `sameIdentity` term are removed; `reconcile` and `useGates` both read the record | VERIFIED | `GateIdentity` is `kind, atom, policy, resource, marker` (no `wraps`). `sameIdentity` is `a.kind === b.kind && a.atom === b.atom && a.marker === b.marker`. `reconcile` reads `KIND_FACTS[identity.kind].wraps` for `element`. `useGate.ts:187` is `const { wraps, grouped } = KIND_FACTS[kind]`, used at `:215` (id) and `:222` (marker ref); the identity literal at `useGates` carries no `wraps`. `/usr/bin/grep` over `packages/*/src` finds `KIND_FACTS`, `GateIdentity` and `sameIdentity` only in `GateWriter.ts` (declarations and reads) and `useGate.ts` (the one `KIND_FACTS` import and read). The old local table in `useGate.ts` is gone. |
| 4 | SC3 / GKIND-03b: the "only `Can`/`Cannot` wrap" rule is stated once | VERIFIED | The sentence "Only `Can` and `Cannot` wrap children." appears once in code, on `KindFacts.wraps` (`GateWriter.ts:46`). `GateInstance.element`'s doc now points at `KindFacts.wraps` without naming the kinds; `useGates`' doc says "the kind's facts". `useGate.ts:13` names the kinds only as a surface list. `96-check.mjs shape`, `shape-second-sentence` and `shape-third-reader` (variants seen failing) hold it. |
| 5 | SC4 / GKIND-04: the `wraps: true` rows become `kind: "Can"` rows; only the unreachable "only wraps changed" entry is deleted; the `keyof GateIdentity` pin is rewritten; expected values are literals | VERIFIED | `GateWriter.reconcile.test.ts`: three element rows retargeted to `kind: "Can"` / `kind: "useCan"` (titles "wrapping kind" / "non-wrapping kind"); the `["wraps", { wraps: true }]` `changes` entry deleted and the title renamed to "... atom, kind or marker ..."; a new eight-kind table with literal expectations. `GateWriter.reconcile.tst.ts`: `keyof GateIdentity` is now the five-key union in the same `test`, `wraps: true` removed from both literals, and a new "a GateIdentity literal with a wraps is refused" `@ts-expect-error` negative. `GateWriter.test.tsx`: only `wraps: false` dropped from `identityFor`. Nothing in these tests names `KIND_FACTS` (the golden alone does, as its subject). `96-ROWS.md` and `96-check.mjs rows` ledger: in the close checks. |
| 6 | Standing rule enforces the React-free leaf (ADR-QD-140 D1 made true) | VERIFIED | `scripts/check-house-style.mjs`: `RULES` entry `react-free-write-side` (`files: ["packages/react/src/GateWriter.ts"]`, `raw: true`, regex over `from`/`import` of `react`, `react-dom`, `@effect/atom-react` with optional subpath, any quote form incl. backtick and a comment before the specifier), a `[rule-file-missing]` loop over every `RULES[].files` (also refusing an empty list), and a `[react-free-write-side-self-test]` with seven refused and three allowed fixed lines plus a raw/files shape guard. Run: `node scripts/check-house-style.mjs` exits clean, 656 files. `GateWriter.ts` imports only `@qadi/core` types and `./DeveloperSignals.ts`. AGENTS.md section 13 gains exactly the one sentence. Failing variants (import-type, multi-line, side-effect, dynamic, renamed-file, backtick) are recorded in `96-RED-EVIDENCE.md` and re-checked by `96-check.mjs evidence --plan 11`. |
| 7 | SC5 / GKIND-05: ADR-QD-209 and the amendments, BEH and INV entries, traceability and changeset match the code | VERIFIED | `spec/decisions/209-the-gate-kind-facts-live-beside-gatekind.md` exists with an `index.yaml` row whose Status names ADR-QD-053, 111, 140 and 186 as amended. Dated notes `ADR-QD-209, CCR-QD-488` are present in ADR-053 (2), 111 (3), 140 (5), 186 (4). `09-react.md` has BEH-QD-816, 817, 818 and BEH-QD-702 restated ("atom, kind or marker"); `invariants.md` has INV-QD-437, 438 and INV-QD-391 re-pointed; `traceability.md` rows exist for BEH-QD-816..818, INV-QD-437..438 and the two new test files; `README.md` has the CCR-QD-488 row (revision 1.422). `.changeset/react-gate-kind-facts-beside-gate-kind.md` is one `@qadi/react` patch, "No export changes"; `packages/react/src/index.ts` is unchanged from the base. `96-check.mjs records --close` and `changesets` pass. |

**Score:** 7/7 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/react/src/GateWriter.ts` | `KindFacts`, `KIND_FACTS`, wrap-free `GateIdentity`, kind-derived `reconcile` | VERIFIED | Exists, substantive, wired (`reconcile` and `useGate.ts` read it) |
| `packages/react/src/useGate.ts` | reads the record, no local table | VERIFIED | Imports `KIND_FACTS` from `GateWriter.ts`; no new edge |
| `packages/react/test/GateKindFacts.test.ts` / `.tst.ts` | golden and type pins | VERIFIED | Present, pass |
| `packages/react/test/GateWriter.reconcile.{test,tst}.ts`, `GateWriter.test.tsx` | retargeted rows | VERIFIED | Diffs read above |
| `scripts/check-house-style.mjs` | `react-free-write-side`, `[rule-file-missing]`, self-test | VERIFIED | Ran clean |
| `spec/decisions/209-*.md`, `09-react.md`, `invariants.md`, `traceability.md`, `README.md`, `.changeset/*.md`, `AGENTS.md` | records | VERIFIED | See truth 7 |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `GateWriter.reconcile` | `KIND_FACTS` | `KIND_FACTS[identity.kind].wraps` | WIRED | `GateWriter.ts` reconcile body |
| `useGate.useGates` | `KIND_FACTS` | `const { wraps, grouped } = KIND_FACTS[kind]` | WIRED | `useGate.ts:187`, used at 215 and 222 |
| `sameIdentity` | kind term | `a.kind === b.kind` | WIRED | the term that makes a wrap-fact change re-register; the two kind-change rows pin both directions |
| `react-free-write-side` rule | `GateWriter.ts` | `RULES[].files` plus `[rule-file-missing]` | WIRED | rename of the file fails |

### Data-Flow Trace (Level 4)

Not applicable: the phase moves a static table and removes a stored field; there is no fetched or rendered dynamic data. `element` flows from the marker ref through `reconcile` to `register`, pinned by the element rows and the eight-kind table.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| React project suite | `pnpm exec vitest run --project react` | 47 files, 735 tests pass | PASS |
| Type tests, both passes | `node scripts/run-tstyche.mjs` | 87 files, 481 passed, 2 skipped, 1060 assertions | PASS |
| House style | `node scripts/check-house-style.mjs` | 656 files clean | PASS |
| Phase close judge | `node .../96-check.mjs close` | 61 checks pass on one HEAD, exit 0; includes landed mutation close, coverage close and 98 earlier-check runs | PASS |

### Probe Execution

No `probe-*.sh` is declared by the phase. Step 7c: not applicable.

### Requirements Coverage

| Requirement | Description | Status | Evidence |
| ----------- | ----------- | ------ | -------- |
| GKIND-01 | net unedited, `useCan -> Can` row added | SATISFIED | truth 1 |
| GKIND-02 | one closed record in React-free code, pinned both ways | SATISFIED | truth 2 |
| GKIND-03 | `wraps` removed, `reconcile` reads kind, rule stated once | SATISFIED | truths 3, 4 |
| GKIND-04 | rows converted not deleted, one deleted with reason, pin rewritten, literals | SATISFIED | truth 5 |
| GKIND-05 | ADR-QD-209 and amendments, BEH/INV | SATISFIED | truth 7 |
| WX-01 | `pnpm check:pr` green | SATISFIED (orchestrator-measured exit 0 at HEAD; not re-run here; the pieces above were) | |
| WX-02..07 | reserved ids, gates, no forbidden constructs, coverage and mutation held, characterise-first, no ids in shipped text | SATISFIED | `96-check.mjs` close covers `records`, `scan-ids`, `scan-forbidden`, `proof`, `circular` (244 files, no cycle per code commit), `stryker` and landed coverage/mutation close; the only mutation survivor is the equivalent-listed `useGate.ts:75` |

No orphaned requirements: REQUIREMENTS.md maps only GKIND-01..05 (plus the cross-cutting WX set) to Phase 96.

### Anti-Patterns Found

None in the phase's changed source lines (`96-check.mjs scan-forbidden` judged 255 added lines; no TBD/FIXME/XXX, no `as`, `any`, `switch`, `Partial`).

### Advisories (not blocking)

- `packages/react/src/QadiProvider.tsx:153` still says "each `<Can>` and `<Cannot>` wraps its children in a `display: contents` ...". It is the consumer-facing description of the `instrument` option, outside the phase's named packages-in-scope; I count it as a use of the fact, not a competing statement of the rule. If a stricter reading of "stated once" is wanted, it is the one remaining place that names the two kinds.
- `useGate.ts` docs use `{@link GateIdentity}` although `GateIdentity` is not imported there; a doc-link nit and not new.
- `useGate.ts:75` is the one surviving mutant, carried on the EQUIVALENT list in `96-REVIEW-MEASURES.md`.

### Human Verification Required

None. Every truth is covered by a passing behavioral test, a type pin or a gate script that was run here. No visual or external-service behavior is in scope.

### Gaps Summary

No gaps. The code at HEAD `f5aec1b1` matches the goal: one closed record in the React-free leaf, an identity with no wrap field, both readers on the record, the rule stated once, a standing lint holding the leaf React-free, and the records consistent with the code.

## Re-verification at HEAD f8a95067

Re-checked on 2026-11-30 against the code at HEAD `f8a95067` (branch `arch-wave-17`), not the SUMMARYs. The report was
stale because commits after the verified HEAD `f5aec1b1` moved five covered files. None of the five reverts or contradicts
what this phase delivered.

### Later commits that touched covered files (`git log f5aec1b1..HEAD`)

| File | Commits | What they did to phase 96's content |
| ---- | ------- | ----------------------------------- |
| `packages/react/src/GateWriter.ts` | `1a099dcb` refactor(99-07) | Adds one comment line inside `makeGateRegistry` ("Resolved once per registry ..."). `KindFacts`, `KIND_FACTS`, `GateIdentity`, `sameIdentity` and `reconcile` are untouched. |
| `AGENTS.md` | `7ce8df32`, `8434de02`, `ca6c3270`, `cfb3b402`, `1be3077c`, `b1bd7a37` (phases 97, 98) | Sections 5, 6 and 9 (leaf reads, type-pin table, signature-row leaf). No removed line mentions the gate write side; the section 13 sentence is intact at `AGENTS.md:958`. |
| `scripts/check-house-style.mjs` | `7ce8df32`, `a27f749a`, `38682429`, `429ec612`, `9e7b607c`, `8434de02`, `ca6c3270`, `9f99a961`, `cfb3b402`, `b1bd7a37`, `19e1daf1` (phases 97, 98) | The signature-row leaf rule and leaf-read pins. No removed line names `react-free-write-side`, `[rule-file-missing]` or the self-test; the rule is at `:357`, the missing-file loop at `:3659`/`:3672`, the self-test at `:3678`. |
| `spec/behaviors/09-react.md` | `4173268a` docs(99-13) | New behaviours for phase 99 plus a change-history row. BEH-QD-816..818 and BEH-QD-702 unchanged (no removed line outside change history names them). |
| `spec/invariants.md` | `be42bcba`, `38682429`, `a62fff99`, `429ec612`, `9e7b607c`, `b66c2e37`, `2c09ad24`, `8cf395c7`, `0a888e3c`, `4173268a`, `78a72f7e`, `9cb0f89f`, `2c0f22ea` (phases 97 to 99) | Other invariants and change-history rows. INV-QD-437, 438 and 391 unchanged (same check). |

No later commit touched `useGate.ts`, the five phase-96 test files, ADR-QD-209 or the changeset.

### Each truth at HEAD

| # | Truth | Result at HEAD | How known |
| - | ----- | -------------- | --------- |
| 1 | GKIND-01 net unedited, kind-change rows exist | HOLDS | `git diff 860c43e9 HEAD -- GateWriter.kinds.test.tsx GateRegistration.characterisation.test.tsx` is empty; `pnpm exec vitest run --project react` on those two plus `GateKindFacts.test.ts`, `GateWriter.reconcile.test.ts`, `GateWriter.test.tsx`: 5 files, 59 tests pass. |
| 2 | GKIND-02 one closed record in React-free `GateWriter.ts`, pinned both ways | HOLDS | `GateWriter.ts:42-81` (`KindFacts`, `KIND_FACTS: Readonly<Record<GateKind, KindFacts>>`, eight rows); `node scripts/run-tstyche.mjs`: 90 files, 506 passed, 2 skipped, both passes. |
| 3 | GKIND-03a `wraps` gone from `GateIdentity`, both readers read the record | HOLDS | `GateWriter.ts:343-354` (five keys), `:365` `sameIdentity` is kind/atom/marker, `:431` `KIND_FACTS[identity.kind].wraps`; `useGate.ts:187` unchanged; `KIND_FACTS`/`GateIdentity`/`sameIdentity` appear in `packages/*/src` only in `GateWriter.ts` and `useGate.ts`. |
| 4 | GKIND-03b rule stated once | HOLDS | "Only `Can` and `Cannot` wrap children." appears once in `packages/*/src`, at `GateWriter.ts:46`. |
| 5 | GKIND-04 rows converted, pin rewritten, literal expectations | HOLDS | None of the three test files changed since `f5aec1b1`; their runs pass (truth 1, truth 2). |
| 6 | `react-free-write-side` keeps the leaf React-free | HOLDS | `GateWriter.ts` imports only `@qadi/core` types and `./DeveloperSignals.ts` (`:29-30`); `node scripts/check-house-style.mjs` exit 0, 667 files clean, self-test included; AGENTS.md sentence at `:958`. |
| 7 | GKIND-05 records match the code | HOLDS | ADR-QD-209 and the changeset unchanged; `index.yaml` names ADR-QD-209; `traceability.md` rows for BEH-QD-816..818 and INV-QD-437..438 present; `README.md` CCR-QD-488 row present; the spec edits above left those entries alone. |

Score at HEAD: 7/7, no gaps, no human items. Not re-run here (targeted runs only, per the brief): the full react project, `96-check.mjs close`, Stryker, coverage and `pnpm check:pr`.

---

_Verified: 2026-11-28; re-verified 2026-11-30 at HEAD f8a95067_
_Verifier: Claude (gsd-verifier)_

## Advisories decided after verification (orchestrator, 2026-11-28, decided autonomously)

1. `QadiProvider.tsx`'s `instrument` doc ("each `<Can>` and `<Cannot>` wraps its children") is unchanged from phase_base
   `860c43e9`. It describes to a consumer what the option does to the DOM, which is a use of the fact and not a second
   source of it: no reader derives a wrap from that sentence, and the code's one statement is `KindFacts.wraps`. Left as is;
   repointing a consumer-facing option doc at a package-private record would make it worse for its reader.
2. `useGate.ts`'s `{@link GateIdentity}` is present at phase_base too (one occurrence before and after; the review fix
   `f1e9f853` only rewrapped its line). TSDoc resolves the link by name in the package's declaration graph, and nothing in
   the gates reads it, so it is out of this phase's scope and left as is.
3. The one mutation survivor, `useGate.ts:75`, is the mutant `EQUIVALENT` names, as at the close and in
   `96-REVIEW-MEASURES.md`.
