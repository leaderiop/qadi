/**
 * Pins the Services panel's markup, whole, as the island renders it.
 *
 * Ported from `@qadi/devtools`'s `ServicesPanel.characterisation.test.tsx`, which compared the panel root's `outerHTML` to
 * a literal per case, written on the phase base before each port card's join moved into the model. The island's panel is
 * drawn with classes and the model's own words and no inline style (owner row 2, the CSSOM-only rule), so each literal is
 * the island's markup for the same input and the same case: the words, test ids, attributes' values and order are the old
 * file's, read case by case against it in `122-test-map-panels.md`. The Services tab is a tab (row 4); a service that is
 * not a port reads `not a port` (row 11), as the model decides it. Every cell is compared whole, never by substring.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schedule from "effect/Schedule";
import { AttributeResolverNone, attributeResolverRetrying } from "@qadi/core";
import { WiringRead, wiringReport } from "@qadi/devtools";
import type { PortActivity, PortCall, PortCallLog, WiringReport } from "@qadi/devtools";
import { goTo, openDock } from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { inAct } from "../dock/act.ts";

type DockInputs = NonNullable<Parameters<typeof mountDock>[0]>;

/** A diagnostics layer that never builds, so the feed stays `Starting`: unsampled. */
const neverBuilt = { layer: Layer.effectDiscard(Effect.never) };

/** The dock, on its Services tab, and the panel root's markup. */
const servicesMarkup = async (props: DockInputs): Promise<string> => {
  const dock: MountedDock = await inAct(() => mountDock(props));
  await openDock(dock);
  await goTo(dock, "Services");
  const panel = dock.root.querySelector("[data-testid=qadi-services]");
  if (panel === null) throw new Error("no services panel");
  return panel.outerHTML;
};

/**
 * R9: one report reaching every state word, in the real order. The cache is the
 * only part a cell varies: absent, sized or present with no size.
 */
const r9 = (cache: WiringReport["cache"]): WiringReport => ({
  ports: [
    {
      port: "AttributeResolver",
      name: "attributeResolverFromRecord",
      required: true,
      present: true,
      defaulted: false,
      consequence: "the AttributeResolver consequence",
    },
    {
      port: "DecisionHistory",
      name: "DecisionHistoryNone (retrying)",
      required: true,
      present: true,
      defaulted: true,
      consequence: "the DecisionHistory consequence",
    },
    {
      port: "RelationshipResolver",
      name: undefined,
      required: true,
      present: true,
      defaulted: true,
      consequence: "the RelationshipResolver consequence",
    },
    {
      port: "CustomPredicate",
      name: undefined,
      required: true,
      present: true,
      defaulted: undefined,
      consequence: "the CustomPredicate consequence",
    },
    {
      port: "SignatureHistory",
      name: undefined,
      required: true,
      present: false,
      defaulted: undefined,
      consequence: "the SignatureHistory consequence",
    },
    {
      port: "EvaluationId",
      name: "ids",
      required: true,
      present: true,
      defaulted: undefined,
      consequence: "the EvaluationId consequence",
    },
    {
      port: "CurrentSubject",
      name: undefined,
      required: true,
      present: true,
      defaulted: undefined,
      consequence: "the CurrentSubject consequence",
    },
    {
      port: "DecisionCache",
      name: undefined,
      required: false,
      present: false,
      defaulted: undefined,
      consequence: "the DecisionCache consequence",
    },
    {
      port: "DecisionSink",
      name: undefined,
      required: false,
      present: true,
      defaulted: undefined,
      consequence: "the DecisionSink consequence",
    },
  ],
  cache,
});

const ABSENT_CACHE: WiringReport["cache"] = { present: false, size: undefined };
const SIZED_CACHE: WiringReport["cache"] = { present: true, size: 7 };
const UNSIZED_CACHE: WiringReport["cache"] = { present: true, size: undefined };

const NO_ACTIVITY: ReadonlyArray<PortActivity> = [];

/** A: every suffix once or not, the counts 12, 1 and 0, and no SignatureHistory entry. */
const ACTIVITY: ReadonlyArray<PortActivity> = [
  { port: "AttributeResolver", calls: 12, retries: 2, timeouts: 1, translationCalls: 3 },
  { port: "DecisionHistory", calls: 1, retries: 0, timeouts: 0, translationCalls: 0 },
  { port: "RelationshipResolver", calls: 0, retries: 0, timeouts: 0, translationCalls: 2 },
  { port: "CustomPredicate", calls: 0, retries: 3, timeouts: 0, translationCalls: 0 },
];

const ATTRIBUTE_ONLY: ReadonlyArray<PortActivity> = [
  { port: "AttributeResolver", calls: 5, retries: 0, timeouts: 0, translationCalls: 0 },
];

/** Two entries for one port: the first one is what a card shows. */
const DUPLICATED: ReadonlyArray<PortActivity> = [
  { port: "AttributeResolver", calls: 1, retries: 0, timeouts: 0, translationCalls: 0 },
  { port: "AttributeResolver", calls: 9, retries: 4, timeouts: 4, translationCalls: 4 },
];

const logOf = (calls: ReadonlyArray<PortCall>): PortCallLog => ({
  calls,
  dropped: 0,
  capacity: 200,
});

/** A two-row report: a port and the cache row, so a call for any other port has no card. */
const SMALL_REPORT: WiringReport = {
  ports: [
    {
      port: "AttributeResolver",
      name: "attributeResolverFromRecord",
      required: true,
      present: true,
      defaulted: false,
      consequence: "the AttributeResolver consequence",
    },
    {
      port: "DecisionCache",
      name: undefined,
      required: false,
      present: false,
      defaulted: undefined,
      consequence: "the DecisionCache consequence",
    },
  ],
  cache: ABSENT_CACHE,
};

const row = { span: "s", traceId: "trace-1", spanId: "span-1", subjectId: "alice" };

/**
 * C, oldest first (the panel reverses). Eight AttributeResolver calls, of which the
 * newest five are shown: they reach `translation`, `served`, no label for an evaluation
 * or an unrecorded interpreter, attempts 3, 1 and unrecorded, and durations 12.34, 1.25,
 * 0 and unrecorded.
 */
const ATTRIBUTE_CALLS: ReadonlyArray<PortCall> = [
  { ...row, _tag: "AttributeResolver", at: 1, durationMillis: 5, attribute: "a1", resolved: true },
  { ...row, _tag: "AttributeResolver", at: 2, durationMillis: 5, attribute: "a2", resolved: true },
  { ...row, _tag: "AttributeResolver", at: 3, durationMillis: 5, attribute: "a3", resolved: true },
  {
    ...row,
    _tag: "AttributeResolver",
    at: 4,
    durationMillis: 12.34,
    attribute: "a4",
    resolved: true,
    interpreter: "toPredicate",
    attempts: 3,
  },
  {
    ...row,
    _tag: "AttributeResolver",
    at: 5,
    durationMillis: 1.25,
    attribute: "a5",
    resolved: false,
    interpreter: "remote",
    attempts: 1,
  },
  {
    ...row,
    _tag: "AttributeResolver",
    at: 6,
    durationMillis: 0,
    attribute: "a6",
    resolved: true,
    interpreter: "evaluate",
  },
  { ...row, _tag: "AttributeResolver", at: 7, durationMillis: undefined },
  {
    ...row,
    _tag: "AttributeResolver",
    at: 8,
    durationMillis: 2,
    attribute: "a8",
    resolved: true,
    attempts: 2,
  },
];

/** Exactly five DecisionHistory calls: the limit itself, so no overflow row. */
const HISTORY_CALLS: ReadonlyArray<PortCall> = [1, 2, 3, 4, 5].map(
  (n): PortCall => ({
    ...row,
    _tag: "DecisionHistory",
    at: n,
    durationMillis: n,
    event: `event${String(n)}`,
    resourceId: "doc-1",
    answer: "Acted",
  }),
);

/** Six RelationshipResolver calls: one over the limit, so `and 1 earlier`. */
const RELATIONSHIP_CALLS: ReadonlyArray<PortCall> = [1, 2, 3, 4, 5, 6].map(
  (n): PortCall => ({
    ...row,
    _tag: "RelationshipResolver",
    at: n,
    durationMillis: n,
    relation: `rel${String(n)}`,
    resourceId: "team-1",
    answer: "Related",
  }),
);

const CUSTOM_CALLS: ReadonlyArray<PortCall> = [
  { ...row, _tag: "CustomPredicate", at: 1, durationMillis: 1, name: "isBusinessHours", answer: true },
];

/** All of C. SignatureHistory has none: a port with no calls in a non-empty log. */
const ALL_CALLS: ReadonlyArray<PortCall> = [
  ...ATTRIBUTE_CALLS,
  ...HISTORY_CALLS,
  ...RELATIONSHIP_CALLS,
  ...CUSTOM_CALLS,
];


const GOLDEN: Readonly<Record<string, string>> = {
  "1 not handed, sampled":
    "<div class=\"qd-services\" data-testid=\"qadi-services\" data-diagnostics-status=\"Off\"><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-wiring-absent\">No layer was handed to the dock, so which implementation is behind each port cannot be shown. Pass <code>diagnostics={{ layer }}</code>, or a <code>wiring</code> report read elsewhere.</p><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-activity-scope\">Call counts are process-wide aggregates — not per request, and not per decision. Correlating a call with one evaluation would mean threading a collector through the evaluator, which risks the short-circuit guarantee for a debug view. The listed calls are read from spans instead, and are the recent ones rather than all of them.</p></div>",
  "2 not handed, unsampled":
    "<div class=\"qd-services\" data-testid=\"qadi-services\" data-diagnostics-status=\"Starting\"><div class=\"qd-card qd-wrap\" data-testid=\"qadi-diagnostics-starting\"><strong>Waiting for the first sample.</strong> Diagnostics has started and has not read anything yet. This screen fills in when the first sample arrives.</div><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-activity-scope\">Call counts are process-wide aggregates — not per request, and not per decision. Correlating a call with one evaluation would mean threading a collector through the evaluator, which risks the short-circuit guarantee for a debug view. The listed calls are read from spans instead, and are the recent ones rather than all of them.</p></div>",
  "3 failed, sampled":
    "<div class=\"qd-services\" data-testid=\"qadi-services\" data-diagnostics-status=\"Off\"><p class=\"qd-muted qd-ink--error qd-wrap\" data-testid=\"qadi-wiring-failed\">The layer handed to the dock failed to build, so which implementation is behind each port cannot be shown: boom: layer refused</p><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-activity-scope\">Call counts are process-wide aggregates — not per request, and not per decision. Correlating a call with one evaluation would mean threading a collector through the evaluator, which risks the short-circuit guarantee for a debug view. The listed calls are read from spans instead, and are the recent ones rather than all of them.</p></div>",
  "4 failed, unsampled":
    "<div class=\"qd-services\" data-testid=\"qadi-services\" data-diagnostics-status=\"Starting\"><div class=\"qd-card qd-wrap\" data-testid=\"qadi-diagnostics-starting\"><strong>Waiting for the first sample.</strong> Diagnostics has started and has not read anything yet. This screen fills in when the first sample arrives.</div><p class=\"qd-muted qd-ink--error qd-wrap\" data-testid=\"qadi-wiring-failed\">The layer handed to the dock failed to build, so which implementation is behind each port cannot be shown: boom: layer refused</p><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-activity-scope\">Call counts are process-wide aggregates — not per request, and not per decision. Correlating a call with one evaluation would mean threading a collector through the evaluator, which risks the short-circuit guarantee for a debug view. The listed calls are read from spans instead, and are the recent ones rather than all of them.</p></div>",
  "5 nine rows, nothing read, sampled":
    "<div class=\"qd-services\" data-testid=\"qadi-services\" data-diagnostics-status=\"Off\"><section class=\"qd-cards\" role=\"region\" aria-label=\"Wired services\"><h2 class=\"qd-heading\">Services</h2><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"AttributeResolver\" data-defaulted=\"false\"><div class=\"qd-card-head\"><strong>AttributeResolver</strong><span data-testid=\"qadi-port-state\">attributeResolverFromRecord</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">if defaulted: the AttributeResolver consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionHistory\" data-defaulted=\"true\"><div class=\"qd-card-head\"><strong>DecisionHistory</strong><span data-testid=\"qadi-port-state\">defaulted — DecisionHistoryNone (retrying)</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap qd-ink--error\" data-testid=\"qadi-port-consequence\">the DecisionHistory consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"RelationshipResolver\" data-defaulted=\"true\"><div class=\"qd-card-head\"><strong>RelationshipResolver</strong><span data-testid=\"qadi-port-state\">defaulted — unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap qd-ink--error\" data-testid=\"qadi-port-consequence\">the RelationshipResolver consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"CustomPredicate\"><div class=\"qd-card-head\"><strong>CustomPredicate</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the CustomPredicate consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"SignatureHistory\"><div class=\"qd-card-head\"><strong>SignatureHistory</strong><span data-testid=\"qadi-port-state\">not provided to this reader</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the SignatureHistory consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"EvaluationId\"><div class=\"qd-card-head\"><strong>EvaluationId</strong><span data-testid=\"qadi-port-state\">ids</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the EvaluationId consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"CurrentSubject\"><div class=\"qd-card-head\"><strong>CurrentSubject</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the CurrentSubject consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionCache\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-port-state\">absent</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the DecisionCache consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionSink\"><div class=\"qd-card-head\"><strong>DecisionSink</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the DecisionSink consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-cache-card\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-cache-size\">absent</span></div><div class=\"qd-muted qd-wrap\">Bounded by capacity and evicted by insertion order — there is no time-to-live. Flushing a cache differs from clearing this panel's log.</div></section></section><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-activity-scope\">Call counts are process-wide aggregates — not per request, and not per decision. Correlating a call with one evaluation would mean threading a collector through the evaluator, which risks the short-circuit guarantee for a debug view. The listed calls are read from spans instead, and are the recent ones rather than all of them.</p></div>",
  "6 nine rows, unsampled":
    "<div class=\"qd-services\" data-testid=\"qadi-services\" data-diagnostics-status=\"Starting\"><div class=\"qd-card qd-wrap\" data-testid=\"qadi-diagnostics-starting\"><strong>Waiting for the first sample.</strong> Diagnostics has started and has not read anything yet. This screen fills in when the first sample arrives.</div><section class=\"qd-cards\" role=\"region\" aria-label=\"Wired services\"><h2 class=\"qd-heading\">Services</h2><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"AttributeResolver\" data-defaulted=\"false\"><div class=\"qd-card-head\"><strong>AttributeResolver</strong><span data-testid=\"qadi-port-state\">attributeResolverFromRecord</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">no activity reading</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">if defaulted: the AttributeResolver consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionHistory\" data-defaulted=\"true\"><div class=\"qd-card-head\"><strong>DecisionHistory</strong><span data-testid=\"qadi-port-state\">defaulted — DecisionHistoryNone (retrying)</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">no activity reading</span></div><div class=\"qd-muted qd-wrap qd-ink--error\" data-testid=\"qadi-port-consequence\">the DecisionHistory consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"RelationshipResolver\" data-defaulted=\"true\"><div class=\"qd-card-head\"><strong>RelationshipResolver</strong><span data-testid=\"qadi-port-state\">defaulted — unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">no activity reading</span></div><div class=\"qd-muted qd-wrap qd-ink--error\" data-testid=\"qadi-port-consequence\">the RelationshipResolver consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"CustomPredicate\"><div class=\"qd-card-head\"><strong>CustomPredicate</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">no activity reading</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the CustomPredicate consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"SignatureHistory\"><div class=\"qd-card-head\"><strong>SignatureHistory</strong><span data-testid=\"qadi-port-state\">not provided to this reader</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">no activity reading</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the SignatureHistory consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"EvaluationId\"><div class=\"qd-card-head\"><strong>EvaluationId</strong><span data-testid=\"qadi-port-state\">ids</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">no activity reading</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the EvaluationId consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"CurrentSubject\"><div class=\"qd-card-head\"><strong>CurrentSubject</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">no activity reading</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the CurrentSubject consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionCache\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-port-state\">absent</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">no activity reading</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the DecisionCache consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionSink\"><div class=\"qd-card-head\"><strong>DecisionSink</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">no activity reading</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the DecisionSink consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-cache-card\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-cache-size\">absent</span></div><div class=\"qd-muted qd-wrap\">Bounded by capacity and evicted by insertion order — there is no time-to-live. Flushing a cache differs from clearing this panel's log.</div></section></section><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-activity-scope\">Call counts are process-wide aggregates — not per request, and not per decision. Correlating a call with one evaluation would mean threading a collector through the evaluator, which risks the short-circuit guarantee for a debug view. The listed calls are read from spans instead, and are the recent ones rather than all of them.</p></div>",
  "7 one activity entry, unsampled":
    "<div class=\"qd-services\" data-testid=\"qadi-services\" data-diagnostics-status=\"Starting\"><div class=\"qd-card qd-wrap\" data-testid=\"qadi-diagnostics-starting\"><strong>Waiting for the first sample.</strong> Diagnostics has started and has not read anything yet. This screen fills in when the first sample arrives.</div><section class=\"qd-cards\" role=\"region\" aria-label=\"Wired services\"><h2 class=\"qd-heading\">Services</h2><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"AttributeResolver\" data-defaulted=\"false\"><div class=\"qd-card-head\"><strong>AttributeResolver</strong><span data-testid=\"qadi-port-state\">attributeResolverFromRecord</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">5 calls</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">if defaulted: the AttributeResolver consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionHistory\" data-defaulted=\"true\"><div class=\"qd-card-head\"><strong>DecisionHistory</strong><span data-testid=\"qadi-port-state\">defaulted — DecisionHistoryNone (retrying)</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap qd-ink--error\" data-testid=\"qadi-port-consequence\">the DecisionHistory consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"RelationshipResolver\" data-defaulted=\"true\"><div class=\"qd-card-head\"><strong>RelationshipResolver</strong><span data-testid=\"qadi-port-state\">defaulted — unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap qd-ink--error\" data-testid=\"qadi-port-consequence\">the RelationshipResolver consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"CustomPredicate\"><div class=\"qd-card-head\"><strong>CustomPredicate</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the CustomPredicate consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"SignatureHistory\"><div class=\"qd-card-head\"><strong>SignatureHistory</strong><span data-testid=\"qadi-port-state\">not provided to this reader</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the SignatureHistory consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"EvaluationId\"><div class=\"qd-card-head\"><strong>EvaluationId</strong><span data-testid=\"qadi-port-state\">ids</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the EvaluationId consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"CurrentSubject\"><div class=\"qd-card-head\"><strong>CurrentSubject</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the CurrentSubject consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionCache\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-port-state\">absent</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the DecisionCache consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionSink\"><div class=\"qd-card-head\"><strong>DecisionSink</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the DecisionSink consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-cache-card\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-cache-size\">absent</span></div><div class=\"qd-muted qd-wrap\">Bounded by capacity and evicted by insertion order — there is no time-to-live. Flushing a cache differs from clearing this panel's log.</div></section></section><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-activity-scope\">Call counts are process-wide aggregates — not per request, and not per decision. Correlating a call with one evaluation would mean threading a collector through the evaluator, which risks the short-circuit guarantee for a debug view. The listed calls are read from spans instead, and are the recent ones rather than all of them.</p></div>",
  "8 every suffix and a sized cache":
    "<div class=\"qd-services\" data-testid=\"qadi-services\" data-diagnostics-status=\"Off\"><section class=\"qd-cards\" role=\"region\" aria-label=\"Wired services\"><h2 class=\"qd-heading\">Services</h2><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"AttributeResolver\" data-defaulted=\"false\"><div class=\"qd-card-head\"><strong>AttributeResolver</strong><span data-testid=\"qadi-port-state\">attributeResolverFromRecord</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">12 calls · 3 from translation · 2 retried · 1 timed out</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">if defaulted: the AttributeResolver consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionHistory\" data-defaulted=\"true\"><div class=\"qd-card-head\"><strong>DecisionHistory</strong><span data-testid=\"qadi-port-state\">defaulted — DecisionHistoryNone (retrying)</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">1 call</span></div><div class=\"qd-muted qd-wrap qd-ink--error\" data-testid=\"qadi-port-consequence\">the DecisionHistory consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"RelationshipResolver\" data-defaulted=\"true\"><div class=\"qd-card-head\"><strong>RelationshipResolver</strong><span data-testid=\"qadi-port-state\">defaulted — unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">0 calls · 2 from translation</span></div><div class=\"qd-muted qd-wrap qd-ink--error\" data-testid=\"qadi-port-consequence\">the RelationshipResolver consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"CustomPredicate\"><div class=\"qd-card-head\"><strong>CustomPredicate</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">0 calls · 3 retried</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the CustomPredicate consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"SignatureHistory\"><div class=\"qd-card-head\"><strong>SignatureHistory</strong><span data-testid=\"qadi-port-state\">not provided to this reader</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the SignatureHistory consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"EvaluationId\"><div class=\"qd-card-head\"><strong>EvaluationId</strong><span data-testid=\"qadi-port-state\">ids</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the EvaluationId consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"CurrentSubject\"><div class=\"qd-card-head\"><strong>CurrentSubject</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the CurrentSubject consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionCache\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-port-state\">absent</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the DecisionCache consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionSink\"><div class=\"qd-card-head\"><strong>DecisionSink</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the DecisionSink consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-cache-card\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-cache-size\">7 completed entries</span></div><div class=\"qd-muted qd-wrap\">Bounded by capacity and evicted by insertion order — there is no time-to-live. Flushing a cache differs from clearing this panel's log.</div></section></section><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-activity-scope\">Call counts are process-wide aggregates — not per request, and not per decision. Correlating a call with one evaluation would mean threading a collector through the evaluator, which risks the short-circuit guarantee for a debug view. The listed calls are read from spans instead, and are the recent ones rather than all of them.</p></div>",
  "9 collected, none for any port":
    "<div class=\"qd-services\" data-testid=\"qadi-services\" data-diagnostics-status=\"Off\"><section class=\"qd-cards\" role=\"region\" aria-label=\"Wired services\"><h2 class=\"qd-heading\">Services</h2><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"AttributeResolver\" data-defaulted=\"false\"><div class=\"qd-card-head\"><strong>AttributeResolver</strong><span data-testid=\"qadi-port-state\">attributeResolverFromRecord</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">if defaulted: the AttributeResolver consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionHistory\" data-defaulted=\"true\"><div class=\"qd-card-head\"><strong>DecisionHistory</strong><span data-testid=\"qadi-port-state\">defaulted — DecisionHistoryNone (retrying)</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap qd-ink--error\" data-testid=\"qadi-port-consequence\">the DecisionHistory consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"RelationshipResolver\" data-defaulted=\"true\"><div class=\"qd-card-head\"><strong>RelationshipResolver</strong><span data-testid=\"qadi-port-state\">defaulted — unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap qd-ink--error\" data-testid=\"qadi-port-consequence\">the RelationshipResolver consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"CustomPredicate\"><div class=\"qd-card-head\"><strong>CustomPredicate</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the CustomPredicate consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"SignatureHistory\"><div class=\"qd-card-head\"><strong>SignatureHistory</strong><span data-testid=\"qadi-port-state\">not provided to this reader</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the SignatureHistory consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"EvaluationId\"><div class=\"qd-card-head\"><strong>EvaluationId</strong><span data-testid=\"qadi-port-state\">ids</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the EvaluationId consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"CurrentSubject\"><div class=\"qd-card-head\"><strong>CurrentSubject</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the CurrentSubject consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionCache\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-port-state\">absent</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the DecisionCache consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionSink\"><div class=\"qd-card-head\"><strong>DecisionSink</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the DecisionSink consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-cache-card\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-cache-size\">0 completed entries</span></div><div class=\"qd-muted qd-wrap\">Bounded by capacity and evicted by insertion order — there is no time-to-live. Flushing a cache differs from clearing this panel's log.</div></section></section><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-activity-scope\">Call counts are process-wide aggregates — not per request, and not per decision. Correlating a call with one evaluation would mean threading a collector through the evaluator, which risks the short-circuit guarantee for a debug view. The listed calls are read from spans instead, and are the recent ones rather than all of them.</p></div>",
  "13 the first activity entry wins":
    "<div class=\"qd-services\" data-testid=\"qadi-services\" data-diagnostics-status=\"Off\"><section class=\"qd-cards\" role=\"region\" aria-label=\"Wired services\"><h2 class=\"qd-heading\">Services</h2><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"AttributeResolver\" data-defaulted=\"false\"><div class=\"qd-card-head\"><strong>AttributeResolver</strong><span data-testid=\"qadi-port-state\">attributeResolverFromRecord</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">1 call</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">if defaulted: the AttributeResolver consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionHistory\" data-defaulted=\"true\"><div class=\"qd-card-head\"><strong>DecisionHistory</strong><span data-testid=\"qadi-port-state\">defaulted — DecisionHistoryNone (retrying)</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap qd-ink--error\" data-testid=\"qadi-port-consequence\">the DecisionHistory consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"RelationshipResolver\" data-defaulted=\"true\"><div class=\"qd-card-head\"><strong>RelationshipResolver</strong><span data-testid=\"qadi-port-state\">defaulted — unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap qd-ink--error\" data-testid=\"qadi-port-consequence\">the RelationshipResolver consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"CustomPredicate\"><div class=\"qd-card-head\"><strong>CustomPredicate</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the CustomPredicate consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"SignatureHistory\"><div class=\"qd-card-head\"><strong>SignatureHistory</strong><span data-testid=\"qadi-port-state\">not provided to this reader</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the SignatureHistory consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"EvaluationId\"><div class=\"qd-card-head\"><strong>EvaluationId</strong><span data-testid=\"qadi-port-state\">ids</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the EvaluationId consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"CurrentSubject\"><div class=\"qd-card-head\"><strong>CurrentSubject</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the CurrentSubject consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionCache\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-port-state\">absent</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the DecisionCache consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionSink\"><div class=\"qd-card-head\"><strong>DecisionSink</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the DecisionSink consequence</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-cache-card\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-cache-size\">absent</span></div><div class=\"qd-muted qd-wrap\">Bounded by capacity and evicted by insertion order — there is no time-to-live. Flushing a cache differs from clearing this panel's log.</div></section></section><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-activity-scope\">Call counts are process-wide aggregates — not per request, and not per decision. Correlating a call with one evaluation would mean threading a collector through the evaluator, which risks the short-circuit guarantee for a debug view. The listed calls are read from spans instead, and are the recent ones rather than all of them.</p></div>",
  "10 the call lists":
    "<div class=\"qd-services\" data-testid=\"qadi-services\" data-diagnostics-status=\"Off\"><section class=\"qd-cards\" role=\"region\" aria-label=\"Wired services\"><h2 class=\"qd-heading\">Services</h2><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"AttributeResolver\" data-defaulted=\"false\"><div class=\"qd-card-head\"><strong>AttributeResolver</strong><span data-testid=\"qadi-port-state\">attributeResolverFromRecord</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">12 calls · 3 from translation · 2 retried · 1 timed out</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">if defaulted: the AttributeResolver consequence</div><div data-testid=\"qadi-port-calls\"><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">a8 → a value · 2 attempts</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">2.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">not recorded → no answer</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">in flight</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">a6 → a value</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">0.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">a5 → nothing</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-interpreter\">served</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">1.3 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">a4 → a value · 3 attempts</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-interpreter\">translation</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">12.3 ms</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-calls-more\">and 3 earlier</div></div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionHistory\" data-defaulted=\"true\"><div class=\"qd-card-head\"><strong>DecisionHistory</strong><span data-testid=\"qadi-port-state\">defaulted — DecisionHistoryNone (retrying)</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">1 call</span></div><div class=\"qd-muted qd-wrap qd-ink--error\" data-testid=\"qadi-port-consequence\">the DecisionHistory consequence</div><div data-testid=\"qadi-port-calls\"><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">event5 on doc-1 → Acted</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">5.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">event4 on doc-1 → Acted</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">4.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">event3 on doc-1 → Acted</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">3.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">event2 on doc-1 → Acted</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">2.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">event1 on doc-1 → Acted</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">1.0 ms</span></div></div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"RelationshipResolver\" data-defaulted=\"true\"><div class=\"qd-card-head\"><strong>RelationshipResolver</strong><span data-testid=\"qadi-port-state\">defaulted — unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">0 calls · 2 from translation</span></div><div class=\"qd-muted qd-wrap qd-ink--error\" data-testid=\"qadi-port-consequence\">the RelationshipResolver consequence</div><div data-testid=\"qadi-port-calls\"><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">rel6 on team-1 → Related</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">6.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">rel5 on team-1 → Related</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">5.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">rel4 on team-1 → Related</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">4.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">rel3 on team-1 → Related</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">3.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">rel2 on team-1 → Related</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">2.0 ms</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-calls-more\">and 1 earlier</div></div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"CustomPredicate\"><div class=\"qd-card-head\"><strong>CustomPredicate</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">0 calls · 3 retried</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the CustomPredicate consequence</div><div data-testid=\"qadi-port-calls\"><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">isBusinessHours → true</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">1.0 ms</span></div></div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"SignatureHistory\"><div class=\"qd-card-head\"><strong>SignatureHistory</strong><span data-testid=\"qadi-port-state\">not provided to this reader</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the SignatureHistory consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"EvaluationId\"><div class=\"qd-card-head\"><strong>EvaluationId</strong><span data-testid=\"qadi-port-state\">ids</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the EvaluationId consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"CurrentSubject\"><div class=\"qd-card-head\"><strong>CurrentSubject</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the CurrentSubject consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionCache\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-port-state\">absent</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the DecisionCache consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionSink\"><div class=\"qd-card-head\"><strong>DecisionSink</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the DecisionSink consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-cache-card\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-cache-size\">absent</span></div><div class=\"qd-muted qd-wrap\">Bounded by capacity and evicted by insertion order — there is no time-to-live. Flushing a cache differs from clearing this panel's log.</div></section></section><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-activity-scope\">Call counts are process-wide aggregates — not per request, and not per decision. Correlating a call with one evaluation would mean threading a collector through the evaluator, which risks the short-circuit guarantee for a debug view. The listed calls are read from spans instead, and are the recent ones rather than all of them.</p></div>",
  "11 the call lists, unsampled":
    "<div class=\"qd-services\" data-testid=\"qadi-services\" data-diagnostics-status=\"Starting\"><div class=\"qd-card qd-wrap\" data-testid=\"qadi-diagnostics-starting\"><strong>Waiting for the first sample.</strong> Diagnostics has started and has not read anything yet. This screen fills in when the first sample arrives.</div><section class=\"qd-cards\" role=\"region\" aria-label=\"Wired services\"><h2 class=\"qd-heading\">Services</h2><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"AttributeResolver\" data-defaulted=\"false\"><div class=\"qd-card-head\"><strong>AttributeResolver</strong><span data-testid=\"qadi-port-state\">attributeResolverFromRecord</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">no activity reading</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">if defaulted: the AttributeResolver consequence</div><div data-testid=\"qadi-port-calls\"><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">a8 → a value · 2 attempts</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">2.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">not recorded → no answer</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">in flight</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">a6 → a value</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">0.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">a5 → nothing</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-interpreter\">served</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">1.3 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">a4 → a value · 3 attempts</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-interpreter\">translation</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">12.3 ms</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-calls-more\">and 3 earlier</div></div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionHistory\" data-defaulted=\"true\"><div class=\"qd-card-head\"><strong>DecisionHistory</strong><span data-testid=\"qadi-port-state\">defaulted — DecisionHistoryNone (retrying)</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">no activity reading</span></div><div class=\"qd-muted qd-wrap qd-ink--error\" data-testid=\"qadi-port-consequence\">the DecisionHistory consequence</div><div data-testid=\"qadi-port-calls\"><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">event5 on doc-1 → Acted</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">5.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">event4 on doc-1 → Acted</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">4.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">event3 on doc-1 → Acted</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">3.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">event2 on doc-1 → Acted</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">2.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">event1 on doc-1 → Acted</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">1.0 ms</span></div></div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"RelationshipResolver\" data-defaulted=\"true\"><div class=\"qd-card-head\"><strong>RelationshipResolver</strong><span data-testid=\"qadi-port-state\">defaulted — unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">no activity reading</span></div><div class=\"qd-muted qd-wrap qd-ink--error\" data-testid=\"qadi-port-consequence\">the RelationshipResolver consequence</div><div data-testid=\"qadi-port-calls\"><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">rel6 on team-1 → Related</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">6.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">rel5 on team-1 → Related</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">5.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">rel4 on team-1 → Related</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">4.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">rel3 on team-1 → Related</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">3.0 ms</span></div><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">rel2 on team-1 → Related</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">2.0 ms</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-calls-more\">and 1 earlier</div></div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"CustomPredicate\"><div class=\"qd-card-head\"><strong>CustomPredicate</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">no activity reading</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the CustomPredicate consequence</div><div data-testid=\"qadi-port-calls\"><div class=\"qd-port-call\" data-testid=\"qadi-port-call\"><span class=\"qd-wrap\">isBusinessHours → true</span><span class=\"qd-muted\" data-testid=\"qadi-port-call-duration\">1.0 ms</span></div></div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"SignatureHistory\"><div class=\"qd-card-head\"><strong>SignatureHistory</strong><span data-testid=\"qadi-port-state\">not provided to this reader</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">no activity reading</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the SignatureHistory consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"EvaluationId\"><div class=\"qd-card-head\"><strong>EvaluationId</strong><span data-testid=\"qadi-port-state\">ids</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">no activity reading</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the EvaluationId consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"CurrentSubject\"><div class=\"qd-card-head\"><strong>CurrentSubject</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">no activity reading</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the CurrentSubject consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionCache\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-port-state\">absent</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">no activity reading</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the DecisionCache consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionSink\"><div class=\"qd-card-head\"><strong>DecisionSink</strong><span data-testid=\"qadi-port-state\">wired, unnamed</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">no activity reading</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the DecisionSink consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-cache-card\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-cache-size\">absent</span></div><div class=\"qd-muted qd-wrap\">Bounded by capacity and evicted by insertion order — there is no time-to-live. Flushing a cache differs from clearing this panel's log.</div></section></section><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-activity-scope\">Call counts are process-wide aggregates — not per request, and not per decision. Correlating a call with one evaluation would mean threading a collector through the evaluator, which risks the short-circuit guarantee for a debug view. The listed calls are read from spans instead, and are the recent ones rather than all of them.</p></div>",
  "12 a call for a port with no card":
    "<div class=\"qd-services\" data-testid=\"qadi-services\" data-diagnostics-status=\"Off\"><section class=\"qd-cards\" role=\"region\" aria-label=\"Wired services\"><h2 class=\"qd-heading\">Services</h2><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"AttributeResolver\" data-defaulted=\"false\"><div class=\"qd-card-head\"><strong>AttributeResolver</strong><span data-testid=\"qadi-port-state\">attributeResolverFromRecord</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">if defaulted: the AttributeResolver consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionCache\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-port-state\">absent</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the DecisionCache consequence</div></section><section class=\"qd-card\" data-testid=\"qadi-cache-card\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-cache-size\">absent</span></div><div class=\"qd-muted qd-wrap\">Bounded by capacity and evicted by insertion order — there is no time-to-live. Flushing a cache differs from clearing this panel's log.</div></section></section><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-activity-scope\">Call counts are process-wide aggregates — not per request, and not per decision. Correlating a call with one evaluation would mean threading a collector through the evaluator, which risks the short-circuit guarantee for a debug view. The listed calls are read from spans instead, and are the recent ones rather than all of them.</p></div>",
  "14 the real report":
    "<div class=\"qd-services\" data-testid=\"qadi-services\" data-diagnostics-status=\"Off\"><section class=\"qd-cards\" role=\"region\" aria-label=\"Wired services\"><h2 class=\"qd-heading\">Services</h2><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"AttributeResolver\" data-defaulted=\"true\"><div class=\"qd-card-head\"><strong>AttributeResolver</strong><span data-testid=\"qadi-port-state\">defaulted — AttributeResolverNone (retrying)</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap qd-ink--error\" data-testid=\"qadi-port-consequence\">a missing attribute resolves to undefined, so an attribute policy denies</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionHistory\"><div class=\"qd-card-head\"><strong>DecisionHistory</strong><span data-testid=\"qadi-port-state\">not provided to this reader</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">the three-valued default denies hasActed and hasNotActed alike</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"RelationshipResolver\"><div class=\"qd-card-head\"><strong>RelationshipResolver</strong><span data-testid=\"qadi-port-state\">not provided to this reader</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">an unanswered relationship denies</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"CustomPredicate\"><div class=\"qd-card-head\"><strong>CustomPredicate</strong><span data-testid=\"qadi-port-state\">not provided to this reader</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">every hasCustom node denies, since no registered predicate can be reached</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"SignatureHistory\"><div class=\"qd-card-head\"><strong>SignatureHistory</strong><span data-testid=\"qadi-port-state\">not provided to this reader</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">never called</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">an unwired signature history answers no signatures on file, so every hasSignature node denies</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"EvaluationId\"><div class=\"qd-card-head\"><strong>EvaluationId</strong><span data-testid=\"qadi-port-state\">not provided to this reader</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">identifiers correlate a decision with its trace; nothing else depends on them</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"CurrentSubject\"><div class=\"qd-card-head\"><strong>CurrentSubject</strong><span data-testid=\"qadi-port-state\">not provided to this reader</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">supplied per request, so its absence here says nothing about the application</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionCache\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-port-state\">absent</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">every evaluation is computed; a hit and a miss would decide identically</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-port\" data-port=\"DecisionSink\"><div class=\"qd-card-head\"><strong>DecisionSink</strong><span data-testid=\"qadi-port-state\">absent</span><span class=\"qd-muted\" data-testid=\"qadi-port-activity\">not a port</span></div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-port-consequence\">decisions are made and not observed, so this panel has no log to read</div><div class=\"qd-muted qd-wrap\" data-testid=\"qadi-calls-uncollected\">What each call asked is not shown — pass <code>portCalls</code> from <code>collectPortCalls</code> to read it from the spans.</div></section><section class=\"qd-card\" data-testid=\"qadi-cache-card\"><div class=\"qd-card-head\"><strong>DecisionCache</strong><span data-testid=\"qadi-cache-size\">absent</span></div><div class=\"qd-muted qd-wrap\">Bounded by capacity and evicted by insertion order — there is no time-to-live. Flushing a cache differs from clearing this panel's log.</div></section></section><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-activity-scope\">Call counts are process-wide aggregates — not per request, and not per decision. Correlating a call with one evaluation would mean threading a collector through the evaluator, which risks the short-circuit guarantee for a debug view. The listed calls are read from spans instead, and are the recent ones rather than all of them.</p></div>",
  "15 not handed, with calls":
    "<div class=\"qd-services\" data-testid=\"qadi-services\" data-diagnostics-status=\"Off\"><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-wiring-absent\">No layer was handed to the dock, so which implementation is behind each port cannot be shown. Pass <code>diagnostics={{ layer }}</code>, or a <code>wiring</code> report read elsewhere.</p><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-activity-scope\">Call counts are process-wide aggregates — not per request, and not per decision. Correlating a call with one evaluation would mean threading a collector through the evaluator, which risks the short-circuit guarantee for a debug view. The listed calls are read from spans instead, and are the recent ones rather than all of them.</p></div>",
  "16 failed, unsampled, with calls":
    "<div class=\"qd-services\" data-testid=\"qadi-services\" data-diagnostics-status=\"Starting\"><div class=\"qd-card qd-wrap\" data-testid=\"qadi-diagnostics-starting\"><strong>Waiting for the first sample.</strong> Diagnostics has started and has not read anything yet. This screen fills in when the first sample arrives.</div><p class=\"qd-muted qd-ink--error qd-wrap\" data-testid=\"qadi-wiring-failed\">The layer handed to the dock failed to build, so which implementation is behind each port cannot be shown: boom: layer refused</p><p class=\"qd-muted qd-wrap\" data-testid=\"qadi-activity-scope\">Call counts are process-wide aggregates — not per request, and not per decision. Correlating a call with one evaluation would mean threading a collector through the evaluator, which risks the short-circuit guarantee for a debug view. The listed calls are read from spans instead, and are the recent ones rather than all of them.</p></div>",
};

const pin = (name: string, actual: string): void => {
  assert.strictEqual(actual, GOLDEN[name]);
};

describe("the services panel, byte for byte", () => {
  it("1 not handed, sampled", async () => {
    pin("1 not handed, sampled", await servicesMarkup({}));
  });

  it("2 not handed, unsampled", async () => {
    pin("2 not handed, unsampled", await servicesMarkup({ diagnostics: neverBuilt }));
  });

  it("3 failed, sampled", async () => {
    pin(
      "3 failed, sampled",
      await servicesMarkup({
        reading: { wiring: WiringRead.Failed({ reason: "boom: layer refused" }) },
      }),
    );
  });

  it("4 failed, unsampled", async () => {
    pin(
      "4 failed, unsampled",
      await servicesMarkup({
        diagnostics: neverBuilt,
        reading: { wiring: WiringRead.Failed({ reason: "boom: layer refused" }) },
      }),
    );
  });

  it("5 nine rows, nothing read, sampled", async () => {
    pin(
      "5 nine rows, nothing read, sampled",
      await servicesMarkup({
        reading: { wiring: WiringRead.Read({ report: r9(ABSENT_CACHE) }), activity: NO_ACTIVITY },
      }),
    );
  });

  it("6 nine rows, unsampled", async () => {
    pin(
      "6 nine rows, unsampled",
      await servicesMarkup({
        diagnostics: neverBuilt,
        reading: { wiring: WiringRead.Read({ report: r9(ABSENT_CACHE) }), activity: NO_ACTIVITY },
      }),
    );
  });

  it("7 one activity entry, unsampled", async () => {
    pin(
      "7 one activity entry, unsampled",
      await servicesMarkup({
        diagnostics: neverBuilt,
        reading: {
          wiring: WiringRead.Read({ report: r9(ABSENT_CACHE) }),
          activity: ATTRIBUTE_ONLY,
        },
      }),
    );
  });

  it("8 every suffix and a sized cache", async () => {
    pin(
      "8 every suffix and a sized cache",
      await servicesMarkup({
        reading: { wiring: WiringRead.Read({ report: r9(SIZED_CACHE) }), activity: ACTIVITY },
      }),
    );
  });

  it("9 collected, none for any port", async () => {
    pin(
      "9 collected, none for any port",
      await servicesMarkup({
        reading: {
          wiring: WiringRead.Read({ report: r9(UNSIZED_CACHE) }),
          activity: NO_ACTIVITY,
          portCalls: logOf([]),
        },
      }),
    );
  });

  it("13 the first activity entry wins", async () => {
    pin(
      "13 the first activity entry wins",
      await servicesMarkup({
        reading: { wiring: WiringRead.Read({ report: r9(ABSENT_CACHE) }), activity: DUPLICATED },
      }),
    );
  });

  it("10 the call lists", async () => {
    pin(
      "10 the call lists",
      await servicesMarkup({
        reading: {
          wiring: WiringRead.Read({ report: r9(ABSENT_CACHE) }),
          activity: ACTIVITY,
          portCalls: logOf(ALL_CALLS),
        },
      }),
    );
  });

  it("11 the call lists, unsampled", async () => {
    pin(
      "11 the call lists, unsampled",
      await servicesMarkup({
        diagnostics: neverBuilt,
        reading: {
          wiring: WiringRead.Read({ report: r9(ABSENT_CACHE) }),
          activity: NO_ACTIVITY,
          portCalls: logOf(ALL_CALLS),
        },
      }),
    );
  });

  it("12 a call for a port with no card", async () => {
    pin(
      "12 a call for a port with no card",
      await servicesMarkup({
        reading: {
          wiring: WiringRead.Read({ report: SMALL_REPORT }),
          activity: NO_ACTIVITY,
          portCalls: logOf(RELATIONSHIP_CALLS.slice(0, 1)),
        },
      }),
    );
  });

  it.effect("14 the real report", () =>
    Effect.gen(function* () {
      const report = yield* wiringReport;

      pin(
        "14 the real report",
        yield* Effect.promise(() => servicesMarkup({ reading: { wiring: WiringRead.Read({ report }) } })),
      );
    }).pipe(Effect.provide(attributeResolverRetrying(Schedule.recurs(1))(AttributeResolverNone))));

  it("15 not handed, with calls", async () => {
    pin(
      "15 not handed, with calls",
      await servicesMarkup({
        reading: {
          wiring: WiringRead.NotHanded(),
          activity: ACTIVITY,
          portCalls: logOf(ALL_CALLS),
        },
      }),
    );
  });

  it("16 failed, unsampled, with calls", async () => {
    pin(
      "16 failed, unsampled, with calls",
      await servicesMarkup({
        diagnostics: neverBuilt,
        reading: {
          wiring: WiringRead.Failed({ reason: "boom: layer refused" }),
          activity: ACTIVITY,
          portCalls: logOf(ALL_CALLS),
        },
      }),
    );
  });
});
