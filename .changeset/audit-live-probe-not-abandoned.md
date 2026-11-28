---
"@qadi/audit": patch
---

A half-open circuit breaker no longer gives up on a probe that is still running when `resetTimeoutMs` passes. The claimed window is kept as long as the probe's store calls can take (`storeCallTimeout` each: the stage and the write with staging wired, the write without), so a slow but healthy store closes the breaker again instead of being abandoned and reopened. With `storeCallTimeout: Duration.infinity` a claimed window is kept one more `resetTimeoutMs`, after which a hung probe is released. An input with several invalid options is now refused for `storeCallTimeout` first. No option, export or type changes.
