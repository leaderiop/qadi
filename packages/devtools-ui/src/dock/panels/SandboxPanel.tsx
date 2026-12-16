/**
 * The Sandbox tab (ADR-QD-248, BEH-QD-1038, DVEXR-03, DVEXR-04): the state, `Decide as`, `Source`, the port faults, the held
 * questions and the lane line, in that order, and one sentence in a production build.
 *
 * It paints `sandboxTabView`'s sections of the run's controller and forwards each press as one controller command, run with
 * `Effect.runFork`; it holds no sandbox of its own, so the strip, the tablist and this tab read one state and can never disagree
 * about whether the page is sandboxed (T-126-96). The only state kept here is what the viewer has chosen before a start (the
 * source a start answers from) and the line a refused command is said with. The fault list is the shared component over the
 * store the controller's arming hands the tab, the model's one faults store, so the faults armed here are the Simulator's and the
 * matrix's too.
 *
 * **Development only.** Under the off module the controller's `build` is `off` and the whole panel is one `<p>` holding the
 * production sentence: no heading, no control, no input (T-126-97, INV-QD-501). The live module's `build` is written into the
 * page as `data-qd-sandbox-build`, so the bundle sentinel `qadi-sandbox-live` survives a development build's minifier.
 *
 * **Rule F1, the host page keeps its focus.** `Start sandbox` leaves with the off card, and focus follows to the on heading;
 * `Reset sandbox` leaves with the on state, and focus follows to `Start sandbox`. Either happens only when that button held the
 * dock's focus as it went, so an end the dock did not cause (a change of the page's subject) leaves a host `<input>` focused.
 *
 * **View-as (BEH-QD-1041).** `Decide as` holds `Yourself` and `Another subject`; the latter shows the grouped `Subject` select
 * (declared roles, typed subjects, pinned subjects, and directory subjects only under the who-can grant), whose groups
 * `sandboxTabView` reads. A choice is the controller's `setSubject` while the sandbox is on and the start's subject before it,
 * the select keeps focus, and `Type a subject` opens the shared subject card. Every word is `dockText.sandbox`'s or `sandboxText`'s, which the `dock-panel-words` house rule holds.
 */
import * as Effect from "effect/Effect";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import { Grant, dockText, sandboxText } from "@qadi/devtools";
import type { DockModel } from "@qadi/devtools";
import type { IslandSessions } from "../../Mount.ts";
import type { SandboxCommandResult, SandboxController, SandboxRefusal } from "../../sandbox/Sandbox.ts";
import type { LaneSession } from "../../state/LaneView.ts";
import { NO_PAGE, PauseState } from "../../state/PageSession.ts";
import { addTypedSubject, blankSubject, removeTypedSubject, renameTypedSubject } from "../../state/AccessView.ts";
import { TYPE_SUBJECT_KEY, choiceOfKey, holdOf, refusalLine, sandboxTabView, sourceChosen } from "../../state/SandboxView.ts";
import type { DecideMode, HoldChoice, HoldRow, SandboxButton, SandboxSourceId, SubjectChoice } from "../../state/SandboxView.ts";
import { focusIn, focusWithRing } from "../../Focus.ts";
import { useStore } from "../Store.ts";
import { FaultList } from "./FaultList.tsx";
import { SubjectCard } from "./SubjectCard.tsx";

/** What the Sandbox tab is drawn from. */
export interface SandboxPanelProps {
  readonly model: DockModel;
  readonly sessions: IslandSessions;
  /** The Log's source choice, which `Show sandbox lane` sets to the lane before it opens the Log. */
  readonly lane: LaneSession;
  /** The dock's minted panel id, which the ids of this tab's elements derive from. */
  readonly idBase: string;
}

const on = (active: boolean): string => (active ? "qd-button qd-button--on" : "qd-button");

/** Whether a press on `button` does anything: a pressed or refused button is the pressed state, and acts on nothing. */
const acts = (button: SandboxButton<string>): boolean => button.enabled && !button.pressed;

export function SandboxPanel({ model, sessions, lane, idBase }: SandboxPanelProps): ReactElement {
  const controller = sessions.sandbox;
  // The module is chosen by the package's `imports` map, so a run never switches between the two: the branch is a component split.
  return controller.build === "off" ? (
    <p className="qd-muted" data-testid="qadi-sandbox-production" data-qd-sandbox-build={controller.build}>
      {sandboxText.tab.production}
    </p>
  ) : (
    <SandboxTab model={model} sessions={sessions} lane={lane} controller={controller} idBase={idBase} />
  );
}

/** Where focus goes when the button that held it leaves: the on heading after a start, `Start sandbox` after a reset. */
type FocusTarget = "heading" | "start";

/** The cleanup of a button's ref: where `node` goes while it holds the dock's focus, `lostTo` is told where focus is owed. */
const focusLeaving =
  (node: HTMLButtonElement, target: FocusTarget, lostTo: { current: FocusTarget | undefined }) =>
  (): void => {
    const root = node.getRootNode();
    if (root instanceof ShadowRoot && root.activeElement === node) lostTo.current = target;
  };

function SandboxTab(props: SandboxPanelProps & { readonly controller: SandboxController }): ReactElement {
  const { model, sessions, lane, controller, idBase } = props;
  const state = useStore(controller.state);
  const paused = PauseState.$is("Paused")(useStore(sessions.page?.state ?? NO_PAGE.state));
  const capture = useStore(model.simulation).capture;
  const { groups } = useStore(model.questions);
  const laneCount = useStore(model.sandboxLane).length;
  const matrix = useStore(model.matrix);
  const pins = useStore(model.pins).rows;
  const whoCanGranted = Grant.$is("Granted")(useStore(model.grants).whoCan);
  const [startSource, setStartSource] = useState<SandboxSourceId>("Fixtures");
  const [startSubject, setStartSubject] = useState<SubjectChoice | undefined>(undefined);
  const [mode, setMode] = useState<DecideMode | undefined>(undefined);
  const [typing, setTyping] = useState(false);
  const [refused, setRefused] = useState<SandboxRefusal | undefined>(undefined);
  const view = sandboxTabView({
    state,
    yourself: controller.yourself(),
    paused,
    capture,
    startSource,
    groups,
    laneCount,
    mode,
    startSubject,
    matrix,
    pins,
    whoCanGranted,
  });

  const heading = useRef<HTMLDivElement | null>(null);
  const startButton = useRef<HTMLButtonElement | null>(null);
  const lostTo = useRef<FocusTarget | undefined>(undefined);
  // React detaches a ref before it removes the node, so a button that goes while it holds the dock's focus is seen here. Both
  // callbacks are stable: one that changed identity would run its cleanup on every render, with the button still there.
  const startRef = useCallback((node: HTMLButtonElement | null) => {
    startButton.current = node;
    return node === null ? undefined : focusLeaving(node, "heading", lostTo);
  }, []);
  const resetRef = useCallback((node: HTMLButtonElement | null) => (node === null ? undefined : focusLeaving(node, "start", lostTo)), []);

  const isOn = state.sandbox !== undefined;
  const wasOn = useRef(isOn);
  useLayoutEffect(() => {
    if (wasOn.current === isOn) return;
    wasOn.current = isOn;
    // A start or an end is a new run of the choice: the sandbox's own subject says which button is pressed again.
    setMode(undefined);
    setStartSubject(undefined);
    const target = lostTo.current;
    lostTo.current = undefined;
    const element = target === "heading" && isOn ? heading.current : target === "start" && !isOn ? startButton.current : null;
    if (element === null) return;
    focusWithRing(element);
    // The heading is shorter than `Reset sandbox` on its row, so a scroll to the heading alone leaves the button's top under the
    // panel's edge; the whole row is brought into view instead (NEW-10).
    if (element === heading.current) element.parentElement?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [isOn]);

  // A press of Yourself or Another subject can draw a line above the button it pressed, which pushes that button down past the
  // panel's edge; the browser does not scroll a focused element that layout moved, so it is brought back (ledger L-118, R2).
  const segment = useRef<HTMLSpanElement | null>(null);
  useLayoutEffect(() => {
    const node = segment.current;
    const active = node === null ? null : focusIn(node);
    if (active !== null && node?.contains(active) === true) active.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [mode]);

  const run = (command: Effect.Effect<SandboxCommandResult>, onRefused?: () => void): void => {
    Effect.runFork(
      Effect.flatMap(command, (result) =>
        Effect.sync(() => {
          setRefused(result._tag === "Refused" ? result.reason : undefined);
          if (result._tag === "Refused") onRefused?.();
        }),
      ),
    );
  };

  const reasonId = `${idBase}-sandbox-reason`;
  const lineId = `${idBase}-sandbox-line`;
  const snapshotId = `${idBase}-sandbox-snapshot`;
  const faultsId = `${idBase}-sandbox-faults`;
  const armed = controller.faults._tag === "Armable" ? controller.faults.session : undefined;
  const card = view.state;
  const refusedLine = refused === undefined ? undefined : refusalLine(refused);

  const pressSource = (id: SandboxSourceId): void => {
    if (state.sandbox === undefined) {
      setStartSource(id);
      return;
    }
    const source = sourceChosen(id, capture);
    if (source !== undefined) run(controller.setSource(source));
  };

  const pressYourself = (): void => {
    setMode("Yourself");
    setStartSubject(undefined);
    if (state.sandbox !== undefined) run(controller.decideAsYourself(), () => setMode(undefined));
  };

  const chooseSubject = (key: string): void => {
    if (key === TYPE_SUBJECT_KEY) {
      model.matrix.setQuestion(addTypedSubject(matrix.draft, blankSubject(matrix.draft)));
      setTyping(true);
      return;
    }
    const choice = view.decide.select === undefined ? undefined : choiceOfKey(view.decide.select, key);
    if (choice === undefined) return;
    if (state.sandbox === undefined) setStartSubject(choice);
    else run(controller.setSubject(choice.candidate, choice.pin), () => setMode(undefined));
  };

  // The pressed button is gone once the draft moves, so it is asked first: only a button that held the dock's focus hands it to the panel.
  const removing = (next: ReturnType<typeof removeTypedSubject>, pressed: HTMLElement): void => {
    const root = pressed.getRootNode();
    const held = root instanceof ShadowRoot && root.activeElement === pressed;
    model.matrix.setQuestion(next);
    if (held) sessions.panelFocus.request();
  };

  const pressHold = (row: HoldRow, choice: HoldChoice): void => {
    const hold = holdOf(choice);
    run(hold === undefined ? controller.release(row.key) : controller.hold(row.key, hold));
  };

  return (
    <div className="qd-sandbox" data-testid="qadi-sandbox" data-qd-sandbox-build={controller.build}>
      <section className="qd-sandbox-section" data-testid="qadi-sandbox-state">
        {card._tag === "Off" ? (
          <div className="qd-card qd-card--empty" data-testid="qadi-sandbox-off">
            <div className="qd-card-title" role="heading" aria-level={3}>
              {card.title}
            </div>
            <p className="qd-card-body">{card.body}</p>
            <p className="qd-card-fix">
              <button
                className="qd-button"
                type="button"
                ref={startRef}
                aria-disabled={card.refusal === undefined ? undefined : true}
                aria-describedby={card.refusal === undefined ? undefined : reasonId}
                data-testid="qadi-sandbox-start"
                onClick={() => {
                  if (card.refusal !== undefined) return;
                  const source = sourceChosen(startSource, capture);
                  run(
                    controller.start({
                      ...(source === undefined ? {} : { source }),
                      ...(startSubject === undefined ? {} : { subject: startSubject.candidate, pin: startSubject.pin }),
                      decide: card.decide,
                    }),
                  );
                }}
              >
                {card.start}
              </button>
            </p>
            {card.refusal === undefined ? null : (
              <p className="qd-card-fix" id={reasonId} data-testid="qadi-sandbox-reason">
                {card.refusal}
              </p>
            )}
          </div>
        ) : (
          <div className="qd-sandbox-on" data-testid="qadi-sandbox-on">
            <div className="qd-card-title" role="heading" aria-level={3} tabIndex={-1} ref={heading} data-testid="qadi-sandbox-heading">
              {card.heading}
            </div>
            <p className="qd-muted qd-sandbox-detail" data-testid="qadi-sandbox-detail">
              {card.detail}
            </p>
            <button
              className="qd-button"
              type="button"
              ref={resetRef}
              data-testid="qadi-sandbox-reset"
              onClick={() => run(controller.reset())}
            >
              {card.reset}
            </button>
          </div>
        )}
        {refusedLine === undefined ? null : (
          <p className="qd-ink--error" data-testid="qadi-sandbox-refused">
            {refusedLine}
          </p>
        )}
      </section>
      <section className="qd-sandbox-section" data-testid="qadi-sandbox-decide">
        <span className="qd-sandbox-segment" role="group" aria-label={view.decide.group} ref={segment}>
          <button
            className={on(view.decide.yourself.pressed)}
            type="button"
            aria-pressed={view.decide.yourself.pressed}
            aria-disabled={view.decide.yourself.enabled ? undefined : true}
            aria-describedby={view.decide.line === undefined ? undefined : lineId}
            data-testid="qadi-sandbox-yourself"
            onClick={() => {
              if (acts(view.decide.yourself)) pressYourself();
            }}
          >
            {view.decide.yourself.text}
          </button>
          <button
            className={on(view.decide.another.pressed)}
            type="button"
            aria-pressed={view.decide.another.pressed}
            data-testid="qadi-sandbox-another"
            onClick={() => {
              if (acts(view.decide.another)) setMode("Another");
            }}
          >
            {view.decide.another.text}
          </button>
        </span>
        {view.decide.line === undefined ? null : (
          <p className="qd-muted" id={lineId} data-testid="qadi-sandbox-yourself-line">
            {view.decide.line}
          </p>
        )}
        {view.decide.select === undefined ? null : (
          <label className="qd-sandbox-select">
            <span className="qd-muted qd-small">{view.decide.select.label}</span>
            <select
              className="qd-input"
              value={view.decide.select.value}
              data-testid="qadi-sandbox-subject"
              onChange={(event) => chooseSubject(event.target.value)}
            >
              <option value="" disabled hidden />
              {view.decide.select.groups.map((group) => (
                <optgroup key={group.id} label={group.label} data-testid={`qadi-sandbox-subject-${group.id}`}>
                  {group.options.map((option) => (
                    <option key={option.key} value={option.key}>
                      {option.text}
                    </option>
                  ))}
                </optgroup>
              ))}
              <option value={view.decide.select.type.key}>{view.decide.select.type.text}</option>
            </select>
          </label>
        )}
        {typing &&
          matrix.draft.typed.map((subject, index) => (
            // A typed subject is its place in the list, as the Access question's form keys it: two may share an id.
            <SubjectCard
              key={index}
              heading={dockText.access.form.subjectHeading}
              idLabel={dockText.access.form.subjectId}
              idValue={subject.id}
              idInputId={`${idBase}-sandbox-subject-${String(index)}`}
              idTestId="qadi-sandbox-subject-id"
              onRename={(next) => model.matrix.setQuestion(renameTypedSubject(matrix.draft, index, next))}
              fields={matrix.form.typedFields[index] ?? []}
              testId="qadi-sandbox-subject-card"
              fieldTestId={(field) => `qadi-sandbox-subject-${field}`}
              add={(field, text) => model.matrix.addSubjectChip(index, field, text)}
              remove={(field, chip) => model.matrix.removeSubjectChip(index, field, chip)}
            >
              <button className="qd-button" type="button" onClick={(event) => removing(removeTypedSubject(matrix.draft, index), event.currentTarget)}>
                {dockText.access.form.removeSubject}
              </button>
            </SubjectCard>
          ))}
      </section>
      <section className="qd-sandbox-section" data-testid="qadi-sandbox-source">
        <span className="qd-sandbox-segment" role="group" aria-label={view.source.group}>
          {view.source.buttons.map((button) => (
            <button
              key={button.id}
              className={on(button.pressed)}
              type="button"
              aria-pressed={button.pressed}
              aria-disabled={button.enabled ? undefined : true}
              aria-describedby={button.why === undefined ? undefined : snapshotId}
              data-testid={`qadi-sandbox-source-${button.id}`}
              onClick={() => {
                if (acts(button)) pressSource(button.id);
              }}
            >
              {button.text}
            </button>
          ))}
        </span>
        {view.source.buttons.map((button) =>
          button.why === undefined ? null : (
            <p key={button.id} className="qd-muted" id={snapshotId} data-testid="qadi-sandbox-snapshot-why">
              {button.why}
            </p>
          ),
        )}
        <p className="qd-muted" data-testid="qadi-sandbox-no-live">
          {view.source.note}
        </p>
      </section>
      {armed !== undefined && <FaultList session={armed} live={false} id={faultsId} />}
      <section className="qd-sandbox-section" data-testid="qadi-sandbox-holds">
        <div className="qd-insp-heading">{view.holds.heading}</div>
        <p className="qd-muted">{view.holds.lead}</p>
        {view.holds._tag === "Line" ? (
          <p className="qd-muted" data-testid="qadi-sandbox-holds-line">
            {view.holds.text}
          </p>
        ) : (
          <ul className="qd-sandbox-holds">
            {view.holds.rows.map((row) => (
              <li key={row.key} className="qd-insp-panel qd-sandbox-hold" data-testid="qadi-sandbox-hold" data-key={row.key}>
                <code className="qd-sandbox-question">{row.question}</code>
                {row.tag === undefined ? null : (
                  <span className={`qd-tag qd-verdict qd-verdict--${row.tag.tone}`} data-testid="qadi-sandbox-hold-state">
                    {row.tag.label}
                  </span>
                )}
                <span className="qd-sandbox-segment" role="group" aria-label={row.group}>
                  {row.buttons.map((button) => (
                    <button
                      key={button.id}
                      className={on(button.pressed)}
                      type="button"
                      aria-pressed={button.pressed}
                      data-testid={`qadi-sandbox-hold-${button.id}`}
                      onClick={() => {
                        if (acts(button)) pressHold(row, button.id);
                      }}
                    >
                      {button.text}
                    </button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {view.lane === undefined ? null : (
        <p className="qd-sandbox-lane" data-testid="qadi-sandbox-lane">
          <span>{view.lane.text}</span>
          <button
            className="qd-button"
            type="button"
            data-testid="qadi-sandbox-show-lane"
            onClick={() => {
              lane.show("lane");
              model.dock.setTab("log");
              sessions.panelFocus.request();
            }}
          >
            {view.lane.show}
          </button>
        </p>
      )}
    </div>
  );
}
