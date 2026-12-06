/**
 * Pins the Guards panel's markup, whole, as the island renders it.
 *
 * Ported from `@qadi/devtools`'s `QuestionsPanel.characterisation.test.tsx`, written on the phase base (ARCH-96), before the
 * gate registry became a dock-model store and before one gate-state vocabulary replaced the panel's own. Every cell is
 * compared whole (`outerHTML` of the panel root), never by substring, and the file reaches the panel only through the
 * dock's public inputs, with the guards handed through `gatesProp`. The one dated exception of the old file stays: on
 * 2026-12-01 the owner approved the "questions absent, unsampled" value showing the not-handed view, where the poll's lack
 * of a sample withheld it.
 *
 * The island's panel is drawn with classes and the model's own words and no inline style (owner row 2, the CSSOM-only
 * rule), so each literal is the island's markup for the same input and the same case: the words, test ids, attributes'
 * values and order are the old file's, read case by case against it in `122-test-map-guards.md`. The panel is the Guards
 * tab (rows 4 and 5); the pick button is the toolbar's `Lens` toggle (row 7), so its cell is gone from the panel; a hook's
 * note and the disabled highlight carry the lens's own words (UI-SPEC "Lens"); the polite diagnostics region is the root's
 * one alert region (row 13). Every cell is compared whole.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { hasPermission, hasRole, permission } from "@qadi/core";
import type { GateInstance, Policy } from "@qadi/core";
import { goTo, openDock } from "../support/fixtures.ts";
import { gate as makeGate, gatesProp, marker, skewedState } from "../support/gatesInput.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { inAct } from "../dock/act.ts";

type DockInputs = NonNullable<Parameters<typeof mountDock>[0]>;

const canRead = hasPermission(permission("doc", "read"));
const isAdmin = hasRole("admin");

const gate = (fields: Omit<Partial<GateInstance>, "policy"> & { readonly id: string; readonly policy?: Policy }): GateInstance =>
  makeGate(fields.policy ?? canRead, fields);

/** A hook asks and has no element, so it is listed and cannot be pointed at. */
const hook = (id: string, state: string): GateInstance => skewedState(gate({ id, kind: "useCan" }), state);

/** A diagnostics layer that never builds, so the feed stays `Starting`: unsampled. */
const neverBuilt = { layer: Layer.effectDiscard(Effect.never) };

/**
 * The dock, on its Guards tab, and the panel root's markup.
 *
 * `guards` is what the host hands as `gates`; absent, the dock is handed no `gates` at all, which is a different input
 * from an empty list.
 */
const panelMarkup = async (props: DockInputs, guards?: ReadonlyArray<GateInstance>): Promise<string> => {
  const dock: MountedDock = await inAct(() => mountDock({ ...props, ...(guards === undefined ? {} : { gates: gatesProp(guards) }) }));
  await openDock(dock);
  await goTo(dock, "Guards");
  const panel = dock.root.querySelector("[data-testid=qadi-questions]");
  if (panel === null) throw new Error("no Guards panel");
  return panel.outerHTML;
};

const GOLDEN: Readonly<Record<string, string>> = {
  "absent gates":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Off\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-gates-absent\">No live guards were handed to the dock. Pass gates — usually atoms.gates, from @qadi/react — to list who is asking.</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-unmounted\">asked, nothing mounted</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><span class=\"qd-muted qd-wrap\" data-testid=\"qadi-hydration-unwired\">no counts read. Pass <code>diagnostics={{}}</code> to sample them, or <code>hydration</code> — the result of <code>hydrationActivity</code>, which needs no wiring — to fill this in.</span></div></div>",
  "empty gates":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Off\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-gates-absent\">No guard is registered. Pass instrument to QadiProvider to let them say that they exist.</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-unmounted\">asked, nothing mounted</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><span class=\"qd-muted qd-wrap\" data-testid=\"qadi-hydration-unwired\">no counts read. Pass <code>diagnostics={{}}</code> to sample them, or <code>hydration</code> — the result of <code>hydrationActivity</code>, which needs no wiring — to fill this in.</span></div></div>",
  "two guards one row":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Off\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\">highlight 2</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Can</span><span class=\"qd-ink--allow\" data-testid=\"qadi-instance-state\" data-treatment=\"Allow\">Allowed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Cannot</span><span class=\"qd-ink--deny\" data-testid=\"qadi-instance-state\" data-treatment=\"Deny\">Denied</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><span class=\"qd-muted qd-wrap\" data-testid=\"qadi-hydration-unwired\">no counts read. Pass <code>diagnostics={{}}</code> to sample them, or <code>hydration</code> — the result of <code>hydrationActivity</code>, which needs no wiring — to fill this in.</span></div></div>",
  "deny vs failure":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Off\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\">highlight 2</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Can</span><span class=\"qd-ink--deny\" data-testid=\"qadi-instance-state\" data-treatment=\"Deny\">Denied</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Can</span><span class=\"qd-ink--error\" data-testid=\"qadi-instance-state\" data-treatment=\"Error\">Failed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">failed</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><span class=\"qd-muted qd-wrap\" data-testid=\"qadi-hydration-unwired\">no counts read. Pass <code>diagnostics={{}}</code> to sample them, or <code>hydration</code> — the result of <code>hydrationActivity</code>, which needs no wiring — to fill this in.</span></div></div>",
  "asked but unmounted":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Off\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\">highlight 1</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Can</span><span class=\"qd-ink--allow\" data-testid=\"qadi-instance-state\" data-treatment=\"Allow\">Allowed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>admin</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-unmounted\">asked, nothing mounted</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><span class=\"qd-muted qd-wrap\" data-testid=\"qadi-hydration-unwired\">no counts read. Pass <code>diagnostics={{}}</code> to sample them, or <code>hydration</code> — the result of <code>hydrationActivity</code>, which needs no wiring — to fill this in.</span></div></div>",
  "unrecognised and toString":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Off\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\" aria-disabled=\"true\" title=\"none of these guards has an element to point at\">highlight 0</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">useCan</span><span class=\"qd-ink--none\" data-testid=\"qadi-instance-state\" data-treatment=\"Unrecognised\">Suspended</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-unlocatable\">not locatable: headless, it has no node of its own</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">useCan</span><span class=\"qd-ink--none\" data-testid=\"qadi-instance-state\" data-treatment=\"Unrecognised\">toString</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-unlocatable\">not locatable: headless, it has no node of its own</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><span class=\"qd-muted qd-wrap\" data-testid=\"qadi-hydration-unwired\">no counts read. Pass <code>diagnostics={{}}</code> to sample them, or <code>hydration</code> — the result of <code>hydrationActivity</code>, which needs no wiring — to fill this in.</span></div></div>",
  "highlight 1 and a hook":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Off\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\">highlight 1</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Can</span><span class=\"qd-ink--allow\" data-testid=\"qadi-instance-state\" data-treatment=\"Allow\">Allowed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">useCan</span><span class=\"qd-ink--allow\" data-testid=\"qadi-instance-state\" data-treatment=\"Allow\">Allowed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-unlocatable\">not locatable: headless, it has no node of its own</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><span class=\"qd-muted qd-wrap\" data-testid=\"qadi-hydration-unwired\">no counts read. Pass <code>diagnostics={{}}</code> to sample them, or <code>hydration</code> — the result of <code>hydrationActivity</code>, which needs no wiring — to fill this in.</span></div></div>",
  "only hooks (disabled title)":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Off\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\" aria-disabled=\"true\" title=\"none of these guards has an element to point at\">highlight 0</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">useCan</span><span class=\"qd-ink--allow\" data-testid=\"qadi-instance-state\" data-treatment=\"Allow\">Allowed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-unlocatable\">not locatable: headless, it has no node of its own</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">useCan</span><span class=\"qd-ink--none\" data-testid=\"qadi-instance-state\" data-treatment=\"Pending\">Pending</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-unlocatable\">not locatable: headless, it has no node of its own</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">waiting for its first decision</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><span class=\"qd-muted qd-wrap\" data-testid=\"qadi-hydration-unwired\">no counts read. Pass <code>diagnostics={{}}</code> to sample them, or <code>hydration</code> — the result of <code>hydrationActivity</code>, which needs no wiring — to fill this in.</span></div></div>",
  "questions absent, gates absent":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Off\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-gates-absent\">No live guards were handed to the dock. Pass gates — usually atoms.gates, from @qadi/react — to list who is asking.</p><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-questions-absent\">No atom set was handed to the dock. Pass <code>questions</code> — usually <code>atoms.asked()</code> — to list what has been asked.</p><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><span class=\"qd-muted qd-wrap\" data-testid=\"qadi-hydration-unwired\">no counts read. Pass <code>diagnostics={{}}</code> to sample them, or <code>hydration</code> — the result of <code>hydrationActivity</code>, which needs no wiring — to fill this in.</span></div></div>",
  "questions absent, unsampled":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Starting\"><div class=\"qd-card qd-wrap\" data-testid=\"qadi-diagnostics-starting\"><strong>Waiting for the first sample.</strong> Diagnostics has started and has not read anything yet. This screen fills in when the first sample arrives.</div><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-questions-absent\">No atom set was handed to the dock. Pass <code>questions</code> — usually <code>atoms.asked()</code> — to list what has been asked.</p><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><span class=\"qd-muted\" data-testid=\"qadi-hydration-pending\">no counts read yet.</span></div></div>",
  "questions empty":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Off\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-questions-empty\">Nothing has been asked yet. A question appears here the first time a component reads its decision.</p><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><span class=\"qd-muted qd-wrap\" data-testid=\"qadi-hydration-unwired\">no counts read. Pass <code>diagnostics={{}}</code> to sample them, or <code>hydration</code> — the result of <code>hydrationActivity</code>, which needs no wiring — to fill this in.</span></div></div>",
  "scoped and unscoped":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Off\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\">highlight 1</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Can</span><span class=\"qd-ink--allow\" data-testid=\"qadi-instance-state\" data-treatment=\"Allow\">Allowed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">doc-1</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\">highlight 1</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Can</span><span class=\"qd-ink--allow\" data-testid=\"qadi-instance-state\" data-treatment=\"Allow\">Allowed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">title, owner</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-unmounted\">asked, nothing mounted</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><span class=\"qd-muted qd-wrap\" data-testid=\"qadi-hydration-unwired\">no counts read. Pass <code>diagnostics={{}}</code> to sample them, or <code>hydration</code> — the result of <code>hydrationActivity</code>, which needs no wiring — to fill this in.</span></div></div>",
};

const pin = (name: string, actual: string): void => {
  assert.strictEqual(actual, GOLDEN[name]);
};

const asking = { reading: { questions: [{ policy: canRead }] } };

describe("the questions panel, byte for byte", () => {
  it("absent gates", async () => {
    pin("absent gates", await panelMarkup(asking));
  });

  it("empty gates", async () => {
    pin("empty gates", await panelMarkup(asking, []));
  });

  it("two guards one row", async () => {
    pin(
      "two guards one row",
      await panelMarkup(asking, [
        gate({ id: "a", element: marker() }),
        gate({ id: "b", kind: "Cannot", state: "Denied", element: marker() }),
      ]),
    );
  });

  it("deny vs failure", async () => {
    pin(
      "deny vs failure",
      await panelMarkup(asking, [
        gate({ id: "a", state: "Denied", element: marker() }),
        gate({ id: "b", state: "Failed", element: marker() }),
      ]),
    );
  });

  it("asked but unmounted", async () => {
    pin(
      "asked but unmounted",
      await panelMarkup({ reading: { questions: [{ policy: canRead }, { policy: isAdmin }] } }, [
        gate({ id: "a", element: marker() }),
      ]),
    );
  });

  it("unrecognised and toString", async () => {
    pin(
      "unrecognised and toString",
      await panelMarkup(asking, [hook("a", "Suspended"), hook("b", "toString")]),
    );
  });

  it("highlight 1 and a hook", async () => {
    pin(
      "highlight 1 and a hook",
      await panelMarkup(asking, [gate({ id: "a", element: marker() }), hook("b", "Allowed")]),
    );
  });

  it("only hooks (disabled title)", async () => {
    pin(
      "only hooks (disabled title)",
      await panelMarkup(asking, [hook("a", "Allowed"), hook("b", "Pending")]),
    );
  });

  it("questions absent, gates absent", async () => {
    pin("questions absent, gates absent", await panelMarkup({}));
  });

  it("questions absent, unsampled", async () => {
    pin(
      "questions absent, unsampled",
      await panelMarkup({ diagnostics: neverBuilt }, [gate({ id: "a", element: marker() })]),
    );
  });

  it("questions empty", async () => {
    pin(
      "questions empty",
      await panelMarkup({ reading: { questions: [] } }, [gate({ id: "a", element: marker() })]),
    );
  });

  it("scoped and unscoped", async () => {
    pin(
      "scoped and unscoped",
      await panelMarkup(
        {
          reading: {
            questions: [
              { policy: canRead },
              { policy: canRead, resource: { id: "doc-1" } },
              { policy: canRead, resource: { title: "Q3", owner: "alice" } },
            ],
          },
        },
        [
          gate({ id: "a", element: marker() }),
          gate({ id: "b", resource: { id: "doc-1" }, element: marker() }),
        ],
      ),
    );
  });
});
