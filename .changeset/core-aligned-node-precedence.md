---
"@qadi/core": minor
---

`AlignedNode` gains `precedence`: where a rule table's row stands in the order its rows win, the lower of two applying rows deciding, and `undefined` for a position that is no row. A reader of a trace gets the table's combining rule from `foldAligned` and needs no copy of it.

Upgrade: a hand-built `AlignedNode` adds `precedence` (`undefined` for a position that is no rule row). Nothing else needs a change.
