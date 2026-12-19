/**
 * The mount resolves the catalogue's roles itself, so the Roles tab's dropped-parents line needs no
 * host code (ADR-QD-245, DVPRE-02): it is what the Next example wrote by hand, now the mount's.
 */
import { assert, describe, it } from "@effect/vitest";
import { permission, role } from "@qadi/core";
import type { Role } from "@qadi/core";
import { inAct } from "./dock/act.ts";
import { goTo, openDock } from "./support/fixtures.ts";
import { mountDock } from "./support/mountDock.ts";
import type { MountedDock } from "./support/mountDock.ts";

const read = permission("doc", "read");
const write = permission("doc", "write");

const viewer = role({ name: "viewer", permissions: [read] });
const reviewer = role({ name: "reviewer", permissions: [read] });
const editor = role({ name: "editor", permissions: [write], inherits: [viewer, reviewer] });

const line = (dock: MountedDock): string | null =>
  dock.root.querySelector("[data-testid=qadi-unknown-parents]")?.textContent ?? null;

const rolesDock = async (roles: ReadonlyArray<Role>): Promise<MountedDock> => {
  const dock = await inAct(() => mountDock({ catalogue: { roles } }));
  await openDock(dock);
  await goTo(dock, "Roles");
  return dock;
};

describe("the mount's role graph (ADR-QD-245, DVPRE-02)", () => {
  it("names a parent the catalogue does not define, with no list from the host", async () => {
    const dock = await rolesDock([editor, viewer]);
    assert.strictEqual(line(dock), "⚠ dropped unknown parent: reviewer — those roles grant less than their author wrote.");
  });

  it("shows nothing when every parent is defined", async () => {
    const dock = await rolesDock([editor, viewer, reviewer]);
    assert.isNull(line(dock));
  });

  it("shows nothing, and still mounts, for a duplicate definition", async () => {
    const dock = await rolesDock([viewer, viewer]);
    assert.isNull(line(dock));
  });

  it("recomputes the line when configure hands a new catalogue", async () => {
    const dock = await rolesDock([editor, viewer]);
    assert.isNotNull(line(dock));
    await inAct(() => dock.handle.configure({ catalogue: { roles: [editor, viewer, reviewer] } }));
    assert.isNull(line(dock));
    await inAct(() => dock.handle.configure({ catalogue: { roles: [editor] } }));
    assert.strictEqual(line(dock), "⚠ dropped unknown parents: reviewer, viewer — those roles grant less than their author wrote.");
  });
});
