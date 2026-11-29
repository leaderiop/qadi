---
phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses
plan: 14
subsystem: docs
tags: [upgrade-guide, rule-tables, glossary, wire-version-3, deny-row, website-examples]
requires:
  - phase: QD-101
    provides: "101-06 to 101-10: the walk, the wire, the readers and the translations the docs now describe; 101-13: the changesets whose wording the guide stays consistent with"
provides:
  - "upgrading.md ends with '## 0.13: a deny rule that cannot get an answer refuses': the member example before and after (compiled), the two ways to keep the old reading, what else moved, and the recorded consequences"
  - "rule-tables.md states that a deny row whose condition cannot be established applies; the locked example and the absent-attribute prose are unchanged"
  - "a glossary entry for undetermined; the audit, hydration, devtools and decision-lifecycle pages and the audit README state wire version 3 written and 2 and 3 read (payload: 3 only)"
affects: [101-15]
plan_head_before: f641d3d004a4df69a38583a414cc6ae745f49374
plan_head_after: b2a79926661dcbe510797cd328d2088975ca6671
actuals:
  tokens: 5500
  tasks: 2
  commits: 2
tech-stack:
  added: []
  patterns: ["a present-tense claim in an older upgrade section that a later release falsified gets a one-line pointer, not a rewrite"]
key-files:
  created: []
  modified:
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - apps/website/src/content/docs/docs/concepts/rule-tables.md
    - apps/website/src/content/docs/docs/reference/glossary.md
    - apps/website/src/content/docs/docs/packages/audit/capabilities.md
    - apps/website/src/content/docs/docs/packages/react/hydration.md
    - apps/website/src/content/docs/docs/packages/devtools.md
    - apps/website/src/content/docs/docs/concepts/decision-lifecycle.md
    - packages/audit/README.md
    - packages/audit/src/AuditArchive.ts
key-decisions:
  - "The old reading is restored with one permit row, allOf([not(hasRelationship(\"blocked\")), hasRole(\"member\")]), the form 101-13's changeset gives, and the prose calls it a permitWhen(not(...))-shaped row. Rejected: a second, differently shaped recipe, which would give readers two answers to one question"
  - "The hydration payload and the devtools frame are stated as the code reads them: payload 3 only; devtools reads wire version 3 or 2 (it decodes through core's codec). Rejected: copying the plan's blanket 'versions read are 2 and 3', which is false for the payload"
  - "The HTTP body statement follows ADR-QD-214 revision 1.1 (AccessDeniedPublic, no trace), as 101-13 did"
requirements-completed: [DENY-07, DENY-04]
duration: 25min
completed: 2026-11-27
status: complete
---

# Phase 101 Plan 14: The 0.13 upgrade section and the docs sweep Summary

**The upgrade guide now shows the member example refusing with `rules[0] could not be established`, how to keep the old reading, what else moved (sink wire 3, payload 3, `UndeterminedChanged`) and the four recorded consequences, while the rule-tables page states the new rule beside its unchanged established-answer examples.**

## Performance

- **Duration:** about 25 min
- **Tasks:** 2
- **Files modified:** 9 (7 website pages, `packages/audit/README.md`, one comment in `packages/audit/src/AuditArchive.ts`)

## Accomplishments

- `upgrading.md`: the final `## 0.13: a deny rule that cannot get an answer refuses` section. Compiled fences: the member policy (0.12 allowed, 0.13 refused with the named reason and `undetermined: true`), the `permitWhen`-shaped restore, and `relationshipResolverFromEdges` as the "wire the port" way. Behaviour was run against the built `@qadi/core` before it was written: member refused unwired and allowed under the restore; a `null` `level` refuses on `gte(3)` while a missing key and `level: 1` allow; `denyWhen(hasSignature(...))` unwired does not apply; `not(rules(...))` of the member table allows.
- Pointers (one line each, no rewrite) from the 0.11 intro, the 0.11 hydration passage and the removed-exports table row for `WIRE_VERSIONS`.
- `rule-tables.md`: one paragraph after the combining algorithms (only added lines; nothing removed). Glossary: `Undetermined`.
- Version statements: `capabilities.md`, `hydration.md`, `devtools.md`, `decision-lifecycle.md` and `packages/audit/README.md` say version 3 written and 2 and 3 read (hydration payload: 3 only).

## Task Commits

1. **Task 1: the 0.13 upgrade section** - `64b69737` (docs)
2. **Task 2: sweep the docs for deny rows and wire versions** - `b2a79926` (docs)

**Plan metadata:** the commit that adds this file and the STATE, ROADMAP and REQUIREMENTS updates (docs: complete plan).

## sweep:

Every `denyWhen` in `examples/nextjs-newsroom/src` and in the swept pages, with its reading under the new rule. No example file changed.

| File | Deny row | Reading under the new rule |
| ---- | -------- | -------------------------- |
| `examples/nextjs-newsroom/src/domain/policies.ts:73` | `denyWhen(labeled("the embargo has not lifted", not(hasResourceAttribute("embargoLifted", eq(literal(true))))))` | A missing `embargoLifted` reads `ValueAbsent`, an established denial; the child denies, `not` allows, the row applies and refuses. Unchanged. |
| `examples/nextjs-newsroom/src/domain/policies.ts:89` | `denyWhen(labeled("legal has not signed it off", not(hasActed("legal-review", { scope: "Resource" }))))` | With no history `hasActed` reads `Unknown`, an undetermined denial; `not(undetermined)` is established-true (ADR-QD-020), so the row applies and keeps refusing. Unchanged. The example's 43 tests pass. |
| `concepts/rule-tables.md` | `denyWhen(hasAttribute("locked", eq(literal(true))))` (prose and the `documentAccess` example) | `ValueAbsent` when `locked` is missing: the row does not apply. Unchanged; no line containing `locked`, `ValueAbsent` or `does not apply` was removed. |
| `packages/core/advanced.md` | `denyWhen(hasAttribute("status", eq(literal("suspended"))))` | `eq` against a literal is `Held`, `NotHeld` or `ValueAbsent`, all established. Reading unchanged; prose left as is. |
| `concepts/enforcement.md` | none shown | No deny row; left as is. |
| `reference/models.md` | only the name `denyWhen` in a list | No row shown; left as is. |
| `reference/glossary.md` | only the name `denyWhen` | No row shown; gained the `Undetermined` entry. |
| `reference/upgrading.md` (new) | `denyWhen(hasRelationship("blocked"))` | Changed: `Unknown` with no resolver, so the table refuses. This is the headline example. |
| `reference/upgrading.md` (new, prose) | `denyWhen(hasAttribute("locked", ...))` absent; `denyWhen(hasSignature("legal-review"))` unwired | `ValueAbsent` and `NoneOnFile`: do not apply, stated as unchanged. |

## Decisions Made

See `key-decisions`.

## Deviations from Plan

### Orchestrator-added scope

- `packages/audit/src/AuditArchive.ts`, the doc comment above `archiveVersion`: "(`version: 2`)" now reads "(`version: 2` or `3`; the writer writes 3 since ADR-QD-214)", re-wrapped by hand to about ninety columns. Comment-only; `ARCHIVE_VERSION` stays `"1"` and no code line changed. Committed with the sweep commit (`b2a79926`).

### Auto-fixed Issues

**1. [Rule 1 - Bug] A present-tense false statement outside the plan's file list**
- **Found during:** Task 2 (grep for `version 2` across `apps/website/src`)
- **Issue:** `concepts/decision-lifecycle.md` said the forwarding wire "is version 2, the only version 0.11 reads"; the writer writes 3 now and reads 2 and 3.
- **Fix:** reworded to "version 3 (0.13 writes it and still reads version 2)"; the 0.11 refusal link and the sentence's point are unchanged.
- **Files modified:** `apps/website/src/content/docs/docs/concepts/decision-lifecycle.md`
- **Committed in:** `b2a79926`

**2. [Rule 1 - Bug] Plan said the hydration payload reads 2 and 3**
- **Found during:** Task 2
- **Issue:** the plan's action text lumps the payload with the sink wire, but CONTEXT D-04/D-20 and 101-09 say `hydrateDecisions` reads version 3 only.
- **Fix:** `hydration.md` and the upgrade section say 3 only, and that server and client deploy together.
- **Files modified:** `hydration.md`, `upgrading.md`
- **Committed in:** `64b69737`, `b2a79926`

---

**Total deviations:** 2 auto-fixed (both Rule 1, both docs accuracy), plus the one orchestrator-added scope item.
**Impact on plan:** none on scope beyond one extra page that stated the old wire version.

## Issues Encountered

None. `pnpm spec:website-examples` (82 blocks compile), `pnpm --filter @qadi/features test` (570 tests), the newsroom example's own suite (43 tests) and `pnpm lint` (oxlint and house-style) pass. The built `lib/` was already current. No spec document was revised, so the CCR-QD-493 row is untouched. Nothing in `spec/`, `scripts/`, `.changeset` or core's `src` was edited.

## Known Stubs

None.

## Threat Flags

None. T-101-20 is mitigated: the new fences compile, the established-answer prose is pinned by a diff showing no removed line containing `locked`, `ValueAbsent` or `does not apply`, and the sweep list above covers every deny row read.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Ready for 101-15 (the close). The one thing it should know: the guide's anchor `#013-a-deny-rule-that-cannot-get-an-answer-refuses` is the slug of the new heading (the same period-dropping rule the existing `#peers-on-09-or-earlier` links rely on); a site build would confirm it, and none was run here.

## Self-Check: PASSED

- FOUND: the new heading is the last `## ` of `upgrading.md`; `rules[0] could not be established`, `permitWhen(not(`, `version 3` and `hasSignature` are in it
- FOUND: `cannot be established` in `rule-tables.md` (2), `undetermined` in `glossary.md` (3); no `wire version 2, the only` or `only version this release reads` in the audit README or capabilities page
- FOUND commits: `64b69737`, `b2a79926` (both end with the required trailer)

---
*Phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses*
*Completed: 2026-11-27*
