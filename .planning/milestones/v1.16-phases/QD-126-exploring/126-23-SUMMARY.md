---
phase: QD-126-exploring
plan: 23
subsystem: effect-ui
tags: [sandbox, imports-condition, decision-layer, subject-key, hmac, seed-rule, gate-14]

requires:
  - phase: QD-126-exploring
    provides: plan 21's #sandbox condition shape and the sandbox-dev-only rule, plan 22's gate 14 check 3i and its seed-test pattern for @qadi/react, which this plan copies for @qadi/effect-ui
provides:
  - "@qadi/effect-ui imports[#sandbox]: lib/SandboxSeamLive.js under development, SandboxSeamOff.js under every other condition, types to the off module, bun's development and default to the source files; SandboxReach.ts is the one file that names the specifier"
  - "SandboxSeam.ts (package-private: SandboxSeam enter/leave/active/yourself/subscribe, SandboxEntry, SandboxOverride, SandboxOverrides service, SandboxKeyUnavailable, YourselfUnavailable), SandboxSeamLive.ts (build qadi-sandbox-live) and SandboxSeamOff.ts (build off, no layer, no seam)"
  - "a client-role decisionLayer({ gates }) registers a seam per gate registry; while an override is set every Can, Cannot and decision entry is decided in the override's own local evaluation under a per-activation HMAC subject key, never through the host's evaluate, its decisions route or SetSubject"
  - "sandboxSeamOf(gates): SandboxSeam | undefined, the one new public export of @qadi/effect-ui, undefined outside development"
  - "gate 14 check 3j: the packed @qadi/effect-ui loads SandboxSeamOff.js alone by default and SandboxSeamLive.js alone under development, sandboxSeamOf answers undefined by default, and no static closure of its entry point holds the sentinel; the packed consumer calls sandboxSeamOf"
affects: [QD-126 plan 24 (the controller over both seams), plan 25 and later (the Sandbox tab, the examples' production e2e, the AGENTS.md and ADR notes for #sandbox)]

requirements-completed: []

actuals:
  tokens: 150000
  tasks: 3
  commits: 3

plan_head_before: 9ef43370cf348ece5fc4c249c995a5a15427141f
plan_head_after: 2cb8520e32c7409c93a638def4da33bc81978cc4

tech-stack:
  added: []
  patterns:
    - "a development-only seam chosen by a package imports condition, with a type-identical off module and one file that names the specifier (as #mount, #timeTravel and the other two #sandbox bindings)"
    - "an override held in a module-private atom read before the real one inside the read-only projection, so every gate and the fetcher follow it with no write to the shared value and no SetSubject"
    - "a service captured at layer build time with Effect.serviceOption, because Query.toLayer's handler context is the layer's input context and not its siblings"
    - "an end path that is synchronous (a registry subscription callback) closing an Effect scope with Scope.closeUnsafe, the leftover finalizers forked"

key-files:
  created:
    - packages/effect-ui/src/SandboxSeam.ts
    - packages/effect-ui/src/SandboxSeamLive.ts
    - packages/effect-ui/src/SandboxSeamOff.ts
    - packages/effect-ui/src/SandboxReach.ts
    - packages/effect-ui/test/SandboxSeam.test.ts
    - packages/effect-ui/test/SandboxSeamOff.test.ts
    - packages/effect-ui/test/hydration/SandboxSeed.test.ts
    - packages/effect-ui/test/fixtures/CountingRoute.ts
    - .changeset/effect-ui-sandbox-seam.md
  modified:
    - packages/effect-ui/package.json
    - packages/effect-ui/vitest.config.ts
    - packages/effect-ui/src/Subject.ts
    - packages/effect-ui/src/DecisionLayer.ts
    - packages/effect-ui/src/index.ts
    - packages/effect-ui/test/surface.test.ts
    - scripts/check-package-install.mjs
    - spec/overview.md
    - spec/README.md
    - spec/traceability.md

key-decisions:
  - "The override is a second atom, sandboxSubjectAtom, that the read-only subject projection reads first: every gate and the fetcher then follow it with no change to Gates.ts, no write to the shared value and no SetSubject; the real subject atom is untouched and its state object is identical after leaving"
  - "The override's SandboxOverrides service is provided to the fetcher by Layer.provide and read once at build with Effect.serviceOption, since Query.toLayer's handler context is the layer's input context; an entry whose subject key is the override's key is evaluated by the override's own evaluator, with no held-seed path and no hydration counter"
  - "The subject key is minted per activation: 32 SecureRandom bytes, Mac.key(hmacSha256), subjectKeyOf(subject, key), so a seed the server keyed (real key) can never cover it and outcomeOf reads the seed as Pending; a failing SecureRandom or an empty key fails enter with SandboxKeyUnavailable"
  - "The seam gained a subscribe member beyond the plan's enter/leave/active/yourself, so the controller can follow an end the page caused (a SetSubject of another subject, the layer's scope closing)"
  - "sandboxSeamOf is a root value and is published, as ADR-QD-248 section h states; the seam's type stays package-private"

patterns-established:
  - "a hydration seed test: server-render a Can under the server role, adopt it on a client that never answers, enter the sandbox as the same subject with an attribute policy the sandbox contradicts, and assert Pending, then the sandbox's verdict, the seed id absent from the registry and the five hydration counters unmoved"

duration: 95min
completed: 2026-12-10
status: complete
---

# Phase 126 Plan 23: The Effect UI sandbox seam Summary

**`@qadi/effect-ui`'s decision layer decides its gates from an override held in a module-private atom, sealed and local, under a per-activation HMAC subject key that no server seed covers, through a development-only `#sandbox` seam that production resolves to nothing and `sandboxSeamOf(gates)` publishes.**

## Performance

- **Duration:** about 95 min across two sessions
- **Completed:** 2026-12-10
- **Tasks:** 3
- **Files modified:** 19

## Accomplishments

- A `Can` on `readDoc` over `remoteEvaluation` with a counting client and a real subject bob reads denied; entering the sandbox as alice through `sandboxSeamOf(gates).enter(...)` renders allowed with the decisions route asked nothing more, and leaving renders bob's denial again from the cache with no new request.
- Two activations of one subject mint different keys, neither equal to the real key; a `SecureRandom` that throws or answers an empty key fails `enter` with `SandboxKeyUnavailable` and sets no override.
- `SetSubject` is never dispatched and the real subject's state is the same object after; leave, a `SetSubject` of another subject (one notification) and the decision layer's scope closing each end the override and restore the effective key.
- A hydrated allow of the real subject whose client never answers, with a sandbox entered as that same subject and a held attribute answering "poor": the gate reads `Pending`, then the sandbox's own denial, the seed's decision id never appears on the registered instance or in the registry's subscription log, leaving shows the seed again, and the five hydration counters and the host's evaluation do not move.
- The off module answers no seam and no `SandboxOverrides` service, and a client-role layer with `gates` over it registers none.
- `sandboxSeamOf` is exported and has its overview row, README CCR-QD-568 text, traceability rows and changeset; gate 14 (`node scripts/check-package-install.mjs`) check 3j passes against the packed package under both conditions.

## Task Commits

1. **Task 1: One gate decided by an override end to end** - `897e373da` (feat, tracer; verified end to end before expansion)
2. **Task 2: The key, every end path, the seed, the off module** - `c6225ec19` (test)
3. **Task 3: sandboxSeamOf published, gate 14 check 3j, spec, traceability, changeset** - `2cb8520e3` (feat)

**Plan metadata:** the docs commit that carries this file, STATE.md and ROADMAP.md.

## Seen failing first

- Removing the real-subject-change end made "a SetSubject of another subject ends the override" fail; making the key bytes constant made "minted per activation" fail; removing the scope-close end made the scope-closing test fail.
- Minting the override's key as the real subject's key made the seed test read the seed's allow (`expected 'allowed' to equal 'pending'`).
- Removing the `#sandbox` mock in the off test made the "registers no seam" test fail, so the mock is what it checks.
- Gate 14's first run of check 3j failed because the resolve hook lists the live or off file twice (the probe's own import and the entry point's); the probe now lists each file once and passes.

## TDD note (Task 2)

The tracer commit built every end path and the key (the seam, the override branch and the registration), so Task 2's tests passed on first run: there was no RED to commit (`unexpected_green`), and the mutation runs above show each test able to fail.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Gate 14's probe listed the sandbox file twice**
- **Found during:** Task 3 (first gate 14 run)
- **Issue:** the probe imports `#sandbox` and the package entry resolves it too, so the resolve hook recorded the file twice and the "one file alone" comparison failed
- **Fix:** the probe lists each file once
- **Files modified:** `scripts/check-package-install.mjs`
- **Committed in:** `2cb8520e3`

### Plan departures

- **`Gates.ts` is unchanged.** The plan lists it; because the read-only subject projection reads the override first, every gate and the fetcher follow it already.
- **A `subscribe` member on the seam** beyond the plan's list, for the controller (plan 24) to follow ends the page caused.
- **A test fixture, `packages/effect-ui/test/fixtures/CountingRoute.ts`**: a real `decisionsRoute` over the fixture catalog with a counting fetch client, used by the tracer and the seed tests.
- **The vitest alias** in `packages/effect-ui/vitest.config.ts` resolves `#sandbox` to the live module, as the other two packages do.
- **`index.ts`'s export** was held back from Task 1 (it would have broken `surface.test.ts`) and made in Task 3.
- **`packages/devtools-ui/vitest.config.ts` is unchanged**: the devtools-ui suite does not load `@qadi/effect-ui` source (checked with grep; 137 files, 1937 tests pass), so no importer branch was added. Plan 24 adds it if the controller imports it.

**Total deviations:** 1 auto-fixed (bug), 6 plan departures, all recorded.

## Owner-approved expectation changes

- **Item (4):** `@qadi/effect-ui` gains an `imports` field and a development-conditioned module (`packages/effect-ui/package.json`), with `sandbox-dev-only` already covering it.
- **Item (6):** `@qadi/effect-ui` gains `sandboxSeamOf(gates)`; `packages/effect-ui/test/surface.test.ts`'s value list gained its line and the expected surface already named it (`ADDED @qadi/effect-ui sandboxSeamOf (value)`).
- **Item (8):** the packed consumer in `scripts/check-package-install.mjs` gained a call of the planned new name; nothing was removed.

## Known limitations

- After `leave`, the real key's entries are read from the query cache only while within their idle TTL (1 minute) and fresh time (5 minutes); a leave after they are dropped asks the host's own evaluation again. Unlike the React seam, which keeps the host read mounted, the Effect UI seam cannot keep it mounted.
- `SecureRandom` is `@stability unstable` in effect 4.2.0; the key mint uses it and defaults to `layerWebCrypto`, and a host's own `SecureRandom` is honoured.
- Not verified: that plan 20's real `sandboxLayer(...)` return type is assignable to the `Layer<StandingEvaluationServices>` that `enter` takes (the tests pass `EvaluationServicesNone` and attribute layers). Plan 24 meets it first.

## Notes for plan 24

- The seam's shape is `enter({ layer, subject })` (fails `SandboxKeyUnavailable`), `leave()`, `active()`, `yourself()` (`Result` of the full subject, or `KeyOnly` / `SubjectUnknown`), and `subscribe(listener)` returning an unsubscribe; plan 24 extends it for the controller.
- SandboxLive's Done answers are a known stub that plan 24 resolves.

## Known Stubs

None in this plan's files.

## Threat Flags

None: the new surface (a seam reached only through `sandboxSeamOf`, a key minted from `SecureRandom`, an override atom) is covered by T-126-14 and T-126-89 to T-126-92, and each is held by a test above or by gate 14's check 3j.

## Self-Check: PASSED

Files created exist; commits `897e373da`, `c6225ec19` and `2cb8520e3` are ancestors of HEAD; verification run: `pnpm vitest run --project effect-ui` (22 files, 237 tests), `--project devtools-ui` (137 files, 1937 tests), `pnpm test:tstyche packages/effect-ui`, `pnpm exec tsc -p tsconfig.test.json --noEmit`, `node scripts/check-house-style.mjs`, `pnpm circular`, `pnpm lint` (pre-existing warnings only), `pnpm build`, `pnpm spec:api`, the surface compare (every difference in `126-surface-expected.txt`, no KIND or ENTRY line), `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs`, `pnpm exec changeset status`, `node scripts/check-package-install.mjs` (exit 0, check 3j line printed) and `bash spec/scripts/verify-traceability.sh --strict` (21 pass, 0 fail).
