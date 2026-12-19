# 39 — Policy Work

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-39                                    |
> | Revision       | 1.13                                            |
> | Effective Date | 2026-12-09                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.13 (2026-12-16): BEH-QD-1009's unavailable Diff segment is also described by how to make it available (CCR-QD-629)<br>1.12 (2026-12-15): Read claim by claim against the code: BEH-QD-994's PIN_TEXT_BOUND is public with runPins; BEH-QD-999 counts eleven tabs and quotes What if and Replay in simulator in sentence case; BEH-QD-1003's exportTestText lists failed; BEH-QD-1004's options take onPair; each old sentence kept as a blockquote (CCR-QD-620)<br>1.11 (2026-12-15): BEH-QD-1014: a finished diff or replay moves focus only while focus is in its panel, where the press left it, or on nothing (CCR-QD-612)<br>1.10 (2026-12-09): CCR-QD-567: the simulator's seal is named `sealed`, and says what it shadows (sink, cache, metric registry, tracer, log level)<br>1.9 (2026-12-09): The next link points at 40 — Exploring (CCR-QD-566)<br>1.8 (2026-12-09): BEH-QD-994, BEH-QD-995, BEH-QD-997, BEH-QD-999, BEH-QD-1001, BEH-QD-1002, BEH-QD-1005, BEH-QD-1009, BEH-QD-1013 and BEH-QD-1014: two tabs converge on the pins through the storage event (PinStorage.changed) with the residual window stated; the strip's pins item is never healthy while an asserted pin cannot run; Open in Simulator is aria-disabled for an unresolved pin, the tally is a card title and a pin from a withheld record is announced; the export's fixtures are core's fixture builders and an unasserted pin reproduces only when decided; the diff's occupancy is exact and its stale line offers a re-run; the end of a run is announced by the shell; the ModelBounds row is policyDiff (ADR-QD-247, CCR-QD-564)<br>1.7 (2026-12-09): BEH-QD-1005, BEH-QD-1006, BEH-QD-1009, BEH-QD-1010, BEH-QD-1013 and BEH-QD-1015 to BEH-QD-1017: an earlier revision is the one first seen earlier; a record that does not calibrate is asked only behind the grant, unnamed; a kept diff result is marked stale when its questions move; Stop classifies the pairs that finished; coverage counts what the fold admitted and says a draft serves no decisions; a diff with no widening says its narrowings; the replay counts only the records it compared, on one line (ADR-QD-247, CCR-QD-564)<br>1.6 (2026-12-09): BEH-QD-994 and BEH-QD-995: a stored pin id is an integer from 1 to 2^52 and a list that repeats an id is refused whole (`Malformed`), so a list the session cannot address is never loaded (INV-QD-490, ADR-QD-247, CCR-QD-564)<br>1.5 (2026-12-09): BEH-QD-996, BEH-QD-1000 to BEH-QD-1002 and BEH-QD-1005, BEH-QD-1006, BEH-QD-1009, BEH-QD-1010: a named pin resolves through the host's declared policies in the badge and the export, and a diff question is built on its seed with every witness the question that was run and named by one phrase (ADR-QD-247, CCR-QD-564)<br>1.4 (2026-12-09): BEH-QD-1000 to BEH-QD-1017 rewritten as built, with compiled examples for the export, the diff, the replay and the coverage reading, and the test paths each is pinned by; the document is Effective (ADR-QD-247, CCR-QD-564)<br>1.3 (2026-12-09): BEH-QD-994 to BEH-QD-999 rewritten as built, with a compiled example and the test paths each is pinned by; the opening states the replay shipped by the owner's decision (ADR-QD-247, CCR-QD-564)<br>1.2 (2026-12-09): BEH-QD-1010 to BEH-QD-1014 marked stopped at the replay-source spike (ADR-QD-247 Measured, CCR-QD-564)<br>1.1 (2026-12-08): BEH-QD-995 to BEH-QD-1017 written as decided, with INV-QD-490 to INV-QD-496 (ADR-QD-247, CCR-QD-564)<br>1.0 (2026-12-08): BEH-QD-994 and the document's opening, written as decided before the code (ADR-QD-247, CCR-QD-564) |

_Previous: [38 — Explaining a Decision](./38-devtools-explaining.md)_ · _Next: [40 — Exploring](./40-devtools-exploring.md)_

---

A policy author can pin the checks they care about, export them as tests, see what a draft would newly allow, replay it against
recorded decisions, and see what the session never exercised ([ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md)). This document states what Phase 125 built, in the order its
plans built it: pins and their storage, badge, assertion and draft badge, the `Pins` tab; export as a test; the semantic policy
diff; impact replay; and coverage with the roles and permissions never asked about.

**This revision states the behaviour as built**, from the code and its tests and not from the plans, as file 38 does. A fence
whose example calls the real API is `typescript` and is compiled by `scripts/check-doc-examples.mjs`; a signature listing or a
fragment stays `ts`. Where the code differs from what the plans decided, this document states the code: the plans' wording survives
only in the decision record. The five sections on impact replay (BEH-QD-1010 to BEH-QD-1014) and INV-QD-495 were the one unit the
phase might stop. The replay-source spike missed a pre-registered criterion and its verdict read `stops`, and the owner decided on
2026-12-09 to ship the replay as measured ([ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md),
"Owner decision"): so those sections state what shipped, including its measured reach, which is that a record the seed cannot
reproduce reads `Unreplayable` and is never answered.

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
// packages/devtools/src/model/Pins.ts, public from "@qadi/devtools"; `Pin` is the decoded type of the schema `PinWire`
export interface Pin {
  readonly id: number; // a counter in the pin store, never a random value
  readonly label: string; // by default `{subject} · {action} · {resource}`, the resource by its id, else its type
  readonly policy: PinPolicy;
  readonly input: SimulationInput; // as data: subject id, roles, permissions, attributes, action, resource, fixture rows
  readonly expectation?: PinExpectation;
  readonly origin: PinOrigin;
  readonly capturedFrom?: "Live" | "Snapshot"; // the pin holds the form's fixtures, never the captured answers
  readonly unseeded?: ReadonlyArray<SimulationField>; // the fields a record's replay left unseeded; absent for a Simulator pin
}
export type PinPolicy = Data.TaggedEnum<{
  Named: { readonly name: string; readonly pinnedAt: string }; // the name and the hash it was pinned at, no body
  Inline: { readonly policy: Policy }; // a policy no catalogue declares, or one with no hash
}>;
export type PinOrigin = Data.TaggedEnum<{
  Simulator: {};
  Decision: { readonly evaluationId: string };
  Lens: { readonly decisionId: string };
}>;
export type PinExpectation = "Allow" | "Deny";
export type PinAssertion = "Pass" | "Fail";
// public: PIN_TEXT_BOUND = 1_000_000, and `runPins` from PinSession.ts (a host with no dock runs its pins, ADR-QD-249)
// package-private: PIN_BOUND = 200, makePin, PinParts, PinCommandResult
```

> Superseded 2026-12-15 (CCR-QD-620): "package-private: PIN_BOUND = 200, PIN_TEXT_BOUND = 1_000_000, makePin, PinParts,
> PinCommandResult". `PIN_TEXT_BOUND` is a root export of `@qadi/devtools` (`packages/devtools/src/index.ts`, commit
> d9887c00f), published with `runPins`, which `qadi mcp`'s assertions run (`packages/cli/src/mcp/Assertions.ts`).

```
REQUIREMENT: A `Pin` MUST be a question the Simulator could run plus where it came from, and nothing captured. It MUST NOT hold
             a core `Question`, an answer a `Live` or `Snapshot` run captured, or the body of a named policy. A pin made from a
             `Live` or `Snapshot` run MUST pin the form's fixtures and MUST say so (`capturedFrom`), in the pin and in the
             announcement. `PinPolicy.Named` MUST hold the name and the hash it was pinned at and no body, because a pin is meant
             to run against the current revision of its name, and MUST be made only when the catalogue the host passed declares
             the policy under a name and the policy has a hash (`policyHashOf`); every other pin MUST be `Inline`.

REQUIREMENT: A pin's input MUST be data. Every attribute and resource value MUST pass `encodeResourceWire`, and a question holding a
             value JSON cannot carry (a bigint, a non-finite number, a function), or one that would not read back from its own
             stored text, MUST be refused as `NotJson` and no pin made. A decoded pin's `input` MUST run through `simulate`
             without conversion.

REQUIREMENT: There MUST be three ways in, each making a pin from a question and not from a result, answering `PinCommandResult`
             (`Pinned`, `Full`, `NotJson` or `TooLong`, a refusal never dropping a pin). `pinSimulator` pins the Simulator's current
             question as the form holds it, needs no run and answers nothing while the Simulator holds no policy. `pinEntry` pins a
             Log row's `replayInput(entry)` under origin `Decision`, listing in `unseeded` the fields the replay left unseeded
             (`unseededByReplay`); the pin MUST exist at once, and when the record's seed then calibrates (BEH-QD-1010) the same
             pin MUST take the seeded input under the same id, with no `unseeded`, and run again like an edited pin. `pinGate`
             pins a gate's linked decision exactly as the Log row does, under origin `Lens`; a gate with no linked decision
             offers no pin.

REQUIREMENT: A pin's id MUST come from a counter in the pin store (no random value, AGENTS.md section 6) and MUST continue past the
             largest id of the pins read from storage, so two pins never share an id; a stored id MUST be an integer from 1 to
             2^52, so the counter's `+ 1` is exact and never rounds onto a held id. The list MUST be bounded by `PIN_BOUND`
             (200): a pin past the bound MUST answer `Full { bound }` with the bound stated in the announcement, and no existing
             pin MUST be dropped to make room.

REQUIREMENT: `PinWire` MUST be the one public codec of a pin, a schema whose decoded type is `Pin` and which is closed at every
             level, with a policy body decoded through core's policy schema and never a hand-written reader (AGENTS.md section
             7), so Phase 127's pins resource decodes the same value. Nothing in a pin MUST hold a `Question`: a pin's `input` is typed
             as, and a test assigns it to, a `SimulationInput`.
```

A decoded pin is a plain object, so a test compares pins with `deepStrictEqual` and not `Equal.equals`. The three ways in, the
`Named` rule (a pin is named only by a catalogue-declared policy), the label, the bound and the refusals are pinned by
`packages/devtools/test/model/Pins.test.ts` (`makePin`, the default label, the type that a pin's input is a `SimulationInput`),
`packages/devtools/test/model/PinSession.test.ts` (the commands and the origins, the replay upgrade is
`packages/devtools/test/model/ReplaySeedUpgrade.test.ts`) and `packages/devtools/test/model/DockModel.pins.test.ts` (a declared policy
is pinned by its name, any other by its body). The public names are held by `packages/devtools/test/surface.test.ts` and
`packages/devtools/test/surface.tst.ts`. Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
---

## BEH-QD-995: Pins are stored per origin under one key, read once through `untrustedDecoder`, and a refused store is never overwritten

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-01 ·
> **Invariant:** [INV-QD-490](../invariants.md#inv-qd-490-the-pin-store-is-read-only-through-untrusteddecoder-and-a-refused-store-is-never-overwritten)

```ts
// packages/devtools/src/model/Pins.ts, public from "@qadi/devtools"
export type PinStorageMode = "Browser" | "Tab"; // localStorage under the eager mount, sessionStorage under the on-demand one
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
  readonly read: () => PinStorageRead; // synchronous, so a model command stays one call
  readonly changed: (listener: () => void) => () => void; // the page's value moved under the store (another tab's write); the listener reads again
  readonly write: (pins: ReadonlyArray<Pin>) => PinStorageRead; // stores in the page and holds the list in the mount
  readonly hold: (pins: ReadonlyArray<Pin>) => void; // holds the list in the mount only
  readonly held: () => ReadonlyArray<Pin>; // the list last written or held, so a rebuilt model starts from it
  readonly clear: () => PinStorageRead;
}
export const PinWire: Schema.Codec<Pin, PinWireEncoded>;
export const decodeStoredPins: (text: string | null) => PinStorageRead; // never throws
export const encodeStoredPins: (pins: ReadonlyArray<Pin>) => string; // the envelope `{ v: 1, pins }`
// packages/devtools-ui/src/PinStorage.ts, package-private: makePinStorage(mode): Effect<IslandPinStorage>, PINS_KEY = "qadi:devtools-ui:pins"
// IslandPinStorage adds `follow`, the effect that listens for the page's `storage` event while a scope is open
```

```
REQUIREMENT: The island MUST keep pins under one key, `qadi:devtools-ui:pins`, separate from the preferences key (the island's two
             keys), as a versioned envelope `{ v: 1, pins }`, written on every pin change and read at mount and again when another tab changes the key.
             `decodeStoredPins` MUST be the only reader. It MUST answer `Empty` for `null`, check the text length against
             `PIN_TEXT_BOUND` before any parse (`TooLong`), decode only through core's `untrustedDecoder` with
             `unknownKeys: "refuse"`, the depth guard and closed literals (`NotJson`, `TooDeep`, `Malformed`, and `OtherVersion`
             for a version other than 1, answered before the strict decode so a newer build's envelope never reads as
             malformed), refuse a list over `PIN_BOUND` whole (`TooMany`), never trimming it, and refuse a list that holds an id twice,
             or an id outside that range, whole (`Malformed`), because the session addresses a pin by its id. It MUST answer a value and
             MUST NOT throw, whatever the text, and `__proto__` and `constructor` keys MUST read as `Malformed` and leave
             `Object.prototype` alone.

REQUIREMENT: A stored value that does not decode MUST be `Unreadable { reason }` and the dock MUST write nothing over it until the
             viewer chooses "Clear stored pins", so a newer build's pins are not destroyed by an older one: while the store is
             `Unreadable` or `Unavailable` a pin change goes to `hold`, and only `clearStored` reaches the page's value (the pins
             in memory are kept and the next change writes version 1). `write` MUST itself refuse to touch the page in those two
             states, so the guard does not rest on the session alone. Pins added meanwhile live in memory until the dock closes,
             and the dock MUST say so. A list whose encoding would pass `PIN_TEXT_BOUND` MUST be refused (`TooLong`) and nothing
             written, so the writer never stores what `decodeStoredPins` would refuse.

REQUIREMENT: The mount, not the code, MUST choose the backend: `mountIsland` takes it as a required fourth parameter,
             `mountDevtools` (the eager mount, loaded under the `development` condition) passes `"Browser"`
             (`localStorage`) and `mountOpened` (the on-demand mount, every other condition) passes `"Tab"`
             (`sessionStorage`). The storage MUST be built once per mount and handed to every run's `makeDockModel`, so a
             subject rebuild starts from the list the mount holds. Nothing MUST read an environment at run time. Storage access
             MUST run in `Effect.try`: a blocked or throwing storage, a missing backend or a rejected write (quota) MUST read as
             `Unavailable { detail }`, leave a working pin list, and the dock MUST say the pins will not be kept.

REQUIREMENT: Two tabs of one origin MUST converge on the stored list and neither MUST write over a list it has not seen (WR-A-06).
             Under `Browser` the backend is shared, so the mount MUST follow the page's `storage` event for the pins key (and a
             `null` key, the whole area cleared) in its own scope, for a `storageArea` that is its backend only, and stop at
             unmount. The store re-reads the key, decodes it through `decodeStoredPins` as at the mount, and tells the model
             through `PinStorage.changed` only when the text is not the one it last read or wrote, so the tab that wrote hears
             nothing. The pin session MUST then adopt what `read` answers: a list that decodes replaces its own, a pin that came
             back byte for byte as the session held it keeping its badge and not run again, and the next id past the adopted
             list's; a value this build cannot read leaves the list in place and the store refused, as at the mount
             (INV-QD-490), and a readable value after it lifts the refusal. A write made before the event arrives can still lose
             to the other tab's: the event is asynchronous, and that window is stated rather than closed. `sessionStorage`
             is per tab, so `Tab` has no other writer.

REQUIREMENT: No pin MUST be stored under a key derived from the subject, and no pin MUST be stored outside the one key. There MUST
             be no pins file and no server-side storage in this phase. A model built without a `pinStorage` MUST keep its pins
             in memory (mode `Tab`, reading `Empty`).
```

```typescript
import { hasRole } from "@qadi/core";
import { decodeStoredPins, encodeStoredPins } from "@qadi/devtools";
import type { Pin } from "@qadi/devtools";

const pin: Pin = {
  id: 1,
  label: "alice · edit · doc-1",
  policy: { _tag: "Inline", policy: hasRole("editor") },
  input: { subject: { id: "alice", roles: ["editor"] }, action: "edit", resource: { id: "doc-1" } },
  expectation: "Allow",
  origin: { _tag: "Simulator" },
};

// The envelope the island writes, and what reading it back gives: the same pin.
export const stored = encodeStoredPins([pin]);
export const read = decodeStoredPins(stored);

// A newer build's envelope is refused by name, never read as malformed and never overwritten.
export const newer = decodeStoredPins('{"v":2,"pins":[]}');
export const refusal = newer._tag === "Unreadable" ? newer.reason._tag : "readable";
```

The decode's refusals (a forged envelope, a deep nest, an oversized text, a `__proto__` key, the bound) are pinned by
`packages/devtools/test/model/Pins.storage.test.ts`; the write guard, the held list and `clearStored` by
`packages/devtools/test/model/PinSession.test.ts` (the storage rules, the stored text bound) and
`packages/devtools/test/model/PinSession.sealed.test.ts`; and the island's storage by `packages/devtools-ui/test/PinStorage.test.ts`
(hostile, newer and blocked stores, each left byte for byte as it was until cleared, and two tabs converging on the storage event),
`packages/devtools/test/model/PinSession.test.ts` (a list another tab wrote is adopted, never written over), `packages/devtools-ui/test/Mount.test.ts` (a pin
made in a mounted dock is stored under the key and is there after the next mount, in `localStorage`),
`packages/devtools-ui/test/OnDemand.test.ts` (the on-demand mount writes `sessionStorage` only) and
`packages/devtools-ui/test/SubjectRebuild.test.ts` (a rebuild keeps the pins, stored or held). Specified in
[ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md),
which amends [ADR-QD-242](../decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md)'s one storage key to two.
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
  Failed: { readonly error: string }; // the error's tag, never a denial; "Defect" for a run that died
  Unresolved: { readonly reason: PinUnresolvedReason };
}>;
export type PinUnresolvedReason = Data.TaggedEnum<{
  UnknownName: { readonly name: string }; // the host's declared policies hold no policy of that name
  Undecodable: { readonly detail: string }; // an inline body that no longer reads as a policy
  CannotRun: { readonly detail: string }; // the question has no action
}>;
```

```
REQUIREMENT: A pin MUST run through `simulate` under `Fixtures` with its own input and the `deterministic` clock, never under `Live`
             and never under `Snapshot`, sequentially, one pin at a time through one stated run (`makeStatedRun`) the pin session
             owns, each in its own span, and a badge MUST be written only through the run's guard so a run whose scope has ended
             writes nothing. It MUST cause no I/O. The badge MUST be exactly one of `Pending`, `Allowed`, `Denied`, `Failed` and
             `Unresolved`: `Failed` is a failed evaluation (its error's tag, or `Defect` for a run that died) and MUST NOT be
             shown as a denial, and `Unresolved` is a named policy no sighting knows yet (`UnknownName`), an inline body that no
             longer decodes (`Undecodable`), or a question with no action (`CannotRun`); an unresolved pin MUST be marked done
             and never run.

REQUIREMENT: A named pin MUST resolve to the policy the host's catalogue declares under its name (`PinDeps.declared`, read through
             `policyNamed` in `Catalogue.ts`, the inverse of `policyNameOf`), which is the name's newest revision, and the export of that
             pin MUST resolve through the same function, so a pin's badge and its export agree by construction. A sighting
             move is only the cue to read the declared policies again. Exactly
             these MUST re-run a pin: the pin itself changing (its input or its expectation); the hash `policyHashOf` gives the
             policy it resolves to differing from the hash it last ran against (including its first resolution after a reload);
             and the explorer's draft of that policy changing. The run's key is the policy's hash, the pin's input identity and
             its expectation. A pin on another policy MUST keep its result (its badge object stays the same), and a test
             MUST count the runs. A sighting tick that leaves a policy's hash alone, a rename, a source change and hydration
             MUST re-run nothing, because a pin carries its own subject and runs only against fixtures. An edit while a run is
             in flight needs no restart: the session picks its next pin from the state as it is then, and the result of a pin whose
             key moved meanwhile is dropped and the pin picked again. A model rebuilt for another subject (ADR-QD-245) starts from
             the list the mount holds and runs each pin once on its first resolution, as after a reload.

REQUIREMENT: A pin run MUST write no decision and no cache entry and MUST reach no host port: a test MUST run a pin with a real
             sink, a real cache and a counting port layer in scope and find the sink and the cache untouched and no port called.
             The `AgreementFeature` union MUST gain `pins`, whose runner asserts a pin's badge equals `evaluate` of its question
             (18 comparisons: the corpus's 20 questions less the replaced-port ones and the ones that cannot be keyed).
```

The re-run rules are pinned by `packages/devtools/test/model/PinSession.runs.test.ts` (a new revision of one policy runs only its
pins and the other's keep their badge objects; the same hash again, an expectation and a rename; a name no sighting knows; a draft
runs only the pins it touches, once), the badges and the unresolved reasons by `packages/devtools/test/model/PinSession.test.ts`,
the sealed run by `packages/devtools/test/model/PinSession.sealed.test.ts` (a real sink and cache and a counting port layer),
the `pins` agreement member by `packages/devtools/test/agreement/Agreement.test.ts`
(with `packages/devtools/test/agreement/runners.ts`), and the model's own bounds row by `packages/devtools/test/model/ModelBounds.test.ts`.
The dock model's stores are counted in [BEH-QD-700](./28-devtools-screens.md#beh-qd-700-the-dock-models-stores-are-listed-once) (`pins` is Ring 200, `storedPins` is Ring 1,000,000).
Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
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
// packages/devtools/src/model/PinsText.ts: `pinsText.tally(tally)` is "12 ok · 1 fail" with the other non-zero counts after it;
// `pinsText.assertion(assertion)` is "✓ ok" or "! fail", so a colour is never the only cue
```

```
REQUIREMENT: A pin with an expectation MUST be an assertion: `Pass` when its badge is the expected verdict (`Allowed` for `Allow`,
             `Denied` for `Deny`) and `Fail` otherwise. A `Failed` badge MUST be `Fail` with the error stated, for either
             expectation, and MUST NOT be a pass for an expected `Deny`. A pin with no expectation MUST have no assertion and is
             counted `unasserted`.

REQUIREMENT: `PinTally` MUST count `passed`, `failed`, `pending`, `unresolved` and `unasserted`, each pin once, so the five add up
             to the pin count. The sentence MUST read "{p} ok · {f} fail" and then each other count, when non-zero, in the order
             pending, unresolved, not asserted; with no asserted pin it MUST read "{n} pins, none asserted." (singular for one).
             Counts MUST be read through `toLocaleString("en-US")`, so a host's locale never moves a separator. The tally MUST
             be shown in the Pins tab and, as one status strip item, only while a pin has an expectation: the item reads
             `Warn` for any current or draft fail, `Healthy` once something asserted holds and no asserted pin is unresolved (an assertion that cannot run is never
             `Healthy`), and `Muted` while nothing asserted has settled. A pin's expectation and the tally MUST NOT be presented as enforcement: enforcement stays
             `addGuardedRoute` and `guardApi`.
```

The assertion and the tally are pinned by `packages/devtools/test/model/PinSession.test.ts` (an expectation, a failed badge,
a denied pin expected to deny), `packages/devtools/test/model/PinsText.test.ts` (the tally, the strip item and the assertion
words), `packages/devtools-ui/test/state/StatusStrip.test.ts` (the item's presence and tone) and
`packages/devtools-ui/test/dock/PinsPanel.test.ts` (an expectation from the segment, a held-back expectation as a fail in words, a
healthy strip item). Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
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
  readonly lastPolicy?: Policy; // the policy the pin last ran against, absent while it has no decided run
  readonly lastTrace?: Trace; // and the trace that run decided with: the coverage's Pins reading counts these
}
```

```
REQUIREMENT: The draft's base MUST be the last policy the explorer showed without a draft (the explorer's snapshot states the draft and
             not its base, so the session keeps it). While the explorer holds a draft, every pin whose resolved policy has the base's
             hash MUST run again against the draft and carry a second badge marked "draft" with its own assertion, and the session
             MUST state a draft tally ("draft: 11 ok · 2 fail"), absent, not zero, while no draft touches a pin. Dropping the draft
             MUST drop every draft badge and the draft tally. The draft's badge MUST NOT replace the current badge, because a draft
             is not the deployed policy. A pin on another policy MUST get no draft badge and MUST NOT re-run.

REQUIREMENT: `lastPolicy` and `lastTrace` MUST be set only by the pin's own decided run, never by the draft's, so a coverage reading never
             counts a trace against a policy it was not made from; a pin with no decided run (never run, pending after an edit, failed
             or unresolved) MUST carry neither.
```

The draft badge, the draft tally and their removal are pinned by `packages/devtools/test/model/PinSession.test.ts` (a held draft) and
`packages/devtools/test/model/PinSession.runs.test.ts` (a draft runs only the pins it touches, once), the last run by
`packages/devtools/test/model/PinSession.test.ts` (a pin's last decided run), and the island's words and strip by
`packages/devtools-ui/test/state/PinsView.test.ts`. Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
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
  readonly storage: PinStorageRead; // what the store holds now: what it began with, then what each write or clear answered
  readonly mode: PinStorageMode;
  readonly editing?: { readonly id: number; readonly label: string }; // the pin the Simulator is editing
}
export interface PinSession extends ReadableStore<PinsSnapshot> {
  readonly pin: (parts: PinParts) => PinCommandResult; // Pinned | Full | NotJson | TooLong, never dropping a pin
  readonly pinSimulator: () => PinCommandResult | undefined; // undefined while the Simulator holds no policy
  readonly pinEntry: (entry: TimelineEntry) => PinCommandResult | undefined; // undefined for a row with no policy to replay
  readonly pinGate: (entry: TimelineEntry, decisionId: string) => PinCommandResult | undefined;
  readonly open: (id: number) => boolean; // puts the pin's policy, input and `Fixtures` into the Simulator and marks it edited
  readonly updateFromSimulator: () => PinCommandResult | undefined; // "Update pin": a refused write leaves `editing` as it was
  readonly update: (id: number, parts: PinParts) => PinCommandResult | undefined; // keeps label, origin and expectation
  readonly unpin: (id: number) => void;
  readonly expect: (id: number, expectation: PinExpectation | undefined) => PinCommandResult | undefined;
  readonly rename: (id: number, label: string) => PinCommandResult | undefined; // a blank (trimmed) label is refused
  readonly clearStored: () => void;
}
// packages/devtools/src/model/PinsText.ts: `pinsText`; labels in `dockText.pins`; `TabId` gains "pins", placed after "simulator"
// (packages/devtools-ui/src/state/PinsView.ts: `pinsView(snapshot, mode, view)`, the layout the panel paints)
```

```
REQUIREMENT: `TabId` MUST gain `"pins"`, placed after `simulator` (the dock has eleven tabs, `Access` and `Sandbox` added after
             `Pins` by ADR-QD-248), and the `Pins` tab MUST list each pin in
             the store's order with its label, its policy line (the name and the hash it was pinned at, or "inline"), its origin
             line, its expectation (`None`, `Allow`, `Deny`), its badge, its assertion and its draft badge, and the actions "Open
             in Simulator", "Copy as test", "Rename pin" and "Remove pin"; the tab's own label MUST carry the pin count
             ("Pins 3"), and none for no pin. "Open in Simulator" MUST reseed the existing simulation session with the pin's policy
             and input under `Fixtures` and mark the pin as the one edited; "Update pin" in the Simulator MUST write the edited
             question back to that pin, and the mark ends on a successful update, on removing that pin or on opening another. A
             pin that `CannotRun` (its question is incomplete) MUST still open, and the Simulator states what is missing; a pin whose
             policy cannot be put in the Simulator (an `Undecodable` body, an `UnknownName`) MUST show "Open in Simulator"
             `aria-disabled` with `dockText.pins.reasons.notOpenable` as its reason, and pressing it MUST do nothing.

REQUIREMENT: With no pin the tab MUST show a card that says how to pin and names the three entry points, never a blank panel. An
             `Unreadable` store MUST show its refusal with its reason, the fix, and a two-step "Clear stored pins" that deletes the
             stored value only after the second press; an `Unavailable` store, or a store whose write a page rejected, MUST show that
             pins will not be kept, with the store's own reason. The tab MUST state which storage keeps the pins (this browser for
             this site, or this tab only). "Rename pin" MUST be a labelled input with "Save label", which MUST be disabled with its
             reason for a blank label, and a dropped rename MUST keep the old label and say nothing; Enter in it MUST save (unless
             the reason is set) and Escape MUST keep the old label, neither while an input method is composing, and focus MUST return to
             "Rename pin" of that pin after Save or Keep; removing a pin needs no
             confirmation, MUST be announced, and MUST move focus to the card that took its place, then to the tabpanel when none
             is left. The pin tally MUST be the panel's card-title heading on the line it shares with "Export pins", then the left-out
             line and the draft tally, in numerals of equal width, and the refusal card's title MUST be a card title coloured as a
             refusal. Asking to clear stored pins MUST move focus to "Keep stored pins", keeping them back to "Clear stored pins", and
             clearing to the tabpanel.

REQUIREMENT: "Pin question" MUST be offered in the Simulator (after "What if", needing no run) and in the lens popover for a linked
             gate only, and on an Inspector row wherever "Replay in simulator" is offered, which is every decision row; a decision
             with no policy to replay offers neither. A record whose outcome was withheld from the viewer is still pinned (the pin holds
             the question and the policy, never the withheld outcome), and the pin MUST be announced with
             `pinsText.announce.pinnedFromWithheld`: "Pinned: {label}. The record was withheld from this viewer, so its outcome is
             not the pin's expectation." The expectation is the viewer's to choose. Every sentence and label MUST be a member of `pinsText`
             and `dockText` in `@qadi/devtools`; the island decides nothing and paints text nodes, deciding whether a block, a
             part or a control shows in `PinsView.ts`, and a control that cannot act carries the reason it cannot.
```

> Superseded 2026-12-15 (CCR-QD-620): "`TabId` MUST gain `"pins"`, placed after `simulator` (the dock has nine tabs)" and
> ""Pin question" MUST be offered in the Simulator (after "what if", …) … wherever "replay in simulator" is offered". The dock
> has eleven tabs (`packages/devtools-ui/src/state/Tabs.ts`), and every dock button reads in sentence case, `What if` and
> `Replay in simulator` among them (`dockText`, commit 6a012f36a, L-122).

The tab list is pinned by `packages/devtools-ui/test/state/Tabs.test.ts` and `packages/devtools-ui/test/dock/Shell.test.ts` (eleven tabs,
`Pins` after `Simulator`), the panel by `packages/devtools-ui/test/dock/PinsPanel.test.ts` (the list, the empty card, an
expectation, the commands, the storage states, the focus moves) and `packages/devtools-ui/test/state/PinsView.test.ts` (the layout
as values), the entry points by `packages/devtools-ui/test/dock/Simulator.test.ts` (Pin question and Update pin),
`packages/devtools-ui/test/dock/InspectorViews.test.ts` (the Inspector's Pin question) and `packages/devtools-ui/test/dock/Popover.test.ts`
(the popover's, in the order `Decision`, `Open in inspector`, `Pin question`, `Close`), and the model's commands by
`packages/devtools/test/model/PinSession.test.ts`, `packages/devtools/test/model/DockModel.pins.test.ts` and
`packages/devtools/test/model/PinsText.test.ts`. The dock's end-to-end specs cover the eleven tabs
(`examples/plain-page/e2e/a11y.spec.ts`, `examples/plain-page/e2e/isolation.spec.ts`) and a pin that survives a reload in a real
browser (`examples/effect-ui-newsroom/e2e/dev/policy-work.spec.ts`). Specified in
[ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).

> Superseded 2026-12-15 (CCR-QD-620): "(nine tabs, `Pins` after `Simulator`)" and "The dock's end-to-end specs cover the
> nine tabs". `Tabs.test.ts`, `Shell.test.ts` and `examples/plain-page/e2e/a11y.spec.ts` hold eleven.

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
    readonly left: { readonly noExpectation: number; readonly unresolved: number }; // pins a `Pins` export left out, by cause
    readonly reproduces: boolean; // whether the written question gave the outcome the text asserts
    // how each case reaches its policy, in case order: the island words its policy lines from this and restates no rule
    readonly policies: ReadonlyArray<
      | { readonly _tag: "Embedded" }
      | { readonly _tag: "Declared"; readonly module: string; readonly name: string; readonly hash: string | undefined }
    >;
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
  readonly catalog?: TestExportCatalog | undefined;
  readonly declared?: Readonly<Record<string, Policy>> | undefined; // the host's declared policies: what a named pin resolves through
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

REQUIREMENT: The result MUST be `Exported` or `NotExportable`, and `NotExportable` MUST produce no text. `Withheld` is a withheld
             record or one whose resource cannot be encoded; `ObligationOnly` is a timeline entry that is not a decision;
             `FailedWithoutTrace` is a recorded failure the fixtures cannot give back; `PolicyUnresolved` is a policy that does not
             encode to JSON, or a named pin whose name the declared policies lack, with a catalogue given or without (a named pin
             holds no body, so the export resolves it through `declared`);
             `CatalogNameNotIdentifier` is a catalogue export name that is not one identifier, a reserved word, or one of the
             template's own names (`stand_in_` and digits included). `Pins` MUST export only the pins that have an expectation,
             one `it.effect` each in the order given; `left.noExpectation` MUST count the others and `left.unresolved` the
             asserted pins that gave no case, so nothing is left out silently.

REQUIREMENT: A decision's expectation MUST be its recorded verdict, stated in a comment with its evaluation id, and a recorded
             failure's is "a failure, {tag}". A pin without an expectation MUST NOT be exported by asserting its current badge,
             because that turns an observation into an assertion silently: a single such pin is written as a case that only
             checks its question can be evaluated, and says so. `exportTest` MUST run the written question (stand-ins filled)
             through `simulate` under `Fixtures` with the `deterministic` clock before it answers, and `reproduces` MUST state
             whether that run gave the outcome the text asserts, every case of a `Pins` export. A named pin MUST be resolved through
             `declared` (`policyNamed`) and from there runs like an inline pin: through `simulate`, with `reproduces` stated by that
             run. With a catalogue it is written in the declared form, importing the policy by name with the resolved body's hash
             as a comment; without one it embeds the resolved body as `decisionCase` does (BEH-QD-1001, BEH-QD-1002).
             The `AgreementFeature` union MUST gain `exportTest`, whose runner asserts a reproducing export's question gives
             `evaluate`'s outcome (17 comparisons over the corpus).
```

```typescript
import * as Effect from "effect/Effect";
import { hasRole } from "@qadi/core";
import { ExportSource, ExportedTest, exportTest } from "@qadi/devtools";
import type { Pin } from "@qadi/devtools";

const pin: Pin = {
  id: 1,
  label: "alice · edit · doc-1",
  policy: { _tag: "Inline", policy: hasRole("editor") },
  input: { subject: { id: "alice", roles: ["editor"] }, action: "edit", resource: { id: "doc-1" } },
  expectation: "Allow",
  origin: { _tag: "Simulator" },
};

// One asserted pin is one `it.effect`; the answer says whether the dock's own run gave the asserted outcome.
export const written = exportTest(ExportSource.Pin({ pin })).pipe(
  Effect.map((exported) =>
    ExportedTest.$match(exported, {
      Exported: ({ reproduces }) => (reproduces ? "reproduces" : "skipped"),
      NotExportable: ({ reason }) => reason,
    }),
  ),
);
```

The sources, the refusals, the pins export, the catalogue form and the named pin's resolution are pinned by `packages/devtools/test/model/ExportTest.test.ts` (and its resolver by `packages/devtools/test/model/Catalogue.test.ts`), the
refusal of a `Question` and a `SimulationQuestion` by `packages/devtools/test/model/ExportTest.tst.ts` (each a
`NOT_CALLABLE_PIN_BUDGET` row with its positive twin), and the `exportTest` agreement member by
`packages/devtools/test/agreement/Agreement.test.ts`. Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
---

## BEH-QD-1001: Exported text is an `@effect/vitest` file in house style: the policy through `fromJsonValue` or a declared catalogue, fixtures as fixture builders and fail-closed defaults

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-02 ·
> **Invariant:** [INV-QD-492](../invariants.md#inv-qd-492-exported-test-text-holds-no-cast-non-null-assertion-any-or-hascustom-token-and-every-value-in-it-is-a-literal)

```ts
// the text `exportTest` writes for one case, in outline (the committed goldens under packages/devtools/test/exported/ are the real ones)
// import { describe, expect, it } from "@effect/vitest";
// import * as Effect from "effect/Effect";
// import * as Layer from "effect/Layer";
// import * as TestClock from "effect/testing/TestClock";
// import { currentSubjectLayer, evaluate, evaluationEnvironment, fromJsonValue, isAllowed, makeSubject, mergePorts, ... } from "@qadi/core";
// describe("exported decision", () => {
//   // Recorded outcome: Allow, from evaluation "ev-1".
//   it.effect("Allow for alice, edit", () => Effect.gen(function* () { /* policy, ports, subject, run, assertion */ }));
// });
```

```
REQUIREMENT: The text MUST be an `@effect/vitest` file in house style: `describe`, `expect` and `it` from `@effect/vitest`, `effect/*`
             as namespaces (AGENTS.md section 1), named imports from `@qadi/core`, and each case `it.effect(name, () =>
             Effect.gen(function* () { ... }))`. It MUST contain no `as`, no non-null `!`, no `any`, no `// @ts-` directive, no
             `async` or `await`, and not the token `hasCustom(`.

REQUIREMENT: The policy MUST by default be embedded as a JSON value decoded by core's `fromJsonValue`, so it is the one codec's
             output and a `HasCustom` node appears as data and never as a `hasCustom(` call. When the host names its catalogue
             (`testExport.catalog`) and the policy has a declared name (a logged decision's `policyRef`, or a named pin the declared
             policies resolve), the text MUST import that catalogue and resolve the policy by name
             (`catalog.resolve(catalog.ref("name"))`), so the CI test runs against the live policy; the hash it was exported at
             (a record's own, or `policyHashOf` of the resolved body) MUST be a comment. The module specifier MUST be emitted as a `JSON.stringify` literal and the export name
             MUST match one identifier pattern, else the result is `NotExportable { CatalogNameNotIdentifier }`.

REQUIREMENT: The subject MUST be `currentSubjectLayer(makeSubject({ ... }))` with the question's subject. Each port MUST be the fixture
             builder core publishes for it over the question's data (`attributeResolverFromRecord`,
             `relationshipResolverFromEdges`, `decisionHistoryFromEvents`, `signatureHistoryFromSignatures`), merged with
             `mergePorts`; a port the question holds no data for MUST be its fail-closed default (`AttributeResolverNone`,
             `RelationshipResolverNever`, `DecisionHistoryUnknown`, `SignatureHistoryNone`), and the custom predicate port MUST be
             `CustomPredicateNone`, as `simulate` under `Fixtures` answers them. A recorded failure that one of the five port errors names MUST be written with that port as
             `scriptedPort(<port>Port, () => PortReply.fail("the recorded port failure")).layer`, the failing port having no
             stand-in, and any other recorded failure the fixtures cannot give back (a `MissingResource`, for one) is
             `NotExportable { FailedWithoutTrace }`. The run MUST be core's `evaluate` inside `evaluationEnvironment` with the
             test clock and the `sealed` shadow, so the case is the dock's run written out. The assertion MUST be the
             verdict (`isAllowed`) and, for an allow, its visible fields and obligations, as `expect` calls; a failure is
             asserted as the error's `_tag`. The evaluation id MUST appear in one comment only.

REQUIREMENT: Committed goldens for a closed set of cases (every leaf tag of the corpus, a composite with fields and an obligation, a
             failing port, an erased resource field, a reduced resource field, an unasserted pin, a log row with unseeded grants, a `HasCustom` leaf, the declared-catalogue
             form, a named pin's catalogue form, and an asserted pins suite) MUST be regenerated by a test and compared byte for byte, and MUST compile, run
             and pass every house-style test-scope rule. They are regenerated with
             `QADI_WRITE_GOLDENS=1 pnpm vitest run --project devtools packages/devtools/test/model/ExportTest.golden.test.ts`.
```

The goldens (`packages/devtools/test/exported/*.test.ts`, one per case, with `cases.ts` and `catalog.ts`) are compared by
`packages/devtools/test/model/ExportTest.golden.test.ts`, parsed by `packages/devtools/test/exportedParse.ts`, compiled by `pnpm typecheck`
and run in the devtools suite, which is what makes the text a test that passes. Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
---

## BEH-QD-1002: An erased or unseeded value is a typed placeholder, a case that does not reproduce is written `it.effect.skip`, and every value is a literal

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-02 ·
> **Invariant:** [INV-QD-492](../invariants.md#inv-qd-492-exported-test-text-holds-no-cast-non-null-assertion-any-or-hascustom-token-and-every-value-in-it-is-a-literal), [INV-QD-493](../invariants.md#inv-qd-493-an-export-reads-only-a-timeline-entry-or-a-pin-never-a-question-or-captured-answers-and-an-erased-value-stays-erased)

```ts
// packages/devtools/src/model/ExportTest.ts, public from "@qadi/devtools"
export interface ExportPlaceholder {
  readonly name: string; // `stand_in_1`, `stand_in_2`, ...: one closed prefix and a counter, in the order the text declares them
  readonly path: string; // `resource.{key}` when erased; `subject.roles`, `subject.permissions`, `subject.attributes`, `ports.attributes`, `ports.relationships`, `ports.history` or `ports.signatures` when unseeded
  readonly kind: "Erased" | "Unseeded";
  readonly json: unknown; // the stand-in's value: "" for an erased field, [] or {} for an unseeded one
}
```

```
REQUIREMENT: Every string and value from a record or a pin MUST reach the text only through one emitter (`JSON.stringify`, then the two
             line separators JSON leaves raw escaped, and the key `__proto__` written as a computed key), never interpolated
             into code, a comment or an identifier. Identifiers MUST be synthesised from the closed alphabet `stand_in_` and a
             counter. A comment MUST carry no record value but the evaluation id; the only other free text in comments is the
             dock's own words. A property test MUST feed hostile strings (quotes, backticks, `${`, `*/`, line and paragraph
             separators, `</script>`) through every value position and parse the output with TypeScript's parser (the TypeScript 7
             `unstable/sync` API): the syntax tree MUST hold exactly the template's statements and calls and no `AsExpression`,
             `NonNullExpression`, `TypeAssertion` or `AnyKeyword` node.

REQUIREMENT: A value the sink's redaction erased or reduced (every key of the record's `erased` paths: a nested path kept as a stand-in is no less erased) or a field the replay left unseeded MUST become a
             top-level `const` before the cases, typed with the stand-in's JSON type, with a comment naming the path, why
             (`Erased` or `Unseeded`) and "replace with the real value". A decision whose record calibrates (BEH-QD-1010) MUST be
             written on the seed's input and carry no `Unseeded` placeholder, its erased paths staying `stand_in_{n}`; a decision
             that does not calibrate MUST carry every unseeded stand-in the replay input lacks, and a pin only those its
             `unseeded` names that its input does not hold. The written question, stand-ins filled, runs through `simulate`:
             a case whose run did not give the asserted outcome MUST be written `it.effect.skip` with a comment naming each
             placeholder to fill, so a pasted file never asserts a guess. `reproduces` is false for such a case, and is computed with exactly the comparison the text asserts (an allow's fields and obligations
             as the same members in the same order), never a looser one. A pin with no expectation reproduces only when its question
             ends in a decision: one whose question cannot run (no action, say) is written `it.effect.skip` with that reason, never as
             a running test, and an unasserted case's text binds nothing it does not read. A case with
             no placeholder at all whose expectation does not hold (a named pin run through its resolved policy, say) MUST
             say that instead: its comment states that the dock's own run of that exact question did not give the asserted
             outcome and asks for the expectation to be checked, and never asks for a placeholder there is none of.
```

The hostile-value property is `packages/devtools/test/model/ExportTest.parse.property.test.ts`, the no-leak property (the generative erasing-redaction
test of Phase 120 extended with `exportTest`: no erased value in the text) is `packages/devtools/test/model/ExportTest.noleak.property.test.ts`,
and the placeholders, skips and the catalogue form are `packages/devtools/test/model/ExportTest.test.ts` and the goldens
`packages/devtools/test/exported/erased-resource-field.test.ts`, `packages/devtools/test/exported/reduced-resource-field.test.ts`,
`packages/devtools/test/exported/unasserted-pin.test.ts`, `packages/devtools/test/exported/unseeded-grants.test.ts`,
`packages/devtools/test/exported/catalog-form.test.ts` and `packages/devtools/test/exported/named-pin-catalog-form.test.ts`. Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
---

## BEH-QD-1003: Copy as test and Export pins go through the island's one clipboard module, and the `Test` sub-view shows the exact text

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-02 ·
> **Invariant:** [INV-QD-493](../invariants.md#inv-qd-493-an-export-reads-only-a-timeline-entry-or-a-pin-never-a-question-or-captured-answers-and-an-erased-value-stays-erased)

```ts
// packages/devtools/src/model/ExportTestText.ts, public from "@qadi/devtools"; labels in `dockText.exportTest` ({ tab, copy, select, hide })
// `exportTestText`: lead, blockName, copyResult("Copied" | "Unavailable" | "Refused"), notExportable(source, reason), reason,
// placeholder, placeholdersHeading, reproduces, skipped, preparing, failed(reason), embeddedPolicy, declaredPolicy, leftOut({ noExpectation, unresolved })
// packages/devtools-ui/src/state/InspectorView.ts: `SubView` is "whyNot" | "explanation" | "trace" | "rawJson" | "test"
// packages/devtools-ui/src/state/TestExportSession.ts: the session that runs `exportTest` for one source at a time
```

> Superseded 2026-12-15 (CCR-QD-620): the listing of `exportTestText`'s members left out `failed`, the sentence "The test
> could not be prepared: {reason}" the second requirement quotes; it is `exportTestText`'s
> (`packages/devtools/src/model/ExportTestText.ts`, commit 64aac32bc).

```
REQUIREMENT: "Copy as test" MUST be offered on a pin, on a Log row's Inspector in a fifth sub-view `Test` placed after `Raw JSON`
             (present for every entry, an orphan included, and never the default view), and as "Export pins" in the Pins tab. The
             text MUST go through the island's one clipboard module (`Clipboard.ts`' `copyText`) and answer `Copied`,
             `Unavailable` or `Refused`, each announced in the polite live region, and no file MUST be downloaded.

REQUIREMENT: The text MUST be shown in one selectable preformatted block whose text node is exactly the exported text, with the
             placeholder list above it, the policy-form line, and the reproduces or skipped line. "Select test" MUST select the
             block (`getSelection().selectAllChildren`) and move focus to it, so a page with no Clipboard API can still be copied
             by hand, and "Hide test" MUST close the block and return focus to the button that opened it. While the export is
             prepared the block MUST be replaced by "Preparing the test."; a source that could not be prepared MUST read "The
             test could not be prepared: {reason}". A `NotExportable` source MUST render only its sentence, with no buttons and no
             block. "Copy as test" on a pin whose policy is not resolved MUST be disabled, described by its reason, and the
             pin MUST still open in the Simulator. One export block MUST be open at a time in the Pins tab, and removing a pin
             MUST close its block.

REQUIREMENT: Nothing MUST copy without a user action, the copy MUST happen inside the click, and every sentence MUST be a member of
             `exportTestText` in `@qadi/devtools`. The export session holds the host's catalogue as it stood when the export began,
             so a `configure` naming another catalogue is used by the next export and never rewrites a text already shown, and the
             host option `testExport` supplies it. "Export pins" MUST be disabled with its reason until a pin has an expectation,
             and MUST state how many pins it left out.
```

The sentences are pinned by `packages/devtools/test/model/ExportTestText.test.ts`, the sub-view's place by
`packages/devtools-ui/test/state/InspectorView.test.ts`, the session by `packages/devtools-ui/test/state/TestExportSession.test.ts`, the block by
`packages/devtools-ui/test/dock/TestExportPanel.test.ts`, the Pins tab's two actions by `packages/devtools-ui/test/dock/PinsPanel.test.ts` (Copy as test
and Export pins) and the Inspector's by `packages/devtools-ui/test/dock/InspectorViews.test.ts`; the real-browser case (a pin's export with its catalogue
text) is `examples/effect-ui-newsroom/e2e/dev/policy-work.spec.ts`. Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
---

## BEH-QD-1004: `policyDiff` lists widenings, narrowings and failures apart, from paired evaluations through `simulate`

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-03 ·
> **Invariant:** [INV-QD-494](../invariants.md#inv-qd-494-only-an-evaluated-witness-claims-a-widening-and-without-the-remedies-grant-no-strengthened-question-is-evaluated), [INV-QD-491](../invariants.md#inv-qd-491-pins-the-diff-and-replay-evaluate-only-through-simulate-under-fixtures-no-host-port-is-reached-and-no-sink-or-cache-is-written)

```ts
// packages/devtools/src/model/PolicyDiff.ts, public from "@qadi/devtools"
export type PolicyDiff = Data.TaggedEnum<{
  Identical: {}; // the two policies are `Equal`: nothing runs
  Diffed: {
    readonly widenings: ReadonlyArray<DiffRow>;
    readonly narrowings: ReadonlyArray<DiffRow>;
    readonly failures: ReadonlyArray<DiffFailure>;
    readonly allowedWhereLoadedFailed: number; // failures where the draft allows and the loaded policy failed
    readonly structural: ReadonlyArray<StructuralChange>;
    readonly limits: ReadonlyArray<DiffLimit>;
    readonly evaluated: number; // questions evaluated, each under both policies
  };
}>;
export const policyDiff: (
  loaded: Policy,
  draft: Policy,
  questions: ReadonlyArray<DiffQuestion>,
  options?: PolicyDiffOptions, // { chunk?, frame?, progress?, onPair?, limits? }: no source and no clock, so a live source is refused by type
) => Effect.Effect<PolicyDiff>;
// packages/devtools/src/model/OutcomeChange.ts, package-private: the change classes the timeline diff and this diff share
// (`changesOf`, `changeOf`, `ClassChange`, `sameObligations`, `canonical`, `diffVerdictOfOutcome`); `ChangeKind` is "verdict" | "visibleFields" | "obligations"
```

> Superseded 2026-12-15 (CCR-QD-620): the options were listed as `{ chunk?, frame?, progress?, limits? }`.
> `PolicyDiffOptions` (`packages/devtools/src/model/PolicyDiff.ts`) also takes `onPair`, told each question's pair as it
> finishes, so a stop keeps the pairs that finished (BEH-QD-1009, commit bd1b97859).

```
REQUIREMENT: `policyDiff` MUST run both policies through `simulate` (`Fixtures`, the `deterministic` clock) on every question of a
             stated set and classify each pair with the timeline diff's change classes, shared through `OutcomeChange.ts` and not
             restated. A row MUST be one class (`kind`: "verdict", "visibleFields" or "obligations") and one branch. It MUST be a
             widening when the loaded outcome is `Deny` and the draft's `Allow`, or both allow and the draft's visible fields
             are not covered by the loaded ones (core's `FieldLattice`), or both allow and the draft drops an obligation the
             loaded allow carried. A narrowing MUST be the mirror of each. Incomparable field sets, and a swapped duty, MUST be
             listed in both lists.

REQUIREMENT: A pair where either side failed and the other did not, or both failed with different `_tag`s, MUST be listed under
             `failures`, a third list (two failures of one tag are no change). An `Allow` where the loaded policy failed MUST be
             listed there and counted in `allowedWhereLoadedFailed`, shown in the widenings' header as "allowed where the loaded
             policy failed", and MUST NOT be folded into a denial. Identical policies MUST answer `Identical` and run nothing.
             Rows MUST be ordered by numeric path (`$.2` before `$.10`), then class, then origin (Simulator, Pin, Recorded,
             Weakening, Synthesised).

REQUIREMENT: Before any run `policyDiffPlan(questions)` (one parameter) MUST state the plan ("N questions, 2N evaluations, no I/O",
             with `candidates`, `evaluations`, `omitted` and `causesIO: false`). The `AgreementFeature` union MUST gain
             `policyDiff`, whose runner re-evaluates every witness with `evaluate` and finds the classification (34 comparisons).
             Two property tests MUST be stated with what they prove, each a seeded `FastCheck.sample` inside one `it.effect` that
             names its counterexample rather than shrinking it: P1, that every pair (question, weakening of it) in the base set
             on which `evaluate` finds a verdict widening is reported with that subject, the `Edits` sweep being the oracle; and
             P2, that every single-step policy weakening (drop a part of an `allOf`, add a part to an `anyOf`, replace a role or
             permission name with one the base input holds, widen or remove a `fields` restriction, drop an obligation, remove a
             `Not` around a denied leaf, add a `Permit` row ahead of a `Deny` row) is reported with the remedies grant, verified
             by `evaluate`, a weakening whose witness `remedyEdits` reports as unsynthesisable being excluded only when the
             result's limits name it, and the test asserting that naming. The field and duty classes are covered by P2's
             `WidenFields` and `DropObligation` weakenings and by the classes test, P1 covering verdict widenings only.
```

The classification and the failure pairs are pinned by `packages/devtools/test/model/PolicyDiff.test.ts` and
`packages/devtools/test/model/PolicyDiff.classes.test.ts` (the field and duty classes, both-lists cases), the shared classes by
`packages/devtools/test/model/OutcomeChange.test.ts`, the properties by `packages/devtools/test/model/PolicyDiff.property.test.ts`
(with `packages/devtools/test/agreement/arbitraries.ts`), the agreement member by `packages/devtools/test/agreement/Agreement.test.ts`, and the sealed
run (a real sink and cache and a counting port layer in scope) by `packages/devtools/test/model/PolicyDiff.sealed.test.ts`. Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
---

## BEH-QD-1005: The diff's questions are the known ones and their weakenings, and strengthened questions exist only with the remedies grant

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-03 ·
> **Invariant:** [INV-QD-494](../invariants.md#inv-qd-494-only-an-evaluated-witness-claims-a-widening-and-without-the-remedies-grant-no-strengthened-question-is-evaluated), [INV-QD-485](../invariants.md#inv-qd-485-without-an-exact-remedies-grant-no-remedy-text-section-or-control-is-in-the-dock-and-the-remedy-runner-is-never-called)

```ts
// packages/devtools/src/model/PolicyDiff.ts, public from "@qadi/devtools"
export type DiffQuestion =
  | { readonly from: "Pin" | "Simulator" | "Recorded"; readonly input: SimulationInput; readonly subjectId: string }
  | { readonly from: "Weakening"; readonly of: KnownOrigin; readonly edit: string; readonly input: SimulationInput; readonly subjectId: string }
  | { readonly from: "Synthesised"; readonly grants: ReadonlyArray<string>; readonly of: KnownOrigin | undefined; readonly input: SimulationInput; readonly subjectId: string };
export interface PolicyDiffPlan {
  readonly candidates: number; // at most DIFF_QUESTION_BOUND
  readonly evaluations: number; // twice the candidates
  readonly omitted: number; // questions beyond the bound, not run
  readonly causesIO: false;
}
export const policyDiffPlan: (questions: ReadonlyArray<DiffQuestion>) => PolicyDiffPlan;
// packages/devtools/src/model/DiffQuestions.ts, package-private: `diffQuestions({ simulator, pins, records, loaded, draft, grant, seedOf? })`
// answers { questions, limits }; `seedOf(record)` is the input the record's calibrated seed gave, when it has landed;
// DIFF_QUESTION_BOUND = 500 is exported for tests only
```

```
REQUIREMENT: The base questions MUST be, in this order, the Simulator's current question, every pin's question, and the questions
             replayed from the timeline's decisions of the loaded policy; a question whose input equals an earlier one is dropped,
             so the first origin wins. A recorded question MUST be built on the record's calibrated seed (`seedOf`, from `replaySeed`,
             BEH-QD-1010), and every question derived from it (its weakenings and its strengthenings) MUST be built from that same
             input, so a subject the seed shows holding a role is never strengthened as if it held nothing. A record whose seed does
             not calibrate (the source cannot reproduce it, or its seed has not landed) is NOT a recorded question and MUST NOT be
             named as the recorded subject: only behind the grant it is asked as a `Synthesised` question with `grants: []` and
             `of: "Recorded"`, on `replayInput(entry).input` (the record's subject id, action and resource), and it is built on no
             weakening; its action and resource are asked of the empty subject as any known question's are. `policyDiff` runs
             `input` exactly as given and seeds nothing, so a row's witness is the question that was built and run. Their
             weakenings, `singleEdits(base)`, MUST be added for each (`from: "Weakening"`, with `of` the origin of the question
             weakened and `edit` the label of the grant it drops), because they reveal nothing the viewer does not hold, and a
             weakening that changes nothing is dropped.

REQUIREMENT: Strengthened questions MUST exist only with the remedies grant. The builder takes the `Granted` member of the grant as
             its first parameter and is called only from the branch that matched it; without it `remedyEdits` is never called, the
             limits say so (`StrengtheningWithheld`), and a viewer without the grant sees no synthesised subject anywhere and
             no placeholder for the withheld rows. With it, `remedyEdits(draft, base)` and `remedyEdits(loaded, base)` MUST be
             composed as Phase 124 composes them, one question per remedy plus one combined fix per sweep, from each base question
             and from an empty subject (id `synthesised`) with each observed action and resource; each carries `grants`, the edit
             labels ("with role contractor"), and `of`, the origin of the base question it was built on (`undefined` for one built
             on the empty subject, which names nobody). A strengthening built from the loaded policy is a recipe for access, which the
             remedies permission governs.

REQUIREMENT: The candidate questions MUST be bounded by `DIFF_QUESTION_BOUND` (500), keeping the first 500 in the order given,
             stated before the run, with `omitted` counted and the `ModelBounds` row `policyDiff` (a `Ring` of `DIFF_QUESTION_BOUND` over the candidate questions) stating the bound. The run
             MUST be sequential, chunked at the model's injected frame, and cancellable (BEH-QD-1014).
```

The question set is pinned by `packages/devtools/test/model/DiffQuestions.test.ts` (the order, the dedupe, the grant gate, the bound),
the seeded derived questions by `packages/devtools/test/model/ReplaySeedUpgrade.test.ts`, the session's seed cache by
`packages/devtools/test/model/PolicyDiffSession.test.ts`,
the strengthenings' source path by `packages/devtools/test/model/RemediesPath.test.ts`, and the grant at the island by
`packages/devtools-ui/test/dock/DiffGrant.test.ts` (an in-process dock reads `Granted`; a URL dock whose remedies route answers 403 reads
`NotGranted`, builds no strengthening and shows the withheld limit). Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
---

## BEH-QD-1006: Each widening names the subjects it reaches, known or synthesised, with one witness showing both outcomes

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-03 ·
> **Invariant:** [INV-QD-494](../invariants.md#inv-qd-494-only-an-evaluated-witness-claims-a-widening-and-without-the-remedies-grant-no-strengthened-question-is-evaluated)

```ts
// packages/devtools/src/model/PolicyDiff.ts, public from "@qadi/devtools"
export type KnownOrigin = "Pin" | "Simulator" | "Recorded"; // package-private, as `PolicyDiffOptions` is
export type AffectedSubject = Data.TaggedEnum<{
  Known: { readonly subjectId: string; readonly from: KnownOrigin; readonly edit?: string }; // `edit`: the grant a weakening drops
  Synthesised: { readonly grants: ReadonlyArray<string>; readonly subjectId?: string }; // "any subject holding role contractor", or "omar with role contractor" on a known subject
}>;
export type DiffRow = Row; // a module-private class: a row is built only from two outcomes `simulate` returned
// Row: kind: ChangeKind; path: string (the branch); witness: DiffQuestion; loaded: EvaluationOutcome; draft: EvaluationOutcome; affected: ReadonlyArray<AffectedSubject>
export interface DiffFailure {
  readonly question: DiffQuestion;
  readonly loaded: EvaluationOutcome;
  readonly draft: EvaluationOutcome;
}
```

```
REQUIREMENT: Widenings MUST be grouped by the draft branch that newly allows, as the draft's trace names it (the path of the first
             allowing branch of an `Any`, the first allowing `Permit` row, a name or a duty, read through `inspect` and its
             node kinds and so with no policy-walk identifier), so one row is one way in; a row's subjects and witness follow
             origin order. Each row MUST list the subjects it reaches: `Known { subjectId, from }` for every base question,
             `Known { subjectId, from, edit }` for a weakening of one (the subject WITHOUT the grant it dropped, never the base
             subject itself), and `Synthesised { grants }` described by the edit labels for a strengthened witness, with the
             `subjectId` it was built on when it was built on a known subject (a `Synthesised` can appear in a narrowing too).
             Known subjects MUST come first, in origin order. Narrowings MUST be grouped the same way under the loaded policy's
             trace.

REQUIREMENT: A question MUST be named by one phrase (`policyDiffText.subject`), and the witness line, the failure rows and the affected
             line MUST all use it: the subject's id for a pin, Simulator or recorded question; `{id} without {grant}` for a
             weakening (`omar without role editor`); `{id} with {grants}` for a synthesised question built on a known subject
             (`omar with role reader`); `{id}, holding nothing the record could show` for a record's question with no calibrated
             seed (`Synthesised` with no grants); and `any subject holding {grants}` for one built on the empty subject. A row MUST NOT
             name a subject its question did not ask about, so a weakened or strengthened question is never read as its base
             subject. The affected line adds where a known subject came from: `omar without role editor (pin)`.

REQUIREMENT: Each row MUST keep one witness with both outcomes, the two `EvaluationOutcome`s `simulate` returned, so the view opens
             both explanations side by side, each over the trace `simulate` returned. After eight subjects the list MUST say "and
             {n} more" and disclose the rest.
```

The grouping, the order of subjects and the witnesses are pinned by `packages/devtools/test/model/PolicyDiff.test.ts` and
`packages/devtools/test/model/PolicyDiff.classes.test.ts`, the words ("Reaches ..., and {n} more") by
`packages/devtools/test/model/PolicyDiffText.test.ts`, the witness's phrase in the view by `packages/devtools-ui/test/state/DiffView.test.ts`, and the disclosures by `packages/devtools-ui/test/dock/DiffPanel.test.ts`. Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
---

## BEH-QD-1007: A diff's limits are a closed list that is always shown, and no word of the dock says no new access

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-03 ·
> **Invariant:** [INV-QD-494](../invariants.md#inv-qd-494-only-an-evaluated-witness-claims-a-widening-and-without-the-remedies-grant-no-strengthened-question-is-evaluated)

```ts
// packages/devtools/src/model/PolicyDiff.ts, public from "@qadi/devtools"
export type DiffLimit = Data.TaggedEnum<{
  QuestionsOnly: { readonly evaluated: number; readonly candidates: number }; // on every Diffed
  Omitted: { readonly omitted: number; readonly bound: number };
  StrengtheningWithheld: {}; // no remedies grant
  Unsynthesisable: { readonly skipped: ReadonlyArray<SkippedRemedy> }; // SkippedRemedy: { requirement, reason }
  CustomAnsweredByDefault: {};
  ClockFixed: {}; // on every Diffed
  NoBase: {};
}>;
// packages/devtools/src/model/PolicyDiffText.ts: `policyDiffText`
```

```
REQUIREMENT: `Diffed.limits` MUST be the closed `DiffLimit` list, always carrying `QuestionsOnly` and `ClockFixed`, in the order
             `QuestionsOnly`, `Omitted`, `StrengtheningWithheld` or `Unsynthesisable`, `NoBase`, `CustomAnsweredByDefault`,
             `ClockFixed`, and the view MUST show every limit whenever any result is shown, never collapsed. `Omitted` and
             `StrengtheningWithheld` MUST be toned as a warning because they shrink what was looked at. `CustomAnsweredByDefault`
             MUST be present when a `HasCustom` leaf answered its fail-closed default under fixtures, and `NoBase` when no known
             question asked about the policy, which `policyDiff` derives from the questions that ran (`diffQuestions` never sets it).
             `Unsynthesisable` MUST name each skipped remedy and its reason.

REQUIREMENT: An empty widening list MUST read "No widening found among N questions", with the limits under it, and MUST append
             "{n} narrowings." when there are any, because a diff with no widening still has a finding in its narrowings. The phrase "no new
             access" MUST appear nowhere in the dock's words, and a test over `policyDiffText` MUST pin that. A new limit MUST be
             a full-union edit.
```

The limits and their order are pinned by `packages/devtools/test/model/PolicyDiff.test.ts` and `packages/devtools/test/model/DiffQuestions.test.ts`, the
sentences (including the absence of "no new access") by `packages/devtools/test/model/PolicyDiffText.test.ts`, and the tones by
`packages/devtools-ui/test/state/DiffView.test.ts`. Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
---

## BEH-QD-1008: Structural changes are listed as changed nodes, carry no verdict and cannot be built into a widening

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-03 ·
> **Invariant:** [INV-QD-494](../invariants.md#inv-qd-494-only-an-evaluated-witness-claims-a-widening-and-without-the-remedies-grant-no-strengthened-question-is-evaluated), [INV-QD-486](../invariants.md#inv-qd-486-every-verdict-and-re-run-in-qadidevtools-and-qadidevtools-ui-comes-from-cores-evaluate-through-simulate)

```ts
// packages/devtools/src/model/PolicyDiff.ts, public from "@qadi/devtools"
export interface StructuralChange {
  readonly path: string;
  readonly change: "Added" | "Removed" | "Changed";
}
```

```
REQUIREMENT: `structural` MUST list the nodes that differ between the two policies' trees, aligned by path and read through
             core's explanation folds, so no identifier `POLICY_WALK_BUDGET` counts is added. A one-sided node MUST be
             `Added` or `Removed` only when its parent is on both sides, so a subtree is one entry at its root, and a condition
             table row's effect is part of its condition node's words. A `StructuralChange` MUST have no verdict and no node
             words in its type, only a path and a change; its sentences MUST say "changed node", "added node" and "removed node"
             and never "widening", and the view MUST state that changed nodes describe the text of the two policies and are
             not verdicts. The list MUST be collapsed by default.

REQUIREMENT: A `DiffRow` that claims a widening MUST be buildable only from two `EvaluationOutcome`s that `simulate` returned, in
             the runner's module (the row class is module-private), so a structural difference cannot be presented as one.
```

The alignment is pinned by `packages/devtools/test/model/PolicyDiff.structural.test.ts`, the sealed row by
`packages/devtools/test/model/PolicyDiff.sealed.test.ts`, the words by `packages/devtools/test/model/PolicyDiffText.test.ts`, and the collapsed list by
`packages/devtools-ui/test/dock/DiffPanel.test.ts`. Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
---

## BEH-QD-1009: The `Diff` view of the Policies tab shows the plan, the run, the three lists, the changed nodes and the limits

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-03 ·
> **Invariant:** [INV-QD-494](../invariants.md#inv-qd-494-only-an-evaluated-witness-claims-a-widening-and-without-the-remedies-grant-no-strengthened-question-is-evaluated)

```ts
// packages/devtools/src/model/PolicyDiffSession.ts, public from "@qadi/devtools"; `DockModel.policyDiff` is one
export type DiffBase = Data.TaggedEnum<{
  Draft: { readonly name: string | undefined; readonly hash: string | undefined; readonly how: DraftOrigin }; // "Pasted" | "Simplified"
  Revisions: { readonly name: string; readonly older: string; readonly newer: string; readonly earlier: ReadonlyArray<string> };
}>;
export type PolicyDiffState = Data.TaggedEnum<{
  Unavailable: {}; // no draft and no second revision
  Identical: { readonly base: DiffBase };
  Planned: { readonly base: DiffBase; readonly plan: PolicyDiffPlan; readonly questions: QuestionSources };
  Running: { readonly base: DiffBase; readonly plan: PolicyDiffPlan; readonly done: number; readonly total: number };
  Cancelled: { readonly base: DiffBase; readonly partial: DiffResult | undefined; readonly done: number; readonly total: number; readonly stale: number };
  Done: { readonly base: DiffBase; readonly diff: DiffResult; readonly stale: number }; // stale: how many questions changed since the run started
  RunFailed: { readonly base: DiffBase; readonly error: string }; // error is "Defect"
}>;
export interface PolicyDiffSession extends ReadableStore<PolicyDiffState> {
  readonly run: () => void;
  readonly stop: () => void;
  readonly compareWith: (hash: string) => void; // an earlier revision of the same name
  readonly policies: () => { readonly loaded: Policy; readonly draft: Policy } | undefined;
}
// packages/devtools/src/model/ExplorerSession.ts: `ExplorerView` is "Tree" | "Json" | "Diff"; `Showing` carries `diffAvailable`
// packages/devtools/src/model/PolicyDiffText.ts: `policyDiffText` (and `cancelledAnnouncement`: "Diff cancelled. The lists are partial.", and `stale(changed)`)
```

```
REQUIREMENT: `ExplorerView` MUST gain `"Diff"`, shown as a `Tree | JSON | Diff` segment, `Diff` available only while the explorer
             holds a draft or the catalogue holds a second revision of the policy (`diffAvailable`; then the older is the loaded
             one, chosen with "Compare with", which reads `DiffBase.Revisions.earlier`). Only a catalogue-declared or labelled root
             can have two revisions. An earlier revision MUST be the one first seen earlier this session (`PolicySighting.firstAt`,
             the least `at` among the records that decided it), never the one that decided less recently, so two revisions that
             decide alternately keep their order and a widening is never listed as a narrowing; a declared revision no record has
             decided has no first sighting and is the newest. While it is unavailable the segment MUST carry its reason in words, beside the segment and as
             its description, followed by a second description that says how to make it available (`dockText.diff.unavailable.remedy`). When a draft is dropped while `Diff` is shown, the model MUST return the view to `Tree`, and
             `Diff` does nothing while `diffAvailable` is false.

REQUIREMENT: The view MUST read, top to bottom: the base line, the plan sentence before the run and never after, `Run the diff`, the
             summary, the Widenings, Narrowings and Failures lists with counts and a "partial" tag when cancelled, the changed
             nodes, and the limits. Opened, a row's disclosure MUST show the loaded and the draft explanation side by side, each
             over the trace `simulate` returned. One run MUST be in flight; a cancelled run MUST say its lists are partial, and a failed
             run MUST say so, change nothing and leave the button to run again. `policyDiff` MUST tell the session each question's
             pair as it finishes, so Stop classifies the pairs that finished at once, with no second run, through the one
             `diffOfPairs` a finished run reads its pairs with: `Cancelled.partial` is set with the counts whenever a pair had
             finished, and is absent (counts, no list, never empty lists) only when none had. A second Stop changes nothing.

REQUIREMENT: A change of the draft, the base, the revision chosen or the remedies grant while results are shown MUST return the session
             to its planned state and discard the results, interrupting a running run. A change of the questions' own inputs (the
             Simulator's question, the pins, the timeline's records) MUST keep a finished result, which still states the questions
             it ran, and mark `Done` and `Cancelled` `stale` with how many questions changed since the run started (the larger of
             the questions gone and the questions new, compared by what they ask; zero while the result still answers every question
             asked now), so the view can offer a re-run in place of dropping what was measured: the view MUST show one line
             (`policyDiffText.stale`: "{n} questions changed since this ran. Run the diff again to read the current ones.") for a
             `Done` or `Cancelled` result with `stale` above zero, keep `Run the diff` enabled and re-run nothing by itself. The session MUST build its plan only
             when its state is read or listened to, never on a timeline tick alone, and `ModelBounds` MUST read its occupancy
             without forcing one: the held result or run's questions, else the plan built for the inputs as they stand, and none once an
             input has moved since (never a count the inputs have left behind). Focus MUST move to the summary when a run completes
             from a press in the panel. The end of a run a press started MUST be announced once in the polite region, by the dock's
             shell and not by the panel, so a run that ends after the viewer left the `Diff` view, the tab or the dock is still
             announced and a run a host started announces nothing: a finished run says its summary, a cancelled one "Diff cancelled.
             The lists are partial.", a failed one its failure. Every sentence MUST be a member of `policyDiffText` or
             `dockText.diff`; the island paints them.

REQUIREMENT: The session MUST own the recorded questions' seeds: `replaySeed` is an effect, so it forks one per decision of the loaded
             policy into a fiber set of its own, in chunks the model's injected frame paces (the diff's chunk), keeps each answer by the
             record (a calibrated input, or none), and recomputes the stated plan once the last pending seed has landed (a seed
             generation is part of the plan's cache key), so the plan always states the questions that will run. A run started before a seed lands asks that record on the replay's input,
             and its witnesses are exactly the questions built.
```

> Superseded 2026-12-16 (CCR-QD-629): "While it is unavailable the segment MUST carry its reason in words, beside the segment and as its
> description." The segment is now described by two spans, the reason beside it and then how to make `Diff` available
> (`dockText.diff.unavailable.remedy`), because the reason alone said why and not what to do.

```typescript
import * as Effect from "effect/Effect";
import { anyOf, hasRole } from "@qadi/core";
import { PolicyDiff, policyDiff, policyDiffPlan, policyDiffText } from "@qadi/devtools";
import type { DiffQuestion } from "@qadi/devtools";

// The loaded policy lets admins in; the draft adds editors. One known question: alice, an editor, editing.
const loaded = hasRole("admin");
const draft = anyOf([hasRole("admin"), hasRole("editor")]);
const questions: ReadonlyArray<DiffQuestion> = [
  { from: "Simulator", subjectId: "alice", input: { subject: { id: "alice", roles: ["editor"] }, action: "edit" } },
];

// What the panel says before the run: the cost, and that nothing reaches a host's stores.
export const beforeRun = policyDiffText.plan(policyDiffPlan(questions));

// After it, from the closed result alone: alice is let in by the draft and not by the loaded policy.
export const afterRun = policyDiff(loaded, draft, questions).pipe(
  Effect.map((diff) =>
    PolicyDiff.$match(diff, {
      Identical: () => policyDiffText.identical,
      Diffed: ({ widenings, narrowings, failures, evaluated }) =>
        policyDiffText.summary({ widenings: widenings.length, narrowings: narrowings.length, failures: failures.length, evaluated }),
    }),
  ),
);
```

The session is pinned by `packages/devtools/test/model/PolicyDiffSession.test.ts` and `packages/devtools/test/model/DockModel.diff.test.ts`, the chunking by
`packages/devtools/test/model/ChunkedRun.test.ts`, the explorer's view by `packages/devtools/test/model/ExplorerSession.test.ts`, the layout by
`packages/devtools-ui/test/state/DiffView.test.ts`, the panel by `packages/devtools-ui/test/dock/DiffPanel.test.ts` and
`packages/devtools-ui/test/ported/PolicyExplorer.test.ts` (the segment), and the toolbar's one-line height in a real browser by
`examples/plain-page/e2e/policies-toolbar.spec.ts`. Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
---

## BEH-QD-1010: The replay source seeds a record from its recorded leaf verdicts and refuses a record it cannot honestly seed

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-04 ·
> **Invariant:** [INV-QD-495](../invariants.md#inv-qd-495-a-replay-answers-same-or-changed-only-for-a-calibrated-record-whose-draft-consulted-only-recorded-or-record-determined-leaves-and-its-summary-always-shows-x-of-y-the-window-and-the-drops), [INV-QD-491](../invariants.md#inv-qd-491-pins-the-diff-and-replay-evaluate-only-through-simulate-under-fixtures-no-host-port-is-reached-and-no-sink-or-cache-is-written)

```ts
// packages/devtools/src/model/ReplaySeed.ts, public from "@qadi/devtools"
export type ReplaySeed = Data.TaggedEnum<{
  Calibrated: { readonly input: SimulationInput; readonly recorded: Decided; readonly entry: TimelineDecision };
  Unreplayable: { readonly reason: UnreplayableReason };
}>;
export type UnreplayableReason = Data.TaggedEnum<{
  Withheld: {};
  RecordedFailure: {};
  Erased: {};
  DoesNotReproduce: {};
  UnrecordedLeaf: { readonly count: number }; // only a draft run can add it (BEH-QD-1011)
}>;
export const replaySeed: (entry: TimelineDecision) => Effect.Effect<ReplaySeed>; // narrow a TimelineEntry on its _tag first
// package-private: CalibratedSeed, REPLAY_OPTIONS (Fixtures and the deterministic clock), leavesWhere, recordedLeavesOf
```

```
REQUIREMENT: The replay source MUST seed a `Decided` record with policy P, trace T, action and resource in two steps: a base seed
             (the record's subject id, action and resource, with no roles, permissions, attributes or fixture rows), then, for every
             leaf of P whose node in T is `Allowed`, the edit `remedyEdits` builds for that requirement (found by its path,
             `remediesByPath`) composed onto the seed. A `Denied` or `NeverResolved` leaf MUST get no edit, and a requirement
             with no edit (unsynthesisable, a custom predicate, a leaf under `Not` or a deny row) MUST leave the seed short,
             calibration then deciding.

REQUIREMENT: A `Withheld` record (`Withheld`), a recorded failure (`RecordedFailure`), and a record whose redaction erased any of
             the input (`Erased`, an erased resource field or an erased subject id) MUST be refused before any run, so such a
             record costs no evaluation. A record whose seed was run is `Calibrated` only when `simulate(P, seed)` under
             `Fixtures` and the `deterministic` clock gives a trace whose `diffTraces` against the recorded one is empty and whose
             change classes agree, and a run that fails is not a reproduction; otherwise it MUST be `Unreplayable { DoesNotReproduce
             }`. The source MUST add no policy walk of its own (it counts none for `POLICY_WALK_BUDGET`): the requirement
             enumeration stays in `Remedies.ts`, which gained the requirement's path, and every verdict MUST be a return of
             `simulate`.

REQUIREMENT: The source shipped as the spike measured it, by the owner's decision ([ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md), "Owner decision"), though the spike's
             verdict read `stops`: a recorded decision cannot say that a port answered nothing, so every denied `HasRelationship`
             or `HasActed` record and every `HasNotActed` record does not reproduce and MUST read `DoesNotReproduce`; an `Allowed` `HasRelationship` or `HasActed` record reproduces and is
             answered. No tag dispatch forces those records unreplayable, and none MUST be added: the reason is the measurement's.
             Once the source landed, a pin or an export made from a Log row MUST use `replaySeed(entry)` when the record
             calibrates and `replayInput` otherwise (BEH-QD-994, BEH-QD-1002), and the diff's recorded questions, and every question
             derived from them, MUST be built on seeded inputs; a record that does not calibrate is asked only as the unnamed
             synthesised question BEH-QD-1005 states, never as the recorded subject.
```

The refusals, the calibration and the measured reach are pinned by `packages/devtools/test/model/ReplaySeed.test.ts`, the pin that is
created at once and upgraded under its id when the seed calibrates by `packages/devtools/test/model/ReplaySeedUpgrade.test.ts`, and the
requirement path by `packages/devtools/test/model/RemediesPath.test.ts`; the replay fixtures are `packages/devtools/test/replayFixtures.ts`.
Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
---

## BEH-QD-1011: Replay calibrates every record first and runs the draft only on records whose seed reproduces the recorded decision

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-04 ·
> **Invariant:** [INV-QD-495](../invariants.md#inv-qd-495-a-replay-answers-same-or-changed-only-for-a-calibrated-record-whose-draft-consulted-only-recorded-or-record-determined-leaves-and-its-summary-always-shows-x-of-y-the-window-and-the-drops)

```ts
// packages/devtools/src/model/ImpactReplay.ts, public from "@qadi/devtools"
export interface ReplayBase {
  readonly policy: Policy;
  readonly declared?: Readonly<Record<string, Policy>> | undefined; // the catalogue's declared policies, which name the base
}
export interface ImpactReplayPlan {
  readonly name: string; // the declared name, else the policy's label: a display string, never an identity
  readonly hash: string | undefined;
  readonly records: number; // Y: the timeline's decisions of the base revision now
  readonly otherRevisions: number; // counted and named, not replayed
  readonly maxEvaluations: number; // at most twice Y
  readonly causesIO: false;
  readonly entries: ReadonlyArray<TimelineDecision>; // the Y decisions
}
export const impactReplayPlan: (base: ReplayBase, entries: ReadonlyArray<TimelineEntry>) => ImpactReplayPlan;
export const impactReplay: (draft: Policy, plan: ImpactReplayPlan, options?: ImpactReplayOptions) => Effect.Effect<ImpactReplayReport>;
// ImpactReplayOptions: { chunk?, frame?, progress?: (pass: ReplayPass, done, total) => void }; ReplayPass is "Calibration" | "Replay"
```

```
REQUIREMENT: Calibration MUST run first, as its own pass: pass one seeds and calibrates every record in Y (`replaySeed`), chunked, and
             the view MUST show "{x} of {y} reproduce" before any draft runs; pass two MUST run the draft over the calibrated
             records only. A record that does not reproduce MUST be `Unreplayable { DoesNotReproduce }` (or the refusal
             `replaySeed` gave). An interrupted run yields no report, and an interruption in pass one runs no draft.

REQUIREMENT: Y MUST be the timeline's decision records whose policy has the base's hash (`policyHashOf`; `Equal` when either has no
             hash). Records of the same name under another hash MUST be counted in `otherRevisions` and named, not replayed, so a
             flip is the draft's and not an earlier deploy's; obligation records and orphans are not decisions and are in
             neither count. `otherRevisions` is zero for an unnamed policy.

REQUIREMENT: The draft run `simulate(D, seed)` under `Fixtures` MUST consult only leaves the recorded trace evaluated, `HasAction` leaves,
             and `HasResourceAttribute` leaves (the record's resource is kept whole, since an erased one was refused): a leaf the
             draft evaluated that the record never answered MUST make the record `Unreplayable { UnrecordedLeaf { count } }`,
             because its answer under the seed would be a guess.
```

The plan, the two passes and the draft rule are pinned by `packages/devtools/test/model/ImpactReplay.test.ts`, the sealed run (a real
sink and cache and a counting port layer) by `packages/devtools/test/model/ImpactReplay.sealed.test.ts`, and the model's `impactReplay` store by
`packages/devtools/test/model/DockModel.replay.test.ts`. Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
---

## BEH-QD-1012: A replay answers `Same`, `Changed`, `Unreplayable` or `Failed` for each record, and a failure is never a denial

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-04 ·
> **Invariant:** [INV-QD-495](../invariants.md#inv-qd-495-a-replay-answers-same-or-changed-only-for-a-calibrated-record-whose-draft-consulted-only-recorded-or-record-determined-leaves-and-its-summary-always-shows-x-of-y-the-window-and-the-drops)

```ts
// packages/devtools/src/model/ImpactReplay.ts, public from "@qadi/devtools"
export type ReplayResult = Data.TaggedEnum<{
  Same: { readonly evaluationId: string };
  Changed: { readonly evaluationId: string; readonly kind: ChangeKind; readonly before: Decided; readonly after: Decided };
  Unreplayable: { readonly evaluationId: string; readonly reason: UnreplayableReason };
  Failed: { readonly evaluationId: string; readonly error: EvaluationError };
}>;
// package-private: replayAgainst(calibrated, draft), one draft against one calibrated record
```

```
REQUIREMENT: Each record MUST get exactly one `ReplayResult`, carrying its evaluation id, and `UnreplayableReason` MUST be closed (a
             new reason is a full-union edit). `Same` and `Changed` MUST be answered only for a calibrated record whose draft run
             consulted only recorded or record-determined leaves (BEH-QD-1011); `Changed` MUST classify by the first of the
             timeline diff's change classes in which the two outcomes differ, with `before` and `after` the two `Decided`
             values. A `Failed` result, whose `error` is the `EvaluationError`, MUST be neither `Same` nor a denial, and the view
             MUST say "a failure is not a denial".

REQUIREMENT: The list MUST hold `Changed` rows only (`flips`), in record order, each opening the recorded explanation and the draft's
             side by side, bounded by `REPLAY_FLIP_BOUND` (200) with `omittedFlips` stated; the counts MUST stay exact.
             `Unreplayable` MUST be counted by reason, in a fixed reason order and with a reason no record had absent, and
             `Failed` counted, each with a disclosure of evaluation ids. The `AgreementFeature` union MUST gain `impactReplay`,
             whose runner is the spike's S1 comparison over the corpus, kept as a permanent test (22 comparisons: 4 `Same`, 18
             `Changed`), and no answer MUST differ from `evaluate`'s.
```

The answers are pinned by `packages/devtools/test/model/ImpactReplay.test.ts` and the agreement member by `packages/devtools/test/agreement/Agreement.test.ts`
(`packages/devtools/test/agreement/runners.ts`); the list and its disclosures by `packages/devtools-ui/test/dock/ReplaySection.test.ts` and
`packages/devtools-ui/test/state/ReplayView.test.ts`. Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
---

## BEH-QD-1013: A replay's summary always shows replayed X of Y, the window, the drops, the other revisions and the timeline's retention

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-04 ·
> **Invariant:** [INV-QD-495](../invariants.md#inv-qd-495-a-replay-answers-same-or-changed-only-for-a-calibrated-record-whose-draft-consulted-only-recorded-or-record-determined-leaves-and-its-summary-always-shows-x-of-y-the-window-and-the-drops)

```ts
// packages/devtools/src/model/ImpactReplay.ts, public from "@qadi/devtools"
export interface ImpactReplayReport {
  readonly plan: ImpactReplayPlan;
  readonly calibrated: number; // the records whose seed reproduced: the x of "x of y reproduce"
  readonly same: number;
  readonly changed: number;
  readonly unreplayable: ReadonlyArray<{ readonly reason: UnreplayableReason["_tag"]; readonly evaluationIds: ReadonlyArray<string> }>;
  readonly failed: ReadonlyArray<string>; // the evaluation ids whose draft run failed
  readonly flips: ReadonlyArray<ReplayResult>; // `Changed` only, at most REPLAY_FLIP_BOUND
  readonly omittedFlips: number;
  readonly window: ReplayWindow | undefined; // { first, last, environments } over the records the draft was compared on
  readonly byEnvironment: ReadonlyArray<ReplayEnvironment>; // { environment, of, replayed, first, last }: one clock per environment
}
// packages/devtools/src/model/ImpactReplaySession.ts: ReplayScope = { drops: DropTotal; retained: number }, captured at run start
// packages/devtools/src/model/ImpactReplayText.ts: `impactReplayText` (heading, plan, nothingToReplay, calibrating, replaying, cancelled,
// runFailed(error), calibration, summary({ changed, same, calibrated }), cancelledAnnouncement, finishedAnnouncement({ changed, same, calibrated }), scopeHeading, scope.{replayed, drops, otherRevisions, retention, unreplayable, reason, failed},
// flip.{question, change, evaluation, omitted})
```

```
REQUIREMENT: Whatever the counts, including an empty, cancelled, failed or zero result, the summary MUST show "replayed {x} of {y}
             recorded decisions of {name} (revision {hash})", where {x} counts only the records the draft was compared on (`Same` or
             `Changed`), never one the draft could not run on, as one line, with each environment's window on that environment's
             own clock in lower case, after it (the window only when something of that environment was replayed; a remote clock is not the
             page's, so two environments are never one window), the drop total (`Exactly` or `AtLeast`, never "0" when the count is
             unknown, from the `DropLedger` as it stood when the run began), the records of other revisions not replayed
             (absent at zero), and "the timeline holds the newest {n} records; older decisions are not in this replay". The share
             changed MUST be `Changed / (Same + Changed)` shown with both numbers, and with none changed MUST read "No recorded
             decision changed among {s} compared.", and with some that reproduce and none compared MUST name the cause ("None of
             the {x} that reproduce could run under the draft: it asks something the records did not answer."). An empty, cancelled or failed run MUST read one windowless line (a
             cancelled run's: the records replayed of the plan's).

REQUIREMENT: The sentence MUST state the work before the run and never after it ("at most 2Y evaluations, no I/O"), and times MUST
             be labelled as the records' own clocks (formatted `HH:MM:SS` in the page's zone by the view). Every sentence MUST be a
             member of `impactReplayText` in `@qadi/devtools`. The section MUST render whenever replay is not `Unavailable`, in the
             `Diff` view after its limits, and read the draft from the explorer (`Showing` with the draft shown); with no
             recorded decision of the base it MUST read "The timeline holds no decision of {name} to replay." with the scope and no
             run button. A flip's question parts MUST come from `report.plan.entries` by evaluation id. The scope block MUST show for
             `Empty`, `Cancelled`, `RunFailed` and `Done`, not for `Planned` or a run in flight.
```

```typescript
import { hasRole } from "@qadi/core";
import { impactReplayPlan, impactReplayText } from "@qadi/devtools";

// A timeline holding no decision of the base policy has nothing to replay, and says so before any run.
const plan = impactReplayPlan({ policy: hasRole("editor") }, []);

export const nothing = impactReplayText.nothingToReplay({ name: plan.name, hash: plan.hash });

// The scope sentence that stays on screen: what the timeline no longer holds.
export const retention = impactReplayText.scope.retention(1_000);
```

The words are pinned by `packages/devtools/test/model/ImpactReplayText.test.ts` (an empty result, a cancelled result and an `AtLeast` drop
total included) and the section by `packages/devtools-ui/test/dock/ReplaySection.test.ts` and `packages/devtools-ui/test/state/ReplayView.test.ts`
(never a literal time; the replayed line carries the page zone's `HH:MM:SS`), and the real-browser run in the newsroom by
`examples/effect-ui-newsroom/e2e/dev/policy-work.spec.ts` (`Replayed`). Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
---

## BEH-QD-1014: Replay and the diff run in chunks off the paint path through one runner, and Stop interrupts with the partial counts labelled

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-04 ·
> **Invariant:** [INV-QD-491](../invariants.md#inv-qd-491-pins-the-diff-and-replay-evaluate-only-through-simulate-under-fixtures-no-host-port-is-reached-and-no-sink-or-cache-is-written), [INV-QD-495](../invariants.md#inv-qd-495-a-replay-answers-same-or-changed-only-for-a-calibrated-record-whose-draft-consulted-only-recorded-or-record-determined-leaves-and-its-summary-always-shows-x-of-y-the-window-and-the-drops)

```ts
// packages/devtools/src/model/ChunkedRun.ts, package-private: `runChunked`, one function, two callers (the diff and the replay), `ChunkProgress` = (done, total) => void
// packages/devtools/src/model/ImpactReplaySession.ts, public from "@qadi/devtools"; `DockModel.impactReplay` is one
export type ImpactReplayState = Data.TaggedEnum<{
  Unavailable: {};
  Empty: { readonly plan: ImpactReplayPlan; readonly scope: ReplayScope };
  Planned: { readonly plan: ImpactReplayPlan; readonly scope: ReplayScope };
  Calibrating: { readonly plan: ImpactReplayPlan; readonly scope: ReplayScope; readonly done: number; readonly total: number };
  Replaying: { readonly plan: ImpactReplayPlan; readonly scope: ReplayScope; readonly calibrated: number; readonly done: number; readonly total: number };
  Cancelled: {
    readonly plan: ImpactReplayPlan;
    readonly scope: ReplayScope;
    readonly pass: ReplayPassName; // "calibration" | "replay"
    readonly done: number;
    readonly total: number;
    readonly partial: ReplayPartial; // { calibrated: number | undefined; replayed: number }
  };
  Done: { readonly report: ImpactReplayReport; readonly scope: ReplayScope };
  RunFailed: { readonly plan: ImpactReplayPlan; readonly scope: ReplayScope; readonly error: string }; // "Defect"
}>;
export interface ImpactReplaySession extends ReadableStore<ImpactReplayState> {
  readonly run: () => void;
  readonly stop: () => void;
}
```

```
REQUIREMENT: The diff and both replay passes MUST run through one chunk-and-frame runner, sequentially: chunks of a fixed size (the
             diff's 50, the replay's `REPLAY_CHUNK` of 25, the value the spike measured: its slowest chunk took 2.26 ms against a
             bound of 50), each followed by the model's injected `nextFrame` (or `Effect.yieldNow` when no frame was injected),
             publishing progress per chunk and none for an empty list, owned by one stated run. Every evaluation MUST be
             `simulate` under `Fixtures`, so neither reaches a host port or causes I/O, and the plan line MUST say so.

REQUIREMENT: "Stop" MUST interrupt the run and the result MUST be `Cancelled` with the partial counts labelled partial. A cancelled
             pass names which pass it was; an interrupted run yields no report, so the partial counts come from the progress the
             run reported, and a stop in the calibration pass runs no draft. Between the two passes a stop reads as the
             calibration pass done. A change of the draft or the base MUST return the session to `Planned` and interrupt the
             run, and a timeline tick leaves `Done` alone. A test MUST observe the chunk boundary through an injected frame that
             counts its calls, under the deterministic clock; focus MUST move to the summary when a run completes and return to
             the run button after Stop, as the Diff view's run does, each only while focus is still in its panel, where the press
             left it, or on nothing: a viewer who moved on to another tab keeps their focus (CCR-QD-612). The end of a run a press started MUST be announced once by the dock's shell, whichever panel is
             mounted then: a stopped replay "Replay cancelled. The counts are partial.", a finished one the summary sentence without
             its share, a failed one its failure; a run no press started announces nothing.
```

The runner is pinned by `packages/devtools/test/model/ChunkedRun.test.ts`, the session by `packages/devtools/test/model/ImpactReplaySession.test.ts`
and `packages/devtools/test/model/DockModel.replay.test.ts`, the sealed passes by `packages/devtools/test/model/ImpactReplay.sealed.test.ts`, and the
section's run, Stop and focus by `packages/devtools-ui/test/dock/ReplaySection.test.ts`. Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
---

## BEH-QD-1015: Coverage accumulates the nodes recorded decisions reached, per policy revision, as the records arrive, and is bounded

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-05 ·
> **Invariant:** [INV-QD-496](../invariants.md#inv-qd-496-coverage-counts-recorded-decisions-or-pin-runs-when-chosen-and-never-says-unused-without-this-session)

```ts
// packages/devtools/src/model/Coverage.ts, public from "@qadi/devtools" (`Coverage`, `CoverageSource`, `CoverageStore`, `NodeCoverage` and `RevisionCoverage` as types); `DockModel.coverage` is a `CoverageStore`
export type CoverageSource = "Recorded" | "Pins";
export interface NodeCoverage {
  readonly reached: number;
  readonly allowed: number;
  readonly denied: number;
  readonly requirement?: { readonly kind: "Permission" | "Role" | "Attribute" | "Relationship" | "Action" | "History" | "Custom" | "Signature"; readonly key: string }; // set only on a leaf some decision reached
}
export interface RevisionCoverage {
  readonly identity: string; // the declared name, else a labelled root's label, else the hash, else the policy's label
  readonly hash: string | undefined;
  readonly policy: Policy;
  readonly nodes: ReadonlyMap<string, NodeCoverage>; // keyed by the node's path key (`$`, `$.0`, `$.0.1`)
  readonly totalNodes: number;
  readonly decisions: number;
  readonly omittedNodes: number;
}
export type Coverage = Data.TaggedEnum<{
  NoDecision: { readonly source: CoverageSource; readonly lost: DropTotal }; // lost: what the window's reads lost, an earlier read's included
  Counted: { readonly source: CoverageSource; readonly windowStart: number | undefined; readonly revisions: ReadonlyArray<RevisionCoverage>; readonly omittedRevisions: number; readonly lost: DropTotal };
}>;
export interface CoverageStore extends ReadableStore<Coverage> {
  readonly reset: () => void; // a new window: the recorded counts drop to zero, the pins' reading is not touched
  readonly setSource: (source: CoverageSource) => void;
}
// package-private: COVERAGE_REVISION_BOUND = 50, COVERAGE_NODE_BOUND = 2_000, makeCoverageStore, CoverageAccumulator (accept, carry, occupancy)
```

```
REQUIREMENT: Coverage MUST be accumulated as records arrive, counted when the timeline's fold admits them as new slots
             (`TimelineChange.admitted`, told to the store just before the fold publishes), per policy identity and revision hash,
             so an evicted record has already been counted and eviction never un-reaches a node. A record MUST add to the node counts of `Allowed`, `Denied` and reached for each node its explanation tree
             (`inspect`, through core's `foldAligned`) holds; a failed, withheld or orphan record has no trace to read and MUST
             add nothing, and a node whose trace is absent was short-circuited and is not reached. A record the timeline already
             holds, sent again (a reconnecting source re-reads its backlog), MUST NOT be counted again. A record the ring no longer
             holds that a source sends again is a new slot to the timeline and counts again (a stated limit). A node no record's trace
             holds MUST read unreached.

REQUIREMENT: The store MUST be bounded by `COVERAGE_REVISION_BOUND` (the least recently counted revision dropped first, counted in
             `omittedRevisions`, each shed revision once however often it returns and is dropped again)
             and `COVERAGE_NODE_BOUND` (the nodes of a larger revision beyond it counted in `omittedNodes` and given no mark),
             with a `ModelBounds` row for each (`coverage` Ring 50, `coverageNodes` Ring 2000), never truncated silently.
             The window outlives a restart of the read, so `lost` MUST carry what every earlier read of the window lost (the feed
             hands each ended read's ledger to the store before the next begins) together with the current read's, never a zero for
             a count that is unknown; `reset` drops the carried total.
             `reset` MUST start a new window: the counts drop to zero and its start is the `at` of the next counted record, on
             the records' own clock because the model reads no wall clock. "Reset coverage" MUST be confirmed in two steps
             that say the counts cannot be rebuilt from the log, and MUST be absent while the window counted nothing and under the
             `Pins` source.

REQUIREMENT: `CoverageSource` MUST be closed: `Recorded` counts the recorded decisions, and `Pins` shows what the asserted pins exercise
             instead, computed from the pins' last decided runs (`PinRow.lastPolicy` and `lastTrace`) every time the pin snapshot
             changes, never accumulated and with no window, and momentarily `NoDecision` while a pin re-runs after an edit.
             Simulations of the Simulator, the diff and replay MUST never count. Every coverage word MUST say "this session"
             or name the pins, and a drop line MUST say records lost this session may leave nodes reading unreached.
```

The store is pinned by `packages/devtools/test/model/Coverage.test.ts` (the counting, the eviction test, the bounds, the window, the pins reading) with
`packages/devtools/test/coverageFixtures.ts`, its place in the model by `packages/devtools/test/model/DockModel.coverage.test.ts` and
`packages/devtools/test/model/ModelBounds.test.ts`, and the words by `packages/devtools/test/model/CoverageText.test.ts`. Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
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
  Listed: {
    readonly permissions: ReadonlyArray<PermissionKey>; // sorted keys
    readonly roles: ReadonlyArray<{ readonly name: string; readonly permissions: number }>; // sorted names, each with how many permissions it grants, inheritance included
  };
}>;
export const neverAsked: (coverage: Coverage, roles: ReadonlyArray<Role>) => NeverAsked; // the roles are the Roles tab's `model.roles` list
```

```
REQUIREMENT: In the Roles tab a section headed "Never asked this session" MUST list the declared permissions
             (`flattenPermissions` over the catalogue's roles) that no reached `HasPermission` leaf named, and the declared roles
             that no reached `HasRole` leaf named and none of whose flattened permissions was asked, a role adding "none of its {k}
             permissions was asked". A leaf MUST be read through the explanation's requirement (its `kind` and key), never by
             matching prose, and a test MUST pin that a permission's requirement key equals `permissionKey` and a role's is the
             role name.

REQUIREMENT: Without declared roles the section MUST explain that the catalogue's roles are needed (`NoDeclaredRoles`), and a
             session with no decision MUST say so (`NoDecision`), so neither is a blank panel; when every declared name was asked
             it MUST say so. The word "unused" MUST never be shown without "this session", and the lead MUST say a role or
             permission not asked here may still be used elsewhere. The section MUST read the recorded coverage and show the
             bounded line (`revisionsBounded` or `bounded`) whenever a revision or a node was shed, because a leaf asked in
             a shed revision would read as never asked.
```

```typescript
import { permission, role } from "@qadi/core";
import { DropTotal, NeverAsked, coverageText, neverAsked } from "@qadi/devtools";
import type { Coverage } from "@qadi/devtools";

const roles = [role({ name: "editor", permissions: [permission("post", "edit")] })];

// Before any decision there is nothing to compare, and the section says so rather than listing every role.
const none: Coverage = { _tag: "NoDecision", source: "Recorded", lost: DropTotal.Exact({ count: 0 }) };

export const sentence = NeverAsked.$match(neverAsked(none, roles), {
  NoDeclaredRoles: () => coverageText.neverAsked.noDeclaredRoles,
  NoDecision: () => coverageText.neverAsked.noDecision,
  Listed: ({ permissions }) => coverageText.neverAsked.permissions(permissions.length),
});
```

The listing is pinned by `packages/devtools/test/model/NeverAsked.test.ts` (including the requirement keys) and the section by
`packages/devtools-ui/test/dock/NeverAsked.test.ts` and `packages/devtools-ui/test/state/CoverageView.test.ts`. Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
---

## BEH-QD-1017: The coverage overlay shades reached nodes and hatches unreached ones, and every node says so in words

> **Decision:** [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md) ·
> **Requirement:** DVPOL-05 ·
> **Invariant:** [INV-QD-496](../invariants.md#inv-qd-496-coverage-counts-recorded-decisions-or-pin-runs-when-chosen-and-never-says-unused-without-this-session)

```ts
// packages/devtools/src/model/CoverageText.ts, public from "@qadi/devtools"; labels in `dockText.coverage` (toggle, sourceGroup, recorded, pins, reset, keep, neverAsked)
// `coverageText`: revision, recordedSummary, pinsSummary, noDecision, draft, noPin, bounded(omitted, bound), revisionsBounded(omitted, kept), drops,
// node(source, reached) (the accessible description: "reached 42 times this session", "reached once this session", "not reached this session", and the pin forms),
// times(n), neverAsked.{...}, reset.{done, confirm}
// packages/devtools-ui/src/state/CoverageView.ts: `coverageOverlay(coverage, policy)`, a pure map from node path to mark, and `coverageRow(coverage, policy, confirming, draft)`
```

```
REQUIREMENT: On the Policies tab's Tree view a "Coverage" toggle (pressed state, off by default and off on every return to the
             explorer) MUST shade a reached node and hatch an unreached one, with a source segment ("Recorded decisions", "Asserted
             pins") and, for the recorded source, "Reset coverage", in a row under the toolbar, between the view segment and
             the simplify control. The toggle and the reset confirmation are the explorer's own view state; the model's source
             goes back to `Recorded` when the toggle goes off or the explorer unmounts. With the toggle off nothing of coverage
             MUST render: no class, no description and no swatch. The tree MUST keep stating no verdict.

REQUIREMENT: The shade and the hatch MUST be stylesheet classes and custom properties set through the CSSOM, never an inline style
             (AGENTS.md section 13b), and MUST NOT be the only signal: every node's accessible description MUST carry the words
             ("reached {n} times this session", "not reached this session", or the pin forms), and a count MUST be shown in words
             (the muted count after a reached node's label is `aria-hidden`). Under forced colours the swatch MUST read solid
             for reached and dashed for unreached. The reached shade MUST keep its text at the pinned contrast (15.11 in
             the light theme, in the contrast table's own rows).

REQUIREMENT: A revision with no decision this session MUST read "No decision of this revision this session." and every node
             unreached, except a draft, which MUST read `coverageText.draft` ("A draft serves no decisions, so none of its nodes was
             reached. Choose a loaded revision to see what its decisions reached.") because it has no decisions to count; with no asserted pin of the policy under the pin source it MUST say so. A bounded revision MUST say how
             many nodes are not tracked, and a window that lost records MUST say they may leave nodes reading unreached.
```

The overlay map, the rows and the words are pinned by `packages/devtools-ui/test/state/CoverageView.test.ts`, the toggle, the source segment, the reset and
the descriptions by `packages/devtools-ui/test/dock/Coverage.test.ts`, the stylesheet and contrast by `packages/devtools-ui/test/styles/Stylesheet.test.ts` and
`packages/devtools-ui/test/styles/theme.contrast.test.ts`, and the toolbar's one line in a real browser by `examples/plain-page/e2e/policies-toolbar.spec.ts`.
Specified in [ADR-QD-247](../decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).