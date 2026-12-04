# ADR-QD-221 — A port request key walks under a budget

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-221                                                       |
> | Revision       | 1.12                                                                |
> | Effective Date | 2026-11-29                                                         |
> | Status         | Accepted — amends ADR-QD-216, ADR-QD-094 and ADR-QD-133            |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.12 (2026-12-04): the fabricated ownKeys residual is closed as holding by design; structuredClone named and rejected (CCR-QD-520)<br>1.11 (2026-11-29): CCR-QD-501 completed: the close re-taken after the bigint's size refusal, its scores in the consequences; the shift is stated on the signed value (CCR-QD-501)<br>1.10 (2026-11-29): decision 9 extended: a bigint too long for the key's limit is refused by its size before its decimal text is written, in the walk and in the question key's encoder, so the accepted stall and its named follow-up are closed; the own-key listing stays the one named exception (CCR-QD-501)<br>1.9 (2026-11-29): CCR-QD-501 completed: the close re-taken after the security audit's fix, its scores in the consequences<br>1.8 (2026-11-29): decision 9 extended after the security audit: a Set or Map whose size is not the number of members its iterator yields has no key, Unkeyable, once its members are copied within the budget, and the question key's fast path hands such a Set to the walk (CCR-QD-501)<br>1.7 (2026-11-29): CCR-QD-501 completed: the close re-taken after the third code review, its scores in the consequences<br>1.6 (2026-11-29): decision 9 extended after the third code review: the question key's fast path reads an array's length with ToNumber and a Set's size once, as the walk does, and answers only where the walk would key the same value to the same text; the walk is stated to succeed only when the text fits and to refuse a container whose claimed length or size is over the limit though its members would fit (CCR-QD-501)<br>1.5 (2026-11-29): CCR-QD-501: the close re-taken after the second code review, its scores in the consequences<br>1.4 (2026-11-29): decision 9 extended after the second code review: a key spends its own length before its name is written; an array length is coerced with ToNumber, so a bigint is Unreadable; a Date keys only when its own getTime and toISOString agree with its intrinsic time; a proxy whose ownKeys answer changes between calls is a named residual (CCR-QD-501)<br>1.3 (2026-11-29): CCR-QD-501 completed: the close's scores in its consequences<br>1.2 (2026-11-29): decision 9 added after the code review: a close concatenates and an object sorts by name, so arrays and objects close in linear time; a key counts its escapes; own keys are listed once; a Date whose time is not a number is refused; an array length is ToLength of one coercion and none passes 2^32 - 1; a Map entry is read by index. Complexity and Consequences state the Set and Map nest as O(limit x its depth), measured; decision 7's slot tally names arrays, and the Iterable.take row says how a cap at or below zero refuses (CCR-QD-501)<br>1.1 (2026-11-29): the Related list links BEH-QD-847 and INV-QD-450, which now exist, and the planning-local decision markers are removed; no decision changes (CCR-QD-501)<br>1.0 (2026-11-29): accepted (CCR-QD-501)                            |

---

## Context

[ADR-QD-216](./216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md) gave `walkKey` a budget, but only the
question key takes it. Every port request key calls `canonicalKey`, which is `walkKey` with no budget: the four derived
ports' `key` (`makePortDescription`, `PortDerivation.ts`) and `customPredicatePort.key` (`CustomPredicate.ts`). A host
value reaches those keys unchecked: a subject attribute, a resource attribute, a `hasCustom` param. A key is computed
wherever a request is looked up by it: the history fixtures, `replyTable` and `scriptedPort`, and devtools' capture and
replay, so a defect there is an availability defect in a running app wherever capture runs. No production evaluation path
keys a port request.

The probes below each ran in a child Node process with a 64 MB heap (`--max-old-space-size=64`), against the real source,
on the phase base:

- **A proxied array claiming `length` 2^32 - 1 aborts the process** (`SIGABRT`, V8's out-of-memory abort). `arrayFrame`
  builds every child tuple with `Array.from({ length })` before the walk reads one element. All five real port keys abort
  on it: `customPredicatePort.key` with the value in a subject attribute, in a resource attribute and in `params`, and
  `attributeResolverPort.key` and `decisionHistoryPort.key` through an untyped caller.
- **A size that answers small and then huge passes the check and then allocates.** `classify` reads `child.length` for the
  budget check and `arrayFrame` reads it again. A trap that answers 0 and then 2^32 - 1 aborts `walkKey` budgeted. A
  `length` that is an object whose `valueOf` answers differently on each coercion defeats a plain single read, and aborts too.
  Through `questionKey` the shape that aborts is "1, 1, then huge", because the question key's encoder owns a dense array
  and reads `length` once before `classify` does.
- **A `Set` or a `Map` that lies aborts, it does not hang.** A subclass whose `size` is 0 and whose iterator never ends
  passes the `size` check, and `Array.from(container)` allocates until the heap is gone (`SIGABRT` in 0.22 to 0.24 s),
  through `walkKey` and through `questionKey`.
- **A chain of containers each claiming a modest size aborts** with no single size over any bound. A proxy chain of depth
  `D`, each level claiming `L` = 30,000 elements, allocates `D x L` frame tuples (170 bytes each) while the walk's own
  count grows by 2 per level: 71 MB at depth 10, 534 MB at depth 100, 1.54 GB at depth 300, and `SIGABRT` at depth 1,000 on
  a default heap. Each container is judged against a spent count that has grown by 2.
- **`customPredicatePort.key` throws.** It builds its tuple with property reads outside any guard, so a getter that throws
  on the subject, or a `null` subject, throws out of `key`. The contract on `PortDescription.key` is a typed refusal, never
  a thrown error, and the derived key already reads its question inside `readGuarded`.

The question key itself is exposed to the first three, since it shares the walk. The unbudgeted `canonicalKey` stays the
key's reference definition (decision 1), so those three are reproduced on it by construction and are not a defect of it.

## Decision

1. **One walker, `walkKey`, and one entry point.** `requestKey(value)` is `walkKey(value, [], { limit:
   PORT_KEY_BOUND, overflow })` and returns `Result<string, KeyRefusal>`, so `PortDescription.key`'s signature does not
   change. Both source callers switch to it: `makePortDescription`'s derived `key` and `customPredicatePort.key`.
   `walkKey`'s signature does not change. `canonicalKey` keeps its signature and its unbudgeted meaning as the key's
   reference definition: the law, format and wider-domain tests compare against it, and no request path calls it. It is
   package-private, absent from the barrel and the `exports` map, so no host can reach the unbudgeted walk. Making
   `canonicalKey` itself budgeted is rejected (below).

2. **Every registered port's key is pinned to the budget by one row over the registry.** A conformance row runs
   over every registered port, puts an over-budget value in each argument position, through an untyped caller for the
   derived ports' string members, and expects `TooLarge`. A sixth port or a hand-written key cannot skip the budget
   unnoticed. The row runs in process, because a budgeted key refuses quickly. Rows that would abort the base run in a
   child process.

3. **`KeyRefusal` gains a closed member, `TooLarge`.** `TooLarge: { readonly path: WirePath; readonly limit:
   number }`. `describeKeyRefusal` gains its arm, which `Match.tagsExhaustive` requires, and its sentence names where the
   walk was and the limit, never the value. This is the public union, so an exhaustive match over `KeyRefusal` stops
   compiling: `@qadi/core` is a Breaking minor. Widening `PortDescription.key` to `KeyRefusal | PortKeyTooLarge`, and
   reporting the overflow as `Unreadable`, are rejected (below).

4. **The question key's refusal folds into it.** `QuestionKeyTooLarge` and `QuestionKeyRefusal` are deleted, and
   `questionKey` and `questionKeyParts` return `Result<…, KeyRefusal>`. The question key's text, its bound
   (`QUESTION_KEY_BOUND`, 65,536), its tag (`"TooLarge"`), its `path` and its `limit` field are unchanged. This
   supersedes ADR-QD-216's sentence that the refusal union is "package-private" and "closed".

5. **A refused key takes each consumer's existing refusal path.** No branch and no policy is added.
   - History fixtures (`decisionHistoryFromRecord`, `signatureHistoryFromRecord`, their lookups and judgements) fail with
     the port's own typed error, `describeKeyRefusal`'s sentence as the cause.
   - `replyTable` and `scriptedPort` fail typed with `PortReply.fail`, never `none`, because `not(...)` of that default
     would grant.
   - Devtools capture serves the live port and records nothing, because capturing never changes what the live port
     answers.
   - Devtools replay fails, naming the refusal.

   So a request that is not served unkeyed fails typed and closed, by consumer, as today; a refusal is never a throw and
   never a defect.

6. **`PORT_KEY_BOUND = 262144` UTF-16 code units, package-private.** Four times `QUESTION_KEY_BOUND`, a constant in
   `PortKey.ts` and not exported, not a setting. The rule: a port request is built from one question's parts and holds
   one copy of them and no policy, so it keys at most as long as the question key (the measured worst case is 50 code
   units under it, below), and the bound is four times that for margin, as a power of two. It matters because an
   over-bound question only goes uncached, which is the same answer, while an over-bound port request fails in a fixture
   or a replay, which is a different one: the port bound must not refuse a request whose question the cache would key.
   Reusing 65,536 is rejected (below). A conformance pin states `PORT_KEY_BOUND >= 2 * QUESTION_KEY_BOUND`.

7. **The walk never trusts a size the value can change, and builds nothing for a size it has not paid for.** Widened
   beyond the first design by the probes above, it is four edits inside `walkKey`, with no change to the text it returns:
   - An array's `length` is read once and coerced once, with unary plus (`+child.length`, decision 9). That one number
     feeds the size check and the frame, so a trap that answers small and then huge, or a `valueOf` that lies on its
     second coercion, cannot pass the check and then allocate.
   - An array's children are built lazily, by index, so a claimed length allocates nothing. Each visited element spends
     at least one code unit, so the reads stay O(limit).
   - A `Set` or a `Map` is copied through `Iterable.take(container, remaining + 1)` for a `Set` and `Iterable.take(container,
     floor(remaining / 2) + 1)` for a `Map`, where `remaining` is the budget not yet spent after the container's own two
     code units. The copy uses the instance's own iterator, as `Equal` does, and never `Set.prototype.values.call`. A
     further member than the budget allows refuses with `TooLarge`, so a lying `size` or an endless iterator refuses in
     O(limit) `next()` calls.
   - The walk keeps a count of the child slots it holds, walk-wide, for every container, arrays included, and refuses once
     the count passes `limit`. It is sound: a key that fits has at most as many child
     slots as visited values, each of which writes at least one code unit. It is what stops the chain above, where each
     container is within every per-container check.

   Unbudgeted, nothing changes: `canonicalKey` copies a `Set` and a `Map` in full, as before, because the copy's count
   is `Infinity`.

8. **The custom key reads its subject inside `readGuarded`.** The orchestrator's decision, for the thrown error named
   above. `customPredicatePort.key` builds its tuple (subject id, name, params, resource, and the subject's roles,
   permissions and attributes) inside `readGuarded([], …)` and hands it to `requestKey`, so a getter that throws or a
   `null` subject is `Unreadable`, as the derived key already is.

9. **The walk closes in linear time, lists once, and writes nothing a host can forge.** Added after the phase's code review,
   with no change to the text of any real value, nor to the order in which the walk reads a container's children:
   - **A close does not copy its children.** `Array.prototype.join` copies every child's text into one flat string, and
     an object's close sorted its whole `"k":v` texts, so each level of a nest copied the whole text below it again: a
     nest of `{ a: child, b: 1 }` 28,000 deep took 1.1 s to refuse. Every close now concatenates its children's texts, and
     an object sorts its entries by their JSON names alone. A JSON name is prefix-free and an object's keys are distinct,
     so the order of the names is the order of the whole entries, and the text is the same. Measured below.
   - **A key name is counted as it is written, less its quotes.** The count spent a key's own length plus 1, while the
     text writes `JSON.stringify(key)`, up to six times longer for a control character, so the walk built a text several
     times the limit before the check at the root refused it. A key now spends its JSON name less the two quotes, plus its
     colon. An escaped name is refused at that key; an unescaped one spends what it spent before, so no refusal of one
     moves. Counting the quotes too would move an earlier regression's path, so they stay uncounted. The spend is in two
     steps, so no name is written before the budget has room for it: first the key's own length plus 1, the least its name
     can write, and only once that passes is the name written, kept for the close, and its escapes spent. Writing the name
     first let one long key allocate what its size chose: a key of 90,000,000 `U+0000`s passed V8's longest string while
     it was written and was `Unreadable` at the root rather than `TooLarge` at the key.
   - **An object's own keys are listed once.** `Reflect.ownKeys` gives one listing, from which the symbol check and the
     key both read. Two listings let a proxy answer the symbol check without its symbol and the key with a different list.
     One listing does not make the key agree with `Equal` for a proxy whose `ownKeys` answers differently on each call:
     `Equal` lists again, so it need not see what the walk saw. That is a named residual, below.
   - **A `Date` keys only when what `Equal` reads of it agrees with its own time.** `Equal` hashes a valid `Date`'s own
     `toISOString()` and then compares its own `getTime()`. The walk reads the intrinsic time,
     `Date.prototype.getTime.call(date)`, which throws for a receiver that is not a `Date` (`Unreadable`), then the
     instance's `getTime()` once, and for a valid time its `toISOString()` once and the intrinsic one. A `Date` whose own
     `getTime` differs from the intrinsic time (`NaN` equal to `NaN`), or whose own `toISOString` differs from the
     intrinsic text, is `Unkeyable` (`instance`). That covers a `getTime` that is not a number, whose text could write the
     delimiters of the tokens after it, and one that answers another number: `new Date(0)` with an own `getTime` of 5
     keyed as `new Date(5)` does, which `Equal` denies. A real `Date`, an invalid one included, keeps its text.
   - **An array's one coerced `length` is taken as `ToLength` takes it**: a fraction is cut, and one at or under zero, or
     `NaN`, is none, as `Array.from({ length })` took it before. The coercion is unary plus, `ToNumber`, which throws on a
     bigint as `ToLength` does, so a length of `5n` is `Unreadable`; `Number(...)` converted it and keyed a proxy claiming
     it as five `undefined`s, a text `Equal` never grants it. A length past 2^32 - 1, which no array has, is `Unreadable`
     with the `RangeError` `Array.from` raised, so the unbudgeted walk refuses a claimed `Infinity` rather than walking it
     without end.
   - **A `Map`'s copied entries are read by index**, `entry[0]` and `entry[1]`, as a real entry is read, so no entry's own
     iterator or `return()` runs. An entry that is not an array is `Unreadable`, as one that is not iterable was, rather
     than keyed as `undefined=undefined`.
   - **The question key's fast path answers only where the budgeted walk would key the same value to the same text.**
     `questionEncoder` writes a dense array and a `Set` of primitives without the walk's frames. It read an array's `length`
     with `Number(...)`, which converts a bigint where the walk's unary plus throws, so a proxy over `[1, 2, 3, 4, 5]`
     whose `length` answered `5n` was keyed under the real array's text and refused `Unreadable` by `requestKey`; it now
     reads `+array.length`, once, and a bigint throws inside the question key's own catch, which hands the whole rest to
     the plain walk. It never read a `Set`'s `size` at all, so a proxy whose `size` was `2n`, a symbol, a getter that
     throws, or `1e9` was keyed `S{d1;,d2;}` where the walk refuses it. It now reads `size` once, before the members and
     after the prototype and own-key checks, as the walk does: a `size` that throws is the question key's catch, a `size`
     that is not a number is handed to the plain walk, and so is one for which 2 plus the size is over the limit, which the
     walk refuses at its size check. A real `Set` and a real array write the text they wrote, by the same writer; a
     `Set` that is over the limit is handed to the plain walk, as it was when a member failed to fit.
   - **A `Set` or a `Map` whose `size` disagrees with the members its iterator yields has no key.** `Equal` compares `size`
     first and then matches members one-to-one, so a `Set` over `{1, 2, 3}` whose `size` answered 2, or 5, was keyed
     `S{d1;,d2;,d3;}`, the text of the real `Set`, where `Equal` says the two differ: a key claiming an equality `Equal`
     denies, the class the `Date` rule above closes. `classify` still reads `size` once, and now, after the members are
     copied within the budget, refuses with `Unkeyable` (`instance`, the brand of the container) when the number copied
     (entries, for a `Map`) is not the size it read, and a `NaN` or non-integer size is such a number. It is the last
     check, so the size check, the copy's cap and the slot count come first and every refusal for size or for an endless
     iterator keeps its tag, its path and its read counts. The question key's fast path hands a `Set` whose written
     members differ in number from the `size` it read to the plain walk, so the refusal comes from the walk whichever
     writer a position reaches. A real `Set` or `Map` keys as it did, by the same writer.
   - **A bigint too long for the limit is refused by its size, before its decimal text is written.** Both keys wrote a
     bigint's text and only then checked its length, and writing it takes time in the size of the bigint: 114 s at 2^30
     bits, V8's maximum, before the typed `TooLarge`. `decimalLongerThan(n, limit)` (`PortKey.ts`, package-private)
     answers by one shift whether the value is at least 2^`bits`, or below -2^`bits`, with `bits` the ceiling of `limit` × log2 10 plus
     one, a power of two at or above 10^`limit`, whose text has more than `limit` digits; it is the value shifted right by `bits` that
     is tested, for anything but 0 and -1, so there is no sign to branch on and a negative at exactly -2^`bits` is written and counted. The walk asks it before it
     writes a bigint's token and refuses with the overflow the text would have given: the same tag, path and limit, so
     nothing a caller sees moves but the time. The question key's encoder asks it in `leafToken` and writes nothing for
     such a bigint, so the plain walk, which asks too, refuses. The bound is one-sided: `true` is always right and `false`
     proves nothing, and it takes the whole limit and not the room left after what the walk has spent, so it is a function
     of the value and the limit alone and refuses nothing the walk's own count would keep. A bigint between 10^`limit` and
     2^`bits` is written and refused by that count, a text of at most 262,145 digits at the port bound (22 ms, measured)
     and 65,537 at the question bound (3.7 ms). A process keying a bigint of 2^30 bits as a subject attribute is refused
     in 0.18 s whole, the shift 11 ms of it, against 114 s. The base's walk and the fixed one, and the base's question key
     and the fixed one, were compared over bigints just below, at and just above 10^`limit` and 2^`bits`, positive and
     negative, at 31 limits from -3 to 262,144, in nine positions (the root, an array, an array after a string, a nested
     array, two in one array, an object, a `Set`, a `Map`'s value and its key) and three root paths: 81,373 comparisons of
     the whole `Result` and no difference.

**The order in `classify`**, for a container: the size check first (an array's `length`, a `Set`'s `size`, twice a `Map`'s
`size`), then the bounded copy, then the check against what was copied, then the slot count. It is the only order in which
an honest large container is refused without iterating a member: a 100,000-member `Set` refuses at the size check with
zero calls to its iterator. The copy and the second check are what a lying `size` meets, and the agreement of the copy
with the `size` read comes last, so a lying `size` that fits the budget is refused `Unkeyable` and one that does not is
refused `TooLarge`.

**The walk succeeds only when the text fits, and may refuse a text that fits.** The size check refuses a container whose
claimed length or size is over the limit before a member is read, so a proxy over `Set {1, 2}` whose `size` answers `1e9`
is `TooLarge` though its members would write ten code units, and an unbudgeted `canonicalKey` keys it. Where the budget
holds, then, the walk's success implies a text of at most the limit, and the converse does not hold for a container that
claims more than it holds. A refusal is sound: it costs a request its key and fails closed. The question key answers the
same on every path: where the walk would refuse a claim, the fast path answers `undefined` or hands the value to the plain
walk, so the refusal comes from the walk whichever writer a position reaches.

**Complexity.** The size check is O(1) per container. A `Set` copy makes at most `remaining + 1` `next()` calls and a `Map`
copy at most `floor(remaining / 2) + 1`. The slot count is O(1) per container. Closing an array or an object is O(its
children), so a nest of them refuses in time linear in its text. A `Set` or `Map` must sort its members' texts, and
comparing two texts that share a first code unit copies each into one flat string, so a nest of them costs
**O(limit × the depth of that nest)** in time, measured at about 2.4 s for a nest of `Set{child, Set{}}` 65,000 deep. A
refusal therefore costs O(limit) reads and allocations, and O(limit) time apart from that nest, plus the items named under
Consequences that stay O(the value's own size): an own-key listing, a `RegExp`'s strings and the shift that measures a bigint,
11 ms at its largest. The
walk reads each getter, index, `size` and iterator at most as often as before: an array's `length` falls from two reads to
one, an object's own keys from two listings to one, and a `RegExp`'s `source` and `flags`, each read twice, are unchanged.
A host `return()` is never called, where a `for…of` with a `break` would call it, and neither is a `Map` entry's.

**Concurrency.** Every count the walk keeps, the spent budget and the held slots, is a `let` inside one call of `walkKey`,
so two keys computed at once share nothing, and the module-state budget (AGENTS.md §6) does not move.

## Alternatives rejected

- **Budgeting `canonicalKey` itself.** It is the most direct closure, and it would move an assertion in the earlier
  phase's regression: the control that walks a 100,000-member `Set` unbudgeted and expects it to be iterated. Moving that
  needs the owner, and this design closes the defect without it.
- **A second walker.** Two walkers would drift. `walkKey` has the budget, its checks on a size already held and the counted
  spend; the port key reuses it.
- **Widening `PortDescription.key` to `KeyRefusal | PortKeyTooLarge`.** It widens a public type beside the union
  instead of closing the union, and every consumer would still need a new branch.
- **Reporting the overflow as `Unreadable`.** It would misstate the cause: nothing was unreadable.
- **One global answer for a refusal.** "Always fail" would make devtools capture change what the live app answers. "Always
  serve unkeyed" has nothing to serve in a fixture, a scripted table or a replay, whose only lookup is the key.
- **Reusing 65,536.** A subject the cache keys at 60,000 code units would make every custom fixture and replay fail if the
  request carried the same text at the port bound.
- **A setting.** The bound is a constant with a rule, as `QUESTION_KEY_BOUND` is, and a setting would let a host raise it
  to the abort.
- **Copying through `Set.prototype.values.call`.** The instance's own iterator is what `Equal` reads, and the earlier
  phase's counting control counts the instance's iterator.
- **A `Worker` with `resourceLimits` to observe the abort rows.** V8's heap abort ends the whole process, the worker
  included, and no `error` or `exit` event is delivered: the probe killed the main process. Only a child process can
  observe it.
- **`Hash.structure` as the walk.** It returns a 32-bit number and not an injective text, it is unbounded, and it caches by
  identity.
- **Per-container caps without the slot count.** A chain of lying `Set`s, or of `ownKeys` traps that fabricate their keys,
  still aborts, because each container is judged against a spent count that has grown by 2 per level.

## Effect modules checked

The installed `effect` (4.1.2) was read for a module that does each of these before code was written. Places are in
`node_modules/effect/src`.

| Module | Name | Read at | Verdict |
| ------ | ---- | ------- | ------- |
| `effect/Iterable` | `take` | `Iterable.ts:947` (declaration), `:1020-1037` (implementation); `Count.normalize`, `internal/count.ts:7` | Used. Its iterator has only `next()`, so it never calls the host iterator's `return()`. `take(x, Infinity)` is every member, so the unbudgeted walk shares the code path. A count at or below zero, or `NaN`, takes none (`n > 0 ? Math.floor(n) : 0`). The copy's count is `floor(remaining / per) + 1`. A `NaN` or negative `size` can pass the size check when `spent + 2` is past the limit, and the count is then at or below zero: the copy takes none and the check after it refuses, so no clamp is written. It holds no state across calls and copies through the instance's own iterator, so two concurrent keys of one `Set` each take their own. |
| `effect/Equal` | `equals` (internals) | array `Equal.ts:255-256` (`Array.isArray`, `self.length !== that.length`); `Map` `:280-281`; `Set` `:285-286` (`size`); the multiset match `compareHashed` `:337`, iterating `for (const item of that)` at `:345`; `RegExp` `:247` | Read only. `Equal` reads the instance's `size` and iterator, which the copy matches, and a copy that is not `size` members is refused, so the key agrees with it over its domain. Not called by the walk. |
| `effect/Hash` | `structure` | `Hash.ts:530` (`structureKeys(o, getAllObjectKeys(o))`) | Rejected. It yields a number, not an injective text, walks unbounded, and caches by identity. |

## Consequences

`@qadi/core` is a **Breaking minor**: an exhaustive match over `KeyRefusal` stops compiling, and a request key may refuse a
request it used to key, one whose text is over 262,144 code units. `@qadi/devtools` is a patch, for the comments in
`Capture.ts` that list the refusal kinds. No export is added or removed, so the API-surface and packed-install gates see the
same names.

**Closing in linear time, measured** (decision 9, `requestKey` on plain values, no proxy, best of three, before and after):

| Value | Before | After | Answer |
| ----- | ------ | ----- | ------ |
| `{ a: child, b: 1 }` nested 10,000 deep | 102 ms | 13 ms | keyed, 140,003 code units |
| `{ a: child, b: 1 }` nested 20,000 deep | 568 ms | 15 ms | `TooLarge` |
| `{ a: child, b: 1 }` nested 28,000 deep | 1.14 s | 24 ms | `TooLarge` |
| `{ "\u0000": child, "\u0001": 1 }` nested 10,000 deep | 236 ms | 8 ms | keyed, 240,003 code units |
| `{ "\u0000": child, "\u0001": 1 }` nested 28,000 deep | 1.92 s | 7 ms | `TooLarge`, now inside the nest |
| `{ "\u0000": child }` nested 40,000 deep | 19 ms | 7 ms | `TooLarge`, now inside the nest |
| `[child, 1]` nested 43,690 deep, the deepest that keys | 708 ms | 19 ms | keyed, 262,143 code units |
| `Set{child, 1}` nested 40,000 deep | 795 ms | 35 ms | `TooLarge` |

`Set{child, 1}` closes quickly because its two members' texts differ in their first code unit; the residual below is the
nest whose members do not.

**What a refusal costs, measured** (prototype of the walk in this decision, a 262,144 limit, hostile inputs): **15 to 120 ms
and up to about 100 MB of transient allocation.** Arrays refuse in about 40 ms and 32 MB; a chain of lying `Set`s refuses
in 15 ms and 62 MB; a chain of `ownKeys` traps that fabricate their keys, 120 ms and 99 MB at its peak. This replaces the
estimate of about 0.5 MB made before the probes, which was the honest-value case. An endless `Set` refuses after 262,143
`next()` calls and an endless `Map` after 131,072, with 0 `return()` calls; a proxied array claiming 2^32 - 1 refuses in
0.2 ms; the chain of depth 1,000 and length 30,000 refuses in 13 ms and 25 MB where the base aborts.

**The bound has its margin, measured.** A subject sized so that the question key is the longest under 65,536 keys, as a
custom request, at 65,486 code units, and as a derived request at 65,458 (`decisionHistory`), 65,438 (`signatureHistory`),
65,458 (`relationship`) and 65,440 (`attribute`). The bulk can sit in the subject id, a subject attribute, the params, a
resource attribute or a `Set` of permissions; the worst custom request is 50 code units under the question key, because it
holds one copy of the question's parts and no policy. 262,144 is four times that.

**A nest of arrays is refused at a depth of 131,073 or more,** not at 100,000: an array nested 100,000 deep keys to
200,003 code units, under the bound, and succeeds. Objects nested 100,000 deep refuse, the walk counting four code units a
level.

**Residuals, named, each with its measurement and what is done about it.**

- **A fixture's own row list aborts the same way, and is not fixed here (deferred).** `readRows` copies a host-supplied
  array with `[...rows]` in `decisionHistoryFromRecord` and `signatureHistoryFromRecord`, so a proxy whose `length` traps
  at 2^32 - 1 aborts the process (`SIGABRT`, 0.91 s). It is a fixture constructor's input, not a port request, so this
  decision does not cover it; fixing it needs a bound on the row count, which is a decision of its own. No RED row.
- **A bigint at V8's maximum size stalled the thread, and is fixed (decision 9).** `String(big)` costs about 90 ns a bit:
  31 ms at 2^20 bits, 1.0 s at 2^24, 5.0 s at 2^26, **24 s at 2^28 and 114 s at 2^30**, V8's maximum, with no abort at the
  default heap and a typed `TooLarge` after, because both keys converted before they checked. The O(1) refusal this
  residual named is done: decision 9 refuses by the bigint's size before the text is written, in the walk and in the
  question key's encoder, and a bigint of 2^30 bits is refused in 0.18 s. The measurement stays as what the base cost.
- **An `ownKeys` trap that fabricates its key list lazily is accepted, with no RED row.** A proxy whose `ownKeys` returns
  an array-like claiming `L` keys makes V8 materialise `L` of them inside `Object.getOwnPropertyNames`: 14.0 s at
  `L` = 10^7 on the default heap, no finish in 90 s at 6.7 x 10^7, and an abort from 10^6 at a 64 MB heap. No JavaScript
  API takes a bound on an own-key listing, so no walk can bound it, and a row could not go green. A claim of 2^32 - 1, or
  of 2^30, is a `RangeError` that is already `Unreadable`. This is the one named exception to "no host value aborts the
  walk", and it holds for every own-key listing in the library, not this key alone.
  **Closed as holding by design (CCR-QD-520, 2026-12-04).** The exact claim is that the walk allocates nothing a host
  value's claim chooses *except inside a host trap or getter*: a trap or a getter runs the host's own code, which can
  allocate or loop as it likes, and no library bounds that. Every own-key listing (`Reflect.ownKeys`, `Object.keys`,
  `for...in` with an early `break`) materialises the trap's whole list before the first key is seen, and no ECMAScript
  API detects a proxy (`util.types.isProxy` is a Node built-in, refused in `packages/*/src`). `structuredClone`, a
  runtime-neutral global that throws on a proxy before running its traps, was considered and rejected: it copies every
  non-proxy value it is handed, O(value) per visited object, reads every getter a second time against the walk's
  "read once", and would refuse proxies that key today.
- **`RegExp`.** A subclass's `source`, `flags` and `toString` cost the host's own string (10^7 units refuses in 8 ms; keyed
  unbudgeted in full), with no abort. `source` and `flags` are read twice, unchanged. A throw is `Unreadable`.
- **A proxy whose `ownKeys` answers differently on each call is keyed by the walk's one answer, and is accepted.** The
  walk lists an object's own keys once, and `Equal` makes its own listing, which such a proxy need not repeat: a proxy over
  `{ a: 1, [symbol]: 2 }` whose first listing is `["a"]` keys as `{"a":d1;}`, the text of a plain `{ a: 1 }`, while
  `Equal` lists again, sees the symbol and denies the equality. No key can agree with a listing that changes between calls,
  so this is not fixed; the single-listing row pins the text the walk's one answer gives.
- **A getter that answers differently on each read.** An object getter, an array index, a `Set`'s or `Map`'s `size` and its
  iterator are each read once. Only an array's `length` and an object's own-key listing were read twice, now once each, and
  a `RegExp`'s `source` and `flags` still are.
- **A nest of `Set`s or `Map`s closes in O(limit × its depth), and is accepted.** Closing a `Set` or `Map` sorts its
  members' texts, which must compare them, and V8 copies two texts that share a first code unit into flat strings to
  compare them, so each level of the nest copies the text below it again. Measured on `requestKey`, best of three:
  `Set{child, Set{}}` nested 20,000 deep keys in 216 ms, and refuses in 820 ms at 37,449 deep, 959 ms at 40,000 and 2.41 s
  at 65,000 (271 ms, 1.20 s, 1.42 s and 3.72 s before the review fixes); `Map{child=1, Map{}=1}` refuses in 459 ms at
  20,000 deep and 692 ms at 40,000. A JSON-decoded value holds no `Set` or `Map`, so only host code that builds them meets
  it; a fix needs an order of the members that compares no text, which is a decision of its own.
- **The refusal's sentence can be long.** `describeKeyRefusal` joins the whole path, and a refusal inside deep nesting
  carries a path of up to about `limit / 2` segments for arrays, a few hundred kilobytes. That is O(limit), as
  `Circular` and `Unreadable` already behave, and no test asserts a deep-nesting sentence verbatim.

**Not done.** Three ideas stay out of this decision and are named so that none is read as decided: fixtures that look a
request up by `Equal` instead of by its key, so that an over-bound request could still be answered by a fixture; a counted
or logged port-key refusal (a metric), if a host needs to see how often capture passes a request through unrecorded; and a
house-style rule refusing a source caller of `canonicalKey` outside `PortKey.ts`, which the registry row of decision 2
covers for every port today.

**Moved assertions.** No existing assertion is expected to move. The folding of decision 4 keeps the tag, `limit` and path
of every refusal the question key's tests read, and `requestKey` equals `canonicalKey` whenever the latter is within the
bound. The implementation plan inventories each assertion it could touch; a move in any earlier regression stops for the
owner. Decision 9 moved none: counting a key's two quotes as well would have moved one, the refusal path of `{ abcde: 1 }`
under a limit of 12 from `[7]` to `[7, "abcde"]` in the budget's boundary row, so the quotes stay uncounted.

**The close (2026-11-29).** The same two Stryker invocations as the base, one at a time and alone, over the six files the
change touches, compared with the base: `packages/core/src/PortKey.ts` 100 at the base (217 killed, 12 timeout) and 100 at the
close (314 killed, 5 timeout, none survived), `PortDerivation.ts` 100 and 100 (47 killed at both), `CustomPredicate.ts` 100 and
100 (33 and 35 killed), `PortDescription.ts` 100 and 100 (16 and 17 killed), `Question.ts` 100 and 100 (217 killed at both) and
`packages/devtools/src/model/Capture.ts` 100 and 100 (52 killed at both), so no file fell. On the added lines there were 171
mutants in `PortKey.ts` (248 lines), 3 in `CustomPredicate.ts`, 2 in `PortDescription.ts` and 9 in `Question.ts`, and none is
uncovered or open. The first close run left 14 open in `PortKey.ts` (95.60) and 1 in `Question.ts` (99.54), all in the review
fixes' code (decision 9). Six tests killed them: five in `PortKey.test.ts` (an array or an object whose count passes the limit is
refused at the container before an element is read; a claimed length of 2^32 is `Unreadable` with the engine's own words at
any limit, and 2^32 - 1 is walked on; the object frame's names compare as less, greater and equal in code-unit order, since asserted on the comparator
directly) and one
in `Question.test.ts` (a `Date` among a subject's and a resource's values leaves each part listed once). Three mutants then
survived that no input could tell from the code (`toLength`'s `claimed >= 0`, and the `filter` and its predicate over the
object's own keys); they were not argued equivalent but removed by changing the code, which now lists the keys in one loop and
takes a length without a branch, so no argued equivalent exists and the phase holds none. Nothing was re-baselined and no
`Stryker disable` exists. The core suite ran 92 files and 3,572 tests green after the last change.
The close was re-taken after the second code review, because decision 9's later fixes changed the source: the same two
invocations, each alone, on the code at `d51d0c15`. Every file stayed at 100 with none open, `compare` and `fresh` exited 0,
and no test was added for it; the scores above are the re-taken ones.
The close was re-taken once more after the third code review, because its fixes changed `Question.ts`: the same two invocations,
each alone, on the code at `b5af9b98` (the source last changed at `82fa6e62`). Every file stayed at 100 with none open, `compare`
and `fresh` exited 0, and no test was added for the close. `PortKey.ts` is unchanged at 100 (314 killed, 5 timeout; 171 mutants
on 257 added lines), `Question.ts` is 100 with 228 killed, up from 217, and 20 mutants on its 23 added lines, all killed by the
rows the fixes added, and the other four files are as before. The scores of `Question.ts` and the added-line counts above are the
earlier close's.
The close was re-taken a last time after the security audit's fix (decision 9's size rule), because it changed `PortKey.ts` and
`Question.ts`: the same two invocations, each alone, on the code at `d2391f92`. Every file stayed at 100 with none open, `compare` and
`fresh` exited 0, and no test was added for the close. `PortKey.ts` is 100 with 322 killed, up from 314, and 5 timeout; 179 mutants on
264 added lines, all killed by the rows the fix added. `Question.ts` is 100 with 231 killed, up from 228; 23 mutants on 25 added lines.
The other four files are as before. The scores of `PortKey.ts` and `Question.ts` and the added-line counts above are the earlier
closes'.
The close was re-taken once more after the verification's fix (decision 9's bigint rule), because it changed `PortKey.ts` and `Question.ts`:
the same two invocations, each alone, on the code at `cc784b2e`. Every file stayed at 100 with none open, `compare` and `fresh` exited 0.
`PortKey.ts` is 100 with 344 killed, up from 322, and 10 timeout, up from 5: the five new are the mutants that write a bigint's text
before asking its size, which no result tells from the fix, and the rows holding a bigint of 2^28 bits are what kill them, by the runner's
timeout; 211 mutants on 295 added lines. `Question.ts` is 100 with 231 killed; 24 mutants on 30 added lines. The other four files are as
before. A first run left one open in `PortKey.ts` (99.72), `n < 0n` to `n <= 0n` in the bound's sign branch, which no input tells apart
(`-0n` is `0n`); it was not argued equivalent but removed, the bound now shifting the signed value and testing for 0 or -1, which has no
sign branch, and the row on the power of two it refuses was made to name the negative one past it. The scores and counts above are the
earlier closes'.

## Related

- [ADR-QD-216](./216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md), amended
- [ADR-QD-094](./094-a-port-is-described-once.md), amended
- [ADR-QD-133](./133-a-port-request-is-derived-from-its-wire-question.md), amended
- [INV-QD-280](../invariants.md#inv-qd-280-a-request-key-is-equals-text)
- [INV-QD-286](../invariants.md#inv-qd-286-a-derived-ports-key-names-exactly-its-wire-questions-members)
- [INV-QD-448](../invariants.md#inv-qd-448-a-lookup-walks-one-bounded-key-and-probes-one-native-map)
- [BEH-QD-409](../behaviors/06-services.md#beh-qd-409-a-request-key-agrees-with-equal-over-its-domain)
- [BEH-QD-410](../behaviors/06-services.md#beh-qd-410-a-request-the-key-refuses-fails-closed)
- [BEH-QD-440](../behaviors/06-services.md#beh-qd-440-a-derived-port-states-no-key-and-no-defect)
- [BEH-QD-844](../behaviors/21-decision-cache.md#beh-qd-844-the-key-has-a-bound-and-a-question-over-it-is-refused)
- [BEH-QD-847](../behaviors/06-services.md#beh-qd-847-a-port-request-key-over-its-bound-refuses-in-time-proportional-to-the-bound)
- [INV-QD-450](../invariants.md#inv-qd-450-no-host-value-aborts-or-hangs-a-port-request-keys-walk)
