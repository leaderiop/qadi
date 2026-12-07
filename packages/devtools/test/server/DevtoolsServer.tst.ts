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

test("a server names its permission: omitting `permission` does not compile, and naming one does", () => {
  expect(devtoolsServer).type.not.toBeCallableWith({
    environment: "Server",
    redact,
    deployment: "development",
  });
  expect(devtoolsServer).type.toBeCallableWith({
    environment: "Server",
    redact,
    permission,
    deployment: "development",
  });
});

test("a server names its deployment: omitting `deployment` does not compile, and naming one does", () => {
  expect(devtoolsServer).type.not.toBeCallableWith({
    environment: "Server",
    redact,
    permission,
  });
  expect(devtoolsServer).type.toBeCallableWith({
    environment: "Server",
    redact,
    permission,
    deployment: "development",
  });
});

test("production names the routes it mounts: without `allowInProduction` it does not compile", () => {
  expect(devtoolsServer).type.not.toBeCallableWith({
    environment: "Server",
    redact,
    permission,
    deployment: "production",
  });
  expect(devtoolsServer).type.toBeCallableWith({
    environment: "Server",
    redact,
    permission,
    deployment: "production",
    allowInProduction: ["diagnostics"],
  });
});

test("production names at least one route: an empty `allowInProduction` does not compile", () => {
  expect(devtoolsServer).type.not.toBeCallableWith({
    environment: "Server",
    redact,
    permission,
    deployment: "production",
    allowInProduction: [],
  });
  expect(devtoolsServer).type.toBeCallableWith({
    environment: "Server",
    redact,
    permission,
    deployment: "production",
    allowInProduction: ["backlog", "diagnostics"],
  });
});

declare const either: "development" | "production";
declare const development: "development";
declare const production: "production";

test("a deployment typed as either member and given `allowInProduction` does not compile", () => {
  expect(devtoolsServer).type.not.toBeCallableWith({
    environment: "Server",
    redact,
    permission,
    deployment: either,
    allowInProduction: ["diagnostics"],
  });
  expect(devtoolsServer).type.toBeCallableWith({
    environment: "Server",
    redact,
    permission,
    deployment: production,
    allowInProduction: ["diagnostics"],
  });
});

test("a deployment typed as either member and given no `allowInProduction` does not compile", () => {
  expect(devtoolsServer).type.not.toBeCallableWith({
    environment: "Server",
    redact,
    permission,
    deployment: either,
  });
  expect(devtoolsServer).type.toBeCallableWith({
    environment: "Server",
    redact,
    permission,
    deployment: development,
  });
});
