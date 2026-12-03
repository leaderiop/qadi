# ADR-QD-231 — An Effect UI decision is keyed by a policy reference, not a policy tree

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-231                                                       |
> | Revision       | 1.0                                                                |
> | Effective Date | 2026-12-03                                                         |
> | Status         | Accepted — amends ADR-QD-014                                       |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.0 (2026-12-03): accepted (CCR-QD-511)                            |

---

## Context

An Effect UI query's key is the canonical JSON of its encoded arguments, and each entry is shipped twice in page state, once as
the key and once inside the entry. A policy tree in the arguments therefore costs its size twice per entry, and the key is built,
hashed and compared on every lookup.

It was measured on a real policy (`canPublishArticle`): a policy tree in the key costs 737 bytes and about 56 microseconds per
key; a `name#hash` reference costs 114 bytes and about 0.6 microseconds. A page of 400 tree-keyed entries is about 650 KB of page
state.

[ADR-QD-014](014-react-via-atoms.md) keys `@qadi/react`'s questions by the policy itself, structurally: `Atom.family` compares
with `Equal.equals`, so two separately built equal policies share one atom. That was the right choice there, because those atoms
never cross a wire and the question book shares equal policies in memory.

## Decision

**The Effect UI binding's arguments carry a policy reference.** The arguments of `QadiDecision` are the subject key, a
`PolicyRefWire` made by `definePolicies` and an optional projected resource. The server resolves a reference against its own
catalog, so a client never sends a policy for the server to evaluate, and a reference the catalog does not hold, whether unknown
or tampered, fails closed: `DecisionUnavailable("UnknownPolicy")`, without evaluating and without sending.

This reverses the structural-policy keying decision of ADR-QD-014 **for the Effect UI binding only.** `@qadi/react` keeps
structural keys, and its question book keeps sharing equal policies.

### Alternatives rejected

- A policy tree in the arguments, as `@qadi/react` keys: 737 bytes and about 56 microseconds per key, twice in every page entry.
- A client-chosen policy name with no hash: a catalog that changed between render and request would answer for a different
  policy than the one the page was rendered for. The hash is what makes drift an `UnknownPolicy` and not a silent mis-answer.
- Keying by the policy's structural hash alone: the server could not resolve it without holding every policy, and a collision
  would answer for the wrong policy.

## Consequences

- A catalog swap between a render and a request surfaces as one `UnknownPolicy` per entry, and no further request: the failure
  does not poll, because the drift heals only on a reload.
- `@qadi/react` and the binding hold two keying rules, each stated in one place, and neither depends on the other.

---

_Related: [ADR-QD-230](230-the-effect-ui-binding-asks-for-decisions-as-queries.md) · [ADR-QD-014](014-react-via-atoms.md) · [ADR-QD-228](228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md) · [BEH-QD-892](../behaviors/35-effect-ui.md#beh-qd-892-a-decision-is-asked-through-decision-and-decisions-and-nothing-else)_
