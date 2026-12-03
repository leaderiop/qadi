---
"@qadi/core": minor
---

`@qadi/core` now exports three wire codecs for what crosses to a browser.

`ClientDecisionWire`, `encodeClientDecision` and `decodeClientDecision` carry a seed. The wire has an `Allow` arm and a `Deny` arm, each built from `DecisionWire`'s fields by an allow-list, so a field added to `DecisionWire` later is not shipped until it is carried on purpose. A trace, and a denial's reason, travel only inside `disclosure`, and a seed's optional `subjectKey` is an optional key. `decodeClientDecision` reads through `untrustedDecoder`, refuses an undeclared key, and refuses a disclosed trace that disagrees with the fields carried beside it. `encodeClientDecision` answers a `Result`.

`ResourceWire`, `ResourceWireRefusal` and `encodeResourceWire` carry a resource as canonical, bounded JSON: keys in code-unit order, an `undefined` property omitted, `-0` written as `0`. It never throws, and it refuses a `Date`, a non-plain object, a function, a symbol, a bigint, an `undefined` array element, a non-finite number, a cycle, nesting past `MAX_DECODE_DEPTH`, a resource holding more than 262144 values or an array claiming more elements than that (`TooLarge`, refused before the array is allocated) and a value whose inspection throws, each with its path.

`AuthSubjectWire`, `encodeAuthSubject` and `decodeAuthSubject` carry a subject with its roles and permissions as sorted arrays, so equal subjects encode to identical text, and decode it strictly.
