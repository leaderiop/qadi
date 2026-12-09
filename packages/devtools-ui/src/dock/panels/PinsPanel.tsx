/**
 * The Pins tab (ADR-QD-247, DVPOL-01): the model's pins as cards, the tally above them, and the commands over them.
 *
 * It paints `pinsView`'s layout of the model's `pins` store and forwards commands (`expect`, `rename`, `unpin`, `open`,
 * `clearStored`): every sentence, count and tone is `state/PinsView.ts`', `pinsText`'s or `dockText.pins`', and
 * nothing here counts, ranks, words or filters. A control that cannot act is `aria-disabled` and described by the
 * reason the layout gives it, and does nothing when pressed. A command's result is spoken once, in the dock's polite
 * region; an expectation set and a badge change are not, because `aria-pressed` and the tally are visible.
 *
 * What the panel holds itself is `PinsViewState`: which card is being renamed and the text typed so far, and whether
 * a clear is being confirmed. Focus is moved only where a control it pressed is gone: to the renamed card, to the
 * card that took a removed one's place, or to the tabpanel. Every string reaches the DOM as a text node.
 */
import { useLayoutEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import { pinsText } from "@qadi/devtools";
import type { DockModel } from "@qadi/devtools";
import { noPinsView, pinsView, refusalAnnouncement, renameAnnouncement } from "../../state/PinsView.ts";
import type { ClearView, ControlView, PinCardView, PinPartView, PinTone, PinsViewState } from "../../state/PinsView.ts";
import { focusWithRing } from "../Focus.ts";
import { useStore } from "../Store.ts";

/** What the Pins tab is drawn from. */
export interface PinsPanelProps {
  readonly model: DockModel;
  /** The dock's minted panel id, which the ids of the lines a control is described by derive from. */
  readonly idBase: string;
  /** Says a command's result in the dock's polite region. */
  readonly announce: (text: string) => void;
  /** Focuses the tabpanel, after a command moved the dock to another tab. */
  readonly focusPanel: () => void;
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
}): ReactElement {
  const { control, reasonId, onPress, className } = props;
  const disabled = control.reason !== undefined;
  return (
    <>
      <button
        className={className === undefined ? "qd-button" : `qd-button ${className}`}
        type="button"
        aria-disabled={disabled ? true : undefined}
        aria-describedby={disabled ? reasonId : undefined}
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

function Part({ part }: { readonly part: PinPartView }): ReactElement {
  return (
    <>
      <span className={`qd-tag ${TAG_CLASS[part.tag.tone]}`}>{part.tag.text}</span>
      {part.mark === undefined ? null : <span className={part.mark.fail ? "qd-ink--error qd-strong" : "qd-ink--allow qd-strong"}>{part.mark.text}</span>}
    </>
  );
}

function Clear(props: { readonly clear: ClearView; readonly onAsk: () => void; readonly onKeep: () => void; readonly onConfirm: () => void }): ReactElement {
  const { clear, onAsk, onKeep, onConfirm } = props;
  if (!clear.confirming) {
    return (
      <button className="qd-button" type="button" onClick={onAsk}>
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
        <button className="qd-button" type="button" onClick={onKeep}>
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
}

function Card(props: CardProps): ReactElement {
  const { card, idBase, node, onExpect, onOpen, onRemove, onStartRename, onType, onSave, onKeep } = props;
  const { renaming, draft } = card;
  return (
    <li
      className={card.failEdge ? "qd-insp-panel qd-pin qd-pin--fail" : "qd-insp-panel qd-pin"}
      data-testid="qadi-pin"
      tabIndex={-1}
      ref={node}
    >
      {renaming === undefined ? (
        <div className="qd-strong qd-pin-label">{card.label}</div>
      ) : (
        <div className="qd-sim-row">
          <input
            className="qd-input"
            type="text"
            aria-label={renaming.label}
            value={renaming.draft}
            onChange={(event) => onType(event.target.value)}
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
          {line.text}
        </div>
      ))}
      <div className="qd-sim-row">
        <button className="qd-button" type="button" onClick={onOpen}>
          {card.actions.open}
        </button>
        {/* The export block of a pin is the next plan's: until it lands the button of a resolved pin has no block to open. */}
        <Control control={card.actions.copy} reasonId={`${idBase}-pin-${card.id}-copy`} onPress={() => undefined} />
        <button className="qd-button" type="button" onClick={onStartRename}>
          {card.actions.rename}
        </button>
        <button className="qd-button" type="button" onClick={onRemove}>
          {card.actions.remove}
        </button>
      </div>
    </li>
  );
}

export function PinsPanel({ model, idBase, announce, focusPanel }: PinsPanelProps): ReactElement {
  const snapshot = useStore(model.pins);
  const [view, setView] = useState<PinsViewState>(noPinsView);
  const layout = pinsView(snapshot, snapshot.mode, view);
  const tallyId = `${idBase}-pins-tally`;

  // The nodes a command may hand focus to, and the one it asked for: served after the commit that drew it.
  const nodes = useRef(new Map<number, HTMLElement>());
  const focusAfter = useRef<{ readonly card: number } | { readonly keep: true } | undefined>(undefined);
  useLayoutEffect(() => {
    const wanted = focusAfter.current;
    focusAfter.current = undefined;
    if (wanted === undefined) return;
    if ("keep" in wanted) focusPanel();
    else {
      const target = nodes.current.get(wanted.card);
      if (target !== undefined) focusWithRing(target);
      else focusPanel();
    }
  });

  const startRename = (card: PinCardView): void => setView({ ...view, renaming: { id: card.id, draft: card.label } });
  const remove = (card: PinCardView): void => {
    const at = layout.cards.findIndex(({ id }) => id === card.id);
    const next = layout.cards[at + 1] ?? layout.cards[at - 1];
    model.pins.unpin(card.id);
    announce(pinsText.announce.removed(card.label));
    focusAfter.current = next === undefined ? { keep: true } : { card: next.id };
  };
  const save = (card: PinCardView): void => {
    const draft = view.renaming?.draft;
    if (draft === undefined) return;
    const said = renameAnnouncement(model.pins.rename(card.id, draft));
    if (said !== undefined) announce(said);
    focusAfter.current = { card: card.id };
    setView({ ...view, renaming: undefined });
  };
  const keep = (card: PinCardView): void => {
    focusAfter.current = { card: card.id };
    setView({ ...view, renaming: undefined });
  };
  // An expectation set is not announced (`aria-pressed` and the tally say it), but a write the store refused is.
  const expect = (card: PinCardView, value: "Allow" | "Deny" | undefined): void => {
    const refused = refusalAnnouncement(model.pins.expect(card.id, value));
    if (refused !== undefined) announce(refused);
  };
  const open = (card: PinCardView): void => {
    if (!model.pins.open(card.id)) return;
    model.dock.setTab("simulator");
    focusPanel();
  };

  return (
    <div className="qd-pins" data-testid="qadi-pins">
      {layout.refusal === undefined ? null : (
        <section className="qd-stop" role="region" aria-label={layout.refusal.title} data-testid="qadi-pins-refusal">
          <div className="qd-stop-lead qd-card-title">{layout.refusal.title}</div>
          <p className="qd-stop-text">{layout.refusal.body}</p>
          <p className="qd-muted qd-stop-text">{layout.refusal.fix}</p>
          <Clear
            clear={layout.refusal.clear}
            onAsk={() => setView({ ...view, clearing: true })}
            onKeep={() => setView({ ...view, clearing: false })}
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
          <div className="qd-insp-heading qd-pins-tally" id={tallyId}>
            {layout.header.tally}
          </div>
          {layout.header.draftTally === undefined ? null : <div className="qd-muted qd-pins-draft-tally">{layout.header.draftTally}</div>}
          <Control control={layout.header.export} reasonId={`${idBase}-pins-export`} onPress={() => undefined} />
        </div>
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
            />
          ))}
        </ul>
      )}
      <p className="qd-muted qd-pins-note">{layout.note}</p>
    </div>
  );
}
