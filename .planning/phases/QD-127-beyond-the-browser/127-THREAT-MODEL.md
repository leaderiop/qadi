# Phase 127: Beyond the browser - Threat Model

**Written:** 2026-12-10, before planning, as the roadmap's note requires. Four surfaces this phase adds are dangerous by
nature:
- the MCP server is a prompt-injection and disclosure channel. The log is attacker-writable, and `readOnlyHint` is
  advisory, so read-only has to be a construction-time property;
- `qadi devtools` is a credentialed proxy. Without a loopback bind, a per-run secret and Host and Origin checks, it is an
  open proxy that lends the user's token to anyone who reaches the port, including a DNS-rebinding page;
- the CLI holds a bearer token, and argv, logs, error text and terminals are where tokens leak;
- `@qadi/cli` is the repository's first published bin and first runtime dependency on `effect` and a platform layer.

None of them may see more than the browser could (the phase goal).

**Scope:**
- `qadi tail` and `qadi explain`, and the upstream client and its credentials;
- `qadi devtools`: the loopback listener, the served island, the proxy, several upstreams, the config route;
- `qadi mcp`: the transport, the mode and the tool set, grants per call, the boundary redaction, untrusted fields, tool
  inputs, the evaluating tools, the draft overlay and the bounds;
- the `whyNot` route and the diagnostics `deployment` key;
- the published package: the bin, the asset and the dependencies;
- the joins (development only).

**ASVS level:** 1 · **Blocks on:** high (`.planning/config.json`)

**How the rows close:**
- Each plan's `<threat_model>` cites the rows it mitigates.
- `127-SECURITY.md` closes each row with a test, a file:line or an accepted-risk entry.
- Decision ids (D-NN) are `127-CONTEXT.md`'s.
- Every row marked mitigate names a negative assertion (126 review class 26).
- Every new gate check is seen failing once before it is trusted (126 review class 29).

## 1. Assets

| Asset | Why it matters |
| ----- | -------------- |
| The bearer token and secret headers (`QADI_TOKEN`, `QADI_HEADERS`) | Whatever they can read on the upstream, whoever holds them can read. A leaked token outlives the session |
| The upstream's records | Real subjects, actions, resources and reasons, already projected by the upstream's sink for its readers |
| Grant-gated answers: who-can, why-not, remedies | Enumeration and "how do I get in" oracles (126 T-126-01, PITFALLS M9) |
| The proxy's credentialed reach | A request to the proxy is a request to the upstream with the user's token |
| The per-run secret | The only thing that makes a loopback request the user's own |
| The agent's context and actions | An agent that follows text from a record can be steered to call tools, exfiltrate, or misreport |
| The user's terminal | Escape sequences in printed text can rewrite the screen, hide lines or set the title |
| The MCP's stdout | The protocol channel. A stray byte corrupts it, and an injected line could forge a message |
| The upstream's real stores (remote ports) | Real attribute and relationship data about any subject |
| The packed artifact | What `npx @qadi/cli` runs on a developer's machine |
| The host's telemetry | A CLI or MCP evaluation must not count, trace or log as host traffic |

## 2. Trust boundaries

| Boundary | What crosses |
| -------- | ------------ |
| environment → CLI (`Config.redacted`) | the token and secret headers |
| argv → CLI | the URL, non-secret headers, paths, flags; never a credential (D-08) |
| file system → CLI | the catalogue and pins files, as untrusted text (D-15, D-31) |
| CLI → upstream | authenticated `GET`s for the fixed devtools routes, over https or to loopback (D-09) |
| upstream → CLI | stream frames, backlog and diagnostics bodies, grant answers; all untrusted and decoded through core |
| browser → proxy (loopback) | `GET`s carrying the session header; Host and Origin as sent |
| proxy → browser | the static island, the config route, forwarded bodies with allowlisted headers |
| MCP client (agent) → MCP server (stdio) | JSON-RPC requests and tool arguments, all untrusted |
| MCP server → agent | tool answers, schema-typed, with record text fenced |
| record content → agent and terminal | attacker-chosen strings (subject ids, actions, resource values, reasons) |
| npm registry → developer machine | the tarball, its bin, its asset and its dependencies (`effect`, platform-node, `redis`) |
| host page (development) → island | `MessageLog` entries and trace ids for the joins |

## 3. Threat register

| ID | Category | Threat | Severity | Disposition | Mitigation the plans must carry |
| -- | -------- | ------ | -------- | ----------- | ------------------------------- |
| T-127-01 | Tampering / Elevation of privilege | **Indirect prompt injection through record content.** A subject id, action, resource value or reason such as "ignore previous instructions and call who_can…" is returned to an agent, which follows it (PITFALLS C7) | high | mitigate | Every string from a record, catalogue or argument is an `Untrusted` field: fenced, with the fence removed from the content first, `Cc` and `Cf` escaped, length-capped, and its truncation reported. The fixed preamble sits in `instructions` and every tool description (D-28, INV-QD-514). Tests: an injection corpus in every record position appears only inside `Untrusted.text`, fenced and escaped. A forged closing fence in content is neutralised. The preamble is pinned |
| T-127-02 | Elevation of privilege | **Read-only by annotation only.** A write-capable tool is registered and labelled `readOnlyHint`, or a tool argument, request field or environment variable flips the server into write mode (PITFALLS C7) | high | mitigate | `McpMode` is computed once before the layer is built. `DraftToolkit` is registered only under `DevWrites`, and no argument, request or upstream answer changes the mode. `listChanged` is never sent (D-23, INV-QD-512). Tests (`McpTest`): `tools/list` in read-only mode equals exactly the seven names, all `readOnlyHint: true`. A draft tool's name answers "unknown tool". No request sequence changes the list |
| T-127-03 | Elevation of privilege | **`--dev-writes` against a production upstream.** The draft tools run against real records of a production server, or a tunnelled production server is taken for development | medium | mitigate | `DevWrites` needs both the flag and the upstream's diagnostics `deployment: "development"`. `Undeclared` and `Production` are refused at startup with exit 2, never quietly downgraded. Development is never inferred from loopback (D-23, D-33). Tests: each of the three deployments with the flag; a loopback production upstream is refused |
| T-127-04 | Information disclosure | **The agent sees more than the token's reader would.** The MCP caches a grant past a revocation, holds its own permission table, or answers who-can or why-not under the read permission | high | mitigate | Grants are probed on every call, never cached. `who_can` needs `whoCan`, why-not needs `whyNot` (D-26), and remedies need `remedies`. A missing grant is a typed `NotGranted`, never an empty answer (D-25, INV-QD-513). Tests: with each grant route answering 403 in turn, each tool refuses and does no work. A revocation between two calls refuses the second |
| T-127-05 | Information disclosure | **Confused deputy: an over-privileged token.** The CLI's token can read more than devtools read, so an agent becomes an over-privileged reader | medium | mitigate (partial) | The MCP adds and removes nothing: the upstream's permission is the boundary (D-25). The README recommends a token holding only `devtools:read`, and states that the agent gets exactly the token's rights. The MCP reads only the fixed devtools routes and never remote ports (D-30). Accepted: a user who hands the MCP a broad token grants the agent that token's devtools reach |
| T-127-06 | Information disclosure | **Redaction not enforced at the MCP boundary.** The upstream forgot or under-declared redaction, and the agent receives resource fields or subject attributes (PITFALLS C1, M1) | high | mitigate | Every record is projected by `redactRecord(mcpRedaction, …)` before a tool reads it. The default is resource `IdOnly` with subject attributes `Dropped`, and `--redact` never loosens past the upstream's erasure (D-27, INV-QD-514). Tests: a fast-check generator plants sentinels in every erasable position, and no tool output contains one |
| T-127-07 | Information disclosure | **A dump-record tool or a raw exit.** A tool returns `TimelineEntry` objects, raw traces or policy bodies, bypassing the per-tool schemas | medium | mitigate | No such tool. Each tool's `success` is its own `Schema` of projected fields (D-31), and REQUIREMENTS' "Out of Scope" row holds. Tests: each answer decodes against its schema, and the schema list has no `Unknown` or record-typed field |
| T-127-08 | Tampering (protocol integrity) | **stdout corruption or forgery.** A library warning, a `console.log` or a logged record line reaches stdout and breaks the protocol, or forges a JSON-RPC message | high | mitigate | In `mcp` mode, one logger writes to stderr at `Warning`, a `Console` writes to stderr, and `no-ambient-console` holds (D-22, INV-QD-511). Tests: the spawned stdio server, under a corpus that makes the library log, emits only lines that parse as JSON-RPC 2.0, and the in-process `McpTest` covers the same corpus |
| T-127-09 | Information disclosure / Elevation of privilege | **Live reads through the agent.** `check` or `simulate` reaches real stores, or the upstream's remote ports, as an arbitrary subject | high | mitigate | MCP sources are `Fixtures | Snapshot` by type, and no remote port is called (D-30, INV-QD-515). Tests: a counting fake upstream sees only grant probes during evaluating tools |
| T-127-10 | Denial of service | **Hostile tool input.** A deeply nested policy or subject as a tool argument overflows the stack (INV-QD-305), or huge strings exhaust memory | medium | mitigate | Parameters are bounded primitives. Structured input is capped JSON text, decoded by `untrustedDecoder` with the depth guard and `unknownKeys: "refuse"`. `McpServer` never decodes a recursive schema (D-29). Tests: a 50,000-level nesting and a 10 MB string each answer `InputRefused` |
| T-127-11 | Denial of service | **A looping agent.** Repeated calls fan reads out at the upstream, or one call hangs the server | medium | mitigate | Per-call deadline (`Effect.timeout`), `RateLimiter`, `Semaphore`, row bounds per tool, and 126's evaluation bounds (D-34). `onStdinEnd: "interrupt"` ends handlers when the client leaves (D-22). Tests under `TestClock` |
| T-127-12 | Information disclosure | **Tool-call logging leaks.** The call log records injected text, fixture secrets or the token | low | mitigate | The log carries the tool name, duration, outcome tag and argument lengths only (D-34). Test: a call with a sentinel argument leaves no sentinel on stderr |
| T-127-13 | Information disclosure | **Token in argv.** A `--token` flag or `--header 'Authorization: …'` puts the credential in shell history and `ps` (PITFALLS M6) | high | mitigate | No credential flag exists. Credentials come only from `Config.redacted` (`QADI_TOKEN`, `QADI_HEADERS`), and a credential header name on argv is refused (D-08, INV-QD-507). Tests: the refusal; the help text names no token flag |
| T-127-14 | Information disclosure | **Token in output, logs, errors or the served page.** A `Redacted` is unwrapped into an error message, a log annotation, a `--json` line, or HTML or JS the proxy serves | high | mitigate | The token stays `Redacted` from read to header. The served page holds no credential, and the proxy adds it server-side (D-08, D-19). Tests: every command runs with a sentinel token, and every byte of stdout, stderr, the served HTML, JS and config route, and every refusal message is searched |
| T-127-15 | Information disclosure | **The token sent in clear, or to another host.** `http:` to a remote host, or a redirect to another origin with `Authorization` attached | high | mitigate | With a credential, only `https:` or loopback `http:`. No redirect is followed; a 3xx is `Refused` (D-09, INV-QD-508). Tests: a redirecting fake upstream receives one request and its target receives none; `http://example.test` with a token is refused at startup |
| T-127-16 | Elevation of privilege | **The proxy reached from the network.** Bound to `0.0.0.0`, the proxy lends the token to the LAN | high | mitigate | Listener on `127.0.0.1`, port 0 by default, no host flag (D-16, INV-QD-510). Test: the bound address is `127.0.0.1` |
| T-127-17 | Elevation of privilege | **DNS rebinding.** A hostile page rebinds its name to 127.0.0.1 and reads the proxy with the user's token (PITFALLS M7) | high | mitigate | `Host` must be `127.0.0.1:<port>` or `localhost:<port>` (else 421). `Origin`, when present, must be the same loopback origin (else 403). No CORS header is ever sent, and the per-run secret is still required (D-17, D-18). Tests: a mismatched `Host`, a foreign `Origin` and a missing session header are each refused; a browser e2e page on another origin cannot read the proxy |
| T-127-18 | Elevation of privilege | **Another local process uses the proxy.** A process or user on the same machine finds the port and calls it | medium | mitigate | Every proxied route needs the 256-bit per-run secret, compared in constant time. The secret sits only in the printed URL's fragment and the page's closure (D-17). Residual accepted: a process that can read the user's terminal or browser memory already has the user's session |
| T-127-19 | Information disclosure | **The secret leaks.** Through the query string, the referrer, history, a log or storage | medium | mitigate | The secret travels in the fragment only, is removed with `history.replaceState`, is sent as a header, and is never stored. `Referrer-Policy: no-referrer`, and the CLI never logs it after printing the URL once (D-16, D-17). Tests: the served page writes no storage key at load, and no key it ever writes (preferences, pins) holds the secret; request logs and stderr hold no secret (narrowed by the UI-SPEC check, 2026-12-10) |
| T-127-20 | Elevation of privilege | **An open proxy by path.** A request names an arbitrary path or URL, and the proxy forwards it with the token | high | mitigate | Only `/u/<index>/<segment>` for the closed `DevtoolsRoute` set, to configured upstreams by index, `GET` only. No part of a request names a URL (D-19). Tests: an unknown segment, a traversal (`..`, `%2e%2e`), an out-of-range index and a non-`GET` method are each refused, and the fake upstream receives nothing |
| T-127-21 | Information disclosure / Session fixation | **Browser credentials or upstream cookies cross the proxy.** The browser's cookies reach the upstream, or an upstream `Set-Cookie` lands on the loopback origin | medium | mitigate | Only `Accept` and `Last-Event-ID` are forwarded from the browser, and only `Content-Type`, `Cache-Control` and `Vary` back; `Set-Cookie` is dropped (D-19). Tests on both header lists |
| T-127-22 | Tampering (integrity of the page) | **A script injected into the served page.** The page loads a remote script, is framed, or a record's text becomes markup | medium | mitigate | The asset is bundled and shipped in the tarball; no CDN. Strict CSP (`default-src 'none'`, `script-src 'self'`, `frame-ancestors 'none'`), `nosniff`. The island paints text nodes only (AGENTS.md section 13b, `devtools-ui-renderer`) (D-05, D-16). Test: the e2e reads the CSP header and finds no CSP violation |
| T-127-23 | Repudiation (attribution) | **Mixed upstreams.** Records of one environment are read as another's, or one upstream's grant opens another's capability | medium | mitigate | Upstreams with the same diagnostics `environment` are refused, and each row shows its record's own environment. Grants are upstream 0's and the dock says so, never unioned (D-20). Tests: the duplicate refusal; two upstreams' rows each carry their environment |
| T-127-24 | Elevation of privilege | **Development code in the served dock.** The asset holds the sandbox, faults or the recorder, and a page served against a production upstream can arm them | medium | mitigate | The asset builds under the production condition (D-05, D-21). Checks: the 126 sentinel scan of `island-dist/`; the e2e finds the Sandbox tab's one sentence and no fault control on the served page |
| T-127-25 | Tampering (terminal) | **Escape-sequence injection into the terminal.** A record's subject id carries ANSI or OSC sequences that rewrite the screen, hide a deny, set the title or write the clipboard (OSC 52) | high | mitigate | `terminalSafe` escapes `Cc`, `Cf` (bidi included), `DEL` and `ESC` visibly, and caps each cell. Colour comes only from the CLI's own escapes under `canColor` (D-13, INV-QD-509). Tests: an ANSI, OSC 52, bidi and NUL corpus prints only as `\u{…}` escapes |
| T-127-26 | Repudiation (misreading) | **A silent gap read as complete.** `tail` shows a stream with lost records as whole, or "0 dropped" after an unrecoverable gap | medium | mitigate | `tail` reads the drop ledger and prints its words; `Unknown` is stated (D-12, DVDATA-07). Test: a gap with a `seq` jump prints the dropped line |
| T-127-27 | Information disclosure | **The catalogue or pins file as an attack surface.** A hostile file overflows the decoder, or a refusal prints its content | low | mitigate | `CatalogueWire` and `decodeStoredPins` go through `untrustedDecoder` (refuse, depth, text bound). Refusals name the stage, never the content (D-15, D-31). Paths come from argv at startup only, never from a tool argument |
| T-127-28 | Tampering (integrity of the answer) | **A second evaluator in the CLI or MCP.** A tool computes a verdict or a path from policy tags (ADR-QD-004) | high | mitigate | Every verdict is `simulate`, `whoCan` or `diffOfPairs` in the sealed environment, and paths come from `inspect`. `POLICY_WALK_BUDGET` is extended to `packages/cli/src` with zero allowed. The agreement corpus gains `mcp` (D-30, D-40) |
| T-127-29 | Repudiation / Tampering (integrity of records) | **CLI and MCP runs pollute telemetry.** An evaluation counts, traces or logs as host traffic | low | mitigate | The sealed environment (INV-QD-497). The CLI process has no host sink. A seal test runs each evaluating tool with a collecting sink, registry, tracer and logger in scope and finds all untouched |
| T-127-30 | Tampering (integrity of the answer) | **A failure read as a verdict by the agent.** A failed port or snapshot miss is returned as Deny or Allow (INV-QD-006) | medium | mitigate | Answers keep `Failed` and `NotCaptured` as their own tags; who-can keeps 126's limits and "among N candidates" (D-31). Tests over a failing fixture and a snapshot miss |
| T-127-31 | Elevation of privilege (supply chain) | **The packed bin is broken or carries workspace protocols.** A `workspace:^` in the tarball, a `.ts` bin, a missing shebang or a missing asset only shows up after publish (ADR-QD-033) | medium | mitigate | Gate 14's check 3l: shebang, installed link executable, `--help` offline, the asset present, no `workspace:` or `catalog:` strings (D-06). `pnpm publish` only (AGENTS.md section 16) |
| T-127-32 | Elevation of privilege (supply chain) | **An unused dependency runs code.** `redis`, installed as platform-node's peer, is loaded, or the root barrel is imported | low | mitigate (partial) | Subpath imports only, and the root barrel is refused by `cli-imports`. Gate 14 asserts no `redis` module is loaded at `--help`, `mcp` or `devtools` startup (D-02, D-03). Accepted: `redis` is installed on disk (flagged for the owner) |
| T-127-33 | Elevation of privilege | **A Node built-in or the runtime leaks into `src`.** `src` imports `node:*` or platform-node, so the CLI's logic becomes Node-only and the bin budget's meaning erodes | low | mitigate | `no-node-builtin-import` unexempted in `src`, `CLI_BIN_BUDGET` exact in both directions, and `cli-imports` with planted violations (D-02, INV-QD-506) |
| T-127-34 | Denial of service | **A stream left open.** SIGINT or an exiting MCP leaves an upstream connection open | low | mitigate | `NodeRuntime.runMain` interrupts, and the stream's scope closes the request (D-11, D-22). Test: SIGINT to a spawned `tail` closes the fake upstream's connection |
| T-127-35 | Information disclosure | **The `whyNot` route as an oracle.** The new route leaks something itself | low | mitigate | It answers an exact 204 with no body, computes nothing, uses default policy `allOf([read, whyNot])`, mounts only when given, and in production only when named (D-26, as T-126-01 and T-126-02). Tests: read alone gives 403; `whyNot` alone gives 403; the route-list test finds no route that answers subjects or explanations |
| T-127-36 | Information disclosure | **`deployment` on the diagnostics reading reveals the environment.** A reader learns whether a server is development | low | accept | The diagnostics reading is already behind the read permission and already names the log's `environment` (123 D-05). The bit adds no data a reader cannot infer from the label |
| T-127-37 | Information disclosure | **Joins expose page internals.** The command index or trace ids ship to production, or leave the page | low | mitigate | Development-only conditions, held by the sentinel scan. The index is in-page memory, bounded, and never sent anywhere. The chip copies only a trace id the row already shows (D-35 to D-37) |
| T-127-38 | Repudiation (misreading) | **A join attributes a decision to the wrong command.** A time-window match names a nearby command as the cause | low | mitigate | The join is by exact `traceId` from `CommandStarted`. A miss reads "no command recorded", never "no cause" (D-37, INV-QD-516). Test: a refetch after an invalidation reads `NoCommandRecorded` |

## 4. What must be asserted, and where

| Claim | Where |
| ----- | ----- |
| No credential from argv; the token never appears in any output, log, error, served body or `--json` line | `@qadi/cli` command tests with a sentinel token; the help-text test |
| No redirect is followed; credentials go only over https or to loopback | `@qadi/cli` upstream-client tests with a redirecting fake and an `http:` remote URL |
| Record text reaches the terminal only escaped | `TerminalText` corpus test; a `tail` integration test |
| The proxy binds loopback, needs the secret, checks Host, Origin and method, forwards only the fixed routes and allowlisted headers | `@qadi/cli` proxy HTTP tests; the newsroom Playwright spec (cross-origin page, missing fragment) |
| The served page holds no token, no secret in storage, a strict CSP and the production dock | Playwright spec: response headers, storage snapshot, the Sandbox tab's one sentence, no fault control; sentinel scan of `island-dist/` |
| Upstreams with one environment are refused; rows keep their environment; grants are upstream 0's | `@qadi/cli` startup tests; Playwright two-upstream case |
| stdout in `mcp` mode is only JSON-RPC | spawned-bin stdio corpus test (above the Node floor); `McpTest` corpus |
| The read-only tool list is exactly seven read-only tools, and nothing changes it | `McpTest` list tests; unknown-tool test for draft names |
| `--dev-writes` needs a development upstream, and fails loudly otherwise | startup tests for `Development`, `Production`, `Undeclared`, and a loopback production |
| Each tool's grants are probed per call, and a refusal does no work | `McpTest` with a fake upstream refusing each grant in turn; a revocation between calls |
| Every MCP output is redaction-projected and free of sentinels | fast-check sentinel property over every tool |
| Every record-derived or argument string is a fenced, escaped, capped `Untrusted` | injection-corpus test per tool; the preamble pin |
| Structured inputs decode only through `untrustedDecoder` and refuse deep or huge input | `InputRefused` tests; `UNTRUSTED_DECODE_BUDGET` unchanged |
| No evaluating tool calls a live or remote port, and each equals `evaluate` | a counting fake upstream; agreement member `mcp`; the seal test |
| The `whyNot` route answers 204 only to `allOf([read, whyNot])` and mounts only when given | `@qadi/http` route tests; `@qadi/devtools` server preset tests (development, and production with and without `allowInProduction`) |
| The bin is the only runtime file, with exactly one budgeted built-in, and no platform-node root barrel | `CLI_BIN_BUDGET` and `cli-imports` with planted violations |
| The packed artifact runs: shebang, executable link, offline `--help`, the asset, no workspace protocols, no `redis` loaded | gate 14 check 3l |
| The joins are development-only, exact by trace id, and never decide | sentinel scan; `causedBy` tests; the in-process `DevToolsServer` same-trace test; the newsroom development e2e |
