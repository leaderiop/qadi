/**
 * `remediesByPath`: each requirement of a policy at the path `inspect` gives the same leaf (ADR-QD-247).
 *
 * The replay seed joins a recorded trace to a requirement by path, so what is pinned here is that
 * the address the requirement fold reports is the address of the node core's trace and
 * `inspect` use for that leaf, and that the fold finds the same requirements `remedyEdits` builds
 * its rows from.
 */
import { assert, describe, it } from "@effect/vitest";
import * as FastCheck from "fast-check";
import {
  allOf,
  anyOf,
  denyWhen,
  hasPermission,
  hasRole,
  not,
  obliged,
  obligation,
  permitWhen,
  rules,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { inspect } from "../../src/model/Inspect.ts";
import type { InspectNode } from "../../src/model/Inspect.ts";
import { remediesByPath, remedyEdits } from "../../src/model/Remedies.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { ARBITRARY_SEED, policyArb } from "../agreement/arbitraries.ts";
import { BLOCKER_QUESTIONS, CORPUS } from "../agreement/corpus.ts";
import { read } from "../helpers.ts";

const nothing: SimulationInput = { subject: { id: "alice" }, action: "read", resource: { id: "doc-1" } };

const nodesByPath = (root: InspectNode): ReadonlyMap<string, InspectNode> => {
  const found = new Map<string, InspectNode>();
  const pending = [root];
  for (let node = pending.pop(); node !== undefined; node = pending.pop()) {
    found.set(node.path, node);
    pending.push(...node.children);
  }
  return found;
};

/** What `inspect` calls the leaf kind a requirement label starts with. */
const KINDS: ReadonlyArray<readonly [string, string]> = [
  ["role ", "role"],
  ["permission ", "permission"],
  ["action ", "action"],
  ["subject attribute ", "attribute"],
  ["resource attribute ", "attribute"],
  ["relationship ", "relationship"],
  ["event ", "history"],
  ["signature ", "signature"],
  ["custom predicate ", "custom"],
];

const agrees = (policy: Policy, input: SimulationInput): void => {
  const tree = nodesByPath(inspect(policy, undefined));
  const entries = remediesByPath(policy, input);
  for (const entry of entries) {
    const node = tree.get(entry.path);
    assert.isDefined(node, `no node at ${entry.path}`);
    if (node === undefined) continue;
    assert.strictEqual(node.kind, "Requirement", `${entry.path} is no leaf`);
    const [prefix, kind] = KINDS.find(([start]) => entry.requirement.startsWith(start)) ?? ["", ""];
    assert.strictEqual(node.detail, kind, `${entry.requirement} at ${entry.path}`);
    if (kind === "role" || kind === "permission" || kind === "action") {
      assert.strictEqual(node.label, entry.requirement.slice(prefix.length));
    }
  }
  assert.strictEqual(new Set(entries.map((entry) => entry.path)).size, entries.length, "a path is listed twice");
  // The same requirements as the sweep: the edit rows and the skips it builds from them.
  const sweep = remedyEdits(policy, input);
  assert.deepStrictEqual(
    [...new Set(entries.flatMap((entry) => (entry._tag === "Edit" ? [entry.edit.label] : [])))].sort(),
    sweep.edits.map((edit) => edit.label).sort(),
  );
  assert.deepStrictEqual(
    [...new Set(entries.flatMap((entry) => (entry._tag === "Skip" ? [entry.requirement] : [])))].sort(),
    sweep.skipped.map((skipped) => skipped.requirement).sort(),
  );
};

describe("remediesByPath", () => {
  it("answers each requirement at the path inspect gives that leaf, for every corpus policy", () => {
    for (const question of [...CORPUS, ...BLOCKER_QUESTIONS]) {
      agrees(question.policy, question.input);
      agrees(question.policy, nothing);
    }
  });

  it("agrees for three hundred generated policies", () => {
    for (const policy of FastCheck.sample(policyArb, { seed: ARBITRARY_SEED, numRuns: 300 })) {
      agrees(policy, nothing);
    }
  });

  it("counts a negation and a deny row in the position of the leaves after them", () => {
    const policy = allOf([
      not(hasRole("banned")),
      rules([denyWhen(hasRole("suspended")), permitWhen(hasRole("editor")), permitWhen(hasPermission(read))]),
      obliged(obligation("audit", {}), anyOf([hasRole("admin"), hasRole("owner")])),
    ]);
    assert.deepStrictEqual(
      remediesByPath(policy, nothing).map(({ path, requirement }) => [path, requirement]),
      [
        ["$.1.1", "role editor"],
        ["$.1.2", "permission doc:read"],
        ["$.2.0.0", "role admin"],
        ["$.2.0.1", "role owner"],
      ],
    );
    agrees(policy, nothing);
  });

  it("names a leaf that is the whole policy by the root", () => {
    assert.deepStrictEqual(
      remediesByPath(hasRole("editor"), nothing).map(({ path }) => path),
      ["$"],
    );
  });

  it("marks a requirement the input already meets and keeps it in position", () => {
    const entries = remediesByPath(allOf([hasRole("editor"), hasRole("admin")]), {
      subject: { id: "alice", roles: ["editor"] },
    });
    assert.deepStrictEqual(
      entries.map((entry) => [entry._tag, entry.path]),
      [
        ["Met", "$.0"],
        ["Edit", "$.1"],
      ],
    );
  });
});
