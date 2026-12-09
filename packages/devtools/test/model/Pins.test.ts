/**
 * The pin as a value (ADR-QD-247, BEH-QD-994): what a pin holds, how `makePin` builds one from a
 * question, and that it reads back from its own stored text unchanged.
 *
 * The storage codec's hostile text is `Pins.storage.test.ts`'s.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import { attributeResolverFromRecord, encodeResourceWire, eq, hasAttribute, literal, policyHashOf, portsLayer } from "@qadi/core";
import { answerCount, capturing } from "../../src/model/Capture.ts";
import {
  PIN_BOUND,
  PinCommandResult,
  PinOrigin,
  decodeStoredPins,
  encodeStoredPins,
  makePin,
} from "../../src/model/Pins.ts";
import type { Pin, PinParts } from "../../src/model/Pins.ts";
import { replayInput, unseededByReplay } from "../../src/model/Replay.ts";
import type { Replay } from "../../src/model/Replay.ts";
import { simulate } from "../../src/model/Simulation.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { live } from "../../src/model/SimulationSource.ts";
import { decisionRecord, readPolicy } from "../helpers.ts";
import { entryOf } from "../simulationFixtures.ts";

const question: SimulationInput = {
  subject: { id: "alice", roles: ["editor"], permissions: ["doc:read"], attributes: { team: "news" } },
  action: "read",
  resource: { id: "doc-1", owner: "bob" },
  attributes: { clearance: 3 },
};

export const simulatorParts = (overrides?: Partial<PinParts>): PinParts => ({
  policy: readPolicy,
  input: question,
  source: "Fixtures",
  name: "canRead",
  origin: PinOrigin.Simulator(),
  unseeded: undefined,
  ...overrides,
});

export const pinned = (result: PinCommandResult): Pin => {
  if (result._tag !== "Pinned") throw new Error(`expected Pinned, got ${result._tag}`);
  return result.pin;
};

describe("a pin from a Simulator question", () => {
  it("names a declared policy by its name and hash, with no body", () => {
    const pin = pinned(makePin(1, simulatorParts(), 0));
    const hash = policyHashOf(readPolicy);

    assert.strictEqual(pin.policy._tag, "Named");
    assert.deepStrictEqual(pin.policy, { _tag: "Named", name: "canRead", pinnedAt: Option.getOrThrow(hash) });
    assert.isFalse("policy" in pin.policy);
    assert.deepStrictEqual(pin.origin, { _tag: "Simulator" });
    assert.isUndefined(pin.expectation);
    assert.isFalse(encodeStoredPins([pin]).includes("HasPermission"));
  });

  it("reads back from its own stored text equal", () => {
    const pin = pinned(makePin(1, simulatorParts(), 0));
    const read = decodeStoredPins(encodeStoredPins([pin]));

    if (read._tag !== "Stored") throw new Error(`expected Stored, got ${read._tag}`);
    assert.deepStrictEqual(read.pins, [pin]);
  });
});

const replayable = (self: Replay) => {
  if (self._tag !== "Replayable") throw new Error(`expected Replayable: ${self.reason}`);
  return self;
};

const loggedRow = entryOf(
  decisionRecord({
    evaluationId: "ev-9",
    policy: readPolicy,
    subjectId: "alice",
    action: "read",
    resource: { id: "doc-1" },
  }),
);

const rowParts = (origin: PinParts["origin"]): PinParts => {
  const replay = replayable(replayInput(loggedRow));
  return {
    policy: replay.policy,
    input: replay.input,
    source: "Fixtures",
    name: undefined,
    origin,
    unseeded: replay.unseeded.map(({ key }) => key),
  };
};

describe("a pin from a logged decision", () => {
  it("holds Decision with the evaluation id and lists exactly the fields replayInput left unseeded", () => {
    const pin = pinned(makePin(2, rowParts(PinOrigin.Decision({ evaluationId: "ev-9" })), 0));

    assert.deepStrictEqual(pin.origin, { _tag: "Decision", evaluationId: "ev-9" });
    assert.deepStrictEqual(
      pin.unseeded,
      unseededByReplay.map(({ key }) => key),
    );
    assert.deepStrictEqual(pin.input, { subject: { id: "alice" }, action: "read", resource: { id: "doc-1" } });
  });

  it("holds Lens for a gate's linked decision and the same input as the Log row's pin", () => {
    const fromRow = pinned(makePin(2, rowParts(PinOrigin.Decision({ evaluationId: "ev-9" })), 0));
    const fromGate = pinned(makePin(3, rowParts(PinOrigin.Lens({ decisionId: "d-1" })), 1));

    assert.deepStrictEqual(fromGate.origin, { _tag: "Lens", decisionId: "d-1" });
    assert.deepStrictEqual(fromGate.input, fromRow.input);
    assert.deepStrictEqual(fromGate.unseeded, fromRow.unseeded);
  });

  it("reads back from its own stored text equal", () => {
    const pin = pinned(makePin(2, rowParts(PinOrigin.Decision({ evaluationId: "ev-9" })), 0));
    const read = decodeStoredPins(encodeStoredPins([pin]));

    if (read._tag !== "Stored") throw new Error(`expected Stored, got ${read._tag}`);
    assert.deepStrictEqual(read.pins, [pin]);
  });
});

describe("a pin made while the question's source is Live or Snapshot", () => {
  const SENTINEL = "SENTINEL-CAPTURED-ANSWER-7731";
  // The sentinel is what the resolver answers, never what the policy asks, so it can only reach a pin through the capture.
  const policy = hasAttribute("dept", eq(literal("eng")));
  const asked: SimulationInput = { subject: { id: "alice" }, resource: { id: "doc-1" }, action: "read" };

  it.effect("holds capturedFrom and the form's fixtures, and no captured answer", () =>
    Effect.gen(function* () {
      const capture = capturing(portsLayer({ AttributeResolver: attributeResolverFromRecord({ dept: SENTINEL }) }));
      yield* simulate(policy, asked, { source: live(capture.layer) });
      const answers = yield* capture.answers;
      // The answer is in the capture, so its absence from the pin is the pin's doing.
      assert.isAbove(answerCount(answers), 0);
      assert.isTrue(JSON.stringify([...answers.AttributeResolver.values()]).includes(SENTINEL));

      for (const source of ["Live", "Snapshot"] as const) {
        const pin = pinned(makePin(1, simulatorParts({ policy, input: asked, source, name: undefined }), 0));

        assert.strictEqual(pin.capturedFrom, source);
        assert.deepStrictEqual(pin.input, asked);
        assert.isFalse(encodeStoredPins([pin]).includes(SENTINEL));
      }
    }),
  );

  it("holds no capturedFrom when the source is Fixtures", () => {
    const pin = pinned(makePin(1, simulatorParts(), 0));

    assert.isFalse("capturedFrom" in pin);
  });
});

describe("a pin of a policy no catalogue names", () => {
  it("is Inline with a body equal to the policy, and keeps it through its stored text", () => {
    const pin = pinned(makePin(1, simulatorParts({ name: undefined }), 0));

    if (pin.policy._tag !== "Inline") throw new Error("expected Inline");
    assert.strictEqual(pin.policy.policy, readPolicy);

    const read = decodeStoredPins(encodeStoredPins([pin]));
    if (read._tag !== "Stored") throw new Error(`expected Stored, got ${read._tag}`);
    assert.deepStrictEqual(read.pins, [pin]);
  });
});

describe("what makePin refuses", () => {
  it("answers Full with the bound when the list already holds PIN_BOUND pins, and drops none", () => {
    assert.deepStrictEqual(makePin(201, simulatorParts(), PIN_BOUND), PinCommandResult.Full({ bound: 200 }));
    assert.strictEqual(makePin(200, simulatorParts(), PIN_BOUND - 1)._tag, "Pinned");
  });

  it("answers NotJson for a question whose attribute holds a bigint", () => {
    const input: SimulationInput = { subject: { id: "alice", attributes: { balance: 10n } }, action: "read" };

    assert.deepStrictEqual(makePin(1, simulatorParts({ input }), 0), PinCommandResult.NotJson());
  });

  it("answers NotJson for a resource, or a resolver attribute, JSON cannot carry", () => {
    const resource: SimulationInput = { subject: { id: "alice" }, resource: { id: "doc-1", at: new Date(0) } };
    const attributes: SimulationInput = { subject: { id: "alice" }, attributes: { unreadable: () => 1 } };

    assert.strictEqual(makePin(1, simulatorParts({ input: resource }), 0)._tag, "NotJson");
    assert.strictEqual(makePin(1, simulatorParts({ input: attributes }), 0)._tag, "NotJson");
  });

  it("answers NotJson for a pin that would not read back from its own stored text", () => {
    let nested: Record<string, unknown> = { id: "doc-1" };
    for (let depth = 0; depth < 252; depth += 1) nested = { next: nested };
    const input: SimulationInput = { subject: { id: "alice" }, resource: nested };

    // The resource wire admits it on its own; the stored envelope around it is what is too deep to read back.
    assert.isTrue(Result.isSuccess(encodeResourceWire(nested)));
    assert.strictEqual(makePin(1, simulatorParts({ input }), 0)._tag, "NotJson");
  });
});

describe("the default label", () => {
  it("is subject, action and resource, the resource by its id", () => {
    assert.strictEqual(pinned(makePin(1, simulatorParts(), 0)).label, "alice · read · doc-1");
  });

  it("names the resource by its type when it has no id, and says when there is no action or resource", () => {
    const byType: SimulationInput = { subject: { id: "bob" }, action: "edit", resource: { type: "doc" } };
    const bare: SimulationInput = { subject: { id: "bob" } };

    assert.strictEqual(pinned(makePin(1, simulatorParts({ input: byType }), 0)).label, "bob · edit · doc");
    assert.strictEqual(pinned(makePin(1, simulatorParts({ input: bare }), 0)).label, "bob · no action · no resource");
  });

  it("is the chosen label when the viewer has chosen one", () => {
    assert.strictEqual(pinned(makePin(1, simulatorParts({ label: "alice reads" }), 0)).label, "alice reads");
  });
});

describe("a pin's input is a SimulationInput", () => {
  it("holds, as the type, what the simulator runs", () => {
    const pin = pinned(makePin(1, simulatorParts(), 0));
    const runnable: SimulationInput = pin.input;

    assert.strictEqual(runnable.subject.id, "alice");
  });
});
