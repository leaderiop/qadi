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
import { SeededAllow, SeededDeny } from "@qadi/core";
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
