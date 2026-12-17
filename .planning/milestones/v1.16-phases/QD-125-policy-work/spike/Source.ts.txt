/**
 * The candidate replay source, stated exactly as D-22 of phase 125 states it (ADR-QD-247).
 *
 * A recorded decision carries its policy, its trace, its subject id, its action and its resource,
 * and nothing about what the subject held or what the ports answered. This source seeds a
 * simulation from the leaves the trace says were met, runs the record's own policy under that seed to
 * see whether the seed reproduces the record (calibration), and answers a draft only when every leaf
 * the draft consults is one the record's trace already answered.
 *
 * **Every verdict here is the return of `simulate`.** The source reads traces and policies to join them
 * (which leaf is at which path, which were evaluated) and decides nothing a policy decides: there is no
 * `evaluate` import in this file and no policy-tag dispatch beyond the two leaf kinds the draft rule
 * names. The spike measures that (S4).
 */
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import { diffTraces, foldPolicy } from "@qadi/core";
import type { Decided, DecisionRecord, EvaluationError, Policy } from "@qadi/core";
import { inspect } from "../../src/model/Inspect.ts";
import type { InspectNode } from "../../src/model/Inspect.ts";
import { changesOf } from "../../src/model/OutcomeChange.ts";
import type { ChangeKind } from "../../src/model/OutcomeChange.ts";
import { remediesByPath } from "../../src/model/Remedies.ts";
import { erasedInputOf } from "../../src/model/Replay.ts";
import { simulate } from "../../src/model/Simulation.ts";
import type { SimulationOptions } from "../../src/model/Simulation.ts";
import { composeEdits } from "../../src/model/SimulationEdit.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { fixtures } from "../../src/model/SimulationSource.ts";

/** Why a record cannot be replayed (D-25, closed). */
export type UnreplayableReason =
  | { readonly _tag: "Withheld" }
  | { readonly _tag: "RecordedFailure" }
  | { readonly _tag: "Erased" }
  | { readonly _tag: "DoesNotReproduce" }
  | { readonly _tag: "UnrecordedLeaf"; readonly count: number };

/** What replaying one draft against one record came to. */
export type ReplayAnswer =
  | { readonly _tag: "Same" }
  | { readonly _tag: "Changed"; readonly kind: ChangeKind }
  | { readonly _tag: "Unreplayable"; readonly reason: UnreplayableReason }
  | { readonly _tag: "Failed"; readonly error: EvaluationError };

/** A record whose seed reproduces it: what a draft is run under, and the leaves the record answered. */
export interface Calibrated {
  readonly _tag: "Calibrated";
  readonly seed: SimulationInput;
  readonly recorded: Decided;
  /** The leaves of the record's policy its trace evaluated, as the policy holds them. */
  readonly leaves: ReadonlyArray<Policy>;
}

export interface Refused {
  readonly _tag: "Unreplayable";
  readonly reason: UnreplayableReason;
}

export type Calibration = Calibrated | Refused;

/** Fixture answers and the deterministic clock: a replay reads no port and no wall time. */
const OPTIONS: SimulationOptions = { source: fixtures, clock: "deterministic" };

const unreplayable = (reason: UnreplayableReason): Refused => ({ _tag: "Unreplayable", reason });

/** Every node of a policy by its trace path, beside the node itself. */
const nodesByPath = (policy: Policy): ReadonlyMap<string, Policy> => {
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

/** The leaves of the tree with a status, as `inspect` addresses them. */
const leafNodes = (root: InspectNode): ReadonlyArray<InspectNode> => {
  const found: Array<InspectNode> = [];
  const pending = [root];
  for (let node = pending.pop(); node !== undefined; node = pending.pop()) {
    if (node.kind === "Requirement") found.push(node);
    else pending.push(...node.children);
  }
  return found;
};

/** The policy's leaves that a trace evaluated, passing `keep` over each one's status. */
const leavesWhere = (
  policy: Policy,
  tree: InspectNode,
  keep: (node: InspectNode) => boolean,
): ReadonlyArray<{ readonly path: string; readonly leaf: Policy }> => {
  const nodes = nodesByPath(policy);
  return leafNodes(tree).flatMap((node) => {
    const leaf = nodes.get(node.path);
    return keep(node) && leaf !== undefined ? [{ path: node.path, leaf }] : [];
  });
};

/** A record that can be seeded: the seed, the recorded decision, and the tree of its trace. */
export interface Seeded {
  readonly _tag: "Seeded";
  readonly seed: SimulationInput;
  readonly recorded: Decided;
  readonly tree: InspectNode;
}

/**
 * The seed of a record, or why it has none.
 *
 * Refused before any run: a withheld record, a recorded failure, a record whose redaction erased any
 * of the input. Otherwise the seed is the base (subject id, action, resource) plus the edit
 * `remedyEdits` builds for each requirement whose leaf the trace says was `Allowed`.
 */
export const seedOf = (record: DecisionRecord): Seeded | Refused => {
  const recorded = record.outcome;
  if (recorded._tag === "Withheld") return unreplayable({ _tag: "Withheld" });
  if (recorded._tag === "Failed") return unreplayable({ _tag: "RecordedFailure" });
  if (erasedInputOf(record.erased) !== undefined) return unreplayable({ _tag: "Erased" });

  const base: SimulationInput = {
    subject: { id: record.subjectId },
    ...(record.action === undefined ? {} : { action: record.action }),
    ...(record.resource === undefined ? {} : { resource: record.resource }),
  };
  const tree = inspect(record.policy, recorded.decision.trace);
  const allowed = new Set(leafNodes(tree).flatMap((node) => (node.status === "Allowed" ? [node.path] : [])));
  const edits = remediesByPath(record.policy, base).flatMap((entry) =>
    entry._tag === "Edit" && allowed.has(entry.path) ? [entry.edit] : [],
  );
  const [first, ...rest] = edits;
  return {
    _tag: "Seeded",
    seed: first === undefined ? base : rest.reduce(composeEdits, first).apply(base),
    recorded,
    tree,
  };
};

/**
 * Seeds a record and checks the seed against it: calibrated only when `simulate` of the record's own
 * policy under the seed leaves no trace difference and no change in verdict, visible fields or duties.
 */
export const calibrate = (record: DecisionRecord): Effect.Effect<Calibration> =>
  Effect.gen(function* () {
    const seeded = seedOf(record);
    if (seeded._tag === "Unreplayable") return seeded;
    const { seed, recorded, tree } = seeded;
    const replay = yield* simulate(record.policy, seed, OPTIONS);
    if (
      replay._tag === "Failed" ||
      diffTraces(recorded.decision.trace, replay.decision.trace).length > 0 ||
      changesOf(recorded, replay).length > 0
    ) {
      return unreplayable({ _tag: "DoesNotReproduce" });
    }
    return {
      _tag: "Calibrated",
      seed,
      recorded,
      leaves: leavesWhere(record.policy, tree, (node) => node.status !== "NeverResolved").map(
        ({ leaf }) => leaf,
      ),
    } satisfies Calibrated;
  });

/**
 * One draft against one calibrated record.
 *
 * `simulate` of the draft under the seed. A run that fails is `Failed`. Every leaf the draft's trace
 * evaluated must be `Equal` to a leaf the record's trace evaluated, or be a `HasAction` leaf (the
 * record's action is the question's own) or a `HasResourceAttribute` leaf (the record's resource was
 * kept whole, since an erased one was refused), otherwise the answer is a guess and the draft is
 * `UnrecordedLeaf`. Else `Same` or `Changed` by the first class in which the two outcomes differ.
 */
export const against = (calibrated: Calibrated, draft: Policy): Effect.Effect<ReplayAnswer> =>
  Effect.gen(function* () {
    const run = yield* simulate(draft, calibrated.seed, OPTIONS);
    if (run._tag === "Failed") return { _tag: "Failed", error: run.error } satisfies ReplayAnswer;

    const unrecorded = leavesWhere(draft, inspect(draft, run.decision.trace), (node) => node.status !== "NeverResolved")
      .filter(
        ({ leaf }) =>
          leaf._tag !== "HasAction" &&
          leaf._tag !== "HasResourceAttribute" &&
          !calibrated.leaves.some((recorded) => Equal.equals(recorded, leaf)),
      ).length;
    if (unrecorded > 0) {
      return { _tag: "Unreplayable", reason: { _tag: "UnrecordedLeaf", count: unrecorded } } satisfies ReplayAnswer;
    }

    const [change] = changesOf(calibrated.recorded, run);
    return change === undefined
      ? ({ _tag: "Same" } satisfies ReplayAnswer)
      : ({ _tag: "Changed", kind: change.kind } satisfies ReplayAnswer);
  });

/** A record against a draft in one step: calibrate, then the draft. */
export const replay = (record: DecisionRecord, draft: Policy): Effect.Effect<ReplayAnswer> =>
  calibrate(record).pipe(
    Effect.flatMap(
      (calibration): Effect.Effect<ReplayAnswer> =>
        calibration._tag === "Unreplayable"
          ? Effect.succeed({ _tag: "Unreplayable", reason: calibration.reason })
          : against(calibration, draft),
    ),
  );
