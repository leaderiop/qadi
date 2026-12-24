# @qadi/audit

## 0.13.0

### Minor Changes

- b8f5cb8: A caller's interruption of `record` is reported. `AuditDecisionSinkLive` lets a caller interrupt it only inside a store call (`stage`, `write`, `commit`), and the record is then reported once, through the same counters, log line and `onOutcome` as any other outcome: `Interrupted` with `StageUnanswered` inside the stage, `Interrupted` with the stage's answer inside the trail write, and `Written` with `CommitInterrupted` inside the commit. The breakers still count nothing for it.

  **Breaking.** `AuditWriteOutcome` gains `Interrupted`, `WrittenStaging` gains `CommitInterrupted`, `Durability` gains `Unknown`, and `InterruptedStaging` is a new export; an exhaustive match over any of them needs the new arms. `qadi_audit_writes_total` gains `interrupted` and `qadi_audit_staging_total` gains `stage_interrupted` and `commit_interrupted`; an interrupted entry is never counted as lost.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 4451011: **Breaking.** `AuditDecisionSinkLive`'s layer is now `Layer<DecisionSink, InvalidAuditSinkOption, AuditTrailPort>`, where its error was `never`. Building it with an option that cannot work fails with `InvalidAuditSinkOption`, naming the option and the value received. Refused: a `failureThreshold` that is not a positive safe integer (`NaN` built a breaker that never opened), a `resetTimeoutMs` that is not a finite, positive, whole number of milliseconds within the safe integers, and a `storeCallTimeout` that is not a positive duration (zero timed every store call out at once). A plain-number `resetTimeoutMs` must be whole; a string or `Duration` form is read to the nanosecond, as `Duration` keeps it, and must come to whole milliseconds (`"1.5 millis"` is refused, `"1.5 seconds"` accepted). For `storeCallTimeout` only, `Duration.infinity` is still accepted as no deadline. This is also a runtime break: `failureThreshold: Infinity` (a breaker that never opens) and `resetTimeoutMs: Duration.infinity` (a breaker that never leaves Open; unlike `storeCallTimeout`, the cooldown has no infinite opt-out) were accepted and are now refused, as is any value past `Number.MAX_SAFE_INTEGER`. Pass `Number.MAX_SAFE_INTEGER` for either to keep the effect; the sink has no option to run without its breaker. A composition that passes no options, or valid ones, behaves as before; code that annotates the layer, or an `Effect` that provides it, with an error of `never` must widen it.

  The breaker's rules are now one transition function. Its status and announcements are unchanged, and the trail breaker's metric (`trailBreakerTransitionsTotal`, package-private) keeps its id. `InvalidAuditSinkOption` is exported.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 4451011: **Breaking.** `AuditEntryNotEncodable` is removed: `encodeAuditEntry` fails with, and `AuditDecisionSinkLive`'s `onRefused` receives, `@qadi/core`'s `SinkRecordNotEncodable`, the error `decisionSinkForwarding` and `DecisionLogHttp` already report. It has the same `evaluationId`, `recordTag` and `refusal` fields. Its `reason` field is gone, and `describeEncodeRefusal(e.refusal)` gives the same sentence; like `reason`, it may carry caller text (an `EncodeFailed` sentence includes a throwing getter's message), so it is for diagnosis in code holding the refusal, not for a log line. To log a refusal, annotate `encodeRefusalAnnotations(e)`, which is what the default warning carries: no value from the record, though `qadi.path` is made of the record's own keys, so a resource keyed by data puts that key in the line (INV-QD-104). `Effect.catchTag("AuditEntryNotEncodable", …)` becomes `Effect.catchTag("SinkRecordNotEncodable", …)`, and an `onRefused` annotated with the old class takes `SinkRecordNotEncodable` instead. `AuditWriteOutcome`'s `Refused.refusal` has the new type too.

  The refusal warning, every other log line, every metric and every span attribute are unchanged. Whether an unwritten entry was lost is now decided in one place, with the same output.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- ac7578f: **Breaking.** An audit row is a value only its codec makes, so the archive writer never receives a row its own reader refuses. Six changes:

  - `AuditEntry` is a type that only `encodeAuditEntry` and `decodeAuditEntry` make, and the exported `AuditEntry` schema value is removed. An object literal or a spread of a row is not an `AuditEntry` and does not compile where one is wanted. A store's sequence number reaches a row when the store returns the row, through `decodeAuditEntry({ record, sequenceNumber })`.
  - `SequenceNumberInvalid` is removed. A row's number is a safe integer by construction, because `decodeAuditEntry` refuses any other as `Malformed`, so `verifySequenceIntegrity` and `archiveAuditTrail` fail `SequenceIntegrityError` for the sequence alone.
  - `undated` is removed from `planRetention`, `RetentionPlan` and `PurgePlan`. A row's `at` is finite, so `planRetention` returns `{ retained, expired }` and `planPurge` returns `{ purge, retain, unarchived }`.
  - `archiveAuditTrail` fails the new `ArchiveInputInvalid`, with the refusal `NowNotFinite` and the value given, for a `now` that is `NaN` or an infinity, before it reads the sequence facts; it archived such a bundle with a `null` `createdAt` that `readAuditArchive` refused. It also reads the `keyMaterial` list once and each item's fields once, and writes each item as its three declared fields, `keyId`, `algorithm` and `publicKey`, and no other property of a wider value, so what it checked is what it wrote.
  - The codec records each row it makes, so a value the codec did not make is refused at run time where the type cannot stop it: a row a store client returns as `any`, or a JavaScript caller's object. `archiveAuditTrail`, `verifySequenceIntegrity`, `planRetention` and `planPurge` fail on the first such entry with the refusal `EntryNotMadeByCodec` and its `index`, and on `entries` that is not a list (`undefined`, `null`, an object) with `EntriesNotAList` and the value given, instead of a `TypeError`. `archiveAuditTrail` also holds `keyMaterial` to the reader's own schema, so an item typed `any` with a number `keyId` is refused instead of archived for the reader to refuse, and a `null` item or a value that is not a list fails with a typed error instead of a `TypeError`: it fails `ArchiveInputInvalid` with `KeyMaterialItemRefused` and the `index` of the first item refused, or `KeyMaterialNotAList` and the value given. `ArchiveInputInvalid` and `RetentionInputInvalid` carry a `refusal`, a member of the closed `Data.TaggedEnum` `ArchiveInputRefusal` (`NowNotFinite`, `KeyMaterialNotAList`, `KeyMaterialItemRefused`, `EntriesNotAList`, `EntryNotMadeByCodec`) or `RetentionInputRefusal` (`NowNotFinite`, `MaxAgeInvalid`, `EntriesNotAList`, `EntryNotMadeByCodec`), read with `Match.tagsExhaustive`; a member holds `unknown` only where it carries the value given, and an `index` is a number. `RetentionInputInvalid` carries its `refusal` in place of the `field` and `value` it had. `verifySequenceIntegrity` can fail `ArchiveInputInvalid` as well as `SequenceIntegrityError`. A row read back through `decodeAuditEntry` or made with `encodeAuditEntry` is unaffected, except that the codec freezes each row it makes and the `record` object it built, so a write to a row's `sequenceNumber` or to its `record` throws a `TypeError` in strict mode.
  - `decodeAuditEntry` reads the row's envelope before its record. A row that is not an object, has no record or carries an undeclared top-level key is refused with the strict decoder's own message, and a row that is bad in both places is refused for the envelope. Every refusal tag, and every row it accepts, is unchanged.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- e95a349: Audit staging runs under two circuit breakers of its own, one for `stage` and one for `commit`, each built from the same three options (`failureThreshold`, `resetTimeoutMs`, `storeCallTimeout`) when a staging port is wired. A record no longer waits on a staging store that keeps failing: while the stage breaker is open, a stage is not attempted and is reported as `StageShed`, and while the commit breaker is open, a commit is not attempted and is reported as `CommitShed`, each reported like any other outcome. A late or failed stage counts toward the stage breaker and a late or failed commit toward the commit breaker, so a stage that succeeds never hides a commit that keeps failing. The trail breaker and the two staging breakers never move one another.

  **Breaking.** A match over `WrittenStaging` gains `StageShed` and `CommitShed`, and a match over `UnwrittenStaging` gains `StageShed`; an exhaustive `Match.tagsExhaustive` over either stops compiling until the new arms are added. The public `AuditPortReply` union gains `Held` and `HeldUninterruptibly`, so an exhaustive match over it needs two more arms.

  `qadi_audit_staging_total` gains the words `stage_shed` and `commit_shed`, and `qadi_audit_entries_lost_total` gains `staging: "shed"`, so a dashboard or alert keyed on the closed set of words meets new ones. The new metrics `qadi_audit_stage_circuit_breaker_transitions_total` and `qadi_audit_commit_circuit_breaker_transitions_total` count the stage breaker's and the commit breaker's transitions; the trail breaker's metric is unchanged.

  `AuditPortReply` gains `Held({ started, release })`, which opens `started` when the store call starts and answers `Ok` once `release` opens, so a test can hold a store call open. `AuditPortReply.HeldUninterruptibly({ started, release })` holds a store call open even through a store deadline, as an adapter that makes itself uninterruptible does.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

### Patch Changes

- bbd3a5c: A host's batch is admitted by one step, in one order (`now`, then key material or `maxAgeMs`, then the rows); every refusal is unchanged.

  A refused batch no longer opens the `qadi.audit.verifySequenceIntegrity` span (a refused `verifySequenceIntegrity` opens none; a refused `archiveAuditTrail` opens only its own).

  `planRetention` and `planPurge` read `maxAgeMs` once, and refuse a policy that is not an object as `MaxAgeInvalid` instead of throwing on `null` and `undefined`.

  A `maxAgeMs` that is not a number (`null`, a boolean, a string, a list, a boxed number, an object with its own `valueOf`, a Symbol) is refused as `MaxAgeInvalid` with the value given, instead of being read as `0` (which selected every archived row for purge), converted through its `valueOf`, or thrown on.

  Rows are read once: `archiveAuditTrail`, `verifySequenceIntegrity`, `planRetention` and `planPurge` judge the rows they checked, so a list that answers differently when read again can no longer make `archiveAuditTrail` return a bundle `readAuditArchive` refuses (INV-QD-399).

  No export changes.

- 184fcf2: No export changes. The audit package's two package-private modules that existed only to avoid an import cycle are folded into the modules that own their concepts: the record of rows the codec made into the row's module, and the unwritten row into the write outcome's module.
- 2716def: `decodeAuditEntry` and `readAuditArchive` now decode a row or an archive entry whose record carries an unknown top-level key nested past the decode bound. It was `TooDeep`. With `version: 3` it is `UnsupportedVersion`. The row's and the archive's own unknown keys are still refused. This follows from `@qadi/core`'s record wire; see its entry.
- 0f96ec5: `decodeAuditEntry` reads a row's record once, through `@qadi/core`'s strict decode, and the entry holds that decode's JSON form. Entries are identical to before over every existing case, including an unknown envelope key dropped and a record nested past the decode bound refused.
- e95a349: A half-open circuit breaker no longer gives up on a probe that is still running when `resetTimeoutMs` passes. The claimed window is kept as long as the probe's store calls can take (one `storeCallTimeout`: each permit covers one store call), so a slow but healthy store closes the breaker again instead of being abandoned and reopened. With `storeCallTimeout: Duration.infinity` a claimed window is kept one more `resetTimeoutMs`, after which a hung probe is released. An input with several invalid options is now refused for `storeCallTimeout` first. No option, export or type changes.
- bbd3a5c: No export changes. The barrel names its exports per module; the sequence check is declared in the archive facts module.
- 9c85c38: A store call the audit sink makes is now guarded in one place, so its deadline always counts as a failed attempt on its breaker and a half-open probe's window is always its own deadline. No option, export, type, metric or span changes.
- 4451011: `AuditDecisionSinkLive` names itself, so a failure the core emitter reports says `AuditDecisionSinkLive`. Nothing else changes.
- 7260366: **Breaking.** The sink wire is version 1, read alone. `WIRE_VERSION` is `1` and `WIRE_VERSIONS` is `[1]`, typed `readonly [1]`; `encodeSinkRecord`, `decodeSinkRecord`, `decodeStoredRecord`, `@qadi/audit`'s `decodeAuditEntry` and `@qadi/devtools`' source write and read that one version. Every other version, 2, 3 and 4 included, and a record with no `version`, is refused as `UnsupportedVersion` carrying `supported: [1]`. A record written by any earlier build, an audit row included, is not readable, which is acceptable because Qadi is pre-release and nothing durable has been stored at an earlier version; a reader of this release that meets one refuses it by its version, loudly, and does not guess.

  Version 1 is the shape the wire has now: a record's outcome is one tagged value (`Decided`, `Failed` or `Withheld`), a trace may carry the optional `undetermined` mark, and a record may carry the optional `traceId`, `spanId`, `policyRef` and `erased` keys. It states `erased` because a redacted record's resource and text positions mean something different from an original's, and a reader that ignored the key would show a redacted record as the original; ADR-QD-096's rule for the future stands, so a change to the content a record carries needs a new version.

  `WIRE_VERSIONS`'s type narrows from `ReadonlyArray<2>` to `readonly [1]`. Replace a literal `2` or `3` in a `supported` check or a pinned fixture with `1`, re-encode any stored record with this release's `encodeSinkRecord`, and upgrade every reader before a writer reaches it. See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- Updated dependencies [b8f5cb8]
- Updated dependencies [81cb9cc]
- Updated dependencies [bbd3a5c]
- Updated dependencies [4451011]
- Updated dependencies [631a15e]
- Updated dependencies [2716def]
- Updated dependencies [e95a349]
- Updated dependencies [7260366]
- Updated dependencies [631a15e]
- Updated dependencies [631a15e]
- Updated dependencies [2716def]
- Updated dependencies [7260366]
- Updated dependencies [5784bbd]
- Updated dependencies [631a15e]
- Updated dependencies [184fcf2]
- Updated dependencies [7260366]
- Updated dependencies [7260366]
- Updated dependencies [4451011]
- Updated dependencies [9c85c38]
- Updated dependencies [184fcf2]
- Updated dependencies [bbd3a5c]
- Updated dependencies [e95a349]
- Updated dependencies [631a15e]
- Updated dependencies [bbd3a5c]
- Updated dependencies [7260366]
- Updated dependencies [e95a349]
- Updated dependencies [7260366]
- Updated dependencies [631a15e]
- Updated dependencies [e95a349]
- Updated dependencies [7260366]
- Updated dependencies [631a15e]
- Updated dependencies [5784bbd]
- Updated dependencies [184fcf2]
- Updated dependencies [2716def]
- Updated dependencies [631a15e]
- Updated dependencies [b8f5cb8]
- Updated dependencies [5784bbd]
- Updated dependencies [631a15e]
- Updated dependencies [e95a349]
- Updated dependencies [2716def]
- Updated dependencies [0f96ec5]
- Updated dependencies [631a15e]
- Updated dependencies [7260366]
- Updated dependencies [e95a349]
- Updated dependencies [0f96ec5]
- Updated dependencies [ed48882]
- Updated dependencies [7260366]
- Updated dependencies [4451011]
- Updated dependencies [0f96ec5]
- Updated dependencies [4451011]
- Updated dependencies [2716def]
- Updated dependencies [2716def]
- Updated dependencies [7260366]
- Updated dependencies [4451011]
- Updated dependencies [4451011]
- Updated dependencies [4451011]
- Updated dependencies [0f96ec5]
  - @qadi/core@0.13.0

## 0.12.0

### Minor Changes

- e0365e0: The archive's rules are computed once. `archiveAuditTrail` and `readAuditArchive` now share one internal computation of an archive's order (sequenced entries by number, then unsequenced ones in the order given), its `sequenceIntegrityVerified` claim (at least two sequenced entries) and its first sequence gap or duplicate, so the reader cannot drift from the writer. Every bundle that was written and read back is still written and read back, and every `ArchiveRefusal` and its payload is unchanged (ARCH-48, ADR-QD-110).

  **Breaking.** `verifySequenceIntegrity` and `archiveAuditTrail` now fail with the new `SequenceNumberInvalid` (`index`, `sequenceNumber`) when a `sequenceNumber` is not a safe integer, before looking for a gap or duplicate. Before, the writer archived `1.5` or `2 ** 53` with `sequenceIntegrityVerified: true`, and `readAuditArchive` refused that bundle as `EntryNotDecodable`; a duplicate past `2 ** 53` also passed the check. Code that reads `expectedSequence` from the failure should narrow on `_tag === "SequenceIntegrityError"` first.

- 965ff14: An audit store call has a deadline. `AuditDecisionSinkLive` bounds every `stage`, `write` and `commit` call by the new `AuditDecisionSinkOptions.storeCallTimeout?: Duration.Input` (default 5 seconds; `Duration.infinity` opts out). Before, a store call that never settled held the decision with it, since `evaluate` awaits `record`, and the circuit breaker never opened, because it counts only calls that end. A call that reaches the deadline is a failed call: a write is `WriteFailed` and counts toward the breaker, a stage or commit is a staging failure, and each is reported through the existing `qadi_audit_writes_total`, `qadi_audit_entries_lost_total` and log lines. A store that is healthy but slower than 5 seconds now loses writes: raise `storeCallTimeout` for it. An adapter that makes itself uninterruptible is not bounded (ARCH-62, ADR-QD-126).

  `AuditTrailPortTest` and `AuditStagingPortTest` answer each call from a script: new public `AuditPortReply` (`Ok`, `Fail`, `Die`, `Interrupt`, `Never`, `Latch`) and the script types `AuditTrailScript`, `AuditStageScript` and `AuditCommitScript`, taken as `write`, `stage` and `commit`. Each double also logs every call it receives (`calls()`, `stageCalls()`, `commitCalls()`).

  **Breaking.** `AuditTrailPortTestOptions.failWith` and `AuditStagingPortTestOptions.failStageWith`/`failCommitWith` are removed. Replace `failWith: (entry) => new AuditWriteError({ entry, cause })` with `write: () => AuditPortReply.Fail({ cause })`, and the staging options with `stage`/`commit` scripts of the same shape. The double now builds `AuditWriteError`/`AuditStagingError` itself, and a commit's `Fail` carries the entry staged under its handle.

- b655b3b: Every record `AuditDecisionSinkLive` receives now has exactly one reported outcome. An entry lost after a failed trail write (unwired, or after a failed `stage()`) is now logged as `audit entry dropped: trail write failed and ...` with its `evaluationId`, where it used to leave only a `write_failed` count; a staged entry that was not written is logged at info. `qadi_audit_writes_total` now counts breaker-refused records too, under a new `outcome="skipped_open"` label, so `sum(qadi_audit_writes_total)` is the number of records received (a dashboard dividing by it sees the denominator grow during an outage); a new `qadi_audit_entries_lost_total{after, staging}` counter counts entries held by neither the trail nor staging. New `AuditDecisionSinkOptions.onOutcome` receives each record's `AuditWriteOutcome` (exported, with `WrittenStaging`, `UnwrittenStaging`, `Durability` and `durabilityOf`) so a caller can dead-letter a lost entry; `record` now has a `qadi.audit.record` span carrying the outcome and its durability. No metric label or log message is renamed (ADR-QD-056, ARCH-35).
- b655b3b: **Breaking, for subpath importers only.** The `./*` subpath export is removed from `@qadi/core`, `@qadi/audit`, `@qadi/http`, `@qadi/testing`, `@qadi/promise`, `@qadi/predicate-sql` and `@qadi/predicate-prisma`. A package's entry points are now a closed list: the root, and (for `@qadi/devtools`) `./react`. A module kept out of a barrel is no longer importable, so `@qadi/core/TreeFold`, `/Compare`, `/FieldLattice`, `/FieldPath`, `/PortAccess`, `/PortDerivation`, `/ShortCircuit` and `@qadi/audit/CircuitBreaker` are gone with no replacement, and importing a barreled module by subpath (`@qadi/core/Policy`) now fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`. Migration: import the same names from the package root (`import { hasRole } from "@qadi/core"`); every barreled module is re-exported with `export *`, so each of its names is still there. No repository code imported a subpath. Enforced by gate 13's `ENTRY` check and gate 14's check 3b (ADR-QD-099).
- b655b3b: An encode refusal is described once, in core, and every adapter reports one the same way.

  `@qadi/core` adds `encodeRefusalPath`, `encodeRefusalAnnotations` (and its `EncodeRefusalAnnotations` type), `describeEncodeRefusal` and `reportEncodeRefusal`. The three pure readings sit beside `EncodeRefusal`; the reporter calls an adapter's hook once or logs its message with the same three annotations, and contains a hook that throws.

  `@qadi/audit` no longer drops a refused record silently: `AuditDecisionSinkLive` logs a warning naming the refusal, its path and the `evaluationId`, or calls the new `AuditDecisionSinkOptions.onRefused`. **Breaking:** `AuditEntryNotEncodable` carries a required `evaluationId`, so code that constructs the class must supply it. Nothing in this repository does.

  `@qadi/http`: an `onRefused` that throws no longer ends the decision stream or empties `/__decisions/backlog`; the failure is logged and the next record is still served.

- b655b3b: **Breaking.** A purge selects only rows an archive read back from storage holds. New `readAuditArchive(input: unknown)` reads a stored `AuditArchive` bundle back (every entry through `decodeAuditEntry`, the count, the sequence check, the order `archiveAuditTrail` writes and the `sequenceIntegrityVerified` claim) and returns `Result<VerifiedArchive, ArchiveNotVerified>`, each failure one of seven `ArchiveRefusal`s. `VerifiedArchive` cannot be built by hand. New `planPurge(entries, policy, now, archive)` is the only function that returns rows to delete: a row is in `purge` only when it is past its age and the archive holds it (two identical rows need two archived copies); an expired row the archive lacks is retained and listed in `unarchived`. A `VerifiedArchive` proves what the stored bytes say, not that the store is durable or untampered.

  Removed: `getPurgeableEntries` and `enforceRetention` (use `planPurge`, or `planRetention` for an age report); `RetentionPlan.purged` is now `RetentionPlan.expired`; the decommissioning checklist (`makeDecommissioningChecklist`, `completeDecommissioningStep`, `DecommissioningChecklist`, `DecommissioningStep`, `DecommissioningStepId`, `UnknownDecommissioningStep`), whose procedure is now an unenforced list in the README. A bundle written before the 2026-09 correction, whose `sequenceIntegrityVerified` was a vacuous `true`, is refused as `UnbackedClaim`; re-bundle its entries with `archiveAuditTrail` (ADR-QD-056, ARCH-38).

- b655b3b: Retention no longer deletes on an impossible age. `getPurgeableEntries` selected every row for `at = -Infinity` (a stored `-1e400`), `now = +Infinity` or a negative `maxAgeMs`; a row is now purgeable only with a finite `at` and `now`, `maxAgeMs >= 0` and `now - at > maxAgeMs`. New `planRetention(entries, policy, now)` returns `Result<RetentionPlan, RetentionInputInvalid>` (`{ retained, purged, undated }`; a non-finite `at` is retained and `undated`), and the two older functions project it (on a refusal they purge nothing). `decodeAuditEntry` and `decodeSinkRecord` now refuse, as `Malformed`, a non-finite `at` (a stored `1e400`) and a non-integer `sequenceNumber`: values no encoder ever emitted, so no wire version bump.
- b655b3b: A captured signature now answers the question it was captured for. Before, `signatureObligationHandler` gave `capture` no resource, so a flow that stored what it captured stored it subject-wide: a default-scope `hasSignature` could not find it and `scope: "Any"` found it for every resource. **Breaking:** `SignatureCaptureRequest` gains required `evaluationId`, `resourceId`, `action` and `resource` (code that constructs a request must supply them; `capture` implementations just receive more), and `signatureObligationHandler` takes an `ObligationDischarge` and no longer requires `CurrentSubject`: the signer is the subject the allow was decided for. A `capture` that returns a signature for a different signer or meaning than asked now fails the discharge (`SignatureCaptureError`). **Breaking:** `signatureObligationHandler` now refuses a discharge whose question has a resource with no string id (absent, numeric, an object) with `SignatureCaptureError`, before `capture` runs, where 0.11.0 captured it and it was stored subject-wide, which a `scope: "Any"` check would then grant on every resource. A question with no resource at all still records subject-wide. New `SignatureLedger`, `signatureHistoryFromLedger`, `ledgerEntryOf` and `SignatureLedgerTest`: pass `{ ledger }` to the handler and the signature `capture` returned is recorded and read back as `SignatureHistory`; a ledger that cannot record fails the discharge. The ledger is a keyed store: an adapter implements `append(key, entry)` and `entriesAt(key)` over the opaque `SignatureLedgerKey` that `ledgerKeyOf(pair)` mints from a `LedgerPair` (a persisted format, `[1,"alice","doc-1"]`, frozen), and `signatureHistoryFromLedger` derives the exact-pair read, failing it as `SignatureHistoryUnavailable` (cause `SignatureLedgerReadError`) if the store answers a row stored under another key or signed by someone else. `checkSignatureLedger` and `checkSignatureHistoryScoping` check a deployment's real store against case-folding, trimming, Unicode-normalising, wildcard-reading and lossy mistakes, and return what they find as `LedgerConformanceViolation`s (`LedgerConformanceOptions` names a namespace for a shared table). Without a ledger, `capture` must persist where your `SignatureHistory` reads, keyed by the request.
- c392315: **Breaking.** Two refusals for input nested past the decode bound are now reported as too deep, not as malformed.

  - `ArchiveRefusal` gains `TooDeep { maxDepth }`: `readAuditArchive` refuses a stored archive nested past `MAX_DECODE_DEPTH` outside its entries, before any decode, where it was `Malformed`. An entry nested too deep is still `EntryNotDecodable`.
  - `decodeAuditEntry` refuses a row nested past the bound outside its record as `DecodeRefusal.TooDeep`, where it was `DecodeRefusal.Malformed`.

  Migration: add a `TooDeep` arm to any exhaustive match on `ArchiveRefusal`; treat a `DecodeRefusal.TooDeep` as you treat `Malformed` unless you want the distinction.

### Patch Changes

- 965ff14: Each package's metrics are declared once, in a module its own tests import, and those tests read them by reference instead of matching an id string (ARCH-61, ADR-QD-123): `@qadi/audit`'s write, staging, lost-entry and circuit-breaker counters, and each compiler's compile counter, now in `CompileMetrics.ts`. Nothing is added to any package's public exports, and every metric id, description, type and series is unchanged, so an exporter sees the same metrics.
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [965ff14]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [965ff14]
- Updated dependencies [c392315]
- Updated dependencies [e9c7afc]
- Updated dependencies [965ff14]
- Updated dependencies [965ff14]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [e0365e0]
- Updated dependencies [c392315]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [aab8757]
- Updated dependencies [e0365e0]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [965ff14]
- Updated dependencies [c392315]
- Updated dependencies [c392315]
- Updated dependencies [aab8757]
- Updated dependencies [e0365e0]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [c392315]
  - @qadi/core@0.12.0

## 0.11.0

### Minor Changes

- 9d9f249: One wire format: this release reads and writes only the formats 0.10 writes — record wire version 2, `{ environment, record }` stream envelopes, and `version: 2` hydration payloads. Every older format is refused, and each refusal is reported with its own reason (ADR-QD-096, ADR-QD-097 and ADR-QD-078, amended 2026-10-06; INV-QD-099 retired).

  **Migration — read this first. Audit rows written before 0.10 (wire version 1, no `version` key) are no longer readable. Before upgrading anything that reads an audit store, re-encode every pre-0.10 row as version 2 with 0.10.x: read it with `decodeAuditEntry` and write it back with `encodeAuditEntry` from `@qadi/audit@0.10`, which reads version 1 and writes version 2. A row that is not migrated is refused by this release as `UnsupportedVersion` with `version: undefined`. It is reported, never skipped, never upgraded.** A peer on 0.9 or earlier, such as a forwarding sender or a `/__decisions` server, writes version-1 records and bare frames. **It must upgrade (0.10 or later is enough). There is no compatibility path.** A deployment that is entirely on 0.10 has nothing else to migrate. The website's "Upgrading to 0.11" page has the full guide.

  - **Breaking (`@qadi/core`):** `decodeSinkRecord`/`decodeSinkRecordString` read wire version 2 only. A record with no `version` (a pre-0.10, version-1 record), or with any version other than 2, is refused as `DecodeRefusal.UnsupportedVersion`. `version` is `undefined` when absent. The record is never upgraded and never given a sentinel subject or an outcome. The pre-0.5 `failed.code` tolerance went with the version-1 reader. A JSON value that is not an object is still `Malformed`. `SinkRecordJson` is now the version-2 encoded type alone, not a union of versions. `WireVersion` narrows to `2` and `WIRE_VERSIONS` to `[2]`; both stay exported, because `UnsupportedVersion.supported` reports them.
  - **Breaking (`@qadi/core`):** `DecodeStoredRecordOptions` is removed, along with its deprecated `legacyEnvironment` (scheduled for removal when it shipped). `decodeStoredRecord` and `decodeStoredRecordString` take no options, and a bare record (what a server older than 0.10 sends) is refused as `Malformed`.
  - **Breaking (`@qadi/audit`):** `AuditEntry.record` is version-2 bytes only. A store adapter no longer needs to narrow on `"version" in entry.record`. `decodeAuditEntry` refuses a pre-0.10 row as `UnsupportedVersion` (see the migration above). `AuditArchive`'s `archiveVersion` stays `"1"`, and an archive bundled before 0.10 is migrated entry by entry.
  - **Breaking (`@qadi/devtools`):** `sourceFromEventSource` loses `legacyEnvironment`. A bare frame is reported as `"not-a-record"`, and a version-1 record as `"unsupported-version"`. A `message` frame that arrives before `synced` no longer ends the prelude wait as a sign of an "older server". Every server since 0.10 sends the prelude first, so such a frame is delivered live. `syncTimeout` still bounds the wait for a server whose prelude has not arrived, which leaves the backlog absent.
  - **Breaking (`@qadi/react`):** `hydrateDecisions` reads `version: 2` payloads only, as scheduled when 0.10 deprecated the older reader. A payload with no `version` (the format 0.9 and earlier wrote) is dropped whole as `UnsupportedPayloadVersion`, counted and reported like any other unsupported version, and the client re-decides those questions. `DehydratedDecisionsV1`, `DehydratedEntryV1` and `DehydratedPayload` are removed. `hydrateDecisions` and `QadiAtoms.hydrate` take `DehydratedDecisions`.

### Patch Changes

- Updated dependencies [9d9f249]
  - @qadi/core@0.11.0

## 0.10.0

### Minor Changes

- 1fd8700: `@qadi/audit`: the circuit breaker's half-open probe protocol now lives inside `CircuitBreaker.withPermit`, and three defects found while moving it are fixed.

  **Fixes.** A probe interrupted while `stage()` was in flight used to hold its claim until the half-open age-out, doubling recovery time to twice `resetTimeoutMs`; the claim is now released on every exit from the moment it is taken. A write failure settling on an already-`Open` breaker no longer re-announces an `Open` transition (over-counting `qadi_audit_circuit_breaker_transitions_total`) or restarts the open window. A write's outcome now counts only toward the window that admitted it, so a late failure from before a trip cannot reopen a newer half-open window. Comments and BEH-QD-251 no longer claim that a caller's interruption of a write reaches the breaker; it is not a store failure.

  **Breaking, for `@qadi/audit/CircuitBreaker` subpath imports only.** The `CircuitBreaker` interface is now `status` plus `withPermit`; `recordSuccess`, `recordFailure`, `claimProbe` and `releaseProbe` are no longer members. `Permit`, `Admitted` and `Refused` are new exports. `@qadi/audit`'s barrel and `AuditDecisionSinkLive` behave as before.

- 1fd8700: The decision-record wire is versioned, a decision's outcome on it is exclusive, and a reader ignores envelope metadata it does not know (ADR-QD-096, INV-QD-098, INV-QD-099).

  **Rollout — read this first. This release writes wire version 2, and a reader on an earlier release refuses it. Upgrade every _reader_ of decision records — devtools panels, aggregators, audit tooling, anything that decodes another process's records or another deployment's audit rows — to this version before any _writer_ (`decisionSinkForwarding`, `decisionStreamRoute`, `AuditDecisionSinkLive`).** The change was planned as three releases — readers of both versions first, then writers defaulting to version 2 with a `wireVersion: 1` option to hold a lagging fleet, then the option's removal — and ships as one, so there is no option to hold a writer at version 1: the order above is the only lever. A process that reads its own records (the in-process devtools, a store written and read by one deployment) is unaffected.

  - **Two wire versions, both read.** Version 1 is the wire every earlier release wrote (no `version` key; the outcome as `decided` or `failed`), and is read for good, so audit rows written by any earlier release — including `@qadi/audit` 0.3/0.4 rows whose error still carries the `code` 0.5.0 dropped — keep reading. Version 2 adds `version: 2` and carries the outcome as one tagged value, `outcome: { _tag: "Decided", decision } | { _tag: "Failed", error }`; it is what every sender now writes. Any other `version` is refused as `UnsupportedVersion`. `WireVersion` (`1 | 2`) and `WIRE_VERSIONS` are exported.
  - **A newer sender's extra envelope field no longer refuses the record.** A top-level key a reader does not declare is ignored; a key it does not declare anywhere nested — inside the policy, the trace, the decision or the error — is still refused.
  - **Breaking (`@qadi/core`):** a decision record naming neither outcome, or both, is now refused as `Malformed` instead of decoding to an invented `MissingResource` error (indistinguishable by `ACL004` from a real resolver failure) or a silently chosen `decided`. `DecodeRefusal` gains `UnsupportedVersion { version, supported }`, so an exhaustive match over it needs an arm. `SinkRecordJson` is the closed union of version-1 and version-2 bytes, and a consumer of `send`'s value reading `decided`/`failed` must read version 2's `outcome` instead (or narrow on `"version" in json`).
  - **Breaking (`@qadi/audit`):** `AuditEntry.record` is that union: new rows are version 2, and a store adapter reading `entry.record.decided` directly must narrow on `"version" in entry.record`. `decodeAuditEntry` reads both versions with the same leniency and strictness as the core decode; it is the one re-parse path — the `AuditEntry` schema alone silently strips a typo inside a stored policy. `AuditArchive`'s `archiveVersion` stays `"1"`.
  - **Breaking (`@qadi/http`):** frames on `/__decisions` carry version-2 records.
  - **Breaking (`@qadi/devtools`):** `MalformedReason` gains `"unsupported-version"`: a server newer than the panel, fixed by upgrading the panel.

- 1fd8700: The decision-record codec owns the whole wire in both directions, so every sink makes one call and emits the same bytes (ADR-QD-095, INV-QD-096, INV-QD-097).

  - **Four operations.** `encodeSinkRecord(record)` returns `Result<SinkRecordJson, SinkRecordNotEncodable>` and `encodeSinkRecordString(record)` the same as text; `decodeSinkRecord(input: unknown)` and `decodeSinkRecordString(text)` return `Result<SinkRecord, SinkRecordNotDecodable>`. None of them throws. A refusal names its reason and, outbound, the path it was found at: `EncodeRefusal` is `Circular`, `TooDeep`, `NonFinite`, `Unrepresentable`, `Opaque` or `EncodeFailed`; `DecodeRefusal` is `NotJson`, `TooDeep` or `Malformed`. Both errors join `QadiError` (`ACL019`, `ACL020`).
  - **Breaking (`@qadi/core`):** `toWire`, `fromWireUnsafe`, `isJsonSafe`, `isRecordJsonSafe`, `encodeRecord`, `encodeRecordSync`, `decodeRecordWire`, `decodeRecord`, `EvaluationErrorSchema` and `SinkRecordWire` are removed. Use `encodeSinkRecord`/`encodeSinkRecordString` and `decodeSinkRecord`/`decodeSinkRecordString`; `SinkRecordJson` is the encoded wire's schema and type. `decisionSinkForwarding`'s `send` receives a `SinkRecordJson`, and a record that cannot be encoded never reaches it: `onFailure` receives the `SinkRecordNotEncodable` (with no `onFailure`, a log line distinct from a send failure's). `QadiError` gains two members, so an exhaustive match over it needs two more arms.
  - **Breaking (`@qadi/http`):** `frame`'s failure value is the `SinkRecordNotEncodable`. A refused record drops only its own frame and is reported through the new `DecisionStreamOptions.onRefused`, or a warning naming the refusal, its path and the evaluation. `decisionFrames` (the route's body stream) is exported for tests.
  - **Breaking (`@qadi/audit`):** `AuditEntry.record` is now the encoded JSON form (`SinkRecordJson`), so a store persists `JSON.stringify(entry)` as it is and gets exactly the bytes the decision stream and forwarding emit; a store reading `entry.record.failed` as a class instance must change. Read rows back with the new `decodeAuditEntry(input)`, which is depth-guarded and returns `Result<{ entry, record }, SinkRecordNotDecodable>`. `AuditEntryNotEncodable` gains `refusal`, and `reason` is now that refusal as a sentence.
  - **Breaking (`@qadi/devtools`):** `MalformedReason` gains `"too-deep"`: a frame nested past the decode bound, which a current sender refuses to emit, so it means an older or foreign sender.

  **Wire.** For the same record, decision-stream frames and audit rows now carry an `Error` cause as `{ name, message }` where they used to carry `{}`, matching forwarding byte for byte; any other cause is normalised through `Schema.Defect()` (a cycle dropped, a `bigint` as `"10n"`) instead of being refused. A property whose value is `undefined` now crosses as absent instead of refusing the record. `Decided` records are byte-identical to before.

  **Fixed.**

  - A resolver `cause` with a reference cycle (an HTTP client's error) or a `bigint` no longer ends every `/__decisions` subscriber's stream.
  - Such a `Failed` record no longer reaches an audit store's `JSON.stringify` and throws, so an attribute-store outage no longer trips the audit breaker and drops the healthy rows after it.
  - A policy about 5,000 levels deep no longer makes forwarding's encode throw and get reported as a send failure; it is refused as `TooDeep`.
  - A record nested past what every receiver decodes (an evaluation under a raised `maxDepth`) is refused at the sender instead of being sent and then refused by every receiver.
  - A `Map`, `Set`, `RegExp`, binary array, `URL` or `Error` inside a resource is refused with its path instead of being persisted and streamed as `{}`.
  - A deeply nested stored audit row is refused as `TooDeep` by `decodeAuditEntry` instead of dying with a `RangeError`.

### Patch Changes

- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
  - @qadi/core@0.10.0

## 0.9.0

### Minor Changes

- ab38290: `effect` is now a peer dependency (`^4.0.0`, stable Effect v4) instead of an
  exactly pinned runtime dependency, and `@qadi/react` declares `@effect/atom-react` as a peer too.
  Install them yourself: `pnpm add @qadi/core effect`. The public API is made of Effect classes, so the peer
  guarantees a single copy in your dependency tree.

  The minimum Effect version is now stable `4.0.0`. Since rc.118 the modules Qadi imports live outside
  `unstable/` (`effect/http`, `effect/http-api`, `effect/reactivity`, `effect/encoding`,
  `effect/persistence`, `effect/devtools`), and a single build cannot import both spellings. Stable
  `4.0.0` also changed `Effect.partition` to return `[passes, fails]` (it was `[fails, passes]`) and tightened
  `Schema.brand`'s tag type; `decideSubjects`/`filterSubjects` and the `@qadi/core` brands are adapted.
  Projects on a release candidate must upgrade to `4.0.0`.

### Patch Changes

- Updated dependencies [ab38290]
  - @qadi/core@0.9.0

## 0.8.0

### Patch Changes

- be76b5b: `@qadi/audit`: `AuditDecisionSinkLive`'s staging-commit-failure path now logs a warning like its two sibling loss paths already did, instead of being silent except for a metric.

  `@qadi/devtools`: `PolicyExplorer`'s paste-box decode-failure message is now a readable, path-prefixed sentence instead of a raw `SchemaError` dump of the whole `Policy` union.

- 2ac15c3: Declare the internal `@qadi/core` (and, for `@qadi/devtools`, `@qadi/testing`) dependency as `workspace:^` instead of `workspace:*`. `pnpm publish` converts `workspace:*` into an exact version pin in the published tarball, so a consumer that already has an older `@qadi/core` on a compatible version gets a second, separately-resolved copy installed alongside it the moment any of these packages bump — two nominally-different instances of the same package, which TypeScript cannot always reconcile when a value's inferred type spans both (surfaced downstream as `TS2883: The inferred type ... cannot be named without a reference to ...`). `workspace:^` still gets fully resolved by `pnpm publish` (verified via `scripts/check-package-install.mjs`, no `workspace:`/`catalog:` protocol reaches the packed manifest) — it just publishes a caret range instead of an exact pin, so a consumer's own compatible `@qadi/core` continues to satisfy it in place.
- Updated dependencies [be76b5b]
  - @qadi/core@0.8.0

## 0.7.0

### Patch Changes

- c7aecf1: Bump `effect` to `4.0.0-rc.116` (and its lockstep catalog siblings `@effect/atom-react`, `@effect/platform-node`, `@effect/vitest`). No public API or runtime behavior changes for any `@qadi/*` package — confirmed by diffing the published `4.0.0-rc.115`/`4.0.0-rc.116` tarballs directly and grepping every changed symbol against this codebase's own source.
- Updated dependencies [c7aecf1]
  - @qadi/core@0.7.0

## 0.6.3

### Patch Changes

- @qadi/core@0.6.3

## 0.6.2

### Patch Changes

- @qadi/core@0.6.2

## 0.6.1

### Patch Changes

- `0.6.0` was published from a checkout where `pnpm build` had never been run, so all 9 tarballs shipped `src/` and `package.json` only — no `lib/`, no `.d.ts`, no `index.js`. `0.6.0` could not be unpublished (no OTP access at the time), so it stays on the registry as a known-broken release; `npm deprecate` points installers at `0.6.1` instead. This release ships the intended build output, no source changes otherwise.

  Root cause fixed: each public package now has a `prepack` script (`pnpm -w run build`, not a package-local `tsc -b` — `@qadi/testing`, `@qadi/audit`, etc. depend on other workspace packages and a local-only build would not rebuild them) that runs automatically before `npm pack`/`npm publish`/`pnpm pack`/`pnpm publish`, so this can no longer happen regardless of which checkout the publish step runs from.

- Updated dependencies
  - @qadi/core@0.6.1

## 0.6.0

### Minor Changes

- 47e5683: `effect` bumped from `4.0.0-rc.112` to `4.0.0-rc.115` (`4.0.0-rc.113` shipped a broken `.d.ts` bundle — missing `Match`/`Schema` type exports — fixed in `rc.115`).

  **Breaking: the minimum supported Node version is now `>=22.12.0`, up from `>=20.19.0`.** This is forced by the bump: `@effect/vitest@4.0.0-rc.115` requires `vitest@^5.0.0`, and `vitest` 5 does not run on Node 20 at any patch level. There is no path that keeps both effect's newest rc and Node 20 support — see ADR-QD-074. If you run these packages on Node 20, stay on `effect@4.0.0-rc.112` and the previous published version until you can move to Node 22.12+.

  No public API changed. Internal-only: `effect/testing/FastCheck` was removed upstream, so this repo's own tests depend on `fast-check` directly now; `vitest`'s benchmark API moved to a `test`-context fixture, so `packages/core/bench/*.bench.ts` were ported to the new shape; `@stryker-mutator/vitest-runner` doesn't yet support `vitest` 5's `testNamePattern` change ([stryker-js#6210](https://github.com/stryker-mutator/stryker-js/issues/6210)), so it's patched via `pnpm patch` to backport the pending upstream fix (dev-only, not part of the published packages).

### Patch Changes

- Updated dependencies [47e5683]
  - @qadi/core@0.6.0

## 0.5.0

### Minor Changes

- Resolved all 202 findings from a full-codebase audit (2026-09-06), plus the two follow-up human-decision items it surfaced. Correctness fixes, spec-consistency corrections, and hardening spanning every package — no single public API change dominates; see the merged PRs (#28-#32) for the itemized findings.
- Resolved all 191 Low/Info findings from a second full-codebase audit (2026-09-07, issue #49), including several genuine correctness fixes surfaced along the way:
  - `Neq` now denies whenever either resolved operand is `undefined` (including the both-absent case), matching `Eq`'s existing fail-closed stance — previously matched on one side being absent (H2).
  - `projectAt` (`FieldPath.ts`) walks an explicit stack instead of the call stack, closing a stack-overflow on deeply-nested field specs.
  - The untrusted-decode depth guard is now shared between `Policy.ts` and `SinkCodec.ts` (H6), and the circuit breaker releases its probe claim on abnormal exit (H4).
  - `predicate-prisma`'s compiler constant-folds vacuous AND/OR identities so they never nest (C1); `predicate-sql`/`predicate-prisma` guard non-finite bounds so both interpreters agree.
  - `DecisionCache`'s coalesced-waiter interruption path was closed; its `maxDepth` key issue was confirmed already fixed.

  Also: spec-consistency sweeps across every behavior/invariant/traceability document, gate-blind-spot closures (dod-table, api-surface, doc-examples, mutation-upload), and house-style/BDD cleanup.

### Patch Changes

- Smaller fixes and consolidation rounding out this release:
  - `@qadi/audit`'s `encodeAuditEntry` now guards the whole record (`isRecordJsonSafe`) instead of `resource` alone — a circular or `BigInt`-valued `HasCustom.params` previously sailed past the guard and threw uncaught at the store write.
  - `@qadi/react`'s `Hydration.ts` now decodes with `UNTRUSTED_DECODE_OPTIONS`, refusing an excess property on a dehydrated entry or its embedded policy instead of silently stripping it.
  - `SinkCodec.ts`'s `toWire`/`fromWire`/`isRecordJsonSafe` dispatch is now `Match.tagsExhaustive` instead of a ternary/`if` chain — a third `SinkRecord` tag is now a compile error instead of a silent fall-through.
  - Five hand-built one-shot test gates now use `Latch`; `TestClock.testClockWith` replaces a cast-requiring fixture pattern; five duplicated `CollectingTracer` test helpers are consolidated into one shared `@qadi/testing` implementation.
  - The docs' flagship error-handling example now uses `Effect.catchTag` instead of `_tag ===` narrowing.

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @qadi/core@0.5.0

## 0.4.0

### Minor Changes

- `ChainIntegrity`/`verifyChainIntegrity`/`ChainIntegrityError`/
  `chainIntegrityVerified` are renamed to `SequenceIntegrity`/
  `verifySequenceIntegrity`/`SequenceIntegrityError`/
  `sequenceIntegrityVerified` throughout — no compatibility alias.

  The prior names read as cryptographic tamper-evidence to a compliance
  reviewer; what this actually checks is gap-and-duplicate detection over
  caller-assigned sequence numbers, nothing more. **Breaking**: a consumer
  importing any of the four old names must switch to the new ones — there is
  no rename shim.

### Patch Changes

- Fixed two correctness issues in the audit sink's circuit breaker:
  - **Half-open now admits exactly one concurrent probe write.** Previously
    every write arriving while the breaker was half-open could race in as its
    own probe, so a burst of concurrent writes could trip the breaker back to
    open (or close it) based on more than one outcome instead of the single
    probe half-open is meant to gate on.
  - **An audit-entry dropped while the breaker is open is now logged**, even
    when no `AuditStagingPort` is wired to catch it. Previously that drop was
    silent — the entry disappeared with no observable trace at all.

- Updated dependencies
- Updated dependencies
  - @qadi/core@0.4.0

## 0.3.0

### Minor Changes

- 0ee42d1: `SignatureCapturePort` now speaks `@qadi/core`'s canonical `Signature` type
  instead of a second, independently-maintained one of its own.

  **`capture` now returns, and `validate` now accepts, `@qadi/core`'s
  `Signature` directly.** `@qadi/audit`'s own `ElectronicSignature` is retired.
  The two types started out structurally identical, but two
  independently-maintained "signature" types, one per package, is exactly the
  drift ADR-QD-002's single-definition reasoning exists to prevent for the
  Policy ADT — and now that `@qadi/core` has a canonical `Signature` of its
  own, the same reasoning applies here.

  **Breaking**: `ElectronicSignature` is removed outright, with no
  compatibility type alias. A consumer that imports `ElectronicSignature` by
  name must switch to `@qadi/core`'s `Signature` — there is no rename, no
  deprecation window, and no bridging type to fall back on.

  **`SIGNATURE_MEANINGS` and `SignatureMeaning` now live in `@qadi/core`,
  re-exported from `@qadi/audit`.** Existing
  `import { SIGNATURE_MEANINGS } from "@qadi/audit"` call sites keep working
  unchanged — only where the vocabulary is canonically defined moved, not the
  value itself.

  **`SignatureCaptureRequest` gains an optional `signerRole`, threaded
  straight into the produced `Signature.signerRole`.** A caller with role
  context can now populate it; a caller that omits it gets `undefined`, the
  same behavior as before the field existed. This part is additive and needs
  no action from anyone.

  See ADR-QD-057.

- a52e92e: The audit pipeline's correctness guarantees are now formally specified
  rather than implied, and held by tests that are themselves checked for
  whether they'd notice a break.

  **Five properties are named, not just intended.** INV-QD-051 through
  INV-QD-055 and BEH-QD-249 through BEH-QD-257 state what `@qadi/audit`
  promises: staging presence or absence never changes the committed audit
  entries (staging non-observability); once a circuit breaker trips,
  concurrent `record()` calls cannot race it into attempting a write before
  reset (circuit-breaker atomicity under concurrency); `enforceRetention` and
  `getPurgeableEntries` partition every entry set exactly, with no row
  double-counted or dropped (retention's partition property);
  `verifyChainIntegrity` detects every gap and every duplicate sequence
  number (chain-integrity gap detection); and `signatureObligationHandler`
  calls `capture` exactly once per discharge, with the recorded
  `ObligationRecord` outcome matching whether that call succeeded (the
  signature obligation handler's call-once / outcome-match guarantee). A
  consumer relying on this package for an audit trail cares which of these
  are guaranteed and which were previously only intended.

  **A mutation-testing gate now runs as part of `pnpm check`.** `stryker.audit.mjs`
  mutates `packages/audit/src/**/*.ts` and breaks the build below 80%. The
  first run scored 81.46% and revealed real gaps in what the existing tests
  would notice; the suite was hardened to 92.03%, clearing the 90% high
  threshold. Reporting only the final number would hide what the gate found;
  reporting only the first would understate what closed the gap.

  Nothing here changes `@qadi/audit`'s public API — this is worth a release
  note anyway, because what changed for a consumer is the strength of the
  guarantee behind an interface that looks identical: the promise was always
  made, and now it's checked.

  See INV-QD-051–055, BEH-QD-249–257.

### Patch Changes

- Updated dependencies [efa3435]
- Updated dependencies [dc767f2]
- Updated dependencies [d251db4]
- Updated dependencies [a61dadc]
- Updated dependencies [f1c6aa5]
- Updated dependencies [50bf38a]
- Updated dependencies [2227e5e]
- Updated dependencies [39b7cbe]
- Updated dependencies [0649129]
- Updated dependencies [f03d75c]
- Updated dependencies [0363a5a]
- Updated dependencies [e2a44d9]
- Updated dependencies [73508bb]
- Updated dependencies [0363a5a]
  - @qadi/core@0.3.0
