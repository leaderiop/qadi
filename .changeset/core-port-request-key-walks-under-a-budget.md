---
"@qadi/core": minor
"@qadi/devtools": patch
---

**Breaking.** `KeyRefusal` gains `TooLarge`, with the `path` where the walk was and the `limit` it passed, and `describeKeyRefusal` writes it as "<where>: too large to key within <limit> code units"; an exhaustive match over `KeyRefusal` stops compiling until the arm is added.

Every port's request key now walks under a bound of 262,144 UTF-16 code units, four times the decision cache's question bound, so a request whose text would pass it is refused in time proportional to the bound. It used to be keyed in full or, for a value whose size lies (a proxy claiming 2^32 - 1 elements, an endless `Set`), abort the process. A few host values stay outside that promise, each named in the upgrade guide: a proxy that fabricates millions of own keys can still exhaust a small heap, a bigint of hundreds of millions of bits stalls while it is written, and a deep nest of `Set`s or `Map`s takes time in proportion to its depth. Within the bound, plain data keys to the same text as before. A host value that is not plain data, such as one that answers differently on different reads, may now key or refuse differently: a `Date` whose `getTime` or `toISOString` disagrees with its own time is refused as unkeyable; an array whose `length` is a bigint rather than a number is refused as unreadable; a `Map` whose iterator yields an entry that is not a key and value pair is refused as unreadable; a `Set` or `Map` whose size disagrees with its members, the number its iterator yields, is refused as unkeyable; and a proxy whose list of own keys changes from one listing to the next is keyed by the one list it gives first. A custom predicate's key reads its subject inside the same guard, so a subject whose getter throws is refused as unreadable instead of throwing.

A history fixture and a scripted or tabled double fail a refused request with the port's own typed error carrying the sentence, never a default answer. Devtools capture serves the live port and records nothing for it, and a replay of such a request fails naming the refusal. The devtools patch is its comments naming the new refusal.

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
