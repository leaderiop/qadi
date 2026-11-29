---
phase: "108"
slug: "a-port-request-key-refuses-a-host-value-it-cannot-walk-withi"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-29"
---

# Phase 108 — Security

> This file is phase 108's security contract: its threat register, accepted risks and audit trail.
>
> **Where the register came from:** the 12 plans' `<threat_model>` blocks, written at plan time. They hold 24 threats: T-108-01 to T-108-23 and T-108-SC.
>
> **The design those plans named:** `requestKey`, which is `walkKey` under `PORT_KEY_BOUND`, with four checks:
> - an array's `length` read once, and a lazy frame;
> - a `Set` or `Map` copied through `Iterable.take`;
> - a walk-wide slot tally;
> - the custom key read inside `readGuarded`.
>
> **What shipped on top of it:** three code-review rounds changed the walk and the question key after the plans were written. All of it is recorded as ADR-QD-221 decision 9, revisions 1.2 to 1.7.
> - Round 1, WR-01..04 and IN-01..10 (`728d41af..4cff6c98`, then `475bfa16`): linear closes, one own-key listing, a `Date` whose time is not a number refused, `ToLength` of one coercion, `Map` entries read by index.
> - Round 2, WR-05..07 and IN-11..14 (`f56268c4..a837a058`): a key spends its own length before its name is written; a bigint length is `Unreadable`; a `Date` keys only when its own `getTime` and `toISOString` agree with its intrinsic time.
> - Round 3, WR-08..09 and IN-15 (`9b91a240..17ea905c`): the question key's fast path reads `+array.length` and a `Set`'s `size` once, as the walk does.
>
> T-108-05, 09, 19, 21 and 22 are judged against that shipped code ("closed, judged at HEAD"). The shipped source has not changed since `82fa6e62`.
> The shipped source changed once more, after the verification: `251b0177` refuses a bigint by its size before its text is written, which closes AR-108-01 below.
>
> **How it was checked:** at ASVS level 1, at HEAD `f85ab446`. Every mitigation was grepped in the implementation and its tests. This audit then ran, each after two quiet checks 3 s apart:
> - the phase's eight test files: 520 passed, `PortKeyAbort.test.ts` 14 of 14 in child processes;
> - `node scripts/check-house-style.mjs`: exit 0;
> - `tsc -p tsconfig.test.json`: exit 0;
> - `108-mutation.mjs compare`: exit 0;
> - the RED reader of `108-02-PLAN.md`, over the recorded reports;
> - scans 1 to 7 of `108-CLOSE.md`.
>
> `pnpm check:pr` was last recorded at `7aa45d61`, which is before rounds 2 and 3. This audit did not re-run it (UF-6).

---

## Trust Boundaries

| Boundary | Plans | Description |
|----------|-------|-------------|
| host code → port request key | 02, 04, 05, 06 | a subject attribute, a resource attribute or a `hasCustom` param can be any JavaScript value, including a proxy whose traps lie about sizes or never end |
| host code → question key | review rounds 1-3 | the decision cache keys the same host values through `questionKey`'s fast path and the budgeted walk. A key that claims an equality `Equal` denies is a cache collision |
| port request key → consumer | 05, 08 | a refusal must reach a fixture, a double, capture or replay as a typed answer, never a throw and never a default |
| port registry → key | 08, 12 | a new port, or a hand-written key, could bypass `requestKey` |
| test process → child process | 02, 04 | an abort-class value may end the child. It must never end the vitest worker |
| base, close and evidence → maintainers | 01, 02, 11, 12 | the mutation base, the RED evidence, the close scores and the scans |
| decision record and spec → implementation | 03, 09 | ADR-QD-221, BEH-QD-847 and INV-QD-450 state the bound, the refusal and the residuals |
| release notes and packed artifact → consumer | 07, 10 | the changeset, the guide and gate 14's packed consumer |

---

## Threat Register

| Threat ID | Category | Severity | Disposition | Status | Evidence |
|-----------|----------|----------|-------------|--------|----------|
| T-108-01 | Repudiation | medium | mitigate | closed | `108-mutation.mjs:85-88` refuses a dirty `packages` tree and writes `phase_base`. The base was committed once (`8193ac65`, parent `f630e3a0`), with its scorer and no test or source, before the first `packages` commit (`203a03ab`). No later commit touches it. A report holding a file outside its group, or missing one, is refused (`:57-64`). Neither Stryker config changed over the phase. |
| T-108-02 | Repudiation | medium | mitigate | closed | `fresh` fails an entry with an empty argument, or one that matches no open mutant (`108-mutation.mjs:135-145,155-163`). No equivalent record exists at HEAD. `108-mutation-equivalent.json` was removed (`08fba8b5`) after `475bfa16` changed the code so that no argued mutant was left. |
| T-108-03 | Repudiation | medium | mitigate | closed | The reader is the `node -e` in `108-02-PLAN.md`'s verify block. It matches exact `ancestorTitles` and failure text holding one of five constants, and fails on an unloaded file or on a red row outside the describes. Re-run here over `reports/108-red-inprocess.json`: `red 13 by-assertion 13 outside 0 unloaded 0 pins 2 passed 3506`, 0 timeouts. `reports/108-red.json` has 24 failures, 11 of them child aborts, and 0 timeouts. |
| T-108-04 | DoS | medium | mitigate | closed | Each in-process budget row has a 60 s timeout (`PortKey.test.ts:654-799`). The abort-class values exist only in `portKeyChild.ts:65-81`, which `PortKeyAbort.test.ts:19-30` runs in a child. No failure on the base was a timeout (T-108-03). |
| T-108-05 | Repudiation | medium | mitigate | closed, judged at HEAD | ADR-QD-221 1.7 "Residuals, named" (`221-…md:278-315`) gives each unfixed cost its measurement and its disposition. `readRows` is deferred. The bigint, a fabricated own-key listing, a listing that changes and the `Set`/`Map` nest are accepted. `RegExp`, a getter read twice and the long sentence are measured and named. Two accepted items are recorded only in `108-REVIEW.md`: the `-0` over-refusal (`:549`) and IN-13 (`:431`). See AR-108-06, AR-108-07 and UF-3. |
| T-108-06, 12 | Info disclosure | low, low | mitigate | closed | The `TooLarge` sentence names the path and the limit (`PortDescription.ts:112`, with `where` at `:98`). Pinned by `PortKey.test.ts:1112-1126`: the exact root sentence, and a 300,000-unit secret value that the nested sentence does not contain. The path can still carry a host's key name: `:907-913` refuses at `[name]`. That predates the phase (AR-108-07). |
| T-108-07 | DoS | high | mitigate | closed | Eleven abort rows and a control (`PortKeyAbort.test.ts:45-69`), each in a child with `--max-old-space-size=64` and a 20 s timeout (`:19-30`). On the base all eleven ended `SIGABRT, status null` (`reports/108-red.json`). At HEAD, 14 of 14 pass in this audit's run, the two unbudgeted length rows (`:71-81`) included. |
| T-108-08 | DoS | medium | mitigate | closed | One `spawnSync` child per case, with a timeout (`PortKeyAbort.test.ts:20-24`). No test file of the phase names `Worker` or `worker_threads`. A row asserts `signal === null` and `status === 0` (`:26-27`), so a timeout's `SIGTERM` fails it. The one in-process 2^32 - 1 proxy (`Capture.test.ts:1058-1081`) was kept out of the run against the unbudgeted callers (`108-08-SUMMARY.md`). |
| T-108-09 | DoS | high | mitigate | closed, judged at HEAD | `requestKey` is `walkKey` under `PORT_KEY_BOUND` (`PortKey.ts:479-495`). Both source callers take it (`PortDerivation.ts:115-118`, `CustomPredicate.ts:269-280`).<br>In the walk:<br>- `length` is read and coerced once (`+child.length`, `:368`), its frame is lazy (`:208-214`), and a length past 2^32 - 1 is `Unreadable` (`:372`).<br>- A `Set` or `Map` goes through `Iterable.take(child, copyCap(…))` and is checked again on what was copied (`:375-394`).<br>- The slot tally is `hold` (`:316-319`).<br>- A key spends its own length before its name is written (`:182-191,444`).<br>- Own keys are listed once (`:398-402`).<br>- The whole walk sits in one `Result.try` (`:449-452`).<br>Pinned by the 24 regressions (`PortKey.test.ts:642-800`, `PortConformance.test.ts:519-555`, `Question.test.ts:1234-1243`, `PortKeyAbort.test.ts:45-69`) and by the review rows (`PortKey.test.ts:907-924,945-1028`). |
| T-108-10, 17 | EoP | high, high | mitigate | closed | A refused key fails typed and never answers `none`. That holds for `replyTable` (`PortDoubles.ts:122-126`), the decision fixture (`DecisionHistory.ts:205,399`), the signature fixture (`SignatureHistory.ts:242,493`) and replay (`Capture.ts:242`). A refused fixture row fails every lookup (`DecisionHistory.ts:322-346`). Pinned for all five ports by `PortConformance.test.ts:850-872` (the error equals `d.failure(request, sentence)`). Also pinned by `DecisionHistory.test.ts:694-701`, `SignatureHistory.test.ts:826-837` and `Capture.test.ts:1030-1044`. Each of these rows failed with the callers pointed back at `canonicalKey` (`108-08-SUMMARY.md`). |
| T-108-11 | Tampering | medium | mitigate | closed | The custom key builds its tuple inside `readGuarded([], …)` (`CustomPredicate.ts:269-280`, `PortKey.ts:510-514`). Pinned by `PortConformance.test.ts:538-554`: a throwing id getter and a `null` subject are each `Unreadable` at `[]`, never a throw. |
| T-108-13 | DoS | medium | mitigate | closed | Exact counts. An endless `Set` stops after `PORT_KEY_BOUND - 1` `next()` calls and an endless `Map` after `floor((PORT_KEY_BOUND - 2) / 2) + 1`, both with 0 `return()` calls (`PortKey.test.ts:862-880`). The tally refuses one slot past 100 and not at 100 (`:882-892`), and a `NaN` length leaves it counting (`:894-897`). At the close, `PortKey.ts` has 314 killed, 5 timeout and 0 survived. |
| T-108-14 | EoP | medium | mitigate | closed | `PORT_KEY_BOUND` is four times `QUESTION_KEY_BOUND`, and at least twice it (`PortKey.test.ts:1128-1136`). A question just within its bound, by a long subject id or a long attribute, gives custom and attribute requests within `PORT_KEY_BOUND / 2` (`:1138-1163`). The other three ports are measured in ADR-QD-221 (`:268-272`), not pinned. |
| T-108-15 | Repudiation | medium | mitigate | closed | The changeset opens `**Breaking.**` (`.changeset/core-port-request-key-walks-under-a-budget.md:6`). The guide's "After" block is a compiled ` ```typescript ` fence with the four-arm match (`upgrading.md:1690-1704`); "Before" is ` ```ts `. Gate 14 probes it (T-108-20). Since `7aa45d61`, IN-12 (`7e143fe8`) changed only the guide's prose. |
| T-108-16 | EoP | high | mitigate | closed | `POSITIONS` is a mapped type over `PortName` (`PortConformance.test.ts:805`). The row iterates `PORT_NAMES` (`:847`), refuses an empty position list (`:834`), and expects `TooLarge` with `limit === PORT_KEY_BOUND` at each of 21 positions (`:833-842`). All four derived ports come from `makePortDescription`, whose `key` is `requestKey`. Green in this audit's run. |
| T-108-18 | Tampering | medium | mitigate | closed | Capture passes an unkeyed request through unrecorded (`Capture.ts:103-111`). Pinned by `Capture.test.ts:1016-1028`: the captured exit equals the uncaptured one, the predicate runs once (`calls === 1`), and nothing is recorded. Siblings: the attribute row (`:1046-1055`) and the 2^32 - 1 proxy row (`:1071-1080`, `Exit.succeed(true)`). |
| T-108-19 | Repudiation | medium | mitigate | closed, judged at HEAD | `QuestionKeyRefusal` and `QuestionKeyTooLarge` are absent from `spec/behaviors`, `spec/invariants.md`, `spec/traceability.md`, `spec/overview.md`, `packages/*/src` and the website. They survive only in ADR-QD-216's superseded quote and in ADR-QD-221. INV-QD-450's Enforcement (`spec/invariants.md:5398`) quotes 22 test titles, and all 22 exist (`grep -F`). |
| T-108-20 | Tampering | medium | mitigate | closed | The packed consumer matches all four members exhaustively and checks the sentence. It also sees `attributeResolverPort.key` refuse a 300,000-unit request as `TooLarge 262144` (`scripts/check-package-install.mjs:147,1302-1323`). The file is unchanged since `ca3203df`. Gate 14 was green in `check:pr` at `7aa45d61`. |
| T-108-21 | Repudiation | medium | mitigate | closed, judged at HEAD | The close was re-taken at `b5af9b98`, and `git diff b5af9b98 HEAD -- packages` is empty. Re-run here, `compare` exits 0: 6 files at 100 against a base of 100. The reports on disk hold 0 Survived and 0 NoCoverage in all six files. The base was committed once, and no argued equivalent exists. No `Stryker disable` exists in `packages`, `scripts` or `features`. |
| T-108-22 | Repudiation | medium | mitigate | closed, judged at HEAD | `108-CLOSE.md` scans 1–7 carry their commands and were taken at `831f9e92`. This audit re-ran them at `f85ab446`, each from a captured diff with its exit status printed:<br>- Scan 1: 303 added lines, 124 of them code. The hits are the same ones read before: `import * as Iterable`, two `walkKey<KeyRefusal>`, `toLength`'s `Math.max(0`, and the function-scope `let held`.<br>- Scans 2 and 3: empty.<br>- Scan 4: 29 files, none adding an id.<br>- Scan 5: 0.<br>- Scan 6: 68 commits, every one scoped `(108…)`, each with one Co-Authored-By; 0 forbidden paths; 0 CHANGELOG changes.<br>- Scan 7: no caller.<br>The house-style gate exits 0 (659 files clean). |
| T-108-23 | EoP | medium | mitigate | closed | No `packages/*/src` file except `PortKey.ts` calls or imports `canonicalKey`; `Question.ts` names it only in comments. `index.ts` names none of `requestKey`, `PORT_KEY_BOUND`, `canonicalKey` or `walkKey`, and `exports` is `.` only. The registry row (T-108-16) is a core test, so `check:pr` runs it. Scan 7 is a one-off grep. ADR-QD-221 "Not done" (`:317-321`) leaves a house-style rule for it out. |
| T-108-SC | Tampering | low | accept | closed | See AR-108-08 |

*Status: open · closed. Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party).*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-108-01 | T-108-09 | **Fixed in 251b0177.** A huge bigint leaf: `String(big)` costs about 90 ns a bit, 24 s at 2^28 bits and 114 s at 2^30, V8's maximum, before the typed `TooLarge`. The walk and the question key's encoder now ask `decimalLongerThan` before they write a bigint's text, one shift against a power of two at or above 10^limit, and refuse with the refusal the text gives. A bigint of 2^30 bits is refused in 0.18 s whole (the base: 114.05 s), and 81,373 comparisons against the base found no difference (`108-RED-EVIDENCE.md`, "Verification fix"). No longer accepted (ADR-QD-221 decision 9). | autonomous run (accepted), fixed by the orchestrator's decision | 2026-11-29 |
| AR-108-02 | T-108-09 | A fabricated `ownKeys` list. V8 materialises every key a trap claims. No JavaScript API takes a bound on an own-key listing, so no walk can bound it, and a RED row could not go green. A claim of 2^32 - 1 or 2^30 is already `Unreadable` (`PortKey.test.ts:1061-1066`). This is the one named exception to "no host value aborts the walk", and it holds for every own-key listing in the library (ADR-QD-221 `:290-295`). | autonomous run | 2026-11-29 |
| AR-108-03 | T-108-05 | `readRows`, deferred. `[...rows]` (`PortKey.ts:524-527`) aborts on a proxied row list that claims 2^32 - 1 (`SIGABRT`, 0.91 s). The list is a fixture constructor's input, not a port request. A fix needs a bound on the row count, which is a decision of its own. There is no RED row (ADR-QD-221 `:280-283`). | autonomous run | 2026-11-29 |
| AR-108-04 | T-108-09 | A `Set`/`Map` nest takes O(limit × nesting depth): `Set{child, Set{}}` refuses in 2.41 s at 65,000 deep. Closing a `Set` sorts its members' texts, and V8 flattens two texts that share a first code unit to compare them. A JSON-decoded value holds no `Set` or `Map`. A fix needs an order of the members that compares no text, which is a decision of its own (ADR-QD-221 `:306-312`; `PortKey.ts:97-102`). | autonomous run | 2026-11-29 |
| AR-108-05 | UF-2 | A proxy whose own-key listing changes between reads. The walk lists once and keys that answer, but `Equal` lists again, so it need not see the same keys. No key can agree with a listing that changes between calls. The single-listing row pins the walk's text (ADR-QD-221 `:298-302`; `PortKey.test.ts:1068-1085`). | autonomous run | 2026-11-29 |
| AR-108-06 | UF-2 | The `-0` `getTime` over-refusal. A `Date` keys only when its own `getTime` is `Object.is` its intrinsic time (decision 9, `:145-152`; `PortKey.ts:349-357`), so an own `getTime` answering `-0` on `new Date(0)` is `Unkeyable` though `Equal` grants the equality (probed at HEAD). ADR-QD-221 says "a refusal is sound: it costs a request its key and fails closed" (`:182-183`). The case itself is recorded in `108-REVIEW.md:549`, not in the ADR. | autonomous run | 2026-11-29 |
| AR-108-07 | T-108-06, 12 | IN-13: a long or control-character key in a refusal sentence. `describeKeyRefusal` writes the path raw, and a key-name refusal carries the key in its path. ADR-QD-221 names the sentence's length as O(limit), "as `Circular` and `Unreadable` already behave" (`:313-315`). `Unreadable`'s thrown message and `Unkeyable`'s brand are host text too, which is why a sentence is never a span annotation (`PortDescription.ts:103-105`). It predates this phase and is carried to the milestone audit (`108-REVIEW.md:431`). | autonomous run | 2026-11-29 |
| AR-108-08 | T-108-SC | Nothing was installed or upgraded. `git diff f630e3a0..HEAD -- pnpm-lock.yaml '**/package.json' package.json` is empty, and that pathspec matches all 12 manifests. Gate 14 installs only this repository's own tarballs. | autonomous run | 2026-11-29 |

---

## Unregistered Flags

| Flag | Severity | Note |
|------|----------|------|
| UF-1 | low, pre-existing, fixed | A `Set` or `Map` whose `size` disagrees with what its iterator yields keys as the honest container, and `Equal` denies the equality, because `Equal` compares `size` first. Probed at HEAD: a `Set` subclass over `{1, 2, 3}` whose `size` answers 2 gives `S{d1;,d2;,d3;}` through `requestKey`, and the same `questionKey` text as the real `Set`, with `Equal.equals` false. A `Map` behaves the same way. This is the collision class WR-06 to WR-09 closed by refusing. The base keyed by members too (`setFrame` over `Array.from`). `PortKey.test.ts:1048-1053` pins it as intended, and ADR-QD-221's `Equal` row (`:235`) says the copy matches what `Equal` reads, which a lying `size` breaks. Only host code that builds such a container meets it.<br>The impact: a fixture or a replay can answer one request with another's capture. A cached verdict can be shared between the honest and the lying container, and the two differ only where evaluation reads `size` or compares the container with `Equal`.<br>**Fixed in d2391f92**, as the first option: the walk refuses a `Set` or `Map` whose copied count differs from the `size` it read, `Unkeyable` (`instance`), after the copy and its `TooLarge`, and the question key's fast path hands such a `Set` to the walk. The 108-06 row moved with it, and three other rows were amended with the project owner's approval; the spec is ADR-QD-221 decision 9, BEH-QD-847 and INV-QD-450, and the evidence is `108-RED-EVIDENCE.md` `## Security fix`. |
| UF-2 | info, fixed | The register has no row for a key that claims an equality `Equal` denies (Tampering of a request key or a question key). The review found five such cases and fixed each at HEAD: WR-03 and WR-07 (`Date`), WR-06 (bigint `length`), and WR-08 and WR-09 (the question key's fast path). Pinned by `PortKey.test.ts:956-966,1087-1110` and `Question.test.ts:1263-1387`. AR-108-05, AR-108-06 and UF-1 belong to the same class. |
| UF-3 | info | A `RegExp` subclass's `source`, `flags` and `toString` cost the host's own string, O(the value's own size), with no abort. ADR-QD-221 measures it (`:296-297`) but gives it no deferred or accepted word, and the module comment's list of accepted residuals (`PortKey.ts:103-106`) leaves it out. |
| UF-4 | info | `byCodeUnit` is exported from `PortKey.ts` for its test alone (`:171-176`, the IN-14 fix). `packages/core/src/index.ts` names it nowhere (0 hits), no module re-exports `PortKey.ts`, and core's `exports` map is `.` only, so a consumer cannot reach it. |
| UF-5 | info, test scope | `PortKeyAbort.test.ts` imports `node:child_process` and `node:url`. `packages/*/src` holds 0 Node built-in imports (grep at HEAD; `no-node-builtin-import` is part of the house-style gate, which exits 0). |
| UF-6 | process | Three SUMMARYs (108-02, 06, 07) have no `## Threat Flags` section. The three review rounds have no plan of their own, and this audit covered their surface through T-108-05, 09, 19, 21 and 22. `pnpm check:pr` was recorded at `7aa45d61`, before the source changes of rounds 2 and 3. This audit did not re-run it. Instead it ran the eight phase test files, the house-style gate and `tsc -p tsconfig.test.json`, all green. |
| UF-7 | process | In the working tree, `108-mutation-fresh.json` was rewritten after HEAD (21:13). Only `close_head` differs, `b5af9b98` → `f85ab446`, and the rewrite holds 0 open mutants. It is uncommitted, and this audit staged only `108-SECURITY.md`. |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-29 | 24 | 24 | 0 | gsd-security-auditor (verdict SECURED at `f85ab446`) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-29
