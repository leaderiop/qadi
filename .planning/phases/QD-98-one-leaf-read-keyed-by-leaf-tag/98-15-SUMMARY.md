---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
plan: 15
subsystem: release-notes
tags: [changesets, breaking, MissingResourceId, MissingResourceIdResponse]
status: complete
requires:
  - 98-12 (the fix commit that made MissingResourceId.relation optional)
  - 98-13 (the committed verdict, verdict: lands)
provides:
  - "The Breaking @qadi/core minor changeset for the optional MissingResourceId.relation"
  - "The Breaking @qadi/http minor changeset for MissingResourceIdResponse's optional relation"
affects:
  - 98-17 (writes the 0.13 upgrade-guide section both changesets point to)
  - 98-19 (plain records re-reads both changesets at the close)
actuals:
  tokens: 225
  tasks: 2
  commits: 1
plan_head_before: 8e717bdf58965393a8c3e508b077b765a406825f
plan_head_after: cfd53cefc7c6da972162a4cc1e17a98c9c775eec
tech-stack:
  added: []
  patterns: []
key-files:
  created:
    - .changeset/core-missing-resource-name-stated-once.md
    - .changeset/http-missing-resource-id-relation-optional.md
  modified: []
key-decisions:
  - "The two changesets name neither the keyed read nor any id, so they read the same under either verdict"
requirements-completed: []
coverage:
  - id: D1
    description: "The Breaking core and http changesets, front matter, opening word and closing line exact, ASCII, no id"
    requirement: WX-03
    verification:
      - kind: other
        ref: "node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs records --part changesets"
        status: pass
      - kind: other
        ref: "pnpm exec changeset status --since=<phase_base>"
        status: pass
      - kind: other
        ref: "node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs commit \"chore(98-15): add the breaking core and http changesets\" <the two paths>"
        status: pass
    human_judgment: false
duration: 2 min
completed: 2026-11-29
---

# Phase 98 Plan 15: The Breaking core and http changesets Summary

**Two minor Breaking changesets: `@qadi/core`'s `MissingResourceId.relation` is optional and absent exactly when the leaf's name is not a string, and `@qadi/http`'s `MissingResourceIdResponse` carries `relation` only when the error has it; both point to the 0.13 upgrade-guide section.**

## Performance

- **Duration:** about 2 min of execution (reading excluded)
- **Started:** 2026-11-29T15:44:06Z
- **Completed:** 2026-11-29T15:45:03Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments

- `.changeset/core-missing-resource-name-stated-once.md` (`"@qadi/core": minor`): `MissingResourceId.relation` is optional, absent exactly when an acted leaf's event, a relationship leaf's relation or a signature leaf's meaning is not a string; a scoped read and its fixture judgement fail with that typed error where they threw or died before; a string name, the empty string included, is carried as the leaf holds it.
- `.changeset/http-missing-resource-id-relation-optional.md` (`"@qadi/http": minor`): `MissingResourceIdResponse` carries `relation` only when the error has it, following core's optional member, so a client reading it unconditionally finds it absent for a request whose leaf's name is not a string.
- Both end with `See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.`; neither names the keyed read, so both read the same under either verdict.

## Task Commits

1. **Task 1: the core changeset (tracer)** and **Task 2: the http changeset, the judges, the commit** - `cfd53cef` (chore), one commit as the plan's subject table requires (Task 1 says "Do not commit").

**Plan metadata:** the `docs(98-15): complete the breaking changesets plan` commit.

## Verification

- Task 1's byte checks: front matter line found once, closing line found once; ASCII checked byte by byte (see the deviation). Failing direction: a copy with a smart quote fails the byte check, a `patch` front matter fails the front-matter grep.
- `98-check.mjs records --part changesets`: pass, before and after the commit.
- `pnpm exec changeset status --since=<phase_base>`: exit 0 once the files are tracked (it lists the minor bumps); exit 1 while they were untracked, see Issues.
- `98-check.mjs scan-ids`: pass at HEAD after the commit. `98-check.mjs unchanged`: pass.
- `98-check.mjs commit "chore(98-15): add the breaking core and http changesets" <the two paths>`: pass. Failing direction: the same subject with one path fails ("the commit holds ..., not ...").
- Trailer read with `git log -1 --format='%(trailers)'`: exactly the one bound line.
- No `CHANGELOG.md`, manifest or `.changeset/config.json` changed since `phase_base`; nothing versioned, tagged, published or pushed.
- Effect-native module check: not applicable, no code in this plan.

## Decisions Made

None beyond the plan: the wording follows D-18 and the voice of `http-port-error-members-optional.md`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Task 1's ASCII check is vacuous on macOS**
- **Found during:** Task 1
- **Issue:** the verify's `! LC_ALL=C /usr/bin/grep -q -P ...` errors on BSD grep (no `-P`, exit 2), and `!` turns the error into a pass, so a non-ASCII file also passed (seen on a scratch copy with a smart quote).
- **Fix:** checked the bytes with `node -e` (`readFileSync(...).some(x => x > 0x7f)`), which passes on both changesets and fails on the bad copy. The plan file is not edited; `records --part changesets` also holds ASCII (its `nonAscii` check) and passes.
- **Files modified:** none
- **Committed in:** n/a

---

**Total deviations:** 1 auto-fixed (1 verify defect worked around, no file changed)
**Impact on plan:** none on the deliverable; the ASCII property is proven by two independent checks.

## Issues Encountered

- `changeset status --since=<phase_base>` exited 1 ("no changesets were found") while the two files were untracked, because the tool reads `git diff <ref>`, which skips untracked files. Staging the two paths (the commit's own staging) made it exit 0; the plan's order (status before the commit) holds with the files staged.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

Ready for 98-16 (the records). The closing line points at the 0.13 section 98-17 writes; plain `records` holds the pointer and the section together at the close.

---
*Phase: QD-98-one-leaf-read-keyed-by-leaf-tag*
*Completed: 2026-11-29*

## Self-Check: PASSED

- FOUND: .changeset/core-missing-resource-name-stated-once.md
- FOUND: .changeset/http-missing-resource-id-relation-optional.md
- FOUND: cfd53cef (ancestor of HEAD)
