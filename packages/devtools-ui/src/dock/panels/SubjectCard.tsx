/**
 * The subject card and its chip editors, shared by the Simulator, the Access tab's typed-subject cards and the Sandbox tab's
 * "Type a subject" card (BEH-QD-1030, ADR-QD-248).
 *
 * Its own file so that the worded panels that draw it are held to `dock-panel-words` all the way down: the labels of an input and of a
 * chip's remove button are `dockText.fields`', and the card's heading, its id label and its fields' names arrive as props from the
 * panel that draws it, never written here (WR-B-07). Every string reaches the DOM as a text node.
 */
import { useId, useLayoutEffect, useRef, useState } from "react";
import type { ReactElement, ReactNode, RefObject } from "react";
import { dockText } from "@qadi/devtools";
import type { ChipAdded, FieldView } from "@qadi/devtools";
import { focusIn, focusWithRing } from "../../Focus.ts";

/** What a chip editor holds that the session does not: text typed and not yet committed. */
interface Buffer {
  readonly text: string;
  readonly error: string | undefined;
}

const EMPTY_BUFFER: Buffer = { text: "", error: undefined };

/**
 * The ref of a chip editor's input, scrolled back into its scroller's view when the chips change while it holds focus.
 *
 * A chip added in a narrow dock can wrap the row and move the input past its scroller's edge, and the browser does not scroll
 * a focused element that layout moved, so the viewer would type into a field they cannot see (BEH-QD-1078, R2).
 */
export const useInputInView = (chips: number): RefObject<HTMLInputElement | null> => {
  const input = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    const node = input.current;
    // Focus is read through the island's own root, where the input lives (the document's focus is the host).
    if (node !== null && focusIn(node) === node) node.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [chips]);
  return input;
};

/**
 * One field: its chips as the session read them, and a typing buffer.
 *
 * A chip is the codec text, so what is on screen is what decodes back to the element behind it; a refused
 * value is shown as the refusal, never as a lossy rendering. Committing goes through `add`, whose
 * answer (the draft moved, or the reason it did not) is all this holds on to. The Simulator's card and the
 * Access tab's typed-subject card both draw it, each handing its own commands (BEH-QD-1030).
 */
export function FieldEditor(props: {
  readonly field: FieldView;
  readonly testId: string;
  readonly add: (text: string) => ChipAdded;
  readonly remove: (index: number) => void;
}): ReactElement {
  const { field, testId, add: commit, remove } = props;
  const [buffer, setBuffer] = useState<Buffer>(EMPTY_BUFFER);
  const input = useInputInView(field.chips.length);
  const noneId = useId();

  const add = (): void => {
    const added = commit(buffer.text);
    setBuffer(added._tag === "Ok" ? EMPTY_BUFFER : { text: buffer.text, error: added.reason });
  };

  return (
    <div className="qd-sim-row" data-testid={testId}>
      <span className="qd-muted qd-small qd-sim-label">{field.label}</span>
      {field.chips.map((one, index) => (
        <span key={`${String(index)}-${one.text}`} className="qd-chip">
          {one.text}
          <button
            className="qd-chip-remove"
            type="button"
            aria-label={dockText.fields.remove(one.removeLabel)}
            onClick={() => {
              remove(index);
              // The button leaves with its chip, so focus goes to the field's input, never to nothing (ledger L-110).
              if (input.current !== null) focusWithRing(input.current);
            }}
          >
            ×
          </button>
        </span>
      ))}
      {field.emptied ? (
        <span id={noneId} className="qd-muted qd-small">
          {dockText.fields.none}
        </span>
      ) : null}
      <input
        ref={input}
        className="qd-input"
        aria-label={dockText.fields.add(field.label)}
        aria-describedby={field.emptied ? noneId : undefined}
        placeholder={field.placeholder}
        value={buffer.text}
        onChange={(event) => setBuffer({ text: event.target.value, error: undefined })}
        onKeyDown={(event) => {
          if (event.key === "Enter") add();
        }}
      />
      {buffer.error === undefined ? null : (
        <span className="qd-ink--error qd-small" data-testid={`${testId}-error`}>
          {buffer.error}
        </span>
      )}
    </div>
  );
}

/**
 * A subject card: the heading, the id the viewer edits and the subject's fields, each as the Simulator's own chip editor.
 *
 * The Simulator draws it for its one subject and the Access tab's question form for each typed subject, with that subject's
 * words, fields and commands and its own footer (`Remove subject`), so one card describes a subject in both places.
 */
export function SubjectCard<F extends FieldView>(props: {
  readonly heading: string;
  readonly idLabel: string;
  readonly idValue: string;
  readonly idInputId: string;
  readonly idTestId: string;
  readonly onRename: (id: string) => void;
  readonly fields: ReadonlyArray<F>;
  readonly testId: string;
  readonly fieldTestId: (field: F["key"]) => string;
  readonly add: (field: F["key"], text: string) => ChipAdded;
  readonly remove: (field: F["key"], index: number) => void;
  readonly children?: ReactNode;
}): ReactElement {
  const { heading, idLabel, idValue, idInputId, idTestId, onRename, fields, testId, fieldTestId, add, remove, children } = props;
  return (
    <section className="qd-insp-panel" data-testid={testId}>
      <div className="qd-insp-heading">{heading}</div>
      <div className="qd-sim-row">
        <label className="qd-muted qd-small qd-sim-label" htmlFor={idInputId}>
          {idLabel}
        </label>
        <input id={idInputId} className="qd-input" value={idValue} data-testid={idTestId} onChange={(event) => onRename(event.target.value)} />
        {children}
      </div>
      {fields.map((field) => (
        <FieldEditor
          key={field.key}
          field={field}
          testId={fieldTestId(field.key)}
          add={(text) => add(field.key, text)}
          remove={(index) => remove(field.key, index)}
        />
      ))}
    </section>
  );
}
