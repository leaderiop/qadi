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
import type { MatrixSession, TimelineStore } from "@qadi/devtools";
import {
  addAction,
  addObserved,
  addResource,
  addTypedSubject,
  blankSubject,
  choosePolicy,
  removeAction,
  removeResource,
  observedView,
  removeTypedSubject,
  renameTypedSubject,
  toggleCandidate,
  toggleDirectory,
} from "../../state/AccessView.ts";
import type { ChipsView, DirectoryView, FormView, MatrixDraft, MatrixSnapshot } from "../../state/AccessView.ts";
import { useStore } from "../Store.ts";
import { SubjectCard, useInputInView } from "./SubjectCard.tsx";

/** What the form is drawn from, and the commands it forwards. */
export interface AccessFormProps {
  readonly id: string;
  readonly form: FormView;
  readonly snapshot: MatrixSnapshot;
  readonly ask: (next: MatrixDraft) => void;
  /** The session's commands the form forwards beside the draft: a typed subject's chips, the directory read and the log's resources. */
  readonly session: Pick<MatrixSession, "addSubjectChip" | "removeSubjectChip" | "loadDirectory" | "observed">;
  /** The log the observed resources are read from: the form re-reads them when it moves. */
  readonly timeline: Pick<TimelineStore, "subscribe" | "getSnapshot">;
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
  const input = useInputInView(view.chips.length);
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
        ref={input}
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

/** The directory control: the toggle that includes the loaded subjects, the button that reads the directory, and what the read said. */
function Directory(props: {
  readonly view: DirectoryView;
  readonly onToggle: () => void;
  readonly onLoad: () => void;
}): ReactElement {
  const { view, onToggle, onLoad } = props;
  return (
    <section className="qd-sim-row" aria-label={view.heading} data-testid="qadi-access-directory">
      <span className="qd-muted qd-small qd-sim-label">{view.heading}</span>
      {view.toggle === undefined ? null : (
        <button className={view.toggle.on ? "qd-button qd-button--on" : "qd-button"} type="button" aria-pressed={view.toggle.on} data-testid="qadi-access-directory-toggle" onClick={onToggle}>
          {view.toggle.text}
        </button>
      )}
      {view.load === undefined ? null : (
        <button
          className="qd-button"
          type="button"
          aria-disabled={view.load.busy ? true : undefined}
          data-testid="qadi-access-directory-load"
          onClick={() => {
            if (!view.load?.busy) onLoad();
          }}
        >
          {view.load.text}
        </button>
      )}
      <span className={view.sentence.warn ? "qd-ink--error qd-access-directory-sentence" : "qd-muted qd-access-directory-sentence"} data-testid="qadi-access-directory-sentence">
        {view.sentence.text}
      </span>
    </section>
  );
}

export function AccessForm({ id, form, snapshot, ask, session, timeline, simulatorSubject, focusPanel }: AccessFormProps): ReactElement {
  // The log moves on its own; the form reads the resources it has named each time it does, and nothing else of the form re-lays-out.
  useStore(timeline);
  const seen = session.observed();
  const observed = observedView(seen);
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
        <SubjectCard
          key={index}
          heading={candidates.typed.cardHeading}
          idLabel={candidates.typed.idLabel}
          idValue={subject.id}
          idInputId={`${id}-subject-${String(index)}`}
          idTestId="qadi-access-subject-id"
          onRename={(next) => ask(renameTypedSubject(draft, index, next))}
          fields={subject.fields}
          testId="qadi-access-subject"
          fieldTestId={(field) => `qadi-access-subject-${field}`}
          add={(field, text) => session.addSubjectChip(index, field, text)}
          remove={(field, chip) => session.removeSubjectChip(index, field, chip)}
        >
          <button className="qd-button" type="button" onClick={(event) => removing(removeTypedSubject(draft, index), event.currentTarget)}>
            {candidates.typed.remove}
          </button>
        </SubjectCard>
      ))}

      {candidates.directory === undefined ? null : (
        <Directory view={candidates.directory} onToggle={() => ask(toggleDirectory(draft))} onLoad={session.loadDirectory} />
      )}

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
      <div className="qd-sim-row" data-testid="qadi-access-observed">
        <label className="qd-access-field">
          <span className="qd-muted qd-small">{observed.label}</span>
          <select
            className="qd-input"
            value=""
            data-testid="qadi-access-observed-select"
            onChange={(event) => ask(addObserved(draft, seen, event.target.value))}
          >
            <option value="" />
            {observed.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.text}
              </option>
            ))}
          </select>
        </label>
        {observed.none === undefined ? null : <span className="qd-muted qd-small">{observed.none}</span>}
        {observed.omitted === undefined ? null : <span className="qd-muted qd-small">{observed.omitted}</span>}
      </div>
    </section>
  );
}
