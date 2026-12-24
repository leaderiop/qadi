---
"@qadi/devtools": patch
---

A port call in the Trace no longer reads as starting `+-1 ms`. The record and the call's span read two clocks that can disagree by about a millisecond; a start before the evaluation now reads `+0 ms`.
