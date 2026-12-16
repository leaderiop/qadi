/**
 * The states a newsroom spec may wait for, and its one quiet window.
 *
 * A spec never waits for `page.waitForLoadState("networkidle")`: the dock holds its decision stream open for as
 * long as the page lives, so the network never settles once the dock has loaded ({@link decideQuiet} says why at
 * length). Nor does it sleep: a fixed sleep is either too short on a busy host or slower than the page. It waits for
 * what the page shows, through one of the states below or a web-first `expect`. The one exception is an absence
 * ("nothing loads after a 403", "nothing is asked of the proxy"), which needs time to pass and has nothing to show;
 * that is {@link quietFor}, which names its reason and holds this example's only `waitForTimeout`.
 *
 * Not a spec file: Playwright's `testMatch` takes only `*.spec.ts` and `*.test.ts`.
 */
import { expect, test } from "@playwright/test";
import type { Page, Request } from "@playwright/test";

/** How long no `/__decide` request may start before the page counts as quiet. */
const QUIET_MILLIS = 500;

const isDecide = (request: Request): boolean => new URL(request.url()).pathname === "/__decide";

/**
 * The page's own decisions requests have gone quiet: none is in flight, and none starts in a {@link quietFor} window of
 * `QUIET_MILLIS` after the last one ended.
 *
 * `page.waitForLoadState("networkidle")` also waits for every other connection, and the dock holds one open for as long
 * as the page lives (the decision stream at `/__decisions`, read by a subject who holds `devtools:read`), so it never
 * settles for that subject. What the specs mean by "the network is quiet" is that the client's re-checks, the
 * `POST /__decide` requests, have all been answered and no new one starts, so this tracks exactly those. Listeners are
 * attached before the page's requests so far are read, so a request that starts or finishes in between is counted.
 */
export const decideQuiet = async (page: Page): Promise<void> => {
  const inFlight = new Set<Request>();
  let starts = 0;
  let drained: (() => void) | undefined;
  const started = (request: Request): void => {
    if (!isDecide(request)) return;
    inFlight.add(request);
    starts += 1;
  };
  const ended = (request: Request): void => {
    if (inFlight.delete(request) && inFlight.size === 0) drained?.();
  };
  page.on("request", started);
  page.on("requestfinished", ended);
  page.on("requestfailed", ended);
  try {
    for (const request of await page.requests()) {
      // A request with a response or a failure has already ended; it is no longer in flight.
      if (isDecide(request) && request.existingResponse() === null && request.failure() === null) inFlight.add(request);
    }
    for (;;) {
      if (inFlight.size > 0) {
        await new Promise<void>((resolve) => {
          drained = resolve;
        });
      }
      const before = starts;
      await quietFor(page, QUIET_MILLIS, "no /__decide request starts once the last one was answered");
      if (starts === before && inFlight.size === 0) return;
    }
  } finally {
    page.off("request", started);
    page.off("requestfinished", ended);
    page.off("requestfailed", ended);
  }
};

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

/** What {@link listenPolitely} answers: a wait for a sentence the dock's polite region said since the listening began. */
export interface PoliteListener {
  readonly heard: (sentence: string) => Promise<void>;
}

/**
 * Records every text the open dock's polite region holds from now on, so a spec can wait for an action's sentence even
 * when the region's next summary of arriving records replaces it at once (`state/Announcer.ts` does, on its 3 s tick,
 * and a run is flaky that reads the region's current text instead). Call it once the dock is open, before the action.
 * The page's own `[aria-live]` regions are not read: the region is found beside the dock's `region` in the island's root.
 */
export const listenPolitely = async (page: Page): Promise<PoliteListener> => {
  const said = await page
    .getByRole("region", { name: "Qadi devtools" })
    .evaluateHandle((region) => {
      const texts: Array<string> = [];
      const root = region.getRootNode();
      const live = root instanceof ShadowRoot ? root.querySelector('[aria-live="polite"]') : null;
      if (live === null) throw new Error("the dock's polite region is not in the island's root");
      new MutationObserver(() => texts.push(live.textContent ?? "")).observe(live, {
        childList: true,
        characterData: true,
        subtree: true,
      });
      return texts;
    });
  return {
    heard: (sentence) =>
      expect
        .poll(async () => (await said.evaluate((texts) => texts.slice())).includes(sentence), {
          message: `the polite region said ${sentence}`,
        })
        .toBe(true),
  };
};
