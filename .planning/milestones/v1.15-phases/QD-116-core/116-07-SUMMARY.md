---
phase: QD-116-core
plan: 07
subsystem: core
tags: [subject-key, effect-crypto, sha-256, hmac, memo, spec, changeset, effect]

requires:
  - phase: QD-116-core plan 04
    provides: the branded SubjectKey and its schema
  - phase: QD-116-core plan 06
    provides: the CCR-QD-509 row this plan extends
provides:
  - "@qadi/core exports subjectKeyOf: id#digest over canonicalKey of the subject's id, roles, permissions and attributes, SHA-256 unkeyed (Digest) or HMAC-SHA-256 keyed (Mac), unpadded base64url, memoised per subject object"
affects: [QD-116-core plans 08 to 11]

actuals:
  tokens: 106000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns: ["two unnamed Effect.fn bodies behind overloaded function declarations", "const WeakMap memo keyed per Mac.Key then per subject object, successes only", "Effect.fromResult turns a KeyRefusal Result into a typed failure"]

key-files:
  created:
    - packages/core/test/SubjectKey.tst.ts
  modified:
    - packages/core/src/SubjectKey.ts
    - packages/core/src/index.ts
    - packages/core/test/SubjectKey.test.ts
    - packages/core/test/surface.test.ts
    - spec/overview.md
    - spec/behaviors/19-hydration.md
    - spec/traceability.md
    - spec/README.md
    - .changeset/core-subject-key.md

key-decisions:
  - "subjectKeyOf opens no span and logs nothing, so neither the key nor the subject can leak through an annotation"
  - "the keyed overload takes a caller-built Mac.Key (no raw secret per call); the memo is per key then per subject object"
  - "a refusal is never memoised: only successes are stored"

requirements-completed: [CWIRE-02, CWIRE-09]

duration: about 15min
completed: 2026-12-03
status: complete
plan_head_before: 54818121e60de50053e5a3ccaffc2127e735db98
plan_head_after: 0f8a8d6d48408bd880842f00d8b3f824364612c8
commits: 3
---

# Phase QD-116 Plan 07: The subject key Summary

**`subjectKeyOf(subject)` and `subjectKeyOf(subject, key)` give `id#digest`, the digest being SHA-256 (needs `Digest`, fails only with `KeyRefusal`) or HMAC-SHA-256 under a caller-built `Mac.Key` (needs `Mac`, also `CryptoError`) of the UTF-8 text of `canonicalKey({ id, roles, permissions, attributes })`, in unpadded base64url, remembered per subject object.**

## Accomplishments
- `SubjectKey.ts`: module-private `keyText` (canonicalKey then `TextEncoder`), `render` (brands `${id}#${Base64Url.encode(digest)}` through the file's own `Brand.nominal`), two unnamed `Effect.fn` bodies, and an overloaded `subjectKeyOf`. Memo: `const unkeyedMemo = new WeakMap<AuthSubject, SubjectKey>()` and `const keyedMemo = new WeakMap<Mac.Key, WeakMap<AuthSubject, SubjectKey>>()`. No Node built-in, no global `crypto`, no die, no `let`/`var`. Existing effect modules used: `effect/crypto/Digest`, `effect/crypto/Mac`, `effect/crypto/CryptoError` (type), `effect/encoding/Base64Url`, `Effect.fromResult` (confirmed in the installed 4.2.0 `Effect.ts`).
- Barrel and `ROOT_VALUES` (`subjectKeyOf`).
- Records: BEH-QD-883 in `19-hydration.md`, an overview row, traceability rows (the BEH row, the widened `SubjectKey.test.ts` row, a new `SubjectKey.tst.ts` row), CCR-QD-509 extended with the new revisions, and the existing `.changeset/core-subject-key.md` (minor) extended with a paragraph.

## Evidence
- New tests: 17 in `SubjectKey.test.ts` (5 existing schema cases, 1 tracer, 3 properties of 60 runs each, 6 edges, 2 memo) and 1 type test file with two positive pins and no negative pin, so no `NOT_CALLABLE_PIN_BUDGET` row. Properties: insertion-order independence, sensitivity to add/remove/change of a role, permission or attribute (keyed and unkeyed), keyed against unkeyed and two HMAC keys. Edges: function, class instance and cycle refusals equal `canonicalKey`'s own `KeyRefusal` and are not remembered; digest width and `id.length + 44` for four ids including `""` and non-ASCII; one-byte HMAC key works and an empty one is refused by `Mac.key`; `{a,b}` against `{ab}`; equal subjects in two objects; `a#b`; empty, `anonymous` and empty id; `0.1 + 0.2` against `0.3`. Memo: counting `Digest` and `Mac` layers see one call per subject object (and per key), two for an equal subject in another object.
- `pnpm check:pr`: exit 0. `Test Files 345 passed`, `Tests 8780 passed` (plan 06: 8768); second project 34 files, 570 tests; `house-style: 698 file(s) clean (3 declared switch(es), 96 type-test file(s))`; `api-surface: 971 export(s)` (970 before); `package-install: 9 package(s) ... 554 runtime export(s)`. Tail of `reports/116-07-check-pr.log`:

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
```

- New id: BEH-QD-883, from `node scripts/next-id.mjs BEH`.
- `actuals.tokens` is chars/4 over the realized diff outside `.planning`; most of it is the two very long CCR and traceability rows rewritten whole, so it reads high against the estimate.

## Task Commits
1. **Task 1 (tracer): subjectKeyOf, barrel, surface, first test** - `76ff2016` (feat)
2. **Task 2: properties, edges, memo and type pins** - `eecdbbba` (test); no src gap showed, so no fix commit
3. **Task 3: records, changeset** - `0f8a8d6d` (docs)

## Deviations from Plan

**1. [Rule 3 - Blocking] Commit trailer names Sonnet 5.5, not Opus 5.5** - as in plans 01 to 06; one `Co-Authored-By:` line per commit, trailer check printed 1 for all three.

**2. [Note] `.changeset/core-subject-key.md` already existed (plan 116-04 wrote it).** The plan lists it as new; it was extended with one paragraph instead of replaced. My first write overwrote it; I restored it from git before staging, so the committed file keeps the original text.

**3. [Note] Task 2 had no RED failure.** Task 1's implementation already satisfied every case, so the cases landed in one `test(...)` commit, as the plan allows. `assertEffectProperty` takes one arbitrary (a variadic version did not typecheck).

**Total deviations:** 1 attribution, 2 notes. **Impact:** none on any existing wire, tag or test.

## Issues Encountered
None blocking. Slips of my own, fixed before commit: BSD `sed -i` needing `''`, and the variadic property helper's typing.

## Known Stubs
None.

## Threat Flags
None beyond the plan's register. T-116-20 is met by a caller-built opaque `Mac.Key`, no span and no log; T-116-21 is stated in BEH-QD-883 and the changeset; T-116-23 by the typed-refusal tests; T-116-22 is plan 116-10's.

## User Setup Required
None.

## Next Phase Readiness
`subjectKeyOf` is in core for plan 116-10, which derives the key from the session subject and compares it with the one a request presents. CCR-QD-509 stays open.

## Self-Check: PASSED
- Files exist: `packages/core/src/SubjectKey.ts`, `packages/core/test/SubjectKey.test.ts`, `packages/core/test/SubjectKey.tst.ts`, `.changeset/core-subject-key.md`.
- Commits `76ff2016`, `eecdbbba`, `0f8a8d6d` are ancestors of HEAD.
- Acceptance: forbidden-token grep 0; `^export function subjectKeyOf` 3; `new WeakMap` 3; `FastCheck` in the test 23; `not.toBeCallableWith` in the tst 0; `subjectKeyOf` in `spec/overview.md` 2 and `19-hydration.md` 7; trailer check 1 on all three commits; `pnpm check:pr` exit 0.

---
*Phase: QD-116-core*
*Completed: 2026-12-03*
