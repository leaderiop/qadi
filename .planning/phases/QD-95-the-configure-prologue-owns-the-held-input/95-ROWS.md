# Rows ledger: the base titles of the edited test files

Every `describe`, `it` and `test` title that each of the two edited test files holds at `phase_base`, one row per title, each with
the fate it has now. `95-check.mjs rows` judges this file against the titles at `phase_base` and at HEAD, and `rows --close`
refuses any fate still `open`. A table-driven title is listed as written, once.

A row reads `| <file> | <base title> | <fate> | <target or reason> |`, where the fate is one of:

- `open`: the file is unchanged since `phase_base`
- `kept`: the title is in the file at HEAD
- `retargeted`: the title is in the file at HEAD and now asserts the same property over the changed module
- `renamed`: the property is the same and the title changed; the target names the new title
- `moved`: the test lives in another file now; the target names the file and the title
- `deleted`: the property is gone or held elsewhere; the target gives the reason and what holds it now

The ledger rule: the commit that first edits a file sets, in that same commit, the fate of every one of that file's base titles
here. A title the phase adds to a file, absent at `phase_base`, is listed under its own `added` heading by the commit that adds it.
The contract the configure prologue states is rewritten by the phase, so the `ConfigurePrologue.test.ts` fates are set by that
rewrite; the `ExternalStore.tst.ts` titles are expected `kept`, because that file gains the pair writer's type pins and loses none.

Cross-check at `phase_base` (the runner's own count against this inventory): `ConfigurePrologue.test.ts` 9 titles, 1 `describe`
and 8 tests (vitest ran 8, all under `the configure prologue`); `ExternalStore.tst.ts` 4 titles, all tests (tstyche ran 4).

## packages/devtools/test/model/ConfigurePrologue.test.ts

| File | Base title | Fate | Target or reason |
| ---- | ---------- | ---- | ---------------- |
| ConfigurePrologue.test.ts | the configure prologue | retargeted | the describe holds the same title over rows that assert what a caller observes |
| ConfigurePrologue.test.ts | CP1 a configure after close calls nothing past the closed guard, even for input the normaliser would refuse | retargeted | asserts the normaliser, the sameness and the steps are reached zero times and `held()` is unchanged |
| ConfigurePrologue.test.ts | CP2 a refused input throws from the normaliser before the held value is read, compared, held or stepped | retargeted | asserts the refusal is thrown, the sameness and the steps are not reached and `held()` is unchanged |
| ConfigurePrologue.test.ts | CP3 an input the gate calls the same returns before hold and the steps | retargeted | asserts an input the sameness calls equal runs no step and leaves `held()`, with a positive control |
| ConfigurePrologue.test.ts | CP4 a changed input is held before the steps run, and the steps receive the wanted and the previous value | renamed | CP4 a changed input is what held() reads inside the steps, and the steps receive it and the one before |
| ConfigurePrologue.test.ts | CP5 a configure nested in a step decides, because the steps read the held value when they run | retargeted | asserts the nested configure compares against the outer wanted value and `held()` ends as the inner value |
| ConfigurePrologue.test.ts | CP6 the gate receives the held value first and the wanted value second | retargeted | asserts the sameness receives the held value first and the wanted value second |
| ConfigurePrologue.test.ts | CP7 a step that throws reaches the caller after the input was held | retargeted | asserts the step's throw reaches the caller and `held()` is the input it was given |
| ConfigurePrologue.test.ts | CP8 the calls run in the order closed, complete, held, same, hold, steps | renamed | CP8 held() reads the initial value before any configure, the last held value after, and the same inside and outside a step |

CP8 no longer asserts the order of the prologue's calls: that order is held by CP1 to CP4 together (closed before the normaliser,
the normaliser before the comparison, the comparison before the write, the write before the steps).

## packages/devtools/test/model/ExternalStore.tst.ts

| File | Base title | Fate | Target or reason |
| ---- | ---------- | ---- | ---------------- |
| ExternalStore.tst.ts | a three-field key, one parent and a compute reading its key are accepted | kept | |
| ExternalStore.tst.ts | a key type with an optional field is refused | kept | |
| ExternalStore.tst.ts | an empty parent list is refused | kept | |
| ExternalStore.tst.ts | a compute reading a field outside its key is refused | kept | |
