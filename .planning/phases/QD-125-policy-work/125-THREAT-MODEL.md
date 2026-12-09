# Phase 125: Policy work - Threat Model

**Written:** 2026-12-08, before planning (pins are kept in browser storage, an exported test is text a user commits and CI
runs, and impact replay and the diff draw conclusions about access from recorded and synthesised data)
**Scope:** pinned checks and their storage, export as an `@effect/vitest` test, the semantic policy diff, the replay-source
spike and impact replay, and the coverage overlay
**ASVS level:** 1 · **Blocks on:** high (`.planning/config.json`)

Each plan's `<threat_model>` cites the rows it mitigates; `125-SECURITY.md` closes each row with a test, a file:line or an
accepted-risk entry. Decision ids (D-NN) are `125-CONTEXT.md`'s.

## 1. Assets

| Asset | Why it matters |
| ----- | -------------- |
| Pins in page storage | Questions about subjects, with typed grants, attributes and resource values, kept past the page's life |
| Exported test text | Code a user pastes into a repository and CI executes; whatever values it carries become permanent in git |
| The policy diff's verdicts | A reviewer decides whether a draft is safe to ship from "Widenings (0)" |
| Strengthened (synthesised) questions | A question the loaded policy allows is a recipe for access (PITFALLS M9, INV-QD-485) |
| Impact replay's answers | "3 changed of 412" is read as production evidence about a draft |
| Recorded decisions | Projected records the viewer may read, replayed and counted, never re-exposed beyond their projection |
| The host's ports, sink and cache | Real answers and real records; nothing in this phase may reach or write them |
| Coverage | "Never asked" is read as "safe to delete" |

## 2. Trust boundaries

| Boundary | What crosses |
| -------- | ------------ |
| page storage → dock (pins read) | untrusted text any script on the origin can write |
| dock → page storage (pins write) | the viewer's pins, readable by any script on the origin and by the next user of the browser |
| dock → clipboard → repository → CI | exported test text, executed as code |
| host mount options → exported text | the `testExport.catalog` module specifier and export name |
| timeline records → replay seed, diff base, export, coverage | projected records, with erased values stated by `erased` |
| draft policy (viewer-authored) → evaluator | evaluated only through `simulate` under fixtures |
| spike measurement → verdict | numbers that decide whether DVPOL-04 ships |

## 3. Threat register

| ID | Category | Threat | Severity | Disposition | Mitigation the plans must carry |
| -- | -------- | ------ | -------- | ----------- | ------------------------------- |
| T-125-01 | Tampering | **A forged or oversized pins value** written to the storage key by another script crashes the dock, nests deep enough to blow the stack, or smuggles fields the model then trusts | high | mitigate | Decoded only through core's `untrustedDecoder` with `unknownKeys: "refuse"`, the depth bound, closed literals, a bounded pin count and text length; storage access in `Effect.try`; a refusal is the state `Unreadable { reason }`, never a crash (D-02, D-03, INV-QD-490). A decoded forged pin can only make the dock run a sealed fixture simulation (T-125-09) and paint text nodes (AGENTS.md section 13b, `devtools-ui-renderer`). Tests: hostile values (deep nesting, unknown keys, 10 MB text, wrong version, non-JSON, a throwing `getItem`) each read as `Unreadable` with the dock mounted |
| T-125-02 | Information disclosure | **Pins persist subject data in the browser**: typed attributes and resource values outlive the session and are readable by any script on the origin | medium | mitigate (partial) | A pin holds only what the viewer typed or a projected record gave; never captured `Live` or `Snapshot` answers, never a named policy's body (D-01). `sessionStorage` under the on-demand mount, which production serves (D-03); "Clear stored pins" in the Pins tab. Accepted: under the development mount pins stay in `localStorage` across restarts, and a script on the origin can read them, as it can read the page that produced them. The README states both |
| T-125-03 | Information disclosure | **One viewer's pins shown to the next** on a shared browser | medium | mitigate (partial) | `sessionStorage` under the on-demand mount ends with the tab (D-03). Accepted for the development mount, which is a developer's own machine; no subject-key digest is stored, because a hash of a low-entropy id is the pseudonymisation 120 D-10 refused |
| T-125-04 | Denial of service (data loss) | **A refused store is overwritten**: an older build cannot read a newer build's pins and replaces them with an empty list | medium | mitigate | `Unreadable` stops every write until the viewer chooses "Clear stored pins" (D-03, INV-QD-490). A test seeds a version-2 envelope, adds a pin, and finds the stored text unchanged |
| T-125-05 | Tampering / Elevation of privilege | **Code injection through exported text**: a resource value, subject id, label or path containing a quote, backtick, `${`, `*/` or a line separator breaks out of a literal or comment, and the injected code runs in the user's CI | high | mitigate | Every value reaches the text only through `JSON.stringify`; identifiers come from a closed alphabet; comments carry no record value (D-11). A property test with hostile strings in every value position parses each output with TypeScript's parser and requires exactly the template's statements and calls (D-11, INV-QD-492) |
| T-125-06 | Tampering | **The host's `testExport.catalog` specifier injects an import** | low | mitigate | Emitted as a `JSON.stringify` literal; the export name is checked as an identifier (one closed pattern) and refused otherwise with `NotExportable`. The option is host configuration, trusted as the rest of the mount's options are, and still never spliced raw |
| T-125-07 | Information disclosure | **An export carries data the sink's audience may not see**: built from a core `Question`, from captured answers, or recovering an erased value | high | mitigate | `exportTest` takes `ExportSource` only (`Decision { entry } | Pin | Pins`), refusing a `Question` and a `SimulationQuestion` by type, with a negative type pin and its twin (D-09, INV-QD-493); a pin holds no captured answers (D-01); an erased value is a placeholder whose stand-in is synthesised to reproduce the verdict, never read from anywhere (D-11). A generative test reuses Phase 120's erasing redaction and finds no erased value in any exported text |
| T-125-08 | Tampering (integrity) | **An exported test asserts a guess**: a placeholder stand-in that does not reproduce the recorded outcome becomes a passing or failing assertion in CI | medium | mitigate | The export runs the written question through `simulate` first; a case that does not reproduce is written `it.effect.skip` with every placeholder named (D-11); the `exportTest` agreement member checks reproducing exports against `evaluate` (D-12) |
| T-125-09 | Elevation of privilege / Information disclosure | **Pins, the diff or replay reach the host's live ports**, causing I/O or turning a forged pin or a draft into an oracle against real stores | high | mitigate | Every run is `simulate` under `Fixtures` only; no `Live` or `Snapshot` source is reachable from these sessions (D-04, D-15, D-30, INV-QD-491). A test runs each with a counting port layer in scope and finds zero calls |
| T-125-10 | Elevation of privilege | **A pin, diff or replay run writes a fabricated decision or cache entry** that a real request later reads | high | mitigate | `simulate` shadows sink and cache (INV-QD-042); a test runs each feature with a real sink and cache in scope and finds both untouched |
| T-125-11 | Tampering (integrity of the answer) | **A second evaluator**: the diff, replay seed or coverage computes a verdict from policy tags and disagrees with `evaluate` (PITFALLS C5) | high | mitigate | Verdicts only from `simulate`; the structural diff carries no verdict by type (D-18); the replay seed reuses `Remedies.ts`' budgeted walk and coverage reads `inspect` (D-22, D-34); `POLICY_WALK_BUDGET` keeps its two files; agreement members `pins`, `exportTest`, `policyDiff`, `impactReplay` |
| T-125-12 | Tampering (integrity of the answer) | **The diff reports no widening when there is one** (a structural diff misread, too few questions, or a summary read as a proof) | high | mitigate | Only an evaluated witness is a widening (D-18, INV-QD-494); the limits are always carried and shown, and "no new access" is never written (D-17); property tests P1 (completeness over the weakening sweep) and P2 (every single-step policy weakening reported) (D-19) |
| T-125-13 | Information disclosure | **The diff synthesises a recipe for the loaded policy** for a viewer without the remedies permission (a narrowing row exposes a question the loaded policy allows) | high | mitigate | Strengthened questions from either policy are built and run only with the remedies grant; without it the base set is known questions and their weakenings, and `StrengtheningWithheld` is shown (D-15, INV-QD-494). A DOM test for a granted and a refused viewer, and a model test that the remedy builder is never called without the grant |
| T-125-14 | Tampering (integrity of the answer) | **Impact replay is silently wrong**: an erased input read as `Same`, a failure read as `Same` or a denial, an unrecorded leaf answered by a fixture default, a base revision mismatch | high | mitigate | Refusals before any run (`Withheld`, `RecordedFailure`, `Erased`), calibration with an empty trace diff first, `UnrecordedLeaf` for any draft leaf the record did not answer or determine, `Failed` kept apart, Y limited to the base revision (D-22, D-25, D-28, D-33, INV-QD-495); spike criteria S1 and S2 measure soundness and calibration honesty against ground truth (D-23) |
| T-125-15 | Repudiation (scope) | **"No change" read without its scope**: a replay of a fraction of traffic presented as the whole | medium | mitigate | "replayed X of Y", the window on the records' own clocks, the drop total (`AtLeast` when unknown), other revisions not replayed and the timeline's retention are shown on every result, including an empty one (D-29, INV-QD-495) |
| T-125-16 | Denial of service | **A large replay or diff freezes the page or floods anything** | medium | mitigate | Chunks of at most 100 at the injected frame, one stated run, cancellable with partial counts labelled (D-30, D-31); bounded candidates with `omitted` (D-15); no I/O (T-125-09); S5 measures the cost before the feature ships (D-23) |
| T-125-17 | Repudiation (process) | **The spike's verdict is chosen after measuring**, or a failed spike is quietly replaced by a weaker source | medium | mitigate | Criteria committed before any spike code (git order), verdict computed by `verdict.mjs`, no retune; any miss is a stop to the owner and DVPOL-04 stays Pending (D-21, D-24) |
| T-125-18 | Information disclosure (misreading) | **Coverage read as "dead code"**: a role or branch never asked this session is deleted, or eviction un-reaches a node | medium | mitigate | Accumulated as records arrive, so eviction does not un-reach (D-34); every word says "this session" and the heading is "Never asked this session" (D-35, D-36, INV-QD-496); the drop total is shown with it |
| T-125-19 | Information disclosure | Coverage or the diff reveals more than the records did | low | accept | Coverage reads only projected records' traces, which a read viewer already holds; the diff's known questions come from the same records and the viewer's own pins |
| T-125-20 | Tampering | **A pin's expectation or the tally is treated as enforcement** | low | accept (documented) | Pins are presentation; enforcement stays `addGuardedRoute` and `guardApi`, which re-evaluate per request (AGENTS.md section 13a). Only the exported test, run in CI, is an assertion anyone relies on |
| T-125-21 | Information disclosure | Exported text lingers in the system clipboard | low | accept | The user chose to copy, the text holds only what they could read, and nothing copies without a user action (as T-124-09) |
| T-125-90 | Tampering (integrity) | **Two tabs of one origin overwrite each other's pins** under the `Browser` backend, which they share: the list was read once at the mount, so a pin made in one tab was lost when another wrote | medium | mitigate | The mount follows the page's `storage` event for the pins key in its own scope, re-reads through `decodeStoredPins`, and the session adopts the list, never writing over one it has not seen; an unreadable value stops writes as at the mount (INV-QD-490). Residual accepted: a write made before the asynchronous event arrives can lose to the other tab's. `sessionStorage` is per tab, so the on-demand mount has no other writer |

## 4. What must be asserted, and where

| Claim | Where |
| ----- | ----- |
| A hostile stored value reads as `Unreadable`, and nothing is written over it until cleared | `@qadi/devtools-ui` `PinStorage` tests with a stub `Storage` |
| `sessionStorage` under the on-demand mount, `localStorage` under the eager mount | `@qadi/devtools-ui` mount tests; gate 14 resolving the packed package under both conditions |
| A pin holds no captured answers and no named policy's body | `@qadi/devtools` pin codec tests over a pin made from a `Live` run |
| Only a touching edit re-runs a pin | `@qadi/devtools` pin session test counting runs across edits to two policies |
| Exported text cannot be broken out of, and holds no cast, `!`, `any` or `hasCustom(` token | `@qadi/devtools` property test parsing every output with TypeScript's parser |
| Goldens compile, lint and run; a reproducing export equals `evaluate` | `packages/devtools/test/exported/`, `pnpm typecheck`, house style, agreement member `exportTest` |
| `exportTest` refuses a `Question` and a `SimulationQuestion` | a negative type pin with its positive twin (`NOT_CALLABLE_PIN_BUDGET` row) |
| No erased value in any exported text | Phase 120's generative test, extended with `exportTest` |
| Pins, the diff and replay reach no port and write no sink or cache | `@qadi/devtools` tests with a counting port layer and a real sink and cache in scope |
| Only a witness is a widening; every single-step weakening is reported | property tests P1 and P2; agreement member `policyDiff` |
| No strengthened question without the remedies grant | `@qadi/devtools` diff test; `@qadi/devtools-ui` DOM test; newsroom e2e with a reader-only viewer |
| The source is sound and calibration honest, measured before it ships | spike S1 to S5, `verdict.mjs`; agreement member `impactReplay` kept as a test |
| Every replay result shows X of Y, the window and the drops | `@qadi/devtools` sentence tests, including an empty result and an `AtLeast` total |
| Coverage survives eviction and never says "unused" without "this session" | `@qadi/devtools` coverage test past the timeline's capacity; sentence tests |
</content>
</invoke>
