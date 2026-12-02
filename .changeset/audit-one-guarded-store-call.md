---
"@qadi/audit": patch
---

A store call the audit sink makes is now guarded in one place, so its deadline always counts as a failed attempt on its breaker and a half-open probe's window is always its own deadline. No option, export, type, metric or span changes.
