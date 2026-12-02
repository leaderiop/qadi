---
phase: QD-114-the-resource-scoped-read-gathered-into-scopedleaf
phase_base: fb978bbf27a58af65a2e2dfe9ea693757260da80
---

# Phase 114 close: the resource-scoped read stays where it is

A recorded rejection with no code change. Base `fb978bbf27a58af65a2e2dfe9ea693757260da80`, branch `arch-wave-18`, commands run from the
repository root with stdin closed.

## Empty diff

Command: `git diff --name-only fb978bbf27a58af65a2e2dfe9ea693757260da80 -- packages scripts AGENTS.md .changeset 'stryker.*.mjs' spec/overview.md spec/behaviors spec/invariants.md`

Output: nothing (0 lines). No code, test, script, budget, changeset, overview or behaviour record changed, so no mutation, coverage
comparison or bench run applies.

## Commits

Taken before this file's own commit, so the three counts below cover the evidence commit and the two spec commits; the final
re-count over the whole phase is in the summary.

Command: `git rev-list --count fb978bbf27a58af65a2e2dfe9ea693757260da80..HEAD` prints `3`.

Command: `git log --format=%B fb978bbf27a58af65a2e2dfe9ea693757260da80..HEAD`, counting lines equal to
`Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` prints `3`, and counting all `co-authored-by:` lines, case-insensitive,
prints `3`. The three are equal.

Command: `git log --name-only --format= fb978bbf27a58af65a2e2dfe9ea693757260da80..HEAD | sort -u`

```
.planning/phases/QD-114-the-resource-scoped-read-gathered-into-scopedleaf/114-EVIDENCE.md
spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md
spec/decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md
spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md
spec/decisions/227-the-resource-scoped-read-stays-where-it-is.md
spec/decisions/index.yaml
spec/README.md
spec/traceability.md
```

Command: `git diff --name-only fb978bbf27a58af65a2e2dfe9ea693757260da80 -- pnpm-lock.yaml` prints nothing (no install).

## Reserved ids

`$(git rev-parse --git-common-dir)/qadi-reserved-ids.json`, parsed, equal to the block `114-EVIDENCE.md` recorded:

```json
{"CCR":507,"ADR":227,"BEH":877,"INV":462}
```

## check:pr

Command: `bash -c 'pnpm check:pr > reports/114-01-checkpr.txt 2>&1; echo $? > reports/114-01-checkpr.exit'`. Exit code, from
`reports/114-01-checkpr.exit`: `0`.

Step-count line:

```
run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
```

Lines printed by the gates, each under its command in `reports/114-01-checkpr.txt`:

`bash spec/scripts/verify-traceability.sh --strict` (step `pnpm spec:verify:strict`, gate 10):

```
PASS: 21   FAIL: 0   SKIP: 0 (strict: skips count as failures)
```

`node scripts/check-dod-table.mjs` (step `pnpm spec:gates`, gate 11):

```
dod-table: 27 step(s) match pnpm check, 205 reference(s) resolve
```

`node scripts/check-devtools-claims.mjs` (step `pnpm spec:claims`, gate 12):

```
devtools-claims: 8 claim(s) registered across 6 file(s)
```

`node scripts/check-api-surface.mjs` (step `pnpm spec:api`, gate 13):

```
api-surface: 949 export(s) documented across 9 package(s)
```

`node scripts/check-house-style.mjs` (step `pnpm lint`):

```
house-style: 684 file(s) clean (3 declared switch(es), 92 type-test file(s))
```

`pnpm circular` (the record that `ScopedLeaf.ts` is still a leaf):

```
✔ No circular dependency found!
```

The `house-style:` and `api-surface:` lines equal the base's recorded in `114-EVIDENCE.md`: `house-style: 684 file(s) clean (3 declared
switch(es), 92 type-test file(s))` and `api-surface: 949 export(s) documented across 9 package(s)`.
