---
phase: 126-exploring
reviewed: 2026-12-10
depth: standard (deep across package seams)
diff_base: 183bb8d9fe0781ed0aea9c1c027448f7a9bd3e32
files_reviewed: 349
files_reviewed_list:
  - parts A, B, C: see each part's scope below (126-scope-A/B/C.txt: devtools/core/http/scripts; devtools-ui; react/effect-ui/examples/website)
findings:
  critical: 2
  warning: 17
  info: 17
  total: 36
status: issues_found
---

# Phase 126: Code Review Report (merged from three parts)

Three reviewers each read one part of the phase diff. Ids keep their part letter (`-A-`, `-B-`, `-C-`). The orchestrator's disposition is in `126-REVIEW-FIX.md`.

## Part A: Phase 126 (part A): Code Review Report

**Reviewed:** 2026-12-10
**Depth:** standard (deep for the grants/listener chain, the seal and the matrix → Simulator handoff)
**Status:** issues_found

## Summary

Reviewed the seal in core, the devtools model (candidates, grants, matrix, who-can, faults, sandbox lane/layer, measured-under),
the who-can route and preset, and the gate scripts. The sealed environment, the fault application point (`portsOf`), the
grant-gated directory read and the who-can route are sound: no host sink/cache/registry/tracer/logger is reachable from a sealed
run, a faulted port is replaced and its injected failure never enters a Live capture (faults are applied after `capturing`), and the
route computes nothing. No Critical finding.

Two model defects matter to a viewer: a stopped matrix run's finished cells are not drawable at all (the projection refuses any
result that is not the whole grid), and a held matrix or who-can result does not go stale when a typed or directory subject's
roles, permissions or attributes change (questions are compared by candidate key only). The per-file mutation floor check can be
silently narrowed. The matrix → Simulator handoff can re-run a cell against a different snapshot than the cell was measured on.

`necessity-review.md` was not loaded; no necessity findings are classified (count 0).

### Carried items — verdicts

1. **Grants listener order** [matrix sync, matrix derived, whoCan sync, whoCan derived] — **not a defect.** When matrix derived
   notifies, whoCan's derived store (subscribed to the matrix at model build, before any host listener) recomputes first, and its
   `compute` returns `ABSENT` as soon as `key.grants.whoCan` is not `Granted` (`WhoCanSession.ts:271`), whatever `flow` still holds;
   a remedies-only withdrawal projects `remedies: undefined` (`:312`) and `remediesOf` re-reads the grant (`:470`). A host listener on
   the matrix store alone therefore reads `ABSENT`, never a stale who-can answer. Residuals are Info only: the bounds row's who-can
   occupancy is stale for one notification, and a related configure-order nuance (IN-A-01).
2. **Observed resources** — **confirmed sound.** `observedResourcesOf` reads only `timeline.getSnapshot().entries` (DockModel.ts,
   the `observed:` dep), and timeline records arrive through a `Source`/`DecisionLog` that a sink delivery projected
   (ADR-QD-235); sandbox-lane records never reach the timeline. Only a string `id` survives (`resourceIdOf`), so an id a redaction
   erased offers nothing. Dedupe is a `Map` keyed by id keeping the latest `at`; the bound is `slice(0, 50)` with the rest counted in
   `omitted` (`ObservedResources.ts:27-37`). It is not an export, so AGENTS.md §6's last row does not apply beyond that.
3. **Faults-armed evidence test compares remedy reports by summary** — **Info (IN-A-03).** A fault cannot reach an edit's structure:
   edits and skips come from `remedyEdits` (pure, no port), and a fault leaking into evaluation would move `result`, which is compared.
   The summary does drop `skipped` entirely; `Equal`-based comparison would not help if an edit holds closures (the likely reason for
   the summary).
4. **32-bit catalogue hash** — **Info (IN-A-02).** Policies are also compared structurally through the question (`Equal.equals` on
   `policy`), so only a role edit relies on the hash alone; a collision (≈2⁻³²) would leave a matrix/who-can result unmarked after a
   role's permissions changed. `Hash.hash` on plain role objects is structural in the installed effect (checked). Acceptable as
   documented.
5. **`check-mutation-files.mjs` / `perFileFloor`** — **Warning (WR-A-03)**: the floor itself is computed soundly (Stryker's
   detected/(detected+undetected), plants cover the edges, unnamed-by-`mutate` fails, missing report entry fails), but a config can
   silently drop files, and drop a whole suite by deleting the export. Plus a path-encoding nit (IN-A-08).
6. **Hand-edited pnpm-lock importer entry** — **not a defect.** The three lines (`'@qadi/effect-ui': specifier workspace:^,
   version link:../effect-ui` under `packages/devtools-ui` devDependencies) are exactly what pnpm emits for a workspace link, match
   `packages/devtools-ui/package.json` (`devDependencies` and the optional peer), need no `packages:` entry (a `link:` has none), and
   `--frozen-lockfile` validating it is the check pnpm itself applies. No residual risk beyond the next `pnpm install` reformatting it.

## Warnings

### WR-A-01: A stopped matrix holds its finished cells but no grid can draw them

**File:** `packages/devtools/src/model/Matrix.ts:410-421` (with `packages/devtools/src/model/MatrixSession.ts:711-718`)
**Issue:** `stop()` holds `{ entries, measured, completed: false }` where `entries` are the whole candidates finished so far and
`measured.question` is the full question. `gridOf` returns `[]` whenever `entries.length !== candidates × actions × resources`, so
`subjectsByActions` and `fieldsBySubjects` give no rows for every stopped result. Scenario (MS14's own fixture): 3 candidates × 1
action, stopped after 1 → entries.length 1 ≠ 3 → the Access tab shows "Stopped after 1 of 3 evaluations. The grid is partial." over
an empty grid, and the one finished cell cannot be selected or opened in the Simulator. BEH-QD-1022/1023 and the session doc promise
"a stop keeping the finished cells"; the MatrixSession test asserts the entries but no test projects a partial result.
**Fix:** project the prefix of whole candidates instead of refusing it:
```ts
const per = actions.length * resources.length;
if (at < 0 || per === 0 || result.entries.length % per !== 0 || result.entries.length > candidates.length * per) return [];
const rows = result.entries.length / per; // whole candidates only: onEntries is per candidate
return candidates.slice(0, rows).map((_, c) => actions.flatMap((__, a) => { /* as today */ }));
```
and add a `subjectsByActions`/`matrixGridView` test over a stopped result.

### WR-A-02: Editing a typed subject (or reloading the directory) never marks a held matrix or who-can result stale

**File:** `packages/devtools/src/model/MatrixSession.ts:355-361`, `packages/devtools/src/model/WhoCanSession.ts:161-167`
**Issue:** `sameQuestion` compares candidates by `candidateKeyOf` (`Typed:<id>`, `Directory:<id>`) only. `addSubjectChip` /
`removeSubjectChip` rewrite a typed subject's roles, permissions or attributes but never its id, and a directory reload can return
the same ids with different grants. The held result then answers a different subject while `stale` stays `[]`, so the result reads
as current. Scenario: run the matrix with typed `alice` (no roles) → Deny; add role `editor` to `alice` in the card → grid still
shows Deny with no "stale: question" line. D-07 / BEH-QD-1025 / INV-QD-504 require any question change to mark the result stale.
(Role candidates are covered by the catalogue hash; typed and directory ones are not covered by anything.)
**Fix:** compare the subject each candidate stands for, not only its key:
```ts
const sameCandidates = (a: ReadonlyArray<CandidateSubject>, b: ReadonlyArray<CandidateSubject>) =>
  a.length === b.length && a.every((c, i) => { const d = b[i]; return d !== undefined &&
    candidateKeyOf(c) === candidateKeyOf(d) && Equal.equals(subjectOf(c), subjectOf(d)); });
```
(or `Equal.equals` on the candidates themselves, which are `Data` values), used by both sessions; add a stale test that edits a
typed subject's chip after a run.

### WR-A-03: The per-file mutation floor can be narrowed silently

**File:** `scripts/check-mutation-files.mjs:101-108`, `stryker.{devtools,devtools-ui,react,effect-ui}.mjs` (`perFileFloor`)
**Issue:** a suite is checked only if its config happens to export `perFileFloor`; the run fails only when *no* config exports one.
Deleting `export const perFileFloor` from `stryker.devtools.mjs` drops 19 files from the floor and the step still prints success;
deleting one path from a list drops that file the same way. Nothing holds the list's count or content, unlike every other budget
in this repo, which is checked in both directions (AGENTS.md §5/§6). The DoD row 27 says "every file a Stryker config lists"
— which is self-referential, so the gate cannot notice a list shrinking.
**Fix:** pin the expected set in the checker (or the DoD table) and compare both ways, e.g.
```js
const EXPECTED = { "stryker.devtools.mjs": 19, "stryker.devtools-ui.mjs": 12, "stryker.react.mjs": 2, "stryker.effect-ui.mjs": 1 };
// fail when a config's perFileFloor length differs, or a listed config no longer exports one
```
so removing a file or a suite is a reviewed edit to two places.

### WR-A-04: "Open in Simulator" from a matrix/who-can cell can re-run against a different snapshot than the cell was measured on

**File:** `packages/devtools/src/model/SimulationSession.ts:651-659` (fed by `devtools-ui/src/state/MatrixGrid.ts:464-470`,
`WhoCanView.ts:184-190`); source of the divergence `packages/devtools/src/model/MatrixSession.ts:415, 430, 587, 700`
**Issue:** `seedFrom` hands the Simulator only the source *tag* (`result.measured.source._tag`). The matrix's `Snapshot` reads
`captureNow() = ownCapture ?? simulatorCapture`, i.e. after any matrix or who-can `Live` run it answers from the session's own
capture, while the Simulator's `Snapshot` answers from the Simulator's own `capture`. Scenario: the Simulator holds capture C1;
the viewer runs the matrix Live once (ownCapture C2), then runs again on the default (labelled "snapshot", answering from C2); a
cell is denied because C2 holds a revoked relationship; "Open in Simulator" + Run answers from C1 and allows — the Simulator
contradicts the cell with nothing on screen saying the two snapshots differ. (With no Simulator capture the Simulator refuses
instead, which is at least visible.) D-07 rejected re-evaluation precisely because "its answer could differ from the cell's".
**Fix:** carry the answers with the seed — e.g. `seedFrom({ …, source, capture })` where the matrix passes the `CapturedAnswers`
its result was measured on (keep them on `MeasuredUnder` or on the `Snapshot` source the question already holds:
`result.measured.question.source` is the exact `SimulationSource`), and have the Simulator adopt that capture when seeded; or
refuse `Snapshot` seeding when the Simulator's capture is not the one the result used.

## Info

### IN-A-01: A configure that both changes the catalogue/ports and withdraws who-can publishes one matrix snapshot with directory rows first

**File:** `packages/devtools/src/model/DockModel.ts:807` (before the grants write at `:814`)
**Issue:** `configureMatrix` runs before the grants store is set, so a single configure carrying a new catalogue and a withdrawn
who-can grant refreshes the matrix (and through it who-can) while `grants.whoCan` still reads `Granted`; listeners hear one snapshot
still holding directory rows and a who-can answer, then the withdrawal clears them. No new data is disclosed (it was already shown),
but it is not literally "dropped before the model hears the new input" (INV-QD-504). Also the bounds row reads the old who-can
occupancy for one notification. **Fix:** move the grants write ahead of `configureMatrix` in the `callAll` list, or note the order
in the invariant's text.

### IN-A-02: Catalogue staleness rests on a 32-bit hash for role edits

**File:** `packages/devtools/src/model/MeasuredUnder.ts:51-55, 72`
**Issue:** carried item 4. Role-permission edits are detected only through `catalogueHash`; a collision leaves a result unmarked.
**Fix:** none required; if wanted, store the catalogue reference and compare `Equal.equals` on roles and policies instead of a hash.

### IN-A-03: The faults-armed evidence test drops `skipped` from the remedy comparison

**File:** `packages/devtools/test/model/DockModel.faults.test.ts:406-410`
**Issue:** carried item 3. `remedySummary` keeps kind/branchRank/label/result/edit labels but not `report.skipped`; a skip whose
reason moved would not be caught. **Fix:** include `skipped: report.skipped` in the summary.

### IN-A-04: A stopped Live run reads "stale: source" immediately, a finished one does not

**File:** `packages/devtools/src/model/MatrixSession.ts:715`, `packages/devtools/src/model/WhoCanSession.ts:465`
**Issue:** `stop()` sets `afterLive = false`, so a partial result measured `Live` is compared against the default source and flagged
stale at once, while a completed Live run keeps `afterLive = true` and is not. **Fix:** set `afterLive = isLive` in `stop()` too
(the flow knows its `measured.source`).

### IN-A-05: `listHolds` is documented package-private but exported from the barrel

**File:** `packages/devtools/src/model/SandboxHolds.ts:30-33`, `packages/devtools/src/index.ts` (`export { Hold, listHolds }`)
**Fix:** drop "Package-private." from the doc comment (it is public and listed in the surface).

### IN-A-06: Nothing refuses a who-can permission equal to the read permission

**File:** `packages/devtools/src/server/DevtoolsServer.ts:180-183`, `packages/http/src/DevtoolsRoutes.ts:53,97-103`
**Issue:** the docs say who-can "must never ride on the read permission", but `whoCan: { permission: read }` yields
`allOf([readPolicy, hasPermission(read)])`, i.e. every reader is granted who-can. **Fix:** in `validate`, refuse
`Equal.equals(whoCan.permission, permission)` (same for `remedies`), or state that it is the host's choice.

### IN-A-07: `panel-words-scan` does not see through `as` / `satisfies` / `!`

**File:** `scripts/lib/panel-words-scan.mjs:43-59`
**Issue:** `{"Access" as string}` or `title={"Planted" satisfies string}` passes the rule. **Fix:** add
`AsExpression`, `SatisfiesExpression`, `NonNullExpression` (and `TypeAssertionExpression`) cases that recurse into `.expression`,
with a plant each.

### IN-A-08: `check-mutation-files` double-encodes the config path

**File:** `scripts/check-mutation-files.mjs:102`
**Issue:** `pathToFileURL(new URL(name, ROOT).pathname)` re-encodes an already percent-encoded pathname; on a checkout under a path
with a space it imports `…%2520…` and fails (verified: `file:///a%20b/` → `file:///a%2520b/x.mjs`). **Fix:**
`await import(new URL(name, ROOT).href)`.

---

_Reviewed: 2026-12-10_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

## Part B: Phase 126 (part B): Code Review Report

**Reviewed:** 2026-12-10
**Depth:** standard (deep where a change crosses packages: the Effect UI and React sandbox seams, the devtools model sessions and texts)
**Files Reviewed:** the 135 files of 126-scope-B.txt. Source was read in full for the new and changed modules. Tests were read only where a finding depends on them.
**Status:** issues_found

## Summary

The island's new surfaces were reviewed against the diff `183bb8d9f..HEAD` and the current files: the Access tab (matrix and who-can), port faults, the sandbox controller with its banner, seams and lane, and the Mount changes. The structure holds. Verdicts come from the model, words come from `@qadi/devtools`, and production resolves `#sandbox` to the off module. Inside the panels the logic has gaps:

- One path gives a wrong answer. The Access form's observed-resource picker drops the resource's attributes.
- Three defects come from the review's carried items. The sandbox's end announcement is lost on an Effect UI subject change, the dock rebuilds when a sandbox key arrives stale, and the lane's operator tag shows the whole subject key.
- A who-can remedy Stop button does nothing.
- Duplicate typed subjects make a cell open another candidate's explanation.
- English words reach two worded panels through a shared component.

The necessity reference was not loaded, so this review has no `necessity:` count.

### Verdicts on the carried items

1. **Plan 25's known limit: a sandbox end the binding announces, then a rebuild.** Confirmed: WARNING (WR-B-01). On an Effect UI host this is the normal path, not a rare race. A change of the real subject fires `onRealSubjectChange` synchronously, before the host's re-render reaches `configure`. So `Ended` is always said into the old run's polite region. The rebuild then closes that region, and it reads `sandboxEnded = false` because the controller already cleared its state. A fix is given below.
2. **`HeldSubjectKey.ts` and `Mount.ts` `configure` with a stale own key.** Real, but the window is narrow: WARNING (WR-B-02). `ownKey()` returns only the newest key, and the Effect UI seam mints a new key on every `enter`: a start, a switch, a source change, a hold, and a refit when faults change. A `configure` that carries an earlier sandbox key, processed after the key moved on or after the sandbox left, reads as a subject change. The rebuild closes the run, which ends a live sandbox, drops the run's timeline, and tags the new run's operator with the sandbox key.
3. **`WhoCanView.ts` at 80.09.** The surviving mutants show real untested behaviour, not just noise: WARNING (WR-B-06). The untested parts are the failure line (INV-QD-499), a Failed row's disclosure with its "a failure is not a denial" note, the Refused plan line, the run button being disabled for TooLarge or Refused plans, and the remedies running block. The select-value mutants (lines 123, 130, 135) are noise.
4. **The §13b checks on the new panels.**
   - CSSOM-only styling holds. No `style` attribute or `cssText` was added. `BannerHost` writes `--qd-banner-block` with `style.setProperty`. The Log's `style={...}` props carry custom properties only and were there before.
   - There is no HTML sink, and no `runSync` in `src/dock/`. `BannerHost.ts` uses `runSync`, but it sits in `src/banner/`.
   - The banner root is open, and the panel ids are minted from `idBase`.
   - The new panels decide nothing beyond forwarding.
   - Two exceptions: WR-B-07 (English words painted into the worded panels through `SubjectCard`/`FieldEditor`), and IN-B-02 and IN-B-03 (an undocumented fourth `scrollIntoView` call, and a fixed `qadi-simulator-faults` id).
5. **Can a production path reach the live sandbox module?** Not a defect. `#sandbox` resolves to `SandboxOff.ts` under `default` and under `bun` without `development`, and `types` points at the off module. `Sandbox.ts` is the only importer of the specifier. The only importers of `SandboxLive.ts`, `SandboxController.ts` and `BannerHost.ts` are each other and tests. The renderer does import `drawSandboxBanner` (the banner's content component) unconditionally, so that component ships in production. It carries no host, no controller and no sentinel, so INV-QD-501 holds.

## Critical Issues

### CR-B-01: The observed-resource picker replaces the log's resource with `{ id: <display text> }`, so the matrix and who-can evaluate a resource nobody observed

**File:** `packages/devtools-ui/src/state/AccessView.ts:494-497` (with `addResource` at `:478-481` and `resourceText` at `state/Words.ts:36-39`)

**Issue:** `addObserved` takes the `Resource` the log recorded and calls `addResource(draft, resourceText(resource))`. `addResource` builds a fresh `{ id }` from that text.
- An observed `{ id: "doc-1", type: "doc", ownerId: "alice" }` becomes `{ id: "doc-1" }`. Every attribute a policy reads is lost. A `FieldMatch` on `ownerId`, a relationship check on `type`, and similar conditions all turn the question into a different one.
- A resource whose `id` is not a string becomes `{ id: "type, ownerId" }`, which is the joined key list.

**Failure scenario:**
1. A viewer picks `doc-1` from "Observed resources" and runs the matrix.
2. Alice's allow, which needed `ownerId`, now shows as Deny. Her who-can row is in the Denied list with a "closest path".
3. "Open in Simulator" seeds the stripped resource too.

The dock presents an answer about the observed resource that core's `evaluate` never gave for it. D-04 says resources are "the resources the viewer typed or picked from the log's observed resources". The tests in `AccessFormCards.test.ts` only use `{ id }` resources, so this was never exercised.

**Fix:** keep the observed value as it is, and de-duplicate by structure, not by display text:
```ts
export const addObserved = (draft: MatrixDraft, observed: ObservedReading, value: string): MatrixDraft => {
  const resource = observed.resources[Number(value)];
  return resource === undefined || draft.resources.some((held) => Equal.equals(Data.struct(held), Data.struct(resource)))
    ? draft
    : withResources(draft, [...draft.resources, resource]);
};
```
Add a test with an attribute-bearing observed resource whose policy reads that attribute, and assert the cell is the one `evaluate` gives.

## Warnings

### WR-B-01: On an Effect UI host, a subject change during a sandbox loses the "Sandbox ended" announcement (carried item 1)

**File:** `packages/devtools-ui/src/Mount.ts:380-385` and `src/sandbox/SandboxController.ts:216-219`

**Issue:** The sequence on a real subject change is:
1. `sandboxSeamLayer`'s `onRealSubjectChange` (an `AtomRegistry.subscribe`, synchronous) calls `swap(undefined)`.
2. The controller's `seam.subscribe` listener runs `endTelling("Ended")`. That sets `state = undefined` and announces in the old run's region (`Renderer.tsx:84`).
3. The host re-renders, and `configure(newKey)` calls `rebuild`. The rebuild computes `sandboxEnded` from `previous.sandbox.state.getSnapshot().sandbox !== undefined`, which is now `false`.
4. It closes the old run's scope, which removes the container holding the polite region that was just written.

No `announceInheritedEnd` is fired, so a screen-reader user is not told the page stopped being sandboxed. The banner is gone too. React is not affected, because its end comes from the scope finalizer, which leaves the state set.

**Fix:** carry an end the binding announced into the next run. Two ways:
- Record it on the run. Subscribe once in `openRun` with `sandbox.events((e) => { if (e._tag === "Ended" || e._tag === "Withdrawn") self.endedUnheard = true; if (e._tag === "Started") self.endedUnheard = false; })`, and use `sandboxEnded: carrying?.sandboxEnded === true || previous.endedUnheard || previous.sandbox.state.getSnapshot().sandbox !== undefined`.
- Or hoist the sandbox announcements to an announcer owned by the mount (`Outer`), which outlives runs.

Add a test in which the seam ends the override and then `configure` changes the key, and assert that one "Sandbox ended" is said in the new run.

### WR-B-02: A `configure` carrying an earlier sandbox key reads as a subject change, rebuilds, and ends a live sandbox (carried item 2)

**File:** `packages/devtools-ui/src/state/HeldSubjectKey.ts:11-15`, `src/Mount.ts:484`, and `packages/effect-ui/src/SandboxSeamLive.ts:139-152` (it mints per `enter`) and `:203` (`ownKey`)

**Issue:**
- `heldSubjectKey` treats only `ownKey()`'s current value as the sandbox's own.
- `SandboxController` calls `seam.enter` on start, `setSubject`, `setSource`, `decideAsYourself`, every `hold`, and every `refit` when the faults store changes. Each call mints a fresh key.
- The host's key reaches `configure` asynchronously: render, then `changes`, then the `Stream.runForEach` fiber.

So a `configure(kA)` processed after a later command minted `kB`, or after `Reset` cleared the key, passes `own !== next` and calls `rebuild`. The rebuild:
- closes the run's scope, whose finalizer ends the sandbox: `seam.leave()`, faults reset, holds released;
- drops the host timeline of the run;
- opens a run whose `operator` is the sandbox's key (`Mount.ts:357`).

The real key then arrives and causes a second rebuild. The window is small (one render-to-reader hop that spans an async WebCrypto mint), but holding a question while faults change, or resetting quickly, reaches it.

**Fix:** let the seam answer membership instead of the latest key: `owns?: (key: string) => boolean`, backed by a `Set` of every key this seam minted while its layer is open. A fresh HMAC secret cannot collide with a real key. The mount then calls `heldSubjectKey(held, next, (k) => sandboxSeam?.owns?.(k) === true)`. Add a `HeldSubjectKey` and Mount test in which an earlier own key arrives after a newer one, and after a reset, and assert no rebuild.

### WR-B-03: The "Stop verifying" button of a who-can row's remedies does nothing

**File:** `packages/devtools-ui/src/dock/panels/WhoCanPanel.tsx:112`

**Issue:** `RunControls` (`WhyNotPanel.tsx:168-174`) renders `block.running.stop` as an enabled button whenever a verification is in flight (`remediesRunningBlock`), but the who-can row passes `onStop={() => undefined}`. A viewer who presses Stop sees nothing happen, and the run continues to completion. The mutation log confirms the running block is never asserted (`WhoCanView.ts:206` survived). `WhoCanSession.stop()` already stops remedy runs and drops their in-flight rows (`WhoCanSession.ts:455-461`).

**Fix:** `onStop={() => session.stop()}`. If stopping the remedies must not also stop a who-can run, add a `stopRemedies()` to the session. Add a DOM test that presses Stop during a verification and finds the block idle.

### WR-B-04: Two typed subjects with the same id share a row key, so a cell opens the other candidate's explanation

**File:** `packages/devtools-ui/src/state/MatrixGrid.ts` (`candidateKeyOf`, `entryAt`), `src/dock/panels/MatrixGrid.tsx:253` (`<tr key={row.key}>`) and `src/state/SandboxView.ts:244` (`choiceKeyOf`)

**Issue:** A candidate's key is its phrase (`matrixText.candidate`, which is `"{id} (typed)"` for a typed subject). Two typed subjects with the same id are allowed, because `renameTypedSubject` and the form's comment both say "two may share an id", and they can differ in roles. They therefore get:
- identical React row keys, so reconciliation can keep the wrong row's cells and focus;
- the same `CellKey.candidate`, so `entryAt` returns the first candidate's entry. Clicking the second row's cell shows the first subject's decision in the detail pane, and "Open in Simulator" seeds the first subject.

The Sandbox subject select has the same problem: `choiceKeyOf` is `Typed:{id}:`, so choosing the second shows the first as selected.

**Fix:** key a candidate by its position in `result.measured.question.candidates`, or by `Equal.hash` of the candidate with its position as a tiebreak, in `CellKey`, `rowOf` and `choiceKeyOf`. Alternatively, refuse a rename to an id another typed subject already holds.

### WR-B-05: The lane's operator is the host's full subject key, not its id part

**File:** `packages/devtools-ui/src/Mount.ts:357`

**Issue:** `sandboxController({ ..., operator: next.subjectKey })`. On an Effect UI host the natural wiring hands `subjectKey: h.reads.qadiSubject.key`, a `SubjectKey` of the form `alice#<43-char HMAC digest>`. That whole string becomes:
- every lane entry's `origin.operator`;
- the inspector's origin line ("operator: alice#Xy…");
- the "Copy raw JSON" text (`RawRecord.ts:54`).

BEH-QD-1037's struct says `operator` is "the host's `subjectKey` id part when one is given", and D-23 says the same. The tests pass only because React's feed uses the bare id (`"u1"`), and the controller test uses `"alice"`.

**Fix:** strip the digest at the mount, for example `operator: next.subjectKey?.replace(/#[A-Za-z0-9_-]{43}$/, "")`, or with a core helper that reads a `SubjectKey`'s id. Add an Effect UI test that asserts `origin.operator === "alice"`.

### WR-B-06: The rules that keep a failure from reading as a denial have no tests in the Who can view (carried item 3)

**File:** `packages/devtools-ui/src/state/WhoCanView.ts:152-160, 193-199, 206, 268-298`

**Issue:** The Stryker log (`mut126/devtools-ui.log` lines 6086-6513) shows these mutants surviving or not covered:
- `failureLine` (line 277). Every mutant survived, including dropping the line and flipping `warn`. Nothing asserts that a result with Failed rows says "N candidates could not be answered. A failure is not a denial." (INV-QD-499, D-05: "never reads as complete").
- `unansweredBody`'s `Failed` arm (lines 196-198). No test covers it, so a Failed row's disclosure, with its `FAILURE_IS_NOT_A_DENIAL` note, is never rendered in a test.
- The `Refused` plan line (line 153). No test covers it.
- `ready = plan !== undefined && plan._tag === "Ready"` (line 160). The `&& true` mutant survived, so no test runs with a TooLarge or Refused plan and finds the run button disabled.
- The remedies running block (line 206). See WR-B-03.
- The partial headings (line 268) and the absence of the `underFaults` and `stale` lines (lines 276 and 279).

**Fix:** add `WhoCanView.test.ts` cases:
- a held answer with a Failed row and a NotCaptured row, asserting the failure line's text and `warn`, and each disclosure body's tag and note;
- a TooLarge plan and a Refused plan, asserting the sentence, `warn` and `run.disabled`;
- a stopped (partial) answer, asserting its headings;
- a held answer with no faults and not stale, asserting the exact `lines` array.

### WR-B-07: English words reach the Access and Sandbox tabs through the shared subject card, outside `dock-panel-words`

**File:** `packages/devtools-ui/src/dock/panels/Simulator.tsx:427-468` (`FieldEditor`: `aria-label={`Add ${field.label}`}`, `aria-label={`Remove ${one.removeLabel}`}`, the `×` text), used by `AccessForm.tsx` and `SandboxPanel.tsx:313-330` through `SubjectCard`

**Issue:** §13b and D-25 say a worded panel "writes no English word", and every word must come from `@qadi/devtools` (INV-QD-478), so the CLI and MCP read the same strings. The rule only scans the files in `PANEL_WORDS_FILES`. `SubjectCard` and `FieldEditor` were exported from `Simulator.tsx`, which is not in the list, and are painted inside the Access form's typed-subject cards and the Sandbox tab's "Type a subject" card. So `Add roles` and `Remove …` are words written in the renderer and shown in both tabs, and no check catches it. (Pre-existing Simulator words are out of scope. The new reach into the worded panels is not.)

**Fix:** move the two label templates into `dockText` (for example `dockText.fields.add(label)` and `dockText.fields.remove(label)`), and either move `FieldEditor` and `SubjectCard` to a file added to `PANEL_WORDS_FILES`, or add `Simulator.tsx` to the list once its other literals are moved.

## Info

### IN-B-01: `endNow` leaves the seam before it opens the latches, the reverse of its doc comment

**File:** `packages/devtools-ui/src/sandbox/SandboxController.ts:9-11` vs `:138-151`

**Issue:** The module doc says the controller "opens every latch before the seam is left, so a held guard settles to its live verdict". `endNow` calls `seam?.leave()` (line 143) first and opens the latches at line 146. With Effect UI, `leave` closes the override's evaluator scope in the background before the held asks are released. Those asks then resume against a closing scope.

**Fix:** open and clear the latches before `seam?.leave()`, or correct the comment.

### IN-B-02: A fourth `scrollIntoView` call that AGENTS.md §13 does not list

**File:** `packages/devtools-ui/src/dock/panels/MatrixGrid.tsx:184`

**Issue:** §13 enumerates the island's `scrollIntoView` calls as exactly three (`QuestionsPanel`, `Shell`, `Inspector`, "all three are `block: "nearest"`"). The matrix grid's roving focus adds a fourth, and nothing records it.

**Fix:** add the MatrixGrid call to the §13 bullet.

### IN-B-03: The Simulator's fault list uses a fixed id instead of one minted per mount

**File:** `packages/devtools-ui/src/dock/panels/Simulator.tsx:63` (`FAULTS_ID = "qadi-simulator-faults"`), used in `aria-controls`

**Issue:** §13b says an `aria-controls` target is "minted per mount" (INV-QD-476). The Access and Sandbox tabs derive theirs from `idBase`. The Simulator's is a constant. It is unique within one root today, but it breaks the stated rule.

**Fix:** derive it from the panel id as the other tabs do.

### IN-B-04: The README says the matrix's candidates include pinned subjects

**File:** `packages/devtools-ui/README.md` ("Exploring access": "candidate subjects (the declared roles, no role, subjects the viewer types and pinned subjects)")

**Issue:** `candidatesOf` builds roles, no role, typed subjects and directory subjects. Pinned subjects are offered only by the Sandbox tab's subject select (`SandboxView.ts:265-274`).

**Fix:** remove "and pinned subjects" from the Matrix sentence. The Sandbox paragraph already lists them for view-as.

---

_Reviewed: 2026-12-10_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

## Part C: Phase 126 (part C): Code Review Report

**Reviewed:** 2026-12-10T17:49:01Z
**Depth:** standard, deep where a change crosses packages (the bindings' seams are traced into `@qadi/devtools-ui`'s controller and `@qadi/devtools`' `Sandbox.ts`, and into `effect`'s `AtomRegistry` and `@effect/atom-react`'s `useAtomSuspense`)
**Files Reviewed:** 64
**Status:** issues_found

## Summary

Part C covers the two bindings' development-only sandbox seams (`@qadi/react`, `@qadi/effect-ui`), the three examples and the website pages. The React seam is the sounder of the two: it keeps its override in an atom set and registry of its own, no seed reaches it, and the host's reads stay mounted. The Effect UI seam has a design-level flaw instead. It overrides the **public** shared subject value, `QadiSubject`, so host code that reads the subject (the newsroom's own `Viewer` and `ArticleContent` queries, and its `Woke` handler) sees the sandbox's minted key. That contradicts the normative "MUST NOT touch ... cache ... no re-ask" requirement and the newsroom README's "the page's server ... not touched" (CR-C-01). Effect UI's `reask` poll counts a failed answer as no answer, so it spins at 200 Hz for the life of the sandbox, never interrupted, and a `Rechecking` hold on a faulted question never takes effect there (WR-C-01). The newsroom README still describes the cookie-key wiring that commit 2a16284ac reverted (WR-C-04).

I did not run anything: the recorded gate, e2e and mutation runs were relied on, as the brief says. WR-C-02 (the suspense livelock) is reasoned from the `effect`/`@effect/atom-react` source and was **not reproduced**.

The necessity rubric (`necessity-review.md`) was read. No finding qualified.

### Carried items: verdicts

1. **React's `useSyncExternalStore` on the slot.** Not a §13 defect. The slot holds an atom set and a registry, never a verdict, and every decision still lives in an atom of the override's own registry. It is **not** the only such read, though: `useGate.ts:226-239` `useRegistryValue` is a second hand-rolled `useSyncExternalStore`, which reads each override decision atom. Both hold no state of their own. AGENTS.md §13's sentence that the provider's glue is "not a hand-rolled subscription of its own" is now stale (IN-C-01).
2. **`SecureRandom` (unstable) for the Effect UI key mint.** Mitigated well enough:
   - the mint's errors and defects map to a typed `SandboxKeyUnavailable("KeyNotMinted")` (`SandboxSeamLive.ts:86-103`);
   - it never falls back to the real key;
   - a host or test can supply its own `SecureRandom`;
   - it is recorded in ADR-QD-248.

   What remains: `Mac.layerWebCrypto` needs `crypto.subtle`, which browsers expose only in secure contexts. A dev page opened over `http://<LAN-IP>` therefore always refuses the sandbox, and nothing says so (IN-C-03).
3. **The re-ask mechanisms.**
   - **Effect UI's 5 ms poll:** confirmed defect (WR-C-01). It is bounded only by `active === under`. It is not scoped and never interrupted. It treats `Failed` as unanswered. No public subscription exists (`Query`'s `watch` is internal), but the fiber can be forked into the override's scope.
   - **React's whole-override invalidate:** confirmed WARNING (WR-C-05). With a `Slow` or `Timeout` fault armed, every guard is re-asked through the faulted port and shows `Rechecking`. The doc comment says they "answer at once".
4. **Effect UI re-asks after a leave past the idle TTL.** Not acceptable as documented (WR-C-03). The limitation is recorded only in `126-23-SUMMARY.md`. `spec/behaviors/40-devtools-exploring.md` states "no re-ask" as a MUST, and the website says the opposite of what the code does ("In both, a guard keeps its question with the host mounted").
5. **`useDecisionSuspense` under an override.** Verified on both points:
   - While an override is set, it reads only the override registry's outcome (`hooks.ts:85-98`).
   - A seed is never read for the sandbox subject: the registry is new and seeded only with the subject (`SandboxSeamLive.ts:51-58`), so INV-QD-463/503 hold.

   Separately, its promise is rebuilt on every render and its subscription is released as soon as it resolves. With an asynchronous override answer, that can loop forever (WR-C-02, not reproduced).
6. **The examples.**
   - The plain page's three-state who-can switch is consistent and documented as a preview stand-in.
   - The Next newsroom's `catalogue` prop is correct.
   - The Effect UI newsroom's `devtools:whoCan` grant and route are wired correctly.
   - Its README misleads a reader copying it (WR-C-04).
   - Its own subject-keyed queries and `Woke` handler show CR-C-01 in practice.

## Critical Issues

### CR-C-01: Effect UI's sandbox overrides the public `QadiSubject`, so host code re-fetches under a minted key, contrary to the spec's MUST

**File:** `packages/effect-ui/src/Subject.ts:59` (`readOnlySubject = get(sandboxSubjectAtom) ?? get(subjectAtom)`), `:69` (`QadiSubject = UiAtom.share(readOnlySubject, …)`). Shown in practice by `examples/effect-ui-newsroom/src/ui/Viewer.ts:32-33`, `src/ui/ArticleContent.ts:60-61`, `src/ui/App.ts:57-58`, and contradicted by `examples/effect-ui-newsroom/README.md:200-202` and `spec/behaviors/40-devtools-exploring.md` (the REQUIREMENT "The sandbox MUST NOT touch the host's evaluating layer, runtime, atom set, sink, cache … Leaving the sandbox MUST show the live page as it was … and no re-ask").

**Issue:** The sandbox subject is written into a second atom, but the projection behind the **public** shared value `QadiSubject` (`qadiReads`) prefers it. So every host component that lists `qadiReads` reads the sandbox's minted key while a sandbox is on, not just the binding's `decision`/`decisions` entries. In the shipped newsroom, starting a sandbox causes the following:

- `viewerEntry`'s args become `{ subject: <minted key> }`. That is a new query entry, so the browser fetches `GET /session` again.
- `articleContentEntry`'s args become `{ id, subject: <minted key> }`. `dropPrevious: true` blanks the article body while `GET /api/articles/:id` is fetched again from the real server. The server answers for the cookie's real user while the guards show the sandbox subject.
- After `Reset sandbox`, the real-key entries are re-asked once their 1-minute idle TTL has passed.
- On any window `focus`, `pageshow` or `visibilitychange` (`App.ts` `Woke`), `$.reads.qadiSubject?.key === key` compares the minted key with the cookie's key, never matches, and **dispatches `SetSubject`** with the real key. The sandbox survives only because the key is unchanged (`SandboxSeamLive.ts:210`). A host whose `Woke`-style handler does more on a mismatch (re-login, refetch, log out) would act on a session change that never happened.

The README claims "The page's server, stores, cache, log … are not touched". The e2e only counts requests to `/__decide`, so it cannot see this. Section D-16 rejected writing the subject atom precisely because it "is read by the host's own code". Overriding the public read projection reintroduces that exposure. The spec's paragraph "The dock's own key" accepts the shared value changing for the dock's wiring only, and says nothing about host queries.

**Fix:** Keep `QadiSubject` the real subject, and give the binding's own entries a private read that prefers the sandbox. For example, `Asking.ts`' `decision`/`decisions` and `Gates.ts` would read an internal `qadiAskingSubject` shared value added to `qadiReads`, and `currentSubjectState` would keep reading the sandbox-first projection:
```ts
// Subject.ts
const realOnly = Atom.readable((get) => get(subjectAtom));
export const QadiSubject = UiAtom.share(realOnly, { name: "qadi/Subject", schema: SubjectState });
const asking = Atom.readable((get) => get(sandboxSubjectAtom) ?? get(subjectAtom));
const QadiAskingSubject = UiAtom.share(asking, { name: "qadi/AskingSubject", schema: SubjectState });
export const qadiReads = { qadiSubject: QadiSubject, qadiAsking: QadiAskingSubject };
// Asking.ts / Gates.ts read `$.reads.qadiAsking` for the entry's key
```
With that change the dock's `heldSubjectKey`/`ownKey` workaround becomes unnecessary. If the design is kept instead, the spec MUST, the newsroom README and the effect-ui page must state that host code reading `QadiSubject` sees the sandbox's key and that subject-keyed host queries are re-fetched. The newsroom's `Woke` handler would also have to compare against the real key, and an e2e should count `/session` and `/api/articles` requests during a sandbox.

## Warnings

### WR-C-01: Effect UI `reask` never re-asks a failed answer, and its 5 ms poll spins unscoped for the whole sandbox

**File:** `packages/effect-ui/src/SandboxSeamLive.ts:173-187`
**Issue:**
- **A failure counts as no answer.** The poll waits for `currentDecision(peek, args.subject) !== undefined`, and `currentDecision` is `undefined` for `Failed` as well as `Pending`/`Rechecking` (`packages/core/src/DecisionOutcome.ts:202-212`). The controller calls `seam.reask(key)` on a `Rechecking` hold's first ask (`SandboxController.ts:103-106`, `Sandbox.ts:124-125`).
  - Scenario: a `Rechecking` hold on a guard whose policy reads `AttributeResolver`, with a `Fail` fault armed on it (the README's own "Couldn't check" case).
  - The first answer is a failure, so the poller never invalidates. The hold never shows `Rechecking`, while React's `asksAgain` (`packages/react/src/SandboxSeamLive.ts:71-74`) treats `Failed` as answered and does re-ask. The bindings diverge.
- **The poll spins and nothing interrupts it.** It runs every 5 ms until the sandbox ends. Each `reask` call adds another fiber via `Effect.runFork` on the default runtime, outside any scope. The same unbounded spin happens for an entry the query cache dropped, where `peek` stays `Initial`.

**Fix:** Use React's rule ("anything but `Pending`/`Rechecking` is answered"), and fork into the override's scope so a leave interrupts the fiber:
```ts
const settled = (r: DecisionResult) => { const t = outcomeOf(r, args.subject)._tag; return t !== "Pending" && t !== "Rechecking"; };
// …
Effect.forkIn(loop, under.scope)  // instead of Effect.runFork; capture `under` as the Active, not the override
```
Also bound the attempts (for example `Schedule.spaced("5 millis")` with `Schedule.upTo`), and add a test with a `Fail` fault and a `Rechecking` hold that reads `Rechecking` in both bindings.

### WR-C-02: `useDecisionSuspense` under an override can suspend in a loop when the override answers asynchronously (not reproduced)

**File:** `packages/react/src/SandboxRead.ts:20-26`, `:45-50`; `packages/react/src/hooks.ts:85-88`
**Issue:**
- **`whenAnswered` drops its hold on resolve.** It builds a fresh `Effect.runPromise(AtomRegistry.getResult(...))` on every render. `getResult` cancels its subscription the moment the result settles (`effect/src/reactivity/AtomRegistry.ts:378-389`). The suspended component holds no committed subscription to the override registry.
- **The answer is dropped before React retries.** The decision node (not `keepAlive`, `SeededQuestion.ts:224`) can be removed by the registry's async `scheduleNodeRemoval` before React's retry render. The retry's `registry.get(atom)` (`useGate.ts:233-236`) then rebuilds the node and re-evaluates. With an asynchronous evaluation it reads `Pending` again and throws a new promise. That is a loop that evaluates and writes a lane record on every cycle.
- **What triggers it:** any asynchronous override answer, such as a `Slow` fault or an async cache.
- **The library avoids this on purpose.** `@effect/atom-react`'s own `useAtomSuspense` caches the promise per registry and atom and keeps the subscription for 1000 ms after resolving (`@effect/atom-react/src/Hooks.ts:455-482`).
- **The tests do not cover this path.** The suite only covers a synchronous override (`EvaluationServicesNone`) and one that never answers (`SandboxSeam.test.tsx:387-430`).

**Fix:** Mirror atom-react's discipline. Cache the promise per `(over.registry, atom)` in a module-scope `const` `WeakMap`, and keep the atom mounted after resolving (for example with `over.registry.mount(atom)`, released when `over.ended` completes or after a delay). Add a test with an override whose evaluation completes after a `TestClock`/real delay and assert one evaluation.

### WR-C-03: After a leave, Effect UI re-asks the host past the query idle TTL, against the spec MUST and the website's claim

**File:** `packages/effect-ui/src/SandboxSeamLive.ts:127-137` (behavior); `apps/website/src/content/docs/docs/packages/devtools-ui.md:440-441`; `spec/behaviors/40-devtools-exploring.md` (REQUIREMENT "… and no re-ask of the live atoms")
**Issue:**
- **The real-key entries expire.** While a sandbox is on, every gate asks under the minted key, so the real-key `QadiDecision` entries have no watcher and expire after their idle TTL (1 minute; `126-23-SUMMARY.md` "Known limitations").
- **Leaving asks again.** A `Reset sandbox` after that asks the host's `evaluate` again, which for `remoteEvaluation` means a request to the decisions route. The `sandbox.spec.ts:82` comment concedes "a reset may ask the server again".
- **The docs say the opposite.**
  - The normative spec says "MUST … no re-ask".
  - The website says "In both, a guard keeps its question with the host mounted, so leaving the sandbox asks the host nothing again".
  - The limitation appears only in a planning SUMMARY.

**Fix:** Either keep the real-key entries watched while sandboxed, or record the deviation in the normative places. Watching could be a hidden watcher the seam registers through the public `QadiDecision` API, such as a `prefetch`/`get` loop scoped to the override; a cheaper route is to make the TTL irrelevant by re-reading the entries at `swap(undefined)` only when they are still cached. Recording the deviation means a dated amendment to the REQUIREMENT in `40-devtools-exploring.md` and ADR-QD-248, and correcting `devtools-ui.md:440-441` to say React only.

### WR-C-04: The Effect UI newsroom README describes the cookie-key wiring that commit 2a16284ac reverted

**File:** `examples/effect-ui-newsroom/README.md:118-120`
**Issue:** The README says `subjectKey` "is the page's real subject key, read from the `qadi_subject` cookie (never from the shared subject value, which a devtools sandbox replaces with its own key)". The code does the opposite:
- `src/ui/Devtools.ts:53` reads `h.reads.qadiSubject?.key`;
- `src/client/devtools.ts:8-9` says the key is "added where the component reads it";
- commit 2a16284ac says "the newsroom's cookie-key workaround is reverted".

A reader copying the example would follow the README and reintroduce the removed cookie read. Or they would believe the shared value is safe to hand the dock only because of a cookie, when the actual protection is the dock's `ownKey`/`heldSubjectKey`.
**Fix:** Rewrite the sentence to match the code, for example: "`subjectKey` is the shared subject value's key (`h.reads.qadiSubject.key`). While a devtools sandbox is on, that key is the sandbox's own, and the dock reads its own sandbox's key (`ownKey`) as no change of subject."

### WR-C-05: React's `reask` re-asks every override question through the faulted ports, and the doc says they "answer at once"

**File:** `packages/react/src/SandboxSeamLive.ts:75-99`; `packages/react/src/SandboxSeam.ts:31-34`
**Issue:**
- **Every question is re-asked.** `reaskAll` runs the override's `invalidate`, which clears the override's `DecisionCache` and then invalidates `DECISIONS_KEY`, which every question shares (`QadiAtoms.ts:311-317`). So one `Rechecking` hold re-asks every question on the page.
- **With a `Slow` or `Timeout` fault armed** (`PortFaults.ts:36-41`), every guard that reads the faulted port goes `Rechecking` for the fault's duration. Each one also writes another lane record.
- **The viewer is misled.** They see `Rechecking` on guards they never held. The seam's doc claims "the others are asked again with it and answer at once".
- **Two `Rechecking` holds re-ask everything twice.**

**Fix:** Invalidate only the held question. One way is a per-question reactivity key in the override atom set, such as `withReactivity([DECISIONS_KEY, keyOf(question)])` with `Reactivity.invalidate([keyOf(question)])`, without clearing the whole cache. The other is to say in the doc comment and the Sandbox tab's text that a re-check re-asks every guard, through the armed faults.

### WR-C-06: A seam kept after its provider or layer is gone can still `enter`, and the override it sets is never cleared

**File:** `packages/effect-ui/src/SandboxSeamLive.ts:139-152`, `:206-220`; `packages/react/src/SandboxSeamLive.ts:51-59`
**Issue:**
- **The seam outlives the layer.** `devtoolsMount` reads `sandboxSeamOf(gates)` once at mount (`packages/devtools-ui/src/effect-ui/DevtoolsMount.ts:127`) and keeps it. When the decision layer's scope closes, the release finalizer removes the registration and ends an active override, but it does not disable the seam.
- **An `enter` that arrives later goes through.** That can be an `enter` issued afterwards, or one whose async `mintKey` was still running when the scope closed. It still calls `setSandboxSubject(registry, …)`, a `keepAlive` atom in the shared `AtomRegistry`, and no listener or finalizer is left to clear it.
- **A new layer then evaluates the sandbox subject through the host.** Any decision layer built later over that registry has no override (`overrides.current()` is `undefined`, `DecisionLayer.ts:175-180`). It sends the sandbox state through the host's `evaluate`, so `remoteEvaluation` posts the minted key to the decisions route. Meanwhile the page stays decided as the sandbox subject.
- **React leaks.** React's slot behaves the same after an unmount: the registry and atom set are never disposed.

**Fix:** Add a `closed` flag set in the release finalizer and in React's unmount cleanup. Have `enter` fail with a typed refusal (or no-op) when `closed`, and re-check `closed` after `mintKey`/`localEvaluation` before `swap`, closing the freshly made scope if it is set.

## Info

### IN-C-01: AGENTS.md §13 still says the provider's glue is not a hand-rolled subscription

**File:** `AGENTS.md:1043-1045`; `packages/react/src/QadiProvider.tsx:364-368`; `packages/react/src/useGate.ts:226-239`
**Issue:** §13 says "the React glue in `QadiProvider.tsx` is `@effect/atom-react`'s `useAtomValue` …, not a hand-rolled subscription of its own". The provider now has a `useSyncExternalStore` on the sandbox slot, and `useGate.ts` adds `useRegistryValue`, a second one. Neither holds a verdict (no §13 breach), but the sentence is now false.
**Fix:** Amend the sentence to name the two development-only external-store reads, and say why they read a registry that is not the context's.

### IN-C-02: The website says an Effect UI page always holds its subject as a key only

**File:** `apps/website/src/content/docs/docs/packages/effect-ui.md:501`; `apps/website/src/content/docs/docs/packages/devtools-ui.md:443-444`
**Issue:** "An Effect UI page holds its subject as a key, so the sandbox cannot decide as 'yourself' there" overgeneralises. `SubjectState.subject` is an `Option` that a host may fill, and `yourself` then answers the full subject (`SandboxSeamLive.ts:154-161`; tested in `SandboxSeam.test.ts:356`). `upgrading.md:2714` words it correctly ("a host whose browser holds its subject as a key only").
**Fix:** Change it to: "An Effect UI page that holds its subject as a key only (as the newsroom does) is refused `Yourself` (`KeyOnly`)".

### IN-C-03: The sandbox key mint needs a secure context, and nothing says so

**File:** `packages/effect-ui/src/SandboxSeamLive.ts:86-103`
**Issue:** `Mac.layerWebCrypto` needs `crypto.subtle`, which browsers expose only on HTTPS or localhost. A development page opened over `http://192.168.x.y:port` (a phone on the LAN) always gets `KeyNotMinted`, and the docs mention only `SecureRandom`'s `unstable` status.
**Fix:** Add one sentence to the effect-ui page and the ADR's "As built" section: the Effect UI sandbox needs a secure context, and elsewhere it is refused with `keyNotMinted`.

### IN-C-04: The bindings' `build` sentinel is tree-shaken, so the example bundle scans cannot see a live binding seam

**File:** `packages/react/src/SandboxSeamLive.ts:11-13`, `:31`; `packages/effect-ui/src/SandboxSeamLive.ts:25-26`, `:59`
**Issue:**
- **The sentinel is dead code.** Nothing imports `build` from either binding module: `QadiProvider.tsx` imports only `sandboxSlot`, and `SandboxReach.ts` imports only `sandboxSeamLayer`/`sandboxSeamOf`. With `"sideEffects": false`, the `"qadi-sandbox-live"` constant is dropped from every bundle, development included.
- **So the example scans only see devtools-ui.** `Bundle.test.ts`, `SandboxBundle.test.ts` and the production e2e scans only ever see `@qadi/devtools-ui`'s controller. A binding whose `#sandbox` resolved to its live module in production would pass them.
- **The comment's claim is false for those scans.** Gate 14's checks 3i/3j are what actually holds this invariant. The comment says "so the bundle checks … find a live slot".

**Fix:** Correct the comment to say gate 14. Or make the sentinel reachable (for example, let `QadiProvider` stamp `build` on the feed's seam) and add a development-bundle control for each binding.

### IN-C-05: An interrupted Effect UI `enter` leaks the scope it made

**File:** `packages/effect-ui/src/SandboxSeamLive.ts:145-151`
**Issue:** `Scope.make()` is followed by `localEvaluation(layer).pipe(Scope.provide(scope))` and then `swap`. If the fiber is interrupted between `Scope.make` and `swap`, nothing closes `scope`, and the built evaluator layer's finalizers never run. The controller's lock makes this rare.
**Fix:** Wrap the sequence in `Effect.onExit` or `Effect.acquireUseRelease`, so a scope that never reached `swap` is closed.

---

_Reviewed: 2026-12-10T17:49:01Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard (deep across the binding seams)_
