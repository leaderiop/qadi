/**
 * The sandbox decides a guard's question from fixtures, in a sealed environment, and the decision reaches the lane and nothing
 * else (ADR-QD-248, BEH-QD-1033 to BEH-QD-1035, INV-QD-505, T-126-80).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import { evaluate, hasRole, makeDecisionLog, permission, role } from "@qadi/core";
import { CandidateSubject } from "../../src/model/Candidates.ts";
import { NO_FAULTS } from "../../src/model/PortFaults.ts";
import { sandboxLayer, subjectPhraseOf } from "../../src/model/Sandbox.ts";
import type { Sandbox } from "../../src/model/Sandbox.ts";
import { makeSandboxLane } from "../../src/model/SandboxLane.ts";
import { fixtures } from "../../src/model/SimulationSource.ts";

const editor = role({ name: "editor", permissions: [permission("docs", "edit")] });

const editorSandbox: Sandbox = {
  subject: CandidateSubject.Role({ role: editor }),
  asYourself: false,
  source: fixtures,
  faults: NO_FAULTS,
  holds: HashMap.empty(),
  activatedAt: 1_000,
};

describe("one guard question decided in a sandbox, end to end", () => {
  it.effect("a role subject on fixtures is allowed, the lane holds the decision with its origin and the host's sink holds none", () =>
    Effect.gen(function* () {
      const hostLog = yield* makeDecisionLog({ environment: "Server" });
      const lane = makeSandboxLane();

      const decision = yield* evaluate(hasRole("editor"), { resource: { id: "doc-1" }, action: "edit" }).pipe(
        Effect.provide(sandboxLayer(editorSandbox, { lane, latches: new Map() })),
        Effect.provide(hostLog.layer),
      );

      assert.strictEqual(decision._tag, "Allow");
      const rows = lane.getSnapshot();
      assert.strictEqual(rows.length, 1);
      assert.strictEqual(rows[0]?.entry._tag, "TimelineDecision");
      assert.strictEqual(rows[0]?.entry.environment, "devtools sandbox");
      assert.strictEqual(rows[0]?.origin.subjectPhrase, "any subject holding role editor");
      assert.strictEqual(rows[0]?.origin.operator, "this page");
      assert.strictEqual(rows[0]?.origin.activatedAt, 1_000);
      assert.strictEqual((yield* hostLog.snapshot).length, 0);
    }),
  );

  it("a sandbox as yourself says so in its phrase", () => {
    const yourself: Sandbox = { ...editorSandbox, subject: CandidateSubject.Role({ role: editor }), asYourself: true };
    assert.strictEqual(subjectPhraseOf(yourself), "yourself (role:editor)");
  });
});
