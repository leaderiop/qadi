# Contributing

This is an index, not a tutorial — it points at the section of `AGENTS.md`
(the house-style authority) or `spec/` (the normative behavior spec) that
governs whatever you're about to touch, so you don't have to read either end
to end before your first change. It's written for whoever's making that
change next: a new contributor, future-you cold, or an agent session
starting fresh.

**Before anything**: run `pnpm check`. It *is* the definition of done — see
`AGENTS.md` §15 for why there is deliberately no separate CI step list to
drift out of sync with it.

**While iterating**, `pnpm check` (measured at 27–29 minutes per CI leg,
`check.yml`) is the wrong tool — it is the pre-push/CI-identity gate, not the
loop you run after every edit (OT-05/EY-05). Use the scoped commands instead,
and save the full gate for before you push:

- `pnpm lint` — `oxlint` plus `scripts/check-house-style.mjs`, seconds, catches
  the budgeted-exception and import-style rules AGENTS.md §1–§6 describe.
- `pnpm --filter <package> typecheck` — a scoped `tsc -b`, e.g.
  `pnpm --filter @qadi/core typecheck`, far faster than the two full builds
  `pnpm typecheck` runs at the repo root.
- `npx vitest run --project <package>` — e.g. `npx vitest run --project core`
  — the affected package's own suite, without the other eight.

- `pnpm worktree:setup` — first thing in a fresh git worktree: it installs from the
  lockfile (offline) and builds the packages, because a new worktree has neither
  `node_modules` nor `lib/`. Idempotent.
- `pnpm check:fast` — every cheap step of the gate in one command (typecheck,
  lint, circular, tstyche, the tests uninstrumented, BDD, the spec gates and the
  bench analyzer self-test), about four minutes, one line per passing step and
  the tail of the failing one. It is derived from `check` (`scripts/run-check.mjs --tier fast`), so it
  follows `check` when `check` changes. Run it before handing work back; it is
  not the gate.

None of these replaces `pnpm check` — coverage thresholds, mutation
testing, spec traceability, and the rest of the twenty-seven steps only run
there — but for the common loop (edit one package, check it typechecks and
its tests pass) they are what to reach for, and `pnpm check` is what to run
once, before you push.

Seven of those twenty-seven steps are independent Stryker mutation runs,
chained by `&&` in the `mutation` script (`package.json`). They run one after
another by decision now, not by default: ADR-QD-098 measured where the time
goes on the 4-vCPU CI runner and found mutation testing already CPU-bound
there. Two runs could only share the same four cores, and overlapping
them means more workers than cores — slowing every test, on a gate that scores
slowness (a Timeout counts as detected, and Vitest's own timeout can kill a
merely slow test). Each configuration takes Stryker's default of a worker per
core rather than a pinned four, so the step is unchanged on CI and uses every
core of a workstation. The large speed-ups that remain — incremental mode, or
test files sharing modules across mutants — each change what the gate proves;
the ADR records them as declined, with the numbers, rather than not yet tried.

**Platform notes**, since CI only ever runs `pnpm check` on `ubuntu-latest`
and these do not surface there:

- `pnpm spec:verify:strict` (step 10) shells out to `spec/scripts/verify-traceability.sh`,
  a `#!/usr/bin/env bash` script — the one non-Node, non-`tar` external
  binary the whole gate depends on. Stock Windows (cmd.exe/PowerShell with no
  WSL or Git Bash on `PATH`) has no `bash`, so completing `pnpm check` locally
  on native Windows needs one of those installed.
- `examples/nextjs-newsroom`'s own `check` (step 15, `pnpm --filter @qadi/example-nextjs check`),
  `examples/effect-ui-newsroom`'s (step 16, `pnpm --filter @qadi/example-effect-ui check`) and
  `examples/plain-page`'s (step 17, `pnpm --filter @qadi/example-plain-page check`) each drive Chromium through Playwright
  (step 16's only on a Node that meets `@effect/platform-node`'s `engines.node`,
  `>=22.19.0`; below it the run prints the skip). Playwright is pinned, and how to
  get its browser depends on the host, in three routes:
  - **macOS:** the native `playwright install chromium`, which fetches the browser
    binary only. macOS needs no OS packages, so no `sudo` and no `--with-deps`.
  - **Linux without passwordless `sudo`:** the container route. `--with-deps` installs
    OS packages and needs root, so run the example checks inside the official Ubuntu
    Playwright image for the pinned version, with podman or docker.
  - **CI (`ubuntu-latest`):** `playwright install --with-deps chromium`, which the
    examples' `check` scripts already run; the runner has passwordless `sudo`.

  `--with-deps` installs OS-level dependencies only on Linux; on macOS or Windows
  it installs the browser binary and silently skips that step.

## "I'm changing..."

| ...this | Start here |
| --- | --- |
| A service (`Context.Service`, a `Shape` interface) | `AGENTS.md` §2 |
| A layer (an implementation of a service) | `AGENTS.md` §3 — one implementation per file, own file |
| An error | `AGENTS.md` §4 — `Data.TaggedError`, unprefixed `_tag` |
| Any effectful function | `AGENTS.md` §5 — `Effect.fn`, not bare `Effect.gen` |
| Dispatch on a tagged union | `AGENTS.md` §5a — `Match`, not `switch` (four named, budgeted exceptions) |
| Anything on the forbidden list (`as`, `!`, `async`, ambient time/uuid) | `AGENTS.md` §6 |
| The `Policy` ADT itself | `AGENTS.md` §7 and `spec/decisions/002-schema-derived-policy-adt.md` |
| Decode untrusted JSON (a store, a socket, a page, a peer) | `AGENTS.md` §7a — `untrustedDecoder`; `UNTRUSTED_DECODE_BUDGET` in `scripts/check-house-style.mjs` |
| `@qadi/react` | `AGENTS.md` §13 — no React state for decisions, atoms only |
| `@qadi/promise` | `AGENTS.md` §14 — the facade may never decide anything |
| The Next.js example | `examples/nextjs-newsroom/README.md` — it consumes the packages as a stranger does, and is step 15 of `pnpm check` (`pnpm --filter @qadi/example-nextjs check`) |
| The Effect UI example | `examples/effect-ui-newsroom/README.md` — the same stranger's view of `@qadi/effect-ui` and `@qadi/http`, and step 16 of `pnpm check` (`pnpm --filter @qadi/example-effect-ui check`) |
| The plain-page example | `examples/plain-page/README.md` — the dock mounted into a framework-free page under a strict style policy and a hostile stylesheet, and step 17 of `pnpm check` (`pnpm --filter @qadi/example-plain-page check`) |
| A test | `AGENTS.md` §10; coverage thresholds are gated, not advisory |
| Anything in `spec/` | `spec/README.md` is the index; `spec/process/definitions-of-done.md` explains the gates |
| A public export | A line in the package root (a barrel line, or the export itself where the root is the implementation) and a row in `spec/overview.md` (`scripts/check-api-surface.mjs` fails without it). A value is also a line in the value list of that package's `test/surface.test.ts` where it has one (`@qadi/audit`, `@qadi/core`, `@qadi/devtools`, `@qadi/react`); a type is not, and gets a line in a type pin only where one names the package's types (`@qadi/devtools`' `test/surface.tst.ts`) — `AGENTS.md` §9 |
| A change to a package root's barrel | Snapshot with `node scripts/surface-diff.mjs snapshot <file>` before and after, then `node scripts/surface-diff.mjs compare <before> <after>`: it reports a name added, removed or turned type-only, which `scripts/check-api-surface.mjs` cannot see |
| A claim that something is absent, in `spec/devtools-spec/` | Register it in that folder's "Claims of absence" table with the reason — `scripts/check-devtools-claims.mjs` fails otherwise |
| A merge gate | `pnpm check` and `spec/process/definitions-of-done.md` together — `scripts/check-dod-table.mjs` fails otherwise. Name the script beside any "gate N" |
| A new CCR, INV, BEH or ADR number | `pnpm spec:next-id <CCR, INV, BEH or ADR>` — it reads every worktree and reserves the number it prints, so parallel branches cannot pick the same one. Then `pnpm spec:revise <doc> "<entry>"` for each document you change, after merging rather than while implementing in parallel |
| Package `dependencies`/publishing | `AGENTS.md` §16 — `pnpm publish` only, `tsconfig.build.json` membership |
| Publish-status prose in README/CONTRIBUTING/roadmap/website | `scripts/check-publish-status.mjs` fails if a quoted version disagrees with `package.json`'s |
| Why `pnpm install` patches `node_modules/typescript` | `README.md`'s Development section — `effect-tsgo patch` is `@effect/tsgo`'s own `prepare` step, not this repo's |
| Why `apps/website/package.json` has no `engines` field, unlike every published package | Deliberate, not an oversight: the workspace floor is a claim about the nine *published* packages, and `apps/website` is `private: true` and publishes nothing, so it doesn't restate that number — it reads Astro's own floor live via `scripts/check-website-build.mjs` instead. The two floors happen to coincide at `>=22.12.0` as of this writing (they diverged before ADR-QD-074 raised the workspace floor to meet Astro's — see ADR-QD-059), but restating either number here would duplicate a fact one side could drift from independently of the other. `features/package.json`, which carries the workspace floor directly, has no such independent-drift risk |
| A budgeted exception (a new `switch`, `Effect.fnUntraced`, `any`, or `hasCustom` call site) | `AGENTS.md` §5/§5a for the discipline, plus the matching budget table in `scripts/check-house-style.mjs` (`SWITCH_BUDGET`/`HAS_CUSTOM_BUDGET`/`UNTRACED_BUDGET`/`ANY_BUDGET`) and the ADR that measured it (ADR-QD-055/073/075) — the table, the budget, and (for `fnUntraced`) the benchmark justifying it move in the same change, or the gate fails in the direction that caught the drift (JG-06) |
| A doc example or code comment under `spec/` | `AGENTS.md` §12 — ` ```typescript `/` ```tsx ` fences are compiled by `scripts/check-doc-examples.mjs` and must import what they use; ` ```ts ` is reference material only, not compiled (SM-06) |
| A code block on a website docs page | `apps/website/src/content/docs/` — a ` ```typescript ` or ` ```tsx ` fence is a program, compiled by step 29 (`node scripts/check-website-doc-examples.mjs`) against the packages packed from the commit, so it imports what it uses and `declare`s the context it assumes; a ` ```ts ` fence is a fragment and holds no `import`, which step 29 refuses as `[uncompiled-program]`; a ` ```diff lang="ts" ` block states a change (old lines `-`, new lines `+`, context with a leading space) and is not compiled |
| `AGENTS.md` itself | Its own doc-comment-shape preamble (lead with what, follow with why) — a fenced example inside it is illustrative prose (`ts`), never assumed to compile, unlike the same fence language under `spec/` (SM-06) |

## Releasing a version

Releases are cut by `.github/workflows/release.yml` through
[changesets](https://github.com/changesets/changesets)
([ADR-QD-038](spec/decisions/038-changesets-for-versioned-releases.md), amended 2026-10-02).
Nothing is published from a developer machine and no npm token exists anywhere.

**Add a changeset alongside any change to a published package's public
behavior** — `pnpm changeset`, answer its prompts (bump type, one-line
summary), commit the generated `.changeset/*.md` file with your change. Not
every change needs one: a doc fix or an internal refactor with no public
surface change does not.

**What happens next, with no one running a command:**

1. The change merges to `main` and `check` (the merge gate) runs on that push.
2. When `check` passes, `release.yml` runs on that exact commit. While changesets are pending it opens
   or refreshes a "chore(release): version packages" PR, using `pnpm release:version`
   (`changeset version`, then `check-publish-status.mjs --fix` so the hand-written version
   citations in the README, CONTRIBUTING, roadmap, `PRODUCT.md` and `index.astro` move too).
   A red `check` means no release PR and no publish.
3. Merging that PR leaves no changesets, so the next run publishes each package whose version is not
   on npm yet (`pnpm changeset-publish`, which uses `pnpm publish`), then pushes the git tags and
   creates the GitHub releases.

GitHub does not start `check` on a PR opened with `GITHUB_TOKEN`, so the version PR shows no checks of
its own. Review its diff and merge it; `check` runs again on the merge commit, and the publish waits
for that.

**Publishing uses npm trusted publishing (OIDC), not a token.** Each of the nine packages is
configured once on npmjs.com (package -> Settings -> Trusted Publisher -> GitHub Actions) with owner
`leaderiop`, repository `qadi` and workflow filename `release.yml`. npm then accepts a publish only
from that workflow and attaches a provenance attestation. A new public package must be added there
before its first automated publish, as well as to `tsconfig.build.json` (AGENTS.md §16). If a publish
fails with an authentication error, check that configuration and that the workflow's npm is
>= 11.5.1 before anything else.

**Manual fallback**, from `main` with a clean tree and an npm login that has publish rights:

```sh
pnpm release:version     # consumes pending .changeset/*.md, bumps versions, changelogs and citations
pnpm changeset-publish   # pnpm publish for each package that changed
```

All nine `packages/*` are one `fixed` group in `.changeset/config.json` — a
release bumps every one of them to the same version together, whether or not
that specific package changed. Verify what would actually happen with
`pnpm exec changeset status` before running either command; it lists which
packages have pending changesets and what the resulting versions would be.

**State as of this writing** (verified live against the npm registry,
2026-09-22): every `packages/*/package.json` reads `0.13.0`, and all nine
packages are published at `0.13.0` on npm. The root `package.json` is **not**
part of the fixed group above — `changeset version` never touches it — and it
stays frozen at its own, unrelated version; it is not a publish-status signal
for anything under `packages/`. `.changeset/` holds no pending changesets.
`pnpm publish`, never `npm publish` — AGENTS.md §16 explains why the
workspace-time `catalog:`/`workspace:*` protocols require it (the release workflow does this for you).
`node scripts/check-publish-status.mjs` (merge gate 31) keeps this paragraph's
version honest going forward — it fails if a version quoted here, in
README.md, in spec/roadmap.md, or in apps/website/PRODUCT.md ever disagrees
with what every `packages/*/package.json` agrees on (RC-01/DH-05: it used to
check against the root's version instead, which is exactly the fact that had
gone stale).

## Why the rules read the way they do

Every non-obvious rule in `AGENTS.md` explains its own reason inline — a past
defect, a measured tradeoff, an ADR — rather than asking you to trust it.
Read that reasoning before working around a rule that looks like it's in
your way; it usually exists because of something that already went wrong
once.
