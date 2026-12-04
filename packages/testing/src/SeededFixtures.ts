/**
 * Seeds for tests, with every field defaulted.
 *
 * A seed has five or six fields and most tests care about one of them, so the
 * defaults are stated here once: a fixed evaluation id (two default seeds are
 * `Equal.equals`), `nobody.id`, no duration, no obligations, a `Withheld`
 * disclosure, and no `visibleFields` or `subjectKey` unless given, so a default
 * seed never covers a real re-check.
 *
 * The fixtures build `@qadi/core`'s own classes and never check that the seed
 * agrees with itself, so a test can build a disagreeing seed on purpose. They
 * never throw, and none of their defaults is random or clock-derived.
 */
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { SeededAllow, SeededDeny, SubjectKey } from "@qadi/core";
import type { AuthSubjectWire } from "@qadi/core";
import { nobody } from "./Fixtures.ts";

/** Every field of a {@link SeededAllow} but its tag, each optional. */
export type SeededAllowInput = Partial<ConstructorParameters<typeof SeededAllow>[0]>;

/** Every field of a {@link SeededDeny} but its tag, each optional. */
export type SeededDenyInput = Partial<ConstructorParameters<typeof SeededDeny>[0]>;

/** A seeded allow, with the fields given overriding the defaults. */
export const makeSeededAllow = (fields: SeededAllowInput = {}): SeededAllow =>
  new SeededAllow({
    evaluationId: "seeded-allow",
    subjectId: nobody.id,
    durationMillis: 0,
    obligations: [],
    disclosure: { _tag: "Withheld" },
    ...fields,
  });

/** A seeded denial, with the fields given overriding the defaults. */
export const makeSeededDeny = (fields: SeededDenyInput = {}): SeededDeny =>
  new SeededDeny({
    evaluationId: "seeded-deny",
    subjectId: nobody.id,
    durationMillis: 0,
    disclosure: { _tag: "Withheld" },
    ...fields,
  });

/**
 * The Effect UI binding's subject state, written from core's types alone: a key and the
 * subject as an `Option` of its redacted wire form.
 *
 * It is the Effect UI binding's `SubjectState` without its `undefined` member; a type test in the
 * binding's package pins the two equal, so this package imports nothing from it (BEH-QD-890).
 */
type SubjectStateOf = {
  readonly key: SubjectKey;
  readonly subject: Option.Option<Redacted.Redacted<AuthSubjectWire>>;
};

/** `nobody`'s key: a fixed 43-character digest, built by the schema's constructor and never decoded. */
const NOBODY_KEY = SubjectKey.make(`${nobody.id}#${"A".repeat(43)}`);

/** `nobody` in its wire form: no roles, no permissions, no attributes. */
const NOBODY_WIRE: AuthSubjectWire = { id: nobody.id, roles: [], permissions: [], attributes: {} };

/**
 * A subject state, with the fields given overriding the defaults: `nobody`, redacted, under a fixed key.
 *
 * Every field is defaulted, never random or clock-derived. The key is not computed from the subject,
 * so a test that needs the two to agree passes `subjectKeyOf`'s result.
 */
export const subjectState = (
  fields: { readonly key?: SubjectKey; readonly subject?: Option.Option<Redacted.Redacted<AuthSubjectWire>> } = {},
): SubjectStateOf => ({
  key: fields.key ?? NOBODY_KEY,
  subject: fields.subject ?? Option.some(Redacted.make(NOBODY_WIRE)),
});
