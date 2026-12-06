/**
 * Waits until the page's own decisions requests have gone quiet.
 *
 * `page.waitForLoadState("networkidle")` also waits for every other connection, and the dock holds one
 * open for as long as the page lives (the decision stream at `/__decisions`, read by a subject who holds
 * `devtools:read`), so it never settles for that subject. What the specs mean by "the network is quiet" is
 * that the client's re-checks, the `POST /__decide` requests, have all been answered and no new one starts,
 * so this tracks exactly those: none in flight, for a quiet window of `QUIET_MILLIS`.
 *
 * Listeners are attached before the page's requests so far are read, so a request that starts or finishes
 * in between is counted. Not a spec file: Playwright's `testMatch` takes only `*.spec.ts` and `*.test.ts`.
 */
import type { Page, Request } from "@playwright/test";

/** How long no `/__decide` request may be in flight before the page counts as quiet. */
const QUIET_MILLIS = 500;

const isDecide = (request: Request): boolean => new URL(request.url()).pathname === "/__decide";

export const decideQuiet = async (page: Page): Promise<void> => {
  const inFlight = new Set<Request>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let done: (() => void) | undefined;
  const quiet = new Promise<void>((resolve) => {
    done = resolve;
  });
  const settle = (): void => {
    clearTimeout(timer);
    if (inFlight.size === 0) timer = setTimeout(() => done?.(), QUIET_MILLIS);
  };
  const started = (request: Request): void => {
    if (!isDecide(request)) return;
    inFlight.add(request);
    settle();
  };
  const ended = (request: Request): void => {
    if (inFlight.delete(request)) settle();
  };
  page.on("request", started);
  page.on("requestfinished", ended);
  page.on("requestfailed", ended);
  try {
    for (const request of await page.requests()) {
      // A request with a response or a failure has already ended; it is no longer in flight.
      if (isDecide(request) && request.existingResponse() === null && request.failure() === null) inFlight.add(request);
    }
    settle();
    await quiet;
  } finally {
    clearTimeout(timer);
    page.off("request", started);
    page.off("requestfinished", ended);
    page.off("requestfailed", ended);
  }
};
