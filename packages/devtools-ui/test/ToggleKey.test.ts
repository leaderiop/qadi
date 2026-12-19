import { describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { expect } from "vitest";
import type { ToggleKey } from "../src/Options.ts";
import { isEditableTarget, matchesToggleKey, toggleListener } from "../src/ToggleKey.ts";

const ALT_SHIFT_Q: ToggleKey = { code: "KeyQ", alt: true, shift: true };

const chord = (init: KeyboardEventInit): KeyboardEvent =>
  new KeyboardEvent("keydown", { bubbles: true, composed: true, cancelable: true, ...init });

const press = (target: EventTarget, init: KeyboardEventInit = { code: "KeyQ", altKey: true, shiftKey: true }): KeyboardEvent => {
  const event = chord(init);
  target.dispatchEvent(event);
  return event;
};

describe("matchesToggleKey (DVISL-02, ADR-QD-242)", () => {
  it("matches the code with exactly the key's modifiers", () => {
    expect(matchesToggleKey({ code: "KeyQ", altKey: true, shiftKey: true, ctrlKey: false, metaKey: false }, ALT_SHIFT_Q)).toBe(true);
  });

  it("refuses an extra modifier, a missing one and another code", () => {
    const base = { code: "KeyQ", altKey: true, shiftKey: true, ctrlKey: false, metaKey: false };

    expect(matchesToggleKey({ ...base, ctrlKey: true }, ALT_SHIFT_Q)).toBe(false);
    expect(matchesToggleKey({ ...base, metaKey: true }, ALT_SHIFT_Q)).toBe(false);
    expect(matchesToggleKey({ ...base, altKey: false }, ALT_SHIFT_Q)).toBe(false);
    expect(matchesToggleKey({ ...base, shiftKey: false }, ALT_SHIFT_Q)).toBe(false);
    expect(matchesToggleKey({ ...base, code: "KeyW" }, ALT_SHIFT_Q)).toBe(false);
  });

  it("treats an absent modifier as false and matches a ctrl and meta chord", () => {
    const key: ToggleKey = { code: "KeyD", ctrl: true, meta: true };

    expect(matchesToggleKey({ code: "KeyD", altKey: false, shiftKey: false, ctrlKey: true, metaKey: true }, key)).toBe(true);
    expect(matchesToggleKey({ code: "KeyD", altKey: false, shiftKey: false, ctrlKey: true, metaKey: false }, key)).toBe(false);
  });

  it("never reads the typed character", () => {
    const event = { code: "KeyQ", altKey: true, shiftKey: true, ctrlKey: false, metaKey: false };
    Object.defineProperty(event, "key", {
      get: () => {
        throw new Error("the typed character was read");
      },
    });

    expect(matchesToggleKey(event, ALT_SHIFT_Q)).toBe(true);
  });
});

describe("isEditableTarget (DVISL-02, ADR-QD-242)", () => {
  it("is true for input, textarea, select and a contenteditable element", () => {
    for (const name of ["input", "textarea", "select"]) expect(isEditableTarget(document.createElement(name)), name).toBe(true);
    const editable = document.createElement("div");
    editable.contentEditable = "true";
    document.body.appendChild(editable);

    expect(isEditableTarget(editable)).toBe(true);
    editable.remove();
  });

  it("is false for other elements, the window, a missing target and a name inherited from Object.prototype", () => {
    expect(isEditableTarget(document.createElement("div"))).toBe(false);
    expect(isEditableTarget(document.createElement("button"))).toBe(false);
    expect(isEditableTarget(window)).toBe(false);
    expect(isEditableTarget(undefined)).toBe(false);
    expect(isEditableTarget(Object.assign(new EventTarget(), { localName: "constructor" }))).toBe(false);
  });
});

describe("toggleListener (DVISL-02, ADR-QD-242)", () => {
  it.effect("toggles on the chord and prevents the default only for it", () =>
    Effect.gen(function* () {
      let toggles = 0;
      yield* toggleListener(() => void (toggles += 1), ALT_SHIFT_Q);

      const matched = press(document.body);
      const other = press(document.body, { code: "KeyW", altKey: true, shiftKey: true });
      const plain = press(document.body, { code: "KeyQ" });

      expect(toggles).toBe(1);
      expect(matched.defaultPrevented).toBe(true);
      expect(other.defaultPrevented).toBe(false);
      expect(plain.defaultPrevented).toBe(false);
    }).pipe(Effect.scoped),
  );

  it.effect("ignores the chord typed into an input, a textarea, a select or an editable element", () =>
    Effect.gen(function* () {
      let toggles = 0;
      yield* toggleListener(() => void (toggles += 1), ALT_SHIFT_Q);
      const editable = document.createElement("div");
      editable.contentEditable = "true";
      const fields = [document.createElement("input"), document.createElement("textarea"), document.createElement("select"), editable];
      for (const field of fields) document.body.appendChild(field);

      for (const field of fields) expect(press(field).defaultPrevented).toBe(false);

      expect(toggles).toBe(0);
      for (const field of fields) field.remove();
    }).pipe(Effect.scoped),
  );

  it.effect("ignores the chord typed into an input inside an open shadow root, and toggles from a button inside one", () =>
    Effect.gen(function* () {
      let toggles = 0;
      yield* toggleListener(() => void (toggles += 1), ALT_SHIFT_Q);
      const host = document.createElement("div");
      document.body.appendChild(host);
      const root = host.attachShadow({ mode: "open" });
      const input = document.createElement("input");
      const button = document.createElement("button");
      root.append(input, button);

      press(input);
      expect(toggles).toBe(0);
      press(button);
      expect(toggles).toBe(1);

      host.remove();
    }).pipe(Effect.scoped),
  );

  it.effect("still toggles when the target's own handler stops propagation in the bubble phase", () =>
    Effect.gen(function* () {
      let toggles = 0;
      yield* toggleListener(() => void (toggles += 1), ALT_SHIFT_Q);
      const target = document.createElement("div");
      target.addEventListener("keydown", (event) => event.stopPropagation());
      document.body.appendChild(target);

      press(target);

      expect(toggles).toBe(1);
      target.remove();
    }).pipe(Effect.scoped),
  );

  it.effect("toggles nothing once the scope is closed", () =>
    Effect.gen(function* () {
      let toggles = 0;
      yield* Effect.scoped(toggleListener(() => void (toggles += 1), ALT_SHIFT_Q));

      const event = press(document.body);

      expect(toggles).toBe(0);
      expect(event.defaultPrevented).toBe(false);
    }),
  );
});
