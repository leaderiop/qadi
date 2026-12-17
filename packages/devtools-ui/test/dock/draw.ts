/**
 * Draws one component alone into a host outside any dock, so a node or a card is read without a
 * decision around it.
 *
 * It registers its own `afterEach`: the root unmounts inside `act`, so React does not report an
 * update outside it, and the host leaves the page whether or not the test body reached its end.
 * Lives under `test/dock/` for the same reason `act.ts` does: only the renderer's row reaches `react`.
 */
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { afterEach } from "vitest";
import { inAct } from "./act.ts";

const drawn: Array<{ readonly host: HTMLElement; readonly root: Root }> = [];

afterEach(async () => {
  for (const { host, root } of drawn.splice(0)) {
    await inAct(() => root.unmount());
    host.remove();
  }
});

/** Renders `element` into a fresh host of the page and answers the host. */
export const drawAlone = async (element: ReactNode): Promise<HTMLElement> => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  drawn.push({ host, root });
  await inAct(() => root.render(element));
  return host;
};
