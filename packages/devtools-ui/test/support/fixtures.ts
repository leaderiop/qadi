/**
 * The model fixtures the ported shell, log and stop tests share, copied from `@qadi/devtools`'s own test
 * helpers and re-pointed to public names.
 *
 * A record is built directly from `@qadi/core`'s classes, because the dock's whole contract is that it
 * consumes records; no evaluator is needed to get one. `makeCollectorDouble` is the diagnostics poll's
 * probe: a collector whose snapshot counts its calls and answers by script, where a script that throws is
 * a defect in the sample and stops the poll.
 */
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import * as Stream from "effect/Stream";
import * as Sse from "effect/encoding/Sse";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import { assert } from "@effect/vitest";
import { expect, vi } from "vitest";
import { GatePolicy, encodeStoredRecordString } from "@qadi/core";
import type { GateInstance, GateRegistry, StoredRecord } from "@qadi/core";
import { sourceFromStream } from "@qadi/devtools";
import type { PortCallCollector, Source } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import { decisionRecord, readPolicy, sourceOf } from "./records.ts";

export * from "./records.ts";
import { mountDock } from "./mountDock.ts";
import type { MountedDock } from "./mountDock.ts";

// ---------------------------------------------------------------------------
// Steps the ported tests share: driving the mounted dock the way a reader does.
// ---------------------------------------------------------------------------

/** Lets what a step scheduled commit, twice, as the old dock's tests did. */
export const settle = async (): Promise<void> => {
  await inAct(async () => {});
  await inAct(async () => {});
};

/** Opens the collapsed dock by its pill. */
export const openDock = (dock: MountedDock): Promise<void> =>
  inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());

/** Selects a tab by its role and name. */
export const goTo = (dock: MountedDock, tab: string | RegExp): Promise<void> => inAct(() => dock.within.getByRole("tab", tab).click());

/** The text of the dock root's one alert region. */
export const alertText = (dock: MountedDock): string => dock.root.querySelector("[role=alert]")?.textContent ?? "";

/** The number of elements of the root that carry the alert role. */
export const alertCount = (dock: MountedDock): number => dock.root.querySelectorAll("[role=alert]").length;

/** The stop cards on the screen now. */
export const stopCards = (dock: MountedDock): ReadonlyArray<HTMLElement> =>
  Array.from(dock.root.querySelectorAll<HTMLElement>("[data-testid=qadi-stop-card]"));

/** The one stop card on the screen, once the screen has drawn it. */
export const stopCard = async (dock: MountedDock): Promise<HTMLElement> => {
  await inAct(() => vi.waitFor(() => expect(stopCards(dock).length).toBe(1)));
  const [card] = stopCards(dock);
  if (card === undefined) throw new Error("no stop card");
  return card;
};

/** The body rows of the grid on the screen: every `row` but the header, which is `aria-rowindex` 1. */
export const bodyRows = (dock: MountedDock): ReadonlyArray<HTMLElement> =>
  dock.within.queryAllByRole("row").filter((row) => row.getAttribute("aria-rowindex") !== "1");

/** The cells of one row, in column order: environment, subject, action, resource, verdict, duration, pair, id, policy. */
export const cellsOf = (row: HTMLElement): ReadonlyArray<HTMLElement> => Array.from(row.querySelectorAll<HTMLElement>("[role=gridcell]"));

/** The text of one column of every body row. */
export const column = (dock: MountedDock, name: "env" | "subject" | "action" | "resource" | "verdict" | "ms" | "pair" | "id" | "policy"): ReadonlyArray<string> =>
  bodyRows(dock).map((row) => row.querySelector(`.qd-col-${name}`)?.textContent ?? "");

/** Clicks an element and lets the render it causes commit. */
export const click = (element: Element): Promise<void> => inAct(() => (element instanceof HTMLElement ? element.click() : undefined));

/** Mounts a dock over `records`, waits for its rows and opens it. */
/** `rows` is how many grid rows the records make: an outcome record joins its decision's row. */
export const mountOpen = async (
  records: ReadonlyArray<StoredRecord>,
  options: Parameters<typeof mountDock>[0] = {},
  rows = records.length,
): Promise<MountedDock> => {
  const dock = await inAct(() => mountDock({ source: sourceOf(records), ...options }));
  await inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(rows)));
  await openDock(dock);
  return dock;
};

/** One live guard asking `policy`, in the Allowed state. */
export const guard = (id: string): GateInstance => ({
  id,
  binding: "react",
  kind: "Can",
  policy: GatePolicy.Body({ policy: readPolicy }),
  state: "Allowed",
  decisionId: undefined,
  resource: undefined,
  element: undefined,
});

/**
 * A gate registry that counts its listeners, and can fail on demand.
 *
 * `failReads` makes `instances()` throw and announces it; `mendReads` stops that and announces, `mendReadsQuietly`
 * stops it and tells nobody (a registry that mends without telling anyone). `failSubscribe` makes the next `subscribe`
 * calls throw until `mendSubscribe`. `remove` takes a guard away, as an unmount does.
 */
export const makeGateRegistryDouble = (initial: ReadonlyArray<GateInstance> = []) => {
  const entries = new Map<string, GateInstance>(initial.map((instance) => [instance.id, instance]));
  const live = new Set<() => void>();
  const counts = { subscribed: 0 };
  let snapshot: ReadonlyArray<GateInstance> = [...entries.values()];
  let readFailure: { readonly thrown: unknown } | undefined;
  let subscribeFailure: { readonly thrown: unknown } | undefined;
  const changed = () => {
    snapshot = [...entries.values()];
    for (const listener of live) listener();
  };
  const registry: GateRegistry = {
    instances: () => {
      if (readFailure !== undefined) throw readFailure.thrown;
      return snapshot;
    },
    subscribe: (listener) => {
      counts.subscribed += 1;
      if (subscribeFailure !== undefined) throw subscribeFailure.thrown;
      live.add(listener);
      return () => {
        live.delete(listener);
      };
    },
  };
  return {
    registry,
    add: (instance: GateInstance) => {
      entries.set(instance.id, instance);
      changed();
    },
    remove: (id: string) => {
      if (entries.delete(id)) changed();
    },
    listeners: () => live.size,
    subscriptions: () => counts.subscribed,
    failReads: (thrown: unknown) => {
      readFailure = { thrown };
      changed();
    },
    mendReads: () => {
      readFailure = undefined;
      changed();
    },
    mendReadsQuietly: () => {
      readFailure = undefined;
    },
    failSubscribe: (thrown: unknown) => {
      subscribeFailure = { thrown };
    },
    mendSubscribe: () => {
      subscribeFailure = undefined;
    },
  };
};

/**
 * Records every text the root's alert region holds, in order, with the empty text between two
 * announcements kept, so a region that was set once is one entry and a second set is a second.
 */
export const watchAlert = (dock: MountedDock) => {
  const seen: Array<string> = [];
  let last = "";
  const take = () => {
    const now = alertText(dock);
    if (now === last) return;
    seen.push(now);
    last = now;
  };
  const observer = new MutationObserver(take);
  observer.observe(dock.root, { childList: true, characterData: true, subtree: true });
  return {
    announced: (): ReadonlyArray<string> => {
      take();
      return seen.filter((text) => text !== "");
    },
    stop: () => observer.disconnect(),
  };
};


/**
 * A stream source over a scripted client that counts its connections: a current server sends an empty prelude, then one
 * live frame. `opened` is the urls requested and `closed` the bodies the reader cancelled, which a reader closing its
 * scope does.
 */
export const streaming = () => {
  const frame = Result.getOrElse(
    encodeStoredRecordString(decisionRecord({ evaluationId: "streamed", at: 100 })),
    () => "refused",
  );
  const body = [
    { event: "synced", data: '{"backlog":0}' },
    { event: "message", data: frame },
  ]
    .map((one) => Sse.encoder.write({ _tag: "Event", event: one.event, id: undefined, data: one.data }))
    .join("");
  const counts = { opened: 0, closed: 0 };
  const client = HttpClient.make((request) =>
    Effect.sync(() => {
      counts.opened += 1;
      const stream = new ReadableStream<Uint8Array>({
        start: (controller) => controller.enqueue(new TextEncoder().encode(body)),
        cancel: () => {
          counts.closed += 1;
        },
      });
      return HttpClientResponse.fromWeb(
        request,
        new Response(stream, { status: 200, headers: { "content-type": "text/event-stream" } }),
      );
    }),
  );
  const source = sourceFromStream({ url: "/__decisions", httpClient: Layer.succeed(HttpClient.HttpClient, client) });
  return { counts, source };
};

/** A diagnostics layer counted on acquire and release; its build takes `buildMillis` (none for a synchronous one). */
export const countedLayer = (buildMillis?: number) => {
  const counts = { builds: 0, releases: 0 };
  const layer = Layer.effectDiscard(
    Effect.acquireRelease(
      Effect.andThen(
        buildMillis === undefined ? Effect.void : Effect.sleep(Duration.millis(buildMillis)),
        Effect.sync(() => {
          counts.builds += 1;
        }),
      ),
      () =>
        Effect.sync(() => {
          counts.releases += 1;
        }),
    ),
  );
  return { counts, layer };
};

/**
 * A source that dies on every read, and a collector that throws on every sample, each of which can be told to take 30 ms
 * over it from now on.
 *
 * The old dock remounted a stop's box in the commit that showed the new stop, so a second stop was an element of its own.
 * The island's card is plain text and the one alert region is what announces, and a feed that stops again in the very tick
 * it restarted never lets a commit draw the gap between its two stops. A stop that takes 30 ms to come back is what a
 * real source and a real poll do, and it lets the region be read empty between the two.
 */
export const stopsAgain = () => {
  const state = { slow: false, calls: 0 };
  const dying = Effect.succeed({
    backlog: [decisionRecord({ evaluationId: "a", at: 100 })],
    live: Stream.die(new Error("boom")),
  });
  const source: Source = { read: Effect.suspend(() => (state.slow ? Effect.delay(dying, "30 millis") : dying)) };
  const blow = Effect.sync((): never => {
    throw new Error("the collector blew up");
  });
  const collector: PortCallCollector = {
    layer: Layer.empty,
    snapshot: Effect.suspend(() => {
      state.calls += 1;
      return state.slow ? Effect.delay(blow, "30 millis") : blow;
    }),
  };
  return { state, source, collector };
};

/** The one stop card whose lead is `lead`, once the screen has drawn it: a feed that stops again shows the other's card until then. */
export const cardLed = async (dock: MountedDock, lead: string): Promise<HTMLElement> => {
  await inAct(() => vi.waitFor(() => assert.include(stopCards(dock)[0]?.textContent ?? "", lead)));
  return stopCard(dock);
};

/** The diagnostics card, once the poll has stopped and the Services screen has drawn it. */
export const diagnosticsCard = (dock: MountedDock): Promise<HTMLElement> => cardLed(dock, "Diagnostics stopped.");

export const timelineCard = (dock: MountedDock): Promise<HTMLElement> => cardLed(dock, "Timeline stopped.");

