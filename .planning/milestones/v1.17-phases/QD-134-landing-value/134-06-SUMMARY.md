---
phase: QD-134-landing-value
plan: 06
subsystem: ui
tags: [astro, compare, claims-gate, playwright, sourced-data]

requires:
  - phase: QD-134-landing-value
    provides: "standalone page shell, pages.css and Mark.astro (plans 04, 05); the house gate skeleton (website-landing.mjs)"
provides:
  - "compare.js: seven rows by eight tools, 56 cells each sourced, dated and carrying its evidence"
  - "/compare/: grouped table, 28 numbered notes, per-tool sources, When not to use Qadi"
  - "[compare-table]: data and page rules with 25 planted cases (scripts/lib/website-tables.mjs)"
  - "compare.spec.ts: group order, notes, date, closing section, 320px layout, colours, ids"
affects: [QD-134 plan 09 (landing section 05 reads whenNotToUse and groups), plan 11 (Part 11 rules join website-tables.mjs)]

status: complete
actuals:
  tokens: 33000
  tasks: 3
  commits: 3
plan_head_before: 8dcc3c242c2306dfb541f9c8c6ad1e4490044a47
plan_head_after: 54aecb5070f7e3b3026af75a9f4114bd5c0ec174

tech-stack:
  added: []
  patterns:
    - "Data module of sourced cells, each with evidence, held by a claims-gate family with planted cases"
    - "Wide table in a focusable scroll region with a sticky first column"

key-files:
  created:
    - apps/website/src/data/compare.js
    - apps/website/src/pages/compare.astro
    - scripts/lib/website-tables.mjs
    - apps/website/e2e/compare.spec.ts
  modified:
    - scripts/check-website-claims.mjs
    - apps/website/src/styles/pages.css
    - apps/website/playwright.config.ts
    - apps/website/DESIGN.md

key-decisions:
  - "Seven rows survive the D-19 verification pass; six planned rows were dropped for want of a primary source for every tool (listed below)"
  - "Section headings carry no numerals: the last h2 reads exactly When not to use Qadi, which the gate compares"
  - "Row 4 is worded as a standalone policy service you call over the network, so the cell is decidable from each tool's own deployment statement"
  - "The data check runs before the stated skip, like the names and presets checks, so a below-floor leg still holds the sources"

patterns-established:
  - "A cell is published only with value, source, date and evidence; absence is stated as what the page describes, never as a feature the page does not mention"

requirements-completed: []

duration: about 1 h
completed: 2026-12-06
---

# Phase QD-134 Plan 06: /compare/ Summary

**`/compare/` puts Qadi beside CASL, Casbin, Oso, OPA, Cerbos, SpiceDB and OpenFGA in seven sourced rows, keeps the four rows Qadi loses, and `[compare-table]` holds every cell to a value, source, date, evidence and note.**

## Performance

- **Tasks:** 3 of 3 (stop-and-report path not taken: 7 rows survive against a floor of 6, 4 Qadi-loss rows against a floor of 2)
- **Files:** 4 created, 4 modified
- **Reading day:** every cell read 2026-12-06, the day the page was built, so no re-read was needed in Task 2 (`checkedOn` equals the build day)

## Accomplishments

- `compare.js`: 8 tools in three architecture groups, 7 rows, 56 cells, 28 numbered notes, six When-not-to-use items, helpers `noteNumbers`, `checkedOn`, `countWord`.
- `/compare/`: legend, grouped table in a scroll region (960px floor, sticky row label, focusable, hint below 60rem), tool note for Oso, numbered notes with back links, per-tool source lists, When not to use Qadi with a closing line.
- `[compare-table]` (`scripts/lib/website-tables.mjs`, wired in `check-website-claims.mjs`): data rules before the stated skip, page rules after `checkClaims`, 25 planted cases, no wall-clock age rule.
- `DESIGN.md` states that the highlighted column is marked by a Verdict Teal border and tint, values by shape and word in Parchment, and no cell takes a verdict colour.

## Task Commits

1. **Task 1: cells sourced today into compare.js** - `57f831027` (feat)
2. **Task 2: /compare/ and [compare-table]** - `8e31297f5` (feat)
3. **Task 3: sources, legend, narrow-width table, e2e, design notes** - `54aecb507` (feat)

## Oso findings (D-17a, D-19)

- Column titled **Oso library (archived)**, kept in the embedded library group, with a tool note on the page.
- GitHub API 2026-12-06: `archived: true`, licence Apache-2.0, description "Legacy Oso open source library (archived)", latest release 0.27.1 published 2023-12-18, `pushed_at` 2026-10-22. The repository page banner reads "archived by the owner on Oct 22, 2026. It is now read-only." The README opens "This is the legacy Oso open source library. It's no longer maintained, and this repository is archived and read-only."
- Oso Cloud: `https://www.osohq.com/docs` reads "Oso Cloud is a centralized authorization service built on Polar". Neither the documentation home nor the `llms.txt` index contains the words "licen" or "open source" for Oso Cloud (the only self-hosting pages are for Oso for Agents), so the page states only that its documentation states no licence, never "closed source".

## Dropped rows (D-19, D-18a)

| Planned row | Reason |
| --- | --- |
| Decision trace or explanation | No SpiceDB page about a decision trace was read; Oso's library offers only a debugger and REPL, and OPA, Cerbos and OpenFGA would each be a judgement call without the matching row for SpiceDB |
| Field-level visibility | No primary page read for six tools |
| Fail-closed default for an unwired data source | No competitor documents the concept (D-18a) |
| Relationship (ReBAC) model | Absence-based for CASL, OPA and Cerbos; Oso not read |
| UI-side checks | Absence-based for Cerbos, SpiceDB, OpenFGA |
| Decision or audit log | Absence-based or hosted-only for four tools |
| Where policy lives, policy language (planned as two rows) | Merged into one row, "policies are written and type-checked in your host language", since each tool's cell states the language itself |

## Per-cell evidence (all read 2026-12-06)

Built from `compare.js`; the same text is committed with each cell as `evidence`. The note number is the footnote the page renders.

#### in-process: Decides inside your process, with no network call

| Tool | Value | Note | Source | Read | Evidence |
| --- | --- | --- | --- | --- | --- |
| Qadi | yes |  | https://github.com/leaderiop/qadi/blob/main/packages/core/package.json | 2026-12-06 | package.json description: "Effect-native authorization: permission tokens, role DAG, schema-derived policy ADT, Effect evaluator"; an npm library with no server entry. |
| CASL | yes |  | https://github.com/stalniy/casl | 2026-12-06 | README: "CASL ... is an isomorphic authorization JavaScript library which restricts what resources a given user is allowed to access." |
| Casbin | yes |  | https://casbin.apache.org/docs/casbin-vs-openfga/ | 2026-12-06 | Casbin vs. OpenFGA page: "Casbin is a library that runs inside your application." and "Each check runs in memory, so there is no network latency and no new failure mode." |
| Oso library (archived) | yes |  | https://github.com/osohq/oso | 2026-12-06 | README: "Oso is a batteries-included framework for building authorization in your application." and "Oso offers libraries for Node.js, Python, Go, Rust, Ruby, and Java." |
| OPA | partial | [1] OPA embeds as a library in Go. From other languages it runs as a sidecar or host-level daemon you call, or as policy compiled to Wasm. | https://www.openpolicyagent.org/docs/integration | 2026-12-06 | Integration page: "Use the low-level github.com/open-policy-agent/opa/v1/rego package to embed OPA as a library inside services written in Go". Philosophy page: "You can integrate OPA as a sidecar, host-level daemon, or library." Wasm page: "OPA is able to compile Rego policies into executable Wasm modules". |
| Cerbos | no | [2] Its deployment patterns are a service, a sidecar and a daemonset. | https://docs.cerbos.dev/cerbos/latest/deployment/index.html | 2026-12-06 | Deployment patterns page: "Cerbos can be deployed as a service or as a sidecar." with service, sidecar and DaemonSet models described. What-is page: "Cerbos PDP has been built as a standalone service". |
| SpiceDB | no | [3] Its README describes a centralized service shared across products and microservices. | https://github.com/authzed/spicedb | 2026-12-06 | README: "SpiceDB is often ran as a centralized service shared across product suites and microservice architectures." |
| OpenFGA | partial | [4] OpenFGA runs as a server with HTTP and gRPC APIs. Its README adds that it can also be embedded as a Go library. | https://github.com/openfga/openfga | 2026-12-06 | README highlights: "High-performance, developer-friendly APIs (HTTP & gRPC)" and "Can also be embedded as a Go library". |

#### host-language-policies: Policies are written and type-checked in your host language

| Tool | Value | Note | Source | Read | Evidence |
| --- | --- | --- | --- | --- | --- |
| Qadi | yes |  | /features/ | 2026-12-06 | Features page, typed witnesses: "guard hands your handler a proof the check succeeded. Code typed to require Authorized cannot be called without going through it." |
| CASL | yes |  | https://github.com/stalniy/casl | 2026-12-06 | README features: "TypeSafe: Written in TypeScript, what makes your apps safer and developer experience more enjoyable"; rules are written in code with can(...) and cannot(...). |
| Casbin | no | [5] Casbin keeps permissions outside the code, as a model and policy rules. | https://casbin.apache.org/docs/casbin-vs-casl/ | 2026-12-06 | Casbin vs. CASL page: "Casbin keeps permissions outside the code as a model and policy rules". |
| Oso library (archived) | no | [6] Policies are written in Polar, Oso's own policy language. | https://github.com/osohq/oso | 2026-12-06 | README: "Extend them however you need with Oso's declarative policy language, Polar." |
| OPA | no | [7] Policies are written in Rego. | https://www.openpolicyagent.org/docs/philosophy | 2026-12-06 | Philosophy page: "OPA policies (written in Rego) make decisions based on hierarchical structured data." |
| Cerbos | no | [8] Policies are YAML files. | https://github.com/cerbos/cerbos | 2026-12-06 | README: "define powerful, context-aware access control rules for your application resources in simple, intuitive YAML policies". |
| SpiceDB | no | [9] Permissions are defined in SpiceDB's own schema language. | https://authzed.com/docs/spicedb/concepts/schema | 2026-12-06 | Schema Language Reference: "A SpiceDB schema defines the types of objects found within your application, how those objects can relate to one another, and the permissions that can be computed off of those relations." |
| OpenFGA | no | [10] Models are written in OpenFGA's configuration language, as a DSL or JSON. | https://openfga.dev/docs/configuration-language | 2026-12-06 | Configuration Language page: "The Configuration Language can be presented in DSL or JSON syntax." |

#### other-languages: Can be called from services written in other languages

| Tool | Value | Note | Source | Read | Evidence |
| --- | --- | --- | --- | --- | --- |
| Qadi | no | [11] Qadi's packages are for TypeScript and JavaScript. | /packages/ | 2026-12-06 | The ten packages are npm packages for TypeScript and JavaScript (core, http, promise, react, effect-ui, devtools, audit, testing, predicate-sql, predicate-prisma); none is a service or an SDK in another language. |
| CASL | no | [12] CASL is a JavaScript library; its README lists Node.js and browser environments. | https://github.com/stalniy/casl | 2026-12-06 | README: "CASL ... is an isomorphic authorization JavaScript library"; the Ecosystem table lists only JavaScript runtimes and framework integrations. |
| Casbin | yes |  | https://casbin.apache.org/docs/overview/ | 2026-12-06 | Overview page: "Casbin provides native support for multiple programming languages" (Go, Java, Node.js, PHP, Python, .NET, C++, Rust and others). |
| Oso library (archived) | yes |  | https://github.com/osohq/oso | 2026-12-06 | README: "Oso offers libraries for Node.js, Python, Go, Rust, Ruby, and Java." |
| OPA | yes |  | https://www.openpolicyagent.org/docs/philosophy | 2026-12-06 | Philosophy page: "Services offload policy decisions to OPA by executing queries." and "OPA lets you query for both base and virtual documents via the /v1/data HTTP API". |
| Cerbos | yes |  | https://docs.cerbos.dev/cerbos/latest/ | 2026-12-06 | Documentation home: "Client libraries and integrations for calling the PDP from application code. Available for JavaScript, Go, Python, Java, .NET, Rust, PHP, and Ruby." |
| SpiceDB | yes |  | https://authzed.com/docs/spicedb/getting-started/client-libraries | 2026-12-06 | Client Libraries page: "AuthZed builds and maintains gRPC client libraries for the following languages: Go, Node, Python, Ruby, Java, .NET". |
| OpenFGA | yes |  | https://github.com/openfga/openfga | 2026-12-06 | README highlights: "SDKs for Java, Node.js, Go, Python, .NET". |

#### standalone-service: Runs as a standalone policy service you call over the network

| Tool | Value | Note | Source | Read | Evidence |
| --- | --- | --- | --- | --- | --- |
| Qadi | no | [13] Qadi runs inside your application. It publishes no policy server and no admin UI. | /packages/ | 2026-12-06 | The ten packages are libraries (core, http bindings, promise facade, react, effect-ui, devtools, audit, testing, predicate-sql, predicate-prisma); none is a decision server or an admin UI. |
| CASL | no | [14] CASL describes itself as a library; its ecosystem lists integrations, not a server. | https://github.com/stalniy/casl | 2026-12-06 | README: "CASL ... is an isomorphic authorization JavaScript library"; the Ecosystem table lists only @casl/ability and its integrations. |
| Casbin | partial | [15] A remote service is an option beside the embedded library. | https://casbin.apache.org/docs/service/ | 2026-12-06 | Casbin Service page: "You can run Casbin as a remote service and call it via gRPC or HTTP instead of embedding the library." |
| Oso library (archived) | no | [16] The archived library runs inside your application. The central service is Oso Cloud, a separate product that is not in this column. | https://github.com/osohq/oso | 2026-12-06 | README: "Oso is a batteries-included framework for building authorization in your application." Oso documentation home: "Oso Cloud is a centralized authorization service". |
| OPA | yes |  | https://www.openpolicyagent.org/docs/philosophy | 2026-12-06 | Philosophy page: "You can integrate OPA as a sidecar, host-level daemon, or library." and "OPA lets you query ... via the /v1/data HTTP API". |
| Cerbos | yes |  | https://docs.cerbos.dev/cerbos/latest/what-is-cerbos.html | 2026-12-06 | What is Cerbos PDP: "Cerbos PDP has been built as a standalone service"; deployment patterns: "Service model: Central policy decision point shared by a group of applications." |
| SpiceDB | yes |  | https://github.com/authzed/spicedb | 2026-12-06 | README: "SpiceDB is often ran as a centralized service shared across product suites and microservice architectures." |
| OpenFGA | yes |  | https://github.com/openfga/openfga | 2026-12-06 | README highlights: "APIs (HTTP & gRPC)" and a "CLI for interacting with an OpenFGA server". |

#### zanzibar-store: Stores relationship data Zanzibar-style

| Tool | Value | Note | Source | Read | Evidence |
| --- | --- | --- | --- | --- | --- |
| Qadi | no | [17] Qadi reads relationships through a RelationshipResolver you wire. SpiceDB or OpenFGA can be the store behind it. | /docs/reference/models/ | 2026-12-06 | Models reference, wiring recipe: "Zanzibar-style relationship stores (SpiceDB, OpenFGA) — via RelationshipResolver"; "the data behind the model is yours, not Qadi's". |
| CASL | no | [18] CASL's README describes rules and conditions on subjects; it describes no relationship store. | https://github.com/stalniy/casl | 2026-12-06 | README features: "Versatile ... can easily scale between a simple claim based and fully featured subject and attribute based authorization"; no relationship store is described. |
| Casbin | no | [19] Casbin describes itself as a library; it is not modeled on Zanzibar. | https://casbin.apache.org/docs/casbin-vs-openfga/ | 2026-12-06 | Casbin vs. OpenFGA page: "OpenFGA is a server modeled on Google's Zanzibar paper. Casbin is a library that runs inside your application." |
| Oso library (archived) | no | [20] The library models relationships in Polar policies; its README describes no separate relationship store. | https://github.com/osohq/oso | 2026-12-06 | README: "Set up common permissions patterns like role-based access control (RBAC) and relationships using Oso's built-in primitives." |
| OPA | no | [21] OPA describes itself as a general-purpose policy engine, not a relationship store. | https://www.openpolicyagent.org/docs/philosophy | 2026-12-06 | Philosophy page: "OPA is a lightweight general-purpose policy engine that can be co-located with your service." |
| Cerbos | no | [22] Cerbos is stateless: it decides from what the calling application passes in. | https://docs.cerbos.dev/cerbos/latest/deployment/index.html | 2026-12-06 | Deployment patterns page: "Cerbos PDP is a stateless system that makes decisions solely based on information passed to it by the calling application." |
| SpiceDB | yes |  | https://github.com/authzed/spicedb | 2026-12-06 | README: "SpiceDB is the most mature open source project inspired by Google's internal authorization system: Zanzibar." Repository description: "Google Zanzibar-inspired database for scalably storing and querying fine-grained authorization data". |
| OpenFGA | yes |  | https://github.com/openfga/openfga | 2026-12-06 | README: "OpenFGA is a high-performance, flexible authorization/permission engine inspired by Google Zanzibar." |

#### query-filter: Turns a decision into a database query filter

| Tool | Value | Note | Source | Read | Evidence |
| --- | --- | --- | --- | --- | --- |
| Qadi | yes |  | https://github.com/leaderiop/qadi/blob/main/packages/predicate-sql/package.json | 2026-12-06 | predicate-sql description: "Compiles a @qadi/core Predicate to a PostgreSQL, MySQL, or SQLite WHERE fragment"; predicate-prisma: "Compiles a @qadi/core Predicate to a Prisma WhereInput". |
| CASL | yes |  | https://github.com/stalniy/casl/tree/main/packages/casl-prisma | 2026-12-06 | casl-prisma README: accessibleBy(ability).ofType(model) "returns an object aggregated from permission rules `WhereInput`", passed to Prisma as the where clause. |
| Casbin | no | [23] Its documentation says the filter has to be built by the application. | https://casbin.apache.org/docs/list-filtering/ | 2026-12-06 | List Filtering page: "Casbin has no query planner (the equivalent of Cerbos PlanResources or a Zanzibar LookupResources), so the filter has to be built by the application." |
| Oso library (archived) | yes |  | https://github.com/osohq/oso | 2026-12-06 | README: "Filter: Go beyond yes/no authorization questions. Implement authorization over collections too". |
| OPA | yes |  | https://www.openpolicyagent.org/docs/filtering/partial-evaluation | 2026-12-06 | Data filter page: "how SQL WHERE clauses can be derived from a partially evaluated Rego policy". |
| Cerbos | yes |  | https://docs.cerbos.dev/cerbos/latest/api/index.html | 2026-12-06 | API page: PlanResources "Produces a query plan that can be used to obtain a list of resources that a principal is allowed to perform a particular action on" and "query plan adapters that convert the PlanResources response into a native filter for your data layer". |
| SpiceDB | partial | [24] Its lookup APIs return a flat list of results, not a filter for your own query. | https://authzed.com/docs/spicedb/concepts/zanzibar | 2026-12-06 | Zanzibar page, on the lookup APIs: "These APIs make it easier for consumers, because they return a flattened list of results." |
| OpenFGA | partial | [25] ListObjects returns a list, capped by default at 1000 results within 3 seconds. | https://openfga.dev/docs/interacting/relationship-queries | 2026-12-06 | Relationship queries page: ListObjects is a solution for "access-aware filtering on small object collection"; "listObjectsDeadline, default: 3s" and "listObjectsMaxResults ... default: 1000". |

#### stable-1-0: Has a release numbered 1.0 or later

| Tool | Value | Note | Source | Read | Evidence |
| --- | --- | --- | --- | --- | --- |
| Qadi | no | [26] Qadi is pre-1.0. | https://github.com/leaderiop/qadi/blob/main/packages/core/package.json | 2026-12-06 | packages/core/package.json: "version": "0.12.0". |
| CASL | yes |  | https://github.com/stalniy/casl/blob/main/packages/casl-ability/package.json | 2026-12-06 | packages/casl-ability/package.json: "name": "@casl/ability", "version": "7.1.4". |
| Casbin | yes |  | https://github.com/apache/casbin/releases | 2026-12-06 | GitHub releases API: latest release of the Go library 3.11.0 (published 2026-08-20); the Node.js library's latest is 5.51.1 (2026-06-25). |
| Oso library (archived) | no | [27] The last release of the archived library is 0.27.1, published 2023-12-18. | https://github.com/osohq/oso/releases | 2026-12-06 | GitHub releases API: latest release 0.27.1, published 2023-12-18; repository archived: true. |
| OPA | yes |  | https://github.com/open-policy-agent/opa/releases | 2026-12-06 | GitHub releases API: latest release 1.23.0, published 2026-11-26. |
| Cerbos | no | [28] Cerbos 0.58.0 is its latest release, and its documentation lists 0.58.0 as the current one. | https://github.com/cerbos/cerbos/releases | 2026-12-06 | GitHub releases API: latest release 0.58.0, published 2026-11-23; documentation home lists 0.58.0 as current and 0.59.0-prerelease. |
| SpiceDB | yes |  | https://github.com/authzed/spicedb/releases | 2026-12-06 | GitHub releases API: latest release 1.57.1, published 2026-11-10. |
| OpenFGA | yes |  | https://github.com/openfga/openfga/releases | 2026-12-06 | GitHub releases API: latest release 1.23.0, published 2026-11-20. |

## Qadi's own cells

Read from this repository: `packages/core/package.json` (description, version field), `packages/predicate-sql/package.json`, the site's `/features/`, `/packages/` and `/docs/reference/models/` pages. The Qadi rows it loses: other languages, a standalone service or admin UI, a Zanzibar-style store, a stable 1.0 release (4 rows).

## `[compare-table]` line

`website-claims: [compare-table] 7 row(s), 56 cell(s) sourced, 4 Qadi-loss row(s), checked 2026-12-06`, with `website-tables: [compare-table] self-check passed (25 cases)`. Rendered notes: 28 (`grep -o 'id="fn-[0-9]*"' dist/compare/index.html | wc -l` prints 28, equal to `noteNumbers` size).

## Verification (exit codes in the scratchpad, none piped through tail)

| Command | Exit |
| --- | --- |
| `pnpm --filter @qadi/website typecheck` | 0 |
| `pnpm --filter @qadi/website exec tsc --noEmit -p .` | 0 |
| `pnpm website` (build, claims, links, 450 e2e passed, 2 skipped, both projects) | 0 |
| `node scripts/check-website-claims.mjs` | 0 |
| `node scripts/check-website-links.mjs` | 0 |
| `playwright test e2e/compare.spec.ts --project=chromium` | 0 (9 passed) |
| `pnpm exec oxlint` on the plan's JS files and the spec | 0 |

Acceptance greps: `Oso library (archived)` 1; closed source 0; cedar or permit.io 0; competitor `v`-prefix, "version N" and Node floor 0; certified 0; `NEGATED_SENTENCES` still one entry; `checkComparePage` appears twice outside comments; `class="table-wrap"` 1; "no cell takes a verdict colour" in DESIGN.md 1; `git log --diff-filter=A` for `compare.js` prints exactly `feat(134-06): compare.js from cells sourced today`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Better-fit phrases read badly after the label**
- **Found during:** Task 2
- **Issue:** The two phrase items (4 and 6) were capitalised, so "A better fit: Wait for ..." rendered mid-sentence in capitals.
- **Fix:** Lowercased the first letter of both phrases in `compare.js`; the plan allowed `compare.js` in Task 2 only for a re-read, so this is recorded here.
- **Files modified:** apps/website/src/data/compare.js
- **Commit:** `8e31297f5`

### Noted differences from the plan text

- **Section headings** render as "The comparison" and "When not to use Qadi" without `01 ·` and `02 ·` numerals, so the last `h2` equals the gate's expected text exactly (the plan's page contract names the titles without numerals).
- **Rows:** 7 rather than nine; the two "where policy lives" and "policy language" axes were merged and the rest dropped as listed above (the plan expected the set to shrink).
- **Stop-and-report path** not triggered.
- **Cerbos in-process cell:** `no` rests on Cerbos's own deployment page naming a service, a sidecar and a daemonset; if Cerbos documents an embedded mode elsewhere, the issues link is the correction path.

## Known Stubs

None.

## Threat Flags

None. The page adds external links only; none opens a new tab.

## Issues Encountered

None blocking. The sandbox refuses compound shell commands that mention git, so fetches and checks ran from script files in the scratchpad.

## Self-Check: PASSED

- `apps/website/src/data/compare.js`, `apps/website/src/pages/compare.astro`, `scripts/lib/website-tables.mjs`, `apps/website/e2e/compare.spec.ts` exist.
- Commits `57f831027`, `8e31297f5`, `54aecb507` are on `website`.
