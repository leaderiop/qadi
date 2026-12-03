/**
 * A seed's wire form: what a server's decision carries to a client, by allow-list.
 *
 * The seed classes ({@link SeededAllow}, {@link SeededDeny}) are what a client
 * holds; this is what crosses to it as JSON and is decoded back, only through
 * `untrustedDecoder` ({@link decodeClientDecision}).
 *
 * Each arm is built from `DecisionWire`'s own field structs by an allow-list
 * (`Struct.pick` by {@link ALLOW_CARRIED} and {@link DENY_CARRIED}), never by
 * omitting the fields a seed withholds: a deny-list would ship a field added to
 * `DecisionWire` tomorrow, and the trace and a denial's reason are the very
 * fields a server withholds by default. The trace, and a denial's reason, travel
 * only inside `disclosure`, and `ClientDecisionWire.test.ts` fails when a wire
 * field is in neither the carried list nor the withheld list of
 * `SeededDecision.ts` (ADR-QD-157, ADR-QD-143, ADR-QD-228).
 *
 * The transformation from the arm to the seed class refuses a disclosed trace
 * that disagrees with the fields carried beside it (`seedEntryAgrees`,
 * INV-QD-170), so a forged trace is a `Malformed` refusal and never a seed. Each
 * arm's `Schema.decodeTo` is a counted token of `UNTRUSTED_DECODE_BUDGET`: it runs
 * only through the decoder below, after the depth guard.
 *
 * No `"use client"`: this must also run under a server render.
 */
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as SchemaGetter from "effect/SchemaGetter";
import * as SchemaIssue from "effect/SchemaIssue";
import * as Struct from "effect/Struct";
import { DecisionWireAllow, DecisionWireDeny } from "./DecisionWire.ts";
import { makeSubjectId } from "./Identity.ts";
import {
  AllowDisclosure,
  DenyDisclosure,
  SeededAllow,
  SeededDeny,
  seededDecisionOf,
  seedEntryAgrees,
} from "./SeededDecision.ts";
import type { SeededDecision } from "./SeededDecision.ts";
import { SubjectKey } from "./SubjectKey.ts";
import { untrustedDecoder } from "./UntrustedDecode.ts";

/**
 * The `DecisionWireAllow` fields an allow seed carries on the wire as top-level keys.
 *
 * Module-private beyond the test that classifies it: exported from the module and
 * kept out of the barrel (AGENTS.md section 9).
 */
export const ALLOW_CARRIED = [
  "evaluationId",
  "subjectId",
  "durationMillis",
  "visibleFields",
  "obligations",
] as const;

/** The `DecisionWireDeny` fields a denial seed carries as top-level keys. A denial's obligations are always empty, so they are not carried. */
export const DENY_CARRIED = ["evaluationId", "subjectId", "durationMillis"] as const;

/** What the seed class hands the arm on encode: the carried keys, the disclosure and the optional key, and nothing an instance might hold beside them. */
const ALLOW_ENCODED = [...ALLOW_CARRIED, "disclosure", "subjectKey"] as const;
const DENY_ENCODED = [...DENY_CARRIED, "disclosure", "subjectKey"] as const;

const REFUSED_DISCLOSURE = "a disclosed trace disagrees with the fields carried beside it";

/**
 * The schema of an arm's `subjectKey` field: the key a seed may carry, or the refusal of one.
 *
 * Closed, so an arm is built either keyed (a seed on its own) or keyless (a row of a decisions
 * answer, whose one key travels beside the rows).
 */
type KeyField = Schema.optionalKey<typeof SubjectKey> | Schema.optionalKey<typeof Schema.Never>;

const allowArmWith = (subjectKey: KeyField) =>
  Schema.TaggedStruct("Allow", {
    ...Struct.pick(DecisionWireAllow.fields, ALLOW_CARRIED),
    disclosure: AllowDisclosure,
    subjectKey,
  }).pipe(
    Schema.decodeTo(Schema.instanceOf(SeededAllow), {
      decode: SchemaGetter.transformEffect((arm) => {
        const { subjectId, subjectKey: key, ...entry } = arm;
        return seedEntryAgrees(entry)
          ? Effect.succeed(seededDecisionOf(entry, makeSubjectId(subjectId), key))
          : Effect.fail(new SchemaIssue.InvalidValue({ message: REFUSED_DISCLOSURE }));
      }),
      encode: SchemaGetter.transform((seed) => ({ ...Struct.pick(seed, ALLOW_ENCODED), _tag: "Allow" })),
    }),
  );

const denyArmWith = (subjectKey: KeyField) =>
  Schema.TaggedStruct("Deny", {
    ...Struct.pick(DecisionWireDeny.fields, DENY_CARRIED),
    disclosure: DenyDisclosure,
    subjectKey,
  }).pipe(
    Schema.decodeTo(Schema.instanceOf(SeededDeny), {
      decode: SchemaGetter.transformEffect((arm) => {
        const { subjectId, subjectKey: key, ...entry } = arm;
        return seedEntryAgrees(entry)
          ? Effect.succeed(seededDecisionOf(entry, makeSubjectId(subjectId), key))
          : Effect.fail(new SchemaIssue.InvalidValue({ message: REFUSED_DISCLOSURE }));
      }),
      encode: SchemaGetter.transform((seed) => ({ ...Struct.pick(seed, DENY_ENCODED), _tag: "Deny" })),
    }),
  );

/**
 * A seed's wire form: the verdict's own `Allow` or `Deny` tag over the allow-listed fields.
 *
 * Its decoded side is the {@link SeededDecision} classes; its encoded side, the
 * `ClientDecisionWire` type, is plain JSON.
 */
export const ClientDecisionWire = Schema.Union([
  allowArmWith(Schema.optionalKey(SubjectKey)),
  denyArmWith(Schema.optionalKey(SubjectKey)),
]);
export type ClientDecisionWire = typeof ClientDecisionWire.Encoded;

/**
 * A reply row's decision: {@link ClientDecisionWire}'s arms with the key refused.
 *
 * A key on a row of a decisions answer is `Malformed`, so a remote answer is never read as a
 * covering seed (INV-QD-463); the one session key travels once beside the rows. Built by the same
 * arm builders as the keyed arms, so the two cannot drift. Module-exported and kept out of the barrel.
 */
export const ClientDecisionWireKeyless = Schema.Union([
  allowArmWith(Schema.optionalKey(Schema.Never)),
  denyArmWith(Schema.optionalKey(Schema.Never)),
]);

const decoder = untrustedDecoder(ClientDecisionWire, { unknownKeys: "refuse" });

/**
 * Untrusted input as a seed, or the reason it is not one.
 *
 * The one decode of the wire: the depth guard, then a strict decode that refuses an
 * undeclared key, a malformed subject key and a disclosed trace that disagrees with
 * its entry. Never throws.
 */
export const decodeClientDecision = decoder.decode;

const encoder = Schema.encodeResult(ClientDecisionWire);

/**
 * A seed as its wire form, from the schema's own encoder.
 *
 * A `Result` because the installed encoder's type admits a schema failure; for a
 * seed the classes accept it is always a success. Never throws.
 */
export const encodeClientDecision = (
  seed: SeededDecision,
): Result.Result<ClientDecisionWire, Schema.SchemaError> => encoder(seed);
