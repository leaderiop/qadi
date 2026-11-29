# Phase 108: A port request key refuses a host value it cannot walk within a budget - Research

**Researched:** 2026-11-29
**Domain:** `@qadi/core` request-key walk (`PortKey.ts`), V8 behaviour on host-supplied sizes, effect `4.1.2` iteration primitives
**Confidence:** HIGH. Every verdict below was run as a child Node process against the real source (type stripping), and the recommended walk was prototyped in a scratch copy, type-checked with the repo's strict base config (`tsc` exit 0) and differential-fuzzed against the base walk (90,000+ random values per setting).

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions


### Which walk a port key takes
- **D-01:** Every port request key goes through one budgeted entry point in `PortKey.ts`, named `requestKey(value)`,
  which is `walkKey(value, [], { limit: PORT_KEY_BOUND, overflow })` (PKEY-02). Both src callers switch to it:
  `makePortDescription`'s derived `key` (`PortDerivation.ts:117`) and `customPredicatePort.key`
  (`CustomPredicate.ts:269`). Its return type is `Result<string, KeyRefusal>`, so `PortDescription.key`'s signature
  (`PortDescription.ts:325`) does not change. — **Reversibility:** reversible.
  - `walkKey`'s signature (`<E>(value, root, budget: KeyBudget<E> | undefined)`, `:175`) stays as it is. Phase 102's
    budget rows in `PortKey.test.ts:433-` call it with their own `overflow`, and they must not move.
  - **`canonicalKey` keeps its signature and its unbudgeted meaning** (the roadmap's planning note). It becomes the
    key's reference definition: the law, format and wider-domain tests, and the question-key property, compare
    against it, and no request path calls it. Its doc says so in one line.
  - **Rejected: making `canonicalKey` itself budgeted.** It would be the most direct closure, but it moves an
    assertion inside a Phase 102 RED regression: the control at `PortKey.test.ts:517-519`, "the same set, walked
    unbudgeted, is iterated", runs `canonicalKey` on a 100,000-member `Set` and expects success. Moving an assertion
    in an existing RED regression needs the owner, and this design closes the defect without it. `canonicalKey` is
    package-private and absent from the barrel and the `exports` map (§9), so no host can reach the unbudgeted walk.
  - **Rejected: a second walker** (the roadmap's own note: "Reuse `walkKey`").
- **D-02:** Each port's key is pinned to the budget through the registry, not port by port. A new `PortConformance.test.ts`
  row runs over every registered port (`forEveryPort` or `PORTS`). It puts an over-budget value in each argument
  position (an untyped caller, for the derived ports' string members) and expects `TooLarge`. A sixth port, or a
  hand-written key, cannot then skip the budget unnoticed. In-process is safe here, because a budgeted key refuses
  quickly. The abort-class rows run in a child process (D-08).

### The refusal and what it does to the request
- **D-03:** The public `KeyRefusal` union (`PortDescription.ts:85-92`) gains a closed member,
  `TooLarge: { readonly path: WirePath; readonly limit: number }`. Its shape is that of today's package-private
  `QuestionKeyTooLarge` (`Question.ts:216`). `describeKeyRefusal` gains its arm: `Match.tagsExhaustive` requires it,
  and the sentence names where the walk was and the limit, never the value. — **Reversibility:** costly — `KeyRefusal`
  is exported (`index.ts:389`), so a consumer's exhaustive match on it stops compiling. This makes `@qadi/core` a
  Breaking minor (D-12).
  - **Rejected: widening `PortDescription.key` to `KeyRefusal | PortKeyTooLarge`.** It widens a public type beside
    the union instead of closing the union (the owner's rule: a closed union over widening), and every consumer would
    still need a new branch.
  - **Rejected: reporting the overflow as `Unreadable`.** That would misstate the cause.
- **D-04:** The question key's private `QuestionKeyTooLarge` folds into `KeyRefusal.TooLarge`. `Question.ts`'s
  `tooLarge` builds `KeyRefusal.TooLarge({ path, limit: QUESTION_KEY_BOUND })`. `QuestionKeyRefusal` and
  `QuestionKeyTooLarge` are deleted, and `questionKey`/`questionKeyParts` return `Result<…, KeyRefusal>`. One "too
  large" refusal then covers both keys. The question key's text, bound, tag (`"TooLarge"`) and `limit` field are
  unchanged, so `Question.test.ts`'s rows (`:135-140`, `:241-250`, `:364`, `:385-407`) hold as written. This amends
  ADR-QD-216's "closed and package-private" sentence. — **Reversibility:** reversible.
- **D-05:** What a refused key does to the request is each consumer's existing key-refusal path. No new branch and
  no new policy are added (PKEY-02: "through the port's existing key-refusal path"):
  - **History fixtures** (`decisionHistoryFromRecord` and `signatureHistoryFromRecord`'s lookups, and their fixture
    judgements): the port's own typed error, with `describeKeyRefusal`'s sentence as the cause (BEH-QD-410).
  - **`replyTable` and `scriptedPort` doubles:** `PortReply.fail(sentence)`, the port's typed error. It is never
    `none`, because `not(...)` of that default would grant (`PortDoubles.ts:100-103`).
  - **Devtools capture:** the request is served by the live port and left unrecorded, because "capturing never changes
    what the live port answers" (`Capture.ts:103-104`).
  - **Devtools replay:** fails, naming the refusal (`Capture.ts:240-241`).
  - So the answer to PKEY-03's "served unkeyed, or failed typed" is **both, by consumer, as today**. Every path that
    must answer from a key fails typed and closed. The one path with a live port behind it serves that port. A refusal
    is never a throw and never a defect. — **Reversibility:** reversible.
  - **Rejected: one global answer** (always fail, or always serve unkeyed). "Always fail" would make devtools capture
    change what the live app answers. "Always serve unkeyed" has nothing to serve in a fixture, a scripted table or a
    replay, whose only lookup is the key.

### The budget's size
- **D-06:** `PORT_KEY_BOUND = 262144` UTF-16 code units, four times `QUESTION_KEY_BOUND`. It is a package-private
  constant in `PortKey.ts` (not exported, like `QUESTION_KEY_BOUND`), and its doc states the rule. — **Reversibility:**
  reversible — one constant, and no export.
  - **The rule:** a port request is built from one question's parts. A custom request repeats the subject (its id
    and its roles, permissions and attributes), takes its name and params from the policy, and takes the question's
    resource. A derived request takes a subject id, a policy-named member and a resource id. Every port request made
    while evaluating a question that `questionKey` can key therefore keys within about twice `QUESTION_KEY_BOUND`
    plus a constant. Four times gives that a margin of two, rounded to a power of two.
  - **Why it matters here:** an over-bound question only goes uncached (the same answer). An over-bound port request
    fails in a fixture or a replay (a different answer). So the port bound must not refuse a request whose question
    the cache would key.
  - **What a refusal costs:** at most O(262,144) reads and about 0.5 MB of transient tokens.
  - **Research confirms the rule** with a constructed worst case: a subject sized to the question bound, read by a
    `hasCustom` leaf and by each derived port, keys within `PORT_KEY_BOUND`. A test pins the relation
    (`PORT_KEY_BOUND >= 2 * QUESTION_KEY_BOUND + overhead`). If the worst case exceeds the bound, the rule's value
    (the next power of two over twice the worst case) replaces 262,144, and the ADR records the measurement.
  - **Rejected: reusing 65,536.** A subject the cache keys at 60,000 code units would then make every custom fixture
    and replay fail.
  - **Rejected: a setting.** It is not a setting, as with ADR-QD-216.

### The walk cannot be fooled by the value's own claims
- **D-07:** The budgeted walk never trusts a size the value can change between reads. The question key gains these
  fixes too, with no change to its text or bound. — **Reversibility:** reversible.
  - **An array's `length` is read once.** That one read feeds both the budget check and the frame. `arrayFrame` takes
    the length it was given, rather than reading `container.length` again, so a trap that answers small and then huge
    cannot pass the check and then allocate.
  - **A `Set`'s and a `Map`'s members are copied through a bounded iteration.** The copy uses the instance's own
    iterator, as today and as `Equal` reads it (`effect/src/Equal.ts:280-290`). Under a budget the copy takes at most
    as many members as the remaining budget allows, plus one. It uses `Iterable.take`
    (`node_modules/effect/src/Iterable.ts:947`), and a further member refuses with `TooLarge`. A lying `size` or an
    endless iterator therefore refuses in O(budget). The `size` pre-check stays, so an honest large `Set` is still
    refused without iterating one member (the Phase 102 row at `PortKey.test.ts:504-520` holds).
  - **No intrinsics.** The copy does not use `Set.prototype.values.call`: `CountingSet`'s control counts the
    instance's iterator, and `Equal` reads the instance too.
  - **Exactness holds.** A container of `n` members writes at least `2n + 1` code units, so refusing at more members
    than the remaining budget is sound, and `walkKey` still succeeds exactly when the text is within the limit.
  - **Unbudgeted, nothing changes:** `canonicalKey` copies a `Set` and a `Map` in full, as today.
- **D-08:** Research probes, each in a child process, every host-supplied size the walk reads:
  - a proxy's `ownKeys` trap returning an array-like that claims length 2^32−1, through `Object.getOwnPropertyNames`
    and `Object.getOwnPropertySymbols`;
  - a `RegExp` subclass's `source`, `flags` and `toString`;
  - a getter that answers differently on each read;
  - a bigint at V8's maximum size.

  A probe that aborts or hangs is in scope and gets a RED row. One that only costs O(the value's own size) without
  aborting stays the accepted cost of ADR-QD-216, and the ADR names it. — **Reversibility:** reversible.

### Tests and evidence
- **D-09:** The regressions are written on the phase base and recorded in `108-RED-EVIDENCE.md` with the failing text
  (AX-06). No test asserts wall-clock time: "in time proportional to the budget" is asserted by counted reads (a
  counting proxy or a counting iterator, as in Phase 102's rows). — **Reversibility:** reversible.
  - **Abort-class, RED, in a child process** (PKEY-01: "observed, not suffered"). The test spawns a child Node with a
    small heap (`--max-old-space-size`, so the base fails in seconds) that runs the port key on the hostile value and
    prints the result. The test asserts a normal exit and a `TooLarge` refusal. On the base, the RED text records the
    signal or exit code (`SIGABRT` or 134). Node built-ins are allowed in test scope (`no-node-builtin-import` covers
    only `packages/*/src`), and the repo already imports `node:` modules in tests. How the child loads the `.ts`
    source (Node's type stripping on ≥22.18, or a worker with `resourceLimits`) is the planner's choice.
  - **The abort-class rows:**
    - `customPredicatePort.key` with a proxied array claiming 2^32−1 in a subject attribute, in a resource attribute
      and in `params`;
    - one derived port's `key`, given the same value through an untyped caller;
    - the length trap that answers 0 and then 2^32−1 (D-07), through a port key and through `questionKey`, which is
      RED on the base too;
    - a `Set` subclass with `size` 0 and an endless iterator (D-07);
    - any probe from D-08 that aborts.
  - **Counted, RED, in-process** (safe on the base, because the unbudgeted walk only reads a lot): a port request
    holding a 1,000,000-element array, a 100,000-member `Set`, a 100,000-member `Map` and 100,000-deep nesting. Each
    refuses with `TooLarge` after O(`PORT_KEY_BOUND`) reads. On the base, each is keyed in full or read 10^6 times.
  - **End to end, through each consumer** (D-05): a `hasCustom` evaluation over devtools capture serves the live
    answer and records nothing; the replay of it fails, naming the refusal; a `replyTable` double fails typed; a
    history fixture fails with its port's typed error. Each runs in-process with an over-budget value that is not
    abort-class, and through the child process for the 2^32−1 proxy wherever the capture path is RED.
  - **Green on the base and after:**
    - the key text of every value `canonicalKey` keys within `PORT_KEY_BOUND` is unchanged (a property:
      `requestKey(v)` equals `canonicalKey(v)` whenever the latter is at most the bound);
    - `questionKey`'s text and its refusals are unchanged (`Question.test.ts`).
  - **The registry row** (D-02) and the bound-relation pin (D-06).
  - **Existing tests:** none is expected to move. A moved assertion in any existing RED regression, from any phase,
    stops for the owner.
- **D-10:** Mutation follows Phase 106's and Phase 107's form. — **Reversibility:** reversible.
  - **Base:** taken before any source change, with `stryker.config.mjs --mutate` over the touched core files:
    `PortKey.ts`, `PortDerivation.ts`, `CustomPredicate.ts`, `PortDescription.ts` and `Question.ts`. A phase-local
    `108-mutation.mjs` records it. If devtools src changes (`Capture.ts`'s comment only, D-12), add
    `stryker.devtools.mjs --mutate packages/devtools/src/model/Capture.ts`.
  - **How Stryker runs:** each run alone, with `--ignorePatterns .claude` and `< /dev/null`.
  - **Close:** each file closes no lower than its base (AX-05). The new code (the read-once length, the bounded copy,
    `requestKey`, the `TooLarge` arm) gets killed mutants, or a test is added. Nothing is re-baselined.

### Spec and release
- **D-11:** Plan 01 reserves the ids with `node scripts/next-id.mjs` (AX-02).
  - **One new ADR,** titled "A port request key walks under a budget". It records D-01 to D-08: the bound and its
    rule, the folded refusal, what each consumer does with a refusal, the read-once and bounded-copy rule, the probed
    costs, and the rejected options above.
  - **Amended ADRs:** ADR-QD-216 (the refusal is now public `KeyRefusal.TooLarge`, and the walk reads each size
    once), ADR-QD-094 and ADR-QD-133 (the key contract: a request key may refuse for size).
  - **Behaviours restated:**
    - BEH-QD-409 (the key agrees with `Equal` over its domain, within the bound);
    - BEH-QD-410 (a refused request fails closed: the `TooLarge` case, and capture's pass-through);
    - BEH-QD-440 (a derived key is `requestKey` of its question);
    - BEH-QD-844 (the question bound's refusal is `KeyRefusal.TooLarge`).
  - **New BEH:** a port request key over its bound refuses in time proportional to the bound.
  - **Invariants:** INV-QD-280 and INV-QD-286 are restated within the bound. One new INV says that no host value aborts
    or hangs a request key's walk, and that a refusal reads at most O(bound). It gets enforcement rows. INV-QD-448 is
    checked, and moved if it names the refusal type.
  - **Records:** the traceability rows move. `spec/README.md` gets a CCR row and a revision bump. The
    `spec/overview.md` rows for `KeyRefusal` (`:288`) and `describeKeyRefusal` (`:289`) name `TooLarge`. No export is
    added or removed, so gate 13 sees the same names.
- **D-12:** The release notes. — **Reversibility:** costly — published contract once released.
  - **`@qadi/core` changeset: a minor, Breaking.** `KeyRefusal` gains `TooLarge`, and a request key may now refuse
    a request it used to key.
  - **`@qadi/devtools` changeset:** a patch, only if its src changes. `Capture.ts`'s comments at `:51-53` and `:103`
    list the refusal kinds, and they gain "or too large to key".
  - **Upgrade guide:** one `## 0.13: …` entry in `apps/website/src/content/docs/docs/reference/upgrading.md`, after
    the existing 0.13 entries (the last is at `:1630`), with no new release heading. It covers the new member, its
    sentence, the bound, and what each consumer does.
  - **Gate 14:** it probes `KeyRefusal.TooLarge` and `describeKeyRefusal` on it in the packed consumer (AX-07).


### Claude's Discretion
- `describeKeyRefusal`'s `TooLarge` sentence, word for word (it must name the path and the limit, never the value).
- The bounded copy's exact shape (an `Iterable.take` over the instance, or a stepped iterator), as long as it reads
  at most the remaining budget plus one member.
- The child-process harness (a spawned `node` with type stripping, or a `Worker` with `resourceLimits`) and the heap
  size it uses.
- How the new rows split across `PortKey.test.ts`, `PortConformance.test.ts`, `Question.test.ts` and the devtools
  `Capture` tests.
- Whether `requestKey` takes a `root` path (the derived key's `readGuarded([], …)` root is `[]`).

### Constraints carried for later agents (session rules)
- **Owner-only actions:** nothing is released, published, pushed or merged. No version-packages PR is merged.
- **Moved test expectations:** a moved assertion in an existing RED regression, from any phase, needs the owner's
  approval first. D-01 and D-04 are designed so that none moves.
- **The mutation base:** it is taken before any source change. Stryker runs alone, never beside vitest or another
  Stryker run, including another session's.
- **Ids:** no plan, phase, decision or requirement ids in shipped source, test titles, BDD, changesets or website
  text (AX-08).
- **Release label:** the upgrade guide's next heading is `## 0.13: …`. 0.12.0 is published, and the 0.13 entries
  already exist, so this phase adds to them and does not open a new release heading.
- **Git:** stage explicit paths only. Never `git add -A`, never `git push`. Never stage `.planning/config.json`,
  `.planning/state.json` or `.planning/milestones`. Commits end with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **House rules** (AGENTS.md, AX-04):
  - No new `as`, `!`, `any`, `switch`, `Effect.fnUntraced`, `async`/`await`, ambient clock, `console` or
    `process.env`, `Record<string, unknown>`, `// Stryker disable` or module-scope `let`.
  - No Node built-in in `packages/*/src`.
  - `effect` is imported by submodule namespace, and relative imports carry `.ts`.
  - `walkKey`'s own `let spent` sits inside a function, so it is not module state.
- **The `arch-wave-17` worktree** is never touched.

### Deferred Ideas (OUT OF SCOPE)


- Fixtures that look a request up by `Equal` rather than by its key, so that an over-bound request could still be
  answered by a fixture.
- A counted or logged port-key refusal (a metric), if a host ever needs to see how often capture passes a request
  through unrecorded.
- A house-style rule that refuses a src caller of `canonicalKey` outside `PortKey.ts`. The registry row (D-02) covers
  every port today.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| PKEY-01 | Regressions on the phase base: RED for a proxied array claiming 2^32-1 (child process, abort observed), and for a very large array, `Set`, and deep nesting (refuse in time proportional to the budget) | `## Probe Record` rows P1-P12: every abort-class input aborts on the base (`SIGABRT`, measured), and `## Validation Architecture` places each in a test file with the base's failing text. A 100,000-deep array does NOT refuse at 262,144 (see Pitfall 6): the deep-nesting row must be objects or deeper arrays |
| PKEY-02 | Every port request key walks under a budget through `walkKey`; a refusal goes through the port's existing key-refusal path | `## Architecture Patterns` (`requestKey`, `KeyRefusal.TooLarge`), `## Consumers`, the five caller sites inventoried in `## Inventory` |
| PKEY-03 | Budget size and refusal handling decided and recorded in an ADR; BEH/INV/ADR/traceability and changeset move | D-06 CONFIRMED with a measured worst case (`## Verdicts`); `## Spec and Release Touch Points` |
| AX-01..AX-08 | Cross-cutting | `## Project Constraints`, `## Effect Modules (AX-03)`, `## Validation Architecture` |
</phase_requirements>

## Summary

**The three decisions the orchestrator asked about, in one line each.** D-06 is CONFIRMED (262,144 holds; the measured worst single request is 65,486 code units for a question key of 65,536, so even 2x would do). D-07 is AMENDED, and the amendment matters more than the confirmation: reading `length` once is necessary but does not close the defect. Three further abort-class inputs were found and reproduced, all of which also abort the *existing* budgeted question key on the base: (a) a `length` that is an object whose `valueOf` answers differently on each coercion defeats a plain read-once; (b) a lying `Set`/`Map` aborts with `SIGABRT` (out of memory), it does not hang; (c) a chain of nested proxies, each claiming a *modest* length (30,000), passes every size pre-check and still allocates `depth x length` frame tuples before a single element is read (1.5 GB at depth 300, `SIGABRT` at depth 1,000 on a default heap). D-08 is AMENDED: an `ownKeys` trap claiming length 2^32-1 throws a catchable `RangeError` (already `Unreadable`), `RegExp` getters and `toString` cost only the host's own string, a maximal bigint stalls the thread (114 s at V8's maximum, no abort) and stays the accepted O(own size) cost, and one new, unfixable-in-JS class is named (an `ownKeys` trap fabricating millions of keys lazily).

**What the design needs on top of CONTEXT.** One `requestKey` entry point and `KeyRefusal.TooLarge` (D-01..D-05, unchanged), plus four edits inside `walkKey`, all prototyped and measured: (1) coerce and read an array's `length` once with `Number(...)`; (2) make an array's child list lazy (a generator over the one read length), so a claimed length allocates nothing; (3) copy a `Set`'s or `Map`'s members through `Iterable.take(container, remaining + 1)`; (4) add a walk-wide tally of child slots built for sets, maps and objects, refused when it passes `limit`, which is sound (a key that fits has at most as many child slots as visited values, each of which writes at least one code unit) and is what stops the nested chain for the containers a host can fabricate lazily. The prototype changes the result of **zero** of the 14 fixed rows pinned in `PortKey.test.ts`, and of 0 of 30,000 random values on text and refusal tag; 25 of 90,000 tiny-limit (at most 29) random values change only the *path* of an overflow (a fallback of `2 * limit` gives 0 of 90,000).

**Primary recommendation:** Implement D-01..D-12 as locked, with D-07 widened to the four `walkKey` edits above, `customPredicatePort.key` wrapped in `readGuarded` (it throws today on a throwing getter, which PKEY-02's "never a thrown error" forbids), and every abort-class RED row run in a child Node process spawned with `--experimental-strip-types --max-old-space-size=64` (a `Worker` with `resourceLimits` does **not** survive the abort: the whole process dies).

## Verdicts

| Decision | Verdict | One-line basis |
|----------|---------|----------------|
| D-06 `PORT_KEY_BOUND = 262144` | **CONFIRMED** | Worst measured request 65,486 (custom), 65,458 (derived) against a question key at 65,536 (P8). 262,144 >= 2 x 65,536 holds with a 2x margin to spare; the rule's premise ("a custom request repeats the subject") is looser than stated, a single request holds one copy of the question's parts and no policy, so it is at most the question key |
| D-07 read the length once | **AMENDED** (necessary, not sufficient) | `walkKey` aborts at the second `length` read (P2a, SIGABRT). A `valueOf` object defeats read-once (P10, SIGABRT): coerce with `Number()` once. Through `questionKey` the "0 then 2^32-1" shape does NOT abort (the encoder's own read answers `[]`); the shape that aborts is "1, 1, then huge" (P2b) |
| D-07 bounded copy of `Set`/`Map` | **CONFIRMED, with one correction** | The lying `Set`/`Map` **aborts** (`SIGABRT`, out of memory), through `walkKey` and through `questionKey` (P3). It does not hang. `Iterable.take(container, remaining + 1)` refuses in `limit - 1` `next()` calls and calls no `return()` |
| D-07 "`size` pre-check stays" | **CONFIRMED** | The 100,000-member `CountingSet` row still iterates 0 times (P6/rows) |
| D-07 (new) nested claimed-size chain | **NEW, abort-class** | Frames allocate `Array.from({ length })` tuples at classify time; a proxy chain of depth D claiming L each allocates `D x L` tuples (170 B each) while spending 2 per level: P11. Fix: lazy array children plus a walk-wide child-slot tally |
| D-08 `ownKeys` array-like claiming 2^32-1 | **CONFIRMED safe** (`RangeError`, already `Unreadable`) | P4. A claim of 2^27 up to 2^29 aborts (materialised by V8 inside the call); at default heap a 10M claim costs 14 s, 67M does not finish in 90 s. No JS API takes a bound, so **unfixable by the walk**; accepted, named in the ADR, no RED row (cannot go GREEN) |
| D-08 `RegExp` `source` / `flags` / `toString` | **CONFIRMED** (no abort, O(host's own string)) | P5. `source` and `flags` are each read twice by the walk (pre-check, then `String(child)`), and the token check in `visit` still enforces the budget. A throw is already `Unreadable` |
| D-08 getter answering differently per read | **CONFIRMED** | P6. An object getter, an array index, a `Set`/`Map` `size` and the iterator are each read once. Only an array's `length` (twice) and a `RegExp`'s `source`/`flags` (twice) are read more than once |
| D-08 maximal bigint | **CONFIRMED accepted cost, with numbers** | P7. No abort at default heap; `String(big)` costs 24 s at 2^28 bits and 114 s at V8's maximum 2^30 bits. Linear, host-built, no abort: stays ADR-QD-216's accepted cost. An O(1) refusal exists (see Open Question 2) |
| D-01 none of the existing rows moves | **CONFIRMED** | `## Inventory`: 14 pinned rows re-run against the prototype give 0 differences |

## Project Constraints (from CLAUDE.md / AGENTS.md)

Extracted directives the plan must respect (AX-04 and the session rules in CONTEXT carry the rest):

- Imports are submodule namespaces (`import * as Iterable from "effect/Iterable"`), relative imports carry `.ts`, `import type` for type-only. A namespace named `Iterable` compiled under the repo's base config in the prototype (no `Iterable<...>` type is used in `PortKey.ts`); alias it `Arr`-style if a later edit needs the global type.
- No `as`, `!`, `any`, `switch`, `Effect.fnUntraced`, `async`/`await`, `console`, `process.env`, ambient clock, Node built-in in `packages/*/src`, module-scope `let` (`MODULE_STATE_BUDGET`), `// Stryker disable`. `walkKey`'s `let spent` and the new `let held` are function-local, so not module state. A `function*` generator in `PortKey.ts` is not forbidden by any gate (`scripts/check-house-style.mjs` forbids `async` only), and the repo already uses `function*` in `Result.gen`.
- `Match.tagsExhaustive` for dispatch on `_tag` (`describeKeyRefusal` gains its arm; a missing arm is a compile error).
- A refusal is a typed `Result` failure, never a throw and never a defect (`PortDescription.key`'s contract, `PortDescription.ts:300-325`).
- Doc comments: one-line summary first, the why after. Layers are top-level consts (nothing here adds a layer).
- Tests: `@effect/vitest`; coverage thresholds core 95%, others 90%. Node built-ins are allowed in test scope only.
- Spec is normative: behaviour docs, invariants and traceability move in the same change; `typescript` fences compile (gate `spec:examples`).
- Placeholder ids (`ADR-QD-NEXT` and the like) in src/tests/BDD are refused by `[no-numbering-placeholder]`; reserve with `node scripts/next-id.mjs ADR|BEH|INV|CCR` first.
- Memory directives that apply: prefer the closed union over widening (`KeyRefusal` gains `TooLarge`, no `| PortKeyTooLarge`); prefer Effect-native modules (`Iterable.take`); a RED regression's expectation never moves without one owner question; runtime-agnostic library (no `node:*` in src); no release, no push.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Budgeted walk, `requestKey`, `PORT_KEY_BOUND` | `@qadi/core` `PortKey.ts` | none | The only walker (D-01, "reuse `walkKey`") |
| `KeyRefusal.TooLarge`, its sentence | `@qadi/core` `PortDescription.ts` | none | The public closed refusal union already lives there; `describeKeyRefusal` is the one sentence every consumer prints |
| Folding the question key's refusal | `@qadi/core` `Question.ts` | none | Deletes the private `QuestionKeyTooLarge`/`QuestionKeyRefusal`; no new cycle (`PortDescription.ts` imports only types and `PortDefault.ts`) |
| What a refusal does to a request | each consumer (fixtures, `replyTable`, devtools capture/replay) | none | D-05: no new branch; capture passes through, every table lookup fails typed |
| Observing the abort | test process (child Node) | none | A `Worker` with `resourceLimits` dies with the abort (P-W) |

## Standard Stack

### Core (no new packages)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| effect | 4.1.2 [VERIFIED: `node_modules/effect/package.json` line 4 `"version": "4.1.2"`] | `Iterable.take`, `Result`, `Match`, `Data.taggedEnum`, `Equal` | Already the repo's runtime; AX-03 satisfied by the table below |

### Supporting

None. No dependency is added.

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `Iterable.take` bounded copy | A stepped iterator with `for...of` + `break` | `break` calls the host iterator's `return()` (host code, one more call); `Iterable.take` never does (measured: `return() calls 0`). `take` is Effect-native (AX-03) |
| A walk-wide child-slot tally | Per-container `memberCap` alone | Per-container caps leave `depth x remaining` slots alive across open frames: a lying-`Set` chain and an `ownKeys`-fabricating proxy chain still abort without the tally (P11 variants, `SIGABRT`) |
| `Worker` + `resourceLimits` for the abort rows | child `spawnSync(process.execPath, …)` | The abort is V8's fatal error and kills the whole process even inside a Worker (P-W); only a child process is observable |
| `Hash.structure` | none | Does not fit: see the table below |

**Installation:** none.

## Package Legitimacy Audit

No external package is installed or recommended by this phase. Not applicable. **Packages removed due to [SLOP] verdict:** none. **Packages flagged [SUS]:** none.

## Effect Modules (AX-03)

Installed version `effect@4.1.2` [VERIFIED: `node_modules/effect/package.json:4`]. Every module the design relies on, read this session:

| Need | Module and symbol | Location (installed `src/`) | Note |
|------|-------------------|-----------------------------|------|
| Bounded, lazy copy of a `Set`/`Map` | `Iterable.take` | `Iterable.ts:947` (declaration), implementation `Iterable.ts:1020-1037`, `Count.normalize` at `internal/count.ts:7` (`n > 0 ? Math.floor(n) : 0`) | CONTEXT's `:947` is right. Its iterator has only `next()`: **no `return()` is ever called on the underlying host iterator** (verified, P6b). `take(x, Infinity)` is every member, so the unbudgeted walk can share the code path |
| The key's agreement with `Equal` | `Equal.equals` internals | array: `Equal.ts:255-256` (`Array.isArray(self)`, `self.length !== that.length`); `Map`: `:280-281` (`self.size !== that.size`); `Set`: `:285-286`; `RegExp`: `:248` (`self.toString() === that.toString()`); multiset match `compareHashed` `:337-367` iterating `for (const item of that)` at `:345` | CONTEXT's `255-290` is right. `Equal` reads the instance's `size` and iterator, so the key reads them the same way (no `Set.prototype.values.call`) |
| Refusal as a value | `Result.succeed` (`Result.ts:288`), `Result.fail` (`:316`), `Result.isFailure` (`:711`), `Result.isSuccess` (`:744`), `Result.flatMap` (`:2206`), `Result.try` (`:647`, exported as `try_ as try`) | `Result.ts` | Already used by `walkKey`; `requestKey` adds no new symbol |
| Exhaustive dispatch | `Match.tagsExhaustive` | `Match.ts:1406` | `describeKeyRefusal` (`PortDescription.ts:104-110`) already uses it; the new arm is a compile-time requirement |
| The closed union | `Data.taggedEnum` | `Data.ts:641`; type `Data.TaggedEnum` `Data.ts:146` | `KeyRefusal` is `Data.TaggedEnum<{...}>` (verbatim below); `KeyRefusal.TooLarge({ path, limit })` is generated |
| Why `Hash.structure` does not fit | `Hash.structure` | `Hash.ts:530` (`structureKeys(o, getAllObjectKeys(o))`) | Returns a 32-bit number, not an injective text; unbounded; reads symbol and prototype keys |

**In-repo values read this session (verbatim).**

`packages/core/src/PortDescription.ts:85-89` [VERIFIED: Read this session]:
```ts
export type KeyRefusal = Data.TaggedEnum<{
  Circular: { readonly path: WirePath };
  Unkeyable: { readonly path: WirePath; readonly kind: UnkeyableKind; readonly brand: string };
  Unreadable: { readonly path: WirePath; readonly message: string };
}>;
```
`packages/core/src/Question.ts:216-218`, `:230`, `:213` [VERIFIED: Read this session]:
```ts
export type QuestionKeyTooLarge = Data.TaggedEnum<{
  TooLarge: { readonly path: WirePath; readonly limit: number };
}>;
export type QuestionKeyRefusal = KeyRefusal | QuestionKeyTooLarge;
export const QUESTION_KEY_BOUND = 65536;
```
`packages/core/src/PortKey.ts:159-162` (`KeyBudget`), `:175-179` (`walkKey` signature), `:294-295` (`canonicalKey = walkKey<never>(value, [], undefined)`) [VERIFIED: Read this session].

## Probe Record (orchestrator item A)

**Harness.** Every probe is a child Node process: `node --max-old-space-size=64 <probe>` spawned by a parent runner with a kill timeout, recording `status`, `signal`, elapsed time, and the tail of stdout/stderr. Files live only in the scratchpad: `/private/tmp/claude-502/-Users-mohammadalmechkor-Projects-Perso-qadi-audit-fixes/9023bd0f-ced0-4726-92f3-3111fb1e2820/scratchpad/probes/` (`run.mjs` is the runner; `common.mjs` imports the real `packages/core/src/PortKey.ts` and `Question.ts` by absolute path). `node --version` is `v26.13.0`; type stripping is the default there. **What worked:** importing the real `.ts` by absolute path resolves `effect` from `packages/core/node_modules` (the importing file's directory), so no copy was needed. Before the probes `ps -axo pid,command | grep -iE 'vitest|stryker'` printed nothing. The harness also loads under **Node 22.12.0** (the CI floor, `~/.nvm/versions/node/v22.12.0/bin/node`) **only with `--experimental-strip-types`**; without it: `ERR_UNKNOWN_FILE_EXTENSION` [VERIFIED: ran both]. The flag is accepted on Node 26 [VERIFIED].

| # | Input | Path | Exit / signal | Time | Verdict (CONTEXT item) |
|---|-------|------|---------------|------|------------------------|
| P1a | `new Proxy([], { get: length -> 2**32-1 })` | `canonicalKey` | `SIGABRT` (heap OOM, stderr `FATAL ERROR: Ineffective mark-compacts near heap limit`) | 0.33 s | RED today; stays RED only for the reference `canonicalKey` (no request path calls it) |
| P1b | same | `walkKey(v, [], { limit: 65536 })` | exit 0, `Failure { over: [] }` | 0.14 s | The existing pre-check refuses it (the Phase 102 row at `PortKey.test.ts:478`) |
| P2a | length trap: first read 0, then 2^32-1 (`N` = reads that answer small) | `walkKey` budgeted | N=1: `SIGABRT`. N=2: `[]` | 0.31 s | **D-07 CONFIRMED**: the check passes at read 1, `arrayFrame` allocates at read 2 |
| P2b | same trap inside `subject.attributes.list`, through `questionKey` | `questionKey` | `(N=1, V=0)`: success, key `...{"list":[]}...` (the encoder's single read gave 0 and wrote `[]`). `(N=2, V=1)`: `SIGABRT`. `(N=1, V=1)`: `TooLarge`. `(N=3, V=1)`: success `[u]` | 0.13-0.33 s | **D-07 AMENDED**: through `questionKey` the shape that aborts is "answers 1, 1, then huge" (encoder read, `classify` read, then `arrayFrame`); "0 then huge" does not abort because `Question.ts:401-416`'s `arrayToken` owns a dense array and reads `length` once |
| P10 | `length` returns `{ valueOf() { return n++ === 0 ? 0 : 2**32-1 } }` | `walkKey` budgeted | `SIGABRT` | 0.30 s | **D-07 AMENDED**: a read-once `const length = child.length` is not enough; coerce once: `Number(child.length)`. With `Number()` the prototype returns `[]` |
| P3 | `class EndlessSet extends Set { get size() {return 0}; *[Symbol.iterator]() { for(;;) yield 1 } }`, and an endless `Map` | `walkKey` and `questionKey` (as an attribute) | `SIGABRT` for each of the four | 0.22-0.24 s | **D-07 CONFIRMED, corrected**: out-of-memory abort, not a hang. A `Set` whose `size` understates (`size` 1, 3 members) is keyed in full (`S{d1;,d2;,d3;}`), O(own size) |
| P4a | `new Proxy({}, { ownKeys: () => ({ length: 2**32-1 }) })`; also length 2^31, and a proxy-array claiming 2^32-1 | `Object.getOwnPropertyNames`, `getOwnPropertySymbols`, `Reflect.ownKeys` | exit 0, `RangeError: Invalid array length`, caught | 0.05 s | **D-08 CONFIRMED safe**: V8 throws; `walkKey`'s `Result.try` makes it `Unreadable` |
| P4b | `ownKeys` returns an array-like `Proxy` with `get -> "k"+i`, claimed length L | `getOwnPropertyNames` | L=2^30 or 2^32-2: `RangeError`. L=10^6 and 2^27: `SIGABRT` at 64 MB. At default heap: L=10^7 returns after **14.0 s**; L=6.7x10^7 does not finish in **90 s** (killed) | | **D-08 AMENDED**: V8 materialises the claim inside one call; no JS API bounds it. See Open Question 3 |
| P5 | `RegExp` subclass with: throwing `source`; `source` returning 10^7 chars; `toString` returning 10^7 chars; `source`+`flags` empty but `toString` huge; `source` returning `5`; throwing `toString`; `source` answering "" then 5x10^6 chars | `canonicalKey` and `walkKey` (limit 65,536) | all exit 0. Throwing getter or `toString` -> `Unreadable` (path `[]`, message). Huge strings -> `over` (budget) after 8 ms; unbudgeted keys them in full (10,000,005 units). `source` = `5` -> keyed `R"/5/"` | <= 8 ms | **D-08 CONFIRMED**: O(the host's own string), no abort. The pre-check reads `child.source.length + child.flags.length`; the token (`String(child)`) is then re-read, so a RegExp subclass's `source`/`flags` are each read **twice** (counts: `source 2, flags 2, toString 1`); the budget is still enforced on the token in `visit` |
| P6 | counted reads, plain walk | `walkKey`, budget and none | object getter: 1 read. Array proxy: **`length` 2**, each index 1. `Set`/`Map` subclass: `size` 1, iterator 1. Object proxy: `ownKeys` 2 (symbols + names), `getPrototypeOf` 5, each key 1 | | **D-08 CONFIRMED**: only an array's `length` is read twice (budget and unbudgeted alike). `ownKeys` runs twice per visited proxy object (not a risk; unchanged) |
| P7 | `1n << (bits-1n)`, then `walkKey` budgeted 65,536 | | 2^20 bits: 31 ms. 2^24: 1.0 s. 2^26: 5.0 s. 2^28: **24 s**. 2^30 (V8 max): **114 s**, exit 0. At 64 MB heap, 2^28: the walk returns `over` after 24 s then the process `SIGABRT`s on heap | | **D-08 CONFIRMED as accepted O(own size)**: linear (about 90 ns per bit), host-built, no abort at default heap. The decimal conversion precedes the budget refusal (`PortKey.ts:209` converts, `visit` then spends). For contrast, `big.toString(16)` takes 29 ms at 2^28 and `big >= 10n ** 65536n` takes 0.4 ms (Open Question 2) |
| P8 | worst case | see `## Bound check` | | | **D-06 CONFIRMED** |
| P9 | `readRows(["events"], proxy with length 2**32-1)` | `PortKey.ts:324-327` `[...rows]` | `SIGABRT` | 0.91 s | **Adjacent finding, not a port request**: a fixture's host-supplied row list aborts the same way (`DecisionHistory.ts:326`, `SignatureHistory.ts:406`). Open Question 1 |
| P11 | `level(d)`: `Proxy([])` claiming `L` elements, element 0 = `level(d+1)`, budget 65,536 | `walkKey` | `D=10,L=30000`: 29 ms, 71 MB heap. `D=100`: 248 ms, **534 MB**. `D=300`: 585 ms, **1.54 GB**. `D=1000`: **`SIGABRT`** at 6.9 s (default 4 GB heap) | | **NEW abort-class** (the base, and today's question key). 170 B per frame tuple, `D x L` of them, because `arrayFrame` builds every child tuple at classify while `spent` grows only by 2 per level |
| P12 | the five real port keys on the base with a 2^32-1 proxy: `customPredicatePort.key` in a subject attribute, in a resource attribute, in `params`; `attributeResolverPort.key(["u1", huge])`; `decisionHistoryPort.key([{ event: huge, ... }])` | the real `key` functions | `SIGABRT` x5 (0.29-0.35 s each) | | PKEY-01's RED rows, observed |
| P13 | `customPredicatePort.key` with a subject whose `id` getter throws, and a `null` subject | `CustomPredicate.ts:268-277` | **throws** `Error: id getter boom` / `TypeError` out of `key` | | **Adjacent finding**: the contract says "refused ... rather than ... thrown"; the derived key guards with `readGuarded`, the custom one does not. In scope for PKEY-02's "never a thrown error" (Open Question 4 recommends including it) |
| P-W | `new Worker(p1a.mjs, { resourceLimits: { maxOldGenerationSizeMb: 64 } })` | | stderr `# Fatal error in , line 0`; the **main process died**; no `error`/`exit` event delivered | | A `Worker` cannot observe this abort. **A child process is required** |

**Noise caveat.** `ps` was clean before the first probe; at the end another session's `vitest bench` (main checkout, not this worktree) was running. The probes record counts and exit signals, which that cannot change; the timings (P7 above all, single runs) may carry noise.

**Prototype results (the recommended walk, scratch copy, same harness).** `requestKey(huge proxy)` -> `TooLarge` in 0.2 ms; the P2a/P2b/P10 traps -> `[]`/`[u]` (consistent) or `TooLarge`; endless `Set` -> `TooLarge` after **262,143** `next()` calls (`limit - 1`) in 5 ms, endless `Map` after **131,072**, `return()` called **0** times; P11's `D=1000, L=30000` -> `over` in 13 ms at 25 MB (arrays), and with the tally the lying-`Set` and `ownKeys`-fabricating chains `over` in 7 ms and 46 ms where they `SIGABRT` without it. At `limit = 262,144` and `D=2000, L=200000`: arrays 42 ms/32 MB, `Set` chain 15 ms/62 MB, `ownKeys` chain 120 ms/99 MB peak. Real keys unchanged: 14 pinned `PortKey.test.ts` rows 0 differences.

## Bound check (D-06, item A8)

Method: a subject (id, roles, permissions, attributes) is sized so `questionKey` is the largest value under `QUESTION_KEY_BOUND`, then `customPredicatePort.key` and each derived port's `key` are taken for the same question (scratch `p8.mjs`, real source). Lengths are code units.

| Which part carries the bulk | `questionKey` | `customPredicatePort.key` |
|-----------------------------|---------------|---------------------------|
| subject attribute string (n = 65,394) | 65,536 | 65,486 |
| params string in the policy (n = 65,394) | 65,536 | 65,486 |
| resource attribute string (n = 65,383) | 65,536 | 65,486 |
| permissions `Set` (7,390 members) | 65,528 | 65,478 |
| bulk split three ways | 65,534 | 65,484 |
| subject id string (n = 65,403) | 65,536 | 65,486 |

Derived ports at the id-heavy question: `decisionHistory` 65,458, `signatureHistory` 65,438, `relationship` 65,458, `attribute` 65,440; event-heavy `decisionHistory` 65,449.

**Result.** The worst single request is 65,486, which is the question key minus 50: a request holds one copy of the question's parts and no policy, so it is at most the question key. `PORT_KEY_BOUND (262,144) >= 2 * QUESTION_KEY_BOUND (131,072) + overhead` holds with room to spare; the replacement rule is not triggered. Pin the relation in a test as `PORT_KEY_BOUND >= 2 * QUESTION_KEY_BOUND` and, because overhead is negative in every measured shape, no `+ overhead` term is needed. The rule's wording should say "at most the question key's length (one copy of its parts, no policy), four times that for margin"; the constant is unchanged. **What a refusal costs at 262,144**: prototype, hostile worst case: 15-120 ms and at most 100 MB transient (arrays refuse in about 40 ms and 32 MB), not the "about 0.5 MB" CONTEXT states; that figure is the honest-value case.

## Architecture Patterns

### System Architecture Diagram

```
port key request (a port's args, host values)
        |
        v
 derived: readGuarded([], presentMembers(wire.toQuestion(args)))     custom: readGuarded([], [subject.id, name, params, resource, {roles, permissions, attributes}])
        |                                                                       |
        +-----------------------> requestKey(value, root?) <--------------------+
                                     = walkKey(value, root, { limit: PORT_KEY_BOUND, overflow: TooLarge })
                                                  |
        +-----------------------------------------+------------------------------------------------+
        v                                         v                                                v
 classify(value)  leaf token (string/regexp: pre-check)   container: read the size ONCE, pre-check against budget, then
        |                                                    array  -> lazy index children (no allocation)
        |                                                    set/map -> Array.from(Iterable.take(c, remaining+1)) then exceeds, then hold(slots)
        |                                                    object -> own keys, exceeds, then hold(keys)
        v
  visit: spend(least)  -- the walk's own count (unchanged)         hold(): walk-wide child-slot tally, refuse past `limit`
        |
        v
 Result<string, KeyRefusal>   ( TooLarge | Unkeyable | Circular | Unreadable )
        |
        +--> history fixtures / replyTable / scriptedPort: PortReply.fail(describeKeyRefusal)  (typed, closed)
        +--> devtools capture: call the live port, record nothing      devtools replay: PortReply.fail(`... cannot be keyed: ...`)
```

### Recommended structure

No new file. Edits: `PortKey.ts` (walk edits, `PORT_KEY_BOUND`, `requestKey`), `PortDescription.ts` (`TooLarge`, its `describeKeyRefusal` arm), `Question.ts` (delete two types, `tooLarge` builds `KeyRefusal.TooLarge`, value import of `KeyRefusal`), `PortDerivation.ts:117` and `CustomPredicate.ts:269` (call `requestKey`), comments in `PortDoubles.ts`, `DecisionHistory.ts`, `SignatureHistory.ts`, devtools `Capture.ts`. `import * as Data` in `Question.ts` may become unused after the deletion; check `oxlint`.

### Pattern 1: the walk edits (prototype, type-checked, executed)

```ts
// Source: scratch prototype of packages/core/src/PortKey.ts, tsc exit 0 under tsconfig.base.json,
// executed under Node 26 and Node 22.12.0 (--experimental-strip-types).
import * as Iterable from "effect/Iterable";

/** Child `index` of `container`, up to the `length` it was read to have; made one at a time, so a claimed length allocates nothing. */
function* indices(container: ReadonlyArray<unknown>, length: number): Generator<Child> {
  for (let index = 0; index < length; index++) yield [index, () => container[index]];
}

const arrayFrame = (container: ReadonlyArray<unknown>, length: number): KeyFrame => ({
  container,
  children: indices(container, length),
  close: (tokens) => `[${tokens.join(",")}]`,
  tokens: [],
});
const setFrame = (container: ReadonlySet<unknown>, members: ReadonlyArray<unknown>): KeyFrame =>
  frame(container, members.map((member, index): Child => [index, () => member]), (tokens) => `S{${tokens.toSorted().join(",")}}`);
// mapFrame: same, taking `entries: ReadonlyArray<readonly [unknown, unknown]>` instead of `Array.from(container)`.

// inside walkKey, beside `spent`:
/** Child slots built so far; a fitting key has no more than it has visited values, each at least one code unit. */
let held = 0;
const hold = (count: number): Result.Result<never, E> | undefined => {
  held += count;
  return budget !== undefined && held > budget.limit ? Result.fail(budget.overflow([...path])) : undefined;
};
/** The most members of `per` code units each the text can still hold, plus one; every member without a budget. */
const memberCap = (per: number): number =>
  budget === undefined ? Infinity : Math.floor((budget.limit - spent - 2) / per) + 1;

// inside classify, replacing the three size lines (`PortKey.ts:228-235`):
if (Array.isArray(child)) {
  const length = Number(child.length); // read and coerced once: a `valueOf` that lies on a second coercion cannot reach `arrayFrame`
  return exceeds(2 + length) ?? Result.succeed(arrayFrame(child, length));
}
if (child instanceof Set) {
  const early = exceeds(2 + child.size);                       // an honest large Set is still refused without iterating
  if (early !== undefined) return early;
  const members = Array.from(Iterable.take(child, memberCap(1)));
  return exceeds(2 + members.length) ?? hold(members.length) ?? Result.succeed(setFrame(child, members));
}
if (child instanceof Map) {
  const early = exceeds(2 + 2 * child.size);
  if (early !== undefined) return early;
  const entries = Array.from(Iterable.take(child, memberCap(2)));
  return exceeds(2 + 2 * entries.length) ?? hold(2 * entries.length) ?? Result.succeed(mapFrame(child, entries));
}
// ... and for the object: `return exceeds(2 + keys.length) ?? hold(keys.length) ?? Result.succeed(objectFrame(child, keys));`

export const PORT_KEY_BOUND = 262144;
export const requestKey = (value: unknown, root: WirePath = []): Result.Result<string, KeyRefusal> =>
  walkKey<KeyRefusal>(value, root, {
    limit: PORT_KEY_BOUND,
    overflow: (path) => KeyRefusal.TooLarge({ path, limit: PORT_KEY_BOUND }),
  });
```

Notes the planner needs:
- `memberCap` has **no `Math.max(0, ...)` clamp**: `classify` reaches it only after `exceeds(2 + size)` passed, so `limit - spent - 2 >= 0` whenever `size` is a number; if `size` lies as `NaN`, a negative cap makes `Iterable.take` copy zero members and `exceeds(2 + 0)` refuses. A clamp would be dead code (an equivalent mutant factory).
- `hold` counts slots in the order `exceeds` then `hold`, so a pre-check refusal keeps its path; `hold`'s refusal path is the container's own (the path was pushed before the read).
- Arrays are lazy and are **not** counted by `hold` (a claimed length allocates nothing, and each visited element spends at least one code unit, so reads stay O(limit)).
- `canonicalKey` (budget `undefined`) is unchanged in meaning: `memberCap` is `Infinity`, `hold` returns `undefined`, and `Iterable.take(x, Infinity)` is the full copy (the unbudgeted control still iterates once, measured).
- Module comment `PortKey.ts:64-67` ("the frames are not made lazy, because a lazy `Set` iterator would read the live value during the walk") must be rewritten: an array's children are now lazy by index (its elements were already read lazily, only the tuples were eager), a `Set`'s and `Map`'s members are still copied up front (bounded), so the stated reason still holds for them.
- Optional memory trim (unprototyped, planner's discretion): build object/`Set`/`Map` children lazily from the held list too, which would take the hostile peak from about 100 MB to a few MB; keep a `Map`'s `[key, value]` destructuring at copy time to preserve read timing.

### Pattern 2: `KeyRefusal.TooLarge` and its sentence

```ts
// PortDescription.ts: the closed union gains a member (D-03), and Match.tagsExhaustive requires the arm.
  TooLarge: { readonly path: WirePath; readonly limit: number };
// describeKeyRefusal: names where the walk was and the limit, never the value.
  TooLarge: (refusal) => `${where(refusal.path)}: a request key longer than ${refusal.limit} code units has no request key`,
```

The sentence wording is the planner's. Caution: `where(path)` joins the whole path, and a refusal inside deep nesting carries a path of up to about `limit / 2` segments for arrays and `limit / 4` for objects (derived from the walk's counting rule, not measured), so the sentence can be a few hundred KB. That is O(limit), consistent with the goal, and `Circular`/`Unreadable` already behave this way; do not assert a deep-nesting sentence verbatim in a test.

### Pattern 3: consumers (D-05), no code change

`Capture.ts:103-110` (`onFailure: () => call(...args)`), `PortDoubles.ts:123-126` (`onFailure: (refusal) => PortReply.fail(describeKeyRefusal(refusal))`), `Capture.ts:233-243` (replay), `DecisionHistory.ts:324-356` and `SignatureHistory.ts:401-` (`Result` through the lookup). A refusal arrives as one more `KeyRefusal` tag; none of them matches on a tag (grep, `## Inventory`).

### Anti-Patterns to Avoid

- **Reading a size more than once, or coercing it more than once.** `Number(...)` on the one read.
- **Allocating per-child objects for a claimed count at classify time.** Arrays are lazy; Set/Map/object are bounded by `memberCap` plus the tally.
- **A `Worker` for the abort rows.** The whole process dies (P-W).
- **A wall-clock assertion.** Count reads (`next()` calls, `get` trap hits), per D-09.
- **Tightening the arrays' pre-check to count commas.** It would move the paths `PortKey.test.ts:500` (`over([76])`) and `:474` pin.
- **`Set.prototype.values.call` or any intrinsic.** `CountingSet`'s control counts the instance's iterator; `Equal` reads the instance.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Bounded copy of a host iterable | a manual `while`/`break` loop | `Iterable.take(container, n)` (`Iterable.ts:947`) | no host `return()` call; Effect-native (AX-03) |
| A second key walker | a budgeted copy of `walkKey` for ports | `walkKey` via `requestKey` | D-01 and the roadmap note |
| A child-process abort observer | a `Worker` | `spawnSync(process.execPath, ["--experimental-strip-types", "--max-old-space-size=64", script])` | V8's fatal error ends the whole process, Worker included |
| Per-port budget checks | a size check in each port description | the registry row (`PORTS`/`forEveryPort`) over every registered port (D-02) | a sixth port cannot skip the budget unnoticed |
| An exhaustive refusal printer | a new `switch` or a second sentence function | `describeKeyRefusal` + `Match.tagsExhaustive` | `SWITCH_BUDGET`; every consumer already prints it |

**Key insight:** the budget must bound what the walk *allocates*, not only what it *visits*. The existing counted `spent` bounds visits (at least one code unit each); the P11 hole is that frame tuples were built for children not yet visited. Everything in the design serves that one rule.

## Runtime State Inventory

Not a rename/refactor/migration phase. Omitted.

## Common Pitfalls

### Pitfall 1: read-once is not enough (P10)
**What goes wrong:** `const length = child.length` passes an object whose `valueOf` answers differently; `Array.from({ length })` and `2 + length` each coerce.
**How to avoid:** `Number(child.length)` once; pass the number on. A row with the `valueOf` trap, in a child process on the base (RED, `SIGABRT`).
**Warning signs:** a test that only uses a numeric trap passes with a naive fix.

### Pitfall 2: the question key's encoder is a second reader
`questionEncoder` (`Question.ts:355-443`) writes dense arrays, plain objects and `Set`s itself and reads `array.length` once as a number (`:402`), `Reflect.ownKeys` (`:363`, `:378`, `:404`), and iterates a built-in `Set` (`:367`). It stays bounded because `used` grows by at least two per member, and it hands every other shape to `walkKey`. It also reads `array.length` through `length + 2 > limit` and `ownKeys.length !== length + 1` and `index < length`, which coerce a non-number `length` three times: bounded by `used`, no abort (measured with the valueOf trap: `TooLarge`), but a one-line `Number(array.length)` at `:402` makes the rule uniform. This is why the P2b abort needs "1, 1, huge" rather than "0, huge".

### Pitfall 3: a nested claim chain defeats every per-container cap (P11)
Per-container checks look at `spent + 2 + claim`; each open frame is judged against a `spent` that has grown by only 2 per level. Do not conclude "the pre-check handles it".

### Pitfall 4: the lying `Set` aborts, it does not hang
Do not write the RED row as a timeout: it is `SIGABRT` (out of memory) within 0.3 s at a 64 MB heap. At the default heap it takes seconds and gigabytes: always pass `--max-old-space-size`.

### Pitfall 5: node flags on the CI floor
The CI matrix is Node `22.12.0` and `26` (`.github/workflows/check.yml:59`, `engines.node >= 22.12.0`). `--experimental-strip-types` is **required** on 22.12.0 (no default stripping) and accepted on 26. 22.12.0 prints an `ExperimentalWarning` to stderr: do not assert empty stderr. `.ts` imports must carry the extension (the repo already does) and the stripped files may not use `enum`, `namespace` or constructor parameter properties (the `PortKey.ts` and `Question.ts` import graphs loaded under both Node versions).

### Pitfall 6: 100,000-deep arrays are not over the budget
A 100,000-deep array nest keys to 200,003 code units, below 262,144: `requestKey` **succeeds** on it (measured; the base `canonicalKey` gives the same text). The deep-nesting RED row needs a nest whose text exceeds the bound: objects 100,000 deep (`{"a":` + `}` is 7 units a level, 600,003 total, the walk counts 4 a level, so it refuses at depth about 65,500) or arrays at least 131,073 deep (300,000 refuses in 48 ms). CONTEXT D-09's "100,000-deep nesting refuses" is wrong as written for arrays. The row is in-process safe on the base (the base walk keys the 100,000-deep object in full, 600,003 units, in 66 ms: RED is "succeeded where `TooLarge` was expected").

### Pitfall 7: `Question.ts` needs a value import
`KeyRefusal` is `import type` in `Question.ts:22`; `KeyRefusal.TooLarge(...)` needs the value. `PortDescription.ts` imports only types (and `PortDefault.ts`), so no cycle is introduced (`pnpm circular`).

### Pitfall 8: `customPredicatePort.key` can throw (P13)
It builds the tuple with property reads outside any guard. Wrap it the way the derived key is wrapped: `readGuarded([], () => [subject.id, name, params, resource, { roles: subject.roles, permissions: subject.permissions, attributes: subject.attributes }]).pipe(Result.flatMap(requestKey))`. No existing assertion expects the throw (`grep assert.throws` over the custom key's test files finds none).

## Code Examples

### A child-process abort row (the observation harness)

```ts
// Source: scratch harness `run.mjs`, adapted for a test file (node built-ins are allowed in test scope only).
import { spawnSync } from "node:child_process";
const script = (body: string) => [
  "--experimental-strip-types", "--max-old-space-size=64", "--input-type=module", "-e",
  `import * as K from ${JSON.stringify(new URL("../src/PortKey.ts", import.meta.url).href)}; ${body}`,
];
const child = spawnSync(process.execPath, script("console.log(JSON.stringify(K.requestKey(new Proxy([], { get: (t, k, r) => k === 'length' ? 2 ** 32 - 1 : Reflect.get(t, k, r) }))))"), { encoding: "utf8", timeout: 20_000 });
// On the base: child.status === null, child.signal === "SIGABRT". After: status 0, stdout's `_tag` "Failure", failure._tag "TooLarge".
```
(`--input-type=module -e` with an `import` of a `.ts` URL works under type stripping; the planner may prefer a `.mjs` fixture file next to the test.) One child per case: the abort kills the child, so cases cannot share one.

### A counted-read row (in-process, safe on the base)

```ts
// Source: the existing pattern at packages/core/test/PortKey.test.ts:485-503 and :505-521, extended.
let nexts = 0;
class Endless extends Set<number> {
  override get size(): number { return 0; }
  override [Symbol.iterator](): SetIterator<number> { return { next: () => (nexts++, { done: false, value: 1 }), [Symbol.iterator]() { return this; } } as never; }
}
```
The `as never` above is illustrative only: tests are not exempt from the repo's no-`as` rule in new code; build the iterator with a generator (`*[Symbol.iterator]() { for (;;) { nexts++; yield 1; } }`) so no cast is needed. Assert `nexts` equals exactly `PORT_KEY_BOUND - 1` for a `Set` (`floor((limit - 2) / 1) + 1`) and `floor((limit - 2) / 2) + 1` for a `Map`, and the refusal path is `[]`.

## Complexity and Upstream Effects (orchestrator item C)

| Operation | Cost | Notes |
|-----------|------|-------|
| `classify` of an array | O(1): one `length` read, one `Number()`, one `exceeds` | was O(length) allocation |
| array children | O(1) memory per open frame; one tuple + closure per *visited* child | each visit spends >= 1, so total reads <= limit |
| `Set`/`Map` copy | at most `remaining + 1` (`Set`) or `floor(remaining / 2) + 1` (`Map`) `next()` calls on the host iterator, once per container | measured `limit - 1` = 262,143 and 131,072 at `limit = 262,144`; honest large `Set`: 0 calls (pre-check) |
| tally `hold` | O(1) per container | total slots built <= `limit` + one container's `remaining + 1` |
| own-key listing | two calls (`getOwnPropertySymbols`, `getOwnPropertyNames`), O(own keys) each, per visited object | unchanged; accepted by ADR-QD-216; cannot be bounded in JS |
| `RegExp` | `source`/`flags` read twice, `toString` once; O(host's string) | unchanged |
| bigint | `String(big)` O(own bits), about 90 ns/bit | unchanged, accepted |
| whole refusal | O(limit) reads and allocations, plus the O(own size) items above | 15-120 ms hostile worst case at 262,144 (prototype) |
| `[...path]` on refusal | O(depth) once | at most about `limit / 2` segments |

**O(n^2) check.** No re-slicing or per-member rescan is introduced. The one quadratic found is the *existing* one (P11, `depth x claimed length`), which the design removes. `toSorted`/`join` per container is O(n log n) and unchanged.

**Upstream effects (host code called more or fewer times than today).**
- Array `length`: 2 reads -> 1 read and 1 coercion (fewer). Array elements: unchanged, still read lazily one at a time at their turn.
- `Set`/`Map`: `size` 1 read (unchanged) + iterator 1 call (unchanged for an honest set); `next()` is now called at most `remaining + 1` times, which for an honest set within the budget is its member count (identical). `Iterable.take` never calls `return()`, so a host `return` is **not** called, where a `for...of` + `break` would call it. For a native `Set`/`Map` (no `return`) there is no difference at all.
- Objects: `ownKeys` 2, `getPrototypeOf` 5, one read per key (unchanged).
- Devtools capture: `d.key(args)` runs before `call(...args)` exactly as today. New behaviour: a request whose key text exceeds 262,144 units used to be keyed in full and recorded; it is now passed through unrecorded, and its replay fails naming the refusal. That is the documented breaking change (D-12), not a call-pattern change.
- `replyTable`/fixtures: a request over the bound now fails typed (was keyed); a refused request costs up to O(limit) reads per lookup.

**Counted-read tests that pin complexity (no wall clock).**
1. `length` read exactly once per array, through `requestKey`, `walkKey` budgeted and `walkKey` unbudgeted (`get` trap counter; RED on the base: 2).
2. Endless `Set`: `next()` calls equal `limit - 1`; endless `Map`: `floor((limit - 2) / 2) + 1`; both refusals at path `[]`; `return()` calls 0.
3. A 1,000,000-element array: index reads <= `PORT_KEY_BOUND` (the existing pattern).
4. A 100,000-member `Set`/`Map`: iterator calls 0 (existing control kept: unbudgeted `canonicalKey` iterates once).
5. The chain: an `ownKeys`-fabricating proxy chain of depth 50, L = 30,000: **levels entered** (trap call counter) at most `ceil(limit / L) + 2`; on the base it enters all 50 (in-process safe: 50 x 30,000 keys). Likewise a lying-`Set` chain.
6. A lazy-array chain in a **child** process (`D=1000, L=30000`): base `SIGABRT`, after `TooLarge`. (Its in-process counterpart cannot count allocation without a clock or heap reading, so the child row is the pin.)

## Predicted Equivalent Mutants (orchestrator item C)

`stryker.config.mjs` mutates `packages/core/src/**/*.ts` (minus `index.ts`), `ignoreStatic: true`, thresholds `break: 80`. Stryker JS has no mutator for a bare `Number(x)` call, so there is nothing to kill or excuse there.

| New code | Likely mutants | Killable? | Argument / test that kills |
|----------|----------------|-----------|----------------------------|
| `memberCap`: `+ 1` -> `- 1` | `ArithmeticOperator` | **Killable**, not equivalent | With cap `rem`, an endless `Set` copies `rem` members, `exceeds(2 + rem)` equals the limit (not over), so the refusal moves to a child path and `next()` calls drop by one. Assert `nexts === limit - 1` and path `[]` |
| `memberCap`: `/ per` -> `* per` | `ArithmeticOperator` | Killable | Identical for `per = 1` (`Set`), different for `per = 2`: the endless `Map` count `floor((limit - 2) / 2) + 1` kills it |
| `memberCap`: `budget === undefined ? Infinity : ...` | `ConditionalExpression` | Killable | `true`: unbudgeted copy never bounded (lying-`Set` row dies); `false`: `budget.limit` on `undefined` throws inside the walk -> `Unreadable` (every unbudgeted `Set` test dies) |
| the second `exceeds(2 + members.length)` after the copy | `ArithmeticOperator`, `ConditionalExpression` | Killable | Redundant for an honest set (same condition as the pre-check) but decisive for a lying `size`: the endless-`Set` row pins path `[]`; a mutated check lets the walk continue to a child path |
| `early !== undefined` -> `false` | `ConditionalExpression` | Killable | An honest 100,000-member `CountingSet` would iterate (the existing row asserts `iterated === 0`) |
| `hold`: `held > budget.limit` -> `>=` | `EqualityOperator` | Killable **only** by a boundary row | A fitting key cannot reach `held == limit` (each slot costs at least 3 units in a map/object, at least 2 in a set), so only a refused value observes it, as a *path*. Add one row: a nest whose slot total equals `limit` exactly, expecting the refusal path of the deeper container, not the container that reaches the total |
| `hold`: `held += count` -> `-=` or `budget !== undefined &&` -> `true`/`false`/`||` | `AssignmentOperator`, `LogicalOperator`, `ConditionalExpression` | Killable | `-=`/`false`: the nested-chain row never refuses; `true`/`||`: `budget.overflow` of `undefined` throws on every unbudgeted container |
| `indices` generator: `index < length` -> `<=`, `index++` -> `--`, `0` -> `1` | `EqualityOperator`, `UpdateOperator` | Killable | `<=` yields an extra `undefined` child (text changes); `--` never ends (`Timeout` counts as killed); `1` drops index 0 |
| `requestKey`: `limit: PORT_KEY_BOUND` object literal -> `{}` | `ObjectLiteral` | Killable | `budget.limit` is `undefined`, nothing ever refuses; every `TooLarge` row dies |
| `requestKey`: default `root = []` -> `["Stryker was here!"]` | `ArrayDeclaration` | Killable **iff** a row asserts `TooLarge.path` for a root-level overflow | The derived key's `path` is `[]`-rooted; assert `path: []` for the root overflow. If `requestKey` takes no `root` there is no such mutant (Claude's discretion) |
| `describeKeyRefusal` `TooLarge` arm: template parts -> `""` | `StringLiteral` | Killable | Assert the exact sentence for one refusal (`where` + limit); the sentence is not a span annotation (INV-QD-044) |
| `where(...)`'s `path.length === 0 ? "the request" : path.join(".")` | existing | Killable | existing rows plus a `TooLarge` at the root and at a nested path |
| `memberCap`'s `Math.max(0, ...)` | `MethodExpression` (`max` -> `min`) | **Do not write it** | The clamp is dead (see Pattern 1 notes): the only way it differs is a never-reached negative. Omitting it removes a certain equivalent mutant; do not add a clamp and then argue it away |

No mutant in the new code is predicted to be unkillably equivalent if `memberCap` has no clamp. If a surviving mutant shows otherwise, its written argument goes in `108-mutation-equivalent.json` in Phase 107's format (`file`, `line`, `mutatorName`, `replacement`, `argument`).

## Inventory (orchestrator item D)

**`canonicalKey` and `walkKey` callers in `packages/*/src`:** `PortDerivation.ts:36` (import), `:117` (`Result.flatMap(canonicalKey)`); `CustomPredicate.ts:30`, `:269`; `Question.ts:23` (`walkKey`), `:249` (`keyPart`). Doc-only mentions: `PortDescription.ts:308`, `PortKey.ts` comments, `Question.ts:136,145,199,228,504-505`. **No other src caller** (`readGuarded`/`readRows` only: `DecisionHistory.ts:326` and the `actedLookup` keys, `SignatureHistory.ts:406`).

**Tests and bench that call them (reference definition kept):** `packages/core/test/PortKey.test.ts:17` (imports both; the whole file), `Question.test.ts:15` (`canonicalKey`, `walkKey`; calls at `:129,236,590,621,666,847,986,1005,1148,1167,1206`), `PortDescription.test.ts:32` (`:119,512-516,551`), `PortConformance.test.ts:508` (title only), `DecisionCache.test.ts:264,320` (comments), `packages/core/bench/DecisionCache.bench.ts:61,182`. None of these changes under D-01: `canonicalKey` keeps its signature and meaning.

**`KeyRefusal` consumers:** `describeKeyRefusal` is the only matcher (`PortDoubles.ts:22,125`, `DecisionHistory.ts:39,205,394,399`, `SignatureHistory.ts:44,242,489,493`, devtools `Capture.ts:27,241`). Tests that build or read it: `SignatureHistory.test.ts:245` (`KeyRefusal.Unkeyable`), `PortKey.test.ts` (constructors for `Circular`, `Unkeyable`, `Unreadable`), `surface.test.ts:68,186` (names only). **No `.tst.ts` file, feature step or script mentions `KeyRefusal`** (grep). `_tag === "Circular"` hits in `audit`/`http`/`DecisionSinkForwarding` tests are `EncodeRefusal`, a different union. Adding `TooLarge` therefore breaks no existing exhaustive match inside the repo. Public docs: `apps/website/src/content/docs/docs/reference/upgrading.md:365-389` (a `describeKeyRefusal` example, still valid).

**`QuestionKeyTooLarge` / `QuestionKeyRefusal`:** `Question.ts:216-230,242,244-245,249,255,264,454,490,510` only; **no test, bench, feature or doc-fence imports them** (grep over `packages/*/test`, `bench`, `features`, `scripts`, `apps/website`). Spec text names them at `spec/decisions/216-...md:59` and `spec/invariants.md:5360`.

**Assertions the design could move, each checked:**

| Assertion | Moves? | Inside an earlier RED regression? |
|-----------|--------|----------------------------------|
| `Question.test.ts:135-140` (`_tag === "TooLarge"`, `limit`), `:241`, `:364`, `:385-407`, `:422,436,455`, `:674`, `:763`, `:816-817`, `:1181`, `:1211-1212` (`path[0]`) | No: tag `"TooLarge"`, `limit` and `path` are unchanged by the fold (D-04), narrowing by `_tag` still works over `KeyRefusal` | No. Phase 102's `102-RED-EVIDENCE.md` covers only seven `DecisionCache.test.ts` rows |
| `PortKey.test.ts:478-483` (proxy 2^32-1, `over([])`) | No: pre-check refuses before any allocation | Added green by 102-04 (its "naive walker" scratch demonstration, `102-04-SUMMARY.md` table), not a base RED |
| `PortKey.test.ts:485-503` (million elements, index reads <= 1000; `over([76])` at 400 x 10) | No: re-run on the prototype, identical (`reads 0`, `reads 77`, path `[76]`) | same |
| `PortKey.test.ts:505-521` (`iterated === 0`, control `canonicalKey(walked)` succeeds, `iterated === 1`) | **No** (prototype: `iterated 0`, control `Success`, `iterated 1`) | same; **CONTEXT's "inside a Phase 102 RED regression" is imprecise but its conclusion (do not move) stands** |
| `PortKey.test.ts:523-534` (`Map`), `:536-542`, `:544-562` (JSON.stringify spies), `:564-582`, `:584-602`, `:604-624` | No: 14 fixed rows re-run on the prototype, 0 differences | same |
| `PortKey.test.ts:433-462` property (limits 0-120, 2000 runs) | No (tags only; the walk is byte-identical on 30,000 random values at `hold` slack 2x, 7 to 10 path-only differences per 30,000 at slack 1x for limits <= 29) | same |
| `PortConformance.test.ts:507-514` ("are canonicalKey over the question each port is asked", exact text) | No: `requestKey` equals `canonicalKey` within the bound. Keep the title only if it stays true: it says "canonicalKey"; amend the *title* (not an assertion) in the same change if the planner wants it to say `requestKey` | not a RED regression |
| `PortConformance.test.ts:624-715` (`LAWS` over `PortName`) | No; **add** the registry row beside it | no |
| `PortDescription.test.ts:512-551` (derived key is `canonicalKey` of the wire question) | No: equal text within the bound | no |

D-01's "none moves" is **CONFIRMED**.

## Spec and Release Touch Points

- Ids: `node scripts/next-id.mjs ADR|BEH|INV|CCR` at plan 01 (AX-02). New ADR "A port request key walks under a budget"; amend ADR-QD-216 (the refusal is public, the walk reads each size once and builds frames lazily), ADR-QD-094, ADR-QD-133. The probed costs the ADR must name: bigint (24 s at 2^28 bits, 114 s at 2^30, no abort), `ownKeys` claim (14 s at 10^7, unbounded above), `RegExp` host-string cost, own-key listing twice per proxy.
- Behaviours: BEH-QD-409 (`spec/behaviors/06-services.md:415`), BEH-QD-410 (`:455`), BEH-QD-440 (`:655`; lines `:670-672` say "MUST succeed with `canonicalKey`... MUST equal `canonicalKey` of the question": restate as `requestKey`, success within the bound), BEH-QD-844 (`spec/behaviors/21-decision-cache.md:443`; `:467-500` bound text). New BEH and INV (no host value aborts or hangs the walk; refusal reads at most O(bound)). INV-QD-280 (`spec/invariants.md:3882`), INV-QD-286 (`:3910-3912`), INV-QD-448 (`:5356-5360`, names `QuestionKeyRefusal` in its Source line: **it does** name the refusal type, so it must move).
- `spec/overview.md:288-289` rows for `KeyRefusal` and `describeKeyRefusal` name `TooLarge`; no export is added or removed, so gate 13 sees the same names. `KeyRefusal`'s doc fence in `spec/behaviors` that lists the union must add the member (a `typescript` fence is compiled by `spec:examples`).
- `packages/core/src/index.ts:389,391`: unchanged names.
- Changeset `@qadi/core` minor, Breaking; `@qadi/devtools` patch only if `Capture.ts`'s comments change (they do: `:51-53`, `:103`); upgrade-guide entry after the last 0.13 entry (`upgrading.md:1630`); gate 14 probes `KeyRefusal.TooLarge` and `describeKeyRefusal` on it in the packed consumer (AX-07).

## Don't-Hand-Roll Summary, Pitfall Checklist for the Verifier

- A hostile-value row exists for each of: length 2^32-1; length answers small then huge (`walkKey`); the "1, 1, huge" shape (`questionKey`); `valueOf` length; endless `Set`; endless `Map`; nested length-claim chain (arrays, lazy `Set`, `ownKeys` fabrication); each in a child process unless noted.
- No `Worker`. No wall clock. No `as` in new tests. No placeholder ids.
- The fixed rows of `PortKey.test.ts`/`Question.test.ts` are unedited.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | A key-slot tally at exactly `limit` (slack 1x) moves no assertion in `DecisionCache.test.ts`, `PortDescription.test.ts` or the other core test files I did not execute (I cannot run vitest). The 14 fixed rows and 30,000-value fuzz agree; only tiny-limit (<= 29) overflow *paths* differ, in 0.03% of random values | Verdicts, Inventory | A path assertion shifts; fallback is slack `2 * limit` (0 differences in 90,000 values), which doubles the hostile peak (about 100 MB -> about 200 MB) |
| A2 | `--experimental-strip-types` plus `--max-old-space-size=64` behaves the same on every CI image (Linux) as on this macOS host: `SIGABRT` -> `signal === "SIGABRT"`, `status === null`. Linux with `ulimit -c` or a container OOM-killer may report `SIGKILL` for a memory-cgroup kill instead | Probe Record, Pitfall 5 | The base RED text differs on CI; assert `status !== 0 || signal !== null` on the base side only in the RED record, and `status === 0` plus parsed JSON on the green side |
| A3 | Lazy-from-list children for objects/`Set`/`Map` (the optional memory trim) preserves read timing | Pattern 1 notes | Only matters if adopted; unprototyped |
| A4 | A refusal sentence carrying a path of up to about 131,000 segments (a few hundred KB, derived not measured) is acceptable to consumers (logs, `cause` strings) | Pattern 2 | A consumer truncates or rejects a long cause; fix is to cap the path in the sentence, which changes `Circular`/`Unreadable` sentences too and is out of this phase |
| A5 | Type stripping on Node 22.12.0 loads the full `Question.ts` import graph of the **repo** source, not only the scratch copy of `src/` (the copy loaded; the repo graph loaded on 26, the copy on 22.12) | Probe Record | The child harness fails to import on the 22.12 leg; fallback is to import a built output or run the child leg only on Node >= 22.18 with a documented skip |

## Open Questions

1. **A fixture's row list aborts the same way (P9).** `readRows(path, rows)` is `[...rows]` over a host-supplied array (`DecisionHistory.ts:326`, `SignatureHistory.ts:406`). A length-trap proxy given to `decisionHistoryFromRecord`/`signatureHistoryFromRecord`'s events aborts the process (`SIGABRT`). It is a fixture constructor input, not a port request, so the phase's wording does not cover it. **Recommendation:** do not fix here; record it in the ADR as out of scope and add it to the deferred list for the owner. A fix would need a budget on the row count, which is a new decision.
2. **A bigint stalls the thread (P7).** 24 s at 2^28 bits, 114 s at V8's maximum, then a typed `over`; both keys (`PortKey.ts:209`, `Question.ts` `leafToken`) convert before they check. CONTEXT keeps this accepted unless it can abort, and it cannot at the default heap. A one-line O(1) refusal exists: compare `big >= 10n ** BigInt(limit)` or `big <= -(10n ** BigInt(limit))` (0.4 ms; the constant costs 0.4 ms at 65,536 digits and 2.2 ms at 262,144, once per walk, lazily). **Recommendation:** keep it out of scope (locked), name the measured figures in the ADR, and offer it to the owner as a follow-up; it would need the same check in `Question.ts`'s encoder.
3. **An `ownKeys` trap that fabricates millions of keys lazily cannot be bounded by any JS code (P4b).** A claim of about 10^7 costs 14 s; 2^27 and up aborts. It is O(the claim), not O(the proxy). **Recommendation:** no RED row (it cannot go GREEN); the ADR names it with the figures and says no `Object.keys`-style API takes a bound. This is an owner-visible residual risk of the phase goal's "no host value can abort".
4. **`customPredicatePort.key` throws (P13).** **Recommendation:** include the `readGuarded` wrap in this phase (same function, one edit, PKEY-02's "never a thrown error"), with an in-process RED row (throws on the base, `Unreadable` after) in `PortConformance.test.ts` or `PortDescription.test.ts`.
5. **The tally threshold: `limit` or `2 * limit`.** Recommendation: `limit` (the provable tight rule). If any pre-existing path assertion shifts when the suite runs, switch to `2 * limit` and say so in the ADR.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | child-process harness, probes | yes | v26.13.0 (default type stripping); nvm also has v22.12.0, v22.14.0, v22.22.0 | none needed |
| `--experimental-strip-types` | child harness on CI's 22.12.0 leg | yes | accepted on 22.12.0 and 26.13.0 | none |
| pnpm, vitest, Stryker | validation | yes (repo scripts) | not run here (hard constraint) | |
| `tsc` | type-check of the prototype | yes (`node_modules/.bin/tsc`) | repo version | |

**Missing dependencies:** none.

## Validation Architecture

> `workflow.nyquist_validation` is not set to false in `.planning/config.json`; section kept.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | vitest (`pnpm vitest run`, `catalog:`), `@effect/vitest`, `fast-check`; tstyche for `.tst.ts` |
| Config file | `/Users/mohammadalmechkor/Projects/Perso/qadi-audit-fixes/vitest.config.ts` (root), `packages/core/vitest.config.ts` (used by Stryker) |
| Quick run command | `pnpm vitest run packages/core/test/PortKey.test.ts < /dev/null` |
| Full suite command | `pnpm vitest run packages/core packages/devtools < /dev/null`, then `pnpm check:pr < /dev/null` for the gate (AX-01) |

### Phase Requirements -> Test Map

| Req / criterion | Behavior | Test type | Automated command | File exists? |
|-----------------|----------|-----------|-------------------|--------------|
| PKEY-01 / SC1 | five real port keys refuse a 2^32-1 proxy instead of aborting (custom: subject attribute, resource attribute, params; derived: `attributeResolverPort`, `decisionHistoryPort`) | child-process | `pnpm vitest run packages/core/test/PortKeyAbort.test.ts < /dev/null` (new file; RED text on the base: `SIGABRT`) | Wave 0 (new) |
| PKEY-01 | length trap "0 then huge" via `walkKey`, "1, 1, huge" via `questionKey`, `valueOf` length, endless `Set`, endless `Map`, lazy-array chain `D=1000, L=30000` | child-process | same file | Wave 0 (new) |
| PKEY-01 / SC2 | 1,000,000-element array, 100,000-member `Set`, 100,000-member `Map`: `TooLarge`, reads <= bound, iterator calls 0 | unit, counted | `pnpm vitest run packages/core/test/PortKey.test.ts < /dev/null` | extend |
| PKEY-01 / SC2 | deep nesting: 100,000-deep **objects** and 300,000-deep **arrays** refuse `TooLarge` (Pitfall 6) | unit | same | extend |
| PKEY-01 | `length` read once (counted), endless-`Set` `next()` count `limit - 1`, `Map` `floor((limit - 2) / 2) + 1`, `return()` 0, ownKeys/lying-`Set` chain levels entered | unit, counted | same | extend |
| PKEY-02 / SC3 | `requestKey(v) === canonicalKey(v)` whenever the latter is within the bound (property), `canonicalKey` unchanged | property | same | extend |
| PKEY-02 | every registered port refuses an over-budget value in each argument position with `TooLarge` (`forEveryPort`/`PORTS`); `PORT_KEY_BOUND >= 2 * QUESTION_KEY_BOUND` | unit | `pnpm vitest run packages/core/test/PortConformance.test.ts < /dev/null` | extend |
| PKEY-02 | derived key = `requestKey` of its question (`PortDescription.test.ts:512-551` stays); a throwing getter on the custom subject is `Unreadable` (RED: throws) | unit | `pnpm vitest run packages/core/test/PortDescription.test.ts < /dev/null` | extend |
| PKEY-02 / D-04 | `questionKey`/`questionKeyParts` return `KeyRefusal.TooLarge` with the same tag, `limit`, path (existing rows unchanged) | unit | `pnpm vitest run packages/core/test/Question.test.ts < /dev/null` | exists |
| PKEY-02 / D-05 | history fixtures fail with the port's typed error and the refusal's sentence | unit | `pnpm vitest run packages/core/test/DecisionHistory.test.ts packages/core/test/SignatureHistory.test.ts < /dev/null` | extend |
| PKEY-02 / D-05 | `replyTable`/`scriptedPort` fail typed, never `none` | unit | `pnpm vitest run packages/core/test/PortDescription.test.ts < /dev/null` | extend |
| PKEY-02 / D-05 | devtools capture serves the live answer and records nothing; replay fails naming the refusal | unit | `pnpm vitest run packages/devtools/test/model/Capture.test.ts < /dev/null` | extend |
| PKEY-03 | surface: `KeyRefusal`, `describeKeyRefusal` still exported; `TooLarge` sentence | unit + gates | `pnpm vitest run packages/core/test/surface.test.ts < /dev/null`; `node scripts/check-api-surface.mjs`; `node scripts/check-package-install.mjs` (gate 14 probe) | exists |
| PKEY-03 | spec: ids, traceability, fences | gates | `pnpm spec:verify:strict`, `pnpm spec:examples`, `pnpm spec:gates`, `pnpm lint` (house style), `pnpm circular` | exists |
| AX-05 | Stryker score of touched files does not fall | mutation | see below | |

### Stryker (each run alone, nothing else running, stdin closed)

```
pnpm exec stryker run stryker.config.mjs --ignorePatterns .claude --mutate packages/core/src/PortKey.ts,packages/core/src/PortDerivation.ts,packages/core/src/CustomPredicate.ts,packages/core/src/PortDescription.ts,packages/core/src/Question.ts < /dev/null
pnpm exec stryker run stryker.devtools.mjs --ignorePatterns .claude --mutate packages/devtools/src/model/Capture.ts < /dev/null   # only if Capture.ts changes
```
Report paths follow `107-mutation.mjs` (`reports/mutation/mutation.json`, `reports/mutation-devtools/mutation.json`). A run may exit 1 on `thresholds.break: 80` with its report written (a measurement). Take the **base before any source change**; `--ignorePatterns .claude` is required in this linked worktree (symlinked `.claude/*`).

### Sampling Rate

- **Per task commit:** the single test file the task touched, `pnpm vitest run <path> < /dev/null`.
- **Per wave merge:** `pnpm vitest run packages/core packages/devtools < /dev/null` plus `pnpm typecheck`.
- **Phase gate:** `pnpm check:pr < /dev/null` green (AX-01), then the two Stryker runs, `compare` and `fresh` (107's `mutation.mjs` form).

### Wave 0 Gaps

- [ ] `packages/core/test/PortKeyAbort.test.ts` (new): the child-process rows, one `spawnSync(process.execPath, ["--experimental-strip-types", "--max-old-space-size=64", ...])` per case, 20 s timeout each; green side asserts `status === 0` and the parsed `Failure` with `TooLarge`; RED text recorded in `108-RED-EVIDENCE.md` is the base's `signal === "SIGABRT"`.
- [ ] `108-mutation.mjs` (copy of 107's), base taken before any source change.
- [ ] `108-RED-EVIDENCE.md`: phase base, command, failing text per row (AX-06); in-process rows record the counts (`length reads: 2`, `iterated`, `levels entered: 50`), abort rows record `SIGABRT`.

No framework install needed.

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | n/a |
| V3 Session Management | no | n/a |
| V4 Access Control | indirect | the refused key fails closed (`PortReply.fail`, never `none`/`NotActed`, `PortDoubles.ts:100-103`) |
| V5 Input Validation | **yes** | host values are untrusted at this boundary: size read once and coerced, bounded copy, walk-wide slot tally, typed refusal |
| V6 Cryptography | no | n/a (the key is not a hash or secret) |
| V12 Resources / DoS (availability) | **yes** | refusal in O(budget); the residual O(own size) items are named and accepted (bigint, own-key listing, `ownKeys` claim) |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| proxy claiming an array length of 2^32-1 / lying size | Denial of service | read once, `Number()`, pre-check, lazy children |
| size that changes between reads / coercions | Tampering, DoS | single read and coercion |
| lying `Set`/`Map` iterator | DoS | `Iterable.take(container, remaining + 1)` |
| nested claim chain (`depth x length` allocation) | DoS | lazy array children + walk-wide tally |
| refusal sentence leaking the value | Information disclosure | sentence names path and limit only (INV-QD-044: never a span annotation) |
| a refused request answered `none` under `not(...)` | Elevation of privilege | typed failure, never `none` (D-05) |
| `ownKeys`-fabricating proxy; maximal bigint | DoS | **residual**, named in the ADR (Open Questions 2 and 3) |

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `canonicalKey` (unbudgeted) for every port request | `requestKey` (budgeted, `PORT_KEY_BOUND`) | this phase | a hostile value is refused, typed |
| eager child tuples at classify | lazy array children, bounded Set/Map copies, slot tally | this phase | refusal allocation O(limit), was O(depth x claim) |
| private `QuestionKeyTooLarge` | public `KeyRefusal.TooLarge` | this phase | one "too large" refusal for both keys |

## Sources

### Primary (HIGH confidence)
- Real source, read and executed this session: `packages/core/src/PortKey.ts`, `Question.ts` (`:195-443`), `PortDescription.ts` (`:55-134`, `:296-326`), `PortDerivation.ts`, `CustomPredicate.ts`, `PortDoubles.ts`, `DecisionHistory.ts`, `SignatureHistory.ts` (via grep), devtools `Capture.ts`; tests `PortKey.test.ts:400-626`, `PortConformance.test.ts:480-715`, `Question.test.ts` rows quoted above.
- Installed `effect@4.1.2` source: `Iterable.ts:947`, `Equal.ts:248-367`, `Hash.ts:530`, `Result.ts`, `Match.ts:1406`, `Data.ts:146,641`.
- Scratch probes and prototype: `/private/tmp/claude-502/-Users-mohammadalmechkor-Projects-Perso-qadi-audit-fixes/9023bd0f-ced0-4726-92f3-3111fb1e2820/scratchpad/probes/` (`p1a.mjs`, `p1b.mjs`, `p2a.mjs`, `p2b.mjs`, `p3a.mjs`, `p4.mjs`, `p4b.mjs`, `p5.mjs`, `p6b.mjs`, `p7.mjs`, `p8.mjs`, `p9.mjs`, `p10.mjs`, `p11.mjs`, `p12.mjs`, `p13.mjs`, `w1.mjs`, `q1.mjs`-`q5.mjs`, `fuzz.mjs`, `rows.mjs`) and `.../scratchpad/proto/src/PortKey.ts`.
- Planning: `108-CONTEXT.md`, `REQUIREMENTS.md` (PKEY-01..03, AX-01..08), `ROADMAP.md` Phase 108, `102-RED-EVIDENCE.md`, `102-04-SUMMARY.md`, `102-SECURITY.md:67`, `107-RESEARCH.md` (format), `107-mutation.mjs` (Stryker record form).

### Secondary / Tertiary
None used. No web source was consulted; V8 behaviour is as measured on Node 26.13.0 (V8 as bundled) and Node 22.12.0.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH, no new package; `Iterable.take` read and run.
- Architecture: HIGH for the abort-class findings (each reproduced on the base) and the prototype (type-checked, executed on two Node versions, fuzzed). MEDIUM for A1 (full-suite effect of the tally at slack 1x, not run).
- Pitfalls: HIGH.

**Research date:** 2026-11-29
**Valid until:** 2026-12-29 (V8 and `effect@4.1.2` pinned by `pnpm-lock.yaml`; re-run P2/P3/P10/P11 if either moves)
