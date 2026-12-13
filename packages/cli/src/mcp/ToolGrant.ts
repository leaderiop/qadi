import { Grant } from "@qadi/devtools";
import type { DevtoolsCapability } from "@qadi/devtools";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as CliError from "effect/cli/CliError";
import { grantOf, probeRead, refusalOfNotGranted, UpstreamRead } from "../Upstream.ts";
import type { Upstream, UpstreamRefusal } from "../Upstream.ts";
import type { NotGranted, ToolRefusal } from "./Answers.ts";

/** The tools the MCP server registers, a closed union: a tool plan widens it, and `toolGrant` is a compile error until it names the new tool. */
export type ToolName =
  | "list_decisions"
  | "explain"
  | "check"
  | "simulate"
  | "who_can"
  | "run_assertions"
  | "diff_policy"
  | "draft_policy"
  | "draft_fixtures"
  | "draft_clear";

/** What a tool may need of the upstream's token: `read`, the diagnostics 200 every read route shares, or one of the devtools grants. */
export type Capability = "read" | DevtoolsCapability;

/**
 * The capabilities each tool needs, one row per tool, in the order they are probed (T-127-88).
 *
 * The upstream is the authority: this table only names what to ask it. It grants nothing, removes nothing and is never read
 * for an answer of its own, so there is no second permission model beside the server's.
 */
export const toolGrant: { readonly [T in ToolName]: ReadonlyArray<Capability> } = {
  list_decisions: ["read"],
  explain: ["read", "whyNot", "remedies"],
  // It evaluates over no stored data and reads no port route of the upstream, so `read` is all it asks.
  check: ["read"],
  simulate: ["read"],
  // `read`, and then the who-can grant of the server: the answer is what the grant allows, so a token without it learns nothing.
  who_can: ["read", "whoCan"],
  // The pins file is the server's own, read once at startup, and each pin runs over its own fixtures, so `read` is all it asks.
  run_assertions: ["read"],
  // It asks the recorded questions of two revisions and synthesises none, so it needs the backlog `read` guards and nothing else.
  diff_policy: ["read"],
  // The draft tools edit an in-memory overlay and ask the upstream for nothing but the same `read` every tool needs: a token that
  // cannot read the server's decisions is not one an agent drafts against (DVMCP-03).
  draft_policy: ["read"],
  draft_fixtures: ["read"],
  draft_clear: ["read"],
};

/**
 * The capabilities of each tool's row that gate one section of its answer, not the answer.
 *
 * A tool answers without a section when its grant is absent, as `NotGranted { capability }` in that section's place, and fails
 * with it only for the capabilities of its row that are not here. `requireGrants` therefore asks for the rest, and the tool asks
 * for these when it builds the section, so a section is never asked for before its answer is known to need it.
 */
export const toolSections: { readonly [T in ToolName]: ReadonlyArray<DevtoolsCapability> } = {
  list_decisions: [],
  explain: ["whyNot", "remedies"],
  check: [],
  simulate: [],
  who_can: [],
  run_assertions: [],
  diff_policy: [],
  draft_policy: [],
  draft_fixtures: [],
  draft_clear: [],
};

/** The typed refusal for a capability the token lacks; typed by the table's `Capability`, so a capability the answer cannot name is a compile error here. */
const refusedCapability = (capability: Capability): NotGranted => ({ _tag: "NotGranted", capability });

/** An upstream that could not answer, in the CLI's own sentence for the refusal: its tag, and never a body or a credential. */
const unavailable = (refusal: UpstreamRefusal): ToolRefusal => ({
  _tag: "UpstreamUnavailable",
  reason: refusal._tag,
  message: refusal[CliError.userMessage],
});

/**
 * What an upstream's refusal means to an agent: a 401 or 403 is a token that lacks `read`, and anything else is an upstream
 * that could not answer, in the CLI's own sentence for it.
 *
 * Only a refusal that carries a status of the server's own (`UpstreamRefused`) can be a missing token, so a redirect's status is
 * never read as one: the match names the tag, and the others answer `unavailable` by construction.
 */
export const toolRefusal: (refusal: UpstreamRefusal) => ToolRefusal = Match.type<UpstreamRefusal>().pipe(
  Match.tag("UpstreamRefused", (refused) =>
    refused.status === 401 || refused.status === 403 ? refusedCapability("read") : unavailable(refused),
  ),
  Match.orElse(unavailable),
);

const isSection = (tool: ToolName, capability: Capability): boolean =>
  toolSections[tool].some((section) => section === capability);

/** The reading of an upstream that granted `read`: the diagnostics 200 every read route shares. */
export type GrantedRead = Extract<UpstreamRead, { readonly _tag: "Granted" }>;

/**
 * `read` asked of the upstream now: its diagnostics reading when it is granted, and the typed refusal otherwise.
 *
 * It is the one place `read` is asked, so a tool that also needs what the reading holds (the port-call log of a trace) takes it
 * from this answer and never asks twice.
 */
export const grantedRead = (upstream: Upstream): Effect.Effect<GrantedRead, ToolRefusal> =>
  Effect.flatMap(probeRead(upstream), (read) =>
    UpstreamRead.$is("Granted")(read)
      ? Effect.succeed(read)
      : Effect.fail(toolRefusal(refusalOfNotGranted(read, upstream.url.label))),
  );

/**
 * Whether the upstream grants this viewer `capability` now: asked on every call, and kept by no one.
 *
 * A grant route that could not answer is `UpstreamUnavailable`, never a `false`, so an outage never tells an agent its token
 * lacks a permission it holds.
 */
export const sectionGranted = (upstream: Upstream, capability: DevtoolsCapability): Effect.Effect<boolean, ToolRefusal> =>
  grantOf(upstream, capability).pipe(Effect.map(Grant.$is("Granted")), Effect.mapError(toolRefusal));

/** One capability asked of the upstream now: `read` through the diagnostics probe, the others through their grant route. */
export const probeCapability = (upstream: Upstream, capability: Capability): Effect.Effect<void, ToolRefusal> =>
  capability === "read"
    ? Effect.asVoid(grantedRead(upstream))
    : Effect.flatMap(sectionGranted(upstream, capability), (granted) =>
        granted ? Effect.void : Effect.fail(refusedCapability(capability)),
      );

/**
 * Asks the upstream for every capability `tool` needs, in order, before any work, and fails with the first it lacks (T-127-88).
 *
 * Each call asks again and nothing is kept, so a revocation takes effect at the next call (T-127-61, T-127-88); a missing
 * grant is the typed `NotGranted`, never an empty answer.
 */
export const requireGrants = (upstream: Upstream, tool: ToolName): Effect.Effect<void, ToolRefusal> =>
  Effect.forEach(
    toolGrant[tool].filter((capability) => !isSection(tool, capability)),
    (capability) => probeCapability(upstream, capability),
    { discard: true },
  );
