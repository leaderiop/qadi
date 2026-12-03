/**
 * Re-checking decisions: the component an app places once so a hydrated page asks for itself.
 *
 * Scaffolding for the red step: the component below does nothing yet.
 */
import * as Schema from "effect/Schema";
import { Component } from "effect/ui";

/** Re-checks every hydrated seed once after a page adopts its server render. */
export const RecheckOnAdoption = Component.define({
  name: "qadi/RecheckOnAdoption",
  model: Schema.Struct({}),
  message: Schema.Never,
  props: Schema.Struct({}),
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => h.text(""),
});
