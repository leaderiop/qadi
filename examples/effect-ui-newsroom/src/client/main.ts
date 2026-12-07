/**
 * The browser entry: reads the key from the `qadi_subject` cookie and the state from `#state`, then runs the
 * app under the client role's layer, the router for the document's URL and `fetch`.
 *
 * All the decisions are `start.ts`'s; this file only reads the page and runs. A page with no `#app` fails with
 * `MissingContainer` rather than mounting somewhere else, and the failure ends the program.
 */
import { makeGateRegistry } from "@qadi/core";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import { MessageLog } from "effect/ui";
import * as EffectHtml from "effect/ui/html";
import { holdDevtoolsArgs } from "../ui/Devtools.ts";
import { routes } from "../ui/routes.ts";
import { devtoolsArgsOf } from "./devtools.ts";
import { SubjectCookie, SubjectCookieBrowser } from "./SubjectCookie.ts";
import { clientLayer, start, stateTextOf } from "./start.ts";

/** One decisions fetch as the end-to-end suite reads it: when it started, and what started it. */
export interface DecisionFetch {
  readonly inWindow: boolean;
  readonly trigger: string;
}

/** What the page lets the end-to-end suite read of the client's own message log. */
export interface NewsroomE2e {
  /** Each `qadi/Decision` fetch the client has started, in order. */
  readonly decisionFetches: () => ReadonlyArray<DecisionFetch>;
  /** Every entry the log holds, as JSON text. */
  readonly logText: () => string;
}

declare global {
  interface Window {
    /** Installed by `main.ts` in the e2e build only; read by the specs under `e2e/`. */
    readonly newsroomE2e?: NewsroomE2e;
  }
}

/** The document has no element with id `app`: there is nowhere to run. */
export class MissingContainer extends Data.TaggedError("MissingContainer")<{}> {}

/**
 * The client's message log: a ring buffer, so a long session cannot grow it without bound, and the one source of the
 * adoption window. Whether a fetch began inside the fetch-free window is a property of the client's own log
 * (`FetchStarted.inWindow`), not of the network, which is why the end-to-end suite needs to read it.
 */
const log = MessageLog.makeMemory({ size: 10_000 });

/**
 * The read-only handle on `window`, installed only in the e2e build (`vite build --mode e2e`). It answers `inWindow` and
 * `trigger` for each decisions fetch, and the log as the client already holds it; it carries no key, no arguments and no
 * body beyond what the log has.
 *
 * A test seam must not ship to visitors, and what the log holds includes an allowed reader's article body. Vite replaces
 * `import.meta.env.MODE` with a literal, so in any other mode the comparison folds and the minifier drops the branch,
 * handle object included. `test/Bundle.test.ts` pins its absence from the production bundle and its presence in this one.
 */
if (import.meta.env.MODE === "e2e") {
  const e2e: NewsroomE2e = {
    decisionFetches: () =>
      log.entries().flatMap((entry) =>
        entry._tag === "FetchStarted" && entry.query === "qadi/Decision" ? [{ inWindow: entry.inWindow, trigger: entry.trigger }] : [],
      ),
    logText: () => JSON.stringify(log.entries()),
  };
  Object.defineProperty(window, "newsroomE2e", { value: e2e });
}

/**
 * The registry every mounted gate registers in, and the dock's args that name it: one of each per page load, made
 * before the app starts so the first gate to mount registers and the first render carries the dock's element.
 * Only a development build makes a registry: a production page registers no gate and its dock reads none.
 */
const gates = import.meta.env.DEV ? makeGateRegistry() : undefined;
holdDevtoolsArgs(devtoolsArgsOf(gates));

const program = Effect.gen(function* () {
  const container = document.getElementById("app");
  if (container === null) return yield* new MissingContainer();
  const key = yield* Effect.flatMap(SubjectCookie, (cookie) => cookie.read);
  // `Effect.never` is inside the layer's scope: a layer lives as long as the effect it is provided to, and ending it
  // interrupts the decisions it serves, so a page that returned here would show its seeds and never re-check them.
  return yield* Effect.andThen(start(container, stateTextOf(document)), Effect.never).pipe(
    Effect.provideService(MessageLog.MessageLog, log),
    Effect.provide(clientLayer({ key, router: EffectHtml.BrowserRouter.layer({ routes }), gates })),
  );
}).pipe(
  Effect.provide(Layer.mergeAll(SubjectCookieBrowser, FetchHttpClient.layer, EffectHtml.BrowserHost.layer())),
  Effect.scoped,
);

Effect.runFork(program);
