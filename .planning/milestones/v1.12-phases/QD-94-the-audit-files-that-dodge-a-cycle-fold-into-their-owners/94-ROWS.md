# Rows ledger: the base titles of the touched test files

Every `describe`, `it` and `test` title that each of the five touched test files holds at `phase_base`, one line per title, each
with the fate it has now. `94-check.mjs rows` judges this file against the titles at `phase_base` and at HEAD, and
`rows --close` refuses any fate still `open`. A table-driven title (`${c.name}.${s.name}: ...`) is listed as written, once;
vitest expands it into one test per table row.

A line reads `- <base title> — <fate>`, where the fate is one of:

- `open`: the file is unchanged since `phase_base`
- `kept`: the title is in the file at HEAD
- `retargeted`: the title is in the file at HEAD and now asserts the same property over the folded module
- `renamed → <new title>`: the property is the same and the title changed
- `moved → <file> :: <title>`: the test lives in another file now
- `deleted — <reason; what holds the property now>`

The ledger rule: the commit that first edits a touched file sets, in that same commit, the fate of every one of that file's base
titles here. A title the phase adds to a file, absent at `phase_base`, is listed under a `### added` subsection of that file's
section by the commit that adds it.

Cross-check at `phase_base` (vitest's own count against this inventory): `ForeignRows.test.ts` 47 titles, 8 `describe` and 39
tests (vitest ran 39); `UnwrittenRow.test.ts` 8 titles, 3 `describe`, 3 plain tests and 2 table-driven titles that vitest
expands into 12 tests (vitest ran 15 = 3 + 12); the three `.tst.ts` files hold 5, 4 and 7 tests, 16 in all (tstyche ran 16).

## packages/audit/test/ForeignRows.test.ts

- archiveAuditTrail refuses a row the codec did not make — kept
- a parsed row with a null at and an extra key is ArchiveInputInvalid naming entries and its index — kept
- two plain rows numbered 1.5 and 2.5 are ArchiveInputInvalid, not a verified sequence — kept
- the index is the first row refused, after rows the codec made — kept
- a row with the codec's own bytes, parsed back, is still not one the codec made — kept
- an object with a real row's prototype and fields is not a row the codec made — kept
- null and a string in the list are refused by index — kept
- the rows are refused before a sequence break among them is looked for — kept
- rows the codec made are archived and read back, with no rows too — kept
- verifySequenceIntegrity refuses a row the codec did not make — kept
- two plain rows numbered 1.5 and 2.5 are ArchiveInputInvalid naming entries and its index — kept
- rows the codec made pass, and a sequence break is still SequenceIntegrityError — kept
- planRetention and planPurge refuse a row the codec did not make — kept
- planRetention names entries and the index of the first row refused — kept
- planRetention takes rows the codec made — kept
- planPurge refuses through the same rule, and its archive holds none of a plain copy — kept
- every function that takes rows refuses entries that are not a list — kept
- archiveAuditTrail fails ArchiveInputInvalid carrying the value given — kept
- verifySequenceIntegrity fails ArchiveInputInvalid carrying the value given — kept
- planRetention fails RetentionInputInvalid carrying the value given — kept
- planPurge fails the same way, before the archive is asked — kept
- a list is read as before: rows the codec made, and none — kept
- a refusal is read by its member, and each member carries only what it names — kept
- each archive refusal is one member with its own field — kept
- each retention refusal is one member with its own field — kept
- the refusals the functions give are the ones read: a writer failure and a plan failure — kept
- archiveAuditTrail refuses a keyMaterial its reader would refuse — kept
- a number keyId is refused by index, not archived for the reader to refuse — kept
- the index is the first item refused, after items the reader reads — kept
- a null item and a string item are refused by index — kept
- an item with a missing field or a non-string field is refused by index — kept
- a hole in the list is an item that is not key material — kept
- a value that is not a list is refused with the value given — kept
- a keyMaterial list is read once, so what is checked is what is written — kept
- an item field is read once, so a value that changes after the check is never archived — kept
- an item whose fields are accessors on its class is archived as its three fields — kept
- key material the reader reads is archived, with an extra key dropped — kept
- each function that takes a batch refuses what the admission step refuses — kept
- archiveAuditTrail refuses each batch as the admission step refuses it — kept
- verifySequenceIntegrity refuses each rows list as the admission step refuses it — kept
- planRetention refuses each batch as the admission step refuses it — kept
- planPurge refuses each batch as the admission step refuses it — kept
- a row the codec made cannot be changed afterwards — kept
- a write to sequenceNumber or to record throws and leaves the row as it was — kept
- a write to the row's record throws and leaves its at as it was — kept
- the codec freezes the record it built, not the object a host handed it — kept
- a frozen row equals its twin, hashes alike and is held by an archive — kept

### added

- a row's prototype or its structured clone is refused by every function that takes rows
- ${reader.name} refuses ${foreign.name} at its index

## packages/audit/test/HostBatch.tst.ts

- each public refusal union is its members spelled out — retargeted
- each public refusal union is its two fragments plus its own members — retargeted
- the shared members are one type in both unions — retargeted
- admitted rows are nominal — retargeted
- verifiedArchiveFacts takes only admitted rows — retargeted

## packages/audit/test/UnwrittenRow.test.ts

- one row per unwritten staging decides lost-ness (ARCH-95, D-05) — renamed → one row per unwritten staging decides lost-ness
- NotWired: lost, named not_wired — retargeted
- Staged: staging only, with no word — retargeted
- StageFailed: lost, named failed — retargeted
- durabilityOf and the lost label read the row (D-05) — renamed → durabilityOf and the lost label read the row
- ${c.name}.${s.name}: durability and lost label are the row's — retargeted
- the unwritten line warns exactly when the row says lost (D-05a) — renamed → the unwritten line warns exactly when the row says lost
- ${c.name}.${s.name}: Warn when lost, Info when staged — retargeted

## packages/audit/test/UnwrittenRow.tst.ts

- every unwritten staging variant is accepted — renamed → the reader takes exactly the unwritten staging variants
- a fourth variant is refused — retargeted
- the row's word is the lost label's staging word — retargeted
- a Lost row without a word is not a row — retargeted

## packages/audit/test/AuditEntry.tst.ts

- a literal is not a row — kept
- a spread of an encode-made row with a changed field is not a row — kept
- a spread of a decode-made row with a changed field is not a row — kept
- the writer refuses a plain row — kept
- the row is not a constructor — kept
- the row is not a schema — kept
- retention and purge accept the rows the codec makes — kept

### added

- the codec-made guard narrows an unknown entry to a row
