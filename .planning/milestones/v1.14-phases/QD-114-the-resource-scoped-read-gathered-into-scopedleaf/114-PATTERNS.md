# Phase 114: The resource-scoped read, gathered into ScopedLeaf - Pattern Map

**Mapped:** 2026-12-02
**Files analyzed:** 9 (all spec/planning; no code)
**Analogs found:** 9 / 9, all from Phase 113's records plan (113-05) and close (113-06)

Analog paths are git-tracked spec and planning files (no gitignored mirrors involved).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `spec/decisions/227-<slug>.md` (new) | ADR, recorded "stay" decision | records | `spec/decisions/226-the-seeds-standing-and-the-registrys-subject-record-stay-two.md` | exact |
| `spec/decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md` (1.1 to 1.2) | dated note | records | `spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md` Rev 1.8 note (line 333) | exact |
| `spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md` (1.0 to 1.1) | dated note | records | same | exact |
| `spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md` (1.11 to 1.12) | dated note | records | same | exact |
| `spec/decisions/index.yaml` | index | records | ADR-QD-226 entry, lines 733-737 | exact |
| `spec/traceability.md` | ADR table row | records | line 701 (ADR-QD-226 row) | exact |
| `spec/README.md` | CCR row plus header revision | records | line 443 (CCR-QD-506 row) | exact |
| `114-01-PLAN.md` | plan | records | `.planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-05-PLAN.md` | role-match |
| `114-CLOSE.md` and optional `114-close.mjs` | close artifact | batch check | `113-CLOSE.md`, `113-close.mjs` | exact |

## Pattern Assignments

### ADR-QD-227 (copy the 226 skeleton)

**Analog:** ADR-226. Sections in order: `## Context`, `## Decision`, `## Evidence`, `## Alternatives rejected`, `## Consequences`, closing `_Related: ..._` line. Phase 114 may add `## What enforces it`, which ADRs 203, 211 and 189 carry, to hold CONTEXT D-12's Enforcement item.

Header block (ADR-226 lines 1-13), with 227 values:
```
# ADR-QD-227 — <title>

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-227                                                       |
> | Revision       | 1.0                                                                |
> | Effective Date | 2026-12-02                                                         |
> | Status         | Accepted — re-checks ADR-QD-203 item 6 and ADR-QD-211; ADR-QD-189 and ADR-QD-134 stand |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.0 (2026-12-02): accepted (ARCH-152, CCR-QD-507)                  |

---
```
Write the file with Revision 1.0 and a single history entry already set. Never run `spec-revise` on a new file.

Alternatives style (ADR-226 lines 120-134): `- **(i) <title>.** <reason>` bullets, one per D-11 (i) to (vi). Consequences are a `- ` list opening "No code, no export, no budget, no changeset and no coverage or mutation figure changes." Related line format (the 217 file's last line):
`_Related: [ADR-QD-039](./039-a-seed-is-not-an-authority.md) · ... · [CCR-QD-496](../README.md) · [INV-QD-022](../invariants.md#...)_`

Differences from 226: there is no probe or test. Evidence is the D-07 ledger quoted with file:line as re-verified at the base, then D-08 and the D-09 premises. The "decided at discuss, not by a probe" statement belongs in Decision.

Gate 10 (`check-adr-index`) needs three things: Document ID `QADI-ADR-227`, the `index.yaml` entry, and the file name matching.

### `spec/decisions/index.yaml` (append after line 737)

```yaml
  - id: "ADR-QD-226"
    file: "226-the-seeds-standing-and-the-registrys-subject-record-stay-two.md"
    title: "The seed's standing and the registry's subject record stay two"
    status: "Accepted — re-checks ADR-QD-217(c)"
```
Add an identical-shape entry for ADR-QD-227. Its `status` must equal the ADR's Status text after "Accepted". Note that existing statuses use an em dash.

### Dated notes on 203, 211 and 189

**Model:** ADR-217 line 333 (blockquote after the last existing note, before the `---` and `_Related_`):
```
> **Amended 2026-12-02 (ADR-QD-226, CCR-QD-506).** (c)'s split re-checked against the record in
> [ADR-QD-226](./226-the-seeds-standing-and-the-registrys-subject-record-stay-two.md) and kept; ...
```
The history entry it paired with (217 Change History): `1.8 (2026-12-02): dated note: (c)'s split re-checked and kept (CCR-QD-506)`.

Phase 114 note texts follow CONTEXT D-13. Open each as `> **Note (2026-12-02, ADR-QD-227, CCR-QD-507).**`, which matches 203's own style at line 326 (`> **Note (2026-11-29, ADR-QD-211, CCR-QD-490).**`).

Placement per file (`grep -n` results):
- ADR-203: under the bullet at line 324, "Reopening the routing needs a new measurement", beside the existing 2026-11-29 note at line 326. The note goes after that one, in the Consequences section.
- ADR-211: heading `### \`requireResourceId\` takes the naming fact, and \`readScoped\` loses \`relation\`` at line 85. Insert the note at the end of that subsection, before the next `###` at line 112.
- ADR-189: decision 3, "The lookups and the answer rule are shared", at line 72, in `## Decision` (lines 53-139). Put the note after that list item or at the end of the Decision section.

Status lines: ADR-203 (line 10) already carries an "amended 2026-11-29" clause in Status. Do not rewrite it. The notes are history-only, as in 217. Do not change decision text.

### Revision bump mechanics (`scripts/spec-revise.mjs`)

Regexes (script lines 27-28): `^> \| Revision\s+\| (\d+\.\d+)\s*\|$` and `^> \| Change History \| (\d+\.\d+) \(`. The script bumps the minor version, writes it to the Revision cell padded to its original width, and prepends `N.M (date): <entry><br>` to the Change History cell. It refuses a doc whose Revision differs from its newest entry. It does not touch the body, so insert the dated note by hand.

Commands, one per document, from the repo root:
```
node scripts/spec-revise.mjs spec/decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md "dated note under the reopening rule: the gather into ScopedLeaf.ts was considered and rejected; the routing is not reopened (ADR-QD-227, CCR-QD-507)" --date 2026-12-02     # 1.1 -> 1.2
node scripts/spec-revise.mjs spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md "dated note: ..." --date 2026-12-02                                # 1.0 -> 1.1
node scripts/spec-revise.mjs spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md "dated note: ..." --date 2026-12-02   # 1.11 -> 1.12
node scripts/spec-revise.mjs spec/README.md "CCR-QD-507 row ..." --date 2026-12-02                                                               # 1.498 -> 1.499
node scripts/spec-revise.mjs spec/traceability.md "ADR-QD-227 row ..." --date 2026-12-02                                                          # 1.396 -> 1.397
node scripts/spec-revise.mjs --check
```
Current state: README Revision 1.498 (header line 7), traceability newest entry 1.396. Verify the traceability Revision cell before running: it is a long line (13), and the script requires Revision to equal the newest entry. The README header's "Effective Date" says 2026-11-08 and is not touched by the script. 113-05 left it alone.

Check that `spec:verify`/gate behaviour does not require anything else for these files. Run `--check` after all bumps.

### `spec/traceability.md` ADR row

Model (line 701), format `| [ADR-QD-NNN](decisions/<file>) | <summary, ending "re-checks ADR-QD-217(c)"> | <BEH/INV links> | ... |`. Fetch the whole row with `sed -n 701p spec/traceability.md` for the remaining columns. For 227 there is no BEH, INV or test, so name the ADRs it cites and leave the trailing cells as the table's no-test convention (check a row with no BEH to see what fills them). No test row.

### `spec/README.md` CCR-QD-507 row

Model: line 443, `| CCR-QD-506 | 2026-12-02 | \`spec/README.md\` (this row, opened with ARCH-151 ...), \`spec/decisions/226-...md\` Rev 1.5 (...), ... Opened with ARCH-151; completed with .... Reserved: ARCH-151, ADR-QD-226, CCR-QD-506, BEH-QD-868 to BEH-QD-872 and INV-QD-459 and INV-QD-460. Unused: ...`

Per CONTEXT D-14, the 507 row ends:
`Reserved: ARCH-152, ADR-QD-227, CCR-QD-507, BEH-QD-873 to BEH-QD-877 and INV-QD-461 and INV-QD-462. Unused: BEH-QD-873, BEH-QD-874, BEH-QD-875, BEH-QD-876, BEH-QD-877, INV-QD-461, INV-QD-462`
(113's close text: "Unused: BEH-QD-868, BEH-QD-869, BEH-QD-870, BEH-QD-871, BEH-QD-872, INV-QD-459, INV-QD-460".) The row lists each touched file with its revision: 227 Rev 1.0, 203 Rev 1.2, 211 Rev 1.1, 189 Rev 1.12, `index.yaml`, `traceability.md`. Insert it after the row at line 443. Land ADR-227 and the CCR row in one commit, because the verifier refuses a cited, unregistered CCR (113-05 WX-02 ordering). 113-05 is the model for that. The "Document History" entry in CONTEXT D-14 is this row plus the header bump. Check whether a separate Document History table exists with `grep -n "Document History" spec/README.md`.

### Plan 114-01 (model: 113-05-PLAN.md)

Frontmatter shape (113-05 lines 1-15): `phase`, `plan: 01`, `type: execute`, `wave: 1`, `depends_on: []`, `files_modified:` (list the seven spec files), `autonomous: true`, `requirements: [SCOPE-01, SCOPE-03, WX-02, WX-07]`, then `estimate`, `must_haves: truths:, prohibitions: (statement/status/flagged), assumptions:`. Prohibition to copy and adapt: "MUST NOT change any file under `packages/`, `scripts`, `AGENTS.md`, `.changeset`, `stryker*.mjs`, `spec/overview.md`, `spec/behaviors`, `spec/invariants.md`". Task blocks are `<task type="auto"> <files>..</files> <action>..</action> <verify><automated>..</automated><fails_when>..</fails_when></verify>`. Use `< /dev/null` and `/usr/bin/grep` in verify commands. State "no bench" explicitly. There is no probe gate (unlike 113-05's `branch` read).

### `114-CLOSE.md` and `114-close.mjs`

Model: `113-CLOSE.md` (head: `phase_base: <sha>`, check list, a package diff line, a `## check:pr` section quoting the exit code and "18 of 19 steps ran"). `113-close.mjs`: pure check functions returning null or a reason, `--self-test`, output `ok <check>` or `FAIL <check> <reason>`, constants `TRAILER`, `BARRED_PATH`, `BARRED_ITER`.

Phase 114 deltas:
- Trailer constant. CONTEXT D-04 says `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, as in 113. The session system-reminder says Sonnet 5.5; the owner's rule governs, so confirm with the orchestrator.
- `phase_base` is the parent of the first 114 plan commit. It cannot come from a PROBE file.
- Drop the branch, verdict and probe checks. Keep `trailers`, `paths`, `empty`, `reservation` (expect `{ CCR: 507, ADR: 227, BEH: 877, INV: 462 }`), and `houseStyle`.
- Core check: `empty(git diff --name-only <base> -- packages scripts AGENTS.md .changeset 'stryker*.mjs' spec/overview.md spec/behaviors spec/invariants.md)`. Evidence is the empty diff.
- Quote `pnpm check:pr < /dev/null` gate 10, 11, 12, 13 lines and "No circular dependency found".
- A close script is optional, since the work is one diff. A plain CLOSE.md with the empty diff and the check:pr lines satisfies D-15 step 6.

## D-07 re-verification greps (current lines at HEAD `de5b290d`)

Run from `/Users/mohammadalmechkor/Projects/Perso/qadi`. Observed line numbers are given as expected output. Line drift alone is not a stop. Rows marked CORRECTION differ from CONTEXT.

1. Predicate and id helpers, definitions and every caller:
```
/usr/bin/grep -n "isResourceScoped\|scopedResourceIdOf\|requireResourceId" packages/core/src/*.ts
```
Expected non-comment lines: `ScopedLeaf.ts:53` (`isResourceScoped = ... leaf.scope !== "Any"`), `ScopedLeaf.ts:75-78` (`scopedResourceIdOf`), `ScopedLeaf.ts:94,100,106` (three `requireResourceId` overloads) with the body at `:112`; `PortAccess.ts:55` (import), `:312` and `:322` (`resourceScoped: isResourceScoped`), `:375` (`readScoped` calls `requireResourceId(RESOURCE_SCOPED, resourceId, d, leaf)`); `DecisionHistory.ts:51` (import), `:216` (`scopedResourceIdOf`), `:480` (`requireResourceId(members, query.resourceId, decisionHistoryPort, members)`); `SignatureHistory.ts:56`, `:183`, `:512`.
**CORRECTION:** `Explanation.ts:27` (import) and `:554` (`!isResourceScoped(leaf)`) is a fourth reader of `isResourceScoped` that CONTEXT's ledger omits. It does not change the verdict (one predicate, still one home). Add it to ADR-227's Evidence.

2. Live read and scoped call:
```
/usr/bin/grep -n "const readScoped\|const scopedCall\|readScoped(" packages/core/src/PortAccess.ts
```
Expected: `scopedCall` at 307 (`const scopedCall: { readonly [K in ScopedPort]: ScopedCall<K> } = {`), `readScoped` defined at 359 (`const readScoped = <K extends ScopedPort>(`) and called at 597 (acted), 643 (relationship), 653 (signature). "Written once" check: the `const readScoped` definition count must be exactly 1.

3. The span ternaries and literals:
```
/usr/bin/grep -n 'query.resourceId === undefined ? "Any" : "Resource"\|Schema.Literals(\["Any", "Resource"\])' packages/core/src/DecisionHistory.ts packages/core/src/SignatureHistory.ts
/usr/bin/grep -n 'scope: "Resource"' packages/core/src/PortAccess.ts
```
Expected: `DecisionHistory.ts:165` (Literals) and `:183` (ternary); `SignatureHistory.ts:123` and `:142`; `PortAccess.ts:327` (`RESOURCE_SCOPED = { scope: "Resource" } as const`) and `:379` (readScoped's span override).

4. Narrowing guard and its production reader:
```
/usr/bin/grep -n "AnyActedLeaf" packages/core/src/PortAccess.ts packages/core/src/Predicate.ts
```
Expected: `PortAccess.ts:573` (type), `:576` (guard, `leaf.scope === "Any"`); `Predicate.ts:38` (import), `:484` (`isAnyActedLeaf(leaf)`). CONTEXT also cites `:39, 409`, so the output can show type uses in `Predicate.ts` near those lines.

5. Fixture judgements and lookups:
```
/usr/bin/grep -n "export const actedOutcomeFromEvents\|export const signatureOutcomeFromSignatures\|const actedLookup\|const signatureLookup" packages/core/src/DecisionHistory.ts packages/core/src/SignatureHistory.ts
```
Expected: `DecisionHistory.ts:391` (`actedLookup`, module-private) and `:454` (judgement); `SignatureHistory.ts:408` (`signatureLookup`) and `:492` (judgement). Judgement bodies call `requireResourceId` at `DecisionHistory.ts:480` and `SignatureHistory.ts:512`. Public exports: `/usr/bin/grep -n "actedOutcomeFromEvents\|signatureOutcomeFromSignatures" packages/core/src/index.ts` (expected 84 and 572). Third-judgement check: no `export const .*OutcomeFrom` in `RelationshipResolver.ts`.

6. Per-port scoped name, one per scoped port:
```
/usr/bin/grep -n "leafName" packages/core/src/*.ts
```
Expected: `PortDescription.ts:167` (type), `DecisionHistory.ts:343` and `:473`, `SignatureHistory.ts:347`, `RelationshipResolver.ts:374`, `ScopedLeaf.ts:113`. Relationship id reader: `/usr/bin/grep -n "resourceIdOf" packages/core/src/RelationshipResolver.ts` (CONTEXT says `:236`; not re-read here).

7. `ScopedLeaf.ts` is a leaf. Its imports (lines 28-34) are `effect/Result`, `effect/Schema`, `./Errors.ts`, type `./Identity.ts`, type `./PortDescription.ts`, `./Resource.ts` and type `./Resource.ts`. No port module, no `Ports.ts`, no `LeafNeeds.ts`:
```
/usr/bin/grep -n "^import" packages/core/src/ScopedLeaf.ts
/usr/bin/grep -c "DecisionHistory\|SignatureHistory\|RelationshipResolver\|PortAccess\|LeafNeeds\|Ports" packages/core/src/ScopedLeaf.ts   # also hits comments; read the import lines
```
Stop condition: any import of a port module in `ScopedLeaf.ts`.
Importers (`/usr/bin/grep -ln "ScopedLeaf.ts" packages/core/src/*.ts`): `DecisionHistory.ts`, `Explanation.ts`, `PortAccess.ts`, `PortDescription.ts`, `SignatureHistory.ts`, `Walk.ts`. **CORRECTION:** CONTEXT lists four importers; `PortDescription.ts` and `Walk.ts` also match. Their hits may be comments or type imports, so check with `/usr/bin/grep -n "ScopedLeaf.ts" packages/core/src/PortDescription.ts packages/core/src/Walk.ts` (Walk.ts:684 is a doc comment) and note the real import set in the summary. Port-module value imports: `DecisionHistory.ts:51` and `SignatureHistory.ts:56`. `RelationshipResolver.ts` does not match `ScopedLeaf.ts` at all, so it does not import the leaf module. CONTEXT's "port modules value-import ScopedLeaf.ts" holds for two of the three. Reword in ADR-227 and keep the cycle argument (D-09 d), which rests on `DecisionHistory.ts` and `SignatureHistory.ts`.

8. Cycle chain (D-09 d): `/usr/bin/grep -n "ACTED_ROWS" packages/core/src/LeafNeeds.ts` shows `LeafNeeds.ts:24` (`import { ACTED_ROWS } from "./DecisionHistory.ts"`) and uses at `:454-455`. At the close, quote `pnpm circular` output from `check:pr`.

9. Agreement tests (titles are wrapped with `\` line continuations, so grep the second line):
```
/usr/bin/grep -n "askActed over the fixture layer" packages/core/test/DecisionHistory.test.ts      # 339 (title starts 338)
/usr/bin/grep -n "answers as" packages/core/test/SignatureHistory.test.ts                          # 467 (title starts 466-467)
/usr/bin/grep -n "^describe" packages/core/test/LeafRowAgreement.test.ts                           # 292 (signature), 346 (acted)
/usr/bin/grep -n "isAnyActedLeaf is the negation" packages/core/test/ClosedUnionReaders.test.ts    # 277
```
CONTEXT cites `DecisionHistory.test.ts:337`, `SignatureHistory.test.ts:466`, and `LeafRowAgreement.test.ts:292-386`; each is 1 to 2 lines earlier than the grep match of the title's continuation line, which is only drift.

## Shared patterns

- **Staging and commits:** stage by path name only, never `-A`. Do not stage `.planning/config.json`, `*.iter*.md`, `.planning/milestones/**`, `.agents/`, `.codex/`. One trailer per commit (113-close.mjs `trailers` check).
- **Ordering:** ADR-227 file, `index.yaml`, the traceability ADR row and the CCR-QD-507 row land together (113-05 WX-02). The three dated notes plus `spec-revise` bumps may be separate commits.
- **Gates quoted in the summary:** 10 (`check-adr-index`), 11 (`check-dod-table`), 12 (`check-devtools-claims`), 13 (`check-api-surface`), and `pnpm circular`, all from `pnpm check:pr < /dev/null`.
- **Doc-comment/prose shape (AGENTS.md):** lead with the one-line summary of what the export does; put history and ADR citations after it.

## No Analog Found

None. A recorded-rejection ADR with no code and no test has exactly one precedent, ADR-226 (but 226 had a probe test, which 227 lacks).

## Metadata

**Analog search scope:** `spec/decisions`, `spec/README.md`, `spec/traceability.md`, `scripts/spec-revise.mjs`, `.planning/phases/QD-113-*`, `packages/core/src` and `packages/core/test` (read-only greps).
**Pattern extraction date:** 2026-12-02
