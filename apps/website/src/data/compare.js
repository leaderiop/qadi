// @ts-check
/**
 * The one source of `/compare/` and of the landing's section 05 (LAND-05).
 *
 * Every competitor cell was read from that tool's own documentation, repository or release list on the day in its
 * `checked` field, and carries the short quote or paraphrase it rests on in `evidence`, so a correction starts from
 * what was read and not from memory. A row whose cells could not all be sourced is not in `rows`: the value set is
 * closed (`yes`, `partial`, `no`) and there is no "not verified" state. `compare.js` is plain data and helpers, so a
 * page, the claims gate and the landing read the same definitions.
 */

import { readFacts, workspaceRoot } from "../../../../scripts/lib/website-facts.mjs";

// What the data states about Qadi itself is read from the repository, so a cell about Qadi cannot outlive the release that
// makes it false (`[compare-table]` and `[fact-literal]` hold the rest). "pre-1.0" is true exactly while the major is 0.
const facts = readFacts(workspaceRoot(process.cwd()));
const preOne = facts.version.startsWith("0.");

const WORDS = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty",
];

/**
 * A count from zero to twenty as a word, so a sentence's number comes from the data's length.
 * @param {number} n
 * @returns {string}
 */
export const countWord = (n) => {
  const word = WORDS[n];
  if (word === undefined) {
    throw new Error(`[compare] no word for ${n}`);
  }
  return word;
};

/** The public packages' short names, as the Qadi evidence strings list them, read from the repository. */
const PACKAGE_LIST = facts.packages.map((pkg) => pkg.name.replace(/^@qadi\//, "")).join(", ");

/** @typedef {"yes" | "partial" | "no"} CellValue */

/**
 * @typedef {object} Cell
 * @property {CellValue} value
 * @property {string} [note] Required when `value` is `partial` or `no`.
 * @property {string} source An `https:` URL or a site path starting with `/`.
 * @property {string} checked `YYYY-MM-DD`, the day the source was read.
 * @property {string} evidence A short quote or paraphrase of what that source says.
 */

/**
 * @typedef {object} Tool
 * @property {string} id
 * @property {string} name
 * @property {string} column The column header text.
 * @property {string} docs Where the tool's name links.
 * @property {string} [note] A note on the column as a whole.
 */

/**
 * @typedef {object} Row
 * @property {string} id
 * @property {string} label A yes/no question.
 * @property {Record<string, Cell>} cells One cell per tool id.
 */

/** @typedef {{ name: string, href: string }} FitLink */

/**
 * @typedef {object} NotUse
 * @property {string} situation
 * @property {ReadonlyArray<FitLink> | string} betterFit Tool links, or a phrase where no listed tool fits.
 */

const DAY = "2026-12-06";

/** @type {ReadonlyArray<Tool>} */
export const tools = [
  { id: "qadi", name: "Qadi", column: "Qadi", docs: "/docs/" },
  { id: "casl", name: "CASL", column: "CASL", docs: "https://casl.js.org/" },
  { id: "casbin", name: "Casbin", column: "Casbin", docs: "https://casbin.apache.org/docs/overview/" },
  {
    id: "oso",
    name: "Oso",
    column: "Oso library (archived)",
    docs: "https://github.com/osohq/oso",
    note: "The Oso library was archived on 2026-10-22 and its README says it is no longer maintained. The maintained product, Oso Cloud, is a centralized authorization service and is not shown in this column. Oso's documentation states no licence for Oso Cloud.",
  },
  { id: "opa", name: "OPA", column: "OPA", docs: "https://www.openpolicyagent.org/docs" },
  { id: "cerbos", name: "Cerbos", column: "Cerbos", docs: "https://docs.cerbos.dev/cerbos/latest/" },
  { id: "spicedb", name: "SpiceDB", column: "SpiceDB", docs: "https://authzed.com/docs/spicedb/getting-started/discovering-spicedb" },
  { id: "openfga", name: "OpenFGA", column: "OpenFGA", docs: "https://openfga.dev/docs/fga" },
];

/** The architecture groups, in the order the page renders them. */
export const groups = [
  { name: "embedded library", tools: ["qadi", "casl", "casbin", "oso"] },
  { name: "sidecar decision service", tools: ["opa", "cerbos"] },
  { name: "Zanzibar-style service", tools: ["spicedb", "openfga"] },
];

const QADI_REPO = "https://github.com/leaderiop/qadi/blob/main";

/** @type {ReadonlyArray<Row>} */
export const rows = [
  {
    id: "in-process",
    label: "Decides inside your process, with no network call",
    cells: {
      qadi: {
        value: "yes",
        source: `${QADI_REPO}/packages/core/package.json`,
        checked: DAY,
        evidence: 'package.json description: "Effect-native authorization: permission tokens, role DAG, schema-derived policy ADT, Effect evaluator"; an npm library with no server entry.',
      },
      casl: {
        value: "yes",
        source: "https://github.com/stalniy/casl",
        checked: DAY,
        evidence: 'README: "CASL ... is an isomorphic authorization JavaScript library which restricts what resources a given user is allowed to access."',
      },
      casbin: {
        value: "yes",
        source: "https://casbin.apache.org/docs/casbin-vs-openfga/",
        checked: DAY,
        evidence: 'Casbin vs. OpenFGA page: "Casbin is a library that runs inside your application." and "Each check runs in memory, so there is no network latency and no new failure mode."',
      },
      oso: {
        value: "yes",
        source: "https://github.com/osohq/oso",
        checked: DAY,
        evidence: 'README: "Oso is a batteries-included framework for building authorization in your application." and "Oso offers libraries for Node.js, Python, Go, Rust, Ruby, and Java."',
      },
      opa: {
        value: "partial",
        note: "OPA embeds as a library in Go. From other languages it runs as a sidecar or host-level daemon you call, or as policy compiled to Wasm.",
        source: "https://www.openpolicyagent.org/docs/integration",
        checked: DAY,
        evidence: 'Integration page: "Use the low-level github.com/open-policy-agent/opa/v1/rego package to embed OPA as a library inside services written in Go". Philosophy page: "You can integrate OPA as a sidecar, host-level daemon, or library." Wasm page: "OPA is able to compile Rego policies into executable Wasm modules".',
      },
      cerbos: {
        value: "partial",
        note: "Cerbos also offers an embedded PDP that runs in your process as WebAssembly, delivered through Cerbos Hub, which supplies its policy bundle at runtime. The open-source PDP's documented deployment patterns are a service, a sidecar and a daemonset.",
        source: "https://docs.cerbos.dev/cerbos-hub/deployments-epdp-rules",
        checked: "2026-12-07",
        evidence:
          'Embedded PDP page (read 2026-12-07): "Embedded policy decision points (ePDPs) execute authorization logic locally using WebAssembly, without requiring network calls to a Cerbos PDP." and "Policies are fetched separately from Cerbos Hub at runtime by @cerbos/embedded-client and held in memory." cerbos/cerbos README: Cerbos Hub offers "an exclusive Embedded PDP solution for deploying your policies to browsers and serverless/edge applications". Deployment patterns page: "Cerbos can be deployed as a service or as a sidecar."',
      },
      spicedb: {
        value: "no",
        note: "Its README describes a centralized service shared across products and microservices.",
        source: "https://github.com/authzed/spicedb",
        checked: DAY,
        evidence: 'README: "SpiceDB is often ran as a centralized service shared across product suites and microservice architectures."',
      },
      openfga: {
        value: "partial",
        note: "OpenFGA runs as a server with HTTP and gRPC APIs. Its README adds that it can also be embedded as a Go library.",
        source: "https://github.com/openfga/openfga",
        checked: DAY,
        evidence: 'README highlights: "High-performance, developer-friendly APIs (HTTP & gRPC)" and "Can also be embedded as a Go library".',
      },
    },
  },
  {
    id: "host-language-policies",
    label: "Policies are written and type-checked in your host language",
    cells: {
      qadi: {
        value: "yes",
        source: "/",
        checked: DAY,
        evidence: 'Landing page, section 01 sample: a policy is built in TypeScript as allOf([hasRole("editor"), hasPermission(readDoc, { fields: ["id", "title"] })]) and guards an Effect with enforceProjected. The repository compiles that sample against the packed packages on every merge (scripts/check-website-doc-examples.mjs), so it is type-checked.',
      },
      casl: {
        value: "yes",
        source: "https://github.com/stalniy/casl",
        checked: DAY,
        evidence: 'README features: "TypeSafe: Written in TypeScript, what makes your apps safer and developer experience more enjoyable"; rules are written in code with can(...) and cannot(...).',
      },
      casbin: {
        value: "no",
        note: "Casbin keeps permissions outside the code, as a model and policy rules.",
        source: "https://casbin.apache.org/docs/casbin-vs-casl/",
        checked: DAY,
        evidence: 'Casbin vs. CASL page: "Casbin keeps permissions outside the code as a model and policy rules".',
      },
      oso: {
        value: "no",
        note: "Policies are written in Polar, Oso's own policy language.",
        source: "https://github.com/osohq/oso",
        checked: DAY,
        evidence: "README: \"Extend them however you need with Oso's declarative policy language, Polar.\"",
      },
      opa: {
        value: "no",
        note: "Policies are written in Rego.",
        source: "https://www.openpolicyagent.org/docs/philosophy",
        checked: DAY,
        evidence: 'Philosophy page: "OPA policies (written in Rego) make decisions based on hierarchical structured data."',
      },
      cerbos: {
        value: "no",
        note: "Policies are YAML files.",
        source: "https://github.com/cerbos/cerbos",
        checked: DAY,
        evidence: 'README: "define powerful, context-aware access control rules for your application resources in simple, intuitive YAML policies".',
      },
      spicedb: {
        value: "no",
        note: "Permissions are defined in SpiceDB's own schema language.",
        source: "https://authzed.com/docs/spicedb/concepts/schema",
        checked: DAY,
        evidence: 'Schema Language Reference: "A SpiceDB schema defines the types of objects found within your application, how those objects can relate to one another, and the permissions that can be computed off of those relations."',
      },
      openfga: {
        value: "no",
        note: "Models are written in OpenFGA's configuration language, as a DSL or JSON.",
        source: "https://openfga.dev/docs/configuration-language",
        checked: DAY,
        evidence: 'Configuration Language page: "The Configuration Language can be presented in DSL or JSON syntax."',
      },
    },
  },
  {
    id: "other-languages",
    label: "Can be called from services written in other languages",
    cells: {
      qadi: {
        value: "no",
        note: "Qadi's packages are for TypeScript and JavaScript.",
        source: "/packages/",
        checked: DAY,
        evidence: `The ${countWord(facts.packages.length)} packages are npm packages for TypeScript and JavaScript (${PACKAGE_LIST}); none is a service or an SDK in another language.`,
      },
      casl: {
        value: "no",
        note: "CASL is a JavaScript library; its README lists Node.js and browser environments.",
        source: "https://github.com/stalniy/casl",
        checked: DAY,
        evidence: 'README: "CASL ... is an isomorphic authorization JavaScript library"; the Ecosystem table lists only JavaScript runtimes and framework integrations.',
      },
      casbin: {
        value: "yes",
        source: "https://casbin.apache.org/docs/overview/",
        checked: DAY,
        evidence: 'Overview page: "Casbin provides native support for multiple programming languages" (Go, Java, Node.js, PHP, Python, .NET, C++, Rust and others).',
      },
      oso: {
        value: "yes",
        source: "https://github.com/osohq/oso",
        checked: DAY,
        evidence: 'README: "Oso offers libraries for Node.js, Python, Go, Rust, Ruby, and Java."',
      },
      opa: {
        value: "yes",
        source: "https://www.openpolicyagent.org/docs/philosophy",
        checked: DAY,
        evidence: 'Philosophy page: "Services offload policy decisions to OPA by executing queries." and "OPA lets you query for both base and virtual documents via the /v1/data HTTP API".',
      },
      cerbos: {
        value: "yes",
        source: "https://docs.cerbos.dev/cerbos/latest/",
        checked: DAY,
        evidence: 'Documentation home: "Client libraries and integrations for calling the PDP from application code. Available for JavaScript, Go, Python, Java, .NET, Rust, PHP, and Ruby."',
      },
      spicedb: {
        value: "yes",
        source: "https://authzed.com/docs/spicedb/getting-started/client-libraries",
        checked: DAY,
        evidence: 'Client Libraries page: "AuthZed builds and maintains gRPC client libraries for the following languages: Go, Node, Python, Ruby, Java, .NET".',
      },
      openfga: {
        value: "yes",
        source: "https://github.com/openfga/openfga",
        checked: DAY,
        evidence: 'README highlights: "SDKs for Java, Node.js, Go, Python, .NET".',
      },
    },
  },
  {
    id: "standalone-service",
    label: "Runs as a standalone policy service you call over the network",
    cells: {
      qadi: {
        value: "no",
        note: "Qadi runs inside your application. It publishes no policy server and no admin UI.",
        source: "/packages/",
        checked: DAY,
        evidence: `The ${countWord(facts.packages.length)} packages are libraries (${PACKAGE_LIST}); none is a decision server or an admin UI.`,
      },
      casl: {
        value: "no",
        note: "CASL describes itself as a library; its ecosystem lists integrations, not a server.",
        source: "https://github.com/stalniy/casl",
        checked: DAY,
        evidence: 'README: "CASL ... is an isomorphic authorization JavaScript library"; the Ecosystem table lists only @casl/ability and its integrations.',
      },
      casbin: {
        value: "partial",
        note: "A remote service is an option beside the embedded library.",
        source: "https://casbin.apache.org/docs/service/",
        checked: DAY,
        evidence: 'Casbin Service page: "You can run Casbin as a remote service and call it via gRPC or HTTP instead of embedding the library."',
      },
      oso: {
        value: "no",
        note: "The archived library runs inside your application. The central service is Oso Cloud, a separate product that is not in this column.",
        source: "https://github.com/osohq/oso",
        checked: DAY,
        evidence: 'README: "Oso is a batteries-included framework for building authorization in your application." Oso documentation home: "Oso Cloud is a centralized authorization service".',
      },
      opa: {
        value: "yes",
        source: "https://www.openpolicyagent.org/docs/philosophy",
        checked: DAY,
        evidence: 'Philosophy page: "You can integrate OPA as a sidecar, host-level daemon, or library." and "OPA lets you query ... via the /v1/data HTTP API".',
      },
      cerbos: {
        value: "yes",
        source: "https://docs.cerbos.dev/cerbos/latest/what-is-cerbos.html",
        checked: DAY,
        evidence: 'What is Cerbos PDP: "Cerbos PDP has been built as a standalone service"; deployment patterns: "Service model: Central policy decision point shared by a group of applications."',
      },
      spicedb: {
        value: "yes",
        source: "https://github.com/authzed/spicedb",
        checked: DAY,
        evidence: 'README: "SpiceDB is often ran as a centralized service shared across product suites and microservice architectures."',
      },
      openfga: {
        value: "yes",
        source: "https://github.com/openfga/openfga",
        checked: DAY,
        evidence: 'README highlights: "APIs (HTTP & gRPC)" and a "CLI for interacting with an OpenFGA server".',
      },
    },
  },
  {
    id: "zanzibar-store",
    label: "Stores relationship data Zanzibar-style",
    cells: {
      qadi: {
        value: "no",
        note: "Qadi reads relationships through a RelationshipResolver you wire. SpiceDB or OpenFGA can be the store behind it.",
        source: "/docs/reference/models/",
        checked: DAY,
        evidence: 'Models reference, wiring recipe: "Zanzibar-style relationship stores (SpiceDB, OpenFGA) — via RelationshipResolver"; "the data behind the model is yours, not Qadi\'s".',
      },
      casl: {
        value: "no",
        note: "CASL's README describes rules and conditions on subjects; it describes no relationship store.",
        source: "https://github.com/stalniy/casl",
        checked: DAY,
        evidence: 'README features: "Versatile ... can easily scale between a simple claim based and fully featured subject and attribute based authorization"; no relationship store is described.',
      },
      casbin: {
        value: "no",
        note: "Casbin describes itself as a library; it is not modeled on Zanzibar.",
        source: "https://casbin.apache.org/docs/casbin-vs-openfga/",
        checked: DAY,
        evidence: 'Casbin vs. OpenFGA page: "OpenFGA is a server modeled on Google\'s Zanzibar paper. Casbin is a library that runs inside your application."',
      },
      oso: {
        value: "no",
        note: "The library models relationships in Polar policies; its README describes no separate relationship store.",
        source: "https://github.com/osohq/oso",
        checked: DAY,
        evidence: 'README: "Set up common permissions patterns like role-based access control (RBAC) and relationships using Oso\'s built-in primitives."',
      },
      opa: {
        value: "no",
        note: "OPA describes itself as a general-purpose policy engine, not a relationship store.",
        source: "https://www.openpolicyagent.org/docs/philosophy",
        checked: DAY,
        evidence: 'Philosophy page: "OPA is a lightweight general-purpose policy engine that can be co-located with your service."',
      },
      cerbos: {
        value: "no",
        note: "Cerbos is stateless: it decides from what the calling application passes in.",
        source: "https://docs.cerbos.dev/cerbos/latest/deployment/index.html",
        checked: DAY,
        evidence: 'Deployment patterns page: "Cerbos PDP is a stateless system that makes decisions solely based on information passed to it by the calling application."',
      },
      spicedb: {
        value: "yes",
        source: "https://github.com/authzed/spicedb",
        checked: DAY,
        evidence: 'README: "SpiceDB is the most mature open source project inspired by Google\'s internal authorization system: Zanzibar." Repository description: "Google Zanzibar-inspired database for scalably storing and querying fine-grained authorization data".',
      },
      openfga: {
        value: "yes",
        source: "https://github.com/openfga/openfga",
        checked: DAY,
        evidence: 'README: "OpenFGA is a high-performance, flexible authorization/permission engine inspired by Google Zanzibar."',
      },
    },
  },
  {
    id: "query-filter",
    label: "Turns a decision into a database query filter",
    cells: {
      qadi: {
        value: "yes",
        source: `${QADI_REPO}/packages/predicate-sql/package.json`,
        checked: DAY,
        evidence: 'predicate-sql description: "Compiles a @qadi/core Predicate to a PostgreSQL, MySQL, or SQLite WHERE fragment"; predicate-prisma: "Compiles a @qadi/core Predicate to a Prisma WhereInput".',
      },
      casl: {
        value: "yes",
        source: "https://github.com/stalniy/casl/tree/main/packages/casl-prisma",
        checked: DAY,
        evidence: 'casl-prisma README: accessibleBy(ability).ofType(model) "returns an object aggregated from permission rules `WhereInput`", passed to Prisma as the where clause.',
      },
      casbin: {
        value: "no",
        note: "Its documentation says the filter has to be built by the application.",
        source: "https://casbin.apache.org/docs/list-filtering/",
        checked: DAY,
        evidence: 'List Filtering page: "Casbin has no query planner (the equivalent of Cerbos PlanResources or a Zanzibar LookupResources), so the filter has to be built by the application."',
      },
      oso: {
        value: "yes",
        source: "https://github.com/osohq/oso",
        checked: DAY,
        evidence: 'README: "Filter: Go beyond yes/no authorization questions. Implement authorization over collections too".',
      },
      opa: {
        value: "yes",
        source: "https://www.openpolicyagent.org/docs/filtering/partial-evaluation",
        checked: DAY,
        evidence: 'Data filter page: "how SQL WHERE clauses can be derived from a partially evaluated Rego policy".',
      },
      cerbos: {
        value: "yes",
        source: "https://docs.cerbos.dev/cerbos/latest/api/index.html",
        checked: DAY,
        evidence: 'API page: PlanResources "Produces a query plan that can be used to obtain a list of resources that a principal is allowed to perform a particular action on" and "query plan adapters that convert the PlanResources response into a native filter for your data layer".',
      },
      spicedb: {
        value: "partial",
        note: "Its lookup APIs return a flat list of results, not a filter for your own query.",
        source: "https://authzed.com/docs/spicedb/concepts/zanzibar",
        checked: DAY,
        evidence: 'Zanzibar page, on the lookup APIs: "These APIs make it easier for consumers, because they return a flattened list of results."',
      },
      openfga: {
        value: "partial",
        note: "ListObjects returns a list, capped by default at 1000 results within 3 seconds.",
        source: "https://openfga.dev/docs/interacting/relationship-queries",
        checked: DAY,
        evidence: 'Relationship queries page: ListObjects is a solution for "access-aware filtering on small object collection"; "listObjectsDeadline, default: 3s" and "listObjectsMaxResults ... default: 1000".',
      },
    },
  },
  {
    id: "stable-1-0",
    label: "Has a release numbered 1.0 or later",
    cells: {
      qadi: {
        value: preOne ? "no" : "yes",
        ...(preOne ? { note: "Qadi is pre-1.0." } : {}),
        source: `${QADI_REPO}/packages/core/package.json`,
        checked: DAY,
        evidence: `packages/core/package.json: "version": "${facts.version}".`,
      },
      casl: {
        value: "yes",
        source: "https://github.com/stalniy/casl/blob/main/packages/casl-ability/package.json",
        checked: DAY,
        evidence: 'packages/casl-ability/package.json: "name": "@casl/ability", "version": "7.1.4".',
      },
      casbin: {
        value: "yes",
        source: "https://github.com/apache/casbin/releases",
        checked: DAY,
        evidence: "GitHub releases API: latest release of the Go library 3.11.0 (published 2026-08-20); the Node.js library's latest is 5.51.1 (2026-06-25).",
      },
      oso: {
        value: "no",
        note: "The last release of the archived library is 0.27.1, published 2023-12-18.",
        source: "https://github.com/osohq/oso/releases",
        checked: DAY,
        evidence: "GitHub releases API: latest release 0.27.1, published 2023-12-18; repository archived: true.",
      },
      opa: {
        value: "yes",
        source: "https://github.com/open-policy-agent/opa/releases",
        checked: DAY,
        evidence: "GitHub releases API: latest release 1.23.0, published 2026-11-26.",
      },
      cerbos: {
        value: "no",
        note: "Cerbos 0.58.0 is its latest release, and its documentation lists 0.58.0 as the current one.",
        source: "https://github.com/cerbos/cerbos/releases",
        checked: DAY,
        evidence: "GitHub releases API: latest release 0.58.0, published 2026-11-23; documentation home lists 0.58.0 as current and 0.59.0-prerelease.",
      },
      spicedb: {
        value: "yes",
        source: "https://github.com/authzed/spicedb/releases",
        checked: DAY,
        evidence: "GitHub releases API: latest release 1.57.1, published 2026-11-10.",
      },
      openfga: {
        value: "yes",
        source: "https://github.com/openfga/openfga/releases",
        checked: DAY,
        evidence: "GitHub releases API: latest release 1.23.0, published 2026-11-20.",
      },
    },
  },
];

/**
 * Tool links for a better-fit line, drawn from `tools` so a name and its docs link cannot drift.
 * @param {...string} ids
 * @returns {ReadonlyArray<FitLink>}
 */
const fit = (...ids) =>
  ids.map((id) => {
    const tool = tools.find((t) => t.id === id);
    if (tool === undefined) {
      throw new Error(`[compare] unknown tool id in whenNotToUse: ${id}`);
    }
    return { name: tool.name, href: tool.docs };
  });

/**
 * Where Qadi is not the right choice, in the order the page lists them. The landing renders the first three.
 * @type {ReadonlyArray<NotUse>}
 */
export const whenNotToUse = [
  { situation: "Services in other languages need the same decisions.", betterFit: fit("casbin", "opa", "cerbos") },
  {
    situation: "Your relationship data is at Zanzibar scale. Qadi composes with such a store through a RelationshipResolver; it does not replace one.",
    betterFit: fit("spicedb", "openfga"),
  },
  { situation: "You need a policy admin UI or central hot reload.", betterFit: fit("cerbos", "opa") },
  ...(preOne
    ? [
        {
          situation: "You need a frozen API today. Qadi is pre-1.0.",
          betterFit: "wait for a 1.0 release, or pin an exact version of each @qadi package.",
        },
      ]
    : []),
  {
    situation: "You need simple role checks in a codebase that does not use Effect. The effect package is still a peer dependency, even for Promise callers.",
    betterFit: fit("casl", "casbin"),
  },
  {
    situation: "You need a product that holds a certification for your regulated use. Qadi is a library and makes no such claim.",
    betterFit: "a product that holds the certification you need.",
  },
];

/**
 * Footnote numbers: one per `partial` or `no` cell, from 1 in order of first use, row by row and tool by tool.
 * @param {ReadonlyArray<Row>} rowList
 * @param {ReadonlyArray<Tool>} toolList
 * @returns {Map<string, number>} keyed `"<rowId>:<toolId>"`
 */
export const noteNumbers = (rowList, toolList) => {
  /** @type {Map<string, number>} */
  const numbers = new Map();
  for (const row of rowList) {
    for (const tool of toolList) {
      const cell = row.cells[tool.id];
      if (cell !== undefined && cell.value !== "yes") {
        numbers.set(`${row.id}:${tool.id}`, numbers.size + 1);
      }
    }
  }
  return numbers;
};

/**
 * The earliest `checked` among the cells, so the page never claims a fresher check than its oldest cell had.
 * `YYYY-MM-DD` strings order the same as the dates they name.
 * @param {ReadonlyArray<Row>} rowList
 * @returns {string}
 */
export const checkedOn = (rowList) => {
  const days = rowList.flatMap((row) => Object.values(row.cells).map((cell) => cell.checked));
  const first = days.reduce((a, b) => (b < a ? b : a), days[0] ?? "");
  return first;
};

