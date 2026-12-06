/**
 * JOB 5 ledger, E5.1 to E5.7: what the Guards panel says has been **asked**.
 *
 * Ported from `@qadi/devtools`'s `QuestionsPanel.test.tsx`. `Atom.family` keys structurally, so ten `<Can policy={isAdmin}>`
 * in different places are one atom, and one row is what this view must show for them. That has not changed and is still
 * asserted here. What changed is the conclusion drawn from it: a second view lists the guards asking each question, and
 * it lives in `QuestionsPanel.gates.test.ts`, kept apart deliberately, because the failure worth catching is one view
 * silently replacing the other.
 *
 * Owner row 2 mounts the island in place of rendering the panel with props: the questions reach it as the dock's
 * `questions` input, and a hydration view written out by hand reaches the renderer as the model's `hydration` store
 * (`mountHydration`, the `adapt` seam), because the view's constructors are not public and a view built by
 * `hydrationView` would take a defect there as input. Row 4 reaches the panel as a tab, row 5 calls it `Guards`. Every
 * expected text and value is the old file's.
 */
import { assert, describe, it } from "@effect/vitest";
import { hasPermission, hasRole, permission } from "@qadi/core";
import type { AskedQuestionLike, HydrationView } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import { allByTestId, byTestId, mountGuards, mountHydration, textOfTestId } from "../support/questionsInput.ts";

const read = hasPermission(permission("doc", "read"));

describe("the questions panel", () => {
  // E5.1: an empty state that explains, rather than a blank panel.
  it("with no atom set, says where questions come from", async () => {
    const dock = await mountGuards({ questions: undefined });
    assert.include(textOfTestId(dock, "qadi-questions-absent"), "asked()");
  });

  it("with an atom set that has been asked nothing, says so differently", async () => {
    const dock = await mountGuards({ questions: [] });
    // A different fact from "no atom set": one is unwired, the other is idle.
    assert.include(textOfTestId(dock, "qadi-questions-empty"), "Nothing has been asked");
    assert.isNull(byTestId(dock, "qadi-questions-absent"));
  });

  // E5.4: stated up front, because a reader counting rows against their component tree would otherwise conclude the panel is broken.
  it("explains the keying before showing anything", async () => {
    const dock = await mountGuards({ questions: [] });
    const note = textOfTestId(dock, "qadi-keying-note");

    assert.include(note, "per question");
    assert.include(note, "one atom");
    // A per-instance view exists and is listed underneath (ADR-QD-053). What still has to be said is what a *row* counts,
    // because that is what a reader compares against their component tree.
    assert.include(note, "that is what the evaluator sees");
    assert.notInclude(note, "would be invented");
  });

  it("lists one row per question", async () => {
    const questions: ReadonlyArray<AskedQuestionLike> = [{ policy: read }, { policy: hasRole("editor") }];
    const dock = await mountGuards({ questions });

    assert.deepStrictEqual(
      allByTestId(dock, "qadi-question").map((q) => q.textContent?.split("no resource")[0]),
      ["doc:read", "editor"],
    );
  });

  // E5.3: the same policy with and without a resource are two questions.
  it("separates a question with a resource from one without", async () => {
    const questions: ReadonlyArray<AskedQuestionLike> = [{ policy: read }, { policy: read, resource: { id: "invoice-42" } }];
    const dock = await mountGuards({ questions });

    assert.deepStrictEqual(
      allByTestId(dock, "qadi-question-scope").map((s) => s.textContent),
      ["no resource", "invoice-42"],
    );
  });

  it("names a resource by its keys when it has no id", async () => {
    const dock = await mountGuards({ questions: [{ policy: read, resource: { tenantId: "acme", stage: "draft" } }] });
    assert.strictEqual(textOfTestId(dock, "qadi-question-scope"), "tenantId, stage");
  });

  describe("hydration, with nothing read", () => {
    it("says when nothing is wired, rather than showing zero", async () => {
      const dock = await mountGuards({ questions: [] });
      // Zero would claim there were no mismatches; there is simply nobody counting. And it names the fix, which is a real one.
      const text = textOfTestId(dock, "qadi-hydration-unwired");
      assert.include(text, "hydrationActivity");
      assert.include(text, "needs no wiring");
    });
  });

  describe("hydration, rendered from its view", () => {
    // The view is written out by hand: a panel test that built it with `hydrationView` would take a defect there as input.
    // The drops are tagged literals for the same reason, and `HydrationView`'s `Counts` arm types them.
    const counts = (fields: Omit<Extract<HydrationView, { readonly _tag: "Counts" }>, "_tag">): HydrationView => ({
      _tag: "Counts",
      ...fields,
    });

    it("renders a view still waiting for its first sample as no counts read yet", async () => {
      const dock = await mountHydration({ _tag: "Pending" });

      assert.strictEqual(textOfTestId(dock, "qadi-hydration-pending"), "no counts read yet.");
      assert.isNull(byTestId(dock, "qadi-hydration-unwired"));
    });

    it("renders an unwired view with the fix it names", async () => {
      const dock = await mountHydration({ _tag: "Unwired" });

      assert.strictEqual(
        textOfTestId(dock, "qadi-hydration-unwired"),
        "no counts read. Pass diagnostics={{}} to sample them, or hydration — the result of hydrationActivity, which needs no wiring — to fill this in.",
      );
      assert.isNull(byTestId(dock, "qadi-hydration-pending"));
    });

    it("renders the four counts, the rate, each raised drop and the scope under their test ids", async () => {
      const dock = await mountHydration(
        counts({
          dehydrated: 12,
          seeded: 10,
          rechecked: 8,
          mismatched: 1,
          rate: "1 of 8 re-checked questions disagreed with the server.",
          drops: {
            _tag: "Raised",
            rows: [{ reason: "UndecodablePolicy", count: 2, meaning: "usually version skew" }],
          },
          scope: "Process-wide totals, not this page's. 2 dehydrated entries have no seeding counted in this process.",
        }),
      );

      assert.strictEqual(textOfTestId(dock, "qadi-hydration-dehydrated"), "12dehydrated");
      assert.strictEqual(textOfTestId(dock, "qadi-hydration-seeded"), "10seeded");
      assert.strictEqual(textOfTestId(dock, "qadi-hydration-rechecked"), "8re-checked");
      assert.strictEqual(textOfTestId(dock, "qadi-hydration-mismatched"), "1mismatched");
      assert.strictEqual(
        textOfTestId(dock, "qadi-hydration-rate"),
        "1 of 8 re-checked questions disagreed with the server.",
      );
      assert.deepStrictEqual(
        allByTestId(dock, "qadi-hydration-drop").map((drop) => drop.textContent),
        ["2UndecodablePolicy— usually version skew"],
      );
      assert.isNull(byTestId(dock, "qadi-hydration-no-drops"));
      assert.strictEqual(
        textOfTestId(dock, "qadi-hydration-scope"),
        "Process-wide totals, not this page's. 2 dehydrated entries have no seeding counted in this process.",
      );
    });

    it("renders a counts view with no rate as nothing dropped, without a rate line", async () => {
      const dock = await mountHydration(
        counts({
          dehydrated: 0,
          seeded: 3,
          rechecked: 0,
          mismatched: 0,
          rate: undefined,
          drops: { _tag: "None", text: "Nothing was dropped. All 1 reasons are watched." },
          scope:
            "Process-wide totals, not this page's. This process seeded more than it built, so it is a client reading payloads rendered elsewhere.",
        }),
      );

      assert.isNull(byTestId(dock, "qadi-hydration-rate"));
      assert.isNull(byTestId(dock, "qadi-hydration-drops"));
      assert.strictEqual(
        textOfTestId(dock, "qadi-hydration-no-drops"),
        "Nothing was dropped. All 1 reasons are watched.",
      );
    });

    it("renders each drop's reason as text", async () => {
      const dock = await mountHydration(
        counts({
          dehydrated: 0,
          seeded: 0,
          rechecked: 0,
          mismatched: 0,
          rate: undefined,
          drops: {
            _tag: "Raised",
            rows: [{ reason: "<b>bold</b>", count: 1, meaning: "<i>meaning</i>" }],
          },
          scope: "",
        }),
      );

      const drop = byTestId(dock, "qadi-hydration-drop");
      assert.strictEqual(drop?.textContent, "1<b>bold</b>— <i>meaning</i>");
      assert.strictEqual(drop?.querySelector("b, i"), null);
    });
  });

  describe("invalidate", () => {
    // E5.6: absent, not inert.
    it("offers no button when no handler was supplied", async () => {
      const dock = await mountGuards({ questions: [] });
      assert.isNull(byTestId(dock, "qadi-invalidate"));
    });

    it("calls the handler it was given", async () => {
      let invalidated = 0;
      const dock = await mountGuards({ questions: [], extra: { onInvalidate: () => (invalidated += 1) } });

      await inAct(() => byTestId(dock, "qadi-invalidate")?.click());
      assert.strictEqual(invalidated, 1);
    });
  });
});
