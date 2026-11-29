# Phase 101: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | 101-REVIEW.md. `not(rules([denyWhen(U), permitWhen(P)]))` newly allows while U has no answer. The design stays (D-23, ADR-QD-020: `not(...)` reads a denial as established); the core changeset now names the new allow path and `UndeterminedDeny.test.ts` pins it under all three combinings through `evaluate` and `toPredicate` (9a92f5f7). Making "unknown" propagate through `not(...)` was rejected for this phase: it changes Walk, Predicate and Explanation semantics past the owner's F1 ruling. Decided autonomously 2026-11-27; surfaced to the owner. |
| WR-02 | warning | fixed | 101-REVIEW.md. Composite matchers (`fieldMatch`, `someMatch`, `everyMatch`, `size`) still read an inner absent reference as "does not hold" (D-08-b, out of scope). Now stated in ADR-QD-214 Rev 1.2 Consequences, the core changeset, the upgrade guide (ee7e3671) and INV-QD-446 (invariants Rev 1.239). Not covered by any later v1.13 phase. Decided autonomously 2026-11-27. |
| WR-03 | warning | fixed | 101-REVIEW.md. `diffTraces` and the oracle read the mark only on denials (30f86bc7); `TraceSchema` refuses an allowing node that carries the mark, as a typed `Malformed` (5d920223). |
| IN-01 | info | skipped | 101-REVIEW.md. By design: under PermitOverrides a table is marked even when a determined Deny row applies; that refuses more, never less, and the translation agrees. Decided autonomously 2026-11-27. |
| IN-02 | info | fixed | 101-REVIEW.md. `SinkCodec.ts` comments name versions 2 and 3 (9b435309). |
| IN-03 | info | skipped | 101-REVIEW.md. By design: `PolicyTree` and `renderTrace` render independently, and each reads the field. Decided autonomously 2026-11-27. |
| IN-04 | info | fixed | 101-REVIEW.md. `isUndetermined` renamed `LEAF_UNDETERMINED` (bf3d6e5b). |
| IN-05 | info | fixed | 101-REVIEW.md. The changeset and upgrade guide name the `DecisionWire` / `encodeDecision` field (2197c471). |
| IN-06 | info | fixed | 101-REVIEW.md. ADR-QD-214 (g) names the shared `RenderablePredicate.ts` guard, so `@qadi/predicate-sql` refuses the same shape (ee7e3671). |
| IN-07 | info | fixed | 101-REVIEW.md. The redundant `as const` in `Walk.ts`'s `Labeled` arm is gone (d3730c89). |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
