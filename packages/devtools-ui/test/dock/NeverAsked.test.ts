/**
 * The Roles tab's Never asked this session section through the mounted dock (ADR-QD-247, DVPOL-05, BEH-QD-1017).
 *
 * The section's layout is pinned in `test/state/CoverageView.test.ts`; these tests pin what the mounted tab paints: the
 * lead and the two lists with keys in `<code>`, the sentences that stand in for a list, and that no state is a blank.
 */
import { describe, expect, it } from "vitest";
import { coverageText, dockText } from "@qadi/devtools";
import { inAct } from "./act.ts";
import { button, press } from "../support/diffFixtures.ts";
import { allThreeAllowed, auditorRole, editorAllowed, editorRole, one, wideAllowed } from "../support/coverageFixtures.ts";
import { goTo, mountOpen, openDock } from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import type { StoredRecord } from "@qadi/core";
import type { Role } from "@qadi/core";

/** A dock over `records` whose catalogue declares `roles`, open on the Roles tab. */
const rolesOver = async (roles: ReadonlyArray<Role>, records: ReadonlyArray<StoredRecord>): Promise<MountedDock> => {
  const dock = await mountOpen(records, { catalogue: { roles } });
  await goTo(dock, "Roles");
  return dock;
};

const section = (dock: MountedDock): HTMLElement => {
  const found = one(dock, "qadi-never-asked");
  if (found === null) throw new Error("expected the Never asked section");
  return found;
};

const items = (dock: MountedDock, list: "permissions" | "roles"): ReadonlyArray<string> =>
  Array.from(section(dock).querySelectorAll<HTMLElement>(`[data-testid=qadi-never-asked-${list}] li`)).map((li) => li.textContent ?? "");

describe("the Roles tab's Never asked this session section (ADR-QD-247, DVPOL-05)", () => {
  it("after one decision asking the editor role: every declared permission and the role no reached leaf named, keys in code", async () => {
    const dock = await rolesOver([editorRole, auditorRole], [editorAllowed()]);

    const heading = section(dock).querySelector(".qd-insp-heading");
    expect(heading?.textContent).toBe(dockText.coverage.neverAsked);
    expect(section(dock).previousElementSibling?.classList.contains("qd-roles-grants")).toBe(true);
    expect(one(dock, "qadi-never-asked-lead")?.textContent).toMatch(
      /^Declared in the catalogue and named by no decision recorded since \d\d:\d\d:\d\d\.\d{3}\. A role or permission not asked here may still be used elsewhere\.$/,
    );
    expect(one(dock, "qadi-never-asked-permissions-heading")?.textContent).toBe(coverageText.neverAsked.permissions(3));
    expect(items(dock, "permissions")).toEqual(["doc:audit", "doc:comment", "doc:write"]);
    expect(items(dock, "roles")).toEqual(["auditornone of its 1 permission was asked"]);
    expect(one(dock, "qadi-never-asked-roles-heading")?.textContent).toBe(coverageText.neverAsked.roles(1));
    // Every key is a code element, and nothing says unused.
    const keys = Array.from(section(dock).querySelectorAll("li code")).map((code) => code.textContent);
    expect(keys).toEqual(["doc:audit", "doc:comment", "doc:write", "auditor"]);
    expect(section(dock).textContent).not.toMatch(/unused/i);
  });

  it("a role whose permission a reached leaf asked is not listed, and when every declared key was asked the section says so", async () => {
    const dock = await rolesOver([editorRole, auditorRole], [allThreeAllowed()]);
    expect(one(dock, "qadi-never-asked-sentence")?.textContent).toBe(coverageText.neverAsked.none);
    expect(one(dock, "qadi-never-asked-lead")).toBeNull();
    expect(section(dock).querySelector("ul")).toBeNull();
  });

  it("before any decision it says nothing has been asked yet, and with no declared role it says where roles come from", async () => {
    const waiting = await rolesOver([editorRole], []);
    expect(one(waiting, "qadi-never-asked-sentence")?.textContent).toBe(coverageText.neverAsked.noDecision);

    const bare = await inAct(() => mountDock({ catalogue: { roles: [] } }));
    await openDock(bare);
    await goTo(bare, "Roles");
    expect(one(bare, "qadi-roles-empty")).not.toBeNull();
    expect(one(bare, "qadi-never-asked-sentence")?.textContent).toBe(coverageText.neverAsked.noDeclaredRoles);
    expect(section(bare).querySelector(".qd-insp-heading")?.textContent).toBe(dockText.coverage.neverAsked);
  });

  it("a revision that dropped nodes at the bound is said, because a leaf past it reads as never asked", async () => {
    const dock = await rolesOver([editorRole, auditorRole], [wideAllowed()]);
    expect(one(dock, "qadi-never-asked-bounded")?.textContent).toBe(coverageText.bounded(2, 2000));
  });

  it("reads the recorded window even after the Policies tab asked for the pins", async () => {
    const dock = await mountOpen([editorAllowed()], { catalogue: { roles: [editorRole, auditorRole], policies: {} } });
    await goTo(dock, /^Policies/);
    await press(button(dock, dockText.coverage.toggle));
    await press(button(dock, dockText.coverage.pins));
    await goTo(dock, "Roles");

    expect(items(dock, "roles")).toEqual(["auditornone of its 1 permission was asked"]);
  });
});
