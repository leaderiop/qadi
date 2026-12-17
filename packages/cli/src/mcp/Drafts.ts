import { Policy } from "@qadi/core";
import type { MeasuredUnder } from "@qadi/devtools";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Ref from "effect/Ref";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Tool from "effect/ai/Tool";
import * as Toolkit from "effect/ai/Toolkit";
import { DRAFT_COUNT_BOUND, DRAFT_TEXT_BOUND, POLICY_REF_BOUND } from "../Bounds.ts";
import type { Upstream } from "../Upstream.ts";
import { DraftsHeld, ToolRefusal } from "./Answers.ts";
import type { DraftsFull, MeasuredAnswer } from "./Answers.ts";
import { boundedCall } from "./CallBounds.ts";
import type { CallBoundsShape } from "./CallBounds.ts";
import { decodeInput, FixturesText } from "./Inputs.ts";
import { requireGrants } from "./ToolGrant.ts";
import { MCP_PREAMBLE, untrusted } from "./Untrusted.ts";

/**
 * What a client is told of a draft tool: it changes the overlay, destroys nothing, gives the same state for the same call and
 * reaches nothing beyond this process's memory (ADR-QD-249, DVMCP-03).
 *
 * Like `readAnnotations` it describes the boundary to a client and is never the boundary: the draft tools are registered only when
 * the server was constructed in `DevWrites`, and clients treat annotations as untrusted.
 */
export const draftAnnotations = Context.make(Tool.Readonly, false).pipe(
  Context.add(Tool.Destructive, false),
  Context.add(Tool.Idempotent, true),
  Context.add(Tool.OpenWorld, false),
);

/** The fixture rows a draft holds, in the one shape `simulate` reads them in. */
export type DraftFixtures = FixturesText;

/** What the overlay holds: the named policy drafts and, at most, one fixture draft. */
interface DraftState {
  readonly policies: ReadonlyMap<string, Policy>;
  readonly fixtures: DraftFixtures | undefined;
}

/**
 * The in-memory overlay of `qadi mcp --dev-writes`, as its tools and its readers see it (DVMCP-03).
 *
 * Nothing here reaches a disk, the upstream, a catalogue or a pins file: the overlay is one `Ref` and ends with the process.
 * A reader asks for a draft by the name the caller gave and never lists, so no draft is read unless it is named.
 */
export interface DraftOverlayShape {
  /** The draft policy held under `name`, never an inherited member of an object. */
  readonly policy: (name: string) => Effect.Effect<Policy | undefined>;
  /** The fixture draft, if one is held. */
  readonly fixtures: Effect.Effect<DraftFixtures | undefined>;
  /** Holds `policy` under `name`, replacing a draft of that name, or refuses a new name when `DRAFT_COUNT_BOUND` drafts are held. */
  readonly putPolicy: (name: string, policy: Policy) => Effect.Effect<DraftsHeld, DraftsFull>;
  /** Holds `rows` as the fixture draft, replacing the one held. */
  readonly putFixtures: (rows: DraftFixtures) => Effect.Effect<DraftsHeld>;
  /** Empties the overlay. */
  readonly clear: Effect.Effect<DraftsHeld>;
}

export class DraftOverlay extends Context.Service<DraftOverlay, DraftOverlayShape>()("qadi/DraftOverlay") {}

const EMPTY: DraftState = { policies: new Map(), fixtures: undefined };

const heldOf = (state: DraftState): DraftsHeld => ({
  _tag: "DraftsHeld",
  policies: state.policies.size,
  fixtures: state.fixtures !== undefined,
});

const makeOverlay = (ref: Ref.Ref<DraftState>): DraftOverlayShape => ({
  policy: (name) => Effect.map(Ref.get(ref), (state) => state.policies.get(name)),
  fixtures: Effect.map(Ref.get(ref), (state) => state.fixtures),
  putPolicy: (name, policy) =>
    Effect.flatMap(
      Ref.modify(ref, (state): readonly [Result.Result<DraftsHeld, DraftsFull>, DraftState] => {
        if (!state.policies.has(name) && state.policies.size >= DRAFT_COUNT_BOUND) {
          return [Result.fail({ _tag: "DraftsFull", bound: DRAFT_COUNT_BOUND }), state];
        }
        const next: DraftState = { ...state, policies: new Map(state.policies).set(name, policy) };
        return [Result.succeed(heldOf(next)), next];
      }),
      Effect.fromResult,
    ),
  putFixtures: (rows) =>
    Ref.modify(ref, (state): readonly [DraftsHeld, DraftState] => {
      const next: DraftState = { ...state, fixtures: rows };
      return [heldOf(next), next];
    }),
  clear: Ref.modify(ref, (): readonly [DraftsHeld, DraftState] => [heldOf(EMPTY), EMPTY]),
});

/** An empty overlay, made when the server's layer is built and gone when it is: one per server, never shared. */
export const DraftOverlayLive: Layer.Layer<DraftOverlay> = Layer.effect(
  DraftOverlay,
  Effect.map(Ref.make(EMPTY), makeOverlay),
);

const draftTextParam = (description: string) =>
  Schema.String.check(Schema.isMaxLength(DRAFT_TEXT_BOUND)).annotate({ description });

const draftNameParam = Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(POLICY_REF_BOUND)).annotate({
  description: "The draft's name. Name it as the policy of check, simulate or diff_policy to ask about the draft.",
});

/**
 * The `draft_policy` tool: hold a policy under a name, in memory (DVMCP-03).
 *
 * `check`, `simulate` and `diff_policy` read it only when their `policy` names it, and say so in the answer's `measured`.
 */
export const draftPolicy = Tool.make("draft_policy", {
  description: `${MCP_PREAMBLE} Hold a draft policy, given as JSON text, under a name in this server's memory, replacing a draft of that name. Nothing is written to a disk, to the Qadi server or to a catalogue: the draft ends with this process. check, simulate and diff_policy read a draft only when their policy parameter names it, and answer which draft they measured under. At most ${DRAFT_COUNT_BOUND} named drafts are held. Answers what the overlay holds.`,
  parameters: Schema.Struct({
    name: draftNameParam,
    policy: draftTextParam("The draft policy as JSON, in the shape a catalogue declares a policy."),
  }),
  success: DraftsHeld,
  failure: ToolRefusal,
}).annotateMerge(draftAnnotations);

/**
 * The `draft_fixtures` tool: hold fixture rows, in memory, that `simulate` fills in under a draft policy it was asked about.
 */
export const draftFixtures = Tool.make("draft_fixtures", {
  description: `${MCP_PREAMBLE} Hold fixture rows (attributes, relationships, history and signatures), given as JSON text, in this server's memory, replacing the rows held. simulate uses them only when its policy names a draft, for each kind of row its own fixtures leave out. Nothing is written to a disk or to the Qadi server. Answers what the overlay holds.`,
  parameters: Schema.Struct({
    rows: draftTextParam('The rows as JSON: {"attributes"?, "relationships"?, "history"?, "signatures"?}.'),
  }),
  success: DraftsHeld,
  failure: ToolRefusal,
}).annotateMerge(draftAnnotations);

/** The `draft_clear` tool: empty the overlay. */
export const draftClear = Tool.make("draft_clear", {
  description: `${MCP_PREAMBLE} Forget every draft policy and the draft fixture rows this server holds. Answers what the overlay holds, which is nothing.`,
  parameters: Tool.EmptyParams,
  success: DraftsHeld,
  failure: ToolRefusal,
}).annotateMerge(draftAnnotations);

/**
 * The tools `qadi mcp --dev-writes` registers beside the read toolkit, a closed value that exists only under `DevWrites`.
 *
 * Gate 13 (`node scripts/check-api-surface.mjs`) reads this value's tool names and descriptions against `spec/overview.md`'s
 * Tools table, the `dev-writes` rows, in both directions. No tool parameter, request field or upstream answer can add to it.
 */
export const DraftToolkit = Toolkit.make(draftPolicy, draftFixtures, draftClear);

/**
 * The handlers of the draft tools over `overlay`: each asks the upstream for `read` first, as every tool does, then edits the
 * overlay and answers what it holds, all under the server's call bounds (DVMCP-02).
 *
 * `policy` and `rows` are decoded through core's `untrustedDecoder` (`decodeInput`) before anything is held, so a text that is not
 * JSON, is too deep or is no policy is the typed `InputRefused` naming the parameter and none of the text.
 */
export const draftHandlers = (bounds: CallBoundsShape, upstream: Upstream, overlay: DraftOverlayShape) => {
  const bounded = boundedCall(bounds);
  return {
    draft_policy: (args: Tool.Parameters<typeof draftPolicy>) =>
      bounded("draft_policy", args, ({ name, policy }) =>
        Effect.gen(function* () {
          yield* requireGrants(upstream, "draft_policy");
          const decoded = yield* decodeInput("policy", policy, Policy);
          return yield* overlay.putPolicy(name, decoded);
        }),
      ),
    draft_fixtures: (args: Tool.Parameters<typeof draftFixtures>) =>
      bounded("draft_fixtures", args, ({ rows }) =>
        Effect.gen(function* () {
          yield* requireGrants(upstream, "draft_fixtures");
          return yield* overlay.putFixtures(yield* decodeInput("rows", rows, FixturesText));
        }),
      ),
    draft_clear: (args: Tool.Parameters<typeof draftClear>) =>
      bounded("draft_clear", args, () =>
        Effect.gen(function* () {
          yield* requireGrants(upstream, "draft_clear");
          return yield* overlay.clear;
        }),
      ),
  };
};

/**
 * What an answer states when it was measured under drafts: `@qadi/devtools`' `MeasuredUnder.draft` as an answer carries it, the
 * names fenced because an agent wrote them, and `undefined` when none was drafted.
 *
 * The tool-facing form is a field of the answer, so a caller spreads `{ measured }` only when this is not `undefined`.
 */
export const measuredOf = (names: ReadonlyArray<string>): MeasuredAnswer | undefined => {
  if (names.length === 0) return undefined;
  const draft: NonNullable<MeasuredUnder["draft"]> = [...new Set(names)].join(", ");
  return { draft: untrusted(draft, "id") };
};

/**
 * `answer` with the drafts it was measured under stated, or unchanged when none was (DVMCP-03).
 *
 * The one place an answer gains `measured`, so no tool states a draft its own way.
 */
export const measuredAnswer = <A extends { readonly measured?: MeasuredAnswer }>(
  answer: A,
  names: ReadonlyArray<string>,
): A => {
  const measured = measuredOf(names);
  return measured === undefined ? answer : { ...answer, measured };
};
