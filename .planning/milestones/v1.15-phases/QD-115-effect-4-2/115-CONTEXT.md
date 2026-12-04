# Phase 115: Effect 4.2 - Context

**Gathered:** 2026-12-02
**Status:** Ready for planning

<domain>
## Phase Boundary

The workspace develops against `effect@4.2.0`, the only version that ships `effect/ui`, and the full
gate (`pnpm check`, mutation, gates 11-14, website build and examples included) is green on it before
any later v1.15 phase lands. Requirements EF42-01, EF42-02, EF42-03.

The move is lockfile-only: no file in `packages/*/src`, any test (other than the new smoke pins) or the
example app needs an edit. A scratch copy on 4.2.0 already passed the test suite, the type tests, the BDD
suite and the doc fences (`.planning/research/STACK.md`, "How it was checked"). Not yet run on 4.2.0:
`oxlint`, `check-house-style.mjs`, `madge`, coverage thresholds, Stryker, `spec:verify:strict`, gates
11-14, the website build, `next build` and Playwright. This phase runs them.

Infrastructure phase: smart discuss skipped. The decisions below come from the owner's settled design
(`.planning/milestones/v1.15-CONTEXT.md`, F24), `.planning/REQUIREMENTS.md` and the stack research;
the few open choices were decided autonomously on 2026-12-02 under the owner's standing instruction
(cleanest, most complete option).

</domain>

<decisions>
## Implementation Decisions

### Dependency move (EF42-01)
- Move `effect`, `@effect/vitest`, `@effect/atom-react` and `@effect/platform-node` together, with the
  command the workspace file already prescribes:
  `pnpm update -r --no-save effect @effect/vitest @effect/platform-node @effect/atom-react`.
  `--no-save` is mandatory (without it pnpm rewrites the catalog and deletes its comments, CCR-QD-384).
  `@effect/vitest@4.2.0` and `@effect/atom-react@4.2.0` hard-require `effect ^4.2.0`; never mix with 4.1.x.
- The dev catalog keeps `latest` for the Effect packages. No literal `4.2.0` or `^4.2.0` pin replaces it
  (the file forbids pins; the lockfile makes installs reproducible).
- The `peer` catalog (`effect: ^4.0.0`, `@effect/atom-react: ^4.0.0`) is unchanged: no published range moves.
- Add exactly one named catalog to `pnpm-workspace.yaml`, under the existing `catalogs:` block:
  `peerUi: { effect: ~4.2.0 }`, with a comment stating why it is a tilde (every `effect/ui` export is
  `@stability unstable` and may change in a minor) and the drift hazard (`latest` in `catalog:` moving past
  4.2.x means widening `peerUi` in the same change; `pnpm-lock.yaml` does not record it). Wording from
  STACK.md "Exact edits for the Effect 4.2 phase (115)".
- No package manifest changes. `@qadi/effect-ui`'s manifest (the first `catalog:peerUi` consumer) is Phase 118's.
- Expected diff: `pnpm-workspace.yaml` (the `peerUi` block) and `pnpm-lock.yaml` only.
- Pinned tool versions stay as they are: `@effect/tsgo` 0.67.5 (4.2.0 compiles clean under it with the
  plugin on), `vitest` 5.1.0, `fast-check` 4.10.2. A tool refresh is a separate change, as CCR-QD-383 did.

### Smoke pins (EF42-02)
- Extend `packages/core/test/v4-api-smoke.test.ts` (the existing "effect v4 API canary") with pins for the
  4.2 APIs this milestone depends on, each a behavioural assertion, not a mere import:
  - `effect/crypto`: `Mac` (HMAC), `Digest`, `WebCrypto` (what `subjectKeyOf` will use in Phase 116,
    runtime-neutral, no Node built-in).
  - `AsyncResult.success(value, { waiting })` producing a waiting success (what `outcomeOf` reads).
  - `Hash.string` (the sync hash the policy reference will use).
  - The 4.2 `Cookies` shape: `Cookies.cookies` is a `ReadonlyArray<Cookie>`, read through
    `Cookies.get`/`Cookies.getValue` (the `cookies.cookies[name]` record form is gone).
- Each pin cites its 4.2.0 source location the way the existing canaries do, and follows house style
  (namespace submodule imports, `it.effect`, `Effect.fn`/`Effect.gen`, no `as`/`any`/`!`).
- Tests stay in `packages/core/test` (the smoke file's home). A new test must not introduce a
  `qadi.` span-key literal, a `"qadi_…"` metric id literal or a negative type pin (budgets in AGENTS.md §6).

### Gate and records (EF42-03)
- A full `pnpm check` (not `check:pr`) must exit 0 on 4.2.0: mutation, gates 11-14, website build and
  examples included. Run `astro check`/the website step with stdin closed (`< /dev/null`), a known
  interactive-prompt quirk recorded in STATE.md (Phase 29).
- `AGENTS.md`'s version mentions name 4.2.0: the §4 `Effect.catchTags` note (`AGENTS.md:226`, "the installed
  `effect@4.1.2` still ships `Effect.catchTags` with an object-form signature") is re-verified against
  4.2.0 (`Effect.ts:4998` in 4.2.0 still has it) and its version updated; `no-catchtags-object-form` stays.
- Record the bump as one CCR row in `spec/README.md`'s change register, in the shape of CCR-QD-383
  (4.0.0 → 4.1.2): lockfile move, dev catalog still `latest`, `peer` catalog unchanged so no published
  range moves, the new `peerUi` catalog, AGENTS.md §4 note re-verified. Allocate the id with
  `node scripts/next-id.mjs`; revise documents with `scripts/spec-revise.mjs` (always pass `--date`).
- No changeset: no published range or public API moves.

### Claude's Discretion (decided autonomously, 2026-12-02)
- **AGENTS.md §16's second catalog**: §16 says `catalog:peer` expands verbatim at pack time. The mention of
  `catalog:peerUi` lands with its first consumer, `@qadi/effect-ui` (Phase 118, EUI-02), not here: a house
  rule describing a package that does not exist yet would be a false claim. Rejected: adding it now.
- **`peerUi` drift guard**: the comment in `pnpm-workspace.yaml` is this phase's guard; the executable
  check that the installed `effect` satisfies `peerUi` is `v4-ui-smoke.test.ts` in Phase 118 (EUI-13).
  Rejected: a `pnpm check` step comparing `peerUi` to the lock (a second definition of "done", AGENTS.md §15).
- **`Effect.fn`'s new `captureStackTrace: false` option**: not adopted. §5 says converting anything outside
  its table needs a benchmark first; the 2.7-2.9 µs figures are 4.1.2 measurements and stay as history.
- **Historical "measured on 4.1.2" source comments** (`packages/core/src/PortKey.ts:33`,
  `packages/http/src/AuthorizeRequest.ts:166`, `packages/react/test/RegistryOwner.test.ts:308`): left as
  they are; they record a measurement, not the installed version.
- **If a gate fails on 4.2.0**: fix the root cause in this phase (it is the gate this phase exists to make
  green), recording any behaviour-visible change in the CCR row. A failure that needs a source behaviour
  change beyond a version mention is a blocker to surface, not to paper over.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `pnpm-workspace.yaml`: the `catalog:` block (Effect entries at `latest`), the `catalogs.peer` block, and
  the comment that prescribes the `--no-save` update command.
- `packages/core/test/v4-api-smoke.test.ts` (279 lines): the "effect v4 API canary" `describe`, with
  `it.effect` pins for `Context.Service`, `catchTag` array form, recursive `Schema.Union`, `Match.tagsExhaustive`,
  `Brand`, Metric registry isolation and cause rendering. New pins join this `describe`.
- `scripts/next-id.mjs` (allocate the CCR id), `scripts/spec-revise.mjs` (revision lines; pass `--date`).

### Established Patterns
- CCR-QD-383 (`spec/README.md:321`) is the precedent row for an Effect lockfile bump: no changeset, no
  published range moves, AGENTS.md version note re-verified.
- AGENTS.md §1 namespace imports (`import * as Hash from "effect/Hash"`), `.ts` relative extensions,
  `import type` for type-only imports.
- Run vitest from the repo root with `--project <pkg>` (running inside a package dir fails at collection).
- `pnpm check` is the one definition of done; `pnpm check:pr` is it minus mutation.

### Integration Points
- `pnpm-lock.yaml` `catalogs.default` and the `@effect/*` snapshots.
- `AGENTS.md` §4 (`:226`), `spec/README.md` change register and its Document Control revision line.
- Behaviour changes in 4.2.0 the repo is exposed to (all tests passed in the scratch copy; re-read if a gate
  fails): Atom registry seeding (`reactivity/AtomRegistry.ts`), `Metric` per-wrapper series caches (key is
  now a JSON tuple of type, id, description, sorted attributes), `Effect.race`/`timeoutOption` loser
  handling (`GuardedStoreCall.ts:83`, `PortDerivation.ts:402`, `DecisionStream.ts:415`),
  `HttpRouter.toHttpEffect` building its own router (the example's `toWebHandler`).

</code_context>

<specifics>
## Specific Ideas

- The `peerUi` catalog comment wording is in `.planning/research/STACK.md` ("Exact edits for the Effect 4.2
  phase (115)"); use it.
- Install size grows: `effect` unpacked 56.6 MB → 78.0 MB (+38%). Not a concern for the gate; worth one
  clause in the CCR row only if a gate's timing moves.

</specifics>

<deferred>
## Deferred Ideas

- AGENTS.md §16 naming `catalog:peerUi` → Phase 118 (with `@qadi/effect-ui`'s manifest).
- The executable `peerUi` vs installed-`effect` check → Phase 118's `v4-ui-smoke.test.ts` (EUI-13).
- A refresh of `@effect/tsgo` (0.74.1), `vitest` (5.1.2) and `fast-check` (4.11.0) → a separate change.

</deferred>
