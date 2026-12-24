# @qadi/predicate-prisma

## 0.13.0

### Patch Changes

- 4451011: `compilePrismaWhere` now runs through `@qadi/core`'s `compilePredicate`, keeping only its rules, its renderer and its own counter. No public type, export or output changes. `compiled` is now counted after the where object is rendered, so a compile whose render fails is no longer counted `compiled`.
- Updated dependencies [b8f5cb8]
- Updated dependencies [81cb9cc]
- Updated dependencies [bbd3a5c]
- Updated dependencies [4451011]
- Updated dependencies [631a15e]
- Updated dependencies [2716def]
- Updated dependencies [e95a349]
- Updated dependencies [7260366]
- Updated dependencies [631a15e]
- Updated dependencies [631a15e]
- Updated dependencies [2716def]
- Updated dependencies [7260366]
- Updated dependencies [5784bbd]
- Updated dependencies [631a15e]
- Updated dependencies [184fcf2]
- Updated dependencies [7260366]
- Updated dependencies [7260366]
- Updated dependencies [4451011]
- Updated dependencies [9c85c38]
- Updated dependencies [184fcf2]
- Updated dependencies [bbd3a5c]
- Updated dependencies [e95a349]
- Updated dependencies [631a15e]
- Updated dependencies [bbd3a5c]
- Updated dependencies [7260366]
- Updated dependencies [e95a349]
- Updated dependencies [7260366]
- Updated dependencies [631a15e]
- Updated dependencies [e95a349]
- Updated dependencies [7260366]
- Updated dependencies [631a15e]
- Updated dependencies [5784bbd]
- Updated dependencies [184fcf2]
- Updated dependencies [2716def]
- Updated dependencies [631a15e]
- Updated dependencies [b8f5cb8]
- Updated dependencies [5784bbd]
- Updated dependencies [631a15e]
- Updated dependencies [e95a349]
- Updated dependencies [2716def]
- Updated dependencies [0f96ec5]
- Updated dependencies [631a15e]
- Updated dependencies [7260366]
- Updated dependencies [e95a349]
- Updated dependencies [0f96ec5]
- Updated dependencies [ed48882]
- Updated dependencies [7260366]
- Updated dependencies [4451011]
- Updated dependencies [0f96ec5]
- Updated dependencies [4451011]
- Updated dependencies [2716def]
- Updated dependencies [2716def]
- Updated dependencies [7260366]
- Updated dependencies [4451011]
- Updated dependencies [4451011]
- Updated dependencies [4451011]
- Updated dependencies [0f96ec5]
  - @qadi/core@0.13.0

## 0.12.0

### Minor Changes

- b655b3b: **Breaking, for subpath importers only.** The `./*` subpath export is removed from `@qadi/core`, `@qadi/audit`, `@qadi/http`, `@qadi/testing`, `@qadi/promise`, `@qadi/predicate-sql` and `@qadi/predicate-prisma`. A package's entry points are now a closed list: the root, and (for `@qadi/devtools`) `./react`. A module kept out of a barrel is no longer importable, so `@qadi/core/TreeFold`, `/Compare`, `/FieldLattice`, `/FieldPath`, `/PortAccess`, `/PortDerivation`, `/ShortCircuit` and `@qadi/audit/CircuitBreaker` are gone with no replacement, and importing a barreled module by subpath (`@qadi/core/Policy`) now fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`. Migration: import the same names from the package root (`import { hasRole } from "@qadi/core"`); every barreled module is re-exported with `export *`, so each of its names is still there. No repository code imported a subpath. Enforced by gate 13's `ENTRY` check and gate 14's check 3b (ADR-QD-099).

### Patch Changes

- 965ff14: Each package's metrics are declared once, in a module its own tests import, and those tests read them by reference instead of matching an id string (ARCH-61, ADR-QD-123): `@qadi/audit`'s write, staging, lost-entry and circuit-breaker counters, and each compiler's compile counter, now in `CompileMetrics.ts`. Nothing is added to any package's public exports, and every metric id, description, type and series is unchanged, so an exporter sees the same metrics.
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [965ff14]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [965ff14]
- Updated dependencies [c392315]
- Updated dependencies [e9c7afc]
- Updated dependencies [965ff14]
- Updated dependencies [965ff14]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [e0365e0]
- Updated dependencies [c392315]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [aab8757]
- Updated dependencies [e0365e0]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [965ff14]
- Updated dependencies [c392315]
- Updated dependencies [c392315]
- Updated dependencies [aab8757]
- Updated dependencies [e0365e0]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [c392315]
  - @qadi/core@0.12.0

## 0.11.0

### Patch Changes

- Updated dependencies [9d9f249]
  - @qadi/core@0.11.0

## 0.10.0

### Minor Changes

- 1fd8700: `@qadi/audit`: the circuit breaker's half-open probe protocol now lives inside `CircuitBreaker.withPermit`, and three defects found while moving it are fixed.

  **Fixes.** A probe interrupted while `stage()` was in flight used to hold its claim until the half-open age-out, doubling recovery time to twice `resetTimeoutMs`; the claim is now released on every exit from the moment it is taken. A write failure settling on an already-`Open` breaker no longer re-announces an `Open` transition (over-counting `qadi_audit_circuit_breaker_transitions_total`) or restarts the open window. A write's outcome now counts only toward the window that admitted it, so a late failure from before a trip cannot reopen a newer half-open window. Comments and BEH-QD-251 no longer claim that a caller's interruption of a write reaches the breaker; it is not a store failure.

  **Breaking, for `@qadi/audit/CircuitBreaker` subpath imports only.** The `CircuitBreaker` interface is now `status` plus `withPermit`; `recordSuccess`, `recordFailure`, `claimProbe` and `releaseProbe` are no longer members. `Permit`, `Admitted` and `Refused` are new exports. `@qadi/audit`'s barrel and `AuditDecisionSinkLive` behave as before.

- 1fd8700: Refuse a range on a floating-point column rather than admit infinite rows (breaking: `options.floating` is now required).

  A `Float` or `Decimal` field can hold `Infinity`/`-Infinity`. A plain `{score: {gte: 3}}` returns the `Infinity` rows and `{score: {lt: 3}}` the `-Infinity` ones, which the evaluator denies. Prisma offers no filter that excludes them: it has no column arithmetic, and `{gte: 3, lte: Number.MAX_VALUE}` still returns the `Infinity` row, because Prisma binds the bound as a decimal string that SQLite reads back as `Infinity`. Measured on Prisma 7.10 over SQLite.

  `compilePrismaWhere` now takes a declaration of which columns are floating, and a `gte`/`lt` on one fails `PredicateNotRenderable` with `refusal: "NonFiniteColumn"`. Equality and `in` on those columns still compile. New exports: `floatingFieldsOf`, `PrismaTypedModelLike` and `PrismaTypedFieldLike`. `floatingFieldsOf` reads each field's `type`, which Prisma 7's runtime DMMF keeps.

  Leaving a `Float` column out of the declaration renders a plain range that can admit an infinite row, so derive the set rather than writing it by hand:

  ```ts
  // before
  compilePrismaWhere(predicate, { nullable });
  // after
  compilePrismaWhere(predicate, {
    nullable,
    floating: new Set(["amount"]), // or floatingFieldsOf(model), model from Prisma.dmmf.datamodel.models
  });
  ```

- 1fd8700: Fix `compilePrismaWhere` dropping NULL rows under `Negate` (breaking: `options.nullable` is now required).

  A plain `{NOT: {level: {gte: 3}}}` renders `WHERE (NOT level >= ?)`, and SQL's `NOT UNKNOWN` is `UNKNOWN`, which `WHERE` excludes. `evaluatePredicate` admits a NULL-valued row there, so any negated tenancy or soft-delete policy on a nullable column silently lost rows. Found with a real Prisma 7.10 client over SQLite: 127 of 3000 random predicates mismatched, every one under a `Negate`, none an over-admission.

  Prisma also refuses any filter that mentions `null` on a required column, so `Neq "t-1"` on a NOT NULL column failed at query time. Both need one schema fact per column, so `compilePrismaWhere` now takes a declaration of which columns accept NULL. New exports: `CompilePrismaWhereOptions`, `PrismaModelLike`, `PrismaFieldLike` and `nullableFieldsOf`. A null comparison on a column declared NOT NULL fails `PredicateNotRenderable`; a `null` member of its `MemberOf` is dropped. A wrong declaration can only lose rows or fail loudly, never admit a row the predicate denies. Output for an un-negated predicate on a nullable column is unchanged.

  Migration:

  ```ts
  // before
  compilePrismaWhere(predicate);
  // after
  compilePrismaWhere(predicate, {
    nullable: new Set(["deletedAt", "note"]), // or nullableFieldsOf(model) from a DMMF that keeps isRequired
  });
  ```

- 1fd8700: `compilePrismaWhere` becomes a renderer of `@qadi/core`'s `toRenderable`, and now applies the same rules `compileSql` does (breaking: new refusals).

  What a predicate may hold is decided once, in `@qadi/core`, instead of in a copy per dialect package. The two packages used to disagree on which predicates compile at all (`first name`, `a.b` and a 1001-member `MemberOf` compiled here and refused by `@qadi/predicate-sql`, while `gte` and `NOT` did the reverse), against what the documentation claimed. They now refuse the same predicates, apart from Prisma's own reserved column names.

  - **New refusal:** a `MemberOf` past `maxInValues` (default 1000, now an option here too) fails with `refusal: "TooManyValues"`.
  - **New refusal:** a column outside the identifier rule fails with `refusal: "UnsafeColumn"`. The default rule is ASCII, `[A-Za-z_][A-Za-z0-9_]*`, so a Prisma field with a non-ASCII name such as `é` no longer compiles by default. Pass `identifiers: "UnicodeBmp"` to allow letters and digits of any script up to U+FFFF.
  - `PredicateNotRenderable` is now `@qadi/core`'s class, re-exported. It gains a closed `refusal` field (`"UnsafeColumn" | "ReservedColumn" | "UnsafeValue" | "TooManyValues" | "NullOnNonNullableColumn"`) and its `predicateTag` narrows to `"Compare" | "MemberOf"`; `_tag` and `reason` are unchanged, and a Prisma operator keyword as a column is `"ReservedColumn"` with the same reason text as before.
  - `CompilePrismaWhereOptions` gains optional `maxInValues` and `identifiers`.

  Every `WhereInput` is now checked against a real Prisma Client over SQLite rather than only against JavaScript models of the engine.

### Patch Changes

- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
  - @qadi/core@0.10.0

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

### Patch Changes

- Updated dependencies [ab38290]
  - @qadi/core@0.9.0

## 0.8.0

### Patch Changes

- be76b5b: `@qadi/predicate-sql`: `isSafeValue` is now a proper type predicate (`value is SqlSafeValue`, newly exported), so `params`/`SqlFragment.params` are typed `Array<SqlSafeValue>` instead of `Array<unknown>`.

  Both packages: hoisted a per-call `Match.value` rebuild to a module-scope dispatch table on the compilation hot path; `@qadi/predicate-prisma`'s README quickstart example (which assigned an un-run `Effect` straight to a Prisma `where` clause) is now correct and complete.

- 2ac15c3: Declare the internal `@qadi/core` (and, for `@qadi/devtools`, `@qadi/testing`) dependency as `workspace:^` instead of `workspace:*`. `pnpm publish` converts `workspace:*` into an exact version pin in the published tarball, so a consumer that already has an older `@qadi/core` on a compatible version gets a second, separately-resolved copy installed alongside it the moment any of these packages bump — two nominally-different instances of the same package, which TypeScript cannot always reconcile when a value's inferred type spans both (surfaced downstream as `TS2883: The inferred type ... cannot be named without a reference to ...`). `workspace:^` still gets fully resolved by `pnpm publish` (verified via `scripts/check-package-install.mjs`, no `workspace:`/`catalog:` protocol reaches the packed manifest) — it just publishes a caret range instead of an exact pin, so a consumer's own compatible `@qadi/core` continues to satisfy it in place.
- Updated dependencies [be76b5b]
  - @qadi/core@0.8.0

## 0.7.0

### Patch Changes

- c7aecf1: Bump `effect` to `4.0.0-rc.116` (and its lockstep catalog siblings `@effect/atom-react`, `@effect/platform-node`, `@effect/vitest`). No public API or runtime behavior changes for any `@qadi/*` package — confirmed by diffing the published `4.0.0-rc.115`/`4.0.0-rc.116` tarballs directly and grepping every changed symbol against this codebase's own source.
- Updated dependencies [c7aecf1]
  - @qadi/core@0.7.0

## 0.6.3

### Patch Changes

- @qadi/core@0.6.3

## 0.6.2

### Patch Changes

- @qadi/core@0.6.2

## 0.6.1

### Patch Changes

- `0.6.0` was published from a checkout where `pnpm build` had never been run, so all 9 tarballs shipped `src/` and `package.json` only — no `lib/`, no `.d.ts`, no `index.js`. `0.6.0` could not be unpublished (no OTP access at the time), so it stays on the registry as a known-broken release; `npm deprecate` points installers at `0.6.1` instead. This release ships the intended build output, no source changes otherwise.

  Root cause fixed: each public package now has a `prepack` script (`pnpm -w run build`, not a package-local `tsc -b` — `@qadi/testing`, `@qadi/audit`, etc. depend on other workspace packages and a local-only build would not rebuild them) that runs automatically before `npm pack`/`npm publish`/`pnpm pack`/`pnpm publish`, so this can no longer happen regardless of which checkout the publish step runs from.

- Updated dependencies
  - @qadi/core@0.6.1

## 0.6.0

### Minor Changes

- 47e5683: `effect` bumped from `4.0.0-rc.112` to `4.0.0-rc.115` (`4.0.0-rc.113` shipped a broken `.d.ts` bundle — missing `Match`/`Schema` type exports — fixed in `rc.115`).

  **Breaking: the minimum supported Node version is now `>=22.12.0`, up from `>=20.19.0`.** This is forced by the bump: `@effect/vitest@4.0.0-rc.115` requires `vitest@^5.0.0`, and `vitest` 5 does not run on Node 20 at any patch level. There is no path that keeps both effect's newest rc and Node 20 support — see ADR-QD-074. If you run these packages on Node 20, stay on `effect@4.0.0-rc.112` and the previous published version until you can move to Node 22.12+.

  No public API changed. Internal-only: `effect/testing/FastCheck` was removed upstream, so this repo's own tests depend on `fast-check` directly now; `vitest`'s benchmark API moved to a `test`-context fixture, so `packages/core/bench/*.bench.ts` were ported to the new shape; `@stryker-mutator/vitest-runner` doesn't yet support `vitest` 5's `testNamePattern` change ([stryker-js#6210](https://github.com/stryker-mutator/stryker-js/issues/6210)), so it's patched via `pnpm patch` to backport the pending upstream fix (dev-only, not part of the published packages).

### Patch Changes

- Updated dependencies [47e5683]
  - @qadi/core@0.6.0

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

### Patch Changes

- Smaller fixes and consolidation rounding out this release:
  - `@qadi/audit`'s `encodeAuditEntry` now guards the whole record (`isRecordJsonSafe`) instead of `resource` alone — a circular or `BigInt`-valued `HasCustom.params` previously sailed past the guard and threw uncaught at the store write.
  - `@qadi/react`'s `Hydration.ts` now decodes with `UNTRUSTED_DECODE_OPTIONS`, refusing an excess property on a dehydrated entry or its embedded policy instead of silently stripping it.
  - `SinkCodec.ts`'s `toWire`/`fromWire`/`isRecordJsonSafe` dispatch is now `Match.tagsExhaustive` instead of a ternary/`if` chain — a third `SinkRecord` tag is now a compile error instead of a silent fall-through.
  - Five hand-built one-shot test gates now use `Latch`; `TestClock.testClockWith` replaces a cast-requiring fixture pattern; five duplicated `CollectingTracer` test helpers are consolidated into one shared `@qadi/testing` implementation.
  - The docs' flagship error-handling example now uses `Effect.catchTag` instead of `_tag ===` narrowing.

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @qadi/core@0.5.0

## 0.4.0

### Patch Changes

- Closed a SQL-injection surface in `@qadi/predicate-sql`: column identifiers
  were quoted without validation, so an embedded quote in a policy-derived
  column name reached the generated query unescaped. Column identifiers are
  now refused outright when they fall outside a safe allowlist, before
  quoting ever runs.

  Also fixed two agreement/injection bugs shared by both predicate compilers'
  translation logic — found together because the two packages share the same
  translation shape and the same bug class had been introduced in both.

- Updated dependencies
- Updated dependencies
  - @qadi/core@0.4.0

## 0.3.0

### Minor Changes

- a61dadc: New packages: `@qadi/predicate-sql` and `@qadi/predicate-prisma` compile a
  `@qadi/core` `Predicate` into something a database can actually run.

  `toPredicate` has always emitted an abstract, dialect-free AST and stopped
  there (ADR-QD-024) — a caller with only `toPredicate` had to hand-roll their
  own SQL or Prisma compiler with nothing but `evaluatePredicate` to check it
  against. These two optional, separately versioned companion packages close
  that gap. `@qadi/core` gains no dependency of any kind through either
  existing (ADR-QD-054).

  ```ts
  import { toPredicate } from "@qadi/core";
  import { compileSql } from "@qadi/predicate-sql";

  const fragment = toPredicate(visible).pipe(
    Effect.flatMap((predicate) => compileSql(predicate, { dialect: "postgres" })),
  );
  // { text: '"tenantId" = $1', params: ["t-1"] }
  ```

  `@qadi/predicate-sql` ships all three dialects at v1 — PostgreSQL, MySQL,
  SQLite — one shared renderer around a small per-dialect syntax table.
  `@qadi/predicate-prisma` compiles to a Prisma `WhereInput`
  (`Record<string, unknown>`, deliberately: the package never sees a generated
  schema).

  Both refuse rather than approximate: a `Compare`/`MemberOf` value outside the
  safe allowlist (`string | number | boolean | null | Date`) fails
  `PredicateNotRenderable` instead of being stringified or bound blind, and
  `@qadi/predicate-sql` refuses a `MemberOf` past `maxInValues` (default 1000)
  rather than rendering an unbounded `IN (...)`. Every compiled fragment is
  checked, by property, against `@qadi/core`'s own `evaluatePredicate` —
  INV-QD-047 and INV-QD-048, the same differential method that already proves
  `toPredicate` agrees with `evaluate`, one interpreter further from the tree.

  `Eq`/`Neq`/`MemberOf` handle `null` correctly, including across an engine
  boundary — `col = NULL` never matches in real SQL, so an `Eq`/`Neq` literal
  of `null` renders `IS [NOT] NULL`; `Neq` against a non-null value, and a
  `MemberOf` whose column may be NULL, admit a NULL-valued row the same way
  `evaluatePredicate`'s `!==` does, which a bare `!=`/`IN` alone would silently
  exclude. Found by running compiled output against real PostgreSQL, MySQL,
  SQLite and a SQLite-backed Prisma client, not assumed — Prisma's own `in`
  filter refuses a `null` member outright rather than mishandling it. A
  `Gte`/`Lt` predicate against a numeric value stored as text is a documented,
  accepted limitation rather than something this release attempts to patch:
  `evaluatePredicate` requires both sides to be genuine numbers, and no
  portable SQL reproduces that check across all three dialects without a
  schema the compiler doesn't have — Postgres refuses such a query outright,
  SQLite and MySQL silently coerce it.

  See BEH-QD-236–244.

### Patch Changes

- Updated dependencies [efa3435]
- Updated dependencies [dc767f2]
- Updated dependencies [d251db4]
- Updated dependencies [a61dadc]
- Updated dependencies [f1c6aa5]
- Updated dependencies [50bf38a]
- Updated dependencies [2227e5e]
- Updated dependencies [39b7cbe]
- Updated dependencies [0649129]
- Updated dependencies [f03d75c]
- Updated dependencies [0363a5a]
- Updated dependencies [e2a44d9]
- Updated dependencies [73508bb]
- Updated dependencies [0363a5a]
  - @qadi/core@0.3.0
