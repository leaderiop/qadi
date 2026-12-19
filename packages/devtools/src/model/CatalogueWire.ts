/**
 * The catalogue file's codec, read by the CLI's devtools and MCP commands.
 *
 * A catalogue file is named policies and candidate roles as data, so the served dock and the agent
 * get them without a module being imported or any code in the file being run (ADR-QD-249, BEH-QD-1053).
 * `CatalogueWire` is its one `Schema` (AGENTS.md section 7): `{ version: 1, policies, roles }`, with
 * each policy body through core's `Policy` codec and each role through a recursive role schema
 * beside it whose type is core's `Role`.
 *
 * Text becomes a `Catalogue` through `decodeCatalogue` alone, which hands the text to core's
 * `untrustedDecoder` (strict keys, depth guard) after a length check and answers a closed value,
 * never a throw. A refusal holds only its stage, never the text, so a file's content cannot reach a
 * terminal or a log through it. This module holds no schema decode call and no JSON text parse of
 * its own, so `UNTRUSTED_DECODE_BUDGET` is unchanged.
 *
 * `CATALOGUE_TEXT_BOUND` is not a `ModelBounds` row: the dock model never holds the file's text (the
 * CLI reads it once at startup), so there is no store whose occupancy a row could state (ADR-QD-249).
 */
import * as Data from "effect/Data";
import * as Match from "effect/Match";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { PermissionSchema, Policy, untrustedDecoder } from "@qadi/core";
import type { Permission, UntrustedRefusal } from "@qadi/core";
import type { Catalogue } from "./Catalogue.ts";

/** The longest catalogue text read, checked before any parse, as `PIN_TEXT_BOUND` bounds stored pins (ADR-QD-249). */
export const CATALOGUE_TEXT_BOUND = 1_000_000;

// The self-referential type is written first, as `Schema.suspend` needs a named type to close the loop.
interface RoleWireType {
  readonly name: string;
  readonly permissions: ReadonlyArray<Permission>;
  readonly inherits: ReadonlyArray<RoleWireType>;
}

const RoleWire: Schema.Codec<RoleWireType> = Schema.Struct({
  name: Schema.String,
  permissions: Schema.Array(PermissionSchema),
  inherits: Schema.Array(Schema.suspend((): Schema.Codec<RoleWireType> => RoleWire)),
});

/**
 * The catalogue file: `{ version: 1, policies: { [name]: Policy }, roles: Role[] }`, closed at every level
 * by the strict decode.
 */
export const CatalogueWire = Schema.Struct({
  version: Schema.Literal(1),
  policies: Schema.Record(Schema.String, Policy),
  roles: Schema.Array(RoleWire),
});
export type CatalogueWire = typeof CatalogueWire.Type;

/**
 * What reading catalogue text found: the catalogue the dock's model takes, or the stage that refused it.
 *
 * `Refused` carries the stage and nothing of the text (T-127-27).
 */
export type CatalogueWireRead = Data.TaggedEnum<{
  Decoded: { readonly catalogue: Required<Catalogue> };
  Refused: { readonly stage: "TooLong" | "NotJson" | "TooDeep" | "Malformed" };
}>;
export const CatalogueWireRead = Data.taggedEnum<CatalogueWireRead>();

const decoder = untrustedDecoder(CatalogueWire, { unknownKeys: "refuse" });

const stageOf = (refusal: UntrustedRefusal): Extract<CatalogueWireRead, { _tag: "Refused" }>["stage"] =>
  Match.value(refusal).pipe(
    Match.tagsExhaustive({
      NotJson: () => "NotJson" as const,
      TooDeep: () => "TooDeep" as const,
      Malformed: () => "Malformed" as const,
    }),
  );

/**
 * Catalogue text as a catalogue, or the stage that refused it. Never throws.
 *
 * Text over `CATALOGUE_TEXT_BOUND` is `TooLong` before any parse; the rest goes through core's
 * `untrustedDecoder`, so non-JSON is `NotJson`, a nesting past `MAX_DECODE_DEPTH` is `TooDeep`, and a
 * wrong version, an unknown key at any level or a missing field is `Malformed`.
 */
export const decodeCatalogue = (text: string): CatalogueWireRead =>
  text.length > CATALOGUE_TEXT_BOUND
    ? CatalogueWireRead.Refused({ stage: "TooLong" })
    : Result.match(decoder.decodeText(text), {
        onFailure: (refusal) => CatalogueWireRead.Refused({ stage: stageOf(refusal) }),
        onSuccess: ({ policies, roles }) => CatalogueWireRead.Decoded({ catalogue: { policies, roles } }),
      });
