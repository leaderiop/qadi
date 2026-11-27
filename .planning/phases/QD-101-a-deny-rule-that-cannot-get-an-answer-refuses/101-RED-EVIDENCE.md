# Phase 101: RED evidence on the unchanged source

phase_base: 9a3743ce7eab4e9b6b64ef365e7661d1c97a546a

Every command below ran with stdin closed against a tree where `git diff 9a3743ce -- packages/core/src` is empty, so each failure is the unfixed
readers'. The mutation base (`101-mutation-base.json`) was taken first, on the same tree, and committed as `4e0882b6 docs(101-01): record the mutation base`.

Failure lines are copied verbatim from vitest's output (it elides long values with `…`).

## Command 1

`pnpm vitest run packages/core/test/UndeterminedDeny.test.ts < /dev/null` exits 1: 18 failed, 8 passed of 26. All 18 fail on an assertion
(a verdict, a reason, a predicate or a sentence); none on a compile, import or load error.

### packages/core/test/UndeterminedDeny.test.ts

- `an undetermined deny row refuses in evaluate (ADR-QD-214) > a relationship no resolver could confirm refuses under DenyOverrides`
  - AssertionError: a relationship no resolver could confirm under DenyOverrides: expected true to be false
- `an undetermined deny row refuses in evaluate (ADR-QD-214) > a relationship no resolver could confirm refuses under FirstApplicable`
  - AssertionError: a relationship no resolver could confirm under FirstApplicable: expected true to be false
- `an undetermined deny row refuses in evaluate (ADR-QD-214) > a history that is not available refuses under DenyOverrides`
  - AssertionError: a history that is not available under DenyOverrides: expected true to be false
- `an undetermined deny row refuses in evaluate (ADR-QD-214) > a history that is not available refuses under FirstApplicable`
  - AssertionError: a history that is not available under FirstApplicable: expected true to be false
- `an undetermined deny row refuses in evaluate (ADR-QD-214) > a reference the subject does not carry refuses under DenyOverrides`
  - AssertionError: a reference the subject does not carry under DenyOverrides: expected true to be false
- `an undetermined deny row refuses in evaluate (ADR-QD-214) > a reference the subject does not carry refuses under FirstApplicable`
  - AssertionError: a reference the subject does not carry under FirstApplicable: expected true to be false
- `an undetermined deny row refuses in evaluate (ADR-QD-214) > a null cell in a comparison refuses under DenyOverrides`
  - AssertionError: a null cell in a comparison under DenyOverrides: expected true to be false
- `an undetermined deny row refuses in evaluate (ADR-QD-214) > a null cell in a comparison refuses under FirstApplicable`
  - AssertionError: a null cell in a comparison under FirstApplicable: expected true to be false
- `an undetermined deny row refuses in evaluate (ADR-QD-214) > a text cell in a numeric comparison refuses under DenyOverrides`
  - AssertionError: a text cell in a numeric comparison under DenyOverrides: expected true to be false
- `an undetermined deny row refuses in evaluate (ADR-QD-214) > a text cell in a numeric comparison refuses under FirstApplicable`
  - AssertionError: a text cell in a numeric comparison under FirstApplicable: expected true to be false
- `an undetermined deny row refuses in evaluate (ADR-QD-214) > under FirstApplicable the first applicable row is the undetermined deny row`
  - AssertionError: expected true to be false
- `an undetermined deny row refuses in evaluate (ADR-QD-214) > under PermitOverrides an undetermined deny row names itself when no permit applies`
  - AssertionError: expected 'no rule applied' to equal 'rules[0] could not be established'
- `an undetermined deny row refuses in toPredicate (ADR-QD-214) > a history that is not available folds the whole table to False under DenyOverrides`
  - AssertionError: expected { _tag: 'True' } to deeply equal { _tag: 'False' }
- `an undetermined deny row refuses in toPredicate (ADR-QD-214) > a reference the subject does not carry folds the whole table to False under DenyOverrides`
  - AssertionError: expected { _tag: 'Negate', predicate: { …(4) } } to deeply equal { _tag: 'False' }
- `an undetermined deny row refuses in toPredicate (ADR-QD-214) > a column that is not comparable admits no row, and the predicate agrees with evaluate`
  - AssertionError: predicate on level null: expected true to equal false
- `the explanation says an undetermined deny row applies (ADR-QD-214) > a table read under DenyOverrides states it`
  - AssertionError: expected 'a rule table where any applying deny …' to include ', and a deny row whose condition cann…'
- `the explanation says an undetermined deny row applies (ADR-QD-214) > a table read under FirstApplicable states it`
  - AssertionError: expected 'a rule table where the first row that…' to include ', and a deny row whose condition cann…'
- `the explanation says an undetermined deny row applies (ADR-QD-214) > a table with a deny row states it, and a table with none does not`
  - AssertionError: expected 'a rule table where any applying permi…' to include ', and a deny row whose condition cann…'

Which entry covers which case of the plan:

- relationship, acted (`scope: "Any"`), ReferenceAbsent (`subject("manager")`), `null` cell and string cell (`"3"`), each under DenyOverrides and FirstApplicable: the ten `refuses under` entries;
- FirstApplicable with the undetermined deny row at index 1: `under FirstApplicable the first applicable row is the undetermined deny row`;
- the PermitOverrides reason: `under PermitOverrides an undetermined deny row names itself when no permit applies` (`no rule applied` today);
- toPredicate: the acted and ReferenceAbsent tables fold to `False` under DenyOverrides, and the `level` table admits the `null` row on the base;
- explain: the three `the explanation says ...` entries (the sentence `, and a deny row whose condition cannot be established applies:` is absent).

## Command 2: the pins

`pnpm vitest run packages/core/test/UndeterminedDeny.test.ts -t "is kept" < /dev/null` exits 0 with `8 passed | 18 skipped`. The eight pins:

- `what an established answer already meant is kept (ADR-QD-214) a subject attribute with no answer does not apply in a deny row`
- `what an established answer already meant is kept (ADR-QD-214) a resource with no such key does not apply in a deny row`
- `what an established answer already meant is kept (ADR-QD-214) no signature on file does not apply in a deny row`
- `what an established answer already meant is kept (ADR-QD-214) an undetermined permit row does not apply, so the next row decides`
- `what an established answer already meant is kept (ADR-QD-214) an undetermined permit row alone leaves no rule applied`
- `what an established answer already meant is kept (ADR-QD-214) not over an unwired relationship still permits`
- `what an established answer already meant is kept (ADR-QD-214) not over an unwired relationship in a deny row still refuses`
- `what an established answer already meant is kept (ADR-QD-214) a broken history lookup in a deny row fails the evaluation`

Pin count: 8. Each goes through the sequential and `concurrency: "unbounded"` helper, which asserts the two traces (or, for the failing lookup, the two failure tags) are equal.

`pnpm vitest run packages/core/test/UndeterminedDeny.test.ts -t "refuses in|explanation says" < /dev/null` exits 1 (`18 failed | 8 skipped`): the RED selection is non-empty and red, so a selection of zero tests cannot pass for it.

## Command 3: the red window

`node .planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-red-window.mjs --self-test < /dev/null` exits 0 and reports `self-test: 5 cases checked`
(a failure inside an opened describe passes; the same failure with its key not opened fails; a failure in another describe of the same file fails; a load
message fails; zero tests fails).

`node .planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-red-window.mjs --open evaluate,toPredicate,explain packages/core/test/UndeterminedDeny.test.ts < /dev/null`
exits 0, prints no `OUTSIDE ::` line (every pin passes and every failing test sits in its describe) and ends with the count lines:

- `open: evaluate :: 12 failing`
- `open: toPredicate :: 3 failing`
- `open: explain :: 3 failing`

The window states the still-red set once: `evaluate` is closed by 101-04, `toPredicate` and `predicate-agreement` by 101-10, `explain` by 101-09.

## Command 4: the agreement properties on the base, after the generators draw undetermined answers

`pnpm vitest run packages/core/test/Predicate.test.ts < /dev/null` exits 0 (107 passed) with the translatable `leaf` generator also drawing
`hasResourceAttribute("ownerId", eq(subject("manager")))` (the `tenant` subject carries no `manager`). `pnpm vitest run packages/core/test/Predicate.test.ts
packages/core/test/Simplify.test.ts packages/core/test/Evaluate.test.ts < /dev/null` exits 0 (358 passed). Seeds, `numRuns` and assertions of every property are
unchanged. The three agreement properties:

- `PROPERTY: the two interpreters agree, row by row` (seed 1024): passes on the base (both interpreters agree on the old reading). 10 of the 120 sampled policies hold a Deny row (any
  row whose effect is not `Permit`) over a leaf that can be undetermined (`hasActed`, `hasNotActed`, an absent reference, a `level` comparison).
- `PROPERTY: a translation that succeeds agrees with the evaluator on every row, and a failure is typed` (seed 4096): passes on the base (both interpreters agree on the old
  reading). 19 of the 120 sampled policies hold such a Deny row.
- `PROPERTY: a port that dies reads as a port that fails, through both interpreters` (seed 8192): passes on the base (both interpreters agree on the old reading). 15 of the 120
  sampled policies hold such a Deny row.

The counts come from the policy shape alone, measured with a temporary counter that was removed before the commit. They turn red when the walk changes (the evaluator then
refuses a row the translation still lets through) and green again when the translation moves; `101-red-window.mjs` names them `predicate-agreement`, closed by the plan that
moves the translation.

## Command 5: the generators

`policyArbitrary()`, `policyArbitrary({ maxDepth: 3 })` and `policyArbitrary({ draws: "shapes" })` produce the same 300 policies as the unchanged helper for seeds 1, 99, 1024 and 4096
(compared as JSON against `git show HEAD:packages/core/test/helpers.ts` in a scratch test, removed before the commit). `policyArbitrary({ draws: "answers" })` reaches all 16
tags over 2000 samples; `answerWorldArbitrary` draws `level` absent in 90 of 500 worlds, draws `NaN`, and never writes a property as `undefined`.

## Addendum 2026-11-27 (plan 101-10): one RED expectation amended

Case: `an undetermined deny row refuses in toPredicate (ADR-QD-214)`, formerly `a reference the subject does not carry folds the whole table to False under DenyOverrides`, now
`a reference the subject does not carry refuses every row that has the column under DenyOverrides` (same describe, so the red-window key is unchanged). No other RED case was touched.

Reason: the original expectation was the constant `{ _tag: "False" }`. That conflicts with D-23 ("a missing key is not undetermined"), with INV-QD-018 (a row with no `ownerId` key is
admitted by `evaluate`, because an absent value is established before an absent reference) and with 101-10's must_have 5 (the same table over a NOT NULL `tenantId` must refuse in
`compilePrismaWhere` as `NullOnNonNullableColumn`, which a constant `False` would never reach). The orchestrator decided, in autonomous mode, to amend the expected value only: the
case now asserts, through `evaluatePredicate` and through `evaluate` in the same test, that `ownerId: "u-2"` and `ownerId: null` are refused and a row with no `ownerId` key is admitted.

Still RED on the phase base: the base translation of the table is the one recorded above, `{ _tag: 'Negate', predicate: { …(4) } }`, i.e. `Not(Compare(ownerId, Eq, undefined))`.
On the row `ownerId: "u-2"` that comparison is `ReferenceAbsent`, which does not hold, so the negation admits the row: the first assertion, `predicate on ownerId "u-2"`, fails with
`expected true to equal false` against the base. (Reasoned from the recorded base output; it was not re-run on a base checkout.)

Amendment approved by the owner on 2026-11-27.
