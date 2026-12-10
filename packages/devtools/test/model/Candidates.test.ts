/**
 * The candidate subjects the dock asks about (BEH-QD-1020, BEH-QD-1021, DVEXR-02).
 *
 * A role candidate is checked through core's `evaluate`, because the claim is that the dock asks core about a subject
 * holding exactly that role: a hand-built expectation would prove only what its author assumed `fromRoles` does.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import {
  currentSubjectLayer,
  evaluate,
  EvaluationServicesNone,
  hasRole,
  makeSubject,
  permission,
  role,
} from "@qadi/core";
import type { AuthSubject, Policy } from "@qadi/core";
import {
  CANDIDATE_BOUND,
  candidateKeyOf,
  candidatesOf,
  CandidateSubject,
  DirectoryState,
  readDirectory,
  subjectOf,
} from "../../src/model/Candidates.ts";
import type { SubjectDirectory } from "../../src/model/Candidates.ts";
import { Grant } from "../../src/model/Grants.ts";

const reader = role({ name: "reader", permissions: [permission("doc", "read")] });
const editor = role({ name: "editor", permissions: [permission("doc", "write")], inherits: [reader] });
const catalogue = { roles: [editor, reader] };
const editorPolicy: Policy = hasRole("editor");

/** Whether core allows `policy` for the subject a candidate stands for. */
const allows = (candidate: CandidateSubject, policy: Policy) =>
  evaluate(policy).pipe(
    Effect.provide(Layer.mergeAll(currentSubjectLayer(subjectOf(candidate)), EvaluationServicesNone)),
    Effect.map((decision) => decision._tag === "Allow"),
  );

describe("a role candidate end to end", () => {
  it.effect("core allows exactly what the role grants", () =>
    Effect.gen(function* () {
      const { candidates } = candidatesOf({ catalogue });
      const [editorCandidate, readerCandidate, noRole] = candidates;
      if (editorCandidate === undefined || readerCandidate === undefined || noRole === undefined) {
        return assert.fail("the catalogue's two roles and no role were not made candidates");
      }

      assert.isTrue(yield* allows(editorCandidate, editorPolicy));
      assert.isFalse(yield* allows(readerCandidate, editorPolicy));
      assert.isFalse(yield* allows(noRole, editorPolicy));
      // The editor inherits the reader, as a real subject holding `editor` does.
      assert.isTrue(yield* allows(editorCandidate, hasRole("reader")));
    }),
  );

  it("a role candidate holds that role and its flattened permissions, and no role holds nothing", () => {
    const subject = subjectOf(CandidateSubject.Role({ role: editor }));
    assert.strictEqual(subject.id, "role:editor");
    assert.sameMembers([...subject.roles], ["editor", "reader"]);
    assert.sameMembers([...subject.permissions], ["doc:write", "doc:read"]);

    const none = subjectOf(CandidateSubject.NoRole());
    assert.strictEqual(none.id, "no-role");
    assert.strictEqual(none.roles.size, 0);
    assert.strictEqual(none.permissions.size, 0);
  });
});

const subjectNamed = (id: string): AuthSubject => makeSubject({ id });
const loaded = (ids: ReadonlyArray<string>, omitted = 0) => DirectoryState.Loaded({ subjects: ids.map(subjectNamed), omitted });
/** Each candidate as its tag and, where it has one, the id or role name that tells it from the rest. */
const named = (candidates: ReadonlyArray<CandidateSubject>) =>
  candidates.map((candidate) =>
    CandidateSubject.$match(candidate, {
      Role: ({ role }) => `Role:${role.name}`,
      NoRole: () => "NoRole",
      Typed: ({ subject }) => `Typed:${subject.id}`,
      Directory: ({ subject }) => `Directory:${subject.id}`,
    }),
  );

describe("candidatesOf keeps source order and the bound (BEH-QD-1020)", () => {
  it("lists roles in catalogue order, then no role, then typed subjects, then directory subjects", () => {
    const { candidates, omitted } = candidatesOf({
      catalogue,
      typed: [subjectNamed("zed"), subjectNamed("amy")],
      directory: loaded(["mia", "bob"]),
    });
    assert.deepStrictEqual(named(candidates), [
      "Role:editor",
      "Role:reader",
      "NoRole",
      "Typed:zed",
      "Typed:amy",
      "Directory:mia",
      "Directory:bob",
    ]);
    assert.strictEqual(omitted, 0);
  });

  it("gives equal candidates for equal input", () => {
    const parts = { catalogue, typed: [subjectNamed("amy")], directory: loaded(["bob"]) };
    assert.deepStrictEqual(candidatesOf(parts), candidatesOf(parts));
  });

  it("keeps 200 of 150 roles, no role and 100 directory subjects and counts 51 as omitted", () => {
    const roles = Array.from({ length: 150 }, (_, index) => role({ name: `r${index}` }));
    const ids = Array.from({ length: 100 }, (_, index) => `d${index}`);
    const { candidates, omitted } = candidatesOf({ catalogue: { roles }, directory: loaded(ids) });
    assert.strictEqual(candidates.length, CANDIDATE_BOUND);
    assert.strictEqual(omitted, 51);
    // The cut falls in the directory: every role and no role are kept, the last 51 directory subjects are not.
    assert.strictEqual(named(candidates)[150], "NoRole");
    assert.strictEqual(named(candidates)[199], "Directory:d48");
  });

  it("counts what the directory read left out beside what the bound cuts", () => {
    const { candidates, omitted } = candidatesOf({ directory: loaded(["a", "b"], 7) });
    assert.strictEqual(candidates.length, 2);
    assert.strictEqual(omitted, 7);
  });

  it("keeps the first of a repeated directory id and counts the repeat as omitted", () => {
    const { candidates, omitted } = candidatesOf({ directory: loaded(["alice", "alice", "bob"]) });
    assert.deepStrictEqual(named(candidates), ["Directory:alice", "Directory:bob"]);
    assert.strictEqual(omitted, 1);
  });

  it("makes a typed and a directory subject with one id two candidates", () => {
    const { candidates, omitted } = candidatesOf({
      typed: [subjectNamed("alice")],
      directory: loaded(["alice"]),
    });
    assert.deepStrictEqual(named(candidates), ["Typed:alice", "Directory:alice"]);
    assert.strictEqual(omitted, 0);
  });

  it("keeps a typed subject equal to an earlier one once and counts the repeat as omitted (WR-B-04)", () => {
    const { candidates, omitted } = candidatesOf({
      typed: [makeSubject({ id: "alice", roles: ["editor"] }), makeSubject({ id: "alice", roles: ["editor"] }), makeSubject({ id: "bob" })],
    });
    assert.deepStrictEqual(named(candidates), ["Typed:alice", "Typed:bob"]);
    assert.strictEqual(omitted, 1);
  });

  it("keys two typed subjects that share an id apart by their ordinal among that id's typed subjects (WR-B-04)", () => {
    const { candidates } = candidatesOf({
      typed: [
        makeSubject({ id: "alice", roles: ["editor"] }),
        makeSubject({ id: "bob" }),
        makeSubject({ id: "alice", roles: ["reader"] }),
        makeSubject({ id: "alice" }),
      ],
      directory: loaded(["alice"]),
    });
    const keys = candidates.map(candidateKeyOf);
    assert.deepStrictEqual(keys, ["Typed:alice", "Typed:bob", "Typed:alice#1", "Typed:alice#2", "Directory:alice"]);
    assert.strictEqual(new Set(keys).size, keys.length);
  });

  it("answers an empty set with nothing omitted when there is no role, typed or directory subject", () => {
    assert.deepStrictEqual(candidatesOf({}), { candidates: [], omitted: 0 });
    assert.deepStrictEqual(candidatesOf({ catalogue: { roles: [] }, typed: [], directory: loaded([]) }), {
      candidates: [],
      omitted: 0,
    });
  });

  it("reads no directory subject from a directory that is not loaded", () => {
    for (const directory of [
      DirectoryState.NotLoaded(),
      DirectoryState.Loading(),
      DirectoryState.NoDirectory(),
      DirectoryState.DirectoryFailed({ cause: "down" }),
    ]) {
      assert.deepStrictEqual(candidatesOf({ directory }), { candidates: [], omitted: 0 });
    }
  });

  it("marks a directory subject the log holds as seen, and makes no candidate from the log alone", () => {
    const seen = (id: string) => id === "bob" || id === "ghost";
    const { candidates } = candidatesOf({ typed: [subjectNamed("bob")], directory: loaded(["amy", "bob"]), seen });
    assert.deepStrictEqual(
      candidates.map((candidate) => (candidate._tag === "Directory" ? candidate.seenInLog : undefined)),
      [undefined, false, true],
    );
    // `ghost` is in the log and in no list: it is nobody's candidate.
    assert.notInclude(named(candidates), "Directory:ghost");
    assert.strictEqual(candidates.length, 3);
  });
});

describe("readDirectory reads under the who-can grant only (BEH-QD-1021)", () => {
  const spy = (subjects: ReadonlyArray<AuthSubject>) => {
    const limits: Array<number> = [];
    const directory: SubjectDirectory = {
      list: (limit) => {
        limits.push(limit);
        return Effect.succeed(subjects);
      },
    };
    return { directory, limits };
  };

  it.effect("never calls list without the grant", () =>
    Effect.gen(function* () {
      const { directory, limits } = spy([subjectNamed("amy")]);
      assert.deepStrictEqual(yield* readDirectory(directory, Grant.NotGranted()), DirectoryState.NotLoaded());
      assert.deepStrictEqual(limits, []);
    }),
  );

  it.effect("answers NoDirectory when the host gave none", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* readDirectory(undefined, Grant.Granted()), DirectoryState.NoDirectory());
      assert.deepStrictEqual(yield* readDirectory(undefined, Grant.NotGranted()), DirectoryState.NotLoaded());
    }),
  );

  it.effect("calls list once with one more than the bound and keeps the bound", () =>
    Effect.gen(function* () {
      const ids = Array.from({ length: CANDIDATE_BOUND + 1 }, (_, index) => `s${index}`);
      const { directory, limits } = spy(ids.map(subjectNamed));
      const state = yield* readDirectory(directory, Grant.Granted());
      assert.deepStrictEqual(limits, [201]);
      assert.strictEqual(state._tag, "Loaded");
      if (state._tag === "Loaded") {
        assert.strictEqual(state.subjects.length, CANDIDATE_BOUND);
        assert.strictEqual(state.omitted, 1);
        assert.strictEqual(state.subjects[0]?.id, "s0");
      }
    }),
  );

  it.effect("counts every entry past the bound of a host that ignores the limit", () =>
    Effect.gen(function* () {
      const { directory } = spy(Array.from({ length: 10_000 }, (_, index) => subjectNamed(`s${index}`)));
      const state = yield* readDirectory(directory, Grant.Granted());
      assert.strictEqual(state._tag === "Loaded" ? state.subjects.length : -1, CANDIDATE_BOUND);
      assert.strictEqual(state._tag === "Loaded" ? state.omitted : -1, 10_000 - CANDIDATE_BOUND);
    }),
  );

  it.effect("keeps a short list whole with nothing omitted", () =>
    Effect.gen(function* () {
      const { directory } = spy([subjectNamed("amy"), subjectNamed("bob")]);
      assert.deepStrictEqual(yield* readDirectory(directory, Grant.Granted()), loaded(["amy", "bob"]));
    }),
  );

  it.effect("answers a failing, a dying and a throwing list as DirectoryFailed with the cause, never as an empty list", () =>
    Effect.gen(function* () {
      const boom = new Error("boom");
      const failing: SubjectDirectory = { list: () => Effect.fail("down") };
      const dying: SubjectDirectory = { list: () => Effect.die(boom) };
      const throwing: SubjectDirectory = {
        list: () => {
          throw boom;
        },
      };
      assert.deepStrictEqual(yield* readDirectory(failing, Grant.Granted()), DirectoryState.DirectoryFailed({ cause: "down" }));
      assert.deepStrictEqual(yield* readDirectory(dying, Grant.Granted()), DirectoryState.DirectoryFailed({ cause: boom }));
      assert.deepStrictEqual(yield* readDirectory(throwing, Grant.Granted()), DirectoryState.DirectoryFailed({ cause: boom }));
    }),
  );

  it.effect("passes an interruption through as no answer", () =>
    Effect.gen(function* () {
      const interrupted: SubjectDirectory = { list: () => Effect.interrupt };
      const exit = yield* Effect.exit(readDirectory(interrupted, Grant.Granted()));
      assert.isTrue(Exit.isFailure(exit) && Cause.hasInterrupts(exit.cause));
    }),
  );
});
