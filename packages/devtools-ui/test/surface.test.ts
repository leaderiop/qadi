/**
 * The runtime values of `@qadi/devtools-ui`'s root, as a list (ADR-QD-099, ADR-QD-242).
 *
 * The list of values below *is* the interface a consumer's code crosses at run
 * time. A module the root leaves out is package-private and free to change.
 *
 * Changing the list is three deliberate edits, not one: the barrel line, a
 * `spec/overview.md` row that `node scripts/check-api-surface.mjs` checks, and
 * this file. Type names are that script's, not this file's: it reads every name
 * from the built declarations and cannot tell a value from a type. A value
 * re-exported type-only keeps its name there and drops out of the module at run
 * time, which is what this list catches and that script cannot.
 *
 * The root's list is the one mount: `mountDevtools`, the island's mount bound to the renderer the spike's
 * verdict chose. The React wrapper is one value, `QadiDevtools`; the Effect UI wrapper is `devtoolsMount` and the
 * time-travel layer's `DevtoolsTimeTravel` and `devtoolsTimeTravel` (ADR-QD-246), listed beside it.
 */
import { assert, describe, it } from "@effect/vitest";
import * as EffectUi from "../src/effect-ui/index.ts";
import * as Root from "../src/index.ts";
import * as React from "../src/react/index.ts";

const ROOT_VALUES: ReadonlyArray<string> = ["mountDevtools"];
const REACT_VALUES: ReadonlyArray<string> = ["QadiDevtools"];
const EFFECT_UI_VALUES: ReadonlyArray<string> = ["DevtoolsTimeTravel", "devtoolsMount", "devtoolsTimeTravel"];

describe("@qadi/devtools-ui's root", () => {
  it("exports exactly these runtime values", () => {
    assert.deepStrictEqual(Object.keys(Root).sort(), [...ROOT_VALUES].sort());
  });
});

describe("@qadi/devtools-ui/react", () => {
  it("exports exactly these runtime values", () => {
    assert.deepStrictEqual(Object.keys(React).sort(), [...REACT_VALUES].sort());
  });
});

describe("@qadi/devtools-ui/effect-ui", () => {
  it("exports exactly these runtime values", () => {
    assert.deepStrictEqual(Object.keys(EffectUi).sort(), [...EFFECT_UI_VALUES].sort());
  });
});
