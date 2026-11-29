---
phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses
plan: 13
subsystem: release
tags: [gate-14, packed-packages, changesets, wire-version, undetermined-mark]
requires:
  - phase: QD-101
    provides: "101-06 to 101-10: the walk, the wire, the readers and the translations the probes read through the packed packages"
provides:
  - "gate 14 evaluates the member table through the packed @qadi/core and fails unless it is a Deny with the mark and the named row"
  - "gate 14 reads WIRE_VERSION (3) and WIRE_VERSIONS ('2,3'), diffs the mark (UndeterminedChanged), and probes the packed promise facade and devtools inspector"
  - "four changesets: core minor (Breaking), react, devtools and audit patch"
affects: [101-14, 101-15]
plan_head_before: 749eac9c6a598a3660c7620eeffa9d3c94320e92
plan_head_after: a2aa2caf65762d0f0b095e66f86a1e5867a6a130
actuals:
  tokens: 5500
  tasks: 2
  commits: 2
tech-stack:
  added: []
  patterns: ["a consumer probe states each changed behaviour as a labelled expect; a runtime value joins RUNTIME_PROBES, a type joins TYPE_ONLY_PROBES"]
key-files:
  created:
    - .changeset/core-undetermined-deny-refuses.md
    - .changeset/react-hydration-payload-version-3.md
    - .changeset/devtools-undetermined-mark.md
    - .changeset/audit-wire-version-3.md
  modified:
    - scripts/check-package-install.mjs
key-decisions:
  - "The core note says the AccessDenied class schema carries the mark and the @qadi/http response body (AccessDeniedPublic) carries no trace, following ADR-QD-214 revision 1.1; the plan's wording ('body carries the mark through the shared schema') predates that amendment. Rejected: repeating the plan's wording, which would tell http users a field reaches their responses that does not"
  - "diffTraces and WIRE_VERSIONS joined RUNTIME_PROBES and UndeterminedChanged joined TYPE_ONLY_PROBES, so deleting a probe fails the gate. WIRE_VERSION (a number) is not on RUNTIME_PROBES: the hook wraps a non-function in a Proxy, which a primitive cannot be. Rejected: a wrapper that boxes it, for one number already compared in an expect"
  - "UndeterminedChanged is typed through a plain annotated binding after a find and a throw, not `T | undefined`: the probe guard only counts a plain type reference on a declaration with an initializer"
  - "The audit note is a patch although its src change is comments and doc passages: the packed audit rows are written as version 3 through core's codec, which is the behaviour the note describes, and the plan names it"
requirements-completed: [AX-07, DENY-07]
duration: 25min
completed: 2026-11-27
status: complete
---

# Phase 101 Plan 13: Gate 14 probes and the changesets Summary

**The packed `@qadi/core` is shown to refuse the member table with the mark, write wire version 3 and diff the mark, the packed facade and inspector agree, and four changesets (core minor Breaking; react, devtools, audit patch) describe the final behaviour; nothing is released.**

## Performance

- **Duration:** about 25 min
- **Tasks:** 2
- **Files modified:** 5 (1 modified, 4 created)

## Accomplishments

- Tracer (`scripts/check-package-install.mjs`): the generated consumer evaluates `rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("editor"))], DenyOverrides)` for `alice` (who holds `editor`) under the consumer's `services`, and expects `Deny`, reason `rules[0] could not be established` and `undetermined === true`; `WIRE_VERSION` is 3 and `WIRE_VERSIONS.join(",")` is `2,3`; `diffTraces` of that trace against the same trace with the root's key removed is one `UndeterminedChanged` whose `before` is true; `makeQadi(services).check(alice, table, { resource })` resolves `false`; `inspect(table, trace).undetermined` is `true`. `pnpm spec:package` passes: 9 packages pack, resolve and authorize (529 runtime exports).
- Four changesets, one frontmatter line each. The core note leads `**Breaking.**` with the member example before and after, how to keep the old reading (one permit row over `not(...)`, or wire the port), the new `Trace.undetermined`, wire version 3 writes and 2 and 3 reads, the trace-free `AccessDeniedPublic` body, `UndeterminedChanged` as a new type export, and the `renderTrace`/`renderExplanation` wording. Every note says the fixed group bumps all nine packages together.
- No changeset for http, testing, promise, predicate-sql or predicate-prisma: `git diff --stat 4e63b6bf HEAD -- packages/*/src` touches only core, devtools, react and audit.

## Task Commits

1. **Task 1: tracer, the packed core refuses the member table and the wire, diff, promise and devtools probes** - `c2736309` (test)
2. **Task 2: one changeset per edited public package** - `a2aa2caf` (docs)

**Plan metadata:** the commit that adds this file and the STATE, ROADMAP and REQUIREMENTS updates (docs: complete plan).

## Files Created/Modified

- `scripts/check-package-install.mjs` - the member-table probes, `diffTraces` and `WIRE_VERSIONS` on `RUNTIME_PROBES`, `UndeterminedChanged` on `TYPE_ONLY_PROBES`, and the new imports
- `.changeset/core-undetermined-deny-refuses.md` - `@qadi/core` minor
- `.changeset/react-hydration-payload-version-3.md` - `@qadi/react` patch
- `.changeset/devtools-undetermined-mark.md` - `@qadi/devtools` patch
- `.changeset/audit-wire-version-3.md` - `@qadi/audit` patch

## Decisions Made

See `key-decisions`. No new module was written: the plan adds consumer lines and prose only (AX-03: nothing to check in `effect`).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Plan wording about the HTTP body contradicted the shipped behaviour**
- **Found during:** Task 2
- **Issue:** the plan's core note text said `AccessDenied`'s body carries the mark through the shared schema; ADR-QD-214 revision 1.1 and 101-08 settled that the `@qadi/http` response body is `AccessDeniedPublic` and carries no trace
- **Fix:** the note says the class schema carries the mark and the response body stays trace-free
- **Files modified:** `.changeset/core-undetermined-deny-refuses.md`
- **Committed in:** `a2aa2caf`

**2. [Rule 3 - Blocking] First type probe was not counted**
- **Found during:** Task 1
- **Issue:** `const markChange: UndeterminedChanged | undefined = ...find(...)` was not a plain type reference, so the probe guard reported "never declares a value typed UndeterminedChanged"
- **Fix:** `find`, a throw when absent, then `const markChange: UndeterminedChanged = markFound`
- **Files modified:** `scripts/check-package-install.mjs`
- **Committed in:** `c2736309`

---

**Total deviations:** 2 auto-fixed (1 bug in plan text, 1 blocking)
**Impact on plan:** none on scope; both keep the gate and the notes true to what shipped.

## Issues Encountered

None. `pnpm typecheck`, `pnpm lint` (oxlint and house-style), `pnpm spec:api`, `pnpm spec:package` and `pnpm spec:publish` pass. The whole-repo suite was not re-run in this plan (only a script and changesets changed); no spec document was revised, so the CCR-QD-493 row is untouched.

## Known Stubs

None.

## Threat Flags

None. T-101-19 is mitigated: gate 14 now fails unless the packed core refuses the member table with the mark; the facade and the inspector are probed the same way.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Ready for 101-14. Nothing was versioned, published, pushed or merged; the changesets are unconsumed.

## Self-Check: PASSED

- FOUND: `scripts/check-package-install.mjs`, the four `.changeset/*.md` files
- FOUND commits: `c2736309`, `a2aa2caf` (both end with the required trailer)

---
*Phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses*
*Completed: 2026-11-27*
