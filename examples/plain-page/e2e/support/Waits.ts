/**
 * The states a plain-page spec may wait for, and its one quiet window.
 *
 * A spec never waits for `page.waitForLoadState("networkidle")`: the dock holds its decision stream open for as
 * long as the page lives, so the network never settles once the dock has loaded. Nor does it sleep: a fixed sleep
 * is either too short on a busy host or slower than the page. It waits for what the page shows, through one of the
 * states below or a web-first `expect`. The one exception is an absence ("nothing loads after a 403"), which needs
 * time to pass and has nothing to show; that is {@link quietFor}, which names its reason and holds this example's
 * only `waitForTimeout`.
 *
 * Not a spec file: Playwright's `testMatch` takes only `*.spec.ts` and `*.test.ts`.
 */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { explanationText } from "@qadi/devtools";
import type { DockExplanation } from "@qadi/devtools";
import { dock, dockHost, grid, tab } from "../dock.ts";

/**
 * The status strip's sentence for a connected stream. `@qadi/devtools`' `dockText` holds no such sentence: the
 * island's own `state/StatusStrip.ts` writes it, and it is not exported, so it is spelled here as the newsroom's
 * CLI spec spells it.
 */
const STREAM_CONNECTED = "stream · connected";

/**
 * The Decisions grid shows `rows` records: its `aria-rowcount` counts them and the header row, as the island's
 * `ariaRowCount` does.
 */
export const backlogLoaded = async (page: Page, rows: number, timeout = 30_000): Promise<void> => {
  await expect(grid(page)).toHaveAttribute("aria-rowcount", String(rows + 1), { timeout });
};

/** The status strip says the decision stream is connected. */
export const streamConnected = async (page: Page): Promise<void> => {
  await expect(dock(page).locator(".qd-strip-item--source")).toContainText(STREAM_CONNECTED, { timeout: 15_000 });
};

/** The tab whose name starts with `name` is selected, and its panel is shown. */
export const tabShown = async (page: Page, name: RegExp): Promise<void> => {
  const shown = tab(page, name);
  await expect(shown).toHaveAttribute("aria-selected", "true");
  const panel = await shown.getAttribute("aria-controls");
  expect(panel, "the selected tab names its panel").not.toBeNull();
  await expect(dock(page).locator(`[role="tabpanel"][id="${panel}"]`)).toBeVisible();
};

/**
 * The dock's polite region holds `sentence`: the run it announces has finished. The region is the island's, beside the open
 * dock's `region` rather than inside it, so it is found from the island's host.
 */
export const runFinished = async (page: Page, sentence: string): Promise<void> => {
  await expect(dockHost(page).locator('[aria-live="polite"]', { hasText: sentence })).not.toHaveCount(0);
};

/**
 * What {@link listenPolitely} answers: a wait for a sentence the polite region said since the listening began, or for any
 * one of several (a copy says one of three results, whichever the browser allowed), or for one matching a pattern (a
 * record summary, whose counts are the backlog's).
 */
export interface PoliteListener {
  /** Waits up to `timeout` ms (`expect.poll`'s default unless given), for a run that ends while the spec is elsewhere. */
  readonly heard: (sentence: string | ReadonlyArray<string> | RegExp, timeout?: number) => Promise<void>;
}

/**
 * Records every text the dock's polite region holds from now on, so a spec can wait for an action's sentence even when the
 * region's next summary of arriving records replaces it at once (the announcer replaces a user's action result with the
 * next record summary, `state/Announcer.ts`). Call it once the dock is open; the region lives as long as the open dock.
 */
export const listenPolitely = async (page: Page): Promise<PoliteListener> => {
  const said = await dockHost(page)
    .locator('[aria-live="polite"]')
    .evaluateHandle((region) => {
      const texts: Array<string> = [];
      new MutationObserver(() => texts.push(region.textContent ?? "")).observe(region, {
        childList: true,
        characterData: true,
        subtree: true,
      });
      return texts;
    });
  return {
    heard: (sentence, timeout) => {
      const matches =
        sentence instanceof RegExp
          ? (text: string): boolean => sentence.test(text)
          : (text: string): boolean => (typeof sentence === "string" ? [sentence] : sentence).includes(text);
      const what = sentence instanceof RegExp ? String(sentence) : typeof sentence === "string" ? sentence : sentence.join(" or ");
      return expect
        .poll(async () => (await said.evaluate((texts) => texts.slice())).some(matches), {
          message: `the polite region said ${what}`,
          ...(timeout === undefined ? {} : { timeout }),
        })
        .toBe(true);
    },
  };
};

/**
 * The empty log draws `explanation`'s card: the region its title names, holding its body, in the words `@qadi/devtools`'
 * `explanationText` gives the case (a log with rows names a notice by the same title, but draws no body). `timeout` is for a
 * card that waits on the model's own window (`Silent` is drawn 30 s after the stream connects).
 */
export const explanationShown = async (page: Page, explanation: DockExplanation, timeout?: number): Promise<void> => {
  const text = explanationText(explanation);
  expect(text, `${explanation._tag} has a card`).toBeDefined();
  const card = dock(page).getByRole("region", { name: text?.title ?? "", exact: true });
  await expect(card).toBeVisible(timeout === undefined ? {} : { timeout });
  await expect(card).toContainText(text?.body ?? "");
};

/** The lens is on: its toggle is pressed and the overlay's host is on the page. */
export const lensOn = async (page: Page): Promise<void> => {
  await expect(dock(page).getByRole("button", { name: "Lens" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".qd-lens-host")).toBeAttached();
};

/** The dock is dormant: the mount point holds no host, as before the probe's 200. */
export const dockDormant = async (page: Page): Promise<void> => {
  await expect(page.locator("#dock-mount > *")).toHaveCount(0);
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
