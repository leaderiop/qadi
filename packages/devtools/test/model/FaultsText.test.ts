/**
 * The port faults' sentences (ADR-QD-248, BEH-QD-1031, BEH-QD-1032, DVEXR-04): each UI-SPEC row of "Port faults" has one member with its
 * exact text, a list of faults reads in `PORT_NAMES` order whatever order they were armed in, and no sentence claims a total.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Duration from "effect/Duration";
import * as HashMap from "effect/HashMap";
import { PORT_NAMES } from "@qadi/core";
import type { PortName } from "@qadi/core";
import { faultsText } from "../../src/model/FaultsText.ts";
import { NO_FAULTS, PortFault } from "../../src/model/PortFaults.ts";
import type { FaultSet } from "../../src/model/PortFaults.ts";

const setOf = (...arms: ReadonlyArray<readonly [PortName, PortFault]>): FaultSet =>
  arms.reduce((set, [port, fault]) => HashMap.set(set, port, fault), NO_FAULTS);

const TIMEOUT = PortFault.Timeout({ after: Duration.seconds(5) });
const SLOW = PortFault.Slow({ by: Duration.seconds(2) });

describe("the fault phrase and the lists built from it", () => {
  it("FT1 each fault reads as its port and what it does, a duration in seconds or milliseconds", () => {
    assert.strictEqual(faultsText.phrase("AttributeResolver", PortFault.Fail()), "AttributeResolver fails");
    assert.strictEqual(faultsText.phrase("AttributeResolver", PortFault.Kill()), "AttributeResolver dies");
    assert.strictEqual(faultsText.phrase("DecisionHistory", TIMEOUT), "DecisionHistory times out after 5 s");
    assert.strictEqual(faultsText.phrase("RelationshipResolver", SLOW), "RelationshipResolver slow 2 s");
    assert.strictEqual(
      faultsText.phrase("CustomPredicate", PortFault.Timeout({ after: Duration.millis(500) })),
      "CustomPredicate times out after 500 ms",
    );
  });

  it("FT2 a list joins with a comma in PORT_NAMES order, whatever order the faults were armed in", () => {
    const arms = [
      ["CustomPredicate", PortFault.Kill()],
      ["AttributeResolver", PortFault.Fail()],
      ["SignatureHistory", SLOW],
    ] as const;
    const forward = setOf(...arms);
    const backward = setOf(...[...arms].reverse());
    const expected = "AttributeResolver fails, CustomPredicate dies, SignatureHistory slow 2 s";
    assert.strictEqual(faultsText.phrases(forward), expected);
    assert.strictEqual(faultsText.phrases(backward), expected);
    // The order is the closed port list's, not an alphabetical one.
    assert.deepStrictEqual(
      PORT_NAMES.filter((port) => HashMap.has(forward, port)),
      ["AttributeResolver", "CustomPredicate", "SignatureHistory"],
    );
    assert.strictEqual(faultsText.phrases(NO_FAULTS), "");
  });

  it("FT3 the measured-under clause says no faults, or lists them", () => {
    assert.strictEqual(faultsText.clause(NO_FAULTS), "no faults");
    assert.strictEqual(faultsText.clause(setOf(["AttributeResolver", PortFault.Fail()])), "faults: AttributeResolver fails");
  });

  it("FT4 the header of a faulted result is warn text that names every armed fault, and there is none without a fault", () => {
    assert.isUndefined(faultsText.underFaults(NO_FAULTS));
    assert.strictEqual(
      faultsText.underFaults(setOf(["AttributeResolver", PortFault.Fail()], ["RelationshipResolver", SLOW])),
      "Under faults: AttributeResolver fails, RelationshipResolver slow 2 s.",
    );
  });

  it("FT5 the strip item counts the faults and lists them, and is absent with none", () => {
    assert.isUndefined(faultsText.strip(NO_FAULTS));
    assert.strictEqual(faultsText.strip(setOf(["AttributeResolver", PortFault.Fail()])), "1 port fault: AttributeResolver fails");
    assert.strictEqual(
      faultsText.strip(setOf(["RelationshipResolver", SLOW], ["AttributeResolver", PortFault.Fail()])),
      "2 port faults: AttributeResolver fails, RelationshipResolver slow 2 s",
    );
  });
});

describe("the port rows, the lead and the announcements", () => {
  it("FT6 a row's description says what its fault does, and a port with none answers normally", () => {
    assert.strictEqual(faultsText.row(undefined), "answers normally");
    assert.strictEqual(faultsText.row(PortFault.Fail()), "fails at once");
    assert.strictEqual(faultsText.row(PortFault.Kill()), "dies with a defect");
    assert.strictEqual(faultsText.row(TIMEOUT), "times out after 5 s");
    assert.strictEqual(faultsText.row(SLOW), "answers 2 s late");
  });

  it("FT7 the duration list is the closed five, each as its label, and the defaults are 5 s for a timeout and 2 s for slow", () => {
    assert.deepStrictEqual(
      faultsText.durations.map(({ label }) => label),
      ["500 ms", "1 s", "2 s", "5 s", "10 s"],
    );
    assert.deepStrictEqual(
      faultsText.durations.map(({ duration }) => Duration.toMillis(duration)),
      [500, 1_000, 2_000, 5_000, 10_000],
    );
    assert.strictEqual(Duration.toMillis(faultsText.defaultDuration.Timeout), 5_000);
    assert.strictEqual(Duration.toMillis(faultsText.defaultDuration.Slow), 2_000);
    // Each default is one of the options, so a select starts on a value it lists.
    for (const fault of ["Timeout", "Slow"] as const) {
      assert.isTrue(faultsText.durations.some(({ duration }) => Duration.toMillis(duration) === Duration.toMillis(faultsText.defaultDuration[fault])));
    }
  });

  it("FT8 the heading, the lead, the Live line and the reset announcement are the UI-SPEC's words", () => {
    assert.strictEqual(faultsText.heading, "port faults");
    assert.strictEqual(
      faultsText.lead,
      "A fault makes one port fail, die, time out or answer late in the dock's own runs: the Simulator, the matrix, who can and the sandbox. Pins, the diff, replay, exported tests and why-not are never faulted, and the page's real ports are never touched.",
    );
    assert.strictEqual(faultsText.slowLive, "Slow needs an answer the dock holds; a Live run refuses it.");
    assert.strictEqual(faultsText.resetAnnounced, "Port faults reset. Results measured under them are now stale.");
  });

  it("FT9 no sentence says nobody else, only these, everyone or complete", () => {
    const every = [
      faultsText.heading,
      faultsText.lead,
      faultsText.slowLive,
      faultsText.resetAnnounced,
      faultsText.row(undefined),
      ...[PortFault.Fail(), PortFault.Kill(), TIMEOUT, SLOW].flatMap((fault) => [faultsText.row(fault), faultsText.phrase("AttributeResolver", fault)]),
      faultsText.underFaults(setOf(["AttributeResolver", TIMEOUT])) ?? "",
      faultsText.strip(setOf(["AttributeResolver", TIMEOUT])) ?? "",
    ].map((sentence) => sentence.toLowerCase());
    for (const word of ["nobody else", "only these", "everyone", "complete"]) {
      for (const sentence of every) assert.notInclude(sentence, word);
    }
  });
});
