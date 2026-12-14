/**
 * The states a newsroom spec may wait for, and its one quiet window.
 *
 * A spec never waits for `page.waitForLoadState("networkidle")`: the dock holds its decision stream open for as
 * long as the page lives, so the network never settles once the dock has loaded (`decideQuiet.ts` says why at
 * length). Nor does it sleep: a fixed sleep is either too short on a busy host or slower than the page. It waits for
 * what the page shows, through one of the states below or a web-first `expect`. The one exception is an absence
 * ("nothing loads after a 403", "nothing is asked of the proxy"), which needs time to pass and has nothing to show;
 * that is {@link quietFor}, which names its reason and holds this example's only `waitForTimeout`.
 *
 * Not a spec file: Playwright's `testMatch` takes only `*.spec.ts` and `*.test.ts`.
 */
import { test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { decideQuiet } from "../decideQuiet.ts";

/**
 * The client has adopted the server's render and asked for its startup re-check, and its decisions requests are
 * quiet, read as `hydration.spec.ts` reads it: from the client's own message log (`window.newsroomE2e`), which only
 * the e2e build installs, so this state is for the production project.
 */
export const pageAdopted = async (page: Page): Promise<void> => {
  await page.waitForFunction(() => (window.newsroomE2e?.decisionFetches().length ?? 0) > 0);
  await decideQuiet(page);
};

/**
 * Lets `millis` pass with nothing to wait for, so that something that would wrongly happen has had its time to.
 *
 * `reason` says what the window gives time to, and is recorded on the test's annotations so a report reads why
 * the test waited. This is the example's only `waitForTimeout`.
 */
export const quietFor = async (page: Page, millis: number, reason: string): Promise<void> => {
  test.info().annotations.push({ type: "quiet window", description: `${millis} ms: ${reason}` });
  await page.waitForTimeout(millis);
};
