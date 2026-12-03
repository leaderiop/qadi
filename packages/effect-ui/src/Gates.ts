/**
 * The two gates most views use: {@link Can} renders what a decision allows and {@link Cannot} what
 * it refuses, with no query or reader code in the view (BEH-QD-894).
 *
 * Each is a headless component, `Component.define` with no elements and ending in `parts`, that owns
 * one decision query built by the one constructor `decision` uses and reads the shared subject. The
 * consumer places it as `Can(h, { props: { policy }, view: ({ render }) => … })` and its `view`
 * receives `{ result, subject, render }`, where `render` is {@link gate} bound to that result and
 * subject, so a gate holds the rule "a decision being re-checked is not a decision" because it is
 * `gate` and not a second reading of the result (ADR-QD-228, INV-QD-463). A gate keeps no state of
 * its own and takes no content from its parent but the `view` closure, so nothing about the subject
 * reaches the page's state through it.
 *
 * Props are not generic per instance, so a gate accepts any {@link ProjectedResource}: the
 * compile-time tie between a projection and the policy it was cut for holds for `decision` and
 * `decisions` and does not reach a component's props. A projection for another policy reads fewer
 * keys than the policy needs and the decision is for the wrong resource, so ask a policy that reads
 * a resource with the projection {@link projectFor} cut for it.
 *
 * No `"use client"`: a server render reads it too.
 */
import type * as Cause from "effect/Cause";
import * as Schema from "effect/Schema";
import { Component } from "effect/ui";
import { PolicyRefWire, ResourceWire } from "@qadi/core";
import type { DecisionUnavailable } from "@qadi/core";
import { decisionEntry } from "./Asking.ts";
import type { ProjectedResource } from "./Asking.ts";
import { gate } from "./Reading.ts";
import type { DeniedOutcome, GateArms } from "./Reading.ts";
import { qadiReads } from "./Subject.ts";

/**
 * The schema of a {@link ProjectedResource} prop for any policy.
 *
 * A brand states a fact about a value and checks nothing, so the overload states it and the body
 * returns the wire schema; the projection itself was cut by `projectFor`.
 */
function projectedResourceSchema(): Schema.Codec<ProjectedResource<PolicyRefWire>, ResourceWire>;
function projectedResourceSchema(): Schema.Codec<ResourceWire> {
  return ResourceWire;
}

/** What a gate is placed with: the policy asked, and the resource's projection when the policy reads one. */
const gateProps = Schema.Struct({
  policy: PolicyRefWire,
  resource: Schema.optionalKey(projectedResourceSchema()),
});

/** The one Model value of a gate: `define` needs a Model and a gate has no state of its own. */
const GateModel = Schema.Struct({});

/** A gate sends no message: its Model never changes. */
const NoMessage = Schema.Never;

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
  message: NoMessage,
  props: gateProps,
  reads: qadiReads,
  queries: {
    decision: decisionEntry<typeof gateProps.Type, typeof GateModel.Type>(
      ($) => $.props.policy,
      ($) => $.props.resource,
    ),
  },
}).make({
  init: () => ({}),
  update: ($) => $.model,
  parts: (p) => ({
    result: p.queries.decision,
    subject: p.reads.qadiSubject,
    render: <V>(arms: GateArms<V>): V | undefined => gate(p.queries.decision, arms, p.reads.qadiSubject),
  }),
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
  message: NoMessage,
  props: gateProps,
  reads: qadiReads,
  queries: {
    decision: decisionEntry<typeof gateProps.Type, typeof GateModel.Type>(
      ($) => $.props.policy,
      ($) => $.props.resource,
    ),
  },
}).make({
  init: () => ({}),
  update: ($) => $.model,
  parts: (p) => ({
    result: p.queries.decision,
    subject: p.reads.qadiSubject,
    render: <V>(arms: CannotArms<V>): V | undefined =>
      gate<V | undefined>(
        p.queries.decision,
        { ...arms, allowed: nothing, obligated: nothing },
        p.reads.qadiSubject,
      ),
  }),
});
