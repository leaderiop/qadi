---
"@qadi/audit": patch
---

Audit rows are now written as sink wire version 3, so a denial that could not be established keeps its mark in the stored row and reads back with it. Rows already stored as version 2 still read, as established; a reader of the previous release refuses a version-3 row as an unsupported version, so upgrade readers before writers. `archiveVersion` is the bundle's own format version and does not move. The fixed group bumps every package to the highest level in the release, here the `@qadi/core` minor.
