# Phase 113 RED evidence

phase_base: 92e75ba0f7ae6c7562e9bd09e8c6bddf5097784b

`git diff f4f034ff 92e75ba0f7ae6c7562e9bd09e8c6bddf5097784b -- packages` is empty when every base below was taken. node v26.13.0.

## Base suites

Every command ran from the repository root with stdin closed. No vitest or Stryker process of this repository was running (the two vitest processes the process list showed have their working directory in another repository).

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm exec vitest run --project react --reporter=json --outputFile=reports/113-base.json` | 0 | 51 files, 925 passed, 0 failed |
| `pnpm typecheck` | 0 | clean |
| `node scripts/check-house-style.mjs` | 0 | `house-style: 683 file(s) clean (3 declared switch(es), 92 type-test file(s))` |

Passing counts of the seven seed test files, read from `reports/113-base.json` (also stored in `113-base-counts.json`):

| File | Passed / total |
| ---- | -------------- |
| `SeedStanding.test.ts` | 78 / 78 |
| `SeededQuestion.test.ts` | 34 / 34 |
| `SubjectAtom.test.ts` | 20 / 20 |
| `QadiProvider.seed.test.tsx` | 13 / 13 |
| `RegistryOwner.test.ts` | 25 / 25 |
| `QadiProvider.subject.test.tsx` | 3 / 3 |
| `DecisionOutcome.test.ts` | 19 / 19 |

## Reserved ids

`cat "$(git rev-parse --git-common-dir)/qadi-reserved-ids.json"` at the base (the close checks it is unchanged):

```json
{ "CCR": 507, "ADR": 227, "BEH": 877, "INV": 462 }
```
