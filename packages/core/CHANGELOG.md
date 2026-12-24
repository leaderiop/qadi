# @qadi/core

## 0.13.0

### Minor Changes

- 81cb9cc: `AlignedNode` gains `precedence`: where a rule table's row stands in the order its rows win, the lower of two applying rows deciding, and `undefined` for a position that is no row. A reader of a trace gets the table's combining rule from `foldAligned` and needs no copy of it.

  Upgrade: a hand-built `AlignedNode` adds `precedence` (`undefined` for a position that is no rule row). Nothing else needs a change.

- 4451011: `compilePredicate`, `CompilePredicateOptions` and `CompileOutcomes` are new exports: the compile shell a dialect package runs its rules and renderer in. It applies the `identifiers` and `maxInValues` defaults, classifies with `toRenderable`, counts a refusal on the `refused` series it is handed, renders, and only then counts `compiled`, so a defect in classification or in the renderer counts neither. Its `rules` is a dialect's `RenderRules` without `identifiers` and `maxInValues`, and a value carrying either does not type-check, so a dialect's own bound is never silently replaced by the default. It is a plain function with no span of its own, and core declares no compile counter: each dialect passes its own.
- 631a15e: `@qadi/core` now exports `decideEach(policy, resources, options?)` and its options type `DecideEachOptions`. It evaluates one policy against many resources and returns one `Result<Decision, EvaluationError>` per resource, in input order and of the same length: a denial is a `Decision` in its row, and a failure, such as a resolver outage or a missing resource, is that row's `Result.fail` and changes no other row. The call itself never fails, which is what separates it from `filter`: `filter` drops denied rows and fails on the first error, and `decideEach` reports every row and enforces nothing. Rows run one at a time unless `resourceConcurrency` is a positive integer, which bounds how many run at once; any other value reads as 1, and `concurrency` still governs each row's own children. `resource` and `evaluationId` are refused in its options, so every row mints its own evaluation id, and an `undefined` element is a row asked with no resource. The call runs under a `qadi.decideEach` span that carries `qadi.resource_count`, `qadi.policy_tag` and, when supplied, `qadi.action`.
- 2716def: **Breaking.** `DecisionCacheShape.getOrCompute` takes the question and, optionally, `{ concurrency }`, the `concurrency` option of `evaluate`. It no longer takes a `compute`, and passing one is a compile error. `decisionCacheLayer()` walks the question it is given, so no caller can store a trace under a question that trace does not answer.

  A hand-written `DecisionCacheShape` must produce its own trace for the question it is handed, and core does not export the walk: wrap `decisionCacheLayer()` and delegate to it. Callers of `evaluate` and of the enforcing entry points see no change.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 7260366: 0.13: `DecisionLog.epoch`. A decision log states its own epoch, the one every cursor it hands out carries, so a diagnostics reading can name the log it describes and a dock can tell another process's log from this one. A host that implements `DecisionLog` itself (a test double) adds the field; a host that only reads a log made by `makeDecisionLog` has nothing to change.

  Upgrade: a hand-written `DecisionLog` gains `readonly epoch: number`. See "0.13: devtools in two calls, and the dock loads on demand in production" in the upgrade guide, `/docs/reference/upgrading/`.

- 631a15e: `@qadi/core` now exports the decision readers: `outcomeOf`, `currentDecision`, `DecisionOutcome` (the type and its `Data.taggedEnum` constructors, guards and `$match`) and `DecisionResult`. A decision result, an `AsyncResult` of a `ClientDecision`, reads into one of five outcomes (`Pending`, `Rechecking`, `Allowed`, `Denied`, `Failed`), and only `Allowed` carries an allow. The outcome and the result are generic in the error, defaulting to `EvaluationError`, so a binding that carries its own error reads through the same function. A UI binding reads decisions from here without depending on `@qadi/react`.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 631a15e: `@qadi/core` now exports the decisions envelope: `answerDecisions(catalog, options?)(body)` answers a client's request for decisions for the session's own subject, and `decodeDecisionsAnswer` reads the reply back. A request carries the subject key the client believes it is and rows of a client-chosen unique `id`, a policy reference from a `definePolicies` catalog and an optional resource, at most `DECISIONS_MAX_ROWS` (100); `DecisionsRequest`, `DecisionsRefusal` and `DecisionsAnswer` are the schemas and `DECISIONS_ROUTE_PATH` (`"/__decide"`) is the path a route is served at. The call never fails and decodes the body only through the untrusted decoder. Before anything is evaluated or any port is asked it refuses a body that does not decode (`Malformed`, or `TooDeep` past the decode bound), more than 100 rows (`TooManyRows`), a repeated id (`DuplicateId`) and a subject key that is not the session's own (`SubjectMismatch`); the evaluated subject is always `CurrentSubject`, never one read from the body, and a session subject that cannot be keyed reads as `SubjectMismatch`. An answer carries the session key once and one row per request row in request order: a keyless decision with its trace withheld, or a `DecisionUnavailable` that carries only a `reason` (`UnknownPolicy` for a reference the catalog refuses, `Evaluation` for a row whose evaluation failed), so no port error detail reaches a browser. Rows that share a policy are decided through one `decideEach`, bounded by `options.resourceConcurrency`; `options.key` makes the session key the HMAC one. An allow in an answer is presentation, never enforcement. `DecisionUnavailable` is a new `Schema.TaggedError`, and no member of `EvaluationError` or `QadiError`. A request's byte cap is the transport's, and `DecisionsRefusal` gains `TooLarge`, which a route answers for an oversize body and `answerDecisions` never produces. The warning for a session subject that cannot be keyed carries the refusal's tag as its `qadi.key_refusal` log annotation (for example `Unkeyable`, or `InvalidKey` when a keyed deployment's key is not HMAC-SHA-256) and still no subject, key or cause.

  `encodeResourceWire` refuses a resource deeper than its room inside a decisions request (`MAX_DECODE_DEPTH` minus 3), so one deep row no longer fails a whole batch as `TooDeep`; and a decisions reply row whose decision carries a subject key is now `Malformed`, so a fetched answer is never read as a covering seed. A reply row's static type now carries no `subjectKey` either (the keyless arms are their own arms, not the keyed ones with a refused key), so a row built with one does not compile, and an internal `encodeKeylessDecision` encodes a seed as a reply row and refuses a keyed one.

- 7260366: A reader's lost records are counted once, in core, from cursor `seq` gaps. `DecisionLogRead`, `DecisionLogEntries` and `decodeDecisionStream`'s read gain `dropped`, an `Effect` of `DroppedRecords`: `serverQueue` counts the entries a live subscription dropped because it pulled too slowly, and `disconnectGap` is a `GapCount`, `Exact{ count }` for what a resume missed between the reader's cursor and the first entry it was handed, or `Unknown` after an epoch change or an unrecoverable resume, never an exact zero. A retention eviction is not a drop. `NO_DROPS` is a reader that lost nothing and `addDropped` adds two counts, an unknown gap absorbing whatever it is added to, so a merged source folds its parts in any order. `@qadi/http` and `@qadi/devtools` carry the count and never compute one.

  Additive: a reader that never reads `dropped` is unchanged.

- 5784bbd: **Breaking.** The outcome of the `qadi.evaluate` span is now the key `qadi.outcome`, with the values `Allow`, `Deny` and `Failed` on every path that ends in a decision or a typed failure; `qadi.decision` is removed. An interrupted or defected evaluation carries its question and no outcome, and the span's status says why. Nothing is written under both keys, so a tracer query on `qadi.decision` moves to `qadi.outcome`.

  A failed `qadi.evaluate` span now carries its question, `qadi.subject_id`, `qadi.evaluation_id`, `qadi.policy_tag` and `qadi.action` when supplied, beside `qadi.outcome` and `qadi.error_tag`, where it used to carry only those two, so a query by subject or by evaluation id sees failed evaluations too. The other spans of the family carry their questions as well: `qadi.toPredicate` the subject, the policy tag and the action when supplied, and `qadi.error_tag` when the translation fails; `qadi.guardHealthCheck` the subject, the policy tag and the action when supplied; `qadi.decideSubjects` and `qadi.decideSubjectsStream` the policy tag and `qadi.action` when supplied.

  Each evaluation annotates its span twice, the question and then the answer, and ADR-QD-188 records the measured cost (about 0.3–0.9 µs per call).

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 631a15e: **Breaking.** The sink's outcome type `DecisionOutcome` (`Decided | Failed`) is now `EvaluationOutcome`. Nothing else about the sink changes: its records, its wire and its tags are as they were. The name `DecisionOutcome` is being given to the decision reader that moves into `@qadi/core` from `@qadi/react`, so code that names the sink type must import `EvaluationOutcome` instead.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 184fcf2: **Breaking.** No export changes. The `HasActed` and `HasNotActed` asks and the `leafName` of `decisionHistoryPort`, and the `HasSignature` ask and the `leafName` of `signatureHistoryPort`, take a value holding only the leaf members the asks read: `event` and `scope` for `decisionHistoryPort`, and `meaning`, `signerRole` and `scope` for `signatureHistoryPort`. A caller that has those members no longer builds a whole leaf to ask. A whole leaf held as a value, in a variable for instance, is still such a value and compiles as it did. An object literal that names a member outside those, `_tag` or `fields` included, is refused as an excess property (TS2353): a call that wrote the whole leaf inline passes the leaf as a value, or drops the members the ask does not read.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 7260366: **Breaking.** `GateInstance` gains `decisionId: string | undefined`, the evaluation id of the decision a gate renders, so the dock joins a gate to its log row. It is read from the one `outcomeOf` read by the new `decisionIdOf`: the decision's `evaluationId` for an `Allowed` or `Denied` outcome (a client's own decision or a settled seed), and `undefined` while `Pending`, `Rechecking` or `Failed`. It is an identity, never a verdict: nothing reads it to decide, reuse or cache a decision.

  Upgrade: a writer that builds a `GateInstance` itself (a binding of your own, a test double) sets `decisionId`, to `decisionIdOf(outcome)` or to `undefined`. A reader changes nothing. ADR-QD-243.

- 7260366: `@qadi/core` now holds the gate registry contract that `@qadi/react`, `@qadi/effect-ui` and `@qadi/devtools` share. It exports `makeGateRegistry(options?)`, the types `GateRegistry` (`instances()` and `subscribe()`), `GateRegistryOptions` (`onIdCollision`, `onListenerThrew`), `GateInstance`, `GateKind`, `GateHandle`, `GateWriter`, `GateBinding` (`"react"` or `"effect-ui"`) and `GatePolicy` (`Body` holding a policy, or `Ref` holding the reference an Effect UI gate names), and two functions: `gateWriterFor(registry)`, the only way to a registry's writer, which answers `undefined` for anything `makeGateRegistry` did not build, and `gateKeyOf(policy, resource)`, which gives a guard and an asked question one key, the policy's reference identity joined with the resource's canonical key (`None` when either cannot be keyed). A body and a reference to the same policy on the same resource are one key, so a guard that holds a policy and a gate that holds only its reference are one question.

  Core reports nothing by default: a registry built here calls `onIdCollision` and `onListenerThrew` only when supplied, and contains a reporter that throws. The writer is no longer package-private to one binding; a consumer that holds a registry can register into it, which is accepted because the registry feeds only a development panel and never decides anything.

- 4451011: **Breaking.** `LoadedEnforceOptions` is renamed `HandoverOptions`, with no alias. It is the options type of every entry point that hands over a value.

  **Breaking.** `guard`, `filter`, `filterStream`, `filterProjected` and `filterStreamProjected` take `HandoverOptions` and refuse `options.resource`, which they silently dropped. An untyped caller's resource is ignored at runtime, and `enforceProjected` now decides with no resource even when one is passed at runtime.

  `enforce` and `assert` keep `options.resource`: they hand over no value, so there is no second resource to disagree with.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 184fcf2: **Breaking.** `MissingResourceId.relation` is optional. It is absent exactly when the leaf's name (an acted leaf's event, a relationship leaf's relation, a signature leaf's meaning) is not a string, so a reader that takes `relation` unconditionally finds it absent there. A scoped read and its fixture judgement fail with that typed error where they threw or died before. A string name, the empty string included, is carried as the leaf holds it. The three resource-scoped port descriptions, `decisionHistoryPort`, `relationshipResolverPort` and `signatureHistoryPort`, each carry a `leafName` member: the name their leaves ask about, read from a leaf.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- e95a349: **Breaking.** `not(...)` over a condition that cannot be established, and a `Deny` row over a composite matcher whose inner answer is open, now refuse. Both used to turn a question nobody could answer into an answer: `not` read a refusal as "the condition is false" and allowed, and a composite read an absent reference as "does not hold", so the `Deny` row did not apply and a later `Permit` row won.

  `not(...)` is three-valued. A child that is a marked denial (its condition could not be established) makes `not` deny, marked, with the reason `negated policy could not be established`; an established denial still allows; an allow still denies.

  ```ts
  not(
    rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))], {
      combining: "DenyOverrides",
    }),
  );
  // Before: with no relationship resolver wired, the table refused and `not` allowed.
  // Now: a Deny whose reason is "negated policy could not be established", marked.
  ```

  ```ts
  not(hasActed(e));
  // Before: with no decision history wired, allowed.
  // Now: refuses, as `hasActed(e)` and `hasNotActed(e)` do while the history cannot answer.
  ```

  A `Deny` row over `fieldMatch`, `someMatch`, `everyMatch` or `size` refuses when the inner reference is absent or the inner value is not comparable, as the same comparison written directly against the field already did.

  ```ts
  rules([
    denyWhen(hasResourceAttribute("meta", fieldMatch("ownerId", eq(subject("manager"))))),
    permitWhen(hasRole("member")),
  ]);
  // Before: for a subject with no `manager`, the Deny row did not apply and the member permit won.
  // Now: a Deny whose reason is "rules[0] could not be established".
  ```

  An inner value that is absent (a field or an element that is missing) is still an answer, and still means the row does not apply. `judgeMatcher` reports the carried verdict, `ReferenceAbsent` or `Incomparable`, for a composite that carries one; `evaluateMatcher` is unchanged, because neither verdict holds. `renderExplanation`'s negation sentence gains the clause `, and does not allow when that cannot be established`, so a test that pins the old sentence moves with it. `toPredicate` and `explain` agree with `evaluate`, and the marked node shows in `renderTrace`, `diffTraces` and the inspector without a new member.

  The walk now never allows a policy the 0.12 walk refused.

  No spelling of a policy restores "unknown means allow": `not(...)`, `permitWhen(not(...))` and `hasNotActed(...)` all refuse while the question has no answer. To say it, wire the port so the question has one (a relationship resolver, a decision history), or compare the field directly where an absent value is meant to pass.

  The fixed group releases all nine packages together at this minor.

- 631a15e: `@qadi/core` now exports `definePolicies`, `PolicyCatalog`, `PolicyRefWire` and `PolicyRefOf`, a way to name a policy by reference instead of sending its body.

  `definePolicies(record)` is a plain, synchronous value. Its `ref(name)` accepts only the record's own keys and returns `name#hash`, the hash being eight lowercase hex digits. Its `resolve(ref)` returns `Option.some(policy)` only for a known name whose hash matches, and `Option.none()` for a tampered hash, an unknown or inherited name, or a malformed reference. A policy that cannot be keyed (a function in a literal, a class instance, a cycle) still gets a reference, and `resolve` always refuses it.

  `PolicyCatalog.ref` returns `PolicyRefOf<N>`, a `PolicyRefWire` that names its policy in its type, so a value made for one policy (a resource projected to the keys that policy reads) cannot be given where another policy is asked. It is still a `PolicyRefWire`, so everything that takes one takes it, and a plain `PolicyRefWire` is not a `PolicyRefOf`: the name is carried in an invariant phantom field beside a `NamedPolicyRef` brand, not in a brand key.

  The hash detects a client and a server holding different policies under one name. It is not a security boundary, because anyone holding a policy can compute it.

- bbd3a5c: **Breaking.** Each port's description states its span name and its fixture. `PortDescription` gains a span-name type parameter and a required `fixture` member.

  `PORT_NAMES`, the five port names in registry order, is exported.

  `PortSpanName`, `PortSpanOf`, `PortFixtureData` and `PORT_FIXTURES` keep their names and shapes. Metric ids, descriptions, span names and served and wire bytes are unchanged.

  Two ports sharing a span name is now a compile error.

  Upgrading: a description built by hand adds `fixture`. The two new type parameters have defaults, `SpanName` the pattern `` `qadi.${string}` `` and `FixtureData` `never`, so a description that passes the eight or nine type arguments it passed before compiles with `fixture` added; pass the span literal as `SpanName` only where code reads `span` as that literal. Code that names `PortDescription<K, …>` to read `span` uses `DescriptionOf<K>` or `PortSpanOf<K>`. See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 7260366: 0.13: a scripted port can reply after a stated time. `PortReply` gains an `After` member, built by `PortReply.after(duration, reply)`, which delivers an answer, a failure or a die once `Effect.sleep(duration)` has elapsed on the clock, so a test under `TestClock.adjust` reads every offset and duration as an exact number: a delayed answer is not read a millisecond early and is read exactly at its duration, a delayed failure is the port's own typed error at its duration (a failed decision, never a denial) and a delayed die is a defect at its duration. The inner reply is an `Answer`, `Fail` or `Die`, enforced by the type: `Throw` is synchronous and has no time to delay, and an `After` inside an `After` would be one longer wait stated twice.

  This is the primitive `@qadi/devtools`' trace view's exact numbers are pinned with, and what a later "slow port" fault will reuse. `scriptedPort` and `replyTable` deliver it for every port.

  Upgrade: nothing to change for a host that scripts ports with `answer`, `fail`, `die` and `throw`. Only code that matches `PortReply`'s `_tag` exhaustively gains an `After` case, and `PortReply` is consumed by `scriptedPort` and `replyTable`, not by an application. See "0.13: the dock explains a decision, and remedies need a grant" in the upgrade guide, `/docs/reference/upgrading/#013-the-dock-explains-a-decision-and-remedies-need-a-grant`.

- e95a349: **Breaking.** `KeyRefusal` gains `TooLarge`, with the `path` where the walk was and the `limit` it passed, and `describeKeyRefusal` writes it as "<where>: too large to key within <limit> code units"; an exhaustive match over `KeyRefusal` stops compiling until the arm is added.

  Every port's request key now walks under a bound of 262,144 UTF-16 code units, four times the decision cache's question bound, so a request whose text would pass it is refused in time proportional to the bound. It used to be keyed in full or, for a value whose size lies (a proxy claiming 2^32 - 1 elements, an endless `Set`), abort the process. Two host values stay outside that promise, each named in the upgrade guide: a proxy that fabricates millions of own keys can still exhaust a small heap, and a deep nest of `Set`s or `Map`s takes time in proportion to its depth. Within the bound, plain data keys to the same text as before. A host value that is not plain data, such as one that answers differently on different reads, may now key or refuse differently: a `Date` whose `getTime` or `toISOString` disagrees with its own time is refused as unkeyable; an array whose `length` is a bigint rather than a number is refused as unreadable; a `Map` whose iterator yields an entry that is not a key and value pair is refused as unreadable; a `Set` or `Map` whose size disagrees with its members, the number its iterator yields, is refused as unkeyable; and a proxy whose list of own keys changes from one listing to the next is keyed by the one list it gives first. A custom predicate's key reads its subject inside the same guard, so a subject whose getter throws is refused as unreadable instead of throwing.

  A history fixture and a scripted or tabled double fail a refused request with the port's own typed error carrying the sentence, never a default answer. Devtools capture serves the live port and records nothing for it, and a replay of such a request fails naming the refusal. The devtools patch is its comments naming the new refusal.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 7260366: A decision record is self-describing and can be redacted for its audience. A `DecisionRecord` gains optional `traceId`, `spanId`, `policyRef` and `erased`, and an `ObligationRecord` optional `traceId`, `spanId` and `erased`; each key is absent rather than empty. `traceId` and `spanId` are the ids of the `qadi.evaluate` span the record was decided in and are absent when no tracer is installed, so a record stays reproducible under `TestClock`. `policyRef` (`name#hash`) is stamped only from catalogs the host declares with the new `declaredPolicies(...catalogs)` layer (service `DeclaredPolicies`, read beside the sink with `Effect.serviceOption`), so a host that declares none gets no key and no name is ever invented; two names for one policy, in one catalog or across several, name nothing. `PolicyCatalog` gains `refOf(policy)` and `refsOf(policy)` (every ref its names give a policy), and `policyHashOf(policy)` names a policy's hash when no catalog does. The decision id stays `evaluationId`.

  A sink declares one closed `Redaction`: `redaction({ resource, subjectAttributes })`, with `resource` one of `ResourceRedaction.Whole()`, `IdOnly()` or `Paths({ paths })` (an allowlist) and `subjectAttributes` `"Kept"` or `"Dropped"`. `DecisionSinkShape` gains an optional `redaction`, and `makeDecisionLog({ redaction })` and `decisionSinkForwarding({ redaction })` take one. Every record reaches every sink through one delivery that projects it first, so a sink sees only what its audience may: the resource by the allowlist, host-authored text (a thrown message, a resolver's cause) replaced whole by `ERASED_TEXT`, the resource id's rendering scrubbed from Qadi-authored text, and `erased` stating the classes and counts of what went. The policy body and `subjectId` are never touched. A projection that fails yields a minimal record, `outcome: Withheld`, never the original and never nothing. `redactRecord` and `redactPortRow` are the same projection for an export or a port-call row, and `NO_REDACTION`, today's behaviour, is what an undeclared redaction means. A `Redaction` is branded: only `redaction(...)` and `NO_REDACTION` make one, so a hand-built value no longer type-checks.

  Nothing changes for a host that declares nothing. `EVALUATE_SPAN_NAME` names the `qadi.evaluate` span for a reader that must tell it from the port spans beneath it. Reading these keys on the wire needs the wire version in the next changeset.

- 631a15e: `@qadi/core` now exports `resourceKeyProjection(policy)`, which says which part of a resource can change a policy's decision, and `projectResource(projection, resource)`, which cuts a resource to it. The projection, `ResourceProjection`, is a closed `None`, `Paths` or `Whole`: `Paths` holds the top-level keys the policy reads, unique and in code-unit order, a nested path such as `owner.id` projects its whole top-level key `owner`, and a leaf that asks a port about one resource adds `id`. A `HasCustom` and a `ResourceRef` with the empty path project `Whole`. A present resource that holds none of the keys projects to `{}`, and an absent one stays `undefined`. Evaluating with the projected resource gives the same decision as evaluating with the whole one, so a caller can key a decision, and send a resource, by only what the policy reads.
- 7260366: **Breaking.** `EvaluationShadowing` is `"none" | "sealed"`: the member that shadowed the decision sink and the decision cache is renamed `"sealed"`, not kept beside it, and the sealed environment now shadows more than those two. Besides the discarding sink and a private cache, `evaluationEnvironment({ …, shadow: "sealed" })` installs a fresh `MetricRegistry` per build, switches tracing off (`References.TracerEnabled` is `false`) and sets the minimum log level to `"None"`, inside the environment only, so an imagined decision is never counted, traced or logged as host traffic. The host's own tracer and loggers are not replaced: what the host logs outside the sealed run still reaches them. A metric written off the evaluating fiber (the hydration counters) is not an evaluation write and still reaches the default registry.

  Upgrade: replace the old member with `"sealed"` wherever `shadow` is written (a hand-written environment, an exported test that spelled it). A test that counted the spans or metrics a sealed run produced (for example the `qadi.evaluate` spans of a simulation, or `decisionsTotal` after one) counts the answers instead: a sealed run produces none, so such an assertion now reads zero. `"none"` is unchanged.

- 631a15e: `@qadi/core` now exports the seed records a server-rendered decision becomes on a client: `SeededAllow`, `SeededDeny`, `SeededDecision`, `ClientDecision`, `AllowDisclosure`, `DenyDisclosure`, `permits` and `isSeeded`, with their field structs `AllowSeedFields` and `DenySeedFields`, the withheld key lists `ALLOW_WITHHELD` and `DENY_WITHHELD`, the schema `SeedEntry`, and three functions over one closed verdict table: `seedEntryOf` (a wire decision as a payload entry), `seededDecisionOf` (an entry as a seed) and `seedEntryAgrees` (whether an entry agrees with its disclosed trace). A client binding builds and reads seeds from here without depending on `@qadi/react`.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 5784bbd: **Breaking.** `ActedEvent`, `ActedAnywhere` and `ActedAnywhereInput` are removed: `decisionHistoryFromEvents` keys its rows through `decisionHistoryPort.key`, so nothing reads the classes, and `ActedAnywhereInput` typed only `ActedAnywhere`. Nothing replaces them for a host, which keys its own history set with `decisionHistoryPort.key` too; `ActedEventInput` stays. `SignatureHistoryUnavailable.subjectId` and `DecisionHistoryUnavailable.event` are optional, absent exactly when the request's value for it was unreadable or one the member's schema refuses (a subject id or an event that is not a string), whether or not the port's key refuses it, and the cause is the refusal's sentence when the key refuses the request and the store's own cause when it admits it, so a sink record carrying either error may omit it and a decoder accepts it absent. `decisionHistoryFromEvents` fails a row or a request the key refuses with `DecisionHistoryUnavailable`, where it had answered `"NotActed"` or thrown, and `signatureHistoryFromSignatures` fails a refused request with `SignatureHistoryUnavailable`, where the read died. A `null` or `undefined` row, a getter that throws and a proxy whose trap throws fail the same way in both fixtures, and in both judgements for a site's subject or resource, each with a cause that names the field and what was thrown, where each had thrown out of the fixture.

  `signatureOutcomeFromSignatures` and `actedOutcomeFromEvents` answer the outcome the leaf's verdict row gives for what the signature and history fixture ports, read for a leaf at a site over fixture rows, answer, as a `Result` with no Effect. Each fixture's layer and its judgement read one lookup, so they cannot answer differently.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 184fcf2: **Breaking.** `SignatureAnswer` is removed, and nothing replaces it for a host: it read `matched` or `onFile` only from a value the library built. A host that needs the answer reads the outcome `signatureOutcomeFromSignatures` returns, or the signature list itself. `actedOutcomeFromEvents` answers an outcome for history in the same way. `isHeld`, `LeafOutcome`, `SignatureOutcome` and `ActedOutcome` are new exports: `isHeld` is the one way to ask whether a leaf's outcome holds, and no other outcome, `Unknown` included, reads as held. The span still records `qadi.matched` and never a count of signatures.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 2716def: **Breaking.** A stored record is `StoredRecord`, one class `{ environment, record }`, built with `new StoredRecord({ environment, record })`: the shape the wire already had, held in memory too. `stored._tag` and every field of the record move under `stored.record`, so `stored.evaluationId` is `stored.record.evaluationId`. `Stamped`, `StoredDecisionRecord`, `StoredObligationRecord` and `stampRecord` are removed, with no alias. `sinkRecordOrder`, a new export, orders records, and `storedRecordOrder` now orders `StoredRecord`s by the record each holds. The wire is unchanged byte for byte, and so is every refusal `decodeStoredRecord` gives.

  The decision log no longer logs `qadi: a decision log's append half failed` or its publish twin. A defect in either half is reported once, by the sink emitter, as a defect in any sink is.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 631a15e: `@qadi/core` now exports `SubjectKey`, the branded key naming one subject's identity and grants (`${id}#${digest}`, the digest 43 characters of unpadded base64url). `SeededAllow` and `SeededDeny` carry an optional `subjectKey` on the class, and the hydration payload entry is unchanged. `outcomeOf` and `currentDecision` take an optional second argument, the current subject key: a waiting seed reads as its verdict only when its `subjectKey` and that key are both present and equal, and as `Pending` otherwise. A waiting evaluated decision still reads `Rechecking`.

  `subjectKeyOf` makes the key: `subjectKeyOf(subject)` returns `id#digest`, the digest being the SHA-256 of the subject's id, sorted roles, sorted permissions and attributes, and needs the `Digest` service from `effect/crypto`. `subjectKeyOf(subject, key)` takes a `Mac.Key` built once with `Mac.key(Mac.hmacSha256, bytes)` and gives the HMAC-SHA-256 form, which needs `Mac` and can also fail with a `CryptoError`; a `Mac.Key` of any other HMAC algorithm fails with an `InvalidKey` `CryptoError`, since its digest is not 43 characters. Roles, permissions and attributes may be built in any order, and an attribute that cannot be keyed (a function, a class instance, a cycle) fails with its `KeyRefusal` rather than yielding a key, and so does a subject whose key text would pass the port request-key bound (`TooLarge`), so an oversized subject cannot burn a request's CPU. The result is remembered per subject object. An unkeyed key is a SHA-256 of grants an attacker could guess, so use the keyed form where that matters.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 5784bbd: `@qadi/core` exports `thrownMessage`, a caught value as text (an `Error`'s `message` when it is a string, otherwise the value's `String` form, and where neither can be read the words `a value that could not be described`), and `causeMessage`, an Effect `Cause` as text (its `Cause.pretty` rendering when that renders, otherwise `thrownMessage` of the value it failed or died with); neither ever throws. `toJson`, `toJsonRecord`, a port's request key and a port wire's question and answer encoding refuse, as documented, instead of throwing when the value they caught has a throwing `message` getter or `toString`; a custom predicate that fails or dies with such a value ends as `CustomPredicateError` instead of a defect, its reason reading those words; a port wire whose conversion throws an `Error` refuses with the message alone, without the `Error: ` prefix; a sink record whose getter throws an `Error` with a non-string `message` is refused with that error's string form.
- 631a15e: `@qadi/core` exports `thrownName`, a caught value's name or type for a log line: an `Error`'s `name` when it is an identifier of at most 64 characters, otherwise the value's `typeof`, and `unknown` where reading either throws. It never returns any part of a message and never throws. `@qadi/devtools`' source reads it in place of its own copy, with the same names.
- e95a349: **Breaking.** A `Deny` row of a rule table whose condition cannot be established now refuses, where it used to be read as "does not apply" and a later `Permit` row won. A condition cannot be established when a relationship or a history the ports cannot answer is asked (`hasRelationship`, `hasActed`, `hasNotActed` with no resolver or history wired, or one that answers unknown), when a comparison's reference is absent, or when the value is present and has no order against the bound. Under `DenyOverrides` and `FirstApplicable` the row decides and the walk stops there, in `evaluate`, in `toPredicate` and in `explain`; under `PermitOverrides` an applying `Permit` row still wins, and when none applies the denial names the undetermined row instead of "no rule applied". A missing attribute and nothing on file still mean the rule does not apply, and a lookup that fails still fails the table.

  ```ts
  rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))], {
    combining: "DenyOverrides",
  });
  // Before: with no relationship resolver wired, a member was allowed.
  // Now: a Deny whose reason is "rules[0] could not be established".
  ```

  To say "unknown means allow" for a deliberate case, wire the port so the question has an answer (a relationship resolver or a decision history that answers `Related`, `Unrelated`, `Performed` or `NotPerformed`), or compare the field directly. No spelling of the policy turns an unanswered question into an allow. `not(...)` over such a question and a `Deny` row over a composite matcher refuse too: see the note on `not` and composite matchers.

  `Trace` gains `undetermined`, an optional `true` present only on a denying node whose answer could not be established; an established trace is byte-identical to what it was, and a decoded trace whose allowing node carries the mark is refused as malformed. The public `DecisionWire` and `encodeDecision` carry the same optional `undetermined` field with no version of their own, so a reader that decodes them strictly must upgrade before a writer. The mark crosses the sink wire as an optional key of the trace; the wire's own version is stated in the wire-version changeset, which supersedes any version named earlier in this release. The `AccessDenied` class schema carries the mark; the `@qadi/http` response body is `AccessDeniedPublic`, which still carries no trace, so no response body carries it. `diffTraces` gains `UndeterminedChanged` (a new `TraceDifference` member, exported as a type) for a change of the mark alone, `renderTrace` says "could not be established" on a marked node, and `renderExplanation` says that a `Deny` row whose condition cannot be established applies.

  The fixed group releases all nine packages together at this minor.

- 2716def: **Breaking.** `untrustedDecoder(schema, options)` takes a required options object, and its `unknownKeys` is required: `UnknownKeyPolicy`, a new export, is `"refuse" | "ignore"`. It says what the decoder does with a top-level key its schema does not declare. A call that passed no options passes `{ unknownKeys: "refuse" }`, and one that passed `unwalked` or `prepare` adds `unknownKeys: "refuse"` beside it; either keeps every answer it gave. `"ignore"` is for a decoder whose input is a versioned envelope that a newer producer may extend.

  A record (`decodeSinkRecord`, `decodeSinkRecordString` and `decodeSinkRecordWithJson`), and so an audit row or an archive entry that carries one, whose record has an unknown top-level key nested past the decode bound now decodes. It was `TooDeep`. With `version: 3` it is `UnsupportedVersion`. An unknown key inside the policy is still refused.

  `decodeStoredRecord` and `decodeStoredRecordString` keep every refusal tag and now carry the strict decoder's messages in place of their own:

  - not an object: `Expected object`
  - a bare record, `{}`, or a record with no `environment`: `Missing key` at `["environment"]`
  - an `environment` that is not a string: `Expected string` at `["environment"]`
  - an `environment` and no `record`: `Missing key` at `["record"]`

  An `environment` nested past the bound is now `TooDeep`, where it was `Malformed`.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 0f96ec5: `@qadi/core` exports `valueText`, the JSON text of a value or `undefined` when it has none, and `valueLabel`, a value as a label (a bigint as its digits and `n`, otherwise its JSON text, and where there is none the words `a value with no JSON form` for an object or `undefined` for anything else). Neither throws. `explain` no longer throws on a bigint or a circular literal: it writes a bigint as its digits and `n` (`10n`), a list with no JSON text element by element, and any other value with no JSON form as `a value with no JSON form`. An object whose `toJSON` gives nothing, written `undefined` before, now takes those words. Every other explanation is unchanged.
- 631a15e: `@qadi/core` now exports three wire codecs for what crosses to a browser.

  `ClientDecisionWire`, `encodeClientDecision` and `decodeClientDecision` carry a seed. The wire has an `Allow` arm and a `Deny` arm, each built from `DecisionWire`'s fields by an allow-list, so a field added to `DecisionWire` later is not shipped until it is carried on purpose. A trace, and a denial's reason, travel only inside `disclosure`, and a seed's optional `subjectKey` is an optional key. `decodeClientDecision` reads through `untrustedDecoder`, refuses an undeclared key, and refuses a disclosed trace that disagrees with the fields carried beside it. `encodeClientDecision` answers a `Result`.

  `ResourceWire`, `ResourceWireRefusal` and `encodeResourceWire` carry a resource as canonical, bounded JSON: keys in code-unit order, an `undefined` property omitted, `-0` written as `0`. It never throws, and it refuses a `Date`, a non-plain object, a function, a symbol, a bigint, an `undefined` array element, a non-finite number, a cycle, nesting past `MAX_DECODE_DEPTH`, a resource holding more than 262144 values or an array claiming more elements than that (`TooLarge`, refused before the array is allocated) and a value whose inspection throws, each with its path.

  `AuthSubjectWire`, `encodeAuthSubject` and `decodeAuthSubject` carry a subject with its roles and permissions as sorted arrays, so equal subjects encode to identical text, and decode it strictly.

- 7260366: **Breaking.** The sink wire is version 1, read alone. `WIRE_VERSION` is `1` and `WIRE_VERSIONS` is `[1]`, typed `readonly [1]`; `encodeSinkRecord`, `decodeSinkRecord`, `decodeStoredRecord`, `@qadi/audit`'s `decodeAuditEntry` and `@qadi/devtools`' source write and read that one version. Every other version, 2, 3 and 4 included, and a record with no `version`, is refused as `UnsupportedVersion` carrying `supported: [1]`. A record written by any earlier build, an audit row included, is not readable, which is acceptable because Qadi is pre-release and nothing durable has been stored at an earlier version; a reader of this release that meets one refuses it by its version, loudly, and does not guess.

  Version 1 is the shape the wire has now: a record's outcome is one tagged value (`Decided`, `Failed` or `Withheld`), a trace may carry the optional `undetermined` mark, and a record may carry the optional `traceId`, `spanId`, `policyRef` and `erased` keys. It states `erased` because a redacted record's resource and text positions mean something different from an original's, and a reader that ignored the key would show a redacted record as the original; ADR-QD-096's rule for the future stands, so a change to the content a record carries needs a new version.

  `WIRE_VERSIONS`'s type narrows from `ReadonlyArray<2>` to `readonly [1]`. Replace a literal `2` or `3` in a `supported` check or a pinned fixture with `1`, re-encode any stored record with this release's `encodeSinkRecord`, and upgrade every reader before a writer reaches it. See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 0f96ec5: `@qadi/core` now describes a decode refusal itself. `describeDecodeRefusal` gives one bounded sentence per `DecodeRefusal`, saying whose fix it is. `decodeRefusalAnnotations` and its `DecodeRefusalAnnotations` type give the one `qadi.refusal` log key, the refusal's tag and never what was sent. `decodeRefusalOf` turns an untrusted decoder's refusal into the sink wire's vocabulary. `decodeSinkRecordWithJson` returns a record and its JSON form from one strict decode, as `DecodedSinkRecord`. No wire byte and no refusal changes.
- 4451011: `@qadi/core` now states the five states a guard reports it rendered once, in one module-private table, and exports `GateState`, `gateStates` and `isGateState` read off it: `GateState` is the union (`Failed`, `Denied`, `Rechecking`, `Pending`, `Allowed`), `gateStates` lists them worst news first, and `isGateState` tests an own key, so an inherited name such as `toString` is not a state. `@qadi/react` registers a guard's state as this type, and `@qadi/devtools` reads its display from it, so a sixth state is a compile error in both. A state a devtools build does not recognise is still shown, as `Unrecognised`.
- 0f96ec5: `@qadi/core` now states each hydration drop reason once, in one table with its kind (`dehydration`, `payload` or `entry`) and its meaning, and exports two types read off it: `HydrationDropReasonOf`, the reasons of one kind, and `HydrationDropRow`, the shape every row satisfies. `DehydrationDropReason`, `ClientHydrationDropReason`, `HydrationDropReason`, `hydrationDropReasons`, `isHydrationDropReason` and `hydrationDropMeaning` keep their names and types and are derived from it, which is source-compatible. `isHydrationDropReason` tests an own key, so an inherited name such as `toString` is not a reason. The object `hydrationDropMeaning` returns also carries the row's `kind` at run time while its type stays `HydrationDropMeaning`. The metric `qadi_hydration_dropped_total`, its words and their order are unchanged.
- 4451011: **A port's fail-closed default is a fact its service carries.** `isPortDefault(description, service)` is new and answers whether a service is that port's fail-closed default. `nonePort` marks the default it builds, and every derived wrapper (`…Retrying`, `…Bounded`, `…TimingOut`, `recordingPort`) and `decoratePorts` carry the mark forward. A hand-written wrapper keeps it by spreading `inner`; one that builds a fresh object does not, and reads as a real adapter. `decoratePorts` marks whatever its decorator returns for a slot that held a default, so a decorator that swaps in a real implementation still reads defaulted (a result that accepts the property is marked in place; otherwise it is copied). The mark is a symbol-keyed property, so `Object.keys`, JSON and a structural clone are unchanged, and evaluation never reads it. The change is additive and no outcome changes.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 4451011: **A decision sink that fails is reported once.** Whatever a sink's `record` does that loses the record is contained, as before, and is now logged once at `Warn`: `qadi: a decision sink failed; the record was not delivered`, annotated `qadi.sink`, `qadi.record_tag`, `evaluationId` and `qadi.cause`. That covers a defect, a throw (including one before `record` returns an effect, which used to end `evaluate`), a self-interruption, and a failure leaked through a type escape. The decision is unchanged, and the line carries nothing about the subject, resource, policy or action.

  `DecisionSinkShape` gains an optional `name`, reported in `qadi.sink` (`unnamed` without one). `decisionSinkForwarding`, `decisionSinkAll`, the decision log's sink and the simulation shadow name themselves. `decisionSinkAll`'s member line, "a fanned-out decision sink failed unexpectedly", gains `qadi.sink`, `qadi.record_tag` and `evaluationId`, and a member that throws before returning an effect no longer stops the members after it. A throwing `onFailure` on a send failure is now reported by the emitter's line, naming `decisionSinkForwarding`, instead of "a decision record could not be forwarded", and a `send` that throws before returning an effect now reaches `onFailure`.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 0f96ec5: `@qadi/core` now exports `WIRE_VERSION`, the record-wire version `encodeSinkRecord` writes, stated once. `WIRE_VERSIONS` (the versions `decodeSinkRecord` reads) and `WireVersion` are derived from it, and `WIRE_VERSIONS`'s type narrows from `ReadonlyArray<2>` to a tuple of the one version, which is source-compatible: every read it answered still type-checks. The version those two name is the wire-version changeset's.

### Patch Changes

- b8f5cb8: Documentation only. The feed input types say to memoise each input, since each is compared by identity. The React README warns against wrapping Qadi's atoms in `@effect/atom-react`'s `RegistryProvider` under `<Activity>`. The port key walk states its one residual exactly. No behaviour changes.
- bbd3a5c: The `ThrownMessage.ts` doc comments name where `String` of a `Cause` still stands. No export changes.
- e95a349: `decisionCacheLayer` keys each lookup on a snapshot of the question taken when the lookup runs, held in a native `Map`, so the cache no longer compares the caller's own objects (ADR-QD-216).

  An object changed in place after a lookup (a mutated `doc`, a reused subject) is a new question at the next lookup, so a stale answer is no longer served. The policy is the exception: a policy is an immutable value and its key is remembered per policy object, so a policy changed in place after it was first asked keeps its first key. Build a new policy instead of editing one.

  A question holding a class instance (an ORM entity, a `URL`, a boxed primitive), a function, a cycle or a throwing getter, or one over the key's size bound, is evaluated every time, reported as `miss`, and never cached or shared. Pass plain data to have it cached. Class instances were cached before, on a key that could not tell two of them apart.

  The size bound is 65,536 UTF-16 code units of key text for the whole question, a subject included, so a subject holding about two thousand permission strings of thirty characters is over it. Such a question is not cached, concurrent identical asks each run the walk, and every lookup is reported as `miss`, the same as a cold cache. The bound is a constant, not a setting.

  Resource ids that collide under Effect's hash no longer make a lookup slower.

  Each lookup reads the whole subject and the whole resource to write the key, so a hit on a large subject or resource costs more than it did.

  `CacheOutcome` and the `qadi_*` metric are unchanged. No export changes.

- 2716def: `untrustedDecoder`'s `ignore` projection reads only what the schema declares. It took an in-process value's own entries, which ran every own enumerable accessor, declared or not, before it kept the declared keys, so an undeclared accessor that threw was thrown out of `decodeSinkRecord`, `decodeSinkRecordWithJson` and `decodeStoredRecord`. It now reads the value's own key names, then copies each declared value, reading it once, and never reads an undeclared key's value. A schema that flattens to more than one member reads `_tag` once more, to choose the member, so twice in all; one that flattens to a single member, such as the stored envelope, chooses no member, so a declared `_tag` is read once, as a kept value, and an undeclared `_tag` accessor is never invoked. Under `refuse`, and below the top level, the depth guard and the decode still read own values, accessors included. The signature and every refusal are unchanged.
- 9c85c38: A leaf's answer is now judged in one step that both `evaluate` and `toPredicate` translate, so whether a denial is established or could not be established is decided once and no leaf can drop it. The one exception is a resource-attribute column in `toPredicate`, whose fold is its own per-row formula; the golden holds it in step with `evaluate`. No export, type, decision, reason, mark or predicate changes.
- bbd3a5c: No export changes. The barrel names its exports per module; `decodePortSpan` and `PortInterpreter` are declared where their concepts live.
- e95a349: A policy built in code whose rule `effect` is outside `"Permit" | "Deny"` is now a Deny row in `evaluate`, `toPredicate` and `explain` (it was a Permit row in the walk and in neither formula list of the predicate), and a history or signature leaf whose `scope` is outside `"Resource" | "Any"` is read as `"Resource"` (it was read subject-wide, so a resource-scoped `hasActed` could allow on any resource); such a leaf with no resource id fails `MissingResourceId`, and a `hasNotActed` read as `"Resource"` asks "not on this resource". `renderExplanation` names such a value and its reading instead of throwing. New export `effectiveEffect`, the effect a rule row is evaluated as. Decoded policies are unaffected: decode already refuses these values.
- b8f5cb8: `decodeDecisionStream` and `sourceFromStream` throw at the call for a `syncTimeout` that is not a finite, non-negative duration. An infinite wait held every prelude frame while a server never sent `synced`. Zero is still accepted.
- e95a349: `decodeDecisionStream` and `sourceFromStream` take an optional `capacity`, defaulting to `DEFAULT_LOG_CAPACITY` (500), the server's own bound. A reader's live half is a sliding queue of that many live frames, so a reader more than `capacity` live frames behind loses the oldest it has not pulled, silently, as the server's subscription does. The backlog sent before `synced` is never truncated: when `synced` arrives within `syncTimeout` the backlog arrives whole; when it does not, there is no backlog, and its frames arrive live under the same bound.

  A `capacity` that is not a positive integer (zero, negative, fractional, `NaN`, `Infinity`) throws when `decodeDecisionStream` is called or when `sourceFromStream` builds its source, never inside the stream.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- ed48882: A denial's reason no longer reaches a span event. Effect's default `tracerLogger` copies a log line onto the current span as an event, which a tracer exporter ships: core's denial line (`qadi.reason`, inside `qadi.evaluate`) reached it whenever the host logged at `Debug`, and `@qadi/http`'s denial line, at `Warning`, reached the request span under the default level. Both lines are now written without `tracerLogger`; every other logger the host installed still receives them.
- 7260366: `makeGateRegistry`'s `onIdCollision` is now told the binding of the registration that collided, as a second argument (`"react"` or `"effect-ui"`); a reporter that takes only the id still works. An atom set's default warning no longer says "two React roots ... give each a distinct `identifierPrefix`" for an Effect UI gate, whose ids come from its decision layer's counter and collide by design when two layers share one registry: it says both gates are kept and nothing needs fixing. The React wording is unchanged, and a supplied `onGateIdCollision` is still told every collision.
- 4451011: `evaluate` and `toPredicate` now read one package-private statement of what each policy leaf needs from the request, with the check order unchanged: a leaf's own input first, then what its matcher references, the action before the resource. A `MissingAction` that `toPredicate` raises for a matcher comparing against `action()` now carries no `expected` key, instead of an own `expected: undefined`, as `evaluate`'s already did. The encoded form is unchanged, because `expected` is optional on the wire.
- 2716def: `evaluate` and `toPredicate` now read one package-private verdict row per policy leaf, and the acted leaf's polarity and its `Unknown` rule are stated once. Decisions, deny reasons and folded predicates are unchanged, and no export changed.
- 2716def: A record read now has one owner, and three behaviours that disagreed with `evaluate` are fixed. `evaluatePredicate` no longer admits a row through an inherited member: a prototype-named column such as `constructor` now reads as absent, as `evaluate` always did. `attributeResolverFromRecord` answers `undefined` for a name its table does not own, instead of an inherited member. `customPredicateFromRecord` fails with its documented `CustomPredicateError` "no predicate is registered under this name" for such a name instead of dying. A row passed to `evaluatePredicate` as a class instance with prototype getters now reads those getters as absent, matching `evaluate`.
- 7260366: The dock model's timeline feed keeps its drop ledger honest: a timeline listener that reconfigures the feed no longer leaks the old read's loss into the new read's ledger, a source that fails with live records waiting for a frame folds them instead of dropping them uncounted, and `bounds` follows a restart, a flush that changes nothing and a fold while the view is paused. An Effect UI `Can` or `Cannot` registers the state its render reads from the moment it mounts, not after its start-up re-check answers. A gate registry whose id already reads like a disambiguated one (`x~1`) no longer lets a later registration overwrite a live entry.
- 4451011: Each policy tag's arity (no children, exactly one, or any number) is now stated once, in a package-private record that `childrenOf`, `LeafPolicy`, `PolicyCases`, `TraceCases` and the trace fold are checked against, so moving an arity in one place and not another fails to compile. No public type, export or outcome changes: `LeafPolicy` is the same type. A trace node whose tag is not a `Policy` tag still makes `foldTrace` throw before any arm runs, but the error is now a `TypeError` rather than `Match.exhaustive`'s `absurd` error.

## 0.12.0

### Minor Changes

- b655b3b: **Breaking.** A `Decision` is constructed from its trace, and a record or seed whose copies disagree is refused (ARCH-32, ADR-QD-106). `Allow` and `Deny` stored the verdict, `visibleFields`, `obligations` and `reason` beside the trace that already held them, and nothing compared the two: a version-2 record whose `Allow` said `allowed: false` in its trace, or whose fields or duties differed from the trace root's, decoded and re-encoded unchanged, and a `Disclosed` hydration seed had the same gap.

  `@qadi/core`: `new Allow({ ...stamp, trace })` and `new Deny({ ...stamp, trace })` take a stamp (`evaluationId`, `subjectId`, `durationMillis`) and a trace of their verdict (`AllowingTrace`, `DenyingTrace`) and derive `visibleFields`, `obligations` and `reason` from it; passing one of those, or a trace not known to allow or deny, no longer compiles. New `makeDecision(stamp, trace)`, `DecisionStamp`, `isAllowingTrace`, `isDenyingTrace`, and `decisionDisagreement(claim, trace)` with `DecisionClaim` and the closed `DecisionDisagreement`. `decodeDecision` returns `Result<Decision, DecisionDisagreement>`. `decodeSinkRecord` refuses a decision that contradicts its own trace, or whose `evaluationId`, `subjectId` or policy tag contradict its record, as the new `DecodeRefusal.Inconsistent { disagreement }`, so an exhaustive match over `DecodeRefusal` needs an `Inconsistent` arm. The wire bytes do not change; a record written by `evaluate` is unaffected.

  `@qadi/react`: a `Disclosed` hydration seed that disagrees with its own trace is dropped as `MalformedEntry`.

  `@qadi/devtools`: `MalformedReason` gains `"inconsistent"`, so an exhaustive consumer needs a new arm.

- b655b3b: **Breaking.** A port is answered remotely through its description (ARCH-31, ADR-QD-107). A browser that re-checks a seeded decision needs its ports answered by a server, and every host wrote both halves by hand: the newsroom example answered a relationship or history outage with `200 "Unknown"` (a denial, and under `not(...)` a grant), answered a malformed question, answered the cookie's subject under the asked subject's name, read an unrecognised 2xx body as `"Unknown"`, and left a served read invisible.

  `@qadi/core`: `PortDescription` gains a required `wire: PortWire<Args, A>`, so a hand-built description without one no longer compiles. `PortInterpreter` (and `@qadi/devtools`' `PortCallInterpreter`) gains `"remote"`, so an exhaustive match over it needs an arm. New: `answerRemotely`, `askRemotely`, `remotePorts`, `servingFor`, `PortServing`, `PortServingOf`, `PortWire`, `PortWireReply`, `PortWireRefusal`, `RemotePortFailure`, `RemotePortError`, `describeRemotePortFailure`, `DecodedQuestion`, `servedPortCallsTotal` (`qadi_port_served_calls_total`) and `RelationshipDepth`. `RelatedResult` and `ActedResult` are now schema-derived consts with the same types. A served read goes through `servePortRead`, which opens the port's span with `qadi.interpreter = "remote"`. The question carries its subject and `answerRemotely` refuses any subject but the session's; a store outage reaches the asker as the port's own typed error with a `RemotePortError` cause and no server cause text.

  `@qadi/http`: new `portRoutes`, `portRoutesUnguarded`, `PortRoutesOptions`, `PORT_REPLY_STATUS` (a `POST <prefix>/<PortName>` route per served port, `no-store`, status from a closed table) and `remotePortsLayer`, `RemotePortsOptions` (the client half over `HttpClient`).

  `@qadi/devtools`: the Services panel labels a served call `served`.

- b655b3b: Adds `foldPolicyCases`, `foldMatcherCases` and `foldExplanationCases`, with `PolicyCases`, `MatcherCases`, `ExplanationCases`, `RuleResult`, `RowResult`, `LeafPolicy`, `LeafMatcher`, `leafCases` and `leafMatcherCases`. Each arm receives its children in the tag's own shape: a wrapper's one child is a value of the result type, not an array, and a `Rules` or `Table` row arrives paired with its condition's result, so a missing arm or an arm that treats a wrapper's child as an array is a compile error. `foldPolicy`, `foldMatcher` and `foldExplanation` are unchanged and remain the form for a fold that treats children alike. `simplify`, `explain`, `renderExplanation`, `toPredicate` and `@qadi/devtools`' remedy derivation fold case-wise, which deletes seven "expected exactly one child" helpers and five `Rules` length checks that no input could reach (ADR-QD-090 amendment).
- b655b3b: **Breaking, for subpath importers only.** The `./*` subpath export is removed from `@qadi/core`, `@qadi/audit`, `@qadi/http`, `@qadi/testing`, `@qadi/promise`, `@qadi/predicate-sql` and `@qadi/predicate-prisma`. A package's entry points are now a closed list: the root, and (for `@qadi/devtools`) `./react`. A module kept out of a barrel is no longer importable, so `@qadi/core/TreeFold`, `/Compare`, `/FieldLattice`, `/FieldPath`, `/PortAccess`, `/PortDerivation`, `/ShortCircuit` and `@qadi/audit/CircuitBreaker` are gone with no replacement, and importing a barreled module by subpath (`@qadi/core/Policy`) now fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`. Migration: import the same names from the package root (`import { hasRole } from "@qadi/core"`); every barreled module is re-exported with `export *`, so each of its names is still there. No repository code imported a subpath. Enforced by gate 13's `ENTRY` check and gate 14's check 3b (ADR-QD-099).
- 965ff14: A reconnect to `/__decisions` during the backlog no longer loses records (ARCH-60). The backlog was sent in decision order (by `at`) while a reconnect resumed after the last event id the client saw, so whenever decision order and arrival order differed (overlapping evaluations, any record ingested from an edge function) a client cut off mid-backlog resumed past records it had never received, with no error. A reconnect after the backlog also re-sent records the client had. The backlog now travels in cursor order, so a reconnect loses and repeats nothing (BEH-QD-349, INV-QD-250).

  `@qadi/core`: the stream's order has one owner, `DecisionStream.ts`. Added: `encodeDecisionStream` (a log read as transport-free frames, the backlog in cursor order, one `synced`, then live), `decodeDecisionStream` (frames read back into a backlog, presented in `storedRecordOrder`, or none, and a live stream), `DecisionStreamFrame`, `EncodeDecisionStreamOptions`, `ReceivedFrame` and `DecisionStreamRead`. Both are codec-free: the record's bytes and the refusal words are the caller's. `DecisionStreamEvent`, `DecisionRecordEvent`, `DecisionStreamSynced`, `formatLogCursor` and `parseLogCursor` are declared in that module now, under the same names.

  **Breaking (`@qadi/http`):** `frame`, `syncedFrame` and `decisionFrames` are removed, with no aliases. Use `@qadi/core`'s `encodeDecisionStream` and write each frame yourself. `decisionStreamRoute`, `decisionBacklogRoute`, the record bytes, both refusal warnings, both span names and `onRefused` are unchanged.

  `@qadi/devtools`: `sourceFromEventSource` is the `EventSource` adapter over `@qadi/core`'s `decodeDecisionStream`. Its signature, `SourceRead`, `onMalformed` and what it prints are unchanged.

  The order is the server's: a fixed reader connected to a server older than this release still loses records on a reconnect during the backlog. Upgrade the server.

- b655b3b: **Breaking (`@qadi/http`, `@qadi/devtools`):** the decision stream's protocol words are declared once, in `@qadi/core`. `DecisionStreamEvent` (`"backlog" | "synced" | "message"`), `DecisionRecordEvent` (`"backlog" | "message"`) and `DecisionStreamSynced` are new core exports; `@qadi/http` no longer exports `DecisionFrameEvent` or `DecisionStreamSynced`, and `@qadi/devtools` no longer exports `DecisionEventName`. Migration: import `DecisionRecordEvent`, `DecisionStreamSynced` and `DecisionStreamEvent` from `@qadi/core`. `DecisionStreamSynced` now refuses a `backlog` that is not a non-negative integer. The bytes on the wire are unchanged (ADR-QD-097 amendment).
- b655b3b: Every developer signal `@qadi/react` raises now goes through one module, and the meaning of each hydration drop reason is stated once, in `@qadi/core`.

  `@qadi/react`: `QadiProvider` takes `onDeveloperSignal` (type `ProviderSignalReporter`), told `{ _tag: "InstrumentedInProduction" }`, `{ _tag: "AtomsReplaced" }` or `{ _tag: "UnwritableGateRegistry" }` (type `ProviderSignal`, a closed union). Supplying it replaces the development console warning for all three and runs in production, as `onHydrationMismatch` does; without it the warnings are unchanged. **Breaking, for a test double only:** `HydrationDrop` gains a required `wholePayload: boolean`, so a hand-built `HydrationDrop` literal must add it. The default warning for a payload refused whole now reads "hydrateDecisions refused the payload (N decision(s) in it): …" instead of "did not seed 0 decision(s)" beside a counter that read one, and `MalformedPayload`'s sentence now also names the structural depth guard. Every other console message is byte-identical.

  `@qadi/core`: `hydrationDropMeaning(reason)` returns `{ summary, remedy }` for a `HydrationDropReason` (`HydrationDropMeaning`), and `isHydrationDropReason(word)` narrows a metric key to one. The console prints `remedy`; the devtools panel shows `summary`.

  `@qadi/devtools`: the hydration panel reads each reason's sentence from `hydrationDropMeaning`; the text is unchanged.

- b655b3b: `diffTraces` no longer reports `FieldsChanged` for two field sets that disclose the same fields. `["title"]` against `["title.**"]`, and `["address.**", "address.street"]` against `["address.**"]`, are one set spelled two ways; a what-if or replay whose sides spell a set differently marked an unchanged edit as changed. Field equality is now `sameVisibleFields`, a new export beside `intersectFields`/`unionFields`/`mergeFields` (mutual per-spec containment; sound and conservative). `FieldsChanged.before`/`after` still carry the authored text.
- b655b3b: An encode refusal is described once, in core, and every adapter reports one the same way.

  `@qadi/core` adds `encodeRefusalPath`, `encodeRefusalAnnotations` (and its `EncodeRefusalAnnotations` type), `describeEncodeRefusal` and `reportEncodeRefusal`. The three pure readings sit beside `EncodeRefusal`; the reporter calls an adapter's hook once or logs its message with the same three annotations, and contains a hook that throws.

  `@qadi/audit` no longer drops a refused record silently: `AuditDecisionSinkLive` logs a warning naming the refusal, its path and the `evaluationId`, or calls the new `AuditDecisionSinkOptions.onRefused`. **Breaking:** `AuditEntryNotEncodable` carries a required `evaluationId`, so code that constructs the class must supply it. Nothing in this repository does.

  `@qadi/http`: an `onRefused` that throws no longer ends the decision stream or empties `/__decisions/backlog`; the failure is logged and the next record is still served.

- 965ff14: The evaluation metrics are exported: `decisionsTotal` (`.Allow` and `.Deny`), `denialsByPolicyTagTotal`, `evaluationDurationMillis`, `evaluationErrorsTotal`, `decisionCacheLookupsTotal` and `predicatesTranslatedTotal`, so a test or a host reads them by value (`Metric.value(decisionsTotal.Deny)`) instead of matching an id string in a snapshot (ARCH-61, ADR-QD-123). Ids, types, descriptions and series are unchanged, so an exporter sees the same metrics. `decisionsTotal` is exported as its two series only; the untagged base counter reads zero and is deliberately not exported. `CacheOutcome` is now declared in `EvaluationMetrics.ts` and is still exported from `@qadi/core`.
- 965ff14: A hydration outcome is one value (ARCH-60). Every exit from `dehydrateDecisions` and `hydrateDecisions` is one closed event inside `@qadi/react`, counted once and then reported once, so the counters and the reporter can no longer disagree.

  `@qadi/react`:

  - **`dehydrateDecisions` never throws.** It threw a `SchemaError` on a policy the constructors build but the policy schema refuses (`gte(NaN)`, `gte(-Infinity)`, `hasRelationship(…, { depth: 1.5 })`), on a server's render path, and the entry was counted nowhere. Such an entry is now left out as `UnencodablePolicy`, counted and reported once, and the rest of the payload is written.
  - **A reporter you supply cannot change the outcome.** A throwing `onDropped` (either end) or `onHydrationMismatch` used to throw out of `hydrateDecisions`, `dehydrateDecisions` or the decision's read. It is now contained, the outcome stands, and the throw is announced as a new developer signal, `ReporterThrew`, naming the hook and the error and no entry, in development and production.
  - **A payload refused whole is counted at least once.** A payload naming another subject with no entries counted zero.
  - **Breaking:** `DehydrateOptions.onDropped` takes the same `HydrationDrop` record as `HydrateOptions.onDropped`, `{ reason, entries, wholePayload }`, called once per reason with `wholePayload: false`, instead of a bare array of entries. Migration: `(entries) => …` becomes `(drop) => …drop.entries…`. `HydrationDrop` and `HydrationDropReporter` gain the reason as a second type parameter, defaulting to `ClientHydrationDropReason`, so the one-argument spellings are unchanged. The development warning for a dropped dehydrate entry now prints the reason's remedy from `hydrationDropMeaning`.

  `@qadi/core`: `DehydrationDropReason` (and so `HydrationDropReason`) gains `"UnencodablePolicy"`; `hydrationDropReasons` has eight values and `hydrationDropMeaning` describes the new one. `qadi_hydration_dropped_total` gains a key. An exhaustive `switch` or `Match` over the reason union needs one more arm.

- b655b3b: An obligation is discharged against the question it answered. **Breaking:** `ObligationHandler` receives one `ObligationDischarge`, `{ question, decision }`, instead of the obligation array. The `question` is the very `Question` the allow was decided, cached and recorded under (subject, policy, resource, action) and the `decision` is the `Allow`, so a handler no longer rebuilds its context from ambient services. Migrate `(obligations) => ...` to `({ decision }) => ...` reading `decision.obligations`; a handler written `() => ...` is unchanged. `ObligationRecord` gains optional `subjectId`, `action` and `resourceId` (the question's identity, never the resource), carried as optional version-2 envelope keys: no new wire version, a record written before them still decodes and re-encodes byte-identically, and a 0.11 reader ignores them. New `resourceIdOf(resource)` is the writer's half of the id rule `hasSignature`'s history read applies. The handler is still called at least once per request, never exactly once; `decision.evaluationId` is per attempt, so key idempotency on your own request id.
- b655b3b: A projected read now decides against the value it projects. New `enforceLoaded` and `enforceProjectedLoaded` run the wrapped effect, evaluate the policy with the value it produced as the resource, and hand over that same value (whole, or projected); `filterProjected` and `filterStreamProjected` project each admitted item by its own decision (`filter` still returns items whole, now stated). **Breaking:** `enforceProjected` no longer accepts `options.resource` (`LoadedEnforceOptions` types it `never`) — it decided on that record and projected whatever the effect returned, so a mismatched pair leaked fields the decision withheld. A policy that reads the resource belongs on `enforceProjectedLoaded`; one that does not keeps `enforceProjected`. The loader runs before the decision on the loaded entry points, so gate it with `enforce(coarse)` first if a caller with no access must not reach it.
- e0365e0: A port's span is projected once, and every read is one body (ARCH-47, ADR-QD-109). A served `qadi.hasSignature` span carried none of the signature attributes the local span carried, because the span projection was stated twice (once for the local read, once on `PortWire`) and the two had drifted. A description now states its span once, and the local and served reads share one body, so they cannot disagree again.

  `@qadi/core`: a served `qadi.hasSignature` span now carries `qadi.meaning`, `qadi.signer_role` and `qadi.matched`, equal to the local span apart from `qadi.interpreter`. A served read whose store _throws_ is now the port's typed error (`Unavailable` on the wire, and the asker's own typed error with a `RemotePortError` cause) instead of a defect. `SignatureQuery` gains optional `meaning` and `signerRole`, the asker's requirement: context for the span and the request key, never a filter, so a store still returns every signature on file whatever they say. The signature request key now covers `subjectId`, `resourceId`, `meaning` and `signerRole` (an absent field is distinct from every present value; the key's text is described with `PortDescription.key`'s `Result` in this release's request-key note), and the wire question gains the two optional strings; an old question still decodes.

  Version skew: a client on this release asking a server on the previous schema is refused `Malformed`, which fails closed as the port's typed error, so upgrade servers with or before clients.

  Not marked **Breaking**: `PortSpanAttributes` gains a fourth type parameter, `pose`, and a `disclose` that takes the request, and `PortWire` loses `spanQuestion` and `spanAnswer` while the `PortWireSpan` type is removed, but every one of these was added after 0.11.0 (ARCH-21 and ARCH-31) and has not been published, so no published consumer is affected. `SignatureQuery` was published and only gains optional fields.

  **Observable change (not Breaking):** a resource-scoped read whose resource has no string id now leaves only the port's own span, carrying the question and the `MissingResourceId` failure, on every scoped port (ARCH-70, ADR-QD-134). The acted and signature reads no longer open a nested `qadi.requireScopedResourceId` span; the relationship read never did. A deployment that queried for that span name will not find it.

- b655b3b: `@qadi/core` exports `PortFixtureData`, `PortFixtures`, `PORT_FIXTURES` and `fixturePortsLayer`: each port's fixture builder as one table closed over `PortName` (a port added to the registry without a row is a compile error), and the one place fixture data becomes an environment. `CustomPredicate`'s fixture is fixed verdicts by name. `@qadi/devtools`' Fixtures simulation builds its ports through it instead of its own copy of the data-to-layer map; behaviour is unchanged (ADR-QD-094, ARCH-42).
- b655b3b: A port's request key now covers every argument the port receives, and two requests share a key exactly when every argument is `Equal.equals` (ADR-QD-094, ARCH-65). `relationshipResolverPort.key` includes the clamped `depth`, and `customPredicatePort.key` includes the resource and the whole subject (roles, permissions, attributes). Devtools' capture and replay no longer answer a depth-1 relationship ask with a depth-3 capture, a custom predicate on one resource with another resource's answer, or a what-if that dropped a role with the answer given to the original subject (a stale allow).

  The key is no longer JSON text. JSON keyed a `Date` like its ISO string, `NaN` and `±Infinity` like `null`, `{ a: undefined }` like `{}`, a `Set` like an array and a `Map` like its entry pairs, and threw on a bigint or a cycle, so a replay or a `replyTable` could answer one question with another's answer. Every port now keys through one kind-tagged, deterministic, stack-safe encoding that agrees with `Equal.equals` (the identity `Question` and `DecisionCache` already used) over primitives, `Date`, `RegExp`, arrays, plain objects, `Set` and `Map`; a subclass of one of those containers keys as its base class. One limit: an object marked `Equal.byReference` keys by its structure, because a replay cannot preserve identity.

  **Breaking:** `PortDescription.key` returns `Result<string, KeyRefusal>` instead of `string`. A request holding a value outside the domain (a cycle, a function, a symbol, a throwing getter, a value that implements `Equal` itself, any other class instance) is refused with a typed `KeyRefusal` (`Circular | Unkeyable | Unreadable`, with the path where it sits) instead of throwing or colliding. Every key's text changes, and `CapturedAnswers` maps key with them; no key was ever persisted or sent on a wire, so nothing needs migrating. Migration: match the `Result` (`Result.match(port.key(args), { onSuccess, onFailure })`) and use the success text as a map key, never the `Result` itself.

  New: `KeyRefusal`, `UnkeyableKind` and `describeKeyRefusal` (one sentence per refusal).

  `replyTable` matches a request by its key's text; a request whose key is refused fails with the port's own typed error (cause: `describeKeyRefusal`) and is never answered from the table, and an entry whose key is refused is left out. `signatureHistoryFromSignatures` fails a refused query with `SignatureHistoryUnavailable` instead of answering an empty list.

  The key text changed again for four ports (ARCH-69, ADR-QD-133): `attributeResolverPort`, `relationshipResolverPort`, `decisionHistoryPort` and `signatureHistoryPort` now key as `canonicalKey` over their wire question, derived by `makePortDescription` rather than listed by hand, so a field the question carries can no longer be left out of the key. `customPredicatePort`'s key is unchanged. The text is in-process only, so nothing needs migrating; `PortDescription`'s type is unchanged.

- aab8757: `PortName` and `PortSpanName` are now declared in their own module, `PortName.ts`, instead of beside the port metrics (ARCH-77). A new type, `PortSpanOf<N>`, names the span port `N`'s read opens, and `PortDescription.span` is now `PortSpanOf<N>`: a port description's `span` must be its own port's, where it was any port's. A description that named another port's span no longer compiles. Nothing at runtime, in a metric key or on the wire changed.
- e0365e0: A port states what it serves, and the pass-through port enumerations are gone (ARCH-53, ADR-QD-114).

  **Breaking (`@qadi/core`):** `mapPorts` is removed. `tabulatePorts(f)` takes the same visitor and returns the same `PortLayers`, because it now has a layer form beside its uniform one; replace `mapPorts(f)` with `tabulatePorts(f)`. `PortLayerVisitor` stays. `mapPorts` was published in 0.10.0.

  `fixturePortsLayer` takes one argument, and `PortFixtures` is now per port `{ answers?, layer? }`: a `layer` wins over `answers`, and neither means the port's fail-closed default. Both were added after 0.11.0 (ARCH-42) and are unreleased, so no published consumer is affected. `@qadi/testing` has no API change: `TestLayerOptions.ports` crosses to core as it is. `@qadi/devtools` has no behaviour change.

  `PortDescription` gains a required `serving` (`PortServingFacet`: the allowlist word, the asked name, and the admit and declare functions), and `PortWire.asked` moves to `serving.asked`. `PortServing` and `PortServingOf` keep their shape and are now declared in `PortServing.ts`, with the same `@qadi/core` import; `PortServingFacet` is new. A hand-built description (rare, because the registry is closed) states `serving`. These were added after 0.11.0 by ARCH-31 and are unreleased, so they are not marked breaking: no published release carries the shapes they change.

  A port also states the request each policy leaf asks it (ARCH-70, ADR-QD-134): `PortDescription.asks`, a `LeafRequests<P>` with one `(leaf, site) => request` per policy tag the port reads, where `site` is a `ReadSite` (the subject asking and the resource asked about). Every read builds its request through it and `servingFor` reads the name a leaf asks from the same request, so the facet keeps no leaf map of its own. `ServedLeaves` (unreleased, from this changeset's `PortServingFacet`) is replaced by `LeafRequests`; `ReadSite`, `LeafOf` and `AskedOf` are new.

  **Breaking (`@qadi/core`):** `PortDescription` takes the request as far as a site supplies it as a type parameter (`P`, defaulting to `Args`) and an exact `Asks`, and requires `asks`. A hand-built description (rare, because the registry is closed) must state `asks`. `PortDescription` shipped in 0.10.0, so this one is marked breaking.

- b655b3b: **Breaking.** A port's description now states its span's attributes, and `@qadi/devtools` reads them from there. `PortDescription` gains a required `attributes` field (a question annotated before the call, an answer annotated after it, and `disclose`) and a seventh, defaulted type parameter; this only affects code that constructs a description, which the closed registry leaves to tests. `@qadi/core` adds `decodePortSpan`, `PortSpanAttributes`, `PortSpanAttributesLike`, `PortSpanRow`, `PortSpanRowOf`, `SpanOf`, `SpanValue`, `SpanFields`, `SpanKey`, `SpanStruct`, `SpanType`, `PortInterpreter` and `SignatureAnswer`. Every span field is a string, a number or a boolean, so a field that could hold a resolved attribute's value does not compile (INV-QD-044), and the sentinel search now also runs under `toPredicate`. The wire is unchanged.

  `@qadi/devtools`: a decoded port row now carries `attempts` (the per-call count a retrying wrapper wrote and nothing read), and a signature row its `scope` and `resourceId`; the Services panel shows both. A field outside its closed union (`scope`, a history or relationship answer) now reads as absent, and a row's optional fields are absent rather than `undefined`. `PortCallOf` and `WiredServiceName` are added. `wiringReport`'s five port rows are the registry's, in its order (`AttributeResolver`, `DecisionHistory`, `RelationshipResolver`, `CustomPredicate`, `SignatureHistory`, then `EvaluationId`, `CurrentSubject`, `DecisionCache`, `DecisionSink`), so the Services cards reorder; `PortReport.port` is a closed union and `PortReport` gains `defaulted`, which says a port is its description's fail-closed default or a wrapper around it. The card says `defaulted — <name>` in the warning tone for such a port, and `if defaulted: …` for a wired one (ADR-QD-094 and ADR-QD-051 amendments).

- b655b3b: **Breaking:** `DecisionCacheKey` is replaced by `Question` (`DecisionCacheShape.getOrCompute(question, compute)`). Adds `Question`, `QuestionOptions` and `questionOf`; `EvaluateOptions` now extends `QuestionOptions`. **Fix:** `createGuardHealthCheck` no longer reports healthy from a cached answer when a `DecisionCache` is wired; it now asks the ports every time, records nothing to a `DecisionSink`, counts no decision metrics, and requires only `CurrentSubject` and the ports. Its span carries `qadi.healthy` and `qadi.error_tag` in place of the `qadi.evaluate` child span (ADR-QD-100).
- 965ff14: **New:** `roleWalk(role)` and `RoleStep` return the role walk: every role reachable from a role, once, in the order that decides which inheritance path wins. Each step is a `Visit` or a `Revisit`. Roles are told apart by object identity, not by name. Parents are visited in `inherits` order, and the first path to reach a role wins. An edge into a role already visited is a `Revisit` whose `first` is the index of that role's `Visit`, and its subtree is not walked again. The walk is iterative, so a 20,000-deep chain does not overflow the stack. Like the walkers it replaces, it skips holes in a sparse `inherits` array.

  `flattenPermissions`, `flattenAll`, `roleNames`, `permissionProvenance` and `fromRoles` now read this one walk instead of separate copies of it. Their results are unchanged. `fromRoles` walks all its roles in one pass: about two to three times faster when the roles share ancestors.

  The sets that `flattenPermissions`, `flattenAll`, `roleNames` and `fromRoles` return now fill in walk order, the order `permissionProvenance` reports. Before, they filled in the order of an internal stack. No spec defines that order, so do not rely on it. Compare sets by membership.

- c392315: One evaluation environment, built in one place. `evaluationEnvironment(options)` assembles it from already-built ports, an id prefix, a clock layer and a required `shadow`: `"none"` keeps an outer decision sink and cache in effect, `"sinkAndCache"` installs a discarding sink and a private cache per build.

  - New exports: `evaluationEnvironment`, `EvaluationEnvironmentOptions`, `EvaluationShadowing` and the type-only `EvaluationClock` (`"live" | "deterministic"`), the clock word `@qadi/testing` and `@qadi/devtools` each map to a layer.
  - No existing export changes.

- b655b3b: **Breaking, for the streamed subject-set review.** `decideSubjectsStream` and `filterSubjectsStream` no longer fail the stream at the first `EvaluationError` (which left every later subject unevaluated and the consumer unable to tell which one broke). They report per element, as `decideSubjects`/`filterSubjects` already did: `decideSubjectsStream` emits a `SubjectOutcome` (`SubjectDecided { subject, decision }` or `SubjectFailed { subject, error }`) and `filterSubjectsStream` a `FilteredSubjectOutcome` (`SubjectAllowed { subject }` or `SubjectFailed { subject, error }`; a denied subject is absent, a failed one never is). Their error channel is the input stream's own. Migration: handle `SubjectFailed` (or match on `_tag`), and read `outcome.subject` / `outcome.decision` instead of the old bare `AuthSubject` / `SubjectDecision`. New `decideSubject(policy, subject, options)` is the one per-subject step all three forms fold over. `Qadi.filter`/`filterStream` are unchanged. `EvaluateOptions.concurrency` is documented as applying inside each subject's own composite, never across subjects.
- b655b3b: `renderTrace` and `diffTraces` no longer overflow the stack on a trace evaluated under a large `maxDepth`: a decision that evaluated fine used to turn into a raw `RangeError` when its trace was rendered or diffed (about 1,483 and 2,186 levels). `renderTrace` caps indentation at the new `RenderTraceOptions.indentLimit` (default 64, the default `maxDepth`): a line deeper than that keeps 64 levels of indent and is prefixed `(depth N) `, so rendering changes only for a trace deeper than 64 levels, and `indentLimit: Infinity` restores the old format. `@qadi/core` adds `foldTrace` and `TraceCases` (the stack-safe, case-wise walk for a caller-held trace), `foldAligned` and `AlignedNode` (an explanation folded with the trace of one evaluation, once per position, so a subtree shared by identity keeps its own trace and key) and `tracePathKey` (a `TracePath`'s `"$.0.2"` address). `@qadi/devtools` adds `describeTracePath`; `inspect` is now an adapter over `foldAligned`, its output is unchanged, and the package no longer carries a copy of the fold loop (ADR-QD-101).
- c392315: **Breaking.** Untrusted JSON is decoded through one module, `untrustedDecoder`, and the names that let a caller assemble that decode by hand are gone.

  - `PolicyFromJson` is removed. Decode policy text with `fromJson` and a parsed value with `fromJsonValue`.
  - `UNTRUSTED_DECODE_OPTIONS` is removed (it was exported from `Policy.ts` in 0.11.0, so it is a released name), and `exceedsJsonDepth` is no longer exported. To decode untrusted input, build `untrustedDecoder(schema, options?)` once at module scope: its `decode` (a parsed value) and `decodeText` (JSON text) return a `Result` that fails with an `UntrustedRefusal` (`NotJson`, `TooDeep` or `Malformed`), after the depth guard and before any strict decode.
  - `fromJson` refuses text that is not JSON as the new `PolicyNotJson` (`ACL021`), where it was a `SchemaError`. Its error channel is `PolicyNotJson | PolicyDecodeTooDeep | SchemaError`; `fromJsonValue` is unchanged.
  - `MAX_DECODE_DEPTH` keeps its value (256) and its export; it is now declared in `UntrustedDecode.ts`, not `Policy.ts`.
  - `ClientHydrationDropReason` and `hydrationDropReasons` gain `PayloadTooDeep`, so `qadi_hydration_dropped_total` has a ninth series, preregistered at zero.
  - New exports: `untrustedDecoder`, `UntrustedRefusal`, `UntrustedValueRefusal`, `UntrustedDecoder`, `UntrustedDecoderOptions` and `UnwalkedKey`.

  Migration: replace `Schema.decodeUnknown*(PolicyFromJson, …)` with `fromJson(text)`; replace a hand-built `exceedsJsonDepth` plus strict decode with `untrustedDecoder(schema).decode`; add a `PolicyNotJson` arm to any `catchTag` or exhaustive match on `fromJson`'s failure; add `PayloadTooDeep` to any exhaustive match on a hydration drop reason.

### Patch Changes

- b655b3b: `DecisionCache.getOrCompute` no longer computes a key twice when a fiber is preempted between its hit check and its claim while the key's owner finishes. The hit check, the join and the claim are now one synchronous step. Before, the key was appended to the FIFO insertion order twice, so a later eviction removed a freshly recomputed entry and `capacity` was violated in spirit. Reproduced under a lowered `MaxOpsBeforeYield`; not observed at the default budget.

  `DecisionCache` no longer hands an interruption to a request that was never cancelled (#64). When every caller waiting on a shared computation had gone and a port was holding that computation in an uninterruptible region, a new request for the same question could join it and receive the interruption meant for the callers who left. A computation everyone has left is now dropped in the same step, so a new request starts its own, and the dropped computation's result is never cached. The last caller to leave still waits for the port's uninterruptible region to end, as before.

- b655b3b: Internal: the record wire's vocabulary (`EncodeRefusal`, `DecodeRefusal`, `OpaqueKind`, `UnrepresentableKind`, `WirePath`, `SinkRecordTag`, `WireVersion`, `WIRE_VERSIONS` and the readings of an `EncodeRefusal`) is declared in its own module instead of `Errors.ts`; no export changed (ADR-QD-102).
- c392315: `EvaluateOptions` is now declared beside `QuestionOptions` (in `Question.ts`), and `EvaluationServices` and `StandingEvaluationServices` in their own type-only module. Their names and shapes are unchanged and all three are still exported from `@qadi/core`, so no code needs to change.
- e9c7afc: `renderExplanation` no longer throws on a policy built in code whose `fieldStrategy` or `combining` is outside its closed union (an unknown string, a key `Object.prototype` supplies such as `"toString"`, or `""`). It names the value verbatim and says what the evaluator does with it — an `allOf`/`anyOf` exposes no fields and is evaluated fail-closed, a rule table is walked under `DenyOverrides` — including for an empty or one-part composite, which used to render its part's fields though none are granted. `@qadi/devtools`' `inspect` marks such a value "(outside the union, evaluated fail-closed)" instead of showing it bare (ADR-QD-092, amended 2026-10-06).
- 965ff14: `explain()` no longer renders a `hasSignature` check with `scope: "Any"` as "for anything". A signature's `"Any"` reads only the signatures on file with no resource, never one recorded for a document, unlike `hasActed`'s "any resource": the detail now reads "on file subject-wide, not for a resource". `signatureHistoryFromSignatures` groups its rows by the requirement-free `(subjectId, resourceId)` pair, so a query that carries a `meaning` or `signerRole` reads the same rows as one that does not.
- c392315: `qadi_port_calls_total`'s description now names the evaluator rather than `Evaluate.ts`, and points at `qadi_predicate_port_calls_total` for `toPredicate`'s calls: the old text named a module that calls no port and an interpreter function that no longer exists. A metric's registry key includes its description (ADR-QD-052), so this is a new registry entry. A reader that reads through the `portCallsTotal` export, the only supported way (ADR-QD-123), is unaffected; a dashboard that matched the old description text must match the new one.
- b655b3b: Retention no longer deletes on an impossible age. `getPurgeableEntries` selected every row for `at = -Infinity` (a stored `-1e400`), `now = +Infinity` or a negative `maxAgeMs`; a row is now purgeable only with a finite `at` and `now`, `maxAgeMs >= 0` and `now - at > maxAgeMs`. New `planRetention(entries, policy, now)` returns `Result<RetentionPlan, RetentionInputInvalid>` (`{ retained, purged, undated }`; a non-finite `at` is retained and `undated`), and the two older functions project it (on a refusal they purge nothing). `decodeAuditEntry` and `decodeSinkRecord` now refuse, as `Malformed`, a non-finite `at` (a stored `1e400`) and a non-integer `sequenceNumber`: values no encoder ever emitted, so no wire version bump.
- c392315: `DecisionCache.clear` behaves as before: a computation still in flight when it runs never puts its answer back into the emptied cache, an ask made after it computes afresh, and requests already waiting on that computation still get their answer. The rule now lives in the internal single-flight module rather than in the cache.
- aab8757: A sink record's fields are stated once (ARCH-71, ADR-QD-135). `DecisionRecord` and `ObligationRecord` listed their fields in five places (the class, the version-2 wire struct, `project`, `rebuild` and its hand re-application of the id brands), and a field dropped from `project` or `rebuild` compiled. Each record's fields are now one `Schema.Struct` in a package-private module; the record class's type and the wire struct both derive from it, so `encodeSinkRecord` only adds `version` and `decodeSinkRecord` only strips it. `failedRecord` and `decidedRecord` (internal) are one `decisionRecordFor`, and `SinkRecordTag` is derived from the record tags.

  The wire is unchanged: the version-2 bytes are identical, no version moved, and no exported name was added or removed. `DecisionRecord`, `ObligationRecord`, `ObligationOutcome` and `CacheOutcome` keep their names, modules and types.

  One thing a sink can see: a `DecisionRecord` that `evaluate` emits now omits an absent `resource`, `action` or `cache` instead of carrying it as an `undefined`-valued own key (`ObligationRecord` already did). `record.action` still reads `undefined`; only `Object.hasOwn(record, "action")`, key enumeration, or `Equal.equals` against a record built with an explicit `undefined` can tell. A record `evaluate` emits is now `Equal` to its own round trip through `decodeSinkRecord`.

  A small record's `encodeSinkRecord` is 5 to 10 percent slower (0.2 to 0.4 us), from spreading the record in the projection; evaluation and large-policy encodes do not move.

- e0365e0: Internal: each sink record is projected from its question in one module (`SinkEmit.ts`'s `obligationRecordFor` joins the decision record's projections, so `Qadi.ts` builds no record), and the JSON encode-refusal vocabulary (`EncodeRefusal`, `OpaqueKind`, `UnrepresentableKind`, `WirePath`, `encodeRefusalPath`, `encodeRefusalAnnotations`, `EncodeRefusalAnnotations`, `describeEncodeRefusal`) is declared in its own leaf rather than the sink wire's module, so the remote port wire no longer depends on it. No export, record byte or refusal sentence changed (ARCH-54, ADR-QD-116).
- b655b3b: `toPredicate` and `evaluate` share one admission (the depth gate, what a matcher sees, and the `maxDepth` default), and `PredicateOptions` is now derived from `QuestionOptions` (`Omit<QuestionOptions, "resource">`, structurally unchanged), so an option that changes `evaluate`'s answer reaches translation by type instead of being silently ignored by it (INV-QD-037, ADR-QD-100 amendment).

## 0.11.0

### Minor Changes

- 9d9f249: One wire format: this release reads and writes only the formats 0.10 writes — record wire version 2, `{ environment, record }` stream envelopes, and `version: 2` hydration payloads. Every older format is refused, and each refusal is reported with its own reason (ADR-QD-096, ADR-QD-097 and ADR-QD-078, amended 2026-10-06; INV-QD-099 retired).

  **Migration — read this first. Audit rows written before 0.10 (wire version 1, no `version` key) are no longer readable. Before upgrading anything that reads an audit store, re-encode every pre-0.10 row as version 2 with 0.10.x: read it with `decodeAuditEntry` and write it back with `encodeAuditEntry` from `@qadi/audit@0.10`, which reads version 1 and writes version 2. A row that is not migrated is refused by this release as `UnsupportedVersion` with `version: undefined`. It is reported, never skipped, never upgraded.** A peer on 0.9 or earlier, such as a forwarding sender or a `/__decisions` server, writes version-1 records and bare frames. **It must upgrade (0.10 or later is enough). There is no compatibility path.** A deployment that is entirely on 0.10 has nothing else to migrate. The website's "Upgrading to 0.11" page has the full guide.

  - **Breaking (`@qadi/core`):** `decodeSinkRecord`/`decodeSinkRecordString` read wire version 2 only. A record with no `version` (a pre-0.10, version-1 record), or with any version other than 2, is refused as `DecodeRefusal.UnsupportedVersion`. `version` is `undefined` when absent. The record is never upgraded and never given a sentinel subject or an outcome. The pre-0.5 `failed.code` tolerance went with the version-1 reader. A JSON value that is not an object is still `Malformed`. `SinkRecordJson` is now the version-2 encoded type alone, not a union of versions. `WireVersion` narrows to `2` and `WIRE_VERSIONS` to `[2]`; both stay exported, because `UnsupportedVersion.supported` reports them.
  - **Breaking (`@qadi/core`):** `DecodeStoredRecordOptions` is removed, along with its deprecated `legacyEnvironment` (scheduled for removal when it shipped). `decodeStoredRecord` and `decodeStoredRecordString` take no options, and a bare record (what a server older than 0.10 sends) is refused as `Malformed`.
  - **Breaking (`@qadi/audit`):** `AuditEntry.record` is version-2 bytes only. A store adapter no longer needs to narrow on `"version" in entry.record`. `decodeAuditEntry` refuses a pre-0.10 row as `UnsupportedVersion` (see the migration above). `AuditArchive`'s `archiveVersion` stays `"1"`, and an archive bundled before 0.10 is migrated entry by entry.
  - **Breaking (`@qadi/devtools`):** `sourceFromEventSource` loses `legacyEnvironment`. A bare frame is reported as `"not-a-record"`, and a version-1 record as `"unsupported-version"`. A `message` frame that arrives before `synced` no longer ends the prelude wait as a sign of an "older server". Every server since 0.10 sends the prelude first, so such a frame is delivered live. `syncTimeout` still bounds the wait for a server whose prelude has not arrived, which leaves the backlog absent.
  - **Breaking (`@qadi/react`):** `hydrateDecisions` reads `version: 2` payloads only, as scheduled when 0.10 deprecated the older reader. A payload with no `version` (the format 0.9 and earlier wrote) is dropped whole as `UnsupportedPayloadVersion`, counted and reported like any other unsupported version, and the client re-decides those questions. `DehydratedDecisionsV1`, `DehydratedEntryV1` and `DehydratedPayload` are removed. `hydrateDecisions` and `QadiAtoms.hydrate` take `DehydratedDecisions`.

## 0.10.0

### Minor Changes

- 1fd8700: `toPredicate` now reads its ports the way `evaluate` does, and stops asking where `evaluate` stops (ADR-QD-077, INV-QD-058). This is a behaviour change; every change is in the fail-safe direction (an error, never a widening — INV-QD-018 is unchanged).

  - A port that **dies** during `toPredicate` (throws, `Effect.die`) now fails with that port's own typed error — `AttributeResolveError` or `DecisionHistoryUnavailable` — instead of surfacing as an untyped defect, so `Effect.retry` and `Effect.catchTag` around `toPredicate` see it, exactly as they do around `evaluate`.
  - Translation now **stops asking ports** where `evaluate` does: an `allOf` at its first constant denial, an `anyOf` (under `fieldStrategy: "First"`) at its first constant allow, a rule table at the rule nothing later can override. A policy that previously failed because a port behind an already-decisive constant failed may now succeed. It never admits differently.
  - A **refusal now wins over a port failure** in the same tree: `PolicyNotTranslatable` and `PolicyTooDeep` are decided from the tree alone, before any port is asked, so `allOf([hasAttribute(…), hasCustom(…)])` refuses with `HasCustom` rather than surfacing the attribute store's error first, and a policy refuses for every subject or for none. `MissingAction` is still raised when translation reaches the node that needs an action.
  - New metric `predicatePortCallsTotal` (`qadi_predicate_port_calls_total`, keyed by the new closed `PredicatePortName`) counts `toPredicate`'s port calls. `portCallsTotal` keeps counting the evaluator's only, with its description unchanged.
  - Port spans (`qadi.attribute`, `qadi.acted`, …) gain a `qadi.interpreter` annotation, `"evaluate"` or `"toPredicate"`, and `toPredicate`'s reads now emit them. A test asserting an exact span attribute set must include the new key.
  - `@qadi/devtools`: `PortCall` gains `interpreter` and `PortActivity` gains `translationCalls`, so the Services screen tells a translation's reads from an evaluation's. `PortActivity.translationCalls` is a required field — a hand-built `PortActivity` needs it.

- 1fd8700: Policy, `Explanation` and `Matcher` walkers now fold through one stack-safe seam, and nesting depth is a property of the policy rather than of who is asking (ADR-QD-090, INV-QD-037, INV-QD-090). **Breaking, in the fail-safe direction** — a policy that used to evaluate can now be refused, never the other way round:

  - **`evaluate` rejects an over-deep policy before visiting any node.** A policy deeper than `maxDepth` now fails with `PolicyTooDeep` whichever subject asks and whatever its branches would have short-circuited past. Before, `anyOf([hasRole("editor"), deepChain])` with `maxDepth: 1` evaluated for an editor (the first child allowed, so the deep branch was never reached) and failed for everyone else. `policyDepth(p) <= n` now holds _exactly when_ `evaluate(p, { maxDepth: n })` does not raise `PolicyTooDeep`; INV-QD-037 said so but only the forward direction was true. A caller whose policy sits near the bound and relied on short-circuiting must raise `maxDepth`.
  - **Matcher nesting counts toward `maxDepth`.** A `HasAttribute` or `HasResourceAttribute` leaf contributes the nesting of its matcher, so `policyDepth(hasAttribute("tags", someMatch(eq(…))))` goes from `0` to `1`. This bounds `evaluateMatcher`'s native recursion, which a 5,000-deep in-memory matcher used to overflow as a defect. A policy near `maxDepth` that nests matchers may need a larger one.
  - **`toPredicate` reports `PolicyTooDeep` before the fields refusal.** A policy that is both too deep and field-restricting is now always `PolicyTooDeep`; it used to be `PolicyNotTranslatable` or `PolicyTooDeep` depending on child order.
  - **No `maxDepth` a caller supplies can turn a decision into a defect.** `evaluate(labeled^5000(…), { maxDepth: Infinity })` used to fail with a `Die` carrying a `RangeError`; `Not`, `Obliged` and `Labeled` now build their child lazily, and `toPredicate`'s refusal pass and translation are stack-safe too.
  - **Every pure walk over a caller-held tree is stack-safe.** `renderExplanation(explain(not^n(…)))` overflowed at about n = 734, `referencesAction`/`referencesResource` and `explain` over a deep matcher had no guard, and `@qadi/devtools`' `inspect` (about 1,759 levels), `remedyEdits`/`sweepPlan`/`whatIf` (about 2,000, 256 for `rules`) and `satisfyingValue` recursed natively. All now complete at 100,000 levels and 250,000 children.
  - **A cyclic policy throws instead of hanging.** Only in-process mutation can build one.
  - New exports: `foldPolicy`, `fieldsOf`, `POLICY_TAGS` (`Policy.ts`), `foldExplanation` (`Explanation.ts`), `foldMatcher`, `matcherDepth` (`Matcher.ts`). `POLICY_TAGS` is derived from the schema union and replaces two hand-written copies; `fieldsOf` is the node's own `fields` restriction. `TreeFold.ts`'s `foldTree` is reachable only as the `@qadi/core/TreeFold` subpath, deliberately not in the barrel.

- 1fd8700: The enforcement-error class table moves into `@qadi/core`, and `@qadi/http` derives every status, wire schema and middleware error list from one table (ADR-QD-081, INV-QD-060, BEH-QD-270). HTTP bodies and statuses are unchanged for callers.

  **Breaking for `@qadi/http` importers.** Each name has one home, with no re-export shim:

  - `ENFORCEMENT_ERROR_TAGS`, `EnforcementErrorClass` and `classifyEnforcementError` are no longer exported by `@qadi/http`. Import them from `@qadi/core`.
  - `DENIAL_STATUS` is removed. Use `HTTP_STATUS_BY_CLASS.denied` (or `HTTP_STATUS_BY_CLASS[classifyEnforcementError(error)]`).

  New in `@qadi/core`: `ENFORCEMENT_ERROR_CLASSES` (a total, tag-keyed class table beside `ERROR_CODES`), `classifyEnforcementError`, `ENFORCEMENT_ERROR_TAGS`, `ENFORCEMENT_DENIAL_TAGS`, `EnforcementErrorClass`, `EnforcementErrorClassTable`, `EnforcementErrorTagOf`, `EnforcementDenial`, and `StandingEvaluationServices` (`Exclude<EvaluationServices, CurrentSubject>`, the services a runtime holds while the subject travels per call). `EnforcementError` is now declared in `Errors.ts`; the package barrel is unchanged.

  New in `@qadi/http`: `HTTP_STATUS_BY_CLASS`, `ENFORCEMENT_ERROR_WIRE` (one entry per tag: class, derived status, `httpApiStatus` schema, typed redacting projection), `projectHttpEnforcementFailure`, `HTTP_ENFORCEMENT_TAGS`, `HTTP_ENFORCEMENT_ERROR_SCHEMAS`, `HttpEnforcementFailure`, `HttpEnforcementTag`, `EnforcementErrorWire`, `EnforcementErrorWireTable` and `logSubjectExtractionFailed`. The `*Response` and `*Refused` schemas keep their names as views onto the table.

  Adding an enforcement error is now one entry in each of two tables, and every omission is a compile error. The bare route and `RequirePermission` can no longer disagree about a tag's status. `RequirePermissionLive` projects all twelve tags in-channel instead of hand-catching three. The generated OpenAPI document declares its error responses in the same order as before.

  The Next.js example's publish action no longer misreports an unmet obligation as an outage, and no longer lets `CustomPredicateError` or `SignatureHistoryUnavailable` escape as a rejected Promise.

- 1fd8700: Each evaluation port is described once, and its wrappers, fail-closed default, test doubles and environment are derived from that description (ADR-QD-094, INV-QD-095).

  - **Every port has the full wrapper set.** `decisionHistoryRetrying`, `decisionHistoryBounded`, `decisionHistoryTimingOut`, `signatureHistoryRetrying`, `signatureHistoryBounded`, `signatureHistoryTimingOut` and `customPredicateTimingOut` are new, so a hung history or signature store no longer holds an evaluation open with no deadline. Every retrying wrapper annotates `qadi.attempts` on the caller's span. Each wrapper's retry now re-invokes the port's method on every attempt rather than re-running the effect the first call returned.
  - **Port descriptions.** `attributeResolverPort`, `relationshipResolverPort`, `customPredicatePort`, `decisionHistoryPort` and `signatureHistoryPort` state each port's name, method, span, typed-error constructors, request key and fail-closed answer. New types `PortDescription`, `PortShape`, `PortReply`, `PortScript`, `PortSpanName`.
  - **Doubles.** `scriptedPort` answers, fails with the port's own error, dies or throws per request, and falls back to the fail-closed answer; `recordingPort` records a real port's requests without absorbing failures; `replyTable` keys a script by the port's request key. Each logs requests as typed tuples.
  - **Registry and environments.** `PortTypes`, `PORTS`, `PortServices`, `PortLayers`, `PortOverrides`, `DescriptionOf` and the `ServiceOf`/`ShapeOf`/`ArgsOf`/`AnswerOf`/`ErrorOf` helpers; `portsLayer(overrides)` gives every port its fail-closed default unless named, and order no longer matters (overriding by merging after `EvaluationServicesNone` used to keep the default when the override came first); `mapPorts`, `mergePorts`, `decoratePorts`, `forEveryPort`, `tabulatePorts`. `EvaluationServices` is now `CurrentSubject | EvaluationId | PortServices`, the same union as before.
  - **Breaking (`@qadi/core`):** `RetryingPortName` and `TimingOutPortName` are removed; use `PortName`. `qadi_port_retries_total` and `qadi_port_timeouts_total` now preregister all five ports. Their descriptions are unchanged, so no metric registry key moved. `@qadi/core/RetryingLayer` is gone; its helpers live in `@qadi/core/PortDerivation`.
  - **Breaking (`@qadi/testing`):** `failingAttributeResolver`, `failingRelationshipResolver`, `failingDecisionHistory`, `failingCustomPredicate`, `failingSignatureHistory`, `recordingAttributeResolver`, `recordingCustomPredicate`, `recordingSignatureHistory`, `edgeRelationshipResolver`, `eventDecisionHistory`, `CallRecorder`/`makeCallRecorder` and the `SignatureInput` re-export are removed. Use `scriptedPort(<port>Port, () => PortReply.fail(cause)).layer` for a failing port and `recordingPort(<port>Port, layer)` for a recording one. `TestLayerOptions`' `attributeResolver`/`relationshipResolver`/`decisionHistory`/`customPredicate`/`signatureHistory` become one `ports` option keyed by port name (`{ ports: { AttributeResolver: layer } }`), which wins over the matching data option. The `attributes`/`relationships`/`history`/`signatures` options now build core's fixtures, so the implementation names a wiring panel shows for them change (`attributeResolverFromRecord`, …). `qadiReviewLayer` is typed `Layer<StandingEvaluationServices>`, the same set as before.
  - **Breaking (`@qadi/devtools`):** `CapturedAnswers` is keyed by port name (`AttributeResolver`, `RelationshipResolver`, `DecisionHistory`, `CustomPredicate`, `SignatureHistory`) instead of `attributes`/`relationships`/`history`/`custom`/`signatures`; `attributeKey`, `relationshipKey`, `historyKey`, `customPredicateKey` and `signatureHistoryKey` are removed, so use each port description's `key`. Capture and replay keys are unchanged. `PortActivity` gains a required `timeouts` field read from `qadi_port_timeouts_total`, and the Services screen shows it.

- 1fd8700: One decision log replaces the ring, the feed and their pairing: a process's sink, its backlog and its live stream in one value, with every retained record reaching a reader exactly once (ADR-QD-097, INV-QD-100).

  **Rollout.** `/__decisions` frames are now `{ environment, record }` envelopes. A devtools panel older than this release reads every frame from a newer server as `not-a-record` (reported through `onMalformed`, never shown mislabelled): upgrade the panel with the server. A newer panel reading an older server's bare frames labels them with `legacyEnvironment` when given, and reports them otherwise.

  - **`@qadi/core` — `makeDecisionLog({ environment, capacity? })`** returns a `DecisionLog`: `layer` (the `DecisionSink`), `ingest`, `snapshot`, `clear`, a scoped `read` (`{ backlog, live }`) and `readEntries(after?)` (each record with its `LogCursor`). One `capacity` (default `DEFAULT_LOG_CAPACITY = 500`, a positive integer — zero is refused) bounds the backlog and a reader's lag. `ingest` reaches live readers as well as the backlog, which is what makes an aggregator's `Edge` record visible to a reader already watching. A record made while a reader connects is never lost or repeated; the documented ring + feed recipe lost every such record.
  - **`@qadi/core` — the stored-record envelope.** `StoredRecordJson`, `encodeStoredRecord`/`encodeStoredRecordString` and `decodeStoredRecord`/`decodeStoredRecordString` (with `DecodeStoredRecordOptions.legacyEnvironment`, deprecated, kept for one minor) carry the producer's environment beside the unchanged record wire. Also new: `storedRecordOrder` (the one order a stored record is read in), `LogCursor`, `LogEntry`, `DecisionLogEntries`, `formatLogCursor`, `parseLogCursor`, `DecisionLogRead`, `DecisionLogReader`. `Stamped`, `StoredRecord`, `StoredDecisionRecord`, `StoredObligationRecord` and `stampRecord` now live in `DecisionRecord.ts`; their import from `@qadi/core` is unchanged.
  - **Breaking (`@qadi/core`):** `decisionSinkRing`, `decisionSinkFeed`, `DEFAULT_RING_CAPACITY` and `DEFAULT_FEED_CAPACITY` are removed.

    ```ts
    // before
    const ring = decisionSinkRing({ environment: "Server", capacity: 500 });
    const feed = Effect.runSync(decisionSinkFeed({ capacity: 256, replay: 32 }));
    const sink = decisionSinkAll([ring.layer, feed.layer]);
    // after
    const log = Effect.runSync(makeDecisionLog({ environment: "Server", capacity: 500 }));
    const sink = log.layer; // ring.snapshot → log.snapshot, ring.ingest → log.ingest
    ```

  - **Breaking (`@qadi/http`):** `decisionStreamRoute(permission, policy, log, options?)` takes a `DecisionLogReader` (a `DecisionLog`), not a `Stream`: `decisionStreamRoute(p, policy, feed.stream)` becomes `decisionStreamRoute(p, policy, log)`. Each connection receives the log's backlog as `event: backlog` frames, one `event: synced` frame (`{"backlog":n}`, `DecisionStreamSynced`), then live frames; every record frame carries its cursor as its SSE `id`, and a reconnect's `Last-Event-ID` from the same log is sent only what it missed. `frame(event, cursor?)` and `decisionFrames(entries, options?)` change signature accordingly; `DecisionFrameEvent` and `syncedFrame` are new.
  - **`@qadi/http` — `decisionBacklogRoute(permission, policy, log, options?)`** serves the backlog as a JSON array of envelopes at `/__decisions/backlog`, guarded with no unguarded variant and listed by `/__permissions`.
  - **Breaking (`@qadi/devtools`):** a `Source` is one scoped `read` — `{ read: Effect<SourceRead, never, Scope> }` with `SourceRead = { backlog?, live }` — so the past and the future are handed over together. A `DecisionLog` is a `Source` as it is, and `sourceFromFeed` is removed: `sourceFromFeed({ stream, environment, backlog })` becomes the log itself. `sourceFromEventSource` loses `environment` (each frame names its producer), gains `legacyEnvironment` (deprecated) and `syncTimeout` (default two seconds), reads the server's prelude as its backlog, and its `DecisionEventSource` registers `onEvent` per `DecisionEventName` (`"backlog" | "synced" | "message"`) instead of `onMessage`. A hand-built `Source` (`{ backlog: Effect, live }`) becomes `{ read: Effect.succeed({ backlog, live }) }`. `DEFAULT_TIMELINE_CAPACITY` is `DEFAULT_LOG_CAPACITY`.

- 1fd8700: `@qadi/audit`: the circuit breaker's half-open probe protocol now lives inside `CircuitBreaker.withPermit`, and three defects found while moving it are fixed.

  **Fixes.** A probe interrupted while `stage()` was in flight used to hold its claim until the half-open age-out, doubling recovery time to twice `resetTimeoutMs`; the claim is now released on every exit from the moment it is taken. A write failure settling on an already-`Open` breaker no longer re-announces an `Open` transition (over-counting `qadi_audit_circuit_breaker_transitions_total`) or restarts the open window. A write's outcome now counts only toward the window that admitted it, so a late failure from before a trip cannot reopen a newer half-open window. Comments and BEH-QD-251 no longer claim that a caller's interruption of a write reaches the breaker; it is not a store failure.

  **Breaking, for `@qadi/audit/CircuitBreaker` subpath imports only.** The `CircuitBreaker` interface is now `status` plus `withPermit`; `recordSuccess`, `recordFailure`, `claimProbe` and `releaseProbe` are no longer members. `Permit`, `Admitted` and `Refused` are new exports. `@qadi/audit`'s barrel and `AuditDecisionSinkLive` behave as before.

- 1fd8700: Fix `toPredicate` admitting non-finite rows the evaluator denies, and give comparison semantics one owner (breaking for hand-built `RenderRules`).

  `evaluatePredicate`'s `Gte`/`Lt` checked only the bound for finiteness, so `toPredicate(hasResourceAttribute("level", gte(3)))` admitted a row whose `level` is `Infinity`, and `lt(3)` a `-Infinity` row, while `evaluate` denied both: a filter wider than the policy. Both operands are now checked.

  What `Eq`, `Neq`, `Gte`, `Lt`, membership and dominance mean now lives in one internal module (`@qadi/core/Compare`) that the evaluator, `evaluatePredicate`, the renderable classifier and the denial reason all read, so the two interpreters' leaves cannot drift apart again.

  - New `judgeMatcher(matcher, value, context)` returns a `Verdict`: `"Held" | "NotHeld" | "ValueAbsent" | "ReferenceAbsent" | "Incomparable"`. `evaluateMatcher` is unchanged and equals `judgeMatcher(...) === "Held"`.
  - Denial reasons: an `eq`/`dominates` against a reference that resolves to nothing now reads `has no reference value to compare against` (only `neq` did), and a value the matcher cannot compare (`Infinity` or `"5"` under `gte(3)`) reads `is not a value this matcher can compare` instead of `did not match`.
  - `inArray([undefined])` no longer matches an absent value. An absent value now satisfies no matcher.
  - `RenderRules` gains two required fields, `finiteness: ColumnFiniteness` and `finiteExclusion: FiniteExclusion`, and a `Range` node gains `finiteGuard: FiniteGuard`. `RenderRefusal` gains `"NonFiniteColumn"`. Code that builds `RenderRules` by hand, or matches `RenderRefusal` exhaustively, must add them.

- 1fd8700: Give each field strategy's meaning one owner, export `mergeFields`, and fix three ways a policy built in code failed open.

  What `Intersection`, `Union` and `First` mean — the merge, and the facts the short-circuit rule and `simplify` lean on — now lives in one internal module (`@qadi/core/FieldLattice`), with a fail-closed answer for any value outside the union. `intersectFields`, `unionFields` and `VisibleFields` still resolve from `@qadi/core` and `@qadi/core/Decision`.

  - New export `mergeFields(strategy, sets)`: the evaluator's own merge of allowing children's field sets. It never grants a field no input granted, returns `undefined` (every field) for no inputs under a known strategy, and `[]` for a strategy outside the union.
  - Fix: an `anyOf` whose `fieldStrategy` was a key `Object.prototype` supplies (`"toString"`, `"constructor"`, `"__proto__"`, `"hasOwnProperty"`) stopped at its first allowing child and granted every field. It now walks every child and grants none. Decoded policies were never affected; only ones built in process.
  - Fix: `simplify` no longer changes `visibleFields`. It flattened an empty same-strategy `allOf` under `Union` or `First` (whose empty merge is not a unit), and unwrapped a one-child composite under a strategy outside the union, widening it from no fields to the child's.
  - Fix: a rule table whose `combining` is outside the union now decides as `DenyOverrides` in `evaluate` and `toPredicate`. It used to permit where `DenyOverrides` would deny, and `toPredicate` threw on it.
  - Behaviour: when `Intersection` meets two specs that denote the same set (`"title"` and `"title.**"`), it keeps the lexicographically smaller text instead of the right-hand one, so `Allow.visibleFields` no longer depends on the order of the allowing children. What a subject can see is unchanged.

- 1fd8700: Add `toRenderable`: the dialect-free leaf rules a SQL or Prisma renderer used to re-derive, and the one `PredicateNotRenderable`.

  `@qadi/predicate-sql` and `@qadi/predicate-prisma` each carried their own copy of what a safe literal is, what `Compare` means against NULL and against a non-number, that an empty `MemberOf` is false, which column names are refused, and how large an `IN` list may be. They are properties of `evaluatePredicate`, not of a dialect, and the copies drifted (the SQL one admitted `NaN` for a release). They now live beside `evaluatePredicate`:

  - `toRenderable(predicate, rules)` classifies a `Predicate` once into a closed `RenderableNode` tree (`Constant`, `IsNull`, `Equals`, `Range`, `OneOf`, `All`, `Any`, `Not`) or refuses with `PredicateNotRenderable`. `RenderRules` declares the identifier rule, reserved columns, `maxInValues`, which columns may hold NULL (`ColumnNullability`) and whether the target's `NOT` is two- or three-valued (`Negation`). Core still emits no dialect text and gains no dependency.
  - `PredicateLiteral`: `SafeLiteral`, `isSafeLiteral`, `isRangeBound`, `IdentifierRule` (`"Ascii"` or `"UnicodeBmp"`), `isRenderableIdentifier`. `evaluatePredicate`'s `Gte`/`Lt` and the classifier call the same `isRangeBound`.
  - `PredicateNotRenderable` is declared once in core, with `predicateTag`, a closed `refusal: RenderRefusal` and `reason`, and joins `QadiError` with the stable code `ACL018`.

  Breaking for exhaustive consumers: `QadiError` gains a member, so a `Match` or `switch` over it that has no default arm stops compiling until it handles `PredicateNotRenderable`. `ERROR_CODES` gains `"PredicateNotRenderable": "ACL018"`.

- 1fd8700: **Breaking (`@qadi/react`).** A server-rendered decision is now its own type, not a fabricated `Allow`/`Deny`.

  Hydration used to rebuild a seed into a core `Allow`/`Deny`, which needs a trace and a deny reason, so both were made up whenever the server withheld them: a single-node trace with the reason `"hydrated"` (which `<Can fallback={(deny) => deny.reason}>` rendered), and a root of `"AllOf"` for a payload with no trace. A seed is now a `SeededAllow` or `SeededDeny` carrying a tagged `disclosure` (`Withheld`, or `Disclosed` with the server's own trace and reason), and a decision atom holds a `ClientDecision = Allow | Deny | SeededAllow | SeededDeny`.

  What changes for you:

  - `DecisionResult`, `currentDecision`'s return type and `useDecisionSuspense` now name a `ClientDecision`. `isAllowed` from `@qadi/core` rejects one on purpose; read the verdict with the new `permits`, and tell a seed from this client's own evaluation with `isSeeded`.
  - `DeniedNode`'s function receives `Deny | SeededDeny`. A `SeededDeny` has no `reason` or `trace` of its own, so narrow with `isSeeded` before reading either.
  - **Fail-closed note.** Code comparing `decision._tag === "Allow"` keeps compiling and now treats a seeded allow as not allowed. That is never a grant — the page may flash again — but it is a behaviour change; move to `permits`.
  - `HydrationMismatch.seeded` is a `SeededDecision`.
  - The dehydrated payload is `version: 2`, and each entry nests a `decision` derived from `@qadi/core`'s new `DecisionWire`. `hydrateDecisions` still reads the format that predates `version` (typed `DehydratedDecisionsV1`, deprecated, removed in the next minor release), always seeding it `Withheld`. Any other version is dropped as `UnsupportedPayloadVersion`.
  - `hydrateDecisions` never throws: a value that is not an envelope is dropped as `MalformedPayload`. A disclosed trace whose root is not the entry's own policy is dropped as `MalformedEntry`.
  - `UnregisteredAtoms` is removed from the closed drop-reason union (`ClientHydrationDropReason`, `hydrationDropReasons`), and `UnsupportedPayloadVersion` and `MalformedPayload` are added. An exhaustive `Match` over the reasons stops compiling until it handles them.
  - `QadiAtoms` gains `hydrate`, the seeding capability `hydrateDecisions` delegates to. A spread copy or wrapper of an atom set now seeds the same questions its original does, instead of being refused whole.
  - `HydrateOptions.onDropped` receives `HydrationDrop<unknown>`: the entries are what failed to decode.

  `@qadi/core` gains `DecisionWire`/`DecisionWireAllow`/`DecisionWireDeny`, `encodeDecision`/`decodeDecision` (the decision's wire form, moved out of `SinkCodec` — `SinkRecordWire`'s bytes are unchanged, but a `Deny` without a `reason`, or an `Allow` with one, is now refused on decode instead of being given an invented `"denied"`), `projectVisible` (the body of `project` after its verdict check) and `subjectEquivalence` (the structural subject equality `DecisionCache` already used). `@qadi/react`'s `subject` atom now uses it, so a nested attribute object that is equal by structure no longer re-runs every mounted decision.

  `@qadi/devtools` reads the same five hydration metrics unchanged; its drop-reason table follows the new set.

- 1fd8700: The decision-record wire is versioned, a decision's outcome on it is exclusive, and a reader ignores envelope metadata it does not know (ADR-QD-096, INV-QD-098, INV-QD-099).

  **Rollout — read this first. This release writes wire version 2, and a reader on an earlier release refuses it. Upgrade every _reader_ of decision records — devtools panels, aggregators, audit tooling, anything that decodes another process's records or another deployment's audit rows — to this version before any _writer_ (`decisionSinkForwarding`, `decisionStreamRoute`, `AuditDecisionSinkLive`).** The change was planned as three releases — readers of both versions first, then writers defaulting to version 2 with a `wireVersion: 1` option to hold a lagging fleet, then the option's removal — and ships as one, so there is no option to hold a writer at version 1: the order above is the only lever. A process that reads its own records (the in-process devtools, a store written and read by one deployment) is unaffected.

  - **Two wire versions, both read.** Version 1 is the wire every earlier release wrote (no `version` key; the outcome as `decided` or `failed`), and is read for good, so audit rows written by any earlier release — including `@qadi/audit` 0.3/0.4 rows whose error still carries the `code` 0.5.0 dropped — keep reading. Version 2 adds `version: 2` and carries the outcome as one tagged value, `outcome: { _tag: "Decided", decision } | { _tag: "Failed", error }`; it is what every sender now writes. Any other `version` is refused as `UnsupportedVersion`. `WireVersion` (`1 | 2`) and `WIRE_VERSIONS` are exported.
  - **A newer sender's extra envelope field no longer refuses the record.** A top-level key a reader does not declare is ignored; a key it does not declare anywhere nested — inside the policy, the trace, the decision or the error — is still refused.
  - **Breaking (`@qadi/core`):** a decision record naming neither outcome, or both, is now refused as `Malformed` instead of decoding to an invented `MissingResource` error (indistinguishable by `ACL004` from a real resolver failure) or a silently chosen `decided`. `DecodeRefusal` gains `UnsupportedVersion { version, supported }`, so an exhaustive match over it needs an arm. `SinkRecordJson` is the closed union of version-1 and version-2 bytes, and a consumer of `send`'s value reading `decided`/`failed` must read version 2's `outcome` instead (or narrow on `"version" in json`).
  - **Breaking (`@qadi/audit`):** `AuditEntry.record` is that union: new rows are version 2, and a store adapter reading `entry.record.decided` directly must narrow on `"version" in entry.record`. `decodeAuditEntry` reads both versions with the same leniency and strictness as the core decode; it is the one re-parse path — the `AuditEntry` schema alone silently strips a typo inside a stored policy. `AuditArchive`'s `archiveVersion` stays `"1"`.
  - **Breaking (`@qadi/http`):** frames on `/__decisions` carry version-2 records.
  - **Breaking (`@qadi/devtools`):** `MalformedReason` gains `"unsupported-version"`: a server newer than the panel, fixed by upgrading the panel.

- 1fd8700: The decision-record codec owns the whole wire in both directions, so every sink makes one call and emits the same bytes (ADR-QD-095, INV-QD-096, INV-QD-097).

  - **Four operations.** `encodeSinkRecord(record)` returns `Result<SinkRecordJson, SinkRecordNotEncodable>` and `encodeSinkRecordString(record)` the same as text; `decodeSinkRecord(input: unknown)` and `decodeSinkRecordString(text)` return `Result<SinkRecord, SinkRecordNotDecodable>`. None of them throws. A refusal names its reason and, outbound, the path it was found at: `EncodeRefusal` is `Circular`, `TooDeep`, `NonFinite`, `Unrepresentable`, `Opaque` or `EncodeFailed`; `DecodeRefusal` is `NotJson`, `TooDeep` or `Malformed`. Both errors join `QadiError` (`ACL019`, `ACL020`).
  - **Breaking (`@qadi/core`):** `toWire`, `fromWireUnsafe`, `isJsonSafe`, `isRecordJsonSafe`, `encodeRecord`, `encodeRecordSync`, `decodeRecordWire`, `decodeRecord`, `EvaluationErrorSchema` and `SinkRecordWire` are removed. Use `encodeSinkRecord`/`encodeSinkRecordString` and `decodeSinkRecord`/`decodeSinkRecordString`; `SinkRecordJson` is the encoded wire's schema and type. `decisionSinkForwarding`'s `send` receives a `SinkRecordJson`, and a record that cannot be encoded never reaches it: `onFailure` receives the `SinkRecordNotEncodable` (with no `onFailure`, a log line distinct from a send failure's). `QadiError` gains two members, so an exhaustive match over it needs two more arms.
  - **Breaking (`@qadi/http`):** `frame`'s failure value is the `SinkRecordNotEncodable`. A refused record drops only its own frame and is reported through the new `DecisionStreamOptions.onRefused`, or a warning naming the refusal, its path and the evaluation. `decisionFrames` (the route's body stream) is exported for tests.
  - **Breaking (`@qadi/audit`):** `AuditEntry.record` is now the encoded JSON form (`SinkRecordJson`), so a store persists `JSON.stringify(entry)` as it is and gets exactly the bytes the decision stream and forwarding emit; a store reading `entry.record.failed` as a class instance must change. Read rows back with the new `decodeAuditEntry(input)`, which is depth-guarded and returns `Result<{ entry, record }, SinkRecordNotDecodable>`. `AuditEntryNotEncodable` gains `refusal`, and `reason` is now that refusal as a sentence.
  - **Breaking (`@qadi/devtools`):** `MalformedReason` gains `"too-deep"`: a frame nested past the decode bound, which a current sender refuses to emit, so it means an older or foreign sender.

  **Wire.** For the same record, decision-stream frames and audit rows now carry an `Error` cause as `{ name, message }` where they used to carry `{}`, matching forwarding byte for byte; any other cause is normalised through `Schema.Defect()` (a cycle dropped, a `bigint` as `"10n"`) instead of being refused. A property whose value is `undefined` now crosses as absent instead of refusing the record. `Decided` records are byte-identical to before.

  **Fixed.**

  - A resolver `cause` with a reference cycle (an HTTP client's error) or a `bigint` no longer ends every `/__decisions` subscriber's stream.
  - Such a `Failed` record no longer reaches an audit store's `JSON.stringify` and throws, so an attribute-store outage no longer trips the audit breaker and drops the healthy rows after it.
  - A policy about 5,000 levels deep no longer makes forwarding's encode throw and get reported as a send failure; it is refused as `TooDeep`.
  - A record nested past what every receiver decodes (an evaluation under a raised `maxDepth`) is refused at the sender instead of being sent and then refused by every receiver.
  - A `Map`, `Set`, `RegExp`, binary array, `URL` or `Error` inside a resource is refused with its path instead of being persisted and streamed as `{}`.
  - A deeply nested stored audit row is refused as `TooDeep` by `decodeAuditEntry` instead of dying with a `RangeError`.

### Patch Changes

- 1fd8700: `relationshipResolverRetrying` and `customPredicateRetrying` now annotate `qadi.attempts` on the caller's span, the way `attributeResolverRetrying` always has (KH-01). Before, a retried relationship check or custom predicate showed up in a trace as one slow call, with nothing saying how many store round trips it took. `customPredicateRetrying`'s documentation claimed it already did this. All three wrappers now share one implementation of the retry accounting. A test asserting an exact attribute set on a span that encloses one of these wrappers must now include `qadi.attempts`.
- 1fd8700: A decision record whose resolver error carries a circular or `BigInt` cause, or whose resource holds a `Map`, `Set`, `RegExp` or binary array, is now refused by `isRecordJsonSafe` instead of crashing the decision stream for every subscriber, or poisoning the audit store and tripping its circuit breaker. The guard used to walk `resource` and `policy` only. A plain `Error` cause is still accepted.

## 0.9.0

### Minor Changes

- ab38290: `effect` is now a peer dependency (`^4.0.0`, stable Effect v4) instead of an
  exactly pinned runtime dependency, and `@qadi/react` declares `@effect/atom-react` as a peer too.
  Install them yourself: `pnpm add @qadi/core effect`. The public API is made of Effect classes, so the peer
  guarantees a single copy in your dependency tree.

  The minimum Effect version is now stable `4.0.0`. Since rc.118 the modules Qadi imports live outside
  `unstable/` (`effect/http`, `effect/http-api`, `effect/reactivity`, `effect/encoding`,
  `effect/persistence`, `effect/devtools`), and a single build cannot import both spellings. Stable
  `4.0.0` also changed `Effect.partition` to return `[passes, fails]` (it was `[fails, passes]`) and tightened
  `Schema.brand`'s tag type; `decideSubjects`/`filterSubjects` and the `@qadi/core` brands are adapted.
  Projects on a release candidate must upgrade to `4.0.0`.

## 0.8.0

### Minor Changes

- be76b5b: Concurrent `AllOf`/`AnyOf`/`Rules` evaluation is now deterministic under failure: children run through `Effect.exit` and fold in declaration order, so a sibling failure can no longer pre-empt an earlier sibling's already-decisive `Deny`/`Allow` the way `Effect.forEach`'s fail-fast default let it (ADR-QD-026, INV-QD-020).

  Two runtime fail-opens fixed: `resolveRef`'s `Neq` path and `mergeFields` both used `const exhaustive: never = ref` as their exhaustiveness guard, which only checks at compile time — an unrecognized tag at runtime returned the bogus scrutinee itself instead of the documented safe fallback, reopening the exact gap CCR-QD-112 had closed for `resolveRef` and risking a lattice-top widen for `mergeFields`.

  `HasRelationship.depth` now decodes with a `[0, 64]` bound (previously unbounded/non-finite); `HasRole` gained `fields`; `policyDepth`/`simplify`/`explain` are now stack-safe over programmatically-built trees of arbitrary depth. New exports: `AccessDeniedPublic`, `toAccessDeniedPublic`, `attributeResolverTimingOut`, `relationshipResolverTimingOut`, `defaultFieldStrategy`, `allOfRoles`, `childrenOf`.

## 0.7.0

### Patch Changes

- c7aecf1: Bump `effect` to `4.0.0-rc.116` (and its lockstep catalog siblings `@effect/atom-react`, `@effect/platform-node`, `@effect/vitest`). No public API or runtime behavior changes for any `@qadi/*` package — confirmed by diffing the published `4.0.0-rc.115`/`4.0.0-rc.116` tarballs directly and grepping every changed symbol against this codebase's own source.

## 0.6.3

No changes in this release.

## 0.6.2

No changes in this release.

## 0.6.1

### Patch Changes

- `0.6.0` was published from a checkout where `pnpm build` had never been run, so all 9 tarballs shipped `src/` and `package.json` only — no `lib/`, no `.d.ts`, no `index.js`. `0.6.0` could not be unpublished (no OTP access at the time), so it stays on the registry as a known-broken release; `npm deprecate` points installers at `0.6.1` instead. This release ships the intended build output, no source changes otherwise.

  Root cause fixed: each public package now has a `prepack` script (`pnpm -w run build`, not a package-local `tsc -b` — `@qadi/testing`, `@qadi/audit`, etc. depend on other workspace packages and a local-only build would not rebuild them) that runs automatically before `npm pack`/`npm publish`/`pnpm pack`/`pnpm publish`, so this can no longer happen regardless of which checkout the publish step runs from.

## 0.6.0

### Minor Changes

- 47e5683: `effect` bumped from `4.0.0-rc.112` to `4.0.0-rc.115` (`4.0.0-rc.113` shipped a broken `.d.ts` bundle — missing `Match`/`Schema` type exports — fixed in `rc.115`).

  **Breaking: the minimum supported Node version is now `>=22.12.0`, up from `>=20.19.0`.** This is forced by the bump: `@effect/vitest@4.0.0-rc.115` requires `vitest@^5.0.0`, and `vitest` 5 does not run on Node 20 at any patch level. There is no path that keeps both effect's newest rc and Node 20 support — see ADR-QD-074. If you run these packages on Node 20, stay on `effect@4.0.0-rc.112` and the previous published version until you can move to Node 22.12+.

  No public API changed. Internal-only: `effect/testing/FastCheck` was removed upstream, so this repo's own tests depend on `fast-check` directly now; `vitest`'s benchmark API moved to a `test`-context fixture, so `packages/core/bench/*.bench.ts` were ported to the new shape; `@stryker-mutator/vitest-runner` doesn't yet support `vitest` 5's `testNamePattern` change ([stryker-js#6210](https://github.com/stryker-mutator/stryker-js/issues/6210)), so it's patched via `pnpm patch` to backport the pending upstream fix (dev-only, not part of the published packages).

## 0.5.0

### Minor Changes

- Resolved all 202 findings from a full-codebase audit (2026-09-06), plus the two follow-up human-decision items it surfaced. Correctness fixes, spec-consistency corrections, and hardening spanning every package — no single public API change dominates; see the merged PRs (#28-#32) for the itemized findings.
- Resolved all 191 Low/Info findings from a second full-codebase audit (2026-09-07, issue #49), including several genuine correctness fixes surfaced along the way:
  - `Neq` now denies whenever either resolved operand is `undefined` (including the both-absent case), matching `Eq`'s existing fail-closed stance — previously matched on one side being absent (H2).
  - `projectAt` (`FieldPath.ts`) walks an explicit stack instead of the call stack, closing a stack-overflow on deeply-nested field specs.
  - The untrusted-decode depth guard is now shared between `Policy.ts` and `SinkCodec.ts` (H6), and the circuit breaker releases its probe claim on abnormal exit (H4).
  - `predicate-prisma`'s compiler constant-folds vacuous AND/OR identities so they never nest (C1); `predicate-sql`/`predicate-prisma` guard non-finite bounds so both interpreters agree.
  - `DecisionCache`'s coalesced-waiter interruption path was closed; its `maxDepth` key issue was confirmed already fixed.

  Also: spec-consistency sweeps across every behavior/invariant/traceability document, gate-blind-spot closures (dod-table, api-surface, doc-examples, mutation-upload), and house-style/BDD cleanup.

- Effect built-in adoption sweep (`packages/core` and downstream consumers), each replacing a hand-rolled equivalent: `EvaluationServicesNone` is now actually used at its ~37 call sites instead of being hand-retyped; `Effect.provideService` replaces `currentSubjectLayer` construction on the per-request path; `Schema.Finite`/`Schema.is` tighten `Predicate.ts`'s bounds and `isSecurityLabel`; `Array.dedupeWith`/`groupBy`, `Record.fromIterableWith`, `Struct.omit` replace hand-rolled equivalents in `Obligation.ts`/`Gates.ts`/`Pairing.ts`/`Permission.ts`/`Edits.ts`; `Metric.frequency`'s `preregisteredWords` option is now set on the frequencies that lacked it, and the circuit breaker's state is a tagged frequency instead of a 0/1/2 gauge; `resetTimeoutMs` is `Duration.Input`; `toWire`'s per-record encode uses `Schema.encodeSync` where the input is provably total.

  **Behavior change**: `decideSubjects`/`filterSubjects` (`SubjectSet.ts`) now use `Effect.partition` and never fail outright — a subject whose evaluation breaks is reported in a `failures` array instead of discarding every other subject's decision in the batch. `Qadi.filter`'s enforcement-path semantics are unchanged (still fail-fast, per `@qadi/promise`'s own contract and INV-QD-006).

- **Error-wire schema model** (ADR-QD-060, ADR-QD-072): all eleven `EnforcementError` tags — the nine that cross the `SinkCodec` wire, plus `AccessDenied`/`UndischargedObligation` for the HTTP response boundary — are now `Schema.TaggedError` instead of `Data.TaggedError`. This deletes ~200 lines of hand-mapped bridge code from `SinkCodec.ts` (`ErrorSchema`/`encodeError`/`decodeError`, replaced by `EvaluationErrorSchema`, their union directly).

  **HttpApi adoption** (`@qadi/http`): `RequirePermission`'s `HttpApiMiddleware` now declares `error: [...]`, letting the framework's own encoder answer nine of the eleven `EnforcementError` tags declaratively (real status + body, OpenAPI-visible) — the three disclosure-sensitive tags (`AccessDenied`, `UndischargedObligation`, `SubjectExtractionFailed`) stay tag-only-schema with an empty body. SSE framing in `DecisionStreamRoute.ts` now calls `effect/unstable/encoding/Sse`'s real encoder instead of a hand-built template string.

  **Breaking**: `handleMiddlewareEnforcementErrors` is removed from `@qadi/http`'s public API — `RequirePermission`'s declared `error:` now lets `HttpApiMiddleware` encode those tags itself, so the function it replaced no longer exists. `handleEnforcementErrors` (the bare-`HttpRouter` counterpart) is unaffected.

- Evaluator hardening and a measured performance change:
  - The five previously defect-blind evaluator port calls (`AttributeResolver.resolve`, `DecisionHistory.hasActed`, `RelationshipResolver.check`, `CustomPredicate.evaluate`, `SignatureHistory.signaturesFor`) now convert a defect into that port's own typed error, so `Effect.retry` around `evaluate` sees a retryable failure at all nine `EvaluationError` tags instead of four — a throwing port adapter no longer surfaces as an uncaught 500.
  - `evaluateAllOf`/`evaluateAnyOf`/`evaluateRules` (the per-node composite-dispatch functions) now use `Effect.fnUntraced` instead of `Effect.fn`, a measured, budgeted exception to the house tracing convention: isolated overhead was 2.7-2.9µs/call, and end-to-end this recovered 18-74% of evaluation time depending on policy shape (largest win on deep policies). Port-call and root spans stay traced — this only affects internal dispatch, not observability.

### Patch Changes

- Smaller fixes and consolidation rounding out this release:
  - `@qadi/audit`'s `encodeAuditEntry` now guards the whole record (`isRecordJsonSafe`) instead of `resource` alone — a circular or `BigInt`-valued `HasCustom.params` previously sailed past the guard and threw uncaught at the store write.
  - `@qadi/react`'s `Hydration.ts` now decodes with `UNTRUSTED_DECODE_OPTIONS`, refusing an excess property on a dehydrated entry or its embedded policy instead of silently stripping it.
  - `SinkCodec.ts`'s `toWire`/`fromWire`/`isRecordJsonSafe` dispatch is now `Match.tagsExhaustive` instead of a ternary/`if` chain — a third `SinkRecord` tag is now a compile error instead of a silent fall-through.
  - Five hand-built one-shot test gates now use `Latch`; `TestClock.testClockWith` replaces a cast-requiring fixture pattern; five duplicated `CollectingTracer` test helpers are consolidated into one shared `@qadi/testing` implementation.
  - The docs' flagship error-handling example now uses `Effect.catchTag` instead of `_tag ===` narrowing.

## 0.4.0

### Patch Changes

- Fixed a race in `DecisionCache`: a `getOrCompute` in flight when `clear()`
  runs could still write its result into the cache once it finished, silently
  resurrecting an entry the caller had just asked to be flushed. The cache now
  recognizes a generation that has moved on under it and discards the stale
  compute instead of storing it.
- Four hardening fixes against attacker-controlled policy and attribute data,
  found by an internal audit rather than in production.

  **Policy JSON decode now bounds nesting depth before `Schema` walks it.** A
  ~60k-deep nested policy document previously threw a raw `RangeError` out of
  `decodeUnknownEffect` instead of failing through the `Effect` error channel —
  a stack overflow masquerading as an unhandled defect.

  **`Matcher`'s `getByPath` and `FieldMatch` now require `Object.hasOwn` before
  indexing.** Without it, a policy field path of `__proto__` or `constructor`
  read across the prototype chain instead of failing to find the field.

  **`FieldPath.projectAt` and `Decision.project` no longer accept prototype
  pollution through a projected field name.** Both now build the projected
  object with `Object.create(null)` and `Object.defineProperty` instead of
  `Object.assign`, so a field named `__proto__` in attacker-controlled resource
  data can no longer reach `Object.prototype`.

  **`SecurityLabel.isSecurityLabel` now rejects a non-finite `level`.** `NaN`
  already failed safe (`Incomparable` against everything), but an
  `Infinity`-level label forged into untrusted subject or resource data would
  have dominated every comparison in an MLS/Biba policy. Refused now via
  `Number.isFinite`.

  No public API shape changed; all four are behavior corrections against
  malformed or hostile input.

## 0.3.0

### Minor Changes

- efa3435: Two fail-open defects fixed. Both were found by auditing `@qadi/http`, and both
  live here.

  **`guard` now evaluates the policy against the guarded resource.** It passed
  `resource` to the handler and evaluated with `options.resource`, which no caller
  set — so a resource-scoped policy was checked against nothing.

  This failed **open**, not closed. An absent resource does not deny: a
  `ResourceRef` resolves to `undefined`, and `neq` against `undefined` is `true`.
  A policy written as "the subject's home tenant must differ from the resource's"
  allowed a subject whose home tenant was exactly the resource's, and handed the
  handler an `Authorized<P>` witness for a check that never ran.

  If you use `guardRoute` from `@qadi/http`, its `loadResource` result was reaching
  your handler but not your policy.

  **Breaking**: a `resource` passed in `options` is now overridden by the
  positional one. Two channels for one value is what caused this.

  **The decision cache now keys on the whole subject, not `subject.id`.** An id
  identifies a subject only if it determines that subject's grants. It doesn't:
  a scoped token and a full token for one user share an id and hold different
  permissions, so under an application-scoped cache the first verdict won
  permanently — in both directions. A downgraded token inherited a full token's
  allow; a full token inherited a downgraded token's denial.

  **Breaking**: `DecisionCacheKey.subjectId` is now `DecisionCacheKey.subject`.

  Two structurally equal subjects still hit, so the cache still caches. What
  changes is that staleness is narrower than the docs claimed: a grant revoked in
  the **subject** now re-evaluates, while one revoked only in a store the
  evaluation consults stays cached. Application scope is safe against token
  downgrade and unsafe against backend revocation; per-request scope is safe
  against both.

  Both defects were defended by a doc comment asserting the exact property that
  was missing, which is why neither had been noticed.

  See ADR-QD-043, INV-QD-032, INV-QD-033, BEH-QD-055, BEH-QD-168.

- dc767f2: Six questions the library could pose and could not answer.

  Each was data it already computed and threw away, or a comparison nothing
  implemented. All six were found by auditing a devtools design against the code;
  none of them are devtools features, which is why they live in `@qadi/core`.

  **`policyDepth(policy)`** — `maxDepth` is an evaluation input, so nothing on a
  policy recorded how deep it was, and a caller bounding untrusted decoded input
  had to re-walk the tree and guess at the convention. It counts the way the
  evaluator counts, so `policyDepth(p) <= n` holds exactly when
  `evaluate(p, { maxDepth: n })` does not raise — asserted against `evaluate` in
  both directions, because a depth under-reported by one would declare safe
  precisely the input a caller meant to reject.

  **`permissionProvenance(role)`** — `flattenPermissions` holds the granting
  role's name in its own closure and calls `keys.add` without it, so "inherited via
  viewer" was unanswerable. Kept a separate function because the flatten runs
  inside `makeSubject`, once per subject; the two are held in agreement instead, so
  a screen cannot show a different permission set from the one that decides.

  **`diffTraces` / `flippedAt`** — "which node flipped the verdict" had no
  implementation at all; `isMismatch` compares verdicts and names nothing.
  Differences are addressed by path, ordered parents-first, and a shape divergence
  from short-circuiting is reported rather than descended past.

  **`getOrCompute` reports its outcome**, and a `DecisionRecord` carries it. Cache
  hit/miss was a process-global frequency shared by every cache in the process, so
  an operator could see a rate and never learn about the decision in front of them.
  Absence and `"miss"` are kept distinct: one says nothing was consulted, the other
  says the cache was asked and did not have it. This does not weaken INV-QD-025 —
  a hit still decides identically; only what an observer is told changed.

  **Breaking**: `DecisionCacheShape.getOrCompute` returns `CacheLookup`
  (`{ trace, outcome }`) rather than a bare `Trace`. Only custom `DecisionCache`
  implementations are affected.

  **`DecisionCacheShape.clear`** — a cache could be emptied only by discarding its
  layer scope, which a tool running inside that scope cannot do. In-flight work is
  left alone: those fibers are answering questions asked before the flush.

  **`resolveRoleGraph` reports unknown parents.** The lenient drop is right and
  stays — a partial catalogue is a normal deployment state, and failing closed
  would deny everything rather than granting less. The silence was the defect: a
  typo in one parent name granted fewer permissions than its author wrote, with
  nothing said at any level. Reported once per resolve with every missing name, at
  warning level or through `onUnknownParent`.

  **`@qadi/react` threads the seeded evaluation id into its re-check.** The
  mechanism shipped alongside `DecisionSink` and nothing used it, so a hydrated
  decision and its client re-check still could not be joined. Read with `get.once`,
  so the re-evaluation does not gain a dependency on the seed — the id is
  correlation metadata, not an input to the decision.

  See BEH-QD-189–194, INV-QD-037, INV-QD-038.

- d251db4: Four more screens: the policy explorer, the role viewer, services and cache, and
  the React panel rescoped to questions.

  **The policy rail is observed, not registered.** Every `DecisionRecord` already
  carries the `Policy` it evaluated, so the policies an application uses are in the
  log — `policiesSeen` groups them by `Equal.equals` (structural for plain objects,
  the same property `Atom.family` relies on) and counts their verdicts. An optional
  `catalogue` prop adds names and the policies that have not run yet. No registry,
  no registration call sites, no service whose only consumer is a panel.

  **A structural view states no verdict.** `inspect(policy, undefined)` marks every
  node `NeverResolved`, which reads truthfully in the _inspector_ as "this branch
  was short-circuited" and would say a rule was skipped when it was never run. One
  `PolicyTree` component serves both screens so the difference lives in one place.

  **A required port is never called unwired.** Five of the seven services are in
  `EvaluationServices` — a program that has not provided them does not run — so the
  card reports _defaulted to a fail-closed implementation_ and carries what that
  costs. `name?` says which implementation is behind each port; `portActivity`
  says whether anything ever reached it, read with zero wiring. Those are opposite
  problems with the same symptom.

  **No "acyclic ✓".** A by-value `Role` cannot express a cycle, so the check is
  vacuous there; a tick would report a check that never ran. The screen says why
  there is nothing to report instead.

  **The React panel is keyed by question.** Ten `<Can policy={isAdmin}>` in
  different places are one atom — the library cannot tell them apart, and a panel
  listing ten rows would invent a distinction the architecture does not have. The
  screen says so, because a reader counting rows against their component tree
  would otherwise conclude it is broken.

  `@qadi/core` now exports `portCallsTotal` and `portRetriesTotal`, which existed
  as internal scaffolding and are what makes the "wired but never reached" answer
  possible.

  Two things are deferred with their reasons named: the **simulator**, which runs
  evaluations inside a debug panel rather than reading records and needs a clock
  `@qadi/testing` does not wire; and the **CLI** for the three deployments with no
  browser page, which ADR-QD-049 records as the chosen second shell.

- a61dadc: Field-visibility specs may now be dot-paths, with `*`/`**` wildcards.

  `FieldOptions.fields` stays `ReadonlyArray<string>` — no schema change, no
  new export from `@qadi/core`'s barrel. A spec's terminal segment may now be
  a literal name (unbounded, as today), `**` (unbounded, explicit), or `*`
  (exactly one level: an object-valued child is present but empty, never
  omitted, never shown whole):

  ```ts
  hasPermission(readDoc, { fields: ["id", "author.name", "contact.*"] });
  ```

  Every existing `fields: [...]` array is byte-for-byte behaviorally
  identical after this change: a bare literal is containment-equivalent to
  that key's own `.**`, which is the whole backward-compatibility argument
  for this feature — not just a claim, but a structural property of
  `compareFieldPaths`.

  `intersectFields` gained a real algorithm fix alongside this: the previous
  exact-string-set comparison would have silently denied a field an unbounded
  ancestor spec already covered (`["address.**"]` vs. `["address.street"]`).
  It now compares specs pairwise by containment, and — deliberately — treats
  a `*`-bounded spec against a spec at a different depth as `Incomparable`,
  dropping both sides rather than guessing: whether `*`'s capped disclosure
  of a child is bigger or smaller than a deeper literal spec's own disclosure
  depends on that child's actual runtime shape, not on the specs alone. See
  BEH-QD-056.

- f1c6aa5: Hydration is counted at both ends, and every refusal names its reason.

  `dehydrateDecisions` and `hydrateDecisions` returned their entries and forgot
  them, so the only hydration number a panel could show was the mismatch count —
  and the host had to accumulate that itself. Five metrics now count what crosses
  the network, readable with no wiring through `hydrationActivity`.

  `hydrateDecisions` had three silent exits: a payload naming another subject, an
  atom set `makeQadiAtoms` did not build, and an entry whose policy would not
  decode. All three returned quietly, which is indistinguishable from a page with
  nothing to hydrate. It gains an optional `onDropped` carrying the reason, with a
  development-mode warning by default — the shape `dehydrateDecisions` and
  `onHydrationMismatch` already use.

  The metric declarations are exported from `@qadi/core` rather than restated in
  each package, because `Metric`'s registry key includes the description string: a
  reader re-declaring one with a description that differs by a word gets its own
  registry entry and reads zero, with no error raised.

  Nothing is a breaking change. `hydrateDecisions`'s new parameter is optional, and
  the devtools dock's `hydrationMismatches` prop still works and is shown when the
  new `hydration` prop is absent.

- 50bf38a: The deployment topology is a choice of sink.

  `decisionSinkRing` answers "what did _this_ process decide", and three of the six
  shapes Qadi runs in are not served by that: a replicated server has n rings and a
  reader reaches whichever instance answered its own request, a serverless
  function's ring dies with the invocation, and a browser talking to a separate API
  origin is two processes of which the deciding one has no page.

  **`decisionSinkForwarding({ send })`** projects a record onto the wire and hands
  the encoded value onward. Which socket, which store, which framing and which
  retry policy lie beyond `send` belong to the caller — `@qadi/core` learns nothing
  about transports and gains no dependency that could pull one in. That is the
  payoff for making the port write-only: reading back was left to implementations
  so that the topology could be one.

  **`decisionSinkAll([...])`** writes to every sink in order. The real deployment
  wants both a local ring and a forwarder, and merging two `Layer`s for one service
  does _not_ do that — the later one wins and the first silently sees nothing.

  **`decisionSinkRing(...).ingest(record, environment?)`** is the receiving half.
  `environment` is a parameter rather than the ring's own field because a merged
  log holds rows from several processes, and stamping them all with the
  aggregator's label would erase the one distinction the merge exists to preserve.

  A `send` that fails **or dies** cannot change a decision — a devtools page being
  unreachable is the most ordinary thing that can go wrong here, and an
  authorization request must not fail because nobody is watching. It is reported
  rather than swallowed, through `onFailure` or a warning.

  **`send` must not block.** `record` is awaited inside the evaluation, so records
  stay ordered and reproducible under `TestClock`; a `send` doing a network round
  trip makes every decision wait for it. Enqueue and drain elsewhere. Buffering
  inside the forwarder would remove that hazard rather than warn about it, and is
  deferred rather than guessed at without a real transport to build against.

  See BEH-QD-187, BEH-QD-188, ADR-QD-045.

- 2227e5e: A live decision feed, and the route that serves it.

  **`decisionSinkFeed`** is the buffering sink ADR-QD-045 deferred — deferred then
  because building one against no transport would have been speculative, built now
  because there is one. Publishing **never blocks and never fails**, whatever the
  reader is doing and including when there is none: a `PubSub.sliding` with
  `publishUnsafe` drops its oldest entry rather than waiting. That is the only
  acceptable behaviour for something an authorization decision waits on.

  Sliding rather than dropping, so a reader that reconnects gets the most recent
  decisions — matching how `decisionSinkRing` evicts, so a reader sees one policy
  rather than two. `replay` hands a joining reader recent records before live ones.

  **`decisionStreamRoute(permission, policy, stream)`** serves `/__decisions` as
  Server-Sent Events.

  **Guarded, with no unguarded variant** — unlike `/__permissions`, and the
  asymmetry is the disclosure. A topology is a map; decisions are the traffic on
  it, including subject ids, verdicts, resources and whatever a `Trace` names about
  why something refused.

  There is deliberately **no `NODE_ENV` gate**. An ambient value deciding who may
  read authorization data is precisely the inversion BEH-QD-174 rejects:
  authorization comes from a policy, and a variable that merely happens to be unset
  must never be what opens a route. A deployment that wants this off does not mount
  it.

  **SSE rather than a WebSocket**, decided by the traffic. Records flow one way, so
  SSE keeps the route on plain HTTP and therefore inside the same router,
  middleware and `guardRoute` as everything else here; a socket's upgrade path sits
  outside all three and would re-answer authorization on its own terms.
  `EventSource` reconnects by itself, which pairs with `replay`.

  Recorded as a cost rather than hidden: SSE is one-way, so a devtools that later
  wants to send something — a replay request, a filter — needs a second channel.

  See BEH-QD-201, BEH-QD-202, ADR-QD-046.

- 39b7cbe: Two lossy projections stopped standing in for the things they projected.

  **A rendered explanation now denotes exactly one policy.** `renderExplanation`
  joined a composite's children with `" and "` / `" or "` and never
  parenthesised, so these two rendered identically:

  ```ts
  anyOf([admin, allOf([editor, onCall])]); // a lone admin IS allowed
  allOf([anyOf([admin, editor]), onCall]); // a lone admin is NOT allowed
  ```

  They are not the same policy. Since this rendering is the only thing an
  administrative screen shows, a reviewer had no way to tell which one they were
  reading. Composite children are parenthesised now; the top level is not, so a
  single requirement or a flat conjunction of them reads exactly as before.

  The same flattening made an obligation ambiguous — `allOf([x, obliged(o, y)])`
  read as though the whole policy owed `o`, when only the second branch does.

  **The decision cache cannot collide.** `keyOf` was `JSON.stringify` over the
  question, and its doc comment defended that as the option with "no chance of
  colliding". It had that backwards:

  | Two different questions                                | One key, because `stringify`        |
  | ------------------------------------------------------ | ----------------------------------- |
  | `{d: new Date(0)}` / `{d: "1970-01-01T00:00:00.000Z"}` | maps a `Date` to its ISO string     |
  | `{a: 1, b: undefined}` / `{a: 1}`                      | drops `undefined`-valued properties |
  | `{n: NaN}` / `{n: null}`                               | renders `NaN` as `null`             |

  A collision served one question's cached decision as another's answer, verdict
  included — so INV-QD-025 ("a hit differs from a miss only in speed and
  identity") was false.

  The fix is a **deletion**: `keyOf` is gone and `DecisionCacheKey` is the
  `HashMap` key itself. Effect's `Equal`/`Hash` compare plain objects
  structurally, which is what `Atom.family` already relied on.

  One behaviour change worth knowing: two structurally equal resources whose
  properties were written in a different order now **hit**. That was previously
  documented as a deliberate miss, and it is safe to drop because the comparison
  is real structural equality rather than a serialization that happens to agree.

  See ADR-QD-042, INV-QD-030, INV-QD-031, BEH-QD-137, BEH-QD-167.

- 0649129: See what your ports were asked, not only that they were asked.

  `qadi_port_calls_total` could tell you an attribute store had been consulted
  ninety-one times and nothing else — its frequency is keyed on the port name, and
  deliberately so, because an attribute name is unbounded and a metric keyed on one
  grows an entry per distinct attribute for the life of the process.

  **In `@qadi/core`**, resolving an attribute through the port now emits a
  `qadi.attribute` span, and `qadi.acted` and `qadi.hasRelationship` carry what they
  asked and what came back: the subject, the attribute or event or relation, the
  resource where there is one, and the answer.

  An attribute the **subject** carries emits nothing — that path asks no port, and
  charging the commonest branch for a debug view would be the wrong trade. Short-
  circuiting is untouched: a branch never reached still performs no lookup and now
  emits no span either.

  **The resolved value is never recorded.** `hasActed` and `hasRelationship` answer
  with closed three-valued enums, safe to report. An attribute resolves to arbitrary
  data and a span attribute reaches whatever backend you wired, so `qadi.resolved`
  is a boolean saying a value came back — never the value. This is the line
  `dehydrateDecisions` already draws with `includeTrace`.

  Costs +4.7 µs on a resolver **miss**, measured against a resolver that answers
  synchronously from a record — an upper bound, since that port costs nothing. Most
  of it is the span rather than the annotations, and it is the same cost the other
  two ports have always paid. If it matters to you, the cheapest fix is to put the
  attribute on the subject, where it measurably costs nothing.

  **In `@qadi/devtools`**, `collectPortCalls()` reads those spans back:

  ```ts
  const collector = collectPortCalls();
  // provide `collector.layer` where your evaluations run
  const log = yield * collector.snapshot;
  ```

  Hand `log` to `<DevtoolsDock portCalls={log} />` and the Services panel lists what
  each port was actually asked, beside the counts it already showed. The two are
  differently scoped and the panel says which is which: the counts come from metrics
  and are process-wide, the calls come from spans and are the recent ones this
  collector saw.

  The collector **wraps** the tracer already in scope rather than replacing it, so
  mounting the dock does not turn your application's tracing off. It is bounded at
  200 calls and reports what it dropped.

- f03d75c: The remaining gaps closed in code, and one open security default decided.

  **The obligation gate is recorded.** A binding obligation nobody discharges turns
  an allow into a refusal at the enforcement boundary, so a log of decisions alone
  showed such a request as `ALLOW` while the caller received
  `UndischargedObligation`. `ObligationRecord` now reports `Discharged`,
  `HandlerFailed`, `Refused` or `NotRequired`, paired to its decision by evaluation
  id.

  Per decision, not per obligation — `ObligationHandler` receives the whole array
  and returns `void`, so which individual duty was met is not knowable without
  changing that contract, and a handler reporting falsely would be unverifiable.
  Reporting cannot change the outcome: a failing handler reports `HandlerFailed`
  and then fails unchanged.

  **Breaking**: `DecisionSinkShape.record` takes `SinkRecord`, a tagged union of
  `DecisionRecord | ObligationRecord`, because discharge happens in `Qadi.ts` after
  `evaluate` has already emitted. `DecisionRecord` gains `_tag: "Decision"`.

  **Ports say which implementation they are.** A service value was an anonymous
  object literal, so the only way to tell a fail-closed default from a real store
  was to call it and infer from the answer — an operator seeing "everything denies"
  could not see that `AttributeResolverNone` was wired. Every port Shape gains an
  optional `name`; every shipped implementation sets it, wrappers compose it
  (`"attributeResolverFromRecord (retrying)"`), and nothing branches on it.

  **Port activity is counted.** `qadi_port_calls_total` and
  `qadi_port_retries_total`. An attribute already on the subject counts nothing,
  which is the short-circuit guarantee visible as an absence. Metrics rather than
  the sink, because `MetricRegistry`'s default is memoised and therefore readable
  with zero wiring, where per-decision correlation would mean threading a collector
  through `evaluateNode` and risking INV-QD-005 for a debug view.

  **`QadiAtoms.asked()`** records the distinct questions an atom set has been
  asked. `Atom.family` keys structurally, so several `<Can>` on one policy are one
  atom; a panel keyed by component instance would invent a distinction the
  architecture does not have, and DOM highlighting is dropped rather than bought
  with a registry [AGENTS.md §13](https://github.com/leaderiop/qadi/blob/main/AGENTS.md) forbids.

  **`/__permissions` is guarded by default.** It publishes every guarded path and
  the permission each requires — a map of what to attack and where — and shipped as
  a bare `PermissionRegistryRoute` constant with no guard of its own.

  **Breaking**: that constant is replaced by
  `permissionRegistryRoute(permission, policy)`.
  `permissionRegistryRouteUnguarded(reason)` is the explicit opt-out and logs a
  warning on every request, so a local choice that reaches production is visible in
  the logs of the environment it is wrong in.

  Two things were **refused** rather than built, and the reasons are recorded: a
  cache TTL, whose natural use ("cache for five minutes") is exactly the
  backend-revocation hazard `DecisionCache`'s own documentation warns about; and
  per-obligation discharge state, above.

  Finally, every package now has a **README** — all five npm pages would have
  rendered blank — plus `homepage`, `bugs`, `engines` and keywords.

  See BEH-QD-195–198, BEH-QD-180 rev 1.1.

- 0363a5a: An unwired port now names its own absence.

  **Breaking.** `RelationshipResolverShape.check` returns `RelatedResult` instead
  of `boolean`:

  ```ts
  export type RelatedResult = "Related" | "Unrelated" | "Unknown";
  ```

  Every resolver implementation must change, and so must any `if (yield*
  RelationshipResolver.check(...))`. All packages are 0.x, so this rides a `minor`.

  The reason: evaluated with nothing wired, `hasRelationship("owner")` denied with

  > `subject 'u1' has no 'owner' relation to 'doc-1'`

  which is a claim about the contents of a graph that had never been connected. A
  boolean cannot tell the evaluator "the store says no" from "there is no store",
  so an unwired resolver sent readers to audit their edges when the fix was in
  their layer wiring — and the unwired state is the one every ReBAC integration
  starts in. It now denies with

  > `no relationship resolver is wired, so no 'owner' relation to 'doc-1' can be confirmed`

  **The verdicts do not move.** Both new arms deny exactly where the boolean
  denied; `RelationshipResolverNever` keeps its name and every default still fails
  closed. What changes is the sentence.

  A three-value union rather than `boolean | "Unknown"`, and _because_ the union
  breaks. The widening would have kept every implementation assignable and every
  truthiness test compiling while `"Unknown"` is truthy — an unwired port silently
  reading as _related_. A compile error is the right failure mode for that.

  Also here: `HasAttribute` and `HasResourceAttribute` distinguish an absent
  attribute from one that compared wrong — `subject attribute 'level' has no
  value` rather than `did not match`. Nothing was false before; the diagnosis was
  withheld, and a misconfigured `AttributeResolver` produces the absent case
  exclusively.

  `@qadi/testing`'s `edgeRelationshipResolver` answers `"Related"`/`"Unrelated"`,
  since a fixture edge list is the store and knows.

  See ADR-QD-040, BEH-QD-045, INV-QD-029.

- e2a44d9: A decision can be observed. Until now, nothing could observe one.

  `@qadi/core` had **no observer channel of any kind** — no `PubSub`, no queue, no
  callback, no sink. ADR-QD-009 had deleted all four that once existed, on sound
  reasoning, and what replaced them cannot carry what a reader of a denial needs: a
  span attribute is a flat primitive and a `Trace` is a tree. An `EvaluationError`
  was worse off still — it reached **no** observer at all, so a deployment watching
  `qadi_decisions_total` saw a broken attribute store as a _drop in traffic_.

  **`DecisionSink`** is a new optional service, read through `Effect.serviceOption`
  exactly as `DecisionCache` is. It adds nothing to `EvaluationServices`; an
  application that wires none is unaffected.

  ```ts
  const devtools = decisionSinkRing({ environment: "Server" });

  yield * evaluate(policy, { resource, action: "read" }).pipe(Effect.provide(devtools.layer));

  const records = yield * devtools.snapshot;
  ```

  **A sink cannot change a decision**, enforced twice. `record` returns
  `Effect<void>`, which makes a failing sink _unrepresentable_ — `Effect.fail` is
  not assignable to it. The one gap the type leaves is a **defect**, as
  `Effect.die` or as any body that throws inside `Effect.sync`, which is exactly
  the subversion BEH-QD-175 recorded — so `evaluate` also wraps the call in
  `Effect.catchCause`. Note this is the _opposite_ call from BEH-QD-175 and
  deliberately so: an extractor that cannot reach its token store must change the
  answer; a sink must never be able to. An observer must never be able to deny.

  **A record is complete**, which a `Decision` is not. It carries the `policy`,
  `resource`, `action` and start time — the policy most of all, because `explain`
  takes a `Policy` while a `Decision` carries `trace.policyTag`, a string. The
  explanation of a denial was unreachable from the denial.

  **A failure is a distinct outcome.** `DecisionOutcome` is `Decided | Failed`, so
  a broken dependency can never be mistaken for a denial, and
  `qadi_evaluation_errors_total` is added — a frequency keyed on the error tag.

  **`EvaluateOptions.evaluationId`** is added, opt-in. A decision made on the
  server, dehydrated, and re-checked on the client is one question answered twice,
  and with a freshly minted id at each end nothing joins them. The default is
  unchanged — a fresh id per call, cache hit or miss — because a cache hit is a
  repeat rather than a continuation, and only a caller can tell those apart.

  A record carries **no environment**: core cannot know whether it runs in a
  browser, on a server, or at an edge, so the sink implementation stamps it.
  `decisionSinkRing` requires one, and is bounded by default (500) unlike
  `decisionCacheLayer` — a record log is long-lived by nature, where a cache is
  usually scoped to one request.

  See BEH-QD-181–186, INV-QD-035, INV-QD-036, ADR-QD-044.

- 73508bb: A record can cross a process boundary.

  An in-memory sink hands a consumer real objects. Anything that crosses a
  boundary — a socket to a devtools page, a replica forwarding to a shared store, a
  serverless function shipping its log before it dies — needs a form that survives
  JSON and can be rebuilt on the far side, and `SinkRecord` had none.

  `toWire` / `fromWire` project between the record and its wire shape;
  `encodeRecord` / `decodeRecord` go through the schema. The wire shape lives
  beside the record it describes rather than inside whichever transport carries it
  first, because it is a contract two processes agree on.

  **Decoded as untrusted.** A record crossing a process boundary crosses a trust
  boundary, which is the reasoning ADR-QD-002 applies to policies. `decodeRecord`
  validates rather than casts, so a payload naming a policy shape the ADT does not
  have is refused rather than walked.

  **Errors carry their stable code.** `ERROR_CODES` has said since it was written
  that it exists "for logging and cross-process correlation"; this is that use. The
  code is written on encode and **ignored on decode** — the tag rebuilds the error,
  because trusting a sender's code to choose a class would let it name one error
  and receive another.

  The mapping is hand-written, and that is forced: AGENTS.md §4 requires
  `Data.TaggedError` and explicitly not `Schema.TaggedErrorClass`, so the errors
  cannot be Schema-derived where they are defined. A round-trip property over
  generated policies stands in for the gate the policy codec gets.

  Two losses are recorded rather than hidden:
  - an error's `cause` is `unknown` — possibly an `Error`, a circular object, or a
    function — so it is **rendered to a string**. An `Error` keeps its message; a
    value whose `toString` throws yields a marker, because the encoder a transport
    calls must never be able to break the thing it observes.
  - an explicitly-`undefined` optional field arrives **absent**, since
    `Schema.optional` drops absent keys. Both read as `undefined`.

  A decision record naming neither outcome decodes to a `Failed` that says so.
  Unreachable for anything this library encodes, but the wire is untrusted, and a
  row reading "the sender sent neither outcome" beats a silently dropped record.

  See BEH-QD-199, BEH-QD-200.

- 0363a5a: A denial now explains itself where it surfaces.

  `renderTrace(trace, options?)` renders an evaluation tree as plain text — the
  decision-side counterpart to `renderExplanation`. An explanation says what a
  _rule_ requires and takes no subject; a trace says what _happened_ to one
  subject. Both renderings now live in the library, and neither derives from the
  other.

  `AccessDenied` gained a `trace` field. Its doc comment had claimed to carry one
  since it was written; it did not. Enforcement is where most callers meet a
  denial — `assert`, `enforce`, `enforceProjected`, `guard`, the `@qadi/promise`
  rejection, the `@qadi/http` status mapping — and it was the one path that built
  the whole tree and then dropped it, keeping only the root sentence.

  **Breaking**: `AccessDenied` now requires `trace`. Code constructing one
  directly must pass it; code catching one is unaffected.

  Unchanged on purpose: `toResponse` still returns an empty body for every
  enforcement tag, and hydration still withholds the trace by default. A trace
  names every node's tag, its label and why it refused — it belongs in a log, an
  error or a test failure, not a response body.

  See ADR-QD-039, BEH-QD-054, BEH-QD-144.
