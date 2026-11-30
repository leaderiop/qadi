# Phase 105 RED evidence

phase_base: 0cda2bd87fc55e4d95af4c13586f77f6644fce14

`git diff "$PHASE_BASE" -- packages` is empty: every run below is on the unchanged tree.

## Base suites

| Command | Result |
| ------- | ------ |
| `pnpm vitest run packages/audit < /dev/null` | exit 0; Test Files 37 passed (37); Tests 736 passed (736) |
| `pnpm typecheck < /dev/null` | exit 0 (`tsc -b tsconfig.json && tsc -p tsconfig.test.json`) |

The six files this phase edits, passing tests per file as vitest reported them:

| File | Passing tests |
| ---- | ------------- |
| `packages/audit/test/CircuitBreaker.test.ts` | 28 |
| `packages/audit/test/CircuitBreakerTable.test.ts` | 16 |
| `packages/audit/test/CircuitBreakerTransition.test.ts` | 23 |
| `packages/audit/test/CircuitBreakerOptions.test.ts` | 39 |
| `packages/audit/test/AuditSinkDeadline.test.ts` | 15 |
| `packages/audit/test/AuditDecisionSinkLive.test.ts` | 36 |

Plan 105-02 appends the fixture run and the RED text.

## Fixture edit

Commit `9192e3fe` (`test(105-02): every breaker a test builds passes a zero probe bound`), on the unchanged source.

| Command | Result |
| ------- | ------ |
| `pnpm vitest run packages/audit < /dev/null` | exit 0; Test Files 37 passed (37); Tests 736 passed (736), equal to the base |
| `pnpm typecheck < /dev/null` | exit 0 |

The diff removes only an `OPTIONS`/`RULES` const, the four `makeCircuitBreaker({` literals of `CircuitBreaker.test.ts` and the property's `step({` literal; no assertion, expected value or title moved.

## RED

Commit `07b16aa8` (`test(105-02): a probe still running at the reset timeout is abandoned and its success dropped`), on the unchanged source (`git diff 0cda2bd8 -- packages/audit/src` is empty). Both rows sit under one top-level describe, `a live probe is not abandoned at the reset timeout (ADR-QD-158)`.

Command for both: `pnpm vitest run packages/audit/test/CircuitBreakerTransition.test.ts packages/audit/test/AuditSinkDeadline.test.ts -t "a live probe is not abandoned" < /dev/null` (exit 1; Tests 2 failed | 38 skipped).

### Row 1: `packages/audit/test/CircuitBreakerTransition.test.ts`

Title: `Observe at the reset keeps a claimed window whose probe can still be running, and the probe's success then closes it`

```
AssertionError: the claimed window waits for its probe, and the probe's success closes the breaker: expected [ …(4) ] to deeply equal [ StateHalfOpen{ …(4) }, …(3) ]

- Expected
+ Received

  [
-   StateHalfOpen {
-     "_tag": "HalfOpen",
-     "generation": 4,
-     "halfOpenAt": 1000,
-     "probeClaimed": true,
+   StateOpen {
+     "_tag": "Open",
+     "generation": 5,
+     "openedAt": 6000,
    },
-   undefined,
-   StateClosed {
-     "_tag": "Closed",
-     "consecutiveFailures": 0,
+   "Open",
+   StateOpen {
+     "_tag": "Open",
      "generation": 5,
+     "openedAt": 6000,
    },
-   "Closed",
+   undefined,
  ]
```

The Observe at the reset reopens the claimed window (generation 5, announced `Open`) and the probe's `Success({ generation: 4 })` is then dropped as stale.

### Row 2: `packages/audit/test/AuditSinkDeadline.test.ts`

Title: `a probe still running when the reset timeout passes settles, and its success closes the breaker`

```
AssertionError: the probe's success closed the breaker: expected [ 'WriteFailed/Staged', …(3) ] to deeply equal [ 'WriteFailed/Staged', …(3) ]

- Expected
+ Received

  [
    "WriteFailed/Staged",
    "Skipped/Staged",
    "Written/StageFailed",
-   "Written/Committed",
+   "Skipped/Staged",
  ]
```

Only the last element differs: the read at 10 s reopened the breaker, the probe's write at 11 s landed but its success was dropped, so the record after it is still refused.

The sink row's shape differs from the 3 s-per-call answers the context describes. The shipped audit doubles answer Ok, Fail, Die, Interrupt, Never or Latch and have no delayed Ok, and a hand-built port layer is refused by the audit hand-layer budget. What the row keeps: a reset of 5000, a probe still running at 5 s into its window, a second record reading the breaker 5 s into the window, and the probe's write landing. The probe is made long by a stage that runs to a 6 s deadline (`storeCallTimeout: "6 seconds"`), under `TestClock`.

### The check

`pnpm vitest run packages/audit --reporter=json --outputFile=reports/105-red.json < /dev/null`, then the JSON check:

```
red 2 failed 2 outside 0 unloaded 0 passed 736
```

Exactly the two rows fail, no other test fails, and no test file failed to load.

## Green

Commit `4820219f` (`fix(105-04): a claimed half-open window lasts as long as its probe can`). Command: `pnpm vitest run packages/audit --reporter=json --outputFile=reports/105-green.json < /dev/null` (exit 0), then the plan's JSON check:

```
probe 2 failed 0 unloaded 0 passed 739
```

739 is the base's 736, the two regressions and the one new sink refusal row. `pnpm typecheck`, `pnpm lint` and `pnpm circular` are green.
