---
"@qadi/devtools": patch
---

No export changes. The devtools feeds' configure prologue holds each feed's inputs and is the one place they are written, one writer publishes a two-part snapshot only when a part moved, and the gates feed keeps each source's previous failure in one memo.
