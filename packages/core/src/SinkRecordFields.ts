/**
 * The envelope fields of each sink record, stated once.
 *
 * `DecisionRecord`'s and `ObligationRecord`'s field types and `SinkCodec`'s
 * wire structs both derive from the two structs below, so a field is
 * added, renamed or retyped in one place (ARCH-71,
 * [ADR-QD-135](../../../spec/decisions/135-sink-record-fields-stated-once.md)).
 * Before, a field was written in five: the record class, the wire struct,
 * `project`, `rebuild` and the brand re-application in `rebuild`, and a field
 * left out of `project` or `rebuild` compiled.
 *
 * Declaration order is the wire's key order (a `Schema.Struct` encode emits keys
 * in field order), so reordering an entry moves the bytes.
 *
 * **Package-private, and imports only `effect/*`, `Policy.ts` and `Identity.ts`**,
 * so `SinkWire.ts` can import the record tags without a cycle (ADR-QD-037, which
 * counts type-only edges): `Errors.ts` imports `SinkWire.ts`, and nothing here
 * reaches `Errors.ts`. Not in the barrel; the record classes and `CacheOutcome`
 * are the public names for what is stated here (ADR-QD-099).
 */
import * as Schema from "effect/Schema";
import { ResourceIdSchema, SubjectIdSchema } from "./Identity.ts";
import { Policy } from "./Policy.ts";

/** The `_tag` of a `DecisionRecord`. */
export const DECISION_RECORD_TAG = "Decision";

/** The `_tag` of an `ObligationRecord`. */
export const OBLIGATION_RECORD_TAG = "Obligations";

/**
 * What happened at the obligation gate, as a closed set of literals: the type
 * `ObligationOutcome` is, and the wire's own check of it.
 */
export const ObligationOutcomeSchema = Schema.Literals([
  "Discharged",
  "HandlerFailed",
  "Refused",
  "NotRequired",
]);

/**
 * Which of the decision cache's three paths a lookup took: the type
 * `CacheOutcome` is, and the wire's own check of it.
 */
export const CacheOutcomeSchema = Schema.Literals(["hit", "coalesced", "miss"]);

/**
 * What a record's redaction took out, as counts by class: the closed shape of a
 * record's `erased` key (ADR-QD-235, ADR-QD-234).
 *
 * Each key is optional, so a class that lost nothing is absent rather than `0`:
 * `resourceFields` counts the resource's fields removed, `resourceId` counts the
 * resource ids replaced (0 or 1 in practice), `text` counts the free-text strings
 * replaced by the erased marker, `paths` names where text was erased, and `total`
 * is `true` when the whole record was reduced to its minimal form. **An absent
 * `erased` means nothing was erased.** Path names appear only
 * where the record's own policy reads them, so naming a path discloses nothing the
 * policy field does not already carry. Closed: an undeclared key is refused, so a
 * reader never admits a class it cannot account for.
 */
export const ErasedSchema = Schema.Struct({
  resourceFields: Schema.optionalKey(Schema.Int.check(Schema.isGreaterThanOrEqualTo(0))),
  resourceId: Schema.optionalKey(Schema.Int.check(Schema.isGreaterThanOrEqualTo(0))),
  text: Schema.optionalKey(Schema.Int.check(Schema.isGreaterThanOrEqualTo(0))),
  paths: Schema.optionalKey(Schema.Array(Schema.String)),
  total: Schema.optionalKey(Schema.Literal(true)),
});

/**
 * A decision record's fields except `outcome`, in the order they are written.
 *
 * `outcome` stays out: in memory it is `Decided | Failed`, on the wire
 * `OutcomeWire`, and `rebuildOutcome` (`SinkCodec.ts`) sits between them
 * (ADR-QD-106), so each side adds its own.
 */
export const decisionRecordFields = Schema.Struct({
  evaluationId: Schema.String,
  /**
   * When evaluation started, in epoch millis, from `Clock`.
   *
   * `Clock` rather than `Date.now()` so records are reproducible under
   * `TestClock` — the same reason durations are (see [Decision.ts](./Decision.ts)).
   * The start rather than the end, so a record's order matches the order the
   * questions were asked; the end is `at + durationMillis` for a `Decided` one.
   *
   * `Schema.Finite` is the inbound twin of `wireHazard`'s `NonFinite` refusal, so
   * a stored `1e400` (which `JSON.parse` reads as `Infinity`) or a `NaN` is
   * `Malformed` rather than a timestamp every reader must distrust.
   */
  at: Schema.Finite,
  /**
   * Who was asking, for both outcomes.
   *
   * `Decided`'s payload already names it on the `Decision` itself, but a
   * `Failed` record previously carried no actor at all — not here, not on any
   * `EvaluationError` member — even though `evaluate` resolves `CurrentSubject`
   * before the code that can fail. A sink watching for who a broken attribute
   * lookup was for had nothing to read. Top-level rather than duplicated onto
   * `Failed` specifically, so a consumer reads one field regardless of outcome.
   */
  subjectId: SubjectIdSchema,
  policy: Policy,
  /**
   * The resource under consideration, if any.
   *
   * Unlike `Decision`'s own `visibleFields` lattice, which gates what a
   * *caller* sees, a sink is a different audience: "a socket to a devtools
   * page, a replica forwarding to a shared store" (`SinkCodec.ts`). **A sink
   * that declares a redaction receives the projection** of this resource, with
   * what was taken out counted in `erased`; a sink that declares none receives
   * it whole, and whatever it carries (potentially customer data) travels to
   * whatever that sink forwards to (ADR-QD-235). `policy` above discloses every
   * other rule in the deployment for the same reason. Denial reasons
   * (`Walk.ts`'s `attributeReason`) deliberately withhold attribute values by
   * contrast.
   */
  resource: Schema.optional(Schema.Record(Schema.String, Schema.Unknown)),
  /** What the caller was doing, if it said. */
  action: Schema.optional(Schema.String),
  /**
   * How the decision cache answered, when one was wired.
   *
   * **Absent means no cache was consulted at all**, which is a different fact
   * from `"miss"` — that one says the cache was asked and did not have it. A
   * single optional field keeps the two apart without a third tag.
   *
   * Observability only. A hit still produces the same verdict, trace and fields
   * as a miss ([INV-QD-025](../../../spec/invariants.md)); this reports how the
   * answer was reached, in the same category as `durationMillis`.
   */
  cache: Schema.optional(CacheOutcomeSchema),
  /**
   * The trace id of the span the evaluation ran in, when the current tracer is
   * not the native default (ADR-QD-234). Absent otherwise, so a record stays
   * reproducible under `TestClock`.
   */
  traceId: Schema.optionalKey(Schema.String),
  /** The span id of the evaluation's own span, stamped under the same rule as `traceId`. */
  spanId: Schema.optionalKey(Schema.String),
  /**
   * The name of the declared policy this record's policy is, in `PolicyRefWire`'s
   * form, compared as an exact string (ADR-QD-234). A plain string here because
   * the form's module is not a leaf this one may import without a cycle.
   */
  policyRef: Schema.optionalKey(Schema.String),
  /** What a sink's redaction took out of this record, by class (ADR-QD-235). */
  erased: Schema.optionalKey(ErasedSchema),
});

/**
 * An obligation record's fields, in the order they are written.
 *
 * The three optional identity keys are the first use of ADR-QD-096's rule for
 * the future: a record written before they existed lacks them, and a reader that
 * does not declare them drops them silently.
 */
export const obligationRecordFields = Schema.Struct({
  /** The decision these duties came from, so the two rows pair. */
  evaluationId: Schema.String,
  at: Schema.Finite,
  outcome: ObligationOutcomeSchema,
  obligationIds: Schema.Array(Schema.String),
  /**
   * Who the allow was decided for, so an obligation row can say whom it
   * concerns without its decision row (an orphan, whose decision never arrived).
   *
   * Identity, not content: the question's subject, action and resource id are
   * here, never the resource itself, which stays on the `DecisionRecord`
   * so customer data is not disclosed twice to every sink. Optional only because
   * a row written before these keys existed lacks them; `discharge` always sets
   * `subjectId`.
   */
  subjectId: Schema.optional(SubjectIdSchema),
  /** What the caller was doing, when the question said. */
  action: Schema.optional(Schema.String),
  /** The question's resource id, when its resource had a string `id`. */
  resourceId: Schema.optional(ResourceIdSchema),
  /**
   * The trace id of the span the obligation gate ran in, stamped as on `DecisionRecord` (ADR-QD-234).
   * The same trace as the decision's, a different span: join to the decision by `evaluationId`.
   */
  traceId: Schema.optionalKey(Schema.String),
  /**
   * The span id of the `qadi.discharge` span the obligation gate ran in, not the decision's
   * `qadi.evaluate` span (ADR-QD-234). Join an obligation to its decision by `evaluationId`.
   */
  spanId: Schema.optionalKey(Schema.String),
  /** What a sink's redaction took out of this record, by class (ADR-QD-235). */
  erased: Schema.optionalKey(ErasedSchema),
});
