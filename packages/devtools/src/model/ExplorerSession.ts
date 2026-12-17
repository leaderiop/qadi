/**
 * The policy explorer's state, as a store.
 *
 * The screen used to hold this in seven `useState`s across two views, and so
 * none of it fell under the model's tests or its mutation gate, and all of it
 * lived exactly as long as its tab. Three of its rules were wrong where no
 * model test could see them: a preview outlived the policy it previewed, a
 * paste's refusal outlived the text it refused, and an unloaded edit was lost
 * by glancing at the tree. It is here now, behind the interface
 * `useSyncExternalStore` already wants and a handful of synchronous commands,
 * the way `SimulationSession` holds the simulator (ADR-QD-047, one screen
 * later). The dock owns the session, so a tab switch is not a choice either.
 *
 * **Three rules each live in one function.** Which policy is shown is a held
 * choice resolved through `HeldChoice.ts`, by value (`build`). A preview is a
 * flag, never a stored policy: the previewed tree is always `simplify` of the
 * policy shown now, so a preview of some other policy is unrepresentable and
 * `apply` applies exactly what was previewed (BEH-QD-213). And everything the
 * JSON pane shows describes the text in it: an unloaded edit belongs to the
 * policy shown and survives a view switch, and a refusal belongs to the text it
 * refused.
 *
 * The session's types are public through the model's `explorer` member (ADR-QD-241);
 * `makeExplorerSession` is package-private (ADR-QD-099), and the dock model is the one thing that builds it.
 */
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Exit from "effect/Exit";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import type * as Schema from "effect/Schema";
import * as SchemaIssue from "effect/SchemaIssue";
import { DEFAULT_MAX_DEPTH, causeMessage, fromJson, policyDepth, policyHashOf, simplify, toJson } from "@qadi/core";
import type { Policy, PolicyDecodeTooDeep, PolicyNotJson } from "@qadi/core";
import { policyNameOf, sameSighting, sightingFor, type PolicySighting } from "./Catalogue.ts";
import { makeExternalStore } from "./ExternalStore.ts";
import { makeHeldChoice, type HeldChoice } from "./HeldChoice.ts";

/**
 * The explorer's three views. `Diff` is offered only while `diffAvailable` (ADR-QD-247): a draft is held, or
 * the shown policy's name has another revision among the sightings.
 */
export type ExplorerView = "Tree" | "Json" | "Diff";
export type DraftOrigin = "Pasted" | "Simplified";

/**
 * What the main pane shows. A draft hides the rail highlight and the eviction note.
 *
 * The first two arms are `HeldChoice`'s own (ARCH-74, BEH-QD-466), not a re-mapping of them.
 */
export type ExplorerShown =
  | Exclude<HeldChoice<PolicySighting>, { readonly _tag: "Empty" }>
  | { readonly _tag: "Draft"; readonly policy: Policy; readonly origin: DraftOrigin };

export interface JsonPane {
  /** The unloaded edit when there is one, else the shown policy's encoding (or why it has none). */
  readonly text: string;
  readonly edited: boolean;
  /** Why the last load was refused. Present only while the text it refused is still the text shown. */
  readonly refusal: string | undefined;
}

export interface Simplification {
  readonly simplified: Policy;
  /** False when `simplify` returns an equal policy (BEH-QD-213: "already as simple"). */
  readonly changes: boolean;
  readonly previewing: boolean;
}

export interface DepthReading {
  readonly depth: number;
  readonly bound: number;
  /** `depth > bound`: `evaluate` would raise PolicyTooDeep. */
  readonly overBound: boolean;
}

export type ExplorerSnapshot =
  | { readonly _tag: "Empty"; readonly sightings: ReadonlyArray<PolicySighting> }
  | {
      readonly _tag: "Showing";
      readonly sightings: ReadonlyArray<PolicySighting>;
      readonly shown: ExplorerShown;
      /** What the toolbar, the depth line and the JSON pane act on. */
      readonly policy: Policy;
      /** The rail item to highlight: only a listed choice with no draft over it. */
      readonly railIndex: number | undefined;
      readonly view: ExplorerView;
      /**
       * Whether there is something to compare: a draft is held, or the shown policy has a name (a declared
       * one, or a `labeled` root's) and a sighting of that name has another hash. `view` is never `Diff`
       * while this is false.
       */
      readonly diffAvailable: boolean;
      /** What the tree draws: the simplification while previewing, else `policy`. */
      readonly tree: Policy;
      readonly simplification: Simplification;
      readonly depth: DepthReading;
      readonly json: JsonPane;
    };

export interface ExplorerSession {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => ExplorerSnapshot;
  /** The rail as it is now. Pins the head once, so the first policy shown stays shown (INV-QD-107). */
  readonly setSightings: (sightings: ReadonlyArray<PolicySighting>) => void;
  /** Shows a policy, held by value. Drops a draft, a preview, an unloaded edit and its refusal. */
  readonly choose: (policy: Policy) => void;
  /** Switches the view. `Diff` does nothing while `diffAvailable` is false. */
  readonly setView: (view: ExplorerView) => void;
  readonly editJson: (text: string) => void;
  /** Decodes the unloaded edit through `fromJson`: a draft, or a refusal kept beside the text. */
  readonly load: () => void;
  readonly setPreviewing: (on: boolean) => void;
  /** Applies the previewed simplification as a draft. A no-op while nothing is previewed (ADR-QD-030). */
  readonly apply: () => void;
}

export interface ExplorerSessionInit {
  readonly sightings?: ReadonlyArray<PolicySighting>;
  /** The policies the host's catalogue declares, by name: a policy one of them names has that name. */
  readonly declared?: () => Readonly<Record<string, Policy>> | undefined;
}

/**
 * Renders a decode failure the way the paste box wants it — path-relative
 * issue sentences, not a debug dump of the error object.
 *
 * `String(failure)` (the predecessor of this function) gave
 * `"SchemaError(Expected { readonly \"_tag\": ... } | ... )"` for the one
 * decode failure a policy author is guaranteed to meet — the entire
 * 17-member recursive `Policy` union spelled out, with no path and no hint
 * which value was actually wrong (WZ-01). `SchemaIssue.makeFormatterStandardSchemaV1`
 * already flattens the issue tree into `{ message, path }` pairs — this only
 * adds the `at <path>:` prefix per entry. {@link PolicyDecodeTooDeep} and
 * {@link PolicyNotJson} are not `Schema.SchemaError`s and have no issue tree,
 * so each gets a sentence of its own. One exhaustive table over the three
 * errors `fromJson` can fail with, so a fourth is a compile error here.
 */
const formatDecodeFailure = Match.type<PolicyDecodeTooDeep | PolicyNotJson | Schema.SchemaError>().pipe(
  Match.tagsExhaustive({
    PolicyDecodeTooDeep: ({ maxDepth }) =>
      `Policy nesting exceeds the decode limit (max depth ${maxDepth}). ` +
      "Simplify the policy, or split it into smaller pieces.",
    PolicyNotJson: ({ message }) => `The text is not JSON: ${message}`,
    SchemaError: (failure) => {
      const { issues } = SchemaIssue.makeFormatterStandardSchemaV1()(failure.issue);
      if (issues.length === 0) return failure.message;
      return issues
        .map(({ path, message }) =>
          path === undefined || path.length === 0
            ? message
            : `at ${path.map(String).join(".")}: ${message}`,
        )
        .join("\n");
    },
  }),
);

/**
 * Reads a decode's exit as the refusal to show, or `undefined` for a success.
 *
 * A defect inside the decoder is a stated refusal rather than a throw out of a
 * click handler: a paste box that crashes the panel is a worse way to learn a
 * payload is malformed than any sentence. The unexpected arm's text is
 * `causeMessage`'s, so a defect it cannot render is stated too, never thrown.
 */
export const refusalOf = (
  exit: Exit.Exit<Policy, PolicyDecodeTooDeep | PolicyNotJson | Schema.SchemaError>,
): string | undefined => {
  if (Exit.isSuccess(exit)) return undefined;
  const failure = Cause.findErrorOption(exit.cause);
  return failure._tag === "Some"
    ? formatDecodeFailure(failure.value)
    : `the decoder failed unexpectedly: ${causeMessage(exit.cause)}`;
};

/**
 * Reads an encode's exit as the text to show: the encoding, or why there is none.
 *
 * Encoding a policy is synchronous and total for any policy the library built,
 * so the second arm is a policy built by hand against the types. Its text is
 * `causeMessage`'s, so a defect it cannot render is stated, never thrown.
 */
export const textOf = (exit: Exit.Exit<string, unknown>): string =>
  Exit.isSuccess(exit) ? exit.value : causeMessage(exit.cause);

/** One remembered answer per pure reading: the policy is a reference that changes only when a newer sighting replaces it. */
const memo = <A>(read: (policy: Policy) => A): ((policy: Policy) => A) => {
  let last: { readonly policy: Policy; readonly value: A } | undefined;
  return (policy) => {
    if (last !== undefined && last.policy === policy) return last.value;
    const value = read(policy);
    last = { policy, value };
    return value;
  };
};

const hashOf = (policy: Policy): string | undefined => Option.getOrUndefined(policyHashOf(policy));

interface Draft {
  readonly policy: Policy;
  readonly origin: DraftOrigin;
}

export const makeExplorerSession = (init?: ExplorerSessionInit): ExplorerSession => {
  /** The sighting the reviewer chose, held by value: the rail reorders as decisions arrive. */
  const choice = makeHeldChoice(init?.sightings ?? [], sameSighting);
  choice.pin();
  let draft: Draft | undefined;
  let view: ExplorerView = "Tree";
  let previewing = false;
  /** An edit typed into the JSON pane and not yet loaded. */
  let pending: string | undefined;
  let refusal: string | undefined;

  // Re-run on every `setSightings`, which the dock dispatches on each timeline
  // tick: without these, a tick would re-simplify, re-encode and re-measure the
  // shown policy while nobody is looking at the screen.
  const simplified = memo((policy) => {
    const next = simplify(policy);
    return { simplified: next, changes: !Equal.equals(next, policy) };
  });
  const encoded = memo((policy) => textOf(Effect.runSyncExit(toJson(policy))));
  const measured = memo((policy): DepthReading => {
    const depth = policyDepth(policy);
    return { depth, bound: DEFAULT_MAX_DEPTH, overBound: depth > DEFAULT_MAX_DEPTH };
  });

  /** Whether a sighting of the shown policy's name has another hash: two revisions of one name to compare. */
  const hasOtherRevision = (policy: Policy, sightings: ReadonlyArray<PolicySighting>): boolean => {
    const declared = init?.declared?.();
    const name = policyNameOf(declared, policy);
    const hash = hashOf(policy);
    return (
      name !== undefined &&
      hash !== undefined &&
      sightings.some((one) => policyNameOf(declared, one.policy) === name && hashOf(one.policy) !== hash)
    );
  };

  const build = (): ExplorerSnapshot => {
    const sightings = choice.list();
    const resolved = choice.resolve();
    const shown: ExplorerShown | undefined =
      draft !== undefined
        ? { _tag: "Draft", policy: draft.policy, origin: draft.origin }
        : resolved._tag === "Empty"
          ? undefined
          : resolved;
    if (shown === undefined) return { _tag: "Empty", sightings };

    const policy = shown._tag === "Draft" ? shown.policy : shown.value.policy;
    const simple = simplified(policy);
    const diffAvailable = shown._tag === "Draft" || hasOtherRevision(policy, sightings);
    // A view of `Diff` ends with what it compares: the draft dropped, or the second revision gone.
    if (view === "Diff" && !diffAvailable) view = "Tree";
    return {
      _tag: "Showing",
      sightings,
      shown,
      policy,
      railIndex: shown._tag === "Listed" ? shown.index : undefined,
      view,
      diffAvailable,
      tree: previewing ? simple.simplified : policy,
      simplification: { ...simple, previewing },
      depth: measured(policy),
      json: { text: pending ?? encoded(policy), edited: pending !== undefined, refusal },
    };
  };

  const store = makeExternalStore<ExplorerSnapshot>(build());
  const commit = () => store.publish(build());

  /** The policy on screen now, when there is one. */
  const current = (): Policy | undefined => {
    const snapshot = store.getSnapshot();
    return snapshot._tag === "Showing" ? snapshot.policy : undefined;
  };

  return {
    subscribe: store.subscribe,
    getSnapshot: store.getSnapshot,

    setSightings: (next) => {
      if (!choice.setList(next)) return;
      choice.pin();
      commit();
    },

    choose: (policy) => {
      const held = choice.held();
      if (
        held !== undefined &&
        Equal.equals(held.policy, policy) &&
        draft === undefined &&
        pending === undefined &&
        refusal === undefined &&
        !previewing
      ) {
        return;
      }
      choice.choose(sightingFor(choice.list(), policy));
      draft = undefined;
      previewing = false;
      pending = undefined;
      refusal = undefined;
      commit();
    },

    // `pending` survives a view switch: glancing at the tree is not abandoning an edit.
    setView: (next) => {
      if (next === view) return;
      if (next === "Diff") {
        const now = store.getSnapshot();
        if (now._tag !== "Showing" || !now.diffAvailable) return;
      }
      view = next;
      commit();
    },

    editJson: (text) => {
      if (text === pending) return;
      pending = text;
      // Once the text changes, the refusal describes nothing on screen.
      refusal = undefined;
      commit();
    },

    load: () => {
      if (pending === undefined) return;
      const exit = Effect.runSyncExit(fromJson(pending));
      if (!Exit.isSuccess(exit)) {
        // The issue is shown rather than swallowed: a paste that did not decode
        // is the ordinary way to learn a payload is malformed (WZ-01).
        refusal = refusalOf(exit);
        commit();
        return;
      }
      pending = undefined;
      refusal = undefined;
      const shown = current();
      // Loading what is already shown is not a new policy: no draft, and the
      // rail highlight stays.
      if (shown === undefined || !Equal.equals(exit.value, shown)) {
        draft = { policy: exit.value, origin: "Pasted" };
        previewing = false;
      }
      commit();
    },

    setPreviewing: (on) => {
      if (on === previewing || current() === undefined) return;
      previewing = on;
      commit();
    },

    apply: () => {
      const policy = current();
      if (!previewing || policy === undefined) return;
      previewing = false;
      const next = simplified(policy);
      if (next.changes) {
        draft = { policy: next.simplified, origin: "Simplified" };
        pending = undefined;
        refusal = undefined;
      }
      commit();
    },
  };
};
