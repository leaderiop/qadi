---
"@qadi/core": minor
---

`@qadi/core` now exports `definePolicies`, `PolicyCatalog`, `PolicyRefWire` and `PolicyRefOf`, a way to name a policy by reference instead of sending its body.

`definePolicies(record)` is a plain, synchronous value. Its `ref(name)` accepts only the record's own keys and returns `name#hash`, the hash being eight lowercase hex digits. Its `resolve(ref)` returns `Option.some(policy)` only for a known name whose hash matches, and `Option.none()` for a tampered hash, an unknown or inherited name, or a malformed reference. A policy that cannot be keyed (a function in a literal, a class instance, a cycle) still gets a reference, and `resolve` always refuses it.

`PolicyCatalog.ref` returns `PolicyRefOf<N>`, a `PolicyRefWire` that names its policy in its type, so a value made for one policy (a resource projected to the keys that policy reads) cannot be given where another policy is asked. It is still a `PolicyRefWire`, so everything that takes one takes it, and a plain `PolicyRefWire` is not a `PolicyRefOf`: the name is carried in an invariant phantom field beside a `NamedPolicyRef` brand, not in a brand key.

The hash detects a client and a server holding different policies under one name. It is not a security boundary, because anyone holding a policy can compute it.
