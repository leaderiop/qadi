import { readFileSync } from "node:fs";
import { describe, expect, it } from "@effect/vitest";
import * as Bounds from "../src/Bounds.ts";
import { MAX_UPSTREAMS } from "../src/Bounds.ts";

/**
 * Every constant of `Bounds.ts`, by name and value. A bound changes by editing this table and the module together, so the change
 * is reviewed as one (ADR-QD-249, T-127-104).
 */
const PINNED = {
  TERMINAL_CELL_BOUND: 64,
  EXPLAIN_TEXT_BOUND: 256,
  UNTRUSTED_ID_BOUND: 256,
  UNTRUSTED_REASON_BOUND: 1024,
  UNTRUSTED_LABEL_BOUND: 256,
  MAX_BACKLOG: 10_000,
  BACKLOG_DEFAULT: 20,
  MAX_UPSTREAMS: 16,
  LIST_DECISIONS_DEFAULT_LIMIT: 50,
  LIST_DECISIONS_MAX_LIMIT: 200,
  TOOL_FILTER_BOUND: 256,
  REDACT_PATHS_MAX: 32,
  REDACT_PATH_BOUND: 128,
  INPUT_TEXT_BOUND: 100_000,
  DECISION_ID_BOUND: 256,
  POLICY_REF_BOUND: 256,
  ACTION_BOUND: 256,
  AT_TEXT_BOUND: 64,
  DRAFT_COUNT_BOUND: 16,
  DRAFT_TEXT_BOUND: 100_000,
  CALL_DEADLINE_MILLIS: 10_000,
  CALL_RATE_PER_MINUTE: 60,
  CALL_CONCURRENCY: 4,
} as const;

describe("Bounds.ts", () => {
  it("exports exactly the pinned constants, so a new bound needs a pin", () => {
    expect(Object.keys(Bounds).toSorted()).toEqual(Object.keys(PINNED).toSorted());
  });

  it.each(Object.entries(PINNED))("pins %s to %d", (name, value) => {
    expect(Object.entries(Bounds).find(([exported]) => exported === name)?.[1]).toBe(value);
  });

  it("states each bound in a doc comment, so each has its reason", () => {
    const source = readFileSync(new URL("../src/Bounds.ts", import.meta.url), "utf8");
    for (const name of Object.keys(PINNED)) {
      expect(source, name).toMatch(new RegExp(`\\*/\\n(?:export const ${name} = )`));
    }
  });
});

describe("MAX_UPSTREAMS", () => {
  it("is the number of labels the dock's mount accepts", () => {
    // The CLI imports no `@qadi/devtools-ui` (AGENTS.md section 13c), so the dock's own constant is read where it is declared.
    const options = readFileSync(new URL("../../devtools-ui/src/Options.ts", import.meta.url), "utf8");
    const declared = /^export const MAX_UPSTREAMS = (\d+);$/m.exec(options);
    expect(declared).not.toBeNull();
    expect(MAX_UPSTREAMS).toBe(Number(declared?.[1]));
  });
});
