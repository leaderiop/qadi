---
"@qadi/react": patch
---

`QadiProvider`'s instrumentation decisions (the gate writer, and when each of its two instrumentation signals is reported) move into a package-private module with unit tests and mutation coverage. No behaviour changes.
