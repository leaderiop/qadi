---
phase: 92
review: 92-REVIEW.md
findings:
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "The spec said the fold is the precedence's first clause and the rule is stated in three places; the code decides supplied-wins in joinQuestions"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "\"Cannot be written / does not compile\" was stronger than the type pin delivers for RegistryRead.Failed"
  - id: IN-01
    severity: info
    disposition: fixed
    title: "A test title no longer described its body"
  - id: IN-02
    severity: info
    disposition: fixed
    title: "The JoinSources doc comment listed a precedence between two cases that cannot coexist"
open: 0
---

# Phase 92 — Review disposition

Findings from the first `92-REVIEW.md` pass (kept as `92-REVIEW.iter2.md` until cleanup; the converged re-review is
`status: clean`, 0/0/0). All decided autonomously 2026-11-27 under the owner's rule (the most complete and clean fix,
not the simplest), so `--all` put the info findings in scope too.

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | `bec99a42`: ADR-QD-205, INV-QD-430, the INV-QD-358 amendment and Source, BEH-QD-797 and the INV-QD-430 traceability row say supplied-wins is `joinQuestions`' own branch on `supplied`, `joinSourcesOf` only fixes the flag so the store key stays stable, and `Read`/`Failed`/`Unhanded` are exclusive variants with no order. INV-QD-430 keeps its linked title; its body names four clauses, each with one home. |
| WR-02 | warning | fixed | `9acde650`: ADR-QD-205, the ADR-QD-162 and ADR-QD-169 notes, INV-QD-429, BEH-QD-796's Pinned by and the traceability rows state a fresh `Failed` literal carrying `instances` is refused at compile time, the union has no member holding both, and a non-fresh value is assignable and still fails closed. New `Gates.test.ts` row feeds a forged non-fresh `Failed` (no cast) through the join: `Failed` view, `instances` `[]`, every `asking` undefined. Seen failing on scratch variant `v92r1` (`b040bbb3`, `92-RED-EVIDENCE.md` "Review fix 1"). Pins, titles and `NOT_CALLABLE_PIN_BUDGET` unchanged. |
| IN-01 | info | fixed | `82380447`: the two titles renamed to what they exercise; `92-check.mjs rows` gained a `renamed` fate with four self-test rows (self-test 468); `92-ROWS.md` records both renames and the added row (12 base titles, 13 at HEAD). |
| IN-02 | info | fixed | `301bfc16`: the `JoinSources` comment follows `fromAsked`'s own statement; comment-only, no executable line changed. |

Spec edits in the fix round were made in place within this phase's unreleased revisions (CCR-QD-484); no further
`spec-revise.mjs` bumps, so `92-check.mjs records --close` and `92-check.mjs close` hold (43 checks pass after the last
fix commit). The comment-only source change creates or removes no mutant; the new runtime row would kill a mutant making
the `Failed` arm read `instances`, which the golden never builds. Stryker was not re-run.
