/**
 * The Simulator tab: run a policy against a subject the reviewer describes (ADR-QD-242, DVISL-05).
 *
 * The only tab that **runs** an evaluation rather than reading records, which is a different risk class and
 * the reason the engine beneath it is sealed (INV-QD-042): whatever the reviewer does here reaches no port it
 * was not given and writes nothing to the application's log or cache.
 *
 * **This file renders and dispatches.** What the tab knows (which source is honoured, what a Live run
 * captured, which run is current, what is stale) and what it says about it (the dropdown's entries, the cost
 * line, the run's reading, the baseline's sentence) is the model's `SimulationSession`. The only state held
 * here is a chip editor's uncommitted typing buffer.
 *
 * **The form's job is to be honest about what it does not know.** Seeded from a logged row it fills in the
 * policy, the action and the resource and nothing else, so the grants are the reviewer's hypothesis, the card
 * says which fields those are, and the baseline card says whether the hypothesis reproduces the row. Every
 * string reaches the DOM as a text node.
 */
import * as Match from "effect/Match";
import { useLayoutEffect, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import type { EvaluationClock, EvaluationError, EvaluationOutcome } from "@qadi/core";
import { FAILURE_IS_NOT_A_DENIAL, faultsText, verdictOfOutcome, withheldSentence } from "@qadi/devtools";
import type {
  Baseline,
  ChipAdded,
  FaultsSession,
  FieldView,
  RecordOutcome,
  RunState,
  SimulationField,
  PinSession,
  SimulationSession,
  SimulationSnapshot,
  SourceChoice,
  SourceOption,
  SourceRefusal,
  UnseededField,
} from "@qadi/devtools";
import { pinAnnouncement, simulatorPinControls, updateAnnouncement } from "../../state/PinsView.ts";
import type { SimulatorPinButton } from "../../state/PinsView.ts";
import { durationText, inOrder } from "../../state/Words.ts";
import { focusWithRing } from "../Focus.ts";
import { useStore } from "../Store.ts";
import { FieldsPanel, ObligationList } from "./DecisionPanels.tsx";
import { FaultList, FaultsToggle } from "./FaultList.tsx";
import { PolicyTree } from "./PolicyTree.tsx";
import { VerdictTag } from "./VerdictTag.tsx";
import { WhatIfTable } from "./WhatIfTable.tsx";

/** What the Simulator is drawn from. */
export interface SimulatorProps {
  /** The dock's session, so the form, the capture and the result outlive a tab switch. */
  readonly session: SimulationSession;
  /** The dock's pin session: what `Pin question` and `Update pin` write, and the pin the form was opened from. */
  readonly pins: PinSession;
  /** The dock's one faults store: the list behind `Show port faults` writes it, and a run is asked under it. */
  readonly faults: FaultsSession;
  /** Says a command's result in the dock's polite region. */
  readonly announce: (text: string) => void;
}

/** The fault list's region id, which its disclosure button names. */
const FAULTS_ID = "qadi-simulator-faults";

const CLOCKS: ReadonlyArray<EvaluationClock> = inOrder<EvaluationClock>({ live: 0, deterministic: 1 });

const on = (active: boolean): string => (active ? "qd-button qd-button--on" : "qd-button");

/** A run the session declined: no evaluation happened, and the card says which choice and why. */
function RefusedCard({ choice, refusal }: { readonly choice: SourceChoice; readonly refusal: SourceRefusal }): ReactElement {
  return (
    <section className="qd-insp-panel qd-insp-panel--error" data-testid="qadi-simulator-refused">
      <div className="qd-insp-heading qd-ink--error">{`nothing was run — ${choice} cannot be used`}</div>
      <span>{refusal.reason}</span>
      <p className="qd-muted">
        The simulator does not answer from another source in its place. Choose one that is available, or have the host supply what this
        one needs.
      </p>
    </section>
  );
}

/** The number, and what it measured: the clock is labelled, never inferred, because a live run of a trivial policy reports zero too. */
function Duration({ outcome, clock }: { readonly outcome: EvaluationOutcome; readonly clock: EvaluationClock }): ReactElement | null {
  const text = durationText(outcome, clock);
  if (text === undefined) return null;
  return (
    <span className="qd-muted qd-small" data-testid="qadi-simulator-duration">
      {text}
    </span>
  );
}

function SimulatedFailure({ error }: { readonly error: EvaluationError }): ReactElement {
  return (
    <div data-testid="qadi-simulator-error">
      <div>{error._tag}</div>
      {/* As the inspector: a failure has no trace, and an empty tree would read as "nothing was required", which reads as "allowed". */}
      <p className="qd-muted">{FAILURE_IS_NOT_A_DENIAL}</p>
    </div>
  );
}

/** Inside the result card: the error, or the tree. */
export const resultBody: (self: RecordOutcome) => ReactNode = Match.type<RecordOutcome>().pipe(
  Match.tagsExhaustive({
    Failed: ({ error }) => <SimulatedFailure error={error} />,
    // A simulation never withholds; the arm exists so the reading stays one closed union.
    Withheld: ({ kept }) => <span>{withheldSentence(kept)}</span>,
    Denied: ({ tree }) => <PolicyTree node={tree} showStatus />,
    Allowed: ({ tree }) => <PolicyTree node={tree} showStatus />,
  }),
);

/** Below the result card: what an allow grants and owes. A denial and a failure grant nothing. */
export const resultGrant: (self: RecordOutcome) => ReactNode = Match.type<RecordOutcome>().pipe(
  Match.tagsExhaustive({
    Failed: () => null,
    Withheld: () => null,
    Denied: () => null,
    Allowed: ({ fields, duties, obligation }) => (
      <>
        <FieldsPanel fields={fields} />
        {obligation._tag === "NoneOwed" ? null : (
          <section className="qd-insp-panel" data-testid="qadi-simulator-obligations">
            <div className="qd-insp-heading">obligations</div>
            <ObligationList duties={duties} />
            <p className="qd-muted">
              Owed, and undischarged: a simulation runs no obligation handler, so nothing here was attempted. A binding duty left
              undischarged turns this allow into a refusal at the enforcement boundary.
            </p>
          </section>
        )}
      </>
    ),
  }),
);

type Ran = Extract<RunState, { readonly _tag: "Ran" }>;

function ResultCard({ result, stale }: { readonly result: Ran; readonly stale: boolean }): ReactElement {
  const { outcome, reading } = result;
  // What the run was asked under, not what is armed now: a faulted answer is never read as a real one (T-126-10).
  const underFaults = faultsText.underFaults(result.question.faults);
  return (
    <>
      <section className="qd-insp-panel" data-testid="qadi-simulator-result">
        <div className="qd-sim-row">
          <div className="qd-insp-heading">result</div>
          <VerdictTag verdict={verdictOfOutcome(outcome)} />
          {/* Never presented like a current answer: the reader edited the form after this ran. */}
          {stale ? (
            <span className="qd-ink--error" data-testid="qadi-simulator-stale">
              stale — the form has changed since this ran
            </span>
          ) : null}
          {underFaults === undefined ? null : (
            <span className="qd-ink--error" data-testid="qadi-simulator-under-faults">
              {underFaults}
            </span>
          )}
          <Duration outcome={outcome} clock={result.clock} />
        </div>
        {resultBody(reading)}
      </section>
      {resultGrant(reading)}
    </>
  );
}

/** What a run state shows. `Idle` and `Running` show no result: nothing has answered yet. */
const runView = (state: RunState, stale: boolean): ReactNode =>
  Match.value(state).pipe(
    Match.tagsExhaustive({
      Idle: () => null,
      Running: () => null,
      Ran: (ran) => <ResultCard result={ran} stale={stale} />,
      Broke: ({ message }) => (
        <section className="qd-insp-panel qd-insp-panel--error" data-testid="qadi-simulator-broke">
          <div className="qd-insp-heading qd-ink--error" role="alert">
            the simulation itself failed
          </div>
          <pre className="qd-stop-reason" role="group" aria-label="Why the simulation failed" tabIndex={0}>
            {message}
          </pre>
        </section>
      ),
      Refused: ({ question, refusal }) => <RefusedCard choice={question.source} refusal={refusal} />,
    }),
  );

/** Whether the reconstruction reproduces the row the form was seeded from. */
function BaselineCard({ baseline }: { readonly baseline: Baseline }): ReactElement {
  if (baseline._tag !== "Checked") {
    return (
      <section className="qd-insp-panel" data-testid="qadi-baseline">
        <div className="qd-insp-heading">baseline</div>
        <span className="qd-muted">{baseline._tag === "Unavailable" ? baseline.reason : baseline.caveat.reason}</span>
      </section>
    );
  }
  return (
    <section className="qd-insp-panel" data-testid="qadi-baseline" data-matches={baseline.reading.matches}>
      <div className="qd-insp-heading">{`baseline ${baseline.evaluationId}`}</div>
      <div data-testid="qadi-baseline-state">{baseline.reading.sentence}</div>
      {baseline.caveat === undefined ? null : (
        <p className="qd-ink--error" data-testid="qadi-baseline-caveat">
          {baseline.caveat.reason}
        </p>
      )}
    </section>
  );
}

/** What a replay could not fill in, named field by field: without it a self-filled form reads as a faithful reproduction. */
function UnseededCard({ unseeded }: { readonly unseeded: ReadonlyArray<UnseededField> }): ReactElement {
  return (
    <section className="qd-insp-panel" data-testid="qadi-unseeded">
      <div className="qd-insp-heading">seeded from a logged row — these are yours to supply</div>
      {unseeded.map((one) => (
        <div key={one.field} className="qd-small">
          <span>{one.field}</span> <span className="qd-muted">{one.reason}</span>
        </div>
      ))}
    </section>
  );
}

/**
 * The source options, two of which are usually unavailable, and each says why.
 *
 * A control that disappears when it cannot be used teaches nobody that it exists, which matters most for
 * `Snapshot`: nobody would guess that running once against `Live` is what unlocks it. `aria-disabled`, not
 * `disabled`, so the reason stays reachable by keyboard; an inert press does nothing.
 */
function SourceSelector({
  source,
  options,
  onSource,
}: {
  readonly source: SourceChoice;
  readonly options: ReadonlyArray<SourceOption>;
  readonly onSource: (choice: SourceChoice) => void;
}): ReactElement {
  return (
    <span className="qd-sim-group">
      {options.map((option) => (
        <button
          key={option.id}
          className={on(source === option.id)}
          type="button"
          title={option.why}
          aria-pressed={source === option.id}
          aria-disabled={option.enabled ? undefined : true}
          data-testid={`qadi-source-${option.id}`}
          onClick={() => {
            if (option.enabled) onSource(option.id);
          }}
        >
          {option.id}
        </button>
      ))}
    </span>
  );
}

/**
 * `Update pin` (only while the form was opened from a pin) and `Pin question`, `aria-disabled` while a run is in flight.
 * Both stay in the tab order, so focus stays on the button pressed; after an update that was written that button is gone
 * and focus goes to `Pin question`, with the ring.
 */
function PinButtons(props: {
  readonly buttons: ReadonlyArray<SimulatorPinButton>;
  readonly pins: PinSession;
  readonly announce: (text: string) => void;
}): ReactElement {
  const { buttons, pins, announce } = props;
  const pin = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  useLayoutEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    if (pin.current !== null) focusWithRing(pin.current);
  });
  return (
    <>
      {buttons.map(({ kind, text, disabled }) => (
        <button
          key={kind}
          ref={kind === "pin" ? pin : undefined}
          className="qd-button"
          type="button"
          aria-disabled={disabled ? true : undefined}
          data-testid={kind === "pin" ? "qadi-simulator-pin" : "qadi-simulator-update-pin"}
          onClick={() => {
            if (disabled) return;
            const result = kind === "pin" ? pins.pinSimulator() : pins.updateFromSimulator();
            const said = kind === "pin" ? pinAnnouncement(result) : updateAnnouncement(result);
            if (said !== undefined) announce(said);
            // Only an update that was written takes `Update pin` away; a refused one leaves it, and focus on it.
            if (kind === "update" && result?._tag === "Pinned") refocus.current = true;
          }}
        >
          {text}
        </button>
      ))}
    </>
  );
}

function Controls(props: {
  readonly snapshot: SimulationSnapshot;
  readonly session: SimulationSession;
  readonly buttons: ReadonlyArray<SimulatorPinButton>;
  readonly pins: PinSession;
  readonly announce: (text: string) => void;
  readonly faults: FaultsSession;
  readonly faultsOpen: boolean;
  readonly onFaultsToggle: () => void;
}): ReactElement {
  const { snapshot, session, buttons, pins, announce, faults, faultsOpen, onFaultsToggle } = props;
  const running = snapshot.run._tag === "Running";
  const { policyMenu, cost } = snapshot;
  return (
    <div className="qd-sim-row">
      <select
        className="qd-input"
        aria-label="Policy"
        data-testid="qadi-simulator-policy"
        value={policyMenu.selected}
        // A position of the list this render drew, which the session maps to the policy it names; this parses nothing.
        onChange={(event) => session.choosePolicyAt(event.target.selectedIndex)}
      >
        {policyMenu.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <SourceSelector source={snapshot.sourceChoice} options={snapshot.options} onSource={session.chooseSource} />
      <FaultsToggle session={faults} open={faultsOpen} controls={FAULTS_ID} onToggle={onFaultsToggle} />

      {/* The clock is labelled, never inferred from the number. */}
      <span className="qd-sim-group">
        {CLOCKS.map((option) => (
          <button
            key={option}
            className={on(snapshot.clock === option)}
            type="button"
            aria-pressed={snapshot.clock === option}
            onClick={() => session.setClock(option)}
          >
            {`${option} clock`}
          </button>
        ))}
      </span>

      <button
        className={on(snapshot.pairs)}
        type="button"
        aria-pressed={snapshot.pairs}
        data-testid="qadi-simulator-pairs"
        onClick={() => session.setPairs(!snapshot.pairs)}
      >
        pairs
      </button>
      <button
        className="qd-button"
        type="button"
        aria-disabled={running ? true : undefined}
        data-testid="qadi-simulator-run"
        onClick={() => {
          if (!running) session.run("Run");
        }}
      >
        run
      </button>
      <button
        className="qd-button"
        type="button"
        aria-disabled={running ? true : undefined}
        data-testid="qadi-simulator-sweep"
        onClick={() => {
          if (!running) session.run("Sweep");
        }}
      >
        what if
      </button>
      <PinButtons buttons={buttons} pins={pins} announce={announce} />

      {/* Before the sweep, never after it: a count discovered afterwards is not a warning. And it is the count the sweep runs. */}
      <span className={cost.warns ? "qd-small qd-ink--error" : "qd-muted qd-small"} data-testid="qadi-simulator-cost">
        {cost.sentence}
      </span>
    </div>
  );
}

/** What a chip editor holds that the session does not: text typed and not yet committed. */
interface Buffer {
  readonly text: string;
  readonly error: string | undefined;
}

const EMPTY_BUFFER: Buffer = { text: "", error: undefined };

/** Each field's test id, closed over the fields: a field added without one is TS2741. */
const TEST_IDS: { readonly [K in SimulationField]: string } = {
  roles: "qadi-roles",
  permissions: "qadi-permissions",
  subjectAttributes: "qadi-subject-attributes",
  attributes: "qadi-fixture-attributes",
  relationships: "qadi-relationships",
  history: "qadi-history",
  signatures: "qadi-signatures",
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
          <button className="qd-chip-remove" type="button" aria-label={`Remove ${one.removeLabel}`} onClick={() => remove(index)}>
            ×
          </button>
        </span>
      ))}
      <input
        className="qd-input"
        aria-label={`Add ${field.label}`}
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

/** The form's fields held by `holder`, each as an editor. The session reads and writes them; this lays them out. */
function Fields({
  fields,
  holder,
  session,
}: {
  readonly fields: ReadonlyArray<FieldView>;
  readonly holder: FieldView["holder"];
  readonly session: SimulationSession;
}): ReactElement {
  return (
    <>
      {fields
        .filter((field) => field.holder === holder)
        .map((field) => (
          <FieldEditor
            key={field.key}
            field={field}
            testId={TEST_IDS[field.key]}
            add={(text) => session.addChip(field.key, text)}
            remove={(index) => session.removeChip(field.key, index)}
          />
        ))}
    </>
  );
}

interface CardProps {
  readonly snapshot: SimulationSnapshot;
  readonly session: SimulationSession;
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
        <label className="qd-muted qd-small" htmlFor={idInputId}>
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

function SimulatorSubjectCard({ snapshot, session }: CardProps): ReactElement {
  return (
    <SubjectCard
      heading="subject"
      idLabel="id"
      idValue={snapshot.draft.subject.id}
      idInputId="qadi-subject-id"
      idTestId="qadi-subject-id"
      onRename={(id) => session.renameSubject(id)}
      fields={snapshot.fields.filter((field) => field.holder === "Subject")}
      testId="qadi-subject-card"
      fieldTestId={(key) => TEST_IDS[key]}
      add={(key, text) => session.addChip(key, text)}
      remove={(key, index) => session.removeChip(key, index)}
    />
  );
}

function CheckCard({ snapshot, session }: CardProps): ReactElement {
  const { text, error } = snapshot.resourceText;
  return (
    <section className="qd-insp-panel" data-testid="qadi-check-card">
      <div className="qd-insp-heading">check</div>
      <div className="qd-sim-row">
        <label className="qd-muted qd-small" htmlFor="qadi-action">
          action
        </label>
        <input
          id="qadi-action"
          className="qd-input"
          value={snapshot.draft.action ?? ""}
          data-testid="qadi-action"
          onChange={(event) => session.setAction(event.target.value)}
        />
      </div>
      <div className="qd-sim-row">
        <label className="qd-muted qd-small" htmlFor="qadi-resource">
          resource
        </label>
        <input
          id="qadi-resource"
          className="qd-input qd-input--wide"
          value={text}
          placeholder='{"id": "doc-1"}'
          data-testid="qadi-resource"
          onChange={(event) => session.editResourceText(event.target.value)}
        />
        {error === undefined ? null : (
          <span className="qd-ink--error" data-testid="qadi-resource-error">
            {error}
          </span>
        )}
      </div>
    </section>
  );
}

function FixturesCard({ snapshot, session }: CardProps): ReactElement {
  return (
    <section className="qd-insp-panel" data-testid="qadi-fixtures-card">
      <div className="qd-insp-heading">fixtures — what the ports would answer</div>
      <Fields fields={snapshot.fields} holder="Port" session={session} />
      <p className="qd-muted qd-small">
        Edges, events and signatures are attributed to the subject above, and the ones naming it follow a rename; one naming somebody
        else is shown in full and stays. A port left empty answers the way an unwired one does, so a policy that needs it denies for the
        reason a misconfigured deployment would.
      </p>
    </section>
  );
}

/** The Simulator tab: controls, the form, the result, the baseline and the sweep. */
export function Simulator({ session, pins, faults, announce }: SimulatorProps): ReactElement {
  const snapshot = useStore(session);
  const [faultsOpen, setFaultsOpen] = useState(false);
  const pinning = simulatorPinControls(useStore(pins), snapshot.run._tag === "Running");
  const { policy } = snapshot;

  if (policy._tag === "Empty") {
    return (
      <p className="qd-muted qd-panel-note qd-wrap" data-testid="qadi-simulator-empty">
        {/* An empty form with a dead run button teaches nobody why it is dead. */}
        Nothing to simulate yet. This screen runs a policy against a subject you describe, and it takes its policies from what the log
        has seen, so it fills up while decisions arrive. Pass a <code>catalogue</code> to name policies that have not run yet, or open a
        decision and choose <em>replay in simulator</em>.
      </p>
    );
  }

  return (
    <div className="qd-sim" data-testid="qadi-simulator">
      {pinning.editing === undefined ? null : (
        <p className="qd-muted" data-testid="qadi-simulator-editing">
          {pinning.editing}
        </p>
      )}
      <Controls
        snapshot={snapshot}
        session={session}
        buttons={pinning.buttons}
        pins={pins}
        announce={announce}
        faults={faults}
        faultsOpen={faultsOpen}
        onFaultsToggle={() => setFaultsOpen(!faultsOpen)}
      />
      {faultsOpen && <FaultList session={faults} live={snapshot.sourceChoice === "Live"} id={FAULTS_ID} />}
      <SimulatorSubjectCard snapshot={snapshot} session={session} />
      <CheckCard snapshot={snapshot} session={session} />
      <FixturesCard snapshot={snapshot} session={session} />
      {policy._tag === "Seeded" ? <UnseededCard unseeded={policy.unseeded} /> : null}

      {runView(snapshot.run, snapshot.stale)}
      {snapshot.baseline === undefined ? null : <BaselineCard baseline={snapshot.baseline} />}
      {snapshot.run._tag === "Ran" && snapshot.run.report !== undefined ? <WhatIfTable report={snapshot.run.report} /> : null}
    </div>
  );
}
