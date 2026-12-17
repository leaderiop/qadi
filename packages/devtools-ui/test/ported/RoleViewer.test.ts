/**
 * JOB 3 ledger, rendered half: E3.7, E3.8, E3.9, and the tinting.
 *
 * Ported from `@qadi/devtools`'s `RoleViewer.test.tsx`. E3.8 is the one that matters: a cycle is only representable
 * through name-referenced definitions, which `resolveRoleGraph` rejects, so an "acyclic ✓" would be a reassurance
 * about a check that never ran, and the screen says something else instead. Owner row 2 mounts the island in place of
 * rendering the viewer with a held choice: the roles are the catalogue the dock is handed, `unknownParents` is the
 * mount's option, and the Roles tab is a `tab` (row 4); every expected text and value is the old file's.
 */
import { assert, describe, it } from "@effect/vitest";
import { permission, role } from "@qadi/core";
import type { Role } from "@qadi/core";
import { inAct } from "../dock/act.ts";
import { goTo, openDock, read } from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";

const write = permission("doc", "write");
const comment = permission("doc", "comment");

const commenter = role({ name: "commenter", permissions: [comment] });
const viewer = role({ name: "viewer", permissions: [read], inherits: [commenter] });
const editor = role({ name: "editor", permissions: [write], inherits: [viewer] });

/** A dock whose catalogue holds `roles`, open on the Roles tab. */
const rolesDock = async (roles: ReadonlyArray<Role>, unknownParents?: ReadonlyArray<string>): Promise<MountedDock> => {
  const dock = await inAct(() => mountDock({ catalogue: { roles }, ...(unknownParents === undefined ? {} : { unknownParents }) }));
  await openDock(dock);
  await goTo(dock, "Roles");
  return dock;
};

const all = (dock: MountedDock, id: string): ReadonlyArray<HTMLElement> =>
  Array.from(dock.root.querySelectorAll<HTMLElement>(`[data-testid=${id}]`));

const one = (dock: MountedDock, id: string): HTMLElement | null => all(dock, id)[0] ?? null;

const click = (element: HTMLElement | undefined): Promise<void> =>
  inAct(() => {
    if (element === undefined) throw new Error("expected an element");
    element.click();
  });

describe("the role viewer", () => {
  // E3.7: a role is a value the application holds, not something the log sees.
  it("with no roles, says where roles come from", async () => {
    const dock = await rolesDock([]);
    const empty = one(dock, "qadi-roles-empty")?.textContent ?? "";
    assert.include(empty, "not something the log can observe");
    assert.include(empty, "catalogue");
  });

  it("draws the inheritance chain, indented", async () => {
    const dock = await rolesDock([editor]);

    assert.deepStrictEqual(
      all(dock, "qadi-role-node").map((n) => n.getAttribute("data-role")),
      ["editor", "viewer", "commenter"],
    );
  });

  it("counts own against inherited", async () => {
    const dock = await rolesDock([editor]);
    assert.include(one(dock, "qadi-role-counts")?.textContent ?? "", "1 own · 2 inherited");
  });

  it("marks every permission with where it came from", async () => {
    const dock = await rolesDock([editor]);

    const grants = all(dock, "qadi-grant").map((g) => g.textContent ?? "");
    assert.strictEqual(grants.length, 3);
    assert.isTrue(grants.some((g) => g.includes("doc:write") && g.includes("own")));
    assert.isTrue(grants.some((g) => g.includes("doc:read") && g.includes("via viewer")));
    assert.isTrue(grants.some((g) => g.includes("doc:comment") && g.includes("via viewer → commenter")));
  });

  it("draws a permission in plain ink, own or inherited: a list of grants is not a verdict (NEW-19)", async () => {
    const dock = await rolesDock([editor]);
    const names = all(dock, "qadi-grant").map((g) => g.firstElementChild);
    assert.strictEqual(names.length, 3);
    for (const name of names) assert.isFalse(name?.classList.contains("qd-ink--allow"), name?.textContent ?? "");
  });

  it("switches between roles", async () => {
    const dock = await rolesDock([editor, commenter]);
    assert.include(one(dock, "qadi-role-counts")?.textContent ?? "", "editor");

    await click(all(dock, "qadi-role-chip")[1]);
    assert.include(one(dock, "qadi-role-counts")?.textContent ?? "", "commenter");
    assert.strictEqual(all(dock, "qadi-grant").length, 1);
  });

  it("offers no chips when there is only one role to show", async () => {
    const dock = await rolesDock([editor]);
    assert.deepStrictEqual(all(dock, "qadi-role-chip"), []);
  });

  // E3.3, rendered.
  it("marks a diamond's second arm as already reached", async () => {
    const dock = await rolesDock([role({ name: "both", inherits: [viewer, editor] })]);

    const repeated = all(dock, "qadi-role-node")
      .filter((n) => n.getAttribute("data-repeated") === "true")
      .map((n) => n.getAttribute("data-role"));

    // A leaf pointing at the first occurrence: its subtree is shown once, there.
    assert.deepStrictEqual(repeated, ["viewer"]);
    // The marker names the row where the subtree is shown: the first `viewer`.
    const first = one(dock, "qadi-role-repeated")?.getAttribute("data-first");
    const target = all(dock, "qadi-role-node").find((n) => n.getAttribute("data-index") === first);
    assert.strictEqual(target?.getAttribute("data-role"), "viewer");
    assert.strictEqual(target?.getAttribute("data-repeated"), "false");
  });

  // E3.9: dropping is right; doing it silently was not.
  it("surfaces a parent name that was dropped", async () => {
    const dock = await rolesDock([editor], ["reviewer"]);

    const warning = one(dock, "qadi-unknown-parents")?.textContent ?? "";
    assert.include(warning, "reviewer");
    assert.include(warning, "grant less than their author wrote");
  });

  it("says nothing when no parent was dropped", async () => {
    const withNone = await rolesDock([editor], []);
    assert.isNull(one(withNone, "qadi-unknown-parents"));

    const withoutOption = await rolesDock([commenter]);
    assert.isNull(one(withoutOption, "qadi-unknown-parents"));
  });

  // E3.8: the false assurance this screen refuses to give.
  it("claims no cycle check, and explains why there is none to claim", async () => {
    const dock = await rolesDock([editor]);

    const note = one(dock, "qadi-cycle-note")?.textContent ?? "";
    assert.include(note, "cannot express a cycle");
    // Not "acyclic ✓" anywhere: the check is vacuous for a by-value role, and a tick would report a check that never ran.
    assert.notInclude(one(dock, "qadi-roles")?.textContent ?? "", "acyclic");
    assert.notInclude(one(dock, "qadi-roles")?.textContent ?? "", "✓");
  });

  it("a role with no permissions renders its name and nothing more", async () => {
    const dock = await rolesDock([role({ name: "bare" })]);

    assert.strictEqual(all(dock, "qadi-role-node").length, 1);
    assert.deepStrictEqual(all(dock, "qadi-grant"), []);
    const node = all(dock, "qadi-role-node")[0];
    if (node === undefined) throw new Error("expected an element");
    // `queryByText(/own$/)` matched an element whose own text ends in `own`: none inside the row.
    assert.isUndefined(Array.from(node.querySelectorAll("*")).find((child) => child.children.length === 0 && (child.textContent ?? "").endsWith("own")));
  });
});

/** A chain `depth` roles long, built with a loop so the test itself cannot overflow. */
const chainOf = (depth: number): Role => {
  let current: Role = role({ name: "r0", permissions: [read] });
  for (let i = 1; i < depth; i += 1) current = role({ name: `r${i}`, inherits: [current] });
  return current;
};

describe("the role viewer on a deep catalogue", () => {
  // ROLE-03 on screen: one element nested per level overflowed the renderer and the browser's layout long before the model did.
  it("a 20,000-deep chain renders", async () => {
    const dock = await rolesDock([chainOf(20_000)]);

    const nodes = all(dock, "qadi-role-node");
    assert.strictEqual(nodes.length, 20_000);
    assert.strictEqual(nodes[0]?.getAttribute("data-role"), "r19999");
    assert.strictEqual(nodes.at(-1)?.getAttribute("data-role"), "r0");
  }, 60_000);

  it("rows are siblings", async () => {
    const dock = await rolesDock([editor]);

    for (const node of all(dock, "qadi-role-node")) {
      assert.deepStrictEqual(Array.from(node.querySelectorAll("[data-testid=qadi-role-node]")), [], node.getAttribute("data-role") ?? "");
    }
  });
});
