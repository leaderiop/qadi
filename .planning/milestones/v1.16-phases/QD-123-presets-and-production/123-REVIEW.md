---
phase: QD-123-presets-and-production
reviewed: 2026-12-07T13:42:03Z
depth: standard
files_reviewed: 127
files_reviewed_list:
  - .changeset/core-decision-log-epoch.md
  - .changeset/devtools-server-preset.md
  - .changeset/devtools-ui-presets-and-on-demand.md
  - .changeset/react-provided-devtools-feed.md
  - AGENTS.md
  - apps/website/src/content/docs/docs/packages/devtools-ui.md
  - apps/website/src/content/docs/docs/packages/devtools.md
  - apps/website/src/content/docs/docs/reference/upgrading.md
  - examples/effect-ui-newsroom/README.md
  - examples/effect-ui-newsroom/e2e/devtools.spec.ts
  - examples/effect-ui-newsroom/package.json
  - examples/effect-ui-newsroom/playwright.config.ts
  - examples/effect-ui-newsroom/src/client/devtools.ts
  - examples/effect-ui-newsroom/src/client/main.ts
  - examples/effect-ui-newsroom/src/server/app.ts
  - examples/effect-ui-newsroom/src/ui/Devtools.ts
  - examples/effect-ui-newsroom/test/devtools-routes.test.ts
  - examples/http-advanced/server.ts
  - examples/nextjs-newsroom/README.md
  - examples/nextjs-newsroom/e2e/decision-log.spec.ts
  - examples/nextjs-newsroom/e2e/dev/decision-backlog.spec.ts
  - examples/nextjs-newsroom/e2e/dev/lens-geometry.spec.ts
  - examples/nextjs-newsroom/e2e/dock.ts
  - examples/nextjs-newsroom/e2e/island.spec.ts
  - examples/nextjs-newsroom/e2e/lens.spec.ts
  - examples/nextjs-newsroom/e2e/production.spec.ts
  - examples/nextjs-newsroom/e2e/ssr.spec.ts
  - examples/nextjs-newsroom/playwright.config.ts
  - examples/nextjs-newsroom/src/client/HydrationDrops.tsx
  - examples/nextjs-newsroom/src/client/Newsroom.tsx
  - examples/nextjs-newsroom/src/server/api.ts
  - examples/nextjs-newsroom/src/server/layer.ts
  - examples/nextjs-newsroom/src/server/processGlobal.ts
  - examples/nextjs-newsroom/src/ui/Shell.tsx
  - examples/nextjs-newsroom/test/devtools-routes.test.ts
  - examples/nextjs-newsroom/test/dock-wiring.test.tsx
  - examples/plain-page/README.md
  - examples/plain-page/e2e/a11y.spec.ts
  - examples/plain-page/e2e/csp-and-modal.spec.ts
  - examples/plain-page/e2e/dock.ts
  - examples/plain-page/e2e/isolation.spec.ts
  - examples/plain-page/e2e/keyboard.spec.ts
  - examples/plain-page/e2e/production.spec.ts
  - examples/plain-page/package.json
  - examples/plain-page/src/main.ts
  - examples/plain-page/vite.config.ts
  - packages/core/src/DecisionLog.ts
  - packages/core/test/DecisionLog.test.ts
  - packages/devtools-ui/README.md
  - packages/devtools-ui/package.json
  - packages/devtools-ui/src/Mount.ts
  - packages/devtools-ui/src/MountDevtools.ts
  - packages/devtools-ui/src/MountRecord.ts
  - packages/devtools-ui/src/Options.ts
  - packages/devtools-ui/src/Preset.ts
  - packages/devtools-ui/src/dock/Renderer.tsx
  - packages/devtools-ui/src/effect-ui/DevtoolsMount.ts
  - packages/devtools-ui/src/index.ts
  - packages/devtools-ui/src/mount/Eager.ts
  - packages/devtools-ui/src/mount/OnDemand.ts
  - packages/devtools-ui/src/react/QadiDevtools.tsx
  - packages/devtools-ui/test/Mount.test.ts
  - packages/devtools-ui/test/OnDemand.subject.test.ts
  - packages/devtools-ui/test/OnDemand.test.ts
  - packages/devtools-ui/test/Options.test.ts
  - packages/devtools-ui/test/Preset.test.ts
  - packages/devtools-ui/test/RoleGraph.test.ts
  - packages/devtools-ui/test/SubjectRebuild.test.ts
  - packages/devtools-ui/test/dock/Sentinel.test.ts
  - packages/devtools-ui/test/effect-ui/DevtoolsMount.test.ts
  - packages/devtools-ui/test/host-kinds/HostKinds.test.tsx
  - packages/devtools-ui/test/react/QadiDevtools.test.tsx
  - packages/devtools-ui/test/support/mountDock.ts
  - packages/devtools-ui/test/support/streams.ts
  - packages/devtools-ui/test/surface.tst.ts
  - packages/devtools-ui/tsconfig.src.json
  - packages/devtools-ui/vitest.config.ts
  - packages/devtools/README.md
  - packages/devtools/package.json
  - packages/devtools/src/index.ts
  - packages/devtools/src/model/Diagnostics.ts
  - packages/devtools/src/model/DiagnosticsWire.ts
  - packages/devtools/src/model/DockModel.ts
  - packages/devtools/src/model/Explanation.ts
  - packages/devtools/src/model/RemoteDiagnostics.ts
  - packages/devtools/src/server/DevtoolsServer.ts
  - packages/devtools/src/server/index.ts
  - packages/devtools/test/manifest.test.ts
  - packages/devtools/test/model/DiagnosticsWire.test.ts
  - packages/devtools/test/model/Explanation.test.ts
  - packages/devtools/test/model/RemoteDiagnostics.test.ts
  - packages/devtools/test/server/DevtoolsServer.test.ts
  - packages/devtools/test/server/DevtoolsServer.tst.ts
  - packages/devtools/test/surface.test.ts
  - packages/devtools/test/surface.tst.ts
  - packages/devtools/tsconfig.src.json
  - packages/devtools/vitest.config.ts
  - packages/http/README.md
  - packages/react/README.md
  - packages/react/src/DevtoolsFeed.ts
  - packages/react/src/QadiProvider.tsx
  - packages/react/src/index.ts
  - packages/react/test/DevtoolsFeed.test.tsx
  - packages/react/test/surface.test.ts
  - scripts/check-bundle-sentinel.mjs
  - scripts/check-house-style.mjs
  - scripts/check-package-install.mjs
  - scripts/lib/extract-code-fences.mjs
  - scripts/lib/global-write-scan.mjs
  - spec/README.md
  - spec/behaviors/36-devtools-island.md
  - spec/behaviors/37-devtools-presets.md
  - spec/behaviors/index.yaml
  - spec/decisions/053-a-gate-can-be-found.md
  - spec/decisions/099-entry-points-are-a-closed-list.md
  - spec/decisions/236-the-devtools-routes-reauthorize-by-default-allow-exact-origins-and-serve-diagnostics.md
  - spec/decisions/237-the-devtools-source-is-fetch-based-states-its-connection-and-counts-its-gaps.md
  - spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md
  - spec/decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md
  - spec/decisions/index.yaml
  - spec/devtools-spec/00-overview.md
  - spec/devtools-spec/01-shell.md
  - spec/devtools-spec/02-screens.md
  - spec/devtools-spec/README.md
  - spec/invariants.md
  - spec/overview.md
  - spec/traceability.md
findings:
  critical: 0
  warning: 4
  info: 10
  total: 14
  necessity: 0
status: issues_found
---

# Phase QD-123: Code Review Report

**Reviewed:** 2026-12-07
**Depth:** standard
**Files Reviewed:** 127 (the phase's task-commit files and the files other commits in the phase window changed, diffed from `ec4acb55b`; planning artifacts and lockfiles excluded)
**Status:** issues_found

## Summary

How the scope was covered:

- **Read in full:** every changed source file in `packages/*/src`: the devtools-ui mount, preset, on-demand and eager mounts, wrappers and options; the devtools server preset, `RemoteDiagnostics`, and the wire, model and explanation diffs; the react feed hook; core's `DecisionLog` diff.
- **Read:** the example wiring (Next, Effect UI and plain page) and the three scripts (`check-bundle-sentinel.mjs`, the gate-14 sentinel and on-demand checks, `global-write-scan.mjs` and its house-style wiring).
- **Skimmed:** tests, where test reliability was the question.
- **Read only for claims the code contradicts:** spec, README and website text.

Commands run, read-only:

- `node scripts/check-house-style.mjs`: clean, 893 files.
- `vitest run` on `OnDemand`, `OnDemand.subject`, `SubjectRebuild` and `Preset`: 38 tests pass.
- A throwaway scratch test against the real `makeOnDemandMount`, outside the repo, which confirmed WR-01 and WR-02.
- A cross-check of gate 14's regex specifier scan against a line-level import grep over the built `packages/devtools-ui/lib`: 0 misses.

No server was started and no Playwright run was made. The e2e verdicts below come from reading the code.

No security defect was found. The server preset fails closed:

- `deployment` is required.
- Production mounts only the named routes, and each one stays guarded.
- Validation happens at the call, and an error message never echoes an object.

The client's default condition is on-demand. The one `import()` has a literal specifier. Nothing global is written.

The defects are all in the on-demand mount's edges and in one false documentation claim:

- A `configure` during a probe is not re-probed (WR-01).
- A headers effect that dies strands the mount (WR-02).
- A throwing `onLoad` vanishes (WR-03).
- The "credentials stay the host's `RequestInit`" claim is false for the preset (WR-04).

### Verdicts on the carried items

1. **Rebuild order (plan 09).**
   - **Can the next run's stream start before the previous scope has finished closing? Confirmed, by design.** `openRun` (`Mount.ts:311`) configures the new model with its new source before `Scope.close(previous.scope)` (`Mount.ts:317`), and BEH-QD-964 states this consequence.
   - **Can the previous subject's records show under the next? No.** The new model is not drawn until after that close (`Mount.ts:319-321`).
   - **Does the old poll stop at once? Yes, in practice.** `startPoll(previous, undefined)` (`Mount.ts:315`) clears `previous.poll` synchronously, and the poll callback drops any answer whose target is no longer current (`Mount.ts:272`).
   - **One residual window.** Until the previous scope closes, the old dock stays drawn and its old stream keeps feeding it. Both stop moments later.
   - **What holds it together.** All of this rests on `openRun` completing in `runFork`'s synchronous prefix. If it does not, the refusal read at `Mount.ts:324` is lost silently and the poll stop is delayed. See IN-10.
2. **A throwing `onLoad`: silently dropped.** `report` (`OnDemand.ts:88-89`) runs `Effect.catchCause(() => Effect.void)`. The host's exception reaches no console, no `window.onerror` and no channel at all. The mount is not stranded, because the state is written first (`OnDemand.ts:143-146`). See WR-03.
3. **Two separate answers.**
   - **`configure` changing `url` mid-probe: a stale-target bug.** `attemptOf` probes the `target` captured when the probe started (`OnDemand.ts:107-113`). `openWith` then mounts the dock with the *current* `options` (`OnDemand.ts:96`). Reproduced:
     - The probe of `/a` answers 200.
     - The dock loads and streams from `/b`, which answers 403.
     - With `url` removed mid-probe, the dock loads with no `url` at all. That breaks BEH-QD-967's "Without `url` the mount MUST never load the dock".
     - See WR-01.
   - **`Eager.mountOpened` retrying focus for 10 frames: acceptable.** The loop re-checks `focusIf()` every frame and stops on the first miss. The `shortcut:` comment states the limit (`Eager.ts:18-19,38-48`). Its fiber is a bare `runFork` that outlives an unmount. That is harmless today, because the old root is emptied when its scope closes.
4. **Next playwright with `next start` and `next dev` together: no corruption.** Next 16.4.5 isolates the dev build in `.next/dev`, which holds its own `lock`, `server`, `static` and `types`. `next start` only reads the production `.next`. The `next build` lock is `.next/lock` and `next dev`'s is `.next/dev/lock`, so the two servers do not share writable state. Two risks remain, both Info (IN-07):
   - A developer's own `pnpm dev` in that directory holds `.next/dev/lock`, so the e2e `next dev` exits and the whole run fails.
   - `next dev` rewrites the gitignored `next-env.d.ts` to point at `.next/dev/types`.
5. **Gate-14 regex tokenizer: no false negative that matters today.** Over the built `lib` it found every import that a line-level grep found. Its stated limit is a regex literal holding a quote, and none exists in the compiled output. The real gaps are elsewhere: it follows only relative specifiers and `#mount`, so another `#` import or a self-referencing bare specifier would be skipped silently. See IN-04.
6. **`02-screens.md` "Built in `@qadi/devtools/react`": confirmed stale.** See IN-06.

## Warnings

### WR-01: A `configure` during a probe keeps the probe's old target but loads the dock with the new options

**File:** `packages/devtools-ui/src/mount/OnDemand.ts:183-190` (configure), `107-113` (the probe uses the captured `target`), `92-96` (`openWith` mounts with the current `options`)
**Issue:** With the subject key unchanged, `configure` only stores `options = next` while Probing or Loading. The probe in flight still asks the old `url` with the old `headers`, and its 200 then loads the dock over the new options. Reproduced with a scratch test against the real mount:
- **Url changed from `/a` to `/b` mid-probe:** the outcome is `Loaded`, and the requests were `/a/__diagnostics`, then `/b/__decisions` and `/b/__diagnostics`. The dock was authorised by a server it never reads.
- **Url removed mid-probe:** the outcome is `Loaded` and a dock is drawn. That breaks BEH-QD-967 ("Without `url` the mount MUST never load the dock").

A change of `headers` (a new token, or a token dropped on logout) has the same gap.
**Scenario:** A host derives `url` or `headers` from state that settles after mount, for example a tenant base or a refreshed token. If the viewer presses the chord before it settles, the 200 for the old target loads dock code, and the dock then shows a refused or empty connection.
**Fix:** Re-probe when the probe's target changes, the same way a subject change does:
```ts
configure: (next) => {
  if (dead) return;
  validateMountOptions(next);
  const keyChanged = next.subjectKey !== options.subjectKey;
  const targetChanged = !samePollTarget(pollTargetOf(options), pollTargetOf(next));
  options = next;
  if (keyChanged) resubject();
  else if ((state === "Probing" || state === "Loading") && targetChanged) probe(focusRule); // no url: probe() settles Dormant
  else inner?.configure(next);
},
```
Add one test for each case: url changed, url removed, headers changed.

### WR-02: A headers effect that dies strands the on-demand mount in Probing and freezes the preset's poll

**File:** `packages/devtools/src/model/RemoteDiagnostics.ts:172` (the headers run outside `Effect.result(attempt)`), `packages/devtools-ui/src/mount/OnDemand.ts:138-149`, `packages/devtools-ui/src/Preset.ts:104-116`
**Issue:** `fetchDiagnostics` claims it "never fails". But `yield* options.headers` runs before the `Effect.result` that catches failures, and a defect is not a failure anyway. A host headers effect that throws therefore makes the whole call die. That can happen with `Effect.sync(() => store.token())`, a `JSON.parse` of a missing cookie, or `Effect.die`.
- **In the on-demand mount:** the attempt fiber dies before the `flatMap` that settles `state`. The state stays `"Probing"`, nothing reaches `onLoad`, and every later chord or `open()` is dropped by `state !== "Dormant"` (`OnDemand.ts:153`). Reproduced: the first chord died, the headers were then fixed, and a second chord made 0 requests, 0 loads and 0 outcomes. The mount is dead until a remount.
- **In the eager mount's poll:** `pollReading` dies, polling stops, and `self.polled` keeps the last reading on screen forever. BEH-QD-963 says the reading must be cleared on any non-`Read` answer.

**Fix:** Contain the host's effect in `fetchDiagnostics`, and make the probe settle whatever happens:
```ts
const attempt = Effect.gen(function* () {
  const headers = yield* options.headers ?? Effect.succeed({});
  const request = HttpClientRequest.get(options.url).pipe(HttpClientRequest.setHeaders(headers));
  ...
});
return yield* attempt.pipe(Effect.catchCause(() => Effect.succeed(RemoteDiagnostics.Unreachable())));
```
Also wrap `attemptOf` in `OnDemand.ts` with `Effect.catchCause(() => Effect.succeed(DevtoolsLoad.Failed({ stage: "probe" })))`, so that no defect can skip the state write. Pin both cases with a dying `headers`.

### WR-03: A throwing `onLoad` is swallowed with no trace

**File:** `packages/devtools-ui/src/mount/OnDemand.ts:88-89`
**Issue:** `report` catches every cause of the host's callback and discards it. The mount must not be stranded, and the code meets that by writing the state first. But the host's bug becomes invisible. `onLoad` is the only place a refusal is reported (T-123-12), so a callback that throws on, say, `Refused` hides both the refusal and its own defect. No console, no `window.onerror`, no unhandled-rejection event fires. BEH-QD-967 says "MUST be ignored". That is the spec choosing silent loss.
**Scenario:** A host's `onLoad` sends a 403 to its telemetry and crashes on a typo. Every load refusal in production vanishes, and nothing points at the callback.
**Fix:** Keep the mount safe, but report the host's error on a fresh task where the host's own error handling sees it. This is a global read and call, not a write, and not `console`:
```ts
const report = (outcome: DevtoolsLoad) =>
  Effect.sync(() => options.onLoad?.(outcome)).pipe(
    Effect.catchCause((cause) => Effect.sync(() => queueMicrotask(() => { throw Cause.squash(cause); }))),
  );
```
Amend BEH-QD-967 to say that a throwing `onLoad` "is reported to the page's error handler, never thrown into the mount".

### WR-04: "Credentials stay the host's `FetchHttpClient.RequestInit`" is false for the client preset; cookie authentication cannot work across origins

**File:** `packages/devtools/src/model/RemoteDiagnostics.ts:41-44,186`, `packages/devtools-ui/src/Preset.ts:68,111`, `spec/decisions/245-…-loading.md:152`, `packages/devtools-ui/README.md:73-74`
**Issue:** `fetchDiagnostics` documents that the host's `RequestInit` is "overridden only for `cache` and `redirect`". In fact `Effect.provideService(FetchHttpClient.RequestInit, { cache: "no-store", redirect: "manual" })` replaces the whole service: in effect 4.2, `RequestInit` is a `Context.Service` and is not merged. Two things follow.
- **Any host `credentials` is lost.** A host `credentials: "include"` is dropped from every probe and every poll.
- **The host cannot set it in the first place.** The mount runs its effects with `Effect.runFork` and no host context. `MountDevtoolsOptions` has no credentials option. So the ADR's "credentials stay the host's `FetchHttpClient.RequestInit`" names a lever that does not exist for any preset user.

The README tells a cross-origin host that it needs only the server's `cors` option. A cookie-authenticated dock on another origin sends no cookie, gets 403 on every probe, and never loads. Only a token in `headers` works across origins.
**Scenario:** A team serves the app on `app.example.com` and the API on `api.example.com`, with session cookies. It sets `cors: { origins: ["https://app.example.com"], credentials: true }` and `url: "https://api.example.com"`. Every press of the chord reaches `onLoad` as `Refused { status: 403 }`, with no hint why.
**Fix:** Merge rather than replace in `fetchDiagnostics`:
```ts
const hostInit = yield* Effect.serviceOption(FetchHttpClient.RequestInit);
... Effect.provideService(FetchHttpClient.RequestInit, { ...Option.getOrElse(hostInit, () => ({})), cache: "no-store", redirect: "manual" })
```
Then do one of the following:
- add a `credentials?: RequestCredentials` option that the preset passes to both the stream and the probe, or
- correct the ADR, the README and the website page to state that the client preset authenticates across origins only through `headers`.

## Info

### IN-01: "A test runner gets the on-demand mount" is wrong for Vite-based runners

**File:** `packages/devtools-ui/src/MountDevtools.ts:10`, `packages/devtools-ui/README.md:166`, `spec/decisions/245-…-loading.md:178`, `spec/behaviors/37-devtools-presets.md:534`
**Issue:** Vite resolves its `development|production` condition to `development` whenever `NODE_ENV !== "production"`. See `getConditions` and `isProduction` in vite 8.1.5's `dist/node/chunks/node.js:32427,35736`. Vitest runs with `NODE_ENV=test`, so a consumer's Vitest suite resolves `#mount` to the eager mount. This is not a security issue. But a host's test of "nothing is drawn before the probe" would fail for reasons the docs say cannot happen.
**Fix:** Say "a test runner that does not set the `development` condition (Vitest and other Vite-based runners do, unless `NODE_ENV=production`)".

### IN-02: `open()` without a `url` does nothing and reports nothing

**File:** `packages/devtools-ui/src/mount/OnDemand.ts:131-135,191`
**Issue:** With no `url`, `probe()` settles to Dormant and calls no `onLoad`. A host's "Open devtools" button is then silently dead. BEH-QD-967 says every outcome is told to `onLoad`.
**Fix:** Either report `Failed { stage: "probe" }` (or a new closed member) when there is no target, or state in the `open` doc that it is a no-op without `url`.

### IN-03: A model that refuses its options at load is reported as a chunk failure, and the error is discarded

**File:** `packages/devtools-ui/src/mount/OnDemand.ts:92-104,118-123`
**Issue:** `validateMountOptions` checks only the shell, `url`, `headers` and `onLoad`. A bad `capacity` or `questionsIntervalMillis` therefore throws inside `mountOpened`. `Effect.orElseSucceed` turns that into `Failed { stage: "chunk" }`, and the thrown `Error`, which names the field, is lost. To the host, a typo in an option looks like a network failure of the lazy chunk.
**Fix:** Add a `stage: "options"` member to the closed union, or validate the model's inputs at mount time (as the eager mount does by configuring at once), so the error is thrown synchronously from `mountDevtools`.

### IN-04: The gate-14 sentinel closure follows only relative specifiers and `#mount`

**File:** `scripts/check-package-install.mjs:934-937`
**Issue:** A second package `imports` entry (a future `#dock`) or a self-referencing bare import (`@qadi/devtools-ui/…`) in the island's `lib` is neither followed nor refused. A sentinel reached that way would pass the static-closure check. There is no such import today, and the scanner matched the line grep on all of `lib`.
**Fix:** In `closureOf`, `fail` on any `#` specifier other than `#mount` and on any `@qadi/devtools-ui` specifier, so a new route into the package cannot pass silently.

### IN-05: `no-global-write` misses the other `WindowProxy` globals and prototype writes

**File:** `scripts/lib/global-write-scan.mjs:37-42`
**Issue:** `GLOBAL_NAMES` lacks `top`, `parent`, `frames` and `opener`, so `top.x = 1` passes. `WRITING_CALLS` lacks `Object.setPrototypeOf` and `Reflect.setPrototypeOf`, and an assignment to `globalThis.__proto__` counts only as a plain property write. Each of these is a global write that INV-QD-483 refuses.
**Fix:** Add the four names, with the same shadowing rule, and the two `setPrototypeOf` calls. Plant one case for each.

### IN-06: `02-screens.md` still says the Decision log and Inspector are built in `@qadi/devtools/react`

**File:** `spec/devtools-spec/02-screens.md:69,102`
**Issue:** Since Phase 122, both screens are drawn by `@qadi/devtools-ui`'s island, and `@qadi/devtools/react` holds only the hooks over the feeds (AGENTS.md section 13). This predates the phase, but the phase edited this file (0.24) and left it.
**Fix:** Point both "Built" lines at `@qadi/devtools-ui` (`src/dock/`), with a change-history row.

### IN-07: The Next e2e needs a free `.next/dev/lock` and always starts both servers

**File:** `examples/nextjs-newsroom/playwright.config.ts:52-65`
**Issue:** `next dev` takes `.next/dev/lock` (`next/dist/server/lib/router-utils/setup-dev-bundler.js:175`). A developer running the example's own `pnpm dev` (port 3210) makes the e2e's `next dev --port 3212` exit with "already running in this directory". Playwright then fails the whole run, the production project included. Both web servers also start for `--project chromium` alone. There is no corruption: the dev build is isolated in `.next/dev`.
**Fix:** Say so in the README's e2e section. Optionally, start the dev server only when the `development` project is selected, for example with a separate config.

### IN-08: Inline `headers` reopens the stream and restarts the poll on every configure

**File:** `packages/devtools-ui/src/Options.ts:57-61`, `packages/devtools-ui/src/Preset.ts:55-59`, `packages/devtools-ui/src/react/QadiDevtools.tsx:45`
**Issue:** The source and the poll are rebuilt when the identity of `headers` changes. `<QadiDevtools url="/api" headers={Effect.succeed({...})} />` therefore opens a new SSE connection and a new probe on every parent render. The `subjectKey` doc warns about identity churn, but the `headers` doc does not.
**Fix:** Add one line to the `headers` doc: "hold it stable (module scope or `useMemo`): a new effect reopens the stream".

### IN-09: The negative claims rest on fixed sleeps

**File:** `examples/plain-page/e2e/production.spec.ts:94-96`, `packages/devtools-ui/test/OnDemand.subject.test.ts:90,291`, `packages/devtools-ui/test/OnDemand.test.ts:249`
**Issue:** "No chunk after a 403" and "a late answer mounts nothing" are asserted after 20 to 300 ms of wall-clock time. On a slow runner, a regression that requests the chunk late would still pass. The checks do not fail falsely, but they can pass vacuously.
**Fix:** Where possible, wait on a positive event that must follow the decision point. For example, wait for the `onLoad` outcome and then one more `nextFrame`, or route the chunk URL and fail on any hit for the remainder of the test.

### IN-10: The rebuild's synchronous refusal depends on `openRun` never suspending

**File:** `packages/devtools-ui/src/Mount.ts:309-324`
**Issue:** `rebuild` reads `refused` straight after `Effect.runFork`. A refusal is thrown only if `makeDockModel` and `model.configure` finish inside the synchronous prefix. Plan 09's summary records this assumption, but nothing pins it. If an asynchronous step is ever added to `makeDockModel`, the refusal is pushed after the check and lost, and the previous run's poll stop is delayed.
**Fix:** Assert the assumption where it is made. Record `let opened = false` and set it right after `openRun`. After `runFork`, if neither `opened` nor `refused.length > 0` holds, throw a defect ("the next run did not open synchronously").

---

_Reviewed: 2026-12-07T13:42:03Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
