# Phase 102: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | 102-REVIEW.md. A subject large enough to pass the 65,536-unit key bound (about two thousand 30-character permissions) runs uncached and uncoalesced and reports `miss`. Documented in the `QUESTION_KEY_BOUND`/`questionKeyParts` doc comments, the core changeset and the website (d561c028); BEH-QD-843/844 and ADR-QD-216 (d) already state it. Decided autonomously 2026-11-28: no new metric, because the refused path reporting the existing `miss` is a locked requirement and a metric would be new public surface. |
| WR-02 | warning | fixed | 102-REVIEW.md. A policy changed in place keeps its first key. Documented in the changeset and website next to the in-place sentence (5cc0e8ff); BEH-QD-842 and ADR-QD-216 (c) already state it. Decided autonomously 2026-11-28: policies stay immutable by contract, no freezing. |
| IN-01 | info | fixed | 102-REVIEW.md. `questionKey` goes through `questionKeyParts`, passing a memoised policy refusal through unchanged so existing tests hold (0e9f3a8b); mutation close re-recorded, four files at 100 (69543e63). `QuestionEncoder.value` kept: tests use it. |
| IN-02 | info | fixed | 102-REVIEW.md. `QuestionEncoder.rest` doc names the three joining commas (4ecc7b25). |
| IN-03 | info | fixed | 102-REVIEW.md. Two stale comments corrected (f91ca918). |
| IN-04 | info | fixed | 102-REVIEW.md. `no-node-builtin-import` skips block-comment lines, lists seven more built-ins, and self-checks with planted violations; multi-line specifiers noted as out of scope (c413f992). |
| IN-05 | info | skipped | 102-REVIEW.md. The double getter read happens only when the encoder throws; the answer is still a correct refusal, and a getter with side effects is outside the question contract. Decided autonomously 2026-11-28. |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
