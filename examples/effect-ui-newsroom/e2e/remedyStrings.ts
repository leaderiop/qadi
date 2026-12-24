/**
 * The strings the dock's remedies section and its results write (UI-SPEC "Remedies"): none of them may reach a
 * viewer who lacks the remedies grant, in Why not or in the Simulator, nor any viewer of a production page, whose
 * server mounts no remedies route (ADR-QD-246).
 *
 * Not a spec file: Playwright's `testMatch` takes only `*.spec.ts` and `*.test.ts`, and a spec cannot import another spec.
 */
export const REMEDY_STRINGS: ReadonlyArray<string> = [
  "remedies",
  "Verify remedies",
  "verified: this would allow",
  "not certain",
  "does not suffice",
  "could not verify",
  "no remedy could be built for",
  "No remedy was found",
];
