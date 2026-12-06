/** What both entries share: mount the island on `#app` over the spike's traffic, and expose the harness's handle. */
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import { sourceFromStream } from "@qadi/devtools";
import { mountIsland } from "../../src/Mount.ts";
import type { IslandRenderer } from "../../src/Mount.ts";
import { makeTraffic } from "../harness/traffic.ts";

/** What the harness reaches from the page: the live rate, the C5 source switch, and the mount's own unmount. */
export interface SpikeHandle {
  readonly setRate: (perSecond: number) => void;
  /** Switches the dock to the decision stream at `url`, which the harness answers with a refusal (C5's scenario). */
  readonly switchToStream: (url: string) => void;
  readonly unmount: () => void;
}

/** The records in the backlog: the page's `?backlog=` query, 5,000 when it names none. */
const backlogSize = (): number => {
  const named = Number(new URLSearchParams(location.search).get("backlog"));
  return Number.isInteger(named) && named >= 0 && new URLSearchParams(location.search).has("backlog") ? named : 5000;
};

export const boot = (renderer: IslandRenderer): void => {
  const element = document.getElementById("app");
  if (element === null) throw new Error("spike page has no #app element");
  const traffic = makeTraffic(backlogSize());
  // The timeline holds the backlog and a 10 s run at 500 records per second without evicting.
  const handle = mountIsland(element, { capacity: 12_000, source: traffic.source }, renderer);
  const spike: SpikeHandle = {
    setRate: traffic.setRate,
    switchToStream: (url) =>
      handle.configure({ capacity: 12_000, source: sourceFromStream({ url, httpClient: FetchHttpClient.layer, capacity: 12_000 }) }),
    unmount: handle.unmount,
  };
  Reflect.set(window, "__spike", spike);
};
