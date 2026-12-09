/**
 * The Pins tab through the mounted dock (ADR-QD-247, DVPOL-01, BEH-QD-999).
 *
 * The view's decisions are pinned in `test/state/PinsView.test.ts`; these tests pin what the mounted panel paints from
 * them and the commands it forwards.
 */
import { expect, it, vi } from "vitest";
import { inAct } from "./act.ts";
import { mountDock } from "../support/mountDock.ts";
import { goTo, openDock } from "../support/fixtures.ts";
import { pinOne } from "../support/pinFixtures.ts";

it("lists a pinned question under the Pins tab with its label and its state tag, reached by clicking the tab", async () => {
  const dock = await inAct(() => mountDock());
  await openDock(dock);
  expect(pinOne(dock.model)?._tag).toBe("Pinned");

  await goTo(dock, /^Pins/);

  expect(dock.within.getByRole("tab", /^Pins/).getAttribute("aria-selected")).toBe("true");
  expect(dock.within.getByRole("tabpanel", "Pins")).toBeTruthy();
  await inAct(() => vi.waitFor(() => expect(dock.root.querySelector("[data-testid=qadi-pin] .qd-tag")?.textContent).toBe("ALLOW")));
  const [pin] = dock.model.pins.getSnapshot().rows;
  expect(dock.root.querySelector("[data-testid=qadi-pin] .qd-strong")?.textContent).toBe(pin?.pin.label);
  expect(dock.within.getByRole("tab", /^Pins/).querySelector(".qd-tab-count")?.textContent).toBe("1");
});
