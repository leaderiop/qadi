# ADR-QD-099 — A package's entry points are a closed list

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-099                                   |
> | Revision       | 1.7                                            |
> | Effective Date | 2026-10-07                                     |
> | Status         | Accepted — amends ADR-QD-033, ADR-QD-090, ADR-QD-091; amended 2026-10-08 (a barrel may name its exports); amended 2026-11-19 (the devtools root's named list carries the feeds); amended 2026-11-26 (the named-barrel form covers core, react and audit, ADR-QD-204); amended 2026-12-03 (a new package with one root entry point, ADR-QD-230); amended 2026-12-05 (ADR-QD-241: the devtools root's named list carries the dock model); amended 2026-12-05 (ADR-QD-242: a new package and its entry points); amended 2026-12-07 (ADR-QD-245: the `@qadi/devtools/server` entry point) |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.7 (2026-12-07): Note: amended by ADR-QD-245 (CCR-QD-551)<br>1.6 (2026-12-05): Note: amended by ADR-QD-242 (CCR-QD-544)<br>1.5 (2026-12-05): Amendment note: the devtools root's named list carries the dock model, the entry-points table unchanged (ADR-QD-241, CCR-QD-536)<br>1.4 (2026-12-03): amendment: a new package with one root entry point (ADR-QD-230, CCR-QD-511)<br>1.3 (2026-11-26): amendment: the named-barrel form covers core, react and audit, and a part-public module's other names are package-private (ADR-QD-204, CCR-QD-483)<br>1.2 (2026-11-19): amendment — the devtools root's named list carries the feeds (ARCH-107, ADR-QD-173, CCR-QD-451)<br>1.1 (2026-10-08): amendment — a barrel may name its exports when a package's interface is narrower than its modules (ARCH-40, CCR-QD-321)<br>1.0 (2026-10-07): Initial (CCR-QD-188) |

---

## Context

Seven public packages (`core`, `audit`, `http`, `testing`, `promise`, `predicate-sql`,
`predicate-prisma`) exported `./*`, mapping every module under `src/` to a subpath
(`@qadi/core/Policy`). `@qadi/devtools` exported `.` and an explicit `./react`; `@qadi/react`
exported `.` only. No ADR ever chose the wildcard: it came in with the workspace scaffold and
later packages copied it.

It made the modules a barrel deliberately omits (AGENTS.md §9) importable: seven in core
(`Compare`, `FieldLattice`, `FieldPath`, `PortAccess`, `PortDerivation`, `ShortCircuit`,
`TreeFold`) and one in audit (`CircuitBreaker`). The repository then said two opposite things
about them. CHANGELOGs, ADR-QD-090 and a re-export comment in `Decision.ts` treated a subpath as
semver surface ("**Breaking, for `@qadi/audit/CircuitBreaker` subpath imports only**"). The
overview ("the interface stays free to change while only core consumes it"), ADR-QD-056 ("fully
internal") and AGENTS.md §3 ("internal") treated them as private. Nothing decided which.

Nothing in the repository imported a subpath: AGENTS.md §1 already forbids it across packages,
and `tsconfig.json`'s `paths` maps only the roots. Neither gate 13 (`check-api-surface.mjs`) nor
gate 14 (`check-package-install.mjs`) ever imported a wildcard subpath or asserted that a
non-entry module is refused.

## Decision

**A package's `exports` map is a closed list.** It is the root `.` and the named subpaths
`spec/overview.md`'s "Entry points" table lists, each with a reason. There is no wildcard. Today
the only non-root entry point is `@qadi/devtools/react`.

"Out of the barrel" therefore means **not importable**. A module kept out of a barrel is
package-private, and its interface may change without a semver note. A module that another
package needs is exported from the barrel (naming it in the overview), not reached by a subpath.

Two gates enforce it, from both ends:

- **Gate 13**, `scripts/check-api-surface.mjs`, fails when a manifest declares a key containing
  `*`, or a non-root key missing from the "Entry points" table, or a table row no manifest
  declares (`ENTRY`).
- **Gate 14**, `scripts/check-package-install.mjs`, check 3b: in the sandbox every declared
  subpath imports, and every other `lib/` module the tarball ships is refused with
  `ERR_PACKAGE_PATH_NOT_EXPORTED`. The packed artifact is the product (ADR-QD-033).

## Consequences

- **Breaking, for external subpath importers only** (0.x minor, one changeset for the fixed
  group). Importers of a barreled module move to the package root (`@qadi/core/Policy` becomes
  `@qadi/core`; every barreled module is re-exported with `export *`, so each of its names stays
  importable). The eight unbarreled modules have no replacement. None were known (nothing in the
  repository imported one).
- ADR-QD-090's "reachable only as the `@qadi/core/TreeFold` subpath" and ADR-QD-091's "reachable
  as `@qadi/core/Compare`" become "not reachable from outside `@qadi/core`". The devtools
  `TreeFold` twin (ADR-QD-090) now holds for a stronger reason.
- The eight "Not listed above" rows for those modules are gone: their names are no longer
  exports, so `scripts/check-api-surface.mjs` (gate 13) would fail them as `STALE`.
- Internal modules (`ShortCircuit`, `TreeFold`, `PortAccess`, `PortDerivation`, `Compare`,
  `FieldLattice`, `FieldPath`, `CircuitBreaker`) can be reshaped without a CHANGELOG
  "Breaking" note, which later work on the evaluator's short-circuit stepper and the tree fold
  relies on. A module a sibling package then needs must be exported from the barrel.
- A Bun consumer, whose `bun` condition pointed `./*` at `src/*.ts`, loses the same paths and
  takes the same migration.

## Amendment (2026-10-08, CCR-QD-321): a barrel may name its exports

"Out of the barrel means not importable" says what a barrel is for, and `export * from`
is only one way to write one. A package whose interface is *narrower than its modules*
(a module part-public, part-private) names its exports per module instead,
`export { … } from "./model/X.ts"` and `export type { … } from "./model/X.ts"`, grouped by
module path. The list is then the interface, in one reviewable file, and a module's other
names are package-private by the same rule as an unbarreled module. `@qadi/devtools` is the
one today (ADR-QD-047's 2026-10-08 amendment). Gate 13 (`scripts/check-api-surface.mjs`) reads the form, wrapped over several
lines as well as on one, and the house-style rule `named-barrel` forbids `export *`
in those two barrels and keeps their groups in module-path order. This adds no entry point
and no row to the "Entry points" table.

> **Amended (2026-11-26, ADR-QD-204, CCR-QD-483): the named-barrel form covers core, react and audit too.** The 2026-10-08
> amendment's barrel that names its exports, when a package's interface is narrower than its modules, is the form of
> `@qadi/core`, `@qadi/react` and `@qadi/audit` as well as `@qadi/devtools`, under the house-style rule `named-barrel`.
> A part-public module's other names are package-private by the same rule: out of the barrel means not importable, and the
> packed check in `scripts/check-package-install.mjs` refuses them. This adds no entry point and no row to the "Entry
> points" table. Every other word stands ([ADR-QD-204](./204-named-barrels-and-visibility-only-files-folded-away.md)).

## Amendment (2026-11-19, CCR-QD-451): the devtools root's named list carries the feeds

`@qadi/devtools`' named barrel now lists the three feeds (`makeTimelineFeed`, `makeDiagnosticsFeed`, `makeGatesFeed`) and
the types their handles name. Three modules that were wholly package-private (`TimelineFeed.ts`, `DiagnosticsFeed.ts`,
`GatesFeed.ts`) are part-public through named exports, and their other names stay private by the rule above. The "Entry
points" table and the `exports` map are unchanged: the only non-root entry point is still `@qadi/devtools/react`. Gate 13
(`scripts/check-api-surface.mjs`) checks the overview's rows against the named list, and gate 14
(`scripts/check-package-install.mjs`) builds a feed from the packed root
([ADR-QD-173](./173-the-devtools-headless-interface-is-its-feeds.md)).

## Amendment (2026-12-03, ADR-QD-230, CCR-QD-511): a new package with one root entry point

`@qadi/effect-ui` is a new public package with one entry point, its root, a named barrel, and no `./*` wildcard. It adds no
row to the "Entry points" table, whose one non-root entry stays `@qadi/devtools/react`. The package binds to `effect/ui`, which
the package imports by name, and refuses the deep paths that only the wildcard could reach
([ADR-QD-230](./230-the-effect-ui-binding-asks-for-decisions-as-queries.md)). Every other word stands.

## Alternatives considered

- **An explicit allowlist of named subpaths (B).** With no reason found for any subpath, it is
  this decision plus a list that starts empty. The "Entry points" table is that list, and the
  way to add one.
- **Keep `./*` and declare subpaths "reachable, not semver surface" (C).** Makes the ambiguity
  the policy, stops CHANGELOGs calling a subpath change breaking, and leaves every internal
  module's signature visible to consumers' type checkers.
- **Keep `./*` and map each unbarreled module to `null` (D).** A deny list drifts: a new internal
  module is public until someone remembers to add it.

## Related

[ADR-QD-033](./033-the-packed-artifact-is-the-product.md), [ADR-QD-090](./090-a-tree-is-folded-through-one-seam.md),
[ADR-QD-091](./091-comparison-semantics-have-one-owner.md), AGENTS.md §9.

> **Note (2026-12-05, ADR-QD-241, CCR-QD-536).** The devtools root's named list carries the dock model: `makeDockModel` and `DockModelOptions`, every type a `DockModel` member names, and the values `LensSnapshot`, `pickedOf`, `isPicking`, `GatesView`, `QuestionsView`, `DropTotal`, `StoreBound`, `dropTotal`, `describeDrops` and the two interval bounds `MIN_INTERVAL_MILLIS` and `MAX_INTERVAL_MILLIS`. The entry-points table is unchanged: still the root and `./react`. The list of record is the surface comparison, not this note. The text above is history and stays as written. See [ADR-QD-241](./241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md).

> **Note (2026-12-05, ADR-QD-242, CCR-QD-544).** A new public package, `@qadi/devtools-ui`, joins the closed list with three entry points: its root, `./react` and `./effect-ui`, each a named barrel with no `./*` wildcard. The "Entry points" table gains a row for each of the two subpaths when the package is built, because React stays out of the root's graph when the renderer is Effect UI and `effect/ui` stays out of it when the renderer is React. The table, and not this note, is the list of record. The text above is history and stays as written. See [ADR-QD-242](./242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md).

> **Note (2026-12-07, ADR-QD-245, CCR-QD-551).** A new entry point, `@qadi/devtools/server`, joins the closed list for the server preset `devtoolsServer`: a named barrel with no `./*` wildcard. It is separate from the root so `@qadi/http`, an optional peer of `@qadi/devtools` that only this entry point imports, stays out of every headless consumer's graph. The "Entry points" table gains its row when the entry point is built; the text above, which names `@qadi/devtools/react` as the package's only non-root entry point, is history. See [ADR-QD-245](./245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md).
