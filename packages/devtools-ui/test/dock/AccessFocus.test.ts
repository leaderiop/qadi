/**
 * Where focus goes on the Access tab (rule F1, ADR-QD-248, UI-SPEC "Focus and Keyboard").
 *
 * The dock never moves focus out of the host page unprompted: a run's end, a result going stale and the directory answering
 * leave the host's own input focused, and a run's end moves focus only when the dock's own run button held it, or the stop
 * button that held it was removed by that end, or the press that ended the run was `Stop matrix`.
 */
import * as Effect from "effect/Effect";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dockText, whoCanText } from "@qadi/devtools";
import { accessDock, askEditOfDoc, askReadOfDoc, catalogue, gatedCatalogue, gatedPorts, named, one, press, runMatrix } from "../support/accessFixtures.ts";
import { grantedDock, stubGrants } from "../support/grants.ts";
import { goTo, openDock } from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import { inAct } from "./act.ts";

const DIAGNOSTICS_BODY = JSON.stringify({
  wiring: { _tag: "Read", report: { ports: [], cache: { present: false } } },
  activity: [],
  environment: "Server",
  epoch: 7,
});

const hostInput = (): HTMLInputElement => {
  const input = document.createElement("input");
  document.body.appendChild(input);
  input.focus();
  return input;
};

afterEach(() => {
  for (const input of Array.from(document.body.querySelectorAll(":scope > input"))) input.remove();
  vi.unstubAllGlobals();
});

describe("the host page keeps its focus", () => {
  it("through a run ending", async () => {
    const dock = await accessDock();
    await askEditOfDoc(dock);
    const input = hostInput();

    await runMatrix(dock);

    expect(document.activeElement).toBe(input);
    expect(dock.root.activeElement).toBeNull();
  });

  it("through a result going stale", async () => {
    const dock = await accessDock();
    await askEditOfDoc(dock);
    await runMatrix(dock);
    const input = hostInput();

    await inAct(() => {
      const { draft } = dock.model.matrix.getSnapshot();
      dock.model.matrix.setQuestion({ ...draft, actions: [...draft.actions, "read"] });
    });

    expect(one(dock, "qadi-matrix-tag")?.textContent).toBe(dockText.matrix.stale);
    expect(document.activeElement).toBe(input);
  });

  it("through the directory answering", async () => {
    // Diagnostics answer 200, which is what makes the dock probe its capabilities; only the who-can route grants.
    vi.stubGlobal("fetch", (path: URL | string): Promise<Response> => {
      const route = String(path);
      if (route.endsWith("/__diagnostics")) return Promise.resolve(new Response(DIAGNOSTICS_BODY, { status: 200 }));
      return Promise.resolve(new Response(null, { status: route.endsWith("/__who-can") ? 204 : 403 }));
    });
    const dock = await inAct(() =>
      mountDock({ url: "/api", diagnostics: { intervalMillis: 20 }, catalogue: { policies: { clearance: gatedCatalogue.policies.clearance } }, subjects: { list: () => Effect.succeed([]) } }),
    );
    await openDock(dock);
    await goTo(dock, /^Access/);
    await inAct(() => vi.waitFor(() => expect(dock.model.matrix.getSnapshot().directoryOffered).toBe(true)));
    const input = hostInput();

    await inAct(() => dock.model.matrix.loadDirectory());
    await inAct(() => vi.waitFor(() => expect(dock.model.matrix.getSnapshot().directory._tag).not.toBe("NotLoaded")));

    expect(document.activeElement).toBe(input);
  });
});

describe("what a run's end owes the dock's own focus", () => {
  it("lands on the summary heading when `Run matrix` held focus as the run ended", async () => {
    const dock = await accessDock();
    await askEditOfDoc(dock);
    const run = named(dock, dockText.matrix.run(false));
    run.focus();

    await runMatrix(dock);

    expect(dock.root.activeElement).toBe(one(dock, "qadi-matrix-summary"));
    expect(one(dock, "qadi-matrix-summary")?.getAttribute("tabindex")).toBe("-1");
  });

  it("returns to the run button when `Stop matrix` held it and was pressed", async () => {
    const { ports } = gatedPorts();
    const dock = await accessDock({ catalogue: gatedCatalogue, ports });
    await askReadOfDoc(dock);
    await press(one(dock, "qadi-access-source-Live"));
    await press(one(dock, "qadi-access-run-button"));
    const stop = one(dock, "qadi-access-stop");
    stop?.focus();
    expect(dock.root.activeElement).toBe(stop);

    await press(stop);

    expect(dock.root.activeElement).toBe(one(dock, "qadi-access-run-button"));
  });

  it("moves nothing when focus is on another control of the dock as the run ends", async () => {
    const { ports, open } = gatedPorts();
    const dock = await accessDock({ catalogue: gatedCatalogue, ports });
    await askReadOfDoc(dock);
    await press(one(dock, "qadi-access-source-Live"));
    await press(one(dock, "qadi-access-run-button"));
    const live = one(dock, "qadi-access-source-Live");
    live?.focus();

    await inAct(() => {
      open();
      return vi.waitFor(() => expect(one(dock, "qadi-matrix-summary")).not.toBeNull());
    });

    expect(dock.root.activeElement).toBe(live);
  });
});

describe("a withdrawn who-can permission while the Who can view is open (BEH-QD-1028, T-126-69)", () => {
  const options = { url: "/api", diagnostics: { intervalMillis: 20 }, catalogue } as const;
  const polite = (dock: Awaited<ReturnType<typeof grantedDock>>): string | null =>
    dock.root.querySelector("[role=status][aria-live=polite]")?.textContent ?? null;

  /** Opens the Who can view with a held result, then moves the mount to a server that refuses who can. */
  const withdraw = async (): Promise<Awaited<ReturnType<typeof grantedDock>>> => {
    const dock = await grantedDock({ whoCan: true }, options);
    await press(named(dock, dockText.access.whoCanView));
    await inAct(() => {
      const { draft } = dock.model.matrix.getSnapshot();
      dock.model.matrix.setQuestion({ ...draft, actions: ["edit"], resources: [{ id: "doc-1" }] });
    });
    await press(one(dock, "qadi-whocan-run-button"));
    await inAct(() => vi.waitFor(() => expect(one(dock, "qadi-whocan-summary")).not.toBeNull()));
    return dock;
  };

  const refuse = async (dock: Awaited<ReturnType<typeof grantedDock>>): Promise<void> => {
    stubGrants({ whoCan: false });
    // Another server is another grant: the answers of the replaced one are not carried over.
    await inAct(() => dock.handle.configure({ ...options, url: "/api-other" }));
    await inAct(() => vi.waitFor(() => expect(dock.model.whoCan.getSnapshot().offered).toBe(false)));
  };

  it("returns the tab to the matrix view with the result gone, and says once that the results were cleared", async () => {
    const dock = await withdraw();
    expect(named(dock, dockText.access.whoCanView).getAttribute("aria-pressed")).toBe("true");

    await refuse(dock);

    expect(one(dock, "qadi-whocan")).toBeNull();
    expect(one(dock, "qadi-whocan-result")).toBeNull();
    expect(one(dock, "qadi-access-view-whoCan")).toBeNull();
    expect(one(dock, "qadi-access-view-matrix")?.getAttribute("aria-pressed")).toBe("true");
    expect(polite(dock)).toBe(whoCanText.clearedAnnounced);
  });

  it("leaves the host page's input focused", async () => {
    const dock = await withdraw();
    const input = hostInput();

    await refuse(dock);

    expect(document.activeElement).toBe(input);
  });

  it("hands focus to the Access tabpanel when the removed `Who can` button held it", async () => {
    const dock = await withdraw();
    one(dock, "qadi-access-view-whoCan")?.focus();
    expect(dock.root.activeElement).toBe(one(dock, "qadi-access-view-whoCan"));

    await refuse(dock);

    expect(dock.root.activeElement).toBe(dock.within.getByRole("tabpanel"));
  });
});
