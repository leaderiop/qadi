/**
 * The states a Next newsroom spec may wait for, and its one quiet window.
 *
 * A spec never waits for `page.waitForLoadState("networkidle")`: once the dock has loaded it holds its decision
 * stream open for as long as the page lives, so the network never settles (the Effect UI newsroom's
 * `decideQuiet` in `e2e/support/Waits.ts` says why at length). Nor does it sleep: a fixed sleep is either too short on a busy host or
 * slower than the page. It waits for what the page shows, through one of the states below or a web-first `expect`.
 * The one exception is an absence ("nothing loads after a 403"), or a settling with nothing to show, which needs
 * time to pass; that is {@link quietFor}, which names its reason and holds this example's only `waitForTimeout`.
 *
 * Not a spec file: Playwright's `testMatch` takes only `*.spec.ts` and `*.test.ts`.
 */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

/**
 * React has hydrated the page: Next's App Router mounts its `next-route-announcer` from the client, so it is in the
 * document only once the client has taken the server's render over, and the dock's chord listener with it.
 */
export const pageHydrated = async (page: Page): Promise<void> => {
  await expect(page.locator("next-route-announcer")).toBeAttached({ timeout: 15_000 });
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
