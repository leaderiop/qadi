/**
 * One runner per devtools feature that produces a verdict, and the reference they are compared with.
 *
 * A runner asks its feature a question and returns what the feature said as rows. A row carries
 * the question the verdict answers, which is not always the corpus question: a what-if edit asks
 * about an edited input. `reference` evaluates a question with `@qadi/core`'s `evaluate` through
 * the sealed `evaluationEnvironment`, sharing nothing with the devtools model it checks.
 * A verdict is compared on all three parts: the decision tag, the failure tag and the obligations
 * in the order `evaluate` produces them.
 */
import * as Arr from "effect/Array";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as HashMap from "effect/HashMap";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as Predicate from "effect/Predicate";
import * as FastCheck from "fast-check";
import {
  anyOf,
  currentSubjectLayer,
  Decided,
  evaluate,
  evaluationEnvironment,
  Failed,
  fixturePortsLayer,
  hasRole,
  isAllowed,
  makeSubject,
  mergePorts,
  PORT_NAMES,
  PortReply,
  scriptedPort,
  tabulatePorts,
} from "@qadi/core";
import type { Decision, EvaluationOutcome, Obligation } from "@qadi/core";
import { CandidateSubject } from "../../src/model/Candidates.ts";
import { diffQuestions } from "../../src/model/DiffQuestions.ts";
import { singleEdits } from "../../src/model/Edits.ts";
import { exportTest, ExportSource } from "../../src/model/ExportTest.ts";
import { makeExplorerSession } from "../../src/model/ExplorerSession.ts";
import { makeExternalStore } from "../../src/model/ExternalStore.ts";
import { replayAgainst } from "../../src/model/ImpactReplay.ts";
import { inspectEntry } from "../../src/model/Inspect.ts";
import { accessMatrix } from "../../src/model/Matrix.ts";
import type { MatrixCell } from "../../src/model/Matrix.ts";
import { changesOf } from "../../src/model/OutcomeChange.ts";
import { PortFault } from "../../src/model/PortFaults.ts";
import type { FaultSet } from "../../src/model/PortFaults.ts";
import type { InspectNode } from "../../src/model/Inspect.ts";
import { makePinSession, memoryPinStorage } from "../../src/model/PinSession.ts";
import type { PinBadge } from "../../src/model/Pins.ts";
import { policyDiff } from "../../src/model/PolicyDiff.ts";
import type { DiffQuestion, DiffRow, KnownOrigin } from "../../src/model/PolicyDiff.ts";
import { remedyEdits } from "../../src/model/Remedies.ts";
import { Grant } from "../../src/model/Grants.ts";
import { replayInput } from "../../src/model/Replay.ts";
import { replaySeed } from "../../src/model/ReplaySeed.ts";
import { capturing } from "../../src/model/Capture.ts";
import { sandboxLayer } from "../../src/model/Sandbox.ts";
import { makeSandboxLane } from "../../src/model/SandboxLane.ts";
import { simulate } from "../../src/model/Simulation.ts";
import { FIELD_ORDER, SIMULATION_FIELDS } from "../../src/model/SimulationFields.ts";
import type { SimulationOptions } from "../../src/model/Simulation.ts";
import { applyEdits } from "../../src/model/SimulationEdit.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { makeSimulationSession } from "../../src/model/SimulationSession.ts";
import { fixtures, live, prepareSource, snapshot } from "../../src/model/SimulationSource.ts";
import type { SandboxSource } from "../../src/model/Sandbox.ts";
import { whatIf } from "../../src/model/WhatIf.ts";
import { whoCanRun } from "../../src/model/WhoCan.ts";
import type { WhoCan } from "../../src/model/WhoCan.ts";
import { subPolicyAt, whyNot } from "../../src/model/WhyNot.ts";
import type { RemedyResult } from "../../src/model/WhyNotRun.ts";
import { verifyRemedies } from "../../src/model/WhyNotRun.ts";
import { decisionRecord, settleTurns } from "../helpers.ts";
import { entryOf, sighting } from "../simulationFixtures.ts";
import { mcp } from "./mcpRunner.ts";
import { ARBITRARY_SEED, weakeningOf } from "./arbitraries.ts";
import type { AgreementFeature } from "./AgreementFeature.ts";
import type { Question } from "./corpus.ts";

/** What a feature says a question decides. */
export interface Verdict {
  readonly decision: "Allow" | "Deny" | undefined;
  readonly failure: string | undefined;
  readonly obligations: ReadonlyArray<Obligation>;
}

/** A verdict, and the question it answers. */
export interface Row {
  readonly name: string;
  readonly question: Question;
  readonly verdict: Verdict;
}

export type Runner = (question: Question) => Effect.Effect<ReadonlyArray<Row>>;

// A denial owes nothing (`Deny` carries no obligations).
const decided = (decision: Decision): Verdict => ({
  decision: decision._tag,
  failure: undefined,
  obligations: decision._tag === "Allow" ? decision.obligations : [],
});

export const verdictOf: (outcome: EvaluationOutcome) => Verdict = Match.type<EvaluationOutcome>().pipe(
  Match.tagsExhaustive({
    Decided: (o) => decided(o.decision),
    Failed: (o) => ({ decision: undefined, failure: o.error._tag, obligations: [] }),
  }),
);

/** The ports a question is answered from: its own, else the fixtures its input carries. */
const portsOfQuestion = (question: Question) =>
  question.ports ??
  fixturePortsLayer({
    AttributeResolver: { answers: question.input.attributes },
    RelationshipResolver: { answers: question.input.relationships },
    DecisionHistory: { answers: question.input.history },
    SignatureHistory: { answers: question.input.signatures },
  });

/** The subject a question asks as. */
const subjectOfQuestion = ({ input: { subject } }: Question) =>
  makeSubject({
    id: subject.id,
    roles: subject.roles ?? [],
    permissions: subject.permissions ?? [],
    attributes: subject.attributes ?? {},
  });

/** What `evaluate` decides for a question, through the sealed environment: the decision or the failure. */
const evaluated = (question: Question) => {
  const { resource, action } = question.input;
  return evaluate(question.policy, {
    ...(resource === undefined ? {} : { resource }),
    ...(action === undefined ? {} : { action }),
  }).pipe(
    Effect.provide(
      Layer.merge(
        currentSubjectLayer(subjectOfQuestion(question)),
        evaluationEnvironment({ ports: portsOfQuestion(question), idPrefix: "ref", clock: Layer.empty, shadow: "sealed" }),
      ),
    ),
    Effect.result,
  );
};

/** What `evaluate` decides for a question, through the sealed environment. */
export const reference = (question: Question): Effect.Effect<Verdict> =>
  evaluated(question).pipe(
    Effect.map((result) =>
      result._tag === "Success"
        ? decided(result.success)
        : { decision: undefined, failure: result.failure._tag, obligations: [] },
    ),
  );

/** What `evaluate` decides for a question, as the outcome `changesOf` reads. */
const evaluatedOutcome = (question: Question) =>
  evaluated(question).pipe(
    Effect.map((result) =>
      result._tag === "Success" ? new Decided({ decision: result.success }) : new Failed({ error: result.failure }),
    ),
  );

const optionsOf = (question: Question): SimulationOptions | undefined =>
  question.ports === undefined ? undefined : { source: live(question.ports) };

const simulation: Runner = (question) =>
  simulate(question.policy, question.input, optionsOf(question)).pipe(
    Effect.map((outcome) => [{ name: "run", question, verdict: verdictOf(outcome) }]),
  );

/** The baseline, then each edited row, which answers the edited input and not the corpus one. */
const whatIfRows: Runner = (question) =>
  whatIf(question.policy, question.input, optionsOf(question)).pipe(
    Effect.map((report) => [
      { name: "baseline", question, verdict: verdictOf(report.baseline) },
      ...report.rows.map((row) => ({
        name: row.edit.label,
        question: { ...question, input: row.input },
        verdict: verdictOf(row.outcome),
      })),
    ]),
  );

/**
 * A logged record of the question, replayed. The question the row answers is built from the
 * record's own fields, not from `replayInput`'s answer, so a field `replayInput` drops or
 * garbles disagrees with `evaluate` of what the record says was asked. A record carries the
 * subject's id and nothing else about them, so the replay asks as that bare subject.
 */
const replay: Runner = (question) => {
  if (question.unkeyable === true) return Effect.succeed([]);
  const { subject, action, resource } = question.input;
  const record = decisionRecord({
    policy: question.policy,
    subjectId: subject.id,
    ...(action === undefined ? {} : { action }),
    ...(resource === undefined ? {} : { resource }),
  });
  const replayed = replayInput(entryOf(record));
  if (replayed._tag !== "Replayable") return Effect.die("a decision record was not replayable");
  return simulate(replayed.policy, replayed.input, optionsOf(question)).pipe(
    Effect.map((outcome) => [
      {
        name: "replay",
        question: {
          ...question,
          input: {
            subject: { id: subject.id },
            ...(action === undefined ? {} : { action }),
            ...(resource === undefined ? {} : { resource }),
          },
        },
        verdict: verdictOf(outcome),
      },
    ]),
  );
};

/** What the remedy table claims of an input a remedy built: it decides Allow, owing nothing. */
const REMEDIED: Verdict = { decision: "Allow", failure: undefined, obligations: [] };

/**
 * One row per remedy the table offers. A question on a replaced port has none: a remedy edits
 * the fixture data and a replacement ignores it.
 */
const remedies: Runner = (question) =>
  Effect.succeed(
    question.ports === undefined
      ? remedyEdits(question.policy, question.input).edits.map((edit) => ({
          name: edit.label,
          question: { ...question, input: edit.apply(question.input) },
          verdict: REMEDIED,
        }))
      : [],
  );

/** What a recorded node says its part decided, in the shape a verdict has. */
const recordedVerdict = (node: InspectNode): Verdict => ({
  decision: node.status === "Allowed" ? "Allow" : "Deny",
  failure: undefined,
  obligations: node.status === "Allowed" ? node.obligations : [],
});

/** What a remedy's result claims its edited question decides: its own run's answer, read as a verdict. */
const claimed: (result: RemedyResult) => Verdict = (result) =>
  Match.value(result).pipe(
    Match.tagsExhaustive({
      VerifiedAllow: (): Verdict => ({ decision: "Allow", failure: undefined, obligations: [] }),
      RestsOnUnsupplied: ({ verdict }): Verdict => ({ decision: verdict, failure: undefined, obligations: [] }),
      DoesNotSuffice: ({ verdict }): Verdict => ({
        decision: verdict === "Deny" ? "Deny" : undefined,
        failure: verdict === "Deny" ? undefined : `a remedy that did not suffice read ${verdict}`,
        obligations: [],
      }),
      CouldNotVerify: ({ error }): Verdict => ({ decision: undefined, failure: error, obligations: [] }),
    }),
  );

const nodeAt = (root: InspectNode, path: string): InspectNode | undefined => {
  const stack = [root];
  for (let next = stack.pop(); next !== undefined; next = stack.pop()) {
    if (next.path === path) return next;
    stack.push(...next.children);
  }
  return undefined;
};

/**
 * What why-not says about a denied question, every part of it checked against `evaluate`.
 *
 * A decision is recorded from a real evaluation and read by `whyNot`. Then one row per denied leaf
 * of a listed branch and per blocker: the question is that part's own sub-policy under the same
 * input, and the verdict is the one the recorded node holds, so a part that does not decide alone
 * as it did inside the whole disagrees (the claim that a branch can be run context-free). Then one
 * row per verified remedy: the question is the whole policy with the remedy's edits applied, and
 * the verdict is what its result claims. A question that did not deny, or cannot be logged, has none.
 */
const whyNotRows: Runner = (question) =>
  Effect.gen(function* () {
    if (question.unkeyable === true) return [];
    const result = yield* evaluated(question);
    if (result._tag !== "Success" || isAllowed(result.success)) return [];
    const { subject, action, resource } = question.input;
    const entry = entryOf(
      decisionRecord({
        policy: question.policy,
        subjectId: subject.id,
        ...(action === undefined ? {} : { action }),
        ...(resource === undefined ? {} : { resource }),
        outcome: new Decided({ decision: result.success }),
      }),
    );
    const reading = whyNot(entry);
    const root = inspectEntry(entry);
    if (reading._tag !== "Denied" || root === undefined) {
      return yield* Effect.die(`${question.name}: a denial read as ${reading._tag}`);
    }

    const parts = [
      ...Arr.dedupeWith(
        reading.branches.flatMap((branch) => branch.denied),
        (a, b) => a.path === b.path,
      ).map((leaf) => ({ name: `leaf ${leaf.path}`, node: leaf })),
      ...reading.blockers.flatMap((blocker) => {
        const node = nodeAt(root, blocker.path);
        return node === undefined ? [] : [{ name: `${blocker._tag} ${blocker.path}`, node }];
      }),
    ].flatMap(({ name, node }) => {
      const policy = subPolicyAt(question.policy, root, node);
      return policy === undefined
        ? []
        : [{ name, question: { ...question, policy }, verdict: recordedVerdict(node) }];
    });

    const source =
      question.ports === undefined
        ? prepareSource("Fixtures", { ports: undefined, capture: undefined })
        : prepareSource("Live", { ports: question.ports, capture: undefined });
    const report = yield* verifyRemedies(entry, reading, question.input, source);
    if (report._tag !== "Verified") {
      return yield* Effect.die(`${question.name}: remedies read ${report._tag}`);
    }
    return [
      ...parts,
      ...report.remedies.map((remedy) => ({
        name: `${remedy.kind} ${remedy.label}`,
        question: { ...question, input: applyEdits(question.input, remedy.edits) },
        verdict: claimed(remedy.result),
      })),
    ];
  });

/**
 * What a pin's badge says, in the shape a verdict has. A badge keeps the duties' ids and not the
 * duties, so each id is read as the duty `evaluate` owes under that id, and an id `evaluate` does not
 * owe stays a bare duty that disagrees.
 */
const badgeVerdict = (badge: PinBadge, owed: Verdict): Verdict =>
  Match.value(badge).pipe(
    Match.tagsExhaustive({
      Allowed: ({ obligations }): Verdict => ({
        decision: "Allow",
        failure: undefined,
        obligations: obligations.map(
          (id) => owed.obligations.find((duty) => duty.id === id) ?? { id, attributes: {}, advisory: false },
        ),
      }),
      Denied: (): Verdict => ({ decision: "Deny", failure: undefined, obligations: [] }),
      Failed: ({ error }): Verdict => ({ decision: undefined, failure: error, obligations: [] }),
      Pending: (): Verdict => ({ decision: undefined, failure: "a pin still pending", obligations: [] }),
      Unresolved: (): Verdict => ({ decision: undefined, failure: "a pin that was not run", obligations: [] }),
    }),
  );

/**
 * The question pinned with an expectation and read through the pin session. A pin runs only under
 * fixtures (INV-QD-491), so a question on replaced ports has no row, and a subject id no JSON can
 * carry cannot be pinned at all.
 */
const pins: Runner = (corpus) => {
  if (corpus.ports !== undefined || corpus.unkeyable === true) return Effect.succeed([]);
  // A pin cannot run without an action, so a corpus question that names none is asked as a read, and the row says so.
  const question: Question = { ...corpus, input: { ...corpus.input, action: corpus.input.action ?? "read" } };
  return Effect.scoped(
    Effect.gen(function* () {
      const sightings = [{ ...sighting(question.policy), label: question.name }];
      const session = yield* makePinSession({
        storage: memoryPinStorage(),
        sightings: makeExternalStore(sightings),
        explorer: makeExplorerSession({ sightings }),
        simulation: yield* makeSimulationSession({ sightings }),
        declared: () => ({ [question.name]: question.policy }),
      });
      const made = session.pin({
        policy: question.policy,
        input: question.input,
        source: "Fixtures",
        name: question.name,
        origin: { _tag: "Simulator" },
        unseeded: undefined,
      });
      if (made._tag !== "Pinned") return yield* Effect.die(`${question.name}: pinned as ${made._tag}`);
      session.expect(made.pin.id, "Allow");
      yield* settleTurns;
      const [row] = session.getSnapshot().rows;
      if (row === undefined) return yield* Effect.die(`${question.name}: no row`);
      return [{ name: "pin", question, verdict: badgeVerdict(row.badge, yield* reference(question)) }];
    }),
  );
};

/**
 * The decision `simulate` records for the question, exported as a test. An export that reproduces its
 * recorded outcome writes a question, and that question is what `evaluate` is asked: the input the
 * text runs: the seed's when the record's seed reproduces it, else the record's own fields
 * (`replayInput`, a bare subject) with each field a replay cannot seed given the empty stand-in
 * the text declares, and the verdict is the recorded one. An export that does not reproduce is written
 * skipped, claims nothing and has no row; an unkeyable subject cannot be logged.
 */
const exportTestRows: Runner = (question) =>
  Effect.gen(function* () {
    if (question.unkeyable === true) return [];
    const { subject, action, resource } = question.input;
    const outcome = yield* simulate(question.policy, question.input, optionsOf(question));
    const entry = entryOf(
      decisionRecord({
        policy: question.policy,
        subjectId: subject.id,
        ...(action === undefined ? {} : { action }),
        ...(resource === undefined ? {} : { resource }),
        outcome,
      }),
    );
    const exported = yield* exportTest(ExportSource.Decision({ entry }));
    if (exported._tag !== "Exported" || !exported.reproduces) return [];
    const replayed = replayInput(entry);
    if (replayed._tag !== "Replayable") return yield* Effect.die(`${question.name}: a decision record was not replayable`);
    // A record whose seed reproduces it is exported on the seed's input; any other, on the replay's with an empty stand-in per field.
    if (entry._tag !== "TimelineDecision") return yield* Effect.die(`${question.name}: a decision record was not a decision`);
    const seed = yield* replaySeed(entry);
    const written =
      seed._tag === "Calibrated"
        ? seed.input
        : FIELD_ORDER.reduce((input, field) => SIMULATION_FIELDS[field].write(input, []), replayed.input);
    return [{ name: "export", question: { ...question, input: written }, verdict: verdictOf(outcome) }];
  });

/** The input a diff question must hold: its known origin's own, or that with the one grant a weakening names dropped. */
const anchorOf = (
  witness: DiffQuestion,
  asked: Readonly<Record<KnownOrigin, SimulationInput | undefined>>,
): SimulationInput | undefined => {
  if (witness.from === "Synthesised") return undefined;
  if (witness.from !== "Weakening") return asked[witness.from];
  const base = asked[witness.of];
  return base === undefined ? undefined : singleEdits(base).find((edit) => edit.label === witness.edit)?.apply(base);
};

/**
 * A diff of the corpus policy against a fixed weakening of it, every question it reports re-asked of
 * `evaluate`. The draft adds the role `contractor` as another way in, and the question set holds the
 * question as asked, a copy of it whose subject also holds that role (so the draft has someone to let
 * in), and the weakenings of each. A reported question is a widening's witness, a narrowing's or a
 * failure's, and gives two rows: the loaded outcome, the question under the loaded policy, and the draft
 * outcome, the same question under the draft. A diff runs under fixtures, so a question on replaced ports
 * has no row, as for a pin.
 *
 * Every reported question must also be the one it says it is: a witness of a known origin is the very input of the
 * question that origin asked, and a weakening is that input with the one grant its label names dropped, so no row
 * names a subject its question did not ask about (INV-QD-478). And every row must be the class of change it says it
 * is, in the direction of its list: `evaluate`'s own outcome of the witness under each policy, read through
 * `changesOf`, holds that kind running that way (INV-QD-486).
 */
const policyDiffRows: Runner = (question) =>
  Effect.gen(function* () {
    if (question.ports !== undefined) return [];
    const draft = anyOf([question.policy, hasRole("contractor")]);
    const { subject } = question.input;
    const withRole: SimulationInput = {
      ...question.input,
      subject: { ...subject, roles: [...(subject.roles ?? []), "contractor"] },
    };
    const set = diffQuestions({
      simulator: question.input,
      pins: [{ input: withRole }],
      records: [],
      loaded: question.policy,
      draft,
      grant: Grant.NotGranted(),
    });
    const result = yield* policyDiff(question.policy, draft, set.questions, { limits: set.limits });
    if (result._tag !== "Diffed") return yield* Effect.die(`${question.name}: the diff read as ${result._tag}`);
    const asked: Readonly<Record<KnownOrigin, SimulationInput | undefined>> = {
      Simulator: question.input,
      Pin: withRole,
      Recorded: undefined,
    };
    const questions = [...result.widenings, ...result.narrowings].map((row) => row.witness);
    for (const witness of [...questions, ...result.failures.map((failure) => failure.question)]) {
      const expected = anchorOf(witness, asked);
      if (expected === undefined || !Equal.equals(witness.input, expected)) {
        return yield* Effect.die(`${question.name}: a ${witness.from} witness is not the question its origin asked`);
      }
    }
    for (const [direction, rows] of [["widens", result.widenings], ["narrows", result.narrowings]] as const) {
      for (const row of rows) {
        const before = yield* evaluatedOutcome({ ...question, input: row.witness.input });
        const after = yield* evaluatedOutcome({ ...question, policy: draft, input: row.witness.input });
        if (!changesOf(before, after).some((change) => change.kind === row.kind && change[direction])) {
          return yield* Effect.die(`${question.name}: a ${row.kind} row does not ${direction === "widens" ? "widen" : "narrow"} under evaluate`);
        }
      }
    }
    const reported = [
      ...result.widenings.map((row) => ({ name: `widening ${row.kind} ${row.path}`, ...witnessOf(row) })),
      ...result.narrowings.map((row) => ({ name: `narrowing ${row.kind} ${row.path}`, ...witnessOf(row) })),
      ...result.failures.map((failure, index) => ({
        name: `failure ${index}`,
        input: failure.question.input,
        loaded: failure.loaded,
        draft: failure.draft,
      })),
    ];
    return reported.flatMap(({ name, input, loaded, draft: drafted }): ReadonlyArray<Row> => [
      { name: `${name}, loaded`, question: { ...question, input }, verdict: verdictOf(loaded) },
      { name: `${name}, draft`, question: { ...question, policy: draft, input }, verdict: verdictOf(drafted) },
    ]);
  });

/** Drafts drawn per recorded question: the replay spike's five per record. */
const REPLAY_DRAFTS = 5;

/**
 * The replay source's soundness over the corpus (ADR-QD-247 "Measured", INV-QD-495): each question is recorded under
 * fixtures and seeded, and each of five seeded weakenings of its policy is replayed against that seed. A
 * `Same` or `Changed` answer is a claim about the draft's verdict on the question's true input, so it gives a row
 * (the recorded verdict for `Same`, the draft's own for `Changed`) over the draft and the full input, which is
 * what `evaluate` is asked. A record that does not reproduce, and a draft the record cannot answer, claim
 * nothing and have no row; a question on replaced ports or with an unkeyable subject cannot be recorded under
 * fixtures, as for a pin. The drafts repeat when a question has few, and a kind is compared once.
 */
const impactReplayRows: Runner = (question) =>
  Effect.gen(function* () {
    if (question.ports !== undefined || question.unkeyable === true) return [];
    const { subject, action, resource } = question.input;
    const outcome = yield* simulate(question.policy, question.input);
    const entry = entryOf(
      decisionRecord({
        policy: question.policy,
        subjectId: subject.id,
        ...(action === undefined ? {} : { action }),
        ...(resource === undefined ? {} : { resource }),
        outcome,
      }),
    );
    if (entry._tag !== "TimelineDecision") return yield* Effect.die(`${question.name}: a decision record was not a decision`);
    const seed = yield* replaySeed(entry);
    if (seed._tag !== "Calibrated") return [];
    const drafts = new Map(
      FastCheck.sample(weakeningOf(question.policy, question.input), { seed: ARBITRARY_SEED, numRuns: REPLAY_DRAFTS }).flatMap(
        (weakened) => (weakened === undefined ? [] : [[weakened.kind, weakened.policy] as const]),
      ),
    );
    return yield* Effect.forEach([...drafts], ([kind, draft]) =>
      replayAgainst(seed, draft).pipe(
        Effect.map((result): ReadonlyArray<Row> => {
          const verdict =
            result._tag === "Same"
              ? verdictOf(seed.recorded)
              : result._tag === "Changed"
                ? verdictOf(result.after)
                : undefined;
          return verdict === undefined
            ? []
            : [{ name: `${kind} ${result._tag}`, question: { ...question, policy: draft }, verdict }];
        }),
      ),
    ).pipe(Effect.map((rows) => rows.flat()));
  });

const witnessOf = (row: DiffRow) => ({ input: row.witness.input, loaded: row.loaded, draft: row.draft });

/** What a matrix cell says a question decides: the held decision, or the failure's tag. */
const cellVerdict: (cell: MatrixCell) => Verdict = Match.type<MatrixCell>().pipe(
  Match.tagsExhaustive({
    Allow: ({ decision }) => decided(decision),
    AllowWithObligation: ({ decision }) => decided(decision),
    Deny: ({ decision }) => decided(decision),
    Failed: ({ error }) => ({
      decision: undefined,
      failure: Predicate.hasProperty(error, "_tag") ? String(error._tag) : "untagged",
      obligations: [],
    }),
    // A source that answers every request never raises it, so it is a row `evaluate` cannot agree with.
    NotCaptured: ({ port }) => ({ decision: undefined, failure: `NotCaptured ${port}`, obligations: [] }),
  }),
);

/** What a matrix asks where the corpus question names no action or no resource: a matrix has no way to ask without either. */
const MATRIX_FILL = { action: "matrix-action", resource: { id: "matrix-resource" } };

/**
 * The question asked as a one-cell matrix over the question's own ports, as a `Live` source: the matrix has no fixture form,
 * so the same ports `evaluate` is given reach it as the host's. A question that names no action or no resource is asked with
 * a stated one, and the row answers that question, which is the one `evaluate` is then asked.
 */
const matrixRows: Runner = (question) =>
  Effect.gen(function* () {
    const asked: Question = {
      ...question,
      input: {
        ...question.input,
        action: question.input.action ?? MATRIX_FILL.action,
        resource: question.input.resource ?? MATRIX_FILL.resource,
      },
    };
    const { action, resource } = asked.input;
    if (action === undefined || resource === undefined) return [];
    const result = yield* accessMatrix(
      {
        policy: asked.policy,
        candidates: [CandidateSubject.Typed({ subject: subjectOfQuestion(asked) })],
        actions: [action],
        resources: [resource],
        source: live(portsOfQuestion(asked)),
        faults: HashMap.empty(),
      },
      { catalogue: {}, grants: { remedies: Grant.NotGranted(), whoCan: Grant.NotGranted(), whyNot: Grant.NotGranted() } },
    );
    return result.entries.map((entry) => ({ name: "cell", question: asked, verdict: cellVerdict(entry.cell) }));
  });

/** What a who-can row says a question decides: the held decision, or the failure's tag. */
const whoCanVerdict: (row: WhoCan) => Verdict = Match.type<WhoCan>().pipe(
  Match.tagsExhaustive({
    Allowed: ({ decision }) => decided(decision),
    Denied: ({ decision }) => decided(decision),
    Failed: ({ error }) => ({
      decision: undefined,
      failure: Predicate.hasProperty(error, "_tag") ? String(error._tag) : "untagged",
      obligations: [],
    }),
    // A source that answers every request never raises it, so it is a row `evaluate` cannot agree with.
    NotCaptured: ({ port }) => ({ decision: undefined, failure: `NotCaptured ${port}`, obligations: [] }),
  }),
);

/**
 * The question asked of one `Typed` candidate over the question's own ports, as a `Live` source: who-can has no fixture form,
 * so the same ports `evaluate` is given reach it as the host's. A question that names no action or no resource is asked with a
 * stated one, and the row answers that question, which is the one `evaluate` is then asked.
 */
const whoCanRows: Runner = (question) =>
  Effect.gen(function* () {
    const asked: Question = {
      ...question,
      input: {
        ...question.input,
        action: question.input.action ?? MATRIX_FILL.action,
        resource: question.input.resource ?? MATRIX_FILL.resource,
      },
    };
    const { action, resource } = asked.input;
    if (action === undefined || resource === undefined) return [];
    const answer = yield* whoCanRun(
      {
        policy: asked.policy,
        action,
        resource,
        candidates: [CandidateSubject.Typed({ subject: subjectOfQuestion(asked) })],
        source: live(portsOfQuestion(asked)),
        faults: HashMap.empty(),
      },
      {},
    );
    return [...answer.allowed, ...answer.denied, ...answer.failed].map((row) => ({
      name: row._tag,
      question: asked,
      verdict: whoCanVerdict(row),
    }));
  });

/** Every port armed with the same fault: the strongest set, so a policy that reads any port meets it. */
const everyPort = <F extends PortFault>(fault: F): FaultSet<F> =>
  PORT_NAMES.reduce((set, port) => HashMap.set(set, port, fault), HashMap.empty<(typeof PORT_NAMES)[number], F>());

/**
 * What a fault does to a port, written here as a double of its own and sharing nothing with `PortFaults.ts`: the reference
 * side of the faults member evaluates over these, so a fault devtools applied wrongly disagrees with core's `evaluate`.
 * The timeout is zero, which a test clock settles at once, and its verdict is the same `Failed` a longer one gives.
 */
const doubledBy = (kind: "Fail" | "Kill" | "Timeout") =>
  mergePorts(
    tabulatePorts(
      (d) =>
        scriptedPort(
          d,
          () =>
            kind === "Fail"
              ? PortReply.fail("down")
              : kind === "Kill"
                ? PortReply.die("down")
                : PortReply.after(Duration.zero, PortReply.fail("down")),
          "reference fault",
        ).layer,
    ),
  );

/**
 * Each question asked of `simulate` under a fault armed on every port, and of `evaluate` over a double written here.
 *
 * `Fail`, `Kill` and `Timeout` run over the question's own ports as a `Live` source, the only form every question has, and
 * the reference sees the doubles instead of them. `Slow` replays an answer the dock holds, so it runs only for a question
 * answered from fixtures, and the reference is the unfaulted question: a delay is not an answer.
 */
const faultRows: Runner = (question) =>
  Effect.gen(function* () {
    const live3 = yield* Effect.forEach(["Fail", "Kill", "Timeout"] as const, (kind) =>
      simulate(question.policy, question.input, {
        source: live(portsOfQuestion(question)),
        faults: everyPort(
          kind === "Fail" ? PortFault.Fail() : kind === "Kill" ? PortFault.Kill() : PortFault.Timeout({ after: Duration.zero }),
        ),
      }).pipe(
        Effect.map((outcome) => ({
          name: kind,
          question: { ...question, ports: doubledBy(kind) },
          verdict: verdictOf(outcome),
        })),
      ),
    );
    if (question.ports !== undefined) return live3;
    const slow = yield* simulate(question.policy, question.input, { faults: everyPort(PortFault.Slow({ by: Duration.zero })) });
    return [...live3, { name: "Slow", question, verdict: verdictOf(slow) }];
  });

/**
 * What the sandbox decides for a question asked as a `Typed` subject: the decision or the failure, in the sandbox's own layer
 * with a lane of its own, so nothing is shared between two rows.
 */
export const sandboxed = (question: Question, source: SandboxSource, faults: FaultSet): Effect.Effect<Verdict> => {
  const { resource, action } = question.input;
  return evaluate(question.policy, {
    ...(resource === undefined ? {} : { resource }),
    ...(action === undefined ? {} : { action }),
  }).pipe(
    Effect.provide(
      sandboxLayer(
        {
          subject: CandidateSubject.Typed({ subject: subjectOfQuestion(question) }),
          asYourself: false,
          source,
          faults,
          holds: HashMap.empty(),
          activatedAt: 0,
        },
        { lane: makeSandboxLane(), latches: new Map() },
      ),
    ),
    Effect.result,
    Effect.map((result) =>
      result._tag === "Success"
        ? decided(result.success)
        : { decision: undefined, failure: result.failure._tag, obligations: [] },
    ),
  );
};

/** The answers a question's own ports give when it is run once, captured as a snapshot a sandbox can decide from. */
export const snapshotOf = (question: Question) =>
  Effect.gen(function* () {
    const recorder = capturing(portsOfQuestion(question));
    yield* simulate(question.policy, question.input, { source: live(recorder.layer) });
    return snapshot(yield* recorder.answers);
  });

/**
 * Each question decided in the sandbox three ways: over fixtures (only where the question is answered from them, and with the
 * input the sandbox has, a subject), over the snapshot of the question's own ports, and over that snapshot with every port failing.
 * A fixtures row is re-asked of `evaluate` for the subject-only input it was decided from, a snapshot row for the question
 * itself, and a faulted row over a double written beside the runner.
 */
const sandboxRows: Runner = (question) =>
  Effect.gen(function* () {
    const held = yield* snapshotOf(question);
    const plain = yield* sandboxed(question, held, HashMap.empty());
    const faulted = yield* sandboxed(question, held, everyPort(PortFault.Fail()));
    const rows: Array<Row> = [
      { name: "Snapshot", question, verdict: plain },
      { name: "Fail", question: { ...question, ports: doubledBy("Fail") }, verdict: faulted },
    ];
    if (question.ports !== undefined) return rows;
    const { subject, action, resource } = question.input;
    const subjectOnly: Question = {
      ...question,
      input: { subject, ...(action === undefined ? {} : { action }), ...(resource === undefined ? {} : { resource }) },
    };
    return [{ name: "Fixtures", question: subjectOnly, verdict: yield* sandboxed(subjectOnly, fixtures, HashMap.empty()) }, ...rows];
  });

export const runners: Record<AgreementFeature, Runner> = {
  simulation,
  whatIf: whatIfRows,
  replay,
  remedies,
  whyNot: whyNotRows,
  pins,
  exportTest: exportTestRows,
  policyDiff: policyDiffRows,
  impactReplay: impactReplayRows,
  matrix: matrixRows,
  whoCan: whoCanRows,
  faults: faultRows,
  sandbox: sandboxRows,
  mcp,
};
