import { Grant } from "@qadi/devtools";
import type { DevtoolsCapability } from "@qadi/devtools";
import * as Effect from "effect/Effect";
import * as CliError from "effect/cli/CliError";
import { grantOf, probeRead, refusalOf } from "../Upstream.ts";
import type { Upstream, UpstreamRefusal } from "../Upstream.ts";
import type { NotGranted, ToolRefusal } from "./Answers.ts";

/** The tools the MCP server registers, a closed union: a tool plan widens it, and `toolGrant` is a compile error until it names the new tool. */
export type ToolName = "list_decisions";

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
};

/** The typed refusal for a capability the token lacks; typed by the table's `Capability`, so a capability the answer cannot name is a compile error here. */
const refusedCapability = (capability: Capability): NotGranted => ({ _tag: "NotGranted", capability });

/**
 * What an upstream's refusal means to an agent: a 401 or 403 is a token that lacks `read`, and anything else is an upstream
 * that could not answer, in the CLI's own sentence for it.
 */
export const toolRefusal = (refusal: UpstreamRefusal): ToolRefusal =>
  refusal._tag === "UpstreamRefused" && (refusal.status === 401 || refusal.status === 403)
    ? refusedCapability("read")
    : { _tag: "UpstreamUnavailable", reason: refusal._tag, message: refusal[CliError.userMessage] };

/** One capability asked of the upstream now: `read` through the diagnostics probe, the others through their grant route. */
export const probeCapability = (upstream: Upstream, capability: Capability): Effect.Effect<void, ToolRefusal> =>
  capability === "read"
    ? Effect.flatMap(probeRead(upstream), (read) => {
        const refusal = refusalOf(read, upstream.url.label);
        return refusal === undefined ? Effect.void : Effect.fail(toolRefusal(refusal));
      })
    : Effect.flatMap(grantOf(upstream, capability), (grant) =>
        Grant.$is("Granted")(grant) ? Effect.void : Effect.fail(refusedCapability(capability)),
      );

/**
 * Asks the upstream for every capability `tool` needs, in order, before any work, and fails with the first it lacks (T-127-88).
 *
 * Each call asks again and nothing is kept, so a revocation takes effect at the next call (T-127-61, T-127-88); a missing
 * grant is the typed `NotGranted`, never an empty answer.
 */
export const requireGrants = (upstream: Upstream, tool: ToolName): Effect.Effect<void, ToolRefusal> =>
  Effect.forEach(toolGrant[tool], (capability) => probeCapability(upstream, capability), { discard: true });
