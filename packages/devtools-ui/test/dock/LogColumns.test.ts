import { beforeEach, describe, expect, it } from "vitest";
import { erasedText } from "@qadi/devtools";
import { bodyRows, click, decisionRecord, goTo, mountOpen } from "../support/fixtures.ts";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import { inAct } from "./act.ts";

beforeEach(() => localStorage.clear());

const key = (name: string, init: KeyboardEventInit = {}): KeyboardEvent =>
  new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init });

const press = (target: Element, name: string, init: KeyboardEventInit = {}): Promise<boolean> =>
  inAct(() => target.dispatchEvent(key(name, init)));

/** A record that carries every id, a policy ref and an erased resource id, and one that carries none. */
const rich = () =>
  decisionRecord({
    evaluationId: "ev-rich",
    at: 1,
    traceId: "t-1",
    spanId: "s-1",
    policyRef: "docs#abc",
    resource: { id: "doc-1" },
    erased: { resourceId: 1 },
  });
const bare = () => decisionRecord({ evaluationId: "ev-bare", at: 2 });

const rowOf = (rows: ReadonlyArray<HTMLElement>, id: string): HTMLElement => {
  const row = rows.find((candidate) => candidate.querySelector(".qd-col-id")?.textContent?.includes(id) === true);
  if (row === undefined) throw new Error(`no row ${id}`);
  return row;
};

describe("the log row's id, policy and erased columns (BEH-QD-986)", () => {
  it("reads the ids, the policy ref and the erased description in the row, each described by a hidden span", async () => {
    const dock = await mountOpen([rich(), bare()]);
    const row = rowOf(bodyRows(dock), "ev-rich");

    const idCell = row.querySelector<HTMLElement>(".qd-col-id");
    const described = idCell?.getAttribute("aria-describedby");
    expect(described).not.toBeNull();
    expect(idCell?.querySelector(`#${described ?? ""}`)?.textContent).toBe("trace t-1 · span s-1");
    expect(idCell?.querySelector(".qd-visually-hidden")).not.toBeNull();
    expect(idCell?.hasAttribute("title")).toBe(false);
    expect(row.querySelector(".qd-col-policy")?.textContent).toBe("docs#abc");

    const mark = row.querySelector<HTMLElement>("[data-testid=qadi-erased-mark]");
    const markDescription = mark?.getAttribute("aria-describedby");
    expect(markDescription).not.toBeNull();
    expect(mark?.querySelector(`#${markDescription ?? ""}`)?.textContent).toBe(erasedText({ resourceId: 1 }));
    // The resource cell names the same sentence, out of its name, so a reader meets it once, as the cell's description.
    const resourceCell = row.querySelector<HTMLElement>(".qd-col-resource");
    expect(resourceCell?.getAttribute("aria-describedby")).toBe(markDescription);
    expect(mark?.querySelector(`#${markDescription ?? ""}`)?.getAttribute("aria-hidden")).toBe("true");

    const plain = rowOf(bodyRows(dock), "ev-bare");
    expect(plain.querySelector(".qd-col-policy")?.textContent).toBe("inline");
    expect(plain.querySelector(".qd-col-id")?.hasAttribute("aria-describedby")).toBe(false);
    expect(plain.querySelector("[data-testid=qadi-erased-mark]")).toBeNull();
    expect(plain.querySelector(".qd-col-resource")?.hasAttribute("aria-describedby")).toBe(false);
  });

  it("names a description id only where its span is drawn: a record that erased only text or paths has no mark and no dangling reference", async () => {
    const textOnly = decisionRecord({ evaluationId: "ev-text", at: 1, erased: { text: 1 } });
    const pathsOnly = decisionRecord({ evaluationId: "ev-paths", at: 2, erased: { paths: ["subject.email"] } });
    const dock = await mountOpen([rich(), textOnly, pathsOnly, bare()]);

    const described = Array.from(dock.root.querySelectorAll("[aria-describedby]")).flatMap((node) =>
      (node.getAttribute("aria-describedby") ?? "").split(" ").map((id) => ({ node, id })),
    );
    expect(described.length).toBeGreaterThan(0);
    for (const { node, id } of described) {
      expect(dock.root.querySelector(`#${id}`), `${node.className}: #${id} is drawn in the root`).not.toBeNull();
    }
    for (const id of ["ev-text", "ev-paths"]) {
      const row = rowOf(bodyRows(dock), id);
      expect(row.querySelector("[data-testid=qadi-erased-mark]")).toBeNull();
      expect(row.querySelector(".qd-col-resource")?.hasAttribute("aria-describedby")).toBe(false);
    }
    // The control: the record that erased a resource id still carries both.
    expect(rowOf(bodyRows(dock), "ev-rich").querySelector(".qd-col-resource")?.getAttribute("aria-describedby")).not.toBeNull();
  });

  it("tags a row `A` in the id cell on `m` and announces it, and `m` again clears it", async () => {
    const dock = await mountOpen([rich(), bare()]);
    const grid = dock.within.getByRole("grid", "Decisions");
    const row = rowOf(bodyRows(dock), "ev-rich");
    await inAct(() => row.focus());

    await press(grid, "m");

    expect(rowOf(bodyRows(dock), "ev-rich").querySelector(".qd-col-id .qd-point")?.textContent).toBe("A");
    expect(rowOf(bodyRows(dock), "ev-rich").querySelector(".qd-col-env .qd-visually-hidden")?.textContent).toBe("point A, ");
    expect(dock.root.querySelector("[role=status]")?.textContent).toBe("Point A marked.");

    await press(grid, "m");
    expect(dock.root.querySelector(".qd-point")).toBeNull();
    expect(dock.root.querySelector("[role=status]")?.textContent).toBe("Point A cleared.");
  });
});

describe("marking points from the Log (BEH-QD-988)", () => {
  const status = (dock: Awaited<ReturnType<typeof mountOpen>>): string | undefined =>
    dock.root.querySelector("[role=status]")?.textContent ?? undefined;

  it("`c` with no point A announces the refusal and marks nothing", async () => {
    const dock = await mountOpen([rich(), bare()]);
    const grid = dock.within.getByRole("grid", "Decisions");
    await inAct(() => rowOf(bodyRows(dock), "ev-rich").focus());

    await press(grid, "c");

    expect(status(dock)).toBe("Mark a row as point A first.");
    expect(dock.root.querySelector(".qd-point")).toBeNull();
  });

  it("`c` after `m` on another row tags that row `B`, and `m` on a new row clears B", async () => {
    const dock = await mountOpen([rich(), bare()]);
    const grid = dock.within.getByRole("grid", "Decisions");
    await inAct(() => rowOf(bodyRows(dock), "ev-rich").focus());
    await press(grid, "m");
    await inAct(() => rowOf(bodyRows(dock), "ev-bare").focus());
    await press(grid, "c");
    // A compare opens the Changes tab, so the Log is read again from its own tab.
    await goTo(dock, /^Log/);

    expect(Array.from(dock.root.querySelectorAll(".qd-point")).map((tag) => tag.textContent)).toEqual(["A", "B"]);
    expect(rowOf(bodyRows(dock), "ev-bare").querySelector(".qd-col-env .qd-visually-hidden")?.textContent).toBe("point B, ");

    await press(dock.within.getByRole("grid", "Decisions"), "m");
    expect(Array.from(dock.root.querySelectorAll(".qd-point")).map((tag) => tag.textContent)).toEqual(["A"]);
  });

  it("is a plain key: a chord with Ctrl, Alt or Meta marks nothing, and typing in the filter never reaches the grid", async () => {
    const dock = await mountOpen([rich(), bare()]);
    const grid = dock.within.getByRole("grid", "Decisions");
    await inAct(() => rowOf(bodyRows(dock), "ev-rich").focus());

    for (const init of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) await press(grid, "m", init);
    const filter = dock.root.querySelector<HTMLInputElement>('input[aria-label="Filter decisions"]');
    if (filter === null) throw new Error("no filter input");
    await press(filter, "m");

    expect(dock.root.querySelector(".qd-point")).toBeNull();
  });

  it("writes nothing to the timeline when it marks, compares and clears", async () => {
    const dock = await mountOpen([rich(), bare()]);
    const grid = dock.within.getByRole("grid", "Decisions");
    const before = dock.model.timeline.getSnapshot();
    await inAct(() => rowOf(bodyRows(dock), "ev-rich").focus());

    await press(grid, "m");
    await press(grid, "c");
    await press(grid, "m");

    expect(dock.model.timeline.getSnapshot()).toBe(before);
  });

  it("offers Mark and Compare buttons that say why they cannot act, and act on the selected row", async () => {
    const dock = await mountOpen([rich(), bare()]);
    const mark = () => dock.within.getByRole("button", /point A$/);
    const compare = () => dock.within.getByRole("button", /^Compare with A/);

    expect(mark().getAttribute("aria-keyshortcuts")).toBe("m");
    expect(compare().getAttribute("aria-keyshortcuts")).toBe("c");
    expect(mark().getAttribute("aria-disabled")).toBe("true");
    // One reason serves both buttons, so the toolbar carries one line of it and not one beside each.
    const reasonOf = (button: HTMLElement) => dock.root.querySelector(`#${button.getAttribute("aria-describedby") ?? ""}`);
    expect(reasonOf(mark())?.textContent).toBe("Select a row first.");
    expect(reasonOf(compare())).toBe(reasonOf(mark()));
    expect(dock.root.querySelectorAll(".qd-points-reason").length).toBe(1);

    await click(rowOf(bodyRows(dock), "ev-rich"));
    await goTo(dock, /^Log/);
    expect(mark().getAttribute("aria-disabled")).toBe("false");
    expect(compare().getAttribute("aria-disabled")).toBe("true");
    expect(dock.root.querySelector(`#${compare().getAttribute("aria-describedby") ?? ""}`)?.textContent).toBe("Mark point A first.");
    expect(mark().getAttribute("aria-describedby")).toBeNull();

    await click(mark());
    expect(status(dock)).toBe("Point A marked.");
    expect(mark().textContent).toBe("Clear point A");
    expect(compare().getAttribute("aria-disabled")).toBe("true");
    expect(dock.root.querySelector(`#${compare().getAttribute("aria-describedby") ?? ""}`)?.textContent).toBe("Select another row.");

    await click(mark());
    expect(status(dock)).toBe("Point A cleared.");
  });
});

describe("the nine-column template and where its columns go (BEH-QD-986)", () => {
  const cols = (container?: string): string | undefined =>
    declarationsOf(ISLAND_CSS, ".qd-grid", container === undefined ? undefined : { container }).get("--qd-cols");

  it("is nine tracks wide: `verdict` fits NO DECISION at 88px, `id` takes a whole share and `policy` 0.6 of one, floored on every row by its header word (L-121, R6)", () => {
    const floor = "calc(var(--qd-font-size-label) * 4.1)";
    expect(cols()).toBe(`64px minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1.4fr) 88px 56px 88px minmax(0, 1fr) minmax(${floor}, 0.6fr)`);
    // One track on every row: a header-only floor gave the header and the body two templates, and the header's columns slid left of theirs.
    expect(declarationsOf(ISLAND_CSS, ".qd-row--header .qd-col-policy").get("min-width")).toBeUndefined();
    expect(declarationsOf(ISLAND_CSS, ".qd-grid--cause").get("--qd-cols")).toBe(`${cols()} minmax(0, 1fr)`);
  });

  it("drops `policy` below 720px, `ms` and `id` below 560px and `pair` below 400px, by container query only", () => {
    expect(cols("(width < 720px)")).toBe("64px minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1.4fr) 88px 56px 88px minmax(0, 1fr)");
    expect(cols("(width < 560px)")).toBe("64px minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1.4fr) 88px 88px");
    expect(cols("(width < 400px)")).toBe("64px minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1.4fr) 88px");
    expect(declarationsOf(ISLAND_CSS, ".qd-col-policy", { container: "(width < 720px)" }).get("display")).toBe("none");
    expect(declarationsOf(ISLAND_CSS, ".qd-col-id", { container: "(width < 560px)" }).get("display")).toBe("none");
    expect(declarationsOf(ISLAND_CSS, ".qd-col-ms", { container: "(width < 560px)" }).get("display")).toBe("none");
    expect(declarationsOf(ISLAND_CSS, ".qd-col-pair", { container: "(width < 400px)" }).get("display")).toBe("none");
    // The id cell is visible at the base size: nothing outside a container query hides a column.
    expect(declarationsOf(ISLAND_CSS, ".qd-col-id").get("display")).toBeUndefined();
    expect(declarationsOf(ISLAND_CSS, ".qd-col-policy").get("display")).toBeUndefined();
  });
});
