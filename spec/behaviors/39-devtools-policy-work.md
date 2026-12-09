# 39 — Policy Work

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-39                                    |
> | Revision       | 1.0                                            |
> | Effective Date | 2026-12-08                                     |
> | Status         | Specified                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.0 (2026-12-08): BEH-QD-994 and the document's opening, written as decided before the code (ADR-QD-247, CCR-QD-564) |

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
