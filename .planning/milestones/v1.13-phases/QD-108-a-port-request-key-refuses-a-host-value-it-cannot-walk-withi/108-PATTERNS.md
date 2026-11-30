# Phase 108: A port request key refuses a host value it cannot walk within a budget - Pattern Map

**Mapped:** 2026-11-29
**Files analyzed:** 22 (new or modified)
**Analogs found:** 22 / 22 (the child-process test has a partial analog only)

All analog paths below are git-tracked source. Line numbers are at the phase base (HEAD b467f58d); re-check before quoting.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
| --- | --- | --- | --- | --- |
| `packages/core/src/PortKey.ts` (add `PORT_KEY_BOUND`, `requestKey`; read-once length; bounded Set/Map copy) | utility | transform | itself (`walkKey`, `canonicalKey`) + `Question.ts` `keyPart` | exact |
| `packages/core/src/PortDescription.ts` (`KeyRefusal.TooLarge`, `describeKeyRefusal` arm) | model | transform | itself, `Question.ts:216` `QuestionKeyTooLarge` | exact |
| `packages/core/src/Question.ts` (fold `QuestionKeyTooLarge`/`QuestionKeyRefusal`) | utility | transform | itself, lines 213-249 | exact |
| `packages/core/src/PortDerivation.ts:117` | service | request-response | itself | exact |
| `packages/core/src/CustomPredicate.ts:269` | service | request-response | itself | exact |
| `packages/devtools/src/model/Capture.ts` (comments at :51-53, :103 only) | service | event-driven | itself | exact |
| `packages/core/test/PortKey.test.ts` (counted rows, property, bound relation) | test | transform | `PortKey.test.ts:470-545` | exact |
| `packages/core/test/PortKeyAbort.test.ts` (NEW, child process) | test | request-response | `scripts/run-tstyche.mjs:56` spawnSync (partial) | role-partial |
| `packages/core/test/PortConformance.test.ts` (registry row) | test | transform | `PortDefault.test.ts:52` `forEveryPort` | exact |
| `packages/core/test/Question.test.ts` | test | transform | unchanged (must hold as written) | n/a |
| `packages/devtools/test/model/Capture*.test.ts` | test | event-driven | existing Capture tests | role |
| `.planning/phases/QD-108-*/108-mutation.mjs`, `108-RED-EVIDENCE.md`, `108-CLOSE.md` | config/record | batch | `.planning/phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-*` | exact |
| `spec/decisions/221-*.md` + `spec/decisions/index.yaml` | record | n/a | `spec/decisions/220-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md` | exact |
| `spec/behaviors/06-services.md` (BEH-QD-409/410/440 + one new) | record | n/a | BEH-QD-410 at :387 | exact |
| `spec/behaviors/21-decision-cache.md` (BEH-QD-844) | record | n/a | itself | exact |
| `spec/invariants.md` (INV-QD-280, 286, 448 + one new) | record | n/a | INV-QD-449 (Phase 107) | exact |
| `spec/traceability.md`, `spec/README.md` (CCR row, Rev), `spec/overview.md` :288-289 | record | n/a | CCR-QD-499/500 row in README | exact |
| `.changeset/<name>.md` (`@qadi/core` minor, Breaking) | config | n/a | `.changeset/audit-staging-has-its-own-breaker.md` | exact |
| `apps/website/src/content/docs/docs/reference/upgrading.md` | docs | n/a | the `## 0.13: a decision stream reader keeps at most capacity live frames` entry (:1630) | exact |
| `scripts/check-package-install.mjs` (gate 14 probe) | config | n/a | the `writtenTag`/`unwrittenTag` probe (:1273-1295) | exact |
| `packages/core/test/surface.test.ts`, `spec/overview.md` | test/record | n/a | no export added, so likely no edit; confirm | n/a |

## Pattern Assignments

### `packages/core/src/PortKey.ts` (utility, transform)

**Analog:** itself plus `Question.ts` `keyPart`.

**Existing budgeted call shape to copy for `requestKey`** (`Question.ts` ~244-249):
```ts
const tooLarge = (path: WirePath): QuestionKeyTooLarge =>
  QuestionKeyTooLarge.TooLarge({ path, limit: QUESTION_KEY_BOUND });

const keyPart = (value: unknown, index: number, limit: number) =>
  walkKey<QuestionKeyTooLarge>(value, [index], { limit, overflow: tooLarge });
```
`requestKey` becomes `walkKey<KeyRefusal>(value, root, { limit: PORT_KEY_BOUND, overflow: (path) => KeyRefusal.TooLarge({ path, limit: PORT_KEY_BOUND }) })`. Because `walkKey` returns `Result<string, KeyRefusal | E>`, E = KeyRefusal collapses and the return is `Result<string, KeyRefusal>`.

**Bound constant doc pattern** (`Question.ts:213`): package-private `export const QUESTION_KEY_BOUND = 65536;` with the rule in its doc. `PORT_KEY_BOUND = 262144` follows (not in the barrel, `index.ts` untouched).

**Holes to fix** (all in `PortKey.ts`):
- `arrayFrame` (:120-124) re-reads `container.length`. Change it to take `length` as a parameter, passed from the one read in `classify` (:228: `exceeds(2 + child.length) ?? Result.succeed(arrayFrame(child))`):
```ts
const arrayFrame = (container: ReadonlyArray<unknown>): KeyFrame =>
  frame(container, Array.from({ length: container.length }, (_, index): Child => [index, () => container[index]]), ...
```
- `setFrame` (:127) / `mapFrame` (:135) use `Array.from(container, ...)` / `Array.from(container).flatMap`. Under a budget, replace with a copy through `Iterable.take(container, remaining + 1)` (`effect/Iterable`, `import * as Iterable from "effect/Iterable"`) and refuse when the extra member shows up. Keep the instance's own iterator (no `Set.prototype.values.call`), per the `CountingSet` control.
- `classify` size pre-checks (:228-230) stay, so the 100,000-member Set row still iterates zero members.
- `canonicalKey` (:294) keeps `walkKey<never>(value, [], undefined)`; add one doc line calling it the reference definition.

**Error handling:** a refusal is a `Result.fail`, never a throw. `walkKey` already ends with `.pipe(Result.flatMap((walked) => walked))`.

---

### `packages/core/src/PortDescription.ts` (model, transform)

**Analog:** itself (:85-110).

**Add the member and the arm** (current text):
```ts
export type KeyRefusal = Data.TaggedEnum<{
  Circular: { readonly path: WirePath };
  Unkeyable: { readonly path: WirePath; readonly kind: UnkeyableKind; readonly brand: string };
  Unreadable: { readonly path: WirePath; readonly message: string };
}>;
export const KeyRefusal = Data.taggedEnum<KeyRefusal>();
const where = (path: WirePath): string => (path.length === 0 ? "the request" : path.join("."));
export const describeKeyRefusal: (self: KeyRefusal) => string = Match.type<KeyRefusal>().pipe(
  Match.tagsExhaustive({
    Circular: (refusal) => `${where(refusal.path)}: a circular reference has no request key`,
    ...
    Unreadable: (refusal) => `${where(refusal.path)}: reading it threw: ${refusal.message}`,
  }),
);
```
Add `TooLarge: { readonly path: WirePath; readonly limit: number }` (the shape of `Question.ts:216`), a doc bullet in the union comment (:80-84 style: "`TooLarge`: ..."), and an arm `TooLarge: (refusal) => \`${where(refusal.path)}: a request key over ${refusal.limit} code units is refused\``. The sentence must never include the value. Also extend the `key` contract doc at :300-325.

---

### `packages/core/src/Question.ts` (utility, transform)

**Analog:** itself. Delete `QuestionKeyTooLarge` (:216-221) and `QuestionKeyRefusal` (:230); `tooLarge` becomes
```ts
const tooLarge = (path: WirePath): KeyRefusal => KeyRefusal.TooLarge({ path, limit: QUESTION_KEY_BOUND });
```
`keyPart` becomes `walkKey<KeyRefusal>(...)`, `policyKeys` (:238) becomes `WeakMap<Policy, Result.Result<string, KeyRefusal>>`, and `questionKey`/`questionKeyParts` (:510) return `Result<…, KeyRefusal>`. `KeyRefusal` is already imported as a type (:22): it must become a value import. Grep `QuestionKeyRefusal|QuestionKeyTooLarge` across `packages/*/src` and tests for every other user (the decision cache in particular) before editing.

---

### `packages/core/src/PortDerivation.ts:113-118` (service, request-response)

```ts
key: (args) =>
  readGuarded([], () => presentMembers(wire.toQuestion(args))).pipe(
    Result.flatMap(canonicalKey),
  ),
```
Change `canonicalKey` to `requestKey` and the import. Keep the `readGuarded([], …)` root `[]`; `requestKey` may take a root (discretion).

### `packages/core/src/CustomPredicate.ts:268-277` (service)

```ts
key: ([name, subject, resource, params]) =>
  canonicalKey([subject.id, name, params, resource, { roles: subject.roles, permissions: subject.permissions, attributes: subject.attributes }]),
```
Same one-word swap to `requestKey`.

---

### `packages/core/test/PortKey.test.ts` (test, transform)

**Analog:** the budget rows, `:470-545`. Imports to extend (:11-20): `import { canonicalKey, walkKey } from "../src/PortKey.ts"; import { QUESTION_KEY_BOUND } from "../src/Question.ts";` add `requestKey` (and `PORT_KEY_BOUND` if exported for the pin; it is package-private, so a test imports it from `../src/PortKey.ts` the way it imports `QUESTION_KEY_BOUND` from `Question.ts`).

**Counting proxy to copy for the counted RED rows** (:485-500):
```ts
const reads = { indexes: 0 };
const counted = (members: ReadonlyArray<unknown>) =>
  new Proxy(members, {
    get: (target, key, receiver) => {
      if (typeof key === "string" && /^\d+$/.test(key)) reads.indexes++;
      return Reflect.get(target, key, receiver);
    },
  });
const million = counted(Array.from({ length: 1_000_000 }, () => 1));
assert.deepStrictEqual(budgeted(million, 1000), Result.fail(over([])));
assert.isAtMost(reads.indexes, 1000);
```
**CountingSet/CountingMap** (:504-520) count `[Symbol.iterator]` calls; the control `canonicalKey(walked)` iterated once (`assert.strictEqual(walked.iterated, 1)`) must not move. New rows for a lying Set (size 0, endless iterator) assert refusal after at most `limit + 1` members yielded, using a counter inside the generator, not wall clock.

**Phase 102 rows `:433-` call `walkKey` with their own overflow and must not move** (D-01).

**Property:** `requestKey(v)` equals `canonicalKey(v)` whenever the latter is at most the bound (use the file's existing FastCheck arbitrary at :87-430).

---

### `packages/core/test/PortKeyAbort.test.ts` (NEW; test, request-response via child process)

**Analog (partial):** no existing test in `packages/*/test` spawns a Node child to run `.ts` source. Nearest: `scripts/run-tstyche.mjs:38,56` (`import { spawnSync } from "node:child_process"; spawnSync(process.execPath, [TSTYCHE, ...args], {...})`), `packages/predicate-prisma/test/globalSetup.ts:10` (`execFileSync` in test scope) and `scripts/check-package-install.mjs:88,105` (`execFileSync` with a kill timeout, `CHILD_TIMEOUT_MS`). Node built-ins in tests are accepted: `packages/core/test/DecisionStream.test.ts:34-35` has `import * as v8 from "node:v8"; import * as vm from "node:vm";`. `no-node-builtin-import` covers only `packages/*/src`.

Shape to write: `spawnSync(process.execPath, ["--max-old-space-size=64", "--experimental-strip-types"?, "-e", script], { encoding: "utf8", timeout })`. Node is the installed one (`node --version` was not captured; check >= 22.18 for type stripping, else use a `Worker` with `resourceLimits`). Assert `status === 0` and stdout `TooLarge`; on the base, record `signal`/`status` (SIGABRT or 134) in `108-RED-EVIDENCE.md`. A test is `it(...)` with a synchronous body (the house rules forbid `async`), so spawnSync not a promise. Put the child's hostile values in a small fixture module beside the test so tests and RED evidence share them.

---

### `packages/core/test/PortConformance.test.ts` (test, transform)

**Analog:** `PortDefault.test.ts:52-58`, which states one `it` per port via the registry:
```ts
describe("...", () => {
  forEveryPort((d) =>
    it.effect(`${d.port}: its fail-closed default is its default`, () =>
      Effect.gen(function* () { ... }),
    ),
  );
```
`forEveryPort` is exported from `packages/core/src/Ports.ts:230` (`<R>(f: PortVisitor<R>): ReadonlyArray<R>`), imported as `import { decoratePorts, forEveryPort, portsLayer } from "../src/Ports.ts";`. Place the new "every port's key refuses an over-budget value" row next to the existing `describe("request keys", ...)` at `PortConformance.test.ts:507`, which uses `keyText(customPredicatePort.key([...]))`. An untyped caller passes the hostile value in each argument position; expect `KeyRefusal` `TooLarge`. In-process is safe since a budgeted key refuses quickly. Read `Ports.ts`'s `PortVisitor` fields (`d.port`, `d.description`?) before writing; not extracted here.

---

### Phase-local records (`108-mutation.mjs`, `108-RED-EVIDENCE.md`, `108-CLOSE.md`)

**Analog:** `.planning/phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-mutation.mjs`, `107-RED-EVIDENCE.md`, `107-CLOSE.md` (Phase 106's equivalents are the same shape and also carry `106-mutation-base.json`, `-close.json`, `-fresh.json`).

**Mutation script** header and groups to copy (107-mutation.mjs):
```js
// pnpm exec stryker run stryker.config.mjs --ignorePatterns .claude --mutate packages/core/src/DecisionStream.ts < /dev/null
// node <dir>/107-mutation.mjs record base|close | compare | fresh
const GROUPS = [
  { name: "core", report: "reports/mutation/mutation.json", files: [...] },
  { name: "devtools", report: "reports/mutation-devtools/mutation.json", files: [...] },
];
const FRESH_REQUIRED = FILES;
```
For 108: core group files `PortKey.ts`, `PortDerivation.ts`, `CustomPredicate.ts`, `PortDescription.ts`, `Question.ts` (comma-separated `--mutate`, one Stryker run at a time); a devtools group (`stryker.devtools.mjs`, `Capture.ts`) only if Capture's comments change, and a comment-only change has no mutants, so use `NO_MUTANT_OK` for it. `record base` refuses when `git status --porcelain -- packages` is non-empty, so take it before any src or test edit under `packages`. Rename every `107` to `108` (the `fail()` prefix and `EQUIVALENT` file name). Optional `108-mutation-equivalent.json` for argued equivalents.

**RED evidence** (107-RED-EVIDENCE.md): `phase_base: <sha>`, a "Base suites" table (`pnpm vitest run packages/core packages/devtools`, `pnpm test:tstyche`, `pnpm test:bdd`, `pnpm typecheck`) and per-plan RED tables `| # | Title | On the base |` with a commit sha. Add a column for the signal or exit code on the abort-class rows (`SIGABRT`/134).

**Close** (107-CLOSE.md): `phase_base` read from the base JSON, head at scan, commit count with scope, then numbered "Scans" (AX-04 constructs per `grep -E` over added code lines, under `LC_ALL=C`, each command's exit status printed), then the mutation table.

---

### Spec records

**ADR:** copy the shape of `spec/decisions/220-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md`: a Document Control table (Document ID `QADI-ADR-NNN`, Revision, Effective Date, `Status: Accepted — amends ADR-QD-216, ADR-QD-094, ADR-QD-133`, Change History), then `## Context`, `## Decision`, `## Alternatives rejected`, `## Effect modules checked`, `## Consequences`, `## Related`. "Effect modules checked" must name `Iterable.take` and the rejected `Hash.structure`. Reserve the id with `node scripts/next-id.mjs` (220 is the last; do not assume 221). `spec/decisions/index.yaml` entry shape:
```yaml
  - id: "ADR-QD-220"
    file: "220-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md"
    title: "A decision stream reader bounds its live half, never its prelude"
    status: "Accepted — amends ADR-QD-097"
```
Amended ADRs (216, 094, 133) get a Revision bump and a Change History line plus a dated note, like the five notes CCR-QD-499 touched.

**BEH/INV/traceability:** BEH-QD-410 sits at `spec/behaviors/06-services.md:387` (`key is refused MUST be left out of it (BEH-QD-410)`); BEH-QD-844 is in `spec/behaviors/21-decision-cache.md`. INV-QD-448 is referenced at `spec/behaviors/...:1287` in the `[INV-QD-448](#inv-qd-448-a-lookup-walks-one-bounded-key-and-probes-one-native-map)` link form; model the new INV on INV-QD-449 (Phase 107), including its enforcement rows. Every doc touched gets its own Document Control Revision and Change History line (`spec/invariants.md` was at Rev 1.252, `spec/traceability.md` at 1.364, `spec/README.md` at 1.451 at the base). `spec/traceability.md:574` is the ADR-QD-220 row format. TypeScript fences in `spec/behaviors/*.md` are compiled by the gate (`typescript` = runnable, `ts` = listing).

**CCR row** in `spec/README.md`: copy the form of CCR-QD-499 (:428): files with their Revs, a bold one-sentence title, a "Mutation." paragraph (base and close score per file, killed/survived/ignored, fresh-line check), an "Owner answers." paragraph (state "no owner checkpoint fired" if no existing RED expectation moved). Reserve the CCR id via `scripts/next-id.mjs`.

---

### `.changeset/<name>.md` (config)

**Analog:** `.changeset/audit-staging-has-its-own-breaker.md`:
```md
---
"@qadi/audit": minor
---

<what changed, one paragraph>

**Breaking.** A match over `WrittenStaging` gains `StageShed` and `CommitShed`; an exhaustive `Match.tagsExhaustive` over either stops compiling until the new arms are added.
```
For 108: `"@qadi/core": minor`, "**Breaking.** A match over `KeyRefusal` gains `TooLarge`", plus the bound (262,144) and that a request key may refuse what it used to key. No plan or phase ids (AX-08). Add `"@qadi/devtools": patch` (own file or same file) only if `Capture.ts` changes. Changeset file names are descriptive kebab-case (`audit-live-probe-not-abandoned.md`).

### `apps/website/.../upgrading.md`

**Analog:** `## 0.13: a decision stream reader keeps at most capacity live frames` at :1630 (the last 0.13 entry; earlier ones at :1470, :1584). Add a new `## 0.13: a port request key refuses a value too large to key` heading after it, one paragraph of cause, then "Three things change for a consumer:" bullets. No new release heading.

### `scripts/check-package-install.mjs` (gate 14)

**Analog:** the union probe at :1273-1295:
```js
const writtenTag = Match.type<WrittenStaging>().pipe(
  Match.tagsExhaustive({ NotWired: () => "NotWired", ..., CommitShed: () => "CommitShed" }),
);
expect("written stage shed", writtenTag(WrittenStaging.StageShed()), "StageShed");
```
Add a `Match.type<KeyRefusal>()` exhaustive probe including `TooLarge`, then `expect("key refusal too large", keyTag(KeyRefusal.TooLarge({ path: [], limit: 1 })), "TooLarge")` and `expect(..., describeKeyRefusal(KeyRefusal.TooLarge({ path: [], limit: 1 })), "<sentence>")`. Check whether `KeyRefusal` and `describeKeyRefusal` are already imported in the consumer text (grep found no `KeyRefusal` hit in the script, so the import line needs adding). The probe text is a template string inside the script, so mind its quoting.

## Shared Patterns

### Refusal, never a throw
**Source:** `packages/core/src/PortKey.ts` `walkKey` + `readGuarded`. A key refusal is a `Result.fail(KeyRefusal.*)`; consumers map it with `describeKeyRefusal` (`DecisionHistory.ts:205,394,399`, `SignatureHistory.ts:242,489,493`, `PortDoubles.ts:111-127`, `Capture.ts:99-110,233-243`). No consumer code changes, because `describeKeyRefusal`'s `Match.tagsExhaustive` carries the new arm. Example fixture use (`DecisionHistory.ts:205`):
```ts
Effect.fail(decisionHistoryPort.failure([query], describeKeyRefusal(refusal)))
```

### Closed union over widening / house rules
`Data.TaggedEnum` + `Data.taggedEnum` (PortDescription.ts:85-92); `Match.tagsExhaustive`, no `switch`, no `as`/`!`/`any`, no `Record<string, unknown>`, `import * as X from "effect/X"` and `.ts` relative imports, no `// Stryker disable`, no module-scope `let`. `walkKey`'s `let spent` is in a function, so it is fine.

### Tests: no wall clock
Assert counted reads (`reads.indexes`, `iterated`) as in `PortKey.test.ts:485-520`.

## No Analog Found

| File | Role | Data Flow | Reason |
| --- | --- | --- | --- |
| `packages/core/test/PortKeyAbort.test.ts` | test | child process | No test in `packages/*/test` spawns Node to run `.ts`; only `scripts/run-tstyche.mjs` (`spawnSync`) and `packages/predicate-prisma/test/globalSetup.ts` (`execFileSync`) use `child_process`. Planner picks type stripping vs `Worker` after confirming the installed Node version. |

## Metadata

**Analog search scope:** `packages/core/src`, `packages/core/test`, `packages/devtools/src/model`, `scripts`, `spec`, `.changeset`, `.planning/phases/QD-106-*`, `QD-107-*`, `apps/website/.../upgrading.md`
**Not read in full (planner should read before editing):** `Ports.ts` `PortVisitor`, `PortDoubles.ts:95-127`, `Capture.ts`, `DecisionHistory.ts:324-400`, `index.ts:389`, `Capture` tests, `spec/invariants.md` INV-QD-449 body, `stryker.config.mjs`.
**Pattern extraction date:** 2026-11-29
