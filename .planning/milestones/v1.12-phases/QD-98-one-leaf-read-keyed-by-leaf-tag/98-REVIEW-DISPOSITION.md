---
phase: 98
review: 98-REVIEW.md
findings:
  - id: WR-01
    iteration: 1
    severity: warning
    disposition: fixed
    title: "readLeaf's compile-time refusal of the translator does not hold for a union-typed leaf"
  - id: WR-02
    iteration: 1
    severity: warning
    disposition: fixed
    title: "BEH-QD-827 requires every usable-id or Any row to answer as a string name does, but the pinned table says otherwise for a symbol name on the acted port"
  - id: WR-03
    iteration: 1
    severity: warning
    disposition: fixed
    title: "BEH-QD-826 says the name is read only when the id is missing, but the acted judgement reads it on a site refusal too"
  - id: WR-04
    iteration: 1
    severity: warning
    disposition: fixed
    title: "Four of the nine budgeted negative pins fail on arity, not on the loose strings their titles name"
  - id: IN-01
    iteration: 1
    severity: info
    disposition: fixed
    title: "Doc comments, a bench comment and two gate fixtures still name the five deleted reads"
  - id: IN-02
    iteration: 1
    severity: info
    disposition: skipped
    title: "Test titles and row names still name the deleted reads"
  - id: IN-03
    iteration: 1
    severity: info
    disposition: fixed
    title: "AGENTS.md section 5 and Walk.ts get two details of the port reads wrong"
  - id: IN-04
    iteration: 1
    severity: info
    disposition: fixed
    title: "The traceability Source cell for BEH-QD-824 still names askSignature"
  - id: IN-05
    iteration: 1
    severity: info
    disposition: fixed
    title: "Three public descriptions gain a leafName member, and its type cannot be named"
  - id: IN-06
    iteration: 1
    severity: info
    disposition: fixed
    title: "The acted judgement re-reads leaf.event unguarded after a guarded read of it failed (pre-existing)"
  - id: IN-07
    iteration: 1
    severity: info
    disposition: fixed
    title: "BEH-QD-830's encode direction for a body without relation is not pinned in @qadi/http"
  - id: IN-08
    iteration: 1
    severity: info
    disposition: fixed
    title: "The install-gate pin cannot tell an optional key from a required string | undefined"
  - id: IN-09
    iteration: 1
    severity: info
    disposition: fixed
    title: "The example app still tells readers about readAttribute (outside the listed scope)"
  - id: WR-01
    iteration: 2
    severity: warning
    disposition: fixed
    title: "AdmittedBy<L> still admits the translator for a leaf type whose _tag is a union"
  - id: IN-01
    iteration: 2
    severity: info
    disposition: fixed
    title: "The normative readLeaf listings still show the interpreter type the WR-01 fix replaced"
  - id: IN-02
    iteration: 2
    severity: info
    disposition: fixed
    title: "Three places still say every LEAF_READS entry is an Effect.fn (the remainder of iteration 1's IN-03)"
  - id: IN-03
    iteration: 2
    severity: info
    disposition: fixed
    title: "BEH-QD-830 and INV-QD-442 describe the install gate as it was before IN-08, and name neither new test file"
  - id: IN-04
    iteration: 2
    severity: info
    disposition: fixed
    title: "Two budgeted negative pins in PortAccess.tst.ts are the same check, and the loose-strings pins no longer test anything port-specific"
  - id: IN-05
    iteration: 2
    severity: info
    disposition: partial
    title: "The two fixture judgements name a throwing leaf getter differently, and the acted one can drop a site refusal"
  - id: IN-06
    iteration: 2
    severity: info
    disposition: fixed
    title: "MissingResourceIdBody.test.ts copies httpApiStatusOf from QadiHttpError.test.ts"
  - id: IN-07
    iteration: 2
    severity: info
    disposition: partial
    title: "The defect table's tag field in PortAccess.test.ts is never read"
  - id: IN-01
    iteration: 3
    severity: info
    disposition: fixed
    title: "ActedLeafEvent.test.ts, its traceability row and INV-QD-442 still describe the read order from before 57f07230"
  - id: IN-02
    iteration: 3
    severity: info
    disposition: fixed
    title: "ActedLeafEvent.test.ts's at every scope and site covers 5 of the 8 scope and site pairs"
open: 0
---

# Phase 98 — Review disposition

The review ran three passes under `--fix --all --auto`, the cap.
- Iteration 1 found 0 critical, 4 warning and 9 info. Twelve were fixed in 14 commits and one was skipped.
- Iteration 2 found 0/1/7. All eight were fixed in 9 commits, two of them with a part not applied, for a stated reason.
- Iteration 3 found 0/0/2. Both were fixed in 2 commits.

No finding is open. All of this was decided autonomously on 2026-11-29 under the owner's rule (the most complete and clean fix,
not the simplest), so `--all` put the info findings in scope.

In iteration 1 the orchestrator directed that the fixes the phase judges then refused land as review fixes too, and that the
judges be corrected afterwards, each to its own documented rule. No judge or ledger was edited by a fix. No title of the eleven
ledgered test files was added, renamed or deleted, and the new test files are new files. The iteration backups
(`98-REVIEW.iterN.md`, `98-REVIEW-FIX.iterN.md`) stay untracked, since the loop ended at the cap rather than on a clean pass.

| Iter | Finding | Severity | Disposition | Source |
|------|---------|----------|-------------|--------|
| 1 | WR-01 | warning | fixed | `cd2bc80c`: `readLeaf`'s interpreter is admitted only where every member of a union leaf admits it. `cfb3b402` adds the union pins (`LeafReadUnion.tst.ts`) and the AGENTS.md and budget rows for them. Seen failing: at the old type, tstyche failed the negative pin. Completed by iteration 2's WR-01. |
| 1 | WR-02 | warning | fixed | `2c09ad24`: BEH-QD-827's second requirement is restated in place to say what a usable-id or `Any` row answers for a name its port's key refuses, as the pinned table has it. |
| 1 | WR-03 | warning | fixed | `6fbd7492`: BEH-QD-826's MUST, the `ScopedName` doc comment and ADR-QD-134's note say that the acted judgement's site refusal reads the leaf's name too. |
| 1 | WR-04 | warning | fixed | `f750cf1f`: the four arity-blind negative pins pass `readLeaf`'s four arguments with only the leaf wrong. Seen failing: with `readLeaf` loosened to accept the leaf or any string, the four pins fail. |
| 1 | IN-01 | info | fixed | `9f99a961` names the leaf reads that exist in the files with an allowance, the gate fixtures and the example. `74abd7c3` names `readLeaf` in the doc comments of the seven held source files. Comments only. |
| 1 | IN-02 | info | skipped | Skipped by direction. The titles are ledgered, and BEH-QD-829 keeps them on purpose ("each keeping its title"), quoted by the spec rows. |
| 1 | IN-03 | info | fixed | `b75f88a8` makes the `Walk.ts` comment and BEH-QD-829's second requirement say the attribute entry is a plain function and the id check is `requireResourceId`. `1be3077c` corrects AGENTS.md section 5. Completed by iteration 2's IN-02. |
| 1 | IN-04 | info | fixed | `04184994`: BEH-QD-824's traceability Source names `LEAF_READS`'s `HasSignature` entry, through `readLeaf`. |
| 1 | IN-05 | info | fixed | `a83d9536`: ADR-QD-211 and the changeset say that three exported port descriptions gain a callable `leafName`. |
| 1 | IN-06 | info | fixed | `b49a354c`: the acted judgement reads the leaf's event once, guarded (`ActedLeafEvent.test.ts`). Seen failing: at the old code the row threw `Error: boom`. |
| 1 | IN-07 | info | fixed | `1a234e34`: `MissingResourceIdBody.test.ts` pins the http body of a `MissingResourceId` without a relation, a 500 of its tag alone. Seen failing: with `relation` made a required key, the row failed. |
| 1 | IN-08 | info | fixed | `bddab8b6`: the install gate's packed consumer compiles `new MissingResourceId({})`, proving the relation key may be absent. Seen failing: with the required-key variant, gate 14 exited 1 with TS2741 on that line only. |
| 1 | IN-09 | info | fixed | `9f99a961`: the example app's heading and comments name the attribute read, `readLeaf`'s `HasAttribute` entry. |
| 2 | WR-01 | warning | fixed | `b1bd7a37`: `AdmittedBy<L>` refuses the translator for a leaf whose `_tag` may be one that refuses it (`RefusedByTag`), with two pins in `LeafReadUnion.tst.ts`. Seen failing: at the old type, tstyche failed only the new negative pin. |
| 2 | IN-01 | info | fixed | `e3a03dce` shows `readLeaf`'s `AdmittedBy` interpreter in the spec listings and pins the union rule there. `7aacc2d5` names every enforcing test in ADR-QD-211's enforcement list. |
| 2 | IN-02 | info | fixed | `19e1daf1`: AGENTS.md, the house-style comment, BEH-QD-829 (an Amended block) and ADR-QD-211 say that only the scoped and custom leaf reads are their port's own `Effect.fn`. |
| 2 | IN-03 | info | fixed | `8cf395c7` makes BEH-QD-830 and INV-QD-442 state the install gate's absent-key probe and name the two new pinning test files. `7aacc2d5` names the probe in ADR-QD-211's enforcement list. |
| 2 | IN-04 | info | fixed | `9d3cd2ab`: the signature read's loose-string pin refuses the leaf's own tag, so the two pins are no longer one check. Seen failing: with the leaf widened to any `Has`-prefixed tag, the new pin was the only one to fail. |
| 2 | IN-05 | info | partial | `57f07230`: each judgement reads the leaf's members guarded before its site, naming the member that throws (`FixtureJudgementLeaf.test.ts`). Seen failing: at the old code, 3 of the new file's 4 tests failed. Not applied: keeping both refusals when the site and the event both throw. The request needs the leaf, so an unreadable leaf refuses first and the site is never read, which the new file pins. |
| 2 | IN-06 | info | fixed | `876b7e60`: one shared http test helper (`fixtures/httpApiStatus.ts`) reads a wire schema's status for both tests. Only the import lines and the helper moved. |
| 2 | IN-07 | info | partial | `6f6f7d88`: the defect table's unread `tag` field is dropped, and it is called the per-port table in the spec, the matrix and the ADR. Not applied: a `HasNotActed` row. It would read the same `LEAF_READS` entry as `HasActed`, whose row pins that mapping, so it would state no new fact. |
| 3 | IN-01 | info | fixed | `0a888e3c`: `ActedLeafEvent.test.ts`'s header, its traceability row and INV-QD-442's Enforcement describe the read order the code has. The leaf's members come first and are guarded. Wording only, in place. |
| 3 | IN-02 | info | fixed | `67e74693`: the event test's rows are `SCOPES` × `SITE_NAMES`, all 8 scope and site pairs, as its title says. Seen failing: with the event read left unguarded only at a numeric resource id, the new test fails and the old 5-pair test passes. |

## Orchestrator findings outside the reviewed scope

- **(a) The judge correction before the mutation close: three defects, in its own table row.** `6b198ae1` is
  `chore(98-18): correct the phase judges before the mutation close`.
  - `98-mutation.mjs`'s static Ignored-counterpart rule refused the 12 static `RuntimeError` mutants that Stryker reports
    "outside of a test run". They are now held as `runtimeErrorMutants`, and a `RuntimeError` with another reason still fails.
  - `proof --record` judged the ledger without the block it was writing.
  - `LAYOUT_ROOTS` lacked `features/`.

  Each was seen failing before and passing after, with no `EQUIVALENT` entry added.
- **(b) The earlier-phase reconcile.** `51c24b34` (`chore(98-19): reconcile the earlier-phase ledger with the landed commits`)
  corrected 13 rows of `98-earlier-checks.mjs` to what the keyed and behaviours commits actually print. Plan 06 had measured them
  from stand-in plants. No expectation was widened and no row was dropped.
- **(c) The judge correction after the review.** In `51d4ffb3` (`chore(98-19): correct a phase judge after the review`), each
  judge that refused a review fix was corrected to the rule its own doc states, and no wider. Each change was seen failing on a
  scratch clone with this disposition planted, and passing after.
  - `unchanged`: a held file with no allowance may change only through review fixes this table names, and the bench file never.
    It had refused the seven files of `74abd7c3`.
  - `net-held`: a named review fix may change a held ledger file whose titles it leaves as they were. It had refused
    `f750cf1f`, `9d3cd2ab` and `876b7e60`.
  - `rows`: a file that is new since phase_base, created and changed only by named review fixes, gains its titles with no row.
    It had refused the 14 titles of the four new test files. A file phase_base holds is still refused a gained title.
  - `typing --variant`: it reads the variant at the keyed landing, which is what the typing gate passed. HEAD's pins are held
    by tstyche and the not-callable budget.
  - `98-earlier-checks.mjs`: it keys the moves of four review fixes on their exact subjects, measured on the landed commits.
    - `cfb3b402` and `1be3077c` move the AGENTS.md counts.
    - `74abd7c3` adds seven files to Phase 97's `unchanged`.
    - `19e1daf1` adds one Amended-block reason to the records checks of Phases 94, 96 and 97. The block has the plan-16 blocks'
      shape.
- **(d) The madge row and the measures row.** Seventeen review fixes touch `packages/`: `cd2bc80c`, `6fbd7492`, `9f99a961`,
  `b75f88a8`, `cfb3b402`, `f750cf1f`, `74abd7c3`, `b49a354c`, `1a234e34`, `b1bd7a37`, `19e1daf1`, `9d3cd2ab`, `57f07230`,
  `876b7e60`, `6f6f7d88`, `0a888e3c` and `67e74693`. Each madge verdict was read from a clone of its own sha (244 files, no
  cycle) and recorded in `5d218891` (`docs(98-19): record the review fixes' madge verdicts`).

  The mutation and coverage measures are re-taken in `98-REVIEW-MEASURES.md`, recorded in `b148f32c`
  (`docs(98-19): record the measures re-taken after the review`). No score and no coverage fell. Two mutants survive on lines
  `57f07230` added, in both groups: `DecisionHistory.ts:457` and `SignatureHistory.ts:492`, each a StringLiteral of the guarded
  copy's `_tag` → `""`. The orchestrator decided that they are runtime-equivalent:
  - nothing reads the copy's `_tag` at runtime (the asks read only the members, `leafName` reads the name, and no error carries
    the copy);
  - only the type forces the literal;
  - no test can observe it.

  So they are named in the measures and `98-mutation.mjs` is not edited. The clean fix cannot land after the review: build the
  guarded copy without restating `_tag`. It is carried to the next phase's small finds.
- **(e) The review lands the fixes the judges then refused.** The orchestrator directed this in iteration 1, decided
  autonomously. A phase judge serves the library and does not keep a library fix out. So the judges were corrected afterwards in
  (c), each to its own documented rule, and none was widened beyond what the real commits need.

The review fixes are proven by `pnpm check:pr` at HEAD.
