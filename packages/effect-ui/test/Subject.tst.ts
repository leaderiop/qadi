/**
 * Type pins for the subject (BEH-QD-890): a component cannot write it, the one write refuses an
 * unredacted subject, and `@qadi/testing`'s fixture is the binding's own type.
 *
 * `SetSubject.make` returns a Command, so its refusal is stated through the parameter type
 * (`Params<F>`), which holds whichever way `floatingEffect` is set (AGENTS.md section 6).
 */
import type { AuthSubjectWire, SubjectKey } from "@qadi/core";
import type { subjectState } from "@qadi/testing";
import * as Option from "effect/Option";
import type * as Redacted from "effect/Redacted";
import * as Atom from "effect/reactivity/Atom";
import { expect, test } from "tstyche";
import { UiAtom } from "effect/ui";
import { QadiSubject, SetSubject } from "../src/index.ts";
import type { SubjectState } from "../src/index.ts";

/** A function's parameters with its result dropped. */
type Params<F> = F extends (...args: infer A) => unknown ? (...args: A) => void : never;

declare const key: SubjectKey;
declare const wire: AuthSubjectWire;
declare const redacted: Redacted.Redacted<AuthSubjectWire>;

test("QadiSubject has no set, which a shared writable atom has", () => {
  const writableShared = UiAtom.share(Atom.make<SubjectState>(undefined), { name: "tst/Writable" });
  expect(QadiSubject).type.not.toHaveProperty("set");
  expect(writableShared).type.toHaveProperty("set");
  expect(QadiSubject).type.toHaveProperty("refresh");
});

test("SetSubject.make refuses a subject that is not redacted", () => {
  expect<Params<typeof SetSubject.make>>().type.not.toBeCallableWith({ key, subject: Option.some(wire) });
  expect<Params<typeof SetSubject.make>>().type.toBeCallableWith({ key, subject: Option.some(redacted) });
  expect<Params<typeof SetSubject.make>>().type.toBeCallableWith({ key, subject: Option.none() });
});

test("subjectState returns the binding's SubjectState, without its undefined member", () => {
  expect<ReturnType<typeof subjectState>>().type.toBe<NonNullable<SubjectState>>();
  expect<SubjectState>().type.toBe<ReturnType<typeof subjectState> | undefined>();
});
