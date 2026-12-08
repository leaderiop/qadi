/**
 * The on-demand mount: the dock's code is fetched only after the server has said the viewer may see it
 * (ADR-QD-245, DVPRE-03, INV `inv-no-code-before-200`).
 *
 * The mount draws nothing and holds only the chord listener and its handle. The chord, or `open()`, makes one
 * `fetchDiagnostics` request of the host's `url` (with no `url` there is nothing to ask, and the host is told
 * `Failed` at the probe); only an exact decodable 200 starts the `import()` of the eager
 * mount, which mounts the dock Expanded at once. Every other answer leaves the page as it was, and the host
 * learns the outcome through `onLoad` alone: a refusal that showed on the page would be an oracle.
 *
 * The specifier of the one `import()` is a string literal, so a bundler splits the dock into its own chunk, and
 * nothing here imports the eager mount, the island or the renderer statically. A chord pressed during a probe or
 * a load is ignored, so one request is in flight at a time. After the load the island holds the one chord
 * listener: this mount releases its own first.
 */
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Match from "effect/Match";
import * as Scope from "effect/Scope";
import { fetchDiagnostics } from "@qadi/devtools";
import type { RemoteDiagnostics } from "@qadi/devtools";
import { devtoolsPath } from "@qadi/http";
import type { IslandOptions } from "../IslandOptions.ts";
import { MOUNTED } from "../MountRecord.ts";
import type { OpenedHandle, OpenedMount } from "../MountRecord.ts";
import { DEFAULT_SHELL, DevtoolsLoad, validateMountOptions } from "../Options.ts";
import type { DevtoolsHandle } from "../Options.ts";
import { pollTargetOf } from "../Preset.ts";
import type { PollTarget } from "../Preset.ts";
import { toggleListener } from "../ToggleKey.ts";

/** What the on-demand mount takes from the eager module it loads. */
export interface EagerModule {
  readonly mountOpened: OpenedMount;
}

/** The element focus is on, found through open shadow roots, so a move inside a host's own shadow tree is seen. */
const deepActiveOf = (doc: Document): Element | null => {
  let active = doc.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
};

/** Whether two targets make the same probe: the address, the headers and the credentials are what it asks with. */
const sameProbe = (a: PollTarget | undefined, b: PollTarget | undefined): boolean =>
  a?.url === b?.url && Object.is(a?.headers, b?.headers) && a?.credentials === b?.credentials;

/** The probe's answer as an outcome, or `undefined` for the one answer that goes on to load the chunk. */
const refusalOf: (answer: RemoteDiagnostics) => DevtoolsLoad | undefined = Match.type<RemoteDiagnostics>().pipe(
  Match.tagsExhaustive({
    Read: () => undefined,
    Refused: ({ status }) => DevtoolsLoad.Refused({ status }),
    Unreachable: () => DevtoolsLoad.Failed({ stage: "probe" }),
  }),
);

/**
 * Builds the on-demand `mountDevtools` over `load`, the one place the eager module is fetched.
 *
 * Package-private so a test can count the loads; the export below binds it to the literal `import()`.
 */
export const makeOnDemandMount =
  (load: () => Promise<EagerModule>) =>
  (element: Element, initial: IslandOptions): DevtoolsHandle => {
    if (MOUNTED.has(element)) {
      throw new Error(`mountDevtools: ${element.tagName} already holds a mounted dock; unmount it first`);
    }
    validateMountOptions(initial);
    let options: IslandOptions = initial;
    // The island's own input, read once from the first options: a `configure` hands none, and a re-opened dock keeps it.
    const page = initial.page;
    // Dormant, Probing, Loading or Loaded; only a Dormant mount reacts to the chord.
    let state: "Dormant" | "Probing" | "Loading" | "Loaded" = "Dormant";
    let dead = false;
    let inner: OpenedHandle | undefined;
    let attempt: Fiber.Fiber<void> | undefined;
    let chord: Scope.Closeable | undefined;
    // Each probe-and-load is one activation with its own number: an answer that settles under an older number
    // (a subject changed, the mount unmounted) does nothing, and no answer is kept for the next activation (T-123-05).
    let activation = 0;
    let focusRule: () => boolean = () => false;

    const arm = () => {
      const scope = Scope.makeUnsafe();
      Effect.runSync(
        toggleListener(activate, options.shell?.toggleKey ?? DEFAULT_SHELL.toggleKey).pipe(Scope.provide(scope)),
      );
      chord = scope;
    };
    const disarm = () => {
      if (chord !== undefined) Effect.runSync(Scope.close(chord, Exit.void));
      chord = undefined;
    };
    // A host's defect (a callback that throws, an option the model refuses) is rethrown on a fresh task, where the page's own
    // error handling sees it (`window.onerror`, a reporter), and never into the mount, which has already written its state.
    const rethrown = (error: unknown) =>
      Effect.sync(() =>
        queueMicrotask(() => {
          throw error;
        }),
      );
    const report = (outcome: DevtoolsLoad) =>
      Effect.sync(() => options.onLoad?.(outcome)).pipe(Effect.catchCause((cause) => rethrown(Cause.squash(cause))));

    // The dock mounts in place of this one: its record replaces ours and its listener the one released here.
    const openWith = (eager: EagerModule, focusIf: () => boolean) =>
      Effect.try(() => {
        disarm();
        MOUNTED.delete(element);
        inner = eager.mountOpened(element, { ...options, page }, focusIf);
      }).pipe(
        Effect.onError(() =>
          Effect.sync(() => {
            MOUNTED.set(element, handle);
            arm();
          }),
        ),
      );

    // `undefined` is an activation that was superseded while it ran: it reports nothing and loads nothing.
    const attemptOf = (id: number, target: PollTarget, focusIf: () => boolean): Effect.Effect<DevtoolsLoad | undefined> =>
      Effect.gen(function* () {
        const answer = yield* fetchDiagnostics({
          url: target.url + devtoolsPath("diagnostics"),
          httpClient: FetchHttpClient.layer,
          headers: target.headers,
          credentials: target.credentials,
        });
        if (id !== activation) return undefined;
        const refused = refusalOf(answer);
        if (refused !== undefined) return refused;
        state = "Loading";
        return yield* Effect.tryPromise(load).pipe(
          Effect.matchEffect({
            onFailure: () => Effect.succeed(DevtoolsLoad.Failed({ stage: "chunk" })),
            onSuccess: (eager) =>
              id !== activation
                ? Effect.succeed(undefined)
                : openWith(eager, focusIf).pipe(
                    Effect.as(DevtoolsLoad.Loaded()),
                    // The chunk loaded and the model refused the options it was handed, which is the host's: the error
                    // names the field, so it goes to the page's handler and the outcome is the `options` stage, not a failed chunk.
                    Effect.catch((error) => rethrown(error.cause).pipe(Effect.as(DevtoolsLoad.Failed({ stage: "options" })))),
                  ),
          }),
        );
      });

    // Starts the next activation, which replaces any one in flight; without a `url` there is nothing to ask.
    const probe = (focusIf: () => boolean): void => {
      if (attempt !== undefined) Effect.runFork(Fiber.interrupt(attempt));
      activation += 1;
      const id = activation;
      const target = pollTargetOf(options);
      if (target === undefined) {
        state = "Dormant";
        return;
      }
      state = "Probing";
      focusRule = focusIf;
      attempt = Effect.runFork(
        attemptOf(id, target, focusIf).pipe(
          Effect.flatMap((outcome) =>
            outcome === undefined || id !== activation
              ? Effect.void
              : // The state settles before the host hears of it, so a callback that throws cannot leave it wrong.
                Effect.sync(() => {
                  state = outcome._tag === "Loaded" ? "Loaded" : "Dormant";
                }).pipe(Effect.andThen(report(outcome))),
          ),
        ),
      );
    };

    function activate(): void {
      if (dead || state !== "Dormant") return;
      // A chord or `open()` with nothing to ask is a probe that could not be made, which the host is told rather than left
      // with a button that does nothing.
      if (pollTargetOf(options) === undefined) {
        Effect.runSync(report(DevtoolsLoad.Failed({ stage: "probe" })));
        return;
      }
      const doc = element.ownerDocument;
      const held = deepActiveOf(doc);
      // The viewer may move on during the probe; the dock takes focus only if they have not.
      probe(() => {
        const now = deepActiveOf(doc);
        return now === held || now === null || now === doc.body;
      });
    }

    // The subject changed (UI-SPEC, Subject change): the dock's records belonged to the last subject, so nothing
    // of it stays, and the next dock is asked for again under the new one.
    const resubject = (): void => {
      const doc = element.ownerDocument;
      if (inner !== undefined) {
        const wasOpen = inner.isOpen();
        // The torn-down dock's focus lands on `body`; only a dock that held it takes it back.
        const heldFocus = doc.activeElement !== null && element.contains(doc.activeElement);
        inner.unmount();
        inner = undefined;
        MOUNTED.set(element, handle);
        arm();
        state = "Dormant";
        if (wasOpen) probe(() => heldFocus && (doc.activeElement === null || doc.activeElement === doc.body));
      } else if (state === "Probing" || state === "Loading") {
        probe(focusRule);
      }
    };

    const handle: DevtoolsHandle = {
      configure: (next) => {
        if (dead) return;
        validateMountOptions(next);
        const changed = next.subjectKey !== options.subjectKey;
        const reprobed = !sameProbe(pollTargetOf(options), pollTargetOf(next));
        options = next;
        if (changed) resubject();
        // The probe in flight asked the old address, headers and credentials, so its 200 says nothing of the new ones: ask again.
        else if (reprobed && (state === "Probing" || state === "Loading")) probe(focusRule);
        else inner?.configure(next);
      },
      open: () => (inner === undefined ? activate() : inner.open()),
      unmount: () => {
        if (dead) return;
        dead = true;
        activation += 1;
        if (inner !== undefined) return inner.unmount();
        if (attempt !== undefined) Effect.runFork(Fiber.interrupt(attempt));
        disarm();
        MOUNTED.delete(element);
      },
    };
    MOUNTED.set(element, handle);
    arm();
    return handle;
  };

/** The on-demand `mountDevtools`: the dock's chunk is fetched only after the diagnostics route answers 200. */
export const mountDevtools = makeOnDemandMount(() => import("./Eager.ts"));
