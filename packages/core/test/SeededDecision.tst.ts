/**
 * Pins what the type of a seed says about where it came from.
 *
 * A seeded decision is a projection of the server's, not an evaluation, and the
 * compiler is what makes a reader prove they handled that. Type-level, because a
 * runtime test cannot observe that a call stopped compiling, and a
 * `ClientDecision` that quietly satisfied `isAllowed` again is exactly the
 * regression that would reintroduce a seed read as if it were an evaluation
 * (ARCH-05, ADR-QD-028, ADR-QD-157, ADR-QD-228).
 */
import { expect, test } from "tstyche";
import type { Allow, Deny } from "../src/Decision.ts";
import { isAllowed } from "../src/Decision.ts";
import type { DecisionWireAllow, DecisionWireDeny } from "../src/DecisionWire.ts";
import type { VisibleFields } from "../src/FieldLattice.ts";
import type { SubjectId } from "../src/Identity.ts";
import type { Obligation } from "../src/Obligation.ts";
import type { SubjectKey } from "../src/SubjectKey.ts";
import type {
  AllowDisclosure,
  AllowSeedFields,
  ClientDecision,
  DenyDisclosure,
  DenySeedFields,
  SeededAllow,
  SeededDecision,
  SeededDeny,
} from "../src/SeededDecision.ts";
import { permits } from "../src/SeededDecision.ts";

declare const anyDecision: ClientDecision;
declare const evaluated: Allow;

test("ClientDecision is the closed union of four cases", () => {
  expect<ClientDecision>().type.toBe<Allow | Deny | SeededAllow | SeededDeny>();
  expect<SeededDecision>().type.toBe<SeededAllow | SeededDeny>();
});

test("isAllowed from core rejects a ClientDecision", () => {
  // A seed is not an `Allow`, so core's verdict read must not accept one.
  expect(isAllowed).type.not.toBeCallableWith(anyDecision);
  expect(isAllowed).type.toBeCallableWith(evaluated);
});

test("permits reads the verdict of every case", () => {
  expect(permits).type.toBeCallableWith(anyDecision);
});

test("a seed's constructor input is its verdict's seed fields plus the subject (ADR-QD-157)", () => {
  type AllowInput = ConstructorParameters<typeof SeededAllow>[0];
  type DenyInput = ConstructorParameters<typeof SeededDeny>[0];
  type AllowFields = typeof AllowSeedFields.Type & { readonly subjectId: SubjectId };
  type DenyFields = typeof DenySeedFields.Type & { readonly subjectId: SubjectId };

  expect<AllowInput>().type.toBeAssignableTo<AllowFields>();
  expect<AllowInput>().type.toBeAssignableFrom<AllowFields>();
  expect<keyof AllowInput>().type.toBe<
    | "evaluationId"
    | "durationMillis"
    | "visibleFields"
    | "obligations"
    | "disclosure"
    | "subjectId"
    | "subjectKey"
  >();
  expect<DenyInput>().type.toBeAssignableTo<DenyFields>();
  expect<DenyInput>().type.toBeAssignableFrom<DenyFields>();
  expect<keyof DenyInput>().type.toBe<
    "evaluationId" | "durationMillis" | "disclosure" | "subjectId" | "subjectKey"
  >();
  // The key is optional on the class and is never a field of the wire entry (ADR-QD-228).
  expect<Pick<AllowInput, "subjectKey">>().type.toBe<{ readonly subjectKey?: SubjectKey }>();

  // The seed's keys are the wire's minus what it withholds, plus its disclosure.
  expect<keyof typeof AllowSeedFields.Type>().type.toBe<
    Exclude<keyof typeof DecisionWireAllow.Type, "_tag" | "subjectId" | "trace"> | "disclosure"
  >();
  expect<keyof typeof DenySeedFields.Type>().type.toBe<
    | Exclude<
        keyof typeof DecisionWireDeny.Type,
        "_tag" | "subjectId" | "trace" | "obligations" | "reason"
      >
    | "disclosure"
  >();
  expect<(typeof AllowSeedFields.Type)["disclosure"]>().type.toBe<AllowDisclosure>();
  expect<(typeof DenySeedFields.Type)["disclosure"]>().type.toBe<DenyDisclosure>();

  // ADR-QD-157: the key is optional on input, and a seed no longer satisfies a type that requires it.
  expect<{
    readonly evaluationId: string;
    readonly subjectId: SubjectId;
    readonly durationMillis: number;
    readonly obligations: ReadonlyArray<Obligation>;
    readonly disclosure: AllowDisclosure;
  }>().type.toBeAssignableTo<AllowInput>();
  expect<SeededAllow["visibleFields"]>().type.toBe<VisibleFields>();
  expect<SeededAllow>().type.not.toBeAssignableTo<{ readonly visibleFields: VisibleFields }>();
});
