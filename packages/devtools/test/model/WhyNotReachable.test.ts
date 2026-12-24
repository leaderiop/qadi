/**
 * What a branch says about reaching an allow is true of the evaluator (BEH-QD-972, ADR-QD-246): an open branch
 * allows once its listed requirements are met, a blocked one does not, and does once its blockers are gone too.
 * Over generated policies in which every leaf is its own role, so an edit made for one requirement changes no other.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as FastCheck from "fast-check";
import { allOf, anyOf, Decided, denyWhen, hasRole, isAllowed, labeled, not, obligation, obliged, permitWhen, rules } from "@qadi/core";
import type { Combining, Policy } from "@qadi/core";
import { simulate } from "../../src/model/Simulation.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { fixtures, prepareSource } from "../../src/model/SimulationSource.ts";
import { whyNot } from "../../src/model/WhyNot.ts";
import type { WhyNotBranch } from "../../src/model/WhyNot.ts";
import { evaluateAllBranches } from "../../src/model/WhyNotRun.ts";
import { ARBITRARY_SEED } from "../agreement/arbitraries.ts";
import { decisionRecord } from "../helpers.ts";
import { entryOf } from "../simulationFixtures.ts";

interface Shape {
  readonly kind: "role" | "all" | "any" | "not" | "named" | "owing" | "table";
  readonly parts: ReadonlyArray<Shape>;
  readonly denies: ReadonlyArray<boolean>;
  readonly combining: Combining;
}

const shape = (kind: Shape["kind"], parts: ReadonlyArray<Shape>, rest: Partial<Shape> = {}): Shape => ({
  kind,
  parts,
  denies: [],
  combining: "DenyOverrides",
  ...rest,
});

/** No part nothing can satisfy: an `anyOf` has a child and a table has a permit row. */
const shapeArb: FastCheck.Arbitrary<Shape> = FastCheck.letrec<{ shape: Shape }>((tie) => {
  const some = FastCheck.array(tie("shape"), { minLength: 1, maxLength: 3 });
  return {
    shape: FastCheck.oneof(
      { depthSize: "medium", maxDepth: 5 },
      { weight: 2, arbitrary: FastCheck.constant(shape("role", [])) },
      { weight: 3, arbitrary: some.map((parts) => shape("all", parts)) },
      { weight: 3, arbitrary: some.map((parts) => shape("any", parts)) },
      { weight: 2, arbitrary: tie("shape").map((part) => shape("not", [part])) },
      { weight: 1, arbitrary: tie("shape").map((part) => shape("named", [part])) },
      { weight: 1, arbitrary: tie("shape").map((part) => shape("owing", [part])) },
      {
        weight: 3,
        arbitrary: FastCheck.record({
          rows: FastCheck.array(FastCheck.tuple(FastCheck.boolean(), tie("shape")), { maxLength: 3 }),
          permit: tie("shape"),
          at: FastCheck.nat(3),
          combining: FastCheck.constantFrom<Combining>("DenyOverrides", "PermitOverrides", "FirstApplicable"),
        }).map(({ rows, permit, at, combining }) => {
          const all = rows.toSpliced(at, 0, [false, permit]);
          return shape("table", all.map(([, part]) => part), { denies: all.map(([deny]) => deny), combining });
        }),
      },
    ),
  };
}).shape;

/** The policy of a shape; a role leaf is named by its own path, so no two leaves read one role. */
const policyOf = (self: Shape, path = "$"): Policy => {
  const parts = self.parts.map((part, i) => policyOf(part, `${path}.${i}`));
  const [first = hasRole(path)] = parts;
  return Match.value(self.kind).pipe(
    Match.when("role", () => first),
    Match.when("all", () => allOf(parts)),
    Match.when("any", () => anyOf(parts)),
    Match.when("not", () => not(first)),
    Match.when("named", () => labeled("named", first)),
    Match.when("owing", () => obliged(obligation("notify"), first)),
    Match.when("table", () =>
      rules(
        parts.map((part, i) => (self.denies[i] === true ? denyWhen(part) : permitWhen(part))),
        { combining: self.combining },
      )),
    Match.exhaustive,
  );
};

const rolesOf = (self: Shape, path = "$"): ReadonlyArray<string> =>
  self.kind === "role" ? [path] : self.parts.flatMap((part, i) => rolesOf(part, `${path}.${i}`));

const shapeAt = (self: Shape, path: string): Shape =>
  path.split(".").slice(1).reduce((at, index) => at.parts[Number(index)] ?? at, self);

type Edit = readonly [role: string, held: boolean];

/** Makes the part at `path` answer `value`, whatever that takes. */
const settle = (self: Shape, path: string, value: boolean): ReadonlyArray<Edit> =>
  self.kind === "role"
    ? [[path, value]]
    : self.parts.flatMap((part, i) => settle(part, `${path}.${i}`, value !== (self.kind === "not" || self.denies[i] === true)));

/** Grants what the part at `path` requires, touching no negation and no deny row: a requirement is met, a blocker is not lifted. */
const grant = (self: Shape, path: string): ReadonlyArray<Edit> =>
  self.kind === "role"
    ? [[path, true]]
    : self.kind === "not"
      ? []
      : self.parts.flatMap((part, i) => (self.denies[i] === true ? [] : grant(part, `${path}.${i}`)));

const requirementsMet = (root: Shape, branch: WhyNotBranch): ReadonlyArray<Edit> => [
  ...branch.denied.flatMap(({ path }) => grant(shapeAt(root, path), path)),
  ...branch.neverAsked.flatMap(({ path, effect }) => settle(shapeAt(root, path), path, effect !== "Deny")),
];

const blockersLifted = (root: Shape, branch: WhyNotBranch): ReadonlyArray<Edit> =>
  branch.blockedBy.flatMap(({ _tag, path }) => settle(shapeAt(root, path), path, _tag === "NegatedHeld"));

const holding = (roles: ReadonlyArray<string>): SimulationInput => ({
  subject: { id: "alice", roles, permissions: [], attributes: {} },
});

const allows = (policy: Policy, roles: ReadonlyArray<string>, edits: ReadonlyArray<Edit>) => {
  const held = edits.reduce(
    (now, [role, has]) => (has ? [...now.filter((one) => one !== role), role] : now.filter((one) => one !== role)),
    roles,
  );
  return simulate(policy, holding(held), { source: fixtures }).pipe(
    Effect.map((outcome) => outcome._tag === "Decided" && isAllowed(outcome.decision)),
  );
};

const source = prepareSource("Fixtures", { ports: undefined, capture: undefined });

describe("what a branch says about reaching an allow", () => {
  it.effect(
    "is true of the evaluator, as recorded and after every branch was evaluated",
    () =>
      Effect.gen(function* () {
        const seen = { open: 0, blocked: 0, nested: 0, unmeasured: 0, evaluated: 0, policies: 0 };
        const check = (root: Shape, policy: Policy, roles: ReadonlyArray<string>, branch: WhyNotBranch) =>
          Effect.gen(function* () {
            const met = requirementsMet(root, branch);
            const about = () => JSON.stringify({ policy, roles, branch: branch.path, blockedBy: branch.blockedBy });
            if (branch.blockedBy.length === 0) {
              assert.isTrue(yield* allows(policy, roles, met), `an open branch does not allow: ${about()}`);
              seen.open += 1;
            } else {
              assert.isFalse(yield* allows(policy, roles, met), `a blocked branch allows: ${about()}`);
              assert.isTrue(
                yield* allows(policy, roles, [...met, ...blockersLifted(root, branch)]),
                `without its blockers a branch does not allow: ${about()}`,
              );
              seen.blocked += 1;
              const inside = branch.denied.filter((leaf) => leaf.kind !== "Negated");
              if (branch.blockedBy.some((one) => inside.some((leaf) => one.path.startsWith(`${leaf.path}.`)))) seen.nested += 1;
            }
            if (!branch.measured) seen.unmeasured += 1;
            if (branch.evaluatedOnRequest) seen.evaluated += 1;
          });

        const samples = FastCheck.sample(
          FastCheck.tuple(shapeArb, FastCheck.infiniteStream(FastCheck.boolean())),
          { numRuns: 2_000, seed: ARBITRARY_SEED },
        );
        for (const [root, coins] of samples) {
          const policy = policyOf(root);
          const roles = rolesOf(root).filter(() => coins.next().value === true);
          const outcome = yield* simulate(policy, holding(roles), { source: fixtures });
          if (outcome._tag !== "Decided" || isAllowed(outcome.decision)) continue;
          const entry = entryOf(decisionRecord({ policy, outcome: new Decided({ decision: outcome.decision }) }));
          const reading = whyNot(entry);
          if (reading._tag !== "Denied") return assert.fail(reading._tag);
          seen.policies += 1;
          for (const branch of reading.branches) yield* check(root, policy, roles, branch);
          const listed = new Set(reading.blockers.map(({ path }) => path));
          assert.isTrue(
            reading.branches.every((branch) => branch.blockedBy.every(({ path }) => listed.has(path))),
            JSON.stringify(policy),
          );
          const all = yield* evaluateAllBranches(entry, reading, holding(roles), source);
          if (all._tag !== "Evaluated") return assert.fail(JSON.stringify(all));
          for (const branch of all.whyNot.branches) {
            if (branch.evaluatedOnRequest) yield* check(root, policy, roles, branch);
          }
        }
        for (const [name, count] of Object.entries(seen)) assert.isAbove(count, 0, name);
      }),
    60_000,
  );
});
