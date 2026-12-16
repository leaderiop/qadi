# ADR-QD-250 — The CLI is an application: `effect` as a dependency, the runtime in one bin, and a bundled island

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-250                                                       |
> | Revision       | 1.4                                                                |
> | Effective Date | 2026-12-10                                                         |
> | Status         | Accepted — amends ADR-QD-049 (the served island); reads ADR-QD-033, ADR-QD-059, ADR-QD-099, ADR-QD-249 |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.4 (2026-12-16): The notes name gate 14's script where they name the gate (gate 11, CCR-QD-623 extended)<br>1.3 (2026-12-16): Notes: the redis probe, the floor skip, the bin budget's row and the island sentinel as built (CCR-QD-623)<br>1.2 (2026-12-13): The bin-only rule needs an exports subpath map; every other shape is rooted (review fix WR-B-05)<br>1.1 (2026-12-13): What enforces it as built: the bin budget's three checks, the bundle sentinel in build:island, the Node floor helper and the manifest read at run time (CCR-QD-572)<br>1.0 (2026-12-10): Initial (CCR-QD-572)                             |

---

## Context

Every package this repository publishes is a library. A library peers `effect` (`"effect": "catalog:peer"`, a range that expands
verbatim at pack time, AGENTS.md section 16), so the host application owns the one Effect instance the library and the application
share, and every published package declares an `exports` map whose root is a barrel an application imports.

`@qadi/cli` (ADR-QD-249) is none of those things. A developer runs it, as `npx @qadi/cli` or a global install, in a process that shares
no instance with any application: there is no host to supply an Effect, and the code is a program, not a surface anyone should import.
It also needs three things a library never has: a runtime (a program has to be started on something), a platform layer (a terminal,
a file system, an HTTP server) and a browser asset (`qadi devtools` serves the island). Phase 127's threat model names the cost
side of each: the package is the repository's first published bin, its first runtime dependency on `effect` and its first on a
platform layer, and what `npx @qadi/cli` installs and runs on a developer's machine is the asset the threat model's supply-chain rows
protect.

This record is the application exception, stated once so the gates that encode the library rules can carry exact, checked exceptions
instead of silent ones.

## Decision

**`@qadi/cli` is an application. It has one bin, `qadi`, an `exports` map of `"./package.json"` only, `effect` as a regular
dependency, one runtime file, and a bundled island asset in `files`.**

### a. The package has a bin and no root entry

`bin: { "qadi": "./lib/bin/qadi.js" }` and `exports: { "./package.json": "./package.json" }`. No JavaScript is importable from the
package, so its code is free to change and its contract is its commands, their flags and its MCP tool list (ADR-QD-249 section a).
ADR-QD-099's rule (an `exports` map is a closed list, with no wildcard) is applied to its limit: the closed list has no code in it.
Gate 13 (`node scripts/check-api-surface.mjs`) and `surface-diff.mjs` skip a package whose manifest has `bin` and an `exports` subpath
map (every key a subpath) without `"."`, by one closed rule with a self-test plant, a string `exports`, a `main` alone and a top-level
conditions object being rooted, and read the Commands and Tools tables of `spec/overview.md` instead.

Rejected: a root export of the `Command` or the toolkit for embedding, which invites a second host of the MCP server with its own
mode decision that the construction-time rule cannot see.

### b. `effect` is a `~4.2.0` regular dependency

`effect` is in `dependencies` as `~4.2.0`, and `@qadi/cli` declares no `peerDependencies`. Two reasons. A global `npx` install has no
host project to supply a peer, so a peer would be an unmet-peer warning at best and a missing module at worst. And `effect/cli` and
`effect/ai` are `@stability unstable` at 4.2.0, so the range is a tilde: a minor of `effect` may break them, and the CLI moves when the
workspace pin moves, not when a user's registry does. It is the one published package that does not peer `effect`.

The library rules that read a package's `effect` as a `catalog:peer` peer get one exact exception row for `@qadi/cli`, checked in both
directions, so the exception cannot grow to cover a library that forgot its peer: gate 14's packed-manifest reading is the one found
when this was written, and any other gate the later plans find that requires the peer gets its row in the same plan. The CLI's
`workspace:^` dependencies (`@qadi/core`, `@qadi/http`, `@qadi/devtools`) still pack to caret ranges, as every public package's do.
(Gate 14 is `node scripts/check-package-install.mjs`.)

Rejected: `effect` as a peer, because a global install has no host. A bundled copy inside the tarball: it would hide the dependency
from the registry's audit and from `pnpm`'s single-instance resolution for no gain a tilde dependency does not give.

### c. `@effect/platform-node` 4.2.0, with its `redis` peer installed and never loaded

`@effect/platform-node` `4.2.0` is a dependency, because it is the platform layer `effect/cli` and the HTTP server need on Node
(`NodeServices` is exactly `effect/cli`'s environment, and `NodeHttpServer` is the only HTTP server the platform packages ship). Its
manifest lists `redis` (`>=5.1.0 <7.0.0`) as a non-optional peer, so npm installs `redis` for every CLI user. The CLI never loads it:
the bin imports subpaths only (`@effect/platform-node/NodeRuntime`, `/NodeServices`, `/NodeHttpServer`), never the root barrel, which
loads `NodeRedis`. Gate 14 (`node scripts/check-package-install.mjs`) asserts it. A resolve hook of check 3g's form
(`registerHooks({ resolve })`) records every specifier a child process resolves during `qadi --help`, `qadi mcp` startup and `qadi
devtools` startup, and the check fails if any is `redis` or begins `redis/`. The `cli-imports` house-style rule refuses the root
barrel in the bin and any `@effect/platform-node*` in `src`, planting its own violations on every run, and the package README states
that `redis` is installed and never loaded.

> Superseded in part 2026-12-16 (CCR-QD-623): "records every specifier a child process resolves during `qadi --help`, `qadi mcp` startup
> and `qadi devtools` startup". The hook is installed on a child process for every command of `spec/overview.md`'s Commands table in
> turn (`qadi`, `qadi tail`, `qadi explain`, `qadi devtools`, `qadi mcp`), each run as `<command> --help` offline, and the check fails
> when any resolves a package whose name matches `redis` (`scripts/check-package-install.mjs`, check 3l, with its own planted cases for
> the hook). The check does not start `qadi mcp` or `qadi devtools`; the spawned suites under
> `packages/cli/test/spawned/` do, over real pipes and a real socket, and install no resolve hook.

The orchestrator's resolution (ADR-QD-249 section h, item 2) accepted this: CLI users get an unused `redis` on disk, and the
never-loaded property is asserted by a check and not by a promise.

Rejected: `@effect/platform-node-shared` plus a hand-built server, which is a second HTTP server written by us to avoid one peer
(`@effect/platform-node-shared` has no HTTP server at all); an optional-peer declaration of `redis`, which the CLI cannot make because
the field is the platform package's own.

### d. The Node floor is `>=22.19.0`

`engines.node` is `>=22.19.0`, read from `@effect/platform-node@4.2.0`'s manifest (`engines.node`), while the workspace stays
`>=22.12.0`. ADR-QD-059 is the precedent: a workspace's declared floor is a claim about what its published libraries support, and a
package whose own dependency needs a higher floor says so itself (the website's Astro is the earlier case). Raising the workspace floor
would move every published library's floor for one application. Tests that spawn the bin, serve HTTP from it or speak stdio to it
read the floor from the platform package's manifest and skip below it with a stated reason; the pure `src` tests need no Node server
and run on every leg. Gate 14's `--help` check runs on every leg and skips below the floor only if the 22.12 leg cannot load the bin,
in which case the plan that writes it records which.
(Gate 14 is `node scripts/check-package-install.mjs`.)

> Superseded in part 2026-12-16 (CCR-QD-623): "Gate 14's `--help` check runs on every leg and skips below the floor only if the 22.12 leg
> cannot load the bin". Check 3l skips the bin's runs whenever the running Node is below the package's `engines.node` floor (or on
> win32), states the skip and the floor in its output, and still checks the tarball's shebang and asset on every leg
> (`scripts/check-package-install.mjs`, `nodeFloorOf` and `atLeast`).

Rejected: raising the workspace floor.

### e. The bin is the one runtime file, with one budgeted `node:http` import

`packages/cli/bin/qadi.ts` is compiled by the package's build to `lib/bin/qadi.js`, so it is type-checked, and its shebang is
`#!/usr/bin/env node`. It imports the program from `../src`, the three platform-node subpaths above, and exactly one Node built-in:
`createServer` from `node:http`. Every `NodeHttpServer` layer in platform-node 4.2.0 takes the server factory as its first argument
(`layer(evaluate: LazyArg<Http.Server>, options)`), so without `createServer` the bin cannot serve `qadi devtools`. `CLI_BIN_BUDGET`
in `scripts/check-house-style.mjs` allows that one import in that one file, checked in both directions with an AGENTS.md section 6
table row; `no-node-builtin-import` stays unexempted everywhere else, so `packages/cli/src` imports no Node built-in. The context's
DVCLI-04 wording ("only platform-node subpaths") is amended to this shape by the orchestrator's resolution (ADR-QD-249 section h,
item 1).

> Superseded in part 2026-12-16 (CCR-QD-623): "checked in both directions with an AGENTS.md section 6 table row". The row is AGENTS.md
> section 13c's `Bin runtime reach` table, which `[cli-bin-budget-table]` reads (`scripts/check-house-style.mjs`); section 6 holds the
> library's budgets and has no row for the bin, as the "What enforces it" paragraph below already says.

Rejected: a plain `.mjs` bin outside the type-checked graph, an untested file that holds the runtime; re-implementing a server over
`NodeSocketServer`, a second server written to satisfy a wording.

### f. The island is bundled by Vite into `island-dist/` and shipped in `files`

`qadi devtools` serves the dock, and the dock is a React island that needs bundling. Vite `8.1.5` (the version
`examples/effect-ui-newsroom` and `examples/plain-page` pin) builds `packages/cli/island/` under the default (production) condition
into `packages/cli/island-dist/`, with `#mount` resolving to the on-demand mount and `#sandbox` and `#timeTravel` to their off
modules, so a page served against a remote server holds no sandbox, faults or recorder. `island-dist/` is listed in `files`, the CLI's
`build:island` script writes it, and the root `build` runs it after `tsc -b tsconfig.build.json`, so `prepack` and gate 14 both see
it. Gate 14's check 3l asserts that `island-dist/index.html` and every file it names are in the tarball, and the Phase 126 sentinel
scan finds no live sandbox, fault or time-travel module in them.
(Gate 14 is `node scripts/check-package-install.mjs`.)

> Superseded in part 2026-12-16 (CCR-QD-623): "the Phase 126 sentinel scan finds no live sandbox, fault or time-travel module in them".
> `build:island` ends by running `node scripts/check-bundle-sentinel.mjs island-dist`, whose closed list of strings no chunk of a
> production build may hold is `qadi-sandbox-live`, the live sandbox controller's marker (and so the faults it carries, INV-QD-501), and
> `qadi-joins-live`, the live joins' (INV-QD-516); the renderer must sit behind its dynamic import. There is no time-travel marker: the
> recorder is absent because `#timeTravel` resolves to its off module under the production condition, which check 3g of gate 14 (`node scripts/check-package-install.mjs`) holds.

Rejected: esbuild directly (an `onlyBuiltDependencies` entry and not a pinned dependency, where the repository's browser builds are
Vite); a development-condition build (it would ship the sandbox seam and faults to a page served against production upstreams); a
CDN (a network dependency in `qadi devtools` and a remote script in a page that holds a proxy).

## Consequences

- (+) `npx @qadi/cli` runs with no host: the one instance of `effect` it uses is the one it installed.
- (+) The runtime surface is one file with one budgeted built-in, and the rule that keeps `src` portable has its exception written
  down and counted, not remembered.
- (+) The tarball is checked as the product (ADR-QD-033): the bin's shebang and executability, the asset, the absence of workspace and
  catalog protocols, and the never-loaded `redis` are one gate-14 check.
- (−) `@qadi/cli` is the one published package with `effect` as a dependency, so a gate that reads "every public package peers
  `effect`" has an exception row, and the row is a reviewed edit.
- (−) Users install a `redis` the program never loads, and `@effect/platform-node` pulls `undici` (`^8.14.0`), which the CLI does not
  use either: the client is `effect/http/FetchHttpClient`.
- (−) The Node floor of the CLI (`>=22.19.0`) is above the workspace's, so the 22.12 leg skips the spawned-bin tests with a reason.
- (−) `effect/cli` and `effect/ai` are `@stability unstable` in 4.2.0: a bump of `effect` is a CLI change that needs its own check.

## What enforces it

As built: `CLI_BIN_BUDGET` (with `[cli-bin-budget]`, `[cli-bin-budget-names]` and `[cli-bin-budget-table]`, AGENTS.md section 13c's one
row, `createServer` from `node:http` in `packages/cli/bin/qadi.ts`) and `cli-imports` (the `src/`, `bin/`, `island/` and `test/` rows,
`@effect/platform-node` reached by subpath only) in `scripts/check-house-style.mjs`, each planting its own violations on every run; gate 12
(`node scripts/check-devtools-claims.mjs`) for the retired claims of absence; gate 13 (`node scripts/check-api-surface.mjs`) for the
bin-only package, its one entry point and its two tables; gate 14 (`node scripts/check-package-install.mjs`) check 3l for the shebang, the
executable link, offline `--help` for every command, the asset and every file it names, the protocol strings and the never-loaded `redis`;
`node scripts/check-bundle-sentinel.mjs island-dist`, which `build:island` runs after Vite, so `prepack` and gate 14 pack only a
production-condition page; and the Node-floor skip (`packages/cli/test/NodeFloor.ts`) in each spawned-bin test. The bin reads its version
from the package's own manifest through `FileSystem` at run time, not a JSON import, so `tsc` emits no second manifest into `lib/`.

## Related

[ADR-QD-033](./033-the-packed-artifact-is-the-product.md), [ADR-QD-049](./049-the-second-shell-is-a-cli.md),
[ADR-QD-059](./059-a-gate-runs-where-its-toolchain-runs.md), [ADR-QD-099](./099-entry-points-are-a-closed-list.md) and
[ADR-QD-249](./249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md).
