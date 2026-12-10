/**
 * The question form's typed-subject card and its `Observed resources` select (ADR-QD-248, BEH-QD-1030): a typed subject is
 * edited with the Simulator's own subject card (roles, permissions and attributes through its chip codec, not an id alone),
 * and a resource the log has named is added to the question by choosing it, from a bounded list the model words.
 */
import { describe, expect, it } from "vitest";
import { makeSubject } from "@qadi/core";
import { dockText, matrixText } from "@qadi/devtools";
import { accessDock, catalogue, one, press } from "../support/accessFixtures.ts";
import { decisionRecord, goTo, mountOpen } from "../support/fixtures.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { inAct } from "./act.ts";

const typeInto = async (input: HTMLInputElement | null, text: string): Promise<void> => {
  if (input === null) throw new Error("there is no input");
  await inAct(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await inAct(() => input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
};

const withAlice = (dock: MountedDock): Promise<void> =>
  inAct(() => {
    const { draft } = dock.model.matrix.getSnapshot();
    dock.model.matrix.setQuestion({ ...draft, typed: [makeSubject({ id: "alice" })] });
  });

const fieldInput = (dock: MountedDock, field: string): HTMLInputElement | null =>
  dock.root.querySelector<HTMLInputElement>(`[data-testid=qadi-access-subject-${field}] input`);

describe("the typed subject's card", () => {
  it("holds roles, permissions and attributes, each the Simulator's chip editor, beside the id and `Remove subject`", async () => {
    const dock = await accessDock();
    await withAlice(dock);

    const card = one(dock, "qadi-access-subject");
    expect(card?.querySelector(".qd-insp-heading")?.textContent).toBe(dockText.access.form.subjectHeading);
    for (const field of ["roles", "permissions", "subjectAttributes"]) expect(fieldInput(dock, field)).not.toBeNull();
    expect(Array.from(card?.querySelectorAll("button") ?? []).map((button) => button.textContent)).toContain(dockText.access.form.removeSubject);
  });

  it("commits a role, a permission and an attribute through the Simulator's codec, and shows what decodes back", async () => {
    const dock = await accessDock();
    await withAlice(dock);

    await typeInto(fieldInput(dock, "roles"), "editor");
    await typeInto(fieldInput(dock, "permissions"), "docs:edit");
    await typeInto(fieldInput(dock, "subjectAttributes"), "clearance:5");

    const [subject] = dock.model.matrix.getSnapshot().draft.typed;
    expect([...(subject?.roles ?? [])]).toEqual(["editor"]);
    expect([...(subject?.permissions ?? [])]).toEqual(["docs:edit"]);
    expect(subject?.attributes).toEqual({ clearance: 5 });
    const chips = Array.from(one(dock, "qadi-access-subject")?.querySelectorAll(".qd-chip") ?? []).map((chip) => chip.textContent);
    expect(chips).toEqual(["editor×", "docs:edit×", "clearance=5×"]);
  });

  it("says why a value the codec refuses was refused, and leaves the question as it was", async () => {
    const dock = await accessDock();
    await withAlice(dock);
    const before = dock.model.matrix.getSnapshot().draft;

    await typeInto(fieldInput(dock, "permissions"), "not a permission");

    expect(one(dock, "qadi-access-subject-permissions-error")?.textContent).toBeTruthy();
    expect(dock.model.matrix.getSnapshot().draft).toBe(before);
  });

  it("removes a chip from the subject with its own button", async () => {
    const dock = await accessDock();
    await withAlice(dock);
    await typeInto(fieldInput(dock, "roles"), "editor");

    await press(one(dock, "qadi-access-subject")?.querySelector<HTMLElement>("button[aria-label^=Remove]") ?? null);

    expect([...(dock.model.matrix.getSnapshot().draft.typed[0]?.roles ?? [])]).toEqual([]);
  });
});

describe("the observed resources select", () => {
  const records = [
    decisionRecord({ evaluationId: "r1", at: 1_000, resource: { id: "doc-1" } }),
    decisionRecord({ evaluationId: "r2", at: 3_000, resource: { id: "doc-2" } }),
  ];

  const selectOf = (dock: MountedDock): HTMLSelectElement | null => dock.root.querySelector<HTMLSelectElement>("[data-testid=qadi-access-observed-select]");

  it("lists the resources the log has named, most recent first, under the model's label", async () => {
    const dock = await mountOpen(records, { catalogue });
    await goTo(dock, /^Access/);

    const select = selectOf(dock);
    expect(select?.closest("label")?.textContent).toContain(dockText.access.form.observedResources);
    expect(Array.from(select?.options ?? []).map((option) => option.textContent)).toEqual(["", "doc-2", "doc-1"]);
  });

  it("adds the chosen resource to the question, once, and leaves the select ready for another", async () => {
    const dock = await mountOpen(records, { catalogue });
    await goTo(dock, /^Access/);

    await inAct(() => {
      const select = selectOf(dock);
      if (select === null) throw new Error("no select");
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set?.call(select, "0");
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });

    expect(dock.model.matrix.getSnapshot().draft.resources).toEqual([{ id: "doc-2" }]);
    expect(selectOf(dock)?.value).toBe("");
  });

  it("says the log has named none when it has, and offers nothing to choose", async () => {
    const dock = await accessDock();

    expect(one(dock, "qadi-access-observed")?.textContent).toContain(matrixText.observed.none);
    expect(Array.from(selectOf(dock)?.options ?? []).map((option) => option.textContent)).toEqual([""]);
  });
});
