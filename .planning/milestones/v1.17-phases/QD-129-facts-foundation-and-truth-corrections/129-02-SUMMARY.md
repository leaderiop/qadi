---
phase: QD-129-facts-foundation-and-truth-corrections
plan: 02
subsystem: scripts
tags: [facts, website, self-check, scripts-lib]
requires: ["129-01"]
provides:
  - "scripts/lib/website-facts.mjs: readFacts, formatNodeFloor, workspaceRoot, FACTS_SELF_CHECK, runFactsSelfCheck"
affects: [scripts/check-website-doc-examples.mjs]
tech-stack:
  added: []
  patterns: ["frozen planted-case table plus runner, as declaration-escape.mjs; line-scan of pnpm-workspace.yaml, no YAML library"]
key-files:
  created:
    - scripts/lib/website-facts.mjs
  modified:
    - scripts/check-website-doc-examples.mjs
key-decisions:
  - "released is a whole-line `## <version>` heading in the package's CHANGELOG.md; no registry or network input"
  - "A planted case passes only when the thrown message starts with the named file (stricter than contains)"
requirements-completed: [FACT-01, FACT-02]
duration: 15 min
completed: 2026-12-05
status: complete
commits: 2
plan_head_before: 082eb97f
plan_head_after: b26fce1c20b817dadab1e233fbc3333d4c336bfc
actuals:
  tokens: 9000
  tasks: 2
  commits: 2
---

# Phase 129 Plan 02: Website facts reader Summary

`readFacts(root)` reads the version, Node floor, effect peer range, per-package released flag and merge-gate step count from the files that own them, throws naming the file on any missing, empty or disagreeing source, and runs with a nine-case planted self-check inside `node scripts/check-website-doc-examples.mjs`.

## Printed output

```
website-facts: self-check passed (9 cases)
website-facts: 0.12.0, 10 package(s), 9 on npm, Node >=22.12.0, effect ^4.0.0, 29 merge-gate step(s)
website-doc-examples: 104 block(s) compile
```

`@qadi/effect-ui` reads `{"name":"@qadi/effect-ui","dir":"effect-ui","released":false}`. `check-dod-table.mjs` still prints `dod-table: 29 step(s) match pnpm check, 222 reference(s) resolve`; oxlint over both files exits 0.

## One-time substring-match proof

With the heading comparison temporarily changed to `line.includes(\`## ${version}\`)`, the script printed `website-facts  [facts-self-check] planted case "the positive control" was not judged as planted (9 cases)` and exited 1 (package `b`'s `## 1.2.30` then counted as released, so the control's result differed). The code was restored to the whole-line comparison and the run is green again.

## Commits

- `524e9a76` feat(129-02): readFacts reads the repository's website facts
- `b26fce1c` feat(129-02): planted-bad-input self-check for readFacts

## Deviations from Plan

None - plan executed exactly as written. The self-check was written after the reader in one pass; all nine cases behaved on the first run, so no reader defect surfaced.

## Known Stubs

None.

## Threat Flags

None. The module greps clean of `fetch`, `https://` and registry URLs (T-129-04); every missing source throws naming its file (T-129-03).

## Self-Check: PASSED

- `scripts/lib/website-facts.mjs` exists; `FACTS_SELF_CHECK.length` is 9; all three acceptance greps for `peerUi`, `1.2.30`, `rmSync` are present.
- Commits `524e9a76` and `b26fce1c` are ancestors of HEAD.
