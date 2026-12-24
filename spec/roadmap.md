# Roadmap

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-RMP                                       |
> | Revision       | 1.44                                           |
> | Effective Date | 2026-10-05                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Planning                                       |
> | Change History | 1.44 (2026-12-19): The merge gate is thirty-six numbered steps: main's thirty-four with the website's built-site link and claims gates appended as steps 35 and 36, and the website build, doc-examples and publish-status steps at 29 to 31; entries labelled `-website` are the website branch's own history under its own revision numbers<br>1.43 (2026-12-11): The merge gate is thirty-four numbered steps: step 27 is stryker run stryker.cli.mjs and the later steps renumber 28-34; the step numbers this note names are corrected to the table's (CCR-QD-574)<br>1.42 (2026-12-10): The merge gate is thirty-three numbered steps: step 27 is the per-file mutation floor check and the later steps renumber 28-33 (CCR-QD-570)<br>1.41 (2026-12-06): The merge gate is thirty-two numbered steps; the website gates are steps 27-28, the surface tool's self-test step 31 and the criteria reader's step 32; the core mutation run is step 18 (CCR-QD-549)<br>1.40 (2026-12-06): The bench analyzer's step number follows the definitions-of-done renumbering (CCR-QD-547)<br>1.39 (2026-12-05): The merge gate is thirty-one numbered steps: step 25 is @qadi/devtools-ui's mutation run and the steps after it renumber 26-31 (CCR-QD-548)<br>1.38 (2026-12-05): The merge gate is thirty numbered steps: step 30 is the single-arm bench criteria reader's self-test (CCR-QD-537)<br>1.37 (2026-12-04): The merge gate is twenty-nine numbered steps: the Effect UI example is step 16 and the later step references moved by one (CCR-QD-514)<br>1.36 (2026-12-03): The merge gate is twenty-eight numbered steps: step 23 is the effect-ui mutation run and the later steps moved by one (CCR-QD-511)<br>1.35 (2026-11-26): The merge gate goes from twenty-six numbered steps to twenty-seven: step 27, the surface tool's self-test (CCR-QD-483)<br>1.34 (2026-11-21): The merge gate goes from twenty-five numbered steps to twenty-six: step 26, the bench analyzer's self-test, has no row of its own here (CCR-QD-460)<br>1.33 (2026-10-08): `@qadi/http` wraps `guard` through `guardApi` and `addGuardedRoute` (ARCH-36, CCR-QD-311)<br>1.32 (2026-10-05): The merge gate goes from twenty-four numbered steps to twenty-five — `stryker run stryker.react.mjs`, mutation testing for `@qadi/react`'s decision read, inserted as step 22, so the website steps are now 23–24; the mutation row notes it has no measured score yet (ADR-QD-093, CCR-QD-175)<br>1.31 (2026-09-14): `RequirePermission`'s generated-client error typing shipped (ADR-QD-075) — `requiredForClient: true` plus a `clientError` derived from its own `error:` schemas, and the new generic `passthroughClientLayer` helper; `examples/http-advanced`'s per-endpoint `error:` workaround removed (CCR-QD-151)<br>1.30 (2026-09-06): Current state brought current again, same day — the `0.3.0`/`0.2.0` split this revision's own predecessor recorded was itself superseded hours later by a real `0.4.0` release of all nine packages, which this document did not follow until an adoption audit caught it; `@qadi/testing` corrected from "private" to one of the nine public packages, matching README's own Packages table; "twenty-two numbered steps" corrected to twenty-four (steps 21 and 24 new — `@qadi/http` mutation testing and a publish-status document gate) and `@qadi/http`'s mutation score (86.42%) added (CCR-QD-108, CCR-QD-109)<br>1.29 (2026-09-06): Current state brought current — version 0.0.0/unpublished corrected to 0.3.0 (four packages actually published at 0.2.0, verified live against the npm registry; five of nine have never been published, see the new release runbook in `CONTRIBUTING.md`); fourteen policy variants corrected to sixteen (`HasCustom`/`HasSignature` postdate the count); the gate-status table's "nineteen numbered steps" corrected to twenty-two and a `@qadi/audit` mutation score (93.54%, re-measured) added, matching `pnpm check`/the DoD table rather than the three-gate-old figure (CCR-QD-100)<br>1.28 (2026-09-06): "`stryker run` is step 15 of `pnpm check`" corrected to step 16 — stale since CCR-QD-076 inserted a new step 15 ahead of it (CCR-QD-096)<br>1.27 (2026-08-25): Field visibility is path-aware; `@qadi/predicate-sql` and `@qadi/predicate-prisma` shipped, with their own mutation gates; the merge gate goes from seventeen steps to nineteen; gate figures refreshed (BEH-QD-056, ADR-QD-054, CCR-QD-079, CCR-QD-080)<br>1.26 (2026-08-25): `mergeSources` and the Next.js example; the merge gate goes from sixteen steps to seventeen; gate figures refreshed; the devtools programme and the CLI recorded here for the first time (BEH-QD-235, CCR-QD-076)<br>1.25 (2026-08-22): Two new merge gates (`madge`, `tstyche`) and changesets adopted; gate table updated (ADR-QD-037, ADR-QD-038, CCR-QD-051)<br>1.24 (2026-08-22): The witness/`guard` primitive and `@qadi/http` shipped; gate figures refreshed (ADR-QD-035, ADR-QD-036, CCR-QD-047)<br>1.23 (2026-07-26): The Promise facade shipped; Under consideration is now empty (ADR-QD-032, CCR-QD-033)<br>1.22 (2026-07-26): Decision caching shipped (ADR-QD-031, CCR-QD-032)<br>1.21 (2026-07-26): Policy simplification shipped (ADR-QD-030, CCR-QD-031)<br>1.20 (2026-07-26): `join` and `meet` shipped; MLS to Shipped (ADR-QD-029, CCR-QD-030)<br>1.19 (2026-07-26): Planned section empty — every committed item shipped; the evaluator's mutation score closed at 81.25% (CCR-QD-029)<br>1.18 (2026-07-26): Server-side rendering shipped (ADR-QD-028, CCR-QD-029)<br>1.17 (2026-07-26): Policy explanation shipped (ADR-QD-027, CCR-QD-028)<br>1.16 (2026-07-26): Concurrent evaluation shipped (ADR-QD-026, CCR-QD-027)<br>1.15 (2026-07-26): Mutation testing shipped as a merge gate (ADR-QD-025); the evaluator's 77.85% score added as a Planned item (CCR-QD-026)<br>1.14 (2026-07-26): Gate counts updated for MLS and the order laws (CCR-QD-024)<br>1.13 (2026-07-26): Gate counts corrected — they had not moved since before CCR-QD-021, so two verified models went unrecorded (CCR-QD-023)<br>1.12 (2026-07-26): E7 — predicate output — shipped; phase 5 complete, every enabler shipped (CCR-QD-020)<br>1.11 (2026-07-26): E3 — combining algorithms — shipped; concurrent evaluation unblocked (CCR-QD-019)<br>1.10 (2026-07-26): E6 — subject sets — shipped; phase 4 complete (CCR-QD-018)<br>1.9 (2026-07-26): E4 — the label lattice — shipped (CCR-QD-017)<br>1.8 (2026-07-26): E5 — the decision-history port — shipped (CCR-QD-016)<br>1.7 (2026-07-26): E2 — obligations — shipped (CCR-QD-015)<br>1.6 (2026-07-26): Reactivity canary; no blocking items remain (CCR-QD-013)<br>1.5 (2026-07-26): E1 — the action dimension — shipped (CCR-QD-012)<br>1.4 (2026-07-26): Span emission verified; every URS gap closed (CCR-QD-010)<br>1.3 (2026-07-26): Relationship short-circuit coverage closed (CCR-QD-009)<br>1.2 (2026-07-26): Package scope resolved; renamed to Qadi (CCR-QD-005)<br>1.1 (2026-07-26): React rebuilt on atoms (CCR-QD-003)<br>1.0 (2026-07-25): Initial release (CCR-QD-002) |<br>1.38 (2026-12-05): The merge gate is thirty-one numbered steps: steps 30 and 31 are the built-site link and claims gates, appended so no step renumbers (CCR-QD-540)<br>1.37-website (2026-12-04): The merge gate is twenty-nine numbered steps: the Effect UI example is step 16 and the later step references moved by one (CCR-QD-514)<br>1.36-website (2026-12-03): The merge gate is twenty-eight numbered steps: step 23 is the effect-ui mutation run and the later steps moved by one (CCR-QD-511)<br>1.35-website (2026-11-26): The merge gate goes from twenty-six numbered steps to twenty-seven: step 27, the surface tool's self-test (CCR-QD-483)<br>1.34-website (2026-11-21): The merge gate goes from twenty-five numbered steps to twenty-six: step 26, the bench analyzer's self-test, has no row of its own here (CCR-QD-460)<br>1.33-website (2026-10-08): `@qadi/http` wraps `guard` through `guardApi` and `addGuardedRoute` (ARCH-36, CCR-QD-311)<br>1.32-website (2026-10-05): The merge gate goes from twenty-four numbered steps to twenty-five — `stryker run stryker.react.mjs`, mutation testing for `@qadi/react`'s decision read, inserted as step 22, so the website steps are now 23–24; the mutation row notes it has no measured score yet (ADR-QD-093, CCR-QD-175)<br>1.31-website (2026-09-14): `RequirePermission`'s generated-client error typing shipped (ADR-QD-075) — `requiredForClient: true` plus a `clientError` derived from its own `error:` schemas, and the new generic `passthroughClientLayer` helper; `examples/http-advanced`'s per-endpoint `error:` workaround removed (CCR-QD-151)<br>1.30-website (2026-09-06): Current state brought current again, same day — the `0.3.0`/`0.2.0` split this revision's own predecessor recorded was itself superseded hours later by a real `0.4.0` release of all nine packages, which this document did not follow until an adoption audit caught it; `@qadi/testing` corrected from "private" to one of the nine public packages, matching README's own Packages table; "twenty-two numbered steps" corrected to twenty-four (steps 21 and 24 new — `@qadi/http` mutation testing and a publish-status document gate) and `@qadi/http`'s mutation score (86.42%) added (CCR-QD-108, CCR-QD-109)<br>1.29-website (2026-09-06): Current state brought current — version 0.0.0/unpublished corrected to 0.3.0 (four packages actually published at 0.2.0, verified live against the npm registry; five of nine have never been published, see the new release runbook in `CONTRIBUTING.md`); fourteen policy variants corrected to sixteen (`HasCustom`/`HasSignature` postdate the count); the gate-status table's "nineteen numbered steps" corrected to twenty-two and a `@qadi/audit` mutation score (93.54%, re-measured) added, matching `pnpm check`/the DoD table rather than the three-gate-old figure (CCR-QD-100)<br>1.28-website (2026-09-06): "`stryker run` is step 15 of `pnpm check`" corrected to step 16 — stale since CCR-QD-076 inserted a new step 15 ahead of it (CCR-QD-096)<br>1.27-website (2026-08-25): Field visibility is path-aware; `@qadi/predicate-sql` and `@qadi/predicate-prisma` shipped, with their own mutation gates; the merge gate goes from seventeen steps to nineteen; gate figures refreshed (BEH-QD-056, ADR-QD-054, CCR-QD-079, CCR-QD-080)<br>1.26-website (2026-08-25): `mergeSources` and the Next.js example; the merge gate goes from sixteen steps to seventeen; gate figures refreshed; the devtools programme and the CLI recorded here for the first time (BEH-QD-235, CCR-QD-076)<br>1.25-website (2026-08-22): Two new merge gates (`madge`, `tstyche`) and changesets adopted; gate table updated (ADR-QD-037, ADR-QD-038, CCR-QD-051)<br>1.24-website (2026-08-22): The witness/`guard` primitive and `@qadi/http` shipped; gate figures refreshed (ADR-QD-035, ADR-QD-036, CCR-QD-047)<br>1.23-website (2026-07-26): The Promise facade shipped; Under consideration is now empty (ADR-QD-032, CCR-QD-033)<br>1.22-website (2026-07-26): Decision caching shipped (ADR-QD-031, CCR-QD-032)<br>1.21-website (2026-07-26): Policy simplification shipped (ADR-QD-030, CCR-QD-031)<br>1.20-website (2026-07-26): `join` and `meet` shipped; MLS to Shipped (ADR-QD-029, CCR-QD-030)<br>1.19-website (2026-07-26): Planned section empty — every committed item shipped; the evaluator's mutation score closed at 81.25% (CCR-QD-029)<br>1.18-website (2026-07-26): Server-side rendering shipped (ADR-QD-028, CCR-QD-029)<br>1.17-website (2026-07-26): Policy explanation shipped (ADR-QD-027, CCR-QD-028)<br>1.16-website (2026-07-26): Concurrent evaluation shipped (ADR-QD-026, CCR-QD-027)<br>1.15-website (2026-07-26): Mutation testing shipped as a merge gate (ADR-QD-025); the evaluator's 77.85% score added as a Planned item (CCR-QD-026)<br>1.14-website (2026-07-26): Gate counts updated for MLS and the order laws (CCR-QD-024)<br>1.13-website (2026-07-26): Gate counts corrected — they had not moved since before CCR-QD-021, so two verified models went unrecorded (CCR-QD-023)<br>1.12-website (2026-07-26): E7 — predicate output — shipped; phase 5 complete, every enabler shipped (CCR-QD-020)<br>1.11-website (2026-07-26): E3 — combining algorithms — shipped; concurrent evaluation unblocked (CCR-QD-019)<br>1.10-website (2026-07-26): E6 — subject sets — shipped; phase 4 complete (CCR-QD-018)<br>1.9-website (2026-07-26): E4 — the label lattice — shipped (CCR-QD-017)<br>1.8-website (2026-07-26): E5 — the decision-history port — shipped (CCR-QD-016)<br>1.7-website (2026-07-26): E2 — obligations — shipped (CCR-QD-015)<br>1.6-website (2026-07-26): Reactivity canary; no blocking items remain (CCR-QD-013)<br>1.5-website (2026-07-26): E1 — the action dimension — shipped (CCR-QD-012)<br>1.4-website (2026-07-26): Span emission verified; every URS gap closed (CCR-QD-010)<br>1.3-website (2026-07-26): Relationship short-circuit coverage closed (CCR-QD-009)<br>1.2-website (2026-07-26): Package scope resolved; renamed to Qadi (CCR-QD-005)<br>1.1-website (2026-07-26): React rebuilt on atoms (CCR-QD-003)<br>1.0-website (2026-07-25): Initial release (CCR-QD-002) |

---

## Current state

Version `0.13.0`, under the `@qadi` scope with the `QD`
specification infix. The core is complete and verified: sixteen policy variants,
twelve matchers, five value references, obligations, a decision-history port, a
label lattice, ordered rule tables, the evaluator, enforcement, subject-set
review, predicate output, serialization, React integration, a Promise facade,
HTTP framework bindings, an audit trail companion, SQL/Prisma predicate
compilers, and a headless devtools model with a React dock — **nine public
packages** (`@qadi/core`, `@qadi/testing`, `@qadi/react`, `@qadi/promise`,
`@qadi/http`, `@qadi/audit`, `@qadi/devtools`, `@qadi/predicate-sql`,
`@qadi/predicate-prisma`), all at `0.13.0` and all carrying `@qadi/core` as a
`workspace:^` dependency resolved by `pnpm`, plus the private `@qadi/features`
acceptance suite and the `@qadi/example-nextjs` application. All nine are
published on npm at `0.13.0` — versions here track every `packages/*/package.json`
(the changesets fixed group), not the private root manifest, which stays frozen
and out of scope (DR-01, RC-01/DH-05) — see the release runbook in
`CONTRIBUTING.md`.

| Gate | Status |
| ---- | ------ |
| `tsc -b` (sources and tests) | passing |
| `oxlint` + house-style checks | passing |
| Circular imports (`madge`) | none found, across every package's `src/` |
| Type-level tests (`tstyche`) | 9 assertions passing |
| Unit and property tests | 1682 passing |
| Acceptance scenarios | 229 scenarios, 1041 steps passing |
| Coverage | 99.27% statements, 96.17% branches, 99.61% functions, 99.55% lines — thresholds enforced |
| Doc examples compile | 74 blocks |
| Specification integrity | 15 checks passing |
| Example application | type-checks, builds, 12 unit and 26 end-to-end assertions in a real browser |
| Mutation score | Static mutants skipped (`ignoreStatic`, ADR-QD-076). Measured 2026-10-04: 91.79% on `packages/core`, 98.20% on the `@qadi/devtools` model, 98.01% on `@qadi/predicate-sql`, 95.14% on `@qadi/predicate-prisma`, 86.05% on `@qadi/audit`, 96.71% on `@qadi/http`, break threshold 80 — enforced. `@qadi/react`'s decision read (`stryker.react.mjs`, `DecisionOutcome.ts` only, ADR-QD-093) joined the run on 2026-10-05 and has no measured score in this row yet. Earlier revisions of this row counted static mutants and are not comparable |

This table groups the **thirty-six** numbered steps of
[the merge gate](./process/definitions-of-done.md#merge-gate) into families and
is not a row-for-row image of it — it has no row of its own for the
`apps/website` gates (steps 29–30, `node scripts/check-website-doc-examples.mjs` and
`node scripts/check-website-build.mjs`, CCR-QD-090/091), the publish-status
document gate (CCR-QD-109), the bench analyzer's self-test (step 32,
`node scripts/bench/analyze.mjs --self-test`, CCR-QD-460) or the public-surface
tool's self-test (step 33, `node scripts/surface-diff.mjs --self-test`, CCR-QD-483) or the single-arm bench
criteria reader's self-test (step 34, `node scripts/bench/criteria.mjs --self-test`, CCR-QD-537) or the
built-site link and claims gates (steps 35 and 36, `node scripts/check-website-links.mjs`
and `node scripts/check-website-claims.mjs`, CCR-QD-540). `node
scripts/check-dod-table.mjs` checks that table against `pnpm check`; this one
carries measured numbers and is maintained by hand, so it is the one to
distrust first.

Every requirement in the [URS](./urs.md) now has a test behind it; §7 there
records both gaps that writing it surfaced, and both are closed.

**A framework-independent authorization witness shipped in `@qadi/core`, and
a new `@qadi/http` package bound it to both of Effect v4's HTTP surfaces**
([ADR-QD-035](./decisions/035-witness-guard-primitive.md),
[ADR-QD-036](./decisions/036-qadi-http-package-shape.md)). `guard` produces
`Authorized<P>` — a branded value proving a specific `Policy` check succeeded
against a specific resource — so a handler typed to require one cannot be
called without going through enforcement first, the same guarantee `enforce`
gives an `Effect` extended to a value a type signature can demand. `@qadi/http`
wraps it twice: `RequirePermission` (through `guardApi`) for `effect/http-api`'s
declarative `HttpApi`, `addGuardedRoute` for bare
`effect/http`'s `HttpRouter` — both thin adapters over the same
`guard`, and a `PermissionRegistry` answering "which permission does which
endpoint require" across a mix of both surfaces at a single `/__permissions`
route.

The one part of the design that did not survive contact with the compiler
was `requiresPermission`'s original shape — a `.pipe()`-composable
combinator, `endpoint.pipe(requiresPermission({ permission, policy }))`.
Reviewing it in isolation looked sound; the first real end-to-end HTTP test
found it made every endpoint it touched **unimplementable** through
`HttpApiBuilder.group`'s own type-checked handler builder, because
`HttpApiEndpoint` has no self-referential type member letting a reusable
wrapper function preserve an endpoint's literal identity. The shipped shape
gives up the one-step `.pipe()` composition — a real, recorded ergonomic
cost — for a form that is both type-sound and actually usable: the
permission requirement's *check* is reusable, but the type-preserving
`.annotate()` call itself has to be written inline at each endpoint's
definition, the one place TypeScript recovers the literal type. Two further
type-only bugs — `HttpApiEndpoint.Top`/`HttpApi.Top` not being supertypes of
a plain endpoint or API, and a `CurrentSubject` requirement `GuardRoute.ts`
declared its handler still needed after it was actually discharged — surfaced
the same way, and are recorded in ADR-QD-036 revision 1.2 rather than folded
in as if the design had been right from the start.

**A Promise facade shipped as its own package**
([ADR-QD-032](./decisions/032-promise-facade.md)): `@qadi/promise` is one file in
which every method is `runPromise` applied to a `@qadi/core` function, and no branch
decides anything. That is what makes "never a second evaluator" checkable by reading
rather than by trusting — the entry named the predecessor's `checkAsync` as the danger,
and a facade that only forwards cannot repeat it.

The boundary's one real design question is that a **denial resolves and a failure
rejects**. `try { check() } catch { return false }` is the natural Promise idiom and
it turns an attribute-store outage into a silent lockout, so the distinction
INV-QD-006 keeps inside the library is asserted again at the edge.

**Decision caching shipped, opt-in and caller-scoped**
([ADR-QD-031](./decisions/031-decision-cache.md)). The objection recorded here — that
staleness is "a correctness change dressed as an optimisation" — split cleanly in two
once it was built. The **key** prevents the security failure: `subjectId + policy +
resource + action`, because a cache keyed on the policy alone serves one subject's
allow to another. The **lifetime** governs staleness, and only the caller can choose
it, so `decisionCacheLayer()` is a function returning a fresh cache rather than a
constant.

Two things worth keeping. It caches the **`Trace`**, not the `Decision`: caching the
decision whole would hand two evaluations one `evaluationId`, so two log lines would
claim to be one event and correlation would stop working. And `Effect.provide` builds a
layer per *execution*, so piping the cache onto a single `evaluate` caches nothing
while reading exactly like code that does — a silently-ineffective cache is worse than
none, so that trap has a test rather than a note.

**Policy simplification shipped, and the roadmap's own objection was the right
one** ([ADR-QD-030](./decisions/030-policy-simplification.md)). `simplify` collapses
single-child composites and flattens same-strategy nesting; it is opt-in, and nothing
in the library calls it, because a shallower tree means a shallower trace and the
trace is what a reviewer reads.

Two conditions were not obvious and both are disclosure hazards rather than
verdict ones. Flattening is sound **only when the field strategies match** — an
`Intersection` parent absorbing a `Union` child reaches the same verdict and exposes a
different field set. And **double-negation elimination is unsound here**: `Not` carries
`visibleFields: undefined` and no obligations by design, so `not(not(p))` allows with
*every* field and owes *nothing* where `p` allows with its own fields and owes its own
duties. That rewrite was written, and the property test rejected it.

**`join` and `meet` shipped**
([ADR-QD-029](./decisions/029-lattice-join-and-meet.md)), reversing ADR-QD-021's
decline on MOD-QD-029's own unanswered argument. MLS is now **Shipped** and the
specification's oldest contradiction is closed — the model defines a lattice as "a
partial order with joins" and E4 had shipped only the order.

**Server-side rendering shipped**
([ADR-QD-028](./decisions/028-decision-hydration.md)): `dehydrateDecisions` on the
server and `hydrateDecisions` on the client seed `QadiProvider`'s `initialValues`,
so the first client render already has the answers and no guarded control flashes.

The roadmap entry described this as a hydration story and it turned out to be a
**security** story. A payload is authorization state crossing a network, and it is
the only place in the library where a decision enters without being evaluated by it
— so nothing else would catch a page cached across users seeding one person's
allows into another's session. The payload is bound to a subject id and refuses as a
whole on a mismatch; it withholds the trace by default, because a trace names the
policy's internal structure and which branch this subject failed. Both refusals
**drop** rather than throw, degrading exactly to the pre-hydration behaviour.

One thing the entry did not anticipate: this works only because `Atom.family` keys
**structurally**. A policy re-parsed on the client is a different object and equal,
so it maps to the same atom — which is why the payload can identify policies by
their serialized form rather than by caller-supplied keys nothing could verify. The
keying that BEH-QD-071 corrected as an incidental detail is what makes the feature
expressible.

**Policy explanation shipped**
([ADR-QD-027](./decisions/027-policy-explanation.md)): `explain` describes a
policy without evaluating it, and `renderExplanation` turns the result into
English. The roadmap entry asked for a string; it got a **tree**, for the reason
E7 established — Qadi owns no dialect, and an administrative interface renders a
role as a link rather than as prose Qadi chose.

The entry was written before that argument existed, which is why it described the
output rather than deciding the type. Two things it did not anticipate: an
explanation must state **restrictions** as well as requirements, since describing
`hasPermission(read, { fields: ["id"] })` as "requires permission doc:read"
overstates the grant; and it takes **no subject**, which is not an optimisation but
the whole distinction from a trace — an explanation that varied by viewer would leak
whether they satisfy a policy they are only meant to read.

**Concurrent evaluation shipped**
([ADR-QD-026](./decisions/026-concurrent-evaluation.md)):
`EvaluateOptions.concurrency` evaluates the children of `allOf`, `anyOf` and
`rules` in parallel, and **changes nothing else**. The decision and the whole
trace are identical either way, because both paths drive the same fold over
children in declaration order — the concurrent one discards the trace of any child
it evaluated after the decisive one, since keeping it would make `Trace.children`
depend on a performance switch. INV-QD-005 is **scoped** rather than repealed: it
holds under the default, and forfeiting it requires asking.

Two things the long-standing entry for this item got right and one it did not. The
field-set interaction and the deciding-rule-by-index constraint were both real and
both had to be designed for. But the entry framed the work as *resolving* those
interactions, when the answer was to make them unreachable: share the fold, and a
schedule cannot reach a decision rule at all.

**Mutation testing is a gate rather than an aspiration**
([ADR-QD-025](./decisions/025-mutation-testing.md)): `stryker run` (`stryker.config.mjs`) is step 18 of
`pnpm check` and fails below 80%. It replaces five hand-run passes whose results
were quoted into ADRs as prose — evidence nobody but its author could reproduce,
which is the predecessor's failure mode in miniature. The first enforced run also
measured where the suite is weakest, and the answer was uncomfortable:
`Evaluate.ts` scored **77.85%**, below the threshold and the one file where a
surviving mutant is most likely to be an authorization defect.

*It now scores 81.25%*, and not because anyone set out to fix it — the property
test written for concurrent evaluation kills evaluator mutants that nothing else
reached. Every file is above the threshold and the aggregate sits just under 90%.

**The survivors have now been read** (CCR-QD-037). 157 of them, and the question was
worth asking once: **62 are `StringLiteral`** — the wording of a `reason`, where a
survivor is the correct answer, since no security property depends on a sentence.
52 affect logic, and of those exactly **one was a real gap**: `fieldMatch` guarded a
non-object with `isObject(value) && …`, and every existing test used a non-object
whose property was `undefined`, so `&&` and `||` agreed by accident. A string has a
real `length`, so they disagree — `fieldMatch("length", gte(3))` on `"hello"` would
have read the property off a primitive. Now tested.

Two mutants that looked alarming were **reproduction errors of mine**: the JSON report
gives the replacement text but not which subexpression it replaced, so a hand-applied
"same" mutant can be a different one. A hypothesis that `coverageAnalysis: "perTest"`
was under-attributing tests was checked against `"all"` and **disproved** — 157 either
way.

The remaining ~156 are message strings, defensive arms and equivalent mutants. That is
a reading, not a proof, and re-reading them is cheap now that the JSON reporter is
enabled.

**Phase 4 of the [model adoption matrix](./models/00-adoption-matrix.md) is
complete**: all five additive enablers have shipped, each with an ADR settled
before its code. **E1, the action dimension**
([ADR-QD-018](./decisions/018-action-dimension.md)): a policy can say what the
caller is doing, which is what read-down/write-up rules need and what eight
documented models were waiting on. **E2, obligations**
([ADR-QD-019](./decisions/019-obligations.md)): a policy can say "allow,
provided the access is logged", and enforcement refuses to proceed on a duty
nobody has discharged. **E5, the decision-history port**
([ADR-QD-020](./decisions/020-decision-history-port.md)): a policy can say
"approve, unless you raised it", reading the record from the caller's own store.
E5 carried the matrix's one genuine safety trap, and settling it changed the
design — the port is three-valued, because no boolean default can fail closed
under a negative policy. **E4, the label lattice**
([ADR-QD-021](./decisions/021-label-lattice.md)): a policy can compare a
clearance against a classification, compartments included, so Bell–LaPadula,
Biba and MLS are one policy each rather than `n × 2^c` transcribed rungs.
**E6, subject-set evaluation** ([ADR-QD-022](./decisions/022-subject-set-evaluation.md)):
one policy across many subjects, answering "who can reach this?" — and answerable
by nobody, since the subject travels as a parameter and the ambient one is
replaced rather than read.

**Phase 5 of the matrix is also complete**, which means **every enabler in the
[model adoption matrix](./models/00-adoption-matrix.md) has shipped**.
**E3, combining algorithms**
([ADR-QD-023](./decisions/023-combining-algorithms.md)): a policy can be an
ordered rule table whose rows carry an effect of their own, so "and if this
matches, refuse" is a row rather than a negated guard clause hoisted ahead of
every permit. The phase was framed as "both change what an existing construct
means", and for E3 that was wrong — the honest fix was a new variant, and
`AllOf`, `AnyOf` and every serialized policy kept the meaning they had. It is
breaking for a different reason: a decoder predating `Rules` rejects a policy
containing one. **E7, predicate output**
([ADR-QD-024](./decisions/024-predicate-output.md)): a policy compiles into a
filter the database applies while the query runs, so a multi-tenant table is
narrowed by an index rather than read and discarded. E7 is the one enabler the
phase framing did fit — a second interpreter over the same tree — and it shipped
with `evaluatePredicate`, the reference semantics, because the agreement between
two interpreters has to be *runnable* rather than argued for.

Nothing from the matrix remains. What follows is the same list it always was:
gaps in confidence, ergonomics or reach, none of which the library needs to be
correct.

Nothing below is required for the library to be correct. These are gaps in
confidence, ergonomics or reach.

## Blocking first release

Nothing. The last item — a canary over `effect/reactivity` — closed in
CCR-QD-013.

`@qadi/react` is still built on a module that is unstable by name
([ADR-QD-014](./decisions/014-react-via-atoms.md)), and its API may still move
before Effect 4.0. What changed is that the exposure is now pinned:
`packages/react/test/v4-reactivity-smoke.test.ts` exercises every reactivity API
`QadiAtoms.ts` and `QadiProvider.tsx` call, so a beta bump fails in one place
rather than diffusely across the React suite.

Writing it immediately earned its keep. `Atom.family` keys **structurally**, not
by reference — the opposite of what this package, its behaviour document, its
integration guide and `AGENTS.md` had all stated since the React rebuild. The
practical advice was unaffected, which is why the wrong reason survived three
revisions; see [BEH-QD-071](./behaviors/09-react.md).

## Planned

**One.** [ADR-QD-049](./decisions/049-the-second-shell-is-a-cli.md) is Accepted
with implementation deferred: the second devtools shell is a **CLI**, reading
`/__decisions` and rendering the merged timeline to a terminal. Three of the six
deployments — a backend-only service, a serverless function, a replicated server
— have no browser page, so their decisions are reachable and not presentable.

It appeared in no section of this roadmap between being accepted (CCR-QD-068) and
CCR-QD-076, which is the failure mode this document exists to prevent: a decision
taken, recorded as an ADR, and then in no list of what is left to do.

The seam it needs already exists — `sourceFromEventSource` takes an `open`
callback precisely so a runtime without a global `EventSource` can supply its own
reader — and it needs no bundler, which is the argument that chose it over a
served page.

> Read "**Nothing.** Every item this roadmap committed to has shipped" until
> CCR-QD-076. True of everything this document had *committed to*; ADR-QD-049 had
> never been written down here at all.

## Under consideration

**Nothing.** All three items that stood here — policy simplification, decision
caching and a non-Effect entry point — were built in CCR-QD-031 to CCR-QD-033, and in
every case the *objection recorded here* turned out to be the design brief rather than
a reason to stay away. That is the pattern worth keeping if this section fills again:
an item is ready when its objection is sharp enough to build against.

The section is retained rather than deleted, because "undecided" is a real state and
having nowhere to record it is how undecided things become accidentally decided.

**Policy simplification** left this section in CCR-QD-031: its objection — that rewriting the
tree makes the trace diverge from the policy the author wrote — turned out to be
exactly right, and naming it was what produced the design (opt-in, and nothing calls
it). An item can leave here by being built *because of* its objection rather than in
spite of it.

## Explicitly not planned

| Item | Why |
| ---- | --- |
| GxP / 21 CFR Part 11 support | [ADR-QD-016](./decisions/016-gxp-out-of-scope.md) — the predecessor shipped unassembled compliance primitives and qualification evidence asserting untested properties |
| Policy storage or administration UI | Out of scope; Qadi decides, it does not persist or administer |
| Authentication | Out of scope; the caller supplies an authenticated subject |
| Backward compatibility with the predecessor's JSON | Discriminant changed from `kind` to `_tag` ([ADR-QD-003](./decisions/003-tag-discriminant.md)); a migration script is cheaper than a permanent compatibility layer |

---

_Related: [Overview](./overview.md) · [User Requirements](./urs.md) · [Definitions of Done](./process/definitions-of-done.md)_
