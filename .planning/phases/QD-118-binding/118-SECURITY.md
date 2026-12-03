---
phase: "118"
slug: "binding"
status: verified
threats_total: 52
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-03"
---

# Phase 118 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.
> Verified at ASVS L1 (the mitigation is present in the cited file and pinned by a named test), `block_on: high`.
> Evidence was found in code and tests, not taken from the SUMMARY files. Paths are relative to the repo root.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| server page state → browser | page state is text a cache, a proxy or an attacker may have altered; `readPageState` is its only parse | `~query` decision seeds, the `qadi/HydrationMarker` entry, instance state |
| server seed → client cache | a hydrated seed is shown before the client has re-checked it | a seeded allow or denial for one subject key |
| browser → `POST /__decide` | batched questions for the session's own subject (the route is phase 117's) | subject key, policy refs, projected resources |
| `/__decide` reply → browser | a body read from untrusted JSON whatever its status | keyless seeds, refusal reasons |
| component args → query key and page state | whatever reaches `args` is serialized into keys and page state, which is public | subject key, policy ref, projected resource |
| app → shared subject | who may change the subject; the subject travels redacted | `SetSubject` args, `SubjectState` |
| runtime → message log, history, result snapshots | entries outlive the render | `SetSubject` args, cache results |
| cache result → view | a result may be stale, waiting, failed or obligated | `DecisionResult` read through `outcomeOf` |
| `effect` upgrade → binding | `effect/ui` is `@stability unstable` | the API the binding is built on |
| docs and specs → app authors | an example is copied into an app | presentation-only wording, `disclose`, `RecheckOnAdoption` |
| npm registry, workspace → lockfile, tarball | install and pack | one new workspace importer, no new third-party package |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation (evidence) | Status |
|-----------|----------|-----------|----------|-------------|-----------------------|--------|
| T-118-01 | Elevation of privilege | BEH-QD-891/893 wording | medium | mitigate | "A decisions allow is presentation, never enforcement" is stated for the whole document at `spec/behaviors/35-effect-ui.md:26-30`; `spec/behaviors/07-enforcement.md:116-121` carries the `MUST NOT admit a request` REQUIREMENT; ADR-230 line 57 | closed |
| T-118-02 | Information disclosure | BEH-QD-897 | medium | mitigate | the canary rule is specified at `spec/behaviors/35-effect-ui.md:677-700`; built and pinned by `packages/effect-ui/test/Canary.play.test.ts:62,81,132` and `features/features/effect-ui-canary/` | closed |
| T-118-03 | Tampering | `test/hydration/` import allowance | low | mitigate | `scripts/check-house-style.mjs:4292-4303` admits `effect/ui/html*` only under `packages/effect-ui/test/hydration/`; plants `:4338-4339` refuse it in any other effect-ui test; grep: only the 3 files in `test/hydration/` import it, none in `src` | closed |
| T-118-04 | Tampering | `effect/ui/internal*` or deep import | medium | mitigate | `effect-ui-imports` reads the syntax tree (`check-house-style.mjs:4297-4305`); plants for `kit` (`:4329`), type-only `internal` (`:4330`), deep `effect/ui/Query` (`:4331`), dynamic import (`:4332,4334`), specifier on the next line (`:4333`); positive twins `:4344-4354` | closed |
| T-118-05 | Elevation of privilege | `effect/ui` reaching core, http, react, testing | low | mitigate | `check-house-style.mjs:4286-4291,4306-4309`; one plant per root `:4340-4343`; grep finds no `effect/ui` in `packages/{core,http,react,testing}/src` | closed |
| T-118-06 | Denial of service | scan never returning | low | mitigate | scan runs through `runTypescriptChild(..., { timeoutMs: SIGNATURE_LEAF_SCAN_TIMEOUT_MS })` (`check-house-style.mjs:4376`, `scripts/lib/typescript-server-child.mjs:57`); a failure is reported as `[effect-ui-imports-scan]` (`:4402`) | closed |
| T-118-07 | Tampering | `workspace:`/`catalog:` reaching the tarball | medium | mitigate | gate 14 `scripts/check-package-install.mjs:212` refuses `catalog:\|workspace:\|link:\|file:\|portal:` in a packed manifest; it packs every non-private `packages/*` (`:225-229`), so `@qadi/effect-ui` is covered, and its consumer imports `SubjectState` from it; `packages/effect-ui/package.json` uses `workspace:^` and `catalog:peerUi`, expanded by `pnpm pack` | closed |
| T-118-08 | Elevation of privilege | `exports` wildcard | medium | mitigate | `packages/effect-ui/package.json` `exports` has only `"."`; `scripts/check-api-surface.mjs:404-409` refuses any `*` key | closed |
| T-118-09 | Tampering | unintended resolution in the lockfile | low | mitigate | `git diff 197c03bf -- pnpm-lock.yaml` adds 0 `resolution:` lines (3 removed, all the superseded `ws@8.22.1` entry) | closed |
| T-118-10 | Tampering | `effect` past `~4.2.0` | medium | mitigate | `pnpm-workspace.yaml:43-44` (`peerUi: effect: ~4.2.0`); `packages/effect-ui/test/v4-ui-smoke.test.ts:34-52` fails on an installed version outside the range and pins `~4.2.0` refusing 4.3.0; installed `effect` is 4.2.0 | closed |
| T-118-11 | Elevation of privilege | old subject's result surviving a switch | high | mitigate | `Asking.ts:138` `dropPrevious: true`; `Reading.ts:175-186` `decisionAt` reads by the current key's args; pinned by `v4-ui-smoke.test.ts:442` (control without it), `DecisionAt.test.ts:97`, `Reading.play.test.ts:66`, `Asking.test.ts:79` | closed |
| T-118-12 | Elevation of privilege | late gate trusting a seed in the fetch-free window | high | mitigate | `Recheck.ts:78-90,99-109` invalidates `QadiDecision` by query on the first edge after adoption; `invalidate` registers the query first, which decodes not-yet-decoded shipped entries (`node_modules/effect/src/ui/Query.ts:5226-5227,6477`); `hydration/v4-ui-smoke.hydration.test.ts:220,260,284` (late watcher), `:244` (control: without the edge a late entry keeps its seed); `hydration/StartupRecheck.test.ts:274,295` | closed |
| T-118-13 | Tampering | `effect/ui/html` creeping into the package | low | mitigate | same rule and grep as T-118-03: no `effect/ui/html*` in `packages/effect-ui/src` or in any test outside `test/hydration/` | closed |
| T-118-14 | Information disclosure | redacted subject in page state | high | mitigate | `Subject.ts:28-33,52` (redaction lives in the shared value's schema); `v4-ui-smoke.test.ts:191,201,211` (the redacted subject, a Model's and a query's secret are absent from the prerendered state; a Redacted query is left out of `~query` and its reader deferred); `Canary.play.test.ts:62` | closed |
| T-118-15 | Denial of service | malformed foreign `~query` entry | medium | mitigate | `hydration/v4-ui-smoke.hydration.test.ts:405,420,434` (undecodable entries skipped; a non-tuple `~query` reported `HydrationMalformed` and ignored whole, never thrown); the branch taken: `readPageState` adds no check of another query's entries (`PageState.ts:21-29`, `PageState.test.ts:313`) | closed |
| T-118-16 | Tampering | a component writing the subject | high | mitigate | `Subject.ts:41` the writable atom is module-private, `:44,52` `QadiSubject` shares a read-only projection; `Subject.tst.ts:25` (no `set`, twin with a writable atom); `subjectInitialValue` is typed as a plain `Atom` (`:62-64`) | closed |
| T-118-17 | Information disclosure | `SetSubject` args in the message log | high | mitigate | `Subject.ts:73-78` args hold `Schema.Redacted(AuthSubjectWire)`; `Subject.test.ts:94` (log shows `qadi/SetSubject` and `<redacted>`, not the attribute sentinel); `Subject.tst.ts:32` (an unredacted subject is refused, with twin); `Canary.play.test.ts:132` | closed |
| T-118-18 | Spoofing | a key read from page state or props | high | mitigate | grep over `packages/effect-ui/src`: the only key source is `reads.qadiSubject.key` (`Asking.ts:134,135,168`, `Reading.ts:67,183`); `PageState.ts` compares keys inside the payload and never sets or reads the subject; gate props are `policy` and `resource` only (`Gates.ts:40-43`); no `console`, `process.env` or log line in src | closed |
| T-118-19 | Denial of service | one deep row refusing a batch | medium | mitigate | `packages/core/src/ResourceWire.ts:88,178-179` `RESOURCE_WIRE_MAX_DEPTH = MAX_DECODE_DEPTH - 3`; `core/test/DecisionsWire.test.ts:168` (a row at the bound is answered), `:176` (one past it is refused by the encoder), `core/test/ResourceWire.test.ts:128-139` | closed |
| T-118-20 | Elevation of privilege | reply row key read as a covering seed | high | mitigate | `core/src/ClientDecisionWire.ts:126,151` `subjectKey: optionalKey(Schema.Never)`, `:181` the keyless union; `core/src/DecisionsWire.ts:130` rows use it; `core/test/DecisionsWire.test.ts:564` (a keyed row fails decode; the keyless control decodes), `core/test/ClientDecisionWire.tst.ts:13,17`; `DecisionLayer.ts:89` only a keyed seed is ever held as covering | closed |
| T-118-21 | Tampering | decode path outside the budget | low | mitigate | `check-house-style.mjs:792` `ClientDecisionWire.ts: 4` (owner-approved 2 to 4 in review fix WR-02; `AGENTS.md:782`); the 4 `Schema.decodeTo` tokens are at `ClientDecisionWire.ts:118,128,143,153`; no counted token in `packages/effect-ui/src` | closed |
| T-118-22 | Elevation of privilege | a decision for one subject shown to another | high | mitigate | `DecisionLayer.ts:131-135` guard 1 runs first: key not the registry's is interrupted and counted; `DecisionLayer.test.ts:96` (nothing evaluated, nothing stored, one mismatch), `:112,:137` | closed |
| T-118-23 | Information disclosure | failed decision (with cause) in page state | high | mitigate | `DecisionLayer.ts:152` the server role turns every failure and defect into an interrupt; `DecisionLayer.test.ts:200,215` (stored entry undefined); defense in depth: `PageState.ts:172` refuses a failure entry, `PageState.test.ts:216` | closed |
| T-118-24 | Denial of service | unknown policy polling forever | medium | mitigate | `DecisionQuery.ts:46,61-70` `UnknownPolicy` gives no interval; `DecisionLayer.test.ts:332` (one fetch in an hour of `TestClock`), control `:338` | closed |
| T-118-25 | Information disclosure | trace in page state by default | medium | mitigate | `DecisionLayer.ts:127` `includeTrace = server && options.disclose === true`; `DecisionLayer.test.ts:245,260`; the remote route never discloses (`core/src/DecisionsWire.ts:215`, `seedEntryOf(..., false)`) | closed |
| T-118-26 | Spoofing | a reply for another subject applied to this page | high | mitigate | `DecisionBatcher.ts:95` (reply key differs from the batch key) and `:104` (`SubjectMismatch`) go to `refuseBatch` (`:75-76`), interrupting every entry and counting once; `DecisionBatcher.test.ts:220,231`, end to end through the real route's 403 `RemoteEvaluation.test.ts:121`. See flag I-3 | closed |
| T-118-27 | Tampering | malformed or reordered reply | high | mitigate | `DecisionBatcher.ts:136` the reply is read only through `decodeDecisionsAnswer`; `:79-83,94-103` rows matched by id, a missing row fails only its entry; `DecisionBatcher.test.ts:132` (reversed), `:148` (missing), `:158` (extra and duplicate), `:173` | closed |
| T-118-28 | Denial of service | an uncompleted entry hanging a gate | medium | mitigate | `DecisionBatcher.ts:140` `Effect.ensuring(completeAll(..., Evaluation))`, `:56,135` a 10 s bound (review fix WR-03); `DecisionBatcher.test.ts:252` (15-script matrix, none left waiting, no defect), `:287` (not before 9 s, completed by 11 s) | closed |
| T-118-29 | Information disclosure | full resource in a query key or page state | high | mitigate | `Asking.ts:147-150,159-162` accept only `ProjectedResource`; `Asking.tst.ts:44` (a full `Resource` is refused, with twin); `Asking.test.ts:136` (only `ownerId` reaches `args`, not `title`). Residual outside the stated mitigation: flag W-1 | closed |
| T-118-30 | Tampering | a projection for one policy asked of another | medium | mitigate | `Asking.ts:50-52` and `core/src/PolicyCatalog.ts:52,64,74,109` (`PolicyRefOf`, an invariant phantom); `Asking.tst.ts:50,90` and `core/test/PolicyCatalog.tst.ts:16,21`, each with a twin | closed |
| T-118-31 | Elevation of privilege | decision restored from history after a switch | high | mitigate | `Asking.ts:137-138,170` `restore: false` on both constructors, `dropPrevious: true` on `decision`; `Asking.test.ts:131,211`; `v4-ui-smoke.test.ts:442,477` | closed |
| T-118-32 | Elevation of privilege | stale allow during a re-check or after a switch | high | mitigate | `Reading.ts:66-67` the one read is `outcomeOf(result, subject.key)`; no raw read in `packages/effect-ui/src` (T-118-36); `Reading.test.ts:163-183`, `Reading.play.test.ts:66` (every frame across `SetSubject(B)`) | closed |
| T-118-33 | Elevation of privilege | obligated allow shown as a plain allow | high | mitigate | `Reading.ts:92-99` binding obligation goes to `obligated`, else `denied`; `Reading.test.ts:204` (`isAllowed` false), the obligation rows of the gate table, `Gates.test.ts:208`. See flag W-2 for `visibleOf` and `isVisible` | closed |
| T-118-34 | Repudiation | failure shown as a denial | medium | mitigate | `Reading.ts:84-87` `Failed` is `failed`, else `denied`; `Reading.test.ts:120,125,138,146` | closed |
| T-118-35 | Elevation of privilege | list row showing another subject's allow | high | mitigate | `Reading.ts:175-186` `decisionAt`; `DecisionAt.test.ts:97` (every row in every frame across the switch), `:129,:141,:153` | closed |
| T-118-36 | Tampering | a raw `AsyncResult` read added to the binding | medium | mitigate | `DECISION_READ_BUDGET` (`check-house-style.mjs:722-736`) has no effect-ui row, so any read in `packages/*/src` is refused (`:2039-2048`); plants `:3907-3945` (a planted read in `packages/effect-ui/src/Reading.ts` counts 2 and is refused; a test file and `outcomeOf` are not counted); doc fences too (`scripts/lib/raw-decision-read.mjs:35`) | closed |
| T-118-37 | Elevation of privilege | `Cannot` showing for an obligated allow, `Can` for a stale one | high | mitigate | `Gates.ts:89,119-122` both render through `gate`, `Cannot` passes `allowed` and `obligated` as nothing; `Gates.test.ts:180-225` (every outcome, `:208` obligated) | closed |
| T-118-38 | Tampering | a hand-built entry in the gates | medium | mitigate | `Gates.ts:78,107` use `decisionEntry`; grep for `query:`, `queryMany` and `QadiDecision` in `Gates.ts` prints 0; `Asking.tst.ts:80` pins the entry-building exports as exactly `decision` and `decisions` | closed |
| T-118-39 | Elevation of privilege | a seed trusted after the server's answer changed | high | mitigate; residual accepted (AR-118-01) | with the component placed: `Recheck.ts:78-90,99-109`; `hydration/StartupRecheck.test.ts:211,238,248,274,295` (every seed once, a late gate on its first watch, no later frame shows the seed's allow). Not placed: seeds stay un-rechecked, owner decision D-13a, stated in BEH-QD-895 (`35-effect-ui.md:533-537`), website `effect-ui.md:343-351,393`, README `:25-29`; consequence pinned by `hydration/v4-ui-smoke.hydration.test.ts:244` | closed |
| T-118-40 | Repudiation | a disagreement nobody sees | low | mitigate | `DecisionLayer.ts:140-149` counts `hydrationRechecksTotal` and, only when the verdict differs, `hydrationMismatchesTotal` and `onSeedSuperseded` (a throw is contained, `:145-147`); `StartupRecheck.test.ts:211,228,238` | closed |
| T-118-41 | Elevation of privilege | decisions not re-checked after a mutation | medium | mitigate | `Recheck.ts:49-52` `RecheckDecisions` (`invalidates: () => [QadiDecision]`); `Recheck.test.ts:99,106,112,118` (`Query.invalidatesEntry`); website `effect-ui.md:355-358` | closed |
| T-118-42 | Denial of service | deep payload crashing the client | high | mitigate | `PageState.ts:126,189` decode only through `untrustedDecoder`, whose depth guard runs before the strict decode (`core/src/UntrustedDecode.ts:250` the guard, then `:256` the strict decode); `PageState.test.ts:136` (50 000 levels), `:144` (at the bound and one past) | closed |
| T-118-43 | Elevation of privilege | a cached page for A seeding B's gates | high | mitigate | `PageState.ts:178-181` a keyless seed is `Malformed`; a seed under another key than its args, or entries naming two keys, are `ForeignSubject`, compared as code units; `PageState.test.ts:239,272,284,295` | closed |
| T-118-44 | Tampering | failure or static payload adopted | medium | mitigate | `PageState.ts:172` (`Failure`), `:194` (`Static`); `PageState.test.ts:163,216` | closed |
| T-118-45 | Repudiation | refusals nobody sees | low | mitigate | `PageState.ts:210-216` every `Fresh` counts under its tag inside `readPageState`; `PageState.test.ts:329` | closed |
| T-118-46 | Information disclosure | subject attribute or trace in page state, log, history, snapshots | high | mitigate | `Canary.play.test.ts:62-79` (server state, nodes and log), `:132-199` (client log, history entries and every cache result across a switch and a navigation), each beside a control; `features/features/effect-ui-canary/` | closed |
| T-118-47 | Information disclosure | `disclose` silently off or on | medium | mitigate | `Canary.play.test.ts:81` (on: the trace is in page state); `DecisionLayer.test.ts:245` (on in the server role), `:260` (ignored in the client role) | closed |
| T-118-48 | Repudiation | a rule documented but unproven | medium | mitigate | four acceptance features `features/features/effect-ui-{canary,gates,page-state,subject-switch}/` (3, 2, 6 and 2 scenarios); `bash spec/scripts/verify-traceability.sh --strict` run during this audit, all PASS (233 invariants, 188 ADRs, 38 requirements traced) | closed |
| T-118-49 | Elevation of privilege | an example treating an allow as enforcement or reading a result raw | medium | mitigate | website `effect-ui.md:10-12,463`, README `:22-23`; fences are compiled and `scripts/lib/raw-decision-read.mjs:35` refuses a raw read in a fence importing `@qadi/effect-ui` | closed |
| T-118-50 | Information disclosure | `disclose` copied into production | medium | mitigate | website `effect-ui.md:331` (code comment) and `:339-341` ("development-only", "Leave it off in production", it puts the trace in page state); the option's own doc `DecisionLayer.ts:58` | closed |
| T-118-51 | Tampering | an `effect/ui` API changing without a failing test | medium | mitigate | re-ran the audit grep over `packages/effect-ui/src`: 9 names (`Command.Service`, `Component.define`, `Component.KeyedResults`, `Query.Cache`, `Query.invalidatesEntry`, `Query.Service`, `Renderer.State`, `UiAtom.share`, `UiSchema.TaggedEnum`); each has a pin in the 118-19 audit table, e.g. `v4-ui-smoke.test.ts:54,400,442,477`, `v4-ui-smoke.tst.ts`, `hydration/v4-ui-smoke.hydration.test.ts`. The `.peek` and `.invalidate` accessors sit outside that pattern and are exercised by `StartupRecheck.test.ts` | closed |
| T-118-SC | Tampering | npm installs (19 plans) | high | mitigate | `git diff 197c03bf -- pnpm-lock.yaml`: 0 added `resolution:` lines. The new importer `packages/effect-ui` has workspace links (`@qadi/core`, `@qadi/http`, `@qadi/testing`) and `catalog:` devDependencies at versions already locked (`effect` 4.2.0, `@effect/platform-node` 4.2.0, `@effect/vitest` 4.2.0, `fast-check` 4.10.2, `happy-dom` 21.0.4, `typescript` 7.0.2, `vitest` 5.1.0). One transitive pin moved: `ws` 8.22.1 to 8.23.1 under `happy-dom`, a version already locked (`pnpm-lock.yaml:5416,10483`). `pnpm-workspace.yaml` is unchanged and the root and `features` `package.json` changes are a script and a workspace link. No new third-party package name | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-118-01 | T-118-39 | A layer cannot re-check a hydrated seed (its build has no query cache and runs before adoption), so the re-check is a component the app places once under its root. An app that does not place `RecheckOnAdoption` leaves its hydrated seeds un-rechecked until they go stale. The risk is stated in BEH-QD-895, the website page and the README, and a seed is presentation only. | owner, AskUserQuestion "Root component (Recommended)", D-13a in `118-CONTEXT.md` | 2026-12-03 |

*Accepted risks do not resurface in future audit runs.*

---

## Notes and Flags (non-blocking, none counted in threats_open)

**Re-check suppression class: closed.** A hydrated seed is shown without a re-check only if one of the following holds, and none is controlled by the payload.

| Path | Result |
|------|--------|
| the payload carries no marker, a `"client"` marker, a repeated or empty one, or one under a key other than `"{}"` | refused `Malformed` whole when decision entries are present (`PageState.ts:124,158-164,199`; `PageState.test.ts:183-204`, decoy key `:202`, shipped key pinned `:201`); WR-04 and its iteration-2 follow-up 7a862b82 |
| a forged `"server"` marker | only causes a re-check |
| a marker with no decision entries | adopted whatever it says; there is no seed to protect (`PageState.test.ts:206`) |
| payload timestamps (`tuple[3]`) | an entry ages from the client's mount, not from the payload: `settledAt = hydratedAt` (`node_modules/effect/src/ui/Query.ts:6920-6922`), and the invalidation flags entries whatever their timestamp |
| `~static: true` | refused `Static` (`PageState.ts:194`) |
| `~deferred` or a bad instance state for `RecheckOnAdoption` | the instance is built fresh and its `init` Command runs; an adopted instance's `init` runs too (`hydration/v4-ui-smoke.hydration.test.ts:150`, `:450`); a fetch inside the window is reported and still made, so an invalidation there is never dropped (`Query.ts:5746-5747`) |
| a seed placed outside `qadi/Decision`, a duplicated key, a malformed tuple elsewhere | no seed is hydrated for `QadiDecision` from anywhere else; a non-tuple `~query` is ignored whole by Effect, costing availability only (`hydration/v4-ui-smoke.hydration.test.ts:434`) |
| the app does not place `RecheckOnAdoption` | accepted, AR-118-01 |
| the app hydrates without `readPageState` | the binding cannot force the call; the website page and README name `readPageState` as the one reader and show the branch |
| from adoption until the startup invalidation commits | the seed reads as the server's markup did, and a waiting seed reads as its verdict only under its own key (INV-QD-463, `StartupRecheck.test.ts:248`); documented in the BEH-QD-891 prototype table |

**A decisions allow is presentation, never enforcement: confirmed.** No code path in `packages/effect-ui/src` admits a request, hands a value over or calls `enforce`, `guard` or a route guard; the binding only asks `/__decide` (phase 117, which registers no permission, T-117-07). The statement is in the spec preamble (`35-effect-ui.md:26-30`), `07-enforcement.md:116-121`, ADR-230, the website page (`effect-ui.md:10-12,463`) and the README (`:22-23`). Server-side per-request registry use is stated at website `effect-ui.md:325`.

**`disclose` is off by default and server-only: confirmed** (`DecisionLayer.ts:127`; `DecisionLayer.test.ts:245,260`; `Canary.play.test.ts:62,81`). The remote route never discloses a trace (`core/src/DecisionsWire.ts:215`).

**Unregistered flags** (new surface with no threat mapping; the SUMMARY `## Threat Flags` sections are all "None"):

- **W-1 (medium).** `T-118-29`'s type tie covers `decision` and `decisions` only. A gate's `resource` prop is a plain `ResourceWire` (`Gates.ts:40-43`, `Gates.tst.ts:49,55`), documented at `Gates.ts:14-19` and BEH-QD-894 (`35-effect-ui.md:502`), so a JSON-only full record passes it. And for a policy with `HasCustom` or a root `ResourceRef`, `resourceKeyProjection` is `Whole` (`core/src/ResourceProjection.ts:104-130`) and `projectFor` returns the whole resource into `args`, page state and the POST body. The `Whole` case is not in the spec, ADR-231, website or README (grep). Review IN-04. Suggested: one doc line in BEH-QD-892 and the website page.
- **W-2 (medium, owner decision pending).** `visibleOf` and `isVisible` read an obligated allow as visible (`Reading.ts:134-162`) while `gate` and `isAllowed` refuse it. This matches BEH-QD-893 and `@qadi/react`'s `useProjected`; it was flagged in 118-12-SUMMARY and review IN-01. Not counted because the declared T-118-33 mitigation covers `gate` and `isAllowed`. If the owner reads T-118-33 as covering visibility, this becomes an open high threat. Suggested: tighten `isVisible` with one `bindingObligations` check, or add the doc line on `isVisible`.

**Informational** (review items carried, no action needed for the gate):

- **I-1 (IN-02).** A defect in the client role leaves the entry `Failure` and not re-polled (`DecisionQuery.ts:61-70`); it reads `Failed`, never an allow.
- **I-2 (IN-06).** A throwing `onSeedSuperseded` is contained and leaves no log line or metric (`DecisionLayer.ts:145-147`).
- **I-3 (IN-03).** The batch group key is the subject key and the policy ref joined with a pipe (`DecisionBatcher.ts:144-146`), and a batch is completed against `entries[0]`'s subject. Two groups can collide only if one subject id embeds another subject's whole key and a policy name holds a pipe, inside the 5 ms window around a switch; the route also compares the batch key with the session's own (`http/src/DecisionsRoute.ts:127`). Not a practical path; keying by `JSON.stringify([subject, policy])` would remove it.
- **I-4.** `@qadi/testing` gained `subjectState` (`packages/testing/src/SeededFixtures.ts`), a fixture with a fixed key and `nobody`; no randomness, no clock, test-only.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-03 | 52 | 52 | 0 | gsd-security-auditor (L1 grep depth, block_on high; every mitigation found in code and in a named test; lockfile diff, house-style rule bodies, effect 4.2.0 hydration source and `verify-traceability.sh --strict` read or run during the audit; review fixes WR-01 to WR-05 and the iteration-2 follow-up 7a862b82 confirmed in code) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-03
