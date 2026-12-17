# ADR-QD-037 — Two new merge gates: no circular imports, and type-level tests that outlive a comment

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-037                                   |
> | Revision       | 1.9                                             |
> | Effective Date | 2026-09-19                                     |
> | Status         | Accepted; amended 2026-11-26 (the cycle-breakers that remain and the five folded, ADR-QD-204) |
> | Author         | Qadi Engineering                               |
> | Classification | Architectural Decision                         |
> | Change History | 1.9 (2026-12-06): Gates 5 and 6 are named by their commands in the prose (CCR-QD-549)<br>1.8 (2026-11-26): amendment: the cycle-breakers that remain and the five folded, with the measured verdicts (ADR-QD-204, CCR-QD-483)<br>1.7 (2026-11-20): amendment: tstyche compiles under tsconfig.tstyche.json and runs twice (ADR-QD-175, CCR-QD-453)<br>1.6 (2026-11-14): amendment: tstyche checks a ts-expect-error fragment, replacing toRaiseError (ADR-QD-152, CCR-QD-430)<br>1.5 (2026-11-12): Revision note: the Lifecycle copy the cycle rule forced is gone (ARCH-80, CCR-QD-423)<br>1.4 (2026-11-11): Test-table row for `GuardRoute.tst.ts` now names `addGuardedRoute`, the one bare-route seam, instead of the removed `guardRoute` (ARCH-75, CCR-QD-417; phase 27 review WR-01)<br>1.3 (2026-09-19): The `"rc"` channel named by 1.2's re-check tried, not just named — `npx tstyche --target rc` fails outright (`ERR_MODULE_NOT_FOUND: .../typescript@7.0.1-rc/lib/typescript.js`), because that build is the `typescript-go`/`tsgo` native-compiler preview, which ships `dist/api/*` and no classic `lib/typescript.js` at all — a different package shape than `tstyche`'s type tester is written against, not merely a pre-release version of the shape it expects. So the gap isn't only "no stable TS 7 target yet"; the one pre-release target that exists doesn't run under this `tstyche`. Confirms 1.2's conclusion more strongly than 1.2 itself established it (100-lens audit, second batch, .issues/medium/sebastian-mckenzie-SM-01.md, .issues/medium/nathan-shively-sanders-NS-02.md, .issues/low/titian-cernicova-dragomir-TC-03.md, .issues/info/joel-spolsky-JS-07.md)<br>1.2 (2026-09-19): Dated re-check added to the TypeScript-7 revisit note — `tstyche@^7.2.5` is now installed, but `--list` shows TypeScript 7 is still pre-release (`rc`/`next` channels only), so `tstyche.json`'s `6.0.3` target remains the newest stable version and the revisit condition has not fired (100-lens audit, MO-03/OT-02/RC-03)<br>1.1 (2026-09-07): "`pnpm check` steps 5 and 6" now names `madge`/`tstyche` in the same sentence — extending `scripts/check-dod-table.mjs`'s reference check to plural forms ("steps 5 and 6", not just "step 11") turned this line's un-named pair into a real finding rather than a silent gap (CCR-QD-111)<br>1.0 (2026-08-22): Initial release (CCR-QD-048) |

---

## Context

Two gaps, found the same way most gaps in this specification's history have
been found: not by review, but by a tool that checks the thing directly.

**Nothing checked for a circular import.** An `Effect`-service-heavy codebase
— every module a `Context.Service` plus a `Layer`, wired together across
`packages/core/src`'s two dozen files and now `packages/http/src`'s five —
is exactly the shape where a cycle creeps in silently: module A's service
layer imports module B's type for a field, B's test helper imports A's
constructor, and nothing before this ADR would have noticed until a bundler
or a runtime import order did.

**Every type-level guarantee this codebase carries lived as a
`@ts-expect-error` comment inside a `vitest` `it()` that never runs its own
body.** `packages/core/test/Qadi.test.ts`'s witness-distinctness test is the
clearest example: `it("refuses a witness for one permission...", () => { void
Qadi.guard(...)(...); })` — the assertion is that a line marked
`@ts-expect-error` fails to compile, checked only as a side effect of
`pnpm typecheck` running over the whole test tree. This works, but it is a
comment a future edit can delete without anything noticing, and it says
nothing about *why* a type fails to compile — only that it does.

The `packages/http` investigation (`packages/http/test/http.test.ts` and the
`.tst.ts` files beside it) found real, load-bearing type-level bugs by reaching for a dedicated
type-testing tool, `tstyche`, ad hoc — installed mid-investigation, on
request, to root-cause a `Layer`/`Effect` type-inference question the
`@ts-expect-error` technique has no way to express (`does this `Exclude`
actually narrow an open generic, or does the annotation just claim it does`).
It answered that question in one assertion. Left uninstalled and
unformalized, the next such investigation starts from zero again.

## Decision

**Two new merge gates**, `pnpm check` steps 5 and 6 (`madge` and `pnpm test:tstyche`
below), run between the lint family and the runtime test suite — cheap
enough that a drift in either fails before the slower gates even start, the
same reasoning
[Definitions of Done](../process/definitions-of-done.md) already gives for
running the doc-examples check before mutation testing.

### `madge --circular`, gate 5

```
madge --circular --extensions ts,tsx packages/*/src
```

Scoped to every package's `src/` via a glob, `packages/*/src` — `core`,
`http`, `promise`, `react`, `testing` alike, not named individually, so a
sixth package needs no edit here to be covered. `--extensions ts,tsx`
covers `@qadi/react`'s `.tsx` files too; the narrower `--extensions ts`
first suggested for this gate would have silently exempted the one package
most likely to accumulate a provider/hook/component cycle.

Run once against the current tree: **clean, no circular dependency found**.
This gate is therefore a regression check from day one, not a backlog of
existing cycles nobody has looked at — the good case for adding a gate.

> **Amended (2026-11-26, ADR-QD-204, CCR-QD-483): five files that kept a name public are folded, and the cycle-breakers
> that remain are named.** `PortSpanEncode.ts`, `PortKey.ts`, `SinkWire.ts`, `JsonRefusal.ts` and
> `SinkRecordFields.ts` (core), and `QuestionBook.ts` and `MissingQadiProviderError.ts` (react) stay: each is a leaf, or
> a file the other side of an edge imports, that the cycle rule keeps apart. `PortSpanDecode.ts`, `PortInterpreter.ts`,
> `GateRegistry.ts`, `SequenceIntegrity.ts` and react's `Hydration.ts` were not cycle-breakers; each existed to keep one or
> two names public while its siblings stayed out of the barrel, and each is folded into the module that declares its
> concept. See the amendment at the end of this document.

`madge` declares a peer dependency on `typescript@^5.4.4` and this workspace
runs `typescript@^7.0.0` (`catalog:`); `pnpm install` reports the mismatch
and proceeds. This is lower-risk than it would be for a type-checking tool:
`madge` parses import/export statements to build a dependency graph — it
does not run the type checker — so a TypeScript version four majors newer
changes nothing about what it can see. Confirmed by running it against this
tree rather than assumed from the warning text.

### `tstyche`, gate 6 (`pnpm test:tstyche`)

`tstyche` is promoted from an ad hoc investigation tool (installed during
the `packages/http` session, run via `pnpm test:tstyche`, `.tst.ts` scratch
files deleted once each question was answered) to a permanent one, with
permanent files:

| File | Pins |
| ---- | ---- |
| `packages/core/test/Qadi.tst.ts` | `Authorized<P>`'s per-permission distinctness — replaces the `@ts-expect-error` version of this test, removed from `Qadi.test.ts` in the same change. Also pins `enforce`'s inferred `E`/`R` channels and `guard`'s `P` inference from its literal `permission` argument (MP-03, 100-lens audit) |
| `packages/core/test/Policy.tst.ts` | The recursive `Policy`/`PolicyEncoded` pair (ADR-QD-002) — a well-formed, three-level-deep composite policy stays assignable to `Policy`'s own `Schema.Codec` `Type`/`Encoded` in both directions (TC-06, 100-lens audit) |
| `packages/core/test/DecisionSink.tst.ts` | `DecisionSink`, read through `Effect.serviceOption`, contributes nothing to what `evaluate` requires — the same rule `DecisionCache` established under ADR-QD-031, formalized here the way `DecisionCache`'s own version was not |
| `packages/http/test/GuardRoute.tst.ts` | `addGuardedRoute` (ARCH-75 absorbed its predecessor, `guardRoute`) discharges `CurrentSubject` from a handler's own open `R`, and — the other direction, just as load-bearing — does **not** discharge it from `loadResource`'s `LR` |
| `packages/http/test/RequirePermission.tst.ts` | `requiresPermission`/`registerApi` accept a plain, options-less `HttpApiEndpoint`/`HttpApi`; the inline `.annotate()` pattern keeps an endpoint's literal identifier |

The first three files above landed later than this ADR's `1.0` and are not
findings from [ADR-QD-036](./036-qadi-http-package-shape.md); `GuardRoute.tst.ts` and
`RequirePermission.tst.ts` are — both real, already-shipped-once bugs from ADR-QD-036
revision 1.2, not hypotheticals written to give the new tool something to do.

**`tstyche` does not yet know about TypeScript 7, and this is recorded
rather than hidden.** `tstyche --list` names its highest fetchable version as
`6.0.3`; the workspace runs `typescript@^7.0.0`. Left at its default
(`target: "*"`), `tstyche` silently fetched `6.0.3` into
`~/Library/TSTyche/typescript@6.0.3` and ran against it — a version this
repository does not otherwise use, chosen by a tool default rather than a
decision, which is the exact "silent drift" this ADR exists to close off
elsewhere. `tstyche.json` now pins `"target": "6.0.3"` explicitly: still a
different compiler than `tsc -b` runs, but a *named, deliberate* one instead
of whatever the latest fetchable release happens to be when the cache is
cold. `tstyche.json` also pins `"tsconfig": "tsconfig.test.json"`, so it
resolves against this workspace's own `verbatimModuleSyntax`/
`exactOptionalPropertyTypes` settings rather than tstyche's built-in
baseline compiler options.

> **Amended (ADR-QD-175).** `tstyche.json` now names `tsconfig.tstyche.json`, which is
> `tsconfig.test.json` with the Effect language service's `floatingEffect` rule off; see the
> amendment at the end of this document.

**The consequence, stated plainly: a `.tst.ts` assertion passing does not
prove the same code type-checks under TypeScript 7.** It proves the
assertion holds under 6.0.3. For the four assertions this ADR ships, that
gap is low-risk — each is a first-order relation (`Extract<R, X> toBe<never>`,
literal-type equality) unlikely to diverge between a recent TypeScript 6 and
7 — but a future `.tst.ts` file exercising a genuinely 7-specific feature
would need `pnpm typecheck` as the actual authority, with `tstyche` treated
as a second, narrower opinion rather than the final one. Revisit this note
once `tstyche` ships a TypeScript 7 target; until then, `pnpm typecheck`
remains gate 1–2 and is not replaced by this one.

> **Re-checked 2026-09-19 (100-lens audit — martin-odersky MO-03, orta-therox
> OT-02, ryan-cavanaugh RC-03).** The workspace now installs `tstyche@^7.2.5`
> (up from whatever version was current when this ADR was written), which
> raised the question of whether the revisit condition above had silently
> fired. It has not: `npx tstyche --list` against the installed copy reports
> `"latest": "6.0.3"`, with TypeScript 7 reachable only via the `"rc"`
> (`7.0.1-rc`) and `"next"` (`7.1.0-dev...`) channels — pre-release, not a
> shipped target. `tstyche.json`'s `"target": "6.0.3"` is still the newest
> *stable* version this tstyche major resolves, so the gap this ADR records
> is current, not stale; it should be re-verified the same way again once a
> stable `tstyche` release adds a `7.x` entry to `--list`'s `versions` array.
>
> **Tried, not just named (revision 1.3).** Running `npx tstyche --target rc`
> confirms the `"rc"` channel is worse than merely pre-release: it fails
> outright with `ERR_MODULE_NOT_FOUND`, unable to resolve
> `typescript@7.0.1-rc/lib/typescript.js`. That target is the
> `typescript-go`/`tsgo` native-compiler preview — its package ships
> `dist/api/*` and a Go-backed binary, not the classic `lib/typescript.js`
> Program API `tstyche`'s type tester is written against — so this isn't a
> version this `tstyche` merely hasn't validated yet, it's a different
> compiler architecture its current release cannot load at all. The
> workspace's own `typescript@^7.0.0` resolves to a `tsgo`-based build too
> (`7.0.2+effect-tsgo.0.45.0`), so even a hypothetical future `tstyche`
> release that *does* support `tsgo`'s API shape would need to be checked
> against that fact, not assumed compatible from the version number alone.

## Alternatives considered

**An ESLint `no-cycle` rule instead of `madge`.** This workspace lints with
`oxlint`, chosen precisely to avoid ESLint's plugin ecosystem and
configuration surface; adding an ESLint dependency for one rule would
reopen a question already settled. `madge` is a standalone CLI with no
lint-framework dependency, which is the shape every other tool in this
workspace's dependency list already takes (`oxlint`, `oxfmt`, `stryker`).

**Leaving the witness-distinctness guarantee as `@ts-expect-error`.**
Defensible on its own — it is checked by `pnpm typecheck`, which already
runs. Rejected once `tstyche` was in the tree for a better reason: the
`@ts-expect-error` form can only assert "this line fails to compile," not
"this specific relation holds and this other one doesn't" — the
`GuardRoute.tst.ts` pin needs exactly that second, sharper shape
(`Extract<R, CurrentSubject>` is `never` in one case and `CurrentSubject` in
the other), which `@ts-expect-error` has no vocabulary for at all.

**Pinning `tstyche`'s target to a TypeScript 7 prerelease build manually,
outside its own version-fetch mechanism.** Rejected: `tstyche`'s type
tester is written against its own bundled compiler API surface per version;
pointing it at a TypeScript release it has never been validated against
would trade a known, documented gap for an unknown, undocumented one.

**Not gating `tstyche` at all, keeping it purely investigative.** Rejected
once four real, previously-shipped-and-shipped-broken findings existed to
pin — the same reasoning [ADR-QD-025](./025-mutation-testing.md) already
gives for mutation testing: an ad hoc pass whose results live only in an ADR
paragraph is evidence nobody else can reproduce, and this workspace already
rejected that shape once.

## Consequences

**Positive**:

- A circular import fails the build the same day it's introduced, not
  whenever someone happens to run `madge` by hand.
- Four real type-level bugs this session found are now regression-tested,
  not just fixed and written up.
- The witness-distinctness guarantee reads as an assertion about a relation,
  not a comment next to one.

**Negative**:

- `pnpm check` gains two more sequential steps — both fast (under two
  seconds combined against a pipeline already spending ~2.5 minutes in
  mutation testing), but two more things that can fail for an unrelated
  reason (a `tstyche` version bump changing what `6.0.3` accepts, say).
- `tstyche`'s TypeScript-version gap is a real, standing caveat on every
  `.tst.ts` assertion in this repository, not fully closed by this ADR —
  recorded so it stays visible rather than because it is resolved.
- `madge`'s peer-dependency warning on every `pnpm install` is now a known,
  accepted noise rather than a defect to chase, but it is still noise on
  every install until `madge` itself declares TypeScript 7 support.

## Revision note (2026-11-12, ARCH-80, CCR-QD-423)

The cycle rule once forced a copy: `Evaluate.ts` imported `Lifecycle.ts`, so
`Lifecycle.ts` could not import `EvaluateOptions` from it (madge counts a
type-only edge) and declared its own `LifecycleOptions`, which `Lifecycle.tst.ts`
pinned against the original in both directions. With the types in leaves below
both modules (`Question.ts`, `EvaluationServices.ts`), the copy is gone: the rule
is met by where a type is declared, not by a second declaration. See
[ADR-QD-105](./105-an-obligation-is-discharged-against-the-question-it-answered.md).

## Amendment (2026-11-14, ADR-QD-152, CCR-QD-430)

The installed tstyche deprecates `toRaiseError`, and its documented replacement is a
`// @ts-expect-error <message fragment>` directive inside a `.tst.ts` file, which tstyche checks
against the diagnostic it suppresses (`checkSuppressedErrors`, on by default) and counts in its
`Suppressed:` line. That is not the unchecked comment inside a vitest `it()` this ADR retired:
the fragment must match the error, and an unused directive also fails `tsc -p tsconfig.test.json`
(TS2578). `HydrationMetrics.tst.ts` uses it for a kind-less row, a fourth kind and
`HydrationDropReasonOf` of an unknown kind
([ADR-QD-152](./152-each-hydration-drop-reason-is-stated-once-with-its-kind.md)). The directive
stays confined to `.tst.ts` files.

## Amendment (2026-11-20, ADR-QD-175, CCR-QD-453)

`tstyche.json` names `tsconfig.tstyche.json`, not `tsconfig.test.json`: the same compiler
options, with the Effect language service's `floatingEffect` rule off. With the rule on,
tstyche read the diagnostic it puts on a bare call that returns an `Effect` or a `Stream` as
"not callable", so a negative `toBeCallableWith` pin on such a function passed whatever its
arguments were. `pnpm test:tstyche` runs `scripts/run-tstyche.mjs`, which runs tstyche under
that config and again under `tsconfig.test.json` with the rule on, and a budget in
`scripts/check-house-style.mjs` counts the negative pins
([ADR-QD-175](./175-a-negative-type-pin-can-fail.md)).

## Amendment (2026-11-26, ADR-QD-204, CCR-QD-483)

The rule is met by where a declaration lives, and a file kept apart for another reason is not a cycle-breaker. The planning
record had read five Port-family and hydration files as cycle-breakers; they were files that existed to keep names public
from a barrel that could not state a part-public module. The barrels of `@qadi/core`, `@qadi/react` and `@qadi/audit`
name their exports per module, and each candidate fold was measured on a scratch clone with `pnpm circular` and
`tsc -b tsconfig.build.json` before any was made.

**Folded, each acyclic with `tsc` clean:** `PortSpanDecode.ts` into `PortSpanEncode.ts`; `PortInterpreter.ts` into
`PortSpan.ts`; `GateRegistry.ts` into `GateWriter.ts`; `SequenceIntegrity.ts` into `ArchiveFacts.ts`; and react's
`Hydration.ts` into `HydrationEngine.ts`, after `hydrateDecisions` took a package-private structural `HydrationTarget`
where it had taken `QadiAtoms`. The files madge reads go from 251 to 246, and `pnpm circular` was clean at each fold.

**Refused, each a cycle:** `PortInterpreter.ts` into `PortSpanEncode.ts` and `PortSpanDecode.ts` into `PortSpan.ts` close the
one edge between `PortSpan.ts` and `PortSpanEncode.ts` from its two directions (types flow one way and machinery the
other, so the interpreter set sits with the types and the decoder with the machinery); `Hydration.ts` into
`HydrationEngine.ts` as written closes `QadiAtoms.ts` and `HydrationEngine.ts`.

**Kept:** `PortSpanEncode.ts`, `PortKey.ts`, `SinkWire.ts`, `JsonRefusal.ts`, `SinkRecordFields.ts`, `QuestionBook.ts` and
`MissingQadiProviderError.ts`, each for the reason its header states. `EvaluationSpan.ts` also stays apart, for a different
reason: it is the span-key declaration the house-style check reads, and folding it into `PortSpanEncode.ts` is acyclic but
leaves that check without its file.

The out-of-scope line the planning record held for splitting these files is removed: the files it named are folded or kept
with their reasons, here.

See [ADR-QD-204](204-named-barrels-and-visibility-only-files-folded-away.md).

---

_Related: [ADR-QD-025](./025-mutation-testing.md) · [ADR-QD-034](./034-the-switch-exception-is-measured.md) · [ADR-QD-036](./036-qadi-http-package-shape.md) · [Definitions of Done](../process/definitions-of-done.md)_
