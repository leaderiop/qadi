/**
 * The large-feed benchmark: the dock on the plain page measured in Chromium against `feed.criteria.json` (ADR-QD-251).
 *
 * ADR-QD-242's spike harness, rebuilt against the shipped mount. The feed is the preview's real stream (`fixture/Backlog.ts`'
 * `streamBench`, chosen by the `qadi-bench` cookie): a 5,000-record backlog through the wire encoding, `synced`, then live
 * records at 50 or 500 records/s for 10 s, record `i` the same on every run. The live phase starts when the harness posts
 * `/api/__bench-live`, once the backlog is drawn and a row focused, so the run is measured under it on a throttled page too.
 * Each scope gets a fresh page.
 *
 * The measures are the ones ADR-QD-242 defined, taken in the page. One `requestAnimationFrame` sampler records each frame's
 * delta, the `[role="row"]` elements in every open root, and the dock's focused row, beside a `longtask` observer. Keypress to
 * paint runs from an ArrowDown's `keydown` timestamp to the end of the first frame whose focused row differs from the one the
 * key was pressed on, the end of a frame being a `MessageChannel` task posted from its callback. During a rate scope the
 * harness focuses a row 200 rows down from the grid's oldest (past the 42 rows a 500 records/s phase pushes out of the
 * page's 10,000-record log), then writes the grid's `scrollTop` 60 times, 2,000 px further up from the tail each
 * time, 80 ms apart, then presses ArrowDown 60 times, 80 ms apart start to start. Open to interactive runs from the toggle
 * chord's `keydown` to the end of the first frame where the selected tab is focused over 5,042 rows. The heap is Chromium's
 * used JS heap after a forced collection (`HeapProfiler.collectGarbage`, then `Runtime.getHeapUsage`), after the backlog and
 * after the live phase has been drawn whole. A 4x throttle is `Emulation.setCPUThrottlingRate`, set before the page loads.
 *
 * F6 (ADR-QD-252) is its own production scope, `capacity_rate_500`: a 10,000-record backlog fills the page's log, the live phase
 * runs at 500 records/s for 99 s, and the heap is read at 30 s and at 90 s after it starts, each reading two forced collections
 * then `Runtime.getHeapUsage`. Its ratio is written `null` unless the newest drawn row's decision moved on by at least 27,000
 * between the readings, so a window no traffic passed through is a miss, never a flat pass. F7 (ADR-QD-253) runs F6's conditions on a
 * page of its own, `capacity_sampled_rate_500`: the sampling heap profiler starts as the live phase does, and each end of the window is
 * the median of five readings of its live total (two forced collections, then the sum of the profile's sample sizes), 2 s apart.
 *
 * Each build writes `bench/results/<build>.json`, `{ <scope>: { <measure>: value } }` with the scope and measure names of
 * `feed.criteria.json`, which `scripts/bench/criteria.mjs --measures` judges. A press that never painted counts as an infinite
 * latency, so its p95 is written `null` once more than one press in twenty is lost, and the reader prints that as a miss.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { loadavg } from "node:os";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import type { CDPSession, Page } from "@playwright/test";
import { BENCH_COOKIE, FIXTURE_COOKIE, benchValue, fixtureValue } from "../fixture/Backlog.ts";
import { TOGGLE_CHORD, allowProbe, focusedInDock, grid, pill } from "../e2e/dock.ts";
import { rowsFor } from "../e2e/support/Fixture.ts";

/** The inputs every criterion of `feed.criteria.json` names; checked against the file before the first scope runs. */
const INPUTS = {
  backlog: 5_000,
  rates: [50, 500],
  run_seconds: 10,
  scroll_steps: 60,
  scroll_px: 2_000,
  arrow_down_presses: 60,
  press_interval_ms: 80,
  cpu_throttle: [1, 4],
} as const;

/** F6's inputs (ADR-QD-252), checked against its criterion before the first scope runs. */
const CAPACITY_INPUTS = {
  backlog: 10_000,
  rate: 500,
  stream_seconds: 99,
  warmup_seconds: 30,
  window_seconds: 60,
  min_window_decisions: 27_000,
  heap_collections: 2,
  cpu_throttle: 1,
} as const;

/** F7's inputs (ADR-QD-253), checked against its criterion before the first scope runs. */
const SAMPLED_INPUTS = {
  backlog: 10_000,
  rate: 500,
  stream_seconds: 99,
  window_seconds: 60,
  start_readings_seconds: [26, 28, 30, 32, 34],
  end_readings_seconds: [86, 88, 90, 92, 94],
  sampling_interval_bytes: 8_192,
  collections_per_reading: 2,
  min_window_decisions: 27_000,
  cpu_throttle: 1,
} as const;

/** The unit F6's and F7's heap readings are written in. */
const MB = 1_048_576;

/** The seed every scope's records are drawn with. */
const SEED = 7;

/** The page's log capacity (`src/main.ts`): the grid holds at most this many rows, the oldest dropped past it. */
const LOG_CAPACITY = 10_000;

/** How long a press may take to paint before the run ends without it: well past ADR-QD-242's slowest throttled press. */
const PAINT_WAIT_MS = 30_000;

type Build = "production" | "development";
const BUILD: Build = process.env["QADI_BENCH_BUILD"] === "development" ? "development" : "production";

/** A scope of `feed.criteria.json`: open to interactive over the backlog alone, or a run at a rate. */
type Scope =
  | { readonly _tag: "Open"; readonly name: string }
  | { readonly _tag: "Run"; readonly name: string; readonly rate: number; readonly throttle: number; readonly heap: boolean }
  | { readonly _tag: "Capacity"; readonly name: string }
  | { readonly _tag: "Sampled"; readonly name: string };

const SCOPES: Readonly<Record<Build, ReadonlyArray<Scope>>> = {
  production: [
    { _tag: "Open", name: "backlog_5000" },
    { _tag: "Run", name: "rate_50", rate: 50, throttle: 1, heap: false },
    { _tag: "Run", name: "rate_500", rate: 500, throttle: 1, heap: true },
    { _tag: "Run", name: "cpu_4x_rate_50", rate: 50, throttle: 4, heap: false },
    { _tag: "Run", name: "cpu_4x_rate_500", rate: 500, throttle: 4, heap: false },
    { _tag: "Capacity", name: "capacity_rate_500" },
    { _tag: "Sampled", name: "capacity_sampled_rate_500" },
  ],
  development: [
    { _tag: "Open", name: "dev_backlog_5000" },
    { _tag: "Run", name: "dev_rate_50", rate: 50, throttle: 1, heap: false },
    { _tag: "Run", name: "dev_rate_500", rate: 500, throttle: 1, heap: true },
  ],
};

/** What the in-page sampler answers at the end of a run. */
interface Sampled {
  /** The frame deltas of the run, in ms. */
  readonly frames: ReadonlyArray<number>;
  readonly maxRows: number;
  /** Every frame of the run found a grid row focused. */
  readonly focusKept: boolean;
  /** Each press's keypress-to-paint in ms, `null` for a press whose row never changed. */
  readonly presses: ReadonlyArray<number | null>;
  readonly longestTask: number;
}

/** The probe the init script installs in the page. */
interface BenchProbe {
  readonly watchInteractive: (rows: number) => void;
  readonly openToInteractive: () => number | undefined;
  readonly start: () => void;
  readonly stop: () => Sampled;
  readonly unpainted: () => number;
}

declare global {
  interface Window {
    qadiBench?: BenchProbe;
  }
}

/** Installed before the page's own scripts: the chord's keydown, the frame sampler, the press log and the longtask observer. */
const install = (): void => {
  const dockRoot = (): ShadowRoot | null => document.querySelector("#dock-mount > div")?.shadowRoot ?? null;
  const rowElements = (root: Document | ShadowRoot): number => {
    let count = root.querySelectorAll('[role="row"]').length;
    for (const element of root.querySelectorAll("*")) if (element.shadowRoot !== null) count += rowElements(element.shadowRoot);
    return count;
  };
  // A row is named by its record (environment and evaluation id), not by its index, which moves when older rows are evicted.
  const focusedRow = (): string | null => {
    const active = dockRoot()?.activeElement;
    if (active?.getAttribute("role") !== "row") return null;
    return `${active.querySelector(".qd-col-env")?.textContent ?? ""}|${active.querySelector(".qd-col-id")?.textContent ?? ""}`;
  };
  // The end of the current frame: a task posted from its callback runs once the frame has been painted.
  const afterPaint = (done: (end: number) => void): void => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => done(performance.now());
    channel.port2.postMessage(null);
  };

  let chordAt: number | undefined;
  let watchRows: number | undefined;
  let interactiveAt: number | undefined;
  let sampling = false;
  let windowStart = 0;
  let lastFrame: number | undefined;
  let frames: Array<{ at: number; delta: number; rows: number; focused: boolean }> = [];
  let presses: Array<{ at: number; from: string | null; landing: boolean; paintedAt: number | undefined }> = [];
  const longTasks: Array<{ start: number; duration: number }> = [];
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) longTasks.push({ start: entry.startTime, duration: entry.duration });
  }).observe({ type: "longtask", buffered: true });

  addEventListener(
    "keydown",
    (event) => {
      if (chordAt === undefined && event.code === "KeyQ" && event.altKey && event.shiftKey) chordAt = event.timeStamp;
      if (sampling && event.key === "ArrowDown") presses.push({ at: event.timeStamp, from: focusedRow(), landing: false, paintedAt: undefined });
    },
    { capture: true },
  );

  const frame = (now: number): void => {
    if (watchRows !== undefined && chordAt !== undefined) {
      const root = dockRoot();
      const active = root?.activeElement;
      const rows = root?.querySelector('[role="grid"]')?.getAttribute("aria-rowcount");
      if (active?.getAttribute("role") === "tab" && active.getAttribute("aria-selected") === "true" && rows === String(watchRows + 1)) {
        watchRows = undefined;
        afterPaint((end) => {
          interactiveAt = end;
        });
      }
    }
    if (sampling) {
      const row = focusedRow();
      frames.push({ at: now, delta: lastFrame === undefined ? Number.NaN : now - lastFrame, rows: rowElements(document), focused: row !== null });
      lastFrame = now;
      const landed = presses.filter((press) => !press.landing && row !== null && press.from !== row);
      if (landed.length > 0) {
        for (const press of landed) press.landing = true;
        afterPaint((end) => {
          for (const press of landed) press.paintedAt = end;
        });
      }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  window.qadiBench = {
    watchInteractive: (rows) => {
      watchRows = rows;
    },
    openToInteractive: () => (chordAt === undefined || interactiveAt === undefined ? undefined : interactiveAt - chordAt),
    start: () => {
      sampling = true;
      windowStart = performance.now();
      lastFrame = undefined;
      frames = [];
      presses = [];
    },
    stop: () => {
      sampling = false;
      // The run ends at the last press or the last paint, whichever is later; the wait for a press that never paints is not part of it.
      const runEnd = presses.reduce((last, press) => Math.max(last, press.at, press.paintedAt ?? 0), windowStart);
      const run = frames.filter((frame) => frame.at <= runEnd);
      const longest = longTasks
        .filter((task) => task.start + task.duration > windowStart && task.start < runEnd)
        .reduce((most, task) => Math.max(most, task.duration), 0);
      return {
        frames: run.flatMap((frame) => (Number.isNaN(frame.delta) ? [] : [frame.delta])),
        maxRows: run.reduce((most, frame) => Math.max(most, frame.rows), 0),
        focusKept: run.every((frame) => frame.focused),
        presses: presses.map((press) => (press.paintedAt === undefined ? null : press.paintedAt - press.at)),
        longestTask: longest,
      };
    },
    unpainted: () => presses.filter((press) => press.paintedAt === undefined).length,
  };
};

/** The 95th percentile by nearest rank; `null` when it falls on a press that never painted. */
const p95 = (values: ReadonlyArray<number | null>): number | null => {
  const sorted = values.map((value) => value ?? Number.POSITIVE_INFINITY).toSorted((a, b) => a - b);
  const at = sorted[Math.max(0, Math.ceil(0.95 * sorted.length) - 1)];
  return at === undefined || !Number.isFinite(at) ? null : at;
};

/** The used JS heap after `collections` forced collections: one for F3, two for F6 (ADR-QD-252 section c). */
const usedHeap = async (cdp: CDPSession, collections = 1): Promise<number> => {
  for (let collection = 0; collection < collections; collection += 1) await cdp.send("HeapProfiler.collectGarbage");
  return (await cdp.send("Runtime.getHeapUsage")).usedSize;
};

/** The decision number (`doc-<i>`) of the newest row the grid has drawn, the one with the highest row index. */
const newestDecision = (page: Page): Promise<number | undefined> =>
  grid(page).evaluate((element) => {
    let newest: { index: number; decision: number | undefined } = { index: -1, decision: undefined };
    for (const row of element.querySelectorAll('[role="row"][aria-rowindex]')) {
      const index = Number(row.getAttribute("aria-rowindex"));
      const match = /doc-(\d+)/.exec(row.querySelector(".qd-col-resource")?.textContent ?? "");
      if (index > newest.index && match !== null) newest = { index, decision: Number(match[1]) };
    }
    return newest.decision;
  });

/** The inputs F6 and F7 share: the feed that fills the log, and the page's throttle. */
interface CapacityFeed {
  readonly backlog: number;
  readonly rate: number;
  readonly stream_seconds: number;
  readonly cpu_throttle: number;
}

/**
 * Loads the page on a feed that fills the log, opens the dock and waits for the full log; `beforeLive` runs just before the live
 * phase is started. Answers the session and a wait until `seconds` after the live phase started.
 */
const atCapacity = async (
  page: Page,
  inputs: CapacityFeed,
  beforeLive: (cdp: CDPSession) => Promise<void>,
): Promise<{ readonly cdp: CDPSession; readonly until: (seconds: number) => Promise<void> }> => {
  const feed = { backlog: inputs.backlog, rate: inputs.rate, seconds: inputs.stream_seconds, seed: SEED };
  const cdp = await load(page, { name: BENCH_COOKIE, value: benchValue(feed) }, inputs.cpu_throttle);
  await openByChord(page);
  // The log is full: the backlog and the page's own records are past its capacity. No row is focused, so the grid follows the tail.
  await rowsAtLeast(page, LOG_CAPACITY, 120_000);
  await beforeLive(cdp);
  expect((await page.request.post("/api/__bench-live")).status(), "the feed's live phase starts").toBe(204);
  const liveAt = performance.now();
  return { cdp, until: (seconds) => sleep(Math.max(0, liveAt + seconds * 1_000 - performance.now())) };
};

/** The decisions that passed between two readings of the newest drawn row, when both found one. */
const decisionsPassed = (start: number | undefined, end: number | undefined): number | undefined =>
  start === undefined || end === undefined ? undefined : end - start;

/** F6: the heap over a window of live traffic past a full, turned-over log (ADR-QD-252). */
const measureCapacity = async (page: Page): Promise<Record<string, number | null>> => {
  const inputs = CAPACITY_INPUTS;
  const { cdp, until } = await atCapacity(page, inputs, async () => {});
  await until(inputs.warmup_seconds);
  const startDecision = await newestDecision(page);
  const start = await usedHeap(cdp, inputs.heap_collections);
  await until(inputs.warmup_seconds + inputs.window_seconds);
  const endDecision = await newestDecision(page);
  const end = await usedHeap(cdp, inputs.heap_collections);
  const passed = decisionsPassed(startDecision, endDecision);
  console.log(`${BUILD} capacity_rate_500: newest decision ${String(startDecision)} -> ${String(endDecision)}, ${String(passed)} passed`);
  const carried = passed !== undefined && passed >= inputs.min_window_decisions;
  return {
    heap_window_ratio: carried ? end / start : null,
    heap_window_start_mb: start / MB,
    heap_window_end_mb: end / MB,
  };
};

/** The sampling heap profiler's live total: two forced collections, then the sum of the sizes of the samples still alive. */
const liveTotal = async (cdp: CDPSession, collections: number): Promise<number> => {
  for (let collection = 0; collection < collections; collection += 1) await cdp.send("HeapProfiler.collectGarbage");
  const { profile } = await cdp.send("HeapProfiler.getSamplingProfile");
  return profile.samples.reduce((sum, sample) => sum + sample.size, 0);
};

/** The middle value of an odd number of readings. */
const median = (values: ReadonlyArray<number>): number => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? Number.NaN;

/** F7: the live total over F6's window, the median of five readings at each end (ADR-QD-253). */
const measureSampled = async (page: Page): Promise<Record<string, number | null>> => {
  const inputs = SAMPLED_INPUTS;
  const { cdp, until } = await atCapacity(page, inputs, async (session) => {
    await session.send("HeapProfiler.enable");
    await session.send("HeapProfiler.startSampling", { samplingInterval: inputs.sampling_interval_bytes });
  });
  // Five readings at the given seconds; the newest drawn decision is read with the third, the window's centre.
  const readings = async (seconds: ReadonlyArray<number>): Promise<{ readonly totals: ReadonlyArray<number>; readonly decision: number | undefined }> => {
    const totals: Array<number> = [];
    let decision: number | undefined;
    for (const [index, second] of seconds.entries()) {
      await until(second);
      if (index === 2) decision = await newestDecision(page);
      totals.push(await liveTotal(cdp, inputs.collections_per_reading));
    }
    return { totals, decision };
  };
  const start = await readings(inputs.start_readings_seconds);
  const end = await readings(inputs.end_readings_seconds);
  const passed = decisionsPassed(start.decision, end.decision);
  const show = (totals: ReadonlyArray<number>): string => totals.map((total) => (total / MB).toFixed(2)).join(" ");
  console.log(`${BUILD} capacity_sampled_rate_500: live totals MB start ${show(start.totals)}, end ${show(end.totals)}`);
  console.log(`${BUILD} capacity_sampled_rate_500: newest decision ${String(start.decision)} -> ${String(end.decision)}, ${String(passed)} passed`);
  const carried = passed !== undefined && passed >= inputs.min_window_decisions;
  const startMedian = median(start.totals);
  const endMedian = median(end.totals);
  return {
    live_total_ratio: carried ? endMedian / startMedian : null,
    live_total_start_mb: startMedian / MB,
    live_total_end_mb: endMedian / MB,
  };
};

/** Loads the page with the probe installed, under the scope's cookies and throttle. */
const load = async (page: Page, cookie: { readonly name: string; readonly value: string }, throttle: number): Promise<CDPSession> => {
  await allowProbe(page);
  await page.context().addCookies([{ ...cookie, domain: "127.0.0.1", path: "/" }]);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
  await page.addInitScript(install);
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => window.qadiBench !== undefined), { message: "the bench probe is installed" }).toBe(true);
  // The development build's eager mount draws the pill at load; the chord is heard once it is there.
  if (BUILD === "development") await expect(pill(page)).toBeVisible();
  return cdp;
};

/** The grid shows at least `rows` records. */
const rowsAtLeast = async (page: Page, rows: number, timeout: number): Promise<void> => {
  await expect
    .poll(async () => Number(await grid(page).getAttribute("aria-rowcount")), { timeout, message: `the grid shows ${String(rows)} records` })
    .toBeGreaterThanOrEqual(rows + 1);
};

/** Opens the dock by the chord: focus on the selected tab. */
const openByChord = async (page: Page): Promise<void> => {
  await page.keyboard.press(TOGGLE_CHORD);
  await expect.poll(() => focusedInDock(page), { timeout: 60_000 }).toMatchObject({ role: "tab", selected: "true" });
};

/** The row the presses start from: far enough from the oldest that the log's capacity never evicts it during a run. */
const START_ROW = 200;

/** From the selected tab, Tab to the grid's row, Control+Home to its oldest row, then PageDown to {@link START_ROW} or past it. */
const focusOldestRow = async (page: Page): Promise<void> => {
  for (let presses = 1; (await focusedInDock(page))?.role !== "row"; presses += 1) {
    expect(presses, "a grid row is reached within 30 presses of Tab").toBeLessThanOrEqual(30);
    await page.keyboard.press("Tab");
  }
  await page.keyboard.press("Control+Home");
  await expect.poll(async () => (await focusedInDock(page))?.rowindex).toBe("2");
  for (let presses = 1; Number((await focusedInDock(page))?.rowindex) < START_ROW; presses += 1) {
    expect(presses, `row ${String(START_ROW)} is reached within 100 presses of PageDown`).toBeLessThanOrEqual(100);
    const at = (await focusedInDock(page))?.rowindex;
    await page.keyboard.press("PageDown");
    await expect.poll(async () => (await focusedInDock(page))?.rowindex, { message: "PageDown moves the row" }).not.toBe(at);
  }
};

const results: Record<string, Record<string, number | boolean | null>> = {};

test.beforeAll(() => {
  const criteria: unknown = JSON.parse(readFileSync(fileURLToPath(new URL("./feed.criteria.json", import.meta.url)), "utf8"));
  expect(criteria, "every criterion of feed.criteria.json names the harness's inputs").toMatchObject({
    criteria: [
      ...Array.from({ length: 5 }, () => ({ inputs: INPUTS })),
      { id: "F6", inputs: CAPACITY_INPUTS },
      { id: "F7", inputs: SAMPLED_INPUTS },
    ],
  });
});

test.afterAll(() => {
  const dir = fileURLToPath(new URL("./results/", import.meta.url));
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}${BUILD}.json`, `${JSON.stringify(results, null, 2)}\n`);
});

for (const scope of SCOPES[BUILD]) {
  test(scope.name, async ({ page }) => {
    console.log(`${BUILD} ${scope.name}: load average ${loadavg().map((load) => load.toFixed(2)).join(" ")}`);
    if (scope._tag === "Open") {
      await load(page, { name: FIXTURE_COOKIE, value: fixtureValue({ ns: "bench", backlog: INPUTS.backlog, seed: SEED }) }, 1);
      await page.evaluate((rows) => window.qadiBench?.watchInteractive(rows), rowsFor(INPUTS.backlog));
      await openByChord(page);
      await rowsAtLeast(page, rowsFor(INPUTS.backlog), 60_000);
      const openToInteractive = (): Promise<number | undefined> => page.evaluate(() => window.qadiBench?.openToInteractive());
      await expect.poll(openToInteractive, { timeout: 60_000, message: "the selected tab is focused over the backlog" }).toBeDefined();
      results[scope.name] = { open_to_interactive_ms: (await openToInteractive()) ?? null };
      return;
    }
    if (scope._tag === "Capacity") {
      results[scope.name] = await measureCapacity(page);
      return;
    }
    if (scope._tag === "Sampled") {
      results[scope.name] = await measureSampled(page);
      return;
    }
    const feed = { backlog: INPUTS.backlog, rate: scope.rate, seconds: INPUTS.run_seconds, seed: SEED };
    const cdp = await load(page, { name: BENCH_COOKIE, value: benchValue(feed) }, scope.throttle);
    await openByChord(page);
    await rowsAtLeast(page, rowsFor(INPUTS.backlog), 120_000);
    const heapAfterBacklog = scope.heap ? await usedHeap(cdp) : undefined;
    await focusOldestRow(page);

    // The live phase starts now, so the run is measured under it.
    expect((await page.request.post("/api/__bench-live")).status(), "the feed's live phase starts").toBe(204);
    await page.evaluate(() => window.qadiBench?.start());
    await grid(page).evaluate(
      async (element, { steps, px, interval }) => {
        for (let step = 1; step <= steps; step += 1) {
          element.scrollTop = element.scrollHeight - element.clientHeight - px * step;
          await new Promise((resolve) => setTimeout(resolve, interval));
        }
      },
      { steps: INPUTS.scroll_steps, px: INPUTS.scroll_px, interval: INPUTS.press_interval_ms },
    );
    const pressesFrom = await page.evaluate(() => performance.now());
    for (let press = 1; press <= INPUTS.arrow_down_presses; press += 1) {
      await page.keyboard.press("ArrowDown");
      // The next press starts 80 ms after this one started, by the page's clock.
      await page.evaluate(async (until) => {
        const wait = until - performance.now();
        if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
      }, pressesFrom + INPUTS.press_interval_ms * press);
    }
    // The run ends when every press has painted, or when the slowest has had its time.
    await page.evaluate((limit) => {
      const deadline = performance.now() + limit;
      return new Promise<void>((resolve) => {
        const check = (): void => {
          if ((window.qadiBench?.unpainted() ?? 0) === 0 || performance.now() > deadline) resolve();
          else setTimeout(check, 50);
        };
        check();
      });
    }, PAINT_WAIT_MS);
    const sampled = await page.evaluate(() => window.qadiBench?.stop());
    if (sampled === undefined) throw new Error("the bench probe is not installed");

    const measures: Record<string, number | boolean | null> = {
      frame_p95_ms: p95(sampled.frames),
      keypress_to_paint_p95_ms: p95(sampled.presses),
      longest_task_ms: sampled.longestTask,
      max_row_elements: sampled.maxRows,
      focus_kept: sampled.focusKept,
      presses_painted: sampled.presses.filter((latency) => latency !== null).length,
    };
    if (heapAfterBacklog !== undefined) {
      // The live phase drawn whole: every live record in the grid, up to the log's capacity.
      await rowsAtLeast(page, Math.min(rowsFor(INPUTS.backlog + scope.rate * INPUTS.run_seconds), LOG_CAPACITY), 120_000);
      measures["heap_growth_ratio"] = (await usedHeap(cdp)) / heapAfterBacklog;
    }
    results[scope.name] = measures;
  });
}
