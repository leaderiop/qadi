/**
 * The Roles tab: inheritance as an indented tree, and every permission with the path that granted it (ADR-QD-242,
 * DVISL-05).
 *
 * Own permissions are tinted and inherited ones dimmed and marked *via …*. The set shown is
 * `permissionProvenance`'s, which INV-QD-038 holds equal to `flattenPermissions`', so this tab cannot display a
 * different permission set from the one that decides.
 *
 * **No "acyclic ✓".** A cycle is only representable through name-referenced `RoleDefinition[]`, which
 * `resolveRoleGraph` rejects; a by-value `Role` cannot express one at all (ADR-QD-015). A tick here would be a
 * reassurance about a check that never ran, which is worse than showing nothing.
 *
 * It reads the model's held role choice and decides nothing. Every word is today's, and every string reaches the
 * DOM as a text node.
 */
import type { ReactElement } from "react";
import type { Role } from "@qadi/core";
import { grantPath, heldIndex, heldValue, roleSummary } from "@qadi/devtools";
import type { HeldChoiceStore, ReadableStore } from "@qadi/devtools";
import { useStore } from "../Store.ts";
import type { CustomProperties } from "../Store.ts";

/** What the role viewer is drawn from. */
export interface RoleViewerProps {
  /** The roles and the one the reviewer chose, owned by the dock so that leaving the tab is not a choice (INV-QD-107). */
  readonly choice: HeldChoiceStore<Role>;
  /**
   * Parent names `resolveRoleGraph` dropped because no definition supplied them.
   *
   * Surfaced because dropping is right and doing it silently was not: a typo in one parent name produces a role
   * granting fewer permissions than its author wrote.
   */
  readonly unknownParents: ReadableStore<ReadonlyArray<string> | undefined>;
}

/** The role tree, its counts, its permissions and the cycle note, or the sentence that says where roles come from. */
export function RoleViewer({ choice, unknownParents }: RoleViewerProps): ReactElement {
  // Position is a reading of the current list, never the selection (see `HeldChoice`). A role that left the list stays shown, and says so.
  const { list: roles, choice: resolved } = useStore(choice);
  const dropped = useStore(unknownParents);
  const role = heldValue(resolved);
  const index = heldIndex(resolved);
  const evicted = resolved._tag === "Evicted";

  if (role === undefined) {
    return (
      <p className="qd-muted qd-panel-note qd-wrap" data-testid="qadi-roles-empty">
        No roles to show. A role is a value your application holds, not something the log can observe — pass one through the{" "}
        <code>catalogue</code> prop.
      </p>
    );
  }

  const summary = roleSummary(role);

  return (
    <div className="qd-roles" data-testid="qadi-roles">
      {roles.length === 1 && !evicted ? null : (
        <div className="qd-roles-chips">
          {roles.map((candidate, position) => (
            <button
              key={candidate.name}
              className={position === index ? "qd-button qd-button--on" : "qd-button"}
              type="button"
              data-testid="qadi-role-chip"
              onClick={() => choice.choose(candidate)}
            >
              {candidate.name}
            </button>
          ))}
        </div>
      )}

      {evicted ? (
        <p className="qd-muted qd-wrap" data-testid="qadi-role-evicted">
          {role.name} is no longer in the list
        </p>
      ) : null}

      <div className="qd-wrap" data-testid="qadi-role-counts">
        <strong>{role.name}</strong>
        <span className="qd-muted qd-node-after">
          {summary.ownCount} own · {summary.inheritedCount} inherited
        </span>
      </div>

      {dropped === undefined || dropped.length === 0 ? null : (
        <p className="qd-ink--error qd-wrap" data-testid="qadi-unknown-parents">
          ⚠ dropped unknown parent{dropped.length === 1 ? "" : "s"}: {dropped.join(", ")} — those roles grant less than their author wrote.
        </p>
      )}

      {/* Siblings, indented by depth: nesting one element per level overflowed on a deep catalogue. */}
      {summary.rows.map((row) => {
        const indent: CustomProperties = { "--qd-depth": String(row.depth) };
        return (
          <div
            key={row.index}
            className="qd-node qd-wrap"
            style={indent}
            data-testid="qadi-role-node"
            data-role={row.name}
            data-repeated={row.repeated}
            data-index={row.index}
          >
            <span>{row.name}</span>
            {row.own.length === 0 ? null : <span className="qd-muted qd-node-after">{row.own.length} own</span>}
            {row.repeated ? (
              // A diamond's second arm. The structure is real; the permissions under it were already counted once, and a
              // reader summing the rows would otherwise double-count. `data-first` is the row where they were.
              <span className="qd-muted qd-node-after" data-testid="qadi-role-repeated" data-first={row.first}>
                already reached above
              </span>
            ) : null}
          </div>
        );
      })}

      <div className="qd-roles-grants">
        <div className="qd-insp-heading">permissions</div>
        {summary.grants.map((grant) => (
          <div key={grant.permission} className="qd-wrap" data-testid="qadi-grant">
            <span className={grant.path.length === 1 ? "qd-ink--allow" : "qd-muted"}>{grant.permission}</span>
            <span className="qd-muted qd-node-after">{grantPath(grant)}</span>
          </div>
        ))}
      </div>

      {/* Stated rather than implied by the absence of a tick. */}
      <p className="qd-muted qd-wrap" data-testid="qadi-cycle-note">
        A by-value role cannot express a cycle, so there is no cycle check to report here. Cycles are only representable through
        name-referenced definitions, and `resolveRoleGraph` refuses those.
      </p>
    </div>
  );
}
