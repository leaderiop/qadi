/**
 * The Guards panel's second view: who is asking, and where they are.
 *
 * Ported from `@qadi/devtools`'s `QuestionsPanel.gates.test.tsx`, split from `QuestionsPanel.test.ts`, which covers what
 * has been *asked*. These two views are the whole point of the increment and are deliberately tested apart, because the
 * failure worth catching is one silently replacing the other.
 *
 * happy-dom performs no layout and no hit testing, so the pick interaction is driven by stubbing `elementsFromPoint`,
 * the seam the lens hit-tests through. What is asserted is which instance a point resolves to and what the panel then
 * does, never a measured pixel.
 *
 * Owner row 2 mounts the island in place of rendering the panel with props: the guards reach it as the dock's `gates`
 * registry and the question as its `questions` thunk, so the model joins them, and where the join must not be input (a
 * registry or a thunk that threw) the renderer is handed a snapshot written out by hand (`mountQuestionsView`). Row 4
 * reaches the panel as a tab and row 5 calls it `Guards`. Row 7: the pick button is the toolbar's `Lens` toggle, so the
 * words it carried are its `aria-pressed` and the overlay's legend, and a lens case reads the overlay in its own root.
 * Where the old file read an inline style (a colour, the attribute list of a note) it reads the class the stylesheet
 * draws. The island words the lens's own reason and the disabled highlight's title (UI-SPEC "Lens"), and each such
 * assertion says which. Every other expected text and value is the old file's.
 */
import { assert, describe, it } from "@effect/vitest";
import { GatesView, QuestionsView } from "@qadi/devtools";
import type { QuestionsSnapshot } from "@qadi/devtools";
import { hasRole, hasPermission, permission } from "@qadi/core";
import type { GateInstance, Policy } from "@qadi/core";
import { isPicking } from "@qadi/devtools";
import { afterEach } from "vitest";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { inAct } from "../dock/act.ts";
import { gate as makeGate, marker } from "../support/gatesInput.ts";
import {
  clickDocument,
  lensOn,
  lensToggle,
  moveOverPage,
  pickedRows,
  pointingAt,
  pressEscape,
  pressLens,
} from "../support/lensDock.ts";
import { boxIds } from "../support/lensPage.ts";
import { allByTestId, byTestId, mountGuards, mountQuestionsView, textOfTestId } from "../support/questionsInput.ts";
import { declarationsOf } from "../styles/cssRule.ts";

const isAdmin = hasRole("admin");
const readPolicy = hasPermission(permission("doc", "read"));

const asked = [{ policy: readPolicy }];

const gate = (fields: Omit<Partial<GateInstance>, "policy"> & { readonly id: string; readonly policy?: Policy }): GateInstance =>
  makeGate(fields.policy ?? readPolicy, fields);

afterEach(() => {
  document.body.innerHTML = "";
});

describe("the two views, side by side", () => {
  it("says where live guards come from when none were handed in", async () => {
    const dock = await mountGuards({ questions: asked });
    assert.include(textOfTestId(dock, "qadi-gates-absent"), "atoms.gates, from @qadi/react");
  });

  it("names the OTHER fix when the prop is present but empty", async () => {
    // Two different missing props with two different fixes. A single message would send half its readers to the wrong file.
    const dock = await mountGuards({ questions: asked, gates: [] });
    assert.include(textOfTestId(dock, "qadi-gates-absent"), "instrument");
  });

  it("no longer claims a per-instance count would be invented", async () => {
    // The sentence this screen used to end on. It was scoped on that belief and the belief was narrower than it read.
    const dock = await mountGuards({ questions: asked, gates: [gate({ id: "a" })] });
    const note = textOfTestId(dock, "qadi-keying-note");

    assert.include(note, "per question");
    assert.notInclude(note, "would be invented");
    // Both halves said: the row count is questions, the nested count is components, and they are different numbers on purpose.
    assert.include(note, "underneath");
  });

  it("lists each guard asking a question, with what it rendered", async () => {
    const dock = await mountGuards({ questions: asked, gates: [gate({ id: "a" }), gate({ id: "b", state: "Denied" })] });

    assert.strictEqual(allByTestId(dock, "qadi-instance").length, 2);
    assert.deepStrictEqual(
      allByTestId(dock, "qadi-instance-state").map((one) => one.textContent),
      ["Allowed", "Denied"],
    );
  });

  it("SHOWS A DENIAL AND A FAILURE DIFFERENTLY (INV-QD-006)", async () => {
    // A failed guard never got an answer; drawing it like a denied one tells the reader their policy refused when it never ran.
    const dock = await mountGuards({
      questions: asked,
      gates: [gate({ id: "a", state: "Denied" }), gate({ id: "b", state: "Failed" })],
    });

    const [denied, failed] = allByTestId(dock, "qadi-instance-state");
    assert.strictEqual(denied?.textContent, "Denied");
    assert.strictEqual(failed?.textContent, "Failed");
    // The colour is the stylesheet's rule for the tone class each state carries, where the old row read an inline colour.
    const toneOf = (element: HTMLElement | undefined): string => Array.from(element?.classList ?? []).find((name) => name.startsWith("qd-ink--")) ?? "";
    assert.notStrictEqual(toneOf(denied), toneOf(failed));
    assert.notStrictEqual(
      declarationsOf(ISLAND_CSS, `.${toneOf(denied)}`).get("color"),
      declarationsOf(ISLAND_CSS, `.${toneOf(failed)}`).get("color"),
    );
  });

  it("KEEPS ONE ROW PER QUESTION while listing two guards", async () => {
    // BEH-QD-217's surviving requirement. Ten gates on one policy are one atom, and the panel must not claim otherwise at the question level.
    const dock = await mountGuards({ questions: asked, gates: [gate({ id: "a" }), gate({ id: "b" })] });
    assert.strictEqual(allByTestId(dock, "qadi-question").length, 1);
    assert.strictEqual(allByTestId(dock, "qadi-instance").length, 2);
  });

  it("says a question is asked with nothing mounted, rather than looking broken", async () => {
    // A component that asked and unmounted leaves its question behind in the atom layer. Real and common, not an error.
    const dock = await mountGuards({ questions: asked, gates: [gate({ id: "a", policy: isAdmin })] });
    assert.include(textOfTestId(dock, "qadi-question-unmounted"), "nothing mounted");
  });
});

describe("a registry that could not be read", () => {
  // The snapshot the model gives while the registry throws: a view, no guards and rows with no claim.
  const snapshot: QuestionsSnapshot = {
    gates: GatesView.Failed({ reason: "registry exploded" }),
    questions: QuestionsView.Rows({
      rows: [{ question: { policy: readPolicy }, asking: undefined }],
    }),
    instances: [],
    groups: [],
  };

  it("says it, with the reason, and offers no pick", async () => {
    const dock = await mountQuestionsView(snapshot);
    const note = byTestId(dock, "qadi-gates-failed");

    assert.include(note?.textContent ?? "", "registry exploded");
    assert.include(note?.textContent ?? "", "who is asking cannot be shown");
    assert.isNull(byTestId(dock, "qadi-gates-absent"));
    // The panel draws no pick of its own: the toolbar's `Lens` toggle is the one control, and it stays available to a
    // registry that was handed and threw (UI-SPEC E3 disables it only until a registry is handed).
    assert.isNull(byTestId(dock, "qadi-pick"));
  });

  it("keeps the question and claims nothing about who is asking", async () => {
    const dock = await mountQuestionsView(snapshot);

    assert.strictEqual(allByTestId(dock, "qadi-question").length, 1);
    assert.isNull(byTestId(dock, "qadi-question-unmounted"));
    assert.isNull(byTestId(dock, "qadi-highlight"));
    assert.isNull(byTestId(dock, "qadi-instance"));
  });
});

describe("questions that could not be read", () => {
  const failedQuestions = (reason: string, gates: GatesView) => {
    const snapshot: QuestionsSnapshot = {
      gates,
      questions: QuestionsView.Failed({ reason }),
      instances: gates._tag === "Listed" ? [gate({ id: "a" })] : [],
      groups: [],
    };
    return mountQuestionsView(snapshot);
  };

  it("questions that could not be read: the paragraph, alone, with the reason", async () => {
    const dock = await failedQuestions("Error: questions down", GatesView.Listed());
    const note = byTestId(dock, "qadi-questions-failed");

    assert.strictEqual(
      note?.textContent,
      "The questions handed to the dock threw, so what has been asked cannot be shown: Error: questions down",
    );
    // A class where the old paragraph carried an inline style, and nothing else.
    assert.deepStrictEqual(note?.getAttributeNames().sort(), ["class", "data-testid"]);
    assert.isNull(byTestId(dock, "qadi-question-block"));
    // The old panel's pick was offered beside a listed registry: the toolbar's toggle is, and is not disabled.
    assert.isNull(lensToggle(dock).getAttribute("aria-disabled"));
  });

  it("both failures are stated, the registry's first", async () => {
    const dock = await failedQuestions("questions down", GatesView.Failed({ reason: "registry down" }));
    const gates = byTestId(dock, "qadi-gates-failed");
    const questions = byTestId(dock, "qadi-questions-failed");

    if (gates === null || questions === null) throw new Error("both failures are stated");
    assert.strictEqual(gates.compareDocumentPosition(questions) & Node.DOCUMENT_POSITION_FOLLOWING, Node.DOCUMENT_POSITION_FOLLOWING);
    assert.strictEqual(gates?.getAttribute("class"), questions?.getAttribute("class"));
  });

  it("a reason is shown as text", async () => {
    const dock = await failedQuestions("<b>x</b>", GatesView.Listed());
    const note = byTestId(dock, "qadi-questions-failed");

    assert.isNull(note?.querySelector("b") ?? null);
    assert.include(note?.textContent ?? "", "<b>x</b>");
  });
});

describe("highlight — the panel points at the page", () => {
  it("offers a highlight naming how many it can point at", async () => {
    const dock = await mountGuards({
      questions: asked,
      gates: [gate({ id: "a", element: marker() }), gate({ id: "b", element: marker() })],
    });
    assert.include(textOfTestId(dock, "qadi-highlight"), "2");
  });

  it("draws an overlay per locatable guard", async () => {
    const dock = await mountGuards({
      questions: asked,
      gates: [gate({ id: "a", element: marker() }), gate({ id: "b", element: marker() })],
    });

    await inAct(() => byTestId(dock, "qadi-highlight")?.click());
    assert.strictEqual(boxIds().length, 2);
  });

  it("counts only what it can point at", async () => {
    // A hook is enumerable and not locatable. Counting it would promise a highlight that cannot happen.
    const dock = await mountGuards({
      questions: asked,
      gates: [gate({ id: "a", element: marker() }), gate({ id: "b", kind: "useCan" })],
    });
    assert.include(textOfTestId(dock, "qadi-highlight"), "1");
  });

  it("REFUSES THE HIGHLIGHT where only hooks are asking, and says why", async () => {
    const dock = await mountGuards({ questions: asked, gates: [gate({ id: "a", kind: "useCan" })] });
    const control = byTestId(dock, "qadi-highlight");

    // Unavailable rather than absent, and with the reason on it: a button that silently did nothing is the outcome this
    // avoids. The island marks it `aria-disabled` (so the reason stays reachable by keyboard) and ignores the press, and
    // words the reason as `none of these guards has an element to point at`, where the old title said `no element`.
    assert.strictEqual(control?.getAttribute("aria-disabled"), "true");
    assert.include(control?.getAttribute("title") ?? "", "has an element to point at");
    await inAct(() => control?.click());
    assert.strictEqual(boxIds().length, 0, "the press drew nothing");
  });

  it("says beside each hook that it has no element", async () => {
    const dock = await mountGuards({ questions: asked, gates: [gate({ id: "a", kind: "useCan" })] });
    // The island states the lens's own reason (`not locatable: headless, it has no node of its own`), where the old row said
    // `no element — a hook has no node of its own`.
    assert.include(textOfTestId(dock, "qadi-instance-unlocatable"), "has no node of its own");
  });

  it("removes its overlays when the dock unmounts", async () => {
    const dock = await mountGuards({ questions: asked, gates: [gate({ id: "a", element: marker() })] });
    await inAct(() => byTestId(dock, "qadi-highlight")?.click());
    assert.isAbove(boxIds().length, 0);

    await inAct(() => dock.handle.unmount());
    // A dock that left overlays behind would deface the page it was debugging.
    assert.strictEqual(boxIds().length, 0);
    assert.strictEqual(document.body.querySelectorAll(".qd-lens-host").length, 0);
  });
});

describe("pick — the page points at the panel", () => {
  it("offers picking only when there are guards to pick", async () => {
    // The panel draws no pick, and the toolbar's `Lens` toggle is disabled until a registry is handed: without one there
    // are no guards to pick. A registry handed with no guard in it is a registry, so the toggle is available to it.
    const none = await mountGuards({ questions: asked });
    assert.isNull(byTestId(none, "qadi-pick"));
    assert.strictEqual(lensToggle(none).getAttribute("aria-disabled"), "true");

    const empty = await mountGuards({ questions: asked, gates: [] });
    assert.isNull(byTestId(empty, "qadi-pick"));
    assert.isNull(lensToggle(empty).getAttribute("aria-disabled"));
  });

  it("enters and announces the mode", async () => {
    const dock = await mountGuards({ questions: asked, gates: [gate({ id: "a", element: marker() })] });

    await pressLens(dock);
    // The toggle reads on, and the overlay's legend names the way out, because a debugging mode that can be entered and
    // not left makes the page unusable until it is reloaded. The legend says `Esc exits`, where the old button said `Escape`.
    assert.isTrue(lensOn(dock));
    const legend = document.body.querySelector(".qd-lens-host")?.shadowRoot?.querySelector<HTMLElement>(".qd-lens-legend");
    assert.isFalse(legend?.hidden);
    assert.include(legend?.textContent ?? "", "Esc exits");
  });

  it("highlights whatever the pointer is over", async () => {
    const element = marker();
    const dock = await mountGuards({ questions: asked, gates: [gate({ id: "a", element })] });
    pointingAt(element);

    await pressLens(dock);
    await moveOverPage();
    assert.strictEqual(boxIds().length, 1);
  });

  it("SELECTS THE ROW and leaves the mode on a pick", async () => {
    const element = marker();
    const dock = await mountGuards({ questions: asked, gates: [gate({ id: "a", element })] });
    pointingAt(element);

    await pressLens(dock);
    await clickDocument();

    assert.strictEqual(byTestId(dock, "qadi-instance")?.getAttribute("data-qadi-picked"), "true");
    assert.isFalse(isPicking(dock.model.lens.getSnapshot()), "picking ended");
    const legend = document.body.querySelector(".qd-lens-host")?.shadowRoot?.querySelector<HTMLElement>(".qd-lens-legend");
    assert.isTrue(legend?.hidden, "the legend that named Escape is gone");
    assert.strictEqual(pickedRows(dock).length, 1);
  });

  it("SWALLOWS THE CLICK, so picking a button does not press it", async () => {
    // A lens that let the click through would activate the very control it was asked to identify.
    const element = marker();
    let pressed = 0;
    element.addEventListener("click", () => {
      pressed += 1;
    });
    const dock = await mountGuards({ questions: asked, gates: [gate({ id: "a", element })] });
    pointingAt(element);

    await pressLens(dock);
    await inAct(() => element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })));
    assert.strictEqual(pressed, 0);
  });

  it("lets a click through where it hit no guard, so the dock keeps working", async () => {
    const stray = document.createElement("p");
    document.body.appendChild(stray);
    let pressed = 0;
    stray.addEventListener("click", () => {
      pressed += 1;
    });
    const dock = await mountGuards({ questions: asked, gates: [gate({ id: "a", element: marker() })] });
    pointingAt(stray);

    await pressLens(dock);
    await inAct(() => stray.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })));
    assert.strictEqual(pressed, 1);
  });

  it("leaves the mode on Escape", async () => {
    const dock = await mountGuards({ questions: asked, gates: [gate({ id: "a", element: marker() })] });

    await pressLens(dock);
    assert.isTrue(lensOn(dock));
    await pressEscape();
    assert.isFalse(lensOn(dock), "the toggle reads off, where the old button read `pick a control on the page`");
    assert.isFalse(isPicking(dock.model.lens.getSnapshot()));
  });

  it("stops listening when the dock unmounts", async () => {
    const element = marker();
    let pressed = 0;
    element.addEventListener("click", () => {
      pressed += 1;
    });
    const dock = await mountGuards({ questions: asked, gates: [gate({ id: "a", element })] });
    pointingAt(element);

    await pressLens(dock);
    await inAct(() => dock.handle.unmount());
    await inAct(() => element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })));
    // A dock that kept swallowing clicks after unmounting would break the page.
    assert.strictEqual(pressed, 1);
  });
});
