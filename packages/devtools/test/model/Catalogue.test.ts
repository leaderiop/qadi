/**
 * JOB 1 ledger — E1.1 … E1.10.
 *
 * The catalogue rests on one property of Effect rather than of this repository:
 * `Equal.equals` is **structural** for plain objects, so two independently
 * constructed but equal policies are one thing. That is what `Atom.family`
 * relies on to share a decision, and `packages/react/test/v4-reactivity-smoke.test.ts`
 * pins it — but the devtools now depends on it too, so the first test here
 * asserts it directly rather than inheriting the assumption silently.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Equal from "effect/Equal";
import {
  allOf,
  anyOf,
  Decided,
  hasPermission,
  hasRole,
  labeled,
  not,
  obligation,
  obliged,
  permission,
  permitWhen,
  rules,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import {
  catalogueOf,
  declaredNameOf,
  policiesSeen,
  policyLabel,
  policyNamed,
  policyNameOf,
  sameSighting,
  sightingFor,
  type PolicySighting,
} from "../../src/model/Catalogue.ts";
import { emptyTimeline, ingestAll } from "../../src/model/Timeline.ts";
import {
  allow,
  decisionRecord,
  deny,
  failedRecord,
  obligationRecord,
  read,
} from "../helpers.ts";

const write = permission("doc", "write");

const fold = (records: ReadonlyArray<Parameters<typeof ingestAll>[1][number]>) =>
  ingestAll(emptyTimeline(), records);

const allowed = (options: { readonly evaluationId: string; readonly at: number; readonly policy: Policy }) =>
  decisionRecord({
    ...options,
    outcome: new Decided({ decision: allow({ evaluationId: options.evaluationId }) }),
  });

const denied = (options: { readonly evaluationId: string; readonly at: number; readonly policy: Policy }) =>
  decisionRecord({
    ...options,
    outcome: new Decided({ decision: deny({ evaluationId: options.evaluationId }) }),
  });

const labels = (sightings: ReadonlyArray<{ readonly label: string }>) =>
  sightings.map((s) => s.label);

/** A policy equal to `hasPermission(read)` whose `permission` field counts each time a comparison or a hash reads it. */
const counted = (reads: { count: number }): Policy => {
  const base = hasPermission(read);
  const permission: unknown = Object.getOwnPropertyDescriptor(base, "permission")?.value;
  const policy = { ...base };
  Object.defineProperty(policy, "permission", {
    enumerable: true,
    get: () => {
      reads.count += 1;
      return permission;
    },
  });
  return policy;
};

describe("the assumption this module rests on", () => {
  it("Effect compares policies structurally, not by reference", () => {
    // If this ever became reference equality, every row of the rail would be a
    // separate policy and the screen would be useless — silently, with no other
    // test failing. Asserted here rather than assumed from `Atom.family`.
    assert.isTrue(Equal.equals(allOf([hasPermission(read)]), allOf([hasPermission(read)])));
    assert.isFalse(Equal.equals(hasPermission(read), hasPermission(write)));
  });
});

describe("policyLabel", () => {
  // E1.3 — a name someone chose beats anything derived.
  it("a labelled policy takes its author's name", () => {
    assert.strictEqual(policyLabel(labeled("can publish", hasPermission(write))), "can publish");
  });

  // E1.4
  it("a leaf reads as its requirement", () => {
    assert.strictEqual(policyLabel(hasPermission(read)), "doc:read");
    assert.strictEqual(policyLabel(hasRole("editor")), "editor");
  });

  it("a branching composite carries its arity, because that disambiguates", () => {
    assert.strictEqual(policyLabel(allOf([hasPermission(read), hasRole("a")])), "all of (2)");
    assert.strictEqual(policyLabel(anyOf([hasPermission(read)])), "any of (1)");
    assert.strictEqual(policyLabel(rules([permitWhen(hasPermission(read))])), "rules (1)");
  });

  it("a single-child wrapper does not, because the arity says nothing", () => {
    assert.strictEqual(policyLabel(not(hasPermission(read))), "not");
    // The duty id is deliberately not appended: the guard it needed for a
    // `detail` that is always present was dead code, the tree already names
    // the duty, and `labeled` is there for a caller who wants a distinct name.
    assert.strictEqual(policyLabel(obliged(obligation("audit"), hasPermission(read))), "obliged");
  });

  it("is stable: the same policy labels the same way every time", () => {
    const policy = allOf([hasPermission(read), hasRole("editor")]);
    assert.strictEqual(policyLabel(policy), policyLabel(policy));
    assert.strictEqual(policyLabel(policy), policyLabel(allOf([hasPermission(read), hasRole("editor")])));
  });
});

describe("policiesSeen", () => {
  // E1.1 — the property the whole screen depends on.
  it("groups two structurally-equal policies into one row", () => {
    const timeline = fold([
      allowed({ evaluationId: "a", at: 100, policy: allOf([hasPermission(read)]) }),
      allowed({ evaluationId: "b", at: 200, policy: allOf([hasPermission(read)]) }),
    ]);

    const seen = policiesSeen(timeline);
    assert.strictEqual(seen.length, 1);
    assert.strictEqual(seen[0]?.count, 2);
  });

  // E1.2
  it("keeps two policies that differ in one leaf apart", () => {
    const timeline = fold([
      allowed({ evaluationId: "a", at: 100, policy: hasPermission(read) }),
      allowed({ evaluationId: "b", at: 200, policy: hasPermission(write) }),
    ]);

    assert.strictEqual(policiesSeen(timeline).length, 2);
  });

  // E1.5 — the label is a display string, never the identity.
  it("two different policies deriving one label stay two rows", () => {
    const timeline = fold([
      allowed({ evaluationId: "a", at: 100, policy: labeled("shared", hasPermission(read)) }),
      allowed({ evaluationId: "b", at: 200, policy: labeled("shared", hasPermission(write)) }),
    ]);

    const seen = policiesSeen(timeline);
    assert.strictEqual(seen.length, 2);
    assert.deepStrictEqual(labels(seen), ["shared", "shared"]);
  });

  // E1.8
  it("counts each verdict class, and agrees with the row's own verdict", () => {
    const policy = hasPermission(read);
    const timeline = fold([
      allowed({ evaluationId: "a1", at: 100, policy }),
      allowed({ evaluationId: "a2", at: 200, policy }),
      denied({ evaluationId: "d", at: 300, policy }),
      failedRecord({ evaluationId: "e", at: 400 }),
    ]);

    // `failedRecord` uses the helper's default policy, which is the same one.
    const seen = policiesSeen(timeline);
    assert.strictEqual(seen.length, 1);
    assert.deepStrictEqual(
      { count: seen[0]?.count, allows: seen[0]?.allows, denies: seen[0]?.denies, errors: seen[0]?.errors },
      { count: 4, allows: 2, denies: 1, errors: 1 },
    );
  });

  // E1.10 — an orphan is an obligation outcome; there is no policy on it.
  it("attributes nothing to an orphaned obligation outcome", () => {
    assert.deepStrictEqual(policiesSeen(fold([obligationRecord({ evaluationId: "ghost", at: 100 })])), []);
  });

  // E1.9
  it("an empty timeline sees nothing, and does not throw", () => {
    assert.deepStrictEqual(policiesSeen(emptyTimeline()), []);
  });

  it("orders by most recently decided", () => {
    const timeline = fold([
      allowed({ evaluationId: "old", at: 100, policy: hasPermission(read) }),
      allowed({ evaluationId: "new", at: 900, policy: hasPermission(write) }),
    ]);

    assert.deepStrictEqual(labels(policiesSeen(timeline)), ["doc:write", "doc:read"]);
  });

  /**
   * The rail's order **is** the timeline's order, reversed — it borrows rather
   * than re-derives.
   *
   * So two policies that last decided in the same millisecond come back in the
   * timeline's own tie-break (arrival), and the rail cannot disagree with the
   * log about which decision came last. An earlier version sorted here with its
   * own comparator, which meant a second ordering rule and a second place to
   * re-solve `NaN`.
   */
  it("orders by the timeline's own ordering, reversed, ties included", () => {
    const timeline = fold([
      allowed({ evaluationId: "a", at: 100, policy: hasRole("zulu") }),
      allowed({ evaluationId: "b", at: 100, policy: hasRole("alpha") }),
    ]);

    // `alpha` arrived second, so in the log it is later, so here it is first.
    assert.deepStrictEqual(labels(policiesSeen(timeline)), ["alpha", "zulu"]);
  });

  // E1.11 — a merged timeline reads clocks it does not control, and the
  // timeline accepts an unorderable time rather than rejecting the record.
  it("a policy whose only decision has an unorderable time still appears", () => {
    const timeline = fold([
      allowed({ evaluationId: "a", at: Number.NaN, policy: hasRole("odd") }),
      allowed({ evaluationId: "b", at: 100, policy: hasRole("normal") }),
    ]);

    const seen = policiesSeen(timeline);
    assert.strictEqual(seen.length, 2);
    // The timeline sorts an unknown time last, so reversed it comes first.
    assert.deepStrictEqual(labels(seen), ["odd", "normal"]);
    assert.isTrue(Number.isNaN(seen[0]?.lastAt ?? 0));
  });

  it("reports when a policy last decided", () => {
    const policy = hasPermission(read);
    const timeline = fold([
      allowed({ evaluationId: "a", at: 100, policy }),
      allowed({ evaluationId: "b", at: 700, policy }),
    ]);

    assert.strictEqual(policiesSeen(timeline)[0]?.lastAt, 700);
  });

  it("reports when a policy first decided, however often it decided since", () => {
    const policy = hasPermission(read);
    const timeline = fold([
      allowed({ evaluationId: "a", at: 100, policy }),
      allowed({ evaluationId: "b", at: 700, policy }),
      allowed({ evaluationId: "c", at: 400, policy }),
    ]);

    assert.strictEqual(policiesSeen(timeline)[0]?.firstAt, 100);
    assert.strictEqual(policiesSeen(timeline)[0]?.lastAt, 700);
  });

  /**
   * The rail is recomputed on every frame that changes the log, over every held record. A walk that compared each
   * held policy with this walk's own newest one did a deep comparison per held record per frame, and Effect's equality
   * cache kept every pair it compared for as long as both policies lived: at 500 records/s on a 10,000-record log that
   * was most of the dock's frame and about 27 MB the large-feed benchmark found held after the run (ADR-QD-251).
   */
  it("a recompute after one new record compares none of the policies it already matched", () => {
    const reads = { count: 0 };
    const held = fold(
      Array.from({ length: 100 }, (_, i) => allowed({ evaluationId: `e${String(i)}`, at: i, policy: counted(reads) })),
    );
    assert.strictEqual(policiesSeen(held)[0]?.count, 100);

    reads.count = 0;
    const seen = policiesSeen(ingestAll(held, [allowed({ evaluationId: "e100", at: 100, policy: counted(reads) })]));
    assert.deepStrictEqual(
      seen.map((sighting) => sighting.count),
      [101],
    );
    // The new record's policy is hashed and matched once; none of the hundred held before it is read again.
    assert.isBelow(reads.count, 10);
  });
});

describe("catalogueOf", () => {
  // E1.6
  it("lists a declared policy that has never run, marked as never run", () => {
    const catalogue = catalogueOf(emptyTimeline(), {
      policies: { canArchive: hasPermission(write) },
    });

    assert.strictEqual(catalogue.length, 1);
    assert.strictEqual(catalogue[0]?.label, "canArchive");
    assert.strictEqual(catalogue[0]?.count, 0);
    // Absent, not zero: "never decided" is a different fact from "decided at
    // the epoch".
    assert.isUndefined(catalogue[0]?.lastAt);
    assert.isUndefined(catalogue[0]?.firstAt);
  });

  // E1.7 — matched structurally, exactly as two observed occurrences are.
  it("does not duplicate a declared policy that has run", () => {
    const policy = allOf([hasPermission(read)]);
    const timeline = fold([allowed({ evaluationId: "a", at: 100, policy })]);

    const catalogue = catalogueOf(timeline, { policies: { canRead: allOf([hasPermission(read)]) } });
    assert.strictEqual(catalogue.length, 1);
    assert.strictEqual(catalogue[0]?.count, 1);
  });

  it("a declared name beats a derived one", () => {
    const timeline = fold([
      allowed({ evaluationId: "a", at: 100, policy: allOf([hasPermission(read)]) }),
    ]);

    assert.strictEqual(policiesSeen(timeline)[0]?.label, "all of (1)");
    assert.strictEqual(
      catalogueOf(timeline, { policies: { canRead: allOf([hasPermission(read)]) } })[0]?.label,
      "canRead",
    );
  });

  it("lists two structurally equal declared policies once, under the first name, whether or not they ran", () => {
    const declared = { policies: { canEdit: hasRole("editor"), canWrite: hasRole("editor") } };

    const unrun = catalogueOf(emptyTimeline(), declared);
    assert.deepStrictEqual(labels(unrun), ["canEdit"]);
    assert.strictEqual(unrun[0]?.count, 0);

    const ran = catalogueOf(
      fold([allowed({ evaluationId: "a", at: 100, policy: hasRole("editor") })]),
      declared,
    );
    assert.deepStrictEqual(labels(ran), ["canEdit"]);
    assert.strictEqual(ran[0]?.count, 1);
  });

  it("puts what is running before what is merely declared", () => {
    const timeline = fold([allowed({ evaluationId: "a", at: 100, policy: hasPermission(read) })]);
    const catalogue = catalogueOf(timeline, { policies: { unused: hasPermission(write) } });

    // A reader opening this screen is looking at what their application does,
    // not at what it could do.
    assert.deepStrictEqual(labels(catalogue), ["doc:read", "unused"]);
  });

  it("with no catalogue at all it is exactly what was seen", () => {
    const timeline = fold([allowed({ evaluationId: "a", at: 100, policy: hasPermission(read) })]);
    assert.deepStrictEqual(catalogueOf(timeline), policiesSeen(timeline));
  });

  it("an empty declaration adds nothing", () => {
    assert.deepStrictEqual(catalogueOf(emptyTimeline(), { policies: {} }), []);
    assert.deepStrictEqual(catalogueOf(emptyTimeline(), { roles: [] }), []);
  });
});

describe("choosing a sighting", () => {
  const sighting = (policy: Policy, label: string, count: number): PolicySighting => ({
    policy,
    label,
    count,
    allows: count,
    denies: 0,
    errors: 0,
    lastAt: 1,
    firstAt: 1,
  });

  it("sameSighting compares the policy by value, not the label or the tally", () => {
    const a = sighting(hasPermission(read), "one", 1);
    assert.isTrue(sameSighting(a, sighting(hasPermission(read), "two", 9)));
    assert.isFalse(sameSighting(a, sighting(hasPermission(write), "one", 1)));
  });

  it("sightingFor returns the rail's own element for a listed policy", () => {
    const listed = sighting(hasPermission(read), "named", 3);
    const rail = [sighting(hasPermission(write), "w", 1), listed];
    assert.strictEqual(sightingFor(rail, hasPermission(read)), listed);
  });

  it("sightingFor holds an unlisted policy under its derived label with a zero tally", () => {
    const policy = hasPermission(write);
    assert.deepStrictEqual(sightingFor([sighting(hasPermission(read), "r", 1)], policy), {
      policy,
      label: policyLabel(policy),
      count: 0,
      allows: 0,
      denies: 0,
      errors: 0,
      lastAt: undefined,
      firstAt: undefined,
    });
  });
});

describe("policyNamed", () => {
  const declared = { canEdit: hasRole("editor") };

  it("is the inverse of policyNameOf over the declared policies", () => {
    assert.strictEqual(policyNamed(declared, "canEdit"), declared.canEdit);
    assert.strictEqual(policyNameOf(declared, declared.canEdit), "canEdit");
  });

  it("answers nothing for a name the catalogue lacks, for no catalogue, and for a name only the prototype has", () => {
    assert.isUndefined(policyNamed(declared, "canPublish"));
    assert.isUndefined(policyNamed(undefined, "canEdit"));
    assert.isUndefined(policyNamed(declared, "toString"));
    assert.isUndefined(policyNamed(declared, "__proto__"));
  });
});

describe("declaredNameOf", () => {
  const declared = { canEdit: hasRole("editor") };
  const labelled = labeled("review", hasRole("reviewer"));

  it("is the declared half of policyNameOf: a labeled root's label is a name only policyNameOf gives", () => {
    assert.strictEqual(declaredNameOf(declared, declared.canEdit), "canEdit");
    assert.strictEqual(policyNameOf(declared, declared.canEdit), "canEdit");
    assert.isUndefined(declaredNameOf(declared, labelled));
    assert.isUndefined(declaredNameOf(undefined, declared.canEdit));
    assert.strictEqual(policyNameOf(declared, labelled), "review");
  });
});
