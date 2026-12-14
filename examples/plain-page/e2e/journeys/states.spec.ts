/**
 * The explanation cards a viewer sees when the log has nothing to show, each reached in a real browser and scanned by axe in
 * both schemes and both builds (DVVER-02, INV-QD-517).
 *
 * `?log=empty` mounts the dock with the routes' `url` and no in-page records, so the log shows only what the routes say, and
 * the fixture cookie's `mode:` (`fixture/Backlog.ts`) chooses what they say: the stream refused (`Refused`), or connected and
 * empty beside a reading that leaves it silent (`Silent`), reports no `DecisionSink` (`SinkAbsent`) or shows another
 * process's calls (`ForeignLog`). `?log=none` mounts with no source at all (`NoSource`); a production page, whose on-demand
 * mount probes only a `url`, stays dormant after the chord instead (`OnDemand.ts`). Each card's title and body are the ones
 * `@qadi/devtools`' `explanationText` gives its case, read through `explanationShown`, never retyped here.
 */
import type { Page } from "@playwright/test";
import { DockExplanation } from "@qadi/devtools";
import { TOGGLE_CHORD, allowProbe, openDock, pill } from "../dock.ts";
import { scanBoth } from "../support/Axe.ts";
import { MODE_LOG, expect, test } from "../support/Fixture.ts";
import { dockDormant, explanationShown, quietFor, streamConnected } from "../support/Waits.ts";

/** Opens the dock on the page at `path`: a development page draws its pill at load, so the chord waits for it there. */
const openAt = async (page: Page, path: string): Promise<void> => {
  await page.goto(path);
  if (test.info().project.name === "development") await expect(pill(page)).toBeVisible();
  await openDock(page);
};

/** The guards the page registers: the one over the host widget's marker, which the `SinkAbsent` body counts. */
const PAGE_GUARDS = 1;

/**
 * The model's silence window, 30 s from the stream's connection (`SILENCE_WINDOW_MILLIS` in `@qadi/devtools`' `Explanation.ts`,
 * which the package does not export).
 */
const SILENCE_WINDOW = 30_000;

test.describe("the explanation cards, reached and scanned (DVVER-02)", () => {
  test.describe("the decision stream refused", () => {
    test.use({ backlog: 0, mode: "refused" });

    test("a 403 on the decisions route draws the Refused card, which carries no violation", async ({ page }) => {
      await openAt(page, "/?log=empty");
      await explanationShown(page, DockExplanation.Refused({ status: 403 }));
      await scanBoth(page, "the refused card");
    });
  });

  test.describe("connected and silent", () => {
    test.use({ backlog: 0, mode: "silent" });

    test("a stream that sends no record draws the Silent card once the window has run, which carries no violation", async ({ page }) => {
      // The page's clock runs as a browser's does until the stream has connected, and is then moved past the window, so the
      // window runs out by the model's own timer and no test waits 30 s for it.
      await page.clock.install();
      await openAt(page, "/?log=empty");
      await streamConnected(page);
      await expect(async () => {
        await page.clock.fastForward(SILENCE_WINDOW);
        await explanationShown(page, DockExplanation.Silent({ since: 0 }), 1_000);
      }, "the Silent card once the clock has passed the window").toPass();
      await scanBoth(page, "the silent card");
    });
  });

  test.describe("the server's sink absent", () => {
    test.use({ backlog: 0, mode: "sink-absent" });

    test("a reading whose wiring has no DecisionSink draws the SinkAbsent card, which carries no violation", async ({ page }) => {
      await openAt(page, "/?log=empty");
      await explanationShown(page, DockExplanation.SinkAbsent({ environment: MODE_LOG.environment, guards: PAGE_GUARDS }));
      await scanBoth(page, "the sink-absent card");
    });
  });

  test.describe("another process's log", () => {
    test.use({ backlog: 0, mode: "foreign" });

    test("port calls newer than the first reading's, joined to no record, draw the ForeignLog card, which carries no violation", async ({
      page,
    }) => {
      await openAt(page, "/?log=empty");
      await explanationShown(page, DockExplanation.ForeignLog({ environment: MODE_LOG.environment, calls: 1 }));
      await scanBoth(page, "the foreign-log card");
    });
  });

  test.describe("no source at all", () => {
    test.use({ backlog: 0 });

    test("development draws the NoSource card, which carries no violation; production stays dormant after the chord", async ({
      page,
    }) => {
      if (test.info().project.name === "development") {
        await openAt(page, "/?log=none");
        await explanationShown(page, DockExplanation.NoSource());
        await scanBoth(page, "the no-source card");
        return;
      }
      // The on-demand mount probes only a `url`'s diagnostics route, so with none the chord asks nothing and loads nothing.
      const probes: Array<string> = [];
      page.on("request", (request) => {
        if (request.url().includes("/api/__")) probes.push(request.url());
      });
      await allowProbe(page);
      await page.goto("/?log=none");
      await page.keyboard.press(TOGGLE_CHORD);
      await quietFor(page, 500, "a probe the chord would start has had its time to");
      expect(probes, "no devtools route is asked").toEqual([]);
      await dockDormant(page);
    });
  });
});
