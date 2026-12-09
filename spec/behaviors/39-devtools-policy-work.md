# 39 — Policy Work

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-39                                    |
> | Revision       | 1.2                                            |
> | Effective Date | 2026-12-08                                     |
> | Status         | Specified                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.2 (2026-12-09): BEH-QD-1010 to BEH-QD-1014 marked stopped at the replay-source spike (ADR-QD-247 Measured, CCR-QD-564)<br>1.1 (2026-12-08): BEH-QD-995 to BEH-QD-1017 written as decided, with INV-QD-490 to INV-QD-496 (ADR-QD-247, CCR-QD-564)<br>1.0 (2026-12-08): BEH-QD-994 and the document's opening, written as decided before the code (ADR-QD-247, CCR-QD-564) |

_Previous: [38 — Explaining a Decision](./38-devtools-explaining.md)_

---

A policy author can pin the checks they care about, export them as tests, see what a draft would newly allow, replay it against
recorded decisions, and see what the session never exercised ([ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md)). This document states what Phase 125 builds, in the order its
plans build it: pins and their storage, badge, assertion and draft badge, the `Pins` tab; export as a test; the semantic policy
diff; impact replay; and coverage with the roles and permissions never asked about.

**This revision states the behaviour as decided, before any code exists.** The phase's records plan rewrites each section as built,
from the code and its tests and not from the plans, as file 38 was; until then a signature here is a statement of intent and sits in
a `ts` fence, which is not compiled, and no `typescript` or `tsx` fence appears before the code it calls exists. The five sections on
impact replay (BEH-QD-1010 to BEH-QD-1014) and INV-QD-495 belong to the one unit the phase may stop: they are opened by a replay-source
spike judged against criteria committed before any spike code, and they are rewritten as built only if replay shipped, or marked
stopped, pending the owner's decision, if a criterion was missed (ADR-QD-247, "Pre-registered criteria").

**Nothing here computes a verdict.** Every verdict, every re-run and every question the diff and replay ask is core's `evaluate`
through `simulate` under `Fixtures`, inside the sealed simulation environment
([INV-QD-491](../invariants.md#inv-qd-491-pins-the-diff-and-replay-evaluate-only-through-simulate-under-fixtures-no-host-port-is-reached-and-no-sink-or-cache-is-written), [INV-QD-486](../invariants.md#inv-qd-486-every-verdict-and-re-run-in-qadidevtools-and-qadidevtools-ui-comes-from-cores-evaluate-through-simulate)), and a synthesised question exists in the dock only for a viewer
holding the remedies permission ([INV-QD-494](../invariants.md#inv-qd-494-only-an-evaluated-witness-claims-a-widening-and-without-the-remedies-grant-no-strengthened-question-is-evaluated), [INV-QD-485](../invariants.md#inv-qd-485-without-an-exact-remedies-grant-no-remedy-text-section-or-control-is-in-the-dock-and-the-remedy-runner-is-never-called)). The models are public in `@qadi/devtools`, with their sentences
beside them, so the island now and the CLI and the MCP server in Phase 127 render one value. The island paints the words and decides
nothing (INV-QD-478).

---

## BEH-QD-994: A `Pin` is a question the simulator could run plus its origin, and holds no captured answer and no named policy's body

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-01 ·
> **Invariant:** [INV-QD-490](../invariants.md#inv-qd-490-the-pin-store-is-read-only-through-untrusteddecoder-and-a-refused-store-is-never-overwritten), [INV-QD-491](../invariants.md#inv-qd-491-pins-the-diff-and-replay-evaluate-only-through-simulate-under-fixtures-no-host-port-is-reached-and-no-sink-or-cache-is-written)

```ts
// packages/devtools/src/model/Pins.ts, public from "@qadi/devtools"
export interface Pin {
  readonly id: number; // a counter in the pin store, never a random value
  readonly label: string; // by default `{subject} · {action} · {resource}`
  readonly policy: PinPolicy;
  readonly input: SimulationInput; // subject id, roles, permissions, attributes, action, resource, fixture rows
  readonly expectation?: PinExpectation;
  readonly origin: PinOrigin;
  readonly capturedFrom?: "Live" | "Snapshot"; // the pin holds the form's fixtures, never the captured answers
  readonly unseeded: ReadonlyArray<string>; // the fields a record's replay left unseeded
}
export type PinPolicy = Data.TaggedEnum<{
  Named: { readonly name: string; readonly pinnedAt: string }; // the name and the hash it was pinned at, no body
  Inline: { readonly policy: Policy }; // a policy no catalogue names
}>;
export type PinOrigin = Data.TaggedEnum<{
  Simulator: {};
  Decision: { readonly evaluationId: string };
  Lens: { readonly decisionId: string };
}>;
export type PinExpectation = "Allow" | "Deny";
```

```
REQUIREMENT: A `Pin` MUST be a question the Simulator could run plus where it came from, and nothing captured. It MUST NOT hold
             a core `Question`, an answer a `Live` or `Snapshot` run captured, or the body of a named policy. A pin made from a
             `Live` or `Snapshot` run MUST pin the form's fixtures and MUST say so (`capturedFrom`), in the pin and in the
             announcement. `PinPolicy.Named` MUST hold the name and the hash it was pinned at and no body, because a pin is meant
             to run against the current revision of its name; `Inline` MUST be used only for a policy no catalogue and no
             record's `policyRef` names.

REQUIREMENT: There MUST be three ways in, each making a pin from a question and not from a result. "Pin" on the Simulator's
             current question pins it as the form holds it and needs no run. "Pin" on a Log row or its Inspector pins
             `replayInput(entry)` and MUST state the fields the replay left unseeded (`unseededByReplay`) on the pin; once the
             replay source lands a record that calibrates is pinned from `replaySeed(entry)` instead, with the unseeded fields
             that seed leaves. "Pin" in the lens popover pins the gate's linked decision exactly as the Log row does, and a gate
             with no linked decision MUST offer no pin.

REQUIREMENT: A pin's id MUST come from a counter in the pin store (no random value, AGENTS.md section 6) and MUST continue past
             the largest id of the pins read from storage, so two pins never share an id. The pin list MUST be bounded by
             `PIN_BOUND` (200): a pin past the bound MUST be refused with the bound stated in the announcement, and no existing
             pin MUST be dropped to make room.

REQUIREMENT: `PinWire` MUST be the one public codec of a pin, a schema whose decoded type is `Pin`, with a policy body decoded
             through core's policy schema and never a hand-written reader (AGENTS.md section 7), so Phase 127's pins resource
             decodes the same value. Nothing in a pin MUST hold a `Question`, and a test MUST pin that by type.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built.

---

## BEH-QD-995: Pins are stored per origin under one key, read once through `untrustedDecoder`, and a refused store is never overwritten

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-01 ·
> **Invariant:** [INV-QD-490](../invariants.md#inv-qd-490-the-pin-store-is-read-only-through-untrusteddecoder-and-a-refused-store-is-never-overwritten)

```ts
// packages/devtools/src/model/Pins.ts, public from "@qadi/devtools"
export type PinStorageMode = "Browser" | "Tab"; // localStorage under `development`, sessionStorage under every other `#mount` condition
export type PinStorageRead = Data.TaggedEnum<{
  Empty: {};
  Stored: { readonly pins: ReadonlyArray<Pin> };
  Unreadable: { readonly reason: PinStorageRefusal };
  Unavailable: { readonly detail: string };
}>;
export type PinStorageRefusal = Data.TaggedEnum<{
  OtherVersion: {};
  NotJson: {};
  TooDeep: {};
  TooMany: { readonly bound: number };
  TooLong: { readonly bound: number };
  Malformed: {};
}>;
export interface PinStorage {
  readonly mode: PinStorageMode;
  readonly read: Effect.Effect<PinStorageRead>;
  readonly write: (pins: ReadonlyArray<Pin>) => Effect.Effect<void>;
  readonly clear: Effect.Effect<void>;
}
export const PinWire: Schema.Codec<Pin, PinWireEncoded>;
export const decodeStoredPins: (text: string | null) => PinStorageRead; // never throws
export const encodeStoredPins: (pins: ReadonlyArray<Pin>) => string; // the envelope `{ v: 1, pins }`
// package-private: PIN_BOUND = 200, PIN_TEXT_BOUND = 1_000_000
```

```
REQUIREMENT: The island MUST keep pins under one key, `qadi:devtools-ui:pins`, separate from the preferences key, as a versioned
             envelope `{ v: 1, pins }`, written on every pin change and read once at mount. `decodeStoredPins` MUST be the only
             reader. It MUST check the text length against `PIN_TEXT_BOUND` before any parse (`TooLong`), decode only through
             core's `untrustedDecoder` with `unknownKeys: "refuse"`, the depth guard and closed literals (`NotJson`, `TooDeep`,
             `Malformed`, `OtherVersion` for a version other than 1), and check the count against `PIN_BOUND` (`TooMany`). It MUST
             answer a value and MUST NOT throw, whatever the text.

REQUIREMENT: A stored value that does not decode MUST be `Unreadable { reason }` and the dock MUST write nothing over it until the
             viewer chooses "Clear stored pins", so a newer build's pins are not destroyed by an older one. Pins added meanwhile
             live in memory until the dock closes, and the dock MUST say so.

REQUIREMENT: The mount, not the code, MUST choose the backend: `localStorage` under the `development` condition (`Browser`) and
             `sessionStorage` under every other condition (`Tab`), passed in as a `PinStorage`. Nothing MUST read an environment
             at run time. Storage access MUST run in `Effect.try`: a blocked or throwing storage MUST read as `Unavailable`,
             leave an empty and working pin list, and the dock MUST say the pins will not be kept.

REQUIREMENT: No pin MUST be stored under a key derived from the subject, and no pin MUST be stored outside the one key. There MUST
             be no pins file and no server-side storage in this phase.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built.

---

## BEH-QD-996: A pin's badge is one closed state, and only an edit that touches the pin re-runs it, through `simulate` under `Fixtures`

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-01 ·
> **Invariant:** [INV-QD-491](../invariants.md#inv-qd-491-pins-the-diff-and-replay-evaluate-only-through-simulate-under-fixtures-no-host-port-is-reached-and-no-sink-or-cache-is-written)

```ts
// packages/devtools/src/model/Pins.ts, public from "@qadi/devtools"
export type PinBadge = Data.TaggedEnum<{
  Pending: {};
  Allowed: { readonly fields: ReadonlyArray<string> | undefined; readonly obligations: ReadonlyArray<string> };
  Denied: {};
  Failed: { readonly error: string }; // the error's tag, never a denial
  Unresolved: { readonly reason: PinUnresolvedReason };
}>;
export type PinUnresolvedReason = Data.TaggedEnum<{
  UnknownPolicy: { readonly name: string }; // no catalogue or log entry names it yet
  UndecodablePolicy: { readonly reason: string };
  CannotRun: { readonly reason: "NoAction" };
}>;
```

```
REQUIREMENT: A pin MUST run through `simulate` under `Fixtures` with its own input and the `deterministic` clock, never under `Live`
             and never under `Snapshot`, sequentially, through one stated run owned by the pin store (`makeStatedRun`). It MUST
             cause no I/O. The badge MUST be exactly one of `Pending`, `Allowed`, `Denied`, `Failed` and `Unresolved`: `Failed`
             is a failed evaluation and MUST NOT be shown as a denial, and `Unresolved` is a named policy no catalogue or sighting
             knows yet, an inline body that no longer decodes, or a pin whose question cannot run.

REQUIREMENT: Exactly these MUST re-run a pin: the pin itself changing (its input or its expectation); the content of the policy it
             names changing (the name resolves to a revision whose `policyHashOf` differs from the hash it last ran against,
             including its first resolution after a reload); and the explorer's draft of that policy changing. A pin on another
             policy MUST keep its result, and a test MUST count the runs. A source change and hydration MUST re-run nothing,
             because a pin carries its own subject and runs only against fixtures. A new `subjectKey` closes the run (ADR-QD-245),
             so the next run's pin session runs each pin once on its first resolution, as after a reload.

REQUIREMENT: A pin run MUST write no decision and no cache entry and MUST reach no host port: a test MUST run a pin with a real
             sink, a real cache and a counting port layer in scope and find the sink and the cache untouched and no port called.
             The `AgreementFeature` union MUST gain `pins`, whose runner asserts a pin's badge equals `evaluate` of its question.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built.

---

## BEH-QD-997: A pin with an expectation is an assertion, and the tally counts passes, failures, pending, unresolved and unasserted pins

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-01 ·
> **Invariant:** [INV-QD-491](../invariants.md#inv-qd-491-pins-the-diff-and-replay-evaluate-only-through-simulate-under-fixtures-no-host-port-is-reached-and-no-sink-or-cache-is-written)

```ts
// packages/devtools/src/model/Pins.ts, public from "@qadi/devtools"
export type PinAssertion = "Pass" | "Fail";
export interface PinTally {
  readonly passed: number;
  readonly failed: number;
  readonly pending: number;
  readonly unresolved: number;
  readonly unasserted: number;
}
// packages/devtools/src/model/PinsText.ts: `pinsText.tally(tally)` is "12 ok · 1 fail" with the other non-zero counts after it
```

```
REQUIREMENT: A pin with an expectation MUST be an assertion: `Pass` when its badge is the expected verdict (`Allowed` for `Allow`,
             `Denied` for `Deny`) and `Fail` otherwise. A `Failed` badge MUST be `Fail` with the error stated and MUST NOT be a
             pass for an expected `Deny`. A pin with no expectation MUST have no assertion and is counted `unasserted`.

REQUIREMENT: `PinTally` MUST count `passed`, `failed`, `pending`, `unresolved` and `unasserted`, each pin once, so the five add up
             to the pin count. The sentence MUST read "{p} ok · {f} fail" and then each other count, when non-zero, in the order
             pending, unresolved, not asserted; with no asserted pin it MUST read "{n} pins, none asserted.". The tally MUST be
             shown in the Pins tab and in the status strip while any pin is asserted, and a pin's expectation and the tally MUST
             NOT be presented as enforcement: enforcement stays `addGuardedRoute` and `guardApi`.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built.

---

## BEH-QD-998: A held draft gives every pin it touches a second badge marked draft, with its own tally

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-01 ·
> **Invariant:** [INV-QD-491](../invariants.md#inv-qd-491-pins-the-diff-and-replay-evaluate-only-through-simulate-under-fixtures-no-host-port-is-reached-and-no-sink-or-cache-is-written)

```ts
// packages/devtools/src/model/PinSession.ts, public from "@qadi/devtools"
export interface PinRow {
  readonly pin: Pin;
  readonly badge: PinBadge;
  readonly assertion?: PinAssertion;
  readonly draft?: { readonly badge: PinBadge; readonly assertion?: PinAssertion }; // present only while a draft touches the pin
}
```

```
REQUIREMENT: While the explorer holds a draft over a policy, every pin naming that policy, or, for an inline pin, holding a body
             `Equal` to the policy the draft was made from, MUST run again against the draft and carry a second badge marked
             "draft" with its own assertion, and the session MUST state a draft tally ("draft: 11 ok · 2 fail"). Dropping the draft
             MUST drop every draft badge and the draft tally. The draft's badge MUST NOT replace the current badge, because a
             draft is not the deployed policy. A pin on another policy MUST get no draft badge and MUST NOT re-run.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built.

---

## BEH-QD-999: The `Pins` tab lists each pin with its badge, expectation and actions, and the three Pin entry points make a pin

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-01 ·
> **Invariant:** [INV-QD-490](../invariants.md#inv-qd-490-the-pin-store-is-read-only-through-untrusteddecoder-and-a-refused-store-is-never-overwritten), [INV-QD-491](../invariants.md#inv-qd-491-pins-the-diff-and-replay-evaluate-only-through-simulate-under-fixtures-no-host-port-is-reached-and-no-sink-or-cache-is-written)

```ts
// packages/devtools/src/model/PinSession.ts, public from "@qadi/devtools"; `DockModel.pins` is one
export interface PinsSnapshot {
  readonly rows: ReadonlyArray<PinRow>; // the store's order, newest last
  readonly tally: PinTally;
  readonly draftTally?: PinTally;
  readonly storage: PinStorageRead; // what the store began with; `Empty` after a clear
  readonly mode: PinStorageMode;
}
export interface PinSession extends ReadableStore<PinsSnapshot> {
  readonly pin: (input: NewPin) => PinOutcome; // refused at PIN_BOUND, never dropping a pin
  readonly update: (id: number, input: SimulationInput) => void; // "Update pin" in the Simulator
  readonly unpin: (id: number) => void;
  readonly expect: (id: number, expectation: PinExpectation | undefined) => void;
  readonly rename: (id: number, label: string) => void; // a blank label is refused
  readonly clearStored: () => void;
}
// packages/devtools/src/model/PinsText.ts: `pinsText`; `TabId` gains "pins", placed after "simulator"
```

```
REQUIREMENT: `TabId` MUST gain `"pins"`, placed after `simulator`, and the `Pins` tab MUST list each pin in the store's order with
             its label, its policy line, its origin line, its expectation (`None`, `Allow`, `Deny`), its badge, its assertion and
             its draft badge, and the actions "Open in Simulator", "Copy as test", "Rename pin" and "Remove pin". "Open in
             Simulator" MUST reseed the existing simulation session with the pin's policy and input; "Update pin" in the Simulator
             MUST write the edited question back to that pin. An unresolved pin MUST still open in the Simulator, which states
             what is missing.

REQUIREMENT: With no pin the tab MUST show a card that says how to pin and names the three entry points, never a blank panel. An
             `Unreadable` store MUST show its refusal with its reason, the fix, and a two-step "Clear stored pins" that deletes the
             stored value only after the second press; an `Unavailable` store MUST show that pins will not be kept. The tab MUST
             state which storage keeps the pins (this browser for this site, or this tab only).

REQUIREMENT: "Pin question" MUST be offered in the Simulator (after "what if", needing no run), on an Inspector row where
             "replay in simulator" is offered and nowhere else, and in the lens popover for a linked gate only. Removing a pin
             needs no confirmation and MUST be announced. Every sentence and label MUST be a member of `pinsText` and `dockText`
             in `@qadi/devtools`; the island decides nothing and paints text nodes.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built.

---

## BEH-QD-1000: `exportTest` takes a closed `ExportSource` that cannot hold a `Question`, and answers `Exported` or `NotExportable`

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-02 ·
> **Invariant:** [INV-QD-493](../invariants.md#inv-qd-493-an-export-reads-only-a-timeline-entry-or-a-pin-never-a-question-or-captured-answers-and-an-erased-value-stays-erased), [INV-QD-492](../invariants.md#inv-qd-492-exported-test-text-holds-no-cast-non-null-assertion-any-or-hascustom-token-and-every-value-in-it-is-a-literal)

```ts
// packages/devtools/src/model/ExportTest.ts, public from "@qadi/devtools"
export type ExportSource = Data.TaggedEnum<{
  Decision: { readonly entry: TimelineEntry };
  Pin: { readonly pin: Pin };
  Pins: { readonly pins: ReadonlyArray<Pin> };
}>;
export type ExportedTest = Data.TaggedEnum<{
  Exported: {
    readonly text: string;
    readonly placeholders: ReadonlyArray<ExportPlaceholder>;
    readonly left: { readonly noExpectation: number; readonly unresolved: number };
    readonly reproduces: boolean;
  };
  NotExportable: { readonly reason: NotExportableReason };
}>;
export type NotExportableReason =
  | "Withheld"
  | "ObligationOnly"
  | "FailedWithoutTrace"
  | "PolicyUnresolved"
  | "CatalogNameNotIdentifier";
export interface ExportTestOptions {
  readonly catalog?: TestExportCatalog;
}
export interface TestExportCatalog {
  readonly module: string;
  readonly exportName: string;
}
export const exportTest: (source: ExportSource, options?: ExportTestOptions) => Effect.Effect<ExportedTest>;
```

```
REQUIREMENT: `exportTest` MUST take an `ExportSource` only: a timeline entry, a pin, or pins. It MUST NOT accept a core `Question`,
             a `SimulationQuestion` (which can hold a `Snapshot`'s captured answers no sink projected) or a record no sink
             projected, and a negative type pin with its positive twin MUST refuse each of them. It MUST read only what the
             record or pin holds: a value the sink's redaction erased MUST stay erased.

REQUIREMENT: The result MUST be `Exported` or `NotExportable`. A withheld record, an obligation-only row, a failed record with no
             trace, a pin whose policy is unresolved, and a catalogue export name that is not one identifier MUST be
             `NotExportable` with that reason, and MUST produce no text. `Pins` MUST export only the pins that have an
             expectation, one `it.effect` each; an asserted pin whose policy is unresolved MUST be left out and counted, and
             `left` MUST count every pin left out by cause, never silently.

REQUIREMENT: A decision's expectation MUST be its recorded verdict, stated in a comment with its evaluation id. A pin without an
             expectation MUST NOT be exported by asserting its current badge, because that turns an observation into an
             assertion silently. `exportTest` MUST run the written question through `simulate` before it answers, and
             `reproduces` MUST state whether it gave the recorded or expected outcome. The `AgreementFeature` union MUST gain
             `exportTest`, whose runner asserts a reproducing export's question gives `evaluate`'s outcome.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built.

---

## BEH-QD-1001: Exported text is an `@effect/vitest` file in house style: the policy through `fromJsonValue` or a declared catalogue, fixtures as `scriptedPort` doubles

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-02 ·
> **Invariant:** [INV-QD-492](../invariants.md#inv-qd-492-exported-test-text-holds-no-cast-non-null-assertion-any-or-hascustom-token-and-every-value-in-it-is-a-literal)

```ts
// the text `exportTest` writes for one asserted pin, in outline (not compiled here)
// import { describe, expect, it } from "@effect/vitest";
// import * as Effect from "effect/Effect";
// import { currentSubjectLayer, evaluate, evaluationEnvironment, fromJsonValue, isAllowed, mergePorts, scriptedPort } from "@qadi/core";
// describe("pins", () => {
//   it.effect("alice may edit doc-1", () => Effect.gen(function* () { /* policy, subject, fixtures, assertion */ }));
// });
```

```
REQUIREMENT: The text MUST be an `@effect/vitest` file in house style: `describe`, `expect` and `it` from `@effect/vitest`, `effect/*`
             as namespaces (AGENTS.md section 1), named imports from `@qadi/core`, and each case `it.effect(name, () =>
             Effect.gen(function* () { ... }))`. It MUST contain no `as`, no non-null `!`, no `any`, no `// @ts-` directive, no
             `async` or `await`, and not the token `hasCustom(`.

REQUIREMENT: The policy MUST by default be embedded as a JSON value decoded by core's `fromJsonValue`, so it is the one codec's
             output and a `HasCustom` node appears as data and never as a `hasCustom(` call. When the host names its catalogue
             (`testExport.catalog`) and the policy has a declared name, the text MUST import that catalogue and resolve the policy
             by name, so the CI test runs against the live policy; the hash it was exported at MUST be a comment. The module
             specifier MUST be emitted as a `JSON.stringify` literal and the export name MUST match one identifier pattern, else
             the result is `NotExportable { CatalogNameNotIdentifier }`.

REQUIREMENT: The subject MUST be `currentSubjectLayer` with the question's subject. Each port the question has fixture rows for MUST
             be `scriptedPort(port, replyTable(port, [...])).layer`, merged with `mergePorts`, and every other port MUST be its
             fail-closed default, as `simulate` under `Fixtures` answers it. The run MUST be core's `evaluate` inside
             `evaluationEnvironment` with the clock `simulate` used, so the case is the dock's run written out. The assertion
             MUST be the verdict (`isAllowed`) and, for an allow, its visible fields and obligations, as `expect` calls.

REQUIREMENT: Committed goldens for a closed set of cases (every leaf tag of the corpus, a composite with fields and an obligation, a
             failing port, an erased resource field, a log row with unseeded grants, a `HasCustom` leaf, the declared-catalogue
             form, and an asserted pins suite) MUST be regenerated by a test and compared byte for byte, and MUST compile, run
             and pass every house-style test-scope rule, a failing port being a `PortReply.fail` script.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built.

---

## BEH-QD-1002: An erased or unseeded value is a typed placeholder, a case that does not reproduce is written `it.effect.skip`, and every value is a literal

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-02 ·
> **Invariant:** [INV-QD-492](../invariants.md#inv-qd-492-exported-test-text-holds-no-cast-non-null-assertion-any-or-hascustom-token-and-every-value-in-it-is-a-literal), [INV-QD-493](../invariants.md#inv-qd-493-an-export-reads-only-a-timeline-entry-or-a-pin-never-a-question-or-captured-answers-and-an-erased-value-stays-erased)

```ts
// packages/devtools/src/model/ExportTest.ts, public from "@qadi/devtools"
export interface ExportPlaceholder {
  readonly identifier: string; // `stand_in_1`, `stand_in_2`, ...: one closed prefix and a counter
  readonly path: string;
  readonly why: "Erased" | "Unseeded";
}
```

```
REQUIREMENT: Every string and value from a record or a pin MUST reach the text only through `JSON.stringify` (a string literal or
             a JSON value), never interpolated into code, a comment or an identifier. Identifiers MUST be synthesised from the
             closed alphabet `stand_in_` and a counter. A comment MUST carry no record value; the only free text in comments is
             the dock's own words. A property test MUST feed hostile strings (quotes, backticks, `${`, `*/`, line and paragraph
             separators, `</script>`) through every value position and parse the output with TypeScript's parser: the syntax
             tree MUST hold exactly the template's statements and calls and no `AsExpression`, `NonNullExpression`,
             `TypeAssertion` or `AnyKeyword` node.

REQUIREMENT: A value the sink's redaction erased (the record's `erased` paths) or a field the replay left unseeded MUST become a
             top-level `const` before the cases, typed with the stand-in's JSON type, with a doc comment naming the path, why
             (`Erased` or `Unseeded`) and "replace with the real value". The stand-in MUST be chosen to reproduce the recorded
             outcome where `simulate` shows it does. Where it does not, the case MUST be written `it.effect.skip` with a comment
             naming each placeholder to fill, so a pasted file never asserts a guess.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built.

---

## BEH-QD-1003: Copy as test and Export pins go through the island's one clipboard module, and the `Test` sub-view shows the exact text

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-02 ·
> **Invariant:** [INV-QD-493](../invariants.md#inv-qd-493-an-export-reads-only-a-timeline-entry-or-a-pin-never-a-question-or-captured-answers-and-an-erased-value-stays-erased)

```ts
// packages/devtools/src/model/ExportTestText.ts, public from "@qadi/devtools"; labels in `dockText.exportTest`
// `exportTestText`: the leads, the policy-form line, the placeholder lines, "reproduces" and "skipped", "Preparing the test.",
// the copy results, and each `NotExportableReason`'s sentence
// packages/devtools-ui/src/state/InspectorView.ts: `SubView` gains "test", placed after "raw"
```

```
REQUIREMENT: "Copy as test" MUST be offered on a pin, on a Log row's Inspector in a fifth sub-view `Test` placed after `Raw JSON`
             (present for every decision row and an orphan, never selected by default), and as "Export pins" in the Pins tab.
             The text MUST go through the island's one clipboard module and answer `Copied`, `Unavailable` or `Refused`, each
             announced in the polite live region, and no file MUST be downloaded.

REQUIREMENT: The text MUST be shown in one selectable preformatted block whose text node is exactly the exported text, with the
             placeholder list above it, the policy-form line, and the reproduces or skipped line. "Select test" MUST select the
             block and move focus to it. While the export is prepared the block MUST be replaced by "Preparing the test.". A
             `NotExportable` source MUST render only its sentence, with no buttons and no block. "Copy as test" on an unresolved
             pin MUST be unavailable with its reason stated.

REQUIREMENT: Nothing MUST copy without a user action, the copy MUST happen inside the click, and every sentence MUST be a member of
             `exportTestText` in `@qadi/devtools`.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built.

---

## BEH-QD-1004: `policyDiff` lists widenings, narrowings and failures apart, from paired evaluations through `simulate`

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-03 ·
> **Invariant:** [INV-QD-494](../invariants.md#inv-qd-494-only-an-evaluated-witness-claims-a-widening-and-without-the-remedies-grant-no-strengthened-question-is-evaluated), [INV-QD-491](../invariants.md#inv-qd-491-pins-the-diff-and-replay-evaluate-only-through-simulate-under-fixtures-no-host-port-is-reached-and-no-sink-or-cache-is-written)

```ts
// packages/devtools/src/model/PolicyDiff.ts, public from "@qadi/devtools"
export type PolicyDiff = Data.TaggedEnum<{
  Identical: {}; // the two policies are `Equal`
  Diffed: {
    readonly widenings: ReadonlyArray<DiffRow>;
    readonly narrowings: ReadonlyArray<DiffRow>;
    readonly failures: ReadonlyArray<DiffFailure>;
    readonly structural: ReadonlyArray<StructuralChange>;
    readonly limits: ReadonlyArray<DiffLimit>;
    readonly evaluated: number;
  };
}>;
export const policyDiff: (
  loaded: Policy,
  draft: Policy,
  questions: ReadonlyArray<DiffQuestion>,
  options?: PolicyDiffOptions,
) => Effect.Effect<PolicyDiff>;
```

```
REQUIREMENT: `policyDiff` MUST run both policies through `simulate` (`Fixtures`, the `deterministic` clock) on every question of a
             stated set and classify each pair with the timeline diff's change classes, shared and not restated. It MUST be a
             widening when the loaded outcome is `Deny` and the draft's `Allow`, or both allow and the draft's visible fields are
             not covered by the loaded ones (core's `FieldLattice`: `!sameVisibleFields(intersectFields(draft, loaded), draft)`),
             or both allow and the draft drops an obligation the loaded allow carried. A narrowing MUST be the mirror of each.
             Incomparable field sets MUST be listed in both.

REQUIREMENT: A pair where either side failed and the other did not MUST be listed under `failures`, a third list. An `Allow` where
             the loaded policy failed MUST be listed there and counted in the widenings' header as "allowed where the loaded
             policy failed", and MUST NOT be folded into a denial. Identical policies MUST answer `Identical` and run nothing.

REQUIREMENT: Before any run `policyDiffPlan` MUST state the plan ("N questions, 2N evaluations, no I/O"). The `AgreementFeature`
             union MUST gain `policyDiff`, whose runner re-evaluates every witness with `evaluate` and finds the classification.
             Two property tests MUST be stated with what they prove: P1, that every pair (question, weakening of it) in the base
             set on which `evaluate` finds a widening is reported with that subject, the `Edits` sweep being the oracle; and P2,
             that every single-step policy weakening (drop a part of an `allOf`, add a part to an `anyOf`, replace a role or
             permission name with one the base input holds, widen or remove a `fields` restriction, drop an obligation, remove a
             `Not` around a denied leaf, add a `Permit` row ahead of a `Deny` row) is reported with the remedies grant, verified by
             `evaluate`, a weakening whose witness `remedyEdits` reports as unsynthesisable being excluded only when the result's
             limits name it, and the test asserting that naming.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built.

---

## BEH-QD-1005: The diff's questions are the known ones and their weakenings, and strengthened questions exist only with the remedies grant

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-03 ·
> **Invariant:** [INV-QD-494](../invariants.md#inv-qd-494-only-an-evaluated-witness-claims-a-widening-and-without-the-remedies-grant-no-strengthened-question-is-evaluated), [INV-QD-485](../invariants.md#inv-qd-485-without-an-exact-remedies-grant-no-remedy-text-section-or-control-is-in-the-dock-and-the-remedy-runner-is-never-called)

```ts
// packages/devtools/src/model/PolicyDiff.ts, public from "@qadi/devtools"
export interface DiffQuestion {
  readonly input: SimulationInput;
  readonly from: "Pin" | "Simulator" | "Recorded" | "Synthesised";
  readonly edits: ReadonlyArray<string>; // the edit labels of a weakening or a strengthening
}
export interface PolicyDiffPlan {
  readonly questions: number;
  readonly evaluations: number; // twice the questions
  readonly omitted: number;
  readonly bound: number; // DIFF_QUESTION_BOUND = 500, package-private
  readonly causesIO: false;
  readonly sources: { readonly simulator: number; readonly pins: number; readonly recorded: number; readonly synthesised: number };
}
export const policyDiffPlan: (questions: ReadonlyArray<DiffQuestion>, bound?: number) => PolicyDiffPlan;
```

```
REQUIREMENT: The base questions MUST be the Simulator's current question, every pin's question, and the questions replayed from the
             timeline's records of the loaded policy (`replayInput`, and the replay source's seed once it lands). Their
             weakenings, `singleEdits(base)`, MUST be added for each, because they reveal nothing the viewer does not hold.

REQUIREMENT: Strengthened questions, `remedyEdits(draft, base)` and `remedyEdits(loaded, base)` composed as Phase 124 composes them,
             from each base question and from an empty subject with each observed action and resource, MUST exist only with the
             remedies grant. Without it none MUST be built or run, the remedy builder MUST NOT be called, and the limits MUST say
             so; a viewer without the grant MUST see no synthesised subject anywhere, and the diff MUST show no placeholder for the
             withheld rows. A strengthening built from the loaded policy is a recipe for access, which the remedies permission
             governs.

REQUIREMENT: The candidate questions MUST be bounded by `DIFF_QUESTION_BOUND` (500), stated before the run, with `omitted` counted
             and a `ModelBounds` row stating the bound. The run MUST be sequential, chunked at the model's injected frame, and
             cancellable (BEH-QD-1014).
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built.

---

## BEH-QD-1006: Each widening names the subjects it reaches, known or synthesised, with one witness showing both outcomes

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-03 ·
> **Invariant:** [INV-QD-494](../invariants.md#inv-qd-494-only-an-evaluated-witness-claims-a-widening-and-without-the-remedies-grant-no-strengthened-question-is-evaluated)

```ts
// packages/devtools/src/model/PolicyDiff.ts, public from "@qadi/devtools"
export type AffectedSubject = Data.TaggedEnum<{
  Known: { readonly subjectId: string; readonly from: "Pin" | "Simulator" | "Recorded" };
  Synthesised: { readonly grants: ReadonlyArray<string> }; // "any subject holding role contractor"
}>;
export interface DiffRow {
  readonly kind: "Verdict" | "Fields" | "Obligation";
  readonly branch: string; // the path of the outermost node of the draft's trace that newly allows
  readonly affected: ReadonlyArray<AffectedSubject>;
  readonly witness: { readonly question: DiffQuestion; readonly loaded: EvaluationOutcome; readonly draft: EvaluationOutcome };
}
export interface DiffFailure {
  readonly question: DiffQuestion;
  readonly failedSide: "Loaded" | "Draft";
  readonly error: string;
  readonly other: EvaluationOutcome;
}
```

```
REQUIREMENT: Widenings MUST be grouped by the draft branch that newly allows, as the draft's trace names it (the path of the
             outermost allowing node, through `inspect`; the outermost first when two draft branches allow one witness), so one
             row is one way in. Each row MUST list the subjects it reaches: `Known { subjectId, from }` for every base question,
             or weakening of one, whose subject the row reaches, and `Synthesised { grants }` described by the edit labels for a
             strengthened witness. Known subjects MUST come first, in the model's order. Narrowings MUST be grouped the same way
             under the loaded policy's trace.

REQUIREMENT: Each row MUST keep one witness with both outcomes, the two `EvaluationOutcome`s `simulate` returned, so the view opens
             both explanations side by side. After eight subjects the list MUST say "and {n} more" and disclose the rest.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built.

---

## BEH-QD-1007: A diff's limits are a closed list that is always shown, and no word of the dock says no new access

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-03 ·
> **Invariant:** [INV-QD-494](../invariants.md#inv-qd-494-only-an-evaluated-witness-claims-a-widening-and-without-the-remedies-grant-no-strengthened-question-is-evaluated)

```ts
// packages/devtools/src/model/PolicyDiff.ts, public from "@qadi/devtools"
export type DiffLimit = Data.TaggedEnum<{
  QuestionsOnly: { readonly evaluated: number; readonly candidates: number }; // always
  Omitted: { readonly omitted: number; readonly bound: number };
  StrengtheningWithheld: {}; // no remedies grant
  Unsynthesisable: { readonly skipped: number; readonly reasons: ReadonlyArray<string> };
  CustomAnsweredByDefault: {};
  ClockFixed: {};
  NoBase: {};
}>;
// packages/devtools/src/model/PolicyDiffText.ts: `policyDiffText`
```

```
REQUIREMENT: `Diffed.limits` MUST be the closed `DiffLimit` list, always carrying `QuestionsOnly`, in the model's order, and the
             view MUST show every limit whenever any result is shown, never collapsed. `Omitted` and `StrengtheningWithheld`
             MUST be toned as a warning because they shrink what was looked at. `CustomAnsweredByDefault` MUST be present when
             a `HasCustom` leaf answered its fail-closed default under fixtures, `ClockFixed` when time and history leaves were
             answered at the deterministic clock, and `NoBase` when no known question asked about the policy.

REQUIREMENT: An empty widening list MUST read "No widening found among N questions", with the limits under it. The phrase "no new
             access" MUST appear nowhere in the dock's words, and a test over `policyDiffText` MUST pin that. A new limit MUST be
             a full-union edit.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built.

---

## BEH-QD-1008: Structural changes are listed as changed nodes, carry no verdict and cannot be built into a widening

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-03 ·
> **Invariant:** [INV-QD-494](../invariants.md#inv-qd-494-only-an-evaluated-witness-claims-a-widening-and-without-the-remedies-grant-no-strengthened-question-is-evaluated), [INV-QD-486](../invariants.md#inv-qd-486-every-verdict-and-re-run-in-qadidevtools-and-qadidevtools-ui-comes-from-cores-evaluate-through-simulate)

```ts
// packages/devtools/src/model/PolicyDiff.ts, public from "@qadi/devtools"
export type StructuralChange = Data.TaggedEnum<{
  Changed: { readonly path: string; readonly before: string; readonly after: string };
  Added: { readonly path: string; readonly label: string };
  Removed: { readonly path: string; readonly label: string };
}>;
```

```
REQUIREMENT: `structural` MUST list the nodes that differ between `explain(loaded)` and `explain(draft)`, aligned by path and read
             through core's explanation folds, so no identifier `POLICY_WALK_BUDGET` counts is added. A `StructuralChange` MUST
             have no verdict in its type, its sentences MUST say "changed node", "added node" and "removed node" and never
             "widening", and the view MUST state that changed nodes describe the text of the two policies and are not verdicts.
             The list MUST be collapsed by default.

REQUIREMENT: A `DiffRow` that claims a widening MUST be buildable only from two `EvaluationOutcome`s that `simulate` returned, in
             the runner's module, so a structural difference cannot be presented as one.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built.

---

## BEH-QD-1009: The `Diff` view of the Policies tab shows the plan, the run, the three lists, the changed nodes and the limits

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-03 ·
> **Invariant:** [INV-QD-494](../invariants.md#inv-qd-494-only-an-evaluated-witness-claims-a-widening-and-without-the-remedies-grant-no-strengthened-question-is-evaluated)

```ts
// packages/devtools/src/model/PolicyDiffSession.ts, public from "@qadi/devtools"; `DockModel.policyDiff` is one
export type PolicyDiffState = Data.TaggedEnum<{
  Unavailable: {}; // no draft and no second revision
  Planned: { readonly plan: PolicyDiffPlan };
  Running: { readonly done: number; readonly total: number };
  Finished: { readonly diff: PolicyDiff };
  Cancelled: { readonly partial: PolicyDiff };
  Failed: { readonly error: string };
}>;
export interface PolicyDiffSession extends ReadableStore<PolicyDiffState> {
  readonly run: () => void;
  readonly stop: () => void;
}
// packages/devtools/src/model/ExplorerSession.ts: `ExplorerView` gains "Diff"
```

```
REQUIREMENT: `ExplorerView` MUST gain `"Diff"`, shown as a `Tree | JSON | Diff` segment, `Diff` available only while the explorer
             holds a draft or the catalogue holds a second revision of the policy (then the older is the loaded one). While it is
             unavailable the segment MUST carry its reason in words, beside the segment and as its description. When a draft is
             dropped while `Diff` is shown, the model MUST return the view to `Tree`.

REQUIREMENT: The view MUST read, top to bottom: the base line, the plan sentence before the run and never after, `Run the diff`, the
             summary, the Widenings, Narrowings and Failures lists with counts and a "partial" tag when cancelled, the changed
             nodes, and the limits. Opened, a row's disclosure MUST show the loaded and the draft explanation side by side, each
             over the trace `simulate` returned. One run MUST be in flight, a cancelled run MUST say its lists are partial, and a
             failed run MUST say so, change nothing and leave the button to run again.

REQUIREMENT: A change of the draft while results are shown MUST return the session to its planned state and discard the results,
             interrupting a running run. Focus MUST move to the summary when a run completes.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built.

---

## BEH-QD-1010: The replay source seeds a record from its recorded leaf verdicts and refuses a record it cannot honestly seed

Stopped at the replay-source spike (ADR-QD-247, Measured); pending the owner's decision.

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-04 ·
> **Invariant:** [INV-QD-495](../invariants.md#inv-qd-495-a-replay-answers-same-or-changed-only-for-a-calibrated-record-whose-draft-consulted-only-recorded-or-record-determined-leaves-and-its-summary-always-shows-x-of-y-the-window-and-the-drops), [INV-QD-491](../invariants.md#inv-qd-491-pins-the-diff-and-replay-evaluate-only-through-simulate-under-fixtures-no-host-port-is-reached-and-no-sink-or-cache-is-written)

```ts
// packages/devtools/src/model/ReplaySeed.ts, public from "@qadi/devtools"
export type ReplaySeed = Data.TaggedEnum<{
  Calibrated: { readonly input: SimulationInput };
  Unreplayable: { readonly reason: UnreplayableReason };
}>;
export const replaySeed: (entry: TimelineEntry) => Effect.Effect<ReplaySeed>;
```

```
REQUIREMENT: The replay source MUST seed a `Decided` record with policy P, trace T, action and resource in two steps: a base seed
             (the record's subject id, action and resource, with no roles, permissions, attributes or fixture rows), then, for every
             leaf of P whose node in T is `Allowed`, the edit `remedyEdits` would build for that requirement composed onto the
             seed. A `Denied` or `NeverResolved` leaf MUST get no edit, and a requirement with no edit (unsynthesisable, a custom
             predicate, a leaf under `Not` or a deny row) MUST leave the seed short, calibration then deciding.

REQUIREMENT: A `Withheld` record, a recorded failure, and a record with an erased resource field or an erased subject id MUST be
             refused before any run, and a record of another revision of the draft's base name MUST NOT be in the replayed set.
             The source MUST add no policy walk of its own: the requirement enumeration stays in `Remedies.ts`, which gains the
             requirement's path, and every verdict MUST be a return of `simulate`.

REQUIREMENT: The source MUST ship only if the pre-registered spike passes S1 to S5 (ADR-QD-247, "Pre-registered criteria"); a miss
             MUST stop back to the owner and this section and BEH-QD-1011 to BEH-QD-1014 MUST then be marked stopped, not
             rewritten. Once the source lands, a pin or an export made from a Log row MUST use `replaySeed(entry)` when the record
             calibrates and `replayInput` otherwise, and the diff's base questions from records MUST be seeded inputs.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built, or marks it stopped.

---

## BEH-QD-1011: Replay calibrates every record first and runs the draft only on records whose seed reproduces the recorded decision

Stopped at the replay-source spike (ADR-QD-247, Measured); pending the owner's decision.

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-04 ·
> **Invariant:** [INV-QD-495](../invariants.md#inv-qd-495-a-replay-answers-same-or-changed-only-for-a-calibrated-record-whose-draft-consulted-only-recorded-or-record-determined-leaves-and-its-summary-always-shows-x-of-y-the-window-and-the-drops)

```ts
// packages/devtools/src/model/ImpactReplay.ts, public from "@qadi/devtools"
export interface ImpactReplayPlan {
  readonly name: string;
  readonly hash: string;
  readonly records: number; // Y: the base revision's decisions in the timeline now
  readonly otherRevisions: number; // counted and named, not replayed
  readonly maxEvaluations: number; // at most twice Y
  readonly causesIO: false;
}
export const impactReplayPlan: (draftBase: PolicyRef, entries: ReadonlyArray<TimelineEntry>) => ImpactReplayPlan;
export const impactReplay: (
  draft: Policy,
  entries: ReadonlyArray<TimelineEntry>,
  options?: ImpactReplayOptions,
) => Effect.Effect<ImpactReplayReport>;
```

```
REQUIREMENT: Calibration MUST run first, as its own pass: pass one seeds and calibrates every record in Y, chunked, and the view
             MUST show "{x} of {y} reproduce" before any draft runs; pass two MUST run the draft over the calibrated records only.
             A record MUST be calibrated only when `simulate(P, seed)` under `Fixtures` and the `deterministic` clock gives a
             trace whose `diffTraces` against the recorded one is empty and whose change classes (verdict, visible fields,
             obligations) agree; otherwise it MUST be `Unreplayable { DoesNotReproduce }`. A cancelled pass one MUST run no draft.

REQUIREMENT: Y MUST be the timeline's decision records whose policy is `Equal` to the draft's base (by `policyHashOf`). Records of
             the same name under another hash MUST be counted and named, not replayed, so a flip is the draft's and not an earlier
             deploy's; obligation records and orphans are not decisions and are not in Y.

REQUIREMENT: The draft run `simulate(D, seed)` MUST consult only leaves the recorded trace evaluated, `HasAction` leaves, and
             `HasResourceAttribute` leaves of a record that erased nothing; an unrecorded leaf MUST make the record
             `Unreplayable { UnrecordedLeaf { count } }`, because its answer under the seed would be a guess.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built, or marks it stopped.

---

## BEH-QD-1012: A replay answers `Same`, `Changed`, `Unreplayable` or `Failed` for each record, and a failure is never a denial

Stopped at the replay-source spike (ADR-QD-247, Measured); pending the owner's decision.

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-04 ·
> **Invariant:** [INV-QD-495](../invariants.md#inv-qd-495-a-replay-answers-same-or-changed-only-for-a-calibrated-record-whose-draft-consulted-only-recorded-or-record-determined-leaves-and-its-summary-always-shows-x-of-y-the-window-and-the-drops)

```ts
// packages/devtools/src/model/ImpactReplay.ts, public from "@qadi/devtools"
export type ReplayResult = Data.TaggedEnum<{
  Same: {};
  Changed: { readonly kind: ChangeKind; readonly before: EvaluationOutcome; readonly after: EvaluationOutcome };
  Unreplayable: { readonly reason: UnreplayableReason };
  Failed: { readonly error: string };
}>;
export type UnreplayableReason = Data.TaggedEnum<{
  Withheld: {};
  RecordedFailure: {};
  Erased: {};
  DoesNotReproduce: {};
  UnrecordedLeaf: { readonly count: number };
}>;
```

```
REQUIREMENT: Each record MUST get exactly one `ReplayResult`, and `UnreplayableReason` MUST be closed (a new reason is a full-union
             edit). `Same` and `Changed` MUST be answered only for a calibrated record whose draft run consulted only recorded or
             record-determined leaves; `Changed` MUST classify by the timeline diff's change classes. A `Failed` result MUST be
             neither `Same` nor a denial, and the view MUST say "a failure is not a denial".

REQUIREMENT: The list MUST hold `Changed` rows only, each opening the recorded explanation and the draft's side by side, bounded by
             `REPLAY_FLIP_BOUND` (200) with the omitted count stated; the counts MUST stay exact. `Unreplayable` MUST be counted
             by reason and `Failed` counted, each with a disclosure of evaluation ids. The `AgreementFeature` union MUST gain
             `impactReplay`, whose runner is the spike's S1 comparison over the corpus, kept as a permanent test.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built, or marks it stopped.

---

## BEH-QD-1013: A replay's summary always shows replayed X of Y, the window, the drops, the other revisions and the timeline's retention

Stopped at the replay-source spike (ADR-QD-247, Measured); pending the owner's decision.

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-04 ·
> **Invariant:** [INV-QD-495](../invariants.md#inv-qd-495-a-replay-answers-same-or-changed-only-for-a-calibrated-record-whose-draft-consulted-only-recorded-or-record-determined-leaves-and-its-summary-always-shows-x-of-y-the-window-and-the-drops)

```ts
// packages/devtools/src/model/ImpactReplay.ts, public from "@qadi/devtools"
export interface ImpactReplayReport {
  readonly plan: ImpactReplayPlan;
  readonly replayed: number; // X
  readonly reproduced: number;
  readonly same: number;
  readonly changed: number;
  readonly unreplayable: ReadonlyArray<{ readonly reason: UnreplayableReason; readonly evaluationIds: ReadonlyArray<string> }>;
  readonly failed: ReadonlyArray<string>;
  readonly flips: ReadonlyArray<ReplayResult>; // `Changed` only, at most REPLAY_FLIP_BOUND
  readonly omittedFlips: number;
  readonly window?: { readonly first: number; readonly last: number }; // the records' own clocks
  readonly drops: DropTotal; // Exactly or AtLeast, from the DropLedger
  readonly retained: number; // the newest N the timeline holds
}
```

```
REQUIREMENT: Whatever the counts, including an empty, cancelled or zero result, the summary MUST show "replayed {x} of {y} recorded
             decisions of {name} (revision {hash})", the window between the first and last record on the records' own clocks
             (omitted when nothing was replayed), the drop total (`Exactly` or `AtLeast`, never "0" when the count is unknown), the
             records of other revisions not replayed, and "the timeline holds the newest {n} records; older decisions are not in
             this replay". The share changed MUST be `Changed / (Same + Changed)` shown with both numbers and one decimal, and with
             none changed MUST read "No recorded decision changed among {s} compared.".

REQUIREMENT: The sentence MUST state the work before the run and never after it ("at most 2Y evaluations, no I/O"), and times MUST
             be labelled as the records' own clocks, because a remote clock is not the page's. Every sentence MUST be a member of
             `impactReplayText` in `@qadi/devtools`.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built, or marks it stopped.

---

## BEH-QD-1014: Replay and the diff run in chunks off the paint path through one runner, and Stop interrupts with the partial counts labelled

Stopped at the replay-source spike (ADR-QD-247, Measured); pending the owner's decision.

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-04 ·
> **Invariant:** [INV-QD-491](../invariants.md#inv-qd-491-pins-the-diff-and-replay-evaluate-only-through-simulate-under-fixtures-no-host-port-is-reached-and-no-sink-or-cache-is-written), [INV-QD-495](../invariants.md#inv-qd-495-a-replay-answers-same-or-changed-only-for-a-calibrated-record-whose-draft-consulted-only-recorded-or-record-determined-leaves-and-its-summary-always-shows-x-of-y-the-window-and-the-drops)

```ts
// packages/devtools/src/model/ChunkedRun.ts, package-private: one function, two callers (the diff and the replay)
// packages/devtools/src/model/ImpactReplaySession.ts, public from "@qadi/devtools"; `DockModel.impactReplay` is one
export type ImpactReplayState = Data.TaggedEnum<{
  Planned: { readonly plan: ImpactReplayPlan };
  Calibrating: { readonly done: number; readonly total: number };
  Replaying: { readonly reproduced: number; readonly done: number; readonly total: number };
  Finished: { readonly report: ImpactReplayReport };
  Cancelled: { readonly pass: "Calibration" | "Replay"; readonly done: number; readonly total: number; readonly partial: ImpactReplayReport };
}>;
```

```
REQUIREMENT: The diff and both replay passes MUST run through one chunk-and-frame runner: chunks of a fixed size (the replay's at
             most 100, fixed by the spike's measurement), each followed by the model's injected `nextFrame` (or `Effect.yieldNow`
             when no frame was injected), publishing progress per chunk, owned by one stated run. Every evaluation MUST be
             `simulate` under `Fixtures`, so neither reaches a host port or causes I/O, and the plan line MUST say so.

REQUIREMENT: "Stop" MUST interrupt the run and the result MUST be `Cancelled` with the partial counts labelled partial. A cancelled
             pass names which pass it was. A test MUST observe the chunk boundary through an injected frame that counts its calls,
             under the deterministic clock.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built, or marks it stopped.

---

## BEH-QD-1015: Coverage accumulates the nodes recorded decisions reached, per policy revision, as the records arrive, and is bounded

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-05 ·
> **Invariant:** [INV-QD-496](../invariants.md#inv-qd-496-coverage-counts-recorded-decisions-or-pin-runs-when-chosen-and-never-says-unused-without-this-session)

```ts
// packages/devtools/src/model/Coverage.ts, public from "@qadi/devtools"; `DockModel.coverage` is one
export type CoverageSource = "Recorded" | "Pins";
export interface NodeCoverage {
  readonly path: string; // `tracePathKey`, the alignment `inspect` gives through `foldAligned`
  readonly allowed: number;
  readonly denied: number;
  readonly reached: number;
}
export interface RevisionCoverage {
  readonly policy: string; // the declared name, else the inline hash
  readonly hash: string;
  readonly decisions: number;
  readonly nodes: ReadonlyArray<NodeCoverage>;
  readonly omittedNodes: number;
}
export interface Coverage {
  readonly since: number; // the start of this session window
  readonly revisions: ReadonlyArray<RevisionCoverage>;
  readonly omittedRevisions: number;
}
export interface CoverageStore extends ReadableStore<Coverage> {
  readonly reset: () => void;
}
// package-private: COVERAGE_REVISION_BOUND = 50, COVERAGE_NODE_BOUND = 2_000
```

```
REQUIREMENT: Coverage MUST be accumulated as records arrive, by the timeline's accepts (`acceptMany`'s batch), per policy identity
             and revision hash, so an evicted record has already been counted and eviction never un-reaches a node. A record
             MUST add to the node counts of `Allowed`, `Denied` and reached for each node its trace holds; a failed, withheld or
             orphan record has no trace to read and MUST add nothing. A node no record's trace holds MUST read unreached.

REQUIREMENT: The store MUST be bounded by `COVERAGE_REVISION_BOUND` and `COVERAGE_NODE_BOUND`, with `omitted` counted and a
             `ModelBounds` row for each, never truncated silently. "Reset coverage" MUST start a new session window stamped with
             its start, after a two-step confirmation that says the counts cannot be rebuilt from the log.

REQUIREMENT: `CoverageSource` MUST be closed: `Recorded` counts the recorded decisions, and `Pins` shows what the asserted pins
             exercise instead, from the pins' own runs. Simulations of the Simulator, the diff and replay MUST never count.
             Every coverage word MUST say "this session" or name the pins, and a drop line MUST say records lost this session may
             leave nodes reading unreached.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built.

---

## BEH-QD-1016: `neverAsked` lists the declared permissions and roles no reached leaf named, and says this session every time

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-05 ·
> **Invariant:** [INV-QD-496](../invariants.md#inv-qd-496-coverage-counts-recorded-decisions-or-pin-runs-when-chosen-and-never-says-unused-without-this-session)

```ts
// packages/devtools/src/model/Coverage.ts, public from "@qadi/devtools"
export type NeverAsked = Data.TaggedEnum<{
  NoDeclaredRoles: {};
  NoDecision: {};
  Listed: { readonly permissions: ReadonlyArray<string>; readonly roles: ReadonlyArray<string> };
}>;
export const neverAsked: (coverage: Coverage, catalogue: Catalogue) => NeverAsked;
```

```
REQUIREMENT: In the Roles tab a section headed "Never asked this session" MUST list the declared permissions
             (`flattenPermissions` over the catalogue's roles) that no reached `HasPermission` leaf named, and the declared roles
             that no reached `HasRole` leaf named and none of whose flattened permissions was asked, a role adding "none of its {k}
             permissions was asked". A leaf MUST be read through the explanation's requirement (its `kind` and key), never by
             matching prose, and a test MUST pin that a permission's requirement key equals `permissionKey`.

REQUIREMENT: Without declared roles the section MUST explain that the catalogue's roles are needed (`NoDeclaredRoles`), and a
             session with no decision MUST say so (`NoDecision`), so neither is a blank panel; when every declared name was asked
             it MUST say so. The word "unused" MUST never be shown without "this session", and the lead MUST say a role or
             permission not asked here may still be used elsewhere.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built.

---

## BEH-QD-1017: The coverage overlay shades reached nodes and hatches unreached ones, and every node says so in words

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-05 ·
> **Invariant:** [INV-QD-496](../invariants.md#inv-qd-496-coverage-counts-recorded-decisions-or-pin-runs-when-chosen-and-never-says-unused-without-this-session)

```ts
// packages/devtools/src/model/CoverageText.ts, public from "@qadi/devtools"; labels in `dockText.coverage`
// `coverageText`: the summary lines, the node descriptions ("reached 42 times this session", "reached once this session",
// "not reached this session", and the pin forms), the bounded and drops lines, and the Never asked sentences
// packages/devtools-ui/src/state/CoverageView.ts: a pure map from node path to coverage, computed from `model.coverage`
```

```
REQUIREMENT: On the Policies tab's Tree view a "Coverage" toggle (pressed state, off by default) MUST shade a reached node and hatch
             an unreached one, with a source segment ("Recorded decisions", "Asserted pins") and, for the recorded source, "Reset
             coverage", in a row under the toolbar. With the toggle off nothing of coverage MUST render: no class, no description
             and no swatch. The tree MUST keep stating no verdict.

REQUIREMENT: The shade and the hatch MUST be stylesheet classes and custom properties set through the CSSOM, never an inline style
             (AGENTS.md section 13b), and MUST NOT be the only signal: every node's accessible description MUST carry the words
             ("reached {n} times this session", "not reached this session", or the pin forms), and a count MUST be shown in words.
             Under forced colours the swatch MUST read solid for reached and dashed for unreached.

REQUIREMENT: A revision with no decision this session MUST read "No decision of this revision this session." and every node
             unreached; with no asserted pin of the policy under the pin source it MUST say so. A bounded revision MUST say how
             many nodes are not tracked.
```

Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md). Written as decided; the records plan rewrites it as built.
