/**
 * Pins `signatureOutcomeFromSignatures`'s result type: the read's outcome or exactly
 * its two failures. No deliberate compile error lives here, because
 * `tsconfig.test.json` also compiles every `*.tst.ts`.
 */
import type * as Result from "effect/Result";
import { expect, test } from "tstyche";
import type { MissingResourceId, SignatureHistoryUnavailable } from "../src/Errors.ts";
import type { LeafOf, ReadSite } from "../src/PortDescription.ts";
import { signatureOutcomeFromSignatures } from "../src/SignatureHistory.ts";
import type { SignatureOutcome } from "../src/SignatureMatch.ts";

declare const leaf: LeafOf["HasSignature"];
declare const site: ReadSite;

test("signatureOutcomeFromSignatures answers a SignatureOutcome or exactly its \
two failures", () => {
  expect(signatureOutcomeFromSignatures).type.toBeCallableWith(
    [{ subjectId: "alice", meaning: "approved" }],
    leaf,
    site,
  );
  expect(signatureOutcomeFromSignatures([], leaf, site)).type.toBe<
    Result.Result<SignatureOutcome, MissingResourceId | SignatureHistoryUnavailable>
  >();
});
