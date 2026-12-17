# Feature Landscape

**Domain:** Authorization/policy devtools and debuggers (dock, CLI, MCP) for an Effect v4 authorization library
**Milestone:** v1.16 Devtools Enhancement (replaces the v1.15 file)
**Researched:** 2026-12-04
**Overall confidence:** MEDIUM-HIGH. Scope and Qadi-side dependencies are HIGH (read from `.planning/devtools-enhancement/index.html`, which already holds a four-agent benchmark, and the source tree). Comparable-tool behaviour is HIGH where cited to vendor docs found this session (OPA explain modes, OpenFGA `fga model test`, Cerbos matrix/tests, Access Analyzer `CheckNoNewAccess`, MCP annotations) and MEDIUM where it rests on the report or prior knowledge (Oso Explain, SpiceDB `zed --explain`/Watch, Redux/TanStack/Apollo devtools). Note: the `research-plan` cache seam was not run; sources were read directly.

Only the NEW v1.16 features are covered. Already built and out of scope here: log/timeline with pairing, inspector, policy explorer, role viewer, simulator (what-if, edits, remedies, replay, capture), lens inside the React tab, services, hydration, diagnostics.

---

## How the comparable tools actually behave

What each reference tool does, reduced to the behaviour that matters for a Qadi requirement.

| Tool | Behaviour worth copying | Behaviour to NOT copy | Feeds |
|------|------------------------|-----------------------|-------|
| **OPA** (`opa eval --explain=notes\|fails\|full\|debug`, decision logs, `--coverage`) | Explain has levels: the default is a filtered view (`fails`/`notes`), `full` is raw. Decision logs carry decision id, revision, and `erased`/`masked` lists (what was withheld is itself recorded). Coverage is a per-rule/line report from a test or eval run. | `full` traces are a dump of every query step, unreadable without expertise. Explain output adds little on hard errors (HTTP path drops it). A trace is opt-in per request, not a standing view. | N2, N3, N8, N14 |
| **Cerbos** (playground, `cerbos compile` tests, Hub effect matrix) | Tests are declarative suites with a `--test-filter` (suite/principal/resource); failing tests show a **side-by-side expected-vs-actual diff**; `--verbose` prints the evaluation of expressions; output `tree\|list\|json`. Matrix is a **Source/Matrix toggle** of resource-action x role cells, marks **conditional** outcomes, and flags cells a wildcard rule reaches. Playground engine settings can mirror production. | The playground matrix is policy-static (conditional cells stay "conditional"); it does not say who, concretely. | N9, N5, N6 |
| **Oso** (Explain, Dev MCP) | Explain lists every way a check could succeed, not just the one that ran. | Oso's explain is tied to its own Polar engine. | N2, N16 |
| **AWS IAM Policy Simulator** | Principal mode: pick a principal, pick actions/resources, get a grid of allowed/denied with the **matching statement**. Condition-context fields are filled by hand. | The grid is hand-driven; no link to what really happened in production. | N9, N11 |
| **AWS Access Analyzer `CheckNoNewAccess`** | A **binary PASS/FAIL** gate comparing an updated policy to a reference policy: "does the draft allow anything the reference did not?" Runs in CI before deploy; also offered in the console editor. Uses reasoning, not log sampling. Known limit: some condition keys cannot be compared. | Pay-per-check, reasoning engine behind an API; no explanation of *which subjects* gain access. | N6, N7 |
| **OpenFGA** (`fga model test`, `.fga.yaml`, playground) | A single store file holds model + tuples + `tests` with three assertion kinds: `check`, `list_objects`, `list_users`. Assertions are `relation: expected-bool`. The same file runs in CI and in the playground. | Tuples are hand-authored; no capture-from-live. | N4, N5, N10 |
| **SpiceDB** (`zed check --explain`, `zed validate`, Watch, lookup_subjects) | `--explain` prints the resolution tree **with timings and cache-hit marks** per sub-check. `validate` runs assertions + expected relations from a schema file. `LookupSubjects` answers "who can". Watch streams changes. | Explain tree can be enormous on deep graphs; no default pruning. | N3, N4, N10 |
| **Redux DevTools** | Action log with **jump** (time-travel), **diff** tab between two states, import/export of a session, persist across reload, and a **dispatcher** to fire actions. | Time-travel means re-running reducers; for decisions, "jump" must mean "show the recorded answer", never re-evaluate live. | N13, N4, N12 |
| **TanStack Query Devtools** | One-click **trigger loading / trigger error** per query, a status strip, a floating pill that opens a panel, position/resizable shell, a production build that tree-shakes to nothing. | Fault triggers act on the real cache with no reset ledger. | N12, presets |
| **React DevTools** | Highlight-updates outline on components that re-render; pick-element gesture; works as an overlay from the page. | | N1 |
| **Effect DevTools** | Spans/metrics inspector in a separate tool (tracer layer pushing to a server); trace id is the join key. | A second tool the user must run; no policy semantics. | N3, N17 |
| **MCP servers (observability class)** | Read-only tools declare `readOnlyHint: true`/`destructiveHint: false` and an output schema. Hints are **UX, not security**: access control and redaction must be enforced by the server itself. Keep reads and writes in separate tools. Audit-trail the tool calls. | Free-form "dump record" tools; one tool that mixes read and write. | N16 |

---

## Table Stakes

Missing any of these and a policy author calls the milestone incomplete. Each row is a user-facing, testable behaviour.

| Feature | Why expected (comparable-tool evidence) | Complexity | Dependencies on existing Qadi |
|---------|------------------------------------------|------------|-------------------------------|
| **Records carry ids + policy ref (N14 core).** decision id, trace id, span id, `name#hash` policy ref on every record; "what was erased" listed; raw JSON copy; dropped-count shown | OPA decision logs (id, revision, erased/masked). Everything else keys off these, and no join (trace, test export, replay, Effect DevTools) works without them | Med | `DecisionSink` `SinkRecord`/`SinkCodec` (Schema.TaggedError budget applies), `definePolicies`/`PolicyRef` from v1.15, `EvaluationSpan.ts` (span-key budget) |
| **Redaction declared once, applied before any sink** | OPA erase/mask; Cerbos masking at the PDP. A devtools that can leak a subject's attributes cannot be turned on in a shared environment | Med | Log/sink path; `qadi.reason` already leaks on span events (confirmed at `Debug`) and must be closed first |
| **Why-not view (N2)** for any Deny: every branch that could have allowed, each pass/fail, closest path first with one-line summary, "not evaluated" for short-circuited branches | Oso Explain; OPA `explain=fails` is the filtered-negative view; Cerbos verbose trace. "Why was I denied" is the single most-asked authz question | Med | `explain()`/`Explanation.ts` tree, `Remedies` (links to "what would make it allow"), existing `inspect`/`describeTracePath`. A pure ranking function, no second evaluator |
| **Per-decision trace: port-call waterfall with timing + cache/skip badges (N3)** | `zed check --explain` timings and cache marks; Effect DevTools spans | Med | Phase-1 correlation (`collectPortCalls` grouped by parent span id), spans deterministic under `TestClock` |
| **Permissions matrix (N9)** for one resource: subject/role rows x action/policy columns, cell = Allow/Deny/Allow-with-obligation, click a cell to open its explanation; fields x subjects toggle | Cerbos effect matrix; AWS simulator grid. A matrix is the standard policy-review artifact | Med-High (cell fan-out, field lattice) | `decideEach` (core), `SimulationSession`, field lattice (`FieldLattice`), obligations. Rows from subjects seen in log + added fixtures |
| **Who can (N10)** for policy + resource: allowed subjects/roles each with the granting path, denied with closest path | SpiceDB `LookupSubjects`; OpenFGA `list_users` | Med | `decideSubjects` (core, exists), explanation per answer. Over snapshot/fixtures by default; live ports opt-in (many reads) |
| **Semantic policy diff with a "New access" panel (N6)**: loaded vs draft or two catalog revisions; structural tree diff; widening vs narrowing listed separately; subjects affected | Access Analyzer `CheckNoNewAccess` (binary gate), Cerbos expected-vs-actual diff | High | `Edits` weakening sweep, `FieldLattice` order, catalog `name#hash` revisions. Must NOT add new judgement logic (report decision) |
| **Impact replay of a draft (N7)**: re-run recorded decisions for the policy against the draft using captured port answers; list only the flips, with %changed; two explain trees side by side; non-replayable (redacted answers) counted, never guessed | Styra DAS log replay; OPA decision-log replay. Answers "what changes if I ship this" with production evidence rather than reasoning | High | `Capture`, `Replay`, `Simulation*`, phase-1 port-call correlation; chunked, cancellable work in the model off the paint path |
| **Pinned checks with expectations (N4)**: pin from log/simulator/lens; live badge allowed/denied/failed/invalid; expect toggle -> assertion; tally `12 ok 1 fail`; persists per origin; re-run on policy edit/subject switch/hydration; only pins that reference an edited policy re-run | OpenFGA/SpiceDB assertions; SpiceDB Watch for the "keep re-checking" part | Med | `SimulationSession` (one run per pin), policy ref, debounce; persistence is host storage (see anti-features on server-side storage) |
| **Export as test (N5)**: "Copy as test" per row and per assertion; "Export pins" writes a suite; `@effect/vitest` case with `scriptedPort` fixtures from recorded answers; erased path becomes a typed placeholder | OpenFGA `.fga.yaml` same-file-in-CI, `zed validate`, Cerbos policy tests. Bridges "found in browser" to "kept in CI" | Med-High | `scriptedPort`/`PortReply` (core), correlated port answers, redaction, house-style output (`Effect.fn`, no casts) pinned by compiling the output in the devtools suite |
| **A bounded, keyboard-reachable dock**: collapsible/resizable, `tablist`, virtualized `grid` log, light/dark, live regions | TanStack pill + panel; any adopted devtools. Axe/keyboard is already in the milestone verification phase | Med | New island; Effect UI renderer spike with fixed criteria, React island fallback |
| **Two-line adoption** (`devtoolsServer`, `QadiDevtools`/`mountDevtools`) with production-safe default (off, on-demand behind devtools permission) | TanStack: production build tree-shakes to nothing. A devtools that needs fifteen wiring steps does not get adopted | Med | Existing `devtoolsRoutes`, SSE `/__decisions`, `@qadi/http` permission middleware; CORS on `devtoolsRoutes` |
| **Self-explaining states** ("no records because X is not wired; wire it like Y") | Every devtools has empty states, but wiring-diagnostic ones are rare. Direct cure for the stated "fifteen things wired correctly" problem | Low-Med | `Wiring`/`wiringReport`, `Diagnostics` |
| **`qadi tail <url>` and `qadi explain <decision-id>`** (CLI) | `opa eval --explain`, `zed check --explain`, `fga` CLI: terminal-first is the default for authz tools; CI/containers have no page | Med | New `@qadi/cli`; `effect/cli` exists in the installed `effect@4.2.0` (verified `node_modules/effect/dist/cli`); fetch-based SSE source; no `node:` imports in `packages/*/src` (only the published bin) |

---

## Differentiators

Things the benchmarked tools do not do, or do only for their own engine. These are where Qadi can be noticeably better, because Qadi already records the explanation tree and port answers with each decision.

| Feature | Value proposition | Complexity | Dependencies / notes |
|---------|-------------------|------------|----------------------|
| **Production-evidence replay of a draft (N7) combined with new-access diff (N6)** | Access Analyzer says "might allow new access" in the abstract; Styra replays logs but only against OPA. Qadi can say "47 recorded decisions would flip, and here is the one that goes Deny -> Allow" using the answers the ports gave at the time. | High | Needs phase-1 correlation, redaction-aware "not replayable" count. Replay is deterministic only because answers come from the record |
| **Deny trace links remedy ("what would make this allow") (N2 + Remedies)** | Oso/OPA show paths; none ranks them by fewest failing leaves and attaches a computed fix. | Low once N2 exists | Existing `Remedies` |
| **Timeline diff (N13)**: pick two log points, list every question whose verdict changed, both explanations | Redux's diff is of state; this is a diff of *decisions* across a role change or deploy. | Med | Pure model work grouped by question key; Effect UI host gets page "pause here" via `Controllable.pause`, React host gets diff only |
| **Coverage overlay + unused roles/permissions (N8)** | OPA coverage reports on test runs; this one is on a live session's recorded trees, shading policy-explorer nodes and listing roles that granted nothing. Honest labelling "this session only" is part of the feature. | Med | Explanation trees counted per node path; `RoleTree`, policy explorer |
| **View as, development-only (N11)** | AWS simulator principal mode, but the real page re-decides as the chosen subject and the lens outlines every guard whose verdict changed. Banner always on, nothing persisted, server enforcement ignores it. | Med | `@qadi/react` swaps the subject atom; `@qadi/effect-ui` dispatches `SetSubject` (args already redacted). Server impersonation route only in dev and permission-gated |
| **Force states and port faults (N12)** | TanStack error trigger, but aware of authz semantics: a failing port denies, and each guard's Pending/Rechecking/Failed rendering can be seen. Same `scriptedPort`/`PortReply` double the tests use. | Med | Live source only; faults listed in status strip with one-click reset; dev only |
| **Lens, finished (N1)** | React DevTools highlight, but colour-coded by verdict (allowed/denied/re-checking), with click-through to the decision and a re-ask flash that reveals components that over-ask. | Med | Gate registry contract in core (gate -> last decision id), pure `Lens` module; Effect UI marker is a `Mount` with paint |
| **Read-only MCP (N16)** hosted by `@qadi/cli`: `list_decisions`, `explain`, `why_not`, `check`, `who_can`, `simulate`, `diff_policy`, `run_assertions`, pins file as a resource | Oso and SpiceDB ship MCPs bound to their engines; here the agent sees exactly what the dock model shows, with redaction enforced at the boundary and each tool's output a `Schema`. | High (surface + security) | `effect/ai/McpServer` exists in the installed `effect@4.2.0` (verified); public dock model; redaction; separate read vs draft/write tools; development-server-only for drafts |
| **Effect DevTools / `MessageLog` joins (N17)** | Trace-id chip opens the same trace in Effect DevTools; Effect UI rows show "caused by" Command/message. Nobody else has a host-framework causal link. | Med | Phase-1 trace id; `MessageLog` observed via fanout only (closed to new kinds, never written); dev only |
| **`qadi devtools <url>` proxy/merge** | Serves the island locally, adds arbitrary headers (removes bearer/CORS problems), accepts several URLs for replicated servers. | Med | Fetch-based SSE source with headers and typed refusals |

---

## Anti-Features

Explicitly do not build. Each maps to something a comparable tool did or invited.

| Anti-feature | Why avoid | Do instead |
|--------------|-----------|------------|
| **A second evaluator for why-not, replay, diff, coverage** | The 2026-era defect class this library was rewritten to remove (two evaluation paths). Replay that re-evaluates differently from production lies silently. | Read the explanation tree and recorded answers; "Evaluate all branches" re-runs through the simulator with short-circuiting off |
| **Re-evaluating live on "time-travel jump"** (Redux-style) | A live re-run during a jump yields today's answer under yesterday's heading. | Jump shows the recorded record; page pause only where Effect UI's `Controllable.pause` exists |
| **Guessing redacted values in replay or exported tests** | A guessed value gives a confident wrong flip, or a test that passes for the wrong reason | Count "not replayable"; emit typed placeholders the developer fills in |
| **Treating MCP `readOnlyHint` as the security boundary** | Annotations are hints for clients, not enforcement | Server-side redaction and permission checks; no write tools in the read-only server; draft/fixture tools only against a dev server |
| **A free-form "dump record" MCP/CLI tool** | Bypasses redaction and schema | Each tool output is a `Schema`; records go through the same redaction as sinks |
| **View-as or fault injection in production** | Impersonation and forced faults are a privilege escalation and outage vector | Development only; impersonation route permission-gated; banner always on; enforcement never changes |
| **Coverage presented as production truth** | A session sample says nothing about what production does | Label session-scoped in the view itself |
| **Server-side storage for pins** | Needs a store, an auth model and a migration story for a devtools feature | Per-origin host storage + exportable pins file (which doubles as the MCP resource) |
| **Unfiltered `explain=full`-style dumps as the default** | OPA's own docs steer to `fails`/`notes`; raw traces are unreadable | Default to a ranked view (closest path first); raw is a toggle |
| **Pay-per-check / opaque reasoning engine for the diff** | Access Analyzer's model (cost, unsupported keys) does not fit a local dev tool | Reuse the weakening sweep and field lattice; state the comparison's limits in the view |
| **Dock markup in a library-specific renderer chosen by preference** | The Effect UI spike has fixed criteria; picking outside them contradicts the owner decision | Spike decides; React island is the pre-agreed fallback |
| **New `Effect.Service`/`static layer`/`any`/`switch` constructs to build these** | House rules (AGENTS.md); budgets are enforced in both directions | `Context.Service` + top-level layers, `Match`, `Effect.fn`; add budget rows deliberately |
| **Opening the `Schema.TaggedError` or other budgets without the paired table edit** | Gate fails both directions | Any new wire error is a reviewed edit to budget + AGENTS.md table together |

---

## Feature Dependencies

```
P1 Data plane (ids, trace/span ids, PolicyRef, correlated port calls, redaction, drop count, qadi.reason leak closed)
  -> N14 log safe to keep running
  -> N3 trace waterfall           (parent-span grouping)
  -> N5 export as test             (recorded answers -> scriptedPort fixtures)
  -> N7 impact replay              (captured answers)
  -> N17 Effect DevTools / MessageLog join (trace id)
  -> N1 lens finished              (gate -> decision id, via gate registry contract in core)

P2 Public dock model + gate registry contract (core) -> every UI feature and the CLI/MCP (same model)
P3 Island + presets (devtoolsServer / QadiDevtools / mountDevtools) -> all UI features
P4 Production loading behind devtools permission -> N14 (safe in shared envs), N11/N12 gating

N2 why-not        -> Remedies (exists)
N2 + N3           -> explain-tree badges (cached/skipped/short-circuited)
N4 pins           -> SimulationSession; N5 export pins; N16 run_assertions + pins resource; N8 (pinned checks count as coverage)
N6 diff           -> N7 replay (replay launches from the diff)
N7 replay         -> Capture/Replay (exists); redaction "not replayable"
N9 matrix         -> decideEach (core, v1.15); N10 who-can shares the explanation row component
N10 who can       -> decideSubjects (core, exists)
N11 view as       -> subject atom (@qadi/react) / SetSubject (@qadi/effect-ui); N1 lens (outline flipped guards)
N12 faults        -> scriptedPort/PortReply in the Live source; status strip
N13 timeline diff -> pairing + question keys (exists); Effect UI Controllable.pause (optional)
N15 CLI           -> fetch-based SSE source, typed refusals, effect/cli
N16 MCP           -> N15 (hosted by cli), N2/N3/N5/N6/N9/N10 content, redaction, effect/ai/McpServer
```

Ordering consequence: P1 (data plane) is the single gate for six features; build it first. N2 and N3 are cheap once P1 lands, and give the earliest visible value. N6 before N7. N4 before N5's "export pins". N15 before N16.

---

## Per-feature requirement seeds (for REQUIREMENTS.md)

Observable, testable statements. Complexity is relative to the other new features.

| ID | Testable behaviour | Complexity |
|----|--------------------|------------|
| N1 | Hovering a guard outlines it by verdict (allowed/denied/rechecking); click opens popover with verdict, top of explain tree, and "Open in inspector" that selects that decision; a re-deciding guard flashes. Works from any tab. | Med |
| N2 | For a Deny, inspector opens on Why-not; every AnyOf arm/rule/role grant listed pass/fail; closest path first with summary; a short-circuited branch says so and offers "Evaluate all branches". | Med |
| N3 | Trace tab shows evaluate span then port calls with duration, hit/miss, failure; Sequence toggle redraws same data; exact numbers under `TestClock`. | Med |
| N4 | Pin survives reload per origin; badge updates on policy edit; an edit re-runs only referencing pins; expectation turns a pin into assertion with tally. | Med |
| N5 | "Copy as test" output compiles under the devtools test suite, uses `scriptedPort`, contains no cast; erased path emitted as a typed placeholder. | Med-High |
| N6 | Draft vs loaded: widening and narrowing listed separately; each widening names the affected subjects; no new judgement code path (reuses weakening sweep and field lattice). | High |
| N7 | Replay lists only flips with %changed; not-replayable count shown; cancellable; chunked so it does not block paint. | High |
| N8 | Coverage toggle shades explorer nodes, hatches unreached, lists unused roles/permissions, states "this session". | Med |
| N9 | Cells Allow/Deny/Allow-with-obligation; click opens explanation; fields x subjects toggle; cells computed in batch via `decideEach`. | Med-High |
| N10 | Allowed subjects show granting path; denied show closest path; live-port mode is explicit opt-in. | Med |
| N11 | Guards re-decide as chosen subject; banner persistent; nothing persisted; refused outside development. | Med |
| N12 | Fail/kill/timeout/slow per port; hold Pending/Rechecking per question; active faults listed with one-click reset; refused outside development. | Med |
| N13 | Select two log points -> every changed question with both explanations; React host gets diff, Effect UI host gets pause too. | Med |
| N14 | Rows show ids, policy ref, lock icon listing erased paths; Copy raw JSON equals the sink's record; drops counted and shown. | Med |
| N15 | `tail`, `explain`, `devtools <url>` (multi-URL merge, custom headers), `mcp <url>` run against a server fixture; no `node:` in `packages/cli/src`. | Med-High |
| N16 | Each tool output validates against a `Schema`; redacted data never appears; read-only server exposes no write tool; drafts only against dev server. | High |
| N17 | Trace-id chip opens the same trace in Effect DevTools; Effect UI log rows show "caused by" via `MessageLog` fanout; dev only. | Med |

---

## MVP Recommendation (inside this one milestone)

The report already splits it: phases 1-4 stand alone as "devtools you can adopt". Recommended priority for requirement weighting:

1. **Data plane + redaction (N14 core)**: blocks six features and is the safety precondition for everything shared.
2. **Island + presets + production loading + self-explaining states**: the adoption story.
3. **Why-not (N2) and trace waterfall (N3)**: highest user value per unit of work once ids exist.
4. **One policy-work differentiator, N6 + N7 together**: "what changes if I ship this" is the question the milestone goal names. Without N7 the diff is only structural.
5. **Pins + export as test (N4, N5)**: closes the loop to CI.

Defer within the milestone if schedule pressure appears (lowest user-visible loss per cost):
- **N17 joins**: dev-only convenience, depends on two external tools' shapes.
- **N8 coverage**: session-scoped, useful but not decision-critical.
- **N13 page pause** (keep the diff, defer the `Controllable.pause` half).
- **N16 write-ish tools** (`simulate` with draft edits): ship the read-only set first.

## Cross-cutting risks that change feature scope

- **N6 correctness is a trust feature.** A diff that misses a widening is worse than none; require a property test that every single-step weakening is reported (Edits sweep as oracle) and state the limits (as Access Analyzer does for unsupported condition keys).
- **N7 depends on the sampled records being complete.** Rate caps, drops and redaction shrink the replayable set; the UI must show "replayed X of Y" always.
- **N16 and N11/N12 are the security-sensitive features.** Review as a threat model (read-only, redaction at boundary, dev-only gating, permission-gated impersonation) before UX.
- **N9 and N10 fan out reads.** Default to snapshot/fixtures; live evaluation opt-in with a visible cost note.

## Sources

- `.planning/devtools-enhancement/index.html`: the 17 features N1-N17 with "from", "what" and "how" (HIGH, authoritative scope).
- `.planning/PROJECT.md`: v1.16 target features and owner decisions of 2026-12-04 (HIGH).
- Source tree checks, 2026-12-04: `decideSubjects`/`decideEach`/`scriptedPort` in `packages/core/src`; `collectPortCalls`, `wiringReport`, `Edits`, `Remedies`, `Replay` in `packages/devtools/src/model`; `effect/ai/McpServer`, `effect/cli`, `effect/devtools` present in `node_modules/effect/dist` (HIGH).
- OPA debugging and CLI docs (explain modes notes/fails/full/debug, coverage): https://openpolicyagent.org/docs/debugging, https://openpolicyagent.org/docs/edge/cli (MEDIUM: found via search snippets).
- OpenFGA testing (`.fga.yaml`, `check`/`list_objects`/`list_users`, `fga model test`): https://openfga.dev/docs/modeling/testing (HIGH).
- Cerbos playground updates (side-by-side diff, engine settings), effect matrix, `cerbos compile` tests (`--test-filter`, `--verbose`, `--output`): https://www.cerbos.dev/blog/cerbos-hub-playground-recent-updates, https://www.cerbos.dev/blog/cerbos-hub-effect-matrix-read-authorization-policy-at-a-glance, https://docs.cerbos.dev/cerbos/0.54.0/policies/compile (MEDIUM-HIGH).
- AWS Access Analyzer `CheckNoNewAccess` (PASS/FAIL, CI use, condition-key limits): https://docs.aws.amazon.com/access-analyzer/latest/APIReference/API_CheckNoNewAccess.html, https://docs.aws.amazon.com/IAM/latest/UserGuide/access-analyzer-custom-policy-checks.html (HIGH).
- MCP tool annotations are hints, not a security layer; keep reads and writes separate; output schemas: https://blog.modelcontextprotocol.io/posts/2026-03-16-tool-annotations/, https://engineering.block.xyz/blog/blocks-playbook-for-designing-mcp-servers (MEDIUM, secondary).
- Oso Explain, SpiceDB `zed --explain`/Watch/`LookupSubjects`, Redux/TanStack/React/Apollo/Effect DevTools behaviour: the report's own benchmark and prior knowledge (MEDIUM; not re-verified this session).
