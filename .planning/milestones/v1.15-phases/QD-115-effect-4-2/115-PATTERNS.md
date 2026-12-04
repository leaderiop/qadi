# Phase 115: Effect 4.2 - Pattern Map

**Mapped:** 2026-12-02
**Files analyzed:** 5 (all modifications, none created)
**Analogs found:** 5 / 5

Installed `effect` is still 4.1.2 (`node_modules/effect/package.json`), so 4.2.0 source locations below are "verify after the lockfile move".

## File Classification

| Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `pnpm-workspace.yaml` | config | n/a | its own `catalogs.peer` block | exact |
| `pnpm-lock.yaml` | generated | n/a | CCR-QD-383 bump | generated, never hand-edited |
| `packages/core/test/v4-api-smoke.test.ts` | test | request-response | its own `it.effect` pins | exact |
| `AGENTS.md` (line 226) | doc | n/a | CCR-QD-383's version-note edit | exact |
| `spec/README.md` | doc/register | n/a | CCR-QD-383 row (line 321) + Document Control (lines 3-12) | exact |

## Pattern Assignments

### `pnpm-workspace.yaml` (config)

Existing tail (the `catalogs:` block, after line ~33). Add `peerUi` under it, wording from STACK.md "Exact edits":

```yaml
catalogs:
  peer:
    '@effect/atom-react': ^4.0.0
    effect: ^4.0.0
  # `effect/ui` (new in 4.2.0) is @stability unstable and may change in a minor release, so
  # @qadi/effect-ui peers a tilde range, not the `peer` catalog's caret. `latest` in `catalog:`
  # moving past 4.2.x means widening this in the same change (pnpm-lock.yaml does not record it).
  peerUi:
    effect: ~4.2.0
```

Do not touch `catalog:` (`effect: latest` etc.) or the header comments. Lock move command (comment at the file top, lines 7-9):
`pnpm update -r --no-save effect @effect/vitest @effect/platform-node @effect/atom-react`
`--no-save` is mandatory, otherwise pnpm rewrites the catalog and deletes comments (CCR-QD-384).

### `packages/core/test/v4-api-smoke.test.ts` (test)

**Imports** (lines 1-9, alphabetical namespace imports; vitest import at line 8 is `import { assert, describe, it } from "@effect/vitest";`). Add new ones in sorted position, e.g. `import * as Hash from "effect/Hash";`, `import * as AsyncResult from "effect/unstable/reactivity/AsyncResult";` (confirm path after install), `effect/crypto/*`, and the `Cookies` module (confirm path, likely `effect/unstable/http/Cookies`).

**Pin shape** (lines 111-134): everything lives in `describe("effect v4 API canary", () => { ... })`:

```typescript
it.effect("static method accessor via use", () =>
  Effect.gen(function* () {
    assert.strictEqual(yield* Greeter.greet("x"), "hello x");
  }).pipe(Effect.provide(GreeterLive)));
```

Style: `Effect.gen`, `assert.strictEqual` / `assert.deepStrictEqual` from `@effect/vitest`, closing `}));` on the last line. Module-level fixtures sit above the `describe` under a `// ----` banner comment that explains what the pin protects and which Qadi file depends on it (e.g. the Brand block at line ~100: "the idiom `Identity.ts` ... are built from"). Follow that: a comment block naming the Phase 116/118 consumer and the 4.2.0 source file and line.

Constraints from AGENTS.md: no `as`, `any`, `!`; no `qadi.` span-key literal, no `"qadi_..."` metric literal, no negative type pin. Use `smoke_` prefixed names if a metric is needed (as the existing `smoke_isolation_*`).

Pins to add (each behavioural):
- `effect/crypto` Mac (HMAC), Digest, WebCrypto: compute a digest and an HMAC of a fixed input, assert equal hex of a known vector and that same key plus input is stable. Source: `node_modules/effect/src/crypto/*` (verify after the lockfile move).
- `AsyncResult.success(v, { waiting: true })`: assert `AsyncResult.isSuccess` and `.waiting === true`. Source: `node_modules/effect/src/unstable/reactivity/AsyncResult.ts` (verify location).
- `Hash.string("x")`: assert deterministic number and equals itself across calls; source `node_modules/effect/src/Hash.ts`.
- `Cookies`: build via the module's constructor, assert `cookies.cookies` is an array and `Cookies.get` / `Cookies.getValue` read by name (source `.../http/Cookies.ts`, verify).

### `AGENTS.md` (doc)

Line 225-229, change only the version, keep the sentence:

```
Handling — use the **array form**, never `catchTags({...})`. (The installed
`effect@4.1.2` still ships `Effect.catchTags` with an object-form
```
Replace `4.1.2` with `4.2.0` (context says `Effect.ts:4998` in 4.2.0 still has the object form; re-verify with grep after install). Do not add `catalog:peerUi` to §16 (deferred to Phase 118).

### `spec/README.md` (doc)

**CCR row analog** (line 321), format `| CCR-QD-NNN | date | files touched | prose |`:

```
| CCR-QD-383 | 2026-11-07 | `spec/decisions/074-...md` Rev 1.2, `stryker.config.mjs`, `pnpm-workspace.yaml`, `AGENTS.md` §4 | Dependency refresh. `effect`/`@effect/vitest`/`@effect/platform-node`/`@effect/atom-react` move `4.0.0` → `4.1.2` in the lockfile (the dev catalog still follows `latest`; the `peer` catalog's `^4.0.0` is unchanged, so no published range moves). ... AGENTS.md §4's note on `Effect.catchTags` still having an object form re-verified against `effect@4.1.2` and its version updated |
```

New row: `4.1.2` → `4.2.0`, mention the new `peerUi` catalog (`~4.2.0`, why tilde), smoke pins added, AGENTS.md §4 re-verified, no changeset, plus the first rows' file list (`spec/README.md` Rev, `pnpm-workspace.yaml`, `packages/core/test/v4-api-smoke.test.ts`, `AGENTS.md` §4). Newer rows (e.g. line 426, CCR-QD-489) also cite `spec/README.md` Rev 1.NNN "(this row)".

**Document Control** (lines 3-12): Revision `1.501`, Effective Date `2026-11-08`. Table may be stale vs the rows (rows cite Rev 1.423 at line 426), so let the script update it.

**Tooling:**
- `node scripts/next-id.mjs CCR` allocates the id (reads every worktree).
- `node scripts/spec-revise.mjs spec/README.md "<what changed>" --date 2026-12-02` (usage: `spec-revise.mjs --check | <spec-doc.md> "<what changed>" [--date YYYY-MM-DD]`; always pass `--date`). Run `--check` afterward.

## Shared Patterns

- House style (AGENTS.md §1, §6): namespace `effect/*` imports, `.ts` relative extensions, no `as`/`any`/`!`.
- No changeset: no published range or public API moves.
- Run vitest from repo root: `pnpm vitest run --project core packages/core/test/v4-api-smoke.test.ts` (verify project name).
- Gate: `pnpm check` (not `check:pr`); run website/astro step with `< /dev/null`.

## No Analog Found

None. 4.2.0 source locations for the new pins are unverified until the lockfile move.

## Metadata

**Analog search scope:** `pnpm-workspace.yaml`, `packages/core/test/v4-api-smoke.test.ts`, `spec/README.md`, `AGENTS.md`, `scripts/{spec-revise,next-id}.mjs`
**Pattern extraction date:** 2026-12-02
