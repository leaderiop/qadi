/**
 * C1: interactive at 50 and 500 records/s over a 5,000-record backlog, 10 s per rate.
 *
 * During the run the harness makes 60 forced scroll steps of 2,000 px (up from the tail) and then 60
 * ArrowDown presses on a focused grid row, 80 ms apart, while an in-page `requestAnimationFrame` loop samples
 * every frame (`inpage.ts`'s `startSampler`). The first frame delta is dropped: it spans the sampler's
 * install, not a frame. The same function runs under a 4x CPU throttle for the recorded, unjudged run.
 */
import type { Page } from "@playwright/test";
import { installHelpers, startSampler } from "./inpage.ts";
import { loadCandidate, openDock, p95, ROWS } from "./load.ts";

export interface C1Measures {
  readonly frame_p95_ms: number | undefined;
  readonly keypress_to_paint_p95_ms: number | undefined;
  readonly long_task_max_ms: number;
  readonly row_elements_max: number;
  readonly focus_kept: boolean;
}

export interface C1Run {
  readonly measures: C1Measures;
  readonly raw: Record<string, unknown>;
}

const RUN_MILLIS = 10_000;
const STEPS = 60;
const SPACING_MILLIS = 80;

export const runC1 = async (page: Page, bundleName: string, rate: number, throttle: boolean): Promise<C1Run> => {
  const errors = await loadCandidate(page, bundleName, "?backlog=5000");
  await page.evaluate(installHelpers);
  await openDock(page);
  if (throttle) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }
  await page.evaluate(startSampler);
  const started = Date.now();
  await page.evaluate((perSecond) => window.__spike.setRate(perSecond), rate);

  for (let step = 0; step < STEPS; step += 1) {
    await page.evaluate(() => {
      const scroller = window.__h.scroller();
      if (scroller !== null) scroller.scrollTop -= 2000;
    });
    await page.waitForTimeout(SPACING_MILLIS);
  }

  await page.locator(ROWS).nth(3).focus();
  const from = await page.evaluate(() => window.__h.active()?.index ?? null);
  await page.evaluate(() => {
    window.__c1.armedAt = window.__c1.frames.length;
  });
  for (let press = 0; press < STEPS; press += 1) {
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(SPACING_MILLIS);
  }
  const to = await page.evaluate(() => window.__h.active()?.index ?? null);

  const remaining = RUN_MILLIS - (Date.now() - started);
  if (remaining > 0) await page.waitForTimeout(remaining);
  const sampled = await page.evaluate(() => {
    const state = window.__c1;
    state.running = false;
    window.__spike.setRate(0);
    return { frames: state.frames, rows: state.rows, focused: state.focused, longTasks: state.longTasks, presses: state.presses, armedAt: state.armedAt };
  });

  const frames = sampled.frames.slice(1);
  const sortedFrames = [...frames].sort((a, b) => a - b);
  return {
    measures: {
      frame_p95_ms: p95(frames),
      keypress_to_paint_p95_ms: p95(sampled.presses),
      long_task_max_ms: Math.max(0, ...sampled.longTasks),
      row_elements_max: Math.max(0, ...sampled.rows),
      focus_kept: sampled.armedAt >= 0 && sampled.focused.slice(sampled.armedAt).every((index) => index >= 0),
    },
    raw: {
      rate,
      throttle,
      run_millis: Date.now() - started,
      frames: frames.length,
      frame_p50_ms: sortedFrames[Math.floor(sortedFrames.length / 2)],
      frame_max_ms: sortedFrames.at(-1),
      presses_measured: sampled.presses.length,
      long_tasks: sampled.longTasks.length,
      focus_from_index: from,
      focus_to_index: to,
      page_errors: errors,
    },
  };
};
