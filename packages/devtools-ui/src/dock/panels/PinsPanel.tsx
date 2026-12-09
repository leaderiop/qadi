/**
 * The Pins tab (ADR-QD-247, DVPOL-01): the model's pins as cards, the tally above them, and the commands over them.
 *
 * It paints `pinsView`'s layout of the model's `pins` store and forwards commands (`expect`, `rename`, `unpin`, `open`,
 * `clearStored`): every sentence, count and tone is `state/PinsView.ts`', `pinsText`'s or `dockText.pins`', and
 * nothing here counts, ranks, words or filters. A control that cannot act is `aria-disabled` and described by the
 * reason the layout gives it, and does nothing when pressed. A command's result is spoken once, in the dock's polite
 * region; an expectation set and a badge change are not, because `aria-pressed` and the tally are visible.
 *
 * What the panel holds itself is `PinsViewState`: which card is being renamed and the text typed so far, whether
 * a clear is being confirmed, and which export block is open (one at a time, under its card or under the header).
 * Focus is moved only where a control it pressed is gone or the mode it opened asks for it: to the label input a rename
 * opens (its text selected) and back to `Rename pin` when it ends, to the card that took a removed one's place, to the
 * tabpanel, to `Keep stored pins` when a clear is asked and back to `Clear stored pins` when it is kept, or back to the
 * button that opened an export block it hid. Every string reaches the DOM as a text node.
 */
import { Fragment, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { ExportSource, pinsText } from "@qadi/devtools";
import type { DockModel, PinRow } from "@qadi/devtools";
import { noPinsView, pinsView, refusalAnnouncement, renameAnnouncement } from "../../state/PinsView.ts";
import type { ClearView, CodeParts, ControlView, PinCardView, PinPartView, PinTone, PinsViewState } from "../../state/PinsView.ts";
import { leftOutLine, pinVerdictWord } from "../../state/TestExportSession.ts";
import type { TestExportSession } from "../../state/TestExportSession.ts";
import { focusWithRing } from "../Focus.ts";
import { useStore } from "../Store.ts";
import { TestExportPanel } from "./TestExportPanel.tsx";

/** What the Pins tab is drawn from. */
export interface PinsPanelProps {
  readonly model: DockModel;
  /** The dock's minted panel id, which the ids of the lines a control is described by derive from. */
  readonly idBase: string;
  /** Says a command's result in the dock's polite region. */
  readonly announce: (text: string) => void;
  /** Focuses the tabpanel, after a command moved the dock to another tab. */
  readonly focusPanel: () => void;
  /** Runs the export blocks. */
  readonly exporter: TestExportSession;
}

const TAG_CLASS: Readonly<Record<PinTone, string>> = {
  allow: "qd-verdict qd-verdict--allow",
  deny: "qd-verdict qd-verdict--deny",
  error: "qd-verdict qd-verdict--error",
  none: "qd-verdict qd-verdict--none",
  muted: "qd-tag--muted",
};

/** A button that cannot act is `aria-disabled` and described by its reason, which stays visible beside it. */
function Control(props: {
  readonly control: ControlView;
  readonly reasonId: string;
  readonly onPress: () => void;
  readonly className?: string;
  readonly testId?: string;
  readonly buttonRef?: (node: HTMLButtonElement | null) => void;
}): ReactElement {
  const { control, reasonId, onPress, className, testId, buttonRef } = props;
  const disabled = control.reason !== undefined;
  return (
    <>
      <button
        className={className === undefined ? "qd-button" : `qd-button ${className}`}
        type="button"
        aria-disabled={disabled ? true : undefined}
        aria-describedby={disabled ? reasonId : undefined}
        data-testid={testId}
        ref={buttonRef}
        onClick={() => {
          if (!disabled) onPress();
        }}
      >
        {control.text}
      </button>
      {control.reason === undefined ? null : (
        <span className="qd-muted" id={reasonId}>
          {control.reason}
        </span>
      )}
    </>
  );
}

/** What an export left out of the suite, in the sticky header beside the button that made it. */
function LeftOut({ line }: { readonly line: string | undefined }): ReactElement | null {
  return line === undefined ? null : (
    <span className="qd-muted" data-testid="qadi-pins-left-out">
      {line}
    </span>
  );
}

/** A line that names fields: each name in `<code>`, the words around them as the text function states them. */
function CodeLine({ parts }: { readonly parts: CodeParts }): ReactElement {
  return (
    <>
      {`${parts.lead} `}
      {parts.names.map((name, index) => (
        <Fragment key={name}>
          {index === 0 ? null : parts.separator}
          <code>{name}</code>
        </Fragment>
      ))}
      {`. ${parts.tail}`}
    </>
  );
}

function Part({ part }: { readonly part: PinPartView }): ReactElement {
  return (
    <>
      <span className={`qd-tag ${TAG_CLASS[part.tag.tone]}`}>{part.tag.text}</span>
      {part.mark === undefined ? null : <span className={part.mark.fail ? "qd-ink--error qd-strong" : "qd-ink--allow qd-strong"}>{part.mark.text}</span>}
    </>
  );
}

function Clear(props: {
  readonly clear: ClearView;
  readonly onAsk: () => void;
  readonly onKeep: () => void;
  readonly onConfirm: () => void;
  readonly target: (key: string) => (node: HTMLButtonElement | null) => void;
}): ReactElement {
  const { clear, onAsk, onKeep, onConfirm, target } = props;
  if (!clear.confirming) {
    return (
      <button className="qd-button" type="button" ref={target("clear")} onClick={onAsk}>
        {clear.button}
      </button>
    );
  }
  return (
    <>
      <p className="qd-stop-text">{clear.sentence}</p>
      <div className="qd-sim-row">
        <button className="qd-button qd-button--destructive" type="button" onClick={onConfirm}>
          {clear.confirm}
        </button>
        <button className="qd-button" type="button" ref={target("keep-stored")} onClick={onKeep}>
          {clear.keep}
        </button>
      </div>
    </>
  );
}

interface CardProps {
  readonly card: PinCardView;
  readonly idBase: string;
  readonly node: (node: HTMLElement | null) => void;
  readonly onExpect: (value: "Allow" | "Deny" | undefined) => void;
  readonly onOpen: () => void;
  readonly onRemove: () => void;
  readonly onStartRename: () => void;
  readonly onType: (text: string) => void;
  readonly onSave: () => void;
  readonly onKeep: () => void;
  readonly onExport: () => void;
  readonly opener: (node: HTMLButtonElement | null) => void;
  /** Hands the card's rename input and its `Rename pin` button to the panel, which returns focus to them. */
  readonly target: (key: string) => (node: HTMLButtonElement | HTMLInputElement | null) => void;
  /** The pin's export block, when open: drawn after the actions row. */
  readonly exportBlock: ReactNode;
}

function Card(props: CardProps): ReactElement {
  const { card, idBase, node, onExpect, onOpen, onRemove, onStartRename, onType, onSave, onKeep, onExport, opener, target, exportBlock } = props;
  const { renaming, draft } = card;
  return (
    <li
      className={card.failEdge ? "qd-insp-panel qd-pin qd-pin--fail" : "qd-insp-panel qd-pin"}
      data-testid="qadi-pin"
      tabIndex={-1}
      ref={node}
    >
      {renaming === undefined ? (
        <div className="qd-strong">{card.label}</div>
      ) : (
        <div className="qd-sim-row">
          <input
            className="qd-input"
            type="text"
            aria-label={renaming.label}
            value={renaming.draft}
            ref={target(`label-${String(card.id)}`)}
            onChange={(event) => onType(event.target.value)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === "Enter") {
                event.preventDefault();
                if (renaming.save.reason === undefined) onSave();
              } else if (event.key === "Escape") {
                event.preventDefault();
                onKeep();
              }
            }}
          />
          <Control control={renaming.save} reasonId={`${idBase}-pin-${card.id}-save`} onPress={onSave} />
          <button className="qd-button" type="button" onClick={onKeep}>
            {renaming.keep}
          </button>
        </div>
      )}
      <div className="qd-muted">{card.policy}</div>
      <div className="qd-muted">{card.origin}</div>
      <div className="qd-pin-badges">
        <span className="qd-segment" role="group" aria-label={card.expectation.group}>
          {card.expectation.options.map((option) => (
            <button key={option.text} className="qd-button" type="button" aria-pressed={option.pressed} onClick={() => onExpect(option.value)}>
              {option.text}
            </button>
          ))}
        </span>
        <Part part={card.part} />
        {draft === undefined ? null : (
          <>
            <span className="qd-tag qd-tag--muted">{draft.tag}</span>
            <Part part={draft.part} />
          </>
        )}
      </div>
      {card.lines.map((line, index) => (
        <div key={index} className={line.tone === "warn" ? "qd-ink--error" : "qd-muted"}>
          {line.code === undefined ? line.text : <CodeLine parts={line.code} />}
        </div>
      ))}
      <div className="qd-sim-row">
        <button className="qd-button" type="button" onClick={onOpen}>
          {card.actions.open}
        </button>
        <Control control={card.actions.copy} reasonId={`${idBase}-pin-${card.id}-copy`} onPress={onExport} testId="qadi-pin-copy" buttonRef={opener} />
        <button className="qd-button" type="button" ref={target(`rename-${String(card.id)}`)} onClick={onStartRename}>
          {card.actions.rename}
        </button>
        <button className="qd-button" type="button" onClick={onRemove}>
          {card.actions.remove}
        </button>
      </div>
      {exportBlock}
    </li>
  );
}

/** One pin's export block, its source held by the pin so a re-render asks for the export once. */
function PinBlock(props: {
  readonly row: PinRow;
  readonly exporter: TestExportSession;
  readonly announce: (text: string) => void;
  readonly onHide: () => void;
}): ReactElement {
  const { row, exporter, announce, onHide } = props;
  const source = useMemo(() => ExportSource.Pin({ pin: row.pin }), [row.pin]);
  return <TestExportPanel session={exporter} source={source} verdict={pinVerdictWord(row.pin, row.badge)} announce={announce} onHide={onHide} bounded />;
}

/** The button an export block was opened from, by the block it opens: `suite`, or `pin-<id>`. */
const openerKey = (open: { readonly _tag: "Pin"; readonly id: number } | { readonly _tag: "Suite" }): string => (open._tag === "Suite" ? "suite" : `pin-${String(open.id)}`);

export function PinsPanel({ model, idBase, announce, focusPanel, exporter }: PinsPanelProps): ReactElement {
  const snapshot = useStore(model.pins);
  const held = useStore(exporter.state);
  const [view, setView] = useState<PinsViewState>(noPinsView);
  const layout = pinsView(snapshot, snapshot.mode, view);
  const tallyId = `${idBase}-pins-tally`;
  const suite = useMemo(() => ExportSource.Pins({ pins: snapshot.rows.map(({ pin }) => pin) }), [snapshot.rows]);
  // The controls a command hands focus to, by key: the buttons an export block opens from (so `Hide test` can hand focus
  // back to the one that opened it), the clear and keep buttons, and a card's rename input and `Rename pin` button.
  const targets = useRef(new Map<string, HTMLElement>());
  const target =
    <E extends HTMLElement>(key: string) =>
    (node: E | null) => {
      if (node === null) targets.current.delete(key);
      else targets.current.set(key, node);
    };
  const opener = target<HTMLButtonElement>;

  // The nodes a command may hand focus to, and the one it asked for: served after the commit that drew it.
  const nodes = useRef(new Map<number, HTMLElement>());
  const focusAfter = useRef<{ readonly card: number } | { readonly keep: true } | { readonly target: string; readonly select?: true } | undefined>(undefined);
  useLayoutEffect(() => {
    const wanted = focusAfter.current;
    focusAfter.current = undefined;
    if (wanted === undefined) return;
    if ("keep" in wanted) focusPanel();
    else if ("target" in wanted) {
      const node = targets.current.get(wanted.target);
      if (node === undefined) focusPanel();
      else {
        focusWithRing(node);
        if (wanted.select === true && node instanceof HTMLInputElement) node.select();
      }
    } else {
      const node = nodes.current.get(wanted.card);
      if (node !== undefined) focusWithRing(node);
      else focusPanel();
    }
  });

  const startRename = (card: PinCardView): void => {
    focusAfter.current = { target: `label-${String(card.id)}`, select: true };
    setView({ ...view, renaming: { id: card.id, draft: card.label } });
  };
  const remove = (card: PinCardView): void => {
    const at = layout.cards.findIndex(({ id }) => id === card.id);
    const next = layout.cards[at + 1] ?? layout.cards[at - 1];
    model.pins.unpin(card.id);
    if (view.open?._tag === "Pin" && view.open.id === card.id) setView({ ...view, open: undefined });
    announce(pinsText.announce.removed(card.label));
    focusAfter.current = next === undefined ? { keep: true } : { card: next.id };
  };
  const save = (card: PinCardView): void => {
    const draft = view.renaming?.draft;
    if (draft === undefined) return;
    const said = renameAnnouncement(model.pins.rename(card.id, draft));
    if (said !== undefined) announce(said);
    focusAfter.current = { target: `rename-${String(card.id)}` };
    setView({ ...view, renaming: undefined });
  };
  const keep = (card: PinCardView): void => {
    focusAfter.current = { target: `rename-${String(card.id)}` };
    setView({ ...view, renaming: undefined });
  };
  // An expectation set is not announced (`aria-pressed` and the tally say it), but a write the store refused is.
  const expect = (card: PinCardView, value: "Allow" | "Deny" | undefined): void => {
    const refused = refusalAnnouncement(model.pins.expect(card.id, value));
    if (refused !== undefined) announce(refused);
  };
  // Opening a block closes the one that was open; the pressed button keeps focus, and the block follows it in the DOM.
  const showExport = (open: NonNullable<PinsViewState["open"]>): void => setView({ ...view, open });
  const hideExport = (open: NonNullable<PinsViewState["open"]>): void => {
    focusAfter.current = { target: openerKey(open) };
    setView({ ...view, open: undefined });
  };
  const open = (card: PinCardView): void => {
    if (!model.pins.open(card.id)) return;
    model.dock.setTab("simulator");
    focusPanel();
  };

  const exportBlockOf = (card: PinCardView): ReactNode => {
    const row = card.exporting ? snapshot.rows.find(({ pin }) => pin.id === card.id) : undefined;
    return row === undefined ? null : <PinBlock row={row} exporter={exporter} announce={announce} onHide={() => hideExport({ _tag: "Pin", id: card.id })} />;
  };

  return (
    <div className="qd-pins" data-testid="qadi-pins">
      {layout.refusal === undefined ? null : (
        <section className="qd-stop" role="region" aria-label={layout.refusal.title} data-testid="qadi-pins-refusal">
          <div className="qd-card-title">{layout.refusal.title}</div>
          <p className="qd-stop-text">{layout.refusal.body}</p>
          <p className="qd-muted qd-stop-text">{layout.refusal.fix}</p>
          <Clear
            clear={layout.refusal.clear}
            target={target}
            onAsk={() => {
              focusAfter.current = { target: "keep-stored" };
              setView({ ...view, clearing: true });
            }}
            onKeep={() => {
              focusAfter.current = { target: "clear" };
              setView({ ...view, clearing: false });
            }}
            onConfirm={() => {
              model.pins.clearStored();
              announce(pinsText.announce.cleared());
              focusAfter.current = { keep: true };
              setView({ ...view, clearing: false });
            }}
          />
        </section>
      )}
      {layout.blocked === undefined ? null : (
        <p className="qd-notice" data-testid="qadi-pins-blocked">
          {layout.blocked}
        </p>
      )}
      {layout.header === undefined ? null : (
        <div className="qd-pins-header">
          <div className="qd-card-title qd-pins-tally" id={tallyId}>
            {layout.header.tally}
          </div>
          <Control
            control={layout.header.export}
            reasonId={`${idBase}-pins-export`}
            onPress={() => showExport({ _tag: "Suite" })}
            testId="qadi-pins-export"
            buttonRef={opener("suite")}
          />
          {layout.header.exporting && <LeftOut line={leftOutLine(held, suite)} />}
          {layout.header.draftTally === undefined ? null : <div className="qd-muted qd-pins-draft-tally">{layout.header.draftTally}</div>}
        </div>
      )}
      {layout.header?.exporting === true && (
        <TestExportPanel
          session={exporter}
          source={suite}
          verdict={undefined}
          announce={announce}
          onHide={() => hideExport({ _tag: "Suite" })}
          bounded
        />
      )}
      {layout.empty === undefined ? null : (
        <section className="qd-card qd-card--empty">
          <div className="qd-card-title">{layout.empty.title}</div>
          <p className="qd-card-body">{layout.empty.body}</p>
          <p className="qd-card-fix">{layout.empty.fix}</p>
        </section>
      )}
      {layout.cards.length === 0 ? null : (
        <ul className="qd-pins-list" aria-labelledby={tallyId}>
          {layout.cards.map((card) => (
            <Card
              key={card.id}
              card={card}
              idBase={idBase}
              node={(node) => {
                if (node === null) nodes.current.delete(card.id);
                else nodes.current.set(card.id, node);
              }}
              onExpect={(value) => expect(card, value)}
              onOpen={() => open(card)}
              onRemove={() => remove(card)}
              onStartRename={() => startRename(card)}
              onType={(text) => setView({ ...view, renaming: { id: card.id, draft: text } })}
              onSave={() => save(card)}
              onKeep={() => keep(card)}
              onExport={() => showExport({ _tag: "Pin", id: card.id })}
              opener={opener(openerKey({ _tag: "Pin", id: card.id }))}
              target={target}
              exportBlock={exportBlockOf(card)}
            />
          ))}
        </ul>
      )}
      <p className="qd-muted qd-pins-note">{layout.note}</p>
    </div>
  );
}
