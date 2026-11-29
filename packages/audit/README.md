# @qadi/audit

Audit trail, staging, a circuit breaker, retention/archival, and e-signature
capture for [`@qadi/core`](https://www.npmjs.com/package/@qadi/core), composed
into one assembled pipeline hung off `DecisionSink`.

```sh
pnpm add @qadi/audit @qadi/core effect
```

Narrows [ADR-QD-016](https://github.com/leaderiop/qadi/blob/main/spec/decisions/016-gxp-out-of-scope.md)
the way [ADR-QD-054](https://github.com/leaderiop/qadi/blob/main/spec/decisions/054-a-companion-package-may-compile-a-dialect.md)
narrowed ADR-QD-024: an optional, separately versioned, dependency-free
companion package — `@qadi/core` gains no dependency of any kind through this
package existing, and `@qadi/audit` itself opens no connection, generates no
key, and assumes no schema. Every capability that needs real storage,
identity or crypto is a caller-supplied port.

```ts
import { AuditDecisionSinkLive } from "@qadi/audit";
import * as Layer from "effect/Layer";

const AppLayer = AuditDecisionSinkLive({ failureThreshold: 5, resetTimeoutMs: 30_000 }).pipe(
  Layer.provide(myAuditTrailPortLive), // the caller's own storage
);
```

## Assembled, not individually correct

This is the whole point of the package: `AuditDecisionSinkLive`'s `record()`
sequence — encode, stage if wired, write, react to the outcome — is reachable
through the one call every evaluation already makes, unlike the reference
implementation this was compared against, where the equivalent pieces were
each unit-tested and never called from the real enforcement path.

## One wire, read back through a guard

An audit row's `record` is the same JSON the decision stream and forwarding
emit for that record — `@qadi/core`'s `encodeSinkRecord` output — so a store
persists `JSON.stringify(entry)` as it is, and a resolver error's `cause`
arrives as `{ name, message }` rather than `{}`. Read rows back with
`decodeAuditEntry`, which refuses a row nested past the decode bound with a
typed reason instead of overflowing the stack, and rebuilds the record.

A row's record is wire version 3, which is what this release writes; it reads
versions 2 and 3, so a retained version-2 row still decodes (as established) and
is written back as version 3. A row written before 0.10 (wire version 1, with no `version` key) is refused as
`UnsupportedVersion`. Re-encode such rows with 0.10.x (`decodeAuditEntry`, then
`encodeAuditEntry`, from `@qadi/audit@0.10`) before upgrading.
A row whose record contradicts itself (the decision is not its own trace's) is refused as `Inconsistent`.

## Refuses rather than approximates

A record carrying a value with no safe durable representation — a function,
a circular reference, a `bigint`, a `Map`/`Set`/`RegExp`/binary array, in the
resource, the policy or anywhere else — fails `@qadi/core`'s
`SinkRecordNotEncodable`, with the refusal and the path it was found at, rather than being partially written
or silently dropped. A refused record is reported, never dropped silently: it reaches
`onRefused` when you pass one to `AuditDecisionSinkLive`, otherwise it is logged as a
warning naming the refusal, its path and the `evaluationId`, and the
`qadi_audit_writes_total{outcome="encode_failed"}` counter increments either way. No e-signature default ships, not even a
no-op one — `Qadi.enforce`'s existing fail-closed behavior on an unwired
obligation is the safe default already.

## What the pipeline reports

Every record `record()` receives ends as exactly one outcome, and each outcome is
reported once: `qadi_audit_writes_total` counts it (every record, including those
the breaker refused), `qadi_audit_staging_total` counts what staging did, and the
line below is logged with the record's `evaluationId` and nothing else from the
entry. `AuditDecisionSinkOptions.onOutcome` receives the same outcome as a value
(`AuditWriteOutcome`), with the encoded entry, so you can dead-letter a lost entry
or record a gap marker yourself; `durabilityOf(outcome)` says whether it was
`Trail`, `StagingOnly`, `Lost` or `Refused`.

| Outcome | Where the entry is | `writes_total` | `staging_total` | Log |
| ------- | ------------------ | -------------- | --------------- | --- |
| `Refused` | nowhere (never encodable) | `encode_failed` | | `onRefused`, else a warning naming the refusal |
| `Written` | the trail | `written` | `staged` (committed), `staged` + `commit_failed`, `staged` + `commit_shed`, `failed`, `stage_shed`, or none | a warning only if the commit failed or was shed |
| `WriteFailed`, unwired | **lost** | `write_failed` | none | warning: `audit entry dropped: trail write failed and no staging port wired` |
| `WriteFailed`, staged | staging only | `write_failed` | `staged` | info: `audit entry not written: trail write failed; its staged copy is left for reconciliation` |
| `WriteFailed`, stage failed | **lost** | `write_failed` | `failed` | warning: `audit entry dropped: trail write failed and staging failed` |
| `WriteFailed`, staging shed | **lost** | `write_failed` | `stage_shed` | warning: `audit entry dropped: trail write failed and stage breaker open` |
| `Skipped`, unwired | **lost** | `skipped_open` | `skipped_open` | warning: `audit entry dropped: circuit breaker open and no staging port wired` |
| `Skipped`, staged | staging only | `skipped_open` | `staged` | info: `audit entry not written: circuit breaker open; its staged copy is left for reconciliation` |
| `Skipped`, stage failed | **lost** | `skipped_open` | `failed_open` | warning: `audit entry dropped: circuit breaker open and staging failed` |
| `Skipped`, staging shed | **lost** | `skipped_open` | `stage_shed` | warning: `audit entry dropped: circuit breaker open and stage breaker open` |

`qadi_audit_entries_lost_total{after, staging}` counts the six **lost** rows.

## A deadline on every store call

`evaluate` waits for `record()`, so a store call that never answered used to hold
the decision with it. `AuditDecisionSinkOptions.storeCallTimeout` (5 seconds by
default) gives each `stage`, `write` and `commit` call its own deadline. A call
that reaches it is interrupted and fails with the port's own error, its cause a
`TimeoutError`: a late write is `WriteFailed` and counts toward the breaker, and a
late stage is a staging failure and counts toward the stage breaker, and a late commit one that counts toward the commit breaker, reported as in the table above. Raise it
for a store that is healthy but slow, or pass `Duration.infinity` for no deadline.
A `storeCallTimeout` that is not a positive duration (zero, a negative, `NaN`) is refused when the
layer is built, with `InvalidAuditSinkOption`, as is a `failureThreshold` that is not a positive safe
integer or a `resetTimeoutMs` that is not a finite, positive, whole number of milliseconds within the
safe integers.
An adapter that makes itself uninterruptible is not bounded by it.

With a staging port wired, `stage` and `commit` each run under a circuit breaker of
their own, built from the same three options. While the stage breaker is open a record's
stage is shed (`StageShed`), and while the commit breaker is open its commit is shed
(`CommitShed`), each without calling the store, reported like any other outcome and counted
on `qadi_audit_stage_circuit_breaker_transitions_total` and
`qadi_audit_commit_circuit_breaker_transitions_total`. A stage that succeeds never resets
the commit breaker. A staging failure never trips the trail breaker, and a trail failure
never trips either staging breaker. The commit runs after the trail write's permit is
released.

```typescript
import * as Duration from "effect/Duration";
import { AuditDecisionSinkLive } from "@qadi/audit";

export const Bounded = AuditDecisionSinkLive({ storeCallTimeout: "2 seconds" });
export const Unbounded = AuditDecisionSinkLive({ storeCallTimeout: Duration.infinity });
```

## Not tamper-evident (WD-07)

**The audit trail this package produces is not cryptographically
tamper-evident, and archiving it does not make it so.** `verifySequenceIntegrity`
(see `ArchiveFacts.ts`) catches a gap or a duplicate in a caller-assigned
sequence number — accidental loss or reordering in the caller's own store — not
deliberate tampering: there is no per-entry hash, nothing links one entry to
the next, and an attacker who can modify stored rows can renumber them and
pass the check. `AuditArchive`'s `keyMaterial` is opaque pass-through metadata
this package never uses to sign or verify anything (see `AuditArchive.ts`), and
revoking signing keys is an action this package has no part in performing. If a deployment needs tamper-evidence
— a hash chain, a signature per archive, a WORM store — that has to be built
and verified outside this library; nothing here provides it or claims to.

## Structurally outside the pipeline

Retention, archival, sequence-integrity verification (gap-and-duplicate
detection — not cryptographic tamper-evidence, see `ArchiveFacts.ts`) are
pure functions and data — caller-invoked, caller-scheduled, since this package
has no scheduler of its own. E-signature capture is wired through `Qadi.ts`'s
`ObligationHandler`, not `DecisionSink`.

## Archive, read back, then purge

A row is selected for purging only when it is past its age and an archive read
back from your store holds it. `planPurge(entries, policy, now, archive)` is the
only function here that returns rows to delete, and `archive` is a
`VerifiedArchive`, which only `readAuditArchive` produces:

1. `archiveAuditTrail(entries, now)` bundles the trail (it runs the sequence
   check and writes the entries in sequence order). A `now` that is not finite
   fails `ArchiveInputInvalid`, before the sequence check, because `createdAt`
   would be written as `null` and the reader would refuse the bundle. Its
   `refusal` is one member of the closed `ArchiveInputRefusal`, which you read
   with `Match.tagsExhaustive`: `NowNotFinite` carries the value given. A
   `keyMaterial` the reader would refuse is `KeyMaterialNotAList`, carrying the
   value given, when it is not a list, and `KeyMaterialItemRefused`, carrying the
   `index` of the first item, when an item is not an object with a string
   `keyId`, `algorithm` and `publicKey`. `entries` that is not a list is
   `EntriesNotAList`, carrying the value given, and an entry the codec did not
   make is `EntryNotMadeByCodec`, carrying its `index`: a row your store client
   returned as `any` is read through `decodeAuditEntry` first. Each
   `keyMaterial` item is read once and written as its declared `keyId`,
   `algorithm` and `publicKey` and nothing else, and what they mean is never
   judged.
2. You write the bundle to your own long-term storage.
3. You read it back and pass what the store returned, as parsed JSON, to
   `readAuditArchive`. It refuses a bundle that nests past the decode bound or does not decode, whose count,
   sequence, order or `sequenceIntegrityVerified` claim does not match, each with
   its own `ArchiveRefusal` in an `ArchiveNotVerified`.
4. `planPurge` returns `{ purge, retain, unarchived }`: an expired row
   the archive does not hold is retained and listed in `unarchived`. Rows are
   compared structurally, and two identical rows need two archived copies.
5. You delete `purge` from the trail. This package deletes nothing.

`planRetention` is the age rule alone, for seeing what would expire before an
archive exists. It returns `{ retained, expired }` and a
`RetentionInputInvalid` on a non-finite `now`, a `maxAgeMs` that is `NaN` or
negative, `entries` that is not a list, or an entry the codec did not make. Its
`refusal` is a member of the closed `RetentionInputRefusal`: `NowNotFinite`,
`MaxAgeInvalid` and `EntriesNotAList` carry the value given, and
`EntryNotMadeByCodec` carries the `index` of the first entry. `expired` is not a
purge selection.

**What a `VerifiedArchive` proves.** The bytes you handed `readAuditArchive`
decoded, matched their declared count, had no sequence gap or duplicate and were
in order. It does not prove that your store is durable, that the bytes are
untampered, that the trail is complete or that you retained it long enough: see
"Not tamper-evident" above.

### Retiring an audited system

The library enforces only the archive, read-back and purge steps; the rest is
yours, in this order:

1. Record the final audit entry, before you export.
2. Read the full trail.
3. `archiveAuditTrail` it.
4. Write the bundle to long-term storage.
5. Read it back with `readAuditArchive`.
6. `planPurge` against it, and delete `purge`.
7. Revoke signing keys, notify the parties your process requires, and transfer
   storage as it directs.

## E-signature capture

```ts
import { signatureObligationHandler, SIGNATURE_MEANINGS } from "@qadi/audit";
import * as Qadi from "@qadi/core";

Qadi.enforce(policy, {
  onObligations: signatureObligationHandler(mySignaturePort, SIGNATURE_MEANINGS.APPROVED, {
    // Records the signature `capture` returned, under (signer, resource), where a
    // resource-scoped `hasSignature` will look: read it back with
    // `signatureHistoryFromLedger(ledger)`.
    ledger,
  }),
});
```

The handler takes the discharged question: the signer is the subject the allow was
decided for, and the capture request carries `resourceId`, `action`, `resource` and
`evaluationId`. A `capture` returning a signature for a different signer or meaning
fails the discharge. Without a `ledger`, `capture` itself must persist where your
`SignatureHistory` reads, keyed by the request's `signerId` and `resourceId`.

A discharge whose resource has no string `id` (numeric, an object, or no `id` at all)
fails with `SignatureCaptureError` before `capture` is called, and nothing is
recorded: a signature for it could only be stored subject-wide. A signature check
with `scope: "Any"` reads the signatures on file subject-wide, recorded for **no**
resource; it does not mean "on any resource" as `hasActed`'s `"Any"` does.

### Implementing a ledger

A ledger adapter is a keyed store: `append(key, entry)` and `entriesAt(key)` over the
opaque `SignatureLedgerKey` that `ledgerKeyOf` mints. Its one obligation is to answer
exactly the entries appended under `key`, compared byte for byte.
`signatureHistoryFromLedger` is the one read rule: it computes the key from the
question and fails the read (`SignatureHistoryUnavailable`, cause
`SignatureLedgerReadError`) if the adapter answers a row stored under another key.

A type cannot rule out a store whose collation folds case, trims trailing spaces or
normalises Unicode, so check your real store in your own test suite:

```ts
import { checkSignatureLedger } from "@qadi/audit";

// [] means every key is kept apart; otherwise each `Foreign` or `Missing` names the pair.
const violations = yield* checkSignatureLedger(myLedger, { namespace: "ci-run-1" });
```

For a deployment whose e-signature system is itself its `SignatureHistory`, run
`checkSignatureHistoryScoping` over that history instead. Both are test aids: there
is no default instance, nothing runs them for you, and they prove neither durability,
concurrency nor the signer's identity or intent.

## Testing

`AuditTrailPortTest`/`AuditStagingPortTest` ship as public, deterministic,
in-memory `Layer` factories for any consumer's own tests, and `SignatureLedgerTest`
is the in-memory `SignatureLedger` (with `signatureHistoryFromLedger` to read it back).

Each double answers every call from a script returning an `AuditPortReply` (`Ok`,
`Fail`, `Die`, `Interrupt`, `Never`, `Latch`, `Held`, `HeldUninterruptibly`); the script gets the entry and the
call's 0-based index, and `undefined` is `Ok`. `Held` opens `started` when the call starts, then answers `Ok` once `release` opens; `HeldUninterruptibly` is the same, but a store deadline waits for it. On `Fail` the double builds the
port's own error, so a test never constructs `AuditWriteError` or `AuditStagingError`.

```typescript
import { AuditPortReply, AuditStagingPortTest, AuditTrailPortTest } from "@qadi/audit";

// The first write fails and later ones are recorded; every commit hangs.
export const trail = AuditTrailPortTest({
  write: (_entry, call) => (call === 0 ? AuditPortReply.Fail({ cause: "offline" }) : undefined),
});
export const staging = AuditStagingPortTest({ commit: () => AuditPortReply.Never() });
```

See [ADR-QD-056](https://github.com/leaderiop/qadi/blob/main/spec/decisions/056-audit-companion-package.md).

## License

MIT
