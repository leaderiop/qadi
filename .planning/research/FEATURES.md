# Feature Research: the Qadi website (v1.17 Website — Value and Truth)

**Domain:** marketing + docs site for a pre-1.0, open-source, in-process TypeScript authorization library (no customers, no logos, no certification claims)
**Researched:** 2026-12-05
**Confidence:** MEDIUM overall. HIGH for Qadi's own capabilities (read from `packages/core/src/index.ts`, `landing-content.js`, `README.md`, docs tree, `PRODUCT.md`). MEDIUM for competitor-site patterns (fetched or searched 2026-12-05, one page each; CASL's docs are JS-rendered and returned nothing, so CASL and Casbin claims below come from search snippets and prior knowledge and are marked LOW/MEDIUM). Every competitor cell in a published comparison must be re-verified by the author on the day it ships.

**Method note.** Pages were read with WebFetch/WebSearch directly; the `research-plan` / `classify-confidence` seam was not run. Provider tiers below are my own judgement: official page fetched = MEDIUM-HIGH, search snippet = MEDIUM, memory = LOW.

---

## 1. What the best developer-library sites actually do

### 1.1 Hero: what the first screen carries

| Site | Headline (as fetched) | Pattern |
|------|----------------------|---------|
| Effect | "Reliable TypeScript for the AI era." Sub: "Build production-ready systems your team can ship, customers can depend on..." | Outcome noun phrase, not a category. **Install block with pm tabs in the hero**, primary CTA "Get started" (to docs), Discord secondary, "In production at" logos below. Static code, no embedded editor; "Play" is a top-nav link. |
| Zod | "TypeScript-first schema validation with static type inference" | A concrete noun phrase naming the job and the one differentiator. Docs open on Features, Installation, **Requirements (TS version, `strict`)**, Ecosystem. |
| tRPC | "End-to-end typesafe APIs for TypeScript." Sub: write procedures on the server, call them from the client with their types, serve on any runtime. | Says what you do and what you get, in the reader's terms. No marketing section list. |
| Drizzle | "Headless TypeScript ORM with a head" / "ORM for you to settle!" | Personality; "Get Started" + "Documentation"; runtime and database support matrices; published benchmarks; critical testimonials left in. |
| OpenFGA | "OpenFGA: Fine-Grained Authorization" | Category-led, but **"Quick start" = one Docker command shown on the page**, adopters logos, CNCF badge, links to a playground. |
| Cerbos | "Authorize every identity. Govern every action." | Category/outcome hybrid; value pillars ("roles and permissions an asset, not a chore"); **Policy Playground linked from the home page**; named-person testimonials; audience-split messaging (dev / PM / security / architect). |
| Oso | "Agents are here. Oso makes them safe." | Problem-led, pivoted to agents; logo strip, press, "How Oso for apps works" in three steps (write policy, plug in data, integrate). Heavy on sales CTAs ("Book a demo"). |
| Permit.io | Describes a service: one check API, RBAC/ABAC/ReBAC, policy as code or no-code editor | Service pitch; **publishes latency numbers with the hardware they were measured on** (P99 5.6 ms RBAC, 11.3 ms three-hop ReBAC, one 2-CPU pod). |
| CASL | "Versatile ... incrementally adoptable ... scale between simple claim-based and fully featured subject/attribute-based" (README, via search) | Leads with the adoption path, not the model. |

**Cross-site findings (all that Qadi can act on):**

1. The hero names an **outcome or job in the reader's nouns** (typesafe APIs, validation, reliable systems); only the category-led ones (OpenFGA, Cerbos) back it with a runnable thing within one scroll.
2. **One install command in the hero** is near-universal among libraries (Effect, OpenFGA's Docker line). Qadi already has an install pill.
3. **Primary CTA is "Get started" and goes to docs**; GitHub/Discord are secondary. Qadi's hero today has them reversed ("View on GitHub" is primary).
4. **A code sample is visible without scrolling**, and a **playground is one click away** (Effect nav, Cerbos home page, OpenFGA resources).
5. Social proof is logos and named testimonials. **Qadi must not copy this** (PRODUCT.md: none exist). The substitute that fits the brand is Permit.io's and Drizzle's move: **numbers with the method attached** (coverage, mutation score, gate count; benchmarks only with hardware and command).
6. Honest "where this is weak" is rare in hero copy but appears in **comparison pages** (TanStack Query's matrix: 4-state cells, numbered footnotes, a stated invitation to correct it, and explicit rows where Apollo/RTK Query win) and in **fit pages** (Prisma defers to a separate "Should you use Prisma ORM?" page; its "Why Prisma" has no downsides section).

### 1.2 Docs: how they teach

| Pattern | Evidence | Qadi today |
|---------|----------|-----------|
| Requirements stated up front (Zod: TS >= 5.5 + `strict`) | zod.dev intro | README has "Node >=22.12.0, effect@^4.0.0"; docs `index.md` states only the effect peer. Missing Node floor and the `effect` peer for **Promise users too**. |
| Intro -> Quickstart -> Concepts -> Backend/Client usage -> **Authorization** -> **Error handling** -> Caching -> Migration -> FAQ -> Example apps (tRPC sidebar) | trpc.io | No guides section exists. Docs tree is `concepts/` (20 pages, autogenerated, alphabetical), `packages/`, `reference/`. |
| Guide (narrative) vs Cookbook (self-contained recipes) split (CASL) | casl.js.org via search | Not split. Guides in the target list are cookbook-shaped; keep each self-contained. |
| Ecosystem page (Zod), Example Apps page (tRPC) | zod.dev, trpc.io | `examples/` has three real apps; none is on the site. |
| "Agent skills" / "Quick start LLM guide" (tRPC, Effect, Drizzle "Copy prompt") | trpc.io, effect.website, orm.drizzle.team | Not in the milestone. Cheap to add (`llms.txt`); see section 4 anti/optional. |
| Version banner on docs (Zod "4.6 is out", stable/migration links) | zod.dev | "Docs track main" banner is a target feature. Correct pattern for a pre-1.0 package. |
| Spec/decision-record ids stay out of teaching prose | all of the above | **90 lines** across the docs tree cite `ADR-QD-`/`INV-QD-`/`BEH-QD-` ids inline. This is the "reads like an internal spec" finding. |

### 1.3 Comparison pages: what is credible

- **TanStack Query:** one matrix, 4-state cells (built-in / community / needs user code / not supported), numbered footnotes, "invites corrections", rows where it loses. Maintained by the project, so treat as claims.
- **Prisma:** compares by *category on a productivity-versus-control spectrum* (raw drivers, query builders, ORMs), not product by product, and splits "should you use it" into a separate page.
- **Cerbos:** dedicated vendor-authored pages ("Cerbos vs OpenFGA: technical decision brief"). Third-party summaries say the honest split is **graph-shaped permissions -> OpenFGA; attribute/role checks with policy near the app -> embedded library (Casbin) or externalized PDP (Cerbos)**. (MEDIUM: vendor-authored.)

**Opinionated conclusion for Qadi:** compare by **architecture category** first, then show a TanStack-style tri-state matrix with footnotes, a date stamp, links to each competitor's own docs, and one "choose X when..." line per row, including rows where Qadi loses. Do not rank Qadi first in every row.

### 1.4 What makes a policy playground good

| Playground | What it does well (fetched/searched) | Lesson |
|-----------|--------------------------------------|--------|
| **OPA Rego Playground** | Separate panes for policy, input, data; **Publish = permalink** for support threads; **Coverage** colours each policy line green/red; lint as you type | Separate "policy" from "inputs"; permalink is how people ask for help; per-line pass/fail beats a bare result |
| **Cerbos Hub Playground** | Request = principal + resource + actions; **each action returns ALLOW/DENY with a Trace** showing which rule matched and the *actual attribute value* that made a condition fail; schema validation of the request; no local PDP needed | The explanation is the product. "Why" must show real values, not just "false" |
| **OpenFGA / Auth0 FGA Playground** | Model editor with inline syntax errors, **sample models** (read-only, copy ideas), tuples panel, two query forms ("is x related to y as z", "who is related..."), **visual trace**, red box on failure, **assertions** (a saved list of expected allow/deny, run all, pass/fail counts), share store URL | Starts non-empty; assertions turn exploration into regression tests; the reverse query ("who can...") is a first-class tab |
| **Oso "Tour of Polar"** | 19 **guided explorations** (RBAC, ReBAC, ABAC); split pane: editable policy + editable facts + live decision | Guided scenarios teach faster than a blank editor |

**Playground properties worth copying (ranked by value per cost):**
1. Starts populated with a runnable, meaningful scenario (no blank state).
2. Inputs separated from the policy (subject, resource, action, fixtures).
3. Every answer carries its explanation with real values.
4. Inline, specific errors on bad input.
5. Shareable permalink (state in the URL).
6. A scenario gallery / guided tour.
7. Assertions table (expected outcomes, pass/fail).
8. Reverse query ("who can see this?").
9. Visual graph trace.

Cerbos and OpenFGA also gate parts of their playground behind a hosted product (accounts, stores). That is a cost Qadi's static site should not copy.

---

## 2. Qadi's real capability map (what the site is allowed to say)

Source: `packages/core/src/index.ts`, `landing-content.js`, `README.md`, docs tree. Nothing below is aspirational.

| Site-facing claim | Real export / package | Notes for copy |
|-------------------|----------------------|----------------|
| One policy guards an API route, gates a React component, filters a list, becomes a SQL `WHERE` | `enforce`/`guard`, `@qadi/http`, `@qadi/react` `Can`, `filter`, `toPredicate` + `@qadi/predicate-sql` / `-prisma` | README's own pitch; strongest **reader-problem** line (access rules duplicated across handler, UI and query) |
| A decision is a value with a trace | `decide`, `Decision` (`Allow`/`Deny`), `renderTrace`, `foldTrace`, `explain`, `renderExplanation`, `diffTraces` | `diffTraces` (compare two decisions) has no counterpart in the playgrounds above |
| Fail-closed | `AttributeResolverNone`, `RelationshipResolverNever`, `EvaluationServicesNone`, `DecisionHistoryUnknown` | Landing: "An unwired resolver denies" |
| Failure is not denial | `AccessDenied` vs `AttributeResolveError`, `classifyEnforcementError`, `errorCode`, `ERROR_CODES`, `toAccessDeniedPublic` | Base for the error-handling guide |
| Policies are data | `toJson`/`fromJson`, `toJsonValue`/`fromJsonValue`, `untrustedDecoder`, `MAX_DECODE_DEPTH`, `definePolicies` (typed `name#hash` refs) | **Roles are not in the policy JSON** (`hasRole` carries a `RoleName`; `role({...})` DAG is code). The persisting guide must say so |
| Field-level projection | `enforceProjected`, `filterProjected`, `project`, `VisibleFields` | |
| Obligations | `obliged`, `obligation`, `UndischargedObligation`, `ObligationHandler` | |
| Rule tables | `rules`, `denyWhen`, `permitWhen` | |
| Security labels | `dominates`/`join`/`meet`, `labeled` | |
| History / signatures | `hasActed`, `hasNotActed`, `hasSignature`, `DecisionHistory`, `SignatureHistory` | Signature capture is trust-on-presence, said plainly |
| Reverse query | `decideSubjects`, `filterSubjects`, `decideSubjectsStream` | |
| Streams | `filterStream`, `filterStreamProjected` | |
| Batch | `decideEach`, `filter` | Relevant to performance guide |
| Caching | `DecisionCache`, `decisionCacheLayer`, `decisionCacheLookupsTotal` | Keyed on `canonicalKey` (v1.13) |
| Port hardening | `attributeResolverBounded/Retrying/TimingOut` (and the other four ports) | Performance + error-handling guides |
| Observability | `makeDecisionLog`, `DecisionSink`, spans, `decisionsTotal` etc., `@qadi/devtools` | |
| Deterministic tests | `@qadi/testing`: `QadiTestLayer`, `CollectingTracer`, `IsolatedMetrics`, `Fixtures`, `SeededFixtures` | |
| No Effect knowledge needed | `@qadi/promise` `makeQadi(layer)` -> `check`/`decide`/`assert`; denial resolves, failure rejects | **`effect` is still a required peer dependency** for Promise users (README). "No Effect required" must not imply "no `effect` install" |
| Server-render decisions | `@qadi/react` hydration; `@qadi/effect-ui`; `decisionsRoute` / `POST /qadi/decisions` | Presentation, never enforcement (AGENTS.md 13a) |
| Audit | `@qadi/audit`: trail, staging, circuit breaker, retention/purge, e-signature capture; 92% mutation score; INV-QD-051..055 | **Not** a certification; no "compliant" wording anywhere |

**Candidate "when not to use Qadi" rows, all derivable from the repo (state them, do not soften):**

| Situation | Honest answer | Basis |
|-----------|---------------|-------|
| Services in other languages need the same decisions | Not Qadi alone; a language-neutral PDP (OPA, Cerbos) fits better. `@qadi/http` can serve decisions, but the evaluator is TypeScript | Library, in-process |
| Billions of relationship tuples, Zanzibar-scale ReBAC | Use SpiceDB/OpenFGA as the store behind `RelationshipResolver`; this is composition, not either/or | `modelsWiring` lists "Zanzibar stores" under needs-wiring |
| You need a policy admin UI / central hot-reload across a fleet | Not provided; policies are JSON you store yourself | No admin product in the 10 packages (verify before publishing) |
| You need a stable, frozen API today | Pre-1.0 with breaking minors (v1.12 shipped four) | PRODUCT.md: must not imply stability |
| Simple role checks in a non-Effect codebase | A small library or plain checks may be enough | Honest; CASL is the usual pick (LOW: verify) |
| You need a certified / validated compliance product | Qadi assembles parts; you validate | `compliance.astro` section 03 |
| Attribute-based encryption, macaroons/UCAN chains, administrative RBAC, Clark-Wilson, IFC, object capabilities | Out of scope by decision | `modelsExcluded` |

---

## 3. Feature Landscape

### Table Stakes (a credible authorization-library site has these; absence is penalised)

| Feature | Why expected | Complexity | Notes / Qadi state |
|---------|--------------|------------|--------------------|
| Hero that states the job in the reader's terms + install command + "Get started" primary CTA | Effect, Zod, tRPC all do it; the review's top finding | LOW | Rewrite copy in `index.astro` hero; pure content. Lead line should be the README pitch (one policy -> route, UI, SQL). Keep `h1` LCP behaviour |
| Reader-problem section first | Oso/Cerbos lead with the buyer's pain; Qadi's section 01 is its own predecessor bug | LOW | Move the "drift" demo later (it is real proof for "why one Schema"), lead with "access rules in three places that disagree" |
| **Runnable** quickstart: copy, paste, see output in under 5 minutes | OpenFGA ships a Docker one-liner; Effect has install block; Zod/tRPC have Quickstart | MEDIUM | Today's docs snippet uses `declare const loadDocument`, so it cannot run. Needs a real `loadDocument`, `Effect.runPromise`, printed result, Deny path. Must be a **compiled, packed-tarball-checked fence** (milestone gate). Provide an Effect tab and a `@qadi/promise` tab (pnpm/npm/yarn/bun install tabs) |
| Requirements stated (Node >=22.12, TS, `effect@^4`, peer-dep rationale) | Zod's Requirements section | LOW | README already has the text |
| Full inventory of features, models, packages reachable in one click | Prisma/Drizzle/Zod all enumerate; "+N more" hides 11/14, 12/16, 6/9 | MEDIUM | Tension with the page-length finding. Resolve by **dedicated index pages** (`/features`, `/models`, packages index) with counts derived from `landing-content.js` arrays (`modelCount` pattern already exists), landing shows a curated set plus "All 14 features" link. Not by removing the "+N" but by making N a link |
| Ordered Concepts sidebar (learning order, not alphabetical) | tRPC/Zod orders by learning path | LOW | `autogenerate` sorts alphabetically; use `sidebar.order` frontmatter or explicit items in `astro.config.mjs` |
| Guides: error handling, multi-tenancy, performance/caching, persisting policies, testing, migration, FAQ | tRPC has Authorization, Error Handling, Caching, Migration, FAQ; CASL has a Cookbook | MEDIUM each | New `docs/guides/` section; every code fence compiled. See 3.1 for the capability each guide stands on |
| Example-app walkthrough | tRPC "Example Apps", Zod ecosystem | MEDIUM | Three real apps exist in `examples/` (`nextjs-newsroom`, `effect-ui-newsroom`, `http-advanced`). Excerpts must come from the files, not be copied (see 3.2) |
| Comparison with the real alternatives (CASL, Casbin, OPA, Cerbos, Oso, SpiceDB/OpenFGA) + "when not to use" | TanStack Query matrix; Cerbos decision briefs; a developer's first question is "why not CASL?" | MEDIUM | Content work plus verification of every competitor cell. Date-stamped, linked, tri-state, footnoted, invites corrections |
| Status / stability honesty (pre-1.0, version, "docs track main" banner) | Zod banner; PRODUCT.md principle 3 | LOW | Banner via Starlight `banner` or `Banner` override; version string derived from a package manifest at build, never typed |
| Link integrity, derived counts, no false claims | The "Truth" theme; every competitor with a stale number loses trust | MEDIUM | Gates: built-site link checker, landing API-name check, derived-count check. **These precede new copy** |
| Docs prose free of internal ids | Review finding | MEDIUM | 90 inline id lines; move ids to a per-page "Specification" footer link or drop |
| Search, copy button, edit-on-GitHub, favicon, og:image | Baseline | LOW | Starlight supplies search (Pagefind), copy, edit link; favicon/og are listed UI/UX fixes |
| Honest social proof substitute | No logos/testimonials allowed | LOW | A measured-evidence strip near the hero (coverage, mutation, gates, zero cycles) already exists in section 09 "proof"; promote, derive from sources |

### 3.1 Guides: capability each one stands on (so none invents anything)

| Guide | Stands on | Honest caveat to include |
|-------|-----------|--------------------------|
| Error handling | `AccessDenied`, `AttributeResolveError`, `classifyEnforcementError`, `errorCode`, `toAccessDeniedPublic`, `Effect.catchTag` array form, `@qadi/http` status mapping, promise "denial resolves, failure rejects" | Never convert a resolver outage into a deny |
| Multi-tenancy | `hasAttribute`/`hasResourceAttribute`, attribute resolver, `toPredicate` -> `WHERE tenant_id = $1`, `DecisionCache` keyed on subject | "Tenant hierarchies" is listed under **needs wiring**, so the guide is a pattern, not a built-in |
| Performance and caching | `DecisionCache`, `decisionCacheLayer`, `allOf` short-circuit, `decideEach`/`filter`, `filterStream`, port `Bounded/Retrying/TimingOut`, query-side `toPredicate` | Publish **no number without command + hardware + date** (AGENTS.md notes throughput moves ~30% between runs) |
| Persisting policies | `toJson`/`fromJson`, `definePolicies`, `untrustedDecoder`, `PolicyDecodeTooDeep`, `WIRE_VERSION` | Roles are code, not data |
| Testing | `@qadi/testing`, `TestClock`, `EvaluationId`, fixtures, `CollectingTracer` | |
| Migration | From hand-rolled: wrap one route with `enforce`, grow. From CASL: map `can(action, subject)` to `hasPermission`, conditions to matchers, `accessibleBy` to `toPredicate`. From OPA: policy language differs (JSON data vs Rego); say what does not map | CASL/OPA specifics are **LOW** until read from their docs by the author |
| FAQ | Authz vs authn (subject comes from you); do I need Effect (peer dep yes, Effect knowledge no); production-ready (pre-1.0); scale; licence MIT | Bundle size only if measured by a gate |

### 3.2 Example-app walkthrough: which app

Recommend **`examples/nextjs-newsroom`** for the general-developer audience: a README "What is where" table already exists, six policies chosen for coverage, server Effect API + React client + devtools dock, and it is the one the README already treats as the SSR/hydration evidence. **Do not** make `effect-ui-newsroom` the primary walkthrough: Effect UI is `@stability unstable` and pinned `~4.2.0`, so a walkthrough on it is the most likely to rot. `http-advanced` (api/client/server, three files) is the best candidate for the quickstart's "next step". Pull excerpts from the real files at build time (`?raw` import or a Starlight file-include; confirm Vite `server.fs.allow` reaches `examples/` from `apps/website`, MEDIUM) so the page cannot drift.

### Differentiators (where Qadi competes; each is real and visible)

| Feature | Value proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **Live in-browser playground** (edit policy JSON + subject + resource, see decision, trace, visible fields) | Only Cerbos, OPA, OpenFGA and Oso do; none for an embedded TS library. Makes "policies are data" tangible and doubles as the always-runnable quickstart | **HIGH** | See 3.3 for the scoping that keeps it MEDIUM-HIGH |
| **One policy, three surfaces** shown side by side (route guard, `<Can>`, SQL `WHERE`) | The reader's actual problem; competitors show one surface | MEDIUM | Static, derived from a compiled fixture. Can be the hero's right-hand panel instead of the typing animation |
| **Explanation with real values + `diffTraces`** ("what changed when I edited the policy") | Cerbos's trace is its playground's best feature; Qadi can add a *diff* | MEDIUM (in playground, phase 2) | `diffTraces`, `flipped`, `TraceDifference` exported |
| **Reverse query** ("who can see this?") tab | OpenFGA's second query form; Qadi has `decideSubjects` | MEDIUM | Needs a subject list input; post-MVP |
| **"Compile to SQL" tab** (`toPredicate` -> `WHERE ...`) | Unique wow: the same policy becomes a query | MEDIUM | Pulls `@qadi/predicate-sql` into the playground bundle; post-MVP |
| **Measured evidence strip, derived at build** | Replaces logos; Permit.io/Drizzle precedent | LOW-MEDIUM | Derived-count gate prevents the 95/90/24 numbers drifting (PRODUCT.md already cites them) |
| **Compliance table: Part 11 control -> Qadi provides / you provide** | The honest answer GxP evaluators want; no competitor has it | MEDIUM | Content + verification. Each "provides" row must name a wired export or invariant; "you provide" rows are explicit (validation, authentication, secure storage, procedures). **Never** the words compliant/validated/certified. Rows to consider: 11.10(a) validation, (c)/(b) record retention and copies, (d) limiting access, (e) audit trail, (g) authority checks, 11.50 signature manifestation, 11.70 record linking, 11.200 e-signature components. Section titles are from the regulation (HIGH from memory, re-check eCFR); mapping must be read from `compliance.astro` and `docs/packages/audit/*`. `INV-QD-054` detects sequence gaps/duplicates, which is **not** tamper-evidence, so do not imply a hash chain |
| **Real-code walkthrough, excerpted from the example** | Truth principle applied to docs | MEDIUM | Same as 3.2 |
| **"Docs track main" banner + version derived from manifests** | Pre-1.0 honesty | LOW | |
| Scenario gallery ("tour") in the playground | Oso's Tour of Polar | MEDIUM | 4-6 presets are enough; reuse the two landing `arch` traces as presets 1-2 |

### 3.3 Playground scoping (the one HIGH-complexity item)

**Recommended shape: edit data, not TypeScript.**

- **Editable panes:** policy as JSON (the real `fromJson` codec produces the inline errors), subject (roles chosen from a preset role DAG + attributes JSON), resource + action JSON, optional port fixtures (`attributeResolverFromRecord` etc.).
- **Output:** `Allow`/`Deny` card with visible fields, `renderTrace` tree, `explain`/`renderExplanation` prose.
- **State in the URL hash** for share links (static site, no backend).
- **It must run the real `@qadi/core` build** (the version shown in the UI, derived from the manifest), never a re-implementation: a second evaluator would violate "one definition per concept" and the brand's truth rule.
- **Loaded only on its own page**, as a lazy island. `effect` + `@qadi/core` in a browser bundle is not free, and the review already flagged page length; bundle size is **unmeasured** here, so measure in the phase's first plan. The package is runtime-agnostic (no Node built-ins in `packages/*/src`, gate `no-node-builtin-import`), so a browser build is plausible (MEDIUM; spike it).
- **Editor:** a plain `<textarea>` with the codec's errors is enough for v1; CodeMirror 6 only if a spike shows a clear gain. PRODUCT.md calls a Monaco-style demo "future work", so this edits the brand doc (see dependencies).
- **Existing machinery to reuse:** `@qadi/devtools` already ships a headless `makeSimulationSession` and `SimulationForm` (what-if on a policy). Check whether the playground can consume its model rather than rebuild one; that is the cheapest route to subject/resource form validation. It is React-dock oriented, so verify that the headless model is importable without React before committing (MEDIUM).

| Playground tier | Contents | Complexity |
|-----------------|----------|-----------|
| **v1 (MVP)** | JSON policy + subject + resource panes, decision + trace + explanation, 4-6 presets, URL-hash share, version label | HIGH (bundle + browser build) but bounded |
| v1.x | Assertions table (expected Allow/Deny rows; mirrors `@qadi/testing`), `diffTraces` view on edit | MEDIUM |
| v2 | Reverse-query tab, SQL tab, port-fixture editor (relationship edges, history events) | MEDIUM each |

### Anti-Features (do not build; or build only in the stated shape)

| Feature | Why requested | Why problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Playground that executes **user-written TypeScript** | "Show the real builder API" | Needs an in-browser compiler/bundler, sandbox risk, large payload, slow start | Edit JSON policy; show the equivalent builder code as read-only text per preset |
| A separate, simplified evaluator for the playground | Smaller bundle | Second definition of evaluation; exactly the defect class Qadi was rewritten to remove | Ship the real build, lazy-loaded on one page |
| Accounts, saved playgrounds, server-side run | Cerbos/FGA have stores | Backend, privacy, ops; site is static | URL-hash state |
| Testimonials, customer logos, "trusted by", star counts as proof | Standard hero furniture | None exist (PRODUCT.md); fabricating is a brand breach | Measured, derived evidence strip |
| Any benchmark number without command, hardware, date | Permit.io/Drizzle publish them | Throughput varies ~30% run to run (AGENTS.md 5a); stale numbers are false claims | Publish method first; derive number in a gate or omit |
| "Compliant / validated / certified / GxP-ready" wording anywhere | Compliance table invites it | PRODUCT.md hard rule | "Provides / you provide" phrasing, evidence by invariant id |
| Unqualified "the only Effect-native authorization library" | README says none existed | Absence is unverifiable | "Built for Effect" unless a search proves "only" |
| A comparison that ranks Qadi first on every row, or that shows competitor cells unverified | Marketing instinct | Reads as propaganda; stale cells are false claims | Architecture categories, tri-state, footnotes, "choose X when", date stamp |
| Putting all 14 features / 28 models / 9 packages inline on the landing page | Fixes "hidden" finding | Re-creates the page-length finding | Index pages + derived "All N" links |
| A "decisions allow" demo that implies enforcement | Playground/hero convenience | `@qadi/effect-ui` rule: a decisions allow is presentation, never enforcement | Label playground output "evaluation", and say enforcement happens on the server |
| Monaco editor on the landing page | Looks impressive | Weight, LCP; PRODUCT.md defers it | Playground page only, plain textarea first |
| Versioned docs trees (0.12 / main) | Zod-like polish | Doubles content to maintain pre-1.0 | One tree + "docs track main" banner + upgrading page |
| AI "generate a policy" button | Trend (Oso, Permit.io are agent-led) | Generates policies nobody can vouch for in an authorization product | Presets + migration guides. (An `llms.txt` is a separate, cheap, optional item) |
| Pricing / "Book a demo" CTAs | Cerbos/Oso | There is no product to sell | "Get started", "Read the docs", "Open the playground" |

---

## 4. Feature Dependencies

```
Gates (link checker, landing API-name check, derived counts)
    └──precede──> every new claim: hero rewrite, comparison, compliance table, guides

landing-content.js arrays (features, modelsShipped/Wiring/Excluded, packages, pageSections)
    ├──feeds──> landing sections (index.astro) and scroll-spy (landing.js, pageSections)
    ├──feeds──> new /features, /models, packages index pages
    └──must be extended──> to include @qadi/effect-ui and the Promise path (hidden/absent today)

Runnable quickstart (compiled fence, gate 14 packed-tarball sandbox)
    ├──requires──> "docs vs npm" check (milestone) so the fence is verified against 0.12.0, not main
    ├──enables──> Hero "Get started" CTA (CTA needs a destination that works)
    └──enhances──> Playground (quickstart links "try it live"; presets = quickstart scenarios)

Playground
    ├──requires──> browser bundle spike (effect + @qadi/core) and a real-codec policy JSON
    ├──requires──> PRODUCT.md edit (it currently says no live evaluator exists)
    ├──enhances──> Hero (replace or sit beside the typing animation), Concepts pages ("open in playground")
    └──independent of──> v1.16 (new page), so it can run before the docs-content phase

Example walkthrough ──requires──> pinned example commit/tag + build-time excerpting
Guides ──require──> v1.16 merge (plan 120-14 `sourceFromStream`, 0.13 upgrade notes touch the same pages) ──> docs-content phase LAST (per PROJECT.md)
Ordered Concepts sidebar ──touches──> astro.config.mjs only (low conflict with v1.16)
De-spec the docs (strip ADR/INV ids) ──touches──> same pages as v1.16 ──> docs-content phase
Comparison + when-not-to-use ──requires──> verified competitor facts; cross-links to Migration guide
Compliance table ──requires──> reading compliance.astro + packages/audit docs; ──cross-links──> compliance "what you still bring"
"Docs track main" banner ──requires──> version derived from manifests (same mechanism as derived counts)
```

### Dependency notes

- **Gates before copy.** Every target feature adds numbers or API names. If the derived-count and API-name gates land after the hero rewrite, the rewrite is unchecked at the moment it is most likely to be wrong.
- **CTA needs a destination.** "Get started" pointing at today's non-runnable docs page repeats the review's finding in a new place.
- **Playground vs hero animation.** The hero animation (`lines`/`stepInfo`/`arch` data) already shows an Allow/Deny trace for `editor` vs `anonymous`. Those two datasets are the natural playground presets 1 and 2, and they are hand-typed strings today: a playground would make them derivable from real evaluation, which retires a source of drift.
- **Page-length vs visibility conflict** (section 3, table stakes) is the one real tension between target features; the roadmap should record the index-page resolution explicitly.
- **PRODUCT.md conflicts.** It states "no live in-browser policy evaluator exists yet" and "nine public packages" (there are ten, with `@qadi/effect-ui`) and `0.12.0` (re-verify against npm). Updating it is part of the milestone, not a side effect.

---

## 5. MVP Definition

### Launch With (v1.17 core)

- [ ] Gates first: derived counts, landing API-name check, built-site link checker (everything else adds claims)
- [ ] Outcome-led hero + install + "Get started" primary CTA + reader-problem as section 01 (lead with the one-policy-three-surfaces pitch)
- [ ] Runnable quickstart, Effect and Promise tabs, compiled against the packed tarballs
- [ ] Features, models, packages: full visibility through index pages with derived counts; `@qadi/effect-ui` and the Promise path on the page
- [ ] Wider comparison (categories, tri-state, date-stamped) + "when not to use"
- [ ] Compliance "provides / you provide" table
- [ ] Playground v1 (JSON policy, subject, resource, decision, trace, presets, URL share)
- [ ] Ordered Concepts sidebar; "docs track main" banner; ids out of prose
- [ ] Guides (error handling, multi-tenancy, performance/caching, persisting policies, testing, migration, FAQ) and example walkthrough, after v1.16 merges

### Add After Validation (v1.17.x)

- [ ] Playground assertions table and `diffTraces` view: trigger, evidence people use the playground
- [ ] Reverse-query and SQL tabs: trigger, v1 stable
- [ ] `llms.txt` / agent-friendly docs: cheap, optional; MEDIUM value (Effect, tRPC, Drizzle all have one)

### Future Consideration

- [ ] Port-fixture editor (relationship edges, history events) in the playground: only if scenarios need ReBAC/history demos
- [ ] Visual graph trace: only if text trace proves hard to read
- [ ] Versioned docs: only at 1.0

---

## 6. Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Gates (derived counts, API names, links) | HIGH (trust) | MEDIUM | P1 |
| Outcome-led hero + Get started + problem-first 01 | HIGH | LOW | P1 |
| Runnable quickstart (Effect + Promise) | HIGH | MEDIUM | P1 |
| Full feature/model/package visibility (index pages) | HIGH | MEDIUM | P1 |
| Comparison + when not to use | HIGH | MEDIUM | P1 |
| Playground v1 | HIGH | HIGH | P1 |
| Compliance provides/you-provide table | MEDIUM-HIGH (niche, decisive for it) | MEDIUM | P1 |
| Ordered Concepts sidebar | MEDIUM | LOW | P1 |
| Docs track main banner | MEDIUM | LOW | P1 |
| De-spec docs prose | MEDIUM | MEDIUM | P2 |
| Guides (7) | HIGH | MEDIUM each (HIGH total) | P1 (last phase) |
| Example walkthrough | MEDIUM-HIGH | MEDIUM | P1 (last phase) |
| Playground assertions + diff | MEDIUM | MEDIUM | P2 |
| Reverse-query / SQL tabs | MEDIUM | MEDIUM | P2 |
| `llms.txt` | LOW-MEDIUM | LOW | P3 |
| Scroll-spy, hero readability, page length, Arabic wordmark, fonts, header, favicon, og:image | MEDIUM | LOW each | P2 (polish, bundle with landing phase) |

---

## 7. Competitor Feature Analysis

| Feature | Closest competitors | Their approach | Qadi's approach |
|---------|--------------------|----------------|-----------------|
| Hero | Effect, tRPC, Zod | Outcome noun phrase + install + docs CTA | One policy, three surfaces; install pill; "Get started" first |
| Social proof | Cerbos, OpenFGA, Oso, Effect | Logos, named quotes, CNCF badge | Derived measured evidence; no logos; pre-1.0 status stated |
| Playground | Cerbos Hub, OPA, Auth0 FGA, Tour of Polar | Hosted or product-tied; policy + inputs + trace/coverage; share link | Static, in-browser, real evaluator, JSON policy, trace + `renderExplanation`, URL-hash share |
| Comparison | TanStack Query, Cerbos | Matrix with footnotes / vendor decision briefs | Category-first, tri-state matrix, date-stamped, losses included |
| Fit guidance | Prisma ("Should you use...") | Separate page | "When not to use Qadi" section + FAQ |
| Docs spine | tRPC, Zod | Quickstart, concepts, usage, authorization, errors, caching, migration, FAQ, examples | Same spine; ids moved out of prose; every fence compiled |
| Migration | Zod (v3->v4), tRPC (v10->v11) | Version migration | Migration **from** hand-rolled / CASL / OPA, plus existing 0.x `upgrading.md` |
| Perf claims | Permit.io, Drizzle | Latency/benchmark with hardware | Only with method; otherwise none |
| Compliance mapping | none found | Compliance badges (SOC 2, HIPAA) as attestations | Control-by-control provides / you provide, no certification wording |

---

## 8. Open questions for the roadmap

1. **Playground bundle size and browser build** (HIGH risk, unmeasured). First plan of that phase should be a spike: bundle `effect` + `@qadi/core` for the browser, report KB (gzip) and cold-start. If unacceptable, fallback is a pre-computed scenario viewer (static traces generated at build by the real evaluator) with no free editing; that still beats nothing and still reads from the real build.
2. **Is `@qadi/devtools`' headless simulation model importable without React?** Decides whether the playground reuses it.
3. **Competitor facts** (CASL, Casbin, Cedar, OPA, Cerbos, Oso, SpiceDB, OpenFGA, Permit.io): need a verification pass the day the comparison ships; Oso's open-source status in particular has changed over time (LOW; verify).
4. **Does `docs/index.md` + landing quickstart currently compile as written?** The review says some landing samples are wrong; the API-name gate will say.
5. **Page-length tension**: confirm the index-page resolution with the owner or record it as decided.
6. **v1.16 overlap**: which docs pages 120-14 touches; the docs-content phase must start after that merge.

## Sources

- Read in repo (HIGH): `/Users/mohammadalmechkor/Projects/Perso/qadi-website/.planning/PROJECT.md` (v1.17 section), `apps/website/PRODUCT.md`, `apps/website/src/data/landing-content.js`, `apps/website/src/pages/index.astro`, `apps/website/src/pages/compliance.astro`, `apps/website/astro.config.mjs`, `packages/core/src/index.ts`, `packages/testing/src/index.ts`, `README.md`, `apps/website/src/content/docs/docs/**`, `examples/*/README.md`, `AGENTS.md`.
- Fetched 2026-12-05 (MEDIUM-HIGH): effect.website, trpc.io, zod.dev, orm.drizzle.team, openfga.dev, cerbos.dev, osohq.com, permit.io, tanstack.com/query comparison, prisma.io "Why Prisma", osohq.com "A Tour of Polar", docs.fga.dev playground.
- Search results (MEDIUM): docs.cerbos.dev/cerbos-hub/playground and Cerbos blog (traces), openpolicyagent.org playground/blog (publish, coverage, lint), openfga README (local playground), github.com/stalniy/casl README (via snippets), cerbos.dev/cerbos-vs-openfga and third-party comparisons (vendor-authored).
- Not obtained: casl.js.org page bodies (JS-rendered), Casbin and Cedar sites, Oso current OSS status. Treated as LOW.

---
*Feature research for: Qadi website v1.17 (Value and Truth)*
*Researched: 2026-12-05*
