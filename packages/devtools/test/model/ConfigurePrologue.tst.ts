/**
 * Pins the shape of the configure prologue by type.
 *
 * The rule holds the three facts a feed varies, the owner holds only what has closed, and the
 * returned pair holds `configure` and one reader, so a feed cannot name a writer of the held
 * inputs, a reader of its own or a closed flag beside the run's. Each shape is written out in
 * full, so a fourth key on any of them fails its golden.
 *
 * Each negative is a `@ts-expect-error` checked twice, as in `ExternalStore.tst.ts`: under
 * `pnpm typecheck` an unused directive is TS2578, and under `pnpm test:tstyche` the text after
 * it is a fragment of the one suppressed error's message. Each refused literal differs from its
 * accepted twin in one key, the extra one.
 */
import { expect, test } from "tstyche";
import { makeConfigure } from "../../src/model/ConfigurePrologue.ts";
import type { ConfigureOwner, Configured, ConfigureRule } from "../../src/model/ConfigurePrologue.ts";

const owner: ConfigureOwner = { closed: () => false };
const steps = (_wanted: number, _before: number): void => {};

test("a rule holds the initial inputs, the normaliser and the sameness, and nothing else", () => {
  expect<ConfigureRule<string, number>>().type.toBe<{
    readonly initial: number;
    readonly complete: (raw: string) => number;
    readonly same: (held: number, wanted: number) => boolean;
  }>();
});

test("a configured pair holds a configure and one reader of the held inputs, and nothing else", () => {
  expect<Configured<string, number>>().type.toBe<{
    readonly configure: (raw: string) => void;
    readonly held: () => number;
  }>();
});

test("the prologue takes the owner, the rule and the steps, in that order", () => {
  expect<Parameters<typeof makeConfigure<string, number>>>().type.toBe<
    [ConfigureOwner, ConfigureRule<string, number>, (wanted: number, before: number) => void]
  >();
});

test("an owner holds only what has closed", () => {
  expect<ConfigureOwner>().type.toBe<{ readonly closed: () => boolean }>();
});

test("a rule naming a writer of the held inputs is refused", () => {
  const accepted = makeConfigure(
    owner,
    { initial: 0, complete: (raw: string) => raw.length, same: (a, b) => a === b },
    steps,
  );
  expect(accepted).type.toBe<Configured<string, number>>();

  const refused = makeConfigure(
    owner,
    // @ts-expect-error 'hold' does not exist in type
    { initial: 0, complete: (raw: string) => raw.length, same: (a, b) => a === b, hold: () => {} },
    steps,
  );
  expect(refused).type.toBe<Configured<string, number>>();
});

test("a rule naming a reader of the held inputs is refused", () => {
  const accepted = makeConfigure(
    owner,
    { initial: 0, complete: (raw: string) => raw.length, same: (a, b) => a === b },
    steps,
  );
  expect(accepted).type.toBe<Configured<string, number>>();

  const refused = makeConfigure(
    owner,
    // @ts-expect-error 'held' does not exist in type
    { initial: 0, complete: (raw: string) => raw.length, same: (a, b) => a === b, held: () => 0 },
    steps,
  );
  expect(refused).type.toBe<Configured<string, number>>();
});

test("a rule naming a closed flag of its own is refused", () => {
  const accepted = makeConfigure(
    owner,
    { initial: 0, complete: (raw: string) => raw.length, same: (a, b) => a === b },
    steps,
  );
  expect(accepted).type.toBe<Configured<string, number>>();

  const refused = makeConfigure(
    owner,
    // @ts-expect-error 'closed' does not exist in type
    { initial: 0, complete: (raw: string) => raw.length, same: (a, b) => a === b, closed: () => false },
    steps,
  );
  expect(refused).type.toBe<Configured<string, number>>();
});
