---
phase: QD-115-effect-4-2
plan: 01
subsystem: infra
tags: [effect, pnpm, lockfile, catalog, vitest, smoke-test]

requires:
  - phase: v1.15 requirements
    provides: EF42-01..03 (effect/ui ships only from 4.2.0)
provides:
  - workspace lockfile on effect, @effect/vitest, @effect/platform-node, @effect/atom-react 4.2.0 (no 4.1 copy)
  - the peerUi named catalog (effect ~4.2.0), unused until the Effect UI binding package
  - five new pins in the effect v4 API canary (Cookies array shape, crypto Digest, crypto Mac, waiting AsyncResult.success, Hash.string)
  - AGENTS.md §4 catchTags note re-verified on 4.2.0, CCR-QD-508 and README revision 1.502
affects: [QD-115-02 full gate, 116 subject key, 118 effect-ui manifest]

actuals:
  tokens: 39800
  tasks: 3
  commits: 3
plan_head_before: 3d7cee3b5f2b46a77e6dcb3704bc2eaf5e1dfe4f
plan_head_after: e121d794d16c4ec3dfada83d0baca9fb665e8d54

tech-stack:
  added: []
  patterns:
    - "pnpm update -r --no-save keeps the catalog's `latest` and its comments; the lock alone moves"

key-files:
  created: []
  modified:
    - pnpm-workspace.yaml
    - pnpm-lock.yaml
    - packages/core/test/v4-api-smoke.test.ts
    - AGENTS.md
    - spec/README.md

key-decisions:
  - "The lock moves through pnpm update -r --no-save; dev catalog stays `latest`, `peer` catalog stays ^4.0.0, no manifest and no changeset change"
  - "peerUi is a tilde (~4.2.0) because every effect/ui export is @stability unstable"
  - "AGENTS.md §16 is not touched; its catalog:peerUi mention lands with the first consumer"

requirements-completed: [EF42-01, EF42-02, EF42-03]

coverage:
  - id: D1
    description: "Lockfile resolves effect, @effect/vitest, @effect/platform-node, @effect/atom-react to 4.2.0 with no 4.1 resolution and no new package name"
    requirement: EF42-01
    verification:
      - kind: other
        ref: "pnpm install --frozen-lockfile exits 0; node -p require('effect/package.json').version prints 4.2.0; lock name-set diff against 18d5b348 is empty"
        status: pass
    human_judgment: false
  - id: D2
    description: "peerUi catalog added with its drift comment; five-line workspace diff"
    requirement: EF42-01
    verification:
      - kind: other
        ref: "git diff --numstat 18d5b348 -- pnpm-workspace.yaml prints 5 0"
        status: pass
    human_judgment: false
  - id: D3
    description: "Smoke pins for Cookies, crypto Digest and Mac, waiting AsyncResult.success and Hash.string"
    requirement: EF42-02
    verification:
      - kind: unit
        ref: "packages/core/test/v4-api-smoke.test.ts (16 tests)"
        status: pass
    human_judgment: false
  - id: D4
    description: "AGENTS.md §4 names effect@4.2.0 and CCR-QD-508 records the move"
    requirement: EF42-03
    verification:
      - kind: other
        ref: "node scripts/spec-revise.mjs --check; bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0)"
        status: pass
    human_judgment: false

duration: 12min
completed: 2026-12-02
status: complete
---

# Phase QD-115 Plan 01: Effect 4.2 lockfile move Summary

**The workspace now installs effect 4.2.0 (with its three sibling packages) through a `--no-save` lockfile update, the `peerUi` tilde catalog exists for the future Effect UI package, and the API canary pins the five 4.2 behaviours the milestone builds on.**

## Performance

- **Duration:** about 12 min
- **Tasks:** 3 of 3
- **Files modified:** 5 (no file created)

## Accomplishments

- Lock: `catalogs.default` reads `version: 4.2.0` for `effect`, `@effect/vitest`, `@effect/atom-react` and `@effect/platform-node`; zero `effect@4.1.*` or `@effect/*@4.1.*` lines remain (baseline 32). The installed root `effect/package.json` reads `4.2.0`.
- New-name diff: the lock's package-name set against `18d5b348`'s (996 names) is empty. `undici`, `ws` and `@effect/platform-node-shared` moved version only; pnpm also took `@babel/*` patch bumps (`7.29.17`), same names.
- `pnpm-workspace.yaml`: `git diff --numstat 18d5b348` is `5 0`; dev catalog, `peer` catalog (`^4.0.0` twice) and the CCR-QD-384 comment intact. No `package.json` or `.changeset` differs from `18d5b348`.
- Idempotency: `pnpm install --frozen-lockfile` exits 0 and a second `pnpm update -r --no-save ...` leaves the lock and workspace file clean.
- Smoke file: `Tests  16 passed (16)` (baseline 11). Vectors pinned: SHA-256 of `abc` and of zero bytes, RFC 4231 test case 2, `Mac.key` over zero bytes failing with `CryptoError`/`InvalidKey`, `Hash.string` values `193415941`, `5381`, `177484`, `5868353`, and `Cookies.getValue` on an absent name is `None`.
- Records: AGENTS.md §4 now names `effect@4.2.0` (the object-form `catchTags` overload is still at `Effect.ts:4998`, `cases: Cases`); CCR-QD-508 row follows CCR-QD-507; `spec/README.md` revision 1.501 -> 1.502.
- Verification: `pnpm check:fast` exits 0 (15 steps: typecheck, lint, circular, tstyche, vitest, BDD, spec gates; the full gate with mutation is 115-02). `tsc -p tsconfig.test.json`, `oxlint`, `check-house-style.mjs`, `check-dod-table.mjs` and `verify-traceability.sh --strict` (PASS 21, FAIL 0) all pass.

## Commits

| Task | Commit | Message |
| ---- | ------ | ------- |
| 1 | da6fea80 | build(115-01): develop against effect 4.2.0 and add the peerUi catalog |
| 2 | c2f8bd55 | test(115-01): pin the effect 4.2 crypto, AsyncResult and Hash APIs |
| 3 | e121d794 | docs(115-01): record the effect 4.2.0 move |

## Deviations from Plan

None - plan executed exactly as written.

Two observations, neither a deviation:

- The plan's check "new CCR row does not match `D-[0-9]`" cannot hold literally: the row's own id `CCR-QD-508` contains `D-5`. Checked with `\bD-[0-9]` instead (0 matches), plus `EF42`, `115-0`, `Phase 115`, `gate [0-9]` (0 matches).
- `node scripts/next-id.mjs CCR` printed the bare number `508`; the id used is `CCR-QD-508`.
- The plan's commit rule requires the trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and its check counts exactly one such line; the commits carry that line (the session's attribution reminder names a different model line, which the plan's explicit rule was followed over).

## Known Stubs

None.

## Threat Flags

None. No new network endpoint, auth path or trust-boundary file access; no new package name entered the lock (T-115-02 gate empty).

## Next Phase Readiness

Ready for 115-02 (the full `pnpm check`, mutation, gates and website/example builds on 4.2.0). Not yet run on 4.2.0: Stryker, coverage thresholds, `check:pr` steps outside the fast tier (`madge` ran as part of fast), gate 14, website build, `next build`, Playwright.

## Self-Check: PASSED

- Files modified exist; commits da6fea80, c2f8bd55, e121d794 are ancestors of HEAD; trailer check prints `1` for each; `git rev-list --count 3d7cee3b..HEAD` is 3 at SUMMARY time.
