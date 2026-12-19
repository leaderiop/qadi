---
"@qadi/core": minor
"@qadi/audit": patch
"@qadi/devtools": patch
---

**Breaking.** The sink wire is version 1, read alone. `WIRE_VERSION` is `1` and `WIRE_VERSIONS` is `[1]`, typed `readonly [1]`; `encodeSinkRecord`, `decodeSinkRecord`, `decodeStoredRecord`, `@qadi/audit`'s `decodeAuditEntry` and `@qadi/devtools`' source write and read that one version. Every other version, 2, 3 and 4 included, and a record with no `version`, is refused as `UnsupportedVersion` carrying `supported: [1]`. A record written by any earlier build, an audit row included, is not readable, which is acceptable because Qadi is pre-release and nothing durable has been stored at an earlier version; a reader of this release that meets one refuses it by its version, loudly, and does not guess.

Version 1 is the shape the wire has now: a record's outcome is one tagged value (`Decided`, `Failed` or `Withheld`), a trace may carry the optional `undetermined` mark, and a record may carry the optional `traceId`, `spanId`, `policyRef` and `erased` keys. It states `erased` because a redacted record's resource and text positions mean something different from an original's, and a reader that ignored the key would show a redacted record as the original; ADR-QD-096's rule for the future stands, so a change to the content a record carries needs a new version.

`WIRE_VERSIONS`'s type narrows from `ReadonlyArray<2>` to `readonly [1]`. Replace a literal `2` or `3` in a `supported` check or a pinned fixture with `1`, re-encode any stored record with this release's `encodeSinkRecord`, and upgrade every reader before a writer reaches it. See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
