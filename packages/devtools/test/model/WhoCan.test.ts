/**
 * Who can (BEH-QD-1026, BEH-QD-1029, DVEXR-02).
 *
 * A row is a decision core's `decideSubjects` made, so the tracer's claim is checked against core's own `evaluate` under the
 * same subject and the same sealed environment, and not against an expectation its author wrote down. The rest pins the three
 * lists, the limits, the plan before the run, the chunking and the interruption.
 */
import { assert, describe, it } from "@effect/vitest";
import { vi } from "vitest";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as HashMap from "effect/HashMap";
import * as Layer from "effect/Layer";
import * as Predicate from "effect/Predicate";
import {
  allOf,
  anyOf,
  attributeResolverPort,
  currentSubjectLayer,
  evaluate,
  evaluationEnvironment,
  fixturePortsLayer,
  fromRoles,
  gte,
  hasAttribute,
  hasCustom,
  hasPermission,
  hasRelationship,
  hasRole,
  makeSubject,
  permission,
  PortReply,
  portsLayer,
  recordingPort,
  role,
  scriptedPort,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { emptyAnswers } from "../../src/model/Capture.ts";
import { CANDIDATE_BOUND, CandidateSubject, DirectoryState, subjectOf } from "../../src/model/Candidates.ts";
import { Grant } from "../../src/model/Grants.ts";
import { fixtures, live, snapshot } from "../../src/model/SimulationSource.ts";
import { WhoCanLimit, whoCan, whoCanPlan, whoCanRun } from "../../src/model/WhoCan.ts";
import type { WhoCanOptions, WhoCanQuestion } from "../../src/model/WhoCan.ts";

// Each `decideSubjects` call is counted by size, through a wrapper in this file and never by editing core.
const decideSubjectsSizes = vi.hoisted(() => ({ sizes: new Array<number>() }));
vi.mock("@qadi/core", async (importOriginal) => {
  const original = await importOriginal<typeof import("@qadi/core")>();
  return {
    ...original,
    decideSubjects: (...args: Parameters<typeof original.decideSubjects>) =>
      Effect.suspend(() => {
        decideSubjectsSizes.sizes.push(args[1].length);
        return original.decideSubjects(...args);
      }),
  };
});

const editorRole = role({ name: "editor", permissions: [permission("docs", "edit")] });
const editsOrAuthors: Policy = anyOf([hasRole("editor"), hasRelationship("author-of")]);
const options: WhoCanOptions = {
  catalogue: { roles: [editorRole] },
  grants: { remedies: Grant.NotGranted(), whoCan: Grant.NotGranted(), whyNot: Grant.NotGranted() },
};

const alice = CandidateSubject.Typed({ subject: fromRoles({ id: "alice", roles: [editorRole] }) });
const bob = CandidateSubject.Typed({ subject: makeSubject({ id: "bob" }) });

const typed = (id: string) => CandidateSubject.Typed({ subject: makeSubject({ id }) });
const many = (count: number) => Array.from({ length: count }, (_, index) => typed(`u${String(index)}`));
const idsOf = (rows: ReadonlyArray<{ readonly candidate: CandidateSubject }>) => rows.map((row) => subjectOf(row.candidate).id);

/** A policy that reads the attribute port: an editor never asks it, anyone else does. */
const needsClearance: Policy = hasAttribute("clearance", gte(1));

/** A live source whose attribute port answers by subject id, counting its calls. */
const clearanceLive = (replies: Readonly<Record<string, PortReply<unknown>>>) => {
  const attributes = recordingPort(
    attributeResolverPort,
    scriptedPort(attributeResolverPort, (subjectId) => replies[subjectId], "live").layer,
  );
  return { attributes, source: live(portsLayer({ AttributeResolver: attributes.layer })) };
};

const questionOf = (parts: Partial<WhoCanQuestion>): WhoCanQuestion => ({
  policy: editsOrAuthors,
  action: "edit",
  resource: { id: "doc-1" },
  candidates: [alice, bob],
  source: fixtures,
  faults: HashMap.empty(),
  ...parts,
});

describe("two candidates end to end", () => {
  it.effect("one is allowed with its way in and one is denied with its closest branch, each as evaluate decides it", () =>
    Effect.gen(function* () {
      const answer = yield* whoCan(questionOf({}), options);

      assert.deepStrictEqual(
        answer.allowed.map((row) => subjectOf(row.candidate).id),
        ["alice"],
      );
      assert.deepStrictEqual(
        answer.denied.map((row) => subjectOf(row.candidate).id),
        ["bob"],
      );
      assert.deepStrictEqual(answer.failed, []);
      assert.isTrue(answer.completed);

      // The way in runs from the root to the role node that allowed.
      assert.deepStrictEqual(answer.allowed[0]?.path, ["any of", "editor"]);

      // The closest branch is the first the denial's ranking holds.
      const closest = answer.denied[0]?.closest;
      assert.strictEqual(closest?.rank, 1);
      assert.strictEqual(closest?.path, "$.0");
      assert.strictEqual(closest?.label, "editor");

      // The reference: `evaluate` for the same subjects, in an environment sealed the same way.
      for (const [row, candidate] of [
        [answer.allowed[0], alice],
        [answer.denied[0], bob],
      ] as const) {
        const reference = yield* evaluate(editsOrAuthors, { action: "edit", resource: { id: "doc-1" } }).pipe(
          Effect.provide(
            Layer.merge(
              currentSubjectLayer(subjectOf(candidate)),
              evaluationEnvironment({ ports: fixturePortsLayer({}), idPrefix: "ref", clock: Layer.empty, shadow: "sealed" }),
            ),
          ),
        );
        assert.strictEqual(row?.decision._tag, reference._tag);
        assert.deepStrictEqual(row?.decision.trace, reference.trace);
      }
    }),
  );
});

describe("each row kind", () => {
  it.effect("a failing port is Failed with its error and a candidate the port answered is not touched, in candidate order", () =>
    Effect.gen(function* () {
      const host = clearanceLive({ alice: PortReply.fail("down"), bob: PortReply.answer(5), carol: PortReply.answer(0) });
      const answer = yield* whoCan(
        questionOf({
          policy: needsClearance,
          candidates: [typed("alice"), typed("bob"), typed("carol")],
          source: host.source,
        }),
        options,
      );

      assert.deepStrictEqual(idsOf(answer.allowed), ["bob"]);
      assert.deepStrictEqual(idsOf(answer.denied), ["carol"]);
      assert.deepStrictEqual(idsOf(answer.failed), ["alice"]);
      const failure = answer.failed[0];
      assert.strictEqual(failure?._tag, "Failed");
      assert.isTrue(failure?._tag === "Failed" && Predicate.isTagged(failure.error, "AttributeResolveError"));
      assert.isFalse(answer.completed);
      // The control: the port was reached, so the failure above is the port's and not the runner's.
      assert.strictEqual(host.attributes.calls.length, 3);
    }),
  );

  it.effect("a request the snapshot never saw is NotCaptured with its port, in failed and never in denied", () =>
    Effect.gen(function* () {
      const answer = yield* whoCan(
        questionOf({ policy: needsClearance, candidates: [typed("alice"), typed("bob")], source: snapshot(emptyAnswers) }),
        options,
      );

      assert.deepStrictEqual(answer.denied, []);
      assert.deepStrictEqual(answer.allowed, []);
      assert.deepStrictEqual(idsOf(answer.failed), ["alice", "bob"]);
      assert.isTrue(answer.failed.every((row) => row._tag === "NotCaptured" && row.port === "AttributeResolver"));
      assert.isFalse(answer.completed);
    }),
  );

  it.effect("denied holds no failed and no uncaptured candidate, in either kind of run", () =>
    Effect.gen(function* () {
      const down = clearanceLive({ alice: PortReply.fail("down") });
      const failed = yield* whoCan(questionOf({ policy: needsClearance, candidates: [typed("alice")], source: down.source }), options);
      const missed = yield* whoCan(
        questionOf({ policy: needsClearance, candidates: [typed("alice")], source: snapshot(emptyAnswers) }),
        options,
      );

      for (const answer of [failed, missed]) {
        assert.deepStrictEqual(answer.denied, []);
        assert.strictEqual(answer.failed.length, 1);
      }
    }),
  );

  it.effect("an allow keeps its fields and the duties it owes", () =>
    Effect.gen(function* () {
      const answer = yield* whoCan(questionOf({}), options);
      const row = answer.allowed[0];
      assert.deepStrictEqual(row?.fields, row?.decision.visibleFields);
      assert.deepStrictEqual(row?.obligations, row?.decision.obligations);
    }),
  );
});

describe("the limits", () => {
  const limitTags = (limits: ReadonlyArray<{ readonly _tag: string }>) => limits.map((limit) => limit._tag);

  it.effect("CandidatesOnly is always carried, with nothing omitted when the set left nothing out", () =>
    Effect.gen(function* () {
      const answer = yield* whoCan(questionOf({}), options);
      assert.deepStrictEqual(answer.limits, [WhoCanLimit.CandidatesOnly({ evaluated: 2, omitted: 0 })]);
    }),
  );

  it.effect("states how many subjects the candidate set left out", () =>
    Effect.gen(function* () {
      const answer = yield* whoCan(questionOf({}), { ...options, omitted: 7 });
      assert.deepStrictEqual(answer.limits, [WhoCanLimit.CandidatesOnly({ evaluated: 2, omitted: 7 })]);
    }),
  );

  it.effect("a directory that was not loaded, was never given, or failed is each stated, and a loaded one states nothing", () =>
    Effect.gen(function* () {
      const cause = new Error("directory down");
      const under = (directory: DirectoryState | undefined) =>
        whoCan(questionOf({}), { ...options, directory }).pipe(Effect.map((answer) => answer.limits.slice(1)));

      assert.deepStrictEqual(yield* under(DirectoryState.NotLoaded()), [WhoCanLimit.DirectoryNotRead({ why: "NotAsked" })]);
      assert.deepStrictEqual(yield* under(DirectoryState.Loading()), [WhoCanLimit.DirectoryNotRead({ why: "NotAsked" })]);
      assert.deepStrictEqual(yield* under(DirectoryState.NoDirectory()), [WhoCanLimit.DirectoryNotRead({ why: "NoDirectory" })]);
      assert.deepStrictEqual(yield* under(DirectoryState.DirectoryFailed({ cause })), [WhoCanLimit.DirectoryFailed({ cause })]);
      assert.deepStrictEqual(yield* under(DirectoryState.Loaded({ subjects: [], omitted: 0 })), []);
      assert.deepStrictEqual(yield* under(undefined), []);
    }),
  );

  it.effect("a custom predicate is stated as answered by its default under fixtures, and not under a snapshot or a live run", () =>
    Effect.gen(function* () {
      const custom: Policy = allOf([hasPermission(permission("docs", "edit")), hasCustom("anything")]);
      const under = (source: WhoCanQuestion["source"]) =>
        whoCan(questionOf({ policy: custom, source }), options).pipe(Effect.map((answer) => limitTags(answer.limits)));

      assert.deepStrictEqual(yield* under(fixtures), ["CandidatesOnly", "CustomAnsweredByDefault"]);
      assert.deepStrictEqual(yield* under(snapshot(emptyAnswers)), ["CandidatesOnly", "NotCaptured"]);
      assert.deepStrictEqual(yield* under(clearanceLive({}).source), ["CandidatesOnly"]);
      assert.notInclude(limitTags((yield* whoCan(questionOf({}), options)).limits), "CustomAnsweredByDefault");
    }),
  );

  it.effect("the deterministic clock is stated, and the runtime's is not", () =>
    Effect.gen(function* () {
      const fixed = yield* whoCan(questionOf({}), { ...options, clock: "deterministic" });
      assert.deepStrictEqual(limitTags(fixed.limits), ["CandidatesOnly", "ClockFixed"]);
      const real = yield* whoCan(questionOf({}), { ...options, clock: "live" });
      assert.deepStrictEqual(limitTags(real.limits), ["CandidatesOnly"]);
    }),
  );

  it.effect("counts the uncaptured candidates, and every limit that holds keeps its place in the list", () =>
    Effect.gen(function* () {
      const custom: Policy = allOf([needsClearance, hasCustom("anything")]);
      const answer = yield* whoCan(
        questionOf({ policy: custom, candidates: [typed("alice"), typed("bob")], source: snapshot(emptyAnswers) }),
        { ...options, omitted: 1, directory: DirectoryState.NoDirectory(), clock: "deterministic" },
      );
      assert.deepStrictEqual(answer.limits, [
        WhoCanLimit.CandidatesOnly({ evaluated: 2, omitted: 1 }),
        WhoCanLimit.DirectoryNotRead({ why: "NoDirectory" }),
        WhoCanLimit.ClockFixed(),
        WhoCanLimit.NotCaptured({ count: 2 }),
      ]);

      const everything = yield* whoCan(questionOf({ policy: custom, candidates: [typed("alice")] }), {
        ...options,
        omitted: 1,
        directory: DirectoryState.NotLoaded(),
        clock: "deterministic",
      });
      assert.deepStrictEqual(limitTags(everything.limits), [
        "CandidatesOnly",
        "DirectoryNotRead",
        "CustomAnsweredByDefault",
        "ClockFixed",
      ]);
    }),
  );
});

describe("whoCanPlan", () => {
  it("a question with no candidate is not ready and names the missing part", () => {
    assert.deepStrictEqual(whoCanPlan(questionOf({ candidates: [] })), { _tag: "NotReady", missing: ["candidate"] });
  });

  it("refuses more candidates than the bound with the count, and the bound itself is ready", () => {
    const over = whoCanPlan(questionOf({ candidates: many(CANDIDATE_BOUND + 1) }));
    assert.deepStrictEqual(over, { _tag: "TooLarge", candidates: CANDIDATE_BOUND + 1, bound: CANDIDATE_BOUND });
    assert.strictEqual(whoCanPlan(questionOf({ candidates: many(CANDIDATE_BOUND) }))._tag, "Ready");
  });

  it("states no I/O under fixtures and at most candidates times ports under live", () => {
    const reads: Policy = allOf([needsClearance, hasRelationship("owner"), hasRole("editor")]);
    const offline = whoCanPlan(questionOf({ policy: reads, candidates: many(3) }));
    assert.deepStrictEqual(offline, { _tag: "Ready", candidates: 3, evaluations: 3, causesIO: false, ports: 2, maxPortCalls: 6 });

    const online = whoCanPlan(questionOf({ policy: reads, candidates: many(3), source: clearanceLive({}).source }));
    assert.strictEqual(online._tag === "Ready" && online.causesIO, true);
    assert.strictEqual(online._tag === "Ready" ? online.maxPortCalls : -1, 6);
    assert.strictEqual(snapshot(emptyAnswers)._tag, "Snapshot");
    const held = whoCanPlan(questionOf({ policy: reads, candidates: many(3), source: snapshot(emptyAnswers) }));
    assert.strictEqual(held._tag === "Ready" && held.causesIO, false);
  });
});

describe("a run", () => {
  it.effect("a question that is not ready runs nothing, calls no decideSubjects and no port, and answers no row", () =>
    Effect.gen(function* () {
      const host = clearanceLive({});
      decideSubjectsSizes.sizes.length = 0;
      const none = yield* whoCan(questionOf({ policy: needsClearance, candidates: [], source: host.source }), options);
      const big = yield* whoCan(
        questionOf({ policy: needsClearance, candidates: many(CANDIDATE_BOUND + 1), source: host.source }),
        options,
      );

      for (const answer of [none, big]) {
        assert.deepStrictEqual([answer.allowed, answer.denied, answer.failed], [[], [], []]);
        assert.isFalse(answer.completed);
        assert.strictEqual(answer.limits[0]?._tag, "CandidatesOnly");
      }
      assert.deepStrictEqual(none.limits[0], WhoCanLimit.CandidatesOnly({ evaluated: 0, omitted: 0 }));
      assert.deepStrictEqual(decideSubjectsSizes.sizes, []);
      assert.strictEqual(host.attributes.calls.length, 0);
    }),
  );

  it.effect("runs 120 candidates as three decideSubjects calls of 50, 50 and 20, with monotone progress and a frame after each", () =>
    Effect.gen(function* () {
      const progress: Array<readonly [number, number]> = [];
      let frames = 0;
      decideSubjectsSizes.sizes.length = 0;
      const answer = yield* whoCan(questionOf({ candidates: many(120) }), {
        ...options,
        frame: Effect.sync(() => {
          frames += 1;
        }),
        progress: (done, total) => progress.push([done, total]),
      });

      assert.deepStrictEqual(decideSubjectsSizes.sizes, [50, 50, 20]);
      assert.deepStrictEqual(progress, [
        [50, 120],
        [100, 120],
        [120, 120],
      ]);
      assert.strictEqual(frames, 3);
      assert.strictEqual(answer.allowed.length + answer.denied.length + answer.failed.length, 120);
      // Rows keep the question's order across chunks.
      assert.deepStrictEqual(idsOf(answer.denied), many(120).map((candidate) => subjectOf(candidate).id));
      assert.deepStrictEqual(answer.limits, [WhoCanLimit.CandidatesOnly({ evaluated: 120, omitted: 0 })]);
    }),
  );

  it.effect("keeps no row when interrupted between chunks", () =>
    Effect.gen(function* () {
      const atFrame = yield* Deferred.make<void>();
      const run = yield* Effect.forkChild(
        whoCan(questionOf({ candidates: many(120) }), {
          ...options,
          frame: Deferred.succeed(atFrame, undefined).pipe(Effect.andThen(Effect.never)),
        }),
      );
      yield* Deferred.await(atFrame);
      const exit = yield* Fiber.interrupt(run).pipe(Effect.andThen(Fiber.await(run)));
      assert.isTrue(Exit.isFailure(exit));
    }),
  );

  it.effect("states what it was measured under: its question, source, grants and when", () =>
    Effect.gen(function* () {
      const question = questionOf({});
      const answer = yield* whoCan(question, { ...options, capturedAt: 7 });
      assert.strictEqual(answer.measured.question, question);
      assert.strictEqual(answer.measured.source._tag, "Fixtures");
      assert.isFalse(answer.measured.withDirectory);

      const held = yield* whoCan({ ...question, source: snapshot(emptyAnswers) }, { ...options, capturedAt: 7 });
      assert.deepStrictEqual(held.measured.source, { _tag: "Snapshot", capturedAt: 7 });
      const withDirectory = yield* whoCan(
        questionOf({ candidates: [CandidateSubject.Directory({ subject: makeSubject({ id: "d" }), seenInLog: false })] }),
        options,
      );
      assert.isTrue(withDirectory.measured.withDirectory);
    }),
  );
  it.effect("whoCanRun answers the same rows, limits and completion with no measured record, and whoCan is it plus measured", () =>
    Effect.gen(function* () {
      const question = questionOf({ candidates: [alice, bob, typed("carol")] });
      const { measured, ...answer } = yield* whoCan(question, { ...options, omitted: 2, directory: DirectoryState.NoDirectory() });
      const run = yield* whoCanRun(question, { omitted: 2, directory: DirectoryState.NoDirectory() });

      assert.deepStrictEqual(run, answer);
      assert.notProperty(run, "measured");
      assert.strictEqual(measured.question, question);
      assert.deepStrictEqual(run.limits.map((limit) => limit._tag), ["CandidatesOnly", "DirectoryNotRead"]);
      assert.deepStrictEqual(yield* whoCanRun(questionOf({ candidates: [] }), {}), {
        allowed: [],
        denied: [],
        failed: [],
        limits: [WhoCanLimit.CandidatesOnly({ evaluated: 0, omitted: 0 })],
        completed: false,
      });
    }),
  );
});
