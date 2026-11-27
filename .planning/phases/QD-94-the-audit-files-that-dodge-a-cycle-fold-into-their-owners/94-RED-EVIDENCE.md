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

## Plan 06

### shape: the rows fragment is still in CodecMade.ts
- scratch: shape-base at 1dcf6942e1
- edit: none; the base itself
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs shape --stage rows
- diff: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 (0 files, +0 -0)
- exit: 1
- result: seen failing
```
RowsRefusalCases is declared in packages/audit/src/CodecMade.ts, not in packages/audit/src/HostBatch.ts
RowsRefusalCases is not the declaration directly after NowRefusalCases in packages/audit/src/HostBatch.ts
the members of RowsRefusalCases differ from the ones it had at phase_base
packages/audit/src/ArchiveFacts.ts imports RowsRefusalCases from ./CodecMade.ts, not from HostBatch.ts
packages/audit/src/HostBatch.ts imports RowsRefusalCases from ./CodecMade.ts, not from HostBatch.ts
packages/audit/src/Retention.ts imports RowsRefusalCases from ./CodecMade.ts, not from HostBatch.ts
packages/audit/test/HostBatch.tst.ts imports RowsRefusalCases from ../src/CodecMade.ts, not from HostBatch.ts
```

### comments: ArchiveFacts.ts names CodecMade.ts
- scratch: comments-base at 1dcf6942e1
- edit: none; the base itself
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs comments --stage rows
- diff: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 (0 files, +0 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/ArchiveFacts.ts:27 names CodecMade.ts: * `HostBatch.ts` admitted, which are rows the codec made (`CodecMade.ts`), so a number
packages/audit/src/ArchiveFacts.ts:36 names CodecMade.ts: import type { RowsRefusalCases } from "./CodecMade.ts";
packages/audit/src/ArchiveFacts.ts:137 names CodecMade.ts: *   (`CodecMade.ts`). The compiler refuses such a row where it can, and `any` (a store
packages/audit/src/ArchiveFacts.ts:144 names CodecMade.ts: * (`CodecMade.ts`) and the `now` fragment (`HostBatch.ts`), each shared with
packages/audit/src/Retention.ts:29 names CodecMade.ts: import type { RowsRefusalCases } from "./CodecMade.ts";
packages/audit/src/Retention.ts:47 names CodecMade.ts: *   (`CodecMade.ts`, ADR-QD-190).
packages/audit/src/Retention.ts:51 names CodecMade.ts: * (`ArchiveFacts.ts`) has too, stated once in `CodecMade.ts`, and `NowNotFinite` is the
packages/audit/test/HostBatch.tst.ts:16 names CodecMade.ts: import type { RowsRefusalCases } from "../src/CodecMade.ts";
```

### foreign-held: a blank line inserted near the top of ForeignRows.test.ts
- scratch: foreign-held at b2b5152fb8
- edit: a clone commit inserting one blank line at line 2 of packages/audit/test/ForeignRows.test.ts
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs foreign-held
- diff: 5abef2b57cf671e4d5f5af53612ef1e1144c8eb823186722368b059124f103f8 (1 files, +1 -0)
- exit: 1
- result: seen failing
```
b2b5152f removes or moves a line of the base's packages/audit/test/ForeignRows.test.ts: lines may be added only after its last line
```

### fold: the mark row reads 246 files
- scratch: fold-246 at 1dcf6942e1
- edit: a clone 94-FOLDS.md whose pre-verdict mark row madge cell reads none; 246 files, not none; 245 files
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs fold
- diff: f3df2113ef5b52cb8103d8ac31d4cc259396f0fbb001774d422a91cf3ad1109c (1 files, +15 -0)
- exit: 1
- result: seen failing
```
the pre-verdict Mark madge cell reads none; 246 files, not none; 245 files
```

### fold: the base line reads another count
- scratch: fold-245 at 1dcf6942e1
- edit: a clone 94-FOLDS.md whose ## Base line reads none; 245 files, its pre-verdict rows 246, 245 and 244 files
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs fold
- diff: b73408e581a2285d2f328593ec2f94aa376439abb216742cd7916d824412fe28 (1 files, +15 -0)
- exit: 1
- result: seen failing
```
the ## Base line reads none; 245 files, not none; 246 files
```

### rows: a base title removed from the ledger
- scratch: rows-title at 1dcf6942e1
- edit: the third base title line removed from the clone's 94-ROWS.md
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs rows
- diff: 2887f85c414e87aa3a9ec8ab99b9662c349e9b2ffd99825036cbcfcc9fbc25af (1 files, +0 -1)
- exit: 1
- result: seen failing
```
.planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-ROWS.md has 0 rows for the base title of ForeignRows.test.ts: two plain rows numbered 1.5 and 2.5 are ArchiveInputInvalid, not a verified sequence
```

### rows: an empty ledger
- scratch: rows-empty at 1dcf6942e1
- edit: the clone's 94-ROWS.md emptied
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs rows
- diff: 317616fbf63570faf17b28b1b9e7b151a1179c7feffd9d1ec05dcaea83f14ed6 (1 files, +0 -110)
- exit: 1
- result: seen failing
```
.planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-ROWS.md does not exist or is empty
```

### barrel: an export line added to the audit barrel
- scratch: barrel at 5fd2a68366
- edit: a clone commit appending export * from ./UnwrittenRow.ts to packages/audit/src/index.ts
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs barrel
- diff: 05279bd7405c6075ef1cf8dd915ea09d5a506f8d2191e84fdee47919ef820381 (1 files, +1 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/index.ts differs from phase_base
surface-diff compare exited 1: surface-diff: 4 difference(s)
check-api-surface exited 1: 74 API-surface drift(s). spec/overview.md must name every export of every public package.
```

### stryker: the mutate glob narrowed to HostBatch.ts
- scratch: stryker at f88fec162d
- edit: a clone commit narrowing the mutate glob of stryker.audit.mjs to packages/audit/src/HostBatch.ts
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs stryker
- diff: deb2da22efc7f693c11122b0a5db817539287df4ff2ec1ebfa394948b6420c17 (1 files, +1 -1)
- exit: 1
- result: seen failing
```
stryker.audit.mjs differs from phase_base
the mutate list of stryker.audit.mjs does not select packages/audit/src/AuditEntry.ts
the mutate list of stryker.audit.mjs does not select packages/audit/src/AuditWriteOutcome.ts
```

### changesets: a minor changeset for the audit package
- scratch: changesets at e297f1ffca
- edit: a clone commit adding .changeset/x.md with @qadi/audit: minor
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs changesets
- diff: ce63c21915e31e54172d1993845417440010f55c804b3038e2c083833abfe825 (1 files, +5 -0)
- exit: 1
- result: seen failing
```
.changeset/x.md is not .changeset/audit-cycle-dodge-files-folded.md
```

### records: a dated note naming ADR-QD-207 in spec/README.md
- scratch: records at 3e57f8ff19
- edit: a clone commit adding the line > **Note (2026-11-27, ADR-QD-207).** to spec/README.md
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs records
- diff: 07dea38bc1925f8734dc3f94cd4ae05c1bad9b0dc37bbfbac586855f375307a9 (1 files, +2 -0)
- exit: 1
- result: seen failing
```
spec/README.md:533 opens a dated note that is not exactly its record shape: > **Note (2026-11-27, ADR-QD-207).**
```

### close: the base has no fold commit
- scratch: close at 1dcf6942e1
- edit: none; the base itself, which holds no fold commit
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs close
- diff: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 (0 files, +0 -0)
- exit: 1
- result: seen failing
```
94-check.mjs commit docs(94-06): record the phase check's fold, rows and records modes seen failing exited 1
94-check.mjs commit docs(94-07): record the fold verdicts measured on a clone of the phase base exited 1
94-check.mjs commit chore(94-08): add the earlier-phase checks exited 1
94-check.mjs commit chore(94-09): add the hydration phase's checks to the earlier-phase checks exited 1
94-check.mjs commit docs(94-10): record the earlier-phase checks seen failing exited 1
94-check.mjs commit test(94-11): pin that a row's prototype or its structured clone is refused by every reader of rows exited 1
94-check.mjs commit docs(94-11): record the foreign rows seen failing exited 1
94-check.mjs commit refactor(94-12): state the rows refusal fragment beside the now fragment exited 1
94-check.mjs commit docs(94-12): record the rows fragment fold's proof exited 1
94-check.mjs commit refactor(94-13): keep the codec-made record and its one guard in the row's module exited 1
94-check.mjs commit docs(94-13): record the mark fold's proof exited 1
94-check.mjs commit docs(94-14): record the codec-made guard seen failing at its new home exited 1
94-check.mjs commit refactor(94-15): read the unwritten row over the staging union it answers exited 1
94-check.mjs commit docs(94-15): record the unwritten row fold's proof exited 1
94-check.mjs commit docs(94-16): record the unwritten row pin and the check's full stages seen failing exited 1
94-check.mjs commit chore(94-17): add the audit patch changeset exited 1
94-check.mjs commit docs(94-18): record the cycle-dodge fold decision exited 1
94-check.mjs commit docs(94-18): amend the decisions the folds make false exited 1
94-check.mjs commit docs(94-19): state where the codec-made record and the unwritten row live exited 1
94-check.mjs commit docs(94-20): record the mutation close exited 1
94-check.mjs commit docs(94-21): record the coverage close exited 1
94-check.mjs foreign-held exited 1
94-check.mjs shape exited 1
94-check.mjs comments exited 1
94-check.mjs fold exited 1
94-check.mjs rows --close exited 1
94-check.mjs changesets exited 1
94-check.mjs records --close exited 1
94-check.mjs evidence --plan 06 exited 1
94-check.mjs evidence --plan 10 exited 1
94-check.mjs evidence --plan 11 exited 1
94-check.mjs evidence --plan 14 exited 1
94-check.mjs evidence --plan 16 exited 1
94-check.mjs scratch-clean --check exited 1
94-mutation.mjs landed close exited 1
94-mutation.mjs landed coverage-close exited 1
94-check.mjs base: exit 0: 22967ce93438ee28a4192bb381691d62452d6be0
94-check.mjs trailers: exit 0: trailers: 12 commits since phase_base, each with the one trailer
94-check.mjs unchanged: exit 0: unchanged: 15 path(s) equal phase_base
94-check.mjs commit docs(94-01): record the mutation base: exit 0: commit: docs(94-01): record the mutation base
```

## Plan 10

### earlier-ledger-row: a fixed row changed by one word
- scratch: v-ledger at 905ef38c8d
- edit: in the clone's copy of 94-earlier-checks.mjs, the 85-check.mjs frame-reads-status row's line reads 'only' where it read 'alone', committed
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-earlier-checks.mjs
- diff: 883211615390b09ee732de0c0af525665386ea1eeb379a451cbf1954c5cf7556 (1 files, +1 -1)
- exit: 1
- result: seen failing
```
85-check.mjs frame-reads-status: expected the line "frame-reads-status: the dock frame reads the poll's status only", got "frame-reads-status: the dock frame reads the poll's status alone"
85-check.mjs no-react-in-model: exit 0: no-react-in-model: the hydration view is pure, and no model file imports React
85-check.mjs three-predicates: exit 1: packages/devtools/src/model/DockModel.ts: the questions guard "supplied === undefined && isUnsampled(" appears 0 times, not once
85-check.mjs panel-decides-nothing: exit 0: panel-decides-nothing: the panel renders the hydration view and decides nothing
85-check.mjs frame-reads-status: exit 0: frame-reads-status: the dock frame reads the poll's status alone
85-check.mjs records: exit 0: records: the pinned-by lists name tests that exist
85-check.mjs records --close: exit 0: records: the pinned-by lists name tests that exist, and every reserved record is written
86-check.mjs owner-shape: exit 0: owner-shape: the registry's lifetime is kept by one React-free module
86-check.mjs provider-forwards-only: exit 0: provider-forwards-only: the provider builds the owner once and only forwards to it
86-check.mjs records: exit 0: records: the pinned-by lists name tests that exist
86-check.mjs records --close: exit 0: records: the pinned-by lists name tests that exist, and every reserved record is written
86-pinned-check.mjs: exit 1: packages/react/src/RegistryLease.ts is reported as M against its base, not unchanged
85-check.mjs --self-test: exit 0: self-test: 245 passed
85-pinned-check.mjs --self-test: exit 0: self-test: 37 passed
85-mutation.mjs --self-test: exit 0: self-test: 57 passed
85-earlier-checks.mjs --self-test: exit 0: self-test: 17 passed
86-check.mjs --self-test: exit 0: self-test: 262 passed
86-pinned-check.mjs --self-test: exit 0: self-test: 18 passed
86-mutation.mjs --self-test: exit 0: self-test: 64 passed
86-earlier-checks.mjs --self-test: exit 0: self-test: 21 passed
87-check.mjs stated-run-shape: exit 0: stated-run-shape: StatedRun.ts is the one run that states its stop
87-check.mjs prologue-shape: exit 0: prologue-shape: ConfigurePrologue.ts is the one configure prologue
87-check.mjs feeds-supply-only-engine: exit 0: feeds-supply-only-engine: timeline, diagnostics, gates supply only their engine
87-check.mjs session-stop: exit 0: session-stop: the session starts its runs through the stated run
87-check.mjs simulator-pre: exit 0: simulator-pre: the broken-run box is a labelled preformatted block
87-check.mjs onfailure-gone: exit 0: onfailure-gone: no failure hook remains
87-check.mjs built-feeds-once: exit 0: built-feeds-once: test/builtFeeds.ts builds and configures through one helper
87-check.mjs records: exit 0: records: the pinned-by lists name tests that exist
87-pinned-check.mjs: exit 1: packages/devtools/test/helpers.ts: differs from its base text at line 14
87-check.mjs --self-test: exit 0: self-test: 301 passed
87-pinned-check.mjs --self-test: exit 0: self-test: 35 passed
87-mutation.mjs --self-test: exit 0: self-test: 103 passed
87-earlier-checks.mjs --self-test: exit 0: self-test: 21 passed
88-check.mjs box-keys-itself: exit 0: box-keys-itself: the stopped box keys itself, decides its alert at mount and records at commit; the notices hand it the notice whole
88-check.mjs ledger-module: exit 0: ledger-module: the stop ledger is one React-free module holding stop and count, imported in src only by the box and the hook
88-check.mjs records: exit 0: records: the pinned-by lists name tests that exist
88-pinned-check.mjs: exit 1: packages/devtools/test/model/ConfigureRule.test.ts: differs from its base text at line 27
88-check.mjs --self-test: exit 0: self-test: 302 passed
88-pinned-check.mjs --self-test: exit 0: self-test: 38 passed
88-mutation.mjs --self-test: exit 0: self-test: 68 passed
```

### earlier-twice: a keyed subject landed twice
- scratch: v-twice at b1fdedcf3e
- edit: two commits in the clone, each appending one line to packages/audit/test/ForeignRows.test.ts, both carrying the foreign rows subject
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-earlier-checks.mjs
- diff: 23e4cfe207d552d6d0db4a2c17ec585cee907d7691a45932133b762d550a629f (1 files, +2 -0)
- exit: 1
- result: seen failing
```
2 commits carry the subject: test(94-11): pin that a row's prototype or its structured clone is refused by every reader of rows
```

### earlier-held-file: a held audit test gains a line
- scratch: v-held2 at 965f4317e9
- edit: one comment line appended to the clone's packages/audit/test/ArchiveRoundTrip.test.ts, a file both 89-pinned-check.mjs and 91-pinned-check.mjs hold byte for byte that no commit of the phase edits, committed
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-earlier-checks.mjs
- diff: 1197baa220ceebc3dee6514d4dd004d0a413305104d339c807ae30444548b846 (1 files, +1 -0)
- exit: 1
- result: seen failing
```
89-pinned-check.mjs: unexpected reason "packages/audit/test/ArchiveRoundTrip.test.ts: differs from its base text at line 454"
91-pinned-check.mjs: unexpected reason "packages/audit/test/ArchiveRoundTrip.test.ts: differs from its base text at line 454"
91-pinned-check.mjs --all-applied: unexpected reason "packages/audit/test/ArchiveRoundTrip.test.ts: differs from its base text at line 454"
85-check.mjs no-react-in-model: exit 0: no-react-in-model: the hydration view is pure, and no model file imports React
85-check.mjs three-predicates: exit 1: packages/devtools/src/model/DockModel.ts: the questions guard "supplied === undefined && isUnsampled(" appears 0 times, not once
85-check.mjs panel-decides-nothing: exit 0: panel-decides-nothing: the panel renders the hydration view and decides nothing
85-check.mjs frame-reads-status: exit 0: frame-reads-status: the dock frame reads the poll's status alone
85-check.mjs records: exit 0: records: the pinned-by lists name tests that exist
85-check.mjs records --close: exit 0: records: the pinned-by lists name tests that exist, and every reserved record is written
86-check.mjs owner-shape: exit 0: owner-shape: the registry's lifetime is kept by one React-free module
86-check.mjs provider-forwards-only: exit 0: provider-forwards-only: the provider builds the owner once and only forwards to it
86-check.mjs records: exit 0: records: the pinned-by lists name tests that exist
86-check.mjs records --close: exit 0: records: the pinned-by lists name tests that exist, and every reserved record is written
86-pinned-check.mjs: exit 1: packages/react/src/RegistryLease.ts is reported as M against its base, not unchanged
85-check.mjs --self-test: exit 0: self-test: 245 passed
85-pinned-check.mjs --self-test: exit 0: self-test: 37 passed
85-mutation.mjs --self-test: exit 0: self-test: 57 passed
85-earlier-checks.mjs --self-test: exit 0: self-test: 17 passed
86-check.mjs --self-test: exit 0: self-test: 262 passed
86-pinned-check.mjs --self-test: exit 0: self-test: 18 passed
86-mutation.mjs --self-test: exit 0: self-test: 64 passed
86-earlier-checks.mjs --self-test: exit 0: self-test: 21 passed
87-check.mjs stated-run-shape: exit 0: stated-run-shape: StatedRun.ts is the one run that states its stop
87-check.mjs prologue-shape: exit 0: prologue-shape: ConfigurePrologue.ts is the one configure prologue
87-check.mjs feeds-supply-only-engine: exit 0: feeds-supply-only-engine: timeline, diagnostics, gates supply only their engine
87-check.mjs session-stop: exit 0: session-stop: the session starts its runs through the stated run
87-check.mjs simulator-pre: exit 0: simulator-pre: the broken-run box is a labelled preformatted block
87-check.mjs onfailure-gone: exit 0: onfailure-gone: no failure hook remains
87-check.mjs built-feeds-once: exit 0: built-feeds-once: test/builtFeeds.ts builds and configures through one helper
87-check.mjs records: exit 0: records: the pinned-by lists name tests that exist
87-pinned-check.mjs: exit 1: packages/devtools/test/helpers.ts: differs from its base text at line 14
87-check.mjs --self-test: exit 0: self-test: 301 passed
87-pinned-check.mjs --self-test: exit 0: self-test: 35 passed
87-mutation.mjs --self-test: exit 0: self-test: 103 passed
87-earlier-checks.mjs --self-test: exit 0: self-test: 21 passed
88-check.mjs box-keys-itself: exit 0: box-keys-itself: the stopped box keys itself, decides its alert at mount and records at commit; the notices hand it the notice whole
88-check.mjs ledger-module: exit 0: ledger-module: the stop ledger is one React-free module holding stop and count, imported in src only by the box and the hook
88-check.mjs records: exit 0: records: the pinned-by lists name tests that exist
88-pinned-check.mjs: exit 1: packages/devtools/test/model/ConfigureRule.test.ts: differs from its base text at line 27
88-check.mjs --self-test: exit 0: self-test: 302 passed
```

## Plan 11

- circular: test(94-11): pin that a row's prototype or its structured clone is refused by every reader of rows 852d3e60a74b363d723491d068c402d9f0d3cee8 none; 246 files

### foreign-rows: variant A, the guard accepts any object
- scratch: variant-a at 852d3e60a7
- edit: isCodecMade answers Predicate.isObjectKeyword(entry) alone
- command: pnpm exec vitest run --project audit packages/audit/test/ForeignRows.test.ts packages/audit/test/RowListAdmission.test.ts
- diff: 19c1b8671b5a84633477de591ee907e6f9ac9b6b496161e9b788ea5c2aa0a311 (1 files, +1 -1)
- exit: 1
- result: seen failing
- seen failing: packages/audit/test/ForeignRows.test.ts :: archiveAuditTrail refuses a row the codec did not make a parsed row with a null at and an extra key is ArchiveInputInvalid naming entries and its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: archiveAuditTrail refuses a row the codec did not make two plain rows numbered 1.5 and 2.5 are ArchiveInputInvalid, not a verified sequence
- seen failing: packages/audit/test/ForeignRows.test.ts :: archiveAuditTrail refuses a row the codec did not make the index is the first row refused, after rows the codec made
- seen failing: packages/audit/test/ForeignRows.test.ts :: archiveAuditTrail refuses a row the codec did not make a row with the codec's own bytes, parsed back, is still not one the codec made
- seen failing: packages/audit/test/ForeignRows.test.ts :: archiveAuditTrail refuses a row the codec did not make an object with a real row's prototype and fields is not a row the codec made
- seen failing: packages/audit/test/ForeignRows.test.ts :: archiveAuditTrail refuses a row the codec did not make the rows are refused before a sequence break among them is looked for
- seen failing: packages/audit/test/ForeignRows.test.ts :: verifySequenceIntegrity refuses a row the codec did not make two plain rows numbered 1.5 and 2.5 are ArchiveInputInvalid naming entries and its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: planRetention and planPurge refuse a row the codec did not make planRetention names entries and the index of the first row refused
- seen failing: packages/audit/test/ForeignRows.test.ts :: planRetention and planPurge refuse a row the codec did not make planPurge refuses through the same rule, and its archive holds none of a plain copy
- seen failing: packages/audit/test/ForeignRows.test.ts :: a refusal is read by its member, and each member carries only what it names the refusals the functions give are the ones read: a writer failure and a plan failure
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows admitRows refuses a row's bare prototype at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows admitRows refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows admitRows refuses a row's structured clone at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows archiveAuditTrail refuses a row's bare prototype at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows archiveAuditTrail refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows archiveAuditTrail refuses a row's structured clone at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows verifySequenceIntegrity refuses a row's bare prototype at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows verifySequenceIntegrity refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows verifySequenceIntegrity refuses a row's structured clone at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planRetention refuses a row's bare prototype at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planRetention refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planRetention refuses a row's structured clone at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planPurge refuses a row's bare prototype at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planPurge refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planPurge refuses a row's structured clone at its index
- seen failing: packages/audit/test/RowListAdmission.test.ts :: a rows list is checked as it is read, and the read stops at the first refused index X3 admitRows stops a long sparse list at its first hole, and a long list at its first foreign entry, having read two indexes
- seen failing: packages/audit/test/RowListAdmission.test.ts :: a rows list is checked as it is read, and the read stops at the first refused index X4 each entry point stops a long sparse list at its first hole, and a long list at its first foreign entry, having read two indexes
```
AssertionError: the writer archived the rows
AssertionError: the writer archived the rows
AssertionError: the writer archived the rows
AssertionError: the writer archived the rows
AssertionError: the writer archived the rows
AssertionError: expected { expectedSequence: 2, …(2) } to deeply equal { _tag: 'ArchiveInputInvalid', …(1) }
AssertionError: the check passed the rows
AssertionError: the plan took the rows
AssertionError: the purge took a row the codec did not make
AssertionError: the writer archived the rows
AssertionError: the step admitted the rows
AssertionError: the step admitted the rows
AssertionError: the step admitted the rows
AssertionError: the writer archived the rows
AssertionError: the writer archived the rows
AssertionError: the writer archived the rows
AssertionError: the check passed the rows
AssertionError: the check passed the rows
AssertionError: the check passed the rows
TypeError: Cannot read properties of undefined (reading 'at')
AssertionError: the plan took the rows
AssertionError: the plan took the rows
TypeError: Cannot read properties of undefined (reading 'at')
AssertionError: the purge took a row the codec did not make
AssertionError: the purge took a row the codec did not make
AssertionError: expected 'admitted' to deeply equal 1
AssertionError: the writer archived the list
```

### foreign-rows: variant C, the guard checks the two fields
- scratch: variant-c at 852d3e60a7
- edit: isCodecMade answers Predicate.hasProperty(entry, "record") && Predicate.hasProperty(entry, "sequenceNumber")
- command: pnpm exec vitest run --project audit packages/audit/test/ForeignRows.test.ts packages/audit/test/RowListAdmission.test.ts
- diff: 09f9142eb396350b7d839e1add8d414f1d338fc9979d5f6b57d5f75f95302baf (1 files, +1 -1)
- exit: 1
- result: seen failing
- seen failing: packages/audit/test/ForeignRows.test.ts :: archiveAuditTrail refuses a row the codec did not make two plain rows numbered 1.5 and 2.5 are ArchiveInputInvalid, not a verified sequence
- seen failing: packages/audit/test/ForeignRows.test.ts :: archiveAuditTrail refuses a row the codec did not make an object with a real row's prototype and fields is not a row the codec made
- seen failing: packages/audit/test/ForeignRows.test.ts :: archiveAuditTrail refuses a row the codec did not make the rows are refused before a sequence break among them is looked for
- seen failing: packages/audit/test/ForeignRows.test.ts :: verifySequenceIntegrity refuses a row the codec did not make two plain rows numbered 1.5 and 2.5 are ArchiveInputInvalid naming entries and its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: planRetention and planPurge refuse a row the codec did not make planRetention names entries and the index of the first row refused
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows admitRows refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows admitRows refuses a row's structured clone at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows archiveAuditTrail refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows archiveAuditTrail refuses a row's structured clone at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows verifySequenceIntegrity refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows verifySequenceIntegrity refuses a row's structured clone at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planRetention refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planRetention refuses a row's structured clone at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planPurge refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planPurge refuses a row's structured clone at its index
- seen failing: packages/audit/test/RowListAdmission.test.ts :: a rows list is checked as it is read, and the read stops at the first refused index X3 admitRows stops a long sparse list at its first hole, and a long list at its first foreign entry, having read two indexes
- seen failing: packages/audit/test/RowListAdmission.test.ts :: a rows list is checked as it is read, and the read stops at the first refused index X4 each entry point stops a long sparse list at its first hole, and a long list at its first foreign entry, having read two indexes
```
AssertionError: the writer archived the rows
AssertionError: the writer archived the rows
AssertionError: expected { expectedSequence: 2, …(2) } to deeply equal { _tag: 'ArchiveInputInvalid', …(1) }
AssertionError: the check passed the rows
AssertionError: the plan took the rows
AssertionError: the step admitted the rows
AssertionError: the step admitted the rows
AssertionError: the writer archived the rows
AssertionError: the writer archived the rows
AssertionError: the check passed the rows
AssertionError: the check passed the rows
AssertionError: the plan took the rows
AssertionError: the plan took the rows
AssertionError: the purge took a row the codec did not make
AssertionError: the purge took a row the codec did not make
AssertionError: expected 'admitted' to deeply equal 1
AssertionError: the writer archived the list
```

## Plan 12

- circular: refactor(94-12): state the rows refusal fragment beside the now fragment 56f617563843aebb015372a0e82b1af50b5e0384 none; 246 files

## Plan 13

- circular: refactor(94-13): keep the codec-made record and its one guard in the row's module 8e03b446982ae135b4ecae745ef199c0c06582b0 none; 245 files

## Plan 14

### guard-instanceof: the guard asks the class
- scratch: variant-b at 1982db9888
- edit: isCodecMade's body becomes entry instanceof AuditEntry
- command: pnpm exec vitest run --project audit packages/audit/test/ForeignRows.test.ts packages/audit/test/RowListAdmission.test.ts
- diff: 8aecb330aa32af5f2ca83ac2e73c8e765858f54cfa7b1deb149fbf69da0341bb (1 files, +1 -1)
- exit: 1
- result: seen failing
- seen failing: packages/audit/test/ForeignRows.test.ts :: archiveAuditTrail refuses a row the codec did not make an object with a real row's prototype and fields is not a row the codec made
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows admitRows refuses a row's bare prototype at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows admitRows refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows archiveAuditTrail refuses a row's bare prototype at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows archiveAuditTrail refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows verifySequenceIntegrity refuses a row's bare prototype at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows verifySequenceIntegrity refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planRetention refuses a row's bare prototype at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planRetention refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planPurge refuses a row's bare prototype at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planPurge refuses a row's prototype with its fields at its index
```
AssertionError: the writer archived the rows
AssertionError: the step admitted the rows
AssertionError: the step admitted the rows
AssertionError: the writer archived the rows
AssertionError: the writer archived the rows
AssertionError: the check passed the rows
AssertionError: the check passed the rows
TypeError: Cannot read properties of undefined (reading 'at')
AssertionError: the plan took the rows
TypeError: Cannot read properties of undefined (reading 'at')
AssertionError: the purge took a row the codec did not make
```

### guard-object: the guard accepts any object
- scratch: variant-a2 at 1982db9888
- edit: isCodecMade answers Predicate.isObjectKeyword(entry) alone
- command: pnpm exec vitest run --project audit packages/audit/test/ForeignRows.test.ts packages/audit/test/RowListAdmission.test.ts
- diff: 57598e2ddd2c2d76cf2539290d3f54d8a8763cd5b840c26081902d09e7aa943b (1 files, +1 -1)
- exit: 1
- result: seen failing
- seen failing: packages/audit/test/ForeignRows.test.ts :: archiveAuditTrail refuses a row the codec did not make a parsed row with a null at and an extra key is ArchiveInputInvalid naming entries and its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: archiveAuditTrail refuses a row the codec did not make two plain rows numbered 1.5 and 2.5 are ArchiveInputInvalid, not a verified sequence
- seen failing: packages/audit/test/ForeignRows.test.ts :: archiveAuditTrail refuses a row the codec did not make the index is the first row refused, after rows the codec made
- seen failing: packages/audit/test/ForeignRows.test.ts :: archiveAuditTrail refuses a row the codec did not make a row with the codec's own bytes, parsed back, is still not one the codec made
- seen failing: packages/audit/test/ForeignRows.test.ts :: archiveAuditTrail refuses a row the codec did not make an object with a real row's prototype and fields is not a row the codec made
- seen failing: packages/audit/test/ForeignRows.test.ts :: archiveAuditTrail refuses a row the codec did not make the rows are refused before a sequence break among them is looked for
- seen failing: packages/audit/test/ForeignRows.test.ts :: verifySequenceIntegrity refuses a row the codec did not make two plain rows numbered 1.5 and 2.5 are ArchiveInputInvalid naming entries and its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: planRetention and planPurge refuse a row the codec did not make planRetention names entries and the index of the first row refused
- seen failing: packages/audit/test/ForeignRows.test.ts :: planRetention and planPurge refuse a row the codec did not make planPurge refuses through the same rule, and its archive holds none of a plain copy
- seen failing: packages/audit/test/ForeignRows.test.ts :: a refusal is read by its member, and each member carries only what it names the refusals the functions give are the ones read: a writer failure and a plan failure
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows admitRows refuses a row's bare prototype at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows admitRows refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows admitRows refuses a row's structured clone at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows archiveAuditTrail refuses a row's bare prototype at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows archiveAuditTrail refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows archiveAuditTrail refuses a row's structured clone at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows verifySequenceIntegrity refuses a row's bare prototype at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows verifySequenceIntegrity refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows verifySequenceIntegrity refuses a row's structured clone at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planRetention refuses a row's bare prototype at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planRetention refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planRetention refuses a row's structured clone at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planPurge refuses a row's bare prototype at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planPurge refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planPurge refuses a row's structured clone at its index
- seen failing: packages/audit/test/RowListAdmission.test.ts :: a rows list is checked as it is read, and the read stops at the first refused index X3 admitRows stops a long sparse list at its first hole, and a long list at its first foreign entry, having read two indexes
- seen failing: packages/audit/test/RowListAdmission.test.ts :: a rows list is checked as it is read, and the read stops at the first refused index X4 each entry point stops a long sparse list at its first hole, and a long list at its first foreign entry, having read two indexes
```
AssertionError: the writer archived the rows
AssertionError: the writer archived the rows
AssertionError: the writer archived the rows
AssertionError: the writer archived the rows
AssertionError: the writer archived the rows
AssertionError: expected { expectedSequence: 2, …(2) } to deeply equal { _tag: 'ArchiveInputInvalid', …(1) }
AssertionError: the check passed the rows
AssertionError: the plan took the rows
AssertionError: the purge took a row the codec did not make
AssertionError: the writer archived the rows
AssertionError: the step admitted the rows
AssertionError: the step admitted the rows
AssertionError: the step admitted the rows
AssertionError: the writer archived the rows
AssertionError: the writer archived the rows
AssertionError: the writer archived the rows
AssertionError: the check passed the rows
AssertionError: the check passed the rows
AssertionError: the check passed the rows
TypeError: Cannot read properties of undefined (reading 'at')
AssertionError: the plan took the rows
AssertionError: the plan took the rows
TypeError: Cannot read properties of undefined (reading 'at')
AssertionError: the purge took a row the codec did not make
AssertionError: the purge took a row the codec did not make
AssertionError: expected 'admitted' to deeply equal 1
AssertionError: the writer archived the list
```

### guard-structural: the guard checks the two fields
- scratch: variant-c2 at 1982db9888
- edit: isCodecMade answers Predicate.hasProperty(entry, "record") && Predicate.hasProperty(entry, "sequenceNumber")
- command: pnpm exec vitest run --project audit packages/audit/test/ForeignRows.test.ts packages/audit/test/RowListAdmission.test.ts
- diff: 7fa82dc283fbb8d81c0a593ec3471ad774044f3e98e050df26086a8617feb43d (1 files, +1 -1)
- exit: 1
- result: seen failing
- seen failing: packages/audit/test/ForeignRows.test.ts :: archiveAuditTrail refuses a row the codec did not make two plain rows numbered 1.5 and 2.5 are ArchiveInputInvalid, not a verified sequence
- seen failing: packages/audit/test/ForeignRows.test.ts :: archiveAuditTrail refuses a row the codec did not make an object with a real row's prototype and fields is not a row the codec made
- seen failing: packages/audit/test/ForeignRows.test.ts :: archiveAuditTrail refuses a row the codec did not make the rows are refused before a sequence break among them is looked for
- seen failing: packages/audit/test/ForeignRows.test.ts :: verifySequenceIntegrity refuses a row the codec did not make two plain rows numbered 1.5 and 2.5 are ArchiveInputInvalid naming entries and its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: planRetention and planPurge refuse a row the codec did not make planRetention names entries and the index of the first row refused
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows admitRows refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows admitRows refuses a row's structured clone at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows archiveAuditTrail refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows archiveAuditTrail refuses a row's structured clone at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows verifySequenceIntegrity refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows verifySequenceIntegrity refuses a row's structured clone at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planRetention refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planRetention refuses a row's structured clone at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planPurge refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows planPurge refuses a row's structured clone at its index
- seen failing: packages/audit/test/RowListAdmission.test.ts :: a rows list is checked as it is read, and the read stops at the first refused index X3 admitRows stops a long sparse list at its first hole, and a long list at its first foreign entry, having read two indexes
- seen failing: packages/audit/test/RowListAdmission.test.ts :: a rows list is checked as it is read, and the read stops at the first refused index X4 each entry point stops a long sparse list at its first hole, and a long list at its first foreign entry, having read two indexes
```
AssertionError: the writer archived the rows
AssertionError: the writer archived the rows
AssertionError: expected { expectedSequence: 2, …(2) } to deeply equal { _tag: 'ArchiveInputInvalid', …(1) }
AssertionError: the check passed the rows
AssertionError: the plan took the rows
AssertionError: the step admitted the rows
AssertionError: the step admitted the rows
AssertionError: the writer archived the rows
AssertionError: the writer archived the rows
AssertionError: the check passed the rows
AssertionError: the check passed the rows
AssertionError: the plan took the rows
AssertionError: the plan took the rows
AssertionError: the purge took a row the codec did not make
AssertionError: the purge took a row the codec did not make
AssertionError: expected 'admitted' to deeply equal 1
AssertionError: the writer archived the list
```

### guard-pin: the guard answers boolean
- scratch: pin-boolean at 1982db9888
- edit: isCodecMade annotated (entry: unknown): boolean, nothing else changed
- command: pnpm test:tstyche packages/audit/test/AuditEntry.tst.ts
- diff: 9b61620b34205bc94a5ed8ced6a079deb09a60fd3d9252af983fb5cb7eaf8fbe (1 files, +1 -1)
- exit: 1
- result: seen failing
- seen failing: packages/audit/test/AuditEntry.tst.ts :: the codec-made guard narrows an unknown entry to a row
```
Error: Type '(entry: unknown) => boolean' is not the same as type '(entry: unknown) => entry is AuditEntry'.
  81 |
  82 | test("the codec-made guard narrows an unknown entry to a row", () => {
  83 |   expect(Row.isCodecMade).type.toBe<(entry: unknown) => entry is AuditEntry>();
     |                                     ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  84 | });
  85 |
       at ./packages/audit/test/AuditEntry.tst.ts:83:37 ❭ the codec-made guard narrows an unknown entry to a row
Error: Type '(entry: unknown) => boolean' is not the same as type '(entry: unknown) => entry is AuditEntry'.
  81 |
  82 | test("the codec-made guard narrows an unknown entry to a row", () => {
  83 |   expect(Row.isCodecMade).type.toBe<(entry: unknown) => entry is AuditEntry>();
     |                                     ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  84 | });
  85 |
       at ./packages/audit/test/AuditEntry.tst.ts:83:37 ❭ the codec-made guard narrows an unknown entry to a row
> qadi-monorepo@0.4.0 test:tstyche /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd94/pin-boolean
> node scripts/run-tstyche.mjs packages/audit/test/AuditEntry.tst.ts
run-tstyche: pass 1 of 2, tstyche.json (tsconfig.tstyche.json, floatingEffect off), skipping "under tsconfig.test.json"
···· TSTyche 7.2.5 at /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd94/pin-boolean
uses TypeScript 6.0.3 with ./tsconfig.tstyche.json
fail ./packages/audit/test/AuditEntry.tst.ts
  + a literal is not a row
  + a spread of an encode-made row with a changed field is not a row
  + a spread of a decode-made row with a changed field is not a row
  + the writer refuses a plain row
  + the row is not a constructor
  + the row is not a schema
  + retention and purge accept the rows the codec makes
  × the codec-made guard narrows an unknown entry to a row
Targets:    1 failed, 1 total
Test files: 1 failed, 1 total
Tests:      1 failed, 7 passed, 8 total
Assertions: 1 failed, 10 passed, 11 total
Suppressed: 6 matched, 6 total
Duration:   6.7s
run-tstyche: pass 2 of 2, tsconfig.test.json (floatingEffect on), skipping "under the tstyche tsconfig"
···· TSTyche 7.2.5 at /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd94/pin-boolean
uses TypeScript 6.0.3 with ./tsconfig.test.json
fail ./packages/audit/test/AuditEntry.tst.ts
```

### guard-pin: the guard narrows to object
- scratch: pin-object at 1982db9888
- edit: isCodecMade annotated (entry: unknown): entry is object
- command: pnpm test:tstyche packages/audit/test/AuditEntry.tst.ts
- diff: 4c10e2c7c601204d3b10317c5a586cb89e894f1bef1ba257297ff65a8930bad4 (1 files, +1 -1)
- exit: 1
- result: seen failing
- seen failing: packages/audit/test/AuditEntry.tst.ts :: the codec-made guard narrows an unknown entry to a row
```
Error: Type '(entry: unknown) => entry is object' is not the same as type '(entry: unknown) => entry is AuditEntry'.
  81 |
  82 | test("the codec-made guard narrows an unknown entry to a row", () => {
  83 |   expect(Row.isCodecMade).type.toBe<(entry: unknown) => entry is AuditEntry>();
     |                                     ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  84 | });
  85 |
       at ./packages/audit/test/AuditEntry.tst.ts:83:37 ❭ the codec-made guard narrows an unknown entry to a row
Error: Type '(entry: unknown) => entry is object' is not the same as type '(entry: unknown) => entry is AuditEntry'.
  81 |
  82 | test("the codec-made guard narrows an unknown entry to a row", () => {
  83 |   expect(Row.isCodecMade).type.toBe<(entry: unknown) => entry is AuditEntry>();
     |                                     ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  84 | });
  85 |
       at ./packages/audit/test/AuditEntry.tst.ts:83:37 ❭ the codec-made guard narrows an unknown entry to a row
> qadi-monorepo@0.4.0 test:tstyche /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd94/pin-object
> node scripts/run-tstyche.mjs packages/audit/test/AuditEntry.tst.ts
run-tstyche: pass 1 of 2, tstyche.json (tsconfig.tstyche.json, floatingEffect off), skipping "under tsconfig.test.json"
···· TSTyche 7.2.5 at /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd94/pin-object
uses TypeScript 6.0.3 with ./tsconfig.tstyche.json
fail ./packages/audit/test/AuditEntry.tst.ts
  + a literal is not a row
  + a spread of an encode-made row with a changed field is not a row
  + a spread of a decode-made row with a changed field is not a row
  + the writer refuses a plain row
  + the row is not a constructor
  + the row is not a schema
  + retention and purge accept the rows the codec makes
  × the codec-made guard narrows an unknown entry to a row
Targets:    1 failed, 1 total
Test files: 1 failed, 1 total
Tests:      1 failed, 7 passed, 8 total
Assertions: 1 failed, 10 passed, 11 total
Suppressed: 6 matched, 6 total
Duration:   7.4s
run-tstyche: pass 2 of 2, tsconfig.test.json (floatingEffect on), skipping "under the tstyche tsconfig"
···· TSTyche 7.2.5 at /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd94/pin-object
uses TypeScript 6.0.3 with ./tsconfig.test.json
fail ./packages/audit/test/AuditEntry.tst.ts
```

## Plan 15

- circular: refactor(94-15): read the unwritten row over the staging union it answers 6fdb87804b54f8e33eb6be37bca0171685f1abb5 none; 244 files

## Plan 16

### unwritten-pin: the reader widened to any tag
- scratch: pin-wide at 703aafd646
- edit: unwrittenRow annotated (self: { readonly _tag: string }) => UnwrittenRow, its matcher replaced by a tag comparison typed to match
- command: pnpm test:tstyche packages/audit/test/UnwrittenRow.tst.ts
- diff: 541bf1fac3d359c1bfe2a24750487fbee827919110d956fb375c6d0d75463f55 (1 files, +2 -7)
- exit: 1
- result: seen failing
- seen failing: packages/audit/test/UnwrittenRow.tst.ts :: the reader takes exactly the unwritten staging variants
- seen failing: packages/audit/test/UnwrittenRow.tst.ts :: a fourth variant is refused
```
Error: Type '{ readonly _tag: string; }' is not the same as type '{ readonly _tag: "NotWired"; } | { readonly _tag: "Staged"; } | { readonly _tag: "StageFailed"; }'.
  13 |
  14 | test("the reader takes exactly the unwritten staging variants", () => {
  15 |   expect<Reader>().type.toBe<UnwrittenStaging>();
     |                              ~~~~~~~~~~~~~~~~
  16 | });
  17 |
  18 | test("a fourth variant is refused", () => {
       at ./packages/audit/test/UnwrittenRow.tst.ts:15:30 ❭ the reader takes exactly the unwritten staging variants
Error: Type '{ readonly _tag: "NotWired"; } | { readonly _tag: "Staged"; } | { readonly _tag: "StageFailed"; } | { readonly _tag: "Extra"; }' is assignable to type '{ readonly _tag: string; }'.
  17 |
  18 | test("a fourth variant is refused", () => {
  19 |   expect<UnwrittenStaging | { readonly _tag: "Extra" }>().type.not.toBeAssignableTo<Reader>();
     |                                                                                     ~~~~~~
  20 | });
  21 |
  22 | test("the row's word is the lost label's staging word", () => {
       at ./packages/audit/test/UnwrittenRow.tst.ts:19:85 ❭ a fourth variant is refused
Error: Type '{ readonly _tag: string; }' is not the same as type '{ readonly _tag: "NotWired"; } | { readonly _tag: "Staged"; } | { readonly _tag: "StageFailed"; }'.
  13 |
  14 | test("the reader takes exactly the unwritten staging variants", () => {
  15 |   expect<Reader>().type.toBe<UnwrittenStaging>();
     |                              ~~~~~~~~~~~~~~~~
  16 | });
  17 |
  18 | test("a fourth variant is refused", () => {
       at ./packages/audit/test/UnwrittenRow.tst.ts:15:30 ❭ the reader takes exactly the unwritten staging variants
Error: Type '{ readonly _tag: "NotWired"; } | { readonly _tag: "Staged"; } | { readonly _tag: "StageFailed"; } | { readonly _tag: "Extra"; }' is assignable to type '{ readonly _tag: string; }'.
  17 |
  18 | test("a fourth variant is refused", () => {
  19 |   expect<UnwrittenStaging | { readonly _tag: "Extra" }>().type.not.toBeAssignableTo<Reader>();
     |                                                                                     ~~~~~~
  20 | });
  21 |
  22 | test("the row's word is the lost label's staging word", () => {
       at ./packages/audit/test/UnwrittenRow.tst.ts:19:85 ❭ a fourth variant is refused
> qadi-monorepo@0.4.0 test:tstyche /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd94/pin-wide
> node scripts/run-tstyche.mjs packages/audit/test/UnwrittenRow.tst.ts
run-tstyche: pass 1 of 2, tstyche.json (tsconfig.tstyche.json, floatingEffect off), skipping "under tsconfig.test.json"
···· TSTyche 7.2.5 at /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd94/pin-wide
```

### unwritten-pin: the reader narrowed without Staged
- scratch: pin-narrow at 703aafd646
- edit: unwrittenRow annotated over Exclude<UnwrittenStaging, Staged> with the Staged arm dropped; durabilityOf and the report's calls left as they are
- command: pnpm test:tstyche packages/audit/test/UnwrittenRow.tst.ts
- diff: 1ca9c881b7fac155e77cc9dcd49b7d9865a360c51f5915e59e61f12b41e0039a (1 files, +3 -2)
- exit: 1
- result: seen failing
- seen failing: packages/audit/test/UnwrittenRow.tst.ts :: the reader takes exactly the unwritten staging variants
```
Error: Type '{ readonly _tag: "NotWired"; } | { readonly _tag: "StageFailed"; }' is not the same as type '{ readonly _tag: "NotWired"; } | { readonly _tag: "Staged"; } | { readonly _tag: "StageFailed"; }'.
  13 |
  14 | test("the reader takes exactly the unwritten staging variants", () => {
  15 |   expect<Reader>().type.toBe<UnwrittenStaging>();
     |                              ~~~~~~~~~~~~~~~~
  16 | });
  17 |
  18 | test("a fourth variant is refused", () => {
       at ./packages/audit/test/UnwrittenRow.tst.ts:15:30 ❭ the reader takes exactly the unwritten staging variants
Error: Type '{ readonly _tag: "NotWired"; } | { readonly _tag: "StageFailed"; }' is not the same as type '{ readonly _tag: "NotWired"; } | { readonly _tag: "Staged"; } | { readonly _tag: "StageFailed"; }'.
  13 |
  14 | test("the reader takes exactly the unwritten staging variants", () => {
  15 |   expect<Reader>().type.toBe<UnwrittenStaging>();
     |                              ~~~~~~~~~~~~~~~~
  16 | });
  17 |
  18 | test("a fourth variant is refused", () => {
       at ./packages/audit/test/UnwrittenRow.tst.ts:15:30 ❭ the reader takes exactly the unwritten staging variants
> qadi-monorepo@0.4.0 test:tstyche /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd94/pin-narrow
> node scripts/run-tstyche.mjs packages/audit/test/UnwrittenRow.tst.ts
run-tstyche: pass 1 of 2, tstyche.json (tsconfig.tstyche.json, floatingEffect off), skipping "under tsconfig.test.json"
···· TSTyche 7.2.5 at /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd94/pin-narrow
uses TypeScript 6.0.3 with ./tsconfig.tstyche.json
fail ./packages/audit/test/UnwrittenRow.tst.ts
  × the reader takes exactly the unwritten staging variants
  + a fourth variant is refused
  + the row's word is the lost label's staging word
  + a Lost row without a word is not a row
Targets:    1 failed, 1 total
Test files: 1 failed, 1 total
Tests:      1 failed, 3 passed, 4 total
Assertions: 1 failed, 3 passed, 4 total
Duration:   2.2s
run-tstyche: pass 2 of 2, tsconfig.test.json (floatingEffect on), skipping "under the tstyche tsconfig"
···· TSTyche 7.2.5 at /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd94/pin-narrow
uses TypeScript 6.0.3 with ./tsconfig.test.json
fail ./packages/audit/test/UnwrittenRow.tst.ts
  × the reader takes exactly the unwritten staging variants
  + a fourth variant is refused
  + the row's word is the lost label's staging word
```

### shape: UnwrittenTag kept beside the real union
- scratch: shape-tag at b5553b677d
- edit: a committed export type UnwrittenTag re-added to AuditWriteOutcome.ts
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs shape
- diff: 8a2dbf25dbf2ff856b106cf9daf2cfb7fc6db6c75a1eaaa76cbc4e1edf565265 (1 files, +2 -0)
- exit: 1
- result: seen failing
```
UnwrittenTag appears in packages/audit/src/AuditWriteOutcome.ts
```

### shape: a second caller of the guard
- scratch: shape-caller at d3bfea61a0
- edit: a committed call of isCodecMade added in packages/audit/src/Retention.ts
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs shape
- diff: 9ef6de3c294586cd24c2ead37428e8fe4ff65468c859ac9394634d0a0fa8a66f (1 files, +2 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/Retention.ts names isCodecMade: only packages/audit/src/HostBatch.ts may
```

### shape: a moved name re-exported
- scratch: shape-reexport at 420d2cde75
- edit: a committed export type { LostWord } from "./AuditWriteOutcome.ts" added to AuditWriteReport.ts
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs shape
- diff: eb03dbf031e93ebb5f4114e3b27accdb9e25fdfca118011579438d57c7506119 (1 files, +2 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/AuditWriteReport.ts re-exports LostWord
```

### comments: a comment names the deleted row module
- scratch: comments-name at 59f17d21bf
- edit: a committed comment naming UnwrittenRow.ts added to AuditWriteReport.ts
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs comments --stage code
- diff: 090b523b2b000a53c87110936deb0021ac7c7361a18395b79863e7b7ab95161f (1 files, +2 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/AuditWriteReport.ts:279 names UnwrittenRow.ts: // The row once lived in UnwrittenRow.ts.
```

## Plan 18

### scan-ids: a Change History row's newest entry names a decision number
- scratch: v-scan-history at 41757bf6ce
- edit: a committed newest Change History entry of spec/README.md naming a decision number
- command: node .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs scan-ids
- diff: 3d4ed487eaf738a36c18759607ddf4f03fb6f880b88655d5f6c576b2b928cc0a (1 files, +1 -1)
- exit: 1
- result: seen failing
```
spec/README.md:13 names a decision number: > | Change History | 1.420 (2026-11-27): kept D-05 in the CCR-QD-486 row, naming the documents it revises so far (CCR-QD-486)
```

## Review fix 1

- circular: test(94): pin the span name encodeAuditEntry opens 027b5d31127d6d51a4a5c8c26d143813b1a26627 none; 244 files

- circular: test(94): pin that a second loaded copy of the entry module refuses the first copy's rows 4cfa172fd895d2cf60d5fcafb03b5f85bacde683 none; 244 files

- circular: test(94): assert that a good row is still admitted after a refusal ec39a859f1016b32edeebb68013aca9dddbf1f56 none; 244 files

- circular: docs(94): name the unwritten row in the module header of AuditWriteOutcome.ts 3ecfced8650754e7074c71ef3310047c804505fb none; 244 files

- circular: test(94): drop the ticket and decision ids from the unwritten row titles 72a0bbbc6a0c4ef7cde061eeb56c9750dbda1551 none; 244 files

### seen-failing: the span encodeAuditEntry opens renamed
- scratch: rf1-span at 7be4dd2212
- edit: the span name in AuditEntry.ts renamed from qadi.audit.encodeAuditEntry to qadi.audit.encode
- command: pnpm exec vitest run --project audit packages/audit/test/AuditEntry.test.ts
- diff: b26cc0f112a767cb528987ac14acffc2a014ed5f6c33bfc70ea1769856e1042b (1 files, +1 -1)
- exit: 1
- result: seen failing
- seen failing: packages/audit/test/AuditEntry.test.ts :: encodeAuditEntry encoding a record opens a span named qadi.audit.encodeAuditEntry
```
AssertionError: expected [ 'qadi.audit.encode' ] to deeply equal [ 'qadi.audit.encodeAuditEntry' ]
```

### seen-failing: the record shared across loaded copies through globalThis
- scratch: rf1-copy at 7be4dd2212
- edit: codecMade in AuditEntry.ts held in a registry on globalThis, shared by every loaded copy of the module
- command: pnpm exec vitest run --project audit packages/audit/test/AuditEntry.test.ts
- diff: f919f1f5f1147a35ea067f5f53a1c9df3c7660ac6ee2c915b6c265ba6848f53c (1 files, +2 -1)
- exit: 1
- result: seen failing
- seen failing: packages/audit/test/AuditEntry.test.ts :: a row made by another loaded copy of the entry module is refused as a row the codec did not make, and so is a row of this copy by the other
```
AssertionError: the step admitted the row
```

### seen-failing: the third refusal of one row spoils the next question
- scratch: rf1-next at 7be4dd2212
- edit: isCodecMade in AuditEntry.ts answers false, once, to a made row asked right after the third refusal of one value: the three asks of a case are answered as before and the closing admission of the good row is not
- command: pnpm exec vitest run --project audit packages/audit/test/ForeignRows.test.ts
- diff: 08e0fae7177fb74ba3a49288d372ef5b6aa7184ebf486d40c2f1da6bd4cd0255 (1 files, +15 -2)
- exit: 1
- result: seen failing
- seen failing: packages/audit/test/ForeignRows.test.ts :: each function that takes a batch refuses what the admission step refuses planRetention refuses each batch as the admission step refuses it
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows admitRows refuses a row's bare prototype at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows admitRows refuses a row's prototype with its fields at its index
- seen failing: packages/audit/test/ForeignRows.test.ts :: a row's prototype or its structured clone is refused by every function that takes rows admitRows refuses a row's structured clone at its index
```
AssertionError: now 1000, a valid maxAgeMs, a list with a hole: expected { index: 1, …(1) } to deeply equal { index: +0, …(1) }
AssertionError: expected false to be true
AssertionError: expected false to be true
AssertionError: expected false to be true
```

### house-style: a second importer of the guard
- scratch: rf1-hs-import at 7be4dd2212
- edit: Retention.ts imports and names isCodecMade
- command: node scripts/check-house-style.mjs
- diff: 32afd06ddfd337c492340838ba288e5da4081c082227cb78b9455b1e14a9e011 (1 files, +2 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/Retention.ts:23, 24  [audit-row-record] The audit row record, its guard, a predicate that narrows to a row, `instanceof`, `globalThis` or `Symbol.for` outside the row's module and the admission step.
    Only the codec records a row and only the admission step asks the guard; update AUDIT_ROW_RECORD_BUDGET and AGENTS.md section 6's table together.
1 house-style violation(s). See AGENTS.md.
```

### house-style: a second WeakSet in the audit package
- scratch: rf1-hs-set at 7be4dd2212
- edit: AuditArchive.ts declares a second WeakSet
- command: node scripts/check-house-style.mjs
- diff: 82372437294969152ce83597e7d2d94eecb651017eb7a9f3a96aded624ae891a (1 files, +2 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/AuditArchive.ts:12  [audit-row-record] The audit row record, its guard, a predicate that narrows to a row, `instanceof`, `globalThis` or `Symbol.for` outside the row's module and the admission step.
    Only the codec records a row and only the admission step asks the guard; update AUDIT_ROW_RECORD_BUDGET and AGENTS.md section 6's table together.
1 house-style violation(s). See AGENTS.md.
```

### house-style: a second reference to the record, a delete
- scratch: rf1-hs-delete at 7be4dd2212
- edit: madeByCodec also calls codecMade.delete
- command: node scripts/check-house-style.mjs
- diff: 062d649f77b3ff5f6ec3e91e522654c4ffed2dc689e47ca2021255f590c2b624 (1 files, +1 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/AuditEntry.ts  [audit-row-record] declares 6 audit row record token(s), found 7 at line(s) 131, 131, 151, 152, 165, 165, 166.
    The record has one declaration, one write and one read; update AUDIT_ROW_RECORD_BUDGET and AGENTS.md section 6's table together.
1 house-style violation(s). See AGENTS.md.
```

### house-style: a second predicate that narrows to a row
- scratch: rf1-hs-pred at 7be4dd2212
- edit: ArchiveFacts.ts declares a predicate x is AuditEntry
- command: node scripts/check-house-style.mjs
- diff: 00883084a9f6a160f0bfe5d0d6f1a6bce6e5da71ed558c0422a45ccf5d3fd8ee (1 files, +2 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/ArchiveFacts.ts:32  [audit-row-record] The audit row record, its guard, a predicate that narrows to a row, `instanceof`, `globalThis` or `Symbol.for` outside the row's module and the admission step.
    Only the codec records a row and only the admission step asks the guard; update AUDIT_ROW_RECORD_BUDGET and AGENTS.md section 6's table together.
1 house-style violation(s). See AGENTS.md.
```

### house-style: a registry on globalThis
- scratch: rf1-hs-global at 7be4dd2212
- edit: AuditArchive.ts reads globalThis
- command: node scripts/check-house-style.mjs
- diff: 3b86a61e1f785ae3e3cf4f1586c4abde3081321729daae4af99502e9e58389f8 (1 files, +2 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/AuditArchive.ts:12  [audit-row-record] The audit row record, its guard, a predicate that narrows to a row, `instanceof`, `globalThis` or `Symbol.for` outside the row's module and the admission step.
    Only the codec records a row and only the admission step asks the guard; update AUDIT_ROW_RECORD_BUDGET and AGENTS.md section 6's table together.
1 house-style violation(s). See AGENTS.md.
```

### house-style: an instanceof in the audit package
- scratch: rf1-hs-instanceof at 7be4dd2212
- edit: Retention.ts asks instanceof
- command: node scripts/check-house-style.mjs
- diff: b44b762db4f7912f4e94b782f4a3fed41f897789bd291a2aee194cf70c5c6e0f (1 files, +2 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/Retention.ts:23  [audit-row-record] The audit row record, its guard, a predicate that narrows to a row, `instanceof`, `globalThis` or `Symbol.for` outside the row's module and the admission step.
    Only the codec records a row and only the admission step asks the guard; update AUDIT_ROW_RECORD_BUDGET and AGENTS.md section 6's table together.
1 house-style violation(s). See AGENTS.md.
```

### house-style: the write moved out of madeByCodec
- scratch: rf1-hs-moved at 7be4dd2212
- edit: the codecMade.add call moves from madeByCodec into encodeAuditEntry, so the file's token count is unchanged
- command: node scripts/check-house-style.mjs
- diff: 0f42657c883f36546cdceee403754168951b356d33070f723eb1e1f472900923 (1 files, +1 -1)
- exit: 1
- result: seen failing
```
packages/audit/src/AuditEntry.ts  [audit-row-record-calls] `madeByCodec` does not call `codecMade.add`.
    The record is written only by the codec's own function and read only by the guard; a call moved elsewhere in the file keeps the count and loses the rule.
1 house-style violation(s). See AGENTS.md.
```

### house-style: the record exported from its module
- scratch: rf1-hs-export at 7be4dd2212
- edit: codecMade in AuditEntry.ts is exported
- command: node scripts/check-house-style.mjs
- diff: e82816dde56a2921771c7286937618203326068500895966ad1f65632b63860a (1 files, +1 -1)
- exit: 1
- result: seen failing
```
packages/audit/src/AuditEntry.ts  [audit-row-record-calls] `codecMade` is not declared as a top-level `const` that is not exported.
    The record is module-private: an exported or rebound record lets a host record a row of its own.
1 house-style violation(s). See AGENTS.md.
```

## Review fix 2

### house-style: a predicate to a row wrapped across two lines
- scratch: rf2-wrap at 4e098329b8
- edit: ArchiveFacts.ts declares a predicate whose clause is wrapped by hand, x is then AuditEntry on the next line
- command: node scripts/check-house-style.mjs
- diff: 6a855e1382293a5789b81ffb875cef142f81f2e9a4b53d17a3e1f9789995b82d (1 files, +3 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/ArchiveFacts.ts  [audit-row-record] The audit row record, its guard, a type predicate, a weak registry, `instanceof`, `globalThis`, `Symbol.for` or a whole-module reach of the row's module outside the row's module and the admission step: `x is
  AuditEntry` (line 39).
    Only the codec records a row and only the admission step asks the guard; update AUDIT_ROW_RECORD_BUDGET and AGENTS.md section 6's table together.
1 house-style violation(s). See AGENTS.md.
```

### house-style: a predicate to an import alias of the row
- scratch: rf2-alias at 4e098329b8
- edit: ArchiveFacts.ts imports AuditEntry as Row and declares a predicate x is Row
- command: node scripts/check-house-style.mjs
- diff: f1a04511a4d2340f40649aa88b049410f95c22c46512f505952bfc8d6bade5d0 (1 files, +3 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/ArchiveFacts.ts  [audit-row-record] The audit row record, its guard, a type predicate, a weak registry, `instanceof`, `globalThis`, `Symbol.for` or a whole-module reach of the row's module outside the row's module and the admission step: `x is Row` (line 40).
    Only the codec records a row and only the admission step asks the guard; update AUDIT_ROW_RECORD_BUDGET and AGENTS.md section 6's table together.
1 house-style violation(s). See AGENTS.md.
```

### house-style: a second registry that is a WeakMap
- scratch: rf2-weakmap at 4e098329b8
- edit: AuditArchive.ts declares a WeakMap registry
- command: node scripts/check-house-style.mjs
- diff: 97ff32b30e2f6654c8bb67b7203fd43e83a83b7e0826abb2efdb0d4451242544 (1 files, +2 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/AuditArchive.ts  [audit-row-record] The audit row record, its guard, a type predicate, a weak registry, `instanceof`, `globalThis`, `Symbol.for` or a whole-module reach of the row's module outside the row's module and the admission step: `WeakMap` (line 31).
    Only the codec records a row and only the admission step asks the guard; update AUDIT_ROW_RECORD_BUDGET and AGENTS.md section 6's table together.
1 house-style violation(s). See AGENTS.md.
```

### house-style: the guard reached through a namespace import by string key
- scratch: rf2-namespace at 4e098329b8
- edit: Retention.ts imports the row's module as a namespace and reads its guard as an element-access string
- command: node scripts/check-house-style.mjs
- diff: 7c37ef824a94217178b5951f3083c8fb5c73dff5a5fe931e195e70e7219f0919 (1 files, +3 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/Retention.ts  [audit-row-record] The audit row record, its guard, a type predicate, a weak registry, `instanceof`, `globalThis`, `Symbol.for` or a whole-module reach of the row's module outside the row's module and the admission step: `import * as Entry from "./AuditEntry.ts";` (line 29), `isCodecMade` (line 31).
    Only the codec records a row and only the admission step asks the guard; update AUDIT_ROW_RECORD_BUDGET and AGENTS.md section 6's table together.
1 house-style violation(s). See AGENTS.md.
```

### house-style: a dynamic import of the row's module
- scratch: rf2-dynamic at 4e098329b8
- edit: Retention.ts calls import of the row's module
- command: node scripts/check-house-style.mjs
- diff: d055e978e7e52e7105594ea8240abc7ade9491002ed2b5cd125b7cfb46ce8875 (1 files, +2 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/Retention.ts  [audit-row-record] The audit row record, its guard, a type predicate, a weak registry, `instanceof`, `globalThis`, `Symbol.for` or a whole-module reach of the row's module outside the row's module and the admission step: `import("./AuditEntry.ts")` (line 30).
    Only the codec records a row and only the admission step asks the guard; update AUDIT_ROW_RECORD_BUDGET and AGENTS.md section 6's table together.
1 house-style violation(s). See AGENTS.md.
```

### house-style: a registry on Symbol.for read by element access
- scratch: rf2-symbol at 4e098329b8
- edit: AuditArchive.ts reads Symbol["for"]
- command: node scripts/check-house-style.mjs
- diff: 42cec82e0e35bee698dbb3d0e67688199711957c00d255296f747f70834bba26 (1 files, +2 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/AuditArchive.ts  [audit-row-record] The audit row record, its guard, a type predicate, a weak registry, `instanceof`, `globalThis`, `Symbol.for` or a whole-module reach of the row's module outside the row's module and the admission step: `Symbol["for"]` (line 31).
    Only the codec records a row and only the admission step asks the guard; update AUDIT_ROW_RECORD_BUDGET and AGENTS.md section 6's table together.
1 house-style violation(s). See AGENTS.md.
```

### house-style: a budgeted file renamed, with a later rule also violated
- scratch: rf2-gone at 4e098329b8
- edit: HostBatch.ts renamed to HostBatchMoved.ts, and ArchiveFacts.ts declares a module-scope let, which a rule that runs after the audit row record rules reports
- command: node scripts/check-house-style.mjs
- diff: b7b75d7ddfa1f03f1f471d61a89edcccd885c2029dcadd83cff3515f2393bfc1 (2 files, +2 -0)
- exit: 1
- result: seen failing
```
packages/audit/src/HostBatch.ts  [audit-row-record] declares 2 audit row record token(s), found 0.
    The record has one declaration, one write and one read; update AUDIT_ROW_RECORD_BUDGET and AGENTS.md section 6's table together.
packages/audit/src/HostBatchMoved.ts  [audit-row-record] The audit row record, its guard, a type predicate, a weak registry, `instanceof`, `globalThis`, `Symbol.for` or a whole-module reach of the row's module outside the row's module and the admission step: `isCodecMade` (line 13), `isCodecMade` (line 99).
    Only the codec records a row and only the admission step asks the guard; update AUDIT_ROW_RECORD_BUDGET and AGENTS.md section 6's table together.
packages/audit/src/HostBatch.ts  [audit-row-record-names] packages/audit/src/HostBatch.ts is named by AUDIT_ROW_RECORD_BUDGET but does not exist: it was renamed or removed without the budget following.
packages/audit/src/ArchiveFacts.ts  [module-state] A module-scope let or var in library source: counter (line 39).
    A rebindable module-scope name is allowed only where AGENTS.md section 6 lists it with a reason (ADR-QD-184).
4 house-style violation(s). See AGENTS.md.
```
