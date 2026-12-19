/**
 * View-as in the model: each candidate kind decides a question in the sandbox, and the lane entry it leaves names the view-as
 * subject's phrase and the operator (ADR-QD-248, BEH-QD-1041, BEH-QD-1037, DVEXR-03).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import { evaluate, hasRole, makeSubject, permission, role } from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import { CandidateSubject } from "../../src/model/Candidates.ts";
import { NO_FAULTS } from "../../src/model/PortFaults.ts";
import { sandboxLayer } from "../../src/model/Sandbox.ts";
import type { Sandbox } from "../../src/model/Sandbox.ts";
import { makeSandboxLane } from "../../src/model/SandboxLane.ts";
import { sandboxText } from "../../src/model/SandboxText.ts";
import { fixtures } from "../../src/model/SimulationSource.ts";

const editor = role({ name: "editor", permissions: [permission("docs", "edit")] });
const holdsEditor = (id: string): AuthSubject => makeSubject({ id, roles: ["editor"] });

const sandboxOf = (subject: CandidateSubject, extra: Partial<Sandbox> = {}): Sandbox => ({
  subject,
  asYourself: false,
  source: fixtures,
  faults: NO_FAULTS,
  holds: HashMap.empty(),
  activatedAt: 1_000,
  ...extra,
});

/** One `editor` question decided in `sandbox`, and the one lane entry's origin line. */
const decided = (sandbox: Sandbox, operator: string | undefined) =>
  Effect.gen(function* () {
    const lane = makeSandboxLane();
    const decision = yield* evaluate(hasRole("editor"), { resource: { id: "doc-1" }, action: "edit" }).pipe(
      Effect.provide(sandboxLayer(sandbox, { lane, latches: new Map(), operator })),
    );
    const rows = lane.getSnapshot();
    assert.strictEqual(rows.length, 1);
    const row = rows[0];
    if (row === undefined) return yield* Effect.die("the lane is empty");
    return { verdict: decision._tag, origin: row.origin, line: sandboxText.laneOrigin(row.origin) };
  });

describe("a lane entry's origin under view-as", () => {
  it.effect("names a declared role, and the operator the mount gave", () =>
    Effect.gen(function* () {
      const answer = yield* decided(sandboxOf(CandidateSubject.Role({ role: editor })), "alice");
      assert.strictEqual(answer.verdict, "Allow");
      assert.strictEqual(answer.origin.subjectPhrase, "any subject holding role editor");
      assert.strictEqual(answer.origin.operator, "alice");
      assert.strictEqual(answer.line, "devtools sandbox · as any subject holding role editor · operator: alice");
    }),
  );

  it.effect("names the no-role subject, denied, and `this page` when no operator was given", () =>
    Effect.gen(function* () {
      const answer = yield* decided(sandboxOf(CandidateSubject.NoRole()), undefined);
      assert.strictEqual(answer.verdict, "Deny");
      assert.strictEqual(answer.origin.subjectPhrase, "a subject with no role");
      assert.strictEqual(answer.origin.operator, "this page");
    }),
  );

  it.effect("names a typed subject", () =>
    Effect.gen(function* () {
      const answer = yield* decided(sandboxOf(CandidateSubject.Typed({ subject: holdsEditor("bob") })), "alice");
      assert.strictEqual(answer.verdict, "Allow");
      assert.strictEqual(answer.origin.subjectPhrase, "bob (typed)");
    }),
  );

  it.effect("names a pin's subject by its id and the pin's label", () =>
    Effect.gen(function* () {
      const answer = yield* decided(sandboxOf(CandidateSubject.Typed({ subject: holdsEditor("carol") }), { pin: "carol edits" }), "alice");
      assert.strictEqual(answer.verdict, "Allow");
      assert.strictEqual(answer.origin.subjectPhrase, "carol (pin: carol edits)");
      assert.strictEqual(answer.origin.operator, "alice");
    }),
  );

  it.effect("names a directory subject", () =>
    Effect.gen(function* () {
      const answer = yield* decided(sandboxOf(CandidateSubject.Directory({ subject: holdsEditor("dana"), seenInLog: false })), "alice");
      assert.strictEqual(answer.verdict, "Allow");
      assert.strictEqual(answer.origin.subjectPhrase, "dana (directory)");
    }),
  );
});
