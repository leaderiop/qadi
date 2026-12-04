---
phase: QD-118-binding
plan: 07
subsystem: effect-ui-subject
tags: [effect-ui, subject, redacted, command-service, testing-fixture, type-pins]

requires:
  - phase: QD-118
    provides: plan 06's prototype (d) outcome (the shared value keeps the locked schema) and plan 01's BEH-QD-890
provides:
  - "QadiSubject: UiAtom.share of a read-only projection of a kept-alive, module-private atom, named qadi/Subject, with no set"
  - "SetSubject: a Command.Service named qadi/SetSubject, args hold the subject as Schema.Redacted, the only write"
  - "subjectInitialValue and qadiReads, the seed and the reads a component lists"
  - "setSubjectLayer and currentSubjectState, package-private, for the decision layer"
  - "subjectState in @qadi/testing, built from core types alone"
affects: [decision layer plan (provides setSubjectLayer, compares keys against currentSubjectState), page-state plan, EUI-05, EUI-13]

actuals:
  tokens: 14000
  tasks: 3
  commits: 3
plan_head_before: 77836e14d557c96c12f76f82a251af101bebd474
plan_head_after: 3688241f35f108c6a6500d14209293b88c0183f0

tech-stack:
  added: []
  patterns:
    - "A Command.Service layer is a top-level const built with toLayer over an Effect.gen that captures AtomRegistry"
    - "A negative pin on a function that returns a Command is stated through Params<F>, with positive twins of the same form"

key-files:
  created:
    - packages/effect-ui/test/Subject.tst.ts
    - .changeset/testing-subject-state.md
  modified:
    - packages/effect-ui/src/Subject.ts
    - packages/effect-ui/src/index.ts
    - packages/effect-ui/test/Subject.test.ts
    - packages/effect-ui/test/surface.test.ts
    - packages/effect-ui/package.json
    - pnpm-lock.yaml
    - packages/testing/src/SeededFixtures.ts
    - packages/testing/test/SeededFixtures.test.ts
    - scripts/check-house-style.mjs
    - AGENTS.md
    - spec/overview.md
    - spec/behaviors/35-effect-ui.md
    - spec/traceability.md
    - spec/README.md
    - .changeset/effect-ui-binding.md

key-decisions:
  - "The subject is a module-private kept-alive writable atom plus a read-only projection shared with UiAtom.share; sharing the writable atom would mint a public qadi/Subject.set whose args the log records structurally"
  - "subjectInitialValue is typed as a pair with a plain Atom, so the seed entry does not hand a caller the writable atom's type"
  - "subjectState holds the wire form (AuthSubjectWire) redacted, the same type SubjectState holds, and returns the defined member of SubjectState"

requirements-completed: []

coverage:
  - id: D1
    description: "QadiSubject is read-only; SetSubject is the only write; seeded, switched, redacted in the log, anonymous known, undefined not yet known, same state changes no key"
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/Subject.test.ts (seven tests in 'the subject, read through qadiReads and written by SetSubject' and 'SubjectState')"
        status: pass
    human_judgment: false
  - id: D2
    description: "QadiSubject has no set; SetSubject.make refuses an unredacted subject; subjectState equals the binding's SubjectState without undefined"
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/Subject.tst.ts (pnpm test:tstyche, both passes)"
        status: pass
    human_judgment: false
  - id: D3
    description: "subjectState in @qadi/testing, defaulted, with no effect/ui, @qadi/effect-ui or Schema.decode in its source"
    verification:
      - kind: unit
        ref: "packages/testing/test/SeededFixtures.test.ts (subjectState defaults and overrides)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Records, budget rows and changesets"
    verification:
      - kind: other
        ref: "node scripts/spec-revise.mjs --check; verify-traceability.sh --strict; pnpm spec:api; pnpm spec:package; pnpm check:pr exit 0"
        status: pass
    human_judgment: false

duration: 12min
completed: 2026-12-03
status: complete
---

# Phase QD-118 Plan 07: The subject Summary

**`QadiSubject` is a read-only share of a kept-alive private atom, `SetSubject` is a redacted-args `Command.Service` that is its only write, and `@qadi/testing` builds the same state with `subjectState`.**

## Performance

- **Duration:** 12 min (approximate)
- **Completed:** 2026-12-03
- **Tasks:** 3
- **Files:** 2 created, 15 modified

## Subject shape built

- `SubjectState = UndefinedOr(Struct({ key: SubjectKey, subject: Option(Redacted(AuthSubjectWire)) }))`, the locked schema (prototype (d) found no reason to deviate).
- `const subjectAtom = Atom.make<SubjectState>(undefined).pipe(Atom.keepAlive)`, `const readOnlySubject = Atom.readable(get => get(subjectAtom))`, `QadiSubject = UiAtom.share(readOnlySubject, { name: "qadi/Subject", schema: SubjectState })`, `qadiReads = { qadiSubject: QadiSubject }`.
- `SetSubject extends Command.Service<SetSubject>()("qadi/SetSubject", { args: { key, subject } })`; `setSubjectLayer = SetSubject.toLayer(Effect.gen(...))` captures `AtomRegistry` and `registry.set(subjectAtom, args)`. `currentSubjectState` reads the registry's present state. Both are exported from `Subject.ts` and absent from the barrel.

## Budget row

`NOT_CALLABLE_PIN_BUDGET` gained `"packages/effect-ui/test/Subject.tst.ts": { callable: 1, constructable: 0 }` and AGENTS.md section 6 the matching row (`SetSubject.make` refuses an unredacted subject: refused through `Params<…>`). `[not-callable-pin]`, `[not-callable-control]` and `[not-callable-pin-table]` pass.

## Task Commits

1. **Task 1 (tracer): the subject, read and switched end to end** - `39bd7de1` (feat)
2. **Task 2: subjectState and the type pins** - `464f3b7e` (feat)
3. **Task 3: records and changesets** - `3688241f` (docs)

Trailer check printed `1` after each commit. Tracer gate: Task 1's vitest and house-style, typecheck, `spec:api` and oxlint all passed before Task 2.

## Evidence

`pnpm check:pr` last lines (`reports/118-07-check-pr.log`), exit 0 on the first run (no `EngineAgreement` timeout):

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

The lockfile gained 3 importer lines (`@qadi/testing` `link:../testing` under `packages/effect-ui`) and removed none; `^+.*resolution:` count in that commit is 0.

## Deviations from Plan

**1. [Plan wording] `subjectState` returns the defined member of `SubjectState`.**
The plan asked for the return type pinned equal to `SubjectState`, which includes `undefined`; a fixture that always returns a state cannot return the `undefined` member. The pin states `ReturnType<typeof subjectState>` equal to `NonNullable<SubjectState>` and `SubjectState` equal to that type or `undefined`. No rule or budget changed.

**2. [Plan wording] the fixture holds `AuthSubjectWire`, not `AuthSubject`.**
The plan wrote `Redacted<AuthSubject>`; `SubjectState` holds the wire form, so the fixture does too, with a typed `nobody` literal and no encode call. BEH-QD-890's type block now says `AuthSubjectWire`.

**3. [Plan wording] `SubjectKey.make` exists.** The assumption's fallback (`subjectKeyOf` in a test helper) was not needed; the fixture's default key uses the constructor.

**4. [Rule 1 - doc] a doc comment named `Command.make`, failing an acceptance count of 0.** Reworded in `Subject.ts`.

**Total deviations:** 0 auto-fixed bugs, 3 plan-wording notes, 1 comment fix. **Impact:** no existing expectation, budget row, rule or plant changed.

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None. T-118-16: `QadiSubject` has no `set`, type-pinned with a twin. T-118-17: the log test asserts `qadi/SetSubject` is logged, the attribute sentinel is not, and the redaction placeholder is. T-118-18: the key is `SetSubject`'s arg; nothing in the binding reads a key from page state or props. T-118-SC: `pnpm install` only linked `@qadi/testing`.

## Next Phase Readiness

- The decision layer plan provides `setSubjectLayer` and compares keys against `currentSubjectState`.
- EUI-05 and EUI-13 are declared again by later plans and are not marked complete here.

## Self-Check: PASSED

`packages/effect-ui/test/Subject.tst.ts` and `.changeset/testing-subject-state.md` exist; commits `39bd7de1`, `464f3b7e`, `3688241f` are ancestors of HEAD; `pnpm check:pr` exit 0; `spec-revise --check` passes.

---
*Phase: QD-118-binding*
*Completed: 2026-12-03*
