import type { Policy, StoredRecord } from "@qadi/core";
import type { CatalogueWire } from "@qadi/devtools";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import type { UnknownPolicy } from "./Answers.ts";
import type { DraftOverlayShape } from "./Drafts.ts";
import { untrusted } from "./Untrusted.ts";

/** The policy a catalogue declares under `name`, never an inherited member such as `toString`. */
const declared = (catalogue: CatalogueWire | undefined, name: string): Policy | undefined =>
  catalogue !== undefined && Object.hasOwn(catalogue.policies, name) ? catalogue.policies[name] : undefined;

/**
 * The policy an agent named, as the one the catalogue declares under that name, else the one a held decision recorded under
 * that `name#hash` ref, else {@link UnknownPolicy} (DVMCP-01).
 *
 * The catalogue is asked first, so a name an operator declared is never shadowed by a record, and a ref is only ever an exact
 * match: a ref a record carries is the host's own catalog's word for the policy that decided, and no part of it is parsed
 * here. `observed` is the records the MCP has already projected, and nothing is read from a record but its policy and ref.
 * An unknown reference is the agent's own text, so it is answered fenced.
 */
export const resolvePolicy = (
  ref: string,
  catalogue: CatalogueWire | undefined,
  observed: ReadonlyArray<StoredRecord>,
): Result.Result<Policy, UnknownPolicy> => {
  const named = declared(catalogue, ref);
  if (named !== undefined) return Result.succeed(named);
  for (const stored of observed) {
    if (stored.record._tag === "Decision" && stored.record.policyRef === ref) return Result.succeed(stored.record.policy);
  }
  return Result.fail({ _tag: "UnknownPolicy", ref: untrusted(ref, "id") });
};

/**
 * The draft `ref` names in `drafts`, or `undefined`: no overlay (`ReadOnly`), no draft of that name, or a name that is not one.
 *
 * A draft is read only by the exact name the caller gave and is asked before the catalogue, so a caller who drafts a catalogue
 * policy's name measures its draft and the answer says so (`measured.draft`). Nothing lists the overlay.
 */
export const draftOf = (drafts: DraftOverlayShape | undefined, ref: string): Effect.Effect<Policy | undefined> =>
  drafts === undefined ? Effect.succeed(undefined) : drafts.policy(ref);
