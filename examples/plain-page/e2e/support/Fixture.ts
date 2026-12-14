/**
 * The `test` every plain-page journey takes: each test owns a namespaced backlog on the decision stream.
 *
 * Before the test's page loads, the automatic `ns` fixture sets the `qadi-fixture` cookie the preview reads
 * (`fixture/Backlog.ts`): the test's namespace, derived from its id so it is the same on every run and differs between
 * tests, and the `backlog`, `seed` and `mode` options (5,000, 7 and none unless a spec says otherwise with `test.use`). The page's own
 * 42 records stay beside the backlog, so a loaded log shows {@link rowsFor} rows.
 *
 * Not a spec file: Playwright's `testMatch` takes only `*.spec.ts` and `*.test.ts`.
 */
import { createHash } from "node:crypto";
import { test as base } from "@playwright/test";
import { FIXTURE_COOKIE, fixtureValue } from "../../fixture/Backlog.ts";
import type { FixtureMode } from "../../fixture/Backlog.ts";

export { expect } from "@playwright/test";
export { INSPECTED_DENIAL, MODE_LOG, REASKED, evaluationIdOf } from "../../fixture/Backlog.ts";

/** The records `main.ts` merges beside the stream: 40 decisions and one pair. */
const PAGE_RECORDS = 42;

/** How many rows the log shows once a backlog of `backlog` decisions has loaded beside the page's own records. */
export const rowsFor = (backlog: number): number => backlog + PAGE_RECORDS;

export interface BacklogOptions {
  /** How many decisions the stream's backlog holds. */
  readonly backlog: number;
  /** The seed the backlog's subjects and verdicts are drawn with. */
  readonly seed: number;
  /** A state for the dock to explain in place of the backlog (`fixture/Backlog.ts`' `FixtureMode`), or none. */
  readonly mode: FixtureMode | undefined;
}

export const test = base.extend<BacklogOptions & { readonly ns: string }>({
  backlog: [5_000, { option: true }],
  seed: [7, { option: true }],
  mode: [undefined, { option: true }],
  ns: [
    async ({ context, backlog, seed, mode }, use, testInfo) => {
      const ns = `t-${createHash("sha256").update(testInfo.testId).digest("hex").slice(0, 8)}`;
      await context.addCookies([
        { name: FIXTURE_COOKIE, value: fixtureValue({ ns, backlog, seed, mode }), domain: "127.0.0.1", path: "/" },
      ]);
      await use(ns);
    },
    { auto: true },
  ],
});
