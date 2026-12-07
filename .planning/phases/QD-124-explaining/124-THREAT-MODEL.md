# Phase 124: Explaining - Threat Model

**Written:** 2026-12-07, before planning (remedies expose how to gain access, and "Copy raw JSON" is an export)
**Scope:** why-not and "Evaluate all branches", remedies and their permission and route, the trace view's new data on
the diagnostics wire, the timeline diff, "Copy raw JSON", and pausing an Effect UI page at a past log point
**ASVS level:** 1 · **Blocks on:** high (`.planning/config.json`)

Each plan's `<threat_model>` cites the rows it mitigates; `124-SECURITY.md` closes each row with a test, a file:line or an
accepted-risk entry. Decision ids (D-NN) are `124-CONTEXT.md`'s.

## 1. Assets

| Asset | Why it matters |
| ----- | -------------- |
| Remedies ("verified: this would allow") | A recipe for gaining access, and, when verified against live ports, an oracle for what the stores answer (PITFALLS M9) |
| The policy and trace in each record | Already disclosed to a read viewer (`SinkRecordFields.ts`); why-not re-presents them |
| The host's ports, reached by a `Live` simulation source | Real attribute, relationship and history answers; real load on the stores |
| The raw record JSON | An export: whatever the sink's redaction left, in one copyable string |
| The diagnostics reading's port-call and evaluate-span rows | Timing and outcome per call; a side channel on what was asked |
| The page's past Effect UI state (time travel) | Models, query results and props of every instance, held in a memory log |
| The decision log's real answers | Enforcement, which nothing in this phase may change |

## 2. Trust boundaries

| Boundary | What crosses |
| -------- | ------------ |
| browser → remedies route | the session; a 204 decides whether remedy text exists in the page |
| network → the client preset | the remedies probe's status: untrusted |
| dock → host ports (`Live` source) | simulated questions, sequential, sealed from sink and cache |
| dock → clipboard | the raw record text |
| server → browser (diagnostics wire) | port-call outcomes and evaluate-span timings, redacted by `redactPortRow` |
| host build config → library (`imports` conditions) | whether the time-travel layer is real or empty |
| live page → painted copy | recorded instance state, shown inert |

## 3. Threat register

| ID | Category | Threat | Severity | Disposition | Mitigation the plans must carry |
| -- | -------- | ------ | -------- | ----------- | ------------------------------- |
| T-124-01 | Information disclosure | **Remedies shown to a viewer without their permission**, in the why-not panel or one click away in the Simulator | high | mitigate | Own permission, own guarded route, mounted only when `remedies` is given and, in production, only when `allowInProduction` names it (D-08). Only an exact 204 grants; anything else is not granted. Not granted means absent: the remedy runner is never called and no remedy text, section or control is in the DOM, in why-not and in the Simulator's what-if (D-08, D-09). A DOM test for a granted and a refused viewer; an e2e with a reader-only viewer (D-28) |
| T-124-02 | Spoofing / Tampering | **The remedies grant is replayed or outlives a revocation**: a 204 from an earlier subject, a cached 204, a 204 kept after the permission is removed | medium | mitigate (partial) | `cache: "no-store"` request, `private, no-store` and `vary: Cookie` response, no redirects followed, probed per activation and per `subjectKey`, never cached across a subject change (123 D-09, D-12). Accepted: a revocation takes effect at the next activation or subject change, not mid-session; what the stale grant shows is derived from a policy the read permission already discloses |
| T-124-03 | Information disclosure | **The permission is read as a confidentiality boundary for the policy**, when the policy is already in every record a read viewer receives | medium | accept (documented) | The ADR and the README state it: the remedies permission governs the computed recipe and its verification runs, not the policy text; a host that must hide policy structure redacts or restricts the read permission. Why-not's ranking stays under read for that reason (D-10) |
| T-124-04 | Elevation of privilege | **A why-not or remedy run writes a fabricated decision or cache entry** that a real request later reads | high | mitigate | Every run goes through `simulate`, which shadows sink and cache (`evaluationEnvironment({ shadow: "sinkAndCache" })`, INV-QD-042). A test runs evaluate-all and the remedy runner with a real sink and cache in scope and finds both untouched |
| T-124-05 | Tampering (integrity of the answer) | **A second evaluator**: a devtools function computes a verdict from policy tags and disagrees with `evaluate` | high | mitigate | No core option and no tag walk (D-04, D-05); `POLICY_WALK_BUDGET` refuses a new walk in `packages/devtools/src` and `packages/devtools-ui/src`, with planted violations; the `whyNot` agreement member asserts sub-runs reproduce recorded branch statuses and remedy results equal `evaluate` of the edited question (D-06) |
| T-124-06 | Tampering (integrity of the answer) | **A remedy measured against other answers is shown as verified** (the simulation's input does not reproduce the recorded decision) | high | mitigate | Calibration first: no branch result or remedy appears unless `matchesBaseline` holds for the whole policy under the same input and source; otherwise a refusal naming the unseeded fields (D-06). Failure is `CouldNotVerify`, never "does not suffice" (D-07, INV-QD-006) |
| T-124-07 | Denial of service | **Evaluate-all or a remedy sweep floods the host's stores** under a `Live` source | medium | mitigate | Sequential runs, one in flight, interruptible, with the count and "causes I/O" stated before running (D-05, `sweepPlan`'s rule); the why-not list is bounded with an `omitted` count (D-03) |
| T-124-08 | Information disclosure | **The raw JSON copy exports more than the sink's audience may see** (an unprojected record, a `Question`, a simulation outcome) | high | mitigate | `rawRecordJson` takes a `TimelineEntry` only; timeline records arrive through a sink delivery and are already projected (ADR-QD-235); no other value reaches it (D-22). A byte-for-byte test against a capturing sink with the same `Redaction`, through the stream route and in-process, with a redaction that erases resource fields and the id |
| T-124-09 | Information disclosure | The copied text lingers in the system clipboard | low | accept | The user chose to copy; the text is the record they could already read. Nothing copies without a user action |
| T-124-10 | Information disclosure | **New diagnostics rows leak data**: a port call's error message, a failure cause, an evaluate span's attributes | medium | mitigate | Outcomes are closed tags (`Answered`, `Failed { kind }` with three kinds), no error text (D-11, INV-QD-044); rows pass through `redactPortRow` as today; the diagnostics route stays guarded by the read permission. The existing generative "no erased value in any encoded exit" test (Phase 120) gains the new rows |
| T-124-11 | Tampering | **A paused page acts on past state**: a painted `Can` shows a past allow and something treats it as current, or the copy issues a request | high | mitigate | Effect UI's `pause` paints an inert copy that runs no Command, query, fetch, subscription or mount, so it asks nothing and registers no gate; enforcement is server routes re-evaluating per request (AGENTS.md section 13a). One pause; resume on Resume, collapse, unmount and `subjectKey` change; the status strip says the page is paused (D-20). The e2e asserts no request while paused (D-28) |
| T-124-12 | Information disclosure | **Time travel ships to production** or shows one subject's past page to the next | high | mitigate | The layer resolves through an `imports` condition to `Layer.empty` everywhere but `development`, and examples add it in development only (D-20); a `subjectKey` change resumes and the memory log is the page's own; gate 14 resolves the packed package under both conditions |
| T-124-13 | Information disclosure | The memory log holds every instance's Model indefinitely | low | mitigate | Bounded ring (`MessageLog.makeMemory({ size })`, a stated bound); arrival stamps bounded by the timeline's capacity (D-19); both closed with the dock's scope |
| T-124-14 | Repudiation | A remedies probe or a refused grant leaves no trace for the host | low | mitigate | The route's guard logs denials like every devtools route (`logDenial`); the library prints nothing (AGENTS.md section 6) |
| T-124-15 | Information disclosure | **The timeline diff matches two different resources** after redaction erased their ids, and shows one's decision as the other's change | medium | mitigate | A record whose resource id was erased is unkeyable and counted, never matched (D-15); the diff states its scope (unkeyable, first asked, dropped between the points) (D-16) |

## 4. What must be asserted, and where

| Claim | Where |
| ----- | ----- |
| No remedy text, section or control without the grant, in why-not and the Simulator | `@qadi/devtools-ui` dock tests; Effect UI newsroom e2e with a reader-only viewer |
| The remedies route mounts only when given, only in production when named, and is guarded | `@qadi/devtools` server tests over an in-memory `HttpRouter`; `@qadi/http` route tests (403 anonymous and denied, 204 granted, cache headers) |
| Only an exact 204 grants | client preset unit tests with a stub `HttpClient` (200, 403, 404, redirect, network failure) |
| Why-not and remedy runs write nothing and cache nothing | `@qadi/devtools` test with a real sink and cache in scope |
| Calibration refuses a non-reproducing input | `@qadi/devtools` test over a record whose subject grants are unseeded |
| Sub-runs reproduce recorded branch statuses; remedy results equal `evaluate` | agreement corpus, `whyNot` member, with a pinned comparison count |
| No new policy walk in devtools | `POLICY_WALK_BUDGET`, both directions, planted violations |
| Copy equals the sink's record byte for byte | `@qadi/devtools` test through the stream route and in-process, under an erasing redaction |
| New diagnostics rows carry no erased value and no error text | Phase 120's generative exit test, extended; wire golden |
| A paused page asks nothing and resumes on each trigger | `@qadi/devtools-ui` effect-ui tests under happy-dom; newsroom e2e |
| Time travel is empty outside `development` | gate 14 resolving the packed package under both conditions |
</content>
</invoke>
