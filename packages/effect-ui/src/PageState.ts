/**
 * The one reader of a server page's state: a client adopts the server render whole, or reads
 * nothing from it.
 *
 * Page state is untrusted text embedded in a page, and a cache, a proxy or an attacker may have
 * altered it. {@link readPageState} is its only parse, through `@qadi/core`'s `untrustedDecoder`
 * (the depth guard, a strict decode), so this module holds no `UNTRUSTED_DECODE_BUDGET` token.
 * It never fails: it answers {@link PageStateReading}, `Adopt` with the state or `Fresh` with the
 * reason it was refused and how many decision entries went with it, and counts every refusal
 * itself, so no caller can forget to report one.
 *
 * Whole or nothing (INV-QD-465): a payload that mixes subjects, carries a failure or is static has
 * no safe partial reading, so any disagreement refuses all of it, never only the bad entry. A
 * refusal leads to a fresh client render, which the app chooses (BEH-QD-896): on `Fresh` it
 * hydrates with no state. The hydrator lives in `effect/ui/html`, so this package never calls it.
 *
 * It does not compare the payload's subject key with a cookie or any key outside the payload: a
 * page for one subject under another's cookie adopts nothing already, because the other subject's
 * components ask with the other subject's key.
 *
 * Only the envelope, the `qadi/Decision` entries and, beside them, the `qadi/HydrationMarker` entry
 * are checked. `effect/ui` skips what it cannot decode of another query's entries
 * (`HydrationDecodeFailed`) and ignores the whole `~query` for a tuple that is not the dehydrated
 * shape, which costs availability and never safety, so every other query's entry is accepted as it
 * is. The marker is checked because `RecheckOnAdoption` re-checks the seeds only when it reads
 * `"server"`, and a payload that could say anything else would let whoever forged a seed also turn
 * its re-check off: decision entries without a server marker beside them are `Malformed`. A marker
 * with no decision entries is accepted whatever it says, because there is no seed for it to protect.
 *
 * No `"use client"`: a server render reads it too.
 */
import { decodeClientDecision, untrustedDecoder, UntrustedRefusal } from "@qadi/core";
import type { HydrationDropReason, SubjectKey } from "@qadi/core";
import * as Arr from "effect/Array";
import * as Brand from "effect/Brand";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type { Renderer } from "effect/ui";
import { DecisionArgsSchema } from "./DecisionQuery.ts";
import { countDropped, countSeeded } from "./HydrationCounts.ts";

/**
 * A page state `readPageState` adopted: the renderer's own state, branded.
 *
 * Only this module makes one, so a value of this type is a state that was read whole.
 */
export type PageState = Renderer.State & Brand.Brand<"qadi/PageState">;

/** Module-private: a page state is branded only here, after every check passed. */
const brandPageState = Brand.nominal<PageState>();

/**
 * Why a page state was refused.
 *
 * - `NotJson`: the text is not JSON.
 * - `TooDeep`: it nests deeper than `MAX_DECODE_DEPTH`; nothing recursed into it.
 * - `Malformed`: its envelope is not the renderer's, a decision entry is not what the server writes, or
 *   decision entries come with no `"server"` marker beside them.
 * - `Static`: a `static: true` render, which hydrates with no window and unknown age.
 * - `ForeignSubject`: decision entries name more than one subject key, or a seed names another key than its args.
 * - `Failure`: a decision entry holds a failure, which the server role never ships.
 *
 * Closed, so an app maps it with `Match.tagsExhaustive` and a new arm is a compile error there.
 */
export type PageStateRefusal = Data.TaggedEnum<{
  NotJson: {};
  TooDeep: {};
  Malformed: {};
  Static: {};
  ForeignSubject: {};
  Failure: {};
}>;

/** Constructors and guards for {@link PageStateRefusal}. */
export const PageStateRefusal = Data.taggedEnum<PageStateRefusal>();

/**
 * The hydration drop reason a page-state refusal is counted under (ADR-QD-240).
 *
 * One closed table, so a seventh refusal is a compile error here and none goes uncounted. It is
 * read only by `readPageState`, which hands the reason to `HydrationCounts.ts`.
 */
export const dropReasonOf: (refusal: PageStateRefusal) => HydrationDropReason = Match.type<PageStateRefusal>().pipe(
  Match.tagsExhaustive({
    NotJson: (): HydrationDropReason => "MalformedPayload",
    Malformed: (): HydrationDropReason => "MalformedPayload",
    TooDeep: (): HydrationDropReason => "PayloadTooDeep",
    ForeignSubject: (): HydrationDropReason => "PayloadSubjectMismatch",
    Static: (): HydrationDropReason => "StaticPayload",
    Failure: (): HydrationDropReason => "PayloadWithFailure",
  }),
);

/**
 * What `readPageState` answered.
 *
 * `Adopt` carries the state to hydrate with. `Fresh` carries the refusal and `entries`, the number
 * of decision entries discarded with the payload: 0 when the payload was never read far enough to
 * count (`NotJson`, `TooDeep`, an envelope that is `Malformed`, a decision list that is not a list).
 */
export type PageStateReading = Data.TaggedEnum<{
  Adopt: { readonly state: PageState };
  Fresh: { readonly refusal: PageStateRefusal; readonly entries: number };
}>;

/** Constructors and guards for {@link PageStateReading}. */
export const PageStateReading = Data.taggedEnum<PageStateReading>();

/**
 * The envelope: `Renderer.State`'s own shape, its named keys and a string-keyed rest.
 *
 * The rest mirrors the renderer's index signature (instance paths by key), so it is Effect's type
 * and no widening of ours.
 */
const Envelope = Schema.StructWithRest(
  Schema.Struct({
    "~deferred": Schema.optionalKey(Schema.Array(Schema.String)),
    "~query": Schema.optionalKey(Schema.Record(Schema.String, Schema.Unknown)),
    "~props": Schema.optionalKey(Schema.Unknown),
    "~reported": Schema.optionalKey(Schema.Record(Schema.String, Schema.Unknown)),
    "~static": Schema.optionalKey(Schema.Boolean),
    "~key": Schema.optionalKey(Schema.String),
  }),
  [Schema.Record(Schema.String, Schema.Unknown)],
);

/** The dehydrated tuple of one query entry: `[argsKey, 0 | 1, value or errors, timestamp]`. */
const Tuples = Schema.Array(Schema.Tuple([Schema.String, Schema.Literals([0, 1]), Schema.Unknown, Schema.Number]));

/** The query name the decision entries sit under in `~query`; `QadiDecision`'s own. */
const DECISION_QUERY = "qadi/Decision";

/** The query name the marker `RecheckOnAdoption` reads sits under in `~query`; `HydrationMarker`'s own. */
const MARKER_QUERY = "qadi/HydrationMarker";

/** The args key of the one marker entry: `RecheckOnAdoption` peeks it with `{}`, so an entry under any other key is never read. */
const MARKER_ARGS_KEY = "{}";

const envelope = untrustedDecoder(Envelope, { unknownKeys: "refuse" });
const tuples = untrustedDecoder(Tuples, { unknownKeys: "refuse" });
const args = untrustedDecoder(DecisionArgsSchema, { unknownKeys: "refuse" });

/** The refusal an untrusted decode's refusal is read as; closed, so a new arm is a compile error. */
const refusalOfDecode: (refusal: UntrustedRefusal) => PageStateRefusal = Match.type<UntrustedRefusal>().pipe(
  Match.tagsExhaustive({
    NotJson: () => PageStateRefusal.NotJson(),
    TooDeep: () => PageStateRefusal.TooDeep(),
    Malformed: () => PageStateRefusal.Malformed(),
  }),
);

/** The same for a piece of the payload: text that is not JSON there is a malformed entry, not a payload that is not JSON. */
const refusalOfPart: (refusal: UntrustedRefusal) => PageStateRefusal = Match.type<UntrustedRefusal>().pipe(
  Match.tagsExhaustive({
    NotJson: () => PageStateRefusal.Malformed(),
    TooDeep: () => PageStateRefusal.TooDeep(),
    Malformed: () => PageStateRefusal.Malformed(),
  }),
);

const fresh = (refusal: PageStateRefusal, entries: number): PageStateReading =>
  PageStateReading.Fresh({ refusal, entries });

/** The decision entries of a decoded envelope: absent when the state names none. */
const decisionList = (state: typeof Envelope.Type): unknown => {
  const query = state["~query"];
  return query !== undefined && Object.hasOwn(query, DECISION_QUERY) ? query[DECISION_QUERY] : undefined;
};

/** Whether the state's marker entry is exactly the one the server role writes: one settled tuple, under the key the client peeks, answering `"server"`. */
const markedByServer = (state: typeof Envelope.Type): boolean => {
  const query = state["~query"];
  const decoded = tuples.decode(query !== undefined && Object.hasOwn(query, MARKER_QUERY) ? query[MARKER_QUERY] : undefined);
  if (Result.isFailure(decoded)) return false;
  const [entry, ...more] = decoded.success;
  return entry !== undefined && more.length === 0 && entry[0] === MARKER_ARGS_KEY && entry[1] === 0 && entry[2] === "server";
};

/** The refusal of a list of decision entries, or the subject key they all name, `undefined` for none. */
const refusalOfEntries = (list: unknown): PageStateRefusal | undefined => {
  const decoded = tuples.decode(list);
  if (Result.isFailure(decoded)) return refusalOfPart(decoded.failure);
  let named: SubjectKey | undefined;
  for (const [argsKey, tag, value] of decoded.success) {
    if (tag === 1) return PageStateRefusal.Failure();
    const asked = args.decodeText(argsKey);
    if (Result.isFailure(asked)) return refusalOfPart(asked.failure);
    const seed = decodeClientDecision(value);
    if (Result.isFailure(seed)) return refusalOfPart(seed.failure);
    // A seed carries the key it was decided for: a keyless one cannot be told from another subject's.
    if (seed.success.subjectKey === undefined) return PageStateRefusal.Malformed();
    // Exact code units: a key that differs only in normalization form is another key.
    if (seed.success.subjectKey !== asked.success.subject) return PageStateRefusal.ForeignSubject();
    if (named !== undefined && named !== asked.success.subject) return PageStateRefusal.ForeignSubject();
    named = asked.success.subject;
  }
  return undefined;
};

/** What the text is, without counting it, and how many decision entries an adoption of it takes. */
const readingOf = (text: string): { readonly reading: PageStateReading; readonly adopted: number } => {
  const refused = (refusal: PageStateRefusal, entries: number) => ({ reading: fresh(refusal, entries), adopted: 0 });
  const decoded = envelope.decodeText(text);
  if (Result.isFailure(decoded)) return refused(refusalOfDecode(decoded.failure), 0);
  const state = decoded.success;
  const list = decisionList(state);
  const entries = Arr.isArray(list) ? list.length : 0;
  if (state["~static"] === true) return refused(PageStateRefusal.Static(), entries);
  if (list === undefined) return { reading: PageStateReading.Adopt({ state: brandPageState(state) }), adopted: 0 };
  const refusal = refusalOfEntries(list);
  if (refusal !== undefined) return refused(refusal, entries);
  // Seeds with no server marker: the payload is not what the server writes, so it is not adopted.
  if (entries > 0 && !markedByServer(state)) return refused(PageStateRefusal.Malformed(), entries);
  return { reading: PageStateReading.Adopt({ state: brandPageState(state) }), adopted: entries };
};

/**
 * Reads a server page's state from its text: adopt it whole, or discard it whole.
 *
 * Never fails. A `Fresh` reading counts one `qadi_hydration_dropped_total` under the reason its refusal
 * maps to (`dropReasonOf`) and an `Adopt` reading counts its decision entries on
 * `qadi_hydration_seeded_total`, both into the default registry the dock reads, before the reading
 * is returned. The app's one-line branch is
 * `reading._tag === "Adopt" ? hydrate(state: reading.state) : hydrate(no state)`.
 */
export const readPageState = Effect.fn("qadi.effect_ui.read_page_state")(function* (text: string) {
  const { reading, adopted } = readingOf(text);
  yield* PageStateReading.$match(reading, {
    Adopt: () => Effect.sync(() => countSeeded(adopted)),
    Fresh: ({ refusal }) => Effect.sync(() => countDropped(dropReasonOf(refusal))),
  });
  return reading;
});
