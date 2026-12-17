/**
 * The pick popover and the `Lens` toggle, through the real renderer (DVISL-07, ADR-QD-242).
 *
 * The page is a registry the test writes to, a marker element in the light DOM for each guard, and a click
 * the way a keyboard makes one (`detail: 0`, placed by the element it was made on), because happy-dom has
 * no hit testing. The popover lives in the lens overlay's own open root, so its queries are scoped there.
 */
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import * as Option from "effect/Option";
import * as Stream from "effect/Stream";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Allow, Decided, DecisionRecord, GatePolicy, NO_DROPS, StoredRecord, allOf, gateKeyOf, hasPermission, makeSubjectId, permission } from "@qadi/core";
import type { Source } from "@qadi/devtools";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { dockText, pinsText, whyNot } from "@qadi/devtools";
import { deniedRecord } from "../support/denials.ts";
import { mountDock, within } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { gatePage } from "../support/lensPage.ts";
import { laneEntry, originOf } from "../support/laneEntries.ts";
import { stubSeam } from "../support/stubSeam.ts";
import { stored } from "../support/timelines.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import { inAct } from "./act.ts";

beforeEach(() => localStorage.clear());

const markers: Array<HTMLElement> = [];
afterEach(() => {
  for (const marker of markers.splice(0)) marker.remove();
});

const sourceOf = (records: ReadonlyArray<StoredRecord>): Source => ({
  read: Effect.succeed({ backlog: records, live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
});

const marker = (): HTMLElement => {
  const element = document.createElement("span");
  document.body.appendChild(element);
  markers.push(element);
  return element;
};

/** A click the way a keyboard makes it: no pointer, so the guard is the element it was made on. */
const press = (target: Element): Promise<boolean> =>
  inAct(() => target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 0 })));

/** A dock over a registry holding the guards `register` adds, open on the Log tab, over `records`. */
const openDock = async (records: ReadonlyArray<StoredRecord>) => {
  const page = gatePage();
  const dock = await inAct(() => mountDock({ gates: page.registry, source: sourceOf(records) }));
  await inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(records.length)));
  await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
  return { page, dock };
};

const lensToggle = (dock: MountedDock): HTMLElement => dock.within.getByRole("button", "Lens");

/** The overlay's open root, where the popover is drawn. */
const overlayRoot = (): ShadowRoot => {
  const root = document.body.querySelector(".qd-lens-host")?.shadowRoot;
  if (root === undefined || root === null) throw new Error("no lens overlay");
  return root;
};

describe("one pick end to end: the toggle, the popover, Open in inspector (DVISL-07, ADR-QD-242)", () => {
  it("turns the lens on, opens a dialog named for the guard in the overlay, and lands focus on the linked decision", async () => {
    const { page, dock } = await openDock([stored("e1", 1)]);
    const guard = marker();
    await inAct(() => page.register("g1", guard, { state: "Allowed", decisionId: "e1" }));

    await inAct(() => lensToggle(dock).click());
    expect(lensToggle(dock).getAttribute("aria-pressed")).toBe("true");

    await press(guard);

    const dialog = within(overlayRoot()).getByRole("dialog", "Guard: Can");
    expect(dialog.textContent).toContain("State: Allowed");
    expect(dialog.textContent).toContain("ALLOW · Can · react");

    await inAct(() => within(overlayRoot()).getByRole("button", "Open in inspector").click());

    expect(document.body.querySelectorAll(".qd-lens-host").length).toBe(0);
    expect(dock.model.dock.getSnapshot().tab).toBe("inspector");
    expect(dock.root.activeElement).toBe(dock.within.getByRole("tabpanel", "Inspector"));
  });
});

/** An allowed decision `id` whose policy holds `count` permissions, so its explanation has `count` first-level lines. */
const wide = (id: string, count: number): StoredRecord => {
  const policy = allOf(Array.from({ length: count }, (_, index) => hasPermission(permission("doc", `p${String(index)}`))));
  const leaf = { policyTag: "HasPermission", allowed: true, children: [], obligations: [] } as const;
  return new StoredRecord({
    environment: "Server",
    record: new DecisionRecord({
      evaluationId: id,
      at: 1,
      subjectId: makeSubjectId("alice"),
      policy,
      outcome: new Decided({
        decision: new Allow({
          evaluationId: id,
          subjectId: makeSubjectId("alice"),
          durationMillis: 1,
          trace: { policyTag: "AllOf", allowed: true, children: Array.from({ length: count }, () => leaf), obligations: [] },
        }),
      }),
    }),
  });
};

const dialogs = (): number => overlayRoot().querySelectorAll("[role=dialog]").length;

/** The lens on, and a guard picked: its popover is open. */
const picked = async (dock: MountedDock, guard: Element): Promise<HTMLElement> => {
  await inAct(() => lensToggle(dock).click());
  await press(guard);
  return within(overlayRoot()).getByRole("dialog");
};

describe("a gate whose decision cannot be shown (DVISL-07, ADR-QD-243)", () => {
  it("states why there is no explanation and no decision to link, and offers Open in Guards, which selects the Guards tab", async () => {
    const { page, dock } = await openDock([stored("e1", 1)]);
    const guard = marker();
    await inAct(() => page.register("g1", guard, { state: "Allowed", decisionId: "from-the-server" }));

    const dialog = await picked(dock, guard);

    const reason = "not in this log: evicted or not yet arrived";
    expect(dialog.querySelector("[data-testid=qadi-popover-why]")?.textContent).toBe(`No explanation: ${reason}.`);
    expect(dialog.querySelector("[data-testid=qadi-popover-no-decision]")?.textContent).toBe(`No decision to link: ${reason}.`);
    expect(dialog.querySelector("[data-testid=qadi-popover-decision]")).toBeNull();
    expect(within(overlayRoot()).queryByRole("button", "Open in inspector")).toBeNull();

    await inAct(() => within(overlayRoot()).getByRole("button", "Open in Guards").click());

    expect(dock.model.dock.getSnapshot().tab).toBe("questions");
    expect(document.body.querySelectorAll(".qd-lens-host").length).toBe(0);
    expect(dock.root.activeElement).toBe(dock.within.getByRole("tabpanel"));
  });

  it("says the check failed for a failed gate", async () => {
    const { page, dock } = await openDock([]);
    const failed = marker();
    await inAct(() => page.register("g1", failed, { state: "Failed", decisionId: undefined }));

    const dialog = await picked(dock, failed);

    expect(dialog.querySelector("[data-testid=qadi-popover-why]")?.textContent).toBe("No explanation: the check failed.");
    expect(dialog.querySelector("[data-testid=qadi-popover-no-decision]")?.textContent).toBe("No decision to link: failed.");
    expect(dialog.textContent).toContain("State: Failed");
  });
});

describe("the explanation's first level (DVISL-07)", () => {
  it("shows three lines of five and says how many more the inspector holds", async () => {
    const { page, dock } = await openDock([wide("e1", 5)]);
    const guard = marker();
    await inAct(() => page.register("g1", guard, { state: "Allowed", decisionId: "e1" }));

    const dialog = await picked(dock, guard);

    const lines = Array.from(dialog.querySelectorAll("[data-testid=qadi-popover-why] > div")).map((line) => line.textContent);
    expect(lines).toEqual(["Why:", "Allowed: doc:p0 (permission)", "Allowed: doc:p1 (permission)", "Allowed: doc:p2 (permission)", "and 2 more in the inspector"]);
  });

  it("links the decision with a button that selects it in the Log", async () => {
    const { page, dock } = await openDock([stored("e1", 1)]);
    const guard = marker();
    await inAct(() => page.register("g1", guard, { state: "Allowed", decisionId: "e1" }));
    await picked(dock, guard);

    await inAct(() => within(overlayRoot()).getByRole("button", "Decision e1").click());

    expect(dock.model.dock.getSnapshot().tab).toBe("log");
    expect(dock.model.dock.getSnapshot().selection._tag).toBe("Selected");
  });
});

describe("the closest branch of a denied gate (DVEXP-01, ADR-QD-246)", () => {
  it("states how far the closest branch was, and Open in inspector lands on Why not", async () => {
    const record = await deniedRecord();
    const { page, dock } = await openDock([record]);
    const guard = marker();
    await inAct(() => page.register("g1", guard, { state: "Denied", kind: "Cannot", decisionId: record.record.evaluationId }));

    const dialog = await picked(dock, guard);

    const [entry] = dock.model.timeline.getSnapshot().entries;
    const reading = entry === undefined ? undefined : whyNot(entry);
    const closest = reading?._tag === "Denied" ? reading.branches[0] : undefined;
    expect(closest?.label).toBeTruthy();
    expect(dialog.querySelector("[data-testid=qadi-popover-closest]")?.textContent).toBe(`Closest: 1 requirement away: ${closest?.label ?? ""}`);

    await inAct(() => within(overlayRoot()).getByRole("button", "Open in inspector").click());

    expect(dock.model.dock.getSnapshot().tab).toBe("inspector");
    const whyTab = dock.within.getByRole("tablist", "Decision views").querySelector<HTMLElement>("[role=tab]");
    expect(whyTab?.textContent).toBe("Why not");
    expect(whyTab?.getAttribute("aria-selected")).toBe("true");
  });
});

describe("the closest line in every popover state (DVEXP-01, DVEXP-02, ADR-QD-246)", () => {
  it("is absent for an allowed gate and for an unlinked denied one, which keeps its sentence", async () => {
    const { page, dock } = await openDock([await deniedRecord()]);
    const allowed = marker();
    const unlinked = marker();
    await inAct(() => page.register("g1", allowed, { state: "Allowed", decisionId: undefined }));
    await inAct(() => page.register("g2", unlinked, { state: "Denied", kind: "Cannot", decisionId: "gone" }));

    const first = await picked(dock, allowed);
    expect(first.querySelector("[data-testid=qadi-popover-closest]")).toBeNull();

    await press(unlinked);
    const second = within(overlayRoot()).getByRole("dialog");
    expect(second.querySelector("[data-testid=qadi-popover-closest]")).toBeNull();
    expect(second.querySelector("[data-testid=qadi-popover-no-decision]")?.textContent).toBe(
      "No decision to link: not in this log: evicted or not yet arrived.",
    );
  });

  it("holds no remedy text with the grant given and a policy that has remedies", async () => {
    const record = await deniedRecord();
    const { page, dock } = await openDock([record]);
    expect(dock.model.grants.getSnapshot().remedies._tag).toBe("Granted");
    const guard = marker();
    await inAct(() => page.register("g1", guard, { state: "Denied", kind: "Cannot", decisionId: record.record.evaluationId }));

    const dialog = await picked(dock, guard);

    expect(dialog.querySelector("[data-testid=qadi-popover-closest]")).not.toBeNull();
    expect(dialog.textContent?.toLowerCase()).not.toContain("remed");
    expect(dialog.querySelector('[data-testid^="qadi-whynot-remed"]')).toBeNull();
  });

  it("wraps a long branch label: the line carries the wrapping class and the dialog is fixed-width", async () => {
    const long = `${"a-very-long-requirement-label-".repeat(12)}end`;
    const record = await deniedRecord({ policy: hasPermission(permission("doc", long)) });
    const { page, dock } = await openDock([record]);
    const guard = marker();
    await inAct(() => page.register("g1", guard, { state: "Denied", kind: "Cannot", decisionId: record.record.evaluationId }));

    const dialog = await picked(dock, guard);

    const line = dialog.querySelector("[data-testid=qadi-popover-closest]");
    expect(line?.textContent).toContain(long);
    expect(line?.classList.contains("qd-wrap")).toBe(true);
    const wrap = declarationsOf(ISLAND_CSS, ".qd-wrap");
    expect(wrap.get("overflow-wrap")).toBe("anywhere");
    expect(wrap.get("min-width")).toBe("0");
    expect(declarationsOf(ISLAND_CSS, ".qd-lens-popover").get("width")).toBe("280px");
  });
});

describe("focus and Escape (DVISL-07, UI-SPEC pick popover)", () => {
  it("focuses the dialog on opening, never traps Tab, and orders its buttons link, primary, Close", async () => {
    const { page, dock } = await openDock([stored("e1", 1)]);
    const guard = marker();
    await inAct(() => page.register("g1", guard, { state: "Allowed", decisionId: "e1" }));

    const dialog = await picked(dock, guard);

    expect(dialog.getAttribute("tabindex")).toBe("-1");
    expect(overlayRoot().activeElement).toBe(dialog);
    expect(Array.from(dialog.querySelectorAll("button")).map((button) => button.textContent)).toEqual([
      "Decision e1",
      "Open in inspector",
      dockText.pins.pinQuestion,
      "Close",
    ]);
    const tab = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    await inAct(() => dialog.dispatchEvent(tab));
    expect(tab.defaultPrevented).toBe(false);
  });

  it("closes on Escape, keeps the pick, and gives focus back to the Lens toggle", async () => {
    const { page, dock } = await openDock([stored("e1", 1)]);
    const guard = marker();
    await inAct(() => page.register("g1", guard, { state: "Allowed", decisionId: "e1" }));
    const dialog = await picked(dock, guard);

    await inAct(() => dialog.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true })));

    expect(document.body.querySelectorAll(".qd-lens-host").length).toBe(0);
    expect(dock.root.activeElement).toBe(lensToggle(dock));
    expect(lensToggle(dock).getAttribute("aria-pressed")).toBe("false");
    expect(dock.sessions.lens.popover.getSnapshot()).toBeUndefined();
  });

  it("leaves the lens on the next Escape when it is picking, with no popover open", async () => {
    const { page, dock } = await openDock([]);
    await inAct(() => page.register("g1", marker(), { state: "Allowed" }));
    await inAct(() => lensToggle(dock).click());
    expect(document.body.querySelectorAll(".qd-lens-host").length).toBe(1);

    await inAct(() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));

    expect(document.body.querySelectorAll(".qd-lens-host").length).toBe(0);
    expect(lensToggle(dock).getAttribute("aria-pressed")).toBe("false");
  });

  it("gives focus to the pill, not the toggle, when the dock is collapsed under an open popover", async () => {
    const { page, dock } = await openDock([stored("e1", 1)]);
    const guard = marker();
    await inAct(() => page.register("g1", guard, { state: "Allowed", decisionId: "e1" }));
    const dialog = await picked(dock, guard);
    await inAct(() => dock.within.getByRole("button", "Collapse to pill").click());
    expect(dialogs()).toBe(1);

    await inAct(() => dialog.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true })));

    expect(dock.root.activeElement?.getAttribute("data-focus")).toBe("pill");
  });

  it("closes with Close, whose visible text is Close and whose name is Close guard details, and focuses the Lens toggle", async () => {
    const { page, dock } = await openDock([stored("e1", 1)]);
    const guard = marker();
    await inAct(() => page.register("g1", guard, { state: "Allowed", decisionId: "e1" }));
    await picked(dock, guard);
    const close = within(overlayRoot()).getByRole("button", "Close guard details");
    expect(close.textContent).toBe("Close");

    await inAct(() => close.click());

    expect(document.body.querySelectorAll(".qd-lens-host").length).toBe(0);
    expect(dock.root.activeElement).toBe(lensToggle(dock));
  });
});

describe("a second pick (DVISL-07)", () => {
  it("re-anchors the one popover to the guard clicked next", async () => {
    const { page, dock } = await openDock([stored("e1", 1)]);
    const first = marker();
    const second = marker();
    await inAct(() => page.register("g1", first, { state: "Allowed", decisionId: "e1" }));
    await inAct(() => page.register("g2", second, { state: "Denied", kind: "Cannot" }));
    await picked(dock, first);

    await press(second);

    expect(dialogs()).toBe(1);
    expect(within(overlayRoot()).getByRole("dialog").getAttribute("aria-label")).toBe("Guard: Cannot");
    expect(dock.sessions.lens.popover.getSnapshot()).toBe("g2");
  });

  it("follows its guard when the page scrolls or the window resizes", async () => {
    const { page, dock } = await openDock([stored("e1", 1)]);
    const guard = marker();
    await inAct(() => page.register("g1", guard, { state: "Allowed", decisionId: "e1" }));
    // The one measured rectangle the test moves, as a scroll moves a guard on the page.
    let top = 100;
    const rect = vi.spyOn(Range.prototype, "getBoundingClientRect").mockImplementation(
      (): DOMRect => ({ top, left: 50, width: 80, height: 20, right: 130, bottom: top + 20, x: 50, y: top, toJSON: () => ({}) }),
    );
    try {
      await picked(dock, guard);
      const container = dock.sessions.lens.overlay.getSnapshot();
      if (container === undefined) throw new Error("no popover container");
      const spot = () => container.style.getPropertyValue("--qd-popover-y");
      const opened = spot();

      top = 300;
      await inAct(() => void window.dispatchEvent(new Event("scroll")));
      const scrolled = spot();
      expect(scrolled).not.toBe(opened);

      top = 500;
      await inAct(() => void window.dispatchEvent(new Event("resize")));
      expect(spot()).not.toBe(scrolled);
    } finally {
      rect.mockRestore();
    }
  });

  it("keeps the popover, and passes the click on, when the next click is on no guard", async () => {
    const { page, dock } = await openDock([stored("e1", 1)]);
    const guard = marker();
    await inAct(() => page.register("g1", guard, { state: "Allowed", decisionId: "e1" }));
    await picked(dock, guard);
    const elsewhere = marker();

    const consumed = !(await press(elsewhere));

    expect(consumed).toBe(false);
    expect(dock.sessions.lens.popover.getSnapshot()).toBe("g1");
  });
});

describe("the Lens toggle (DVISL-07, ADR-QD-242)", () => {
  it("is aria-disabled with a reason in the dock when no gate registry was handed, and does nothing", async () => {
    const dock = await inAct(() => mountDock());
    await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
    const toggle = lensToggle(dock);

    expect(toggle.getAttribute("aria-disabled")).toBe("true");
    const reason = toggle.getAttribute("aria-describedby");
    expect(reason === null ? null : dock.root.getElementById(reason)?.textContent).toBe("no guard registry");

    await inAct(() => toggle.click());

    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(document.body.querySelectorAll(".qd-lens-host").length).toBe(0);
  });

  it("is never disabled once a registry is handed, even an empty one, and shows its visible text", async () => {
    const { dock } = await openDock([]);
    const toggle = lensToggle(dock);

    expect(toggle.hasAttribute("aria-disabled")).toBe(false);
    expect(toggle.hasAttribute("aria-describedby")).toBe(false);
    expect(toggle.textContent).toBe("⌖ Lens");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
  });

  it("leaves the lens when pressed with a popover open", async () => {
    const { page, dock } = await openDock([stored("e1", 1)]);
    const guard = marker();
    await inAct(() => page.register("g1", guard, { state: "Allowed", decisionId: "e1" }));
    await picked(dock, guard);

    await inAct(() => lensToggle(dock).click());

    expect(document.body.querySelectorAll(".qd-lens-host").length).toBe(0);
    expect(lensToggle(dock).getAttribute("aria-pressed")).toBe("false");
  });
});

describe("the popover's rules and the flash's, after this plan's stylesheet edit (DVISL-07)", () => {
  it("states the popover body rule, hides an empty container and gives the dialog the class", async () => {
    const rule = declarationsOf(ISLAND_CSS, ".qd-lens-popover");
    expect(rule.get("width")).toBe("280px");
    expect(rule.get("max-width")).toBe("calc(100vw - 16px)");
    expect(rule.get("background")).toBe("var(--qd-surface)");
    expect(rule.get("border")).toBe("1px solid var(--qd-border-strong)");
    expect(rule.get("border-radius")).toBe("8px");
    expect(rule.get("padding")).toBe("var(--qd-space-md)");
    expect(rule.get("box-shadow")).toBe("var(--qd-shadow)");
    expect(declarationsOf(ISLAND_CSS, ".qd-lens-popover:empty").get("display")).toBe("none");

    const { page, dock } = await openDock([stored("e1", 1)]);
    const guard = marker();
    await inAct(() => page.register("g1", guard, { state: "Allowed", decisionId: "e1" }));
    const dialog = await picked(dock, guard);
    expect(dialog.classList.contains("qd-lens-popover")).toBe(true);
  });

  it("keeps the flash a 600 ms pulse, and a static highlight with no animation under reduced motion", () => {
    const reduced = declarationsOf(ISLAND_CSS, ".qd-lens-box--flash", { media: "(prefers-reduced-motion: reduce)" });
    expect(reduced.has("animation")).toBe(false);
    expect(reduced.get("background")).toBe("color-mix(in srgb, var(--qd-verdict) 24%, transparent)");
    const pulse = declarationsOf(ISLAND_CSS, ".qd-lens-box--flash", { media: "(prefers-reduced-motion: no-preference)" });
    expect(pulse.get("animation")).toBe("qd-lens-pulse 600ms ease-out");
  });
});

describe("Pin question in the popover (ADR-QD-247, DVPOL-01)", () => {
  it("reads Open in inspector, Pin question, Close for a linked gate, pins its decision with origin Lens, and keeps the popover open and the focus", async () => {
    const { page, dock } = await openDock([stored("e1", 1)]);
    const guard = marker();
    await inAct(() => page.register("g1", guard, { state: "Allowed", decisionId: "e1" }));
    const dialog = await picked(dock, guard);
    const actions = Array.from(dialog.querySelectorAll(".qd-popover-actions button")).map((button) => button.textContent);
    expect(actions).toEqual(["Open in inspector", dockText.pins.pinQuestion, "Close"]);
    const pin = within(overlayRoot()).getByRole("button", dockText.pins.pinQuestion);
    await inAct(() => pin.focus());

    await inAct(() => pin.click());

    const [pinned] = dock.model.pins.getSnapshot().rows;
    expect(pinned?.pin.origin).toEqual({ _tag: "Lens", decisionId: "e1" });
    expect(dialogs()).toBe(1);
    expect(overlayRoot().activeElement).toBe(pin);
    expect(dock.root.querySelector("[role=status]")?.textContent).toBe(pinsText.announce.pinned(pinned?.pin.label ?? "", undefined));
  });

  it("shows no Pin question for a gate whose decision is not linked", async () => {
    const { page, dock } = await openDock([stored("e1", 1)]);
    const guard = marker();
    await inAct(() => page.register("g1", guard, { state: "Allowed", decisionId: "from-the-server" }));

    const dialog = await picked(dock, guard);

    expect(within(overlayRoot()).queryByRole("button", dockText.pins.pinQuestion)).toBeNull();
    expect(dialog.querySelector("[data-testid=qadi-popover-pin]")).toBeNull();
    expect(dock.model.pins.getSnapshot().rows).toHaveLength(0);
  });
});


describe("the popover while the sandbox is on and off (ADR-QD-248, BEH-QD-1038, INV-QD-480, DVEXR-03)", () => {
  const read = permission("doc", "read");
  const heldKey = Option.getOrThrow(gateKeyOf(GatePolicy.Body({ policy: hasPermission(read) }), undefined));
  const HOLD_LABELS = ["Hold Pending", "Hold Rechecking", "Release hold"] as const;

  /** A dock over a sandboxable page with one guard picked, and the popover open on it. */
  const picked = async (records: ReadonlyArray<StoredRecord> = [stored("e1", 1)]) => {
    const page = gatePage();
    const dock = await inAct(() => mountDock({ gates: page.registry, source: sourceOf(records), sandboxSeam: stubSeam().seam }));
    await inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(records.length)));
    await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
    const guard = marker();
    await inAct(() => page.register("g1", guard, { state: "Allowed", decisionId: "e1" }));
    await inAct(() => lensToggle(dock).click());
    await press(guard);
    return { dock, guard, popover: () => within(overlayRoot()) };
  };

  const hold = (popover: () => ReturnType<typeof within>, label: string): HTMLElement | null => popover().queryByRole("button", label);

  it("draws no tag, no note and no hold button while the sandbox is off: the buttons are absent, not inert", async () => {
    const { popover } = await picked();

    for (const label of HOLD_LABELS) expect(hold(popover, label)).toBeNull();
    expect(overlayRoot().querySelector("[data-testid=qadi-popover-sandbox]")).toBeNull();
    expect(popover().queryByRole("button", "Open in inspector")).not.toBeNull();
    expect(popover().queryByRole("button", "Pin question")).not.toBeNull();
  });

  it("says the guard is decided by the sandbox and offers both holds, once it is on", async () => {
    const { dock, popover } = await picked();
    await inAct(() => Effect.runPromise(dock.sessions.sandbox.start()));

    const note = overlayRoot().querySelector("[data-testid=qadi-popover-sandbox]");
    expect(note?.querySelector(".qd-tag")?.textContent).toBe("SANDBOX");
    // The tag is the muted state tag, as the UI contract's colour table says (UI review item 7).
    expect(note?.querySelector(".qd-tag")?.classList.contains("qd-tag--muted")).toBe(true);
    expect(note?.textContent).toBe("SANDBOX Decided by the devtools sandbox.");
    expect(hold(popover, "Hold Pending")).not.toBeNull();
    expect(hold(popover, "Hold Rechecking")).not.toBeNull();
    expect(hold(popover, "Release hold")).toBeNull();
    expect(popover().queryByRole("button", "Close guard details")).not.toBeNull();
  });

  it("holds the question on a press, offers one Release hold and the held line, keeps focus on a control, and releases it again", async () => {
    const { dock, popover } = await picked();
    await inAct(() => Effect.runPromise(dock.sessions.sandbox.start()));

    await inAct(() => hold(popover, "Hold Pending")?.click());
    expect(HashMap.get(dock.sessions.sandbox.state.getSnapshot().sandbox?.holds ?? HashMap.empty(), heldKey)._tag).toBe("Some");
    expect(hold(popover, "Hold Pending")).toBeNull();
    expect(hold(popover, "Hold Rechecking")).toBeNull();
    expect(hold(popover, "Release hold")).not.toBeNull();
    expect(overlayRoot().textContent).toContain("Held Pending.");

    await inAct(() => hold(popover, "Release hold")?.click());
    expect(HashMap.size(dock.sessions.sandbox.state.getSnapshot().sandbox?.holds ?? HashMap.empty())).toBe(0);
    expect(hold(popover, "Hold Pending")).not.toBeNull();
    expect(overlayRoot().textContent).not.toContain("Held ");

    await inAct(() => hold(popover, "Hold Rechecking")?.click());
    expect(overlayRoot().textContent).toContain("Held Rechecking.");
  });

  it("loses the tag, the note and the hold buttons when the sandbox ends, with a hold armed", async () => {
    const { dock, popover } = await picked();
    await inAct(() => Effect.runPromise(dock.sessions.sandbox.start()));
    await inAct(() => hold(popover, "Hold Pending")?.click());

    await inAct(() => Effect.runPromise(dock.sessions.sandbox.reset()));

    for (const label of HOLD_LABELS) expect(hold(popover, label)).toBeNull();
    expect(overlayRoot().querySelector("[data-testid=qadi-popover-sandbox]")).toBeNull();
    expect(HashMap.size(dock.sessions.sandbox.state.getSnapshot().sandbox?.holds ?? HashMap.empty())).toBe(0);
  });

  it("links the guard's decision into the lane while sandboxed, and opens that lane entry in the inspector, with no Pin question", async () => {
    const { dock, popover } = await picked();
    await inAct(() => Effect.runPromise(dock.sessions.sandbox.start()));
    // The page's own record "e1" is not what the sandbox decided: the lane's entry of the same decision id is.
    await inAct(() => dock.model.sandboxLane.append(laneEntry("e1", 20, "allow", originOf({ operator: "this page" }))));

    expect(popover().queryByRole("button", "Pin question")).toBeNull();
    await inAct(() => popover().getByRole("button", "Open in inspector").click());

    expect(dock.model.dock.getSnapshot().tab).toBe("inspector");
    const origin = dock.root.querySelector("[data-testid=qadi-inspector-origin]");
    expect(origin?.textContent).toContain("devtools sandbox ·");
    expect(origin?.textContent).toContain("operator: this page");
    expect(dock.model.timeline.getSnapshot().entries.map((entry) => entry.environment)).not.toContain("devtools sandbox");
  });

  it("links to nothing in the lane while the sandbox has not yet decided the guard, rather than to the page's own record", async () => {
    const { dock, popover } = await picked();
    await inAct(() => Effect.runPromise(dock.sessions.sandbox.start()));

    expect(popover().queryByRole("button", "Open in inspector")).toBeNull();
    expect(dock.model.dock.getSnapshot().selectedKey).toBeUndefined();
  });
});
