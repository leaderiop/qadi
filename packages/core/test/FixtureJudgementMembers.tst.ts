/**
 * Pins the members each fixture judgement asks with: the acted and signature
 * asks, each port's `leafName` and `signatureOutcomeOf` take only the members
 * of the leaf the judgement reads guarded, written out as a `Pick`, so the
 * guarded read is their argument and an ask that starts reading another member
 * is a compile error at that read. No deliberate compile error lives here,
 * because `tsconfig.test.json` also compiles every `*.tst.ts`.
 */
import { describe, expect, test } from "tstyche";
import { decisionHistoryPort } from "../src/DecisionHistory.ts";
import type { LeafPolicy } from "../src/Policy.ts";
import { signatureHistoryPort } from "../src/SignatureHistory.ts";
import { signatureOutcomeOf } from "../src/SignatureMatch.ts";

type Acted = Extract<LeafPolicy, { readonly _tag: "HasActed" }>;
type NotActed = Extract<LeafPolicy, { readonly _tag: "HasNotActed" }>;
type Signed = Extract<LeafPolicy, { readonly _tag: "HasSignature" }>;

describe("the members each fixture judgement asks with", () => {
  test("the acted ask of HasActed takes the event and the scope the judgement reads", () => {
    expect<Parameters<typeof decisionHistoryPort.asks.HasActed>[0]>().type.toBe<
      Pick<Acted | NotActed, "event" | "scope">
    >();
  });

  test("the acted ask of HasNotActed takes the event and the scope the judgement reads", () => {
    expect<Parameters<typeof decisionHistoryPort.asks.HasNotActed>[0]>().type.toBe<
      Pick<Acted | NotActed, "event" | "scope">
    >();
  });

  test("the decision-history port names a leaf from the event and the scope the judgement reads", () => {
    expect<Parameters<typeof decisionHistoryPort.leafName>[0]>().type.toBe<
      Pick<Acted | NotActed, "event" | "scope">
    >();
  });

  test("the signature ask takes the meaning, the signer role and the scope the judgement reads", () => {
    expect<Parameters<typeof signatureHistoryPort.asks.HasSignature>[0]>().type.toBe<
      Pick<Signed, "meaning" | "signerRole" | "scope">
    >();
  });

  test("the signature-history port names a leaf from the meaning, the signer role and the scope the judgement reads", () => {
    expect<Parameters<typeof signatureHistoryPort.leafName>[0]>().type.toBe<
      Pick<Signed, "meaning" | "signerRole" | "scope">
    >();
  });

  test("a signature leaf's outcome reads the meaning and the signer role alone", () => {
    expect<Parameters<typeof signatureOutcomeOf>[0]>().type.toBe<
      Pick<Signed, "meaning" | "signerRole">
    >();
  });
});
