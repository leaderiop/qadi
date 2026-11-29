---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
reviewed: 2026-11-28T06:19:32Z
depth: deep
files_reviewed: 11
files_reviewed_list:
  - packages/react/src/SubjectAtom.ts
  - packages/react/src/SeedStanding.ts
  - packages/react/src/SeededQuestion.ts
  - packages/react/src/QadiAtoms.ts
  - packages/react/src/RegistryOwner.ts
  - packages/react/test/SubjectAtom.test.ts
  - packages/react/test/SeedStanding.test.ts
  - packages/react/test/SeededQuestion.test.ts
  - packages/react/test/QadiProvider.seed.test.tsx
  - packages/react/test/RegistryOwner.test.ts
  - packages/react/test/QadiAtoms.test.ts
findings:
  critical: 0
  warning: 2
  info: 5
  total: 7
  necessity: 0
status: issues_found
---

# Phase 103 (gap closure, plans 103-10 to 103-15): Code Review Report

**Reviewed:** 2026-11-28T06:19:32Z
**Depth:** deep
**Files Reviewed:** 11
**Status:** issues_found

## Summary

I reviewed `git diff 9f8c6ad0..HEAD` for the gap closure against the installed `effect` 4.1.2
registry (`AtomRegistry.ts`: `set`, `update`, `modify`, `refresh`/`invalidateAtom`, `reset`,
`setInitialValue`, `setValue`, `batch`, `Lifetime.self`, `WriteContextImpl`). I checked every path in
the focus list. I ran probes on the real `SubjectAtom.ts`, `SeededQuestion.ts` and `RegistryOwner.ts`
with node type stripping, in a scratch directory outside the repo. Results:

- **They hold.** The write folds the previous value before `setSelf`, so the record is current before
  any dependent rebuilds. `registry.update` and `modify` go through `atom.write`. In
  `Atom.batch(() => { set(Y); set(X) })`, `setValue` commits `_value` at once, so the second write's
  `ctx.get(atom)` sees Y and the record goes `Changed`. The `withEquality` short-circuit cannot hide an
  id change, because `fold` reads ids, not equality. A refresh rebuilds through `get.self()`, which
  returns `Some` for a stale node, so the subject is kept. A fresh node after a `reset` folds
  `(undefined, undefined)` and is never read as a sign-out. An `undefined` initial value followed by
  the seed's own subject gives `One`. StrictMode double commits fold `(X, X)`. The `WeakMap` values
  hold no registry. `registryOf`'s node points back at its own registry only, so nothing leaks. Per
  registry, the two records of two atom sets stay apart.
- **Cross-subject leak.** None found. The standing table still refuses any defined subject other
  than the seed's, at every build of the reader.
- **The 147 tests** in the five touched react test files pass, run from the repo root with
  `< /dev/null`.

The defects are two places where the literal rule, or its stated residual, is false.

1. **The record belongs to the atom set, not the registry.** A provider whose `atoms` prop is swapped
   away and back serves a seed again after its subject was another (WR-01).
2. **A read does not record the subject in one case.** A registry seeded with two initial values for
   the subject atom never builds the node, and `RegistryOwner` produces exactly that whenever the host
   passes an entry for the subject atom (WR-02). So "nothing reads or writes before a `reset`" in the
   residual is wrong.

Neither is a leak to another subject through the provider as shipped, but both are paths the record
does not see. The Info items cover a reset-time sign-out the record misses, a derived copy of the
public subject atom that over-spends, a test that pins the residual the ADR says is not pinned, missing
pins for `update`/`batch`, and one unwrapped line.

## Warnings

### WR-01: The record is per atom set, so a subject change made while another atom set was the provider's goes unseen

**File:** `packages/react/src/SubjectAtom.ts:43`, `packages/react/src/RegistryOwner.ts:78-82`,
`packages/react/src/QadiAtoms.ts:210`
**Issue:** `makeSubjectAtom` builds one `WeakMap` and one subject atom per atom set.
`RegistryOwner.commit` writes only the subject atom of the atom set it was handed
(`registry.set(atoms.subject, subject)`, line 81). When a provider's `atoms` prop is replaced, the
registry is not recycled. `QadiProvider.tsx:245-250` says so: the new atoms live inside the old
registry, and the old atom set's grant nodes are kept alive. The old atom set's subject node and
record stop being written.

I probed `makeRegistryOwner` with `atoms1` seeded for `u1`:

1. `commit(atoms1, u1)`
2. `commit(atoms2, u1)`
3. `commit(atoms2, u2)`
4. `commit(atoms2, u1)`
5. `commit(atoms1, u1)`

After step 5, `registry.get(atoms1.decision(standing))` is `Success(SeededAllow)`. `atoms1`'s record
is `One(u1)` throughout, because `atoms1.subject` held `u1` the whole time. The provider's registry
held `u2` in between, so this breaks "once a registry's subject has been someone other than the
subject a seed was issued for … never served again in that registry". During steps 3 and 4, a reader
of `atoms1` also kept serving `u1`'s seed while the provider's subject was `u2`. That half is the
pre-existing atoms-replacement misuse, which only gets a developer signal (`atomsReplaced`), but the
gap's literal claim does not exclude it. ADR-QD-217's residual names only the unread initial subject.
**Fix:** Make the record follow the registry's subject across atom sets. One way: the owner writes the
committed subject to every atom set it has committed. Another: recycle the registry on replacement,
which drops the old grants.

```ts
// RegistryOwner.ts — keep every atom set this registry has carried, and write the subject to each
const carried = new Set<QadiAtoms>([seed.atoms]);
commit: (atoms, subject, onAtomsReplaced) => {
  if (latest.atoms !== atoms) onAtomsReplaced();
  carried.add(atoms);
  latest = { atoms, subject };
  for (const each of carried) registry.set(each.subject, subject);
},
```

If neither fits, state it as a second residual in ADR-QD-217's 1.3 note and in `SubjectAtom.ts`'s
header ("the record is per atom set: a change made while another atom set is the provider's is not
seen by this one"), and pin it.

### WR-02: A registry seeded with two initial values for the subject atom never builds it, so a read records nothing, and the stated residual is wrong

**File:** `packages/react/src/SubjectAtom.ts:7-10,18-20`, `packages/react/src/RegistryOwner.ts:61-64`,
`packages/react/src/QadiAtoms.ts:208-210`
**Issue:** `RegistryOwner` builds its registry with
`[[seed.atoms.subject, seed.subject], ...(seed.initialValues ?? [])]`, "so a host entry for the
subject atom wins". In `AtomRegistry.ts:953-966`, the first `setInitialValue` marks the node `stale`
(initialized). The second sees the initialized flag and calls `setValue`, which sets the state to
`valid`. `value()` then returns `_value` without calling `build`, so the subject atom's read, which is
where `fold(get.registry, undefined, own)` runs, never executes.

I probed the real `makeSubjectAtom` with `initialValues: [[atom, x], [atom, y]]`:

1. `registry.get(atom)` returns `y`, but `heldIn` is still `None`.
2. After `reset()` and `set(atom, x)`, the record is `One(x)`.

So a seed for `x` is served in a registry whose subject was `y` and was read. The header comment says
the record is written "at every build (the first read of a registry's initial subject)". The
`QadiAtoms.ts:208` comment says "it records every subject a registry holds". ADR-QD-217's residual
says "nothing reads or writes before a `reset`". All three are false on the owner's own path whenever
a host supplies a subject entry. Through the provider, this is not reachable as a leak today, because
the first commit (which writes, and so folds the read value as `previous`) always runs before the
lease can recycle. It holds only by that ordering, and the comments promise more.
**Fix:** Give the registry one initial value for the subject atom, so its first read always builds.
Otherwise, correct the three statements to "a subject is recorded at its first write, or at its first
build; a registry given more than one initial value for the subject atom is not built by a read".

```ts
// RegistryOwner.ts
const host = Array.from(seed.initialValues ?? []);
const hostSubject = host.find(([atom]) => atom === seed.atoms.subject);
const registry = AtomRegistry.make({
  initialValues: hostSubject === undefined
    ? [[seed.atoms.subject, seed.subject] as const, ...host]
    : host,
});
```

## Info

### IN-01: A sign-out that follows a `reset` is not recorded, because the write's `previous` is the fresh node's `undefined`

**File:** `packages/react/src/SubjectAtom.ts:83-86`, `packages/react/src/SeedStanding.ts:129-134`
**Issue:** `holdSubject` sees a departure only when the write's `previous` is defined, and `previous`
is `ctx.get(atom)`, the current node's value. After a `reset`, that is a fresh node's `undefined`. I
probed the real `SeededQuestion` with: subject `x` written, `reset()`, re-grant, `set(subject,
undefined)`, `set(subject, x)`. The seed is served and the record is `One(x)`. Without the `reset`,
the same sequence spends it (`Changed`). Through the shipped code this needs two things together: a
host's direct `registry.reset()` (the owner's recycle writes back the latest subject, so an undefined
write after it always has a defined previous), and a re-grant after the reset, which only tests do,
because grants enter only through `initialValues`. So I traced it as unreachable today. It is still a
hole in "holds across a reset followed by a re-grant".
**Fix:** In the write only (never the build, which a recycle's write-back triggers), treat an explicit
`undefined` written over a fresh `undefined` while the record is `One` as a departure. Otherwise,
name this in the residual.

### IN-02: Writing a derived copy of the public subject atom spends seeds although the questions' subject never changed

**File:** `packages/react/src/SubjectAtom.ts:77-87`
**Issue:** `Atom.keepAlive`, `withLabel` and `withEquality` copy the atom's own `read`/`write`
closures. Those closures name the original `atom` const and the shared `held` map. `atoms.subject` is
public and writable (`QadiAtoms.ts:83`). I probed it: `set(atom, x)`, then
`set(Atom.withLabel(atom, "subject"), y)`. The original still holds `x`, but the record is `Changed`,
so `x`'s seed is spent in a registry whose question-facing subject never changed. This fails closed,
so it is not a leak. It is still a record that disagrees with the subject the questions read.
**Fix:** Document on `QadiAtoms.subject` that a derived copy is a different atom and must not be
written. Alternatively, have the write compare `ctx` against the original node before folding.

### IN-03: `SubjectAtom.test.ts` pins the residual that ADR-QD-217 says is "stated and not pinned", and pins only the single-entry case

**File:** `packages/react/test/SubjectAtom.test.ts:33-39`
**Issue:** "an initial subject is recorded at its first read, not before" asserts
`heldIn(registry)` is `None` right after `AtomRegistry.make({ initialValues: [[atom, x]] })`. That is
the residual itself, asserted as a positive expectation. A fix that closes the residual would turn
this row red. The ADR's 1.3 note says the residual is "stated and not pinned". The row also covers
only one initial value, so it gives false confidence about the owner's two-entry path (WR-02).
**Fix:** Drop the `None` assertion before the read, or retitle the row as the residual's pin and
reference it from the ADR. Add the two-entry case.

### IN-04: No test drives `registry.update`, `modify` or `Atom.batch` through the record

**File:** `packages/react/test/SubjectAtom.test.ts`, `packages/react/test/SeededQuestion.test.ts`
**Issue:** The prompt's own enumeration of ways to change the subject includes `update`, `modify` and
`Atom.batch`. Each goes through `atom.write` (I probed all three and they record correctly), but no
row pins them. A refactor that moved the fold into a `registry.set` wrapper would pass the suite and
miss them.
**Fix:** Add rows: `registry.update(atom, () => y)` after `x` gives `Changed`, and
`Atom.batch(() => { set(y); set(x) })` after `x` gives `Changed`.

### IN-05: An unwrapped 157-column line inserted mid-paragraph in a doc comment

**File:** `packages/react/src/SeededQuestion.ts:20`
**Issue:** The gap appended a clause to an existing line instead of re-wrapping it. AGENTS.md §17
keeps hand-wrapping at about ninety columns. Every other line the gap added stays within it, apart
from `SeedStanding.ts:4`, which is a one-line summary.
**Fix:** Re-wrap lines 18-22 of the header.

---

_Reviewed: 2026-11-28T06:19:32Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_
