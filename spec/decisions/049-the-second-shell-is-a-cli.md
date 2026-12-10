# ADR-QD-049 — The second shell is a CLI, not a served page

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-049                                   |
> | Revision       | 1.1                                            |
> | Effective Date | 2026-08-24                                     |
> | Status         | Accepted — amended by ADR-QD-249 and ADR-QD-250 |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.1 (2026-12-10): Revision 1.1: the deciding argument is the bundle as one asset built by the CLI's own build:island step and verified in the packed artifact, and the served page is decided, the CLI serves the island (ADR-QD-249, ADR-QD-250, CCR-QD-572)<br>1.0 (2026-08-24): Initial release (CCR-QD-068) |

---

## Context

Three of Qadi's six deployments have nowhere to put an in-page dock: a
backend-only service, a serverless function, and a replicated server. Their
decisions are reachable — `/__decisions` serves them and `ingest` merges several
processes into one timeline ([ADR-QD-046](./046-a-decision-feed-is-sse-and-guarded.md)) —
and the model that merges them imports no React
([ADR-QD-047](./047-a-headless-devtools-model.md)). So a second shell is a
second *presentation*, not a second implementation.

[ADR-QD-047](./047-a-headless-devtools-model.md) considered a served dev page
and rejected it **on cost rather than merit**, deferring the choice. This
records the choice.

## Decision

**A CLI**, reading `/__decisions` and rendering the merged timeline to a
terminal. Not a page served by `@qadi/http`.

The deciding argument is that the bundle is **one asset, built by the CLI's own
`build:island` step and verified in the packed artifact**. The CLI is `tsc`
output like everything else this repository ships, plus one Vite-built island
(`packages/cli/island-dist/`, listed in `files`) that `qadi devtools` serves on
loopback. The root `build` runs `build:island` after `tsc -b tsconfig.build.json`,
and gate 14 (`node scripts/check-package-install.mjs`, check 3l) asserts in the
tarball that `island-dist/index.html` and every file it names are present. The
asset is not a second build graph: `tsconfig.build.json` still builds the
library and the bin, the island has its own `tsconfig` inside `pnpm typecheck`,
and the one thing the two share is the packed artifact, which is where
[ADR-QD-033](./033-the-packed-artifact-is-the-product.md)'s lesson (a graph
that looks built and ships nothing) is checked.

> The deciding argument of revision 1.0, superseded: *"The deciding argument is
> that a CLI needs **no bundler**. It is `tsc` output like everything else this
> repository ships, and the seam it needs already exists: `sourceFromEventSource`
> takes an `open` callback precisely so a runtime without a global `EventSource`
> can supply its own reader — which Node needs anyway, because it has none at the
> version this repository targets."* The `open` seam is still how a runtime
> without `EventSource` reads the feed (the CLI reads it through `sourceFromStream`,
> which is fetch-based, [ADR-QD-237](./237-the-devtools-source-is-fetch-based-states-its-connection-and-counts-its-gaps.md)).
>
> *"A served page needs a bundler, an embedding step in `pnpm build`, and
> therefore a second build graph beside `tsconfig.build.json`. `@qadi/promise`
> was missing from that file for six commits and nobody noticed
> ([ADR-QD-033](./033-the-packed-artifact-is-the-product.md)), because `pnpm
> typecheck` uses a different graph and leaves something on disk that looks like
> a build product. Adding a second graph is not free, and the thing it would buy
> — a browser view for deployments that have no browser — is the weaker half of
> the case."* Superseded because the page is now part of the CLI, built by the
> package's own step and checked in the tarball, so the cost the paragraph
> counted is paid once and verified.

A CLI also reaches somewhere a page cannot: a production host over SSH, which is
where a backend-only service is usually being debugged.

## Consequences

- (+) One new build step, the island's, run by the root `build` and checked in the packed artifact, so `pnpm check` remains the whole definition of done.

  > Revision 1.0: *"No new build tooling, so `pnpm check` remains the whole definition of done."* Superseded by the island's `build:island` step.

- (+) The model is consumed exactly as the dock consumes it, so a divergence
  between the two shells is a test failure rather than a design drift.
- (+) Works where a browser cannot.
- (−) The repository's first `bin` entry, and `check-package-install.mjs` will
  need to know about it.
- (−) A terminal cannot render the explanation tree as richly as the dock does.
  It is a log reader first; the inspector is a stretch goal.
- (−) The three page-less deployments **still have no surface** until this is
  built. The documents say so rather than implying otherwise.

## Decided since

A served page follows: **the CLI serves the island.** `qadi devtools <url…>`
serves the pre-bundled dock on loopback with a local proxy to the configured
upstreams ([ADR-QD-249](./249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md)),
and the CLI is an application with its own runtime, dependencies and asset
([ADR-QD-250](./250-the-cli-is-an-application-effect-as-a-dependency-the-runtime-in-one-bin-and-a-bundled-island.md)).
The reason beyond "a page would be nicer" is that a developer on a backend-only
service can open the same dock against a remote server without adding anything
to that server.

> The revision 1.0 text, superseded: *"## Not decided here — Whether a served
> page follows later. If one ever does, this decision does not forbid it — it
> says the CLI comes first, and that a bundler needs a reason beyond 'a page
> would be nicer'."*
