import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NO_DROPS } from "@qadi/core";
import { SourceState, dockText, explanationFix, explanationText } from "@qadi/devtools";
import type { Source } from "@qadi/devtools";
import { gridWindow } from "../../src/state/Grid.ts";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { stored } from "../support/timelines.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import { inAct } from "./act.ts";

beforeEach(() => localStorage.clear());

/** The scroller's height in the tests that need one: happy-dom has no layout, so `clientHeight` is read as 0 unless a test fixes it. */
const fixClientHeight = (height: number): void => {
  const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => height });
  restores.push(() => {
    if (original === undefined) Reflect.deleteProperty(HTMLElement.prototype, "clientHeight");
    else Object.defineProperty(HTMLElement.prototype, "clientHeight", original);
  });
};
const restores: Array<() => void> = [];
afterEach(() => {
  for (const restore of restores.splice(0)) restore();
  localStorage.clear();
  vi.restoreAllMocks();
});

const sourceOf = (records: ReadonlyArray<ReturnType<typeof stored>>): Source => ({
  read: Effect.succeed({ backlog: records, live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
});

const key = (name: string, init: KeyboardEventInit = {}): KeyboardEvent =>
  new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init });

const press = (target: Element, name: string, init: KeyboardEventInit = {}): Promise<boolean> =>
  inAct(() => target.dispatchEvent(key(name, init)));

const settled = (dock: MountedDock, rows: number): Promise<void> =>
  inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(rows)));

const open = (dock: MountedDock): Promise<void> =>
  inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());

/** The data rows: every `row` but the header, which is `aria-rowindex` 1. */
const bodyRows = (dock: MountedDock): ReadonlyArray<HTMLElement> =>
  dock.within.queryAllByRole("row").filter((row) => row.getAttribute("aria-rowindex") !== "1");

/** A source that is refused with `status`, and holds `held` records it delivered before. */
const refusedSource = (status: number, held: ReadonlyArray<ReturnType<typeof stored>> = []): Source => ({
  read: Effect.succeed({
    backlog: held,
    live: Stream.empty,
    dropped: Effect.succeed(NO_DROPS),
    connections: [{ current: Effect.succeed(SourceState.Refused({ status })), changes: Stream.empty }],
  }),
});

/** The row whose evaluation cell reads `id`. */
const rowOf = (dock: MountedDock, id: string): HTMLElement | undefined =>
  bodyRows(dock).find((row) => row.querySelector(".qd-col-id")?.textContent === id);

const jump = (dock: MountedDock): HTMLElement | null => dock.within.queryByRole("button", /^Jump to latest/);

const filterInput = (dock: MountedDock): HTMLInputElement => {
  const input = dock.root.querySelector<HTMLInputElement>('input[aria-label="Filter decisions"]');
  if (input === null) throw new Error("no filter input");
  return input;
};

/** Types into a controlled input the way a browser does: through the native setter, then an `input` event. */
const type = (input: HTMLInputElement, value: string): Promise<boolean> =>
  inAct(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
    return input.dispatchEvent(new Event("input", { bubbles: true }));
  });

/** Opens a dock of `count` records `e0 … e{count-1}` whose scroller is `rows` rows tall. */
const openLog = async (count: number, rows: number, options: Parameters<typeof mountDock>[0] = {}): Promise<MountedDock> => {
  fixClientHeight(rows * 28);
  const dock = await inAct(() => mountDock({ capacity: Math.max(count, 1), ...options, source: sourceOf(records(count)) }));
  await settled(dock, count);
  await open(dock);
  return dock;
};

const records = (count: number) => Array.from({ length: count }, (_, i) => stored(`e${i}`, i));

describe("the log grid renders a bounded window (DVISL-04, ADR-QD-242)", () => {
  it("renders a window of a 5,000-record log, moves the roving row with ArrowDown and opens the decision in the inspector on Enter (DVISL-04)", async () => {
    fixClientHeight(320);
    const dock = await inAct(() => mountDock({ capacity: 5000, source: sourceOf(records(5000)) }));
    await settled(dock, 5000);
    await open(dock);

    const grid = dock.within.getByRole("grid", "Decisions");
    expect(grid.getAttribute("aria-rowcount")).toBe("5001");
    const rendered = bodyRows(dock);
    // The window is arithmetic over the scroller's height and offset; at the top, at the bottom or anywhere between, it is the same size.
    const window = gridWindow({ scrollTop: 0, viewportHeight: 320, rowCount: 5000, focusIndex: undefined });
    expect(rendered.length).toBeGreaterThanOrEqual(Math.ceil(320 / 28));
    expect(rendered.length).toBeLessThanOrEqual(100);
    expect(rendered.length).toBe(window.end - window.start);

    const [first, second] = rendered;
    if (first === undefined || second === undefined) throw new Error("no rows rendered");
    await inAct(() => first.focus());
    expect(first.getAttribute("tabindex")).toBe("0");
    await press(first, "ArrowDown");
    expect(second.getAttribute("tabindex")).toBe("0");
    expect(first.getAttribute("tabindex")).toBe("-1");
    expect(dock.root.activeElement).toBe(second);

    await press(second, "Enter");
    expect(dock.model.dock.getSnapshot().tab).toBe("inspector");
    expect(dock.within.getByRole("tab", "Inspector").getAttribute("aria-selected")).toBe("true");
    expect(dock.root.activeElement).toBe(dock.within.getByRole("tabpanel", "Inspector"));
  });
});

describe("follow and anchor (DVISL-04, ADR-QD-191)", () => {
  it("keeps the newest row rendered while following, and shows no jump control", async () => {
    const dock = await openLog(50, 10, { capacity: 200 });
    expect(rowOf(dock, "e49")).toBeDefined();

    await inAct(() => dock.model.timeline.acceptMany([stored("n1", 100), stored("n2", 101)]));

    expect(rowOf(dock, "n2")?.getAttribute("aria-rowindex")).toBe("53");
    expect(jump(dock)).toBeNull();
  });

  it("anchors on a focused row: ten new records leave its offset unchanged, show `Jump to latest · 10 new`, and the control follows again", async () => {
    const dock = await openLog(50, 10, { capacity: 200 });
    const row = bodyRows(dock)[3];
    if (row === undefined) throw new Error("no row");
    const offset = row.style.getPropertyValue("--qd-row");
    const grid = dock.within.getByRole("grid", "Decisions");
    await inAct(() => row.focus());
    const top = grid.scrollTop;

    await inAct(() => dock.model.timeline.acceptMany(Array.from({ length: 10 }, (_, i) => stored(`n${i}`, 100 + i))));

    expect(row.isConnected).toBe(true);
    expect(row.style.getPropertyValue("--qd-row")).toBe(offset);
    expect(grid.scrollTop).toBe(top);
    expect(jump(dock)?.textContent).toBe("Jump to latest · 10 new");

    await inAct(() => jump(dock)?.click());

    expect(jump(dock)).toBeNull();
    expect(rowOf(dock, "n9")).toBeDefined();
  });

  it("holds an anchored row where it was on screen when older rows are evicted and every row behind them moves up", async () => {
    const dock = await openLog(50, 10);
    const row = bodyRows(dock)[3];
    if (row === undefined) throw new Error("no row");
    const grid = dock.within.getByRole("grid", "Decisions");
    await inAct(() => row.focus());
    const onScreen = (): number => Number(row.style.getPropertyValue("--qd-row")) * 28 - grid.scrollTop;
    const before = onScreen();
    const index = Number(row.style.getPropertyValue("--qd-row"));

    await inAct(() => dock.model.timeline.acceptMany(Array.from({ length: 10 }, (_, i) => stored(`n${i}`, 100 + i))));

    expect(Number(row.style.getPropertyValue("--qd-row"))).toBe(index - 10);
    expect(onScreen()).toBe(before);
  });

  it("scrolling away anchors, and scrolling back to the bottom follows again", async () => {
    const dock = await openLog(50, 10, { capacity: 200 });
    const grid = dock.within.getByRole("grid", "Decisions");

    await inAct(() => {
      grid.scrollTop = 0;
      grid.dispatchEvent(new Event("scroll", { bubbles: true }));
    });
    await inAct(() => dock.model.timeline.acceptMany([stored("n1", 100), stored("n2", 101), stored("n3", 102)]));
    expect(jump(dock)?.textContent).toBe("Jump to latest · 3 new");

    await inAct(() => {
      grid.scrollTop = (53 + 1) * 28 - 280;
      grid.dispatchEvent(new Event("scroll", { bubbles: true }));
    });

    expect(jump(dock)).toBeNull();
  });

  it("End and Ctrl+End follow again from an anchored row", async () => {
    for (const init of [{}, { ctrlKey: true }]) {
      const dock = await openLog(30, 10);
      const row = bodyRows(dock)[2];
      if (row === undefined) throw new Error("no row");
      await inAct(() => row.focus());
      await inAct(() => dock.model.timeline.acceptMany([stored(`n${JSON.stringify(init).length}`, 200)]));
      expect(jump(dock)?.textContent).toBe("Jump to latest · 1 new");

      await press(row, "End", init);

      expect(jump(dock)).toBeNull();
    }
  });

  it("leaves the page's Alt and Meta chords alone", async () => {
    const dock = await openLog(30, 10);
    const row = bodyRows(dock)[2];
    if (row === undefined) throw new Error("no row");
    await inAct(() => row.focus());

    const unhandled = await press(row, "ArrowDown", { altKey: true });

    expect(unhandled).toBe(true);
    expect(row.getAttribute("tabindex")).toBe("0");
  });

  it("moves the roving row to the surviving neighbour when its entry is evicted", async () => {
    const dock = await openLog(20, 20);
    const row = rowOf(dock, "e2");
    if (row === undefined) throw new Error("no e2");
    await inAct(() => row.focus());
    expect(row.getAttribute("tabindex")).toBe("0");

    await inAct(() => dock.model.timeline.acceptMany(Array.from({ length: 5 }, (_, i) => stored(`n${i}`, 100 + i))));

    expect(rowOf(dock, "e2")).toBeUndefined();
    const stops = bodyRows(dock).filter((candidate) => candidate.getAttribute("tabindex") === "0");
    expect(stops.length).toBe(1);
    expect(stops[0]?.querySelector(".qd-col-id")?.textContent).toBe("e5");
  });

  it("makes exactly one row a tab stop, and the newest while following", async () => {
    const dock = await openLog(40, 10);

    const stops = bodyRows(dock).filter((row) => row.getAttribute("tabindex") === "0");

    expect(stops.length).toBe(1);
    expect(stops[0]?.querySelector(".qd-col-id")?.textContent).toBe("e39");
  });
});

describe("the toolbar (DVISL-04)", () => {
  it("keeps one name and says paused by aria-pressed, and pausing leaves an anchored view as it is", async () => {
    const dock = await openLog(30, 10);
    const toggle = dock.within.getByRole("button", "Pause");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    const row = bodyRows(dock)[2];
    if (row === undefined) throw new Error("no row");
    await inAct(() => row.focus());
    await inAct(() => dock.model.timeline.acceptMany(Array.from({ length: 10 }, (_, i) => stored(`n${i}`, 100 + i))));
    expect(jump(dock)?.textContent).toBe("Jump to latest · 10 new");

    await inAct(() => toggle.click());

    expect(dock.within.getByRole("button", "Pause").getAttribute("aria-pressed")).toBe("true");
    expect(jump(dock)?.textContent).toBe("Jump to latest · 10 new");
    await inAct(() => dock.within.getByRole("button", "Pause").click());
    expect(dock.within.getByRole("button", "Pause").getAttribute("aria-pressed")).toBe("false");
  });

  it("narrows aria-rowcount as the filter is typed and never moves grid focus", async () => {
    const dock = await openLog(50, 10);
    const row = rowOf(dock, "e45");
    if (row === undefined) throw new Error("no e45");
    await inAct(() => row.focus());
    const input = filterInput(dock);
    await inAct(() => input.focus());

    await type(input, "e4");

    const grid = dock.within.getByRole("grid", "Decisions");
    // e4 and e40 to e49, and the header.
    expect(grid.getAttribute("aria-rowcount")).toBe("12");
    expect(dock.root.activeElement).toBe(input);
    expect(rowOf(dock, "e45")?.getAttribute("tabindex")).toBe("0");
  });

  it("offers the environments and the verdicts as pressed buttons inside labelled groups", async () => {
    const dock = await inAct(() =>
      mountDock({
        source: sourceOf([
          stored("a", 1, "allow", "alice", { environment: "Server" }),
          stored("b", 2, "deny", "bob", { environment: "Client" }),
        ]),
      }),
    );
    await settled(dock, 2);
    await open(dock);
    const environment = dock.within.getByRole("group", "Environment");
    const verdict = dock.within.getByRole("group", "Verdict");

    expect(Array.from(environment.querySelectorAll("button")).map((button) => button.textContent)).toEqual(["All", "Server", "Client"]);
    expect(Array.from(verdict.querySelectorAll("button")).map((button) => button.textContent)).toEqual(["Any", "Allow", "Deny", "Error", "Unknown"]);
    expect(environment.querySelector("button")?.getAttribute("aria-pressed")).toBe("true");

    const client = Array.from(environment.querySelectorAll("button")).find((button) => button.textContent === "Client");
    await inAct(() => client?.click());
    expect(client?.getAttribute("aria-pressed")).toBe("true");
    expect(dock.within.getByRole("grid", "Decisions").getAttribute("aria-rowcount")).toBe("2");

    const deny = Array.from(verdict.querySelectorAll("button")).find((button) => button.textContent === "Deny");
    await inAct(() => deny?.click());
    expect(deny?.getAttribute("aria-pressed")).toBe("true");
    expect(dock.within.getByRole("grid", "Decisions").getAttribute("aria-rowcount")).toBe("2");
  });

  it("shows the filtered-empty copy and a Clear filters button that restores the rows", async () => {
    const dock = await openLog(3, 10);
    await type(filterInput(dock), "no-such-row");

    expect(dock.within.queryByRole("grid", "Decisions")).toBeNull();
    expect(dock.root.textContent).toContain("No decision matches this filter.");

    await inAct(() => dock.within.getByRole("button", "Clear filters").click());

    expect(dock.within.getByRole("grid", "Decisions").getAttribute("aria-rowcount")).toBe("4");
    expect(bodyRows(dock).length).toBe(3);
  });

  it("puts focus on the filter it emptied when Clear filters leaves with its card (ledger L-99)", async () => {
    const dock = await openLog(3, 10);
    await type(filterInput(dock), "no-such-row");
    const clear = dock.within.getByRole("button", "Clear filters");
    clear.focus();

    await inAct(() => clear.click());

    expect(dock.root.activeElement).toBe(filterInput(dock));
    expect(dock.root.activeElement?.hasAttribute("data-programmatic-focus")).toBe(true);
  });

  it("clears the view without touching the source", async () => {
    const dock = await openLog(3, 10);

    await inAct(() => dock.within.getByRole("button", "Clear view").click());

    expect(dock.model.dock.getSnapshot().rows.length).toBe(0);
  });
});

describe("the empty log explains itself (DVISL-06, ADR-QD-242)", () => {
  it("shows the NoSource title, body and fix exactly as the model gives them, as a labelled region and no grid", async () => {
    const dock = await inAct(() => mountDock());
    await open(dock);

    const explanation = dock.model.explanation.getSnapshot();
    const text = explanationText(explanation);
    if (text === undefined) throw new Error("no card");
    const card = dock.within.getByRole("region", text.title);
    expect(card.textContent).toBe(`${text.title}${text.body}Fix: ${explanationFix(explanation) ?? ""}`);
    const labelled = dock.root.getElementById(card.getAttribute("aria-labelledby") ?? "");
    expect(labelled?.textContent).toBe(text.title);
    expect(card.querySelector("[aria-live], [role=status], [role=alert]")).toBeNull();
    expect(card.getAttribute("aria-live")).toBeNull();
    expect(dock.within.queryByRole("grid", "Decisions")).toBeNull();
  });

  it("says it waits for the first decision while a source that answered holds none, until the Silent card (NEW-20)", async () => {
    const dock = await inAct(() => mountDock({ source: sourceOf([]) }));
    await open(dock);

    expect(dock.model.explanation.getSnapshot()._tag).toBe("Showing");
    const waiting = dock.root.querySelector("[data-testid=qadi-log-waiting]");
    expect(waiting?.textContent).toBe("Waiting for the first decision.");
    expect(waiting?.textContent).toBe(dockText.logWaiting);
    expect(waiting?.classList.contains("qd-muted")).toBe(true);

    const held = await inAct(() => mountDock({ source: sourceOf(records(2)) }));
    await settled(held, 2);
    await open(held);
    expect(held.root.querySelector("[data-testid=qadi-log-waiting]")).toBeNull();
  });

  it("does not say it waits for the first decision after `Clear view` on a connected source: it says the view was cleared", async () => {
    const dock = await inAct(() => mountDock({ source: sourceOf(records(2)) }));
    await settled(dock, 2);
    await open(dock);
    const waiting = () => dock.root.querySelector("[data-testid=qadi-log-waiting]");
    expect(waiting()).toBeNull();

    await inAct(() => dock.within.getByRole("button", "Clear view").click());

    expect(dock.model.explanation.getSnapshot()._tag).toBe("Showing");
    expect(waiting()?.textContent).toBe(dockText.views.log.waitingCleared);
    expect(waiting()?.textContent).not.toBe(dockText.logWaiting);
  });

  it("shows the Refused words for a source refused with 403", async () => {
    const dock = await inAct(() => mountDock({ source: refusedSource(403) }));
    await open(dock);

    expect(dock.within.getByRole("region", "The decision stream refused this viewer (403).").textContent).toContain(
      "grant the devtools permission to this session",
    );
    expect(dock.within.queryByRole("grid", "Decisions")).toBeNull();
  });

  it("keeps the rows and shows the title alone as a one-line notice when the source is refused with records present", async () => {
    const dock = await inAct(() => mountDock({ source: refusedSource(403, records(3)) }));
    await settled(dock, 3);
    await open(dock);

    expect(bodyRows(dock).length).toBe(3);
    const notice = dock.within.getByRole("region", "The decision stream refused this viewer (403).");
    expect(notice.textContent).toBe("The decision stream refused this viewer (403).");
    expect(notice.textContent).not.toContain("Fix:");
    expect(dock.root.getElementById(notice.getAttribute("aria-labelledby") ?? "")?.textContent).toBe(notice.textContent);
  });
});

describe("rows and their cues (DVISL-04, T-122-45)", () => {
  const cuesDock = async (): Promise<MountedDock> => {
    const dock = await inAct(() =>
      mountDock({
        source: sourceOf([
          stored("solo", 1, "allow", "alice", { environment: "Server", action: "read", resource: { id: "doc-1" } }),
          stored("pair", 2, "allow", "bob", { environment: "Server" }),
          stored("pair", 3, "deny", "bob", { environment: "Client" }),
          stored("same", 4, "allow", "carol", { environment: "Server" }),
          stored("same", 5, "allow", "carol", { environment: "Client" }),
          stored("broken", 6, "fail", "dave"),
        ]),
      }),
    );
    await settled(dock, 6);
    await open(dock);
    return dock;
  };

  it("labels the grid and its header, numbers every row from the header, and gives each row its cells", async () => {
    const dock = await cuesDock();

    const grid = dock.within.getByRole("grid", "Decisions");
    expect(grid.getAttribute("aria-rowcount")).toBe("7");
    expect(grid.hasAttribute("aria-colcount")).toBe(false);
    expect(dock.within.queryAllByRole("columnheader").map((header) => header.textContent)).toEqual([
      "env", "subject", "action", "resource", "verdict", "ms", "pair", "id", "policy",
    ]);
    const rows = bodyRows(dock);
    expect(rows.map((row) => row.getAttribute("aria-rowindex"))).toEqual(["2", "3", "4", "5", "6", "7"]);
    for (const row of rows) {
      expect(row.getAttribute("aria-selected")).toBe("false");
      expect(row.querySelectorAll('[role="gridcell"]').length).toBe(9);
    }
    const solo = rowOf(dock, "solo");
    expect(solo?.querySelector(".qd-col-subject")?.textContent).toBe("alice");
    expect(solo?.querySelector(".qd-col-action")?.textContent).toBe("read");
    expect(solo?.querySelector(".qd-col-resource")?.textContent).toBe("doc-1");
    expect(solo?.querySelector(".qd-col-ms")?.textContent).toBe("1");
  });

  it("keeps ALLOW tinted, DENY solid and ERROR outlined, each its own word, and a failed row has no duration", async () => {
    const dock = await cuesDock();

    const tag = (id: string, column = "verdict") => rowOf(dock, id)?.querySelector(`.qd-col-${column} .qd-verdict`);
    expect(tag("solo")?.textContent).toBe("ALLOW");
    expect(tag("solo")?.classList.contains("qd-verdict--allow")).toBe(true);
    expect(tag("broken")?.textContent).toBe("ERROR");
    expect(tag("broken")?.classList.contains("qd-verdict--error")).toBe(true);
    expect(rowOf(dock, "broken")?.querySelector(".qd-col-ms")?.textContent).toBe("");
    expect(Array.from(dock.root.querySelectorAll(".qd-verdict--deny")).map((node) => node.textContent)).toEqual(["DENY"]);
    expect(declarationsOf(ISLAND_CSS, ".qd-verdict--allow").get("background")).toBe("var(--qd-allow-tint)");
    expect(declarationsOf(ISLAND_CSS, ".qd-verdict--deny").get("background")).toBe("var(--qd-deny-solid)");
    expect(declarationsOf(ISLAND_CSS, ".qd-verdict--error").get("border-color")).toBe("var(--qd-warn)");
    expect(declarationsOf(ISLAND_CSS, ".qd-verdict--error").get("background")).toBe("transparent");
  });

  it("marks a disagreeing pair `⇅ differs` on the warn tint, a continuation `⇅ continues`, and an unpaired row with nothing", async () => {
    const dock = await cuesDock();

    const differing = bodyRows(dock).filter((row) => row.classList.contains("qd-row--differs"));
    expect(differing.length).toBe(2);
    for (const row of differing) expect(row.querySelector(".qd-col-pair")?.textContent).toBe("⇅ differs");
    expect(declarationsOf(ISLAND_CSS, ".qd-row--differs").get("background")).toBe("var(--qd-warn-tint)");
    expect(declarationsOf(ISLAND_CSS, ".qd-pair--differs").get("font-weight")).toBe("600");

    // A continuation that also differs reads as a difference: the later rule wins on background, and the cue says which.
    const continuing = bodyRows(dock).filter(
      (row) => row.classList.contains("qd-row--continues") && !row.classList.contains("qd-row--differs"),
    );
    expect(continuing.length).toBe(1);
    expect(continuing[0]?.querySelector(".qd-col-pair")?.textContent).toBe("⇅ continues");
    expect(declarationsOf(ISLAND_CSS, ".qd-row--continues").get("background")).toBe("var(--qd-continue)");

    expect(rowOf(dock, "solo")?.querySelector(".qd-col-pair")?.textContent).toBe("");
  });

  it("carries the pair cue in a visually hidden span in the first cell, and hides the pair column below 400 px", async () => {
    const dock = await cuesDock();

    for (const row of bodyRows(dock).filter((candidate) => candidate.classList.contains("qd-row--differs"))) {
      expect(row.querySelector('[role="gridcell"] > .qd-visually-hidden')?.textContent).toBe("⇅ differs ");
      expect(row.querySelector('[role="gridcell"]')?.querySelector(".qd-visually-hidden")).not.toBeNull();
    }
    expect(rowOf(dock, "solo")?.querySelector(".qd-visually-hidden")).toBeNull();
    expect(declarationsOf(ISLAND_CSS, ".qd-col-pair", { container: "(width < 400px)" }).get("display")).toBe("none");
    for (const column of [".qd-col-ms", ".qd-col-id"]) {
      expect(declarationsOf(ISLAND_CSS, column, { container: "(width < 560px)" }).get("display")).toBe("none");
    }
    expect(declarationsOf(ISLAND_CSS, ".qd-col-policy", { container: "(width < 720px)" }).get("display")).toBe("none");
    expect(dock.root.querySelector(".qd-dock-body")).not.toBeNull();
    expect(declarationsOf(ISLAND_CSS, ".qd-dock-body").get("container-type")).toBe("inline-size");
  });

  it("selects the decision and opens the inspector when a row is clicked, with aria-selected on it", async () => {
    const dock = await cuesDock();
    const row = rowOf(dock, "solo");
    if (row === undefined) throw new Error("no row");

    await inAct(() => row.click());

    expect(dock.model.dock.getSnapshot().tab).toBe("inspector");
    expect(dock.model.dock.getSnapshot().selectedKey).toBeDefined();
    await inAct(() => dock.within.getByRole("tab", "Log").click());
    expect(bodyRows(dock).filter((candidate) => candidate.getAttribute("aria-selected") === "true").length).toBe(1);
    expect(bodyRows(dock).filter((candidate) => candidate.classList.contains("qd-row--selected")).length).toBe(1);
  });

  it("renders a resource that looks like markup as text and creates no element for it", async () => {
    const markup = '<img src=x onerror="alert(1)">';
    const dock = await inAct(() =>
      mountDock({ source: sourceOf([stored("x", 1, "allow", "alice", { resource: { id: markup } })]) }),
    );
    await settled(dock, 1);
    await open(dock);

    const cell = rowOf(dock, "x")?.querySelector(".qd-col-resource");
    expect(cell?.textContent).toBe(markup);
    expect(cell?.children.length).toBe(0);
    expect(dock.root.querySelector("img")).toBeNull();
  });
});
