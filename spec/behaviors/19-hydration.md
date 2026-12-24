# 19 — Decision Hydration

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-19                                    |
> | Revision       | 1.64                                           |
> | Effective Date | 2026-10-08                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.64 (2026-12-24): BEH-QD-231: a payload hydrated again before any answer is counted once (ADR-QD-256, CCR-QD-646)<br>1.63 (2026-12-05): BEH-QD-230's count reads eleven since CCR-QD-536 (CCR-QD-539)<br>1.62 (2026-12-05): two payload drop reasons StaticPayload and PayloadWithFailure join the table, eleven in all (ADR-QD-240, CCR-QD-536)<br>1.61 (2026-12-03): BEH-QD-882: a ref's name is an invariant phantom field, so the brand is made by a generic Brand.nominal with no overload (CCR-QD-511)<br>1.60 (2026-12-03): BEH-QD-886: a reply row's static type carries no subjectKey; the keyless arms are their own arms (CCR-QD-511)<br>1.59 (2026-12-03): BEH-QD-882: a ref's type names its policy (PolicyRefOf); BEH-QD-892: the constructors as built, the projection rule and the export enumeration (CCR-QD-511)<br>1.58 (2026-12-03): BEH-QD-880, BEH-QD-881 and BEH-QD-886: a resource's envelope depth bound and keyless decisions reply rows (ADR-QD-230, CCR-QD-511)<br>1.57 (2026-12-03): Effect UI page state is the renderer's own State, read only by readPageState (BEH-QD-896, CCR-QD-511)<br>1.56 (2026-12-03): BEH-QD-886: the unkeyed-subject warning's refusal tag is its qadi.key_refusal log annotation (code review WR-02, CCR-QD-510)<br>1.55 (2026-12-03): BEH-QD-886: TooLarge is the sixth refusal reason, a transport's, and the unkeyed-subject warning names the refusal's tag (ADR-QD-229, CCR-QD-510)<br>1.54 (2026-12-03): BEH-QD-887 new: a test builds a seed from partial fields (CCR-QD-509)<br>1.53 (2026-12-03): BEH-QD-886 new: a decisions request is answered for the session own subject, or refused before any evaluation (ADR-QD-228, CCR-QD-509)<br>1.52 (2026-12-03): BEH-QD-884 new: a decision is keyed by the part of the resource its policy reads (ADR-QD-228, CCR-QD-509)<br>1.51 (2026-12-03): BEH-QD-883: the subject key (subjectKeyOf) digests the id and grants through effect/crypto (CCR-QD-509)<br>1.50 (2026-12-03): BEH-QD-882 new: a policy is sent by reference, and a reference resolves only to the same policy (ADR-QD-228, CCR-QD-509)<br>1.49 (2026-12-03): BEH-QD-880 and BEH-QD-881: the seed's allow-listed wire form and the canonical resource and subject wire forms (ADR-QD-228, CCR-QD-509)<br>1.48 (2026-12-03): BEH-QD-879 new: a waiting seed is read as its verdict only for its own subject key (ADR-QD-228, INV-QD-463, CCR-QD-509)<br>1.47 (2026-12-03): BEH-QD-878: the seed records, the verdict table and the agreement rule are core's, stated once (ADR-QD-228)<br>1.46 (2026-12-02): BEH-QD-845's second residual: the second residual names its condition: read with its seed given while its own subject was held (code review finding WR-05, CCR-QD-506)<br>1.45 (2026-12-02): BEH-QD-845: the second residual and the probe in its Tests (ADR-QD-226, CCR-QD-506)<br>1.44 (2026-12-02): BEH-QD-865 says what its tests observe and what rests on review<br>1.43 (2026-12-02): BEH-QD-865 says the seam gate reads the planner and emitter calls only, and the hold rule is pinned by tests (code review finding IN-01, CCR-QD-505)<br>1.42 (2026-12-02): BEH-QD-864 says what its test holds and what stops a lookup returning (code review finding WR-01, CCR-QD-505)<br>1.41 (2026-12-02): BEH-QD-863 to BEH-QD-867 new: planHydration returns its verified seeds as values, planning has no effect, hydrateWith is the one place hydration opens a question and holds a seed, the lookup takes the question, and a seed's content is asserted on the plan; BEH-QD-803 and BEH-QD-832 restated (ARCH-150, ADR-QD-225, CCR-QD-505)<br>1.40 (2026-11-30): BEH-QD-832 new: the hydration vocabulary is declared in HydrationEvent.ts and the root names it there; BEH-QD-695 restated and retitled, and BEH-QD-792's requirement restated (ARCH-146, ADR-QD-212, CCR-QD-491)<br>1.39 (2026-11-27): BEH-QD-801 to BEH-QD-804 new: each side's events, its reporter slot, the plan and the one dehydrate entry point; BEH-QD-146, 231, 686 and 690 restated (ARCH-140, ADR-QD-206, CCR-QD-485)<br>1.38 (2026-11-28): BEH-QD-845: the record of the subjects held is the registry's, shared by every atom set in it (CCR-QD-496)<br>1.37 (2026-11-28): BEH-QD-845: an atom-set swap keeps the rule; every commit writes every carried atom set (ADR-QD-217, CCR-QD-496)<br>1.36 (2026-11-28): BEH-QD-845: the record's writers include update and modify, a node given two initial values records at its first write, a sign-out after a reset is a departure, the residual is pinned, and an atom-set swap is not yet seen (ADR-QD-217, CCR-QD-496)<br>1.35 (2026-11-28): BEH-QD-845, BEH-QD-517: the literal rule again; a registry's record of the subjects it has held spends the seed whether or not its question was read (ADR-QD-217, CCR-QD-496)<br>1.34 (2026-11-28): BEH-QD-845, BEH-QD-517: a spend is what a read of the question sees; a change made and undone while nothing reads it is not seen (ADR-QD-217, CCR-QD-496)<br>1.33 (2026-11-28): BEH-QD-845 new: a seed is spent when its registry's subject is another, or leaves; BEH-QD-151, BEH-QD-517 and BEH-QD-152 restated (ADR-QD-217, CCR-QD-496)<br>1.32 (2026-11-27): BEH-QD-268: the hydration payload is version 3, read alone (ADR-QD-214, CCR-QD-493)<br>1.31 (2026-11-26): BEH-QD-792 new: the hydration entry points live in the hydration engine, and hydrateDecisions takes any value with the hydrate capability (ARCH-138, ADR-QD-204, CCR-QD-483)<br>1.30 (2026-11-25): BEH-QD-231 points to BEH-QD-761 (CCR-QD-477)<br>1.29 (2026-11-22): BEH-QD-695: the table comparison detects a row changed without review (ARCH-118, CCR-QD-463)<br>1.28 (2026-11-22): BEH-QD-695: each reporter is resolved when its row says; the resolver sentence names the one resolver (ARCH-118, ADR-QD-184, CCR-QD-463)<br>1.27 (2026-11-22): BEH-QD-686 and BEH-QD-690's prose is rewrapped to the file's width<br>1.26 (2026-11-22): BEH-QD-686: no type checks that code collects an entry under a reason (ADR-QD-183, CCR-QD-462)<br>1.25 (2026-11-22): BEH-QD-688 and BEH-QD-690: the compiler cannot check that a call site raises a producer, and the characterisation's rows are unchanged, not unedited (ADR-QD-183, CCR-QD-462)<br>1.24 (2026-11-22): BEH-QD-686 to BEH-QD-690: each side's drop events come from one record of buckets, every whole-payload reason has a stated producer, the order is declared once per side and every bucketed entry is counted once (ADR-QD-183, CCR-QD-462)<br>1.23 (2026-11-22): BEH-QD-230 amended: a reporter's thrown value is named through thrownMessage, once, so the containment holds whatever was thrown (ADR-QD-182, CCR-QD-461)<br>1.22 (2026-11-15): BEH-QD-556 added; BEH-QD-148 amended: a seed's fields are the wire's (ADR-QD-157, CCR-QD-435)<br>1.21 (2026-11-14): BEH-QD-151 amended: the announced guard is in SeededQuestion.ts (ADR-QD-155, CCR-QD-433)<br>1.20 (2026-11-14): BEH-QD-517 and BEH-QD-518: Source names SeededQuestion.ts (ADR-QD-155, CCR-QD-433)<br>1.19 (2026-11-14): BEH-QD-230 and BEH-QD-231 amended: each drop reason is a row with its kind; four payload-level reasons (ADR-QD-152, CCR-QD-430)<br>1.18 (2026-11-12): BEH-QD-517 and BEH-QD-518 new; BEH-QD-149, BEH-QD-151 and BEH-QD-152 restated: a seed is held by its question (ADR-QD-149, CCR-QD-427); BEH-QD-151's second requirement reads "a re-check" as the Success(previous, waiting) result of an invalidation, a seed still covering any Initial result until this client answers<br>1.17 (2026-11-12): BEH-QD-230 and BEH-QD-269 decode through untrustedDecoder; BEH-QD-259 restated (exceedsJsonDepth is no longer barrel-reachable); the ninth reason PayloadTooDeep; BEH-QD-488 new (ARCH-78, CCR-QD-421)<br>1.16 (2026-11-10): BEH-QD-146 — dehydrateDecisions never throws: an unencodable policy is left out as UnencodablePolicy; DehydrateOptions.onDropped takes the one HydrationDrop shape; BEH-QD-152 — a throwing onHydrationMismatch is contained; BEH-QD-230 — HydrationDrop gains its reason parameter, eight reasons, a supplied reporter cannot change the outcome (ReporterThrew, every environment); BEH-QD-231 — a refused payload is counted at least once, including with no entries (ARCH-60, CCR-QD-398)<br>1.15 (2026-11-08): BEH-QD-146 — the subject filter, its count, its report and the envelope are one engine function, dehydrateWith, which dehydrateDecisions delegates to; the payload builders are reachable by no other path (ARCH-51, ADR-QD-078 amendment, CCR-QD-390)<br>1.14 (2026-10-08): BEH-QD-151 — a re-check's ports may be remote; links behaviour 34 (ARCH-31, CCR-QD-382)<br>1.13 (2026-10-08): BEH-QD-148 — a `Disclosed` seed that contradicts its own trace (verdict, `visibleFields`, `obligations` or a denial's `reason`) is dropped as `MalformedEntry`, by `@qadi/core's` `decisionDisagreement` (ADR-QD-106, INV-QD-170, CCR-QD-301)<br>1.12 (2026-10-08): BEH-QD-231 — hydration counts are written to and read from the default registry, by construction (ARCH-45, CCR-QD-269)<br>1.11 (2026-10-08): BEH-QD-230 — a refusal of the whole payload is announced as a refusal (`HydrationDrop.wholePayload`), the "two whole-payload refusals" count is corrected to the three it names, and each reason's meaning is `hydrationDropMeaning(reason)`; BEH-QD-231/232 name the panel's sentence as its `summary` (ADR-QD-041 amendment, CCR-QD-203)<br>1.10 (2026-10-06): BEH-QD-268 — the version-1 payload reader is removed as scheduled: only `version: 2` is read, and a payload with no `version` is dropped whole as `UnsupportedPayloadVersion`; `DehydratedDecisionsV1`, `DehydratedEntryV1` and `DehydratedPayload` removed, so BEH-QD-145's `hydrateDecisions` takes `DehydratedDecisions` (ADR-QD-078 amendment, CCR-QD-182)<br>1.9 (2026-10-05): references to `SinkCodec.ts`'s retired `decodeRecordWire`/`decodeSinkRecordWireUnknown` now name `decodeSinkRecord` (ADR-QD-095, CCR-QD-179)<br>1.8 (2026-10-04): ARCH-05 — hydration is one module. BEH-QD-147: withholding is a tagged `Withheld` disclosure on the wire, not a reduced trace and a stand-in "hydrated" reason. BEH-QD-148/149: a hydrated decision is a `SeededAllow`/`SeededDeny`, a type of its own, and a seed reads as a non-`waiting` success holding a `SeededDecision`. BEH-QD-152: `HydrationMismatch.seeded` is a `SeededDecision`; the "stand-in naming nothing" reason for naming the policy from `decided.trace` was wrong (a default payload named the real root) and is replaced by the true one. BEH-QD-230: `UnregisteredAtoms` removed (the atom set owns the capability, so the situation cannot arise), `UnsupportedPayloadVersion` and `MalformedPayload` added, and `hydrateDecisions` never throws. New BEH-QD-268 (the payload is versioned) and BEH-QD-269 (a malformed envelope is dropped, never thrown on). `BEH-QD-145`'s `hydrateDecisions` takes `DehydratedPayload` (CCR-QD-156)<br>1.7 (2026-09-09): BEH-QD-230 gains an explicit requirement that `decodeEntryFields`/`decodePolicy` reject an excess property in an entry or its embedded `Policy` — both called `Schema.decodeUnknownOption` with no `ParseOptions` at all, unlike every one of `Policy.ts`'s own untrusted entry points and `SinkCodec.ts`'s `decodeSinkRecordWireUnknown` (CCR-QD-139); an excess-carrying entry now decodes with `UNTRUSTED_DECODE_OPTIONS` and is refused rather than silently accepted with the extra key dropped (issue #105, CCR-QD-144)<br>1.6 (2026-09-08): BEH-QD-259 — a fifth hydrate-side drop reason, `EntryTooDeep`: `hydrateDecisions` now runs `exceedsJsonDepth` ahead of any recursive `Schema` decode, closing the one recursive decode boundary left unguarded; the total across both ends is six, not five (issue #78, CCR-QD-139)<br>1.5 (2026-09-08): BEH-QD-230 corrected — a fourth hydrate-side silent exit, `MalformedEntry` (a field other than `policy` failing `DehydratedEntry`'s shape check, before `decodePolicy` runs), was missing from the enumeration and the "three" count; the total across both ends is five, not four (CCR-QD-129)<br>1.4 (2026-08-24): BEH-QD-230–232 — hydration's three remaining silent exits announced and every entry counted; INV-QD-045, ADR-QD-052. BEH-QD-146's claim to have closed "the last quiet failure" corrected (CCR-QD-072)<br>1.3 (2026-08-23): BEH-QD-146 — `dehydrateDecisions` reports what it dropped (ADR-QD-041 shape, CCR-QD-057)<br>1.2 (2026-08-23): BEH-QD-152 added — a superseded seed is announced (ADR-QD-041, CCR-QD-056)<br>1.1 (2026-08-23): BEH-QD-151 added — a seed is superseded by this client's own answer; BEH-QD-148 scoped and BEH-QD-149 restated (ADR-QD-039, INV-QD-028, CCR-QD-052)<br>1.0 (2026-07-26): Initial release (CCR-QD-029) |

_Previous: [18 — Policy Explanation](./18-explanation.md)_

---

## BEH-QD-145: Two pure functions, no React

> **See:** [ADR-QD-028](../decisions/028-decision-hydration.md)

```ts
export const dehydrateDecisions: (
  entries: ReadonlyArray<DecisionEntry>,
  options?: DehydrateOptions,
) => DehydratedDecisions;

export const hydrateDecisions: (
  atoms: { readonly hydrate: QadiAtoms["hydrate"] }, // an atom set, or anything that forwards its `hydrate`
  dehydrated: DehydratedDecisions,
  subject: AuthSubject,
  options?: HydrateOptions,
) => InitialValues;
```

```
REQUIREMENT: Both functions MUST be synchronous and free of React imports.
             `hydrateDecisions` MUST return a value assignable to
             `QadiProviderProps.initialValues`.
```

Seeding through `initialValues` rather than an effect after mount is the whole
point: a value written after mount shows the pending state for a frame, which is
the problem being solved. `hydrateDecisions` reads only the `hydrate` capability of
its first argument
([BEH-QD-792](#beh-qd-792-the-hydration-entry-points-live-in-the-hydration-engine-and-hydratedecisions-takes-any-value-with-the-hydrate-capability)).

Effect UI's page state is not this payload. It is the renderer's own `State`, serialised by Effect UI and read only by
`readPageState`, which refuses the whole payload on any disagreement and leaves the client to render fresh
([BEH-QD-896](./35-effect-ui.md#beh-qd-896-page-state-is-read-once-whole-or-not-at-all),
[INV-QD-465](../invariants.md#inv-qd-465-page-state-is-adopted-whole-or-not-at-all)). `dehydrateDecisions` and `hydrateDecisions` are not used there.

## BEH-QD-146: A payload is bound to one subject, and fails closed

> **Invariant:** [INV-QD-022](../invariants.md#inv-qd-022-a-hydrated-decision-belongs-to-the-subject-that-hydrates-it-and-is-read-only-by-that-subject)

```
REQUIREMENT: `DehydratedDecisions` MUST carry the subject id its decisions were
             made for.
```

```
REQUIREMENT: `hydrateDecisions` MUST seed nothing when that id is not the
             hydrating subject's, and MUST NOT throw.
```

The failure mode is a page cached or reused across users: one subject's allows
seeding another's registry, which is a privilege escalation with no lookup to
catch it. A refused payload leaves every atom `Initial`, so the client asks
properly — the page flashes, which is what would have happened without hydration
and is the correct outcome for a payload that cannot be verified.

Not throwing is deliberate. A cache misconfiguration turning into a blank page is
worse than re-deciding; trusting it would be a breach.

```
REQUIREMENT: `dehydrateDecisions` MUST drop any entry whose decision belongs to a
             different subject than the payload's.
```

```
REQUIREMENT: `hydrateDecisions` MUST drop any entry whose policy does not decode.
```

The payload is untrusted input on the client, so a malformed entry gets the same
treatment as a mismatched subject.

```
REQUIREMENT: `dehydrateDecisions` MUST NOT throw on an entry the public
             constructors build. An entry whose policy the policy schema does
             not accept MUST be left out as `UnencodablePolicy`, counted and
             reported once, and the rest of the payload MUST still be written.
```

The constructors accept what the schema refuses: `gte(NaN)`, `gte(-Infinity)` and
`hasRelationship(…, { depth: 1.5 })` all build, and the evaluator decides them,
but the schema's finite and integer checks reject them on the way out. Such an
entry is left out and the client asks the question itself, as it does for any
entry that did not cross; the payload stays JSON-safe. An entry that is both
foreign and unencodable is `ForeignSubject`: the subject filter runs first, and a
foreign entry is never encoded.

> **Corrected in CCR-QD-398 (ARCH-60).** The engine encoded each policy with
> `encodeSync`, on the stated ground that encoding a typed policy cannot fail. It
> could: `dehydrateDecisions` threw a `SchemaError` on a server's render path out
> of a function documented as total, and the entry was counted nowhere. It now
> encodes with `Schema.encodeOption` and an entry that does not encode is a
> `LeftOut` event like a foreign one.

```
REQUIREMENT: `dehydrateDecisions` MUST report what it dropped.
```

The drop is right; the silence was not. A server that accidentally mixes
subjects — a cache key that lost its user, a batch assembled from two requests —
shipped a payload of one row where it meant to ship a thousand, and saw nothing
wrong with it.

> **Correction.** This paragraph said this was "the last quiet failure left in
> hydration, the mismatch reporter having covered the other one". It was not.
> **Three** remained, all on the hydrate side, and they are the subject of
> [BEH-QD-230](#beh-qd-230-a-payload-that-seeds-nothing-says-why). The claim was
> made after closing the drop that had been *looked for*, and nothing had
> enumerated the exits (CCR-QD-072).

```ts
export interface DehydrateOptions {
  readonly includeTrace?: boolean;
  readonly onDropped?: HydrationDropReporter<DecisionEntry, DehydrationDropReason>;
}
```

`DehydrateOptions.onDropped` takes the same `HydrationDrop` record as
`HydrateOptions.onDropped` ([BEH-QD-230](#beh-qd-230-a-payload-that-seeds-nothing-says-why)),
`{ reason, entries, wholePayload }`, called once per reason with `wholePayload`
always `false`, because this side builds a payload and never refuses one. The
reasons here are `ForeignSubject` and `UnencodablePolicy`, so one function over
the whole `HydrationDropReason` serves both ends. The default is a
development-mode `console.warn`, replaced outright by a supplied callback which
then runs in production too, because a payload mixing subjects is a server-side
bug worth alerting on rather than only logging.

> **Amended in CCR-QD-398 (ARCH-60).** This paragraph read "`DehydrateOptions.onDropped`
> takes the same shape and for the same reasons", where "the same shape" meant
> only the resolution rule (a development default replaced by a supplied hook):
> the hook was handed a bare array of entries. With a second reason a bare array
> cannot say which one it is looking at, so the hook now takes the same
> `HydrationDrop`. Migrate `(entries) => …` to `(drop) => …drop.entries…`.

The default message **names no subject and no policy**, only a count. A dropped
decision belongs to another user, so printing it would be precisely the
disclosure the drop exists to prevent. A caller who supplies `onDropped` receives
the entries and decides for themselves.

It observes; it cannot change the outcome. The entries are dropped either way,
and a supplied hook that throws is contained and announced as such
([BEH-QD-230](#beh-qd-230-a-payload-that-seeds-nothing-says-why),
[INV-QD-251](../invariants.md#inv-qd-251-a-supplied-reporter-cannot-change-a-hydration-outcome)).

```
REQUIREMENT: `dehydrateDecisions` MUST build its payload only from entries it has
             already filtered to the payload's subject, counted and reported; the
             per-entry projection and the envelope MUST NOT be reachable by any
             other path.
```

Before, both builders were exported from `HydrationEngine.ts`, and "already
filtered to one subject" was stated only in a doc comment on the envelope builder,
so a second caller inside `@qadi/react` could have built a payload that skipped
the filter, its count or its report. The filter, `includeTrace` and the envelope
are planned by `planDehydration`, beside `hydrateDecisions`' `planHydration`,
and the `ForeignSubject` count and the report are `emitDehydrate`'s. The
builders are private to the planner, `dehydrateDecisions` is the planner's one
caller and the emitter's one caller on this side, and the planners are exported
for tests and kept out of the barrel
([ADR-QD-078](../decisions/078-a-seed-is-its-own-type-and-the-payload-is-versioned.md),
2026-11-08 amendment; [BEH-QD-804](#beh-qd-804-dehydratedecisions-is-the-one-dehydrate-entry-point)).
The signature and the bytes it returns are unchanged, pinned by tests written
before the change.

> **Amended in CCR-QD-485 (ARCH-140, 2026-11-27).** This paragraph named the one
> function that held the filter, the count, the report and the envelope. That
> function is folded into `dehydrateDecisions`: the plan is returned by
> `planDehydration`, which writes nothing, and the count and the report are the
> dehydrate emitter's. What the requirement requires is unchanged.

## BEH-QD-147: The trace is withheld by default

```
REQUIREMENT: A dehydrated decision MUST NOT carry its trace or a denial's reason
             unless `includeTrace` is set. What it carries instead MUST be a
             tagged `Withheld` disclosure, not a reduced trace and not a
             stand-in reason.
```

Withholding is a closed, tagged case on the wire (`disclosure: { _tag:
"Withheld" }`) and in the type (`AllowDisclosure`/`DenyDisclosure`), and
`includeTrace` is the only way to get `Disclosed`, which carries the server's own
trace and, for a denial, its reason. Before this the default shipped a single-node
"trace" and the literal reason `"hydrated"`: a projection posing as an evaluation
tree, and a sentence a `<Can fallback={(deny) => deny.reason}>` would render as if
the policy had said it.

A `Trace` names every node's `policyTag`, its `label`, and the sentence explaining
why it refused — the policy's internal structure plus which branch *this* subject
failed, shipped to a browser where any script on the page can read it.

The default is the safe direction, which is how every default in this library is
chosen ([INV-QD-007](../invariants.md#inv-qd-007-defaults-fail-closed)) — here
applied to information rather than to decisions.

```
REQUIREMENT: Obligations MUST be carried, and this MUST be documented as a
             disclosure the caller controls.
```

A UI that has to discharge a duty needs to know about it, so redacting obligations
would break the feature rather than protect it. Qadi cannot tell a sensitive
obligation attribute from an ordinary one, so a caller putting secrets there must
not hydrate that policy.

## BEH-QD-148: A hydrated decision is a projection, not a copy

```
REQUIREMENT: A hydrated decision MUST carry the same verdict, the same
             `visibleFields` and the same obligations as the server's.
```

```
REQUIREMENT: It MUST keep the server's `evaluationId`.
```

Correlating a client-side decision with a server-side log entry is the one thing
an identifier is for. `durationMillis` is likewise the server's, and is preserved
rather than zeroed so it cannot be mistaken for a client measurement.

> **Scope, amended in CCR-QD-052.** This is a requirement on the payload and on
> the decision rebuilt from it — not a guarantee about what a consumer will read.
> Per [BEH-QD-151](#beh-qd-151-a-seed-is-superseded-by-this-clients-own-answer) a
> seed is superseded the moment this client answers, and for a policy that
> evaluates synchronously that is the first read — so the id observed is the
> client's own. That is the honest outcome: the decision on screen is the one this
> client made. The correlation remains available wherever the seed is what is
> being read, which is every asynchronously-evaluated policy and any point before
> the subject is known.

The type is named `DehydratedDecisions` rather than `ReadonlyArray<Decision>`
because the trace is withheld — a name that admits it is a projection.

```
REQUIREMENT: The decision rebuilt from a payload MUST be a `SeededAllow` or a
             `SeededDeny`, not an `Allow` or a `Deny`.
```

A seed is a projection of the server's decision, and the type says so
([ADR-QD-028](../decisions/028-decision-hydration.md): a hydrated decision "is not
equal to the one the server made"). It carries `evaluationId`, `subjectId`,
`durationMillis`, a `disclosure`, and — for an allow — `visibleFields` and
`obligations`; it has no `trace` and no `reason` of its own, so none has to be
invented. Its `_tag` is distinct from `"Allow"`/`"Deny"`, so
`Match.tagsExhaustive` and `Equal` cannot confuse a seed with an evaluation
([ADR-QD-003](../decisions/003-tag-discriminant.md)). Read its verdict
with `permits`, which accepts every case of the closed `ClientDecision` union;
`isAllowed` from `@qadi/core` does not accept one. Code comparing
`decision._tag === "Allow"` keeps compiling and treats a seeded allow as not
allowed, which fails closed — it never grants anything.

> **Amended in CCR-QD-435 (ARCH-91).** The fields listed above are not written out
> in the seed's class. They are the decision wire form's minus what the payload
> withholds ([BEH-QD-556](#beh-qd-556-a-seed-carries-every-field-the-payload-discloses),
> [ADR-QD-157](../decisions/157-a-seeds-fields-are-the-wires-stated-once.md)), and an
> allow's `visibleFields` is absent, not `undefined`, when the server sent none.

## BEH-QD-556: A seed carries every field the payload discloses

> **See:** [ADR-QD-157](../decisions/157-a-seeds-fields-are-the-wires-stated-once.md),
> [INV-QD-333](../invariants.md#inv-qd-333-a-seeds-fields-are-the-wires)

```
REQUIREMENT: A seed rebuilt from a payload entry MUST carry every field the entry
             carries, with the same value, and nothing the entry does not carry
             except its own `_tag`, the hydrating subject's `subjectId` and the
             entry's `disclosure`.
```

```
REQUIREMENT: A field the decision's wire form gains MUST reach the seed with no
             change to `@qadi/react`.
```

```
REQUIREMENT: A field the payload withholds (the trace, and a denial's reason and
             obligations) MUST NOT appear on a seed except inside its `disclosure`.
```

A field written out in the seed's class and copied by name in `rebuild` was dropped
while everything compiled ([ARCH-91](../decisions/157-a-seeds-fields-are-the-wires-stated-once.md)):
the seed now takes its fields from the same structure the payload's entries do, so
the two cannot disagree about which fields exist. An allow's `visibleFields` is an
optional key: it is absent, not `undefined`, when the server sent none.

Source: `packages/react/src/SeededDecision.ts` (`AllowSeedFields`, `DenySeedFields`),
`packages/react/src/HydrationEngine.ts` (the `VERDICTS` table: `rebuild`).
Tests: `packages/react/test/HydrationSeedFields.test.ts` (the round-trip property; an
allow sent without `visibleFields`), `packages/react/test/Hydration.tst.ts` (a seed's
constructor input is its verdict's seed fields plus the subject).

## BEH-QD-149: A seeded decision is a decision, not a pending state

> **See:** [ADR-QD-017](../decisions/017-stale-decisions-are-not-decisions.md)

```
REQUIREMENT: While a seed is what a consumer reads, it MUST read as an
             `AsyncResult` success that is not `waiting` and carries a
             `SeededDecision`, so `currentDecision` returns it.
```

A seeded *denial* must read as a denial rather than as "not decided yet"; those are
different answers and the whole of `currentDecision` is keeping them apart.

> **Restated in CCR-QD-052.** The requirement was written as "a seeded value MUST
> be an `AsyncResult` success", which described where the value was stored rather
> than how it reads. A seed is now held as a `Decision` in its own atom and lifted
> into a non-`waiting` success by the atom a consumer reads
> ([ADR-QD-039](../decisions/039-a-seed-is-not-an-authority.md)). The observable
> requirement is unchanged; what it constrains is now the reading rather than the
> storage.

> **Amended 2026-11-12 (CCR-QD-427).** The seed is no longer held in its own atom for a
> registry to drop. The question's handle holds it, and a registry reaches it through a
> grant node `hydrate` gave that registry
> ([ADR-QD-149](../decisions/149-a-seed-is-held-by-its-question.md)). The requirement is
> unchanged.

## BEH-QD-150: Policies identify themselves structurally

```
REQUIREMENT: A payload MUST identify each policy by its serialized form, not by a
             caller-supplied key.
```

Hydration re-parses the policy and looks up the seed atom standing behind
`atoms.decision(policy)`. That works because `Atom.family` keys **structurally**
([BEH-QD-071](./09-react.md)): a policy parsed on the client is a different object
from the one the server evaluated, and equal, so it maps to the same atom.

The structural keying that once looked like an implementation detail is what makes
hydration expressible without a caller-maintained key registry — and a key registry
is rejected precisely because nothing would check that a key referred to the policy
the server actually evaluated.

## BEH-QD-151: A seed is superseded by this client's own answer

> A re-check's ports may be **remote**: a client with no stores asks a server for each answer
> ([34 — Remote Ports](./34-remote-ports.md)). A remote outage is the port's own typed error, so it
> is a failure here and never a stand-in for the server's allow ([BEH-QD-329](./34-remote-ports.md)).

> **See:** [ADR-QD-039](../decisions/039-a-seed-is-not-an-authority.md),
> [ADR-QD-217](../decisions/217-a-seed-is-read-only-by-its-own-subject.md),
> [INV-QD-028](../invariants.md#inv-qd-028-a-seed-never-outlives-the-clients-own-answer),
> [BEH-QD-845](#beh-qd-845-a-seed-is-spent-when-its-registrys-subject-is-another-or-leaves)

```
REQUIREMENT: Once this client has produced a decision of its own — an allow, a
             denial, or a failure — that decision MUST be what every consumer
             reads, and the seed MUST NOT be read again.
```

```
REQUIREMENT: A seed MUST NOT be read while a re-check is in flight, and MUST NOT
             cover a client-side evaluation failure.
```

```
REQUIREMENT: The seed MUST NOT be read again after this client's answer,
             including when the decision atom is rebuilt (a remounted gate).
```

```
REQUIREMENT: A seed MUST be read only while its registry's subject is the seed's
             subject id or has never been defined. A subject that is another, or
             a defined subject that becomes `undefined`, MUST spend it for that
             registry, and it MUST NOT be read there again.
```

> **Amended 2026-11-12 (CCR-QD-427).** "A re-check" in the second requirement is the
> `Success(previous, waiting)` result an invalidation produces, which is how
> [ADR-QD-039](../decisions/039-a-seed-is-not-an-authority.md) words it; it is not the
> first check. The first check is covered: a seed covers any `Initial` result, in flight
> or not, until this client answers, and the client's own answer then replaces it. The
> requirement's meaning is otherwise unchanged. The third requirement is new in this
> revision: it held before only because the seed node was gone once its readers left, and
> it is now enforced by the `announced` guard in `HydrationEngine.ts`'s `read`
> ([ADR-QD-149](../decisions/149-a-seed-is-held-by-its-question.md)).
>
> **Amended 2026-11-14 (CCR-QD-433).** The `announced` guard is now in `SeededQuestion.ts`'s
> reader (`makeSeededQuestion`;
> [ADR-QD-155](../decisions/155-a-seeded-question-owns-its-computing-atom.md)), not in
> `HydrationEngine.ts`. The requirement is unchanged.
>
> **Amended 2026-11-28 (CCR-QD-496).** The guard the two notes above call `announced` is now
> the seed's standing in `SeededQuestion.ts`'s per-registry `SeedState`, stepped by
> `SeedStanding.ts` ([ADR-QD-217](../decisions/217-a-seed-is-read-only-by-its-own-subject.md)):
> this client's answer is one of three ways a seed is spent, not the only one. The fourth
> requirement is new in this revision. The first three are unchanged.

A seed is a first-paint cover, not an authority. The server answered earlier, with
its own resolvers, about a subject whose grants may since have changed; this
client's answer is the current one and supersedes it.

The two negative clauses are where the rule earns its keep. A re-checking result
already carries its own previous decision, so falling back to the seed there would
resurrect something older still. And a failure means the client could not answer —
covering it with the server's allow would report an outage as permission, which is
[INV-QD-006](../invariants.md) in reverse.

For a policy that evaluates synchronously — every policy needing no resolver — the
client answers on the first read, so the seed is never observed at all. That is not
a defect: there is no flash to cover when the answer is already there.

The predecessor of this rule was an assumption rather than a requirement, and it did
not hold. Seeding the decision atom directly placed the seed under `AtomRegistry`'s
`preserveInitialValueOnBuild`, which keeps a seeded value over the one the node
computes; a synchronous evaluation publishes by returning, and was discarded. A
subject kept an allow they no longer qualified for, for the life of the page.

## BEH-QD-517: A seed lasts until this client answers, its question is dropped, or its registry's subject is another or leaves

> **See:** [ADR-QD-149](../decisions/149-a-seed-is-held-by-its-question.md),
> [ADR-QD-217](../decisions/217-a-seed-is-read-only-by-its-own-subject.md),
> [INV-QD-317](../invariants.md#inv-qd-317-a-seed-outlives-a-registrys-idle-removal-but-never-the-clients-answer-or-its-questions-row)

```
REQUIREMENT: A seed MUST remain readable from the moment its registry is built
             until this client has produced a decision of its own for that
             question, the atom set drops the question (the sweep,
             BEH-QD-198), its registry has held a subject defined with another
             id, or a defined subject has left it, whether or not its question
             was read at the time. Whether a gate has mounted, unmounted or remounted,
             and whether a `QadiProvider` or a bare `AtomRegistry` holds the
             registry, MUST NOT change that. A seed MUST NOT depend on a timer.
```

A registry removes a node nothing holds one macrotask after it is built, and a seed node is
not held by a reader until a gate reads its question. A gate that mounted late, a gate under a
hidden-then-shown `<Activity>`, a gate that remounted and a bare registry read after one turn
each found no seed and rendered `pending`. The question's handle now holds the seed and the
registry holds a keepAlive grant to it, so none of them loses it.

ADR-QD-103's limit stands: a cold question past `maxTrackedQuestions` loses its seed with its
row, because the seed is forgotten with the handle.

A seed is also spent by its registry's subject, which is how a seed made for one subject is
kept from another
([BEH-QD-845](#beh-qd-845-a-seed-is-spent-when-its-registrys-subject-is-another-or-leaves)).

Source: `packages/react/src/SeededQuestion.ts` (`makeSeededQuestion`).
Tests: `packages/react/test/QadiProvider.seed.test.tsx` (SD1 to SD5, SD5 the ordering pin: the
subject must be kept first; the "a seed hydrated for one subject is never shown to another"
describe, and "a seed is never shown again once its provider's subject has changed, whether or
not a gate was reading it"), `packages/react/test/SeededQuestion.test.ts` (the spend and kept-cover
describes, and "a seed is spent by every subject its registry has held, whether or not its
question was read at the time"),
`packages/react/test/Hydration.lifetime.test.ts` (HL1 and HL2, a
bare registry and no timer; HL6, eviction forgets a cold seed).

## BEH-QD-845: A seed is spent when its registry's subject is another, or leaves

> **Invariant:** [INV-QD-022](../invariants.md#inv-qd-022-a-hydrated-decision-belongs-to-the-subject-that-hydrates-it-and-is-read-only-by-that-subject)
> **See:** [ADR-QD-217](../decisions/217-a-seed-is-read-only-by-its-own-subject.md),
> [ADR-QD-039](../decisions/039-a-seed-is-not-an-authority.md),
> [ADR-QD-149](../decisions/149-a-seed-is-held-by-its-question.md),
> [BEH-QD-151](#beh-qd-151-a-seed-is-superseded-by-this-clients-own-answer),
> [BEH-QD-517](#beh-qd-517-a-seed-lasts-until-this-client-answers-its-question-is-dropped-or-its-registrys-subject-is-another-or-leaves)

```
REQUIREMENT: A registry MUST read a seed only while its subject is undefined
             from the start or is the seed's subject id, and has held no
             other. A registry that has held a defined subject with another
             id, from mount or after a change, or from which a defined subject
             has left, MUST spend the seed, whether or not a read of its
             question saw the change when it happened.
```

```
REQUIREMENT: A spent seed MUST NOT be read again in that registry, a recycle or
             a refresh of the subject included. A seed spent by a subject
             change MUST announce nothing and MUST count nothing: it is not a
             re-check.
```

A seed is made for one subject id, and a registry's subject moves after the seed was
built: a user signs out, another signs in, a provider is given a payload made for someone
else. Reading the seed through any of them would show one subject a decision made for
another, which is [INV-QD-022](../invariants.md#inv-qd-022-a-hydrated-decision-belongs-to-the-subject-that-hydrates-it-and-is-read-only-by-that-subject)'s
entry half with no read half. A seed is not an authority, and a seed made for another
subject is the largest doubt there is.

A seed's standing in a registry is one of three, kept per registry and per question:

| Standing    | Meaning                                                           |
| ----------- | ----------------------------------------------------------------- |
| `Unclaimed` | no defined subject has been seen in this registry yet             |
| `Held`      | the last defined subject seen in this registry is the seed's      |
| `Spent`     | the seed is spent in this registry, and nothing brings it back    |

One step takes the standing and what one build of the reading atom saw (the registry's
subject id or `undefined`, the seed's subject id, whether this client has answered) and
returns the next standing and whether the step announces a re-check:

| Standing             | Subject                                         | Answered | Next        | Announces |
| -------------------- | ----------------------------------------------- | -------- | ----------- | --------- |
| `Spent`              | any                                             | any      | `Spent`     | no        |
| `Unclaimed` / `Held` | defined, its id differs from the seed's         | any      | `Spent`     | no        |
| `Held`               | `undefined`                                     | any      | `Spent`     | no        |
| `Unclaimed` / `Held` | the seed's id, or `undefined` while `Unclaimed` | yes      | `Spent`     | yes       |
| `Unclaimed` / `Held` | the seed's id                                   | no       | `Held`      | no        |
| `Unclaimed`          | `undefined`                                     | no       | `Unclaimed` | no        |

The seed is read exactly when the next standing is not `Spent` and the result is `Initial`.
The `Unclaimed` and `Held` split is what lets a subject unknown from mount see the seed,
which is the first frame it exists for: only a defined subject that leaves spends it.

The subject is checked before the answer. A policy that needs no resolver answers in the
same build as a subject change, and checking the answer first would announce a re-check
comparing X's seed with Y's decision, a false mismatch counted in
`qadi_hydration_mismatches_total` and reported through `onHydrationMismatch`. Checking the
subject first spends the seed with no announcement, so the events stay true.

A subject that goes from X to Y and back to X does not get its seed back: Y spent it, whether
or not a gate read the question while Y was the subject, and nothing clears `Spent`. A change
made and undone while nothing reads that question (no gate mounted for it) spends the seed just
the same, and so does X to signed out to X. The standing is stepped only when a question is
read, so the registry keeps a second thing beside it: a record of the subjects it has held,
`SubjectsHeld`, of three shapes.

| Record    | Meaning                                                                    | Spends a seed made for `S` |
| --------- | -------------------------------------------------------------------------- | -------------------------- |
| `None`    | no defined subject has been recorded in this registry                      | no                         |
| `One`     | one id, and no defined subject has left                                    | when that id is not `S`    |
| `Changed` | a second id has been seen, or a defined subject has left; nothing returns  | always                     |

The subject atom writes the record (`SubjectAtom.ts`, `makeSubjectAtom`), eagerly, with no
reader of any question needed: at every write (every `registry.set`, `update` and `modify`, and a
`registry.set` is what every provider commit and recycle makes) and at every build. A node given
one initial value is built, and so recorded, at its first read; a registry given two entries for
the subject atom marks the node valid with no build, so its subject is recorded at the first
write, and the provider gives its registry one entry (`RegistryOwner.ts`). A defined subject
followed by `undefined` is `Changed`; otherwise the previous and then the next id are learned,
where `undefined` learns nothing. A write over a node a `reset` emptied takes the record's one id
as the previous subject, so a sign-out written there is still a departure. `read` consults the record after it has read
the subject and before the standing's table: a record that spends the seed spends it silently,
with no announcement and no count, and any other record leaves the table to step as above.

The record lives in a `WeakMap` keyed by the registry and owned by the atom set, outside the
registry's nodes. A recycle is `reset` on the same registry object
([BEH-QD-750](./09-react.md#beh-qd-750-a-recycle-re-applies-neither-initialvalues-nor-a-hydration-seed)),
which clears every node and so removes the grant, and keeps both the standing and the record: a
change made before a recycle spends a seed given again after it. A refresh of the subject
(`registry.refresh(atoms.subject)`) keeps the subject, because the subject atom's build returns
its own last value, and so neither spends a seed nor brings one back.

Out of scope, and stated: the render in which a provider's `subject` prop has changed and
its registry still holds the old subject, which the next change's build settles; and a
same-id subject whose roles or attributes changed, which keeps the seed until its own first
answer, because the payload withholds all but the id and the client's answer supersedes the
seed as soon as it exists
([INV-QD-028](../invariants.md#inv-qd-028-a-seed-never-outlives-the-clients-own-answer)); and
a subject a registry was built with that nothing reads or writes before a `reset`, which is never
recorded, and one given as a second entry for the subject atom that nothing writes before a
`reset`, which is not recorded either (no provider takes either path: the provider gives one
entry, and every provider commit writes the subject; `SubjectAtom.test.ts`'s "an initial subject
is recorded at its first read, not before" pins the first). A provider whose `atoms` prop is
swapped to another atom set and back keeps the rule too, and so does a seed hydrated through an
atom set the provider never carried: the record is the registry's, one for every atom set in it,
so a subject held through one set spends a seed hydrated through another (`RegistryOwner.test.ts`
RO23, with RO24 as its control; `SubjectAtom.test.ts`'s "two atom sets on one registry share one
record"). The record is not an atom, so every commit also writes the subject to every atom set
the registry has carried, which makes a question read before a swap read again
(`RegistryOwner.test.ts` RO19, with RO20 as its control, and RO21, RO22 and RO25 for which sets
are carried).

A second residual, which only the standing closes (2026-12-02, ADR-QD-226, CCR-QD-506): a question read, with its seed given, while
its own subject was held, and read again after a `reset` with no subject written, has its seed spent; one never read with its seed
given while its own subject was held, even one read before the `reset`, still serves it. The record does not see a `reset`, so it cannot tell the two apart, and the standing's `Held` is what does
(`SeedRecordAgreement.test.ts`, which pins both, and the two input tuples on which the shipped reads give two answers).

Source: `packages/react/src/SeedStanding.ts` (`stepSeed`, `holdSubject`, `spendsSeed`,
`stepSeedIn`), `packages/react/src/SubjectAtom.ts` (`makeSubjectAtom`),
`packages/react/src/SeededQuestion.ts` (`read`).
Tests: `packages/react/test/SeedStanding.test.ts` (one row per cell of the standing and of the
record's fold, the spend test and the composed step, a spent standing stays spent, and the
properties over any sequence), `packages/react/test/SubjectAtom.test.ts` (the subject atom and
its record on a bare registry, through `set`, `update`, `modify`, a batch, a reset and two initial
values), `packages/react/test/RegistryOwner.test.ts` (RO17 and RO18: one initial value for the
subject atom), `packages/react/test/SeededQuestion.test.ts` (the spend,
kept-cover and per-registry describes, and "a seed is spent by every subject its registry has
held, whether or not its question was read at the time"),
`packages/react/test/SeedRecordAgreement.test.ts` (the probe: one characterisation row per scenario of the
matrix on the unchanged code, and the verdict that the record alone cannot decide what the standing decides),
`packages/react/test/QadiProvider.seed.test.tsx` (the "a seed hydrated for one subject is never
shown to another" describe, and "a seed is never shown again once its provider's subject has
changed, whether or not a gate was reading it").

## BEH-QD-518: A seed reaches only the registries it was given to

> **See:** [ADR-QD-149](../decisions/149-a-seed-is-held-by-its-question.md),
> [INV-QD-318](../invariants.md#inv-qd-318-a-registry-holds-a-grant-node-only-for-a-question-it-was-seeded-for)

```
REQUIREMENT: A registry MUST read a seed only if `initialValues` from that
             `hydrate` call was passed to it. Another registry over the same atom
             set, in the same process or the same test, MUST read none, and MUST
             NOT count a re-check as seeded (BEH-QD-231).
```

An atom set is module scope, and on a server module scope is state shared by every request.
A seed held by the atom set alone would be read by every later registry over it, so one
request's seed would reach another's: a user shown a decision made for someone else. A registry
holds a grant only for a question it was seeded for, and reads a seed only through that grant.
A question that was never hydrated leaves no node in the registry at all.

Source: `packages/react/src/SeededQuestion.ts` (`seededIn`, which asks `registry.getNodes()`
and never `registry.get`).
Tests: `packages/react/test/Hydration.lifetime.test.ts` (HL3, a registry never given a seed
reads none; HL5, an unhydrated question leaves no node; HL7, two registries over one atom set
each read their own seed).

## BEH-QD-152: A superseded seed is announced

> **See:** [ADR-QD-041](../decisions/041-a-mismatch-is-announced.md)

```ts
export interface HydrationMismatch {
  readonly policy: Policy;
  readonly resource: Resource | undefined;
  readonly seeded: SeededDecision;
  readonly decided: Decision;
}

export type HydrationMismatchReporter = (mismatch: HydrationMismatch) => void;
```

```
REQUIREMENT: When this client's own answer disagrees with the seed, that
             disagreement MUST be reported once, and MUST NOT change the outcome.
```

```
REQUIREMENT: A disagreement MUST be reported only between a seed and its own
             subject's answer. Another subject's answer is not a re-check of the
             seed, and MUST be neither reported nor counted.
```

> **Amended 2026-11-28 (CCR-QD-496, [ADR-QD-217](../decisions/217-a-seed-is-read-only-by-its-own-subject.md)).**
> The second requirement is new. A seed spent by another subject, or by its subject leaving,
> announces nothing
> ([BEH-QD-845](#beh-qd-845-a-seed-is-spent-when-its-registrys-subject-is-another-or-leaves)),
> so a subject changing from X to Y does not compare X's seed with Y's decision, which would
> have been a false mismatch.

[BEH-QD-151](#beh-qd-151-a-seed-is-superseded-by-this-clients-own-answer) made the
client's answer win, silently. Seen from outside, a mismatch is a guarded control
that renders on first paint and disappears on hydration — on every page, with no
explanation. The usual cause is not a grant that changed in the last two hundred
milliseconds; it is a client wired differently from the server, most often one
with no `RelationshipResolver` where the server has one. A configuration error
presenting as a rendering glitch is close to the worst available presentation for
it.

```
REQUIREMENT: A mismatch is a difference of VERDICT. Two allows differing in
             visible fields or obligations MUST NOT be reported.
```

```
REQUIREMENT: A client-side FAILURE MUST NOT be reported as a mismatch.
```


The client could not answer, so there is nothing for the server's answer to
disagree with; reporting one would be
[INV-QD-006](../invariants.md#inv-qd-006-failure-is-not-denial) in reverse. This
is the rule [BEH-QD-072](./09-react.md) applies to a function `fallback`, at a
different surface.

```
REQUIREMENT: Whether a disagreement is reported MUST NOT depend on how the
             decision is being read.
```

A seed lived in an atom beside the decision's, and it was only ever a
*dependency* of that decision — nothing mounted it. A registry could therefore drop
its value, and one did: under `registry.mount` the seed survived to be compared
against and the disagreement was announced, while under a `QadiProvider`, which
subscribes rather than mounts, it did not and the announcement was skipped in
silence.

That made the report a fact about registry lifetime rather than about the
decision. Every existing test used the first shape and passed; the second is what
every application uses. Found by driving one (CCR-QD-077).

> **Amended 2026-11-12 (CCR-QD-427, [ADR-QD-149](../decisions/149-a-seed-is-held-by-its-question.md)).**
> A registry now holds a grant node per seeded question, so the announcement no longer
> depends on registry lifetime: the seed is found through the grant under a mount, a
> subscription or a bare read alike. The requirement is unchanged.


```
REQUIREMENT: The default reporter MUST be development-only. A supplied
             `onHydrationMismatch` MUST replace it and MUST run in production.
```

The default is a `console.warn`, which is what a developer who has read no
documentation needs at the moment they need it. The callback exists because a
server and a client disagreeing about an authorization question is signal worth
reporting in production — it can indicate a page cached and served to the wrong
user as readily as a wiring error.

A supplied `onHydrationMismatch` that throws is contained: the decision's read
returns as if it had not, the re-check and the mismatch are still counted, and
the throw is announced as `ReporterThrew`, in every environment
([INV-QD-251](../invariants.md#inv-qd-251-a-supplied-reporter-cannot-change-a-hydration-outcome)).

> **Amended in CCR-QD-398 (ARCH-60).** The first requirement's "MUST NOT change
> the outcome" held for a reporter that returned. One that threw was called
> unguarded, so the throw left the decision atom's read and reached React's
> render, where an error boundary caught what a guard should have rendered.

The message names the policy from **`decided.trace`**, never from the seed: a seed
carries no trace unless the server disclosed one
([BEH-QD-147](#beh-qd-147-the-trace-is-withheld-by-default)), and even a disclosed
one is the server's evaluation rather than the one now in effect. Its trailing clause
is `decided.reason`, which is where
[BEH-QD-045](./06-services.md) pays off: a client with no relationship resolver
says so there, turning "why did this button vanish" into an answer in one line.

> **Corrected in CCR-QD-156.** This section, ADR-QD-041, and the devtools draft
> said a default payload's trace was "a stand-in naming nothing" (`policyTag:
> "AllOf"`). It was not: the reduced trace the default produced carried the
> **real** root tag, and `"AllOf"` appeared only for a payload with no `trace`
> field at all, which is hand-crafted or version-skewed input. The conclusion — name
> the policy from `decided.trace` — stands; only the stated reason was wrong, and
> the case it described no longer exists, because a seed has no trace to name
> anything with.

## BEH-QD-230: A payload that seeds nothing says why

```ts
export interface HydrateOptions {
  readonly onDropped?: HydrationDropReporter<unknown>;
}

export interface HydrationDrop<A, R extends HydrationDropReason = ClientHydrationDropReason> {
  readonly reason: R;
  readonly entries: ReadonlyArray<A>;
  readonly wholePayload: boolean;
}
export type HydrationDropReporter<A, R extends HydrationDropReason = ClientHydrationDropReason> =
  (drop: HydrationDrop<A, R>) => void;
```

> **Amended in CCR-QD-398 (ARCH-60).** `HydrationDrop` and
> `HydrationDropReporter` gain the reason as a second type parameter, defaulting to
> the hydrate side's, so the one-argument spellings mean what they meant and
> `DehydrateOptions.onDropped` is `HydrationDropReporter<DecisionEntry,
> DehydrationDropReason>` ([BEH-QD-146](#beh-qd-146-a-payload-is-bound-to-one-subject-and-fails-closed)).

```
REQUIREMENT: A refusal of the whole payload MUST be announced as a refusal of
             the payload, and MUST NOT report zero lost decisions.
```

`wholePayload` is `true` for the four payload-level reasons, where `entries`
is everything the payload carried, which may be nothing. The default warning
then reads "refused the payload (N decision(s) in it)" and the per-entry form
keeps "did not seed N decision(s)". A payload that was not an envelope at all
used to print "did not seed 0 decision(s)" beside a counter that read one, and
a developer reads 0 as nothing lost.

```
REQUIREMENT: The default warning for each reason MUST print that reason's
             `remedy` from `@qadi/core`'s `hydrationDropMeaning`.
```

What each reason means is stated once, in `@qadi/core`, on the reason's row of the one
table that defines the reasons: `hydrationDropMeaning(reason)` is `{ summary, remedy }`.
The `remedy` names the fix for whoever caused the drop and is what the console
prints; the `summary` is read beside a count on a panel
([BEH-QD-231](#beh-qd-231-what-crossed-the-network-is-counted-at-both-ends)).
Neither names an entry's contents.

```
REQUIREMENT: Every exit by which `hydrateDecisions` declines to seed an entry
             MUST be announced.
```

There are **nine** reasons across both ends, eleven since CCR-QD-536 (see the amendments below), and until now only the one — the one on the dehydrate
side ([BEH-QD-146](#beh-qd-146-a-payload-is-bound-to-one-subject-and-fails-closed))
— had ever been closed. A payload could name the wrong subject, reach an atom set
`makeQadiAtoms` did not build (a case that has since been made unreachable),
carry an entry whose non-`policy` field did not
match `DehydratedEntry`'s shape, carry entries whose policy would not decode, or
nest an entry past the structural depth guard, and in every case the function
returned and said nothing at all. The page then re-decided everything from
scratch, which is *correct* and is also indistinguishable from a page with
nothing to hydrate.

> **Corrected in CCR-QD-129.** This originally enumerated three hydrate-side
> exits and named the dehydrate-side one "the fourth" — a fifth,
> `MalformedEntry`, was missing from both the count and the list.
> `hydrateDecisions` checks a decoded entry's non-`policy` fields against
> `DehydratedEntry`'s shape *before* attempting `decodePolicy`, and reports that
> failure under its own reason rather than folding it into `UndecodablePolicy`.
> The total across dehydrate and hydrate is **five**
> (`ClientHydrationDropReason`'s four plus `DehydrationDropReason`'s one, per
> `HydrationMetrics.ts`'s `hydrationDropReasons`), not four.

> **Extended in CCR-QD-139.** A fifth hydrate-side reason, `EntryTooDeep`,
> joined the set in
> [BEH-QD-259](#beh-qd-259-an-entry-nested-past-the-structural-depth-guard-is-dropped-not-a-defect):
> an entry nested past the structural depth guard is dropped the same way,
> rather than raising an uncaught defect. The total across dehydrate and
> hydrate is now **six**, not five.

> **Amended in CCR-QD-156.** `UnregisteredAtoms` is **removed**: the capability to
> seed lives on the atom set itself (`QadiAtoms.hydrate`), so `hydrateDecisions`
> cannot be handed an atom set it has no seed atoms for, and a spread copy or a
> wrapper that forwards `decision`/`decisionFor` seeds the same questions its
> inner atom set does — correct, because its decision atoms are the real ones
> ([ADR-QD-039](../decisions/039-a-seed-is-not-an-authority.md)). Two reasons are
> **added** — `UnsupportedPayloadVersion` and `MalformedPayload`, both
> whole-payload ([BEH-QD-268](#beh-qd-268-a-payload-is-versioned-and-only-version-3-is-read),
> [BEH-QD-269](#beh-qd-269-a-malformed-envelope-is-dropped-never-thrown-on)). The
> hydrate-side reasons are now `PayloadSubjectMismatch`, `UnsupportedPayloadVersion`,
> `MalformedPayload`, `MalformedEntry`, `UndecodablePolicy` and `EntryTooDeep`;
> with the dehydrate-side `ForeignSubject`, **seven** across both ends — the
> count `hydrationDropReasons` holds.

> **Amended in CCR-QD-398 (ARCH-60).** The dehydrate side gained `UnencodablePolicy`
> ([BEH-QD-146](#beh-qd-146-a-payload-is-bound-to-one-subject-and-fails-closed)). The
> reasons across both ends are `ForeignSubject` and `UnencodablePolicy`
> (dehydrate), then `PayloadSubjectMismatch`, `UnsupportedPayloadVersion`,
> `MalformedPayload`, `MalformedEntry`, `UndecodablePolicy` and `EntryTooDeep`
> (hydrate): eight, the values `hydrationDropReasons` held then.

> **Amended in CCR-QD-421 (ARCH-78).** A ninth reason, `PayloadTooDeep`, joins the
> hydrate side ([BEH-QD-488](#beh-qd-488-a-payload-nested-past-the-bound-outside-its-entries-is-dropped-whole)):
> a payload nested past the decode bound outside its entries, which `MalformedPayload`
> used to cover. The hydrate-side reasons are now `PayloadSubjectMismatch`,
> `UnsupportedPayloadVersion`, `MalformedPayload`, `PayloadTooDeep`, `MalformedEntry`,
> `UndecodablePolicy` and `EntryTooDeep`; with the dehydrate-side `ForeignSubject` and
> `UnencodablePolicy`, **nine** across both ends — the values `hydrationDropReasons` holds.

> **Amended in CCR-QD-536 (ADR-QD-240).** Two more rows of kind `payload` join the table, appended after
> `PayloadTooDeep`, so `hydrationDropReasons` holds **eleven**: `StaticPayload` (a server page rendered
> `static`, whose state no client may adopt) and `PayloadWithFailure` (a page state whose decision entry
> holds a failure, which a server never ships). Both are raised only by `@qadi/effect-ui`'s `readPageState`,
> one drop per refused page state ([BEH-QD-896](./35-effect-ui.md)); `@qadi/react`'s payload has no `static`
> flag and no failure entry, so its payload refusals exclude exactly those two and the hydrate-side
> reasons it raises are the nine above. The order of the first nine is unchanged.

> **Amended in CCR-QD-430 (ARCH-86).** Each of the nine reasons is now one row of a
> table in `HydrationMetrics.ts`, with its kind and its meaning. The four whole-payload
> reasons (`PayloadSubjectMismatch`, `UnsupportedPayloadVersion`, `MalformedPayload`,
> `PayloadTooDeep`) are the `payload` kind and `wholePayload` is true for exactly them; the
> three per-entry reasons (`MalformedEntry`, `UndecodablePolicy`, `EntryTooDeep`) are the
> `entry` kind; the two dehydrate-side reasons are the `dehydration` kind. `@qadi/react`'s
> groups are read off the table. The set and its order are unchanged
> ([ADR-QD-152](../decisions/152-each-hydration-drop-reason-is-stated-once-with-its-kind.md)).

```
REQUIREMENT: `decodeEntryFields` and `decodePolicy` MUST reject an excess
             property in an entry or its embedded `Policy`, not silently
             strip it.
```

Both decode through `untrustedDecoder` (`UntrustedDecode.ts`, BEH-QD-486), whose
strict options (`{ onExcessProperty: "error" }`) are private to it, and the payload
is decoded the same way with its `entries` unwalked (BEH-QD-269) — the same stance `SinkCodec.ts`'s inbound
decode (now `decodeSinkRecord`) adopted in CCR-QD-139, and the same reasoning:
`Schema`'s default (`"ignore"`) would silently strip an unrecognized key from
an otherwise-valid entry or policy tag instead of refusing to decode it, the
class of silent data loss ADR-QD-002 exists to rule out. Before CCR-QD-144
neither call passed any `ParseOptions` at all — a hydrated entry, or a policy
inside one, carrying a typo'd field decoded successfully with the typo'd key
dropped, rather than being refused. An entry failing this check is reported as
`MalformedEntry`; a policy failing it, as `UndecodablePolicy` — the same two
reasons an entry or policy failing any other part of the shape check already
gets, since this is one more way that check can fail, not a new exit.

`DehydratedEntryWire` (the schema each entry is decoded against) declares `policy`
as `Schema.Unknown` rather than omitting it, even though `policy`'s own decode
happens separately through `decodePolicy`: `decodeEntryFields` runs against the
whole entry object, `policy` included, and with `onExcessProperty: "error"` an
omitted field is indistinguishable from a genuinely unrecognized one — every
entry would otherwise be refused for carrying its own required field.

```
REQUIREMENT: A drop MUST carry a reason.
```

Not a count. The reasons have different causes and different fixes: a payload
reaching the wrong client is a cache-key bug on the server, a payload of an
unsupported version is a deploy in flight, a payload that is not an envelope is
not something a well-behaved server produces, a malformed entry is envelope
corruption or a shape the two ends have drifted on below the policy, an
undecodable policy is version skew between the two ends, and an entry nested past
the structural depth guard is an adversarial or corrupt payload rather than a
version-skew signal. A
number cannot tell a developer which of those they have, and it is the only
thing they will see.

```
REQUIREMENT: Undecodable entries MUST be reported once, not once each.
```

A version skew makes *every* entry of a shape undecodable at once, so per-entry
reporting buries the rest of the page's output under a payload's worth of
identical lines — and the count, which is the useful part, is the one thing that
form loses.

```
REQUIREMENT: A refused payload MUST NOT prevent the entries that did decode from
             being seeded.
```

The undecodable ones are dropped; the rest are not held hostage to them. Only the
whole-payload refusals (`PayloadSubjectMismatch`, `UnsupportedPayloadVersion`,
`MalformedPayload`) seed nothing, and those are refusals of the payload rather
than of its contents.

> **Corrected in CCR-QD-203.** This sentence said "Only the two whole-payload
> refusals seed nothing". There are three, and a count in prose is what let it
> rot; it now names them.

```
REQUIREMENT: The default reporter MUST be development-only, and MUST name no
             entry's contents. A supplied reporter MUST replace it and MUST run
             in production.
```

The shape [BEH-QD-152](#beh-qd-152-a-superseded-seed-is-announced) and
[BEH-QD-146](#beh-qd-146-a-payload-is-bound-to-one-subject-and-fails-closed)
already use, for the third time and the same reasons.

```
REQUIREMENT: A supplied reporter MUST NOT be able to change what is seeded,
             counted or returned. A supplied reporter that throws MUST be
             contained and announced as `ReporterThrew`, naming the hook and the
             error (the error as `name: message` when its own `message` is a
             string, and otherwise through `thrownMessage`, so naming it cannot
             throw and never names it twice) and no entry, in every environment.
```

[INV-QD-251](../invariants.md#inv-qd-251-a-supplied-reporter-cannot-change-a-hydration-outcome).
A throwing `onDropped` threw out of `hydrateDecisions`, which must not throw,
and left the entries that did decode unseeded; on the other end it threw out of
`dehydrateDecisions` after the foreign entries had been counted. The one resolver
in `DeveloperSignals.ts`, `reporterFor`, wraps a supplied hook once
([ADR-QD-184](../decisions/184-developer-signal-reporters-are-resolved-through-one-table.md)),
and every hydration outcome is counted before it is announced, so a throw has nothing
left to stop.
The announcement is made in production too: the host replaced the default, so
nothing else will say it.

Amended 2026-11-22 (ARCH-116, CCR-QD-461): a reporter that threw a value whose `message`
or `toString` threw used to escape the containment from the line that named it, and an
`Error` whose `message` was not a string was named by that message after its name. The
line now reads the value through `thrownMessage` ([INV-QD-383](../invariants.md#inv-qd-383-a-function-stated-as-total-stays-total-whatever-value-it-caught)).

The **supplied** reporter receives the entries, and for `PayloadSubjectMismatch`
that is not a disclosure: they are the caller's own argument handed back. The
default withholds them anyway, because the console is read by whoever is looking
at the page rather than by whoever called the function.

## BEH-QD-231: What crossed the network is counted, at both ends

> **Invariant:** [INV-QD-045](../invariants.md#inv-qd-045-no-entry-leaves-hydration-unaccounted-for)

```ts
// packages/core/src/HydrationMetrics.ts — written only by
// packages/react/src/HydrationEvent.ts's `emitDehydrate`, `emitHydrate`
// and `emitRecheck`, one per side
hydrationDehydratedTotal   // counter
hydrationSeededTotal       // counter
hydrationDroppedTotal      // frequency, keyed on HydrationDropReason
hydrationRechecksTotal     // counter
hydrationMismatchesTotal   // counter
```

The devtools panel's sentence for a reason is
`hydrationDropMeaning(reason).summary` from `@qadi/core`, the same row whose
`remedy` the console prints, so a reworded cause changes one place. A key
outside the closed set (`isHydrationDropReason` is false) is reported as
unrecognised rather than hidden. The dock shows these counts through
[BEH-QD-761](./28-devtools-screens.md#beh-qd-761-the-hydration-block-is-one-of-three-states-counts-win-over-the-polls-status-and-zero-is-never-shown-for-no-reporter),
which says how a reading that holds none is told from one whose counts are zero.

```
REQUIREMENT: Every entry a payload gains or loses MUST be counted.
```

[INV-QD-045](../invariants.md). Both functions returned their entries and forgot
them, so the only hydration number a panel could show was the mismatch count —
and even that was accumulated by the **host**, through a callback, because
`@qadi/react` had no counter of its own.

```
REQUIREMENT: A refusal of the whole payload MUST be counted at least once,
             whatever its reason and however many entries it carried.
```

A payload naming another subject with no entries was announced as refused and
counted zero times, beside a warning that said it had been: the disagreement
CCR-QD-203 closed for the other two whole-payload reasons. Every exit is now one
event of its side's closed union (`DehydrateEvent`, `HydrateEvent` or
`RecheckEvent`), projected once to the counters and the hook by that side's
emitter (`HydrationEvent.ts`), and the rule lives in the hydrate side's projection
of `PayloadRefused` rather than at each call site (CCR-QD-398, ARCH-60;
[BEH-QD-801](#beh-qd-801-each-sides-events-form-their-own-closed-union-and-an-event-of-another-side-does-not-compile)).

> **Amended in CCR-QD-485 (ARCH-140, 2026-11-27).** The listing and this paragraph
> named the one writer of the five metrics and the one six-tag `HydrationEvent`.
> There are three writers, one per side, each over its own union, and
> `HydrationEvent` is their sum and a type only. What is counted, and that a
> refusal counts at least once, is unchanged.

```
REQUIREMENT: A payload hydrated again for the same subject before a client has
             answered any of its seeds MUST be counted once. Each run MUST still
             seed, and MUST still call the reporter.
```

React runs a first render's state initialiser twice in Strict Mode, and again when it
starts the render over, in a production build too. Each run counted, so one seeded
question read as two. The same payload is the same object; a run after a seed was
answered is a new hydration and counts
([ADR-QD-256](../decisions/256-a-payload-is-counted-once-however-often-a-first-render-runs.md)).

```
REQUIREMENT: The counts MUST be readable with no wiring.
```

The counts live in the **default registry**: the writer is off fiber and names
`Context.empty()`, and the reader names it too (`valueUnsafe(Context.empty())`), so
the two agree whatever `MetricRegistry` a host wired on a fiber (ADR-QD-052,
amended). That is what lets a panel read these the way it reads `portActivity`,
with no wiring. Hydration runs where no Effect
runtime need exist — a server rendering a page, a client's first render — so the
write side is `updateUnsafe`, the only form available off a fiber.

```
REQUIREMENT: The metric declarations MUST be shared by the writer and the reader,
             not restated.
```

`@qadi/core` declares them; `@qadi/react` writes and `@qadi/devtools` reads. The
alternative compiles and reads **zero forever**: the registry key is
`type:id:description`, so a reader that re-declares a metric with a description
differing by a word gets its own registry entry and no error anywhere. That makes
`PortMetrics.ts`'s note — that nothing reads a description back, so mutation
testing cannot tell one from none — false for these five, and each is pinned.

```
REQUIREMENT: The drop reasons MUST be a closed set, reported in full including at
             zero.
```

Closed, because an unbounded frequency key grows a permanent registry entry per
distinct value — the cardinality objection `PortMetrics.ts` records for keying on
a port name. Reported in full, because a healthy system and a build that has lost
a reason otherwise look identical, and it is the reasons sitting at zero that
tell a reader they are watched for at all.

> **Amended in CCR-QD-430 (ARCH-86).** The closed set is the keys of that one table, in
> declaration order, which is the metric's preregistered order and the devtools panel's row
> order, so a reason added as a row reaches both at zero
> ([ADR-QD-152](../decisions/152-each-hydration-drop-reason-is-stated-once-with-its-kind.md)).

```
REQUIREMENT: A re-check MUST be counted only where the question was seeded.
```

A first answer is not a re-check. Counting one would make the ratio against the
mismatch count mean nothing, and the ratio is what the pair is for.

## BEH-QD-232: The counts are process-wide, and the panel refuses the subtraction

```ts
export const hydrationActivity: Effect.Effect<HydrationActivity>;
export const unaccountedEntries: (self: HydrationActivity) => number | undefined;
```

```
REQUIREMENT: A panel showing these MUST say they are process-wide.
```

As `portActivity`'s are, and for the same reason. On a server they accumulate
across every request the process has served, so `dehydrated` is not *this page's
payload* — and a reader will subtract one number from the other whether or not
they were invited to.

```
REQUIREMENT: `dehydrated − seeded` MUST NOT be reported where it would be
             negative.
```

A browser seeds from payloads it did not build, so `seeded` exceeding
`dehydrated` is the **ordinary** case there rather than a fault. Reporting
"−4 unaccounted" would send a reader hunting a bug that is not one, so
`unaccountedEntries` returns `undefined` and the panel says what that state means
instead.

```
REQUIREMENT: A clean reading MUST be stated, not left blank.
```

"Nothing was dropped, all N reasons are watched" is a finding — the panel states
the count it read rather than a number written into its source, so a reason
joining the set (as `EntryTooDeep` did, CCR-QD-139) changes what it reports with
no edit to this file. An empty area reads as *not implemented*, which is what the
panel used to have to admit to.

## BEH-QD-259: An entry nested past the structural depth guard is dropped, not a defect

> **Invariant:** [INV-QD-045](../invariants.md#inv-qd-045-no-entry-leaves-hydration-unaccounted-for)

```ts
// packages/core/src/UntrustedDecode.ts
export const untrustedDecoder: <S extends Schema.ConstraintDecoder<unknown>, R extends { readonly _tag: string } = never>(
  schema: S,
  options?: UntrustedDecoderOptions<S["Type"], R>,
) => UntrustedDecoder<S["Type"], R>;
export const MAX_DECODE_DEPTH: number;
```

```
REQUIREMENT: `hydrateDecisions` MUST reject a structurally-too-deep entry before
             any recursive `Schema` decode touches it, and MUST drop it the same
             way the other six hydrate-side reasons are dropped rather than let
             the decode raise.
```

`decodeEntryFields` and `decodePolicy` both recurse through a `Schema.suspend`
shape — `DehydratedEntryFields`'s `trace` and `PolicySchema` itself — with no
depth cap of its own, the same gap `Policy.ts`'s `fromJson`/`fromJsonValue` and
`SinkCodec.ts`'s `decodeSinkRecord` guard against for the identical reason: an
adversarial payload nested past the call stack's limit makes `Schema`'s own
descent raise a raw `RangeError` *defect*, not a typed failure, confirmed
empirically at 60,000 levels. This module's own doc comments (`DecodeDepthGuard.ts`,
`SinkCodec.ts`) had named `Hydration.ts` as the one recursive decode boundary
still missing the guard, "tracked separately" — a payload is authorization state
crossing a network
([ADR-QD-028](../decisions/028-decision-hydration.md)), and a page rendering it
should not be one crafted-deep entry away from an uncaught exception.

```
REQUIREMENT: The guard MUST run ahead of `decodeEntryFields`/`decodePolicy`, not
             after — mirroring `SinkCodec.ts`'s `decodeSinkRecord` order for the
             identical trust boundary.
```

A depth check that ran after either decode would already have let `Schema`
recurse into the offending shape, which is exactly the crash this exists to
prevent. `exceedsJsonDepth` walks the parsed entry with an explicit
array-backed stack, so the guard itself cannot be what overflows.

```
REQUIREMENT: `hydrateDecisions` MUST reach the depth guard through
             `untrustedDecoder`, which `@qadi/core` exports with
             `MAX_DECODE_DEPTH`; the walk itself (`exceedsJsonDepth`,
             `DecodeDepthGuard.ts`) is package-private to `@qadi/core`.
```

This section once required the walk to be reachable from `@qadi/core`'s barrel,
because `@qadi/react` was a third consumer that needed a depth guard and had no
reason to reach into core's module layout. That is restated (ARCH-78, CCR-QD-421):
`@qadi/react` no longer assembles a guard at all. It reaches the whole recipe, the
guard, the strict options and the closed refusal, through the decoder, so the
barrel exports the decoder and the bound and not the walk (ADR-QD-143). The
property this section protects, that an entry is guarded before any recursive
decode touches it, is unchanged and is now a property of the decoder
([INV-QD-305](../invariants.md#inv-qd-305-every-untrusted-json-seam-is-guarded-by-construction)).

## BEH-QD-268: A payload is versioned, and only version 3 is read

> **See:** [ADR-QD-078](../decisions/078-a-seed-is-its-own-type-and-the-payload-is-versioned.md)

```ts
export type DehydratedDecisions = {
  readonly version: 3;
  readonly subjectId?: string | undefined;
  readonly entries: ReadonlyArray<DehydratedEntry>;
};
```

```
REQUIREMENT: `dehydrateDecisions` MUST write `version: 3`. `hydrateDecisions` MUST
             read a payload with that version only, and MUST drop a payload whose
             `version` is anything else, or absent, as
             `UnsupportedPayloadVersion`.
```

> **Amended in CCR-QD-493 (ADR-QD-214).** The requirement read: "`dehydrateDecisions`
> MUST write `version: 2`", the heading "A payload is versioned, and only version 2 is
> read", and the type `version: 2`. Version 3 adds the disclosed trace's optional
> `undetermined` mark, which a version-2 client's strict decode would refuse as an excess
> property, so the payload moves to version 3 and, as before, reads only its own
> version: a payload is written and read by one release, so no second readable version is
> kept, and a version-2 payload is dropped whole as `UnsupportedPayloadVersion`
> ([ADR-QD-078](../decisions/078-a-seed-is-its-own-type-and-the-payload-is-versioned.md),
> [ADR-QD-214](../decisions/214-a-deny-rule-that-cannot-get-an-answer-refuses.md)). A
> withheld trace stays withheld: neither the trace nor its mark is in the payload.

> **Amended in CCR-QD-182 (0.11.0).** The requirement read: "…`hydrateDecisions`
> MUST read a payload with that version, and a payload with NO `version` (the
> format that predates it), and MUST drop a payload whose `version` is anything
> else as `UnsupportedPayloadVersion`." The heading read "A payload is versioned,
> and an older one is read as withheld". The version-1 reader was deprecated in
> 0.10 for removal in the next minor, and is removed
> ([ADR-QD-078](../decisions/078-a-seed-is-its-own-type-and-the-payload-is-versioned.md)'s
> 2026-10-06 amendment), with `DehydratedDecisionsV1`, `DehydratedEntryV1` and
> their union `DehydratedPayload`.

A page cached by one deploy and hydrated by the chunks of the next carries a format
the other end has not heard of. Today's handling was already fail-closed — an
older client dropped a newer entry as `MalformedEntry` and re-decided — but
indistinguishable from a real malformation for the length of the rollout. The
version names the cause.

A payload with no `version` is what `@qadi/react` 0.9 and earlier wrote. Until
0.11.0 it was read, every entry seeded `Withheld` — a version-1 trace was
indistinguishable in kind from a real one. It is now refused whole like any
other version this client does not read: the same drop reason, counted and
reported, so no new reason, metric key or devtools meaning exists for it, and
the page re-decides those questions itself.

> **Withdrawn in CCR-QD-182 (0.11.0).** A requirement stood here: "An entry read
> from a payload with no `version` MUST be seeded with its disclosure `Withheld`,
> even when the entry carried a `trace`." There is no longer such an entry to
> read.

```
REQUIREMENT: A `Disclosed` trace whose root `policyTag` is not the entry's own
             policy's `_tag` MUST be dropped as `MalformedEntry`.
REQUIREMENT: A `Disclosed` entry whose verdict, `visibleFields`, `obligations`
             or (for a denial) `reason` is not its trace root's MUST be
             dropped as `MalformedEntry`; the comparison is `@qadi/core's`
             `decisionDisagreement` (INV-QD-170). A `Withheld` entry carries
             the only copy of its fields and has nothing to compare.
```

The evaluator's root `trace.policyTag` always equals the policy's `_tag`
(checked across `HasRole`, `HasPermission`, `AllOf`, `AnyOf`, `Not`, `Labeled` and
`Obliged`). A trace that says otherwise is not a trace of this entry's policy —
hand-built, or spliced from another entry — and is refused rather than seeded.

```
REQUIREMENT: The entry's decision fields MUST be derived from `DecisionWire`, not
             restated.
```

`DehydratedEntry.decision` is `DecisionWireAllow`/`DecisionWireDeny` minus
`subjectId` (it lives on the envelope) and `trace`/`reason`/`obligations` where
they do not apply, plus `disclosure`. One definition means a field added to the
wire shape reaches the payload in the same change.

## BEH-QD-269: A malformed envelope is dropped, never thrown on

```
REQUIREMENT: `hydrateDecisions` MUST NOT throw, whatever it is handed. A value that
             is not an object, has no `entries` array, carries an unrecognised key,
             or is otherwise malformed MUST be dropped as `MalformedPayload`, counted
             and reported; one nested past the structural depth guard outside its
             entries is dropped as `PayloadTooDeep` (BEH-QD-488).
```

BEH-QD-230 already said "not throwing is deliberate", and the parameter is typed
`DehydratedDecisions`, but a payload arrives as JSON in a page and `JSON.parse` yields
`any` — so the type protects nothing. Only the entries were ever schema-decoded; the
envelope was read by property access, and `{ subjectId: "u1", entries: 5 }` threw
`TypeError: dehydrated.entries is not iterable`, and `null` threw on `.subjectId`.
The envelope is decoded the way an entry is, through `untrustedDecoder`, with
`entries` unwalked and the version check as its `prepare` step.

```
REQUIREMENT: A refused payload MUST be counted at least once, and every entry
             `hydrateDecisions` could see MUST be either seeded or counted against a
             reason.
```

A payload with no entries to count still moves a counter when it is refused, so a
dashboard sees the refusal at all; and `seeded + Σ dropped` equals the number of
entries visible whenever there are any (INV-QD-045).

## BEH-QD-488: A payload nested past the bound outside its entries is dropped whole

> **Invariant:** [INV-QD-045](../invariants.md#inv-qd-045-no-entry-leaves-hydration-unaccounted-for), [INV-QD-306](../invariants.md#inv-qd-306-an-unwalked-slot-is-unknown-and-has-its-own-guarded-decoder)
> **See:** [ADR-QD-143](../decisions/143-untrusted-json-is-decoded-through-one-module.md)

```
REQUIREMENT: `hydrateDecisions` MUST drop a payload nested past
             `MAX_DECODE_DEPTH` outside its `entries` whole, as
             `PayloadTooDeep`, counted and reported under that reason (and
             under no other), before any decode of the payload runs. It MUST
             NOT throw.
```

The guard walks the payload with `entries` left out (`unwalked`,
[INV-QD-306](../invariants.md#inv-qd-306-an-unwalked-slot-is-unknown-and-has-its-own-guarded-decoder)),
because each entry is guarded from its own root and an entry nested past the bound
is `EntryTooDeep`, not `PayloadTooDeep`. Before ARCH-78 the two were not told apart:
an excess envelope key, a `subjectId` or an array payload nested past the bound was
`MalformedPayload`, which says the payload is not an envelope and not that it is too
deep. The guard runs before `prepare`, so a payload that is both too deep and of
the wrong version is `PayloadTooDeep`, and a shallow array is still
`MalformedPayload`. The reason is a whole-payload one, so it is counted at least
once even when the payload shows no entries (BEH-QD-269).

## BEH-QD-686: The hydrate side reports its drops from one record of buckets

> **Invariant:** [INV-QD-385](../invariants.md#inv-qd-385-every-hydration-drop-reason-has-one-stated-source-and-one-reporting-path), [INV-QD-045](../invariants.md#inv-qd-045-no-entry-leaves-hydration-unaccounted-for)
> **See:** [ADR-QD-183](../decisions/183-hydration-drop-events-are-derived-from-their-buckets.md)

```
REQUIREMENT: `hydrateDecisions` MUST collect every entry it drops into one
             record keyed by every entry drop reason and built for that call,
             and MUST report and count each non-empty bucket as exactly one
             `EntriesDropped` event carrying that bucket's entries, followed
             by one `Seeded` event. An entry whose fields disagree with its
             policy MUST be collected under `MalformedEntry`.
```

The engine used to keep one named array per reason and write one emission line for
each, so a reason given an array and no line compiled, and its entries reached no
event and no count. A record keyed by the reason union cannot be built without a
bucket for every reason, and the events are derived from it by one function, so a
bucket without its event does not exist. No type checks that code collects an entry
under a reason; the rows of `HydrationPlan.test.ts` show it, one per reason and per
combination, and the rows of `HydrationConformance.test.ts` show that each event
reaches the reporter and the counters. An entry whose fields
disagree with its policy goes through the same key as any other malformed entry, so
it is neither a special case nor a second path to the event.

> **Amended in CCR-QD-485 (ARCH-140, 2026-11-27).** This paragraph named the one
> test file that showed what each reason is collected under, which is retired. The
> plan rows now hold the events and the conformance rows the counts and the
> reporter calls. What the requirement requires is unchanged.

## BEH-QD-687: The dehydrate side reports what it left out from one record of buckets

> **Invariant:** [INV-QD-385](../invariants.md#inv-qd-385-every-hydration-drop-reason-has-one-stated-source-and-one-reporting-path), [INV-QD-045](../invariants.md#inv-qd-045-no-entry-leaves-hydration-unaccounted-for)
> **See:** [ADR-QD-183](../decisions/183-hydration-drop-events-are-derived-from-their-buckets.md)

```
REQUIREMENT: `dehydrateDecisions` MUST check each entry's subject before it
             encodes the entry: an entry for another subject MUST be collected
             under `ForeignSubject` and never encoded, and one whose policy
             cannot be encoded MUST be collected under `UnencodablePolicy`.
             Each non-empty bucket MUST be exactly one `LeftOut` event,
             followed by one `Dehydrated` event counting the entries written.
```

The subject check runs first, so an entry that is both foreign and unencodable is
`ForeignSubject` and is never handed to the encoder. The entries it writes are the
ones in neither bucket, in their input order, and the subject of the payload is the
subject of the first entry offered.

## BEH-QD-688: Every whole-payload refusal reason has one stated producer

> **Invariant:** [INV-QD-385](../invariants.md#inv-qd-385-every-hydration-drop-reason-has-one-stated-source-and-one-reporting-path), [INV-QD-323](../invariants.md#inv-qd-323-each-hydration-drop-reason-has-exactly-one-kind-and-the-kinds-partition-the-reasons)
> **See:** [ADR-QD-183](../decisions/183-hydration-drop-events-are-derived-from-their-buckets.md)

```
REQUIREMENT: Every reason that refuses a payload whole MUST name what raises
             it, one of the payload decoder's refusals or the subject check.
             `hydrateDecisions` MUST refuse a payload under the reason its
             producer's row names, as exactly one `PayloadRefused` event with
             no buckets. A whole-payload reason with no producer MUST NOT
             compile.
```

A payload refusal is exclusive: one reason, never a partition of entries, so it has
no bucket and its source is a row of the payload producer record. The inverse
direction, from a decoder refusal to its reason, is typed against that record, so a
producer named by two rows or by none does not compile, and a refusal the decoder
gains is a missing property. The compiler checks that each reason names a producer
and each producer has its slot; it cannot check that a call site raises the
producer, which the conformance test, driving one refusal per row, shows instead.

## BEH-QD-689: Drop events are emitted in an order declared once per side

> **Invariant:** [INV-QD-386](../invariants.md#inv-qd-386-each-side-declares-its-drop-event-order-once-and-the-order-is-total)
> **See:** [ADR-QD-183](../decisions/183-hydration-drop-events-are-derived-from-their-buckets.md)

```
REQUIREMENT: `hydrateDecisions` MUST emit its drop events in the order
             `EntryTooDeep`, `MalformedEntry`, `UndecodablePolicy`, then
             `Seeded`; `dehydrateDecisions` MUST emit `ForeignSubject`,
             `UnencodablePolicy`, then `Dehydrated`; whatever order the entries
             were refused in.
```

The order is react's own, stated once per side as the key order of the side's bucket
constructor, and it is not the order of `@qadi/core`'s reason table
(`MalformedEntry`, `UndecodablePolicy`, `EntryTooDeep`): a reporter sees the events
in the order it always has. A bucket that is empty gives no event, and entries
within one event keep the order they were offered in.

## BEH-QD-690: Every bucketed entry is counted once under its reason

> **Invariant:** [INV-QD-045](../invariants.md#inv-qd-045-no-entry-leaves-hydration-unaccounted-for), [INV-QD-385](../invariants.md#inv-qd-385-every-hydration-drop-reason-has-one-stated-source-and-one-reporting-path)
> **See:** [ADR-QD-183](../decisions/183-hydration-drop-events-are-derived-from-their-buckets.md)

```
REQUIREMENT: Every entry collected in a bucket MUST be counted exactly once,
             under that bucket's reason, and reported once, in that bucket's
             event. The events, their order and their counts MUST equal those
             the engine gave before its drops were collected in records, for
             every input.
```

The change that collected the drops in records was a refactoring, not a behaviour
change: a characterisation of every drop event, written against the engine as it
was, passed on both sides of it, and no existing row of it had its expected
values changed. It pinned each reason alone, every pair and all three, the entries
that disagree with their policy, each whole-payload reason and each dehydration
reason alone and together, with the exact events, the reporter calls and the metric
deltas. That file is retired and each property it held has one seat: the drop events and
their order are the rows of `HydrationPlan.test.ts`, and the counts and reporter calls
are the arm rows of `HydrationEvent.test.ts` and the rows of
`HydrationConformance.test.ts`.

> **Amended in CCR-QD-485 (ARCH-140, 2026-11-27).** This paragraph described the
> characterisation as one file that passes on both sides of the records change. The
> characterisation is retired in favour of the plan rows and the conformance rows;
> what it held is held there, and what the requirement requires is unchanged.

## BEH-QD-695: Each reporter is resolved at its entry point's own moment

> **Invariant:** [INV-QD-387](../invariants.md#inv-qd-387-every-developer-signal-has-exactly-one-row-and-a-throwing-reporter-is-named-by-the-option-the-caller-passed)
> **See:** [ADR-QD-184](../decisions/184-developer-signal-reporters-are-resolved-through-one-table.md)

> **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The title read "Each reporter is resolved when its row says", the
> requirement opened "Each reporter MUST be resolved when its row says", and the closing paragraph said "The table states these
> resolutions and no type checks them: the compiler does not read" the row's member, and that the table describe "compares each
> row's resolution with a written-out table and so detects a row changed without review". A row states no moment: the member is
> deleted, and the four rows added for the pairs no row covered join the list below
> ([BEH-QD-831](./09-react.md#beh-qd-831-each-entry-point-resolves-its-reporter-at-its-own-moment-and-the-table-states-no-moment),
> [ADR-QD-212](../decisions/212-five-small-facts-each-stated-once-where-it-is-read.md)).

```
REQUIREMENT: Each reporter MUST be resolved at its entry point's own moment: the two
             reporters of `makeQadiAtoms` once, when the atom set is built;
             `makeGateRegistry`'s once, when the registry is built; each `onDropped`
             once per call; and `QadiProvider`'s `onDeveloperSignal` on every report,
             so that an inline callback stays current. A default's condition MUST be
             read when its reporter is resolved.
```

An atom set built in development keeps its console default after the environment turns to
production, a registry built in production stays silent after it turns to development, and
`hydrateDecisions` reads the environment at each call, not when its atom set was built.

No row and no type states these moments: each is decided by where its entry point calls
`reporterFor`, and stated by a comment at that call. They are pinned by the "when each reporter
is resolved" describe of `packages/react/test/DeveloperSignalReporters.test.tsx`, a row for each
of the eight pairs and nine in all ("an atom set built in development keeps its console default
after the environment turns to production", "an atom set built in development keeps its mismatch
default after the environment turns to production", "a registry built in development keeps its
console default after the environment turns to production", "a registry built in production
stays silent after the environment turns to development", "hydrateDecisions reads the environment
at each call, not when its atom set was built", "dehydrateDecisions reads the environment at each
call", "a reporter supplied on a later render is the one told the next signal", "a reporter
supplied on a later render is the one told the next production-instrumentation signal", "a
reporter supplied on a later render is the one told the next unwritable-registry signal"). The
table describe of `packages/react/test/DeveloperSignals.test.ts` compares the options each row
states and says nothing of a moment.

## BEH-QD-792: The hydration entry points live in the hydration engine, and hydrateDecisions takes any value with the hydrate capability

> **Decision:** [ADR-QD-204](../decisions/204-named-barrels-and-visibility-only-files-folded-away.md) ·
> **Scope:** [ADR-QD-039](../decisions/039-a-seed-is-not-an-authority.md), [ADR-QD-028](../decisions/028-decision-hydration.md) ·
> **Invariant:** [INV-QD-428](../invariants.md#inv-qd-428-no-module-exists-only-to-publish-names-a-fold-leaves-no-import-cycle-and-a-part-public-modules-other-names-stay-unimportable), [INV-QD-427](../invariants.md#inv-qd-427-a-public-root-names-each-export-once-at-one-module-and-no-packed-declaration-escapes-its-package), [INV-QD-022](../invariants.md#inv-qd-022-a-hydrated-decision-belongs-to-the-subject-that-hydrates-it-and-is-read-only-by-that-subject)

> **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The first requirement listed "`InitialValues`, `HydrationMismatch` and
> `HydrationMismatchReporter`, named through the re-exports of `QadiProvider.tsx` and `QadiAtoms.ts`". The two mismatch types are
> declared in `HydrationEvent.ts` and the root names them there, so they are not this module's names
> ([BEH-QD-832](#beh-qd-832-the-hydration-vocabulary-is-declared-in-hydrationeventts-and-the-root-names-it-there),
> [ADR-QD-212](../decisions/212-five-small-facts-each-stated-once-where-it-is-read.md)).

```
REQUIREMENT: `dehydrateDecisions` and `hydrateDecisions` MUST be declared in
             `HydrationEngine.ts`, beside the codec they call, and the barrel MUST
             name them there. The barrel MUST name an exact list of the module's
             names, and the names it lists are public: the two entry points,
             `DehydrateOptions`, `DehydratedDecisions`, `DehydratedEntry` and
             `HydrateOptions`, named there, and `InitialValues`, named through the
             re-export of `QadiProvider.tsx`. Every name of the module the barrel
             does not list MUST stay package-private.

REQUIREMENT: `hydrateDecisions` MUST accept any value with the `hydrate` capability
             of `QadiAtoms`: an atom set, or a copy of one that forwards `hydrate`.
             It MUST seed what that capability returns and MUST read nothing else
             of the value.

REQUIREMENT: What `hydrateDecisions` seeds MUST NOT change: a payload made for
             another subject seeds nothing and does not throw, an entry that cannot
             be verified is dropped and reported, and a seed never outlives the
             client's own answer.
```

A `hydrateDecisions` typed by `QadiAtoms` would import the atom set, which imports the engine, so the entry points could
not sit in the engine without a cycle. A package-private `HydrationTarget` in the engine states the one capability the
function calls, `QadiAtoms` extends it and so states `hydrate` once, and the entry points sit with the codec. An atom set
satisfies the parameter, and so does `{ hydrate }` alone. A seed slot stays unreachable from outside the package, because
the capability returns `InitialValues` and takes no slot as a parameter
([ADR-QD-039](../decisions/039-a-seed-is-not-an-authority.md)). The payload is bound to one subject and fails closed
([BEH-QD-146](#beh-qd-146-a-payload-is-bound-to-one-subject-and-fails-closed)), and the two functions are pure and
synchronous ([BEH-QD-145](#beh-qd-145-two-pure-functions-no-react)).

Pinned by `packages/react/test/HydrationTarget.tst.ts` ("hydrateDecisions accepts any value that has the hydrate capability", "an atom set is a hydrate target", "the atom set's hydrate is the written-out signature", "a value holding the written-out hydrate alone is a hydrate target", "a value without hydrate is not a hydrate target", "a value whose hydrate reads another payload is not a hydrate target"), `packages/react/test/Hydration.test.ts` ("a spread copy of the atom set seeds the real questions", "seeds a decision the first render can already read", "REFUSES A PAYLOAD MADE FOR ANOTHER SUBJECT, and does not throw") and `packages/react/test/surface.test.ts` ("exports exactly these runtime values").

## BEH-QD-801: Each side's events form their own closed union, and an event of another side does not compile

> **Decision:** [ADR-QD-206](../decisions/206-hydration-is-tested-through-its-plan.md)
> **Invariant:** [INV-QD-431](../invariants.md#inv-qd-431-no-event-is-counted-or-announced-on-a-side-it-does-not-belong-to)

```
REQUIREMENT: Hydration MUST state its events as three closed unions, one per side:
             `DehydrateEvent` (`Dehydrated`, `LeftOut`), `HydrateEvent` (`Seeded`,
             `PayloadRefused`, `EntriesDropped`) and `RecheckEvent` (`Rechecked`).
             `HydrationEvent` MUST be their sum and a type only. `planDehydration`
             MUST return `DehydrateEvent`s and `planHydration` `HydrateEvent`s, each
             emitter MUST take only its own side's events, and an event of another
             side MUST NOT compile where a side's emitter or plan expects its own.
```

Before, one six-tag `HydrationEvent` and one hooks type covering every side let a hydrate-side
call hold a re-check and a dehydrate-side call hold a refusal, and the only thing that
said otherwise was a reader. The refusal is structural, by each member's `_tag` literal, so
it holds for every value of the type and not for a fresh literal, and a forged event needs
an `as`, which the house rules forbid. A runtime test cannot observe it: every plan and emitter
would still count and report the same while an event of another side could reach an emitter
with no arm for it
([ADR-QD-206](../decisions/206-hydration-is-tested-through-its-plan.md)).

Pinned by `packages/react/test/HydrationEvent.tst.ts` ("each side's tags are written out", "the full union is the three sides and nothing else", "no dehydrate event is a hydrate or re-check event", "no hydrate event is a dehydrate or re-check event", "a re-check is neither a dehydrate nor a hydrate event", "each planner's events are its own side's", "a plan-side emitter does not take the other plan side's events", "the re-check emitter takes one re-check event and no other side's"), under both compilations of `pnpm test:tstyche`, and by `packages/react/test/HydrationEvent.test.ts`, which drives each arm through its own side's emitter.

## BEH-QD-802: Each side's emitter takes its one reporter slot as a required field, and every announcing tag reaches it

> **Decision:** [ADR-QD-206](../decisions/206-hydration-is-tested-through-its-plan.md)
> **Invariant:** [INV-QD-431](../invariants.md#inv-qd-431-no-event-is-counted-or-announced-on-a-side-it-does-not-belong-to), [INV-QD-251](../invariants.md#inv-qd-251-a-supplied-reporter-cannot-change-a-hydration-outcome)

```
REQUIREMENT: Each side's hooks MUST name exactly one reporter slot as a required
             field whose type is `Reporter | undefined`: `DehydrateHooks.leftOut`,
             `HydrateHooks.dropped` and `RecheckHooks.mismatch`. A call MUST NOT be
             able to omit its slot. Each tag that announces MUST reach its side's
             slot once, with its exact argument, a tag that does not announce MUST
             call nothing, and every count MUST move before the report is made.
```

```
REQUIREMENT: A reporter that throws MUST change neither what the call returns nor a
             count. It MUST be contained and announced as `ReporterThrew` under the
             option the caller passed.
```

A hooks type with three optional slots compiled for a call that left its reporter out. A
required slot typed `| undefined` says "no reporter" on purpose, because `reporterFor` answers
`undefined` for it, and that resolution stays the one place a default or a supplied hook is chosen
([BEH-QD-695](#beh-qd-695-each-reporter-is-resolved-at-its-entry-points-own-moment)). The counts, the order and the
containment are those of
[BEH-QD-231](#beh-qd-231-what-crossed-the-network-is-counted-at-both-ends),
[BEH-QD-690](#beh-qd-690-every-bucketed-entry-is-counted-once-under-its-reason),
[BEH-QD-689](#beh-qd-689-drop-events-are-emitted-in-an-order-declared-once-per-side) and
[INV-QD-251](../invariants.md#inv-qd-251-a-supplied-reporter-cannot-change-a-hydration-outcome); this record states the wiring: that each side's plan is emitted after it is built,
through the one emitter and the one slot.

Pinned by `packages/react/test/HydrationConformance.test.ts` (one table per side, each row
stating the exact events, the delta on all five metrics and the exact hook calls: "dehydrateDecisions: a plan becomes counts and reports", "hydrateWith: a plan becomes counts and reports", "a seeded question read by the client: a re-check becomes counts and a report", and one throwing-reporter row in each: "a throwing reporter changes neither the payload nor a count, and is named under onDropped once", "a throwing reporter changes neither the seeds nor a count, and is named under onDropped once" and "a throwing reporter changes neither the client's answer nor a count, and is named under onHydrationMismatch once"), `packages/react/test/HydrationEvent.test.ts` ("counts before it announces", "an event with no hook still counts") and `packages/react/test/HydrationEvent.tst.ts` ("each side's hooks name exactly one slot", "a type with no reporter slot is not a side's hooks, and a slot set to undefined is").

## BEH-QD-803: A plan holds a call's whole outcome and writes no count and calls no reporter

> **Decision:** [ADR-QD-206](../decisions/206-hydration-is-tested-through-its-plan.md)
> **Invariant:** [INV-QD-045](../invariants.md#inv-qd-045-no-entry-leaves-hydration-unaccounted-for), [INV-QD-432](../invariants.md#inv-qd-432-only-the-hydration-engine-calls-the-planners-and-only-each-sides-entry-point-calls-its-emitter)

```
REQUIREMENT: `planDehydration` MUST return the payload a call writes and the events
             it implies, and `planHydration` the seeds a call plans and the events
             it implies. A planner MUST write no metric and call no reporter, so
             nothing a reporter does can stop an entry being written, seeded or
             counted, and every exit of a call that writes, seeds, drops or refuses an
             entry MUST be an event of its plan. A payload that names no subject and
             carries no entries MUST be an empty plan, with no event.
```

An entry that is foreign, unencodable, malformed, undecodable, too deep or seeded, and a
payload refused whole, are each an event of the plan the call builds, so the whole outcome of a
call is one value that a test can compare with a literal, with no registry, no hook and no
spy. The rows of the plan golden are one per exit: each reason alone, every pair and all three,
the whole-payload reasons, the entries that disagree with their policy, the order of the
events within a call, and the payload that names no subject and carries no entries, which is the
one exit with no event, because a genuinely empty payload lands in neither bin
([INV-QD-045](../invariants.md#inv-qd-045-no-entry-leaves-hydration-unaccounted-for)).

(2026-12-02, ADR-QD-225, CCR-QD-505) A plan opens no question and holds no seed: that is stated in [BEH-QD-864](#beh-qd-864-planning-a-hydration-payload-has-no-effect), and the plan golden reads its seeds as values.

Pinned by `packages/react/test/HydrationPlan.test.ts` ("planDehydration returns the payload and each left-out entry once, in declared order", "planHydration returns each entry drop once, in declared order, and the seeds", "planHydration refuses a payload whole with exactly one event and no seeds", "each plan collects into its own buckets").

## BEH-QD-804: `dehydrateDecisions` is the one dehydrate entry point

> **Decision:** [ADR-QD-206](../decisions/206-hydration-is-tested-through-its-plan.md)
> **Invariant:** [INV-QD-022](../invariants.md#inv-qd-022-a-hydrated-decision-belongs-to-the-subject-that-hydrates-it), [INV-QD-432](../invariants.md#inv-qd-432-only-the-hydration-engine-calls-the-planners-and-only-each-sides-entry-point-calls-its-emitter)

```
REQUIREMENT: `dehydrateDecisions` MUST be the one dehydrate entry point: it MUST
             build the payload through `planDehydration` and then count and report
             through `emitDehydrate`, and nothing else in the package MUST call
             either. Its signature, its options, its default reporter and the
             bytes it returns MUST be those of
             [BEH-QD-146](#beh-qd-146-a-payload-is-bound-to-one-subject-and-fails-closed).
```

There was a second function beside it, written so that the entry point could delegate to it;
with the plan separated from its emission it had nothing left to hold, and an indirection with
one caller is a place for the two to disagree. The entry point states the rule in the order it
runs, the plan first and the emitter after it, which is the order the conformance rows hold.

Pinned by `packages/react/test/HydrationEngine.test.ts` ("keeps the first subject's entries, counts and reports the rest, and round-trips", "discloses only when the engine is told to include the trace"), and `packages/react/test/HydrationConformance.test.ts` ("dehydrateDecisions: a plan becomes counts and reports").

## BEH-QD-832: The hydration vocabulary is declared in HydrationEvent.ts, and the root names it there

> **Decision:** [ADR-QD-212](../decisions/212-five-small-facts-each-stated-once-where-it-is-read.md) ·
> **Scope:** [ADR-QD-204](../decisions/204-named-barrels-and-visibility-only-files-folded-away.md) ·
> **Invariant:** [INV-QD-444](../invariants.md#inv-qd-444-the-hydration-vocabulary-is-declared-once-in-hydrationeventts-and-the-console-module-imports-it-never-the-reverse), [INV-QD-427](../invariants.md#inv-qd-427-a-public-root-names-each-export-once-at-one-module-and-no-packed-declaration-escapes-its-package)

```ts
// packages/react/src/index.ts
export type { DecisionEntry, HydrationDrop, HydrationDropReporter, HydrationMismatch, HydrationMismatchReporter } from "./HydrationEvent.ts";
```

```
REQUIREMENT: `HydrationMismatch`, `HydrationMismatchReporter`, `HydrationDrop` and
             `HydrationDropReporter` MUST be declared in `HydrationEvent.ts`, beside
             `DecisionEntry`, and the package root MUST name the five there, in one
             type group, and at no other module.
REQUIREMENT: `DeveloperSignals.ts` MUST import the types its rows read from
             `HydrationEvent.ts` and export none of the four, and `HydrationEvent.ts`
             MUST import nothing from `DeveloperSignals.ts`.
REQUIREMENT: `HydrationSeedLookup` MUST be declared in `SeededQuestion.ts`, beside
             `SeedSlot`, the type it returns. Every public name MUST keep its name, its
             kind and its shape.
```

(2026-12-02, ADR-QD-225, CCR-QD-505) The third requirement is unchanged in its wording. The lookup it
declares takes the question a plan names, `(question: AskedQuestion) => SeedSlot`, and no longer the
question's policy and resource as two arguments
([BEH-QD-866](#beh-qd-866-the-atom-sets-seed-lookup-takes-the-question-a-plan-names-and-is-built-in-one-place)).

The four were declared in the console module and reached the root through a chain of re-exports, so a reader looking for the
hydration vocabulary found it in a file about developer signals, and one name was reachable at two modules. The edge between the
two modules has one direction, because the other closes a cycle `pnpm circular` refuses. `DeveloperSignals.ts` keeps
`reporterFor`, `contain` and `SIGNALS`, the console module's rule. Decided by `packages/react/src/HydrationEvent.ts`, which
declares the five, and the type group of `packages/react/src/index.ts` that names them there.

Pinned by `packages/react/test/HydrationVocabulary.tst.ts` ("the hydration vocabulary at the package root": "HydrationDrop
defaults its reason to the hydrate side's and carries the reason, the entries and whether the payload was refused whole",
"HydrationDropReporter is the hook handed one drop of the same entry and reason", "HydrationMismatch carries the question, the
server's seed and this client's decision", "HydrationMismatchReporter is the hook handed one mismatch", "DecisionEntry carries
the policy, an optional resource and the decision"), written before the move and held through it, by the `named-barrel` rule of
`scripts/check-house-style.mjs`, and by `pnpm circular`, which refuses the reverse edge. Specified in ADR-QD-212 (CCR-QD-491).

## BEH-QD-863: `planHydration` takes a payload and a subject and returns its verified seeds as values beside its events

> **Decision:** [ADR-QD-225](../decisions/225-the-hydration-planner-returns-seeds-it-does-not-plant-them.md)
> **Invariant:** [INV-QD-457](../invariants.md#inv-qd-457-a-hydration-plan-is-a-value-and-planning-changes-nothing-outside-its-return)

```
REQUIREMENT: `planHydration` MUST take a payload and a subject and nothing else, and
             return `{ seeds, events }`. `seeds` MUST hold one
             `[question, seed]` value for each entry the plan verifies, in payload
             order, where `question` is the entry's policy and resource and `seed` is
             the `SeededDecision` rebuilt from it. Two entries for one question MUST
             stay two planned seeds. Every exit's events MUST be those of
             [BEH-QD-803](#beh-qd-803-a-plan-holds-a-calls-whole-outcome-and-writes-no-count-and-calls-no-reporter),
             and `Seeded.count` MUST be the number of planned seeds. A payload refused
             whole, and one that names no subject and carries no entries, MUST plan
             no seed.
```

The planner was handed the atom set's seed lookup and held each rebuilt seed through it inside its own loop, so the
only way to see a planned seed was a recording double standing in for the lookup, and the plan could not be compared with a
literal. A planner that takes no capability cannot use one, which a lazy or read-only parameter would have left to review. A
plan names the questions it would open and the seeds it would hold, as values, and `hydrateWith` is what acts on them
([ADR-QD-225](../decisions/225-the-hydration-planner-returns-seeds-it-does-not-plant-them.md)). The type is package-private,
as `HydrationPlan` was ([ADR-QD-099](../decisions/099-entry-points-are-a-closed-list.md)).

Pinned by `packages/react/test/HydrationPlan.test.ts` ("planHydration returns each entry drop once, in declared order, and the seeds", "planHydration refuses a payload whole with exactly one event and no seeds", and the row "an entry's resource is planned with its policy"), and `packages/react/test/HydrationEvent.tst.ts` ("the hydration planner takes a payload and a subject, its plan holds questions with their seeds, and the seed lookup takes the question").

## BEH-QD-864: Planning a hydration payload has no effect

> **Decision:** [ADR-QD-225](../decisions/225-the-hydration-planner-returns-seeds-it-does-not-plant-them.md), [ADR-QD-206](../decisions/206-hydration-is-tested-through-its-plan.md)
> **Invariant:** [INV-QD-457](../invariants.md#inv-qd-457-a-hydration-plan-is-a-value-and-planning-changes-nothing-outside-its-return)

```
REQUIREMENT: Planning a payload, any number of times, MUST open no question, allocate
             no atom, hold no seed, write no metric and call no reporter, and MUST
             return equal plans for equal payloads.
```

This is the guarantee that the plan is a value. Before, planning the same payload twice left the atom set's question book
holding the entry's question and the question's seed slot holding two seeds, while the plan's own doc comment said
a plan was not a read. `planHydration` takes no lookup, so nothing it is given can be asked to open or hold anything, and
the rest follows from it and from [BEH-QD-803](#beh-qd-803-a-plan-holds-a-calls-whole-outcome-and-writes-no-count-and-calls-no-reporter).

Pinned by the type pin of BEH-QD-863 (`packages/react/test/HydrationEvent.tst.ts`, a positive pin on `Parameters<typeof planHydration>`), together with the compile error any caller that passes a lookup would hit. That is what stops a lookup from returning. `packages/react/test/HydrationPlanHasNoEffect.test.ts` ("planning one payload twice opens no question and holds no seed") holds less than its title says. It was red on the phase base, where the planner took the lookup, so it is the evidence that the effect existed and is gone. At the head its runtime check pins that two plans of one payload are equal. Its open-nothing and hold-nothing check holds by construction, because `planOf` no longer hands the planner the book, so it would pass for any planner.

## BEH-QD-865: `hydrateWith` is the one place hydration opens a question and holds a seed, once per planned seed, before it emits

> **Decision:** [ADR-QD-225](../decisions/225-the-hydration-planner-returns-seeds-it-does-not-plant-them.md)
> **Invariant:** [INV-QD-458](../invariants.md#inv-qd-458-every-seed-a-registry-is-granted-through-hydration-was-planned-and-hydratewith-held-it-once), [INV-QD-432](../invariants.md#inv-qd-432-only-the-hydration-engine-calls-the-planners-and-only-each-sides-entry-point-calls-its-emitter)

```
REQUIREMENT: `hydrateWith` MUST plan the payload, then open each planned question and
             hold its seed once through the lookup it is given, in plan order, then
             emit the plan's events, then return one pair per planned seed. Every
             question MUST be open and every seed held before any count moves or any
             reporter runs. `hydrateWith` MUST be the one place hydration opens a
             question and the one call of a seed slot's `hold` in the package.
```

It is not the one place any question is opened: `atoms.decision` opens questions through the same book. The claim is about
hydration. A reporter that reads the atom set, through `asked()` or through a sweep it triggers, sees the payload's questions
and seeds, which is what plan-then-emit produced when the holds happened inside the plan. Two entries for one question stay
two holds, and a registry given both pairs keeps the later grant. The opening and holding is written in `hydrateWith`'s own
body, in no helper, so "the one place" is one function body
([ADR-QD-206](../decisions/206-hydration-is-tested-through-its-plan.md)). `[hydration-seam-calls]` reads that body for the
`planHydration(` call and the `emitHydrate(` call only. There is no rule on the text `.hold(`, so a hold moved into a helper passes the
gate. The tests below pin what can be observed: each planned seed held once, in plan order, before any report. Where the hold
is written, in this body and as the one `hold` call in package source, no test observes; that part rests on review and on the
planner's lookup-free signature ([INV-QD-458](../invariants.md#inv-qd-458-every-seed-a-registry-is-granted-through-hydration-was-planned-and-hydratewith-held-it-once)). The claim about `hold` is about package source:
`SeededQuestion.test.ts` calls a slot's `hold` on purpose.

Pinned by `packages/react/test/HydrationPlanHasNoEffect.test.ts` ("hydrateWith opens each planned question and holds each planned seed once", "every planned seed is held before any drop is reported"), by `packages/react/test/HydrationConformance.test.ts` (the `hydrateWith` table, whose rows read the seeds from the plan and drive `hydrateWith` through a real atom set: "hydrateWith: a plan becomes counts and reports", "inside each report its reason and every earlier one are counted and the seeded entries are not yet", "a throwing reporter changes neither the seeds nor a count, and is named under onDropped once"). `[hydration-seam-calls]` in `scripts/check-house-style.mjs` pins the planner call and the emitter call in `hydrateWith`'s body, not the hold.

## BEH-QD-866: The atom set's seed lookup takes the question a plan names, and is built in one place

> **Decision:** [ADR-QD-225](../decisions/225-the-hydration-planner-returns-seeds-it-does-not-plant-them.md), [ADR-QD-039](../decisions/039-a-seed-is-not-an-authority.md), [ADR-QD-212](../decisions/212-five-small-facts-each-stated-once-where-it-is-read.md)
> **Invariant:** [INV-QD-458](../invariants.md#inv-qd-458-every-seed-a-registry-is-granted-through-hydration-was-planned-and-hydratewith-held-it-once)

```
REQUIREMENT: `HydrationSeedLookup` MUST take the one question a plan names and return
             that question's seed slot, `(question: AskedQuestion) => SeedSlot`.
             `QadiAtoms.hydrate` MUST be the one place the lookup is built, from the
             atom set's own question book, and `hydrateWith` MUST be handed the
             lookup and not the atom set. `hydrateDecisions` MUST open each verified
             entry's question in the atom set it was given, in payload order.
```

The lookup used to split the question into its policy and its resource only for the book to rebuild the record it had been
given. A plan carries the question as one value and the book takes it as one value. The lookup stays a closure over the
atom set's families, so a seed slot is reachable from nowhere else, and the book's wider capability (`sweep`, `asked`) is
not handed to the engine ([ADR-QD-039](../decisions/039-a-seed-is-not-an-authority.md)).

Pinned by `packages/react/test/HydrationEvent.tst.ts` ("the hydration planner takes a payload and a subject, its plan holds questions with their seeds, and the seed lookup takes the question") and `packages/react/test/HydrationPlanHasNoEffect.test.ts` ("hydrateDecisions opens each verified entry's question in its atom set, in payload order").

## BEH-QD-867: A seed's content is asserted on the plan, and `hydrateWith` is asserted through a real atom set

> **Decision:** [ADR-QD-225](../decisions/225-the-hydration-planner-returns-seeds-it-does-not-plant-them.md)
> **Invariant:** [INV-QD-458](../invariants.md#inv-qd-458-every-seed-a-registry-is-granted-through-hydration-was-planned-and-hydratewith-held-it-once)

```
REQUIREMENT: What a seed holds (its tag, evaluation id, subject, disclosure, mark,
             fields, and its question's policy and resource) MUST be asserted on
             `planHydration(payload, subject).seeds`. What `hydrateWith` does (its
             counts, reports, one pair per planned seed, and the questions it opens)
             MUST be asserted by driving it through a real atom set with
             `hydrateDecisions`, `atoms.asked()` and a registry built from the
             returned pairs. No test double MUST stand in for the lookup, but the
             book-backed one of `HydrationPlanHasNoEffect.test.ts`, which writes the
             library's own line.
```

A hand-written lookup that returned `[atom, decision]` made the pair's value the decision, which the real slot never does: it returns
an opaque grant ([ADR-QD-149](../decisions/149-a-seed-is-held-by-its-question.md)). Tests built on it pinned a shape the library does not
have. The owner approved moving the characterisation and the engine tests to the plan and the real atom set on 2026-12-02: "Approve
(Recommended)" for the conformance table's hydrate side, and "Approve (Recommended)" for the named engine tests and the seed-field test's
`seedsOf`. No expected literal moved.

Pinned by `packages/react/test/HydrationConformance.test.ts` (the `hydrateWith` table), `packages/react/test/HydrationEngine.test.ts` ("keeps the first subject's entries, counts and reports the rest, and round-trips", "discloses only when the engine is told to include the trace", and the version 3 tests of "a disclosed trace keeps the undetermined mark") and `packages/react/test/HydrationSeedFields.test.ts` ("PROPERTY: every wire field the payload discloses reaches the seed", and the payload-byte tests, which read the seeds through `seedsOf`).

## BEH-QD-878: The seed records, the verdict table and the agreement rule are core's, stated once

> **Decision:** [ADR-QD-228](../decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md), [ADR-QD-157](../decisions/157-a-seeds-fields-are-the-wires-stated-once.md)
> **Invariant:** [INV-QD-170](../invariants.md)

```
REQUIREMENT: `@qadi/core` MUST export `seedEntryOf`, `seededDecisionOf` and `seedEntryAgrees`
             as the only path from a wire decision to a payload entry, from an entry to
             the seed a client holds, and from an entry to its agreement verdict.
             `@qadi/react`'s hydration engine MUST call them and MUST hold no Allow/Deny
             branch of its own. The verdict table behind them MUST be closed, so a verdict
             without a row does not compile, and MUST NOT be exported. An entry's keys
             MUST be `encodeDecision`'s, in its order, minus the withheld ones, then
             `disclosure`, so the payload's bytes do not change.
             `seedEntryAgrees` MUST be true for a withheld entry, MUST refuse a disclosed
             trace of another policy only when a policy tag is given, and MUST refuse a
             disclosed trace that `decisionDisagreement` rejects, with or without a tag.
```

The seed records (`SeededAllow`, `SeededDeny`, `SeededDecision`, `ClientDecision`), their field structs, `SeedEntry` and `permits` and
`isSeeded` are `@qadi/core`'s. `@qadi/react` exports none of them and keeps no re-export, so a second client binding builds and reads
seeds without depending on React. The tag check is optional because a caller with no policy to name, a wire codec, has nothing to
compare it with; the engine always passes its policy's tag.

Pinned by `packages/core/test/SeededDecision.test.ts` (the key-order and agreement property, the empty and withheld entries, the equality of two seeds from one entry, and the two refusals), `packages/core/test/SeededDecision.tst.ts` (the closed union, the `isAllowed` negative pin with its twin, the seed constructor's input) and `packages/react/test/SeedRecordAgreement.test.ts`.

## BEH-QD-879: A waiting seed is read as its verdict only for its own subject key

> **Decision:** [ADR-QD-228](../decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md), [ADR-QD-017](../decisions/017-stale-decisions-are-not-decisions.md)
> **Invariant:** [INV-QD-463](../invariants.md#inv-qd-463-a-waiting-seed-is-a-decision-only-for-the-subject-key-it-was-decided-for)

```
REQUIREMENT: `@qadi/core` MUST export `SubjectKey`, and `SeededAllow` and `SeededDeny`
             MUST carry an optional `subjectKey` on the class and MUST NOT carry it in
             `AllowSeedFields`, `DenySeedFields` or the payload entry.

REQUIREMENT: `outcomeOf(result, current?)` MUST read `Initial`, waiting or not, as
             `Pending`; a waiting success of a seed as that seed's verdict only when the
             seed's `subjectKey` and `current` are both present and equal, and as
             `Pending` otherwise; a waiting success of an evaluated decision as
             `Rechecking`; a waiting failure as `Rechecking`; a settled failure as
             `Failed` with its cause only; a settled success as its verdict. It MUST
             NOT read a failure's `previousSuccess`. `currentDecision(result, current?)`
             MUST be its projection.

REQUIREMENT: A seed rebuilt from a remote answer carries no key, so a waiting one MUST
             read `Pending`; a binding that holds no current key passes none, and every
             waiting seed in it MUST read `Pending`.
```

The rule fails closed: a missing key on either side is no match, never a match. `@qadi/react` passes no current key, so a waiting
seed there reads `Pending`, and `awaitingSubject` turns a settled seed into a first ask while a subject change is pending
([BEH-QD-846](./09-react.md#beh-qd-846-while-a-subject-change-is-pending-every-surface-reads-rechecking)).

Pinned by `packages/core/test/DecisionOutcome.test.ts` ("outcomeOf, the covered re-check": the rule table over result, waiting and
current key equal, different or absent), `packages/core/test/SubjectKey.test.ts` (the schema), `packages/core/test/SeededDecision.tst.ts`
(the optional key) and `packages/react/test/SubjectPending.test.ts` ("reads Pending for a first ask or a held seed", "never reads a
previous subject's settled seed as an answer while pending").

## BEH-QD-880: A seed crosses the wire by allow-list and is decoded only through the untrusted decoder

> **Decision:** [ADR-QD-228](../decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md), [ADR-QD-157](../decisions/157-a-seeds-fields-are-the-wires-stated-once.md), [ADR-QD-143](../decisions/143-untrusted-json-is-decoded-through-one-module.md)
> **Invariant:** [INV-QD-170](../invariants.md), [INV-QD-305](../invariants.md#inv-qd-305-every-untrusted-json-seam-is-guarded-by-construction), [INV-QD-333](../invariants.md#inv-qd-333-a-seeds-fields-are-the-wires)

```
REQUIREMENT: `@qadi/core` MUST export `ClientDecisionWire`, `encodeClientDecision` and
             `decodeClientDecision`. `ClientDecisionWire`'s arms MUST carry the verdict's
             own `Allow` or `Deny` tag, MUST be built from `DecisionWireAllow`'s and
             `DecisionWireDeny`'s fields by an allow-list and never by omitting fields, and
             MUST carry a trace, and a denial's reason, only inside `disclosure`. A
             `DecisionWire` field that is in neither the carried list nor the withheld list
             MUST fail a test. `subjectKey` MUST be an optional key of the seed arm.

REQUIREMENT: `decodeClientDecision` MUST be `untrustedDecoder` over the schema with
             `unknownKeys: "refuse"`, MUST refuse a disclosed trace that disagrees with the
             fields carried beside it as `Malformed`, and MUST NOT merge an `Allow` wire and
             a `Deny` wire with identical common fields. Every verdict shape, withheld and
             disclosed, keyed and keyless, MUST encode to plain JSON and decode to a seed
             equal to the original, and two equal seeds MUST encode to identical text.
```

`encodeClientDecision` answers a `Result` because the schema's own encoder is typed to admit a schema failure; for a seed the classes
accept it is always a success, and it never throws. An evaluated trace holds `label: undefined` and `visibleFields: undefined` as own
keys that JSON cannot carry, so a disclosed seed built from one is equal to its decoded form by its wire text, and a withheld seed,
which has no trace, by `Equal`. The schema holds the only two counted tokens of `UNTRUSTED_DECODE_BUDGET` for this file, one
`Schema.decodeTo` per verdict, held by the arm builders the keyed arms and the keyless arms share. The keyless arms are the same arms with the
key refused (`ClientDecisionWireKeyless`, kept out of the barrel): a row of a decisions answer decodes through them (BEH-QD-886).

Pinned by `packages/core/test/ClientDecisionWire.test.ts` (the field classification, the round trip over every shape and over drawn
policies and worlds, the adjacency, empty and precision edges, the refusals, and the depth boundary on either side) and
`packages/core/test/surface.test.ts`.

## BEH-QD-881: A resource and a subject have one canonical, bounded wire form

> **Decision:** [ADR-QD-228](../decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md), [ADR-QD-143](../decisions/143-untrusted-json-is-decoded-through-one-module.md)
> **Invariant:** [INV-QD-305](../invariants.md#inv-qd-305-every-untrusted-json-seam-is-guarded-by-construction)

```
REQUIREMENT: `encodeResourceWire` MUST return a `Result` and never throw. A success MUST be
             an object whose keys are in UTF-16 code-unit order, with an `undefined`
             property omitted and `-0` written as `0` at any depth, so a missing key and a
             `null` key never encode to the same text. A failure MUST be a
             `ResourceWireRefusal`: `Date` for a `Date`, `Instance` (with its brand) for a
             non-plain object, `Unrepresentable` for a function, a symbol, a bigint or an
             `undefined` array element, `NonFinite` for `NaN` and `Infinity`, `Circular` for
             a cycle, `TooDeep` past `RESOURCE_WIRE_MAX_DEPTH` (`MAX_DECODE_DEPTH` minus 3) with the path to the level and that bound as `maxDepth`,
             `TooLarge` past 262144 values in all, or at once for an array claiming more
             elements than that and without allocating it, and `Unreadable` for a value whose inspection throws. A `__proto__` key MUST stay an
             own data property and never change a prototype.

REQUIREMENT: `encodeAuthSubject` MUST write `roles` and `permissions` sorted by code unit, so
             two subjects with the same grants encode to identical text, and its attributes
             through `encodeResourceWire`. `decodeAuthSubject` MUST be `untrustedDecoder`
             over the struct with `unknownKeys: "refuse"`, and MUST refuse an undeclared key
             and a permission that is not `resource:action`.
```

A resource's bound is its room inside a decisions request: it sits three levels in (`rows`, the row, `resource`) and the answering side's decoder
guards the whole envelope at `MAX_DECODE_DEPTH`, so a resource that encoded deeper than `RESOURCE_WIRE_MAX_DEPTH` would be refused `TooDeep` there and
refuse the whole batch for one row. The constant lives in `ResourceWire.ts`, not beside `DECISIONS_MAX_ROWS`, because `DecisionsWire.ts` imports that
module, and it is not in the barrel; the refusal's `maxDepth` reports it ([ADR-QD-230](../decisions/230-the-effect-ui-binding-asks-for-decisions-as-queries.md)).

The walk is its own: the port wire's hazard walk accepts a valid `Date` and keeps `-0`, and widening `EncodeRefusal` would make every
reader of the sink's refusal match arms it never raises. Neither module holds a counted token of `UNTRUSTED_DECODE_BUDGET`. Depth is
counted from the resource, or from the subject's attributes, which sit one level inside the subject's wire. Attributes nested exactly to the
bound therefore encode and are then refused `TooDeep` by `decodeAuthSubject`, whose guard counts the subject's own level: a known limit,
and a caller that needs the round trip keeps its attributes one level shallower.

Pinned by `packages/core/test/ResourceWire.test.ts` (each refusal, the canonical form, the `__proto__` key, the two properties, the
depth boundary at `RESOURCE_WIRE_MAX_DEPTH` and the size boundary), `packages/core/test/DecisionsWire.test.ts` ("a resource's depth bound is its room
inside a decisions request": a request at the bound is answered, one level deeper is refused `TooDeep` as a whole) and `packages/core/test/AuthSubjectWire.test.ts` (the sorted arrays, the empty and precision edges, the refusals, the
`__proto__` attribute and the depth boundary).

## BEH-QD-882: A policy is sent by reference, and a reference resolves only to the same policy

> **Decision:** [ADR-QD-228](../decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md)

```
REQUIREMENT: `definePolicies(record)` MUST be total and synchronous and MUST return a plain
             value, a `PolicyCatalog`, not a `Context.Service`, an `Effect` or a `Result`.
             `catalog.ref(name)` MUST accept only a key of the record at compile time, and
             MUST return `name#hash`: the hash is `Hash.string` of the policy's
             `canonicalKey` text rendered unsigned as exactly eight lowercase hex digits,
             and is computed once per policy object. The ref's type MUST also name its
             policy, `PolicyRefOf<N>`, a `PolicyRefWire` carrying the `NamedPolicyRef`
             brand and the name `N` in an optional, invariant phantom field (no brand key
             holds `N`, so the brand's constructor is generic and needs no cast), so a value
             made for one policy cannot be given where another is asked and a plain
             `PolicyRefWire` is not one; every place that takes a `PolicyRefWire` takes it unchanged.

REQUIREMENT: `catalog.resolve(ref)` MUST parse at the last `#`, look the name up with
             `Object.hasOwn`, recompute the hash and answer `Option.some(policy)` only when
             the name exists and the hash matches. A tampered hash, an unknown name, an
             inherited key (`constructor`, `__proto__`, `toString`), a ref with no `#` and
             a hash of seven or nine digits or with an uppercase digit MUST each answer
             `Option.none()`. Names compare by UTF-16 code unit with no normalisation, and
             the empty name is a name.

REQUIREMENT: The hash MUST detect drift between a client's catalog and a server's and MUST
             NOT be described as, or relied on as, a security boundary: anyone holding the
             policy computes it, and the server evaluates the policy it holds, never one
             the ref names by its own hash.

REQUIREMENT: A policy `canonicalKey` refuses MUST still get a ref from a total
             `definePolicies`, ending `#00000000`, and `resolve` MUST refuse that ref
             always. The refusal's text MUST NOT be hashed.
```

The hash is drift detection and is not a security boundary. An unkeyable policy fails closed at `resolve`, not at `definePolicies`, so one such entry does not make the catalog unbuildable and a client
that names it gets the same answer as for an unknown policy. `PolicyRefWire` is the schema of the text and the envelope's `policy` field; `ref`'s result is `PolicyRefOf<N>`, the same text
with the policy's name in its type. The name is a type and not a check: the brand is made by one module-private generic `Brand.nominal` constructor
(no overload, no assertion) and no value carries it at run time, so a ref decoded from text is a plain `PolicyRefWire` and names no policy. It exists so that a
projection of a resource (BEH-QD-892) is tied at compile time to the policy it was cut for.

Pinned by `packages/core/test/PolicyCatalog.test.ts` (the round trip, a tampered hash, an unknown and an inherited name, the width and case of the hash,
the empty and the composed and decomposed names, a name holding `#`, an unkeyable entry, the memo, the unsigned rendering and a property over
generated policies) and `packages/core/test/PolicyCatalog.tst.ts` (a ref names only the record's keys, with its positive twin, and a ref's type names its policy; a ref for one policy is not one for another and a plain `PolicyRefWire` names none).

## BEH-QD-883: A subject's key digests its identity and grants

> **Decision:** [ADR-QD-228](../decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md)
> **Invariant:** [INV-QD-463](../invariants.md#inv-qd-463-a-waiting-seed-is-a-decision-only-for-the-subject-key-it-was-decided-for)

```
REQUIREMENT: `subjectKeyOf(subject)` MUST succeed with the `SubjectKey` `${id}#${digest}`,
             where `digest` is the SHA-256 of the UTF-8 bytes of `requestKey` (`canonicalKey` under `PORT_KEY_BOUND`) over
             `{ id, roles, permissions, attributes }`, rendered as unpadded base64url
             (43 characters, never truncated, never hex). `subjectKeyOf(subject, key)`
             MUST do the same with HMAC-SHA-256 under the given `Mac.Key`. The digest
             MUST come from `effect/crypto`'s `Digest` and `Mac` services and the module
             MUST NOT import a Node built-in or read the global `crypto`.

REQUIREMENT: The key MUST NOT depend on the insertion order of `roles`, `permissions` or
             `attributes`, and MUST change when one attribute, role or permission is
             changed, added or removed, including a number that differs in its last bit.
             The unkeyed and the keyed key of one subject MUST differ, and so MUST the
             keyed keys of two different HMAC keys.

REQUIREMENT: An attribute `requestKey` refuses (a function, a class instance, a cycle), or
             a subject whose text passes `PORT_KEY_BOUND` (`TooLarge`), MUST fail
             `subjectKeyOf` with that `KeyRefusal`, as a typed failure and not a
             defect, and no key MUST be remembered for it. The unkeyed form needs
             `Digest.Digest`; the keyed form needs `Mac.Mac` and can also fail with a
             `CryptoError`. A `Mac.Key` of any algorithm but HMAC-SHA-256 MUST fail the
             keyed form with an `InvalidKey` `CryptoError`, because its digest is not 43
             characters and the key would fail `SubjectKey`'s own schema.

REQUIREMENT: The result MUST be remembered per subject object, and per `Mac.Key` and then
             subject object for the keyed form, so a second call for the same subject
             (and key) does not call `Digest` or `Mac` again. `subjectKeyOf` MUST open no
             span and log nothing, and MUST NOT take a raw secret: the caller builds the
             `Mac.Key` once.
```

An unkeyed key is a SHA-256 of grants an attacker can guess, so grants can be inferred from it offline; a deployment that cannot accept
that passes a key. An empty secret is refused by `Mac.key` before `subjectKeyOf` is reached.

Pinned by `packages/core/test/SubjectKey.test.ts` ("subjectKeyOf", "subjectKeyOf properties", "subjectKeyOf edges", "subjectKeyOf memo": order
independence, sensitivity, keyed against unkeyed, the refusals, a subject past the bound, a key of another HMAC algorithm, the digest width, adjacency, the empty subjects, precision, and a counting
`Digest` and `Mac` that see one call per subject object) and `packages/core/test/SubjectKey.tst.ts` (each overload's requirement and error).

## BEH-QD-884: A decision is keyed by the part of the resource its policy reads

> **Decision:** [ADR-QD-228](../decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md)

```
REQUIREMENT: `resourceKeyProjection(policy)` MUST return a `ResourceProjection`: `None` when
             the policy reads nothing of the resource, `Paths` of the top-level keys it
             reads, or `Whole`. A `HasResourceAttribute` MUST contribute its `attribute`, a
             matcher MUST contribute the text before the first `.` of each `ResourceRef`
             path it holds, and a leaf that asks a port about one resource (`LEAF_NEEDS`'
             `resourceId` is `Always` or `ByScope`) MUST contribute `id`, whatever its
             scope. `Paths.keys` MUST be unique and in UTF-16 code-unit order, and a nested
             path (`owner.id`) MUST project its whole top-level key (`owner`).

REQUIREMENT: A `HasCustom` MUST project `Whole`, and so MUST a `ResourceRef` with the empty
             path, which reads the whole resource. A composite MUST combine its children's
             projections: `Whole` absorbs, `Paths` unions, `None` is the identity. When the
             projection cannot be bounded it MUST be `Whole`, never narrower than what a
             leaf reads.

REQUIREMENT: `projectResource(None, r)` MUST be `undefined` and `projectResource(Whole, r)`
             MUST be `r`. `projectResource(Paths(keys), r)` MUST hold only the keys `r`
             owns, so a present resource that owns none of them MUST be `{}` and never
             `undefined`, and `projectResource(Paths(keys), undefined)` MUST be `undefined`:
             an absent resource is a different input from an empty one.

REQUIREMENT: For every policy and every resource, evaluating with
             `projectResource(resourceKeyProjection(policy), resource)` MUST give the same
             `Exit` as evaluating with the whole resource, under the same ports, clock and
             evaluation id.
```

The projection is derived from `LEAF_NEEDS` and the matchers' paths and not listed, so a new leaf cannot be forgotten, and a projection
that dropped a key a policy reads would serve one resource's cached answer for another. `resourcePathsOf`, which collects the paths, is
package-private to `Matcher.ts`.

Pinned by `packages/core/test/ResourceProjection.test.ts` ("resourceKeyProjection leaves every decision unchanged": the same-decision
property, 400 runs over drawn policies and worlds for each of the two leaf draws; "resourceKeyProjection, one case per leaf",
"resourceKeyProjection, composites" and "projectResource") and `packages/core/test/Matcher.test.ts` ("resourcePathsOf").

## BEH-QD-886: A decisions request is answered for the session's own subject, or refused before any evaluation

> **Decision:** [ADR-QD-228](../decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md), [ADR-QD-229](../decisions/229-the-decisions-route-answers-only-the-sessions-own-decisions.md)
> **Invariant:** [INV-QD-463](../invariants.md#inv-qd-463-a-waiting-seed-is-a-decision-only-for-the-subject-key-it-was-decided-for)

```
REQUIREMENT: A decisions request MUST be `{ subject: SubjectKey, rows: [{ id: string,
             policy: PolicyRefWire, resource?: ResourceWire }] }` with at most
             `DECISIONS_MAX_ROWS` (100) rows, and a reply MUST be `DecisionsAnswer`:
             `Answered { subject, rows: [{ id, answer }] }`, where `answer` is a
             `ClientDecisionWire` or a `DecisionUnavailable`, or `Refused { reason }`, where
             `reason` is one of `TooDeep`, `Malformed`, `TooManyRows`, `DuplicateId`,
             `SubjectMismatch` and `TooLarge` and no other. `DECISIONS_ROUTE_PATH` MUST be
             `"/__decide"`.

REQUIREMENT: `TooLarge` MUST be answered only by a transport, for a body over its byte cap
             and before the body is parsed, and `answerDecisions` MUST NOT produce it.

REQUIREMENT: `answerDecisions(catalog, options?)(body)` MUST never fail, whatever the body,
             the catalog or the stores do, and MUST decode `body` only through
             `untrustedDecoder` with `unknownKeys: "refuse"`. In order, and before any port
             is asked or anything is evaluated: a body that does not decode (a non-object, a
             missing field, an undeclared key at any level, a ref that does not end in `#`
             and eight lowercase hex digits, a subject key that is not one) MUST be
             `Refused: Malformed`, and one nested past the decode bound MUST be
             `Refused: TooDeep`, never a `RangeError`; more than `DECISIONS_MAX_ROWS` rows
             MUST be `Refused: TooManyRows`, decided before the rows are decoded; a row id
             that appears twice MUST be `Refused: DuplicateId`; and a request subject key that
             is not `===` the key `subjectKeyOf` derives from `CurrentSubject` MUST be
             `Refused: SubjectMismatch`.

REQUIREMENT: The evaluated subject MUST be `CurrentSubject`, never a subject read from the
             body. With `options.key` (a `Mac.Key`), the session key MUST be the keyed one,
             and the unkeyed key sent to such a server MUST be `SubjectMismatch`. A session
             subject that cannot be keyed MUST be `SubjectMismatch` with no evaluation and one
             warning whose only detail is the refusal's tag, the value of its `qadi.key_refusal`
             log annotation (a `KeyRefusal`'s `_tag`, or a `CryptoError`'s `reason._tag`),
             never the subject, a key, a path, a message or the cause.

REQUIREMENT: An `Answered` reply MUST carry the session's subject key once, and one row per
             request row in request order with the request's id. A row whose ref
             `catalog.resolve` refuses (an unknown name, a tampered hash, an unkeyable policy)
             MUST be `DecisionUnavailable("UnknownPolicy")` with no evaluation; a row whose
             evaluation fails (a failed port, a missing resource) MUST be
             `DecisionUnavailable("Evaluation")`. A `DecisionUnavailable` MUST carry only its
             `reason`: no `EvaluationError`, cause or policy name. Every other row MUST be a
             keyless `ClientDecisionWire` with its trace withheld. A refused row MUST NOT fail
             its neighbours.

REQUIREMENT: Rows that resolve to one ref MUST be evaluated through one `decideEach` call with
             `options.resourceConcurrency` (default 1), so at most that many rows are in flight
             at once, and the reply MUST be in request order. Two requests answered at once for
             two sessions MUST each reply with their own subject key and their own decisions.

REQUIREMENT: `decodeDecisionsAnswer(json)` MUST decode only through `untrustedDecoder` and MUST
             give back the `Answered` or `Refused` value the server built, refusing an answer
             with an undeclared key or an unknown reason.

REQUIREMENT: A reply row's decision MUST be decoded through the keyless arms,
             `ClientDecisionWireKeyless`, so a row whose decision carries a `subjectKey` MUST be
             refused `Malformed` by `decodeDecisionsAnswer` on every reading side, and a keyless
             row MUST still decode. The keyless arms are arms of their own, not the keyed ones with
             a refused key, so a reply row's static `Encoded` type has no `subjectKey` and a row built
             with one does not compile; encoding a seed that carries a key as a reply row fails. A
             remote answer is therefore never read as a covering seed (INV-QD-463).
```

A decisions allow is presentation, what a UI shows; enforcement stays `guard` and `enforce` on the server, which re-evaluate on every
request. `DecisionUnavailable` is the thirteenth `Schema.TaggedError` (AGENTS.md section 4): it is the schema the answer is built from at the
response-body boundary, it is no member of `EvaluationError` or `QadiError`, and it has no `ERROR_CODES` row. The request's byte cap is the
transport's, not core's: a transport answers a body over it `TooLarge` ([ADR-QD-229](../decisions/229-the-decisions-route-answers-only-the-sessions-own-decisions.md)). `NotJson` is not a reason: `answerDecisions` takes a value already parsed, as `answerRemotely` does.

Pinned by `packages/core/test/DecisionsWire.test.ts` ("answerDecisions", "answerDecisions refuses before anything is evaluated": each refusal
with a store that counts its reads and a tracer that sees every evaluation; "answerDecisions answers each row it can"; "answerDecisions under
concurrency"; "answerDecisions with a keyed subject key"; "decodeDecisionsAnswer", including a keyed reply row refused `Malformed`, a keyless row still decoding and the answered rows carrying no key; "a resource's depth bound is its room inside a decisions request") and `packages/core/test/DecisionsWire.tst.ts` (each call's
requirement and error channel, and the six refusal reasons) and `packages/core/test/ClientDecisionWire.tst.ts` (a keyless row's key slot admits no key, a keyed seed's does)
and `packages/core/test/ClientDecisionWire.test.ts` ("ClientDecisionWireKeyless encode": a keyless seed encodes as its keyed form does, a keyed seed is refused).

## BEH-QD-887: A test builds a seed from partial fields

> **Decision:** [ADR-QD-228](../decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md)

```
REQUIREMENT: `@qadi/testing` MUST export `makeSeededAllow(fields?)` and `makeSeededDeny(fields?)`,
             each returning `@qadi/core`'s own `SeededAllow` or `SeededDeny` built with the
             class constructor, and the input types `SeededAllowInput` and `SeededDenyInput`,
             each every field of its class but the tag, optional. Every field MUST be
             overridable.

REQUIREMENT: With no fields, a seed MUST carry a fixed evaluation id, `nobody.id` as its subject,
             `durationMillis` 0, a `Withheld` disclosure and, for an allow, no obligations.
             Two default seeds of one kind MUST be `Equal.equals`. A `visibleFields` or
             `subjectKey` not given MUST be absent from the seed (`"subjectKey" in seed` is
             false), so a default seed never covers a re-check (INV-QD-463).

REQUIREMENT: A fixture MUST NOT check that its seed agrees with itself, so a test can build a
             disagreeing seed on purpose, and MUST NOT throw or take a default from a random
             source or a clock.
```

Pinned by `packages/testing/test/SeededFixtures.test.ts` (the defaults, the reader, the codec round trip, every override, the absent keys and a
waiting seed read for its own key) and `packages/testing/test/SeededFixtures.tst.ts` (the return types and the denial's input keys).

---

_Previous: [18 — Policy Explanation](./18-explanation.md)_
