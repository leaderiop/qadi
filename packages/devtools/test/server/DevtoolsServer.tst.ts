/**
 * The server preset's compile-time refusals (ADR-QD-245, DVPRE-01): each field a server must
 * write, and the production list, is a type error when left out, and each refusal has a twin
 * that compiles with the one thing it names made valid.
 *
 * `devtoolsServer` returns a plain value, not an `Effect`, so its pins are bare and hold
 * whichever way `floatingEffect` is set (AGENTS.md section 6, `NOT_CALLABLE_PIN_BUDGET`).
 */
import { expect, test } from "tstyche";
import type { Permission, Redaction } from "@qadi/core";
import { devtoolsServer } from "../../src/server/index.ts";

declare const permission: Permission;
declare const redact: Redaction;

test("a server names its redaction: omitting `redact` does not compile, and naming one does", () => {
  expect(devtoolsServer).type.not.toBeCallableWith({
    environment: "Server",
    permission,
    deployment: "development",
  });
  expect(devtoolsServer).type.toBeCallableWith({
    environment: "Server",
    redact,
    permission,
    deployment: "development",
  });
});
