/**
 * The questions, drafts and records the replay-source spike measures over (ADR-QD-247, D-23).
 *
 * Every generator is seeded from `criteria.json`'s seeds, and nothing here picks a question for the
 * way the candidate answers it: the corpus is the agreement corpus whole, the generated pairs are
 * drawn by the corpus arbitraries, and a draft is drawn from the closed weakening generator.
 */
import * as Effect from "effect/Effect";
import * as FastCheck from "fast-check";
import {
  ResourceRedaction,
  allOf,
  anyOf,
  eq,
  gte,
  hasAction,
  hasActed,
  hasAttribute,
  hasCustom,
  hasNotActed,
  hasPermission,
  hasRelationship,
  hasResourceAttribute,
  hasRole,
  hasSignature,
  literal,
  lt,
  not,
  redaction,
} from "@qadi/core";
import type { DecisionRecord, Policy } from "@qadi/core";
import { erasedInputOf } from "../../src/model/Replay.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { inputArb, policyArb, FIELD_QUESTIONS, weakeningsOf } from "../../test/agreement/arbitraries.ts";
import type { Weakened } from "../../test/agreement/arbitraries.ts";
import { BLOCKER_QUESTIONS, CORPUS } from "../../test/agreement/corpus.ts";
import { read } from "../../test/helpers.ts";
import { truthRecord } from "./truth.ts";
import type { SpikeQuestion } from "./truth.ts";

/** Deterministic and tiny: the draft choice must repeat from its seed alone. */
export const rng = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** The agreement corpus whole, its blocker questions and the field-restricted one. */
export const corpusQuestions = (): ReadonlyArray<SpikeQuestion> =>
  [...CORPUS, ...BLOCKER_QUESTIONS, ...FIELD_QUESTIONS].map((question) => ({
    name: question.name,
    policy: question.policy,
    input: question.input,
    ...(question.ports === undefined ? {} : { ports: question.ports }),
  }));

/**
 * `count` generated `(policy, input)` pairs from the corpus arbitraries.
 *
 * A custom predicate is registered for half the questions, because a server that registered one is
 * the case a record cannot seed (no form vocabulary, ADR-QD-055): leaving it unregistered everywhere
 * would let every `HasCustom` leaf deny the same way in the truth and in the replay, which flatters.
 */
export const generatedQuestions = (seed: number, count: number): ReadonlyArray<SpikeQuestion> => {
  const pick = rng(seed ^ 0x5bd1e995);
  return FastCheck.sample(FastCheck.tuple(policyArb, inputArb), { seed, numRuns: count }).map(
    ([policy, input], index): SpikeQuestion => ({
      name: `generated-${String(seed)}-${String(index)}`,
      policy,
      input,
      custom: { anything: pick() < 0.5 },
    }),
  );
};

/**
 * Up to five drafts of a question's policy, one per weakening kind that has a place in it, chosen by
 * the seeded generator (the nine generators of D-23: the seven of ADR-QD-247, `replaceLeaf`, `negateLeaf`).
 */
export const draftsOf = (question: SpikeQuestion, pick: () => number, count = 5): ReadonlyArray<Weakened> => {
  const all = [...weakeningsOf(question.policy, question.input)];
  for (let at = all.length - 1; at > 0; at -= 1) {
    const other = Math.floor(pick() * (at + 1));
    const held = all[at];
    const swap = all[other];
    if (held !== undefined && swap !== undefined) {
      all[at] = swap;
      all[other] = held;
    }
  }
  return all.slice(0, count);
};

/** The redactions that erase some of a resource: its fields, its id, or both. */
const ERASING = [
  redaction({ resource: ResourceRedaction.Paths({ paths: ["id"] }) }),
  redaction({ resource: ResourceRedaction.Paths({ paths: [] }) }),
  redaction({ resource: ResourceRedaction.IdOnly() }),
];

/**
 * Up to `count` records whose sink's redaction erased some of the input, from questions that have a
 * resource with a field to erase. The erasure is the real projection of the real delivery.
 */
export const erasedRecords = async (
  questions: ReadonlyArray<SpikeQuestion>,
  count: number,
): Promise<ReadonlyArray<{ readonly question: SpikeQuestion; readonly record: DecisionRecord }>> => {
  const found: Array<{ question: SpikeQuestion; record: DecisionRecord }> = [];
  for (const question of questions) {
    if (found.length >= count) break;
    const { resource } = question.input;
    if (resource === undefined || Object.keys(resource).length < 2) continue;
    const record = await Effect.runPromise(truthRecord(question, ERASING[found.length % ERASING.length]));
    if (erasedInputOf(record.erased) !== undefined) found.push({ question, record });
  }
  return found;
};

const alice = (roles: ReadonlyArray<string>): SimulationInput["subject"] => ({ id: "alice", roles });

/**
 * Questions built to fail calibration: a leaf the seed cannot give back, in the three ways the
 * criteria name or imply.
 *
 * `allowedUnderNot`: an attribute that held beneath a `not`. A leaf beneath `not` is never given an
 * edit (an edit there would deny), so the seed leaves it unmet and the replay disagrees.
 * `deniedUnderNot`: the criteria's own example, an attribute that did not hold beneath a `not`.
 * `custom`: a `HasCustom` leaf whose registered predicate answered true, which no form can seed.
 * Whether each really fails is not assumed: the harness counts only those it verifies.
 */
export const builtToFailQuestions = (seed: number, count: number): ReadonlyArray<SpikeQuestion> => {
  const pick = rng(seed ^ 0x27d4eb2f);
  const roles = (): ReadonlyArray<string> => ["editor", "admin", "banned"].filter(() => pick() < 0.5);
  return Array.from({ length: count }, (_, index): SpikeQuestion => {
    const wrap = (policy: Policy): Policy => (pick() < 0.5 ? policy : anyOf([policy, hasRole("admin")]));
    const kind = index % 3;
    const name = `built-to-fail-${String(seed)}-${String(index)}`;
    if (kind === 0) {
      return {
        name,
        policy: wrap(not(hasAttribute("clearance", gte(1)))),
        input: { subject: alice(roles()), attributes: { clearance: 1 + Math.floor(pick() * 5) } },
      };
    }
    if (kind === 1) {
      return {
        name,
        policy: wrap(not(hasAttribute("clearance", gte(9)))),
        input: { subject: alice(roles()), attributes: { clearance: Math.floor(pick() * 5) } },
      };
    }
    return {
      name,
      policy: wrap(allOf([hasRole("editor"), hasCustom("anything")])),
      input: { subject: alice(["editor", ...roles()]) },
      custom: { anything: true },
    };
  });
};

/** One leaf per kind and its variants over the corpus vocabulary, for the per-tag shares. */
export const LEAF_VARIANTS: Readonly<Record<string, ReadonlyArray<Policy>>> = {
  HasPermission: [hasPermission(read)],
  HasRole: [hasRole("editor"), hasRole("admin"), hasRole("banned"), hasRole("contractor")],
  HasAction: [hasAction("read"), hasAction("write")],
  HasRelationship: [hasRelationship("owner")],
  HasActed: [hasActed("approved", { scope: "Resource" }), hasActed("approved", { scope: "Any" })],
  HasNotActed: [hasNotActed("approved", { scope: "Resource" }), hasNotActed("approved", { scope: "Any" })],
  HasSignature: [hasSignature("approved", { scope: "Resource" }), hasSignature("approved", { scope: "Any" })],
  HasResourceAttribute: [
    hasResourceAttribute("status", eq(literal("open"))),
    hasResourceAttribute("status", eq(literal("closed"))),
  ],
  HasAttribute: [hasAttribute("clearance", gte(1)), hasAttribute("clearance", gte(3)), hasAttribute("clearance", lt(2))],
  HasCustom: [hasCustom("anything")],
};

/**
 * A question is well formed the way the corpus' own are: it names the action and the resource its
 * leaf reads, and states the rows its port reads (an empty list is an answer, an absent one is a
 * port nobody wired, which denies for every history leaf and says nothing about the replay).
 */
export const wellFormed = (input: SimulationInput): SimulationInput => ({
  ...input,
  action: input.action ?? "read",
  resource: input.resource ?? { id: "doc-1", status: "open" },
  relationships: input.relationships ?? [],
  history: input.history ?? [],
  signatures: input.signatures ?? [],
});

/**
 * A leaf kind's single-leaf questions: each variant over the same sample of inputs the corpus
 * arbitraries draw, made well formed, a registered custom predicate answering true for half of them.
 * `wired: false` leaves the sampled inputs as drawn (a port with no rows is a port nobody wired); the
 * harness records that reading beside the corpus-shaped one and judges the corpus-shaped one.
 */
export const singleLeafQuestions = (
  tag: string,
  seed: number,
  inputs: number,
  wired = true,
): ReadonlyArray<SpikeQuestion> => {
  const pick = rng(seed ^ 0x165667b1);
  const sampled = FastCheck.sample(inputArb, { seed, numRuns: inputs });
  return (LEAF_VARIANTS[tag] ?? []).flatMap((policy, variant) =>
    sampled.map(
      (input, index): SpikeQuestion => ({
        name: `${tag}-${String(variant)}-${String(index)}`,
        policy,
        input: wired ? wellFormed(input) : input,
        custom: { anything: pick() < 0.5 },
      }),
    ),
  );
};
