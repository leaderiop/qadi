/**
 * A pin: a question the simulator could run, plus where it came from, and nothing captured.
 *
 * `Pin` is the decoded type of `PinWire`, one `Schema` (ADR-QD-247, AGENTS.md section 7): a pin is
 * written to page storage and re-read from text any script on the origin can write, so the type and
 * its codec are one definition and not two that drift. A pin holds the form's own fixtures and a
 * named policy's name and hash, never a captured `Live` or `Snapshot` answer and never a named
 * policy's body (INV-QD-490, T-125-26); a policy no catalogue names is held whole through core's
 * `Policy` codec.
 *
 * Stored text becomes pins through `decodeStoredPins` alone, which hands the text to core's
 * `untrustedDecoder` after a length check and answers a closed value, never a throw. This module
 * holds no schema decode call and no JSON text parse of its own, so `UNTRUSTED_DECODE_BUDGET` is
 * unchanged.
 *
 * `PIN_BOUND`, `PIN_TEXT_BOUND`, `makePin` and `PinCommandResult` are package-private: the session
 * that owns the pin list reads them, a consumer reads the types and the codec.
 */
import * as Data from "effect/Data";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Predicate from "effect/Predicate";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { encodeResourceWire, Policy, policyHashOf, untrustedDecoder } from "@qadi/core";
import type { ResourceWire, ResourceWireRefusal, UntrustedRefusal } from "@qadi/core";
import type { SimulationField } from "./SimulationFields.ts";
import { FIELD_ORDER } from "./SimulationFields.ts";
import type { SimulationInput } from "./SimulationInput.ts";
import type { SourceChoice } from "./SimulationSource.ts";

/** The most pins a list holds: a working set, so 200 sequential fixture runs stay under a second (ADR-QD-247). */
export const PIN_BOUND = 200;

/**
 * The largest id a stored pin may hold. The counter starts at 1 and adds one per pin, so no run reaches the
 * float spacing at 2^53, where `max + 1` would round onto an id already held; a stored id past this is not one
 * the counter wrote.
 */
const PIN_ID_BOUND = 2 ** 52;

/** The longest stored text read, checked before any parse so a forged megabytes-long value never reaches the parser. */
export const PIN_TEXT_BOUND = 1_000_000;

const PinPolicyWire = Schema.Union([
  Schema.TaggedStruct("Named", { name: Schema.String, pinnedAt: Schema.String }),
  Schema.TaggedStruct("Inline", { policy: Policy }),
]);

/**
 * The policy a pin asks about: a declared name with the hash it was pinned at and **no body**, or
 * a body no catalogue names.
 */
export type PinPolicy = typeof PinPolicyWire.Type;
export const PinPolicy = Data.taggedEnum<PinPolicy>();

const PinOriginWire = Schema.Union([
  Schema.TaggedStruct("Simulator", {}),
  Schema.TaggedStruct("Decision", { evaluationId: Schema.String }),
  Schema.TaggedStruct("Lens", { decisionId: Schema.String }),
]);

/** Where a pin was made: the Simulator's own question, a logged decision, or a gate's linked decision. */
export type PinOrigin = typeof PinOriginWire.Type;
export const PinOrigin = Data.taggedEnum<PinOrigin>();

const PinExpectationWire = Schema.Literals(["Allow", "Deny"]);

/** The verdict a pin is expected to answer; a pin without one asserts nothing. */
export type PinExpectation = typeof PinExpectationWire.Type;

/** What a pin's expectation makes of its badge: it holds, or it does not. */
export type PinAssertion = "Pass" | "Fail";

const SubjectWire = Schema.Struct({
  id: Schema.String,
  roles: Schema.optionalKey(Schema.Array(Schema.String)),
  permissions: Schema.optionalKey(Schema.Array(Schema.TemplateLiteral([Schema.String, ":", Schema.String]))),
  attributes: Schema.optionalKey(Schema.JsonObject),
});

/**
 * A simulation input as data, structurally a `SimulationInput`: attribute and resource values are
 * JSON, and a permission key keeps its `resource:action` shape, so a decoded pin's input runs as it is.
 */
const InputWire = Schema.Struct({
  subject: SubjectWire,
  action: Schema.optionalKey(Schema.String),
  resource: Schema.optionalKey(Schema.JsonObject),
  attributes: Schema.optionalKey(Schema.JsonObject),
  relationships: Schema.optionalKey(
    Schema.Array(Schema.Struct({ subjectId: Schema.String, relation: Schema.String, resourceId: Schema.String })),
  ),
  history: Schema.optionalKey(
    Schema.Array(Schema.Struct({ subjectId: Schema.String, event: Schema.String, resourceId: Schema.String })),
  ),
  signatures: Schema.optionalKey(
    Schema.Array(
      Schema.Struct({
        subjectId: Schema.String,
        resourceId: Schema.optionalKey(Schema.String),
        meaning: Schema.String,
        signerRole: Schema.optionalKey(Schema.String),
        signedAt: Schema.optionalKey(Schema.Finite),
        algorithm: Schema.optionalKey(Schema.String),
        keyId: Schema.optionalKey(Schema.String),
      }),
    ),
  ),
});

/**
 * The one codec of a pin (ADR-QD-247): an id from the store's counter, a label, the policy, the
 * input, an optional expectation, the origin, an optional `capturedFrom` (the pin was made from a
 * `Live` or `Snapshot` run and holds the form's fixtures, never the captured answers) and an optional
 * `unseeded` (the fields a record's replay left unseeded).
 *
 * Closed at every level: the strict decode refuses a key it does not name.
 */
export const PinWire = Schema.Struct({
  id: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: PIN_ID_BOUND })),
  label: Schema.String,
  policy: PinPolicyWire,
  input: InputWire,
  expectation: Schema.optionalKey(PinExpectationWire),
  origin: PinOriginWire,
  capturedFrom: Schema.optionalKey(Schema.Literals(["Live", "Snapshot"])),
  unseeded: Schema.optionalKey(Schema.Array(Schema.Literals(FIELD_ORDER))),
});
export type PinWire = typeof PinWire.Encoded;
export type Pin = typeof PinWire.Type;

/** Why a pin has no verdict to show yet: a name nobody has seen, a body that no longer decodes, or a question that cannot run. */
export type PinUnresolvedReason = Data.TaggedEnum<{
  UnknownName: { readonly name: string };
  Undecodable: { readonly detail: string };
  CannotRun: { readonly detail: string };
}>;
export const PinUnresolvedReason = Data.taggedEnum<PinUnresolvedReason>();

/**
 * One closed state per pin. `Failed` carries the error's tag and is never a denial (INV-QD-006);
 * `Unresolved` is a pin that was not run, with its reason.
 */
export type PinBadge = Data.TaggedEnum<{
  Pending: {};
  Allowed: { readonly fields: ReadonlyArray<string> | undefined; readonly obligations: ReadonlyArray<string> };
  Denied: {};
  Failed: { readonly error: string };
  Unresolved: { readonly reason: PinUnresolvedReason };
}>;
export const PinBadge = Data.taggedEnum<PinBadge>();

/** What the pin list counts: asserted pins that hold or do not, and the ones with no verdict or no assertion. */
export interface PinTally {
  readonly passed: number;
  readonly failed: number;
  readonly pending: number;
  readonly unresolved: number;
  readonly unasserted: number;
}

/** `Browser` keeps pins across restarts (`localStorage`), `Tab` for the tab only (`sessionStorage`). */
export type PinStorageMode = "Browser" | "Tab";

/** Why stored text was not read as pins, closed so a reader maps it with `Match.tagsExhaustive`. */
export type PinStorageRefusal = Data.TaggedEnum<{
  OtherVersion: {};
  NotJson: {};
  TooDeep: {};
  TooMany: { readonly bound: number };
  TooLong: { readonly bound: number };
  Malformed: {};
}>;
export const PinStorageRefusal = Data.taggedEnum<PinStorageRefusal>();

/** What reading the stored pins found. A refusal is a state, never a throw. */
export type PinStorageRead = Data.TaggedEnum<{
  Empty: {};
  Stored: { readonly pins: ReadonlyArray<Pin> };
  Unreadable: { readonly reason: PinStorageRefusal };
  Unavailable: { readonly detail: string };
}>;
export const PinStorageRead = Data.taggedEnum<PinStorageRead>();

/**
 * Where the pin list lives, synchronous so a model command stays one call (ADR-QD-247). The island
 * implements it over page storage.
 *
 * `write` stores in the page and holds the list in the mount; `hold` holds it in the mount only;
 * `held` answers the list last written or held within the mount, so a model rebuilt for another
 * subject starts from it while the page's store is refused or unavailable. `write` and `clear`
 * answer the state the store is in afterwards.
 *
 * `changed` is how a store tells the session that the page's value moved under it, another tab's write
 * to a shared backend: the listener then calls `read` again, which answers the new state, and the session
 * adopts it instead of writing its own list over it. A store with no other writer never calls it.
 */
export interface PinStorage {
  readonly mode: PinStorageMode;
  readonly read: () => PinStorageRead;
  /** Registers `listener` for the page's value changing under this store; answers the call that removes it. */
  readonly changed: (listener: () => void) => () => void;
  readonly write: (pins: ReadonlyArray<Pin>) => PinStorageRead;
  readonly hold: (pins: ReadonlyArray<Pin>) => void;
  readonly held: () => ReadonlyArray<Pin>;
  readonly clear: () => PinStorageRead;
}

const PinsEnvelope = Schema.Struct({ v: Schema.Literal(1), pins: Schema.Array(PinWire) });

/** A version other than 1: a newer build wrote it, and this one must not call it malformed. */
interface OtherVersion {
  readonly _tag: "OtherVersion";
}

// Runs after the depth guard and before the strict decode, so a newer build's envelope reads as
// such even when its pins are shaped in a way this build does not know.
const versionRefusal = (input: unknown): Result.Result<unknown, OtherVersion> =>
  Predicate.hasProperty(input, "v") && typeof input.v === "number" && input.v !== 1
    ? Result.fail({ _tag: "OtherVersion" })
    : Result.succeed(input);

const decoder = untrustedDecoder(PinsEnvelope, { unknownKeys: "refuse", prepare: versionRefusal });

const refusalOf = (refusal: UntrustedRefusal | OtherVersion): PinStorageRefusal =>
  Match.value(refusal).pipe(
    Match.tagsExhaustive({
      NotJson: () => PinStorageRefusal.NotJson(),
      TooDeep: () => PinStorageRefusal.TooDeep(),
      Malformed: () => PinStorageRefusal.Malformed(),
      OtherVersion: () => PinStorageRefusal.OtherVersion(),
    }),
  );

/**
 * Stored text as pins, or the reason it is not. Never throws.
 *
 * `null` is `Empty`. Text over `PIN_TEXT_BOUND` is refused before any parse; the rest goes through
 * core's `untrustedDecoder` (strict keys, depth guard), and a list over `PIN_BOUND` is refused whole
 * rather than trimmed, so no pin is lost silently. A list whose ids repeat is refused whole too, and an id
 * the counter could not have written (not an integer from 1 to `PIN_ID_BOUND`) is `Malformed`: the
 * session finds a pin by its id, so a list it cannot address is never loaded (INV-QD-490).
 */
export const decodeStoredPins = (text: string | null): PinStorageRead => {
  if (text === null) return PinStorageRead.Empty();
  if (text.length > PIN_TEXT_BOUND) {
    return PinStorageRead.Unreadable({ reason: PinStorageRefusal.TooLong({ bound: PIN_TEXT_BOUND }) });
  }
  return Result.match(decoder.decodeText(text), {
    onFailure: (refusal) => PinStorageRead.Unreadable({ reason: refusalOf(refusal) }),
    onSuccess: ({ pins }) =>
      pins.length > PIN_BOUND
        ? PinStorageRead.Unreadable({ reason: PinStorageRefusal.TooMany({ bound: PIN_BOUND }) })
        : // A list that holds one id twice is refused whole: the session addresses a pin by its id.
          new Set(pins.map(({ id }) => id)).size !== pins.length
          ? PinStorageRead.Unreadable({ reason: PinStorageRefusal.Malformed() })
          : PinStorageRead.Stored({ pins }),
  });
};

const encodeEnvelope = Schema.encodeSync(PinsEnvelope);

/**
 * The versioned envelope `{ v: 1, pins }` as text, the one form `decodeStoredPins` reads.
 *
 * Takes pins already admitted (`makePin`) or decoded; a value that is not a pin raises the schema's
 * own error rather than being written.
 */
export const encodeStoredPins = (pins: ReadonlyArray<Pin>): string =>
  JSON.stringify(encodeEnvelope({ v: 1, pins }));

/**
 * What a pin command answers: the pin, or the refusal that the list is full, that the question holds a
 * value JSON cannot carry, or that the list would encode longer than `PIN_TEXT_BOUND` (only the session
 * knows that, for it holds the list; `makePin` never answers it).
 */
export type PinCommandResult = Data.TaggedEnum<{
  Pinned: { readonly pin: Pin };
  Full: { readonly bound: number };
  NotJson: {};
  TooLong: { readonly bound: number };
}>;
export const PinCommandResult = Data.taggedEnum<PinCommandResult>();

/** The question a pin is made from, and where it came from. */
export interface PinParts {
  readonly policy: Policy;
  readonly input: SimulationInput;
  /** The source the question was asked under; `Live` and `Snapshot` mark the pin `capturedFrom`. */
  readonly source: SourceChoice;
  /** The name a declared catalogue gives the policy, when one does. */
  readonly name: string | undefined;
  readonly origin: PinOrigin;
  /** The fields a record's replay left unseeded (`unseededByReplay`); absent for a Simulator pin. */
  readonly unseeded: ReadonlyArray<SimulationField> | undefined;
  /** The label, when the viewer has chosen one; the default is `{subject} · {action} · {resource}`. */
  readonly label?: string;
}

const jsonRecord = (
  record: Readonly<Record<string, unknown>> | undefined,
): Result.Result<ResourceWire | undefined, ResourceWireRefusal> =>
  record === undefined ? Result.succeed(undefined) : encodeResourceWire(record);

/** The resource by its id, else its type. */
const resourceWords = (resource: Readonly<Record<string, unknown>> | undefined): string => {
  if (resource === undefined) return "no resource";
  const id = resource["id"];
  if (typeof id === "string") return id;
  const type = resource["type"];
  return typeof type === "string" ? type : "resource";
};

const labelOf = (input: SimulationInput): string =>
  `${input.subject.id} · ${input.action ?? "no action"} · ${resourceWords(input.resource)}`;

/** The input as data: every unknown value through `encodeResourceWire`, so one JSON cannot carry refuses the pin. */
const inputOf = (input: SimulationInput): Result.Result<Pin["input"], ResourceWireRefusal> =>
  Result.map(
    Result.all({
      subjectAttributes: jsonRecord(input.subject.attributes),
      attributes: jsonRecord(input.attributes),
      resource: jsonRecord(input.resource),
    }),
    ({ subjectAttributes, attributes, resource }) => ({
      subject: {
        id: input.subject.id,
        ...(input.subject.roles === undefined ? {} : { roles: input.subject.roles }),
        ...(input.subject.permissions === undefined ? {} : { permissions: input.subject.permissions }),
        ...(subjectAttributes === undefined ? {} : { attributes: subjectAttributes }),
      },
      ...(input.action === undefined ? {} : { action: input.action }),
      ...(resource === undefined ? {} : { resource }),
      ...(attributes === undefined ? {} : { attributes }),
      ...(input.relationships === undefined ? {} : { relationships: input.relationships }),
      ...(input.history === undefined ? {} : { history: input.history }),
      ...(input.signatures === undefined ? {} : { signatures: input.signatures }),
    }),
  );

const isPin = Schema.is(PinWire);

/**
 * A pin from a question, or why there is none (BEH-QD-994).
 *
 * `held` is how many pins the list already holds: at `PIN_BOUND` the answer is `Full` and nothing is
 * dropped to make room. The pin copies the question's own input (the form's fixtures) and a named
 * policy's name and hash; it never reads a captured answer, which is not among its parts. A pin that
 * would not read back from its own stored text (a value too deep, text too long, a non-finite
 * number) is `NotJson`, so a pin the list holds is a pin the store can return.
 */
export const makePin = (id: number, parts: PinParts, held: number): PinCommandResult => {
  if (held >= PIN_BOUND) return PinCommandResult.Full({ bound: PIN_BOUND });
  const input = inputOf(parts.input);
  if (Result.isFailure(input)) return PinCommandResult.NotJson();
  const hash = policyHashOf(parts.policy);
  const candidate: Pin = {
    id,
    label: parts.label ?? labelOf(parts.input),
    policy:
      parts.name !== undefined && Option.isSome(hash)
        ? PinPolicy.Named({ name: parts.name, pinnedAt: hash.value })
        : PinPolicy.Inline({ policy: parts.policy }),
    input: input.success,
    origin: parts.origin,
    ...(parts.source === "Fixtures" ? {} : { capturedFrom: parts.source }),
    ...(parts.unseeded === undefined ? {} : { unseeded: parts.unseeded }),
  };
  if (!isPin(candidate)) return PinCommandResult.NotJson();
  const reads = Result.try({ try: () => decodeStoredPins(encodeStoredPins([candidate])), catch: () => undefined });
  return Result.isSuccess(reads) && reads.success._tag === "Stored"
    ? PinCommandResult.Pinned({ pin: candidate })
    : PinCommandResult.NotJson();
};
