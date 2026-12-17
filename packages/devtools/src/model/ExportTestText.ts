/**
 * The sentences of `Export as a test`, beside the export that holds their values.
 *
 * Words are UI-SPEC's `Export as a test` table, verbatim, so the island, a CLI and an MCP server read one
 * set (ADR-QD-247, BEH-QD-1003). Labels are `dockText.exportTest`, not here. A sentence is built from the
 * value it is given and nothing else, and none is decided here: whether a line shows, which source an
 * export has and what its verdict word is are the view's questions, answered by the value. Counts read
 * through `toLocaleString("en-US")`, so a host's locale never moves a separator or a plural.
 *
 * A recorded failure is never worded as a denial (INV-QD-006): the verdict words are `allow`, `deny` and
 * `failure`, the third being the one sentence UI-SPEC leaves unstated for a case that asserts a port or
 * evaluation failure (decided autonomously, as `pinsText.announce.tooLong` was).
 */
import * as Match from "effect/Match";
import type { ExportPlaceholder, ExportSource, NotExportableReason } from "./ExportTest.ts";
import { pinsText } from "./PinsText.ts";

/** The word a case's recorded or asserted outcome is called by in a sentence. */
type VerdictWord = "allow" | "deny" | "failure";

/** What a copy to the clipboard answered. */
type CopyResult = "Copied" | "Unavailable" | "Refused";

export interface ExportTestText {
  /** The muted lead over the block: what the file is and what it replays or asserts. */
  readonly lead: (source: ExportSource["_tag"]) => string;
  /** The muted line saying the policy is embedded as JSON. */
  readonly embeddedPolicy: string;
  /** The muted line saying the policy is imported from the host's catalogue; `hash` is `undefined` when none was exported. */
  readonly declaredPolicy: (module: string, name: string, hash: string | undefined) => string;
  /** The heading over the placeholder lines. */
  readonly placeholdersHeading: string;
  /** One placeholder: its identifier and path, why the record could not give it and what to do. */
  readonly placeholder: (placeholder: ExportPlaceholder) => string;
  /** The muted line for a case that reproduces its recorded outcome with the stand-ins. */
  readonly reproduces: (verdict: VerdictWord) => string;
  /**
   * The warning for a case written `it.effect.skip`. With placeholders it asks for them to be filled; with none the
   * question was complete and it is the expectation that does not hold, so it says that instead.
   */
  readonly skipped: (verdict: VerdictWord, placeholders?: boolean) => string;
  /** What shows while the written question runs through `simulate`. */
  readonly preparing: string;
  /** What shows, and is said, when the export itself could not run; `reason` is the failure's own message. */
  readonly failed: (reason: string) => string;
  /** The block's accessible name. */
  readonly blockName: (source: ExportSource["_tag"]) => string;
  /** What a copy says, visibly and in the polite region. */
  readonly copyResult: (result: CopyResult) => string;
  /** The sentence in place of a block, when the source has no test to write. */
  readonly notExportable: (source: ExportSource["_tag"], reason: NotExportableReason) => string;
  /** The phrase of one refusal reason, as `notExportable` closes its sentence with it. */
  readonly reason: (reason: NotExportableReason) => string;
  /** The line saying how many pins an export left out, and why; empty when it left none out. */
  readonly leftOut: (left: { readonly noExpectation: number; readonly unresolved: number }) => string;
}

const count = (value: number): string => value.toLocaleString("en-US");

const lead: (source: ExportSource["_tag"]) => string = Match.type<ExportSource["_tag"]>().pipe(
  Match.when("Decision", () => "An @effect/vitest file that replays this decision with scripted ports. Paste it into your tests."),
  Match.when("Pin", () => "An @effect/vitest file that asserts this pin with scripted ports."),
  Match.when("Pins", () => "An @effect/vitest file with one case per asserted pin."),
  Match.exhaustive,
);

const blockName: (source: ExportSource["_tag"]) => string = Match.type<ExportSource["_tag"]>().pipe(
  Match.when("Decision", () => "Exported test for this decision"),
  Match.when("Pin", () => "Exported test for this pin"),
  Match.when("Pins", () => "Exported tests for the asserted pins"),
  Match.exhaustive,
);

const copyResult: (result: CopyResult) => string = Match.type<CopyResult>().pipe(
  Match.when("Copied", () => "Test copied."),
  Match.when("Unavailable", () => "Copying is not available on this page. Select test, then copy it with your keyboard or menu."),
  Match.when("Refused", () => "The browser refused the copy. Select test, then copy it with your keyboard or menu."),
  Match.exhaustive,
);

const reason: (reason: NotExportableReason) => string = Match.type<NotExportableReason>().pipe(
  Match.when("Withheld", () => "the record was withheld from this viewer"),
  Match.when("ObligationOnly", () => "only an obligation outcome arrived for this row"),
  Match.when("FailedWithoutTrace", () => "it failed before a trace was recorded"),
  Match.when("PolicyUnresolved", () => "its policy is not resolved"),
  Match.when("CatalogNameNotIdentifier", () => "the host's testExport catalogue export name is not an identifier"),
  Match.exhaustive,
);

/** `1 pin has`, `2 pins have`: a count and the verb that agrees with it. */
const pinsThat = (pins: number): string => `${count(pins)} ${pins === 1 ? "pin has" : "pins have"}`;

export const exportTestText: ExportTestText = {
  lead,
  embeddedPolicy: "The policy is embedded as JSON and decoded by fromJsonValue.",
  declaredPolicy: (module, name, hash) =>
    `The policy is imported from ${module} by name, so the test runs against the current ${name}.${hash === undefined ? "" : ` It was exported at revision ${hash}.`}`,
  placeholdersHeading: "placeholders to fill",
  placeholder: ({ name, path, kind }) =>
    kind === "Erased"
      ? `${name}: ${path}, erased by this record's redaction. Replace it with the real value.`
      : `${name}: ${path}, not seeded from the record. Replace it with the real value.`,
  reproduces: (verdict) => `With these stand-ins the case reproduces the recorded ${verdict}.`,
  skipped: (verdict, placeholders = true) =>
    placeholders
      ? `This case is written as it.effect.skip: with the stand-ins it does not reproduce the recorded ${verdict}. Fill each placeholder above, then remove .skip.`
      : `This case is written as it.effect.skip: the dock's own run of this exact question did not give the ${verdict} it asserts. Check the expectation against the policy, then remove .skip.`,
  preparing: "Preparing the test.",
  failed: (reason) => `The test could not be prepared: ${reason}`,
  blockName,
  copyResult,
  notExportable: (source, why) =>
    `This ${source === "Decision" ? "decision" : "pin"} cannot be exported as a test: ${reason(why)}.`,
  reason,
  leftOut: ({ noExpectation, unresolved }) =>
    [
      ...(noExpectation > 0 ? [pinsText.leftOut(noExpectation)] : []),
      ...(unresolved > 0
        ? [`${pinsThat(unresolved)} no resolved policy and ${unresolved === 1 ? "was" : "were"} left out.`]
        : []),
    ].join(" "),
};
