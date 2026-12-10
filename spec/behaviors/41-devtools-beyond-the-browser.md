# 41 — Beyond the Browser

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-41                                    |
> | Revision       | 1.0                                            |
> | Effective Date | 2026-12-10                                     |
> | Status         | Specified                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.0 (2026-12-10): BEH-QD-1043 and the document's opening, written as decided before the code (ADR-QD-249, ADR-QD-250, CCR-QD-573) |

_Previous: [40 — Exploring](./40-devtools-exploring.md)_

---

A terminal, an agent and Effect's own tools read the same models the dock reads, and none of them can see more than the browser could
([ADR-QD-249](../decisions/249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md),
[ADR-QD-250](../decisions/250-the-cli-is-an-application-effect-as-a-dependency-the-runtime-in-one-bin-and-a-bundled-island.md)).
This document states what Phase 127 builds, in the order its plans build it: the package and its one bin; credentials and the
upstream; `qadi tail` and `qadi explain` and the words they print; the catalogue file; the served island and its loopback proxy; the MCP
server, its transport, its construction-time tool set, its grants, its redaction, its untrusted fields, its tool inputs, its seven read
tools, its sealed sources, its draft tools and its bounds.

**These behaviours are written before their code.** Each plan that lands one rewrites its section as built and names the tests that hold
it, as file 40 does; until then a `Tests` line names the layer that will hold the behaviour, so a test written later cites a behaviour
that already says what must hold and what must not.

**Nothing here computes a verdict.** Every verdict a command or a tool prints comes from core's `evaluate`, through `simulate` or core's
own batch functions, in the sealed environment ([INV-QD-497](../invariants.md#inv-qd-497-an-evaluation-in-the-sealed-environment-writes-no-host-sink-cache-metric-span-or-log-line),
[ADR-QD-004](../decisions/004-single-effect-evaluator.md)). Enforcement stays `addGuardedRoute` and `guardApi`. The words are
`@qadi/devtools`'s (`DockText`, `WhyNotText`, `TraceText`, `CliText` and the other `*Text` modules), so the dock, the terminal and an
agent never word one state two ways, and `@qadi/cli` writes only `effect/cli`'s help text, its flag names and the untrusted-text fence.

**The joins have no behaviour here.** The trace-id chip and the caused-by join (DVJOIN-01, DVJOIN-02) are separable and the first to
defer; their behaviours take numbers reserved by their own plans, so the thirty below never renumber. INV-QD-516 states what they must
hold and is kept either way.

---

## BEH-QD-1043: `@qadi/cli` ships one bin whose help answers offline

> **Decision:** [ADR-QD-249](../decisions/249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md) section a,
> [ADR-QD-250](../decisions/250-the-cli-is-an-application-effect-as-a-dependency-the-runtime-in-one-bin-and-a-bundled-island.md) ·
> **Requirement:** DVCLI-04 ·
> **Invariant:** [INV-QD-506](../invariants.md#inv-qd-506-the-clis-src-imports-no-node-built-in-and-no-platform-runtime-only-the-bin-provides-the-runtime-under-its-budget)

```ts
// packages/cli/package.json
//   "bin": { "qadi": "./lib/bin/qadi.js" }          the one bin, compiled from packages/cli/bin/qadi.ts, first line `#!/usr/bin/env node`
//   "exports": { "./package.json": "./package.json" }   no other key: no JavaScript entry point is published
//   "engines": { "node": ">=22.19.0" }               read from @effect/platform-node's own manifest; the workspace stays >=22.12.0
//   "files": [..., "island-dist"]                    the pre-bundled island asset (BEH-QD-1054)
// packages/cli/src       imports effect/* namespaces, @qadi/core, @qadi/http and @qadi/devtools, and asks for Stdio, Terminal,
//                        FileSystem, Path, HttpServer and HttpClient as services
// packages/cli/bin/qadi.ts  imports @effect/platform-node/<Module> subpaths (NodeRuntime, NodeServices, NodeHttpServer), the program
//                        from ../src and exactly one Node built-in: `createServer` from "node:http"
```

```
REQUIREMENT: `@qadi/cli` MUST publish one bin, `qadi`, at `./lib/bin/qadi.js`, whose first line is `#!/usr/bin/env node`, and an `exports` map
             holding only `"./package.json"`. It MUST publish no JavaScript entry point: no `"."` key, no `main`, no `module`. The contract
             a user can rely on is the commands, their flags and the MCP tool list (`spec/overview.md`'s Commands and Tools tables), and
             the code behind them is free to change.

REQUIREMENT: `@qadi/cli` MUST declare `engines.node` as `>=22.19.0`, the floor of `@effect/platform-node` 4.2.0, while the workspace
             stays at `>=22.12.0`. Every test that spawns the bin, serves HTTP from it or speaks stdio to it MUST read that floor from
             `@effect/platform-node`'s `package.json` and skip below it with a stated reason; the tests of the pure `src` modules MUST
             run on every leg.

REQUIREMENT: `qadi --help`, `qadi mcp --help` and `qadi devtools --help` MUST exit 0 with no network and no credential, MUST write to
             standard output only, and the text MUST name every command in `spec/overview.md`'s Commands table (`tail`, `explain`,
             `devtools`, `mcp`). The one-sentence descriptions are the UI contract's: `qadi` reads "Read a Qadi server's decisions from
             a terminal, a local dock or an agent. Credentials come from QADI_TOKEN and QADI_HEADERS, never from flags.", `tail <url>`
             reads "Print the server's recent decisions, then follow new ones.", `explain <url> <decision>` reads "Explain one decision
             the server still holds, in the dock's words.", `devtools <url…>` reads "Serve the devtools dock on loopback, reading one or
             more servers." and `mcp <url>` reads "Serve read-only devtools tools to an agent over stdio.". The help MUST name no flag
             that takes a credential.

REQUIREMENT: Everything under `packages/cli/src` MUST import no Node built-in (`node:*` or a bare built-in name), no `@effect/platform-node*`
             module, no `react*`, no `@qadi/devtools-ui` and no `effect/ui*`. The bin MUST import only `@effect/platform-node/<Module>`
             subpaths and MUST NOT import the package's root barrel, which loads `NodeRedis`; it MAY import exactly one Node built-in,
             `createServer` from `node:http`, because every `NodeHttpServer` layer of platform-node 4.2.0 takes the server factory as its
             first argument. That one import is the `CLI_BIN_BUDGET` row, and `no-node-builtin-import` stays unexempted everywhere else.
```

**Must not.** A root import surface (a `"."` key, a `main` or a library re-export "for embedding", which would invite a second host of the
MCP server with its own mode decision); an import of `@effect/platform-node`'s root barrel; a `node:*` import in `src`; a second built-in
import in the bin; help text that needs the network, writes to standard error or names a token flag; a bin whose first line is not the
shebang.

**Tests.** Gate 14 (`node scripts/check-package-install.mjs`), check 3l: the packed tarball holds `lib/bin/qadi.js` with the shebang as its
first line, the installed `node_modules/.bin/qadi` link resolves and is executable, the three `--help` commands exit 0 offline with
standard output only and name every command of the Commands table, the packed `exports` holds `./package.json` and nothing else, and no
`workspace:` or `catalog:` string is in the packed manifest. House rules in `scripts/check-house-style.mjs`: `CLI_BIN_BUDGET` (exactly one
`node:http` import, in the bin, checked in both directions) and `cli-imports` (the import sets above, each planting its own violations on
every run and seen failing first). A unit test in `packages/cli/test` over the command tree's help.
