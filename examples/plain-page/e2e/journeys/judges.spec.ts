/**
 * The journeys' judge is seen failing: each check of `support/Journey.ts` rejects a fault planted for it (DVVER-01).
 *
 * A judge that never fails passes any page, so each check is first seen to pass on the clean page and then to reject the
 * one fault it exists for: focus dropped to the document's body, the ring taken off the focused element, the focused element
 * moved out of its scroller's box, an inline `<style>` the page's strict policy refuses, and one trusted pointer press. The pointer press below is the only pointer any journey uses.
 * An excuse (`Journey.excuse`, for a failure the ledger holds open) is seen to excuse its one line and leave the rest judged.
 *
 * Each page carries the probe's cookie, as every journey's does: without it the development build's diagnostics read is
 * refused with a 403, which the console reports as an error and `finish` would rightly reject.
 */
import { TOGGLE_CHORD, allowProbe, dock, pill } from "../dock.ts";
import { expect, test } from "../support/Fixture.ts";
import { startJourney } from "../support/Journey.ts";

test.use({ backlog: 0 });

test.describe("the journey judge rejects what it exists to catch (DVVER-01)", () => {
  test("step rejects focus dropped from the dock to the document's body", async ({ page }) => {
    const journey = await startJourney(page);
    await allowProbe(page);
    await page.goto("/");
    if (test.info().project.name === "development") await expect(pill(page)).toBeVisible();
    await page.keyboard.press(TOGGLE_CHORD);
    await expect(dock(page)).toBeVisible();
    await journey.step("the selected tab, before the fault");

    // The fault: the dock's focused element lets focus go, so the document's body holds it.
    await page.evaluate(() => {
      const active = document.querySelector("#dock-mount > div")?.shadowRoot?.activeElement;
      if (active instanceof HTMLElement) active.blur();
    });
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
    await expect(journey.step("after the fault")).rejects.toThrow(/focus is on an element of the dock root/);
  });

  test("step rejects a focused element without the ring, and one moved out of its scroller's box", async ({ page }) => {
    const journey = await startJourney(page);
    await allowProbe(page);
    await page.goto("/");
    if (test.info().project.name === "development") await expect(pill(page)).toBeVisible();
    await page.keyboard.press(TOGGLE_CHORD);
    await expect(dock(page)).toBeVisible();
    await journey.step("the selected tab, before the faults");

    // Each fault is written through the CSSOM onto the focused tab, which the page's policy does not govern.
    const plant = (property: string, value: string): Promise<void> =>
      page.evaluate(
        ([name, to]) => {
          const active = document.querySelector("#dock-mount > div")?.shadowRoot?.activeElement;
          if (!(active instanceof HTMLElement)) throw new Error("focus is not in the dock");
          if (to === "") active.style.removeProperty(name);
          else active.style.setProperty(name, to, "important");
        },
        [property, value] as const,
      );
    await plant("outline-style", "none");
    await expect(journey.step("the ring removed")).rejects.toThrow(/outline-style/);
    await plant("outline-style", "");
    await journey.step("the ring restored");

    await plant("translate", "0 -400px");
    await expect(journey.step("the tab moved out of view")).rejects.toThrow(/wholly in view/);
    await plant("translate", "");
    await journey.step("the tab moved back");

    // An excuse names one line and no other: excusing the ring's line still rejects the border box past the same boxes.
    journey.excuse({ line: "the ring box against", ledger: "a planted excuse" });
    await plant("translate", "0 -400px");
    await expect(journey.step("the tab moved out of view, its ring excused")).rejects.toThrow(/the border box against/);
    await plant("translate", "");
    await journey.step("the tab moved back, its ring excused");
  });

  test("finish rejects an inline style element the page's policy refuses", async ({ page }) => {
    const journey = await startJourney(page);
    await allowProbe(page);
    await page.goto("/");
    await journey.finish();

    await page.evaluate(() => {
      const style = document.createElement("style");
      style.textContent = "body { color: blue; }";
      document.head.append(style);
    });
    // The violation is reported by an event after the append, so the judge is read until it has heard it.
    await expect(async () => {
      await expect(journey.finish()).rejects.toThrow(/no policy violation/);
    }).toPass();
  });

  test("finish rejects one trusted pointer press", async ({ page }) => {
    const journey = await startJourney(page);
    await allowProbe(page);
    await page.goto("/");
    await journey.finish();

    await page.mouse.click(4, 4);
    // The guard reports through a binding, so the judge is read until the report has arrived.
    await expect(async () => {
      await expect(journey.finish()).rejects.toThrow(/no trusted pointer event/);
    }).toPass();
  });
});
