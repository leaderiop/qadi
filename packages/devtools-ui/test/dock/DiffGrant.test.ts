/**
 * The remedies grant decides what the Diff view may build and show (ADR-QD-247, BEH-QD-1007, INV-QD-494, T-125-61).
 *
 * The dock is mounted twice over the same draft and the same pinned question: with a `url` whose remedies route
 * answers 403 (the viewer is `NotGranted`), and in process (granted, as the read side is). Without the grant the diff
 * says it synthesised nothing and the dock shows no synthesised subject and no synthesised clause; with it the diff
 * synthesises questions from both policies and names the subject a recipe holds.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DiffLimit, dockText, policyDiffText } from "@qadi/devtools";
import { inAct } from "./act.ts";
import { button, carol, holdDraft, loaded, one, press, runDiff, widened } from "../support/diffFixtures.ts";
import { goTo, openDock } from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { eventStream } from "../support/streams.ts";

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

const DIAGNOSTICS_BODY = JSON.stringify({
  wiring: { _tag: "Read", report: { ports: [], cache: { present: false } } },
  activity: [],
  environment: "Server",
  epoch: 7,
});

/** The server serves no decision, answers the diagnostics poll, and refuses the remedies probe. */
const stubRefusedFetch = (): { readonly probed: () => number } => {
  let probes = 0;
  vi.stubGlobal("fetch", (input: URL | string): Promise<Response> => {
    const { pathname } = new URL(String(input), "http://localhost");
    if (pathname === "/api/__decisions") return Promise.resolve(eventStream([]));
    if (pathname === "/api/__diagnostics") return Promise.resolve(new Response(DIAGNOSTICS_BODY, { status: 200 }));
    if (pathname === "/api/__remedies") {
      probes += 1;
      return Promise.resolve(new Response(null, { status: 403 }));
    }
    return Promise.reject(new TypeError(`unexpected request ${pathname}`));
  });
  return { probed: () => probes };
};

/** Pins `carol`'s question over `loaded`, holds the widened draft and runs the diff, on the Policies tab. */
const diffed = async (dock: MountedDock): Promise<void> => {
  await openDock(dock);
  const pinned = await inAct(() => {
    dock.model.simulation.choosePolicy(loaded);
    dock.model.simulation.edit(carol);
    return dock.model.pins.pinSimulator();
  });
  expect(pinned?._tag).toBe("Pinned");
  await goTo(dock, /^Policies/);
  await holdDraft(dock, widened);
  await press(button(dock, dockText.diff.diff));
};

const catalogue = { policies: { docsEdit: loaded } };

describe("a viewer the server refused remedies", () => {
  it("is told no question was synthesised, and is shown no synthesised subject and no synthesised clause", async () => {
    const script = stubRefusedFetch();
    const dock = await inAct(() => mountDock({ url: "/api", diagnostics: { intervalMillis: 20 }, catalogue }));
    await inAct(() => vi.waitFor(() => expect(script.probed()).toBe(1)));
    expect(dock.model.grants.getSnapshot().remedies._tag).toBe("NotGranted");

    await diffed(dock);
    expect(one(dock, "qadi-diff-source")?.textContent).not.toContain("synthesised");
    await runDiff(dock);

    const limits = one(dock, "qadi-diff-limits")?.textContent ?? "";
    expect(limits).toContain(policyDiffText.limit(DiffLimit.StrengtheningWithheld()));
    const painted = one(dock, "qadi-diff")?.textContent ?? "";
    expect(painted).not.toContain("any subject holding");
    expect(painted).not.toContain("synthesised from both policies");
    // The widening is still found, through the questions the viewer holds.
    expect(one(dock, "qadi-diff-affected")?.textContent).toBe("Reaches carol (Simulator).");
  });
});

describe("a viewer with the remedies grant", () => {
  it("is shown the synthesised clause, a subject named by what it holds, and no withheld limit", async () => {
    const dock = await inAct(() => mountDock({ catalogue }));
    expect(dock.model.grants.getSnapshot().remedies._tag).toBe("Granted");

    await diffed(dock);
    expect(one(dock, "qadi-diff-source")?.textContent).toContain(", and questions synthesised from both policies");
    await runDiff(dock);

    expect(one(dock, "qadi-diff-affected")?.textContent).toBe("Reaches carol (Simulator) and any subject holding role contractor.");
    expect(one(dock, "qadi-diff-limits")?.textContent).not.toContain(policyDiffText.limit(DiffLimit.StrengtheningWithheld()));
  });
});
