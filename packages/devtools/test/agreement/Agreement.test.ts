/**
 * Every verdict-producing devtools feature agrees with `@qadi/core`'s `evaluate` (DVMOD-08).
 *
 * Each runner in `runners.ts` asks its feature every corpus question and this file compares what
 * the feature said with `evaluate`'s verdict for the question the row answers. A runner that
 * yields no comparison fails, so no feature agrees vacuously.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import { CORPUS } from "./corpus.ts";
import { reference, runners } from "./runners.ts";

describe("DVMOD-08 a devtools verdict is evaluate's verdict", () => {
  for (const [feature, runner] of Object.entries(runners)) {
    it.effect(`DVMOD-08 ${feature} agrees with evaluate on every corpus question`, () =>
      Effect.gen(function* () {
        const mismatches: Array<string> = [];
        let compared = 0;
        for (const question of CORPUS) {
          for (const row of yield* runner(question)) {
            compared += 1;
            if (!Equal.equals(row.verdict, yield* reference(row.question))) {
              mismatches.push(`${feature} | ${question.name} | ${row.name}`);
            }
          }
        }
        assert.isAbove(compared, 0, `${feature} compared nothing`);
        assert.deepStrictEqual(mismatches, [], mismatches.join("\n"));
      }),
    );
  }
});
