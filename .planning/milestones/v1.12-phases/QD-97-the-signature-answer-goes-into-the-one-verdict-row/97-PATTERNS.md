# Phase 97: The signature answer goes into the one verdict row - Pattern Map

**Mapped:** 2026-11-28 (HEAD `ddad7bfe`, line numbers read at this HEAD; planner re-reads at the phase base)
**Files analyzed:** 27 (source 8, tests 10, scripts/gate 3, phase tooling 6)
**Analogs found:** 27 / 27 (all tracked; every path was `git ls-files`-checked or is a src file read at HEAD)

Surprise found while mapping, against CONTEXT's "Reusable Assets" claim that it needs no new export: `isHeld`, `LeafOutcome`,
`ActedOutcome`, `SignatureOutcome` already exist as exports of `packages/core/src/LeafNeeds.ts` (lines 280, 283, 286, 301) but are
NOT in `index.ts` (grep of `isHeld|LeafOutcome|ActedOutcome|SignatureOutcome` over `index.ts` is empty). So the move is "relocate
two types, add four barrel names", not "declare new ones".

## File Classification

| File | Role | Data flow | Closest analog | Match |
|------|------|-----------|----------------|-------|
| `packages/core/src/SignatureMatch.ts` | leaf (pure row) | transform | itself + `LeafNeeds.ts` `LEAF_VERDICTS` rows | exact |
| `packages/core/src/DecisionHistory.ts` (adds `ActedOutcome`, `ACTED_ROWS`; renames `actedAnswerFromEvents`) | port module | transform / request-response | `LeafNeeds.ts:305-322` (`actedRow`) | exact |
| `packages/core/src/LeafNeeds.ts` | table | transform | itself (`:376-388`) | exact |
| `packages/core/src/SignatureHistory.ts` (drops `SignatureAnswer`; renames fixture judgement) | port module | transform | itself `:480-496` | exact |
| `packages/core/src/PortAccess.ts` `askSignature` | service read | request-response | `askActed` in same file | exact |
| `packages/core/src/Walk.ts` `evaluateHasSignature` | evaluator | transform | `evaluateHasActed` (`:186-200`) | exact |
| `packages/core/src/index.ts` | barrel | n/a | its own named groups (`:84`, `:563-571`) | exact |
| `packages/devtools/src/model/Remedies.ts` | model | transform | itself `:176-184`, `:594-645` | exact |
| `packages/core/test/LeafRowAgreement.test.ts` (new) | test | characterisation | `fixtureJudgement.ts` + `SignatureHistory.test.ts` `disagreement` | role-match |
| `packages/devtools/test/model/Remedies.outcomes.test.ts` (new, only if gap list non-empty) | test | characterisation | `Remedies.test.ts`, `RemedySignatureConformance.test.ts` | role-match |
| edited tests: `DecisionHistory`, `SignatureHistory`, `LeafNeeds`, `PortFacts.characterisation`, `PortRemote`, `surface` `.test.ts`; `.tst.ts` x3; `fixtureJudgement.ts` | test | move of assertion | themselves | exact |
| `scripts/check-house-style.mjs` (`[signature-row-leaf]` + self-test) | gate rule | n/a | `react-free-write-side` (`:357-372`) + self-test (`:3653-3695`) | exact |
| `scripts/check-package-install.mjs` (lines 572, 610, 733, 744, 759) | gate probe | n/a | itself | exact |
| `AGENTS.md`, `spec/*`, `apps/website/.../upgrading.md`, `.changeset/*` | records | n/a | phase 96 record commits, `ActedEvent` section (~1166) | exact |
| `97-check.mjs`, `97-earlier-checks.mjs`, `97-mutation.mjs`, `97-ROWS.md`, `97-RED-EVIDENCE.md`, `97-COMMITS.md` | phase tooling | batch | the 96 files (below) | exact |

## Pattern Assignments

### `packages/core/src/SignatureMatch.ts` (leaf, transform)

**Analog:** itself, plus `LeafNeeds.ts:305-322` for the row shape. Current file (all 55 lines) imports only `import type { Signature } from "./Signature.ts"` and holds `signatureMatches` (lines 17-24 area, `signatures.some((s) => s.meaning === meaning && (signerRole === undefined || s.signerRole === signerRole))`) and `signatureAnswerOf` (lines 39-47, to delete).

**Add (D-02):** `import type { LeafPolicy }`/`Extract<..."HasSignature">` from `./Policy.ts` (type-only), then
```typescript
export type SignatureOutcome = "Held" | "NoneOnFile" | "NoneMatching";
export const signatureOutcomeOf = (leaf, signatures: ReadonlyArray<Signature>): SignatureOutcome =>
  signatureMatches(signatures, leaf.meaning, leaf.signerRole) ? "Held" : signatures.length === 0 ? "NoneOnFile" : "NoneMatching";
```
Move the type docs from `LeafNeeds.ts:282` ("The outcome of a signature leaf: held, none on file at all, or none matching."). Rewrite the module doc (lines 1-16: it names `signatureAnswerOf`) to state the present fact only, no history words. Keep the leaf-module reason (`PortAccess.ts` imports `SignatureHistory.ts`, so no cycle).

### `packages/core/src/LeafNeeds.ts` (table, transform)

**Analog:** itself. Lines to change:
- `:28` `import type { SignatureAnswer } from "./SignatureHistory.ts"` -> delete; import `signatureOutcomeOf`/`type SignatureOutcome` from `./SignatureMatch.ts`, `ACTED_ROWS`/`type ActedOutcome` from `./DecisionHistory.ts` (a type-only edge to `ActedResult` there already exists).
- `:280-283` `ActedOutcome`, `SignatureOutcome` declarations -> remove (re-imported types; keep them in the `LeafOutcome` union `:286-291`).
- `:301` `isHeld` stays as is (already total over the union; it is what the barrel gains).
- `:305-322` `actedRow` (function with overloads shape: `wanted: Exclude<ActedResult,"Unknown">`, `opposite`; returns `answer === wanted ? "Held" : answer === "Unknown" ? "Unknown" : opposite`) -> move to `DecisionHistory.ts` as private, built into `ACTED_ROWS = { HasActed: actedRow("Acted","NotPerformed"), HasNotActed: actedRow("NotActed","Performed") }`.
- `:353` `readonly HasSignature: (answer: SignatureAnswer) => SignatureOutcome` -> `(leaf: LeafOf["HasSignature"], signatures: ReadonlyArray<Signature>) => SignatureOutcome`.
- `:383-384` `HasActed: actedRow(...)`, `HasNotActed: actedRow(...)` -> `ACTED_ROWS.HasActed` / `.HasNotActed`; `:385-386` `HasSignature: ({matched,onFile}) => ...` -> `signatureOutcomeOf`. Doc `:371-374` ("`actedRow` runs twice at module load") needs rewording.
Keep `satisfies LeafVerdicts` (missing row TS2741).

### `packages/core/src/DecisionHistory.ts` (port module)

**Analog:** `actedAnswerFromEvents` at `:380-400` (rename -> `actedOutcomeFromEvents`; doc `:319` also names it). Currently returns `Result<"Acted" | "NotActed", MissingResourceId | DecisionHistoryUnavailable>` over `Result.gen`, `readGuarded(["site"], ...)`, `requireResourceId`, `actedLookup(events)(query)`; keep the whole body, and apply `ACTED_ROWS[leaf._tag](answer)` at the end; return type `Result<Exclude<ActedOutcome,"Unknown"|"Performed">, ...>`  (CONTEXT D-07 says `"Held" | "NotPerformed"`, which is correct only for `HasActed` leaves: `leaf: LeafOf["HasActed"]`, so keep that parameter type; a `HasNotActed` fixture judgement does not exist).

### `packages/core/src/SignatureHistory.ts` (port module)

**Analog:** itself. `:119` `export interface SignatureAnswer` (doc `:108-118`) -> delete. `:57` import `{ signatureAnswerOf, signatureMatches }` -> `{ signatureMatches, signatureOutcomeOf }`. `:480-496` `signatureAnswerFromSignatures` -> `signatureOutcomeFromSignatures`, return `Result.Result<SignatureOutcome, MissingResourceId | SignatureHistoryUnavailable>`, last line `return signatureAnswerOf(rows, leaf.meaning, leaf.signerRole)` -> `return signatureOutcomeOf(leaf, rows)`. Docs at `:385`, `:467` name the old functions. The span's `disclose` (~`:160`) is untouched (reads `signatureMatches`, never `onFile`: ADR-QD-109).

### `packages/core/src/PortAccess.ts` (service read, request-response)

**Analog:** `askSignature` `:593-606`. Current body builds `request`, `signatures = yield* readScoped(signatureHistoryPort, "evaluate", leaf, request, leaf.meaning)`, then `const answer: SignatureAnswer = signatureAnswerOf(...)`. New (D-05): `return yield* readScoped(signatureHistoryPort, "evaluate", leaf, request, leaf.meaning);`. Delete imports `:67` (`SignatureAnswer`) and `:69` (`signatureAnswerOf`); doc `:584` names `signatureAnswerOf`. Keep `Effect.fn(signatureHistoryPort.span)` (traced; not in `UNTRACED_BUDGET`).

### `packages/core/src/Walk.ts` (evaluator)

**Analog:** `evaluateHasSignature` `:278-288`:
```typescript
Effect.map(askSignature(subject, policy, resource), (answer) => {
  const outcome = LEAF_VERDICTS.HasSignature(answer);
  return isHeld(outcome) ? allow("HasSignature", policy.fields) : deny("HasSignature", SIGNATURE_DENIAL[outcome](subject, policy));
```
-> `(signatures) => { const outcome = LEAF_VERDICTS.HasSignature(policy, signatures); ...`. Imports `:25-27` take `ActedOutcome`/`SignatureOutcome` from `DecisionHistory.ts`/`SignatureMatch.ts` instead of `LeafNeeds.ts` (`:167` and `:232` use `Exclude<..., "Held">`). Also `Predicate.ts:592` (`LEAF_VERDICTS[p.leaf._tag](answer)`) reads rows by tag: check it still compiles for `HasSignature` now taking `(leaf, signatures)`; it is not on CONTEXT's file list, the planner must check it (grep shows no other `askSignature` consumer to confirm).

### `packages/core/src/index.ts` (barrel)

**Analog:** its own per-module groups: `:84` `actedAnswerFromEvents,` (in the `DecisionHistory.ts` value group), `:563` `signatureAnswerFromSignatures,` and `:571` `SignatureAnswer,` (SignatureHistory groups). Rules (AGENTS §9): one value group then one type group per module, names ASCII-sorted. Edits: rename two values in place (re-sort), drop `SignatureAnswer`, add `export { isHeld } from "./LeafNeeds.ts"`, `export type { LeafOutcome } from "./LeafNeeds.ts"`, `export type { SignatureOutcome } from "./SignatureMatch.ts"`, `ActedOutcome` into the `DecisionHistory.ts` type group. Companion edits in the same commit: `spec/overview.md` rows (gate 13), `packages/core/test/surface.test.ts` value list, `scripts/check-package-install.mjs`.

### `packages/devtools/src/model/Remedies.ts` (model)

**Analog:** itself.
- `:179-183` `checked`: `judgeMatcher(node, found.value, context) !== "Held"` -> `!isHeld(judgeMatcher(...))`.
- `:597-604` Acted arm: `const answer = yield* Result.mapError(actedAnswerFromEvents(rows, leaf, site), skipReason); if (answer === "Acted") return undefined;` -> `const outcome = yield* Result.mapError(actedOutcomeFromEvents(rows, leaf, site), skipReason); if (isHeld(outcome)) return undefined;`
- `:629-636` Signature arm: `signatureAnswerFromSignatures(...)` / `if (answer.matched) return undefined;` -> `signatureOutcomeFromSignatures` / `if (isHeld(outcome)) return undefined;`
- Imports `:24`, `:33` (named from `@qadi/core`, AGENTS §1: named, no namespace). Docs `:85-86`, `:369` name the old functions.

### Test files

**New `packages/core/test/LeafRowAgreement.test.ts`:** analog `packages/core/test/fixtureJudgement.ts` (header at `:1-12` explains the shared product of sites, rows, untyped values that `SignatureHistory.test.ts`/`DecisionHistory.test.ts` read as `disagreement`); import with `.ts` extensions, `import { assert } from "@effect/vitest"`, `it.effect`. Asserts a LITERAL per-row expectation (never reader-vs-reader), three readers per row: `askSignature` over the fixture layer, `signatureOutcomeFromSignatures`, span `qadi.matched` read via `decodeSpan`/`struct.keys` (AGENTS §6 span-key budget: a quoted `qadi.matched` in a test is a counted literal, so read through `decodePortSpan`/`encodeSpan`, do not spell it). Note: at the base the new file must call the OLD names (`signatureAnswerFromSignatures`); the move commit renames imports only (base-pin judge). A broken port is scripted with `scriptedPort(...)` (PORT_DOUBLE_BUDGET), never hand-built.
**New `Remedies.outcomes.test.ts`:** analog `RemedySignatureConformance.test.ts`/`RemedyActedConformance.test.ts`/`Remedies.test.ts`; first task is the D-14 gap list.
**Edited:** D-16's list. `LeafNeeds.test.ts` barrel test drops `isHeld` from its "not exported" list.

### `scripts/check-house-style.mjs` rule `[signature-row-leaf]`

**Analog:** rule object `react-free-write-side` `:357-372` (`id`, `files` fixed list, raw per-line `re`, `message`, `raw: true`) and its self-test `:3653-3695` (arrays `reactFreeRefused`/`reactFreeAllowed`, loops incrementing `failures` with `console.error("...[<id>-self-test] ...")`, then a final check that `rule.raw === true` and `files.join()` equals the exact list). Existing empty-file guard: `[rule-file-missing]` at `:3634`, `:3647`. Copy:
```javascript
{ id: "react-free-write-side",
  files: ["packages/react/src/GateWriter.ts"],
  re: /\b(?:from|import)\s*\(?\s*(?:\/\*.*?\*\/\s*)?["'`](?:react|react-dom|@effect\/atom-react)(?:\/[^"'`]*)?["'`]/,
  message: "...", raw: true },
```
Differences for 97: the rule is an ALLOW-list inverse (refuse any import specifier not `./Policy.ts`/`./Signature.ts`), so the regex needs a negative lookahead (or the rule reads the TS parse as D-24 says; the `named-barrel` rule is the existing parse-based analog). Plant 6 refused + 3 allowed lines (D-24 lists them); pin `raw` and exact `files` as above. `import type` from a port module must be refused, so no type-only exemption for ports.

### `scripts/check-package-install.mjs` (gate 14 probe)

Edit imports at `:572`, `:610`, calls `:733`, `:744`, `:759` to the new names; add an `isHeld(...)` call on a returned outcome (the gate fails when a probed export is left uncalled).

## Phase tooling: 96 analogs, what ports and what changes

Directory: `.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/` (all tracked). Sizes: `96-check.mjs` 4241 lines, `96-earlier-checks.mjs` 1077, `96-mutation.mjs` 1019.

### `96-check.mjs` -> `97-check.mjs`

Registered modes (`MODES` at `:2707`, expected list asserted at `:4214`): `base commit unchanged trailers stray scratch scratch-clean variant seen-failing evidence circular scan-ids scan-forbidden net-held base-pins-held literals rows shape comments proof barrel stryker changesets rule records close --self-test`. Tail dispatch `:4239-4241` (`Object.hasOwn(MODES, mode ?? "")`). Judges are pure functions named `judgeXxx` (`:222-2594`), each driven by `--self-test` with planted inputs.

Port as-is (change only constants): `base` (`judgeBase :389`), `commit`/`judgeCommit :294`, `unchanged`, `trailers` (`TRAILER`, `:40` of mutation; **trailer text stays `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, exactly as 96's tooling pins it (the run's binding rule; a harness reminder naming another model does not change it)**), `stray` (`:330`), `scratch`/`scratch-clean` (`:836-845`: `judgeScratchRoot` pins basename `qd96` -> `qd97`), `variant`, `seen-failing`, `evidence`, `circular` (`:792-825`, `MADGE_BASE` count 244 files must be re-measured), `scan-ids` (`:620`) / `scan-forbidden` (`:664`), `rows` (`:1314`, with `EDITED_TESTS` `:1263` replaced by D-16's list), `net-held`/`base-pins-held` (`:1391`, `:1411`; D-15 allows only import-line and renamed-identifier diffs), `proof` (`:1815`, `CODE_COMMITS :1781`, `PHASE_COMMITS = tableOf(...96-01-PLAN)` `:253`, `planSubjectOf("96")`), `comments`, `barrel` (`:2048`), `changesets` (`:2119`: now 3 changesets, 1 edited), `records` (`:2493`/`:2534`: port the CORRECTED `judgeRecordsClose` from `1e1918c3` with its five-case self-test, D-00a-2), `close` (`:2556`-`:2594`).

Change / drop for 97:
- Drop `literals`, `judgeGolden`, `judgePins`, `judgeRecordDecl`, `judgeUseGateImport`, `judgeSameIdentity`, `judgeIdentityHasNoWraps`, `judgeShape` kinds (`:1411-1711`): they judge the React gate-kind record. `shape` is re-purposed: no `Remedies.ts` hand comparison of an outcome with `"Held"`, no `signatureAnswerOf`/`SignatureAnswer` anywhere in `packages/*/src`, `LeafNeeds.ts` no import of `SignatureHistory.ts`, `askSignature` not wrapping.
- `rule` (`:2190-2274`, `judgeRule`, `judgeRulePattern`): retarget at `[signature-row-leaf]` and its self-test (D-24); the 96 version checks AGENTS line added + the rule + `loop`/`house` inputs, same shape.
- New modes (D-32): `quotes` (grep the two old test titles across `spec/`, six lines in three files, fail if any outside change history) and (via `rule`) the leaf-ness. Model `quotes` on `judgeNotes :2274` / `judgeFences :2417`.
- `barrel`: surface goes 943 -> 946 (`97-surface-base.json` 943); `judgeSurfaceSteps :2035` needs the 4 added / 1 removed / 2 renamed expectation.
- `stryker` (`judgeStryker :2101`): checks the committed `stryker.react.mjs` unchanged; for 97 it must hold BOTH `stryker.config.mjs` and `stryker.devtools.mjs` byte-identical.
- `records` (`judgeDecisions :2380`, `judgeRow :2433`): ids ARCH-144, ADR-QD-210, CCR-QD-489, BEH-QD-821..825, INV-QD-439..440; pin ADR-210's `Status` line verbatim (D-27) against the amendment commit's edited docs.
- `Evidence`/`variant` tokens: new variants (a)-(i) of D-33; scratch clones need `git branch -f arch-wave-16 <sha>` (`--local` clones).

### `96-mutation.mjs` -> `97-mutation.mjs`

Structure to copy (names at HEAD): `CONFIG_TEMPLATE :57-67` (spreads `base` config, overrides `mutate`, `ignoreStatic`, `jsonReporter.fileName`), `GROUPS :49` (`normal`/`static`), `SIDES :51`, `EXACT :70` (config sha, invocations), `EQUIVALENT :93` (entries `{file, mutatorName, replacement, lineText, reason, status?}`), `PACKAGE :113` (`{ name, floor, base, close }`), `DETECTED/OPEN/UNCLEAN :114-118`, `SUBJECTS :120`, modes table `MODES :993-1001` (`run record check coverage compare landed config-sha --self-test`), usage `:1003`.

Ports as-is: the whole scorer (`runMode :477`, `recordMode :510`, `compare :557`, `coverageMode :582`, `landed :621`, `tally :253`, bags `:198-224`, `EQUIVALENT` matching `explains :268`), `GROUPS`, close rule, `reaches :394`/`addCounts :396`, `selfTest :699`.

Changes for a two-package phase:
- `CONFIG` is a single `stryker.react.mjs` (`:44`); 97 needs a per-package table `{ core: { config: "stryker.config.mjs", files: [SignatureMatch, LeafNeeds, SignatureHistory, DecisionHistory, PortAccess].map(src), floor: 95 }, devtools: { config: "stryker.devtools.mjs", files: ["packages/devtools/src/model/Remedies.ts"], floor: 90 } }`. `FILES`, `WRITER`, `HOOK`, `PACKAGE`, `CLOSE_CLEAN`, `EXACT.config_sha` (hash the template per package: `config-sha` mode takes a package argument) and the record names (`record(name) :127`, `coverageFile :128`) all need a package dimension, e.g. `97-mutation-base.json` holds `{ core: {...}, devtools: {...} }` or one file per package; the run dir `runDir :474` gains `<pkg>`.
- Clone setup: symlink root `node_modules`, copy each `packages/*/node_modules` with `verbatimSymlinks` (CONTEXT D-28: root-only linking failed with "Cannot find package 'fast-check'"). 96's scratch clone code at `scratch :469` does not do this; add it.
- Core `stryker.config.mjs:45-48` pins `vitest.dir: "packages/core"`, devtools `stryker.devtools.mjs` pins `packages/devtools/vitest.config.ts` and mutates only `packages/devtools/src/model/**`; override `mutate` per package only, leave `vitest` as spread.
- Pooled core comparison in `static` across the five files (D-29: `actedRow` moves from `LeafNeeds.ts` to `DecisionHistory.ts`, so per-file scores would read the move as a fall); 96 pooled its two files (`CLOSE_CLEAN`, `MUST_KILL_AT_CLOSE :108`); `RENAMED` empty. Drop `ROW_LINE :103` and `MUST_KILL_AT_CLOSE` (record-row-specific); replace with D-31's expected equivalents (`signatures.length === 0` vs `< 1`; `actedRow` non-selected overload branch), and a survivor on actedRow's `Unknown` arm must be killed.
- `landed` modes and `SUBJECTS :120` rewritten to the 97 commit table (plans 01, 02, 17, 18).
- `PLAN_SUBJECT = planSubjectOf("97")`, `ANCHOR` re-pinned, `D` auto-derived, no `ANCHOR` literal `62ac160b`.

### `96-earlier-checks.mjs` -> `97-earlier-checks.mjs`

Header comment `:1-208` documents the design; constants: `OUT :210` (`qd96` -> `qd97`), `BRANCH :212` (`arch-wave-17`), per-phase `PXX_COPIED` lists `:213-233` (add `P96_COPIED = ["96-check.mjs","96-mutation.mjs","96-earlier-checks.mjs","96-01-PLAN.md","96-ROWS.md","96-RED-EVIDENCE.md","96-mutation-base.json","96-mutation-close.json","96-coverage-base.json","96-coverage-close.json","96-surface-base.json"]` and extend `COPIED`, `PHASE_PREFIX :235`, `SUBDIRECTORY :237`, `REPOSITORY :239`, `DIRECTORIES :223`, `LIBRARY :225` with `p96`), `SUBJECT :251`, `tableSubjects :261`, `judgeSubjects :264`, ledger rows built with `after(...)` `:273` / `rowWith :276`. Ports as-is: copy-and-run machinery, `judgeSubjects`, exit-handler cleanup, `--measure`. Changes: the ledger is re-measured on a clone of the 97 base (`--measure`); prediction rows name how the move changes earlier checks that read `LeafNeeds.ts`, `Remedies.ts`, signature fixture names or `check-house-style.mjs` rule counts (phase 96's `[react-free-write-side-self-test]` stays valid; adding `[signature-row-leaf]` changes house-style file/rule counts in any earlier ledger line that prints them); optional correction row `chore(97-08)` and reconcile `chore(97-18)` per the table.

### `96-01-PLAN.md` commit table -> `97-01-PLAN.md`

96's table is at `96-01-PLAN.md:157-` (header `| Plan | Subject | Paths (exactly) | Kind |`, rows like `| 03 | \`chore(96-03): add the phase check's shared modes\` | \`<D>96-check.mjs\`, \`<D>96-RED-EVIDENCE.md\` | required |`). `PHASE_COMMITS = tableOf(...)` (`96-check.mjs:253`) parses it, with `code` flag read from the Kind column ("required, code"). CONTEXT D-25 is the 97 table (about 33 rows, plans 01-18); copy it verbatim into `97-01-PLAN.md`. Changes vs 96: one code commit for the move (row 12, `refactor(97-12)!:` with the `!`; `planSubjectOf` already tolerates `!?`), two characterisation commits (09) and a standalone gate-rule commit (11) before it, plus the three optional review rows (D-00a-1).

### `96-ROWS.md` -> `97-ROWS.md`

Format: header prose, then rows `| <file> | <base title> | <fate> | <target or reason> |`, fates `open kept retargeted renamed moved deleted`; rule "the commit that first edits a file sets every one of that file's base titles"; second table for titles a commit adds; a cross-check section against runner counts (vitest/tstyche) at the base. 97's files: the D-16 list (6 `.test.ts`, 3 `.tst.ts`, `fixtureJudgement.ts` has no titles). Expected fates: the two renamed `.tst.ts` titles (D-17) are `renamed`; `LeafNeeds.test.ts`'s barrel row `retargeted`; the `ActedResult`-answer rows `retargeted`.

### `96-RED-EVIDENCE.md` -> `97-RED-EVIDENCE.md`

Format (`96-RED-EVIDENCE.md:1-30`): intro; `## Measurement: ...` table of counts at the base (api-surface 943, madge 244 files, vitest figures, house-style 655 files clean); `## Plan NN` headings; blocks `### <token>: <what>` with `- edit:`, `- command:`, `- exit:`, fenced first 3 lines, `- result: seen failing`; madge lines `- circular: <subject> <sha> <n> files, no cycle` appended at the end. Written only by `97-check.mjs variant`/`circular --record`. Port as-is; re-measure the base table for both core and devtools suites (core 2441 tests, per CONTEXT).

### `96-COMMITS.md` -> `97-COMMITS.md`

Per-code-commit block `## <subject>` / `- sha:` / `- typecheck | build | house-style | vitest | tstyche | api-surface | surface: exit N | figure` (`96-COMMITS.md:9-46`). Change: `vitest` runs both `--project core` and `--project devtools` (two lines, floors 95/90 are for coverage only), `react` suite line dropped unless touched; `surface` line compares built surface vs base (943 -> 946 expected; 96's "948 exports over 10 entries" figure is the surface-diff total, re-measure).

## Shared Patterns

- **Imports (AGENTS §1):** `import * as X from "effect/X"` namespaces; relative imports end in `.ts`; `import type` for type-only; cross-package imports are named from `@qadi/core`.
- **No new switch/`as`/`!`/`any`/`Effect.fnUntraced`:** row dispatch is a table indexed by an own-written tag (`LEAF_VERDICTS`, `ACTED_ROWS`), the third form in AGENTS §5a, exhaustive via `satisfies LeafVerdicts`.
- **Fixture judgement shape:** `Result.gen` + `readGuarded(["site"], ...)` + `requireResourceId` + `Result.mapError(...describeKeyRefusal)` (`SignatureHistory.ts:480-496`, `DecisionHistory.ts:380-400`): keep the body, change only the final value.
- **Docs:** one-line summary then the why; present-tense facts only, no phase/ADR ids in shipped source (D-00).
- **Per-commit proof:** `pnpm circular < /dev/null` from a clone at the commit's sha (D-26); record in `97-RED-EVIDENCE.md`.

## No Analog Found

None. Closest to new ground: `[signature-row-leaf]` is an allow-list inverse of 96's deny-list rule; and a two-package scorer has no 96 analog (96 measured one package), so its package dimension is new code.

## Metadata

**Analog search scope:** `packages/core/src`, `packages/devtools/src/model`, `scripts/`, phase 96 directory, `stryker*.mjs`.
**Pattern extraction date:** 2026-11-28
