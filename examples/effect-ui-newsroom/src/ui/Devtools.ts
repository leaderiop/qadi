/**
 * The element the Qadi devtools dock mounts on: one empty `div`, the same on the server and in the browser.
 *
 * The dock is the island `@qadi/devtools-ui` draws into its own shadow root, and `devtoolsMount` is the
 * `effect/ui` wrapper that hands an element to it. A mount runs on the client only, once the element is
 * committed, so a server render sends the bare `div` and the dock appears after the browser mounts it: the
 * markup the server wrote and the markup the browser adopts are identical, with no client-only element
 * to break adoption.
 *
 * The args are held here by the browser entry (`holdDevtoolsArgs`) before the app starts. A server
 * render and the in-process tests never hold any, so their element carries no mount and no dock starts.
 * A view reads no service, which is why the args are not asked of the client's layer. The subject's key is
 * read from the shared subject state, so a subject switch changes an arg and the dock is reconfigured.
 *
 * shortcut: one module-level slot, set once per page load; a host that mounts several apps in one
 * document would pass the options as a prop instead.
 */
import * as Schema from "effect/Schema";
import * as EffectHtml from "effect/ui/html";
import { qadiReads } from "@qadi/effect-ui";
import { devtoolsMount } from "@qadi/devtools-ui/effect-ui";
import type { DevtoolsArgs } from "../client/devtools.ts";

let held: DevtoolsArgs | undefined;

/** Hands the dock its args; called by the browser entry before the app mounts. */
export const holdDevtoolsArgs = (args: DevtoolsArgs): void => {
  held = args;
};

export const Devtools = EffectHtml.Html.component({
  name: "Devtools",
  props: Schema.Struct({}),
  model: Schema.Struct({}),
  message: Schema.Never,
  reads: qadiReads,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    const host = h.div.attr("data-testid", "devtools-host");
    const subjectKey = h.reads.qadiSubject?.key;
    return held === undefined
      ? host
      : host.onMount(devtoolsMount({ ...held, ...(subjectKey === undefined ? {} : { subjectKey }) }));
  },
});
