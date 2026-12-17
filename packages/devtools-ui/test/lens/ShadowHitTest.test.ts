/**
 * The lens end to end for one guard inside an open shadow root (DVISL-07, ADR-QD-242): lens on,
 * the guard is hit-tested through its host, boxed in the overlay root through the CSSOM, and the
 * overlay goes when the lens goes off.
 *
 * happy-dom performs no layout and no hit testing, so the rect and the hits are stubbed with
 * recorded geometry (`../support/lensPage.ts`). What is asserted is the plumbing: which element
 * is found, what is drawn and where, and what is cleaned up.
 */
import { afterEach, describe, expect, it } from "vitest";
import { gateIdAt } from "../../src/lens/Geometry.ts";
import { gatePage, hitting, markerInShadow, measuring, mountedPage } from "../support/lensPage.ts";

afterEach(() => {
  document.body.innerHTML = "";
});

const overlayHosts = (): ReadonlyArray<Element> => [...document.body.querySelectorAll(".qd-lens-host")];

describe("a guard inside an open shadow root (DVISL-07)", () => {
  it("is hit-tested through its host, boxed in the overlay root with CSSOM properties, and the overlay goes with the lens", () => {
    const { host, root, marker } = markerInShadow();
    const page = gatePage();
    page.register("g1", marker);
    const { handle, input } = mountedPage({ gates: page.registry });
    const restoreRect = measuring({ top: 40, left: 20, width: 100, height: 30 });
    const restoreDocument = hitting(document, [host, document.body]);
    const restoreRoot = hitting(root, [marker]);
    try {
      expect(overlayHosts().length).toBe(0);

      input.sessions.lens.toggle();

      const hosts = overlayHosts();
      expect(hosts.length).toBe(1);
      expect(hosts[0]?.parentElement).toBe(document.body);
      const boxes = hosts[0]?.shadowRoot?.querySelectorAll(".qd-lens-box");
      expect(boxes?.length).toBe(1);
      const [box] = boxes ?? [];
      expect(box instanceof HTMLElement && box.style.getPropertyValue("--qd-w")).toBe("100px");
      expect(box?.getAttribute("aria-hidden")).toBe("true");
      expect(box?.getAttribute("style")?.includes("position")).toBe(false);

      const skip = [input.root, hosts[0]?.shadowRoot ?? input.root];
      expect(gateIdAt(document, 60, 55, input.model.questions.getSnapshot().instances, skip)).toBe("g1");

      input.sessions.lens.toggle();

      expect(overlayHosts().length).toBe(0);
    } finally {
      restoreRoot();
      restoreDocument();
      restoreRect();
      handle.unmount();
    }
  });

  it("is composed in the mount's own scope, so unmounting the dock while the lens is on removes the overlay host", () => {
    const { marker } = markerInShadow();
    const page = gatePage();
    page.register("g1", marker);
    const { handle, input } = mountedPage({ gates: page.registry });
    input.sessions.lens.toggle();
    expect(overlayHosts().length).toBe(1);
    expect(input.sessions.lens.overlay.getSnapshot()).toBe(overlayHosts()[0]?.shadowRoot?.querySelector(".qd-lens-popover"));

    handle.unmount();

    expect(overlayHosts().length).toBe(0);
  });
});
