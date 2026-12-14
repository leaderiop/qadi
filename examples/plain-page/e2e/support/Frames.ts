/**
 * Holds the page's animation frames until the spec releases them.
 *
 * The dock runs a matrix, a who-can, a diff and a replay in chunks and yields one animation frame after each chunk
 * (`runChunked`, the island's frame in `Mount.ts`), so a held frame holds the run after its first chunk: it stays running,
 * its stop drawn, for as long as the spec needs, in either build, with no fault armed and nothing timed (ledger L-114). The
 * page's own `requestAnimationFrame` is put back on release, and every frame asked for meanwhile is handed to it then.
 */
import type { Page } from "@playwright/test";

/** The page's frames, held since {@link holdFrames}; `release` hands them back and restores the page's own. */
export interface HeldFrames {
  readonly release: () => Promise<void>;
}

const RELEASE = "qadiReleaseHeldFrames";

export const holdFrames = async (page: Page): Promise<HeldFrames> => {
  await page.evaluate((name) => {
    const held = new Map<number, FrameRequestCallback>();
    const request = window.requestAnimationFrame.bind(window);
    const cancel = window.cancelAnimationFrame.bind(window);
    let next = 0;
    // Negative ids, so a held frame's id is never one the page's own scheduler handed out.
    window.requestAnimationFrame = (callback) => {
      next -= 1;
      held.set(next, callback);
      return next;
    };
    window.cancelAnimationFrame = (id) => {
      if (!held.delete(id)) cancel(id);
    };
    Reflect.set(window, name, () => {
      window.requestAnimationFrame = request;
      window.cancelAnimationFrame = cancel;
      for (const callback of held.values()) request(callback);
      held.clear();
      Reflect.deleteProperty(window, name);
    });
  }, RELEASE);
  return {
    release: () =>
      page.evaluate((name) => {
        const release: unknown = Reflect.get(window, name);
        if (typeof release === "function") release();
      }, RELEASE),
  };
};
