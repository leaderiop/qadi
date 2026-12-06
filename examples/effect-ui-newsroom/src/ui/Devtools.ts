/**
 * The element the Qadi devtools dock mounts on: one empty `div`, the same on the server and in the browser.
 *
 * The dock is the island `@qadi/devtools-ui` draws into its own shadow root, and `devtoolsMount` is the
 * `effect/ui` wrapper that hands an element to it. A mount runs on the client only, once the element is
 * committed, so a server render sends the bare `div` and the dock appears after the browser mounts it: the
 * markup the server wrote and the markup the browser adopts are identical, with no client-only element
 * to break adoption.
 *
 * The options are held here by the browser entry (`holdDevtoolsOptions`) before the app starts. A server
 * render and the in-process tests never hold any, so their element carries no mount and no dock starts.
 * A view reads no service, which is why the options are not asked of the client's layer.
 *
 * shortcut: one module-level slot, set once per page load; a host that mounts several apps in one
 * document would pass the options as a prop instead.
 */
import * as Schema from "effect/Schema";
import * as EffectHtml from "effect/ui/html";
import { devtoolsMount } from "@qadi/devtools-ui/effect-ui";
import type { MountDevtoolsOptions } from "@qadi/devtools-ui";

let held: MountDevtoolsOptions | undefined;

/** Hands the dock its options; called by the browser entry before the app mounts. */
export const holdDevtoolsOptions = (options: MountDevtoolsOptions): void => {
  held = options;
};

export const Devtools = EffectHtml.Html.component({
  name: "Devtools",
  props: Schema.Struct({}),
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    const host = h.div.attr("data-testid", "devtools-host");
    return held === undefined ? host : host.onMount(devtoolsMount({ options: held }));
  },
});
