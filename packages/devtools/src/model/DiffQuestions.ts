/**
 * Which questions the policy diff asks: the ones the dock already knows, their weakenings, and, only
 * behind the remedies grant, strengthened ones (ADR-QD-247, ADR-QD-246's amendment, BEH-QD-1004 to BEH-QD-1007).
 *
 * Package-private, and pure: it builds questions and runs none, so a question is only ever evaluated
 * by `policyDiff` through `simulate`. The order is the Simulator's question, each pin's, the
 * timeline's records of the loaded policy, a weakening of each of those (`singleEdits`, which reveals
 * nothing the viewer does not hold), then the strengthenings; a question whose input equals an earlier
 * one is dropped, so the first origin wins.
 *
 * **Every question is built from what the dock can show for its subject.** A recorded question is built from its
 * calibrated seed when one has landed (`seedOf`), and the weakenings and strengthenings of it are built from that same
 * input, so a subject the seed shows holding a role is never asked as if it held nothing. A record with no calibrated
 * seed (the source cannot reproduce it, or its seed has not landed) is not a recorded question: it is asked only behind
 * the grant, as a `Synthesised` question carrying `of: "Recorded"` and no grants, on the replay's input (its subject id,
 * action and resource), so no row names the subject as one the record showed. A row's witness is exactly the question
 * built here and run by `policyDiff`.
 *
 * **A strengthened question is a recipe for access** (a subject that would be let in, described by
 * the grants that make it so), which the remedies permission governs (INV-QD-485, INV-QD-494). The
 * builder takes the `Granted` member of {@link RemediesGrant} as its first parameter and is called
 * only from the branch that matched it, so it cannot be reached without the grant, and without it
 * `remedyEdits` is never called and the limits say so (`StrengtheningWithheld`).
 */
import * as Arr from "effect/Array";
import * as Equal from "effect/Equal";
import * as MutableHashSet from "effect/MutableHashSet";
import type { Policy } from "@qadi/core";
import { singleEdits } from "./Edits.ts";
import { DiffLimit } from "./PolicyDiff.ts";
import type { DiffQuestion, KnownOrigin } from "./PolicyDiff.ts";
import { remedyEdits } from "./Remedies.ts";
import type { SkippedRemedy } from "./Remedies.ts";
import type { RemediesGrant } from "./RemediesGrant.ts";
import { replayInput } from "./Replay.ts";
import { composeEdits, editParts } from "./SimulationEdit.ts";
import type { SimulationEdit } from "./SimulationEdit.ts";
import type { SimulationInput } from "./SimulationInput.ts";
import type { TimelineDecision, TimelineEntry } from "./Timeline.ts";

/** The id an empty subject carries; it names nobody, and a row names such a question by its grants. */
const SYNTHESISED_SUBJECT_ID = "synthesised";

type Granted = Extract<RemediesGrant, { readonly _tag: "Granted" }>;

type KnownQuestion = Extract<DiffQuestion, { readonly from: KnownOrigin }>;

/** What the dock holds that the diff asks about. */
export interface DiffQuestionSources {
  /** The Simulator's current question, when it has one. */
  readonly simulator: SimulationInput | undefined;
  /** Each pin's question; a pin's `input` already is a `SimulationInput`. */
  readonly pins: ReadonlyArray<{ readonly input: SimulationInput }>;
  /** The timeline's entries; only decisions of the loaded policy are asked. */
  readonly records: ReadonlyArray<TimelineEntry>;
  readonly loaded: Policy;
  readonly draft: Policy;
  readonly grant: RemediesGrant;
  /** The input a record's calibrated seed gives, when it has landed: the question every derived one is built from. */
  readonly seedOf?: ((record: TimelineDecision) => SimulationInput | undefined) | undefined;
}

/** The questions in order, and the limits building them set (`StrengtheningWithheld`, `Unsynthesisable`). */
export interface DiffQuestionSet {
  readonly questions: ReadonlyArray<DiffQuestion>;
  readonly limits: ReadonlyArray<DiffLimit>;
}

const known = (from: KnownOrigin, input: SimulationInput): KnownQuestion => ({
  from,
  subjectId: input.subject.id,
  input,
});

/** The decisions of `loaded` among the entries: an orphan, or a record of another policy, asks nothing. */
export const recordsOf = (records: ReadonlyArray<TimelineEntry>, loaded: Policy): ReadonlyArray<TimelineDecision> =>
  records.filter(
    (entry): entry is TimelineDecision => entry._tag === "TimelineDecision" && Equal.equals(entry.decision.policy, loaded),
  );

/**
 * What each record of the loaded policy asked: a recorded question on its calibrated seed, or, when it has none, the
 * subject id, action and resource the replay can read, which no row may name as the recorded subject.
 */
const recordedQuestions = (
  records: ReadonlyArray<TimelineEntry>,
  loaded: Policy,
  seedOf: DiffQuestionSources["seedOf"],
): { readonly seeded: ReadonlyArray<KnownQuestion>; readonly unseeded: ReadonlyArray<SynthesisTarget> } => {
  const seeded: Array<KnownQuestion> = [];
  const unseeded: Array<SynthesisTarget> = [];
  for (const entry of recordsOf(records, loaded)) {
    const seed = seedOf?.(entry);
    if (seed !== undefined) {
      seeded.push(known("Recorded", seed));
      continue;
    }
    const replay = replayInput(entry);
    if (replay._tag === "Replayable") {
      unseeded.push({ subjectId: replay.input.subject.id, of: "Recorded", input: replay.input });
    }
  }
  return { seeded, unseeded };
};

/** One weakening per grant the base holds, each naming the base's subject and origin and the grant it drops. */
const weakenings = (bases: ReadonlyArray<KnownQuestion>): ReadonlyArray<DiffQuestion> =>
  bases.flatMap((base) =>
    singleEdits(base.input).map(
      (edit): DiffQuestion => ({
        from: "Weakening",
        of: base.from,
        edit: edit.label,
        subjectId: base.subjectId,
        input: edit.apply(base.input),
      }),
    ),
  );

/**
 * The questions with no subject behind them: an empty subject asking each distinct action and
 * resource the known questions asked, or one bare question when there are none.
 */
const emptySubjectQuestions = (
  bases: ReadonlyArray<{ readonly input: SimulationInput }>,
): ReadonlyArray<SynthesisTarget> => {
  const asked = Arr.dedupeWith(
    bases.map(({ input }) => ({ action: input.action, resource: input.resource })),
    Equal.equals,
  );
  return (asked.length === 0 ? [{ action: undefined, resource: undefined }] : asked).map(
    ({ action, resource }): SynthesisTarget => ({
      subjectId: SYNTHESISED_SUBJECT_ID,
      of: undefined,
      input: {
        subject: { id: SYNTHESISED_SUBJECT_ID },
        ...(action === undefined ? {} : { action }),
        ...(resource === undefined ? {} : { resource }),
      },
    }),
  );
};

/** What a strengthening is built on: a known question, named by its origin, or an empty subject, which names nobody. */
interface SynthesisTarget {
  readonly subjectId: string;
  readonly of: KnownOrigin | undefined;
  readonly input: SimulationInput;
}

/** Every remedy on its own, and, when there are several, all of them composed as a combined fix is. */
const fixesOf = (edits: ReadonlyArray<SimulationEdit>): ReadonlyArray<SimulationEdit> => {
  const [first, ...rest] = edits;
  return first === undefined || rest.length === 0 ? edits : [...edits, rest.reduce(composeEdits, first)];
};

/**
 * Strengthened questions for each target, from the remedies of the draft and of the loaded policy.
 *
 * Both policies' remedies are used: what the draft asks for is what the draft newly lets in, and what
 * the loaded policy asks for is what the draft may have stopped letting in. The first parameter is the
 * grant, as a type: the function is reachable only from the branch that matched `Granted`.
 *
 * shortcut: a combined fix composes every edit one sweep built, not each branch's own, so a subject
 * built for an `anyOf` of several `allOf`s holds more than one branch needs; upgrade when a sweep can
 * name a branch without a trace.
 */
const strengthenings = (
  _grant: Granted,
  loaded: Policy,
  draft: Policy,
  targets: ReadonlyArray<SynthesisTarget>,
): { readonly questions: ReadonlyArray<DiffQuestion>; readonly skipped: ReadonlyArray<SkippedRemedy> } => {
  const skipped: Array<SkippedRemedy> = [];
  const questions = targets.flatMap((target) =>
    [draft, loaded].flatMap((policy) => {
      const sweep = remedyEdits(policy, target.input);
      skipped.push(...sweep.skipped);
      return fixesOf(sweep.edits).map(
        (fix): DiffQuestion => ({
          from: "Synthesised",
          subjectId: target.subjectId,
          input: fix.apply(target.input),
          grants: editParts(fix).map((part) => part.label),
          of: target.of,
        }),
      );
    }),
  );
  return { questions, skipped: Arr.dedupeWith(skipped, (a, b) => a.requirement === b.requirement) };
};

/** The first question of each input: a later one asking the same thing adds a run and no information. */
const distinctInputs = <Q extends { readonly input: SimulationInput }>(
  questions: ReadonlyArray<Q>,
): ReadonlyArray<Q> => {
  const seen = MutableHashSet.empty<SimulationInput>();
  return questions.filter((question) => {
    if (MutableHashSet.has(seen, question.input)) return false;
    MutableHashSet.add(seen, question.input);
    return true;
  });
};

/**
 * Builds the diff's questions in order, and says what was not built.
 *
 * With `NotGranted` no strengthened question exists and `remedyEdits` is not called; with `Granted`
 * the requirements it could not build an edit for are counted in `Unsynthesisable`. `NoBase` is the
 * diff's own reading of the questions it ran (`policyDiff`), because it depends on the bound.
 */
export const diffQuestions = ({ simulator, pins, records, loaded, draft, grant, seedOf }: DiffQuestionSources): DiffQuestionSet => {
  const recorded = recordedQuestions(records, loaded, seedOf);
  const bases: ReadonlyArray<KnownQuestion> = distinctInputs([
    ...(simulator === undefined ? [] : [known("Simulator", simulator)]),
    ...pins.map((pin) => known("Pin", pin.input)),
    ...recorded.seeded,
  ]);

  const base = [...bases, ...weakenings(bases)];
  if (grant._tag !== "Granted") {
    return { questions: distinctInputs(base), limits: [DiffLimit.StrengtheningWithheld()] };
  }
  const targets: ReadonlyArray<SynthesisTarget> = bases.map(({ subjectId, from, input }) => ({ subjectId, of: from, input }));
  const strengthened = strengthenings(grant, loaded, draft, [...targets, ...emptySubjectQuestions([...bases, ...recorded.unseeded])]);
  // A record without a seed names nobody it could show: asked only behind the grant, as the synthesised question it is.
  const bare = recorded.unseeded.map(
    ({ subjectId, of, input }): DiffQuestion => ({ from: "Synthesised", subjectId, input, grants: [], of }),
  );
  return {
    questions: distinctInputs([...base, ...bare, ...strengthened.questions]),
    limits: strengthened.skipped.length === 0 ? [] : [DiffLimit.Unsynthesisable({ skipped: strengthened.skipped })],
  };
};
