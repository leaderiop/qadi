# Phase 100: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| IN-01 | info | deferred | 100-REVIEW.md. Stale `readScoped` comment in `PortAccess.ts`; that file belongs to milestone v1.12 (arch-wave-17) and ADR-QD-213 (e) defers the edit there. Decided autonomously 2026-11-27. |
| IN-02 | info | deferred | 100-REVIEW.md. The out-of-union value list is repeated across core and devtools tests; a devtools test cannot import `packages/core/test/helpers.ts` (out of the package's exports, AGENTS.md §9), so sharing it would need a public test fixture. Revisit if a later phase adds one. Decided autonomously 2026-11-27. |
| IN-03 | info | skipped | 100-REVIEW.md. By design: the devtools tree shows the evaluated effect (ADR-QD-213 (c)); `explain` names the written value. Decided autonomously 2026-11-27. |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
