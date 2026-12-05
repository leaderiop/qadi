/**
 * Version-4 record bytes, as literals (ADR-QD-234, ADR-QD-235): the version this
 * library writes since a record gained its optional `traceId`, `spanId`, `policyRef`
 * and `erased` keys. Versions 2 and 3 are still read (`sinkWireV2.ts`, `sinkWireV3.ts`).
 *
 * A record that carries none of the four writes the same bytes as version 3 with only
 * `"version":4` changed, and the new keys sit after `cache` on a decision (so before
 * `outcome`) and after `resourceId` on an obligation record. Hand-written from the ADR,
 * not captured from the encoder, so the encoder is checked against them.
 */

/** A `Failed` decision record with every new key present, `erased` carrying every class. */
export const V4_FAILED_ALL_KEYS =
  '{"_tag":"Decision","version":4,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"resource":{"id":"doc-1"},"action":"read","cache":"miss","traceId":"0af7651916cd43dd8448eb211c80319c","spanId":"b7ad6b7169203331","policyRef":"docs.read","erased":{"resourceFields":2,"resourceId":1,"text":3,"paths":["owner.email"],"total":true},"outcome":{"_tag":"Failed","error":{"_tag":"MissingResource","attribute":"owner"}}}';

/** A `Failed` decision record with none of the new keys. */
export const V4_FAILED_NO_NEW_KEYS =
  '{"_tag":"Decision","version":4,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"outcome":{"_tag":"Failed","error":{"_tag":"MissingResource","attribute":"owner"}}}';

/** An obligation record with `traceId`, `spanId` and `erased` after `resourceId`. */
export const V4_OBLIGATIONS_ALL_KEYS =
  '{"_tag":"Obligations","version":4,"evaluationId":"o","at":1,"outcome":"Discharged","obligationIds":["audit.log"],"subjectId":"u1","action":"read","resourceId":"doc-1","traceId":"0af7651916cd43dd8448eb211c80319c","spanId":"b7ad6b7169203331","erased":{"text":1}}';

/** A decision record whose outcome was withheld, keeping only the verdict (BEH-QD-909). */
export const V4_WITHHELD_DENY =
  '{"_tag":"Decision","version":4,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"outcome":{"_tag":"Withheld","kept":"Deny"}}';

/** A decision record whose outcome was withheld, keeping only the tag of the error it failed with. */
export const V4_WITHHELD_FAILURE =
  '{"_tag":"Decision","version":4,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"outcome":{"_tag":"Withheld","kept":"MissingResource"}}';

/**
 * A version-2 or version-3 fixture as the version-4 bytes of the same record: only the
 * `version` value changes, since a record with none of the new keys writes none.
 */
export const asV4 = (earlierText: string): string => earlierText.replace(/"version":[23]/, '"version":4');
