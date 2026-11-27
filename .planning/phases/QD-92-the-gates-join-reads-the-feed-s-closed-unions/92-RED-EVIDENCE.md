# Phase 92 red evidence

What each check of this phase was seen to do when it should fail. Every block is written by `92-check.mjs` (`variant`,
`madge-probe`, `circular --record`) as a run happens, in run order, under the heading of the plan that ran it. No earlier block
is rewritten. A run that passed is written as `result: passed, not evidence` and counts for nothing.

## Plan 02

The phase check was added in this plan. Its own self-test drives every judge with planted text; the checks it holds are seen
failing on scratch variants in the plans that follow, under their own headings.

## Plan 03

The three madge probes of the unions' home, run on scratch clones before any move, and every kept mode of the phase check seen failing once. Each block names its edit and quotes the failing text.

## Madge verdicts of the three homes

### probe (a): the three declarations move into Gates.ts and GatesFeed.ts imports them
- scratch: madge-a at f9e84c18d7
- edit: move RegistryRead, AskedRead and GatesSnapshot verbatim from GatesFeed.ts into Gates.ts after GateRegistryLike; GatesFeed.ts imports AskedRead and RegistryRead as values and GatesSnapshot as a type from ./Gates.ts and drops its effect/Data import; DockModel.ts imports its three types from ./Gates.ts
- expected: no cycle
- observed: no cycle
- verdict: as expected
- madge output:

```text

> qadi-monorepo@0.4.0 circular /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd92/madge-a
> madge --circular --extensions ts,tsx packages/*/src

Processed 246 files (998ms) (68 warnings)



- Finding files
✔ No circular dependency found!
```

### probe (b): Gates.ts imports GatesSnapshot from GatesFeed.ts as a type
- scratch: madge-b at f9e84c18d7
- edit: add import type { GatesSnapshot } from "./GatesFeed.ts"; and one use of it to Gates.ts
- expected: a cycle through Gates.ts and GatesFeed.ts
- observed: 2 cycles: Diagnostics.ts > Gates.ts > GatesFeed.ts; Gates.ts > GatesFeed.ts
- verdict: as expected
- madge output:

```text

> qadi-monorepo@0.4.0 circular /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd92/madge-b
> madge --circular --extensions ts,tsx packages/*/src

Processed 246 files (978ms) (68 warnings)

1) devtools/src/model/Diagnostics.ts > devtools/src/model/Gates.ts > devtools/src/model/GatesFeed.ts
2) devtools/src/model/Gates.ts > devtools/src/model/GatesFeed.ts

 ELIFECYCLE  Command failed with exit code 1.

- Finding files
✖ Found 2 circular dependencies!
```

### probe (c): Gates.ts imports isUnsampled from DiagnosticsFeed.ts
- scratch: madge-c at f9e84c18d7
- edit: add import { isUnsampled } from "./DiagnosticsFeed.ts"; and one use of it to Gates.ts
- expected: a cycle through Gates.ts, DiagnosticsFeed.ts and Diagnostics.ts
- observed: 1 cycles: Diagnostics.ts > Gates.ts > DiagnosticsFeed.ts
- verdict: as expected
- madge output:

```text

> qadi-monorepo@0.4.0 circular /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd92/madge-c
> madge --circular --extensions ts,tsx packages/*/src

Processed 246 files (971ms) (68 warnings)

1) devtools/src/model/Diagnostics.ts > devtools/src/model/Gates.ts > devtools/src/model/DiagnosticsFeed.ts

 ELIFECYCLE  Command failed with exit code 1.

- Finding files
✖ Found 1 circular dependency!
```

### probe (a) note

Probe (a) imports three names as types from `./Gates.ts` into the feed (`AskedQuestionLike`, `GateRegistryLike`, `GatesSnapshot`) and the two reads as values. `GateInstanceLike` is left out because nothing left in the feed reads it once the three declarations move, and the compiler's unused-binding check would reject it. The verdict above is on the whole `packages/*/src`, the scope `pnpm circular` reads.
