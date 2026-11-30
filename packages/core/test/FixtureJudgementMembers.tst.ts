/**
 * Pins the members each fixture judgement asks with: the acted and signature
 * asks, each port's `leafName` and `signatureOutcomeOf` take only the members
 * of the leaf the judgement reads guarded, written out as a `Pick`, so the
 * guarded read is their argument. An ask that starts reading another member does
 * not compile in its own body, and widening its `Pick` to admit that member is
 * then a compile error at the judgement's guarded read until the member is
 * guarded too. That holds for an optional member as well, because the guarded
 * read's record `satisfies` `GuardedMembers` of its ask's parameter, which needs
 * every member as a key: a record that lacks `signerRole` is refused.
 *
 * Each also pins what the `Pick` accepts: a whole leaf held as a value fits, and
 * an object literal that names a member outside the `Pick`, `_tag` included, is
 * refused as an excess property. That refusal is a suppressed compile error,
 * because `tsconfig.test.json` also compiles every `*.tst.ts`: tstyche checks each
 * `@ts-expect-error` against its message, and a parameter that admits the literal
 * leaves the directive unused, which fails both compiles.
 */
import { describe, expect, test } from "tstyche";
import { decisionHistoryPort } from "../src/DecisionHistory.ts";
import type { LeafPolicy } from "../src/Policy.ts";
import type { ReadSite } from "../src/PortDescription.ts";
import type { GuardedMembers } from "../src/PortKey.ts";
import { signatureHistoryPort } from "../src/SignatureHistory.ts";
import { signatureOutcomeOf } from "../src/SignatureMatch.ts";

type Acted = Extract<LeafPolicy, { readonly _tag: "HasActed" }>;
type NotActed = Extract<LeafPolicy, { readonly _tag: "HasNotActed" }>;
type Signed = Extract<LeafPolicy, { readonly _tag: "HasSignature" }>;

declare const acted: Acted;
declare const notActed: NotActed;
declare const signed: Signed;
declare const site: ReadSite;

describe("the members each fixture judgement asks with", () => {
  test("the acted ask of HasActed takes the event and the scope the judgement reads", () => {
    expect<Parameters<typeof decisionHistoryPort.asks.HasActed>[0]>().type.toBe<
      Pick<Acted | NotActed, "event" | "scope">
    >();
    expect(decisionHistoryPort.asks.HasActed).type.toBeCallableWith(acted, site);
    // @ts-expect-error Object literal may only specify known properties, and '_tag' does not exist in type
    decisionHistoryPort.asks.HasActed({ _tag: "HasActed", event: acted.event, scope: acted.scope }, site);
  });

  test("the acted ask of HasNotActed takes the event and the scope the judgement reads", () => {
    expect<Parameters<typeof decisionHistoryPort.asks.HasNotActed>[0]>().type.toBe<
      Pick<Acted | NotActed, "event" | "scope">
    >();
    expect(decisionHistoryPort.asks.HasNotActed).type.toBeCallableWith(notActed, site);
    // @ts-expect-error Object literal may only specify known properties, and '_tag' does not exist in type
    decisionHistoryPort.asks.HasNotActed({ _tag: "HasNotActed", event: notActed.event, scope: notActed.scope }, site);
  });

  test("the decision-history port names a leaf from the event and the scope the judgement reads", () => {
    expect<Parameters<typeof decisionHistoryPort.leafName>[0]>().type.toBe<
      Pick<Acted | NotActed, "event" | "scope">
    >();
    expect(decisionHistoryPort.leafName).type.toBeCallableWith(acted);
    // @ts-expect-error Object literal may only specify known properties, and '_tag' does not exist in type
    decisionHistoryPort.leafName({ _tag: "HasActed", event: acted.event, scope: acted.scope });
  });

  test("the signature ask takes the meaning, the signer role and the scope the judgement reads", () => {
    expect<Parameters<typeof signatureHistoryPort.asks.HasSignature>[0]>().type.toBe<
      Pick<Signed, "meaning" | "signerRole" | "scope">
    >();
    expect(signatureHistoryPort.asks.HasSignature).type.toBeCallableWith(signed, site);
    // @ts-expect-error Object literal may only specify known properties, and '_tag' does not exist in type
    signatureHistoryPort.asks.HasSignature({ _tag: "HasSignature", meaning: signed.meaning, scope: signed.scope }, site);
    expect<{ readonly meaning: string; readonly signerRole: string | undefined; readonly scope: Signed["scope"] }>().type.toBeAssignableTo<
      GuardedMembers<Parameters<typeof signatureHistoryPort.asks.HasSignature>[0]>
    >();
    expect<{ readonly meaning: string; readonly scope: Signed["scope"] }>().type.not.toBeAssignableTo<
      GuardedMembers<Parameters<typeof signatureHistoryPort.asks.HasSignature>[0]>
    >();
  });

  test("the signature-history port names a leaf from the meaning, the signer role and the scope the judgement reads", () => {
    expect<Parameters<typeof signatureHistoryPort.leafName>[0]>().type.toBe<
      Pick<Signed, "meaning" | "signerRole" | "scope">
    >();
    expect(signatureHistoryPort.leafName).type.toBeCallableWith(signed);
    // @ts-expect-error Object literal may only specify known properties, and '_tag' does not exist in type
    signatureHistoryPort.leafName({ _tag: "HasSignature", meaning: signed.meaning, scope: signed.scope });
  });

  test("a signature leaf's outcome reads the meaning and the signer role alone", () => {
    expect<Parameters<typeof signatureOutcomeOf>[0]>().type.toBe<
      Pick<Signed, "meaning" | "signerRole">
    >();
    expect(signatureOutcomeOf).type.toBeCallableWith(signed, []);
    // @ts-expect-error Object literal may only specify known properties, and '_tag' does not exist in type
    signatureOutcomeOf({ _tag: "HasSignature", meaning: signed.meaning }, []);
  });
});
