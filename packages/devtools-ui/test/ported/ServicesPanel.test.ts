/**
 * The Services panel's markup: what each view of the services store renders.
 *
 * Ported from `@qadi/devtools`'s `ServicesPanel.test.tsx`. The words are `PortCards.test.ts`'s: which state a port reads,
 * what its activity says, what being defaulted costs and how a call row is worded are decided in the model. This file
 * pins what the panel does with a view it is handed: the tag each view renders, the warning colour, the attribute a card
 * carries, the notes, the overflow row and the order of a card's parts. The views are written out through
 * `servicesInput.ts` and never joined, so a defect in the join is not input here. Owner row 2 mounts the island in place
 * of rendering the panel with props: the view reaches the renderer as the model's `services` store (`mountDock`'s
 * `adapt`), and the warning colour the old rows read from an inline style is the `qd-ink--error` class the stylesheet
 * draws. Every expected text and value is the old file's.
 */
import { assert, describe, it } from "@effect/vitest";
import { CallsView } from "@qadi/devtools";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import { View, cardRow, mountServicesView } from "../support/servicesInput.ts";
import type { MountedDock } from "../support/mountDock.ts";

const ATTRIBUTE_CONSEQUENCE = "a missing attribute resolves to undefined, so an attribute policy denies";

const fail = (): never => {
  throw new Error("expected an element");
};

const all = (scope: ParentNode, id: string): ReadonlyArray<HTMLElement> =>
  Array.from(scope.querySelectorAll<HTMLElement>(`[data-testid=${id}]`));

const one = (scope: ParentNode, id: string): HTMLElement => all(scope, id)[0] ?? fail();

const cardFor = (dock: MountedDock, port: string): HTMLElement | undefined =>
  all(dock.root, "qadi-port").find((card) => card.getAttribute("data-port") === port);

/** One listed call: `CallRow` is not a public name, so it is read off the `Listed` arm that carries it. */
type CallRow = Extract<CallsView, { readonly _tag: "Listed" }>["calls"][number];

const callOf = (text: string, interpreter?: string): CallRow => ({
  key: text,
  text,
  interpreter,
  duration: "1.0 ms",
});

describe("the services panel", () => {
  it("renders each services view: nothing while withheld, the absent note, the failure in the warning colour, and a card per row", async () => {
    const withheld = await mountServicesView(View.Withheld());
    assert.isNotNull(one(withheld.root, "qadi-services"));
    assert.isEmpty(all(withheld.root, "qadi-wiring-absent"));
    assert.isEmpty(all(withheld.root, "qadi-wiring-failed"));
    assert.isEmpty(all(withheld.root, "qadi-port"));
    assert.isEmpty(all(withheld.root, "qadi-cache-card"));

    const absent = await mountServicesView(View.NotHanded());
    assert.isNotNull(one(absent.root, "qadi-wiring-absent"));
    assert.isEmpty(all(absent.root, "qadi-port"));

    const failed = await mountServicesView(View.Failed({ reason: "the layer blew up" }));
    const note = one(failed.root, "qadi-wiring-failed");
    assert.include(note.textContent ?? "", "the layer blew up");
    // The warning colour is the stylesheet's rule for the class the note carries, where the old row read an inline colour.
    assert.isTrue(note.classList.contains("qd-ink--error"));
    assert.isTrue(declarationsOf(ISLAND_CSS, ".qd-ink--error").has("color"));
    assert.isEmpty(all(failed.root, "qadi-port"));

    const read = await mountServicesView(
      View.Read({ rows: [cardRow("AttributeResolver"), cardRow("RelationshipResolver")], cache: "absent" }),
    );
    assert.strictEqual(all(read.root, "qadi-port").length, 2);
    assert.strictEqual(all(read.root, "qadi-cache-card").length, 1);
  });

  // C7: a fail-closed default must not read as just another implementation.
  it("a defaulted port says so, in the warning tone, with its cost", async () => {
    const dock = await mountServicesView(
      View.Read({
        rows: [
          cardRow("AttributeResolver", {
            defaulted: "true",
            state: "defaulted — AttributeResolverNone",
            consequence: ATTRIBUTE_CONSEQUENCE,
            tone: "Warning",
          }),
          cardRow("RelationshipResolver", { consequence: "an unanswered relationship denies" }),
        ],
        cache: "absent",
      }),
    );
    const card = cardFor(dock, "AttributeResolver") ?? fail();

    assert.strictEqual(card.getAttribute("data-defaulted"), "true");
    assert.include(one(card, "qadi-port-state").textContent ?? "", "defaulted");
    assert.include(one(card, "qadi-port-state").textContent ?? "", "AttributeResolverNone");
    const consequence = one(card, "qadi-port-consequence");
    assert.include(consequence.textContent ?? "", "an attribute policy denies");
    assert.notInclude(consequence.textContent ?? "", "if defaulted");
    // The warning is a colour of its own on the defaulted card: another card keeps the muted one.
    const plain = one(cardFor(dock, "RelationshipResolver") ?? fail(), "qadi-port-consequence");
    assert.isTrue(consequence.classList.contains("qd-ink--error"));
    assert.isFalse(plain.classList.contains("qd-ink--error"));
    assert.notStrictEqual(declarationsOf(ISLAND_CSS, ".qd-ink--error").get("color"), declarationsOf(ISLAND_CSS, ".qd-muted").get("color"));
  });

  it("says nothing about defaulting for a row that is not a port", async () => {
    const dock = await mountServicesView(
      View.Read({ rows: [cardRow("DecisionCache", { defaulted: undefined })], cache: "absent" }),
    );

    assert.isNull((cardFor(dock, "DecisionCache") ?? fail()).getAttribute("data-defaulted"));
  });

  it("says the counts are process-wide, not per decision", async () => {
    const dock = await mountServicesView(View.Read({ rows: [], cache: "absent" }));
    // A reader who attributed one of these numbers to one row would be wrong, and nothing else on the screen would tell them.
    assert.include(one(dock.root, "qadi-activity-scope").textContent ?? "", "process-wide aggregates");
  });

  // E4.6
  it("with no layer handed to it, still renders the metrics and says why the rest is missing", async () => {
    const dock = await mountServicesView(View.NotHanded());

    assert.include(one(dock.root, "qadi-wiring-absent").textContent ?? "", "wiring");
    assert.deepStrictEqual(all(dock.root, "qadi-port"), []);
    // Not an error state: the aggregate note needs no wiring at all.
    assert.isNotNull(one(dock.root, "qadi-activity-scope"));
  });

  // E4.10: two different buttons for two different things.
  it("says a cache flush is not the same as clearing the log", async () => {
    const dock = await mountServicesView(View.Read({ rows: [], cache: "absent" }));
    assert.include(one(dock.root, "qadi-cache-card").textContent ?? "", "differs from clearing");
  });

  // E4.11: the bound is capacity, evicted by insertion order.
  it("offers no TTL, and says the bound is capacity", async () => {
    const dock = await mountServicesView(View.Read({ rows: [], cache: "absent" }));
    const card = one(dock.root, "qadi-cache-card").textContent ?? "";

    assert.include(card.replace(/\s+/g, " "), "there is no time-to-live");
    assert.include(card, "Bounded by capacity");
  });

  // E3.1: a card with no list looks exactly like a port nothing asked.
  it("says what the detail would take when no collector is wired", async () => {
    const dock = await mountServicesView(
      View.Read({ rows: [cardRow("AttributeResolver", { calls: CallsView.Uncollected() })], cache: "absent" }),
    );

    assert.include(one(cardFor(dock, "AttributeResolver") ?? fail(), "qadi-calls-uncollected").textContent ?? "", "collectPortCalls");
    assert.isEmpty(all(dock.root, "qadi-port-call"));
  });

  it("renders an interpreter label only when the call row carries one", async () => {
    const dock = await mountServicesView(
      View.Read({
        rows: [
          cardRow("AttributeResolver", {
            calls: CallsView.Listed({ calls: [callOf("a → a value", "translation"), callOf("b → a value")], earlier: undefined }),
          }),
        ],
        cache: "absent",
      }),
    );

    const labels = all(dock.root, "qadi-port-call-interpreter");
    assert.strictEqual(labels.length, 1);
    assert.strictEqual(labels[0]?.textContent, "translation");
    assert.strictEqual(all(dock.root, "qadi-port-call").length, 2);
  });

  it("shows a handful and says how many it did not", async () => {
    const dock = await mountServicesView(
      View.Read({
        rows: [
          cardRow("AttributeResolver", {
            calls: CallsView.Listed({ calls: [1, 2, 3, 4, 5].map((n) => callOf(`a${String(n)} → a value`)), earlier: "and 3 earlier" }),
          }),
        ],
        cache: "absent",
      }),
    );

    const card = cardFor(dock, "AttributeResolver") ?? fail();
    assert.strictEqual(all(card, "qadi-port-call").length, 5);
    assert.include(one(card, "qadi-port-calls-more").textContent ?? "", "3 earlier");
  });

  // E3.2 / E3.4: the counts and the calls are differently scoped, and the footer now says which is which rather than
  // describing only the first.
  it("keeps the counts and the calls apart in words", async () => {
    const dock = await mountServicesView(
      View.Read({
        rows: [
          cardRow("AttributeResolver", {
            activity: "91 calls",
            calls: CallsView.Listed({ calls: [callOf("clearance → a value")], earlier: undefined }),
          }),
        ],
        cache: "absent",
      }),
    );

    const card = cardFor(dock, "AttributeResolver") ?? fail();
    assert.include(one(card, "qadi-port-activity").textContent ?? "", "91 calls");
    assert.strictEqual(all(card, "qadi-port-call").length, 1);

    const footer = one(dock.root, "qadi-activity-scope").textContent ?? "";
    assert.include(footer, "process-wide aggregates");
    assert.include(footer, "read from spans");
  });

  it("renders a card's parts in order: name, state, activity, consequence, calls", async () => {
    const dock = await mountServicesView(
      View.Read({
        rows: [
          cardRow("AttributeResolver", {
            state: "attributeResolverFromRecord",
            activity: "2 calls",
            consequence: "a consequence",
            calls: CallsView.Listed({ calls: [callOf("tier → a value")], earlier: undefined }),
          }),
        ],
        cache: "absent",
      }),
    );
    const card = cardFor(dock, "AttributeResolver") ?? fail();
    const [header, consequence, calls] = Array.from(card.children);

    assert.strictEqual(card.children.length, 3);
    assert.deepStrictEqual(
      Array.from(header?.children ?? []).map((part) => part.getAttribute("data-testid")),
      [null, "qadi-port-state", "qadi-port-activity"],
    );
    assert.strictEqual(header?.firstElementChild?.tagName, "STRONG");
    assert.deepStrictEqual(
      Array.from(header?.children ?? []).map((part) => part.textContent),
      ["AttributeResolver", "attributeResolverFromRecord", "2 calls"],
    );
    assert.strictEqual(consequence?.getAttribute("data-testid"), "qadi-port-consequence");
    assert.strictEqual(consequence?.textContent, "a consequence");
    assert.strictEqual(calls?.getAttribute("data-testid"), "qadi-port-calls");
  });
});
