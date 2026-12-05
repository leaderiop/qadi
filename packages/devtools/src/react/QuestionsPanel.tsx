"use client";
/**
 * Screen 7 — the React panel, keyed by question, with the instances underneath.
 *
 * This screen was scoped on the belief that a per-instance view was
 * *unobtainable*: `Atom.family` compares with `Equal.equals`, so ten
 * `<Can policy={isAdmin}>` in different places are one atom, and the library
 * cannot tell them apart. Every word of that is still true, and it establishes
 * something narrower than it was read as — that the **atom layer** cannot see
 * instances, not that nothing can. A component knows perfectly well that it
 * exists; nothing was asking it.
 *
 * So the panel now shows both, and they are different questions rather than
 * rival answers. `QadiAtoms.asked()` says what has been **asked** — the atom's
 * view, unchanged. `QadiAtoms.gates` says who is **asking**, right now, and what
 * each of them rendered. The grouping still goes through `Equal.equals`, so a
 * group is exactly an atom and the panel cannot claim two questions where the
 * evaluator sees one ([ADR-QD-053](../../../../spec/decisions/053-a-gate-can-be-found.md)).
 *
 * A reader arrives here asking "why is this button missing", which the first
 * view cannot answer and the second can — and the lens can point at the place
 * the button is not.
 *
 * A group the join cannot stand behind is listed apart, under a marker that says why: a guard
 * with no key joins no question, and guards a hash collision put together may ask different
 * ones. Neither is merged into a question's row silently (ADR-QD-239).
 */
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import type { CSSProperties, FC, ReactNode } from "react";
import { useEffect, useRef } from "react";
import type { GateInstance, Resource } from "@qadi/core";
import { policyLabel } from "../model/Catalogue.ts";
import type { ReadableStore } from "../model/ExternalStore.ts";
import type {
  GateGroup,
  GatesView,
  QuestionRow,
  QuestionsSnapshot,
  QuestionsView,
} from "../model/Gates.ts";
import { displayOfGateState, isLocatable, locatableIds } from "../model/Gates.ts";
import { HydrationDropsView, HydrationView, unwiredHydration } from "../model/HydrationView.ts";
import type { LensSession, LensSnapshot } from "../model/LensSession.ts";
import { isPicking, pickedOf } from "../model/LensSession.ts";
import { DiagnosticsNotice, diagnosticsRootProps } from "./DiagnosticsNotice.tsx";
import type { DiagnosticsNoticeProps } from "./DiagnosticsNotice.tsx";
import { button, colors, font, muted } from "./theme.ts";
import { useLens } from "./useLens.ts";
import { useStoreSnapshot } from "./useStoreSnapshot.ts";
import { treatmentOf } from "./VerdictTreatment.ts";

export type { AskedQuestionLike } from "../model/Gates.ts";

export interface QuestionsPanelProps {
  /**
   * The dock model's readout: one snapshot of the asked questions joined with the guards asking them.
   *
   * The model reads the question source and the gate registry at one moment, so a
   * row never pairs a question from one moment with a guard from another. A guard
   * registry handed over absent, or listing nothing because the provider is not
   * instrumented, is the snapshot's `gates` view, and those two states are
   * distinguished because one is a missing prop and the other a missing prop
   * **on the provider**, with different fixes.
   */
  readonly questions: ReadableStore<QuestionsSnapshot>;
  /**
   * The highlight lens this panel draws through and picks into.
   *
   * The dock model's, so a pick outlives the panel: leaving the tab and coming back finds the
   * guard still marked.
   */
  readonly lens: LensSession;
  /**
   * The dock model's hydration view, worked out from the reading and the poll's status.
   *
   * Absent, the block shows the unwired advice, which is what a dock with no counts and no
   * poll shows. `mismatched` in the counts is the verdict-disagreement count a host used to
   * accumulate itself from `onHydrationMismatch`, before anything in `@qadi/react` counted:
   * the metric is written whether or not a reporter is supplied.
   */
  readonly hydration?: ReadableStore<HydrationView> | undefined;
  /** Wired to `useInvalidate`. Absent means the button is not shown. */
  readonly onInvalidate?: (() => void) | undefined;
  /**
   * The dock's diagnostics status and restart, stated by the shared notice.
   *
   * Required, so a screen cannot forget it.
   */
  readonly diagnostics: DiagnosticsNoticeProps;
}

/** What the hydration block reads before any sample was taken. */
const NO_COUNTS_YET = "no counts read yet.";

const GATES_ABSENT_TEXT =
  "No live guards were handed to the dock. Pass gates — usually atoms.gates, from @qadi/react — to list who is asking.";
const GATES_EMPTY_TEXT =
  "No guard is registered. Pass instrument to QadiProvider to let them say that they exist.";

const row: CSSProperties = {
  display: "flex",
  gap: 8,
  alignItems: "baseline",
  padding: "3px 0",
  borderBottom: `1px solid ${colors.border}`,
};

export const QuestionsPanel: FC<QuestionsPanelProps> = ({
  questions,
  lens,
  hydration,
  onInvalidate,
  diagnostics,
}) => {
  const shown = useStoreSnapshot(hydration ?? unwiredHydration);
  const read = useLens(lens, questions);

  const view: LensView = { session: lens, snapshot: read.lens };

  return (
    <div {...diagnosticsRootProps(diagnostics.status)} data-testid="qadi-questions">
      <DiagnosticsNotice {...diagnostics} />
      <p style={{ ...muted, fontSize: font.sizeSmall, marginTop: 0 }} data-testid="qadi-keying-note">
        {/* Said up front, because a reader counting rows against components in
            their tree would otherwise conclude the panel is broken. Both halves
            have to be said: the row count is questions, the nested count is
            components, and they are different numbers on purpose. */}
        One row per <em>question</em>, not per component. Atoms are keyed
        structurally, so ten gates on the same policy are one atom — that is what
        the evaluator sees. The guards asking each question are listed underneath.
      </p>

      {gatesBlock(read.questions.gates)(view)}

      <FlaggedGroups groups={read.questions.groups} lens={view} />

      {questionsBlock(read.questions.questions)(view)}

      <Hydration view={shown} />

      {onInvalidate === undefined ? null : (
        <button
          type="button"
          style={{ ...button(false), marginTop: 8 }}
          data-testid="qadi-invalidate"
          onClick={onInvalidate}
        >
          invalidate all
        </button>
      )}
    </div>
  );
};

/** The session the panel drives and the snapshot it shows, read once per render. */
interface LensView {
  readonly session: LensSession;
  readonly snapshot: LensSnapshot;
}

const gatesNote = (text: string) => (): ReactNode => (
  <p style={{ ...muted, fontSize: font.sizeSmall }} data-testid="qadi-gates-absent">
    {text}
  </p>
);

/** The gates block for one view, built once; a new view is a compile error here. */
const gatesBlock: (view: GatesView) => (lens: LensView) => ReactNode = Match.type<GatesView>().pipe(
  Match.tagsExhaustive({
    Absent: () => gatesNote(GATES_ABSENT_TEXT),
    Empty: () => gatesNote(GATES_EMPTY_TEXT),
    Listed: () => (lens: LensView) => <PickButton lens={lens} />,
    // The precedent's wording and colour: `ServicesPanel`'s `qadi-wiring-failed`.
    Failed: ({ reason }) => () => (
      <p style={{ ...muted, color: colors.error }} data-testid="qadi-gates-failed">
        The registry handed to the dock threw, so who is asking cannot be shown: {reason}
      </p>
    ),
  }),
);

/** The questions block for one view, built once; a new view is a compile error here. */
const questionsBlock: (view: QuestionsView) => (lens: LensView) => ReactNode = Match.type<QuestionsView>().pipe(
  Match.tagsExhaustive({
    Absent: () => () => (
      <p style={muted} data-testid="qadi-questions-absent">
        No atom set was handed to the dock. Pass <code>questions</code> — usually{" "}
        <code>atoms.asked()</code> — to list what has been asked.
      </p>
    ),
    Empty: () => () => (
      <p style={muted} data-testid="qadi-questions-empty">
        Nothing has been asked yet. A question appears here the first time a
        component reads its decision.
      </p>
    ),
    Rows: (view) => (lens: LensView) =>
      view.rows.map((entry, index) => (
        <Question key={`${policyLabel(entry.question.policy)}-${index}`} entry={entry} lens={lens} />
      )),
    // The sibling of `gatesBlock`'s `qadi-gates-failed`: same style, same shape of sentence.
    Failed: ({ reason }) => () => (
      <p style={{ ...muted, color: colors.error }} data-testid="qadi-questions-failed">
        The questions handed to the dock threw, so what has been asked cannot be shown: {reason}
      </p>
    ),
  }),
);

/** What each flag says: the marker's visible text, and the sentence a screen reader gets. */
interface FlagText {
  readonly text: string;
  readonly label: string;
}

const NOT_KEYABLE: FlagText = { text: "not keyable", label: "not keyable: joins no question" };
const COLLIDED: FlagText = {
  text: "hash collision",
  label: "hash collision: these guards may ask different questions",
};

const Flag: FC<{ readonly flag: FlagText; readonly testId: string }> = ({
  flag,
  testId,
}) => (
  <span
    role="note"
    aria-label={flag.label}
    title={flag.label}
    style={{ color: colors.error, fontSize: font.sizeSmall }}
    data-testid={testId}
  >
    {flag.text}
  </span>
);

/** The groups the join cannot stand behind, each with its guards; nothing when every group is plain. */
const FlaggedGroups: FC<{ readonly groups: ReadonlyArray<GateGroup>; readonly lens: LensView }> = ({
  groups,
  lens,
}) => {
  const flagged = groups.filter((group) => Option.isNone(group.key) || group.collided);
  return flagged.length === 0 ? null : (
    <div data-testid="qadi-flagged-groups">
      {flagged.map((group, index) => (
        <div key={`${group.label}-${index}`} data-testid="qadi-flagged-group">
          <div style={row}>
            <span>{group.label}</span>
            <span style={{ ...muted, fontSize: font.sizeSmall }}>
              {group.resource === undefined ? "no resource" : resourceOf(group.resource)}
            </span>
            {Option.isNone(group.key) ? <Flag flag={NOT_KEYABLE} testId="qadi-group-unkeyable" /> : null}
            {group.collided ? <Flag flag={COLLIDED} testId="qadi-group-collided" /> : null}
          </div>
          {group.instances.map((instance) => (
            <InstanceRow
              key={instance.id}
              instance={instance}
              picked={pickedOf(lens.snapshot) === instance.id}
              session={lens.session}
            />
          ))}
        </div>
      ))}
    </div>
  );
};

/** One question, and the guards currently asking it. */
const Question: FC<{
  readonly entry: QuestionRow;
  readonly lens: LensView;
}> = ({ entry, lens }) => {
  const { question, asking } = entry;
  // `undefined`: the registry could not be read, so this row says nothing about who is asking.
  const locatable = (asking ?? []).filter(isLocatable);

  return (
    <div data-testid="qadi-question-block">
      <div style={row} data-testid="qadi-question">
        <span>{policyLabel(question.policy)}</span>
        <span style={{ ...muted, fontSize: font.sizeSmall }} data-testid="qadi-question-scope">
          {question.resource === undefined ? "no resource" : resourceOf(question.resource)}
        </span>
        {asking === undefined ? null : asking.length === 0 ? (
          <span style={{ ...muted, fontSize: font.sizeSmall }} data-testid="qadi-question-unmounted">
            {/* Not an error. A component that asked and then unmounted leaves
                its question behind in the atom layer. */}
            asked, nothing mounted
          </span>
        ) : (
          <button
            type="button"
            style={{ ...button(false), fontSize: font.sizeSmall }}
            data-testid="qadi-highlight"
            disabled={locatable.length === 0}
            title={
              locatable.length === 0
                ? "only hooks are asking this, and a hook has no element to point at"
                : undefined
            }
            onClick={() => {
              lens.session.highlight(locatableIds(asking));
            }}
          >
            highlight {locatable.length}
          </button>
        )}
      </div>

      {(asking ?? []).map((instance) => (
        <InstanceRow
          key={instance.id}
          instance={instance}
          picked={pickedOf(lens.snapshot) === instance.id}
          session={lens.session}
        />
      ))}
    </div>
  );
};

/** One guard, and whether the reader just picked it off the page. */
const InstanceRow: FC<{
  readonly instance: GateInstance;
  readonly picked: boolean;
  readonly session: LensSession;
}> = ({ instance, picked, session }) => {
  const node = useRef<HTMLDivElement | null>(null);
  const state = displayOfGateState(instance.state);
  const treatment = treatmentOf(state);

  useEffect(() => {
    // The row reveals itself, from its own ref. The panel looking its rows up
    // by attribute would be re-inventing the string lookup `Lens.ts` avoids, in
    // the one place a ref is trivially at hand. Only for the pick the session armed, so a
    // row that is marked again on a return to the panel does not scroll a second time.
    if (picked && session.takeReveal(instance.id)) node.current?.scrollIntoView({ block: "nearest" });
  }, [picked, session, instance.id]);

  return (
    <div
      ref={node}
      data-testid="qadi-instance"
      data-qadi-picked={picked ? "true" : undefined}
      style={{
        ...row,
        paddingLeft: 14,
        borderBottom: "none",
        ...(picked ? { background: colors.disagree } : {}),
      }}
    >
      <span style={{ ...muted, fontSize: font.sizeSmall }}>{instance.kind}</span>
      <span
        style={{ color: treatment.ink, fontWeight: treatment.weight }}
        data-testid="qadi-instance-state"
        data-treatment={state}
      >
        {/* Its own name, even when unrecognised: a wrong label is visible. */}
        {instance.state}
      </span>
      {isLocatable(instance) ? null : (
        <span style={{ ...muted, fontSize: font.sizeSmall }} data-testid="qadi-instance-unlocatable">
          {/* Enumerable and not locatable. Said, or the disabled highlight
              button above looks like a bug. */}
          no element — a hook has no node of its own
        </span>
      )}
    </div>
  );
};

const PickButton: FC<{ readonly lens: LensView }> = ({ lens }) => {
  const picking = isPicking(lens.snapshot);
  return (
    <div style={{ marginBottom: 6 }}>
      <button
        type="button"
        style={{ ...button(picking), fontSize: font.sizeSmall }}
        data-testid="qadi-pick"
        onClick={lens.session.toggle}
      >
        {picking ? "picking — click a control, or press Escape" : "pick a control on the page"}
      </button>
    </div>
  );
};

const heading: CSSProperties = {
  ...muted,
  fontSize: font.sizeSmall,
  textTransform: "uppercase",
  letterSpacing: 0.6,
};

/**
 * What crossed the network, and what was lost.
 *
 * All four counts are now read rather than handed in: they come from metrics
 * `@qadi/core` declares and `@qadi/react` writes, which is why this needs no
 * wiring and why the panel no longer has to say two of the three numbers are
 * unobtainable.
 *
 * `dehydrated` and `seeded` are **process-wide**, so the footer says so. On a
 * server they accumulate across every request; in a browser only `seeded` moves
 * at all, because nothing there built a payload. Subtracting one from the other
 * is a comparison a reader will attempt unprompted, so the view's scope note
 * refuses it where it would not mean anything.
 */
const Hydration: FC<{ readonly view: HydrationView }> = ({ view }) => (
  <div style={{ marginTop: 10 }} data-testid="qadi-hydration">
    <div style={heading}>hydration</div>
    {hydrationBlock(view)}
  </div>
);

/** The block for one view, built once; a new view is a compile error here. */
const hydrationBlock: (view: HydrationView) => ReactNode = Match.type<HydrationView>().pipe(
  Match.tagsExhaustive({
    // Advice to pass `diagnostics` would be wrong: it was passed, and nothing has been read yet.
    Pending: () => (
      <span style={muted} data-testid="qadi-hydration-pending">
        {NO_COUNTS_YET}
      </span>
    ),
    Unwired: () => (
      <span style={muted} data-testid="qadi-hydration-unwired">
        no counts read. Pass <code>{"diagnostics={{}}"}</code> to sample them, or{" "}
        <code>hydration</code> — the result of <code>hydrationActivity</code>,
        which needs no wiring — to fill this in.
      </span>
    ),
    Counts: (counts) => <Counts counts={counts} />,
  }),
);

/** The drops for one view, built once; a new view is a compile error here. */
const dropsBlock: (drops: HydrationDropsView) => ReactNode = Match.type<HydrationDropsView>().pipe(
  Match.tagsExhaustive({
    None: ({ text }) => (
      <div style={{ ...muted, fontSize: font.sizeSmall }} data-testid="qadi-hydration-no-drops">
        {/* Said rather than left blank: every reason is watched for, and none
            of them fired. An empty area would read as "not implemented". */}
        {text}
      </div>
    ),
    Raised: ({ rows }) => (
      <div style={{ marginTop: 4 }} data-testid="qadi-hydration-drops">
        {rows.map((drop) => (
          <div key={drop.reason} style={{ ...row, borderBottom: "none" }} data-testid="qadi-hydration-drop">
            {/* `error`, not `denySolid`: a dropped entry is a fault to chase,
                not a refusal. Colouring it as a denial would file a wiring
                bug under the one thing the dock's palette reserves for a
                policy saying no. */}
            <span style={{ color: colors.error }}>{drop.count}</span>
            <span>{drop.reason}</span>
            <span style={{ ...muted, fontSize: font.sizeSmall }}>— {drop.meaning}</span>
          </div>
        ))}
      </div>
    ),
  }),
);

/** The view the counts arm of `hydrationBlock` receives. */
type CountsView = Extract<HydrationView, { readonly _tag: "Counts" }>;

const Counts: FC<{ readonly counts: CountsView }> = ({ counts }) => (
  <>
    <div style={{ display: "flex", gap: 14, flexWrap: "wrap", padding: "2px 0" }}>
      <Count label="dehydrated" value={counts.dehydrated} testId="qadi-hydration-dehydrated" />
      <Count label="seeded" value={counts.seeded} testId="qadi-hydration-seeded" />
      <Count label="re-checked" value={counts.rechecked} testId="qadi-hydration-rechecked" />
      <Count label="mismatched" value={counts.mismatched} testId="qadi-hydration-mismatched" />
    </div>

    {counts.rate === undefined ? null : (
      <div style={{ ...muted, fontSize: font.sizeSmall }} data-testid="qadi-hydration-rate">
        {counts.rate}
      </div>
    )}

    {dropsBlock(counts.drops)}

    <div style={{ ...muted, fontSize: font.sizeSmall }} data-testid="qadi-hydration-scope">
      {/* The reader will try to subtract one from the other, so the shape of
          the numbers has to be stated before they do. */}
      {counts.scope}
    </div>
  </>
);

const Count: FC<{
  readonly label: string;
  readonly value: number;
  readonly testId: string;
}> = ({ label, value, testId }) => (
  <span data-testid={testId}>
    <span style={{ fontWeight: 600 }}>{value}</span>
    <span style={{ ...muted, marginLeft: 4, fontSize: font.sizeSmall }}>{label}</span>
  </span>
);

const resourceOf = (resource: Resource): string => {
  const id = resource["id"];
  return typeof id === "string" ? id : Object.keys(resource).join(", ");
};
