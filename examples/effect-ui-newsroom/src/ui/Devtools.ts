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
 * A view reads no service, which is why the args are not asked of the client's layer. The subject's key is the
 * page's real one, read from the cookie each render, so a subject switch changes an arg and the dock is
 * reconfigured. It is never read from the shared subject value: while a devtools sandbox is on, that value is the
 * sandbox's own key, and handing it to the dock would read as a change of subject and end the sandbox that
 * produced it.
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
let apart = false;
let realKey: (() => string | undefined) | undefined;

/**
 * Hands the dock its args; called by the browser entry before the app mounts.
 *
 * `key` answers the page's real subject key (the cookie's), which is what the dock is keyed on; absent, the shared value's.
 *
 * `apart` says the dock is mounted in a root of its own (`DevtoolsApart`), so this in-app host stays bare. A development
 * build that pauses its page needs that: pausing hides the paused root's container, and a dock inside it would vanish
 * with it.
 */
export const holdDevtoolsArgs = (
  args: DevtoolsArgs,
  options?: { readonly apart?: boolean; readonly key?: () => string | undefined },
): void => {
  held = args;
  apart = options?.apart === true;
  realKey = options?.key;
};

/** A component that is one empty `div` and, when `argsOf` answers args, carries the dock's mount on it. */
const hostComponent = (name: string, testId: string, argsOf: () => DevtoolsArgs | undefined) =>
  EffectHtml.Html.component({
    name,
    props: Schema.Struct({}),
    model: Schema.Struct({}),
    message: Schema.Never,
    reads: qadiReads,
  }).make({
    init: () => ({}),
    update: ($) => $.model,
    view: (h) => {
      const host = h.div.attr("data-testid", testId);
      const args = argsOf();
      // The shared value is read so a change of subject re-renders this view; the key itself is the real one.
      const shared = h.reads.qadiSubject?.key;
      const subjectKey = realKey === undefined ? shared : realKey();
      return args === undefined
        ? host
        : host.onMount(devtoolsMount({ ...args, ...(subjectKey === undefined ? {} : { subjectKey }) }));
    },
  });

/** The host inside the app: it carries the dock unless the dock was held `apart`. */
export const Devtools = hostComponent("Devtools", "devtools-host", () => (apart ? undefined : held));

/** The host of a root of its own, which `main.ts` mounts beside the app and which always carries the dock once args are held. */
export const DevtoolsApart = hostComponent("DevtoolsApart", "devtools-apart-host", () => held);
