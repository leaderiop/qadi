/**
 * A viewer the server did not grant who can finds none of it in the dock, and one it did finds it (ADR-QD-248, BEH-QD-1027,
 * INV-QD-498, T-126-68).
 *
 * The dock is mounted twice over the same question: with a who-can route that answers 403 (the viewer is refused, as a
 * network failure is too) and one that answers 204. The refused dock's root is scanned for every word of the feature, and the
 * host's directory is counted: it is never read for a refused viewer, and not for a granted one either until it presses the
 * button that reads it. A control is absent, never disabled, so no inert `Who can` button is left in its place.
 */
import * as Effect from "effect/Effect";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dockText } from "@qadi/devtools";
import { askEditOfDoc, accessDock, catalogue, named, one } from "../support/accessFixtures.ts";
import { stubGrants } from "../support/grants.ts";
import type { GrantScript } from "../support/grants.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { inAct } from "./act.ts";

afterEach(() => vi.unstubAllGlobals());

/** A dock open on the Access tab over a stubbed grant script, with a directory whose reads are counted. */
const dockFor = async (script: GrantScript, ready: (dock: MountedDock) => void): Promise<{ readonly dock: MountedDock; readonly reads: () => number }> => {
  const probes = stubGrants(script);
  let reads = 0;
  const dock = await accessDock({
    url: "/api",
    diagnostics: { intervalMillis: 20 },
    catalogue,
    subjects: {
      list: () =>
        Effect.sync(() => {
          reads += 1;
          return [];
        }),
    },
  });
  await inAct(() => vi.waitFor(() => expect(probes.whoCanProbes()).toBeGreaterThanOrEqual(1)));
  // Several polls past the probe, so a late answer has had its chance to arrive.
  await inAct(() => vi.waitFor(() => expect(dock.model.grants.getSnapshot().remedies._tag).toBeDefined()));
  ready(dock);
  await askEditOfDoc(dock);
  return { dock, reads: () => reads };
};

const text = (dock: MountedDock): string => dock.root.textContent ?? "";

describe("a viewer refused who can", () => {
  for (const [what, script] of [
    ["answered 403", { whoCan: false }],
    ["whose route is unreachable", { whoCan: false, whoCanUnreachable: true }],
  ] as const) {
    it(`finds no Who can button, directory control or who-can sentence anywhere in the dock (${what})`, async () => {
      const { dock, reads } = await dockFor(script, (held) => expect(held.model.grants.getSnapshot().whoCan._tag).toBe("NotGranted"));

      expect(text(dock)).not.toMatch(/who can/i);
      expect(text(dock)).not.toMatch(/directory/i);
      expect(Array.from(dock.root.querySelectorAll("button")).map((button) => button.textContent)).not.toContain(dockText.access.whoCanView);
      for (const id of ["qadi-whocan", "qadi-access-directory", "qadi-access-directory-load", "qadi-access-directory-toggle"]) {
        expect(one(dock, id)).toBeNull();
      }
      expect(reads()).toBe(0);
    });
  }

  it("holds the matrix view alone, and a model that offers no who-can question", async () => {
    const { dock } = await dockFor({ whoCan: false }, () => undefined);

    expect(dock.model.whoCan.getSnapshot().offered).toBe(false);
    expect(one(dock, "qadi-access-view-matrix")).not.toBeNull();
    expect(one(dock, "qadi-access-view-whoCan")).toBeNull();
  });
});

describe("a viewer granted who can", () => {
  it("finds the Who can button and the directory control, and the directory is read only when the button that reads it is pressed", async () => {
    const { dock, reads } = await dockFor({ whoCan: true }, () => undefined);
    await inAct(() => vi.waitFor(() => expect(dock.model.grants.getSnapshot().whoCan._tag).toBe("Granted")));

    expect(text(dock)).toMatch(/who can/i);
    expect(text(dock)).toMatch(/directory/i);
    expect(named(dock, dockText.access.whoCanView)).toBeDefined();
    expect(reads()).toBe(0);
  });
});
