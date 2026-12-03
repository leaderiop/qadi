---
"@qadi/core": minor
---

`@qadi/core` now exports the seed records a server-rendered decision becomes on a client: `SeededAllow`, `SeededDeny`, `SeededDecision`, `ClientDecision`, `AllowDisclosure`, `DenyDisclosure`, `permits` and `isSeeded`, with their field structs `AllowSeedFields` and `DenySeedFields`, the withheld key lists `ALLOW_WITHHELD` and `DENY_WITHHELD`, the schema `SeedEntry`, and three functions over one closed verdict table: `seedEntryOf` (a wire decision as a payload entry), `seededDecisionOf` (an entry as a seed) and `seedEntryAgrees` (whether an entry agrees with its disclosed trace). A client binding builds and reads seeds from here without depending on `@qadi/react`.

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
