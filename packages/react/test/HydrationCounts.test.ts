/**
 * What hydration counts, and what it says when it seeds nothing.
 *
 * Split from `Hydration.test.ts`, which is about *which entries are trusted*.
 * This file is about the two things that were missing whatever the answer to
 * that was: nothing retained how many entries made the trip, and several of the
 * ways a payload fails to seed said nothing at all.
 *
 * Every count assertion is a **delta**. The writer is off fiber and always
 * updates the default registry, which a test cannot scope, so an absolute
 * assertion would depend on the order the whole suite ran in.
 */
import {
  Allow,
  EvaluationServicesNone,
  hydrationDehydratedTotal,
  hydrationDropReasons,
  hydrationDroppedTotal,
  hydrationMismatchesTotal,
  hydrationRechecksTotal,
  hydrationSeededTotal,
  hasPermission,
  hasRole,
  makeSubject,
  makeSubjectId,
  MAX_DECODE_DEPTH,
  permission,
} from "@qadi/core";
import type { HydrationDropReason } from "@qadi/core";
import * as Context from "effect/Context";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { describe, expect, it, vi } from "vitest";
import type { HydrationDrop } from "../src/HydrationEvent.ts";
import type { DehydratedDecisions } from "../src/HydrationEngine.ts";
import { dehydrateDecisions, hydrateDecisions } from "../src/HydrationEngine.ts";
import { currentDecision } from "@qadi/core";
import { makeQadiAtoms } from "../src/QadiAtoms.ts";

const registry = Context.empty();

const canRead = hasPermission(permission("doc", "read"));
const isAdmin = hasRole("admin");

const alice = makeSubject({ id: "u1", permissions: ["doc:read"] });
const bob = makeSubject({ id: "u2" });

const atoms = makeQadiAtoms(EvaluationServicesNone);

const serverAllow = (subjectId: string, id: string) =>
  new Allow({
    evaluationId: id,
    subjectId: makeSubjectId(subjectId),
    durationMillis: 3,
    trace: {
      policyTag: "HasPermission",
      allowed: true,
      children: [],
      visibleFields: undefined,
      obligations: [],
    },
  });

/** The wire form of an allow whose trace the server withheld, as a hand-built entry. */
const withheldAllow = (evaluationId: string) => ({
  _tag: "Allow" as const,
  evaluationId,
  durationMillis: 1,
  obligations: [],
  disclosure: { _tag: "Withheld" as const },
});

const counted = (metric: { readonly valueUnsafe: (c: typeof registry) => { readonly count: number } }, act: () => void): number => {
  const before = metric.valueUnsafe(registry).count;
  act();
  return metric.valueUnsafe(registry).count - before;
};

const dropped = (reason: HydrationDropReason, act: () => void): number => {
  const read = () => hydrationDroppedTotal.valueUnsafe(registry).occurrences.get(reason) ?? 0;
  const before = read();
  act();
  return read() - before;
};

/** Silences the default warning, which fires under vitest's `NODE_ENV`. */
const quietly = <A,>(act: () => A): A => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    return act();
  } finally {
    warn.mockRestore();
  }
};

describe("counting what crosses the network", () => {
  it("counts the entries a payload carries", () => {
    const moved = counted(hydrationDehydratedTotal, () => {
      dehydrateDecisions([
        { policy: canRead, decision: serverAllow("u1", "e1") },
        { policy: isAdmin, decision: serverAllow("u1", "e2") },
      ]);
    });
    expect(moved).toBe(2);
  });

  it("counts kept entries, not offered ones", () => {
    // The count has to agree with the payload, or the pair of numbers a panel
    // shows would report a loss on the *client* that happened on the server.
    const moved = counted(hydrationDehydratedTotal, () => {
      quietly(() =>
        dehydrateDecisions([
          { policy: canRead, decision: serverAllow("u1", "e1") },
          { policy: isAdmin, decision: serverAllow("u2", "e2") },
        ]),
      );
    });
    expect(moved).toBe(1);
  });

  it("counts a foreign-subject drop against its own reason", () => {
    const moved = dropped("ForeignSubject", () => {
      quietly(() =>
        dehydrateDecisions([
          { policy: canRead, decision: serverAllow("u1", "e1") },
          { policy: isAdmin, decision: serverAllow("u2", "e2") },
        ]),
      );
    });
    expect(moved).toBe(1);
  });

  it("counts the entries a client seeds", () => {
    const payload = dehydrateDecisions([
      { policy: canRead, decision: serverAllow("u1", "e1") },
      { policy: isAdmin, decision: serverAllow("u1", "e2") },
    ]);
    const moved = counted(hydrationSeededTotal, () => {
      hydrateDecisions(atoms, payload, alice);
    });
    expect(moved).toBe(2);
  });

  // INV-QD-045. Stated as a conservation law over the whole partition rather
  // than as a list of the cases known today: several of hydration's exits
  // were found by enumerating them, not by anyone noticing one.
  it("ACCOUNTS FOR EVERY ENTRY OFFERED TO dehydrateDecisions", () => {
    const offered = [
      { policy: canRead, decision: serverAllow("u1", "e1") },
      { policy: isAdmin, decision: serverAllow("u2", "e2") },
      { policy: isAdmin, decision: serverAllow("u1", "e3") },
    ];

    let kept = 0;
    const lost = dropped("ForeignSubject", () => {
      kept = counted(hydrationDehydratedTotal, () => {
        quietly(() => dehydrateDecisions(offered));
      });
    });

    expect(kept + lost).toBe(offered.length);
  });

  it("ACCOUNTS FOR EVERY ENTRY IN A PAYLOAD hydrateDecisions IS HANDED", () => {
    const good = dehydrateDecisions([
      { policy: canRead, decision: serverAllow("u1", "e1") },
      { policy: isAdmin, decision: serverAllow("u1", "e2") },
    ]);
    const payload: DehydratedDecisions = {
      version: 3,
      subjectId: "u1",
      entries: [...good.entries, { policy: { _tag: "NotAPolicy" }, decision: withheldAllow("e3") }],
    };

    let seeded = 0;
    const lost = dropped("UndecodablePolicy", () => {
      seeded = counted(hydrationSeededTotal, () => {
        quietly(() => hydrateDecisions(atoms, payload, alice));
      });
    });

    expect(seeded + lost).toBe(payload.entries.length);
  });

  it("accounts for a payload refused whole", () => {
    // A whole-payload refusal seeds nothing, so every entry has to land in the
    // drop bin — otherwise the biggest failure is the one that counts least.
    const payload = dehydrateDecisions([
      { policy: canRead, decision: serverAllow("u1", "e1") },
      { policy: isAdmin, decision: serverAllow("u1", "e2") },
    ]);

    let seeded = 0;
    const lost = dropped("PayloadSubjectMismatch", () => {
      seeded = counted(hydrationSeededTotal, () => {
        quietly(() => hydrateDecisions(atoms, payload, bob));
      });
    });

    expect(seeded).toBe(0);
    expect(lost).toBe(payload.entries.length);
  });

  it("counts an empty payload as nothing, not as a failure", () => {
    const payload = dehydrateDecisions([]);
    const seeded = counted(hydrationSeededTotal, () => {
      hydrateDecisions(atoms, payload, alice);
    });
    // An empty payload is a page with nothing to hydrate. It must not land in
    // the drop bins, or a working system would report a fault on every request
    // that happened to ask no questions.
    const total = hydrationDropReasons.reduce(
      (sum, reason) => sum + dropped(reason, () => {}),
      0,
    );
    expect(seeded).toBe(0);
    expect(total).toBe(0);
  });
});

describe("a payload that seeds nothing says so", () => {
  const undecodable: DehydratedDecisions = {
    version: 3,
    subjectId: "u1",
    entries: [{ policy: { _tag: "NotAPolicy" }, decision: withheldAllow("e1") }],
  };

  it("announces a payload made for another subject", () => {
    const payload = dehydrateDecisions([{ policy: canRead, decision: serverAllow("u1", "e1") }]);
    const drops: Array<HydrationDrop<unknown>> = [];

    const seeded = hydrateDecisions(atoms, payload, bob, {
      onDropped: (drop) => drops.push(drop),
    });

    expect(seeded).toEqual([]);
    expect(drops).toHaveLength(1);
    expect(drops[0]?.reason).toBe("PayloadSubjectMismatch");
    // Handed back whole. Unlike the dehydrate side this discloses nothing new —
    // they are the caller's own argument, returned.
    expect(drops[0]?.entries).toHaveLength(1);
  });

  it("announces a payload whose version this client does not read", () => {
    const drops: Array<HydrationDrop<unknown>> = [];

    // A payload arrives as JSON in a page, and `JSON.parse` yields `any`.
    const seeded = hydrateDecisions(
      atoms,
      JSON.parse('{"version":4,"subjectId":"u1","entries":[]}'),
      alice,
      { onDropped: (drop) => drops.push(drop) },
    );

    expect(seeded).toEqual([]);
    expect(drops.map((drop) => drop.reason)).toEqual(["UnsupportedPayloadVersion"]);
  });

  it("announces a payload that is not an envelope", () => {
    const drops: Array<HydrationDrop<unknown>> = [];

    const seeded = hydrateDecisions(atoms, JSON.parse("5"), alice, {
      onDropped: (drop) => drops.push(drop),
    });

    expect(seeded).toEqual([]);
    expect(drops.map((drop) => drop.reason)).toEqual(["MalformedPayload"]);
  });

  it("announces entries whose policy did not decode", () => {
    const drops: Array<HydrationDrop<unknown>> = [];

    const seeded = hydrateDecisions(atoms, undecodable, alice, {
      onDropped: (drop) => drops.push(drop),
    });

    expect(seeded).toEqual([]);
    expect(drops[0]?.reason).toBe("UndecodablePolicy");
    expect(drops[0]?.entries).toHaveLength(1);
  });

  it("reports undecodable entries once, not once each", () => {
    // A version skew makes every entry of a shape undecodable, so per-entry
    // reporting would bury a page's other output under a payload's worth of
    // identical lines.
    const many: DehydratedDecisions = {
      version: 3,
      subjectId: "u1",
      entries: [
        ...undecodable.entries,
        ...undecodable.entries,
        ...undecodable.entries,
      ],
    };
    const drops: Array<HydrationDrop<unknown>> = [];

    hydrateDecisions(atoms, many, alice, { onDropped: (drop) => drops.push(drop) });

    expect(drops).toHaveLength(1);
    expect(drops[0]?.entries).toHaveLength(3);
  });

  it("still seeds the entries that did decode", () => {
    // The undecodable ones are dropped; the rest are not held hostage to them.
    const good = dehydrateDecisions([{ policy: canRead, decision: serverAllow("u1", "e1") }]);
    const mixed: DehydratedDecisions = {
      version: 3,
      subjectId: "u1",
      entries: [...undecodable.entries, ...good.entries],
    };
    const drops: Array<HydrationDrop<unknown>> = [];

    const seeded = hydrateDecisions(atoms, mixed, alice, {
      onDropped: (drop) => drops.push(drop),
    });

    expect(seeded).toHaveLength(1);
    expect(drops[0]?.entries).toHaveLength(1);
  });

  it("counts each refusal against its own reason", () => {
    const payload = dehydrateDecisions([{ policy: canRead, decision: serverAllow("u1", "e1") }]);

    expect(
      dropped("PayloadSubjectMismatch", () =>
        quietly(() => hydrateDecisions(atoms, payload, bob)),
      ),
    ).toBe(1);
    expect(
      dropped("UnsupportedPayloadVersion", () =>
        quietly(() =>
          hydrateDecisions(atoms, JSON.parse('{"version":4,"subjectId":"u1","entries":[]}'), alice),
        ),
      ),
    ).toBe(1);
    expect(
      dropped("MalformedPayload", () =>
        quietly(() => hydrateDecisions(atoms, JSON.parse("5"), alice)),
      ),
    ).toBe(1);
    expect(
      dropped("UndecodablePolicy", () =>
        // A copy: the shared payload object may already be counted (ADR-QD-256).
        quietly(() => hydrateDecisions(atoms, structuredClone(undecodable), alice)),
      ),
    ).toBe(1);
  });

  it("counts an entry nested past the structural depth guard against its own reason", () => {
    let policy: unknown = { _tag: "HasRole", role: "x" };
    for (let i = 0; i < MAX_DECODE_DEPTH + 10; i++) policy = { _tag: "Not", policy };
    const tooDeep: DehydratedDecisions = {
      version: 3,
      subjectId: "u1",
      entries: [{ policy, decision: withheldAllow("e") }],
    };

    expect(
      dropped("EntryTooDeep", () => quietly(() => hydrateDecisions(atoms, tooDeep, alice))),
    ).toBe(1);
  });

  it("warns on the console when no reporter is supplied", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      hydrateDecisions(atoms, undecodable, alice);
      expect(warn).toHaveBeenCalledOnce();
      const message = String(warn.mock.calls[0]?.[0]);
      expect(message).toContain("did not seed 1 decision(s)");
      // The diagnosis, not just the fact: a developer meeting this is looking at
      // a page that re-decided everything and has no other clue why.
      expect(message).toContain("version skew");
    } finally {
      warn.mockRestore();
    }
  });

  it("names a different cause for each reason", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const payload = dehydrateDecisions([{ policy: canRead, decision: serverAllow("u1", "e1") }]);
      hydrateDecisions(atoms, payload, bob);
      hydrateDecisions(atoms, JSON.parse('{"version":4,"subjectId":"u1","entries":[]}'), alice);

      const messages = warn.mock.calls.map((call) => String(call[0]));
      expect(messages[0]).toContain("different subject");
      expect(messages[1]).toContain("version");
    } finally {
      warn.mockRestore();
    }
  });

  it("a refused payload says the payload was refused, not that zero decisions were lost", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      hydrateDecisions(atoms, JSON.parse('{"version":4,"subjectId":"u1","entries":[]}'), alice);
      hydrateDecisions(atoms, JSON.parse("42"), alice);

      const messages = warn.mock.calls.map((call) => String(call[0]));
      expect(messages).toHaveLength(2);
      for (const message of messages) {
        expect(message).not.toContain("did not seed 0");
        expect(message).toContain("refused the payload");
      }
      // The per-entry form is unchanged.
      warn.mockClear();
      hydrateDecisions(atoms, undecodable, alice);
      expect(String(warn.mock.calls[0]?.[0])).toContain("did not seed 1 decision(s)");
    } finally {
      warn.mockRestore();
    }
  });

  it("says nothing in production unless a reporter was supplied", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      hydrateDecisions(atoms, undecodable, alice);
      expect(warn).not.toHaveBeenCalled();

      const drops: Array<HydrationDrop<unknown>> = [];
      hydrateDecisions(atoms, undecodable, alice, { onDropped: (drop) => drops.push(drop) });
      // A supplied reporter runs in production, as `onHydrationMismatch` does.
      expect(drops).toHaveLength(1);
      expect(warn).not.toHaveBeenCalled();
    } finally {
      process.env.NODE_ENV = previous;
      warn.mockRestore();
    }
  });

  it("counts a refusal even where nothing reports it", () => {
    // The count is not an artefact of the warning. A production build folds the
    // `console.warn` away entirely, and the metric has to survive that.
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      expect(dropped("UndecodablePolicy", () => hydrateDecisions(atoms, structuredClone(undecodable), alice))).toBe(1);
    } finally {
      process.env.NODE_ENV = previous;
    }
  });
});

describe("counting re-checks", () => {
  it("counts a seeded question this client answers for itself", () => {
    // A fresh atom set per test: `announced` is a closure flag living for the
    // life of the family entry, so a shared one would count only in whichever
    // test ran first.
    const fresh = freshAtoms();
    const payload = dehydrateDecisions([{ policy: canRead, decision: serverAllow("u1", "e1") }]);

    const moved = counted(hydrationRechecksTotal, () => {
      const store = seededRegistryFor(fresh, payload);
      // Reading is what makes the client answer; until then the seed stands.
      currentDecision(store.get(fresh.decision(canRead)));
      store.dispose();
    });

    expect(moved).toBe(1);
  });

  it("does not count a question that was never seeded", () => {
    // A first answer is not a re-check. Counting one would make the ratio
    // against `hydrationMismatchesTotal` meaningless.
    const fresh = freshAtoms();

    const moved = counted(hydrationRechecksTotal, () => {
      const store = AtomRegistry.make({ initialValues: [[fresh.subject, alice] as const] });
      currentDecision(store.get(fresh.decision(isAdmin)));
      store.dispose();
    });

    expect(moved).toBe(0);
  });

  it("counts a disagreement against both counters, so the pair is a rate", () => {
    // The server allowed; this client holds nothing, so it denies.
    const fresh = freshAtoms();
    const payload = dehydrateDecisions([{ policy: isAdmin, decision: serverAllow("u1", "e1") }]);

    let rechecks = 0;
    const mismatches = counted(hydrationMismatchesTotal, () => {
      rechecks = counted(hydrationRechecksTotal, () => {
        const store = AtomRegistry.make({
          initialValues: [
            [fresh.subject, alice] as const,
            ...hydrateDecisions(fresh, payload, alice),
          ],
        });
        currentDecision(store.get(fresh.decision(isAdmin)));
        store.dispose();
      });
    });

    expect(rechecks).toBe(1);
    expect(mismatches).toBe(1);
  });

  it("counts an agreement as a re-check and not as a mismatch", () => {
    const fresh = freshAtoms();
    const payload = dehydrateDecisions([{ policy: canRead, decision: serverAllow("u1", "e1") }]);

    let rechecks = 0;
    const mismatches = counted(hydrationMismatchesTotal, () => {
      rechecks = counted(hydrationRechecksTotal, () => {
        const store = seededRegistryFor(fresh, payload);
        currentDecision(store.get(fresh.decision(canRead)));
        store.dispose();
      });
    });

    expect(rechecks).toBe(1);
    expect(mismatches).toBe(0);
  });

  it("counts once per question, however often it is read", () => {
    const fresh = freshAtoms();
    const payload = dehydrateDecisions([{ policy: canRead, decision: serverAllow("u1", "e1") }]);

    const moved = counted(hydrationRechecksTotal, () => {
      const store = seededRegistryFor(fresh, payload);
      // StrictMode renders twice, and a component may read many times. The
      // closure flag is what absorbs that.
      currentDecision(store.get(fresh.decision(canRead)));
      currentDecision(store.get(fresh.decision(canRead)));
      currentDecision(store.get(fresh.decision(canRead)));
      store.dispose();
    });

    expect(moved).toBe(1);
  });

  it("counts with no mismatch reporter wired", () => {
    // The count must not depend on `onHydrationMismatch`. It used to: the block
    // this counts in ran only when a reporter was present.
    const fresh = freshAtoms();
    const payload = dehydrateDecisions([{ policy: canRead, decision: serverAllow("u1", "e1") }]);
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";

    try {
      const moved = counted(hydrationRechecksTotal, () => {
        const store = seededRegistryFor(fresh, payload);
        currentDecision(store.get(fresh.decision(canRead)));
        store.dispose();
      });
      expect(moved).toBe(1);
    } finally {
      process.env.NODE_ENV = previous;
    }
  });
});

describe("counting one payload once", () => {
  const undecodableEntry = { policy: { _tag: "NotAPolicy" }, decision: withheldAllow("e9") };
  const mixed = (): DehydratedDecisions => ({
    ...dehydrateDecisions([{ policy: canRead, decision: serverAllow("u1", "e1") }]),
    entries: [
      ...dehydrateDecisions([{ policy: canRead, decision: serverAllow("u1", "e1") }]).entries,
      undecodableEntry,
    ],
  });
  const movedBy = (act: () => void) => {
    let seeded = 0;
    const lost = dropped("UndecodablePolicy", () => {
      seeded = counted(hydrationSeededTotal, act);
    });
    return { seeded, lost };
  };

  it("counts a payload hydrated again before any answer once, and still seeds and reports each time", () => {
    const fresh = freshAtoms();
    const payload = mixed();
    const drops: Array<HydrationDrop<unknown>> = [];
    const pairs: Array<number> = [];
    const run = () => pairs.push([...hydrateDecisions(fresh, payload, alice, { onDropped: (drop) => drops.push(drop) })].length);

    expect(movedBy(() => { run(); run(); run(); })).toEqual({ seeded: 1, lost: 1 });
    expect(pairs).toEqual([1, 1, 1]);
    expect(drops.map((drop) => drop.reason)).toEqual(["UndecodablePolicy", "UndecodablePolicy", "UndecodablePolicy"]);
  });

  it("counts it once when the second run has another atom set, as a render started over may", () => {
    const payload = mixed();
    expect(
      movedBy(() => {
        for (const set of [freshAtoms(), freshAtoms()]) hydrateDecisions(set, payload, alice, { onDropped: () => {} });
      }),
    ).toEqual({ seeded: 1, lost: 1 });
  });

  it.each([
    ["the first run's", 0],
    ["the last run's", 1],
  ] as const)("counts it again once %s seed was answered, so every re-check has a seed", (_whose, kept) => {
    const fresh = freshAtoms();
    const payload = dehydrateDecisions([{ policy: canRead, decision: serverAllow("u1", "e1") }]);
    const show = () => {
      const runs = [hydrateDecisions(fresh, payload, alice), hydrateDecisions(fresh, payload, alice)];
      const store = AtomRegistry.make({ initialValues: [[fresh.subject, alice] as const, ...(runs[kept] ?? [])] });
      currentDecision(store.get(fresh.decision(canRead)));
      store.dispose();
    };
    let seeded = 0;
    const rechecks = counted(hydrationRechecksTotal, () => {
      seeded = counted(hydrationSeededTotal, () => { show(); show(); });
    });
    expect({ seeded, rechecks }).toEqual({ seeded: 2, rechecks: 2 });
  });

  it("counts two equal payloads as two, and one payload for each subject it is hydrated for", () => {
    const fresh = freshAtoms();
    const quiet = { onDropped: () => {} };
    expect(
      movedBy(() => {
        hydrateDecisions(fresh, mixed(), alice, quiet);
        hydrateDecisions(fresh, mixed(), alice, quiet);
      }),
    ).toEqual({ seeded: 2, lost: 2 });

    const payload = mixed();
    const refused = dropped("PayloadSubjectMismatch", () => {
      expect(
        movedBy(() => {
          hydrateDecisions(fresh, payload, alice, quiet);
          hydrateDecisions(fresh, payload, bob, quiet);
          hydrateDecisions(fresh, payload, bob, quiet);
        }),
      ).toEqual({ seeded: 1, lost: 1 });
    });
    expect(refused).toBe(2);
  });

  it("counts every refusal of a payload that is not an object, which has no identity to compare", () => {
    const refuse = () => hydrateDecisions(freshAtoms(), JSON.parse("5"), alice, { onDropped: () => {} });
    expect(dropped("MalformedPayload", () => { refuse(); refuse(); })).toBe(2);
  });
});

/** An atom set of this test's own, so its `announced` flags start unset. */
const freshAtoms = () => makeQadiAtoms(EvaluationServicesNone);

const seededRegistryFor = (
  set: ReturnType<typeof makeQadiAtoms>,
  payload: DehydratedDecisions,
) =>
  AtomRegistry.make({
    initialValues: [
      [set.subject, alice] as const,
      ...hydrateDecisions(set, payload, alice),
    ],
  });
