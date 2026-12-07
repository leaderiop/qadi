/**
 * The on-demand mount: the dock's code is fetched only after the server has said the viewer may see it
 * (ADR-QD-245, DVPRE-03, INV `inv-no-code-before-200`).
 *
 * The mount draws nothing and holds only the chord listener and its handle. The chord, or `open()`, makes one
 * `fetchDiagnostics` request of the host's `url`; only an exact decodable 200 starts the `import()` of the eager
 * mount, which mounts the dock Expanded at once. Every other answer leaves the page as it was, and the host
 * learns the outcome through `onLoad` alone: a refusal that showed on the page would be an oracle.
 *
 * The specifier of the one `import()` is a string literal, so a bundler splits the dock into its own chunk, and
 * nothing here imports the eager mount, the island or the renderer statically. A chord pressed during a probe or
 * a load is ignored, so one request is in flight at a time. After the load the island holds the one chord
 * listener: this mount releases its own first.
 */
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Match from "effect/Match";
import * as Scope from "effect/Scope";
import { fetchDiagnostics } from "@qadi/devtools";
import type { RemoteDiagnostics } from "@qadi/devtools";
import { devtoolsPath } from "@qadi/http";
import { MOUNTED } from "../MountRecord.ts";
import type { OpenedHandle, OpenedMount } from "../MountRecord.ts";
import { DEFAULT_SHELL, DevtoolsLoad, validateMountOptions } from "../Options.ts";
import type { DevtoolsHandle, MountDevtoolsOptions } from "../Options.ts";
import { pollTargetOf } from "../Preset.ts";
import type { PollTarget } from "../Preset.ts";
import { toggleListener } from "../ToggleKey.ts";

/** What the on-demand mount takes from the eager module it loads. */
export interface EagerModule {
  readonly mountOpened: OpenedMount;
}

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
  (element: Element, initial: MountDevtoolsOptions): DevtoolsHandle => {
    if (MOUNTED.has(element)) {
      throw new Error(`mountDevtools: ${element.tagName} already holds a mounted dock; unmount it first`);
    }
    validateMountOptions(initial);
    let options = initial;
    // Dormant, Probing, Loading or Loaded; only a Dormant mount reacts to the chord.
    let state: "Dormant" | "Probing" | "Loading" | "Loaded" = "Dormant";
    let dead = false;
    let inner: OpenedHandle | undefined;
    let attempt: Fiber.Fiber<void> | undefined;
    let chord: Scope.Closeable | undefined;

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
    const report = (outcome: DevtoolsLoad) =>
      Effect.sync(() => options.onLoad?.(outcome)).pipe(Effect.catchCause(() => Effect.void));

    // The dock mounts in place of this one: its record replaces ours and its listener the one released here.
    const openWith = (eager: EagerModule, focusIf: () => boolean) =>
      Effect.try(() => {
        disarm();
        MOUNTED.delete(element);
        inner = eager.mountOpened(element, options, focusIf);
      }).pipe(
        Effect.onError(() =>
          Effect.sync(() => {
            MOUNTED.set(element, handle);
            arm();
          }),
        ),
      );

    const attemptOf = (target: PollTarget, focusIf: () => boolean): Effect.Effect<DevtoolsLoad> =>
      Effect.gen(function* () {
        const answer = yield* fetchDiagnostics({
          url: target.url + devtoolsPath("diagnostics"),
          httpClient: FetchHttpClient.layer,
          headers: target.headers,
        });
        const refused = refusalOf(answer);
        if (refused !== undefined) return refused;
        state = "Loading";
        return yield* Effect.tryPromise(load).pipe(
          Effect.flatMap((eager) => openWith(eager, focusIf)),
          Effect.as(DevtoolsLoad.Loaded()),
          Effect.orElseSucceed(() => DevtoolsLoad.Failed({ stage: "chunk" })),
        );
      });

    function activate(): void {
      const target = pollTargetOf(options);
      if (dead || state !== "Dormant" || target === undefined) return;
      state = "Probing";
      const doc = element.ownerDocument;
      const held = doc.activeElement;
      // The viewer may move on during the probe; the dock takes focus only if they have not.
      const focusIf = () => doc.activeElement === held || doc.activeElement === null || doc.activeElement === doc.body;
      attempt = Effect.runFork(
        attemptOf(target, focusIf).pipe(
          Effect.tap((outcome) =>
            Effect.sync(() => {
              state = outcome._tag === "Loaded" ? "Loaded" : "Dormant";
            }),
          ),
          Effect.flatMap(report),
        ),
      );
    }

    const handle: DevtoolsHandle = {
      configure: (next) => {
        if (dead) return;
        validateMountOptions(next);
        options = next;
        inner?.configure(next);
      },
      open: () => (inner === undefined ? activate() : inner.open()),
      unmount: () => {
        if (dead) return;
        dead = true;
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
