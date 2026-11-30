/**
 * A signature leaf's verdict row and the match it reads, stated once.
 *
 * `signatureMatches` says when a signature on file meets a `hasSignature`
 * requirement: some signature whose `meaning` equals the required one and, when
 * the requirement names a `signerRole`, whose `signerRole` equals that too.
 * Nothing else is compared: `signedAt`, `algorithm` and `keyId` are
 * trust-on-presence (`Signature.ts`'s own limitation, ADR-QD-058).
 * `signatureOutcomeOf` is the leaf's row: the signature list in, one of three
 * outcomes out, held, none on file at all, or none matching.
 *
 * A leaf module for a reason of layering, not size: the signature span's
 * `disclose` (`SignatureHistory.ts`) and the walk's verdict table
 * (`LeafNeeds.ts`) both need the match, and `LeafNeeds.ts` is read by modules
 * that import `SignatureHistory.ts`, so the row cannot live in either without a
 * cycle. It imports types only. The match is computed by the row and by the
 * span's `disclose`, and by nothing else: a served read makes no row, it only
 * sees the wire answer (ADR-QD-210). It stays out of the barrel (AGENTS.md §9,
 * ADR-QD-099) except for the outcome type, because the match is how
 * `@qadi/core` reads a signature list, not something a host calls.
 */
import type { LeafPolicy } from "./Policy.ts";
import type { Signature } from "./Signature.ts";

/** Whether any of `signatures` has `meaning` and, when given, `signerRole`. */
export const signatureMatches = (
  signatures: ReadonlyArray<Signature>,
  meaning: string,
  signerRole: string | undefined,
): boolean =>
  signatures.some(
    (s) => s.meaning === meaning && (signerRole === undefined || s.signerRole === signerRole),
  );

/** The outcome of a signature leaf: held, none on file at all, or none matching. */
export type SignatureOutcome = "Held" | "NoneOnFile" | "NoneMatching";

/**
 * A signature leaf's row: whether `signatures` meet the leaf, and when they do
 * not, whether there were any at all (the denial says "nothing on file" apart
 * from "none match").
 *
 * It takes the two members of the leaf the match reads, `meaning` and
 * `signerRole`, so the signature judgement hands its guarded read and the
 * walk's verdict table a whole leaf.
 */
export const signatureOutcomeOf = (
  leaf: Pick<Extract<LeafPolicy, { readonly _tag: "HasSignature" }>, "meaning" | "signerRole">,
  signatures: ReadonlyArray<Signature>,
): SignatureOutcome =>
  signatureMatches(signatures, leaf.meaning, leaf.signerRole)
    ? "Held"
    : signatures.length === 0
      ? "NoneOnFile"
      : "NoneMatching";
