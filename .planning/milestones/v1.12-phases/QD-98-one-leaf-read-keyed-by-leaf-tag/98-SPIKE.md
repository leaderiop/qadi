# Phase 98: the spike

The name slice and the keyed read, each built on a scratch clone, measured there, and registered as patches before any number. Nothing
under `packages/` or `scripts/` of the main tree moved. Scratch root: `$TMPDIR/qd98` (removed at the end of plan 10).

## The slice

Built on a scratch clone of `b377328f` as two commits, `37f2becf` (`refactor(98-12): state the missing-resource name once on each scoped
port's description`) and `6d7e41f5` (`fix(98-12)!: a scoped read and its judgement fail typed whatever the leaf's name holds`).

The refactor:

- `PortDescription.ts` exports `ScopedName<L>`, `{ readonly leafName: (leaf: L) => string }`.
- `decisionHistoryPort`, `relationshipResolverPort` and `signatureHistoryPort` are each typed `PortDescription<…> & ScopedName<…>`.
  Each is a spread of `makePortDescription({ … })` plus `leafName`: `leaf.event`, `leaf.relation` and `leaf.meaning` respectively.
- `requireResourceId(scoped, resourceId, named, leaf)` takes the description and the leaf, and calls `named.leafName(leaf)` only on
  failure.
- `readScoped` has no `relation` parameter. Its `d` is typed `DescriptionOf<K> & ScopedName<ScopedLeafOf<K>>`.
- The acted and signature judgements pass their own description.
- The acted site refusal reads `decisionHistoryPort.leafName(leaf)` through `isEvent`.

The fix:

- `MissingResourceId.relation` is `Schema.optional(Schema.String)`.
- `requireResourceId` builds `new MissingResourceId(isName(name) ? { relation: name } : {})` with
  `isName = Schema.is(Schema.String)`.
- `SinkCodec.test.ts`'s refused `{ _tag: "MissingResourceId" }` row moves to a round-trip row, "a MissingResourceId with no relation
  round-trips without one".
- Gate 14's consumer probes the optional member (`Extract<MissingResourceId["relation"], undefined>`).

Failing lists, measured by `pnpm exec vitest run --project core --project http` on the clone (`spike/failing-slice.txt`):

- after the refactor: exactly the 94 RED rows (every title holding "without a relation"), 3457 passed;
- after the fix but before its test edit: one row, SinkCodec's refused payload;
- after the fix: none, 3552 passed.

The edited paths of each commit are in `spike/slice-refactor.files` and `spike/slice-fix.files`.

The slice gate (`98-check.mjs typing --gate --slice` on the fix commit, gate 14 included) exited 0 at every step. Its last line:

```
typing: pass
```

## The keyed read

Built on a variant clone of the slice clone as one commit, `ae7e88a9` (`refactor(98-14): read every port leaf through one table keyed
by its tag`). The source edit is `PortAccess.ts`, `Walk.ts` and `Predicate.ts` only.

- `LEAF_READS: { readonly [T in PortLeafTag]: LeafRead<T> }`, one module-scope table.
  - `PortLeafTag` is derived from the five descriptions' `asks` keys, so a tag added to an `asks` is a TS2741 here.
  - Every entry is its port's own `Effect.fn(d.span)`, made once at load by one builder, `leafRead(d, route)`, from the description
    and a route.
  - A route builds the request through `d.asks` and calls `readScoped` (acted, relationship, signature) or `readUnscoped` (custom,
    attribute).
  - Both acted tags share one entry, `actedLeafRead`.
- `HasAttribute`'s entry consults the subject first, outside any traced call. A hit opens no span; a miss calls `resolveAttribute`,
  the builder's `qadi.attribute` read.
- One type-level table, `LeafReadTypes`, states per tag the interpreter admitted (`LeafInterpreters`: both interpreters for the
  attribute and acted tags, `"evaluate"` alone for relationship, custom and signature), the port's answer and service, and the error.
  - The error is the port's own, plus `MissingResourceId` for a `ScopedLeafTag`.
  - `LeafReadError<L>` drops `MissingResourceId` for a leaf of `scope: "Any"`, so an `AnyActedLeaf` read keeps `toPredicate`'s
    errors what they are.
- `readLeaf(interpreter, subject, leaf, resource)` is the one accessor. It has one public signature, generic in the leaf, and its
  implementation indexes `LEAF_READS[tag]` with `tag: T = leaf._tag`. There is no `Match`, no `switch` and no run-time admissibility
  check: a translator's read of an evaluator-only leaf is a compile error.
- The five read exports are deleted, not aliased. `Walk.ts` and `Predicate.ts` call `readLeaf`, the attribute calls with `undefined`
  as the resource. `servePortRead` keeps `Effect.withSpan(d.span)`.
- No `as`, `!`, `any`, `switch`, `Effect.fnUntraced` or module-scope `let`. `pnpm lint` passes with no budget moved.

### Failing list and the moved tests

The keyed source alone, before its test edits, measured on the clone (`spike/failing-keyed.txt`):

- vitest: 297 tests failed in 7 of 108 files (`DecisionHistory`, `LeafRowAgreement`, `MissingResourceName`, `PortFacts.characterisation`,
  `PortRemote`, `SignatureHistory`), and `PortAccess.test.ts` failed to load (`readAttribute is not a function`), so its 69 tests did
  not run;
- tstyche: `PortAccess.tst.ts` alone, TS2305 on the five deleted names.

With the test edits: none fails, 3552 passed, the same count as the slice. tstyche passes 87 of 87 files in both passes.

The test edits (`bench/keyed-read-tests.patch`, listed in `spike/keyed-read.files`):

- `PortAccess.test.ts`: the five per-read defect cases become one leaf-tag table, `rows`. Each row is `{ tag, title, run }` and keeps
  its title and its literals, and one loop makes an `it.effect` per row. The three existing tables keep their rows; every call is
  `readLeaf` with the argument the mapping adds. No span expectation was rewritten, so none needed `encodeSpan`/`decodeSpan`: the
  span assertions keep their existing form.
- `PortAccess.tst.ts`: every pin is re-expressed through `expect(paramsOf(readLeaf))` and `expect(readLeaf(…))`, mapped as
  `98-check.mjs`'s `ARG_MAP` maps it. The file declares `paramsOf` as `EvaluationSpan.tst.ts` does.
- `DecisionHistory`, `LeafRowAgreement`, `MissingResourceName`, `PortFacts.characterisation`, `PortRemote` and `SignatureHistory`
  change their import line and their call sites only. Each call is `readLeaf`, with `"evaluate"` first for a relationship, custom or
  signature call.
- The comment in `features/features/port-calls/port-calls.steps.test.ts` and `scripts/check-house-style.mjs`'s `UNTRACED_BUDGET` doc
  comment now name `readLeaf`/`LEAF_READS`.
- `AGENTS.md`:
  - §5's paragraph now names `LEAF_READS` and `readLeaf`, in present tense.
  - §6's `PortAccess.tst.ts` row keeps its count, 9 callable and 0 constructable, and now says the pins go through `paramsOf(…)`.
  - The `Params<F>` example now cites `Diagnostics.tst.ts`, the one file still using it, and the `paramsOf` example adds
    `PortAccess.tst.ts`.
- Recounts: `NOT_CALLABLE_PIN_BUDGET` stays 9 for `PortAccess.tst.ts`, the same pins under a new subject. `PORT_DOUBLE_BUDGET` stays 2
  and `SPAN_KEY_LITERAL_BUDGET` stays 3 for `PortAccess.test.ts`. No budget count moved, and `pnpm lint` passes.

### Base titles of `PortAccess.test.ts` and their rows

All 69 base titles run under the keyed read with the same full title, in the same order (vitest's JSON report on both clones). Five
moved into the leaf-tag table; the rest are kept.

| Base title | Fate | Row |
| ---------- | ---- | --- |
| catchPortDefect > a typed failure passes through as the same instance | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| catchPortDefect > a defect becomes the typed error carrying it | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| catchPortDefect > a synchronous throw becomes the typed error | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| catchPortDefect > an interruption is never converted | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| catchPortDefect > a cause with both a Fail and a Die passes through unchanged | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| catchPortDefect > a cause with a Die and an Interrupt is converted | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| catchPortDefect > a success is untouched | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a read's defect error is its port description's > AttributeResolver | moved | the `HasAttribute` row of the leaf-tag table `rows` in the same `describe`, the same title, read through `readLeaf` |
| a read's defect error is its port description's > DecisionHistory | moved | the `HasActed` row of the leaf-tag table `rows` in the same `describe`, the same title, read through `readLeaf` |
| a read's defect error is its port description's > RelationshipResolver | moved | the `HasRelationship` row of the leaf-tag table `rows` in the same `describe`, the same title, read through `readLeaf` |
| a read's defect error is its port description's > CustomPredicate, whose reason is still the rendered cause | moved | the `HasCustom` row of the leaf-tag table `rows` in the same `describe`, the same title, read through `readLeaf` |
| a read's defect error is its port description's > SignatureHistory | moved | the `HasSignature` row of the leaf-tag table `rows` in the same `describe`, the same title, read through `readLeaf` |
| a read is one body, locally and served (ARCH-47) > a signature question leaves equal local and served spans, apart from the interpreter | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a read is one body, locally and served (ARCH-47) > the signature answer keys are the struct's, and onFile is recorded on neither span | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a read is one body, locally and served (ARCH-47) > a served read whose store throws is the port's typed error, never a defect | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > AttributeResolver > readAttribute under evaluate > leaves equal spans, apart from the interpreter, when answered | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > AttributeResolver > readAttribute under evaluate > a store that fails is the port's typed error on both, with the same question | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > AttributeResolver > readAttribute under evaluate > a store that dies is the port's typed error on both, never a defect | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > AttributeResolver > readAttribute under evaluate > a store that throws is the port's typed error on both, never a defect | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > AttributeResolver > readAttribute under evaluate > counts once in the asker's own metric and never in the served one | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > AttributeResolver > readAttribute under toPredicate > leaves equal spans, apart from the interpreter, when answered | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > AttributeResolver > readAttribute under toPredicate > a store that fails is the port's typed error on both, with the same question | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > AttributeResolver > readAttribute under toPredicate > a store that dies is the port's typed error on both, never a defect | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > AttributeResolver > readAttribute under toPredicate > a store that throws is the port's typed error on both, never a defect | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > AttributeResolver > readAttribute under toPredicate > counts once in the asker's own metric and never in the served one | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > DecisionHistory > askActed, scope Any, under evaluate > leaves equal spans, apart from the interpreter, when answered | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > DecisionHistory > askActed, scope Any, under evaluate > a store that fails is the port's typed error on both, with the same question | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > DecisionHistory > askActed, scope Any, under evaluate > a store that dies is the port's typed error on both, never a defect | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > DecisionHistory > askActed, scope Any, under evaluate > a store that throws is the port's typed error on both, never a defect | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > DecisionHistory > askActed, scope Any, under evaluate > counts once in the asker's own metric and never in the served one | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > DecisionHistory > askActed, scope Any, under toPredicate > leaves equal spans, apart from the interpreter, when answered | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > DecisionHistory > askActed, scope Any, under toPredicate > a store that fails is the port's typed error on both, with the same question | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > DecisionHistory > askActed, scope Any, under toPredicate > a store that dies is the port's typed error on both, never a defect | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > DecisionHistory > askActed, scope Any, under toPredicate > a store that throws is the port's typed error on both, never a defect | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > DecisionHistory > askActed, scope Any, under toPredicate > counts once in the asker's own metric and never in the served one | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > DecisionHistory > askActed, scope Resource > leaves equal spans, apart from the interpreter, when answered | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > DecisionHistory > askActed, scope Resource > a store that fails is the port's typed error on both, with the same question | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > DecisionHistory > askActed, scope Resource > a store that dies is the port's typed error on both, never a defect | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > DecisionHistory > askActed, scope Resource > a store that throws is the port's typed error on both, never a defect | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > DecisionHistory > askActed, scope Resource > counts once in the asker's own metric and never in the served one | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > RelationshipResolver > askRelationship > leaves equal spans, apart from the interpreter, when answered | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > RelationshipResolver > askRelationship > a store that fails is the port's typed error on both, with the same question | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > RelationshipResolver > askRelationship > a store that dies is the port's typed error on both, never a defect | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > RelationshipResolver > askRelationship > a store that throws is the port's typed error on both, never a defect | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > RelationshipResolver > askRelationship > counts once in the asker's own metric and never in the served one | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > CustomPredicate > askCustom > leaves equal spans, apart from the interpreter, when answered | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > CustomPredicate > askCustom > a store that fails is the port's typed error on both, with the same question | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > CustomPredicate > askCustom > a store that dies is the port's typed error on both, never a defect | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > CustomPredicate > askCustom > a store that throws is the port's typed error on both, never a defect | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > CustomPredicate > askCustom > counts once in the asker's own metric and never in the served one | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > SignatureHistory > askSignature, scope Any > leaves equal spans, apart from the interpreter, when answered | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > SignatureHistory > askSignature, scope Any > a store that fails is the port's typed error on both, with the same question | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > SignatureHistory > askSignature, scope Any > a store that dies is the port's typed error on both, never a defect | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > SignatureHistory > askSignature, scope Any > a store that throws is the port's typed error on both, never a defect | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > SignatureHistory > askSignature, scope Any > counts once in the asker's own metric and never in the served one | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > SignatureHistory > askSignature, scope Resource > leaves equal spans, apart from the interpreter, when answered | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > SignatureHistory > askSignature, scope Resource > a store that fails is the port's typed error on both, with the same question | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > SignatureHistory > askSignature, scope Resource > a store that dies is the port's typed error on both, never a defect | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > SignatureHistory > askSignature, scope Resource > a store that throws is the port's typed error on both, never a defect | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a local read equals a served read, port by port (ARCH-47) > SignatureHistory > askSignature, scope Resource > counts once in the asker's own metric and never in the served one | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a missing resource id still leaves its question on the span (D-07) > askActed | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a missing resource id still leaves its question on the span (D-07) > askRelationship | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a missing resource id still leaves its question on the span (D-07) > askSignature | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a scoped read reaches its port only with the id its leaf's scope calls for (INV-QD-288) > askActed at Resource scope | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a scoped read reaches its port only with the id its leaf's scope calls for (INV-QD-288) > askSignature at Resource scope | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a scoped read reaches its port only with the id its leaf's scope calls for (INV-QD-288) > askActed at Any scope | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| a scoped read reaches its port only with the id its leaf's scope calls for (INV-QD-288) > askSignature at Any scope | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| readAttribute consults the resolver only for a key the subject does not own > an own key, even one holding undefined, never reaches the resolver | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |
| readAttribute consults the resolver only for a key the subject does not own > a missing key and an inherited name each reach the resolver once | kept | the same title and assertions; its read is `readLeaf` with the argument the mapping adds |

### Findings

- **`LeafRowAgreement.test.ts` is not an import-line-only edit.** Its import line changes, and so do four calls. Two are inside its
  adapters `readSignatureThroughPort` and `readActedThroughPort`, which the held-file rule admits. The other two are inside
  `readSignatureThroughSpan` and `readActedThroughSpan`, which it does not. The acted calls are a rename (`askActed` → `readLeaf`).
  The signature calls also gain `"evaluate"` first, because `readLeaf` takes the interpreter for every tag. So the earlier-checks
  prediction "a keyed read landing edits `LeafRowAgreement.test.ts:25`'s import line only" is falsified by the measurement. The
  `97-check.mjs base-pins-held` row will report the two span readers on a landing, and plan 14/19 must correct that row by a reviewed
  edit.
- **`MissingResourceName.test.ts` also changes its call sites**: the four entries of its read table become `readLeaf` calls, not only
  its import line.
- **`Evaluate.test.ts` needs no edit.** It imports none of the five reads; it names three of them in comments only.
- **Stale mentions of the five names remain outside the three source files.** They are doc comments in `AttributeResolver.ts`,
  `CustomPredicate.ts`, `DecisionHistory.ts`, `RelationshipResolver.ts`, `SignatureHistory.ts`, `Signature.ts`, `Policy.ts`,
  `Resource.ts`, `packages/core/bench/Evaluate.bench.ts`, `packages/http/src/QadiHttpError.ts` and
  `packages/audit/src/SignatureCapturePort.ts`. There are also two fixture strings in `scripts/check-house-style.mjs`'s
  `signature-row-leaf` self-test, and prose in `examples/nextjs-newsroom` and the spec. The keyed patch keeps to the three files its
  plan names. The landing's sweep must restate these.

## The typing gate

Run on a fresh variant clone of the slice clone with exactly `bench/keyed-read.patch` and `bench/keyed-read-tests.patch` applied
(`git apply --index`). Its tree equals the keyed commit's (`1fc325a5`). Command:

```
98-check.mjs typing --gate --variant packages/core/test/PortAccess.tst.ts --clone <it> --out spike/typing.txt
```

Every step exited 0: `tsc -b` with declaration emit, `tsc -p tsconfig.test.json --noEmit`, both tstyche passes, `pnpm lint`,
`pnpm circular`, and the core and http suites. Every base pin maps to a variant pin of equal expectation; `spike/pins.tsv` lists the
22 pins, all equal. Its last line:

```
typing: pass
```

No obstacle: every allowed form compiled.

## The span probe

`spike/span-probe.base.test.ts` reads the slice's five reads, and `spike/span-probe.keyed.test.ts` reads `readLeaf`. Each was copied
into its clone's `packages/core/test/`, run there and deleted. Each makes one read per tag: `HasAttribute` missing on the subject,
`HasActed` at `Resource` scope, `HasNotActed` at `Any`, `HasRelationship`, `HasCustom`, and `HasSignature` at `Resource`. Each read
runs under `collectingTracer` with a scripted port that answers, then again under one that dies (`PortReply.die`). The records are
`spike/span-base.json` and `spike/span-keyed.json`.

- **Span names, attribute maps and span counts: equal for all six tags.** Each read opens exactly one span, named for its port.
- **The typed error of a forced defect: equal for five tags.** `HasCustom` differs only in `reason`, which is `Cause.pretty` of the
  cause and so carries the frames below.
- **The frames differ, as the builder makes them.**
  - Slice: each read's frames name its own definition. `qadi.hasCustom (PortAccess.ts:566)` is `askCustom`'s `Effect.fn` line;
    `qadi.acted (PortAccess.ts:537)` is inside `askActed`; `qadi.attribute (PortAccess.ts:464)` is inside `readAttribute`. Where the
    read is called directly, the call-site frame names the caller (`span-probe.base.test.ts:53`, `:59`, `:65`).
  - Keyed: the definition frame of every entry is the builder's line, `qadi.hasCustom (PortAccess.ts:435)`, where `leafRead` calls
    `Effect.fn`. The call-site frame of every entry is `readLeaf`'s dispatch line, `PortAccess.ts:661`, and no longer the caller's.
    The attribute entry's frame is `resolveAttribute`'s call inside the entry (`PortAccess.ts:617`).
  - So a keyed trace still names the span and the port, but its frames stop at `readLeaf`. The interpreter's call site (`Walk.ts`'s or
    `Predicate.ts`'s line) is the frame above it, and Effect does not record it.

## The registered patches

| Patch | SHA-256 |
| ----- | ------- |
| `spike/slice-refactor.patch` | `09b03473eb85de199e963bb904c004f1a1de94a958d102c5ece1d48b9a622069` |
| `spike/slice-fix.patch` | `633e65c1d49ec592d847b88fc884a74aa60ada7a068df479710d17fe68f509f6` |
| `bench/slice.patch` | `79ad788d212cc338766292c4fadb3b5b8bd1bdf58864cf0f919d9c40e91423fe` |
| `bench/keyed-read.patch` | `d1eecbef5cbc73f75a8e039a3e4c598ad0bcd6c0c0f43827326aa2c48223ab58` |
| `bench/keyed-read-tests.patch` | `203e6f0ca2e8e0cfd5bd2212533c4e3a4b9df39574ec0cc4c722fde35e760eeb` |

Each was made with `git diff --binary --full-index --no-color --no-ext-diff`:

- `bench/slice.patch`: the base to the fix commit, over `packages/core/src`;
- `bench/keyed-read.patch`: the fix commit to the keyed commit, over `packages/core/src`;
- `bench/keyed-read-tests.patch`: the rest of the keyed commit outside `.planning/` and `packages/core/src`.

The two variants of `## Plan 10`, `k` (an entry made with `Effect.fnUntraced`) and `l` (a `switch` on the leaf's tag), are each seen
failing through `pnpm lint` in `98-RED-EVIDENCE.md`. No timing number exists.
