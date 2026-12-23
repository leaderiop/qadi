---
"@qadi/cli": minor
---

`qadi explain` says what differs when a remedy run is refused and the replay reached the same verdict as the record. The `--json` value and the MCP `explain` answer carry it as `remedies.difference`, untrusted text that is absent when the verdicts differ.
