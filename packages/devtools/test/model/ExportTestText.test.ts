/**
 * The export's sentences, each against the exact string UI-SPEC's `Export as a test` table gives
 * (ADR-QD-247, BEH-QD-1003), with `{verdict}` as the word of the case's outcome.
 */
import { assert, describe, it } from "@effect/vitest";
import type { ExportSource, NotExportableReason } from "../../src/model/ExportTest.ts";
import { exportTestText } from "../../src/model/ExportTestText.ts";

describe("exportTestText", () => {
  it("each source has its lead and its accessible name", () => {
    assert.strictEqual(
      exportTestText.lead("Decision"),
      "An @effect/vitest file that replays this decision with scripted ports. Paste it into your tests.",
    );
    assert.strictEqual(exportTestText.lead("Pin"), "An @effect/vitest file that asserts this pin with scripted ports.");
    assert.strictEqual(exportTestText.lead("Pins"), "An @effect/vitest file with one case per asserted pin.");
    const sources: ReadonlyArray<ExportSource["_tag"]> = ["Decision", "Pin", "Pins"];
    assert.deepStrictEqual(sources.map(exportTestText.blockName), [
      "Exported test for this decision",
      "Exported test for this pin",
      "Exported tests for the asserted pins",
    ]);
  });

  it("the two policy forms say how the policy is reached, and a catalogue form with no hash drops its revision", () => {
    assert.strictEqual(exportTestText.embeddedPolicy, "The policy is embedded as JSON and decoded by fromJsonValue.");
    assert.strictEqual(
      exportTestText.declaredPolicy("./policies.ts", "notSuspended", "a1b2c3d4"),
      "The policy is imported from ./policies.ts by name, so the test runs against the current notSuspended. It was exported at revision a1b2c3d4.",
    );
    assert.strictEqual(
      exportTestText.declaredPolicy("./policies.ts", "notSuspended", undefined),
      "The policy is imported from ./policies.ts by name, so the test runs against the current notSuspended.",
    );
  });

  it("a placeholder says why the record could not give it, by kind", () => {
    assert.strictEqual(exportTestText.placeholdersHeading, "placeholders to fill");
    assert.strictEqual(
      exportTestText.placeholder({ name: "stand_in_1", path: "resource.owner", kind: "Erased", json: "" }),
      "stand_in_1: resource.owner, erased by this record's redaction. Replace it with the real value.",
    );
    assert.strictEqual(
      exportTestText.placeholder({ name: "stand_in_2", path: "subject.roles", kind: "Unseeded", json: [] }),
      "stand_in_2: subject.roles, not seeded from the record. Replace it with the real value.",
    );
  });

  it("a case that reproduces says so and one that is skipped says what to do, in the verdict's own word", () => {
    assert.strictEqual(exportTestText.reproduces("allow"), "With these stand-ins the case reproduces the recorded allow.");
    assert.strictEqual(exportTestText.reproduces("deny"), "With these stand-ins the case reproduces the recorded deny.");
    assert.strictEqual(
      exportTestText.skipped("deny"),
      "This case is written as it.effect.skip: with the stand-ins it does not reproduce the recorded deny. Fill each placeholder above, then remove .skip.",
    );
    assert.include(exportTestText.skipped("allow"), "Fill each placeholder above, then remove .skip.");
    // A recorded failure is never called a denial.
    assert.strictEqual(exportTestText.reproduces("failure"), "With these stand-ins the case reproduces the recorded failure.");
  });

  it("preparing and the three copy results are the UI-SPEC's", () => {
    assert.strictEqual(exportTestText.preparing, "Preparing the test.");
    assert.strictEqual(exportTestText.failed("boom"), "The test could not be prepared: boom");
    assert.strictEqual(exportTestText.copyResult("Copied"), "Test copied.");
    assert.strictEqual(
      exportTestText.copyResult("Unavailable"),
      "Copying is not available on this page. Select test, then copy it with your keyboard or menu.",
    );
    assert.strictEqual(
      exportTestText.copyResult("Refused"),
      "The browser refused the copy. Select test, then copy it with your keyboard or menu.",
    );
  });

  it("a refusal names the thing and one reason phrase per reason", () => {
    assert.strictEqual(
      exportTestText.notExportable("Pin", "PolicyUnresolved"),
      "This pin cannot be exported as a test: its policy is not resolved.",
    );
    assert.strictEqual(
      exportTestText.notExportable("Decision", "Withheld"),
      "This decision cannot be exported as a test: the record was withheld from this viewer.",
    );
    const reasons: ReadonlyArray<NotExportableReason> = [
      "Withheld",
      "ObligationOnly",
      "FailedWithoutTrace",
      "PolicyUnresolved",
      "CatalogNameNotIdentifier",
    ];
    assert.deepStrictEqual(reasons.map(exportTestText.reason), [
      "the record was withheld from this viewer",
      "only an obligation outcome arrived for this row",
      "it failed before a trace was recorded",
      "its policy is not resolved",
      "the host's testExport catalogue export name is not an identifier",
    ]);
  });

  it("the left-out line counts each cause, in the singular for one, and is empty when nothing was left out", () => {
    assert.strictEqual(
      exportTestText.leftOut({ noExpectation: 3, unresolved: 0 }),
      "3 pins have no expectation and were left out.",
    );
    assert.strictEqual(
      exportTestText.leftOut({ noExpectation: 1, unresolved: 0 }),
      "1 pin has no expectation and was left out.",
    );
    assert.strictEqual(
      exportTestText.leftOut({ noExpectation: 0, unresolved: 2 }),
      "2 pins have no resolved policy and were left out.",
    );
    assert.strictEqual(
      exportTestText.leftOut({ noExpectation: 1, unresolved: 1 }),
      "1 pin has no expectation and was left out. 1 pin has no resolved policy and was left out.",
    );
    assert.strictEqual(exportTestText.leftOut({ noExpectation: 1200, unresolved: 0 }), "1,200 pins have no expectation and were left out.");
    assert.strictEqual(exportTestText.leftOut({ noExpectation: 0, unresolved: 0 }), "");
  });
});
