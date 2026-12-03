---
"@qadi/core": minor
---

`@qadi/core` now exports `definePolicies`, `PolicyCatalog` and `PolicyRefWire`, a way to name a policy by reference instead of sending its body.

`definePolicies(record)` is a plain, synchronous value. Its `ref(name)` accepts only the record's own keys and returns `name#hash`, the hash being eight lowercase hex digits. Its `resolve(ref)` returns `Option.some(policy)` only for a known name whose hash matches, and `Option.none()` for a tampered hash, an unknown or inherited name, or a malformed reference. A policy that cannot be keyed (a function in a literal, a class instance, a cycle) still gets a reference, and `resolve` always refuses it.

The hash detects a client and a server holding different policies under one name. It is not a security boundary, because anyone holding a policy can compute it.
