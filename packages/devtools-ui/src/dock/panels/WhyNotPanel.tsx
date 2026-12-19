/**
 * The Inspector's Why not sub-view (ADR-QD-246, DVEXP-01, DVEXP-02).
 *
 * It paints `whyNotLayout`'s sections of the model's `whyNot` store and forwards three commands (`evaluateAll`,
 * `verifyRemedies`, `stop`): every sentence, count and ink is `state/WhyNotView.ts`'s or `whyNotText`'s, and the
 * remedies section exists only when the layout holds one, which the model leaves out unless the viewer was granted
 * remedies. Nothing here counts, ranks, words or filters.
 *
 * A run that ends moves focus and speaks once, from a layout effect after the commit that drew its result
 * (`focusAfter`, `announcementAfter`), so focus is never left on a node the result removed. A progress step says
 * nothing. Every string reaches the DOM as a text node.
 */
import { useLayoutEffect, useRef } from "react";
import type { ReactElement, RefObject } from "react";
import type { DockModel } from "@qadi/devtools";
import { announcementAfter, focusAfter, whyNotIds, whyNotLayout } from "../../state/WhyNotView.ts";
import type { BranchList, FocusTarget, Line, RefusalCard, RemedyResults, RunBlock, Tone, WhyNotLayout } from "../../state/WhyNotView.ts";
import { focusWithRing } from "../../Focus.ts";
import { useStore } from "../Store.ts";

/** What the Why not view is drawn from. */
export interface WhyNotPanelProps {
  readonly model: DockModel;
  /** The dock's minted panel id, which the headings and the lines they describe derive their ids from. */
  readonly idBase: string;
  /** Says a finished run in the dock's polite region. */
  readonly announce: (text: string) => void;
  /** Replays the entry into the Simulator, selects its tab and focuses its tabpanel. */
  readonly onOpenSimulator: () => void;
}

const TONE_CLASS: Readonly<Record<Tone, string>> = {
  plain: "",
  deny: "qd-ink--deny",
  muted: "qd-ink--none",
  warn: "qd-ink--error",
  allow: "qd-ink--allow qd-strong",
};

function Said({ line, testId }: { readonly line: Line; readonly testId?: string }): ReactElement {
  return (
    <p className={`qd-whynot-line ${TONE_CLASS[line.tone]}`} data-testid={testId}>
      {line.text}
    </p>
  );
}

export type Targets = RefObject<Map<FocusTarget, HTMLElement>>;

const remember = (targets: Targets, target: FocusTarget) => (node: HTMLElement | null) => {
  if (node === null) targets.current.delete(target);
  else targets.current.set(target, node);
};

function Branches(props: {
  readonly list: BranchList;
  readonly id: string;
  readonly target: FocusTarget;
  readonly targets: Targets;
  readonly testId: string;
}): ReactElement {
  const { list, id, target, targets, testId } = props;
  return (
    <section className="qd-whynot-section" data-testid={testId}>
      <div className="qd-insp-heading" id={id} tabIndex={-1} ref={remember(targets, target)}>
        {list.heading}
      </div>
      <ol className="qd-whynot-branches" aria-labelledby={id}>
        {list.branches.map((branch) => (
          <li key={branch.key} className="qd-insp-panel" data-testid="qadi-whynot-branch">
            <div className="qd-whynot-branch-line">
              <span className="qd-strong">{branch.line}</span> <span className="qd-muted">{branch.path}</span>
              {branch.tag === undefined ? null : (
                <>
                  {" "}
                  <span className="qd-tag qd-tag--muted" data-testid="qadi-whynot-evaluated-tag">
                    {branch.tag}
                  </span>
                </>
              )}
            </div>
            {branch.note === undefined ? null : <p className="qd-muted qd-whynot-note">{branch.note}</p>}
            <ul className="qd-whynot-leaves">
              {branch.leaves.map((leaf, index) => (
                // A leaf is worded by its label alone, so a requirement a branch repeats reads the same twice: position keys it.
                <li key={index} className={TONE_CLASS[leaf.tone]}>
                  {leaf.text}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Refusal(props: { readonly card: RefusalCard; readonly id: string; readonly onOpen: () => void }): ReactElement {
  const { card, id, onOpen } = props;
  return (
    <section className="qd-stop qd-whynot-card" role="region" aria-labelledby={id} data-testid="qadi-whynot-refusal">
      <div className="qd-stop-lead qd-card-title" id={id}>
        {card.title}
      </div>
      <p className="qd-stop-text">{card.body}</p>
      <p className="qd-muted qd-stop-text">{card.fix}</p>
      <button className="qd-button qd-button--primary" type="button" onClick={onOpen}>
        {card.action}
      </button>
    </section>
  );
}

/** The verified remedies of a report, what none could be built for, or the sentence for none found. Shared by a who-can row's disclosure. */
export function RemedyResultsView({ results, labelledBy }: { readonly results: RemedyResults; readonly labelledBy: string }): ReactElement {
  return (
    <>
      {results.none === undefined ? null : <p className="qd-muted qd-whynot-line">{results.none}</p>}
      <ul className="qd-whynot-remedy-list" aria-labelledby={labelledBy}>
        {results.rows.map((row) => (
          <li key={row.key} className="qd-whynot-remedy" data-testid="qadi-whynot-remedy">
            <span>{row.text}</span> <span className={TONE_CLASS[row.result.tone]}>{row.result.text}</span>
          </li>
        ))}
      </ul>
      {results.skipped === undefined ? null : (
        <div data-testid="qadi-whynot-skipped">
          <div className="qd-insp-heading">{results.skipped.heading}</div>
          {results.skipped.lines.map((skipped, index) => (
            <div key={index} className="qd-muted qd-small qd-wrap">
              {skipped}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

/** The plan, the run button and what the last run said: the controls both runs share. */
export function RunControls(props: {
  readonly block: RunBlock;
  readonly refusalId: string;
  readonly cardId: string;
  readonly buttonTarget: FocusTarget;
  readonly targets: Targets;
  readonly onRun: () => void;
  readonly onStop: () => void;
  readonly onOpenSimulator: () => void;
  readonly testId: string;
}): ReactElement {
  const { block, refusalId, cardId, buttonTarget, targets, onRun, onStop, onOpenSimulator, testId } = props;
  return (
    <div className="qd-whynot-run" data-testid={testId}>
      {block.plan === undefined ? null : <Said line={block.plan} testId={`${testId}-plan`} />}
      {block.button === undefined ? null : (
        <div className="qd-sim-row">
          <button
            className="qd-button"
            type="button"
            aria-disabled={block.button.disabled}
            aria-describedby={block.refusal === undefined ? undefined : refusalId}
            ref={remember(targets, buttonTarget)}
            onClick={onRun}
          >
            {block.button.label}
          </button>
          {block.running === undefined ? null : (
            <>
              <span data-testid={`${testId}-progress`}>{block.running.line}</span>
              <button className="qd-button" type="button" onClick={onStop}>
                {block.running.stop}
              </button>
            </>
          )}
        </div>
      )}
      {block.refusal === undefined ? null : (
        <p className="qd-muted qd-whynot-line" id={refusalId}>
          {block.refusal}
        </p>
      )}
      {block.notes.map((note, index) => (
        <Said key={index} line={note} />
      ))}
      {block.card === undefined ? null : <Refusal card={block.card} id={cardId} onOpen={onOpenSimulator} />}
    </div>
  );
}

/** The sub-view of one recorded denial. */
export function WhyNotPanel({ model, idBase, announce, onOpenSimulator }: WhyNotPanelProps): ReactElement | null {
  const state = useStore(model.whyNot);
  const ids = whyNotIds(idBase);
  const targets = useRef(new Map<FocusTarget, HTMLElement>());
  const previous = useRef(state);

  // After the commit that drew the run's result: focus where `focusAfter` says and say what `announcementAfter` says.
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = state;
    if (before === state) return;
    const target = focusAfter(before, state);
    const node = target === undefined ? undefined : targets.current.get(target);
    if (node !== undefined) focusWithRing(node);
    const said = announcementAfter(before, state);
    if (said !== undefined) announce(said);
  }, [state, announce]);

  const layout: WhyNotLayout | undefined = whyNotLayout(state);
  if (layout === undefined) return null;
  const { evaluateAll, remedies } = layout;
  return (
    <div className="qd-whynot" data-testid="qadi-whynot">
      {layout.undisclosed === undefined ? null : (
        <p className="qd-muted qd-insp-lead" data-testid="qadi-whynot-undisclosed">
          {layout.undisclosed}
        </p>
      )}
      {layout.summary === undefined ? null : (
        <p className="qd-whynot-summary" data-testid="qadi-whynot-summary">
          {layout.summary}
        </p>
      )}
      {layout.blockers === undefined ? null : (
        <section className="qd-insp-panel" data-testid="qadi-whynot-blockers" aria-labelledby={ids.blockers}>
          <div className="qd-insp-heading" id={ids.blockers}>
            {layout.blockers.heading}
          </div>
          <ul className="qd-whynot-leaves">
            {layout.blockers.lines.map((blocker, index) => (
              <li key={index} className={TONE_CLASS[blocker.tone]}>
                {blocker.text}
              </li>
            ))}
          </ul>
        </section>
      )}
      {layout.measured === undefined ? null : (
        <Branches list={layout.measured} id={ids.measured} target="measured" targets={targets} testId="qadi-whynot-measured" />
      )}
      {layout.unmeasured === undefined ? null : (
        <Branches list={layout.unmeasured} id={ids.unmeasured} target="unmeasured" targets={targets} testId="qadi-whynot-unmeasured" />
      )}
      {evaluateAll === undefined ? null : (
        <RunControls
          block={evaluateAll}
          refusalId={ids.evaluateAllRefusal}
          cardId={ids.evaluateAllCard}
          buttonTarget="evaluateAllButton"
          targets={targets}
          onRun={() => model.whyNot.evaluateAll()}
          onStop={() => model.whyNot.stop()}
          onOpenSimulator={onOpenSimulator}
          testId="qadi-whynot-evaluate-all"
        />
      )}
      {layout.omitted === undefined ? null : (
        <p className="qd-muted qd-whynot-line" data-testid="qadi-whynot-omitted">
          {layout.omitted}
        </p>
      )}
      {remedies === undefined ? null : (
        <section className="qd-whynot-section" data-testid="qadi-whynot-remedies">
          <div className="qd-insp-heading" id={ids.remedies} tabIndex={-1} ref={remember(targets, "remediesHeading")}>
            {remedies.heading}
          </div>
          <RunControls
            block={remedies}
            refusalId={ids.remediesRefusal}
            cardId={ids.remediesCard}
            buttonTarget="remediesButton"
            targets={targets}
            onRun={() => model.whyNot.verifyRemedies()}
            onStop={() => model.whyNot.stop()}
            onOpenSimulator={onOpenSimulator}
            testId="qadi-whynot-remedies-run"
          />
          {remedies.results === undefined ? null : <RemedyResultsView results={remedies.results} labelledBy={ids.remedies} />}
        </section>
      )}
    </div>
  );
}
