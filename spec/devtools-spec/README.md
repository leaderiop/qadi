# Qadi Devtools — design documentation

Drafted 2026-08-22 from the devtools design session; **audited against the code
on 2026-08-24 and substantially corrected** (CCR-QD-060).

## Read this first

The original drafts were a well-researched UI design written against a data
model that did not exist. Every one of their fourteen ADR cross-references
resolved and their vocabulary rules were right — the design session understood
Qadi's semantics. What it never checked was whether the data was reachable.

Three findings, from three parallel audits:

1. **`@qadi/core` had no observer channel of any kind.** No `PubSub`, no queue,
   no callback, no sink — ADR-QD-009 had deleted all four that once existed, and
   `DecisionHistory` is a *read* port whose header rejects writing.
2. **A span cannot carry what six of the seven screens need.** Attributes are
   flat primitives; a `Trace` is a tree. And a `Tracer` must be in the fiber's
   context *before* evaluation, so "mounting the devtools adds a consumer" was
   false — layering does, at runtime construction, by the app author.
3. **The pairing story was designed out of the evaluator.** `evaluate` minted a
   fresh id per call with no way to supply one, and the client half recorded
   nothing when server and client agreed — the common case.

[ADR-QD-044](../decisions/044-an-optional-decision-sink.md) and
[behaviour 24](../behaviors/24-decision-sink.md) closed (1), (2) and half of (3).
The documents here now describe what exists, and mark every remaining gap
**Gap** rather than leaving it to be found during implementation.

## Contents

- [`00-overview.md`](./00-overview.md) — scope, audiences, the six topologies,
  where the data comes from, and the feature set marked by what its data plane
  can supply
- [`01-shell.md`](./01-shell.md) — dock overlay + element-picking lens, and the
  CLI shell for the deployments a host's dock cannot serve
- [`02-screens.md`](./02-screens.md) — all seven screens, the Pins screen and the Access and Sandbox screens, with the
  gaps named

  > Superseded 2026-12-15 (CCR-QD-617): "all seven screens and the Pins screen, with the gaps named". Phase 126 added
  > sections 9 and 10.
- [`adr-draft-devtools-reads-sinks.md`](./adr-draft-devtools-reads-sinks.md) —
  **withdrawn**, superseded by ADR-QD-044; kept because what it got wrong is
  worth knowing
- [`adr-draft-unified-stream.md`](./adr-draft-unified-stream.md) — one timeline
  paired by evaluation id; partly implementable now, with the remainder named
- [`index.yaml`](./index.yaml)

`Qadi Devtools UI Mock.html` is a self-contained hi-fi mock in a templating
dialect — a design artifact, not runnable code and not part of any build.

## Claims of absence

Every statement in this folder that something is absent, unavailable or unbuilt is
registered here with the reason it is still true. `scripts/check-devtools-claims.mjs`
fails on an unregistered one **and** on a row that no longer matches anything, so
closing a gap and deleting its row go together — the rule `spec/overview.md` states
for exports, applied to prose: omission is allowed, **silent** omission is not.

This table exists because the folder held seven false claims at once and nothing
could have caught them (CCR-QD-074). It is a net rather than a proof: a claim worded
around the phrase list goes through, and "Partial" — how two screens sat stale for
six increments — is not on it.

A superseded claim kept as a `>` blockquote under a correction needs no row. That is
already how these documents preserve history, so history is exempt by construction.

| File | Phrase | Count | Still true because |
| ---- | ------ | ----- | ------------------ |
| `01-shell.md` | unobtainable | 1 | **Not a claim.** Prose *describing* the withdrawn one, in the correction that closed the lens gap: "What did not follow is that instances are unobtainable" |
| `02-screens.md` | unobtainable | 1 | **Not a claim.** Same: "The other half was declared unobtainable below and was not" |
| `01-shell.md` | not built | 4 | The CLI shell's four exclusions, each decided in [ADR-QD-249](../decisions/249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md): no MCP server over HTTP (a listener would lend the token to another caller), no `Live` source for an agent (DVMCP-02, INV-QD-515), no command that opens a trace in Effect DevTools (the installed protocol has no request that drives its view, DVJOIN-01), and no caused-by join on a React host (only the Effect UI recorder keeps the Command index, DVJOIN-02) |
| `02-screens.md` | not built | 1 | A server-side view-as is not built: it would carry a subject identity on the wire, so the Sandbox screen is the browser's alone (DVV2-02, [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md)) |

The two "Not a claim" rows are the cost of a phrase list rather than a parser — a sentence
that names a withdrawn claim reads the same as one making it. Registering them is
cheap and keeps the table a complete register of where these documents discuss
absence at all.

> Retired 2026-12-13 (plan 127-35, CCR-QD-576): the rows for `01-shell.md` and `README.md` "is not written", `README.md`
> "not built", `00-overview.md` "not presentable" and `00-overview.md` "needs an aggregator's page" (2). Each said no CLI
> shell existed; `@qadi/cli` is that shell, and each sentence now describes it, its old text kept as a blockquote. The
> sentence above read "The last two rows are the cost of a phrase list…", when the last two rows were the topology table's.

## Status

No BEH/ADR numbers are allocated to the documents in **this folder**. Identifiers
are permanent (QADI-PROC-01), so allocation waits for the CCR that accepts them;
the withdrawn draft never received one and never will. The *implementation* is
specified normatively elsewhere — see
[behaviour 27](../behaviors/27-devtools-timeline.md) and
[ADR-QD-047](../decisions/047-a-headless-devtools-model.md) — and where these
documents and those disagree, those win.

**Built.** The data plane (ADR-QD-044), the transport (ADR-QD-045, ADR-QD-046),
and the surface: `@qadi/devtools` ships a headless model — sources, timeline,
verdicts, pairing, the policy/trace zip, filters, selection, simulation, port
calls, gate instances and diagnostics sampling — and `@qadi/devtools-ui` draws **all seven
screens**, the Pins screen Phase 125 added and the Access and Sandbox screens Phase 126 added, eleven tabs, in a dock island
the host mounts (ADR-QD-242). Since phase 123 a team adopts it in
**two calls** (ADR-QD-245, [behaviour 37](../behaviors/37-devtools-presets.md)):
`devtoolsServer` (`@qadi/devtools/server`) on the server owns the log, the port-call collector and
the guarded routes, and `<QadiDevtools url="/api" />`, `mountDevtools(element, { url })` or
`devtoolsMount({ url })` in the browser owns the stream, the diagnostics reading and the subject-keyed
rebuild. A production server mounts only the routes it names, and every build but `development`
loads the dock only after the server's diagnostics route answers 200. Since phase 124 the inspector explains a decision
(why-not with verified remedies for a holder of the remedies grant, a trace, the raw record) and a `Changes` tab diffs two log
points ([behaviour 38](../behaviors/38-devtools-explaining.md), ADR-QD-246).

> Superseded 2026-12-15 (CCR-QD-617): "…draws **all seven screens**, and the Pins screen Phase 125 added, in a dock island
> the host mounts". The sentence predates Phase 126's Access and Sandbox tabs.

> Superseded 2026-12-07 (CCR-QD-553): "…and `@qadi/devtools/react` renders **all seven
> screens** in a dock the host mounts." The React panel was replaced by the island in CCR-QD-546, and
> `@qadi/devtools/react` now holds only the hooks over the feeds.

Screens 3 to 6 landed in CCR-QD-068, the subject simulator in CCR-QD-070, port
calls in CCR-QD-071, hydration counts in CCR-QD-072, and the React panel's
per-instance view and lens in CCR-QD-073.

**Built since Phase 127: the second shell.** The three topologies with no browser page are read by
`@qadi/cli` ([ADR-QD-249](../decisions/249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md),
[behaviour 41](../behaviors/41-devtools-beyond-the-browser.md)), the **CLI**
[ADR-QD-049](../decisions/049-the-second-shell-is-a-cli.md) decided on, over the same framework-free model:
`qadi tail` and `qadi explain` in a terminal, `qadi devtools` serving the island's production build on loopback,
and `qadi mcp` serving an agent read-only tools over stdio ([01-shell.md](./01-shell.md#the-cli-shell)). What it
leaves out is registered in the table above against `01-shell.md`.

> Superseded 2026-12-13 (plan 127-35): "**Not built.** The three topologies with no browser page still have no
> rendered surface: … [ADR-QD-049] decided it should be a **CLI** rather than a served page, and it is not written." It is
> written, as `@qadi/cli`.

> **Corrected in CCR-QD-074.** This section read "**Not built.** Screens 3 to 6…
> Screen 7 needs rescoping rather than implementing" for six increments after
> they were built. Nothing gates the prose in this folder — `pnpm check`'s
> spec gates verify indexes, cross-references and link integrity here, and
> `spec/overview.md`'s API-surface gate does not reach it. Every claim about
> what exists is therefore maintained by hand, which is what CCR-QD-025 and
> CCR-QD-034 already recorded going wrong twice elsewhere.

The dock needs **no frontend build tooling**: `tsc` only, its styles one constant text adopted into its shadow root
(BEH-QD-934), and nothing that runs on import. That last point is a constraint rather
than a preference, because `@qadi/devtools-ui` and `@qadi/devtools` declare `"sideEffects": false` and a
bundler may drop a module whose only job is a side effect.

> Superseded 2026-12-15 (CCR-QD-617): "`tsc` only, styles as inline objects, … because `@qadi/devtools` declares
> `"sideEffects": false`". The island replaced the inline objects with one adopted stylesheet (CCR-QD-546), and the dock is
> `@qadi/devtools-ui`'s.

> **Corrected in CCR-QD-076.** This paragraph read "The repository still has **no
> frontend build tooling** — no bundler, no CSS pipeline, no dev server, no
> example app — and the dock is built to need none". The first half is no longer
> true: `examples/nextjs-newsroom` is a Next.js application, it is a workspace
> package, and it is step 15 of `pnpm check` (`pnpm --filter @qadi/example-nextjs check`). The claim it was making is, and is
> what survives above — the dock needs no build tooling, which is why it can be
> mounted in an application that has some.

That example is the SSR/hydration row of the table below, running: Effect served
by a Next.js Route Handler, decisions seeded into the browser and re-checked
there, and the dock reading both halves through one `mergeSources`. It found
seven things no test in this repository could have, which is the argument for
having built it — they are listed in `examples/nextjs-newsroom/README.md`.
