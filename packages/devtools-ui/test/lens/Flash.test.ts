/**
 * The flash on a re-decision (DVISL-07, ADR-QD-243): a gate whose decision id changes pulses for
 * 600 ms, driven by the fiber's `Clock` and never by `animationend`, restarted by a second
 * re-decision, and never announced.
 *
 * Time is `TestClock`, so 599 ms and 600 ms are different readings. The rules that draw the pulse
 * are the stylesheet's and are read through `declarationsOf`; the computed animation in a real
 * browser is plan 28's Chromium check.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as TestClock from "effect/testing/TestClock";
import { makeAnnouncer } from "../../src/state/Announcer.ts";
import { FLASH_MS, expire, startFlashes } from "../../src/lens/Flash.ts";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import { boxOfGate, drivenLens } from "../support/lensPage.ts";

const flashingIds = (flashing: { readonly getSnapshot: () => ReadonlySet<string> }): ReadonlyArray<string> => [
  ...flashing.getSnapshot(),
];

describe("the flash state (pure)", () => {
  it("is 600 ms", () => {
    assert.strictEqual(FLASH_MS, 600);
  });

  it("startFlashes expires a gate 600 ms after now, and restarts one that is already flashing", () => {
    const first = startFlashes(new Map(), ["g"], 1000);
    assert.deepStrictEqual([...first], [["g", 1600]]);
    const again = startFlashes(first, ["g", "h"], 1300);
    assert.deepStrictEqual(
      [...again].sort(),
      [
        ["g", 1900],
        ["h", 1900],
      ],
    );
    assert.deepStrictEqual([...first], [["g", 1600]], "the earlier state is not changed");
  });

  it("expire drops a gate at its expiry and not before, and answers the same state when none is due", () => {
    const state = new Map([
      ["g", 1600],
      ["h", 1900],
    ]);
    assert.strictEqual(expire(state, 1599), state);
    assert.deepStrictEqual([...expire(state, 1600)], [["h", 1900]]);
    assert.strictEqual(expire(new Map(), 5000).size, 0);
  });
});

describe("a re-decision flashes the gate for 600 ms of the island's Clock (DVISL-07, ADR-QD-243)", () => {
  it.effect("flashes from the re-decision until 599 ms and not at 600 ms", () =>
    Effect.gen(function* () {
      const { page, lens } = yield* drivenLens;
      // The fiber has run and parked, as it has by the time any real gate is re-decided.
      yield* Effect.yieldNow;
      const gate = page.register("g", undefined, { decisionId: "e-1" });
      assert.deepStrictEqual(flashingIds(lens.flashing), [], "a first decision flashes nothing");

      gate.handle.update("Allowed", "e-2");
      assert.deepStrictEqual(flashingIds(lens.flashing), ["g"]);
      yield* TestClock.adjust("599 millis");
      assert.deepStrictEqual(flashingIds(lens.flashing), ["g"]);
      yield* TestClock.adjust("1 millis");
      assert.deepStrictEqual(flashingIds(lens.flashing), []);
    }),
  );

  it.effect("a re-decision while flashing restarts the 600 ms, so it stays until 900 ms, and waking at 600 ms publishes nothing", () =>
    Effect.gen(function* () {
      const { page, lens } = yield* drivenLens;
      yield* Effect.yieldNow;
      let published = 0;
      lens.flashing.subscribe(() => {
        published += 1;
      });
      const gate = page.register("g", undefined, { decisionId: "e-1" });
      gate.handle.update("Allowed", "e-2");
      yield* TestClock.adjust("300 millis");
      gate.handle.update("Allowed", "e-3");
      assert.strictEqual(published, 2, "one publish per start");

      yield* TestClock.adjust("300 millis");
      assert.strictEqual(published, 2, "the fiber woke at 600 ms, found nothing due and published nothing");
      yield* TestClock.adjust("299 millis");
      assert.deepStrictEqual(flashingIds(lens.flashing), ["g"], "899 ms");
      yield* TestClock.adjust("1 millis");
      assert.deepStrictEqual(flashingIds(lens.flashing), [], "900 ms");
      assert.strictEqual(published, 3);
    }),
  );

  it.effect("a same-verdict re-decision flashes, and a snapshot repeating the same evaluation id flashes nothing", () =>
    Effect.gen(function* () {
      const { page, lens } = yield* drivenLens;
      const gate = page.register("g", undefined, { decisionId: "e-1" });
      const other = page.register("h", undefined, { decisionId: "h-1" });
      gate.handle.update("Allowed", "e-2");
      yield* TestClock.adjust("600 millis");
      assert.deepStrictEqual(flashingIds(lens.flashing), []);

      // Another gate moving publishes a new snapshot in which g repeats e-2.
      other.handle.update("Denied", "h-1");
      assert.deepStrictEqual(flashingIds(lens.flashing), []);
      gate.handle.update("Allowed", "e-2");
      assert.deepStrictEqual(flashingIds(lens.flashing), []);
    }),
  );

  it.effect("two gates flash on their own clocks, and one's expiry leaves the other flashing", () =>
    Effect.gen(function* () {
      const { page, lens } = yield* drivenLens;
      yield* Effect.yieldNow;
      const first = page.register("g", undefined, { decisionId: "e-1" });
      const second = page.register("h", undefined, { decisionId: "h-1" });
      first.handle.update("Allowed", "e-2");
      yield* TestClock.adjust("200 millis");
      second.handle.update("Allowed", "h-2");

      yield* TestClock.adjust("400 millis");
      assert.deepStrictEqual(flashingIds(lens.flashing), ["h"], "g expired at 600, h flashes until 800");
      yield* TestClock.adjust("200 millis");
      assert.deepStrictEqual(flashingIds(lens.flashing), []);
    }),
  );

  it.effect("when a restart leaves nothing due, the fiber sleeps on to the earliest end and not the latest", () =>
    Effect.gen(function* () {
      const { page, lens } = yield* drivenLens;
      yield* Effect.yieldNow;
      const first = page.register("g", undefined, { decisionId: "e-1" });
      const second = page.register("h", undefined, { decisionId: "h-1" });
      first.handle.update("Allowed", "e-2");
      yield* TestClock.adjust("100 millis");
      second.handle.update("Allowed", "h-2");
      yield* TestClock.adjust("200 millis");
      first.handle.update("Allowed", "e-3");

      // g now ends at 900 and h at 700; the fiber, asleep until 600, wakes with nothing due.
      yield* TestClock.adjust("300 millis");
      assert.deepStrictEqual([...flashingIds(lens.flashing)].sort(), ["g", "h"], "600 ms");
      yield* TestClock.adjust("99 millis");
      assert.deepStrictEqual([...flashingIds(lens.flashing)].sort(), ["g", "h"], "699 ms");
      yield* TestClock.adjust("1 millis");
      assert.deepStrictEqual(flashingIds(lens.flashing), ["g"], "700 ms");
    }),
  );

  it.effect("a flashing gate's box carries the flash class and loses it at expiry", () =>
    Effect.gen(function* () {
      const { page, lens } = yield* drivenLens;
      const marker = document.createElement("span");
      document.body.appendChild(marker);
      const gate = page.register("g", marker, { decisionId: "e-1" });
      lens.toggle();
      assert.isFalse(boxOfGate("g")?.classList.contains("qd-lens-box--flash"));

      gate.handle.update("Allowed", "e-2");
      assert.isTrue(boxOfGate("g")?.classList.contains("qd-lens-box--flash"));
      yield* TestClock.adjust("599 millis");
      assert.isTrue(boxOfGate("g")?.classList.contains("qd-lens-box--flash"));
      yield* TestClock.adjust("1 millis");
      assert.isFalse(boxOfGate("g")?.classList.contains("qd-lens-box--flash"));
    }),
  );

  it.effect("never announces: the polite and alert regions stay empty past the throttle", () =>
    Effect.gen(function* () {
      const { page, model } = yield* drivenLens;
      const announcer = yield* makeAnnouncer(model);
      yield* Effect.yieldNow;
      const gate = page.register("g", undefined, { decisionId: "e-1" });
      const before = { polite: announcer.polite.getSnapshot(), alert: announcer.alert.getSnapshot() };

      gate.handle.update("Allowed", "e-2");
      yield* TestClock.adjust("3 seconds");

      assert.strictEqual(announcer.polite.getSnapshot(), "");
      assert.strictEqual(announcer.alert.getSnapshot(), "");
      assert.deepStrictEqual({ polite: announcer.polite.getSnapshot(), alert: announcer.alert.getSnapshot() }, before);
    }),
  );
});

describe("the flash rules in ISLAND_CSS (DVISL-07, ADR-QD-242)", () => {
  const flash = ".qd-lens-box--flash";

  it("with no reduced-motion preference it is a 600 ms ease-out pulse of a box-shadow ring in the verdict colour", () => {
    const declared = declarationsOf(ISLAND_CSS, flash, { media: "(prefers-reduced-motion: no-preference)" });
    assert.match(declared.get("animation") ?? "", /\b600ms ease-out\b/);
    const name = (declared.get("animation") ?? "").split(" ")[0] ?? "";
    assert.match(name, /^qd-lens-/);
    const keyframes = ISLAND_CSS.match(new RegExp(`@keyframes ${name} \\{[^]*?\\} \\}`));
    assert.isNotNull(keyframes);
    assert.include(keyframes?.[0] ?? "", "box-shadow: 0 0 0 0 var(--qd-verdict)");
    assert.include(keyframes?.[0] ?? "", "box-shadow: 0 0 0 8px transparent");
  });

  it("under reduce it holds no animation, a 24% fill of the verdict colour and an outline 1px thicker", () => {
    const declared = declarationsOf(ISLAND_CSS, flash, { media: "(prefers-reduced-motion: reduce)" });
    assert.isFalse(declared.has("animation"));
    assert.strictEqual(declared.get("background"), "color-mix(in srgb, var(--qd-verdict) 24%, transparent)");
    assert.strictEqual(declared.get("outline-width"), "3px");
    assert.strictEqual(
      declarationsOf(ISLAND_CSS, ".qd-lens-box--failed.qd-lens-box--flash", { media: "(prefers-reduced-motion: reduce)" }).get(
        "outline-width",
      ),
      "4px",
    );
  });

  it("the flash class is not declared outside a motion preference, so no browser animates it unasked", () => {
    assert.strictEqual(declarationsOf(ISLAND_CSS, flash).size, 0);
  });
});
