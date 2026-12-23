/**
 * The replay source: seed a simulation from a recorded decision, and check that the seed reproduces it.
 *
 * A recorded decision carries its policy, its trace, its subject id, its action and its resource, and
 * nothing about what the subject held or what the ports answered. This source seeds a simulation from
 * the leaves the trace says were met, runs the record's own policy under that seed to see whether the
 * seed reproduces the record (calibration), and answers `Calibrated` only when it does. Anything else is
 * `Unreplayable` with a closed reason, never an answer (ADR-QD-247, BEH-QD-1010, BEH-QD-1011, INV-QD-495).
 *
 * The rules are the measured candidate's, moved without change (ADR-QD-247 "Measured", and "Owner
 * decision": the owner shipped the source as measured, though three leaf kinds, `HasRelationship`,
 * `HasActed` and `HasNotActed`, calibrate no record, because a recorded decision cannot say that a port
 * answered nothing). A record that does not reproduce reads `DoesNotReproduce`, and no guess stands in.
 *
 * **Every verdict here is the return of `simulate`.** This module reads traces and policies to join them
 * (which leaf is at which path, which were evaluated) and decides nothing a policy decides: there is no
 * `evaluate` import and no policy-tag dispatch (the requirement enumeration is `Remedies.ts`'s). The
 * module's policy-walk count is zero (`POLICY_WALK_BUDGET`).
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import { diffTraces, foldPolicy } from "@qadi/core";
import type { Decided, Policy } from "@qadi/core";
import { inspect } from "./Inspect.ts";
import type { InspectNode } from "./Inspect.ts";
import { changesOf } from "./OutcomeChange.ts";
import { remediesByPath } from "./Remedies.ts";
import { erasedInputOf } from "./Replay.ts";
import { simulate } from "./Simulation.ts";
import type { SimulationOptions } from "./Simulation.ts";
import { composeEdits } from "./SimulationEdit.ts";
import type { SimulationInput } from "./SimulationInput.ts";
import { fixtures } from "./SimulationSource.ts";
import type { TimelineDecision } from "./Timeline.ts";

/**
 * Why a record cannot be replayed. Closed: a new reason is an edit to the whole union, so a consumer
 * that words each one fails to compile until it words the new one.
 *
 * `UnrecordedLeaf` is the only reason a draft can add: it counts the leaves the draft asked that the
 * record never answered.
 */
export type UnreplayableReason = Data.TaggedEnum<{
  Withheld: {};
  RecordedFailure: {};
  Erased: {};
  DoesNotReproduce: {};
  UnrecordedLeaf: { readonly count: number };
}>;

export const UnreplayableReason = Data.taggedEnum<UnreplayableReason>();

/**
 * What the source made of one recorded decision.
 *
 * `Calibrated` holds the input a draft is run under (`input`), the recorded decision (`recorded`) and
 * the entry it came from. `Unreplayable` names why there is no such input.
 */
export type ReplaySeed = Data.TaggedEnum<{
  Calibrated: {
    readonly input: SimulationInput;
    readonly recorded: Decided;
    readonly entry: TimelineDecision;
  };
  Unreplayable: { readonly reason: UnreplayableReason };
}>;

export const ReplaySeed = Data.taggedEnum<ReplaySeed>();

/** The `Calibrated` member of a {@link ReplaySeed}. Package-private. */
export type CalibratedSeed = Extract<ReplaySeed, { readonly _tag: "Calibrated" }>;

/** Fixture answers and the deterministic clock: a replay reads no port and no wall time (INV-QD-491). */
export const REPLAY_OPTIONS: SimulationOptions = { source: fixtures, clock: "deterministic" };

const refused = (reason: UnreplayableReason): ReplaySeed => ReplaySeed.Unreplayable({ reason });

/** Every node of a policy by its trace path, beside the node itself. Package-private. */
export const nodesByPath = (policy: Policy): ReadonlyMap<string, Policy> => {
  type Below = ReadonlyArray<{ readonly at: string; readonly node: Policy }>;
  const all = foldPolicy<Below>(policy, (node, children) => {
    const found: Array<{ at: string; node: Policy }> = [{ at: "", node }];
    for (const [index, below] of children.entries()) {
      for (const one of below) found.push({ at: `.${String(index)}${one.at}`, node: one.node });
    }
    return found;
  });
  return new Map(all.map(({ at, node }) => [`$${at}`, node]));
};

/** The leaves of the tree, as `inspect` addresses them. */
const leafNodes = (root: InspectNode): ReadonlyArray<InspectNode> => {
  const found: Array<InspectNode> = [];
  const pending = [root];
  for (let node = pending.pop(); node !== undefined; node = pending.pop()) {
    if (node.kind === "Requirement") found.push(node);
    else pending.push(...node.children);
  }
  return found;
};

/** The policy's leaves that a trace evaluated, passing `keep` over each one's status. Package-private. */
export const leavesWhere = (
  policy: Policy,
  tree: InspectNode,
  keep: (node: InspectNode) => boolean,
): ReadonlyArray<Policy> => {
  const nodes = nodesByPath(policy);
  return leafNodes(tree).flatMap((node) => {
    const leaf = nodes.get(node.path);
    return keep(node) && leaf !== undefined ? [leaf] : [];
  });
};

/** The leaves of a calibrated record's policy that its trace evaluated: what the record answered. Package-private. */
export const recordedLeavesOf = (calibrated: CalibratedSeed): ReadonlyArray<Policy> => {
  const { policy } = calibrated.entry.decision;
  return leavesWhere(
    policy,
    inspect(policy, calibrated.recorded.decision.trace),
    (node) => node.status !== "NeverResolved",
  );
};

/** A record that can be seeded: the seed and the recorded decision. */
interface Seeded {
  readonly seed: SimulationInput;
  readonly recorded: Decided;
}

/**
 * The seed of a record, or why it has none.
 *
 * Refused before any run: a withheld record, a recorded failure, a record whose redaction erased any
 * of the input. Otherwise the seed is the base (subject id, action, resource) plus the edit
 * `remedyEdits` builds for each requirement whose leaf the trace says was `Allowed`.
 */
const seedOf = (entry: TimelineDecision): Seeded | ReplaySeed => {
  const record = entry.decision;
  const recorded = record.outcome;
  if (recorded._tag === "Withheld") return refused(UnreplayableReason.Withheld());
  if (recorded._tag === "Failed") return refused(UnreplayableReason.RecordedFailure());
  if (erasedInputOf(record.erased) !== undefined) return refused(UnreplayableReason.Erased());

  const base: SimulationInput = {
    subject: { id: record.subjectId },
    ...(record.action === undefined ? {} : { action: record.action }),
    ...(record.resource === undefined ? {} : { resource: record.resource }),
  };
  const allowed = new Set(
    leafNodes(inspect(record.policy, recorded.decision.trace)).flatMap((node) =>
      node.status === "Allowed" ? [node.path] : [],
    ),
  );
  const edits = remediesByPath(record.policy, base).flatMap((one) =>
    one._tag === "Edit" && allowed.has(one.path) ? [one.edit] : [],
  );
  const [first, ...rest] = edits;
  return { seed: first === undefined ? base : rest.reduce(composeEdits, first).apply(base), recorded };
};

/**
 * Seeds a record and checks the seed against it.
 *
 * `Calibrated` only when `simulate` of the record's own policy under the seed leaves no trace difference
 * and no change in verdict, visible fields or duties; otherwise `Unreplayable { DoesNotReproduce }`. A
 * run that fails is not a reproduction of a decided record either. Refusals come before any run, so a
 * withheld, failed or erased record costs no evaluation.
 */
export const replaySeed = Effect.fn("qadi.devtools.replay.seed")(function* (entry: TimelineDecision) {
  const seeded = seedOf(entry);
  if (!("seed" in seeded)) return seeded;
  const { seed, recorded } = seeded;
  const replay = yield* simulate(entry.decision.policy, seed, REPLAY_OPTIONS);
  if (
    replay._tag === "Failed" ||
    diffTraces(recorded.decision.trace, replay.decision.trace).length > 0 ||
    changesOf(recorded, replay).length > 0
  ) {
    return refused(UnreplayableReason.DoesNotReproduce());
  }
  return ReplaySeed.Calibrated({ input: seed, recorded, entry });
});
