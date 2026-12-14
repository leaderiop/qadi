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
 * It reads the model's held role choice and decides nothing. Every word is the former `DevtoolsDock`'s, kept, and every string reaches the
 * DOM as a text node.
 */
import type { ReactElement } from "react";
import type { Role } from "@qadi/core";
import { grantPath, heldIndex, heldValue, roleSummary } from "@qadi/devtools";
import type { Coverage, HeldChoiceStore, ReadableStore } from "@qadi/devtools";
import { neverAskedView } from "../../state/CoverageView.ts";
import type { NeverAskedView } from "../../state/CoverageView.ts";
import { droppedParentsText } from "../../state/Words.ts";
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
  /** The recorded window's coverage, which the Never asked section is read from (ADR-QD-247). */
  readonly coverage: ReadableStore<Coverage>;
}

/**
 * What no decision of this session asked, after the permissions block: the declared permissions and roles that no
 * reached leaf named. It renders whenever the Roles tab does, and an empty or absent case says so in a sentence, never
 * a blank. Its words say `this session`, and its lead that what was not asked here may still be used elsewhere
 * (INV-QD-496); every key is a text node in a `<code>` element.
 */
function NeverAsked({ view }: { readonly view: NeverAskedView }): ReactElement {
  return (
    <section className="qd-never-asked" data-testid="qadi-never-asked" aria-label={view.heading}>
      <div className="qd-insp-heading">{view.heading}</div>
      {view.lead === undefined ? null : (
        <p className="qd-muted qd-wrap" data-testid="qadi-never-asked-lead">
          {view.lead}
        </p>
      )}
      {view.sentence === undefined ? null : (
        <p className="qd-muted qd-wrap" data-testid="qadi-never-asked-sentence">
          {view.sentence}
        </p>
      )}
      {view.lists.map((list) => (
        <div key={list.id} data-testid={`qadi-never-asked-${list.id}`}>
          <div className="qd-small qd-wrap" data-testid={`qadi-never-asked-${list.id}-heading`}>
            {list.heading}
          </div>
          <ul>
            {list.items.map(({ key, note }) => (
              <li key={key} className="qd-wrap">
                <code>{key}</code>
                {note === undefined ? null : <span className="qd-muted qd-node-after">{note}</span>}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {view.lines.map((line) => (
        <p key={line.id} className={line.warn ? "qd-ink--error qd-wrap" : "qd-muted qd-wrap"} data-testid={`qadi-never-asked-${line.id}`}>
          {line.text}
        </p>
      ))}
    </section>
  );
}

/** The role tree, its counts, its permissions and the cycle note, or the sentence that says where roles come from. */
export function RoleViewer({ choice, unknownParents, coverage }: RoleViewerProps): ReactElement {
  // Position is a reading of the current list, never the selection (see `HeldChoice`). A role that left the list stays shown, and says so.
  const { list: roles, choice: resolved } = useStore(choice);
  const dropped = useStore(unknownParents);
  const counted = useStore(coverage);
  const never = neverAskedView(counted, roles);
  const role = heldValue(resolved);
  const index = heldIndex(resolved);
  const evicted = resolved._tag === "Evicted";

  if (role === undefined) {
    return (
      <div className="qd-roles">
        <p className="qd-muted qd-panel-note qd-wrap" data-testid="qadi-roles-empty">
          No roles to show. A role is a value your application holds, not something the log can observe — pass one through the{" "}
          <code>catalogue</code> prop.
        </p>
        <NeverAsked view={never} />
      </div>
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
              aria-pressed={position === index}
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
          {droppedParentsText(dropped)}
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

      <NeverAsked view={never} />

      {/* Stated rather than implied by the absence of a tick. */}
      <p className="qd-muted qd-wrap" data-testid="qadi-cycle-note">
        A by-value role cannot express a cycle, so there is no cycle check to report here. Cycles are only representable through
        name-referenced definitions, and `resolveRoleGraph` refuses those.
      </p>
    </div>
  );
}
