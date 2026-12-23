/**
 * A blocker leads only when it holds every listed branch (BEH-QD-972, ADR-QD-246): each branch names what holds
 * it, a part with alternatives is held only when every one of them is, and a blocker of one branch never stands in
 * front of another.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import {
  allOf,
  anyOf,
  Decided,
  denyWhen,
  eq,
  hasPermission,
  hasRelationship,
  hasResourceAttribute,
  hasRole,
  literal,
  makeSubject,
  not,
  permission,
  permitWhen,
  rules,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { CandidateSubject } from "../../src/model/Candidates.ts";
import { Grant } from "../../src/model/Grants.ts";
import { simulate } from "../../src/model/Simulation.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { fixtures, prepareSource } from "../../src/model/SimulationSource.ts";
import { whoCan } from "../../src/model/WhoCan.ts";
import { whoCanText } from "../../src/model/WhoCanText.ts";
import { whyNot, WhyNot } from "../../src/model/WhyNot.ts";
import { evaluateAllBranches } from "../../src/model/WhyNotRun.ts";
import { whyNotText } from "../../src/model/WhyNotText.ts";
import { decisionRecord } from "../helpers.ts";
import { entryOf } from "../simulationFixtures.ts";

type Denied = Extract<WhyNot, { readonly _tag: "Denied" }>;

const resource = { id: "r1", state: "draft" };

const holding = (roles: ReadonlyArray<string>): SimulationInput => ({
  subject: { id: "alice", roles, attributes: {} },
  resource,
});

const source = prepareSource("Fixtures", { ports: undefined, capture: undefined });

/** The reading of the recorded denial of `policy` for a subject holding `roles`, and its reading after every branch ran. */
const read = (policy: Policy, roles: ReadonlyArray<string>, supplied: SimulationInput = holding(roles)) =>
  Effect.gen(function* () {
    const outcome = yield* simulate(policy, holding(roles), { source: fixtures });
    if (outcome._tag !== "Decided") return assert.fail("the policy could not be evaluated");
    const entry = entryOf(
      decisionRecord({ policy, resource, outcome: new Decided({ decision: outcome.decision }) }),
    );
    const before = whyNot(entry);
    if (before._tag !== "Denied") return assert.fail(`expected a denial, read ${before._tag}`);
    const all = yield* evaluateAllBranches(entry, before, supplied, source);
    if (all._tag !== "Evaluated") return assert.fail(`expected Evaluated, got ${all._tag}`);
    return { before, after: all.whyNot };
  });

const paths = (nodes: ReadonlyArray<{ readonly path: string }>) => nodes.map((node) => node.path);

/** Each branch as its path, what holds it and what was never asked, by path. */
const held = (reading: Denied) =>
  Object.fromEntries(
    reading.branches.map((branch) => [branch.path, { blockedBy: paths(branch.blockedBy), neverAsked: paths(branch.neverAsked) }]),
  );

const blockedBy = (reading: Denied) => reading.branches.flatMap((branch) => paths(branch.blockedBy));

const [reader, editor, author, banned] = [hasRole("reader"), hasRole("editor"), hasRole("author"), hasRole("banned")];
const [late, suspended] = [hasRole("late"), hasRole("suspended")];
const draft = hasResourceAttribute("state", eq(literal("draft")));
const publish = permission("article", "publish");

describe("an open branch leads, and the heading says how many more are blocked", () => {
  const cases: ReadonlyArray<{
    readonly name: string;
    readonly policy: Policy;
    readonly roles: ReadonlyArray<string>;
    readonly summary: string;
    readonly blockedBy: ReadonlyArray<string>;
  }> = [
    {
      name: "a negation in one branch beside an open one",
      policy: anyOf([allOf([author, not(suspended)]), editor]),
      roles: ["author", "suspended"],
      summary: "Denied. 1 branch could have allowed; it is 1 requirement away. 1 more is blocked.",
      blockedBy: ["$.0.1"],
    },
    {
      name: "a matching deny row in one part only",
      policy: anyOf([rules([denyWhen(suspended), permitWhen(author)]), editor]),
      roles: ["author", "suspended"],
      summary: "Denied. 1 branch could have allowed; it is 1 requirement away. 1 more is blocked.",
      blockedBy: ["$.0.0"],
    },
    {
      name: "a deny row under permit-overrides, over a permit row of two parts with alternatives",
      policy: rules(
        [denyWhen(draft), permitWhen(allOf([anyOf([reader, author]), anyOf([editor, late])]))],
        { combining: "PermitOverrides" },
      ),
      roles: ["reader"],
      summary: "Denied. 1 branch could have allowed; it is 1 requirement away.",
      blockedBy: [],
    },
    {
      name: "a permit row before the deny row under first-applicable",
      policy: rules([permitWhen(editor), denyWhen(draft)], { combining: "FirstApplicable" }),
      roles: [],
      summary: "Denied. 1 branch could have allowed; it is 1 requirement away.",
      blockedBy: [],
    },
    {
      name: "one alternative of a nested part open",
      policy: allOf([reader, anyOf([allOf([not(banned), editor]), author])]),
      roles: ["reader", "editor", "banned"],
      summary: "Denied. 1 branch could have allowed; it is 1 requirement away.",
      blockedBy: [],
    },
    {
      name: "a nested table with a permit row before the deny row",
      policy: allOf([
        reader,
        rules([permitWhen(editor), denyWhen(banned), permitWhen(author)], { combining: "FirstApplicable" }),
      ]),
      roles: ["reader", "banned"],
      summary: "Denied. 1 branch could have allowed; it is 1 requirement away.",
      blockedBy: [],
    },
  ];

  for (const row of cases) {
    it.effect(row.name, () =>
      Effect.gen(function* () {
        const { before } = yield* read(row.policy, row.roles);
        assert.strictEqual(whyNotText.summary(before), row.summary);
        assert.deepStrictEqual(blockedBy(before), row.blockedBy);
      }));
  }
});

describe("a blocker leads when it holds every listed branch, and no distance is said beside it", () => {
  const cases: ReadonlyArray<{
    readonly name: string;
    readonly policy: Policy;
    readonly roles: ReadonlyArray<string>;
    readonly summary: string;
    readonly blockedBy: ReadonlyArray<string>;
  }> = [
    {
      name: "one deny row over the only branch",
      policy: rules([permitWhen(editor), denyWhen(banned)], { combining: "DenyOverrides" }),
      roles: ["banned"],
      summary: "Denied. A deny row matched: banned. Without it, 1 branch could have allowed.",
      blockedBy: ["$.1"],
    },
    {
      name: "every alternative of a nested part held",
      policy: allOf([reader, anyOf([allOf([not(banned), editor]), allOf([not(banned), author])])]),
      roles: ["reader", "editor", "author", "banned"],
      summary: "Denied. A negated requirement held: not banned. Without the blockers, 1 branch could have allowed.",
      blockedBy: ["$.1.0.0", "$.1.1.0"],
    },
    {
      name: "a nested table, its deny row over both permit rows",
      policy: allOf([reader, rules([denyWhen(banned), permitWhen(editor), permitWhen(author)])]),
      roles: ["reader", "banned"],
      summary: "Denied. A deny row matched: banned. Without it, 1 branch could have allowed.",
      blockedBy: ["$.1.0"],
    },
    {
      name: "a table inside one alternative beside a held one",
      policy: allOf([reader, anyOf([rules([denyWhen(banned), permitWhen(editor)]), allOf([not(banned), author])])]),
      roles: ["reader", "banned"],
      summary: "Denied. A deny row matched: banned. Without the blockers, 1 branch could have allowed.",
      blockedBy: ["$.1.0.0", "$.1.1.0"],
    },
    {
      name: "one negation and nothing else",
      policy: allOf([reader, not(banned)]),
      roles: ["reader", "banned"],
      summary: "Denied. A negated requirement held: not banned. Without it, 1 branch could have allowed.",
      blockedBy: ["$.1"],
    },
    {
      name: "two blockers that each hold one of two branches",
      policy: anyOf([allOf([author, not(suspended)]), allOf([editor, not(banned)])]),
      roles: ["author", "suspended", "editor", "banned"],
      summary: "Denied. A negated requirement held: not suspended. Without the blockers, 2 branches could have allowed.",
      blockedBy: ["$.0.1", "$.1.1"],
    },
  ];

  for (const row of cases) {
    it.effect(row.name, () =>
      Effect.gen(function* () {
        const { before } = yield* read(row.policy, row.roles);
        assert.strictEqual(whyNotText.summary(before), row.summary);
        assert.deepStrictEqual(blockedBy(before), row.blockedBy);
        const listed = new Set(paths(before.blockers));
        assert.isTrue(blockedBy(before).every((path) => listed.has(path)));
      }));
  }
});

describe("what nobody asked is not known to hold", () => {
  it.effect("a negation hidden in a part with no open alternative is never asked, and holds once evaluated", () =>
    Effect.gen(function* () {
      const policy = allOf([reader, anyOf([allOf([not(banned), editor]), allOf([author, not(banned)])])]);
      const { before, after } = yield* read(policy, ["reader", "editor", "banned"]);

      assert.strictEqual(
        whyNotText.summary(before),
        "Denied. 1 branch could have allowed; none was fully measured by this decision.",
      );
      assert.deepStrictEqual(held(before), { $: { blockedBy: [], neverAsked: ["$.1.1.1"] } });
      assert.strictEqual(
        whyNotText.summary(after),
        "Denied. A negated requirement held: not banned. Without the blockers, 1 branch could have allowed.",
      );
      assert.deepStrictEqual(held(after), { $: { blockedBy: ["$.1.0.0", "$.1.1.1"], neverAsked: [] } });
    }));

  it.effect("a negation of the branch itself, never asked, holds once evaluated", () =>
    Effect.gen(function* () {
      const { before, after } = yield* read(allOf([editor, not(banned)]), ["banned"]);

      assert.deepStrictEqual(held(before), { $: { blockedBy: [], neverAsked: ["$.1"] } });
      assert.strictEqual(
        whyNotText.summary(after),
        "Denied. A negated requirement held: not banned. Without it, 1 branch could have allowed.",
      );
      assert.deepStrictEqual(held(after), { $: { blockedBy: ["$.1"], neverAsked: [] } });
    }));

  it.effect("a later deny row over the branch is named as one and leaves it unmeasured", () =>
    Effect.gen(function* () {
      const policy = rules([denyWhen(banned), denyWhen(late), permitWhen(editor)]);
      const { before } = yield* read(policy, ["banned"]);
      const [branch] = before.branches;

      assert.deepStrictEqual(held(before), { "$.2": { blockedBy: ["$.0"], neverAsked: ["$.2", "$.1"] } });
      if (branch === undefined) return assert.fail("expected a branch");
      assert.strictEqual(branch.measured, false);
      assert.deepStrictEqual(branch.neverAsked.map(whyNotText.neverAsked), [
        "○ never asked: editor",
        "○ never asked: the deny row late",
      ]);
      assert.strictEqual(
        whyNotText.summary(before),
        "Denied. A deny row matched: banned. Without it, 1 branch could have allowed; none was fully measured by this decision.",
      );
    }));

  it.effect("a deny row that wins over no permit row blocks nothing and is not listed", () =>
    Effect.gen(function* () {
      const policy = rules([permitWhen(editor), denyWhen(banned)], { combining: "FirstApplicable" });
      const { before } = yield* read(policy, ["banned"]);
      assert.deepStrictEqual(before.blockers, []);
    }));
});

describe("a never-asked deny row, once evaluated", () => {
  const over = (row: Policy) => rules([denyWhen(banned), denyWhen(row), permitWhen(editor)]);

  const cases: ReadonlyArray<{
    readonly name: string;
    readonly row: Policy;
    readonly roles: ReadonlyArray<string>;
    readonly blockers: ReadonlyArray<string>;
    readonly neverAsked: ReadonlyArray<string>;
  }> = [
    {
      name: "that allowed joins what holds the branch",
      row: late,
      roles: ["banned", "late"],
      blockers: ["DenyRowMatched $.0", "DenyRowMatched $.1"],
      neverAsked: [],
    },
    {
      name: "that denied is dropped",
      row: late,
      roles: ["banned"],
      blockers: ["DenyRowMatched $.0"],
      neverAsked: [],
    },
    {
      name: "that could not be established holds as such",
      row: hasRelationship("blocked"),
      roles: ["banned"],
      blockers: ["DenyRowMatched $.0", "DenyRowUndetermined $.1"],
      neverAsked: [],
    },
    {
      name: "over a field nothing supplied stays never asked",
      row: hasPermission(publish),
      roles: ["banned"],
      blockers: ["DenyRowMatched $.0"],
      neverAsked: ["$.1"],
    },
  ];

  for (const row of cases) {
    it.effect(row.name, () =>
      Effect.gen(function* () {
        // A relationship nobody listed is unknown, so that row's run is given no list at all.
        const { after } = yield* read(over(row.row), row.roles);
        const [branch] = after.branches;

        if (branch === undefined) return assert.fail("expected a branch");
        assert.deepStrictEqual(branch.blockedBy.map(({ _tag, path }) => `${_tag} ${path}`), row.blockers);
        assert.deepStrictEqual(paths(branch.neverAsked), row.neverAsked);
      }));
  }
});

describe("one closest branch, on every surface", () => {
  /** A measured branch a negation holds, listed first, beside an open one the decision never finished asking. */
  const policy = anyOf([allOf([author, not(suspended)]), allOf([editor, reader])]);

  it.effect("is the first open one, and who-can says when it is blocked", () =>
    Effect.gen(function* () {
      const { before } = yield* read(policy, ["author", "suspended"]);

      assert.deepStrictEqual(paths(before.branches), ["$.0", "$.1"]);
      assert.strictEqual(whyNotText.closest(before)?.path, "$.1");
      assert.deepStrictEqual(before.branches.map((branch) => whyNotText.blockedBy(before, branch)), [
        ["blocked by: A negated requirement held: not suspended"],
        [],
      ]);

      const rowFor = (of: Policy) =>
        whoCan(
          {
            policy: of,
            action: "read",
            resource,
            candidates: [CandidateSubject.Typed({ subject: makeSubject({ id: "alice", roles: ["author", "suspended"] }) })],
            source: fixtures,
            faults: HashMap.empty(),
          },
          { catalogue: { roles: [] }, grants: { remedies: Grant.NotGranted(), whoCan: Grant.NotGranted(), whyNot: Grant.NotGranted() } },
        ).pipe(
          Effect.map(({ denied }) => {
            const [row] = denied;
            return row === undefined ? assert.fail("expected a denied candidate") : whoCanText.deniedRow(row);
          }),
        );

      assert.strictEqual((yield* rowFor(policy)).rest, " — closest: all of (denied, never asked)");
      assert.match(
        (yield* rowFor(allOf([author, not(suspended)]))).rest,
        /, blocked: ✕ A negated requirement held: not suspended$/,
      );
    }));
});

describe("the heading counts the whole list, not only the listed part", () => {
  const many = <A>(count: number, part: (role: Policy) => A): ReadonlyArray<A> =>
    Array.from({ length: count }, (_, i) => part(hasRole(`r${String(i).padStart(2, "0")}`)));

  it.effect("an omitted branch that is blocked is never one that could have allowed", () =>
    Effect.gen(function* () {
      const policy = anyOf([...many(45, (role) => role), ...many(15, (role) => allOf([not(suspended), role]))]);
      const { before, after } = yield* read(policy, ["suspended"]);

      assert.strictEqual(before.omitted, 10);
      assert.strictEqual(before.omittedBlocked?.branches, 10);
      for (const reading of [before, after]) {
        assert.strictEqual(
          whyNotText.summary(reading),
          "Denied. 45 branches could have allowed; the closest is 1 requirement away. 15 more are blocked.",
        );
      }
    }));

  it.effect("an open branch the bound cut is said to be unlisted, and no blocker is said to hold every one", () =>
    Effect.gen(function* () {
      const held = many(50, (role) => allOf([role, not(suspended)]));
      const holding = ["suspended", ...Array.from({ length: 50 }, (_, i) => `r${String(i).padStart(2, "0")}`)];
      // Unmeasured, so it sorts after every measured branch, blocked ones included.
      const { before } = yield* read(anyOf([...held, allOf([editor, reader])]), holding);

      assert.strictEqual(before.omitted, 1);
      assert.strictEqual(before.omittedBlocked, undefined);
      assert.strictEqual(
        whyNotText.summary(before),
        "Denied. 1 branch could have allowed; it is not listed. 50 more are blocked.",
      );
      const two = yield* read(anyOf([...held, allOf([editor, reader]), allOf([author, reader])]), holding);
      assert.strictEqual(
        whyNotText.summary(two.before),
        "Denied. 2 branches could have allowed; none of them is listed. 50 more are blocked.",
      );
    }));

  it.effect("when all are blocked it counts the whole list, and says `it` only for one blocker over all of it", () =>
    Effect.gen(function* () {
      const table = rules([denyWhen(banned), ...many(60, (role) => permitWhen(role))], { combining: "DenyOverrides" });
      const one = yield* read(table, ["banned"]);
      assert.strictEqual(one.before.omittedBlocked?.branches, 10);
      assert.match(
        whyNotText.summary(one.before),
        /^Denied\. A deny row matched: banned\. Without it, 60 branches could have allowed/,
      );

      // One more way, held by a negation of its own, which only the omitted part of the list holds.
      const other = yield* read(anyOf([table, allOf([not(suspended), editor, reader])]), ["banned", "suspended"]);
      assert.strictEqual(other.before.omitted, 11);
      assert.deepStrictEqual([...new Set(blockedBy(other.before))], ["$.0.0"]);
      assert.match(
        whyNotText.summary(other.before),
        /^Denied\. A deny row matched: banned\. Without the blockers, 61 branches could have allowed/,
      );
    }));
});
