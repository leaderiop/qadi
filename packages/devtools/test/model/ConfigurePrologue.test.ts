/**
 * The configure prologue's contract, through its own interface.
 *
 * The three feeds restated one order and the inputs it orders, so the contract is pinned here
 * once, against a rule that counts. A row asserts what a caller observes: what `held()` reads,
 * what the steps received and saw, what was thrown, and whether the feed's own code (the
 * normaliser, the sameness, the steps) was reached, counted and never ordered. The order is the
 * four rows that name its neighbours together; the feeds' own files pin what each feed does in
 * its steps.
 */
import { assert, describe, it } from "@effect/vitest";
import { thrownBy } from "../helpers.ts";
import { makeConfigure } from "../../src/model/ConfigurePrologue.ts";
import type { ConfigureOwner, ConfigureRule } from "../../src/model/ConfigurePrologue.ts";

interface Options {
  readonly closed?: boolean;
  readonly initial?: number;
  /** The raw input the normaliser refuses by throwing `refusal`. */
  readonly refuse?: number;
  readonly refusal?: Error;
  readonly same?: (held: number, wanted: number) => boolean;
  readonly steps?: (wanted: number, before: number, configure: (raw: number) => void) => void;
}

/**
 * A rule over numbers that counts each of its calls, and the configure built from it.
 * The normaliser returns its input, and two numbers are the same when equal unless `same` says otherwise.
 */
const counting = (options: Options = {}) => {
  let completed = 0;
  let stepped = 0;
  const sameCalls: Array<readonly [number, number]> = [];
  const stepCalls: Array<readonly [number, number]> = [];
  const heldInSteps: Array<number> = [];
  const owner: ConfigureOwner = { closed: () => options.closed === true };
  const rule: ConfigureRule<number, number> = {
    initial: options.initial ?? 0,
    complete: (raw) => {
      completed += 1;
      if (raw === options.refuse) throw options.refusal ?? new Error("refused");
      return raw;
    },
    same: (before, wanted) => {
      sameCalls.push([before, wanted]);
      return (options.same ?? ((a, b) => a === b))(before, wanted);
    },
  };
  const { configure, held } = makeConfigure(owner, rule, (wanted, before) => {
    stepped += 1;
    stepCalls.push([wanted, before]);
    heldInSteps.push(held());
    options.steps?.(wanted, before, configure);
  });
  return {
    configure,
    held,
    sameCalls,
    stepCalls,
    heldInSteps,
    completed: () => completed,
    stepped: () => stepped,
  };
};

describe("the configure prologue", () => {
  it("CP1 a configure after close calls nothing past the closed guard, even for input the normaliser would refuse", () => {
    const run = counting({ closed: true, initial: 4, refuse: 9 });

    assert.doesNotThrow(() => run.configure(9));
    assert.doesNotThrow(() => run.configure(5));

    assert.strictEqual(run.completed(), 0);
    assert.deepStrictEqual(run.sameCalls, []);
    assert.strictEqual(run.stepped(), 0);
    assert.strictEqual(run.held(), 4);
  });

  it("CP2 a refused input throws from the normaliser before the held value is read, compared, held or stepped", () => {
    const refusal = new Error("capacity refused");
    const run = counting({ initial: 4, refuse: 9, refusal });

    const { threw, thrown } = thrownBy(() => run.configure(9));

    assert.isTrue(threw);
    assert.strictEqual(thrown, refusal);
    assert.deepStrictEqual(run.sameCalls, []);
    assert.strictEqual(run.stepped(), 0);
    assert.strictEqual(run.held(), 4);
  });

  it("CP3 an input the gate calls the same returns before hold and the steps", () => {
    const run = counting({ initial: 4 });

    run.configure(4);
    run.configure(4);

    assert.strictEqual(run.stepped(), 0);
    assert.strictEqual(run.held(), 4);

    // Positive control: the same rule steps an input the gate calls different, once, and the same input again runs none.
    run.configure(5);
    run.configure(5);
    assert.strictEqual(run.stepped(), 1);
    assert.strictEqual(run.held(), 5);
  });

  it("CP4 a changed input is what held() reads inside the steps, and the steps receive it and the one before", () => {
    const run = counting({ initial: 4 });

    run.configure(5);

    assert.deepStrictEqual(run.stepCalls, [[5, 4]]);
    assert.deepStrictEqual(run.heldInSteps, [5]);
    assert.strictEqual(run.held(), 5);
  });

  it("CP5 a configure nested in a step decides, because the steps read the held value when they run", () => {
    const run = counting({
      initial: 1,
      steps: (wanted, _before, again) => {
        if (wanted === 2) again(3);
      },
    });

    run.configure(2);

    // The nested configure compared against the value the outer one had already held, and it was the last to hold.
    assert.deepStrictEqual(run.sameCalls, [
      [1, 2],
      [2, 3],
    ]);
    assert.deepStrictEqual(run.stepCalls, [
      [2, 1],
      [3, 2],
    ]);
    assert.strictEqual(run.held(), 3);
  });

  it("CP6 the gate receives the held value first and the wanted value second", () => {
    const run = counting({ initial: 5 });

    run.configure(6);

    assert.deepStrictEqual(run.sameCalls, [[5, 6]]);
  });

  it("CP7 a step that throws reaches the caller after the input was held", () => {
    const failure = new Error("a step threw");
    const run = counting({
      initial: 1,
      steps: () => {
        throw failure;
      },
    });

    const { threw, thrown } = thrownBy(() => run.configure(2));

    assert.isTrue(threw);
    assert.strictEqual(thrown, failure);
    assert.strictEqual(run.held(), 2);
  });

  it("CP8 held() reads the initial value before any configure, the last held value after, and the same inside and outside a step", () => {
    const run = counting({ initial: 7 });

    assert.strictEqual(run.held(), 7);

    run.configure(8);
    run.configure(9);

    assert.deepStrictEqual(run.heldInSteps, [8, 9]);
    assert.strictEqual(run.held(), 9);

    // An input equal to the initial one runs no step when nothing has moved.
    const fresh = counting({ initial: 7 });
    fresh.configure(7);
    assert.strictEqual(fresh.stepped(), 0);
    assert.strictEqual(fresh.held(), 7);
  });

  it("CP9 an input the gate calls the same, though it differs, runs no step and leaves held() as it was", () => {
    const run = counting({ initial: 4, same: () => true });

    run.configure(9);

    assert.strictEqual(run.stepped(), 0);
    assert.strictEqual(run.held(), 4);
  });
});
