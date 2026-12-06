import { describe, expect, it } from "vitest";
import { mountDevtools } from "../../src/MountDevtools.ts";
import { mountDock, within } from "../support/mountDock.ts";
import { inAct } from "./act.ts";

describe("mountDevtools renders the verdict's shell into the open root (ADR-QD-242, DVISL-02)", () => {
  it("renders one pill named with the counts, and nothing in the light DOM but the host", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);

    const handle = await inAct(() => mountDevtools(container, {}));

    const host = container.children[0];
    const root = host?.shadowRoot;
    expect(container.children.length).toBe(1);
    expect(host?.children.length).toBe(0);
    expect(root).not.toBeNull();
    if (root === null || root === undefined) return;
    const pills = within(root).queryAllByRole("button", "Open Qadi devtools. 0 allowed, 0 denied, 0 failed.");
    expect(pills.length).toBe(1);
    expect(pills[0]?.getAttribute("aria-expanded")).toBe("false");

    await inAct(() => handle.unmount());
    container.remove();
  });

  it("opens a region named Qadi devtools with a tablist of seven tabs whose last reads Guards when the pill is clicked", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const handle = await inAct(() => mountDevtools(container, {}));
    const root = container.children[0]?.shadowRoot;
    if (root === null || root === undefined) throw new Error("no open root");
    const queries = within(root);

    await inAct(() => queries.getByRole("button", /^Open Qadi devtools/).click());

    expect(queries.getByRole("region", "Qadi devtools")).toBeDefined();
    const tabs = queries.queryAllByRole("tab");
    expect(queries.getByRole("tablist", "Qadi devtools sections")).toBeDefined();
    expect(tabs.length).toBe(7);
    expect(tabs.at(-1)?.textContent).toBe("Guards");
    expect(queries.queryByRole("button", /^Open Qadi devtools/)).toBeNull();

    await inAct(() => handle.unmount());
    container.remove();
  });

  it("leaves the container empty when it unmounts", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const handle = await inAct(() => mountDevtools(container, {}));
    expect(container.children.length).toBe(1);

    await inAct(() => handle.unmount());

    expect(container.children.length).toBe(0);
    container.remove();
  });
});

describe("the mount helper", () => {
  it("answers the root, the model and a scoped query", async () => {
    const dock = await inAct(() => mountDock());

    expect(dock.within.getByRole("button", /^Open Qadi devtools/)).toBeDefined();
    expect(dock.model.dock.getSnapshot().tab).toBe("log");
  });
});
