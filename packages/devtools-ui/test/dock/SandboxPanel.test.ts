/**
 * The Sandbox tab, started from its own button over a stub seam (ADR-QD-248, BEH-QD-1038, DVEXR-03): the tab, the off card,
 * `Start sandbox`, the on heading that takes focus, the strip's leading item, the tab's `on` count and the announcement.
 *
 * Everything after the dock is open is a press on a rendered control, and what is read is the DOM the viewer sees.
 */
import { describe, expect, it, vi } from "vitest";
import { makeSubject } from "@qadi/core";
import { dockText, sandboxText } from "@qadi/devtools";
import { pinOne } from "../support/pinFixtures.ts";
import { politeLog } from "../support/politeLog.ts";
import { openSandboxTab, startButton } from "../support/sandboxTab.ts";
import { stubSeam } from "../support/stubSeam.ts";
import { choose, found, optionsOf, pressAnother, sandboxNow, startSandbox, subjectSelect, viewAsDock } from "../support/subjectSelect.ts";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import { inAct } from "./act.ts";

describe("the Sandbox tab, started from its own button", () => {
  it("is the eleventh tab, after Access and before Guards, with no count while the sandbox is off", async () => {
    const { dock } = await openSandboxTab();
    const tabs = dock.within.queryAllByRole("tab");

    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "Log 1",
      "Inspector",
      "Changes",
      "Policies",
      "Roles",
      "Services",
      "Simulator",
      "Pins",
      "Access",
      "Sandbox",
      "Guards",
    ]);
    expect(dock.within.getByRole("tab", /^Sandbox/).querySelector(".qd-tab-count")).toBeNull();
  });

  it("draws the off card with its title, its body and `Start sandbox`", async () => {
    const { dock } = await openSandboxTab();

    expect(dock.within.getByRole("heading", sandboxText.tab.offTitle)).toBeDefined();
    expect(dock.root.querySelector("[data-testid=qadi-sandbox-off] .qd-card-body")?.textContent).toBe(sandboxText.tab.offBody);
    expect(startButton(dock).getAttribute("aria-disabled")).toBeNull();
    expect(dock.within.queryByRole("button", dockText.sandbox.reset)).toBeNull();
  });

  it("starts the sandbox: the on heading takes focus, the strip leads with a warn item, the tab says `on`, and the start is said once", async () => {
    const { dock, stub } = await openSandboxTab(stubSeam(makeSubject({ id: "u1" })));
    const log = politeLog(dock);

    const button = startButton(dock);
    await inAct(() => button.focus());
    await inAct(() => button.click());
    await inAct(() => vi.waitFor(() => expect(dock.within.queryByRole("heading", sandboxText.tab.onHeading)).not.toBeNull()));

    const heading = dock.within.getByRole("heading", sandboxText.tab.onHeading);
    expect(dock.root.activeElement).toBe(heading);
    expect(heading.getAttribute("tabindex")).toBe("-1");
    expect(stub.entries.length).toBe(1);

    const first = dock.root.querySelector(".qd-strip-item");
    expect(first?.classList.contains("qd-strip-item--sandbox")).toBe(true);
    expect(first?.textContent).toBe("sandbox · as yourself (u1), on fixtures");
    expect(first?.querySelector(".qd-strip-dot")?.classList.contains("qd-strip-dot--warn")).toBe(true);

    const count = dock.within.getByRole("tab", /^Sandbox/).querySelector(".qd-tab-count");
    expect(count?.textContent).toBe("on");
    expect(count?.getAttribute("aria-hidden")).toBe("true");

    expect(dock.root.querySelector("[data-testid=qadi-sandbox-detail]")?.textContent).toBe("As yourself (u1), on fixtures");
    expect(dock.within.getByRole("button", dockText.sandbox.reset)).toBeDefined();
    expect(log.said).toEqual(["Sandbox on: this page is decided by devtools as yourself (u1)."]);
    log.stop();
  });

  it("brings the on heading's whole row into view as it takes focus, so `Reset sandbox` beside it is never cut by the panel's edge (NEW-10)", async () => {
    const { dock } = await openSandboxTab(stubSeam(makeSubject({ id: "u1" })));
    const button = startButton(dock);
    await inAct(() => button.focus());
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    try {
      await inAct(() => button.click());
      await inAct(() => vi.waitFor(() => expect(dock.within.queryByRole("heading", sandboxText.tab.onHeading)).not.toBeNull()));
      const row = dock.root.querySelector("[data-testid=qadi-sandbox-on]");
      expect(row?.contains(dock.within.getByRole("button", dockText.sandbox.reset))).toBe(true);
      expect(scroll.mock.contexts).toContain(row);
      expect(scroll).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
    } finally {
      scroll.mockRestore();
    }
  });

  it("writes the controller's build into the page, so the live module's sentinel survives a minifier", async () => {
    const { dock } = await openSandboxTab();

    expect(dock.root.querySelector("[data-testid=qadi-sandbox]")?.getAttribute("data-qd-sandbox-build")).toBe("qadi-sandbox-live");
  });
});

describe("the Subject select's groups", () => {
  it("lists the declared roles and `no role` first, then offers `Type a subject` last, and leaves every empty group out", async () => {
    const { dock } = await viewAsDock();
    await pressAnother(dock);

    expect(optionsOf(dock)).toEqual([`[${dockText.sandbox.declaredRoles}]`, "any subject holding role editor", "any subject holding role reader", "a subject with no role", dockText.sandbox.typeSubject]);
    expect(Array.from(subjectSelect(dock).children).at(-1)?.textContent).toBe(dockText.sandbox.typeSubject);
  });

  it("offers a subject typed in the shared card under `Typed subjects`, and decides as it once chosen", async () => {
    const { dock, stub } = await viewAsDock();
    await startSandbox(dock);
    await pressAnother(dock);

    await choose(dock, dockText.sandbox.typeSubject);
    const id = found(dock, "qadi-sandbox-subject-id");
    if (!(id instanceof HTMLInputElement)) throw new Error("the subject card has no id field");
    expect(found(dock, "qadi-sandbox-subject-card")).not.toBeNull();
    await inAct(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(id, "carol");
      id.dispatchEvent(new Event("input", { bubbles: true }));
    });

    expect(optionsOf(dock)).toContain(`[${dockText.sandbox.typedSubjects}]`);
    expect(optionsOf(dock)).toContain("carol (typed)");
    // Typing the subject chose nothing: the sandbox still decides as the page's own subject.
    expect(sandboxNow(dock)?.asYourself).toBe(true);
    await choose(dock, "carol (typed)");
    await inAct(() => vi.waitFor(() => expect(stub.entries.length).toBe(2)));
    expect(stub.entries[1]?.subject.id).toBe("carol");
    expect(sandboxNow(dock)?.subject._tag).toBe("Typed");
  });

  it("offers a pin's subject as `{id} (pin: {label})`, and the banner's detail says it the same way once chosen", async () => {
    const { dock, stub } = await viewAsDock();
    await inAct(() => pinOne(dock.model));
    const [row] = dock.model.pins.getSnapshot().rows;
    const label = row?.pin.label ?? "";
    await startSandbox(dock);
    await pressAnother(dock);

    expect(optionsOf(dock)).toContain(`[${dockText.sandbox.pinnedSubjects}]`);
    await choose(dock, dockText.sandbox.pinned("alice", label));
    await inAct(() => vi.waitFor(() => expect(stub.entries.length).toBe(2)));

    expect(sandboxNow(dock)?.pin).toBe(label);
    expect(found(dock, "qadi-sandbox-detail")?.textContent).toBe(`As ${dockText.sandbox.pinned("alice", label)}, on fixtures`);
  });
});

describe("a choice before a start", () => {
  it("sets the start's subject without entering anything or saying anything, and the start decides as it", async () => {
    const { dock, stub } = await viewAsDock();
    const log = politeLog(dock);

    await pressAnother(dock);
    await choose(dock, "any subject holding role reader");

    expect(stub.entries.length).toBe(0);
    expect(log.said).toEqual([]);
    expect(subjectSelect(dock).selectedOptions[0]?.textContent).toBe("any subject holding role reader");
    await startSandbox(dock);

    expect(stub.entries.length).toBe(1);
    expect(stub.entries[0]?.subject.id).toBe("role:reader");
    expect(log.said).toEqual(["Sandbox on: this page is decided by devtools as any subject holding role reader."]);
    log.stop();
  });

  it("lets a page whose own subject is unknown start once a subject is chosen", async () => {
    const { dock, stub } = await viewAsDock(stubSeam("KeyOnly"));
    expect(startButton(dock).getAttribute("aria-disabled")).toBe("true");
    expect(found(dock, "qadi-sandbox-subject")).not.toBeNull();

    await choose(dock, "a subject with no role");
    expect(startButton(dock).getAttribute("aria-disabled")).toBeNull();
    await startSandbox(dock);

    expect(stub.entries.length).toBe(1);
    expect(sandboxNow(dock)?.subject._tag).toBe("NoRole");
  });

  it("keeps a pressed decide button in view when the press draws a line above it (ledger L-118)", async () => {
    const { dock } = await viewAsDock();
    const another = dock.within.getByRole("button", dockText.sandbox.anotherSubject);
    another.focus();
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    try {
      await inAct(() => another.click());
      expect(scroll.mock.contexts).toContain(another);
      expect(scroll).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
    } finally {
      scroll.mockRestore();
    }
  });

  it("returns to `Yourself` when pressed, forgetting the chosen subject", async () => {
    const { dock, stub } = await viewAsDock();
    await pressAnother(dock);
    await choose(dock, "a subject with no role");
    await inAct(() => dock.within.getByRole("button", dockText.sandbox.yourself).click());
    await startSandbox(dock);

    expect(sandboxNow(dock)?.asYourself).toBe(true);
    expect(stub.entries[0]?.subject.id).toBe("u1");
  });
});

describe("the Sandbox tab at the narrowest side dock (280px)", () => {
  const rule = (selector: string) => declarationsOf(ISLAND_CSS, selector);

  it("wraps its segments between buttons and never inside one, and its sections stack in a column", () => {
    const segment = rule(".qd-sandbox-segment");
    expect([segment.get("display"), segment.get("flex-wrap"), segment.get("gap")]).toEqual(["inline-flex", "wrap", "var(--qd-space-xs)"]);
    expect(rule(".qd-sandbox-segment .qd-button").get("white-space")).toBe("nowrap");
    expect([rule(".qd-sandbox").get("display"), rule(".qd-sandbox").get("flex-direction")]).toEqual(["flex", "column"]);
    expect(rule(".qd-sandbox-section").get("flex-direction")).toBe("column");
  });

  it("wraps the subject label and select onto two lines and shrinks the select to the panel, so nothing passes the dock's right edge", () => {
    const row = rule(".qd-sandbox-select");
    expect([row.get("display"), row.get("flex-wrap"), row.get("min-width"), row.get("max-width")]).toEqual(["flex", "wrap", "0", "100%"]);
    const select = rule(".qd-sandbox-select > .qd-input");
    expect([select.get("flex"), select.get("min-width"), select.get("max-width"), select.get("text-overflow")]).toEqual(["1 1 16ch", "0", "100%", "ellipsis"]);
  });

  it("lets a long sentence, a held question and the detail line break by word, at a width of zero", () => {
    expect(rule(".qd-sandbox p").get("overflow-wrap")).toBe("anywhere");
    expect([rule(".qd-sandbox-detail").get("flex"), rule(".qd-sandbox-detail").get("min-width")]).toEqual(["1 1 32ch", "0"]);
    expect(rule(".qd-sandbox-question").get("min-width")).toBe("0");
  });
});
