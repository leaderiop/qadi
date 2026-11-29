# Phase 108: A port request key refuses a host value it cannot walk within a budget - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-29
**Phase:** 108-a-port-request-key-refuses-a-host-value-it-cannot-walk-within-a-budget
**Mode:** `--auto`. The owner was not asked. Every choice below was decided autonomously under the standing rules:
the most complete and clean option, breaking changes allowed, a closed union over widening, no
`Record<string, unknown>`, and the installed effect checked first.
**Areas discussed:** Which walk a port key takes; The refusal and what it does to the request; The budget's size; The
walk cannot be fooled by the value's own claims; Tests and evidence; Spec and release

No SPEC.md, no `.continue-here.md`, no matching todos (`todo.match-phase 108`: 0), and no active `discuss:pre` or
`discuss:post` hooks.

---

## Which walk a port key takes

| Option | Description | Selected |
|--------|-------------|----------|
| A new budgeted `requestKey` over `walkKey`, with `canonicalKey` kept as the unbudgeted reference | Ports switch to it; `walkKey`'s and `canonicalKey`'s signatures stay | ✓ |
| `canonicalKey` itself becomes budgeted | No unbudgeted walk left in src, but it moves the unbudgeted-`Set` control inside a Phase 102 RED regression (`PortKey.test.ts:517-519`), which needs the owner | |
| `walkKey` loses its generic `overflow` | Moves every Phase 102 budget row (`over(...)`), so it needs the owner | |
| A second walker | The roadmap rules it out ("Reuse `walkKey`") | |

**Choice:** a new budgeted `requestKey`, decided autonomously (D-01), plus a registry-wide conformance row (D-02).
**Notes:** `canonicalKey` is package-private and absent from the `exports` map, so no host can reach the unbudgeted walk.

---

## The refusal and what it does to the request

| Option | Description | Selected |
|--------|-------------|----------|
| `KeyRefusal` gains a closed `TooLarge { path, limit }`, and the question key's private twin folds into it | One refusal for both keys; a public union grows (Breaking minor) | ✓ |
| `PortDescription.key` widens to `KeyRefusal \| PortKeyTooLarge` | Widening beside a closed union | |
| The overflow is reported as `Unreadable` | Misstates the cause | |

| What a refused key does | Description | Selected |
|-------------------------|-------------|----------|
| Each consumer's existing path | Fixtures, doubles and replay fail typed and closed; capture serves the live port unrecorded | ✓ |
| Always fail typed | Capture would change what a live app answers | |
| Always serve unkeyed | A fixture, a table or a replay has nothing to serve without its key | |

**Choice:** `KeyRefusal.TooLarge`, with `QuestionKeyTooLarge` folded into it (D-03, D-04). Each consumer keeps its
existing refusal path (D-05). Decided autonomously.
**Notes:** `Question.test.ts` asserts the tag `"TooLarge"` and `.limit`. Both survive the fold unchanged.

---

## The budget's size

| Option | Description | Selected |
|--------|-------------|----------|
| `PORT_KEY_BOUND = 262144` (4 × `QUESTION_KEY_BOUND`) | Any port request built from a question the cache keys fits, with a margin of two, rounded to a power of two | ✓ |
| `65536`, the question bound | A subject the cache keys could make every custom fixture or replay fail: a different answer, where the cache only goes uncached | |
| ADR-QD-216's measurement rule applied to port keys | It measures tests and bench, not the question/port relation that matters here | |
| A setting | ADR-QD-216: not a setting | |

**Choice:** 262,144, package-private, decided autonomously (D-06). Research confirms it with a constructed worst case,
and a test pins the relation to the question bound.

---

## The walk cannot be fooled by the value's own claims

| Option | Description | Selected |
|--------|-------------|----------|
| Read an array's length once; copy `Set`/`Map` members through `Iterable.take` on the instance's own iterator | Closes the length-trap and lying-subclass hazards in the budgeted walk, and keeps `Equal`'s reading | ✓ |
| Read members through the intrinsics (`Set.prototype.values.call`) | Disagrees with `Equal`, which reads the instance, and breaks `CountingSet`'s control | |
| Leave the budgeted walk as it is | A proxy whose `length` answers 0 and then 2^32−1 still aborts, and so does an endless `Set` iterator, through the question key too | |

**Choice:** read once, plus a bounded copy (D-07), and probe the remaining host-supplied sizes in a child process
(D-08). Decided autonomously.
**Notes:** effect 4.1.2 checked (AX-03): `Iterable.take` (`effect/src/Iterable.ts:947`) fits. `Hash.structure`
(`Hash.ts:530`) does not: it gives a number, it is unbounded, and it is cached by identity.

---

## Tests and evidence

| Option | Description | Selected |
|--------|-------------|----------|
| Abort-class rows in a child Node with a small heap; counted-read rows in-process; an end-to-end row per consumer | The abort is observed, never suffered; no wall clock | ✓ |
| Everything in-process | On the base, the abort kills the vitest worker | |
| Elapsed-time assertions | Flaky, and AX-06 asks for `TestClock` or no time at all | |

**Choice:** decided autonomously (D-09). Mutation over the five touched core files follows Phase 106's and Phase
107's form (D-10).

---

## Spec and release

| Option | Description | Selected |
|--------|-------------|----------|
| `@qadi/core` Breaking minor, a 0.13 upgrade entry, and a devtools patch only if its src changes | `KeyRefusal` is public and gains a member | ✓ |
| `@qadi/core` patch (the roadmap's default) | Hides a compile break for anyone matching `KeyRefusal` exhaustively | |

**Choice:** decided autonomously (D-11, D-12). There is one new ADR. ADR-QD-216, ADR-QD-094 and ADR-QD-133 are
amended. BEH-QD-409, 410, 440 and 844 are restated, and there is one new BEH and one new INV.

---

## Claude's Discretion

- The `TooLarge` sentence's words.
- The bounded copy's shape.
- The child-process harness.
- How the rows split across test files.
- Whether `requestKey` takes a root path.

## Deferred Ideas

- Fixtures that look a request up by `Equal`.
- A counted port-key refusal.
- A house-style rule against a src caller of `canonicalKey`.
