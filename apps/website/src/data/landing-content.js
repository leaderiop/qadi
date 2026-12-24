/**
 * Content for the Qadi landing page.
 *
 * Ported verbatim from the approved interactive prototype
 * (`Main.dc.html`'s `DCLogic` component fields) — every package name,
 * API name, coverage number and code snippet here is already verified
 * accurate against the qadi repository. This module is imported both by
 * `src/pages/index.astro` (to render the static markup at build time) and
 * by `src/scripts/landing.js` (to drive the client-side interactivity), so
 * the content is defined exactly once.
 */

export const featDemos = [
  "→ { id, title }  · body withheld",
  "obliged(stepUpAuth, policy)",
  'renderExplanation(explain(policy)) → "requires role `editor`"',
  "→ [ u1 allowed, u2 denied, u3 allowed ]",
  "→ WHERE tenant_id = $1",
  "rules([denyWhen(…), permitWhen(…)])",
  "handler(auth: Authorized<Write>)",
  "(Secret,{CRYPTO}) ⋢ (Secret,{BIO})",
  '"Unknown" satisfies neither polarity',
  "Stream in → Stream out",
  'makeDecisionLog({ environment: "prod", capacity: 1024 })',
  "same input → same trace, same duration",
  "<Can policy={writeDoc}>…</Can>",
  "await qadi.check(subject, policy)",
];

const featureBase = [
  { api: "enforceProjected", title: "Field-level projection", desc: "The caller sees only the fields the policy allows. Visibility is a lattice where narrowing is always safe: a projected result can never widen." },
  { api: "obliged · ObligationHandler", title: "Obligations", desc: "Conditions on permission: step-up auth, audit duties. Enforcement refuses to run on an Allow whose obligation nobody discharged." },
  { api: "explain · renderExplanation", title: "Explainable decisions", desc: "explain renders the requirements of a policy as a structured tree; renderExplanation turns it into readable prose." },
  { api: "decideSubjects", title: "Reverse queries", desc: '"Who can see this?" is one policy against many subjects, for administrators. The only entry point in the library asked by nobody.' },
  { api: "toPredicate", title: "Query-side enforcement", desc: "Compile a policy to a SQL WHERE fragment or Prisma WhereInput. The predicate is executable, and property tests run the compiled SQL on PostgreSQL and SQLite against the evaluator's own answer over generated policies." },
  { api: "rules · denyWhen", title: "Rule tables", desc: "deny-overrides, permit-overrides, first-applicable: XACML's combining algorithms as one policy node, leaving allOf and anyOf untouched." },
  { api: "guard · Authorized<P>", title: "Typed witnesses", desc: "guard hands your handler a proof the check succeeded. Code typed to require Authorized cannot be called without going through it." },
  { api: "dominates · join · meet", title: "Security labels", desc: "Dominance over (level, compartments) pairs. Incomparable labels deny in both directions, and the partial order is property-tested." },
  { api: "hasActed · hasNotActed", title: "Decision history", desc: "A three-valued port: Acted, NotActed, Unknown. No boolean default fails closed for both polarities, so the port refuses to be boolean." },
  { api: "filterStream", title: "Streams", desc: "Streamed siblings of filter and decideSubjects for collections too large to hold in memory: same per-item decision, Stream in and out." },
  { api: "makeDecisionLog", title: "Observability", desc: "Tracing spans, port metrics, and write-only decision sinks (a decision log that is also a readable history, forwarding) plus a devtools timeline dock to watch decisions live." },
  { api: "@qadi/testing", title: "Deterministic testing", desc: "Clock and ids are services, resolvers record their calls, and a decision (trace and duration included) reproduces exactly under test." },
  { api: "QadiProvider · Can", title: "React, hydration included", desc: "Hooks and Can/Cannot components, with server-render hydration that rechecks on the client and reports mismatches as metrics." },
  { api: "@qadi/promise", title: "No Effect knowledge needed", desc: "A Promise-returning facade over the same evaluator, for callers who do not write Effect code. effect stays a peer dependency they install. Same decisions, same traces." },
];

/**
 * Each card of `base` with the demo line at its own position in `demos`. The join is positional, so a length
 * mismatch throws: a card added without a demo would otherwise render `undefined`, and one inserted in the middle
 * would shift every later demo onto the wrong card.
 * @template {object} T
 * @param {ReadonlyArray<T>} base
 * @param {ReadonlyArray<string>} demos
 */
export const withDemos = (base, demos) => {
  if (base.length !== demos.length) {
    throw new Error(`${base.length} feature cards but ${demos.length} demo lines: each card needs exactly one demo`);
  }
  return base.map((f, i) => ({ ...f, demo: demos[i] }));
};

export const features = withDemos(featureBase, featDemos);

/**
 * The anchor id of a feature or a model: lower-case, each run of non-alphanumerics one `-`, trimmed. The index pages
 * set it as an `id` and the landing links to it, so one function builds both ends (LAND-03).
 * @param {string} text
 */
export const slugOf = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// The three principles the library holds to. `/features/` leads with them and so does the landing's problem
// section until it is rewritten, so the sentences exist once.
export const principles = [
  { title: "failure ≠ denial", text: 'A broken attribute lookup is an error, never a denial. An outage reported as "not authorized" sends engineers to audit permissions instead of the backend.' },
  { title: "defaults fail closed", text: "An unwired resolver denies. A missing subject holds nothing. Wiring omissions surface as denials in testing, never as silent grants in production." },
  { title: "determinism is a feature", text: "Time and identifiers come from services, so a decision (including its trace and duration) is reproducible under test." },
];

export const modelsShipped = [
  "RBAC + role DAG", "ABAC", "ReBAC", "capability tokens", "field-level visibility",
  "ordered rule tables (RuBAC)", "separation of duty", "Bell–LaPadula", "Biba", "Chinese Wall",
  "row-level security", "TBAC", "XACML parity*", "MLS*", "HBAC*", "NGAC*",
];

export const modelsWiring = [
  "DAC / ownership", "ACLs", "Zanzibar stores (SpiceDB / OpenFGA)", "OIDC claims", "temporal",
  "spatial / geofence", "risk-adaptive", "consent-based", "tenant hierarchies", "team-based",
  "OrBAC", "purpose-based",
];

export const modelsExcluded = [
  "attribute-based encryption", "token chains (macaroons, biscuits, UCANs)", "administrative RBAC",
  "Clark–Wilson", "information flow control", "object capabilities",
];

// The homepage's "NN access-control models" headline is this count, not a
// hand-typed number — the model matrix is exactly the defect class the page's
// own "the problem" section warns about, so the two representations (the
// pills, the count) share one array instead of independently drifting.
export const modelCount = modelsShipped.length + modelsWiring.length + modelsExcluded.length;

// One-line glosses for the matrix's acronyms and terms of art, shown as a
// native tooltip on hover/focus so a first-time reader isn't left to guess
// what "NGAC" or "Chinese Wall" means. Keyed on the label with any trailing
// "*" stripped, since four `modelsShipped` entries carry one.
/** @type {Record<string, string>} */
export const modelGlossary = {
  "RBAC + role DAG": "Role-Based Access Control: permissions attach to roles; roles here form a DAG so a role inherits everything reachable below it.",
  "ABAC": "Attribute-Based Access Control: decisions consult subject, resource, and environment attributes, not just role membership.",
  "ReBAC": "Relationship-Based Access Control: access is granted by a graph relationship between subject and resource, such as owner or collaborator.",
  "capability tokens": "Access is granted by possessing an unforgeable token naming exactly what it permits, not by an identity check.",
  "field-level visibility": "A decision can narrow which fields of a resource are visible, not just allow or deny the whole object.",
  "ordered rule tables (RuBAC)": "Rule-Based Access Control: an ordered table of allow/deny rules, evaluated in sequence like a firewall ruleset.",
  "separation of duty": "No single subject can hold two roles whose combination would let them complete a sensitive transaction alone.",
  "Bell–LaPadula": "A confidentiality model: no read up, no write down, which prevents high-clearance data from flowing to a lower clearance.",
  "Biba": "An integrity model, the mirror of Bell–LaPadula: no write up, no read down, which prevents low-integrity data from contaminating high-integrity data.",
  "Chinese Wall": "A conflict-of-interest model: once a subject accesses one dataset in a conflict class, every competing dataset in that class becomes off-limits.",
  "row-level security": "Authorization filters which rows of a table a subject may see, enforced at the query layer.",
  "TBAC": "Task-Based Access Control: permissions are granted only for the duration and scope of an active task or workflow step.",
  "XACML parity": "eXtensible Access Control Markup Language: the OASIS standard policy language; parity means Qadi's combining algorithms match its semantics without adopting its XML syntax.",
  "MLS": "Multi-Level Security: data and subjects are classified into ordered sensitivity levels (e.g. Secret, Top Secret) governing flow between them.",
  "HBAC": "History-Based Access Control: a decision can depend on what a subject has already done, not just their current attributes.",
  "NGAC": "Next Generation Access Control: NIST's unified model expressing RBAC, ABAC and more through one relation-based graph structure.",
  "DAC / ownership": "Discretionary Access Control: the resource's owner decides who else may access it.",
  "ACLs": "Access Control Lists: an explicit list of subjects or groups and their permissions, attached directly to a resource.",
  "Zanzibar stores (SpiceDB / OpenFGA)": "Relationship-graph authorization services modeled on Google's Zanzibar paper.",
  "OIDC claims": "OpenID Connect: authorization derived from signed identity-token claims issued by an external identity provider.",
  "temporal": "Access depends on a time window: business hours, an expiry date, a scheduled validity period.",
  "spatial / geofence": "Access depends on the subject's physical or network location.",
  "risk-adaptive": "The evidence required for a decision scales with a computed risk score for the request.",
  "consent-based": "Access depends on a subject's explicit, revocable consent grant, as in data-sharing regulations.",
  "tenant hierarchies": "Permissions inherit down a multi-tenant organizational tree.",
  "team-based": "Permissions attach to team membership rather than to an individual or a global role.",
  "OrBAC": "Organization-Based Access Control: permissions are expressed in terms of organizational roles, activities and views, then contextualized to concrete subjects and resources.",
  "purpose-based": "Access depends on the declared purpose of the request, common in privacy-regulated data use.",
  "attribute-based encryption": "Ciphertext itself encodes an access policy over attributes; only keys satisfying the policy can decrypt it: encryption-layer enforcement, not a runtime decision.",
  "token chains (macaroons, biscuits, UCANs)": "Delegatable, attenuable bearer tokens that chain caveats: an authentication/delegation primitive, not a decision engine.",
  "administrative RBAC": "The separate model governing who may assign or revoke roles themselves, distinct from RBAC's own access decisions.",
  "Clark–Wilson": "An integrity model enforcing well-formed transactions and separation of duty through vetted procedures, not a labeling scheme.",
  "information flow control": "Tracks and restricts how classified data propagates through a program's execution, enforced by the language or runtime, not a policy check.",
  "object capabilities": "A programming-language security model where possessing a reference to an object is itself the only permission: no ambient authority to check.",
};

export const packages = [
  { name: "@qadi/core", installAs: "dependency", tag: "foundation", href: "/docs/packages/core/", desc: "Permission tokens, role DAG, schema-derived policy ADT, matchers, the Effect evaluator, and all enforcement calls." },
  { name: "@qadi/testing", installAs: "dev", tag: "testing", href: "/docs/packages/testing/", desc: "Fixtures, deterministic layers and recording resolvers: reproducible decisions, trace and duration included." },
  { name: "@qadi/react", installAs: "dependency", tag: "frontend", href: "/docs/packages/react/", desc: "QadiProvider, hooks, Can/Cannot components, and server-render hydration with recheck metrics." },
  { name: "@qadi/effect-ui", installAs: "dependency", tag: "frontend", href: "/docs/packages/effect-ui/", desc: "The Effect UI binding: decisions asked as queries, a headless Can and Cannot, and a guarded reader for a server page's state." },
  { name: "@qadi/promise", installAs: "dependency", tag: "interop", href: "/docs/packages/promise/", desc: "A Promise-returning facade over @qadi/core, for callers who do not use Effect." },
  { name: "@qadi/http", installAs: "dependency", tag: "backend", href: "/docs/packages/http/", desc: "Effect v4 HttpApi/HttpApiMiddleware and HttpRouter enforcement, subject extraction, permission registry." },
  { name: "@qadi/devtools", installAs: "dependency", tag: "observability", href: "/docs/packages/devtools/", desc: "The headless devtools model: a decision timeline, why not, who can and simulation, and the server preset that feeds it." },
  { name: "@qadi/devtools-ui", installAs: "dependency", tag: "observability", href: "/docs/packages/devtools-ui/", desc: "The devtools dock as one mount into a shadow root, on a React, Effect UI or plain page." },
  { name: "@qadi/cli", installAs: "bin", tag: "observability", href: "/docs/packages/cli/", desc: "The qadi command: read a server's decisions from a terminal, a local dock or an MCP agent." },
  { name: "@qadi/predicate-sql", installAs: "dependency", tag: "data", href: "/docs/packages/predicate-sql/", desc: "Compiles a core Predicate to a PostgreSQL, MySQL, or SQLite WHERE fragment. Authorize at the query, not after it." },
  { name: "@qadi/predicate-prisma", installAs: "dependency", tag: "data", href: "/docs/packages/predicate-prisma/", desc: "Compiles a core Predicate to a Prisma WhereInput for the same query-side enforcement." },
  { name: "@qadi/audit", installAs: "dependency", tag: "compliance", href: "/docs/packages/audit/", desc: "Audit trail, staging, circuit breaker, retention and e-signature capture, composed onto DecisionSink." },
];

/**
 * The items of `list` named by `names`, in the order of `names` (LAND-03). The landing shows a named few and links the
 * rest, so a name the list lacks, a name given twice and an empty name list each throw, naming the offender: a rename
 * in the full list fails the build instead of quietly shrinking the landing's set.
 *
 * @template T
 * @param {ReadonlyArray<T>} list the full list
 * @param {ReadonlyArray<string>} names the names to take, in the order to show them
 * @param {(item: T) => string} key the name of an item
 * @param {string} listName what the list is, for the message
 * @returns {Array<T>}
 */
export const pickNamed = (list, names, key, listName) => {
  if (names.length === 0) throw new Error(`[curated] no names for ${listName}`);
  const byName = new Map(list.map((item) => [key(item), item]));
  const seen = new Set();
  return names.map((name) => {
    const item = byName.get(name);
    if (item === undefined) throw new Error(`[curated] "${name}" is not in ${listName}`);
    if (seen.has(name)) throw new Error(`[curated] "${name}" is named twice`);
    seen.add(name);
    return item;
  });
};

// What the landing's "what ships" and "packages" sections show, by name, in the order shown. The features are the ones
// that answer the problems section's statements; the rest of each list is on its index page.
export const curatedFeatures = /* @__PURE__ */ pickNamed(
  features,
  ["Field-level projection", "Explainable decisions", "Query-side enforcement", "Typed witnesses", "React, hydration included", "Obligations"],
  (feature) => feature.title,
  "features",
);

export const curatedModels = /* @__PURE__ */ pickNamed(
  modelsShipped,
  ["RBAC + role DAG", "ABAC", "ReBAC", "capability tokens", "field-level visibility", "ordered rule tables (RuBAC)", "separation of duty", "row-level security"],
  (label) => label,
  "modelsShipped",
);

/** The five packages section 04 shows. A page that joins the cards to the facts picks these names from its rows. */
export const curatedPackageNames = ["@qadi/core", "@qadi/http", "@qadi/react", "@qadi/promise", "@qadi/effect-ui"];

export const curatedPackages = /* @__PURE__ */ pickNamed(packages, curatedPackageNames, (pkg) => pkg.name, "packages");

export const apiRows = [
  { call: "decide", color: "oklch(0.78 0.13 195)", when: "You need the full decision: trace, visible fields, obligations.", returns: "Decision", denial: "Carried in the Decision" },
  { call: "check", color: "oklch(0.78 0.13 195)", when: "A plain yes/no gate, and the policy carries no obligation.", returns: "boolean", denial: "false" },
  { call: "assert", color: "oklch(0.75 0.13 80)", when: "No Effect to wrap: a standalone precondition before imperative code.", returns: "void", denial: "Fails with AccessDenied" },
  { call: "enforce", color: "oklch(0.75 0.13 80)", when: "One Effect to guard, result should pass through unchanged.", returns: "A", denial: "Fails; wrapped effect never runs" },
  { call: "enforceProjected", color: "oklch(0.75 0.13 80)", when: "One Effect returning a record; caller should see only allowed fields.", returns: "Partial<A>", denial: "Fails; wrapped effect never runs" },
  { call: "filter", color: "oklch(0.75 0.13 80)", when: "A list of items to authorize one at a time.", returns: "ReadonlyArray<A>", denial: "Denied items dropped, not surfaced" },
];

// The gate count and the coverage thresholds are passed in from index.astro's facts: this
// module also ships to the browser, so it must not read the repository itself. A coverage
// bar is the threshold `pnpm coverage` enforces, never a measurement, and is labelled so. A bar is a percentage of
// 100 and nothing else: the step count has no maximum, so it is a figure with `width: null` and no bar (UI review 134).
export const proofBars = ({ gateCount, coverage }) => [
  { label: "coverage threshold · @qadi/core", value: `${coverage.core}%`, width: `${coverage.core}%` },
  { label: "coverage threshold · workspace", value: `${coverage.workspace}%`, width: `${coverage.workspace}%` },
  { label: "merge-gate steps", value: String(gateCount), width: null },
];

// The homepage's own section order, shared by the section-index rail (index.astro), its scroll-spy (landing.js), each
// section's own eyebrow and the footer's anchors: one list, so reordering a section cannot desync any of them.
// `n` is the position and never typed, so two sections cannot share a number (LAND-03).
const sectionList = [
  { id: "problem", title: "the problem" },
  { id: "surfaces", title: "one policy, three surfaces" },
  { id: "devtools", title: "devtools" },
  { id: "ships", title: "what ships" },
  { id: "packages", title: "packages" },
  { id: "sits", title: "where it sits" },
  { id: "api", title: "api" },
  { id: "architecture", title: "architecture" },
  { id: "proof", title: "proof" },
  { id: "status", title: "status" },
];

export const pageSections = sectionList.map((section, i) => ({ ...section, n: String(i + 1).padStart(2, "0") }));

/**
 * The `pageSections` entry for an id; an unknown id throws, so no component renders a heading the list lacks.
 *
 * @param {string} id
 * @returns {{ id: string, n: string, title: string }}
 */
export const sectionById = (id) => {
  const section = pageSections.find((entry) => entry.id === id);
  if (section === undefined) throw new Error(`[sections] no section "${id}"`);
  return section;
};

// Token colors for the typed-code walkthrough — keys match the `lines` token tags below.
export const codeColors = {
  k: "oklch(0.78 0.13 195)",
  s: "oklch(0.75 0.13 80)",
  c: "oklch(0.6 0.01 260)",
  f: "oklch(0.75 0.12 200)",
  p: "oklch(0.82 0.006 260)",
};

/**
 * The landing's code theme for Astro's `Code` (Shiki): the five `codeColors` and no other, assigned by the TSX grammar
 * rather than by a pattern, so a JSX tag, an attribute, an object key and an arrow are coloured as what they are.
 * Keywords, numbers and literals `k`; called names, components, tags, attributes and keys `f`; strings `s`; comments
 * `c`; the rest `p`.
 */
export const codeTheme = {
  name: "qadi-landing",
  type: /** @type {const} */ ("dark"),
  fg: codeColors.p,
  bg: "transparent",
  settings: [
    { settings: { foreground: codeColors.p } },
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: codeColors.c } },
    { scope: ["string", "punctuation.definition.string"], settings: { foreground: codeColors.s } },
    {
      scope: ["keyword.control", "storage.type", "storage.modifier", "constant.language", "constant.numeric", "variable.language"],
      settings: { foreground: codeColors.k },
    },
    {
      scope: [
        "entity.name.function",
        "support.function",
        "entity.name.tag",
        "support.class.component",
        "entity.other.attribute-name",
        "meta.object-literal.key",
      ],
      settings: { foreground: codeColors.f },
    },
    { scope: ["punctuation.separator.key-value"], settings: { foreground: codeColors.p } },
  ],
};

// `s: 0` lines are always shown (spacer/context); `s: N` lines light up
// when the walkthrough is on step N (step index is 1-based to match `s`).
/** @type {ReadonlyArray<{ s: number, t: ReadonlyArray<readonly [string, Tag]> }>} */
export const lines = [
  { s: 1, t: [["// 1 · compose a policy from matchers", "c"]] },
  { s: 1, t: [["const", "k"], [" canReadTitle = ", "p"], ["allOf", "f"], ["([", "p"]] },
  { s: 1, t: [["  ", "p"], ["hasRole", "f"], ["(", "p"], ['"editor"', "s"], ["),", "p"]] },
  { s: 1, t: [["  ", "p"], ["hasPermission", "f"], ["(readDoc, { fields: [", "p"], ['"id"', "s"], [", ", "p"], ['"title"', "s"], ["] }),", "p"]] },
  { s: 1, t: [["]);", "p"]] },
  { s: 0, t: [[" ", "p"]] },
  { s: 2, t: [["// 2 · guard any Effect with it", "c"]] },
  { s: 2, t: [["const", "k"], [" program = ", "p"], ["loadDocument", "f"], ["(", "p"], ['"doc-1"', "s"], [").pipe(", "p"]] },
  { s: 2, t: [["  ", "p"], ["enforceProjected", "f"], ["(canReadTitle),", "p"]] },
  { s: 3, t: [["  // 3 · dependencies arrive as Layers", "c"]] },
  { s: 3, t: [["  Effect.", "p"], ["provide", "f"], ["(", "p"], ["currentSubjectLayer", "f"], ["(", "p"]] },
  { s: 3, t: [["    ", "p"], ["fromRoles", "f"], ["({ id: ", "p"], ['"u1"', "s"], [", roles: [editor] })", "p"]] },
  { s: 3, t: [["  )),", "p"]] },
  { s: 3, t: [["  Effect.", "p"], ["provide", "f"], ["(EvaluationServicesNone),", "p"]] },
  { s: 2, t: [[");", "p"]] },
  { s: 0, t: [[" ", "p"]] },
  { s: 4, t: [['// 4 → { id: "doc-1", title: "…" }   internalNotes is not returned', "c"]] },
];

// The role graph the diagram and its screen-reader text describe; flattening merges the
// diamond's doc:write once. Same token shape as `lines`, tags `k`, `s` and `p`.
export const rolesCode = [
  { t: [["const", "k"], [" editor   = role({ name: ", "p"], ['"editor"', "s"], [", permissions: [readDoc, writeDoc] });", "p"]] },
  { t: [["const", "k"], [" reviewer = role({ name: ", "p"], ['"reviewer"', "s"], [", permissions: [writeDoc] });", "p"]] },
  { t: [["const", "k"], [" admin    = role({ name: ", "p"], ['"admin"', "s"], [", inherits: [editor, reviewer] });", "p"]] },
];

/**
 * The playground preset section 02's three surfaces share (LAND-06). `Surfaces.astro` runs the preset's policy through the
 * playground engine at build time, and `surfaces.test.ts` requires the policy shown below to equal that preset's.
 */
export const surfacePresetId = "author-edits-own-draft";

/** @typedef {keyof typeof codeColors} Tag */

const TOKEN = /("(?:[^"\\]|\\.)*")|\b(const|await)\b|([A-Za-z_$][\w$]*)(?=\()|(?<=<)([A-Z]\w*)/g;

/**
 * One source line as tokens: strings `s`, `const` and `await` `k`, a called name or a component `f`, the rest `p`. The tokens
 * join back to `text`, so the line the page renders is the line `landing-samples.md` compiles.
 *
 * @param {string} text
 * @returns {{ t: Array<[string, Tag]> }}
 */
const code = (text) => {
  /** @type {Array<[string, Tag]>} */
  const t = [];
  let at = 0;
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > at) t.push([text.slice(at, m.index), "p"]);
    t.push([m[0], m[1] !== undefined ? "s" : m[2] !== undefined ? "k" : "f"]);
    at = m.index + m[0].length;
  }
  if (at < text.length) t.push([text.slice(at), "p"]);
  return { t };
};

// The regions of `landing-samples.md` the panel shows, line for line: the doc-examples gate compiles the regions against
// the packed packages and requires each to equal the text of these tokens.
export const surfacePolicy = [
  "const editOwnDraft = allOf([",
  '  hasRole("author"),',
  '  hasResourceAttribute("authorId", eq(subjectId())),',
  "]);",
].map(code);

export const surfaceRoute = [
  "addGuardedRoute(",
  '  "PUT",',
  '  "/drafts/:id",',
  '  permission("draft", "edit"),',
  "  editOwnDraft,",
  "  () => Effect.succeed(draft),",
  ")(() =>",
  "  Effect.succeed(",
  '    HttpServerResponse.text("saved"),',
  "  ),",
  ");",
].map(code);

export const surfaceCan = [
  "<Can",
  "  policy={editOwnDraft}",
  "  resource={draft}",
  ">",
  "  <button>Edit draft</button>",
  "</Can>;",
].map(code);

export const surfaceSql = [
  "const where = toPredicate(editOwnDraft, {",
  '  action: "edit",',
  "}).pipe(",
  "  Effect.flatMap((predicate) =>",
  "    compileSql(predicate, {",
  '      dialect: "postgres",',
  "    })",
  "  ),",
  ");",
].map(code);

/** Section 04's Promise path: the `promise` region of `landing-samples.md`, for a caller who does not use Effect. */
export const promiseCode = [
  "const qadi = makeQadi(EvaluationServicesNone);",
  'const user = makeSubject({ id: "u1", roles: ["editor"] });',
  'await qadi.check(user, hasRole("editor"));',
].map(code);

export const stepInfo = [
  { n: "01", title: "Compose the policy", body: "Matchers combine with allOf: the subject must hold the editor role and the read permission, with visibility limited to id and title. Built once at module level: policies are values." },
  { n: "02", title: "Guard the Effect", body: "enforceProjected wraps loadDocument. On Deny the wrapped effect never runs; on Allow the result is projected to only the fields the policy allows." },
  { n: "03", title: "Dependencies are Layers", body: "The subject arrives via currentSubjectLayer: fromRoles flattens permissions through the role DAG. Anything left unwired fails closed: it denies, it never grants." },
  { n: "04", title: "Only allowed fields return", body: "id and title pass through; internalNotes never crosses the trust boundary. Failure is a typed error, never a denial." },
];

export const arch = [
  {
    label: "subject: editor",
    subject: "u1 · [editor]",
    allow: true,
    svc1: ["matched", "oklch(0.75 0.14 150)"],
    svc2: ["fields → [id, title]", "oklch(0.75 0.14 150)"],
    out: ['{ id: "doc-1", title: "…" }', "body stripped by projection", "oklch(0.75 0.14 150)"],
    trace: [
      ["▶ evaluate  subject=u1  policy=canReadTitle", "oklch(0.82 0.13 195)"],
      ['① hasRole("editor")  →  matched', "oklch(0.75 0.14 150)"],
      ["② hasPermission(doc:read)  →  matched · fields [id, title]", "oklch(0.75 0.14 150)"],
      ["decision = Allow · 2/2 matchers · trace recorded", "oklch(0.75 0.14 150)"],
      ["enforceProjected → { id, title } — body never leaves", "oklch(0.82 0.006 260)"],
    ],
    caps: [
      "The subject, resource and policy enter evaluate: an Effect whose dependencies are Layers. Nothing is global, so the whole decision is reproducible.",
      "The role DAG is consulted first: u1 holds editor, so the matcher passes.",
      "The permission matcher passes too, and contributes its field-level visibility: only id and title.",
      "allOf: every matcher passed → Allow. The decision carries the visible fields and a full trace of what was checked.",
      "The guarded Effect runs, and its result is projected: only the fields the policy allows cross the trust boundary.",
    ],
  },
  {
    label: "subject: anonymous",
    subject: "anonymous · []",
    allow: false,
    svc1: ["failed: no roles held", "oklch(0.65 0.16 25)"],
    svc2: ["– skipped (short-circuit)", "oklch(0.6 0.01 260)"],
    out: ["AccessDenied", "the wrapped Effect never ran", "oklch(0.65 0.16 25)"],
    trace: [
      ["▶ evaluate  subject=anonymous  policy=canReadTitle", "oklch(0.82 0.13 195)"],
      ['① hasRole("editor")  →  failed · subject holds no roles', "oklch(0.65 0.16 25)"],
      ["② hasPermission(doc:read)  →  never evaluated", "oklch(0.6 0.01 260)"],
      ["decision = Deny · fail closed · trace says which matcher failed", "oklch(0.65 0.16 25)"],
      ["enforceProjected → AccessDenied — loadDocument never executed", "oklch(0.65 0.16 25)"],
    ],
    caps: [
      "Same policy, same resource, but the subject is anonymous, which holds nothing.",
      "The first matcher fails: no roles. Failure here is a failed match, not an exception.",
      "allOf short-circuits: the remaining matcher is never evaluated. No wasted resolver calls.",
      "Deny is a value, not a thrown error: the trace records exactly which matcher failed and why.",
      "Enforcement refuses to run the Effect at all. Nothing leaks, nothing partially executes.",
    ],
  },
];
