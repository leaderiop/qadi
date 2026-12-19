/**
 * The two gates most views use: {@link Can} renders what a decision allows and {@link Cannot} what
 * it refuses, with no query or reader code in the view (BEH-QD-894).
 *
 * Each is a headless component, `Component.define` with no elements and ending in `parts`, that owns
 * one decision query built by the one constructor `decision` uses and reads the shared subject. The
 * consumer places it as `Can(h, { props: { policy }, view: ({ render }) => … })` and its `view`
 * receives `{ result, subject, render }`, where `render` is {@link gate} bound to that result and
 * subject, so a gate holds the rule "a decision being re-checked is not a decision" because it is
 * `gate` and not a second reading of the result (ADR-QD-228, INV-QD-463). A gate keeps no verdict of
 * its own and takes no content from its parent but the `view` closure: its Model holds only the key
 * of the subject it last saw, which its query args already carry, so nothing more about the subject
 * reaches the page's state through it.
 *
 * With `decisionLayer({ gates })` under the client role, each mounted gate also registers in that
 * registry, as a keyed Subscription whose state is read through the same key (ADR-QD-240).
 *
 * Each gate issues the start-up re-check from `init` and declares the hydration marker, so a hydrated
 * page with a gate re-checks its seeds once after adoption without the host placing anything; the
 * layer's latch makes every gate after the first a no-op (AR-118-01, CCR-QD-524).
 *
 * Props are not generic per instance, so a gate accepts any {@link ResourceWire}, a
 * `ProjectedResource` included: the compile-time tie between a projection and the policy it
 * was cut for holds for `decision` and `decisions` and does not reach a component's props. A
 * projection for another policy reads fewer keys than the policy needs and the decision is for the
 * wrong resource, so ask a policy that reads a resource with the projection {@link projectFor} cut
 * for it.
 *
 * No `"use client"`: a server render reads it too.
 */
import type * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { Command, Component, UiSchema } from "effect/ui";
import { PolicyRefWire, ResourceWire, SubjectKey, decisionIdOf } from "@qadi/core";
import type { DecisionResult, DecisionUnavailable } from "@qadi/core";
import { decisionEntry } from "./Asking.ts";
import { gateRegistration } from "./GateRegistration.ts";
import type { GateRegistrationEntry } from "./GateRegistration.ts";
import { gate, readKeyed } from "./Reading.ts";
import type { DeniedOutcome, GateArms } from "./Reading.ts";
import { markerEntry, StartupRecheck } from "./Recheck.ts";
import { QadiAskingSubject } from "./Subject.ts";

/**
 * What a gate is placed with: the policy asked, and the resource's wire form when the policy reads one.
 *
 * The prop is a plain {@link ResourceWire}: decoding page state or props cannot show which policy a
 * resource was projected for, so the prop does not claim a `ProjectedResource` brand it cannot
 * check. A projection cut by `projectFor` is a `ResourceWire` and is accepted as it is.
 */
const gateProps = Schema.Struct({
  policy: PolicyRefWire,
  resource: Schema.optionalKey(ResourceWire),
});

/**
 * The one Model value of a gate: the key of the subject it last saw, or `null` before it saw one.
 *
 * Only the key, which is already in the gate's query args and so in page state: a gate keeps no
 * state of its own about what a decision says. The key is here because a Subscription is built from
 * the Model, props and query results and not from `reads`, and the state a gate registers is read
 * through the subject key exactly as its render reads it (`readKeyed`).
 */
const GateModel = Schema.Struct({ subject: Schema.NullOr(SubjectKey) });

/** What a gate is told: the start-up re-check answered, or the shared subject changed. Neither carries a value. */
const GateMessage = UiSchema.TaggedEnum({ Checked: {}, SubjectChanged: {} });

/** The subject the gate asks for, read by key; a change of it tells the gate, which records the key its registration reads through. */
const gateReads = { qadiAsking: { owner: QadiAskingSubject, onChange: () => GateMessage.SubjectChanged() } };

/**
 * Tells a gate, once it is mounted, to read the subject it renders for.
 *
 * `init` has no `reads`, so the Model starts at `null` and the registration would read `Pending`
 * for a gate whose render already shows a verdict, until the start-up re-check answers. This
 * message makes the gate's own update read the subject right after the mount (ADR-QD-240).
 */
const SeeSubject = Command.make("qadi/GateSeeSubject", {}, () => Effect.succeed(GateMessage.SubjectChanged()));

/** The gate's Model for the subject it reads now: the key, or `null` when none is known. */
const modelFor = (subject: { readonly key: SubjectKey } | undefined): typeof GateModel.Type => ({
  subject: subject?.key ?? null,
});

/**
 * The gate's registration for one render: its kind, question and the state `render` reads from the
 * same `readKeyed` as {@link gate} does. A Subscription, so the runtime keeps it alive exactly while
 * the gate is mounted (ADR-QD-240).
 */
const registrationOf = (
  kind: GateRegistrationEntry["kind"],
  $: {
    readonly model: typeof GateModel.Type;
    readonly props: typeof gateProps.Type;
    readonly queries: { readonly decision: DecisionResult<DecisionUnavailable> };
  },
) => {
  const outcome = readKeyed($.queries.decision, $.model.subject ?? undefined);
  return gateRegistration({
    kind,
    policy: $.props.policy,
    resource: $.props.resource,
    state: outcome._tag,
    decisionId: decisionIdOf(outcome),
  });
};

/** What `Cannot` renders for each way a decision can read: `denied` is required, the rest is optional, and an allow has no arm. */
export interface CannotArms<V> {
  /** A denial; also a failed evaluation with no `failed` arm. */
  readonly denied: (outcome: DeniedOutcome) => V;
  /** Not known yet: a first ask, a re-check, or a waiting seed read for another subject's key. */
  readonly pending?: () => V;
  /** An evaluation that could not finish. */
  readonly failed?: (cause: Cause.Cause<DecisionUnavailable>) => V;
}

/** Renders nothing: what `Cannot` shows for an allow, obligated or not. */
const nothing = (): undefined => undefined;

/**
 * Renders what a decision allows: `Can(h, { props: { policy }, view: ({ render }) => render({ allowed: () => … }) })`.
 *
 * `render` is {@link gate} for this gate's decision and the current subject, so its `allowed` arm
 * is required and every other arm renders nothing when omitted. A `Can` is placed with a `view` and
 * nothing else.
 */
export const Can = Component.define({
  name: "qadi/Can",
  model: GateModel,
  message: GateMessage,
  props: gateProps,
  reads: gateReads,
  queries: {
    decision: decisionEntry<typeof gateProps.Type, typeof GateModel.Type>(
      ($) => $.props.policy,
      ($) => $.props.resource,
    ),

    marker: markerEntry,
  },
}).make({
  init: ($) => $.set({ subject: null }).run(StartupRecheck.make({}), SeeSubject.make({})),
  update: {
    Checked: ($) => $.set(modelFor($.reads.qadiAsking)),
    SubjectChanged: ($) => $.set(modelFor($.reads.qadiAsking)),
  },
  parts: (p) => ({
    result: p.queries.decision,
    subject: p.reads.qadiAsking,
    render: <V>(arms: GateArms<V>): V | undefined => gate(p.queries.decision, arms, p.reads.qadiAsking),
  }),
  subscriptions: ($) => [registrationOf("Can", $)],
});

/**
 * Renders what a decision refuses: `Cannot(h, { props: { policy }, view: ({ render }) => render({ denied: () => … }) })`.
 *
 * The inverse gate: `render`'s `denied` arm is required, `pending` and `failed` are optional, and
 * an allow renders nothing, one carrying a binding obligation included, because it is the
 * decision's allow that `Cannot` stays out of the way of. It goes through {@link gate} like `Can`.
 */
export const Cannot = Component.define({
  name: "qadi/Cannot",
  model: GateModel,
  message: GateMessage,
  props: gateProps,
  reads: gateReads,
  queries: {
    decision: decisionEntry<typeof gateProps.Type, typeof GateModel.Type>(
      ($) => $.props.policy,
      ($) => $.props.resource,
    ),

    marker: markerEntry,
  },
}).make({
  init: ($) => $.set({ subject: null }).run(StartupRecheck.make({}), SeeSubject.make({})),
  update: {
    Checked: ($) => $.set(modelFor($.reads.qadiAsking)),
    SubjectChanged: ($) => $.set(modelFor($.reads.qadiAsking)),
  },
  parts: (p) => ({
    result: p.queries.decision,
    subject: p.reads.qadiAsking,
    render: <V>(arms: CannotArms<V>): V | undefined =>
      gate<V | undefined>(
        p.queries.decision,
        { ...arms, allowed: nothing, obligated: nothing },
        p.reads.qadiAsking,
      ),
  }),
  subscriptions: ($) => [registrationOf("Cannot", $)],
});
