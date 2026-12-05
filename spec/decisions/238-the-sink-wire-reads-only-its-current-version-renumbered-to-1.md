# ADR-QD-238 — The sink wire reads only its current version, renumbered to 1, before first release

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-238                                                       |
> | Revision       | 1.0                                                                |
> | Effective Date | 2026-12-05                                                         |
> | Status         | Accepted — amends ADR-QD-234, ADR-QD-096, ADR-QD-151               |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.0 (2026-12-05): accepted (CCR-QD-531)                            |

---

## Context

The record wire has moved three times in a few weeks. [ADR-QD-096](./096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md)
made version 2 the one written and read, [ADR-QD-214](./214-a-deny-rule-that-cannot-get-an-answer-refuses.md)
added version 3, and [ADR-QD-234](./234-a-record-names-its-span-and-policy-and-the-wire-moves-to-version-4.md)
added version 4 and kept versions 2 and 3 read, so that a record written by an earlier build was
not stranded.

Nothing has been released at any of them. Qadi is pre-release and nothing is stored: no audit row,
no stream backlog and no retained record of version 2, 3 or 4 exists outside a test fixture. A
reader of versions 2 and 3 is code with nothing to read, and a retained `V2_*` and `V3_*` fixture
pair, a lifting helper between them and a re-encode test for each is the cost of keeping it. A
published wire also starts at its first version, and a first release whose wire says "version 4"
tells a reader there were three before it.

## Decision

1. **`WIRE_VERSION = 1`, `WIRE_VERSIONS = [WIRE_VERSION]`, and `WireVersion` is `1`.** The version is
   still stated once, in `SinkWire.ts`, and the read set still derives beside it, so
   [ADR-QD-151](./151-the-sink-wire-version-is-stated-once.md) (ARCH-85) holds and the codec needs no
   code edit: its schema literals and its `isReadVersion` and `checkVersion` guards read the read set.

2. **Version 1 is exactly the shape version 4 had.** The keys, their order, the outcome union
   (`Decided | Failed | Withheld`), the optional `traceId`, `spanId`, `policyRef` and `erased`, and the
   trace's `undetermined` mark are unchanged, so the renumbering changes no byte of a record but the
   `version` digit. Every golden is the old literal with only that digit changed, and they live in one
   fixture file, `packages/core/test/fixtures/sinkWireV1.ts`.

3. **Every other version is refused.** A record whose `version` is 0, 2, 3, 4, 5, a numeric string, `null`
   or any other value is `UnsupportedVersion` with `supported: [1]`, as is a record with no `version`
   key at all (reported with `version: undefined`). A reader still refuses what it does not read, loudly
   and as a version error rather than as malformed content, which is
   [ADR-QD-096](./096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md)'s rule. This holds through
   core's `decodeSinkRecord`, `@qadi/http`'s stored-envelope decode, `@qadi/audit`'s `decodeAuditEntry`
   and the devtools stream source.

4. **The pre-0.10 form keeps no name.** The text before this decision called a record written before
   0.10 "version 1", although it carried no `version` key. That name is retired, because version 1 is now
   the current wire. A pre-0.10 record is still `UnsupportedVersion` with `version: undefined`, never
   upgraded and never given an outcome; one that carries `"version":1` is read as the current wire and is
   `Malformed`, naming `outcome`, because it has none.

5. **Nothing reads a dropped version.** The version-2, version-3 and version-4 fixtures, their lifting
   helpers (`asV3`, `asV4`) and every test that only read or re-encoded them are deleted. A test that
   fed version 2 as valid input is re-versioned to 1 or becomes a refusal row.

- **Rejected: keeping 4.** A first published wire starts at 1, and the owner chose it.
- **Rejected: keeping 2 and 3 read.** There is nothing to read, and each retained version is a fixture,
  a helper and a test that must be kept true.

## Consequences

- **A record written by any earlier build is not readable.** That includes an audit row of the earlier
  versions. It is acceptable because nothing has been released or stored; the changeset and upgrade note
  of the phase's last plan say so.
- **The refusal sentence changes.** `describeDecodeRefusal`'s `UnsupportedVersion` advice read "upgrade
  the reader if the version is newer, or the sender if it has none". For a retired 2, 3 or 4 that is
  wrong: those are older builds numbered higher, and upgrading the reader would not read them. It now
  reads "read it with a build that reads that version, or have its sender write a version this reader
  reads", which is true for a newer version, a retired one and a missing one.
- **Every reader of version 1 reads `erased`.** The mitigation that
  [ADR-QD-234](./234-a-record-names-its-span-and-policy-and-the-wire-moves-to-version-4.md) names for a
  redacted record misread as the original (T-120-10) holds: no reader of the wire exists that predates
  `erased`.
- **The goldens are stated once.** One fixture file, one digit, no helper between versions.
- **Readers first no longer applies** to a record already in the wild, because none is. The rule for the
  future ([ADR-QD-096](./096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md): a change to content
  or to a required field needs a new version, and a reader refuses a version it does not read) stands.

## Related

Amends [ADR-QD-234](./234-a-record-names-its-span-and-policy-and-the-wire-moves-to-version-4.md) (its
decision 6, the version and the read set), [ADR-QD-096](./096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md)
and [ADR-QD-151](./151-the-sink-wire-version-is-stated-once.md). Reads
[ADR-QD-214](./214-a-deny-rule-that-cannot-get-an-answer-refuses.md) and
[ADR-QD-235](./235-a-record-is-redacted-for-its-audience-at-the-one-delivery.md). The behaviours that
state it are BEH-QD-905 (the sink wire's version) and BEH-QD-312 (the audit row's read set), and the
invariants INV-QD-096 and INV-QD-098.
