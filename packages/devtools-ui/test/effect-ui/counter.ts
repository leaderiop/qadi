/**
 * A one-button counter page the time-travel tests mount: each click is one `Update` entry, so a log
 * position names a count.
 */
import * as Schema from "effect/Schema";
import { UiSchema } from "effect/ui";
import * as EffectHtml from "effect/ui/html";

const CounterMessage = UiSchema.TaggedEnum({ Incremented: {} });

export const Counter = EffectHtml.Html.component({
  name: "Counter",
  props: Schema.Struct({}),
  model: Schema.Struct({ count: Schema.Number }),
  message: CounterMessage,
}).make({
  init: ($) => $.set({ count: 0 }),
  update: { Incremented: ($) => $.evolve({ count: $.model.count + 1 }) },
  view: (h, model) => h.button.on("click", CounterMessage.Incremented()).children(`count ${model.count}`),
});
