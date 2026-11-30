/**
 * Version-3 decision-record bytes, as literals (ADR-QD-096, ADR-QD-214): the
 * version this library writes since the trace gained its optional `undetermined`
 * mark. Version 2 is still read (`sinkWireV2.ts`).
 *
 * Version 3 differs from version 2 in one thing: a trace node may carry
 * `"undetermined":true`, present on a denying node whose denial an unanswered
 * question could have turned into an allow, and absent everywhere else. So an
 * established record's version-3 bytes are its version-2 bytes with only `"version":3`
 * changed. Hand-written from the ADR, not captured from the encoder, so the encoder
 * is checked against them rather than the other way round.
 */

/** An `Allow` with `visibleFields` and an obligation: no mark anywhere. */
export const V3_DECIDED_ALLOW =
  '{"_tag":"Decision","version":3,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"outcome":{"_tag":"Decided","decision":{"_tag":"Allow","evaluationId":"g","subjectId":"u1","durationMillis":2,"trace":{"policyTag":"HasPermission","allowed":true,"children":[],"visibleFields":["id"],"obligations":[{"id":"audit.log","attributes":{},"advisory":false}]},"visibleFields":["id"],"obligations":[{"id":"audit.log","attributes":{},"advisory":false}]}}}';

/** A `Deny` with its reason: established, so no mark. */
export const V3_DECIDED_DENY =
  '{"_tag":"Decision","version":3,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"outcome":{"_tag":"Decided","decision":{"_tag":"Deny","evaluationId":"g","subjectId":"u1","durationMillis":2,"trace":{"policyTag":"HasPermission","allowed":false,"reason":"no","children":[],"obligations":[]},"obligations":[],"reason":"no"}}}';

/**
 * A `Rules` table with one `Deny` row whose condition could not be asked: the row
 * applied as a refusal, and the refusal is marked, on the root and on the row's
 * condition.
 */
export const V3_DECIDED_DENY_UNDETERMINED =
  '{"_tag":"Decision","version":3,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"Rules","rules":[{"condition":{"_tag":"HasRelationship","relation":"owner"},"effect":"Deny"}],"combining":"FirstApplicable"},"outcome":{"_tag":"Decided","decision":{"_tag":"Deny","evaluationId":"g","subjectId":"u1","durationMillis":2,"trace":{"policyTag":"Rules","allowed":false,"undetermined":true,"reason":"rules[0] could not be established","children":[{"policyTag":"HasRelationship","allowed":false,"undetermined":true,"reason":"no relationship resolver could confirm the \'owner\' relation to \'doc-1\'","children":[],"obligations":[]}],"obligations":[]},"obligations":[],"reason":"rules[0] could not be established"}}}';

/** A `Failed` record whose error is `MissingResource("owner")`. */
export const V3_FAILED_MISSING_RESOURCE =
  '{"_tag":"Decision","version":3,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"outcome":{"_tag":"Failed","error":{"_tag":"MissingResource","attribute":"owner"}}}';

/**
 * A version-2 fixture as the version-3 bytes of the same record: only the `version`
 * value changes, since a version-2 trace has no mark and the writer adds none.
 */
export const asV3 = (v2Text: string): string => v2Text.replace('"version":2', '"version":3');
