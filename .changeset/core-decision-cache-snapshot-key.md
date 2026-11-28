---
"@qadi/core": patch
---
`decisionCacheLayer` keys each lookup on a snapshot of the question taken when the lookup runs, held in a native `Map`, so the cache no longer compares the caller's own objects (ADR-QD-216).

An object changed in place after a lookup (a mutated `doc`, a reused subject) is a new question at the next lookup, so a stale answer is no longer served. The policy is the exception: a policy is an immutable value and its key is remembered per policy object, so a policy changed in place after it was first asked keeps its first key. Build a new policy instead of editing one.

A question holding a class instance (an ORM entity, a `URL`, a boxed primitive), a function, a cycle or a throwing getter, or one over the key's size bound, is evaluated every time, reported as `miss`, and never cached or shared. Pass plain data to have it cached. Class instances were cached before, on a key that could not tell two of them apart.

The size bound is 65,536 UTF-16 code units of key text for the whole question, a subject included, so a subject holding about two thousand permission strings of thirty characters is over it. Such a question is not cached, concurrent identical asks each run the walk, and every lookup is reported as `miss`, the same as a cold cache. The bound is a constant, not a setting.

Resource ids that collide under Effect's hash no longer make a lookup slower.

Each lookup reads the whole subject and the whole resource to write the key, so a hit on a large subject or resource costs more than it did.

`CacheOutcome` and the `qadi_*` metric are unchanged. No export changes.
