/**
 * Pins the Guards panel's markup, whole, for the inputs ARCH-103 moves.
 *
 * Ported from `@qadi/devtools`'s `QuestionsPanel.feed.characterisation.test.tsx`, written on the phase base, before the gate
 * registry watch and the questions thunk became the dock model's gates feed. Every cell compares the panel root's
 * `outerHTML` whole, never by substring, through the public dock only: the thunk reaches the dock through `questionsProp`
 * and the registry is `makeGateRegistryDouble`'s. The two Stopped cells empty the stop's reason first, because it is a
 * stack trace naming checkout paths, and `DiagnosticsScreens.test.ts` pins the notice and its reason.
 *
 * The old file's dated exceptions stay: on 2026-12-01 the owner approved the `GOLDEN` values of cells 3, 5 and 6 showing the
 * thunk's view, where the poll's lack of a sample withheld it; on 2026-12-05 the owner approved "All 9 reasons are watched"
 * becoming "All 11 reasons are watched" (CCR-QD-536); no other word moved.
 *
 * Owner row 2 mounts the island in place of the old React dock: a re-render with new props is a `configure` of the mounted
 * dock. The island's panel is drawn with classes and the model's own words and no inline style, so each literal is the
 * island's markup for the same input and the same case: the words, test ids, attributes' values and order are the old
 * file's, read case by case against it in `122-test-map-guards.md`. The `GOLDEN` strings change only where rows 4, 5, 7,
 * 12 and 13 say (the tab is `Guards`; the pick button is the toolbar's toggle; a stop is one sentence in the root's alert
 * and the card is plain text) and where the lens's own words and the per-guard decision note are the island's (the
 * `unlocatable-effect-ui` choice).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { vi } from "vitest";
import { GatePolicy, hasPermission, hasRole, permission } from "@qadi/core";
import type { GateInstance, Policy } from "@qadi/core";
import type { DiagnosticsOptions, PortCallCollector } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import { makeGateRegistryDouble } from "../support/fixtures.ts";
import { gate as makeGate, marker, skewedState } from "../support/gatesInput.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { openGuards, questionsProp } from "../support/questionsInput.ts";

type DockInputs = NonNullable<Parameters<typeof mountDock>[0]>;

const canRead = hasPermission(permission("doc", "read"));
const isAdmin = hasRole("admin");

const gate = (fields: Omit<Partial<GateInstance>, "policy"> & { readonly id: string; readonly policy?: Policy }): GateInstance =>
  makeGate(fields.policy ?? canRead, fields);

/** A hook asks and has no element, so it is listed and cannot be pointed at. */
const hook = (id: string, state: string): GateInstance => skewedState(gate({ id, kind: "useCan" }), state);

/** A diagnostics layer that never builds, so the feed stays `Starting`: unsampled. */
const neverBuilt = { layer: Layer.effectDiscard(Effect.never) };

const ASKED = [{ policy: canRead }, { policy: canRead, resource: { id: "doc-1" } }, { policy: isAdmin }];

/** A fresh array each call, as `atoms.asked()` answers. */
const asked = () => ASKED.map((question) => ({ ...question }));

/** One identity, so a re-render restarts nothing. */
const live: DiagnosticsOptions = {};

/** A collector whose snapshot answers an empty log `after` times and then throws. */
const dying = (after: number): PortCallCollector => {
  let calls = 0;
  return {
    layer: Layer.empty,
    snapshot: Effect.sync(() => {
      calls += 1;
      if (calls > after) throw new Error("collector down");
      return { calls: [], dropped: 0, capacity: 10 };
    }),
  };
};

const a = gate({ id: "a", element: marker() });
const b = gate({ id: "b", resource: { id: "doc-1" }, element: marker() });
const c = { ...hook("c", "Denied"), policy: GatePolicy.Body({ policy: isAdmin }) };

/** The dock, once it has built its model and the Guards tab is open. */
const openPanel = async (options: DockInputs): Promise<MountedDock> => openGuards(await inAct(() => mountDock(options)));

const root = (dock: MountedDock): HTMLElement => {
  const found = dock.root.querySelector<HTMLElement>("[data-testid=qadi-questions]");
  if (found === null) throw new Error("no Guards panel");
  return found;
};

const settledAs = (dock: MountedDock, status: string) =>
  vi.waitFor(() => {
    assert.strictEqual(root(dock).getAttribute("data-diagnostics-status"), status);
  });

/** The panel's markup with the stop's reason emptied, for a poll that stopped. */
const withoutReason = (dock: MountedDock): string => {
  const clone = root(dock).cloneNode(true);
  assert.instanceOf(clone, HTMLElement);
  clone.querySelector("[data-testid='qadi-stop-reason']")?.replaceChildren();
  return clone.outerHTML;
};

const GOLDEN: Readonly<Record<string, string>> = {
  "1 thunk rows, live poll":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Live\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\">Highlight 1</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Can</span><span class=\"qd-ink--allow\" data-testid=\"qadi-instance-state\" data-treatment=\"Allow\">Allowed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">doc-1</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\">Highlight 1</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Can</span><span class=\"qd-ink--allow\" data-testid=\"qadi-instance-state\" data-treatment=\"Allow\">Allowed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>admin</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\" aria-disabled=\"true\" title=\"none of these guards has an element to point at\">Highlight 0</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">useCan</span><span class=\"qd-ink--deny\" data-testid=\"qadi-instance-state\" data-treatment=\"Deny\">Denied</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-unlocatable\">not locatable: headless, it has no node of its own</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 11 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 0 dehydrated entries have no seeding counted in this process.</div></div></div>",
  "2 thunk empty, live poll":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Live\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-questions-empty\">Nothing has been asked yet. A question appears here the first time a component reads its decision.</p><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 11 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 0 dehydrated entries have no seeding counted in this process.</div></div></div>",
  "3 thunk handed, poll starting":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Starting\"><div class=\"qd-card qd-wrap\" data-testid=\"qadi-diagnostics-starting\"><strong>Waiting for the first sample.</strong> Diagnostics has started and has not read anything yet. This screen fills in when the first sample arrives.</div><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\">Highlight 1</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Can</span><span class=\"qd-ink--allow\" data-testid=\"qadi-instance-state\" data-treatment=\"Allow\">Allowed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">doc-1</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-unmounted\">asked, nothing mounted</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>admin</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-unmounted\">asked, nothing mounted</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><span class=\"qd-muted\" data-testid=\"qadi-hydration-pending\">no counts read yet.</span></div></div>",
  "4 no thunk, live poll":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Live\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-questions-absent\">No atom set was handed to the dock. Pass <code>questions</code> — usually <code>atoms.asked()</code> — to list what has been asked.</p><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 11 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 0 dehydrated entries have no seeding counted in this process.</div></div></div>",
  "5 no thunk, poll starting":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Starting\"><div class=\"qd-card qd-wrap\" data-testid=\"qadi-diagnostics-starting\"><strong>Waiting for the first sample.</strong> Diagnostics has started and has not read anything yet. This screen fills in when the first sample arrives.</div><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-questions-absent\">No atom set was handed to the dock. Pass <code>questions</code> — usually <code>atoms.asked()</code> — to list what has been asked.</p><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><span class=\"qd-muted\" data-testid=\"qadi-hydration-pending\">no counts read yet.</span></div></div>",
  "6 thunk handed, stopped before a sample":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Stopped\"><section class=\"qd-stop\" data-testid=\"qadi-stop-card\"><p class=\"qd-stop-text\"><strong class=\"qd-stop-lead\">Diagnostics stopped.</strong> The sampler failed with an unexpected error before it took a reading, and is no longer polling. Nothing below was sampled by this dock.</p><button class=\"qd-button qd-stop-restart\" type=\"button\" data-testid=\"qadi-stop-restart\">Restart diagnostics</button><details class=\"qd-stop-why\"><summary class=\"qd-stop-summary\">Why diagnostics stopped</summary><pre class=\"qd-stop-reason qd-wrap\" data-testid=\"qadi-stop-reason\" role=\"group\" aria-label=\"Why diagnostics stopped\" tabindex=\"0\"></pre></details></section><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\">Highlight 1</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Can</span><span class=\"qd-ink--allow\" data-testid=\"qadi-instance-state\" data-treatment=\"Allow\">Allowed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">doc-1</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-unmounted\">asked, nothing mounted</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>admin</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-unmounted\">asked, nothing mounted</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><span class=\"qd-muted\" data-testid=\"qadi-hydration-pending\">no counts read yet.</span></div></div>",
  "7 thunk handed, stopped after a sample":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Stopped\"><section class=\"qd-stop\" data-testid=\"qadi-stop-card\"><p class=\"qd-stop-text\"><strong class=\"qd-stop-lead\">Diagnostics stopped.</strong> The sampler failed with an unexpected error and is no longer polling. The reading below is the last one it took and is not updating.</p><button class=\"qd-button qd-stop-restart\" type=\"button\" data-testid=\"qadi-stop-restart\">Restart diagnostics</button><details class=\"qd-stop-why\"><summary class=\"qd-stop-summary\">Why diagnostics stopped</summary><pre class=\"qd-stop-reason qd-wrap\" data-testid=\"qadi-stop-reason\" role=\"group\" aria-label=\"Why diagnostics stopped\" tabindex=\"0\"></pre></details></section><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\">Highlight 1</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Can</span><span class=\"qd-ink--allow\" data-testid=\"qadi-instance-state\" data-treatment=\"Allow\">Allowed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">doc-1</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\">Highlight 1</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Can</span><span class=\"qd-ink--allow\" data-testid=\"qadi-instance-state\" data-treatment=\"Allow\">Allowed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>admin</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\" aria-disabled=\"true\" title=\"none of these guards has an element to point at\">Highlight 0</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">useCan</span><span class=\"qd-ink--deny\" data-testid=\"qadi-instance-state\" data-treatment=\"Deny\">Denied</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-unlocatable\">not locatable: headless, it has no node of its own</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 11 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 0 dehydrated entries have no seeding counted in this process.</div></div></div>",
  "8 a supplied list wins over the thunk":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Live\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>admin</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\" aria-disabled=\"true\" title=\"none of these guards has an element to point at\">Highlight 0</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">useCan</span><span class=\"qd-ink--deny\" data-testid=\"qadi-instance-state\" data-treatment=\"Deny\">Denied</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-unlocatable\">not locatable: headless, it has no node of its own</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 11 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 0 dehydrated entries have no seeding counted in this process.</div></div></div>",
  "9 a re-render swaps the thunk":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Live\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>admin</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\" aria-disabled=\"true\" title=\"none of these guards has an element to point at\">Highlight 0</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">useCan</span><span class=\"qd-ink--deny\" data-testid=\"qadi-instance-state\" data-treatment=\"Deny\">Denied</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-unlocatable\">not locatable: headless, it has no node of its own</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 11 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 0 dehydrated entries have no seeding counted in this process.</div></div></div>",
  "10 a re-render removes the thunk":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Live\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-questions-absent\">No atom set was handed to the dock. Pass <code>questions</code> — usually <code>atoms.asked()</code> — to list what has been asked.</p><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 11 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 0 dehydrated entries have no seeding counted in this process.</div></div></div>",
  "11 instances throws at build":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Live\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><p class=\"qd-muted qd-ink--error qd-wrap\" data-testid=\"qadi-gates-failed\">The registry handed to the dock threw, so who is asking cannot be shown: Error: registry down</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">doc-1</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>admin</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 11 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 0 dehydrated entries have no seeding counted in this process.</div></div></div>",
  "12 instances throws after mount, announced":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Live\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><p class=\"qd-muted qd-ink--error qd-wrap\" data-testid=\"qadi-gates-failed\">The registry handed to the dock threw, so who is asking cannot be shown: Error: registry down</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">doc-1</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>admin</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 11 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 0 dehydrated entries have no seeding counted in this process.</div></div></div>",
  "13 a silent mend is not read by a re-render with unchanged inputs":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Live\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><p class=\"qd-muted qd-ink--error qd-wrap\" data-testid=\"qadi-gates-failed\">The registry handed to the dock threw, so who is asking cannot be shown: Error: registry down</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">doc-1</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>admin</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 11 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 0 dehydrated entries have no seeding counted in this process.</div></div></div>",
  "14 an announced mend":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Live\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\">Highlight 1</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Can</span><span class=\"qd-ink--allow\" data-testid=\"qadi-instance-state\" data-treatment=\"Allow\">Allowed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Can</span><span class=\"qd-ink--allow\" data-testid=\"qadi-instance-state\" data-treatment=\"Allow\">Allowed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-unlocatable\">not locatable: headless, it has no node of its own</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">doc-1</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\">Highlight 1</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Can</span><span class=\"qd-ink--allow\" data-testid=\"qadi-instance-state\" data-treatment=\"Allow\">Allowed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>admin</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-unmounted\">asked, nothing mounted</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 11 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 0 dehydrated entries have no seeding counted in this process.</div></div></div>",
  "15 subscribe throws at build":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Live\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><p class=\"qd-muted qd-ink--error qd-wrap\" data-testid=\"qadi-gates-failed\">The registry handed to the dock threw, so who is asking cannot be shown: Error: subscribe down</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">doc-1</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>admin</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 11 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 0 dehydrated entries have no seeding counted in this process.</div></div></div>",
  "16 a re-render subscribes again and mends":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Live\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\">Highlight 1</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Can</span><span class=\"qd-ink--allow\" data-testid=\"qadi-instance-state\" data-treatment=\"Allow\">Allowed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">doc-1</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\">Highlight 1</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Can</span><span class=\"qd-ink--allow\" data-testid=\"qadi-instance-state\" data-treatment=\"Allow\">Allowed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>admin</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-unmounted\">asked, nothing mounted</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 11 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 0 dehydrated entries have no seeding counted in this process.</div></div></div>",
  "17 a re-render swaps the registry":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Live\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-unmounted\">asked, nothing mounted</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">doc-1</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\">Highlight 1</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">Can</span><span class=\"qd-ink--allow\" data-testid=\"qadi-instance-state\" data-treatment=\"Allow\">Allowed</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>admin</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span><button class=\"qd-button\" type=\"button\" data-testid=\"qadi-highlight\" aria-disabled=\"true\" title=\"none of these guards has an element to point at\">Highlight 0</button></div><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-instance\"><span class=\"qd-muted qd-small\">useCan</span><span class=\"qd-ink--deny\" data-testid=\"qadi-instance-state\" data-treatment=\"Deny\">Denied</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-unlocatable\">not locatable: headless, it has no node of its own</span><span class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-instance-no-decision\">this gate reported no decision id</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 11 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 0 dehydrated entries have no seeding counted in this process.</div></div></div>",
  "18 a registry that throws what cannot be described":
    "<div class=\"qd-guards\" data-testid=\"qadi-questions\" data-diagnostics-status=\"Live\"><p class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-keying-note\">One row per <em>question</em>, not per component. Atoms are keyed structurally, so ten gates on the same policy are one atom — that is what the evaluator sees. The guards asking each question are listed underneath.</p><p class=\"qd-muted qd-ink--error qd-wrap\" data-testid=\"qadi-gates-failed\">The registry handed to the dock threw, so who is asking cannot be shown: a value that could not be described</p><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>doc:read</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">doc-1</span></div></div><div data-testid=\"qadi-question-block\"><div class=\"qd-guard-line\" data-testid=\"qadi-question\"><span>admin</span><span class=\"qd-muted qd-small\" data-testid=\"qadi-question-scope\">no resource</span></div></div><div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 11 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 0 dehydrated entries have no seeding counted in this process.</div></div></div>",
};

const pin = (name: string, actual: string): void => {
  assert.strictEqual(actual, GOLDEN[name]);
};

describe("the questions panel's moved inputs, byte for byte", () => {
  it("1 thunk rows, live poll", async () => {
    const guards = makeGateRegistryDouble([a, b, c]);
    const dock = await openPanel(questionsProp({ gates: guards.registry, diagnostics: live }, asked));
    await settledAs(dock, "Live");
    pin("1 thunk rows, live poll", root(dock).outerHTML);
  });

  it("2 thunk empty, live poll", async () => {
    const guards = makeGateRegistryDouble([a]);
    const dock = await openPanel(questionsProp({ gates: guards.registry, diagnostics: live }, () => []));
    await settledAs(dock, "Live");
    pin("2 thunk empty, live poll", root(dock).outerHTML);
  });

  it("3 thunk handed, poll starting", async () => {
    const guards = makeGateRegistryDouble([a]);
    const dock = await openPanel(questionsProp({ gates: guards.registry, diagnostics: neverBuilt }, asked));
    pin("3 thunk handed, poll starting", root(dock).outerHTML);
  });

  it("4 no thunk, live poll", async () => {
    const guards = makeGateRegistryDouble([a]);
    const dock = await openPanel({ gates: guards.registry, diagnostics: live });
    await settledAs(dock, "Live");
    pin("4 no thunk, live poll", root(dock).outerHTML);
  });

  it("5 no thunk, poll starting", async () => {
    const guards = makeGateRegistryDouble([a]);
    const dock = await openPanel({ gates: guards.registry, diagnostics: neverBuilt });
    pin("5 no thunk, poll starting", root(dock).outerHTML);
  });

  it("6 thunk handed, stopped before a sample", async () => {
    const guards = makeGateRegistryDouble([a]);
    const dock = await openPanel(questionsProp({ gates: guards.registry, diagnostics: { collector: dying(0) } }, asked));
    await settledAs(dock, "Stopped");
    pin("6 thunk handed, stopped before a sample", withoutReason(dock));
  });

  it("7 thunk handed, stopped after a sample", async () => {
    const guards = makeGateRegistryDouble([a, b, c]);
    const dock = await openPanel(
      questionsProp({ gates: guards.registry, diagnostics: { collector: dying(1), intervalMillis: 10 } }, asked),
    );
    await settledAs(dock, "Stopped");
    pin("7 thunk handed, stopped after a sample", withoutReason(dock));
  });

  it("8 a supplied list wins over the thunk", async () => {
    const guards = makeGateRegistryDouble([a, c]);
    const dock = await openPanel(
      questionsProp({ gates: guards.registry, diagnostics: live, reading: { questions: [{ policy: isAdmin }] } }, asked),
    );
    await settledAs(dock, "Live");
    pin("8 a supplied list wins over the thunk", root(dock).outerHTML);
  });

  it("9 a re-render swaps the thunk", async () => {
    const guards = makeGateRegistryDouble([a, c]);
    const dock = await openPanel(questionsProp({ gates: guards.registry, diagnostics: live }, asked));
    await settledAs(dock, "Live");
    await inAct(() =>
      dock.handle.configure(questionsProp({ gates: guards.registry, diagnostics: live }, () => [{ policy: isAdmin }])),
    );
    await settledAs(dock, "Live");
    pin("9 a re-render swaps the thunk", root(dock).outerHTML);
  });

  it("10 a re-render removes the thunk", async () => {
    const guards = makeGateRegistryDouble([a]);
    const dock = await openPanel(questionsProp({ gates: guards.registry, diagnostics: live }, asked));
    await settledAs(dock, "Live");
    await inAct(() => dock.handle.configure({ gates: guards.registry, diagnostics: live }));
    await settledAs(dock, "Live");
    pin("10 a re-render removes the thunk", root(dock).outerHTML);
  });

  /** A healthy panel that then loses its registry: `instances` throws and a change announces it. */
  const failedAfterMount = async (guards: ReturnType<typeof makeGateRegistryDouble>) => {
    const dock = await openPanel(questionsProp({ gates: guards.registry, diagnostics: live }, asked));
    await settledAs(dock, "Live");
    await inAct(() => {
      guards.failReads("registry down");
      guards.add(gate({ id: "d" }));
    });
    return dock;
  };

  it("11 instances throws at build", async () => {
    const guards = makeGateRegistryDouble([a, b]);
    guards.failReads("registry down");
    const dock = await openPanel(questionsProp({ gates: guards.registry, diagnostics: live }, asked));
    await settledAs(dock, "Live");
    pin("11 instances throws at build", root(dock).outerHTML);
  });

  it("12 instances throws after mount, announced", async () => {
    const dock = await failedAfterMount(makeGateRegistryDouble([a, b]));
    pin("12 instances throws after mount, announced", root(dock).outerHTML);
  });

  it("13 a silent mend is not read by a re-render with unchanged inputs", async () => {
    const guards = makeGateRegistryDouble([a, b]);
    const dock = await failedAfterMount(guards);
    await inAct(() => guards.mendReadsQuietly());
    await inAct(() => dock.handle.configure({ ...questionsProp({ gates: guards.registry, diagnostics: live }, asked), reading: {} }));
    pin("13 a silent mend is not read by a re-render with unchanged inputs", root(dock).outerHTML);
  });

  it("14 an announced mend", async () => {
    const guards = makeGateRegistryDouble([a, b]);
    const dock = await failedAfterMount(guards);
    await inAct(() => guards.mendReads());
    pin("14 an announced mend", root(dock).outerHTML);
  });

  it("15 subscribe throws at build", async () => {
    const guards = makeGateRegistryDouble([a, b]);
    guards.failSubscribe("subscribe down");
    const dock = await openPanel(questionsProp({ gates: guards.registry, diagnostics: live }, asked));
    await settledAs(dock, "Live");
    pin("15 subscribe throws at build", root(dock).outerHTML);
  });

  it("16 a re-render subscribes again and mends", async () => {
    const guards = makeGateRegistryDouble([a, b]);
    guards.failSubscribe("subscribe down");
    const dock = await openPanel(questionsProp({ gates: guards.registry, diagnostics: live }, asked));
    await settledAs(dock, "Live");
    await inAct(() => guards.mendSubscribe());
    await inAct(() => dock.handle.configure({ ...questionsProp({ gates: guards.registry, diagnostics: live }, asked), reading: {} }));
    pin("16 a re-render subscribes again and mends", root(dock).outerHTML);
  });

  it("17 a re-render swaps the registry", async () => {
    const first = makeGateRegistryDouble([a]);
    const second = makeGateRegistryDouble([b, c]);
    const dock = await openPanel(questionsProp({ gates: first.registry, diagnostics: live }, asked));
    await settledAs(dock, "Live");
    await inAct(() => dock.handle.configure(questionsProp({ gates: second.registry, diagnostics: live }, asked)));
    pin("17 a re-render swaps the registry", root(dock).outerHTML);
  });

  it("18 a registry that throws what cannot be described", async () => {
    const unrenderable = new Proxy(
      {},
      {
        get: () => {
          throw new Error("a getter that throws");
        },
        getPrototypeOf: () => {
          throw new Error("a trap that throws");
        },
        ownKeys: () => {
          throw new Error("a trap that throws");
        },
      },
    );
    const guards = makeGateRegistryDouble([a, b]);
    guards.failReads(unrenderable);
    const dock = await openPanel(questionsProp({ gates: guards.registry, diagnostics: live }, asked));
    await settledAs(dock, "Live");
    pin("18 a registry that throws what cannot be described", root(dock).outerHTML);
  });
});
