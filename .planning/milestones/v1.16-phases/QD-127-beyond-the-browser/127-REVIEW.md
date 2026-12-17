---
phase: 127-beyond-the-browser
reviewed: 2026-12-13
depth: standard (deep across trust boundaries and package seams)
diff_base: 640451fc9
files_reviewed: 252
files_reviewed_list:
  - parts A, B, C: see each part's scope (127-scope-A/B/C.txt: packages/cli; devtools/http/core/scripts/configs; devtools-ui/react/effect-ui/examples)
findings:
  critical: 1
  warning: 14
  info: 15
  total: 30
status: issues_found
---

# Phase 127: Code Review Report (merged from three parts)

Three reviewers (Opus) each read one part of the phase diff. Ids keep their part letter (`-A-`, `-B-`, `-C-`). The orchestrator's disposition is in `127-REVIEW-FIX.md`; the decisions are recorded there before any fix.


## Part A: Phase 127 (part A, `packages/cli`): Code Review Report

**Reviewed:** 2026-12-13T15:01:55Z
**Depth:** standard, and deep where a change crosses into `@qadi/devtools`, `@qadi/core` or effect's HTTP and static-file modules
**Files Reviewed:** 65. These are every source, bin, island and config file in scope, plus the tests the findings rest on. The other test files were only spot-checked.
**Status:** issues_found

## Summary

I read every file under `packages/cli/src`, `bin` and `island`, plus the configs and the README, against `640451fc9..HEAD`. Where a call
crosses into another package I traced it: `fetchDiagnostics`/`fetchGrant`/`sourceFromStream` (`StreamSource.ts`'s `statusClass`), `whoCan`/`measuredUnder`,
`simulate`/`clockLayer`, `sinkRecordOrder`, `HttpStaticServer.resolveFilePath` and `FetchHttpClient`'s request path. No house rule is broken:
no `async`/`await`, Promise, `node:*` in `src`, `switch`, `as` cast or `console.*`, and `TestClock` in `src` follows `@qadi/devtools`' own
`clockLayer`. `Necessity` was assessed; no finding qualified.

One finding is a blocker. A secret in `QADI_HEADERS` whose name is not on the five-name list is sent in clear to a remote `http:`
upstream. The rest are wrong exit classes and answers, a grant-boundary leak in the MCP `explain` tool, a placeholder record passed to
`whoCan`, and mutation survivors that are real untested behaviour.

**Carried items, verdicts:**

1. **WhoCanTool placeholder `catalogue: {}` and all-`NotGranted` grants: confirmed, WARNING (WR-A-03).** The values are false: the
   handler has just proved `whoCan` is granted. The clean shape is to split `whoCan`'s run from its measurement in `@qadi/devtools`. The exact change is in WR-A-03.
2. **A 5xx on the probe exits 3 as "the server refused the stream": confirmed, WARNING (WR-A-02).** The dock's own stream source
   classes 5xx, 408 and 429 as transient (`Retried`). The CLI reads the same statuses as a refusal of access, and `fetchGrant` turns a
   down grant route into `NotGranted`, which tells the agent it lacks a permission. The README contradicts itself on this (line 102 against line 218).
3. **MCP boundary: confirmed, no bypass.**
   - Every tool that reads a record reads it through `projected` (`ListDecisions.ts:83`, `ExplainTool.ts:59`, `CheckTools.ts:126`,
     `DiffTool.ts:215`), and `explain`'s port-call log goes through `redactPortRow` (`ExplainTool.ts:40-41`).
   - `run_assertions` takes no redaction. That is correct: its answer carries only pin ids (`Int`), fenced labels, field names and
     obligation ids (`PinsText.allowedDetail`), and no record value.
   - Every record or argument string in `Answers.ts` is `Untrusted` or `CheckedId`. Each plain `Schema.String` I traced is a model word
     or built from counts: `erased` (`erasedInputOf`), trace `starts`/`takes`/`outcome`, the who-can `heading`/`summary`/`lines`, branch `path`.
   - `decodeInput` (`Inputs.ts:43-53`) is the only decode of tool input. The other decode sites are `IslandContract.ts:41` (the page's
     config, through `untrustedDecoder`) and `bin/qadi.ts:34` (the package's own manifest).
   - The draft tools decode through `decodeInput` too (`Drafts.ts:164,172`).
   - One grant-boundary problem was found in a neighbouring path: WR-A-01.
4. **`qadi devtools` proxy: confirmed, no defect.**
   - Guard order: the global middleware checks Host (421), then Origin (403), then method (405) (`Guards.ts:49-57,72-84`). Inside each route the secret is checked before
     the index and the path (`Proxy.ts:115-120`, `ConfigRoute.ts:25`), so a page without the secret learns nothing about the upstream count. Checking
     Host before the secret is the right order for DNS rebinding.
   - The route table is closed: `PROXY_ROUTES` is a mapped type over `DevtoolsRoute` built with `devtoolsPath` (`Proxy.ts:29-37`). The
     request is accepted only if its raw path exactly equals `/u/${text}${row.path}` (`Proxy.ts:120`), with a canonical index (`Proxy.ts:63-74`).
   - Headers are allowlisted both ways (`Proxy.ts:40-61,91-102`), and a `Set-Cookie` and a `Location` are dropped. The upstream's own `Cache-Control` is replaced, as BEH now states.
   - Redirects are never followed: the proxy uses `upstream.clientLayer` = `manualRedirectClient` (`Upstream.ts:63-73`).
   - The secret comparison is constant-time: HMAC-SHA256 of both sides under a per-run key, then `Mac.timingSafeEqual`
     (`Secret.ts:28-40`, key minted at `Serve.ts:153`).
   - The static route cannot be used for traversal: `HttpStaticServer` resolves through `path.resolveWithin` and refuses a NUL.
5. **The 29 surviving cli mutants: two DiffTool groups are real untested behaviour (WR-A-06, WR-A-07). The rest hold up:**
   - L84 is equivalent.
   - L104 is equivalent, because the timeline already orders by `at` with an unknown `at` last (`sinkRecordOrder`).
   - L110, L121, L122 and L127 are equivalent or unreachable: a widening's newer side and a narrowing's older side are always `Decided`, and
     the lead tests pin "through editor".
   - L237:49 is equivalent.
   - L216 matters only for a log configured above the default 500 (IN-A-03).

## Critical Issues

### CR-A-01: A secret in `QADI_HEADERS` is sent in clear to a remote `http:` upstream unless its name is on the five-name list

**File:** `packages/cli/src/Upstream.ts:293`, with `packages/cli/src/Credentials.ts:15-20,143-157`
**Issue:** `parseUpstream` refuses `http:` to a non-loopback host only when
`headers.some((one) => isCredentialHeader(one.name))`. `isCredentialHeader` matches only `authorization`, `proxy-authorization`, `cookie`, `x-api-key` and
`x-auth-token`.

`QADI_HEADERS` is the channel D-08 defines for "cookies, API keys and other secret headers". It is read with
`Config.Redacted`, and every value is held `Redacted`. But `readCredentials` returns the same `HeaderList` shape as `argvHeaders` and drops where each header came from.

Failure scenario: `QADI_HEADERS='X-Api-Token: s3cr3t'` (or `Api-Key:`, `X-Goog-Api-Key:`, a custom session header) with
`qadi tail http://staging.internal:8080`. No `InsecureUpstream` is raised, and every probe, stream request and proxied request sends the secret over cleartext HTTP. This is the threat T-127-15 exists for. The asset table lists `QADI_HEADERS` itself as a secret, and the README's promise "with a credential configured, an upstream must be https: or loopback" reads as covering it.

The code follows BEH-QD-1045's narrower wording ("a `QADI_HEADERS` line whose name is in the credential list"), so the spec has to change in the same edit.
**Fix:** Record each header's source and refuse cleartext to a remote host whenever any header came from the environment.
```ts
// Credentials.ts
export interface Header {
  readonly name: string;
  readonly value: Redacted.Redacted<string>;
  readonly secret: boolean; // true for QADI_TOKEN and every QADI_HEADERS line, false for --header
}
// readCredentials: { name, value, secret: true }; Flags.argvHeaders: { name, value, secret: false }

// Upstream.ts parseUpstream
if (url.protocol === "http:" && !LOOPBACK_HOSTS.has(url.hostname) && headers.some((one) => one.secret)) {
  return yield* new InsecureUpstream({ label });
}
```
Amend BEH-QD-1045 and INV-QD-508 to read "with `QADI_TOKEN` or any `QADI_HEADERS` line". Add a test: an `http://api.example.test` URL with only
`QADI_HEADERS='X-Tenant-Key: k'` is refused with `InsecureUpstream`.

## Warnings

### WR-A-01: Under the `remedies` grant without `whyNot`, the MCP `explain` tool still answers the why-not branches through its remedies section

**File:** `packages/cli/src/mcp/ExplainTool.ts:63-66`, `packages/cli/src/Explain.ts:260-273,106-133`
**Issue:** The handler decides the why-not section by the `whyNot` grant. Then `remediesOf` builds the remedies from `whyNot(entry)` (the same
`Denied` reading, `remedyRunOf(entry, reading)`) and checks only the `remedies` grant. Each answered `RemedyRow` carries `branchRank` and a
`label` that names the requirements of that why-not branch, closest first, and `skipped[].requirement` names more.

BEH-QD-1065 says the MCP "MUST require the `whyNot` grant for every why-not answer … never an empty section and never a closest branch". A token
holding `read` and `remedies` but not `whyNot` therefore gets the ranked closest branches in another field.

`packages/cli/test/mcp/ExplainTool.test.ts:147-163` pins this as intended: it checks `raw` does not contain `"branches"` and asserts
`remedies._tag !== "NotGranted"`. So the leak is tested as correct, not caught. Failure scenario: an operator grants an agent token
`remedies` and withholds `whyNot`, the setup D-26 was written to make meaningful, and the agent still reads the denied branch's requirements in rank order.
**Fix:** In the MCP only, make the remedies section need both grants, and say which one is missing:
```ts
const whyNotGranted = whyNot(entry)._tag === "NotADenial" || (yield* sectionGranted(upstream, "whyNot"));
const shown = whyNotGranted ? ShowWhyNot : WhyNotWithheld;
const remedies = whyNotGranted ? yield* remediesOf(upstream, entry, () => Effect.void) : { _tag: "NotGranted" as const };
```
Alternatively, have the owner record that `remedies` implies why-not disclosure and amend BEH-QD-1065. Either way, change the test at `ExplainTool.test.ts:147` to state the decision.

### WR-A-02: A server failure (5xx, 408, 429) on the probe exits 3 as "the server refused the stream", and a failing grant route reads as a missing permission (carried item 2)

**File:** `packages/cli/src/Upstream.ts:92-99,192-199`, `packages/cli/src/ExitCode.ts:108`, `packages/cli/src/mcp/ToolGrant.ts:88-93,114-124`, `packages/cli/README.md:102,218`
**Issue:**
- `refusedRead` maps every status other than 404, 0, 3xx and 200 to `Refused`. `UpstreamRefused` then words it `refused 503: the server refused the stream`, and the run exits 3, the access-refusal class.
- D-11 defines `Refused` as "401, 403 and other terminal 4xx". The dock's own reader of the same route, `StreamSource.ts:128-133`'s
  `statusClass`, classes `5xx`, `408` and `429` as `Retried`, a transient answer. So `qadi tail` and the dock disagree about one status: the dock
  backs off and retries, while the CLI tells a script it is refused.
- A wrapper that retries on exit 4 and pages a human on exit 3 will page someone during every deploy's 503 window.
- The README contradicts itself: the `tail` table says 3 includes "a 5xx" (line 102), and the `devtools` table says 3 is "another terminal 4xx" (line 218).
- In the MCP, `toolRefusal` sends `reason: "UpstreamRefused"` with that refusal sentence. And `grantOf` → `fetchGrant` maps a 5xx or a transport failure on a
  grant route to `NotGranted`, so during an outage `who_can` answers `NotGranted { capability: "whoCan" }`. The agent is told the token lacks a permission it has.
**Fix:**
- Add a closed member and route it to exit 4:
  ```ts
  // UpstreamRead
  Unavailable: { readonly status: number }; // 5xx, 408, 429: the server could not answer now
  // refusedRead: status >= 500 && status < 600 || status === 408 || status === 429 ? UpstreamRead.Unavailable({ status }) : …
  export class UpstreamUnavailableStatus extends Data.TaggedError("UpstreamUnavailableStatus")<{ readonly status: number }> {
    override get [CliError.userMessage]() { return cliText.refusals.serverUnavailable(this.status); } // new cliText row
  }
  // exitCodeOf: UpstreamUnavailableStatus: () => ExitCode.Unreachable()
  ```
- Add the tag to `UpstreamRefusal`, `REFUSAL_TAGS` and `Answers.UpstreamUnavailable.reason`.
- In `probeCapability`, check `read` first in the same call (it already is), and map a grant route's non-403 failure to `UpstreamUnavailable`, not `NotGranted`. This needs `fetchGrant` to tell a refusal from a failure, or the CLI to read the status itself.
- Restate BEH-QD-1046 (back to its first wording, `Unreachable`) and both README tables together.

### WR-A-03: `who_can` passes `whoCan` an empty catalogue and all-`NotGranted` grants it knows to be false (carried item 1)

**File:** `packages/cli/src/mcp/WhoCanTool.ts:127-137`
**Issue:** The handler has just proved `read` and `whoCan` are granted (`requireGrants`, line 118). It then passes `grants: grantsOf(() => Grant.NotGranted())`
and `catalogue: {}` while it holds a real `catalogue`. `whoCan` writes both into the answer's `measured` record (`WhoCan.ts:355-362` →
`measuredUnder`), which states "this answer was measured under no grants and an empty catalogue".

Today `answerOf` drops `measured`, so no output is wrong. But the code builds a value whose contract is a statement of fact and fills it with untrue data, only to satisfy a parameter type, and plan 37 left the L133 mutant alive because of it.

Any later reader of `WhoCanAnswer.measured` would read those values as true: a stale check, a cache key, the `measured` an answer may gain the way `check` and `simulate` gained `measured.draft`, or a log of the measurement. `limitsOf` reads only `omitted`, `directory` and `clock` from the options (`WhoCan.ts:319-324`), so the run itself never needs them.
**Fix:** Split `whoCan`'s inputs in `@qadi/devtools` so a caller with no dock supplies no stale-check record:
```ts
// packages/devtools/src/model/WhoCan.ts
export interface WhoCanRunOptions { directory?; omitted?; frame?; progress?; clock?; onRows?; capturedAt? }
export interface WhoCanRun { allowed; denied; failed; limits; completed }           // WhoCanAnswer minus measured
export const whoCanRun: (q: WhoCanQuestion, o: WhoCanRunOptions) => Effect<WhoCanRun>  // the body of today's whoCan, no measuredUnder
export interface WhoCanOptions extends WhoCanRunOptions { readonly catalogue: Catalogue; readonly grants: Grants }
export const whoCan = (q, o: WhoCanOptions) =>                                        // unchanged for WhoCanSession
  Effect.zipWith(measuredUnder({ question: q, source: …, faults: q.faults, grants: o.grants, catalogue: o.catalogue, withDirectory: … }),
                 whoCanRun(q, o), (measured, run) => ({ ...run, measured }));
```
`answerOfRows` takes `measured` only in `whoCan`. The CLI calls `whoCanRun(question, { directory: DirectoryState.NoDirectory(), omitted: asked.omitted })`,
and `answerOf` takes `WhoCanRun`. The edit also needs a `spec/overview.md` row for `whoCanRun` (gate 13), a `surface.test.ts` line, and an `127-surface-expected.txt` update.
The L133 mutant then has nothing to mutate.

### WR-A-04: `diff_policy` with `to` and no `from` answers `NoEarlierRevision` while earlier revisions exist

**File:** `packages/cli/src/mcp/DiffTool.ts:237-252`
**Issue:** When `to` is given, `drafted` is `undefined` (line 237), so `before = chain.findLastIndex(eq(newer.policy)) - 1`. When `newer` is not in the
observed chain, `findLastIndex` is `-1`, `before` is `-2`, and `chain[-2]` is `undefined`. That happens for the caller's draft named by `to`, and for a catalogue name not appended to the chain. The tool then answers
`NoEarlierRevision { revisions: chain.length }`, often with `revisions > 0`, which contradicts itself.

The tool's description promises the opposite: "a `policy` (or a `from` or `to`) that names a draft compares the draft: against the loaded policy of that name
by default". Scenario under `--dev-writes`: `draft_policy {name: "doc-policy", …}`, then `diff_policy {policy: "doc-policy", to: "doc-policy"}`. The answer is
`NoEarlierRevision { revisions: 2, measured: { draft } }`. Leaving `to` out gives the right diff (`drafted` branch).

The tests cover `to: <draft>` only together with a `from` (`Drafts.test.ts:191`).
**Fix:**
```ts
const index = chain.findLastIndex((revision) => Equal.equals(revision.policy, newer.policy));
const before = drafted !== undefined || index === -1 ? chain.length - 1 : index - 1;
```
Add a test with `{ policy, to: <draft> }` and no `from`.

### WR-A-05: `QADI_TOKEN` skips the header-value check `QADI_HEADERS` gets, so a bad token reads as an unreachable server

**File:** `packages/cli/src/Credentials.ts:146-149` (against `:95,103`)
**Issue:** `splitHeader` refuses a `QADI_HEADERS` value outside tab, printable ASCII and Latin-1. Its own comment gives the reason: "`fetch` refuses any other
value with an error that quotes it". The bearer built from `QADI_TOKEN` never meets that check.

A token with an interior newline (a pasted two-line value), a NUL or a character above U+00FF makes `fetch` throw inside `FetchHttpClient`'s
`tryPromise`. I checked: `Headers.append: "Bearer ab\ncd" is an invalid header value.`. The error becomes a `TransportError` whose `cause` message holds the token.

`fetchDiagnostics` collapses it to `Unreachable`, so `tail`, `explain` and `devtools` exit 4 with "could not reach <label>: TransportError", and every MCP call answers `UpstreamUnavailable`. That diagnosis is wrong: the server is fine and the user's environment is broken.

No current path prints that `cause`, so nothing leaks today. But the token sits in an error message inside the process, one `Effect.logError(cause)` away from stderr, which T-127-14 forbids.
**Fix:** Run the bearer through the same rule and refuse with a usage error that names no value:
```ts
onSome: (secret) => FIELD_VALUE.test(Redacted.value(secret)) && !/^\s|\s$/.test(Redacted.value(secret))
  ? Effect.succeed([{ name: "authorization", value: Redacted.make(`Bearer ${Redacted.value(secret)}`) }])
  : Effect.fail(new TokenMalformed()), // exit Usage; cliText.startup.tokenMalformed: "QADI_TOKEN holds a character a header cannot carry"
```
Add `TokenMalformed` to `CliRefusal`, `exitCodeOf` and `REFUSAL_TAGS`, with a test using a newline token that asserts exit 2 and no token on either stream.

### WR-A-06: The reason cap on `diff_policy`'s witness, affected, failure and limit lines is untested; four mutants were filed as unreachable (carried item 5)

**File:** `packages/cli/src/mcp/DiffTool.ts:135,136,140,142`
**Issue:** 127-37-SUMMARY files the L135, L136, L140 and L142 survivors as "field-kind literals on the dock's sentences, which never reach the 1024
reason bound". That premise is false:
- `policyDiffText.witness`, `.affected` and `.failure` interpolate `questionParts(question)`, which carries the record's subject id and resource id. Both are attacker-written, and the MCP's default redaction keeps the id.
- A record whose subject id is 2,000 characters gives a witness far over 1,024.
- With the literal mutated (`"reason"` → `""`), `FIELD_BOUNDS[""]` is `undefined`, and `capCodePoints(text, undefined)` never cuts (`used + size > undefined` is always false). The field goes out uncapped and `truncated: false`, and no test notices.

So the T-127-01 length cap on four of the five `DiffRowAnswer`/`failures`/`limits` text fields is held by nothing but the literal. Only `lead` has a cap test (`DiffTool.test.ts:316`).
**Fix:** Add a case whose held decision has a subject id over 1,024 code points (`"x".repeat(2_000)`), and assert `witness.truncated`, `affected.truncated`
and a failure row's `truncated` are each `true` with `length > 1_024`. Separately, harden `untrusted` so an unknown kind cannot mean no cap (`const cap = FIELD_BOUNDS[field] ?? UNTRUSTED_ID_BOUND`). Record the four survivors as killed, not unreachable.

### WR-A-07: `diff_policy`'s guard against obligation entries is untested, and the explain test that claims to cover an obligation never builds one (carried item 5)

**File:** `packages/cli/src/mcp/DiffTool.ts:96,190`, `packages/cli/test/mcp/ExplainTool.test.ts:310-318`
**Issue:** The L96 and L190 survivors are filed as unreachable because "the fixture upstream records none". That is a limit of the fixture, not of
production. A real server's log holds an `ObligationOutcome` record for every discharged obligation, and the timeline turns one into an entry whose `_tag`
is not `TimelineDecision`.

With either guard removed, `entry.decision.policyRef` / `entry.decision.policy` throws a `TypeError` on the first such entry. `diff_policy` then dies (a defect, not a `ToolRefusal`) on any server with an obligation in its backlog. No CLI test feeds a backlog containing one: `FixtureUpstream.ts` has no obligation support.

`ExplainTool.test.ts:310`, titled "answers NotRetained for an obligation's id whose decision never arrived", calls `explain` with
`decision: ""` against an empty backlog (`withFixture({})`). It proves `held: 0` and nothing about obligations.
**Fix:** Test `observedRevisions`/`recordedQuestions` directly, or through `decisionListOf`, which is already pure, with a hand-built
`StoredRecord` holding an `ObligationOutcome` next to two decisions. Or teach `FixtureUpstream` to record an obligation outcome. Then rewrite the
`ExplainTool.test.ts:310` case so it builds an orphan obligation record and asks for its evaluation id, or retitle it to what it tests.

## Info

### IN-A-01: A refusal in the middle of the stream reports a redirect or a non-event-stream 200 as "refused … the server refused the stream"

**File:** `packages/cli/src/Tail.ts:231-233`, `packages/cli/src/Backlog.ts:26-28`
**Issue:** `StreamSource`'s `statusClass` maps a 3xx to `Refused`, and so does a 200 that is not an event stream (a login page). Both readers
turn that into `UpstreamRefused { status }`, so a mid-run redirect prints `refused 302: the server refused the stream`, not the redirect sentence, and a login page prints `refused 200: …`.
The exit code is the same (3).
**Fix:** Map `status >= 300 && status < 400` to `UpstreamRedirected`, and a 2xx `Refused` to `UpstreamMalformed { stage: "Malformed" }`, in one shared helper the two readers call.

### IN-A-02: `diff_policy`'s "the catalogue's policy counts as the newest" does not hold when the catalogue rolls back to an observed revision

**File:** `packages/cli/src/mcp/DiffTool.ts:229-233`
**Issue:** The catalogue's policy is appended to the chain only when no observed revision equals it. If an operator's catalogue holds an older revision
(a rollback the server has not yet served), the "newest" is the latest observed ref and not the catalogue's. The default diff then compares the two latest observed revisions instead of
latest observed → catalogue. The tool description says the catalogue's policy counts as the newest.
**Fix:** When the catalogue's policy equals an observed revision that is not the last one, move it to the end of the chain, or state the rule in the description.

### IN-A-03: DiffTool L216 (timeline capacity) is real behaviour on a log configured above 500

**File:** `packages/cli/src/mcp/DiffTool.ts:216` (same pattern in `ListDecisions.ts:82` and `Explain.ts:244`)
**Issue:** 127-37 files the survivor as shown only past `DEFAULT_TIMELINE_CAPACITY`. That is 500 (`DEFAULT_LOG_CAPACITY`), and a host may configure a
larger log. With the `Math.max` dropped, revisions and questions past 500 would be silently lost. This is low risk, but it is an untested
behaviour, not an unreachable one.
**Fix:** Add one case with 501 held decisions and assert `held`/`evaluated`, or record the survivor as "untested above the default capacity".

---

_Reviewed: 2026-12-13T15:01:55Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard (deep across package boundaries)_



## Part B: Phase 127 (part B): Code Review Report

**Reviewed:** 2026-12-13
**Depth:** standard (deep on the devtools to CLI seams: `runPins`, `whoCan`, `policyDiffText`, the redis hook)
**Files Reviewed:** 83 (source read in full where changed; tests and READMEs read for reliability and false claims)
**Status:** issues_found

## Summary

Part B covers `@qadi/devtools` (the joins, the CLI's words and codecs, the headless runs), `@qadi/http`'s why-not grant, and the
gate scripts. The `@qadi/http` and `DevtoolsServer` changes are a faithful third copy of the who-can grant, and the
`DevtoolsRoute` union edit reaches every list that needs it (`DevtoolsCors.ALL_ROUTES`, `ROUTE_ORDER`, `ROUTE_NAMES`, the Proxy table
is part A's). `CatalogueWire` is sound: `__proto__` keys are handled by effect's own Record decoder, and `policyNamed` reads through
`Object.hasOwn`.

No Critical finding. Five Warnings:
- the caused-by join words a trace-less record as a miss inside coverage (carried item 1);
- `runPins` answers differently from the dock's session when a run ends on a defect (carried item 4);
- `whoCan` forces a dock-less caller to state an untrue `measured` record (carried item 3);
- two fail-open paths in the gate scripts' bin-only handling.

Carried items 2 and 5 are sound, with Info residue.

The necessity reference was not loaded: there are no necessity findings, so `necessity: 0`.

### Carried items: verdicts

1. **`causedBy` on a trace-less record.** Confirmed, WR-B-01. The answer `NoCommandRecorded` and its sentence ("no command recorded
   for this trace") assert two false things about such a record: that it has a trace, and that the index covered it and found
   nothing. Core never stamps a trace id under `Tracer.nativeTracer` (`packages/core/src/SinkEmit.ts:53-57`). So on a host with no
   tracer, every row reads "none recorded", including the decision the recorded Command did cause. **Recommendation:** add
   `Untraced: {}` to the closed `CausedBy` union. Do it as a full-union edit: the `$match` in `dockText.joins.cell` and
   `dockText.joins.description` turns a missing arm into a compile error.
2. **Gate 14 check 3l redis rule and the plan-38 probes.** The rule is sound, and so are the probes.
   - The only module that imports `redis` is `@effect/platform-node/dist/NodeRedis.js`, and it does so statically. The bare
     specifier check refuses that import before it resolves.
   - Effect's `persistence/Redis.js` (no client) is accepted, because only the package after the last `/node_modules/` is judged.
   - The four plants catch every under-detection mutant that matters:
     - bare refused with no install (`ioredis`);
     - resolved-URL refused (`./node_modules/redis/index.js`);
     - accept (`plant-effect/Redis.js`);
     - plus a control.
   - The pnpm-store peer directory (`..._redis@6.2.1/node_modules/@effect/platform-node`) is exercised by the real run. The sandbox
     at `ROOT/.package-check` resolves the workspace's symlinked store, so a regression there fails loudly rather than silently.
     Residue is IN-B-04.
   - The nine `@qadi/devtools` probes (f5dd77d9e) each make a real call and assert its result. `runPins` runs both with and without
     the catalogue, `simulate` checks its verdict, `remedyRunOf` and `verify` both run, `causedBy` is called for its three states,
     and `CatalogueWire` is read with `Schema.is`.
   - One probe line pins the item-1 behaviour (`causedBy({ at: 20 }, commands)._tag === "NoCommandRecorded"`,
     `scripts/check-package-install.mjs:2770`). It must move with WR-B-01.
3. **`whoCan`'s input split.** Confirmed, WR-B-03, with the exact devtools-side change.
4. **`runPins` vs `makePinSession`.** One divergence, WR-B-02.
   - A run that ends on a defect: the session marks that pin `Failed { error: "Defect" }` and carries on
     (`PinSession.ts:566-576`). `runPins` lets the defect escape, so the whole call yields no rows.
   - Otherwise the two agree. They share resolution (`wantOf`/`policyNamed`), run (`runPin`, fixtures, the deterministic clock,
     sequential), badge, `partOf` and `tallyOf`.
5. **`policyDiffText.questionParts`, `fieldsWords`, `obligationWords`.** One definition each, and no behaviour change.
   - The removed copies in `devtools-ui/src/state/DiffView.ts` and `cli/src/mcp/DiffTool.ts` were token-identical to the moved
     bodies.
   - DiffView's `resourceText` was already `dockText.resourceText` (`devtools-ui/src/state/Words.ts:37`).
   - Residue: `nodeAt` and the `LeadParts` assembly are still duplicated across the two packages (IN-B-02).

## Warnings

### WR-B-01: A record with no trace id is worded as a miss inside the index's coverage ("no command recorded for this trace")

**File:** `packages/devtools/src/model/CommandIndex.ts:46-50,65`; `packages/devtools/src/model/DockText.ts:503-513`
**Issue:**
- `causedBy` returns `NoCommandRecorded` for `traceId === undefined || ""` before it looks at the index. Its own doc says
  `NoCommandRecorded` is "a miss inside the span the index covers". The Inspector's sentence is "no command recorded for this
  trace".
- A record with no trace id has no trace, and the index was never asked about it. Core leaves the trace id off every record made
  under `Tracer.nativeTracer` (`packages/core/src/SinkEmit.ts:53-57`, ADR-QD-234).
- **Failure scenario:** an Effect UI page records `PublishArticle`. Its server runs with no tracer, so the publish decision's
  record carries no `traceId`. The row reads "none recorded", and the Inspector says no command was recorded for "this trace".
  - Both statements are false: a Command was recorded, and there is no trace.
  - This is the misattribution class T-127-38 and INV-QD-516 exist to prevent, in the "uncaused" direction.
  - It also overrides coverage: a trace-less record stamped before `coversFrom` reads `NoCommandRecorded`, not `NotRecording`.
**Fix:** a full-union edit of `CausedBy`, plus the spec:
```ts
export type CausedBy = Data.TaggedEnum<{
  Command: { readonly name: string; readonly path: string };
  NoCommandRecorded: {};
  NotRecording: {};
  /** The record carries no trace id, so nothing can be joined to it: a fact about the record, not the index. */
  Untraced: {};
}>;
// causedBy:
if (record.traceId === undefined || record.traceId === "") return CausedBy.Untraced();
// dockText.joins:
cell: CausedBy.$match({ ..., Untraced: () => "no trace" }),
description: CausedBy.$match({ ..., Untraced: () => "this decision carries no trace id, so no command can be joined to it" }),
```
- Update the following together:
  - BEH-QD-1074's REQUIREMENT ("a record with no trace id included");
  - `CommandIndex.test.ts`;
  - `DockText.test.ts`'s sweep;
  - devtools-ui's `CauseView`;
  - gate 14's consumer line at `scripts/check-package-install.mjs:2770`.

### WR-B-02: `runPins` loses every row when one pin's run ends on a defect; the dock's session marks that pin `Failed` and continues

**File:** `packages/devtools/src/model/PinSession.ts:400-411` (vs `:566-576`)
**Issue:**
- The session's `makeStatedRun` callback settles a run that ended on a defect as `PinBadge.Failed({ error: "Defect" })` and drains
  on.
- `runPins` maps `runPin`'s success only, so a defect in any one `simulate` propagates out of `Effect.forEach`. The whole call then
  dies, and no rows and no tally come back.
- `run_assertions` (`packages/cli/src/mcp/Assertions.ts:59`) reports an internal error where the dock would show N-1 badges and one
  `Failed`.
- The parity test (`PinsRun.test.ts`, "answers what the dock's session answers") and the type pin's title ("and never fails",
  `surface.tst.ts:855`) cover only the typed paths. A defect is untyped, so the type `Effect<…, never>` does not hold the claim.
**Fix:** give each pin the session's defect rule, so the two cannot differ:
```ts
const rows = yield* Effect.forEach(pins, (pin): Effect.Effect<PinRow> => {
  const want = wantOf(pin, declared);
  if (want._tag === "Unresolved") return Effect.succeed({ pin, ...partOf(PinBadge.Unresolved({ reason: want.reason }), pin.expectation) });
  return runPin(want.stamp.policy, want.input).pipe(
    Effect.exit,
    Effect.map((exit) => ({
      pin,
      ...partOf(Exit.isSuccess(exit) ? badgeOf(exit.value) : PinBadge.Failed({ error: "Defect" }), pin.expectation),
    })),
  );
});
```
An interrupt should still propagate, so let it through rather than map it. Add a `PinsRun.test.ts` row that uses a dying fixture
and compares the result with the session's snapshot.

### WR-B-03: `whoCan` requires a dock's stale-check inputs, forcing a dock-less caller to state an untrue `measured` record

**File:** `packages/devtools/src/model/WhoCan.ts:189-211,350-384`; caller `packages/cli/src/mcp/WhoCanTool.ts:127-137`
**Issue:**
- `WhoCanOptions.catalogue` and `.grants` are required.
- They feed only `measuredUnder` (`WhoCan.ts:355-362`); `capturedAt` likewise feeds only `measured.source`. `limitsOf` reads
  `omitted`, `directory` and `clock`, and nothing else.
- The CLI has no dock, so it passes `catalogue: {}` and `grants: grantsOf(() => Grant.NotGranted())`. Both are false: the CLI does
  hold a catalogue, and the who_can tool has just probed that `whoCan` is granted.
- They survive only because `answerOf` never reads `measured`. Any later consumer of `WhoCanAnswer.measured` from the MCP path
  (a stale line, a log) would report a measurement that never happened.
**Fix (devtools side):** split the run from the measurement.
```ts
/** What a run reads. */
export interface WhoCanRunOptions { directory?; omitted?; frame?; progress?; clock?; onRows? }
/** What the dock's stale check records. */
export interface WhoCanMeasure { readonly catalogue: Catalogue; readonly grants: Grants; readonly capturedAt?: number | undefined }

/** The rows, limits and completion, with no measurement: what a host with no dock calls. */
export interface WhoCanResult { allowed; denied; failed; limits; completed }
export const whoCanRows: (q: WhoCanQuestion, o: WhoCanRunOptions) => Effect.Effect<WhoCanResult>;

/** The dock's call: the result and what it was measured under. */
export interface WhoCanAnswer extends WhoCanResult { readonly measured: MeasuredUnder<WhoCanQuestion> }
export const whoCan = (q, o: WhoCanRunOptions & WhoCanMeasure) =>
  Effect.all({ measured: measuredUnder({ ... }), result: whoCanRows(q, o) }).pipe(Effect.map(({ measured, result }) => ({ ...result, measured })));
```
- `answerOfRows` takes `measured` only in the dock's wrapper.
- `WhoCanSession` keeps calling `whoCan`, and the CLI calls `whoCanRows` with no placeholder values.
- The surface gains `whoCanRows`, `WhoCanResult`, `WhoCanRunOptions` and `WhoCanMeasure`. This is a breaking change, which the
  owner accepts (2026-11-12).
- The agreement runners at `packages/devtools/test/agreement/runners.ts:612,658` drop their placeholder grants too.

### WR-B-04: Gate 13's Tools check silently skips a bin-only package whose built `Toolkits.js` moved or was renamed

**File:** `scripts/check-api-surface.mjs:584-586`
**Issue:**
- `if (!existsSync(join(ROOT, where, "lib", "src", "mcp", "Toolkits.js"))) continue;` decides whether a package serves tools from
  where one build file happens to be.
- **Failure scenario:** a refactor renames `mcp/Toolkits.ts`, or moves `ReadToolkit`. The CLI keeps serving tools, and
  `spec/overview.md`'s Tools table keeps its rows. The check then reads neither and passes on any drift, including a write tool
  added to the read-only set and never documented.
- T-127-86 and T-127-101 depend on this check, and the phase's rule is that "every new gate check is seen failing once".
**Fix:** decide from the document as well as the build, and refuse when the two disagree:
```js
const rows = toolsTableOf(overview, pkg.name) ?? [];
const built = existsSync(join(ROOT, where, "lib", "src", "mcp", "Toolkits.js"));
if (!built && rows.length === 0) continue;               // serves no tools, documents none
if (!built) { fail(where, `[tools-build] ${pkg.name}'s Tools table has rows but lib/src/mcp/Toolkits.js is missing`); continue; }
if (rows.length === 0) { fail("spec/overview.md", `[tools] ${pkg.name} serves tools and its section holds no Tools table.`); continue; }
```
Add a planted case: rows present and the module missing must fail.

### WR-B-05: `isBinOnly` exempts a package with a `bin` and a string `exports`, or no `exports`, from every surface gate

**File:** `scripts/lib/bin-only.mjs:10-11`
**Issue:**
- `!Object.hasOwn(manifest.exports ?? {}, ".")` is true when `exports` is a string (`"exports": "./index.js"`).
  `Object.hasOwn("./index.js", ".")` boxes the string and finds only index keys and `length`.
- It is also true when `exports` is absent and the root is reached through `main`.
- Each of those manifests has a root entry. With a `bin` added, it would read as bin-only, and four gates would skip its root:
  - `surface-diff.mjs:65`;
  - `check-api-surface.mjs:248` (no entry points read);
  - `check-package-install.mjs:790,851` (checks 3 and 3b);
  - the export-list snapshot.
- So the exemption is decided by a fail-open reading of a malformed or legacy shape. It is latent today, because only `@qadi/cli`
  has a `bin`.
**Fix:** bin-only only when `exports` is an object map with keys and no `"."`, and refuse the other shapes:
```js
export const isBinOnly = (manifest) => {
  const map = manifest.exports;
  const isMap = typeof map === "object" && map !== null && !Array.isArray(map) && Object.keys(map).every((k) => k.startsWith("."));
  return manifest.bin != null && isMap && !Object.hasOwn(map, ".");
};
```
Plant a `bin` + string `exports` case and a `bin` + `main` case in `surface-diff.mjs`'s self-test; each must still be treated as
rooted and refused for its missing typed entry.

## Info

### IN-B-01: Gate 13 reports an undeclared subpath twice, the second time as "a bin of a bin-only package"

**File:** `scripts/check-api-surface.mjs:416-455`
**Issue:**
- The subpath loop adds every non-`.` key to `manifestKeys` and fails an undeclared one.
- The new loop at `:446-455` then iterates all of `manifestKeys`, not only the bin keys. So the same subpath, and a wildcard key,
  fails a second time with the message "is a bin of a bin-only package", which is false for a library's subpath.
- The gate still fails as it should, but the second message misleads.
**Fix:** collect the bin specifiers in their own set and check only that set in the new loop, for example
`const binKeys = new Set(); … binKeys.add(...); manifestKeys.add(...); for (const s of binKeys) …`.

### IN-B-02: The diff lead's branch lookup (`nodeAt`) and `LeadParts` assembly are still duplicated in two packages

**File:** `packages/cli/src/mcp/DiffTool.ts:107-130`; `packages/devtools-ui/src/state/DiffView.ts:164-246`
**Issue:** 6d0410d44 moved the three word functions into `policyDiffText`, but the code that calls them is still two copies:
- `nodeAt` is token-identical in both files;
- the `branch` choice (the newer tree for a widening, the older for a narrowing) is repeated;
- the five-field `LeadParts` literal is repeated.

So the dock and the MCP can still drift on which branch a lead names.
**Fix:** add `policyDiffText.leadParts(direction, row, older, newer): LeadParts` (with `nodeAt` private beside it) and call it from
both. DiffView's lazy `compared === undefined` case maps to `older`/`newer` being optional.

### IN-B-03: `whyNotRoute` cites the wrong ADR, and the three grant routes are one body written three times

**File:** `packages/http/src/WhyNotRoute.ts:5,34-45`
**Issue:**
- The why-not grant is ADR-QD-249 (D-26). The comment cites ADR-QD-248, which is who-can and the sandbox.
- The body is byte-identical to `whoCanRoute`, and so is `remediesRoute`'s, apart from the route name.
**Fix:**
- Cite ADR-QD-249.
- Optionally, add a package-private `grantRoute(route, permission, policy, options)` that each of the three public routes calls,
  so a fourth grant cannot drift on headers.

### IN-B-04: The redis hook's plants miss the false-positive case the `.at(-1)` exists for

**File:** `scripts/check-package-install.mjs:1916-1930`
**Issue:**
- No plant puts an accepted package under a store directory whose name contains `redis`
  (`.../x_redis@1/node_modules/plant-effect/index.js`).
- No plant covers a scoped client (`@redis/client`).
- The real run covers the first, because the sandbox resolves the workspace's pnpm store, but the self-check does not. If the
  layout changes, a mutant of `.at(-1)` is caught only by an unrelated failure.
**Fix:** plant `node_modules/.store/x_redis@1/node_modules/plant-scope/index.js`, imported by relative path, as an accepted case.
Plant `node_modules/@redis/client/index.js` as a refused one.

### IN-B-05: The `mcp` agreement member never asks a resource-less question, and couples `@qadi/devtools`' tests to CLI internals

**File:** `packages/devtools/test/agreement/mcpRunner.ts:45-47,16-20`; `packages/devtools/vitest.config.ts:9-10`
**Issue:**
- `const { subject, action = "read", resource = {} } = question.input` rewrites every corpus question with no resource into
  `resource: {}`, and with no action into `"read"`.
- It re-asks `evaluate` in that rewritten form, so agreement holds by construction. A corpus question whose meaning depends on
  having no resource (a `MissingResource`, a `MissingAction`) is never compared through the `check` tool.
- The member also imports five CLI `src` modules by relative path. `@qadi/devtools`' suite then breaks on CLI-internal renames, and
  needs a self-alias in `vitest.config.ts`.
**Fix:**
- Skip a question with no resource or no action, as one with ports is skipped, rather than rewriting it.
- Or move the `mcp` member into `packages/cli/test`, importing the corpus from `@qadi/devtools`' test helpers.

### IN-B-06: `causedBy` compares a server-stamped `at` with a browser-clock `coversFrom`

**File:** `packages/devtools/src/model/CommandIndex.ts:69`
**Issue:**
- A server decision's `at` is the server's clock. `coversFrom` is the page's recorder start, or its oldest Command's `at`
  (`devtools-ui/src/effect-ui/TimeTravelLive.ts:72`).
- When the server's clock is ahead, a backlog record made before recording started compares as at or after `coversFrom`. It then
  reads `NoCommandRecorded` ("none recorded") instead of `NotRecording`.
- The impact is development-only and on one machine in practice, but the two-state distinction INV-QD-516 relies on is only as
  good as the clock agreement.
**Fix:** state the limit in BEH-QD-1074 and the `causedBy` doc. Or have the recorder hold `coversFrom` as the newest record `at`
the dock had seen when recording began, which puts both sides on the record clock.

---

_Reviewed: 2026-12-13_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_



## Part C: Phase 127 (part C): Code Review Report

**Reviewed:** 2026-12-13
**Depth:** standard, deep where the change crosses packages (the joins: `@qadi/devtools`' `CommandIndex.ts`/`DockModel.ts` read to trace the call chain; the upstream bound: `packages/cli/src/devtools/Serve.ts` and `test/Bounds.test.ts` read to confirm the callers)
**Files Reviewed:** 58
**Status:** issues_found

## Summary

Part C covers the island (`@qadi/devtools-ui`: the `#joins` condition, the cause column, the trace chip, the upstreams strip item, the
Command index the time-travel recorder keeps), the React sandbox read fix, and the newsroom and plain-page examples (the CLI-served dock
e2e, the joins e2e, the Effect DevTools layer, the loopback bind).

No blocker. The development-only boundary of the joins holds by every path I could find. The clipboard write goes only through
`Clipboard.ts`, from a click. No house rule is broken in the new `src` (no `as`, no `switch`, no async/Promise/`.then`, no `Date`, no
`node:*`; the third Selection API call is documented in AGENTS.md §13). The `SandboxRead.ts` fix, which skips caching a promise that
settled synchronously, is correct.

The two warnings:
- the dock reads the Command index during render, and nothing tells it when the index changes (carried item 1);
- the newsroom's documented "production pair", `pnpm start`, runs with `NODE_ENV` unset. Its deployment then defaults to development,
  so the new Effect DevTools layer sends every evaluation span, subject ids included, to `ws://localhost:34437`.

The infos are edge cases in how the join words a miss (clocks from two machines, a Command dropped from the index, a trace continued from
a span that is not a Command), and three test-quality points.

### Carried items

1. **Index change does not redraw: confirmed, WARNING (WR-C-01).** Recommended change: make the index a store, as described below.
2. **Reload attribution in `cli-devtools.spec.ts`: not a defect today, Info (IN-C-04).** The spec has a positive control (the reload's
   document request is seen before the commit), and Chromium sends network events in order. `request.frame()` cannot tell the two
   documents apart, because the main `Frame` object survives a reload. The stronger attribution is the CDP `loaderId`, which works because
   the suite runs Chromium only. The fix is in IN-C-04.
3. **Loopback bind: confirmed.** `main.ts:68` uses `NodeHttpServer.layerConfig(createServer, { host: Config.succeed("127.0.0.1"), … })`.
   The README agrees at lines 18-19 ("listens on `127.0.0.1` only") and 221-222. `EdgeUpstream.ts:61` also binds `127.0.0.1`. The e2e
   suite and the README address the server as `http://localhost:3221`, which needs the client to fall back from `::1` to IPv4. Chromium
   does, Node ≥ 20's `autoSelectFamily` does (engines are ≥ 22.12), and the recorded runs pass. That is a residual dependency, not a
   defect. Separately, the README's "production pair" claim is wrong when `NODE_ENV` is unset (WR-C-02).
4. **`#joins`: confirmed, not a defect.** Nothing under `package.json` `imports["#joins"]` resolves to `JoinsLive` except `development`
   (the `bun.development` and `development` keys). `types` and `default` resolve to `JoinsOff`. The `exports` map is closed (`.`,
   `./react`, `./effect-ui`, no wildcard), so `lib/joins/JoinsLive.js` cannot be imported. `git grep` finds no import of `JoinsLive`
   outside its own package's tests and the vitest alias. The fences around it are four: `sandbox-dev-only` with its planted reaches
   (`check-house-style.mjs:5652-5659`), gate 14 checks 3e and 3m, `check-bundle-sentinel.mjs` (`ABSENT_EVERYWHERE`), and both production
   e2e specs. The chip's copy is `TraceChipRow.copy`, which is `Effect.runFork(copyText(chip.traceId) …)` wired only to the button's
   `onClick` (`Inspector.tsx:352-361, 371`). `traceChipOf` returns `undefined` under `JoinsOff` (`chip: false`), so a production dock has
   no button.
5. **17th upstream: confirmed bounded, not a defect.** The only caller that hands more than one label is the CLI island (`cli/island/main.ts:66`).
   `Serve.ts:142` refuses more than `MAX_UPSTREAMS` with `TooManyUpstreams` before the listener is acquired, and `cli/test/Bounds.test.ts`
   pins `src/Bounds.ts` to the dock's 16. `devtoolsMount` (`arg(Array.isArray)`) and `mountDevtools` pass a host's own value. There,
   `validateMountOptions` throws a named refusal before anything moves, on mount and on `configure` (`Mount.ts:280, 532`), as it does for
   every other option. That is the island's stated contract.

## Warnings

### WR-C-01: The cause join reads the Command index during render, and nothing redraws when only the index changes (carried item 1)

**File:** `packages/devtools-ui/src/state/CauseView.ts:27-30`, `packages/devtools-ui/src/dock/Log.tsx:333`, `packages/devtools-ui/src/dock/panels/Inspector.tsx:206`; cause in `packages/devtools/src/model/DockModel.ts:585, 603, 838-857, 950`

**Issue:**
- `joinRead(joins, model)` calls `model.commands()` while React renders.
- `model.commands` returns the model's `commandIndex` variable, which is no store.
  - It is refreshed by `readCommands` in two cases: from a `timeline.subscribe` listener (line 603), and on the questions interval (line 850), where only `bounds.refresh()` follows.
  - Neither path notifies a store the Log or the Inspector subscribes to.
- So the cause cells are correct only if some unrelated store change (`model.dock`, `grid.keys`, `grid.window`, …) re-renders the grid after the index moved.

Concretely:
- **The interval path.** A `CommandStarted` recorded after the last record arrived is picked up by the interval read. No row is redrawn, so:
  - a row whose trace that Command started keeps reading `none recorded` until the next record arrives;
  - a selected row's Inspector `caused by` line keeps reading `none recorded` until the selection changes.
  - Example: a Command that continues an earlier trace through `Command.withParentSpan`. Its `CommandStarted` carries the earlier trace id, after that trace's decisions are already drawn.
- **The record path works only by accident of ordering.**
  - `dock.setTimeline` is registered at line 585, *before* `readCommands` at line 603. So the dock store notifies React first, and the index is re-read second.
  - It reads correctly only because React 19's `createRoot` defers a `useSyncExternalStore` update to a microtask.
  - It reads the previous index if the dispatch happens inside `flushSync`/`act`, if a legacy root renders synchronously, or if a listener is reordered.

The impact is presentation only (INV-QD-478 holds: no verdict moves). But the column is the join's whole output, and a stale
`none recorded` is the misreading INV-QD-516 is written against.

**Fix:** Make the index a store and have the two readers subscribe.
1. In `DockModel.ts`, register `timeline.subscribe(readCommands)` *before* the `dock.setTimeline` listener, so a record's own arrival never renders against the old index.
2. Expose the held index as `commandIndexStore: ReadableStore<CommandIndex | undefined>`, and notify only when the identity `newestCommands(read())` returns changes. `TimeTravelLive`'s snapshot is cached until a `CommandStarted`, so an idle page notifies nothing.
3. In `CauseView.joinRead`, take the index value instead of the model. `DecisionGrid` and `Detail` read it with `useStore(model.commandIndexStore)`:

```ts
// DockModel.ts
const commandStore = makeExternalStore<CommandIndex | undefined>(undefined);
const readCommands = () => {
  const read = held.commands;
  const next = read === undefined ? undefined : tryRead(read) ?? commandStore.getSnapshot();
  if (next !== commandStore.getSnapshot()) commandStore.set(next); // one notify per real change, interval included
};
timeline.subscribe(readCommands);                       // first
timeline.subscribe(() => dock.setTimeline(...));        // then the dock
// Log.tsx / Inspector.tsx
const index = useStore(model.commandIndex);
const join = lane ? undefined : joinRead(joins, index);
```

Add a row to the `bounds` store-members table for the new store, and a dock test: draw a row, record its `CommandStarted` afterwards, advance the interval, and expect the cell to read the Command without another record.

### WR-C-02: `pnpm start`, the README's "production pair", runs as a development deployment, so the new Effect DevTools layer ships every span to `ws://localhost:34437`

**File:** `examples/effect-ui-newsroom/src/server/EffectDevtools.ts:22-27`, `examples/effect-ui-newsroom/src/server/app.ts:80-86`, `examples/effect-ui-newsroom/package.json` (`"start": "node dist/server/main.js"`), `examples/effect-ui-newsroom/README.md:19-20, 236-237`

**Issue:**
- **The default is development.** `deploymentOf` reads `Config.withDefault(Config.String("NODE_ENV"), "development")`. Any value other than `"production"`, including none, is a development deployment.
- **The new layer inherits that default.** `effectDevtoolsWith` makes `DevTools.layer()` follow the same answer (`deployment === "production" ? Layer.empty : devtools`).
- **`start` sets no `NODE_ENV`.** The README calls `pnpm build` and `pnpm start` "the production pair", but `start` is `node dist/server/main.js`, so it runs as a development deployment. It then:
  - mounts every devtools route, which was already the case;
  - and, new in this phase, installs Effect's DevTools tracer.
- **That tracer has no off switch.** It connects to `ws://localhost:34437` every 3 s forever (`DevToolsClient.js:77-91`, retried at debug log level, so nothing tells the operator).
- **It sends every span to whatever local process holds that port**, including the `qadi.evaluate` span with its `qadi.subject_id` attribute.

This contradicts two claims:
- The README (line 236-237): "A production server provides no layer and sends no span."
- `EffectDevtools.ts`' own header: "a production server provides no DevTools tracer and sends no span, whatever the build or the host".

Only the Playwright config sets `NODE_ENV: "production"` (`playwright.config.ts:51`), so no test sees the default.

**Fix:** Fail closed in both places, so an unset `NODE_ENV` is never development:

```json
"start": "NODE_ENV=production node dist/server/main.js"
```

```ts
// EffectDevtools.ts: provide the tracer only for an explicit development deployment
export const effectDevtoolsWith = <E, R>(devtools: Layer.Layer<never, E, R>) =>
  Layer.unwrap(
    Effect.map(Config.withDefault(Config.String("NODE_ENV"), "production"), (mode): Layer.Layer<never, E, R> =>
      mode === "development" ? devtools : Layer.empty),
  );
```

Also add a test case to `EffectDevtoolsTrace.test.ts`: with no `NODE_ENV` in the provider, expect no connection and no span. Better still, make `deploymentOf` itself default to `"production"`, so the routes fail closed too, since `dev` already sets `NODE_ENV=development` explicitly.

## Info

### IN-C-01: `NotRecording` versus `none recorded` compares a server's clock with the browser's

**File:** `packages/devtools-ui/src/effect-ui/TimeTravelLive.ts:72` (`coversFrom: … startedAt`, taken from the page's `Clock`); compared in `packages/devtools/src/model/CommandIndex.ts:70` against `record.at`, the sink stamp of the process that evaluated

**Issue:** For a server decision (every decision the join exists for, DVJOIN-02), `record.at` comes from the server's clock and `coversFrom` from the browser's. With skew between the two:
- a decision made before recording started reads `none recorded` ("no command recorded for this trace") instead of `not covered`;
- or the other way round.

The examples run on one machine, so they never show it. A development server on another host or in a VM can.

**Fix:** Keep the comparison on one clock. Either:
- the model stamps each timeline entry's arrival time from its own `Clock` and `causedBy` compares that arrival time with `coversFrom`; or
- the description of `NotRecording` admits the skew.

### IN-C-02: A Command dropped by the bound, whose decision arrives later, reads `none recorded`

**File:** `packages/devtools-ui/src/effect-ui/TimeTravelLive.ts:55-64, 72`

**Issue:** Once more than `COMMAND_INDEX_BOUND` Commands have started, the oldest trace is evicted and `coversFrom` moves to the oldest *held* Command's start. Take a long-running Command (a slow publish, an upload) that was evicted while still running:
- its decision is stamped after `coversFrom`;
- so `causedBy` answers `NoCommandRecorded`, "no command recorded for this trace";
- but the Command was recorded and then dropped. The sentence is false, and `NotRecording` exists for exactly this case.

**Fix:** Keep the trace ids of evicted Commands in a small bounded set (or a count-min of them) and answer `NotRecording` for a hit. A cheaper alternative is to set `coversFrom` to the eviction time (the page's `Clock`, which also needs IN-C-01's single clock).

### IN-C-03: A trace continued from a span that is not a Command attributes earlier decisions to a later Command

**File:** `packages/devtools-ui/src/effect-ui/TimeTravelLive.ts:57` (the first `CommandStarted` per trace is kept, with no start time held in `byTrace`)

**Issue:** `Command.withParentSpan` accepts any `SpanContext` (`Tracer.Span` and `ExternalSpan` match its shape). Suppose a Command continues the trace of a query fetch or of a page-load request:
- decisions made in that trace *before* the Command existed read `caused by Command X`;
- under WR-C-01 they do so only after a redraw.

T-127-38's claim, "the join is by exact traceId from `CommandStarted`", holds. But the README's phrase "the Command that caused it" overstates it in this case.

**Fix:** Either:
- hold the Command's start `at` in the index and answer `Command` only for a record at or after it (with IN-C-01's single clock); or
- state the limit in `README.md`'s "Joining a decision" section.

### IN-C-04: The reload case attributes requests to documents by event order (carried item 2)

**File:** `examples/effect-ui-newsroom/e2e/cli-devtools.spec.ts:177-192`

**Issue:** The case counts requests after the main frame's first `framenavigated`. That relies on Playwright delivering the old document's request events before the commit:
- it is true for Chromium's CDP ordering and has a positive control;
- but it is not a documented contract;
- `request.frame()` cannot separate the two documents, because the main `Frame` object survives a reload.

**Fix:** Attribute by the document's CDP `loaderId`. The project runs Chromium only, so this is available:

```ts
const cdp = await page.context().newCDPSession(page);
await cdp.send("Network.enable");
const sent: Array<{ loaderId: string; type: string; path: string }> = [];
cdp.on("Network.requestWillBeSent", (e) => sent.push({ loaderId: e.loaderId, type: e.type ?? "", path: new URL(e.request.url).pathname }));
await page.reload();
// …
const doc = sent.find((e) => e.type === "Document" && e.path === "/");
expect(doc, "the control: the reload's document request").toBeDefined();
expect(sent.filter((e) => e.loaderId === doc!.loaderId && (e.path.startsWith("/u/") || e.path.startsWith("/qadi-cli/")))).toEqual([]);
```

### IN-C-05: The first joins case checks only one direction of the "exactly" its docblock claims

**File:** `examples/effect-ui-newsroom/e2e/dev/joins.spec.ts:8-9, 124-128`

**Issue:** The header says "the Command's own rows are exactly the rows that carry the request's trace". The case checks only that every row naming the Command carries that trace (line 128). A row under the trace whose cell reads `none recorded` would pass, and that is the failure WR-C-01 can produce.

**Fix:** Also assert the converse:

```ts
const traced = (await readRows(page)).filter((row) => row.trace === trace);
expect(traced.filter((row) => row.cause !== dockText.joins.cell(command(FIRST_DRAFT))).map((row) => row.index)).toEqual([]);
```

### IN-C-06: `startEdgeUpstream` leaks its listener and handler on a failure after `Scope.make`

**File:** `examples/effect-ui-newsroom/e2e/support/EdgeUpstream.ts:41-68`

**Issue:** If the listener cannot bind, or reaches `Effect.die` at line 63, or `serveEffect` fails, the effect fails while two things stay open:
- the scope that holds the bound socket is never closed;
- `dispose` of the web handler is never called.

The Playwright worker then holds a listening socket for the rest of the run, and `edges.push` was never reached, so `afterEach` cannot stop it.

**Fix:** Close on failure:

```ts
}).pipe(Effect.onError(() => Scope.close(scope, Exit.void).pipe(Effect.andThen(Effect.promise(dispose)))))
```

(Hoist `scope` and `dispose` so the handler can reach them, or wrap the body in `Effect.acquireUseRelease`.)

---

_Reviewed: 2026-12-13_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard (deep on the cross-package join and the upstream bound)_
