---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
reviewed: 2026-11-27T19:30:00Z
depth: standard
iteration: 3
files_reviewed: 14
files_reviewed_list:
  - AGENTS.md
  - scripts/check-house-style.mjs
  - scripts/lib/audit-row-record-scan.mjs
  - packages/audit/src/AuditEntry.ts
  - packages/audit/src/HostBatch.ts
  - packages/audit/src/AuditWriteOutcome.ts
  - packages/audit/test/AuditEntry.test.ts
  - packages/audit/test/ForeignRows.test.ts
  - packages/audit/test/UnwrittenRow.test.ts
  - spec/decisions/207-the-audit-files-that-dodge-a-cycle-fold-into-their-owners.md
  - spec/invariants.md
  - spec/traceability.md
  - spec/README.md
  - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs
findings:
  critical: 0
  warning: 0
  info: 2
  total: 2
  necessity: 0
status: issues_found
---

# Phase QD-94: Code Review Report (iteration 3)

**Reviewed:** 2026-11-27
**Depth:** standard
**Files Reviewed:** 14
**Status:** issues_found

## Summary

Iteration 2's IN-01 and IN-02 are genuinely resolved, IN-03's skip reason holds, and the five iteration-2 commits
(`631c252a..ea693723`) introduce no defect that breaks a claim the repository makes. Two Info items remain, both wording
in comments and prose, neither a behaviour defect.

Run, not read:

- `node scripts/check-house-style.mjs` on the tree: 651 files clean. `94-check.mjs` `scan-forbidden`, `stray`, `unchanged`,
  `trailers`, `scan-ids`, `shape`, `comments`, `circular`: all pass; `--self-test`: 596 passed.
- Planted violations on a scratch clone of `ea693723` outside the repository (symlinked `node_modules`, deleted afterwards;
  the repo's `git status` is unchanged apart from entries that existed before the review):
  - Refused, each by `[audit-row-record]` with kind and line: a predicate wrapped after `is`; a predicate to an import alias
    (`x is Row`); `x is` on a method (`this is K`); `asserts x`; `WeakMap`; `WeakRef`; `new globalThis.WeakSet()`; `Symbol["for"]`;
    `globalThis`; `instanceof`; `import * as E` plus `E["isCodecMade"]`; `export { isCodecMade as admit } from`;
    `export * from "./AuditEntry.js"`; `export * as E from`; `import("./AuditEntry.ts")` and a template-literal `import()`;
    `const { has } = { has: isCodecMade }`; an object key named `codecMade`.
  - Passed, as AGENTS.md says it will: a bare `new Set` and `new Map` registry. A predicate whose `is` starts a new line is not
    valid TypeScript (the parser refuses a line break before `is`), so there is nothing to catch there.
  - Fails loudly, never vacuously: a child that cannot load `typescript/unstable/sync` reports `[audit-row-record-scan]` and the
    two budgeted files report `found 0`; with `packages/audit/tsconfig.src.json` absent every audit file reports
    `[audit-row-record-scan] is in no ... project`; with `HostBatch.ts` renamed, the new name is reported as an unbudgeted file, the
    old name as `declares 2 ... found 0`, and `[audit-row-record-names]` as missing, with no stack trace and the later rules still running.
    A timeout or a non-zero child exit is thrown by `runTypescriptChild` and caught by the `try`, so it fails too.
  - Counts: `AuditEntry.ts` 6 (the declaration's `codecMade` and `WeakSet`, the `add`, the guard's `isCodecMade` and its one predicate, the
    `has`), `HostBatch.ts` 2 (import specifier, call). Both directions and the table check are intact.
- House style for scripts: the new scan has no `switch` (`scan-forbidden` passes; a `Map` of readers keyed by `SyntaxKind` replaced it),
  follows `module-state-scan.mjs`'s structure (`nameServerPids`, `openProjects`, `getSourceFile`, `finally { api.close() }`, `exitCode = 1`),
  and runs through `runTypescriptChild` under a 120 s timeout.

Iteration-2 findings, one by one:

- **IN-01 (token match blind spots): resolved.** The rule now reads the syntax tree, so a wrapped clause, an alias, a `WeakMap` and a
  string-key access are all refused (planted above). The one shape left out, a non-weak `Set` or `Map`, is stated as left to review in
  AGENTS.md section 6, ADR-QD-207 and the scan's header, and that statement is true.
- **IN-02 (names check reads raw text; renamed file ends in `ENOENT`): resolved.** One helper tests `existsSync`, reports the missing file
  once per file under the tag of the rule that read it, and returns blanked code, so a declaration inside a comment no longer satisfies the
  names check and the later rules run (planted above).
- **IN-03 (one `STRAY_EXPLAINED` entry per review commit): skip holds.** A subject-prefix or trailer key would let any commit that spells it
  claim the allowance, including one that edits the judges, which is the hole WR-04 closed. The list grew by five entries this round, as predicted.

## Info

### IN-01: the scan reads the text of a string equal to `codecMade` or `isCodecMade`, but its header and AGENTS.md say the text of a string is not read

**File:** `scripts/lib/audit-row-record-scan.mjs:28` and `:77-78`; `AGENTS.md` section 6, audit row record paragraph; ADR-QD-207 "What enforces it"
**Issue:** The scan header says "Comments and the text of a string are not read, so a doc comment may name any of them", and AGENTS.md repeats
it, but `StringLiteral` and `NoSubstitutionTemplateLiteral` readers count any string whose whole text is `codecMade` or `isCodecMade`, not only
one that is the argument of an element access as the prose says. A message such as `"isCodecMade"` in a budgeted file moves its count by one
and fails. The over-count is in the safe direction and a doc comment is still free to name them (comments are not nodes), so nothing is
unprotected. Separately, `reachesRow` returns true for any `import()` or `export *` whose specifier is not a string literal, so a dynamic
`import(name)` of an unrelated module in the audit package is also refused; the prose says only "of the row's module".
**Fix:** Say in the header and in AGENTS.md: "comments are not read, and a string is read only when its whole text is `codecMade` or
`isCodecMade`; a computed `import()` specifier counts because it could be the row's module."

### IN-02: `typescript-server-child.mjs`'s header still says two gates use it

**File:** `scripts/lib/typescript-server-child.mjs:5-7`
**Issue:** The header says the helper is "shared by the two gates that do (`check-package-install.mjs` ... and `check-house-style.mjs`, whose child
is `module-state-scan.mjs`)". `check-house-style.mjs` now runs three children through it (`module-state-scan.mjs`, the barrel scan, and
`audit-row-record-scan.mjs`), so the sentence about which child belongs to which gate was already partial and is now more so. Comment only.
**Fix:** Reword to "shared by the gates that read source through `typescript/unstable/sync`" and drop the list of children, or list all of them.

---

_Reviewed: 2026-11-27_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
