# Phase 107: decodeDecisionStream buffers with a bound - Pattern Map

**Mapped:** 2026-11-29
**Files analyzed:** 22 (2 src, 7 test/type-test, 1 gate script, 6 spec, 3 doc/release, 3 phase-local)
**Analogs found:** 21 / 22 (the sliding-queue body has no in-repo analog; use RESEARCH.md's type-checked reference body)

All analog paths below are git-tracked (checked: `git ls-files` on the phase 106 directory lists them; src/test/spec paths are ordinary tracked files).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/core/src/DecisionStream.ts` (modify `decodeDecisionStream`) | service/utility (stream reader) | streaming | wrapper form: `makeDecisionLog` in `packages/core/src/DecisionLog.ts:189-203`; body: RESEARCH.md "reference body" | role-match (wrapper exact) |
| `packages/devtools/src/model/Source.ts` (modify `sourceFromEventSource`) | adapter | event-driven to streaming | itself (`:123-180`), check form `DecisionLog.ts:194-201` | exact |
| `packages/core/test/DecisionStream.test.ts` (add RED/pin tests to prelude block) | test | streaming + TestClock | same file `:198-258`, `:325-367` | exact |
| `packages/core/test/DecisionStream.tst.ts` (add `capacity` pin) | type test | n/a | same file `:62-72` | exact |
| `packages/devtools/test/model/Source.test.ts` (RED + prelude pin + construction refusal) | test | event-driven | same file `fakeEventSource` `:58-97` | exact |
| `packages/devtools/test/model/Source.tst.ts:23-33` (MOVES: add `readonly capacity?: number;`) | type test | n/a | itself | exact |
| `scripts/check-package-install.mjs` (gate 14 probes) | script | request-response | `RUNTIME_PROBES` `:143`, `FIXTURE` `:562`, `makeGatesFeed` probe `:833-874` | role-match |
| `spec/decisions/<new>-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md` | spec ADR | doc | `spec/decisions/219-audit-staging-runs-under-its-own-breaker.md` | exact format |
| `spec/decisions/097-a-decision-log-is-a-sink-and-its-own-history.md` (amend) | spec ADR | doc | its own 1.4/1.5 amendment blocks (`:13-20`) | exact |
| `spec/behaviors/26-decision-stream.md` (BEH-QD-201, 314, 349) / `27-devtools-timeline.md` (BEH-QD-203) | spec | doc | the BEH-QD-349 block `:578-617` | exact |
| `spec/invariants.md` (new INV beside INV-QD-250, `:3836`) | spec | doc | INV-QD-250 block (Source/Implication/Enforcement/Related) | exact |
| `spec/traceability.md` (`:728`, `:744`, `:745`), `spec/overview.md` (`:324`, `:871`), `spec/README.md` (`:8` rev, CCR row) | spec | doc | the neighbouring rows | exact |
| `.changeset/<name>.md` (core + devtools patch) | release | doc | `.changeset/audit-staging-has-its-own-breaker.md` | exact |
| `apps/website/.../reference/upgrading.md` (append `## 0.13:` entry after `:1584-1628`) | docs | doc | the `## 0.13: audit staging has its own circuit breaker` entry | exact |
| `apps/website/.../packages/devtools.md`, `packages/devtools/README.md` | docs | doc | one sentence beside the `syncTimeout` prose (`devtools.md:78`) | role-match |
| `107-mutation.mjs`, `107-mutation-base.json`, `107-RED-EVIDENCE.md`, `107-CLOSE.md` | phase-local evidence | batch | `106-mutation.mjs`, `106-mutation-base.json`, `106-RED-EVIDENCE.md`, `106-CLOSE.md` | exact (two groups instead of one) |

## Pattern Assignments

### `packages/core/src/DecisionStream.ts` (stream reader, streaming)

**Analog for the plain checking function over an effect:** `makeDecisionLog`, `packages/core/src/DecisionLog.ts:189-203`. It is a plain `(options) => Effect.Effect<…>` that throws at the call, then returns `Effect.gen(...)`. No exported function in `packages/*/src` wraps a private `Effect.fn` today (the audit files, e.g. `AuditEntry.ts:146`, are plain `export const x = Effect.fn(...)`), so the combination is new; `makeDecisionLog`'s shape plus the private `Effect.fn` in RESEARCH.md is the pattern.

**Capacity check, copy** (`DecisionLog.ts:194-201`):
```ts
  const capacity = options.capacity ?? DEFAULT_LOG_CAPACITY;
  if (!(Number.isInteger(capacity) && capacity > 0)) {
    throw new Error(
      `makeDecisionLog: capacity must be a positive integer, got ${options.capacity} — ` +
        "zero is refused because the same bound sizes the live buffer, and a log of zero " +
        "would silently keep and stream nothing",
    );
  }
```
Do NOT copy `emptyTimeline` (`Timeline.ts:85`): it is `capacity >= 0` ("non-negative", zero allowed). Its message form `` `emptyTimeline: capacity must be a non-negative integer, got ${capacity}` `` is the shorter message shape if wanted.

**Doc-comment form** for the option (`DecisionLog.ts:191`): `/** Records retained, and a reader's lag. Defaults to \`DEFAULT_LOG_CAPACITY\`. */`; and a `**Throws** at the call site when ...` paragraph (`:182-188`). Options stay inline, `?: T | undefined` as in `DecisionStream.ts:244` (so `capacity: options.capacity` passes under `exactOptionalPropertyTypes`).

**Existing options and signature to keep** (`DecisionStream.ts:240-251`): span `"qadi.decisionStream.decode"`, result `Effect.fn.Return<DecisionStreamRead, never, Scope.Scope>`; the wrapper must write `Effect.Effect<DecisionStreamRead, never, Scope.Scope>` explicitly so `DecisionStream.tst.ts:62-72`'s `toBe` pins hold.

**Imports to change:** `DEFAULT_LOG_CAPACITY` becomes a value import from `./DecisionLog.ts` (today `import type`); no cycle (RESEARCH Pattern 1). Add `effect/Stream` use of `toPull`, `fromPull`, `toQueue`, `concat`, `empty`; `Queue` import goes away if nothing else uses it.

**Core body:** copy RESEARCH.md "The reference body" (lines 725-811), type-checked with the repo flags, no `as`. Key points to keep: `Effect.uninterruptibleMask` with only `restore(pull)` interruptible; state in a typed `const wait: { phase: "waiting" | "synced" | "ended"; rest: ... }` (a bare `let` is TS2367-narrowed); decide on `wait.phase`, not `timeoutOption`'s `Option`; `Stream.empty` after `ended`; `early` kept in arrival order with messages capped (`early.splice(early.findIndex(message), 1)`); the live half is `Stream.toQueue(Stream.concat(Stream.fromIterable(start), Stream.fromPull(Effect.succeed(pull))), { capacity, strategy: "sliding" })`.

**Existing code that the body replaces and whose behaviour must hold** (`DecisionStream.ts:255-293`): the `decode` helper (`:256-257`), `Stream.filter(frame => frame.event !== "synced")` + `Stream.filterMapEffect(decode)` (`:277-279`), backlog via `Effect.forEach(... options.decodeRecord(frame.data))` then `.flatMap(Option.toArray).toSorted(storedRecordOrder)` (`:288-291`), and the absent-backlog branch returning `{ live }` with no `backlog` key (`:284`).

**House rules in this file:** no `Effect.fnUntraced` (`UNTRACED_BUDGET` exact), no `switch`, no `as`/`any`/`!`, no module-scope `let`, no `// Stryker disable`. The inner `liveFrom` may be an unnamed `Effect.fn` or an `Effect.gen` closure.

### `packages/devtools/src/model/Source.ts` (adapter)

**Analog:** itself. Three edits (RESEARCH "Source.ts edit"):
- Option next to `syncTimeout` (`:126-127`): devtools' options use `?: T` with no `| undefined`, so `readonly capacity?: number;` plus a doc saying it bounds only the live lag, never the backlog.
- Construction check beside the `EventSource` check (`:138-147`), its own throw with devtools' name, never delegated to core (core's runs inside the stream):
```ts
  if (options.open === undefined && typeof EventSource === "undefined") {
    throw new Error(
      "sourceFromEventSource: this runtime has no global EventSource. " +
        "Supply `open` with an implementation, or pass a `DecisionLog` in-process.",
    );
  }
```
  Add `const capacity = options.capacity ?? DEFAULT_LOG_CAPACITY;` (`DEFAULT_LOG_CAPACITY` already imported from `@qadi/core` by `Timeline.ts`; named import, no `* as Core`) and the `makeDecisionLog`-form check.
- Pass-through (`:174-177`): `decodeDecisionStream(Stream.fromQueue(frames), { syncTimeout: options.syncTimeout, capacity: options.capacity, decodeRecord })`. `Queue.unbounded<ReceivedFrame>()` at `:155` stays; add a doc sentence on why (decoder drains it in both phases).

### `packages/core/test/DecisionStream.test.ts` (test, streaming)

**Analog:** the prelude block, `:198-258`. Reuse the helpers verbatim, do not rebuild them: `data`, `backlog(id, at)`, `message(id, at)`, `synced(n)`, `ids`, `recording()`, `readAll(frames, decodeRecord?)` (finite `Stream.fromIterable`, one chunk), `readOpen(frames, syncTimeout, use)` (queue-backed, never ends), `firstLive(count)`. Test form is `it.effect("…", () => Effect.gen(function* () {...}))`.

**Capacity-aware tests:** `readAll` and `readOpen` call `decodeDecisionStream(…, { decodeRecord })` with no `capacity`; extend them with an optional `capacity` the same way `readOpen` spreads `syncTimeout` (`:236-241`): `...(capacity === undefined ? {} : { capacity })`. That is a helper change, not a moved assertion.

**TestClock timeout form** (`:331-343`) for the `early`-on-timeout case:
```ts
const reading = yield* Effect.forkChild(
  readOpen([backlog("partial"), message("first"), message("second")], "1 second", firstLive(3)),
  { startImmediately: true },
);
yield* TestClock.adjust("999 millis");
assert.isUndefined(reading.pollUnsafe());
yield* TestClock.adjust("1 millis");
const got = yield* Fiber.join(reading);
```
**Deterministic feeder (RESEARCH Pitfall 3):** one chunk via `Queue.offerAllUnsafe` then `Queue.endUnsafe` then collect; or single-frame `Queue.offerUnsafe` each followed by `Effect.yieldNow`; never wall clock. Pin "never drains" by what `live` yields after the feeder ran, not private queue size. Pin tests the title must carry no plan/phase/decision ids (AX-08).

**Required cases** (D-09 plus RESEARCH Pitfall 6 coverage): RED never-draining; one-chunk prelude of `capacity + k` backlog (green on base, must be seen RED against a scratch sliding-only variant, which is never committed); `early` over `capacity` on `synced` and on timeout; exactly `capacity` messages before `synced` (kills `>` vs `>=`); frames ending before `synced` (`ended`); `synced` as last frame (empty `rest`); default capacity; each of 0, -1, 1.5, `NaN`, `Infinity` refused with `assert.throws`, and 1 accepted. The `early` cap itself has no black-box observable (Pitfall 8): do not try to pin it; expect equivalent survivors in CLOSE.

### `packages/core/test/DecisionStream.tst.ts` (type test)

**Analog:** `:62-72`. Add one positive pin only (no negative `toBeCallableWith`, so `NOT_CALLABLE_PIN_BUDGET` does not change):
```ts
type Options = Parameters<typeof decodeDecisionStream>[1];
expect({ decodeRecord }).type.toBeAssignableTo<Options>();
expect<{ readonly syncTimeout: Duration.Input; readonly decodeRecord: typeof decodeRecord }>().type.toBeAssignableTo<Options>();
```
e.g. `expect({ capacity: 10, decodeRecord }).type.toBeAssignableTo<Options>()`, and `expect(decodeDecisionStream(frames, { decodeRecord, capacity: 10 })).type.toBe<Effect.Effect<DecisionStreamRead, never, Scope.Scope>>()`.

### `packages/devtools/test/model/Source.test.ts` and `Source.tst.ts`

**Analog:** `fakeEventSource` (`Source.test.ts:58-97`). It queues frames in `pending` and `flush`es them when all three event handlers plus `onError` are attached, so every read receives its frames as one chunk (exactly the one-chunk prelude hazard). API: `open`, `queue(frames)` (message frames), `queueEvent(event, data)`, `queueFailure()`, `wasClosed()`. For the prelude pin use `queueEvent("backlog", …)` x (capacity+k), then `queueEvent("synced", …)`, then `queue([...])`. Helpers `collect(...)` and `liveOf` (uses `Stream.take`) are at `:100-` and `:213-`. Construction refusal: `assert.throws(() => sourceFromEventSource({ url, open: fake.open, capacity: 0 }))` for each bad value, following the file's existing `EventSource`-absent refusal test.

**MOVES (type pin, `Source.tst.ts:23-33`):** the `toBe<(options: {...}) => Source>()` lists the whole options type; add `readonly capacity?: number;` after `readonly syncTimeout?: Duration.Input;`. RESEARCH flags that CONTEXT's "none moves" is wrong here; it is an additive pin, not a RED regression expectation.

### `scripts/check-package-install.mjs` (gate 14)

**Analog:** `RUNTIME_PROBES` (`:143`): `["PORT_NAMES", "WIRE_VERSIONS", "diffTraces", "effectiveEffect", "tabulatePorts"]`; the fixture re-declares the list from `JSON.stringify(RUNTIME_PROBES)` (`:1258`) and checks each name is called or read (`:1341`). Add `"decodeDecisionStream"` there, call it in `FIXTURE` (template string at `:562`; `@qadi/core` imports `:565-640`, `@qadi/devtools` imports `:641-654`) with `capacity`, assert `capacity: 0` throws via `try/catch` around the call, not an effect. Add `sourceFromEventSource` to the fixture's `@qadi/devtools` import and call it with a structural `open` and `capacity: 1.5` asserting the throw. The `makeGatesFeed` probe at `:833-874` is the shape for a fixture block with typed assertions (`type GatesFeedIsBare = ...`). Backticks and `${` inside the template need a backslash.

### Spec files

- **ID reservation:** `node scripts/next-id.mjs ADR`, `... INV`, `... CCR` once each at the start of plan 01. It reserves on every call and writes to a file under the git common directory, so never call it speculatively. No BEH is born (restate 201, 203, 314, 349).
- **ADR:** copy `spec/decisions/219-audit-staging-runs-under-its-own-breaker.md`'s Document Control table (`Document ID | QADI-ADR-NNN`, Revision, Effective Date, Status "Accepted — amends ADR-QD-097", Change History). New file name `<n>-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md`. Also add the row to `spec/decisions/index.yaml` (the directory has one; confirm the entry shape from its last lines).
- **ADR-QD-097 amendment:** follow its existing amendment blocks (`097-...md:13-20`): Change History gains `1.6 (2026-11-29): amended — ...`, Status gains "amended 2026-11-29 (...)", and a `> **Amendment (...)**` blockquote under the `---` linking the new ADR (as the 2026-11-19 one links ADR-QD-171).
- **INV:** new block beside INV-QD-250 (`spec/invariants.md:3836`): heading `## INV-QD-NNN: ...`, then `**Source**`, `**Implication**`, `**Enforcement**` (tests by file and title), `**Related**` linking INV-QD-250, BEH-QD-349, BEH-QD-201, ADR-QD-097 and the new ADR. `next-id.mjs INV` matches `^## INV-QD-(\d+)\b`.
- **BEH:** BEH-QD-349 at `26-decision-stream.md:578`, its signature block `:586-600` gains the `capacity` option plus doc line, its fourth REQUIREMENT at `:615-617`; BEH-QD-201 `:26`, BEH-QD-314 `:327`, BEH-QD-203 in `27-devtools-timeline.md:29`. Bump change history (26 at Rev 1.19, 27 at 1.16). TS fences marked ` ```typescript ` compile; ` ```ts ` are signature listings (AGENTS §12).
- **Traceability:** rows at `spec/traceability.md:728` (DecisionStream.test.ts), `:744` (Source.test.ts), `:745` (Source.tst.ts) are `| path | ids — prose |` lines; add the new INV/ADR/CCR ids to them and add the capacity wording.
- **Overview:** `spec/overview.md:324` and `:871` mention `capacity`; no export added or removed (gate 13).
- **README:** `spec/README.md:8` `Revision | 1.451` bump, plus a CCR table row (`| CCR-QD-NNN |` is what `next-id.mjs` matches).

### `.changeset/<name>.md`

**Analog:** `.changeset/audit-staging-has-its-own-breaker.md`: YAML front matter, then prose, ending `See the 0.13 section of the upgrade guide, \`/docs/reference/upgrading/\`.` Here the front matter is:
```
---
"@qadi/core": patch
"@qadi/devtools": patch
---
```
No ADR/CCR/phase ids in the text (AX-08); no new release heading.

### `apps/website/src/content/docs/docs/reference/upgrading.md`

**Analog:** the last entry (`:1584-1628`), `## 0.13: audit staging has its own circuit breaker`. Shape: heading, one paragraph of what changed, a list of what changes for a consumer, a ` ```ts ` "Before" fence (not compiled), a ` ```typescript ` "After" fence (compiled by `check-website-doc-examples.mjs`, must import what it uses), ending `The decision is [ADR-QD-NNN](https://github.com/leaderiop/qadi/blob/main/spec/decisions/<file>).` Append after it; no new release heading. Content: new optional `capacity` (default 500), bounds only the live half, a reader more than `capacity` live frames behind loses the oldest, the "frames should be a queue or an iterable" condition if the doc comment carries it.

### Phase-local evidence (copy 106's format)

- `107-mutation.mjs`: copy `106-mutation.mjs` (header comment with the exact invocation; `DIR`/`ROOT`, `REPORT`, `FILES`, `FRESH_REQUIRED`, `GROUPS`; commands `record base|close`, `compare`, `fresh`; `record base` writes `phase_base` and refuses when `git status --porcelain -- packages` is not empty; `--ignorePatterns .claude`, `< /dev/null`). Change: **two groups** (core: `stryker.config.mjs`, `packages/core/src/DecisionStream.ts`, report `reports/mutation/mutation.json`; devtools: `stryker.devtools.mjs`, `packages/devtools/src/model/Source.ts`, report `reports/mutation-devtools/mutation.json`), `FRESH_REQUIRED` both files.
- `107-mutation-base.json`: `phase_base` plus one `score` per file, taken before any `packages/*` edit, each Stryker run alone.
- `107-RED-EVIDENCE.md`: `phase_base:` line, "`git diff "$PHASE_BASE" -- packages` is empty" statement, `## Base suites` table (`Command | Result`) with `pnpm vitest run packages/core packages/devtools < /dev/null` and `pnpm typecheck < /dev/null`, a per-file passing-count table, then the RED failing text for each regression and the sliding-only scratch failure text for D-01.
- `107-CLOSE.md`: `phase_base:` line read from the base json, head at scan, numbered `## Scans` (AX-04 construct grep over added `packages/*/src` lines, mutation compare/fresh, equivalent-mutant argument for the `early` cap per RESEARCH Pitfall 8), each scan with its command and output.
- Plan shapes to mimic: `106-01-PLAN.md` (id reservation, mutation base, RED-EVIDENCE; front matter `files_modified`, `requirements`, `must_haves.truths/prohibitions`), `106-07-PLAN.md` (tracer + moved-assertion inventory), `106-10-PLAN.md` (consumer docs), `106-11-PLAN.md` (mutation close), `106-12-PLAN.md` (close).

## Shared Patterns

### Throw at the call, never a defect inside a stream
**Source:** `DecisionLog.ts:194-201`, `Source.ts:138-147`. **Apply to:** `decodeDecisionStream` wrapper and `sourceFromEventSource` construction. Each has its own check and message naming the function and the value; do not export a shared validator from core (it would add public surface: barrel, `spec/overview.md`, `surface.test.ts`).

### The wait's state lives outside the timed effect
**Source:** `DecisionStream.ts:259-273` (today's `early`), replaced by the typed `wait` object. **Apply to:** the prelude loop. A timeout loses no frame.

### Named barrels, no export change
`packages/core/src/index.ts:119-132` and the devtools barrel stay as they are; `surface.test.ts` in both packages is untouched.

### House rules (AGENTS.md)
Submodule namespace imports (`import * as Stream from "effect/Stream"`), `.ts` relative extensions, `import type` for type-only, no `Effect.fnUntraced`, `switch`, `as`, `any`, `!`, `Date.now`, `console`, node built-ins, module-scope `let`, `Record<string, unknown>`, `// Stryker disable`. Doc-comment shape: one-line summary first, the why after.

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| prelude loop + sliding `Stream.toQueue` body in `DecisionStream.ts` | stream reader | streaming | No other `Stream.toPull`, `Stream.toQueue` with a `strategy`, or `uninterruptibleMask`-guarded pull loop exists in `packages/*/src`; use RESEARCH.md's type-checked reference body and its probes. |
| an exported plain function returning a private `Effect.fn` | wrapper | n/a | `makeDecisionLog` (plain function returning `Effect.gen`) is the nearest form; no `Effect.fn`-returning wrapper exists. |

## Metadata

**Analog search scope:** `packages/core/src`, `packages/devtools/src/model`, `packages/audit/src`, `packages/core/test`, `packages/devtools/test/model`, `scripts/`, `spec/`, `.changeset/`, `apps/website/.../reference`, `.planning/phases/QD-106-*`.
**Files read:** CONTEXT, RESEARCH (both pages), `DecisionStream.ts:195-295`, `DecisionLog.ts:178-210`, `Source.ts:100-190`, `Timeline.ts:80-95`, test prelude block, Source test fake, tst pins, 106 artifacts, changeset, upgrade guide tail, gate 14 anchors.
**Pattern extraction date:** 2026-11-29
