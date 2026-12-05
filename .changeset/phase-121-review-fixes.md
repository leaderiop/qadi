---
"@qadi/core": patch
"@qadi/devtools": patch
"@qadi/effect-ui": patch
---

The dock model's timeline feed keeps its drop ledger honest: a timeline listener that reconfigures the feed no longer leaks the old read's loss into the new read's ledger, a source that fails with live records waiting for a frame folds them instead of dropping them uncounted, and `bounds` follows a restart, a flush that changes nothing and a fold while the view is paused. An Effect UI `Can` or `Cannot` registers the state its render reads from the moment it mounts, not after its start-up re-check answers. A gate registry whose id already reads like a disambiguated one (`x~1`) no longer lets a later registration overwrite a live entry.
