# ADR-QD-256 — A payload is counted once, however often a first render runs

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-256                                                       |
> | Revision       | 1.0                                                                |
> | Effective Date | 2026-12-24                                                         |
> | Status         | Accepted — amends ADR-QD-052 (what one count means) |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.0 (2026-12-24): Accepted (CCR-QD-646)                            |

---

## Context

`hydrateDecisions` is synchronous so that it can run in a client's first render, in a state initialiser. React runs that
initialiser more than once for one page: twice in Strict Mode, and again whenever it starts a first render over. Each run counted,
so `qadi_hydration_seeded_total` read 2 for one seeded question. In a production build of the Next.js newsroom 11 of 72 probed page
loads did, 9 of them on a processor slowed 8 times. The re-check and mismatch counters were exact, because a registry announces each
once. The wrong number reached a CI failure on `main` before it reached a reader.

## Decision

1. **A hydration is counted once per payload object and subject, until a client answers one of its seeds.** A run before that is a
   repeat: it seeds and returns as before, and moves neither the seeded nor the dropped counter. A run after it is a new hydration,
   for example a page shown again from a router's cache, and counts, so its re-checks have seeds beside them.
2. **A repeat is still reported.** `onDropped`, or the development warning, is called on every run. React may keep the result of a
   later run, and a host that collects its drops inside the initialiser is owed them there.
3. **The record is module scope, in `packages/react/src/HydrationRepeats.ts`**: a `WeakMap` keyed by the payload and a `WeakSet` of
   answered seeds. An atom set could not hold it, because a render that starts over may build another atom set. Both are weak, so a
   payload or a seed is never kept alive by being counted.
4. **Identity, not content.** Two equal payloads are two payloads. A payload that is not an object has no identity, so each refusal
   of one counts.

Measured after the change: 71 of 71 completed page loads of the same probe read one seed and one re-check.

## Alternatives rejected

- **Counting in the provider's commit effect.** It misses a host that hydrates a registry of its own, and turns a synchronous count
  into one that depends on React.
- **Counting per atom set.** A render that starts over may build another.
- **Skipping the reporter on a repeat.** The run React keeps would show no drops.
- **Never counting a payload twice.** A page shown again re-checks again, and the re-checks would outnumber the seeds.
- **Stating the double count and leaving it.** The first response, in the test alone. A number that is wrong on a slow machine is not
  one to diagnose a slow machine with.

## Consequences

- (+) One page load reads one seed per entry, in development and in production, and a drop is counted once too.
- (-) Two providers that hydrate one payload object at the same moment count its seeds once and re-check it twice, so the re-checks
  can outnumber the seeds there.
- (-) A host that hydrates one refused payload object many times counts the refusal once per subject.
- (-) A payload mutated between two runs is the same payload.

## Effect modules checked

| Module | Name | Verdict |
| ------ | ---- | ------- |
| `effect/MutableHashMap` | `make` | Not used. It compares by `Equal.equals` and holds its keys strongly; this record needs identity and must not keep a payload alive. |
