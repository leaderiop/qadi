---
"@qadi/devtools": patch
---

`sourceFromStream`: a `headers` effect that fails or dies (a throwing token read) is a connection attempt that could not be made. The source reports `Disconnected` with a `Transport` cause and asks again after its usual backoff; before, the failure ended the connection loop and left the stream stranded in `Connecting`.
