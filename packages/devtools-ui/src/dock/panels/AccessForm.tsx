/**
 * The Access tab's question form (ADR-QD-248, BEH-QD-1030): one form for the policy, the candidates, the actions and the
 * resources, drawn while the disclosure is open.
 *
 * It paints `accessLayout`'s `FormView` and forwards each edit as the next draft `setQuestion` takes, built by the pure
 * commands of `state/AccessView.ts`; nothing here words, counts or decides (INV-QD-478), and every string is the model's, a
 * catalogue's name or a subject's own id. What the form holds itself is each chip editor's uncommitted typing. A press that
 * removes the control that held focus hands focus to the tabpanel, the dock's general rule (UI-SPEC Focus and Keyboard).
 */
import { useState } from "react";
import type { ReactElement } from "react";
import type { AuthSubject } from "@qadi/core";
import {
  addAction,
  addResource,
  addTypedSubject,
  blankSubject,
  choosePolicy,
  removeAction,
  removeResource,
  removeTypedSubject,
  renameTypedSubject,
  toggleCandidate,
} from "../../state/AccessView.ts";
import type { ChipsView, FormView, MatrixDraft, MatrixSnapshot } from "../../state/AccessView.ts";

/** What the form is drawn from, and the commands it forwards. */
export interface AccessFormProps {
  readonly id: string;
  readonly form: FormView;
  readonly snapshot: MatrixSnapshot;
  readonly ask: (next: MatrixDraft) => void;
  /** The subject the Simulator's form describes now, read when its button is pressed. */
  readonly simulatorSubject: () => AuthSubject;
  /** Asks for the tabpanel's focus, after a press removed the control that held it. */
  readonly focusPanel: () => void;
}

/** One list of typed words: its chips, each with a remove button, and an input that adds on Enter. */
function Chips(props: {
  readonly view: ChipsView;
  readonly testId: string;
  readonly onAdd: (text: string) => void;
  readonly onRemove: (index: number, pressed: HTMLElement) => void;
}): ReactElement {
  const { view, testId, onAdd, onRemove } = props;
  const [text, setText] = useState("");
  return (
    <div className="qd-sim-row" data-testid={testId}>
      <span className="qd-muted qd-small qd-sim-label">{view.label}</span>
      {view.chips.map((chip, index) => (
        <span key={`${String(index)}-${chip.text}`} className="qd-chip">
          <code>{chip.text}</code>
          <button className="qd-chip-remove" type="button" aria-label={chip.remove} onClick={(event) => onRemove(index, event.currentTarget)}>
            ×
          </button>
        </span>
      ))}
      <input
        className="qd-input"
        aria-label={view.add}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          onAdd(text);
          setText("");
        }}
      />
    </div>
  );
}

export function AccessForm({ id, form, snapshot, ask, simulatorSubject, focusPanel }: AccessFormProps): ReactElement {
  const { draft } = snapshot;
  const { candidates } = form;
  // The pressed button is gone once the draft moves, so it is asked first: only a button that held the dock's focus hands it on.
  const removing = (next: MatrixDraft, pressed: HTMLElement): void => {
    const root = pressed.getRootNode();
    const held = root instanceof ShadowRoot && root.activeElement === pressed;
    ask(next);
    if (held) focusPanel();
  };
  return (
    <section id={id} className="qd-insp-panel qd-access-form" data-testid="qadi-access-form">
      <div className="qd-sim-row">
        <label className="qd-access-field">
          <span className="qd-muted qd-small">{form.policy.label}</span>
          <select
            className="qd-input"
            value={form.policy.selected ?? ""}
            data-testid="qadi-access-policy"
            onChange={(event) => ask(choosePolicy(draft, snapshot.form, event.target.value))}
          >
            {form.policy.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.text}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="qd-insp-heading">{candidates.heading}</div>
      <div className="qd-sim-row" role="group" aria-label={candidates.rolesGroup} data-testid="qadi-access-roles">
        <span className="qd-muted qd-small qd-sim-label">{candidates.rolesGroup}</span>
        {candidates.roles.map((role) => (
          <button
            key={role.key}
            className={role.on ? "qd-button qd-button--on" : "qd-button"}
            type="button"
            aria-pressed={role.on}
            onClick={() => ask(toggleCandidate(draft, role.key))}
          >
            {role.text}
          </button>
        ))}
      </div>

      <div className="qd-sim-row" data-testid="qadi-access-typed">
        <span className="qd-muted qd-small qd-sim-label">{candidates.typed.heading}</span>
        <button className="qd-button" type="button" onClick={() => ask(addTypedSubject(draft, blankSubject(draft)))}>
          {candidates.typed.add}
        </button>
        <button className="qd-button" type="button" onClick={() => ask(addTypedSubject(draft, simulatorSubject()))}>
          {candidates.typed.addSimulator}
        </button>
      </div>
      {candidates.typed.subjects.map((subject, index) => (
        // A typed subject is its place in the list: two may share an id, and the id is what the viewer edits.
        <section key={index} className="qd-insp-panel" data-testid="qadi-access-subject">
          <div className="qd-insp-heading">{candidates.typed.cardHeading}</div>
          <div className="qd-sim-row">
            <label className="qd-access-field">
              <span className="qd-muted qd-small">{candidates.typed.idLabel}</span>
              <input
                className="qd-input"
                value={subject.id}
                onChange={(event) => ask(renameTypedSubject(draft, index, event.target.value))}
              />
            </label>
            <button className="qd-button" type="button" onClick={(event) => removing(removeTypedSubject(draft, index), event.currentTarget)}>
              {candidates.typed.remove}
            </button>
          </div>
        </section>
      ))}

      <Chips
        view={form.actions}
        testId="qadi-access-actions"
        onAdd={(text) => ask(addAction(draft, text))}
        onRemove={(index, pressed) => removing(removeAction(draft, index), pressed)}
      />
      <Chips
        view={form.resources}
        testId="qadi-access-resources"
        onAdd={(text) => ask(addResource(draft, text))}
        onRemove={(index, pressed) => removing(removeResource(draft, index), pressed)}
      />
    </section>
  );
}
