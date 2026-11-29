# Phase 108: A port request key refuses a host value it cannot walk within a budget - Context

**Gathered:** 2026-11-29
**Status:** Ready for planning
**Mode:** `--auto`. Every grey area was decided autonomously, taking the most complete option (see
`108-DISCUSSION-LOG.md`). No question went to the owner.

<domain>
## Phase Boundary

Every port request key is computed by `canonicalKey` (`packages/core/src/PortKey.ts:294`), which is `walkKey` with no
budget:
- the four derived ports' `key` (`PortDerivation.ts:115-118`, `makePortDescription`);
- `customPredicatePort.key` (`CustomPredicate.ts:268-277`), which covers the whole subject, the params and the
  resource.

Without a budget, `classify` (`PortKey.ts:204`) hands any array to `arrayFrame` (`:120`). `arrayFrame` calls
`Array.from({ length: container.length })`. A proxied array that claims length 2^32−1 therefore makes V8 abort the
process with `SIGABRT`, out of memory (Phase 102, `102-04-SUMMARY.md` observation 2, `102-SECURITY.md` note). JSON
cannot express such a value, but host code can, for example in a subject attribute, a resource attribute or a
`hasCustom` param.

The question key already walks under a budget (`QUESTION_KEY_BOUND`, `Question.ts:213`, ADR-QD-216). Re-read at the
phase base, the budgeted walk still has three holes of the same kind:
- **A size read twice.** `classify` reads `child.length` for the budget check (`:228`), and `arrayFrame` reads
  `container.length` again for the allocation. A proxy whose `length` trap answers 0 and then 2^32−1 passes the check
  and aborts.
- **A `Set` or `Map` subclass that lies.** One whose `size` understates its members, or whose iterator never ends,
  passes the `size` check (`:229-230`). `Array.from(container)` then iterates it without bound.
- **A proxy's `ownKeys` trap.** Its result is copied by `Object.getOwnPropertyNames` (`:234`) before any check.
  Research probes whether this can abort.

The goal covers all three: no host value can abort the process while a port request key is computed, and a refusal
takes time proportional to the budget, never to the value.

Where the port key is computed today (grep at the base): the history fixtures' lookups (`DecisionHistory.ts:324-356`,
`SignatureHistory.ts:401-`), `replyTable` (`PortDoubles.ts:111-127`), and devtools' capture and replay
(`packages/devtools/src/model/Capture.ts:99-110`, `:233-243`). Capture wraps a running app's live ports, so this is a
live availability defect wherever devtools capture runs. No production evaluation path keys a port request.

Not in scope:
- the question key's text and its bound (`QUESTION_KEY_BOUND` stays 65,536, and its tests stay as they are);
- the key's domain and format (`canonicalKey`'s text is unchanged for every value it keys within the bound);
- making the fixtures look requests up by `Equal` instead of by key;
- a bigint's decimal conversion and one own-key listing per visited object. Both stay O(the value's own size), as
  ADR-QD-216 accepts, unless research shows that one can abort (D-05).
</domain>

<decisions>
## Implementation Decisions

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
</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Code
- `packages/core/src/PortKey.ts`: the module comment (the domain, the format, the budget), `arrayFrame` (:120),
  `setFrame` (:127), `mapFrame` (:135), `KeyBudget` (:159), `walkKey` (:175), `classify` (:204, the size checks
  :228-234), `canonicalKey` (:294), `readGuarded`, `readRows`
- `packages/core/src/PortDerivation.ts`: `makePortDescription`'s derived `key` (:113-118)
- `packages/core/src/CustomPredicate.ts`: `customPredicatePort` and its `key` (:224-277)
- `packages/core/src/PortDescription.ts`: `UnkeyableKind` (:69), `KeyRefusal` (:85-92), `describeKeyRefusal` (:104),
  the `key` contract (:300-325)
- `packages/core/src/Question.ts`: `QUESTION_KEY_BOUND` (:213), `QuestionKeyTooLarge` and `QuestionKeyRefusal`
  (:215-230), `tooLarge` and `keyPart` (:244-249), `questionKeyParts`, `questionKey` (:510)
- The consumers of a refusal: `packages/core/src/PortDoubles.ts` (`replyTable`, :95-127),
  `packages/core/src/DecisionHistory.ts` (:324-356, :365-400), `packages/core/src/SignatureHistory.ts` (:401-), and
  `packages/devtools/src/model/Capture.ts` (:48-60, :99-110, :233-243)
- `packages/core/src/index.ts` (:389-391): `KeyRefusal` and `describeKeyRefusal` in the named barrel

### Installed effect 4.1.2 (AX-03)
- `node_modules/effect/src/Iterable.ts:947`: `take`, the bounded, lazy copy of a `Set`'s or `Map`'s members (D-07)
- `node_modules/effect/src/Equal.ts:255-290`: `Equal` reads an array's `length`, and a `Map`'s or `Set`'s `size` and
  iterator, on the instance. The key reads the same way.
- The closest structural walk, `node_modules/effect/src/Hash.ts:530` (`structure`), does not fit. It produces a
  number, not an injective text. It is unbounded. And it is cached by identity, which the milestone rules out (see
  REQUIREMENTS "Out of Scope").

### Spec
- `spec/decisions/216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md` (the budget, the refusal's
  privacy)
- `spec/decisions/094-a-port-is-described-once.md`, `spec/decisions/133-a-port-request-is-derived-from-its-wire-question.md`
- `spec/behaviors/06-services.md`: BEH-QD-409 (:415), BEH-QD-410 (:455), BEH-QD-440 (:655)
- `spec/behaviors/21-decision-cache.md`: BEH-QD-844 (:443) and the bound's text (:467-500)
- `spec/invariants.md`: INV-QD-280 (:3882), INV-QD-286 (:3910), INV-QD-448 (:5356)
- `spec/overview.md` (:288-289), `spec/traceability.md`, `spec/README.md`, `spec/decisions/index.yaml`

### Tests that pin today's shape
- `packages/core/test/PortKey.test.ts`: the key law and format (:87-430), and the budget rows (:433-), including the
  proxy row (:478), the million-element row (:485), the `Set` row and its unbudgeted control (:504-520) and the `Map`
  row
- `packages/core/test/Question.test.ts`: the bound and `TooLarge` rows (:135-140, :162, :241-250, :364, :385-407)
- `packages/core/test/PortConformance.test.ts`: "request keys" (:507), "every argument reaches the key" (:624)
- `packages/core/test/PortDescription.test.ts` (the ARCH-69 describe), `packages/core/test/DecisionCache.test.ts`,
  `packages/core/bench/DecisionCache.bench.ts`

### Evidence of the defect
- `.planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-04-SUMMARY.md` (observation 2, the RED table
  at :87-93)
- `.planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-SECURITY.md` (the note at :67, T-102-08)

### Docs
- `apps/website/src/content/docs/docs/reference/upgrading.md` (the 0.13 entries, the last at :1630)

### Planning
- `.planning/ROADMAP.md` Phase 108 (goal, success criteria, planning notes); `.planning/REQUIREMENTS.md` PKEY-01 to
  PKEY-03 and AX-01 to AX-08
- `.planning/phases/QD-106-audit-staging-has-its-own-breaker/` and `.planning/phases/QD-107-decodedecisionstream-buffers-with-a-bound/`
  (the formats of RED evidence, the mutation script and CLOSE.md)
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `walkKey` with a `KeyBudget`: the budget, its pre-checks on a size already held, and the counted spend. It is the
  only walker, and the port key reuses it.
- `readGuarded` / `readRows`: a throw while reading becomes `KeyRefusal.Unreadable`. The derived key already wraps
  its question read in `readGuarded`.
- `describeKeyRefusal`: the one sentence per refusal that every consumer already prints. A new member reaches all of
  them through `Match.tagsExhaustive`.
- Phase 102's counting proxy and `CountingSet`/`CountingMap` (`PortKey.test.ts:485-540`): read-count assertions with
  no wall clock.
- `forEveryPort` / the port registry (`Ports.ts`): a row stated once over all five ports.

### Established Patterns
- A bound is a named, package-private constant with its rule in its doc comment, not a setting (`QUESTION_KEY_BOUND`).
- A refusal is a closed tagged union, matched with `Match.tagsExhaustive`, and is never a throw. A consumer that must
  answer from a key fails typed and closed. Capture passes through.
- RED evidence, mutation base and close records follow `106-RED-EVIDENCE.md`, `106-mutation.mjs` and `106-CLOSE.md`.

### Integration Points
- `PortDerivation.ts:117` and `CustomPredicate.ts:269` switch from `canonicalKey` to `requestKey`.
- `Question.ts`'s `tooLarge` switches to `KeyRefusal.TooLarge`. Its two private types go.
- `describeKeyRefusal` gains one arm. `Capture.ts`, `PortDoubles.ts` and the history fixtures need no code change,
  only comments that list the refusal kinds.
</code_context>

<specifics>
## Specific Ideas

- **The size-read hazard, concretely:**
  `new Proxy([], { get: (t, k, r) => k === "length" ? (reads++ === 0 ? 0 : 2 ** 32 - 1) : Reflect.get(t, k, r) })`.
  On the base, `classify`'s check passes at 0, and `arrayFrame`'s `Array.from` aborts. This holds for the question
  key as well.
- **The lying-`Set` hazard, concretely:**
  `class Endless extends Set { get size() { return 0 } *[Symbol.iterator]() { for (;;) yield 1 } }`. The `size`
  check passes, and `Array.from(container)` never ends.
- **Read counts:** "in time proportional to the budget" is observed as a read count that stays under a constant times
  the bound while the value grows, never as elapsed time.
</specifics>

<deferred>
## Deferred Ideas

- Fixtures that look a request up by `Equal` rather than by its key, so that an over-bound request could still be
  answered by a fixture.
- A counted or logged port-key refusal (a metric), if a host ever needs to see how often capture passes a request
  through unrecorded.
- A house-style rule that refuses a src caller of `canonicalKey` outside `PortKey.ts`. The registry row (D-02) covers
  every port today.
</deferred>

---

*Phase: 108-a-port-request-key-refuses-a-host-value-it-cannot-walk-within-a-budget*
*Context gathered: 2026-11-29*
