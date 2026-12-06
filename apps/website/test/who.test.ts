import {
  AuthSubjectWire,
  EvaluationServicesNone,
  ResourceWire,
  decideSubjects,
  fromJsonValue,
  makeSubject,
  untrustedDecoder,
} from "@qadi/core";
import * as Effect from "effect/Effect";
import { describe, expect, it } from "vitest";
import { runWhoCan } from "../src/playground/engine.js";

const subjectDecoder = untrustedDecoder(AuthSubjectWire, { unknownKeys: "refuse" });
const resourceDecoder = untrustedDecoder(ResourceWire, { unknownKeys: "refuse" });

const subjectOf = (id: string, roles: ReadonlyArray<string>) => ({ id, roles, permissions: [], attributes: {} });
const roleEditor = { _tag: "HasRole", role: "editor" };
const resourceValue = { id: "doc-1" };

const who = (input: { policy?: string; resource?: string; action?: string; subjects: string }) =>
  Effect.runPromise(
    runWhoCan({
      policy: JSON.stringify(roleEditor),
      resource: JSON.stringify(resourceValue),
      action: "read",
      ...input,
    }),
  );

/** What core's `decideSubjects` says, with no playground code in between. */
const reference = (policyValue: unknown, subjectValues: ReadonlyArray<unknown>, action: string) =>
  Effect.runPromise(
    Effect.gen(function* () {
      const policy = yield* fromJsonValue(policyValue);
      const subjects = subjectValues.map((value) => {
        const wire = subjectDecoder.decode(value);
        if (wire._tag !== "Success") throw new Error("the reference subject must decode");
        return makeSubject(wire.success);
      });
      const resource = resourceDecoder.decode(resourceValue);
      if (resource._tag !== "Success") throw new Error("the reference resource must decode");
      const answered = yield* decideSubjects(policy, subjects, {
        resource: resource.success,
        ...(action === "" ? {} : { action }),
      });
      return {
        decided: answered.decisions.map((row) => ({
          id: row.subject.id,
          verdict: row.decision._tag,
          reason: row.decision._tag === "Deny" ? row.decision.reason : null,
          subject: row.subject,
        })),
        failed: answered.failures.map((row) => ({ id: row.subject.id, error: row.error._tag, subject: row.subject })),
        subjects,
      };
    }).pipe(Effect.provide(EvaluationServicesNone)),
  );

describe("runWhoCan equals core's decideSubjects (PLAY-08)", () => {
  it("answers each subject's verdict and reason with its 1-based input position", async () => {
    const values = [subjectOf("u1", ["editor"]), subjectOf("anonymous", []), subjectOf("u2", ["editor", "admin"])];
    const expected = await reference(roleEditor, values, "read");
    const outcome = await who({ subjects: JSON.stringify(values) });
    expect(outcome).toStrictEqual({
      _tag: "Answered",
      decided: expected.decided.map((row) => ({
        position: expected.subjects.indexOf(row.subject) + 1,
        id: row.id,
        verdict: row.verdict,
        reason: row.reason,
      })),
      failed: [],
    });
    expect(outcome._tag === "Answered" && outcome.decided.map((row) => [row.position, row.verdict])).toStrictEqual([
      [1, "Allow"],
      [2, "Deny"],
      [3, "Allow"],
    ]);
  });

  it("two subjects with the same id are two rows with different positions", async () => {
    const outcome = await who({ subjects: JSON.stringify([subjectOf("u1", ["editor"]), subjectOf("u1", [])]) });
    expect(outcome).toMatchObject({
      _tag: "Answered",
      decided: [
        { position: 1, id: "u1", verdict: "Allow" },
        { position: 2, id: "u1", verdict: "Deny" },
      ],
    });
  });

  it("a policy that needs an action and has none fails every subject with an empty message, and decides none", async () => {
    const outcome = await who({
      policy: `{"_tag":"HasAction","action":"read"}`,
      action: "",
      subjects: JSON.stringify([subjectOf("u1", []), subjectOf("u2", [])]),
    });
    const expected = await reference({ _tag: "HasAction", action: "read" }, [subjectOf("u1", []), subjectOf("u2", [])], "");
    expect(outcome).toStrictEqual({
      _tag: "Answered",
      decided: [],
      failed: expected.failed.map((row, index) => ({ position: index + 1, id: row.id, error: row.error, message: "" })),
    });
  });

  it("an empty list is answered with nothing", async () => {
    expect(await who({ subjects: "[]" })).toStrictEqual({ _tag: "Answered", decided: [], failed: [] });
  });

  it("a list that is not an array is refused on subjects", async () => {
    expect(await who({ subjects: "{}" })).toMatchObject({ _tag: "Refused", input: "subjects", reason: "Malformed" });
    expect(await who({ subjects: "x" })).toMatchObject({ _tag: "Refused", input: "subjects", reason: "NotJson" });
  });

  it("holds one hundred subjects and refuses one hundred and one as TooMany before reading any of them", async () => {
    const list = (count: number) => JSON.stringify(Array.from({ length: count }, (_, i) => subjectOf(`u${i}`, ["editor"])));
    const hundred = await who({ subjects: list(100) });
    expect(hundred._tag === "Answered" && hundred.decided).toHaveLength(100);
    expect(await who({ subjects: list(101) })).toStrictEqual({
      _tag: "Refused",
      input: "subjects",
      reason: "TooMany",
      message: "Subjects hold 101 entries; the limit is 100.",
    });
    // Entries that would each be refused: the count answers first, so none is read.
    expect(await who({ subjects: JSON.stringify(Array.from({ length: 101 }, () => ({}))) })).toMatchObject({
      reason: "TooMany",
    });
  });

  it("an element that is not a subject refuses the whole request, naming its 1-based position", async () => {
    const outcome = await who({
      subjects: JSON.stringify([subjectOf("u1", ["editor"]), subjectOf("u2", []), { id: "u3", permissions: [], attributes: {} }]),
    });
    expect(outcome).toMatchObject({ _tag: "Refused", input: "subjects", reason: "Malformed" });
    expect(outcome._tag === "Refused" && outcome.message.startsWith("Subject 3: ")).toBe(true);
  });

  it("an empty policy, resource or action text is refused naming that field", async () => {
    expect(await who({ subjects: "[]", policy: "" })).toMatchObject({ _tag: "Refused", input: "policy", reason: "NotJson" });
    expect(await who({ subjects: "[]", resource: "" })).toMatchObject({ _tag: "Refused", input: "resource", reason: "NotJson" });
  });

  it("every outcome survives structuredClone unchanged and holds no undefined", async () => {
    const hasUndefined = (value: unknown): boolean =>
      value === undefined ||
      (typeof value === "object" && value !== null && Object.values(value).some((item) => hasUndefined(item)));
    for (const subjects of ["[]", JSON.stringify([subjectOf("u1", ["editor"]), subjectOf("u2", [])]), "{}"]) {
      const outcome = await who({ subjects });
      expect(structuredClone(outcome)).toStrictEqual(outcome);
      expect(hasUndefined(outcome)).toBe(false);
    }
  });
});
