/**
 * Pins that a guarded store call takes no probe bound of its own.
 *
 * The breaker's probe bound is the call's deadline by construction (ADR-QD-219), so an option that
 * let a caller choose another would bring back the convention this module removed.
 * `makeGuardedStoreCall` returns an `Effect`, so the refusal is stated through the parameter type
 * and not on the function itself, and holds whichever way `floatingEffect` is set (AGENTS.md
 * section 6).
 */
import type * as Duration from "effect/Duration";
import { expect, test } from "tstyche";
import { AuditWriteError } from "../src/AuditTrailPort.ts";
import { trailBreakerTransitionsTotal } from "../src/CircuitBreaker.ts";
import { makeGuardedStoreCall } from "../src/GuardedStoreCall.ts";

type Params<F> = F extends (...args: infer A) => unknown ? (...args: A) => void : never;

declare const zero: Duration.Duration;

test("a guarded store call takes no probe bound: its deadline is the bound", () => {
  expect<Params<typeof makeGuardedStoreCall>>().type.toBeCallableWith({
    failureThreshold: 5,
    resetTimeoutMs: 30_000,
    storeCallTimeout: "5 seconds",
    transitions: trailBreakerTransitionsTotal,
    storeError: AuditWriteError,
  });
  expect<Params<typeof makeGuardedStoreCall>>().type.not.toBeCallableWith({
    failureThreshold: 5,
    resetTimeoutMs: 30_000,
    storeCallTimeout: "5 seconds",
    transitions: trailBreakerTransitionsTotal,
    storeError: AuditWriteError,
    probeBound: zero,
  });
});
