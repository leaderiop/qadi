/**
 * Version-1 record bytes, as literals: the one version this library writes and reads
 * (ADR-QD-238, amending ADR-QD-234, ADR-QD-096 and ADR-QD-151).
 *
 * The wire starts at 1 for the first release; builds before it wrote versions 2, 3 and
 * 4, none of which is read. Version 1 has the shape version 4 had: a decision's outcome
 * as one tagged value, the trace's optional `undetermined` mark (ADR-QD-214), the
 * optional `traceId`, `spanId`, `policyRef` and `erased` keys and the `Withheld` outcome
 * (ADR-QD-234, ADR-QD-235). A record carrying none of the optional keys writes the same
 * bytes the earlier versions did, with only the `"version"` digit changed. Hand-written
 * from the ADRs, not captured from the encoder, so the encoder is checked against them
 * rather than the other way round.
 */

/** An `Allow` with `visibleFields` and an obligation. */
export const V1_DECIDED_ALLOW =
  '{"_tag":"Decision","version":1,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"outcome":{"_tag":"Decided","decision":{"_tag":"Allow","evaluationId":"g","subjectId":"u1","durationMillis":2,"trace":{"policyTag":"HasPermission","allowed":true,"children":[],"visibleFields":["id"],"obligations":[{"id":"audit.log","attributes":{},"advisory":false}]},"visibleFields":["id"],"obligations":[{"id":"audit.log","attributes":{},"advisory":false}]}}}';

/** An `Allow` with no `visibleFields`, meaning everything is visible. */
export const V1_DECIDED_ALLOW_ALL_FIELDS =
  '{"_tag":"Decision","version":1,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"outcome":{"_tag":"Decided","decision":{"_tag":"Allow","evaluationId":"g","subjectId":"u1","durationMillis":2,"trace":{"policyTag":"HasPermission","allowed":true,"children":[],"obligations":[]},"obligations":[]}}}';

/** A `Deny` with its reason. */
export const V1_DECIDED_DENY =
  '{"_tag":"Decision","version":1,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"outcome":{"_tag":"Decided","decision":{"_tag":"Deny","evaluationId":"g","subjectId":"u1","durationMillis":2,"trace":{"policyTag":"HasPermission","allowed":false,"reason":"no","children":[],"obligations":[]},"obligations":[],"reason":"no"}}}';

/**
 * A `Rules` table with one `Deny` row whose condition could not be asked: the row
 * applied as a refusal, and the refusal is marked, on the root and on the row's
 * condition.
 */
export const V1_DECIDED_DENY_UNDETERMINED =
  '{"_tag":"Decision","version":1,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"Rules","rules":[{"condition":{"_tag":"HasRelationship","relation":"owner"},"effect":"Deny"}],"combining":"FirstApplicable"},"outcome":{"_tag":"Decided","decision":{"_tag":"Deny","evaluationId":"g","subjectId":"u1","durationMillis":2,"trace":{"policyTag":"Rules","allowed":false,"undetermined":true,"reason":"rules[0] could not be established","children":[{"policyTag":"HasRelationship","allowed":false,"undetermined":true,"reason":"no relationship resolver could confirm the \'owner\' relation to \'doc-1\'","children":[],"obligations":[]}],"obligations":[]},"obligations":[],"reason":"rules[0] could not be established"}}}';

/** A `Failed` record whose error is `MissingResource("owner")`. */
export const V1_FAILED_MISSING_RESOURCE =
  '{"_tag":"Decision","version":1,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"outcome":{"_tag":"Failed","error":{"_tag":"MissingResource","attribute":"owner"}}}';

/** A `Failed` record whose resolver error's cause is `new Error("db down")`. */
export const V1_FAILED_ATTRIBUTE_ERROR_CAUSE =
  '{"_tag":"Decision","version":1,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"outcome":{"_tag":"Failed","error":{"_tag":"AttributeResolveError","attribute":"clearance","cause":{"name":"Error","message":"db down"}}}}';

/** A `Failed` decision record with every new key present, `erased` carrying every class. */
export const V1_FAILED_ALL_KEYS =
  '{"_tag":"Decision","version":1,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"resource":{"id":"doc-1"},"action":"read","cache":"miss","traceId":"0af7651916cd43dd8448eb211c80319c","spanId":"b7ad6b7169203331","policyRef":"docs.read","erased":{"resourceFields":2,"resourceId":1,"text":3,"paths":["owner.email"],"total":true},"outcome":{"_tag":"Failed","error":{"_tag":"MissingResource","attribute":"owner"}}}';

/** An obligation record. */
export const V1_OBLIGATIONS =
  '{"_tag":"Obligations","version":1,"evaluationId":"g","at":1,"outcome":"Discharged","obligationIds":["audit.log"]}';

/**
 * An obligation record carrying its optional identity keys: `subjectId`,
 * `action` and `resourceId` (ADR-QD-096's rule for the future, first use).
 * `V1_OBLIGATIONS` above is the same record without them.
 */
export const V1_OBLIGATIONS_FULL_ENVELOPE =
  '{"_tag":"Obligations","version":1,"evaluationId":"g","at":1,"outcome":"Discharged","obligationIds":["audit.log"],"subjectId":"u1","action":"approve","resourceId":"doc-1"}';

/** An obligation record with `traceId`, `spanId` and `erased` after `resourceId`. */
export const V1_OBLIGATIONS_ALL_KEYS =
  '{"_tag":"Obligations","version":1,"evaluationId":"o","at":1,"outcome":"Discharged","obligationIds":["audit.log"],"subjectId":"u1","action":"read","resourceId":"doc-1","traceId":"0af7651916cd43dd8448eb211c80319c","spanId":"b7ad6b7169203331","erased":{"text":1}}';

/** A decision carrying every optional envelope field: `resource`, `action` and `cache`. */
export const V1_DECISION_FULL_ENVELOPE =
  '{"_tag":"Decision","version":1,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"resource":{"id":"doc-1","owner":"u1"},"action":"read","cache":"hit","outcome":{"_tag":"Decided","decision":{"_tag":"Allow","evaluationId":"g","subjectId":"u1","durationMillis":2,"trace":{"policyTag":"HasPermission","allowed":true,"children":[],"obligations":[]},"obligations":[]}}}';

/** A decision record whose outcome was withheld, keeping only the verdict (BEH-QD-909). */
export const V1_WITHHELD_DENY =
  '{"_tag":"Decision","version":1,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"outcome":{"_tag":"Withheld","kept":"Deny"}}';

/** A decision record whose outcome was withheld, keeping only the tag of the error it failed with. */
export const V1_WITHHELD_FAILURE =
  '{"_tag":"Decision","version":1,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"outcome":{"_tag":"Withheld","kept":"MissingResource"}}';
