# Phase check evidence

This file records every new test, pin, phase-check mode and record check seen failing once, on a scratch clone, and the madge
verdict of every code commit. `94-check.mjs variant` appends a block for each run; `94-check.mjs circular --record` appends a
madge line for each code commit; a later plan's evidence commit inserts its `## Plan NN` heading above what its runs appended.

A block's heading is `### <label>: <what>`, where the label is the mode or rule the block shows failing (a name in
`EVIDENCE_LABELS`). Its `- result:` line reads `seen failing` or `passed, not evidence`. A block reading `passed, not evidence`
is a run that did not fail, so it is not evidence: it is removed and the variant is run again. `94-check.mjs evidence` reads
only the `### <label>:` headings and their `- result:` lines, so a block that reads `seen failing` is the proof and no other
line is.

A line `- circular: <subject> <sha> <none|cycles>; <n> files` is a madge record of one code commit. It is never a block and it
is no evidence token: `94-check.mjs circular` judges the madge lines, and `evidence` reads none of them.

## Plan 03

## Plan 05

### base: a phase base that does not descend from the planning anchor
- scratch: v-base at 403367c606
- edit: the clone's 94-mutation-base.json phase_base set to cb7fb4fc418e83c51a8bfaff15da0ecd9dc5a901, a commit below the planning anchor 5faf4706
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs base
- diff: 04b6aed2c4f073e70d07d581b9dad783e4acf827278c9c2397a06ee0007f3567 (1 files, +1 -1)
- exit: 1
- result: seen failing
```
phase_base does not descend from 5faf4706
```

### unchanged: a line added to the audit barrel
- scratch: v-unchanged at c49210c188
- edit: one comment line appended to the clone's packages/audit/src/index.ts, committed
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs unchanged
- diff: d7de995f773e1d8413e011c5e76c5daf6a4cdc1aa0d2de66b90ba50ecc137141 (1 files, +1 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/index.ts differs from phase_base
```

### scan-ids: a requirement id in an added comment
- scratch: v-scan-ids at fe7bd59dbb
- edit: the line // per AFOLD-02 appended to the clone's packages/audit/src/HostBatch.ts, committed
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs scan-ids
- diff: af9fd488e69b19bcce30a828e5bc778b4c67901463e0365694a1d7c3f3e3cbcc (1 files, +1 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/HostBatch.ts:129 names a requirement id: // per AFOLD-02
```

### scan-forbidden: an instanceof Array test in added source
- scratch: v-scan-forbidden at 905fae9e2b
- edit: one line testing a value with instanceof Array appended to the clone's packages/audit/src/HostBatch.ts, committed
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs scan-forbidden
- diff: 20d4b7710a2006c803db54a4e7524e7f18c8ce82c7b48057bc86676878693d09 (1 files, +1 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/HostBatch.ts:129 uses instanceof: const isListScratch = (value: unknown): boolean => value instanceof Array;
```

### circular: a code commit with no madge line recorded
- scratch: v-circular at 974e773f6d
- edit: a blank line appended to the clone's packages/audit/src/HostBatch.ts, committed, with no - circular: line in the clone's evidence
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs circular
- diff: 9e5f4449409a14865f37272949b232eab1a06e1f1f4e7c8a85ab998459975036 (1 files, +1 -0)
- exit: 1
- result: seen failing
```
the evidence holds 0 - circular: lines for 974e773f docs(94-05): scratch blank line in a source file, not one
```

### circular: --record on a tree with an untracked file under packages/
- scratch: v-circular-record at 999b62252e
- edit: in the clone, a commit with the foreign rows subject adding a blank line to packages/audit/src/HostBatch.ts, then an untracked packages/audit/src/x.ts
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs circular --record test(94-11): pin that a row's prototype or its structured clone is refused by every reader of rows
- diff: 2d44b5fb459aa6771a3140b78c47dd545afde28a071720a8b71fb36871177b20 (2 files, +2 -0)
- exit: 1
- result: seen failing
```
the tree is not clean outside .planning: packages/audit/src/x.ts
```

### commit: a commit that holds a file beyond its table path
- scratch: v-commit at 736e55dc8b
- edit: a clone commit with the subject of the fold verdicts row holding its table path .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-FOLDS.md and one extra file, .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-extra.md
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs commit docs(94-07): record the fold verdicts measured on a clone of the phase base .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-FOLDS.md
- diff: 6d21d1efee7d3311a0ef028a086af873e30273256f64ad80b19977f5fc9c6693 (2 files, +2 -0)
- exit: 1
- result: seen failing
```
the commit holds .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-FOLDS.md, .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-extra.md, not .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-FOLDS.md
the commit holds .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-extra.md, which the phase table does not give for the subject
```

### trailers: a commit with no trailer
- scratch: v-trailers at ac1a8811be
- edit: a clone commit adding .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-scratch.md with a message that carries no Co-Authored-By line
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs trailers
- diff: cbe70a2e9fd5900005f738e43d1dffc1f2ea652afbeb592f56e062edc4571671 (1 files, +1 -0)
- exit: 1
- result: seen failing
```
ac1a8811 docs(94-05): scratch commit with no trailer: the message has 0 Co-Authored-By lines, not one
```

### evidence: an empty file
- scratch: v-ev-empty at 403367c606
- edit: the clone's .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-RED-EVIDENCE.md emptied, then judged with evidence --plan 05 base
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs evidence --plan 05 base
- diff: 8551da87ada009595b04d38af80e39b8b536e955564e84d11b6b25c063da5154 (1 files, +0 -16)
- exit: 1
- result: seen failing
```
the evidence holds no ### base: block reading seen failing under ## Plan 05
```

### evidence: a seen failing block under another plan
- scratch: v-ev-plan at 403367c606
- edit: the clone's .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-RED-EVIDENCE.md replaced by one seen failing base block under ## Plan 04, then judged with evidence --plan 05 base
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs evidence --plan 05 base
- diff: 1c100c8fa7e0ceeab7927410b360cd735eb8637fe69f14cac6c7b5fbe9cb43b9 (1 files, +4 -14)
- exit: 1
- result: seen failing
```
the evidence holds no ### base: block reading seen failing under ## Plan 05
```

### seen-failing: titles no evidence line lists
- scratch: v-seen at 403367c606
- edit: no edit: the clone's evidence file lists no seen failing line for packages/audit/test/UnwrittenRow.test.ts, whose 15 tests the mode reads from vitest
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs seen-failing packages/audit/test/UnwrittenRow.test.ts --project audit
- diff: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 (0 files, +0 -0)
- exit: 1
- result: seen failing
```
no seen failing line naming packages/audit/test/UnwrittenRow.test.ts in the evidence for: one row per unwritten staging decides lost-ness (ARCH-95, D-05) NotWired: lost, named not_wired
no seen failing line naming packages/audit/test/UnwrittenRow.test.ts in the evidence for: one row per unwritten staging decides lost-ness (ARCH-95, D-05) Staged: staging only, with no word
no seen failing line naming packages/audit/test/UnwrittenRow.test.ts in the evidence for: one row per unwritten staging decides lost-ness (ARCH-95, D-05) StageFailed: lost, named failed
no seen failing line naming packages/audit/test/UnwrittenRow.test.ts in the evidence for: durabilityOf and the lost label read the row (D-05) WriteFailed.NotWired: durability and lost label are the row's
no seen failing line naming packages/audit/test/UnwrittenRow.test.ts in the evidence for: durabilityOf and the lost label read the row (D-05) WriteFailed.Staged: durability and lost label are the row's
no seen failing line naming packages/audit/test/UnwrittenRow.test.ts in the evidence for: durabilityOf and the lost label read the row (D-05) WriteFailed.StageFailed: durability and lost label are the row's
no seen failing line naming packages/audit/test/UnwrittenRow.test.ts in the evidence for: durabilityOf and the lost label read the row (D-05) Skipped.NotWired: durability and lost label are the row's
no seen failing line naming packages/audit/test/UnwrittenRow.test.ts in the evidence for: durabilityOf and the lost label read the row (D-05) Skipped.Staged: durability and lost label are the row's
no seen failing line naming packages/audit/test/UnwrittenRow.test.ts in the evidence for: durabilityOf and the lost label read the row (D-05) Skipped.StageFailed: durability and lost label are the row's
no seen failing line naming packages/audit/test/UnwrittenRow.test.ts in the evidence for: the unwritten line warns exactly when the row says lost (D-05a) WriteFailed.NotWired: Warn when lost, Info when staged
no seen failing line naming packages/audit/test/UnwrittenRow.test.ts in the evidence for: the unwritten line warns exactly when the row says lost (D-05a) WriteFailed.Staged: Warn when lost, Info when staged
no seen failing line naming packages/audit/test/UnwrittenRow.test.ts in the evidence for: the unwritten line warns exactly when the row says lost (D-05a) WriteFailed.StageFailed: Warn when lost, Info when staged
no seen failing line naming packages/audit/test/UnwrittenRow.test.ts in the evidence for: the unwritten line warns exactly when the row says lost (D-05a) Skipped.NotWired: Warn when lost, Info when staged
no seen failing line naming packages/audit/test/UnwrittenRow.test.ts in the evidence for: the unwritten line warns exactly when the row says lost (D-05a) Skipped.Staged: Warn when lost, Info when staged
no seen failing line naming packages/audit/test/UnwrittenRow.test.ts in the evidence for: the unwritten line warns exactly when the row says lost (D-05a) Skipped.StageFailed: Warn when lost, Info when staged
```

### scratch-clean: a left .stryker-tmp directory
- scratch: v-clean at 403367c606
- edit: an empty file .stryker-tmp/x created in the clone, then scratch-clean --check run in the clone (the clone is itself the one child of the scratch root, so the run names it too)
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs scratch-clean --check
- diff: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 (0 files, +0 -0)
- exit: 1
- result: seen failing
```
/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd94 still has v-clean
.stryker-tmp is left in the repository
```
