/**
 * `toResponse` is a plain, exported, pure function — tested directly rather
 * than through an HTTP round trip. The spec's "one seam" testing decision is
 * about the *stateful* HTTP integration paths (`http.test.ts`); a pure
 * error-to-status mapping needs no live request to exercise meaningfully,
 * and going through one for every one of `Match.tagsExhaustive`'s eleven arms
 * would only re-test `RequirePermission`/`addGuardedRoute`'s own plumbing eleven
 * times over.
 */
import {
  AccessDenied,
  AttributeResolveError,
  CustomPredicateError,
  DecisionHistoryUnavailable,
  MissingAction,
  MissingResource,
  MissingResourceId,
  PolicyTooDeep,
  RelationshipResolveError,
  SignatureHistoryUnavailable,
  UndischargedObligation,
  assert,
  classifyEnforcementError,
  decisionHistoryPort,
  denyWhen,
  hasRelationship,
  hasRole,
  makeResourceId,
  makeSubjectId,
  permitWhen,
  rules,
  signatureHistoryPort,
  toAccessDeniedPublic,
} from "@qadi/core";
import { collectingLogger, collectingTracer, qadiTestLayer, subjectWith } from "@qadi/testing";
import * as Effect from "effect/Effect";
import * as References from "effect/References";
import * as Tracer from "effect/Tracer";
import * as Schema from "effect/Schema";
import { describe, expect, it } from "vitest";
import {
  AccessDeniedRefused,
  AttributeResolveErrorResponse,
  CustomPredicateErrorResponse,
  DecisionHistoryUnavailableResponse,
  MissingActionResponse,
  MissingResourceIdResponse,
  MissingResourceResponse,
  PolicyTooDeepResponse,
  RelationshipResolveErrorResponse,
  SignatureHistoryUnavailableResponse,
  SubjectExtractionFailed,
  SubjectExtractionRefused,
  UndischargedObligationRefused,
  ENFORCEMENT_ERROR_WIRE,
  HTTP_ENFORCEMENT_ERROR_SCHEMAS,
  HTTP_ENFORCEMENT_TAGS,
  HTTP_STATUS_BY_CLASS,
  classifyHttpEnforcementFailure,
  logDenial,
  projectHttpEnforcementFailure,
  toResponse,
} from "../src/index.ts";
import { everyHttpEnforcementFailure } from "./fixtures/everyHttpEnforcementFailure.ts";
import { httpApiStatusOf } from "./fixtures/httpApiStatus.ts";

/**
 * Runs `effect`, capturing every `Effect.log*` message emitted during it —
 * the same `Logger.layer`/`References.MinimumLogLevel` pattern
 * `packages/core/test/Evaluate.test.ts`'s "Debug log on denial" suite uses,
 * adapted to this file's plain-`vitest` style (no `it.effect` here) since
 * none of the functions under test need anything else from an Effect
 * runtime.
 */
const collectLogs = (effect: Effect.Effect<unknown>): ReadonlyArray<unknown> => {
  const { lines, layer } = collectingLogger();
  Effect.runSync(
    effect.pipe(
      Effect.provide(layer),
      Effect.provideService(References.MinimumLogLevel, "Debug"),
    ),
  );
  return lines.map((line) => line.message);
};

describe("toResponse", () => {
  it("maps every EnforcementError tag to its documented status code", () => {
    const subjectId = makeSubjectId("u-1");
    const resourceId = makeResourceId("doc-1");
    const cases: ReadonlyArray<readonly [Parameters<typeof toResponse>[0], number]> = [
      [
        new AccessDenied({
          subjectId,
          policyTag: "HasPermission",
          reason: "denied",
          trace: {
            policyTag: "HasPermission",
            allowed: false,
            reason: "denied",
            children: [],
            obligations: [],
          },
        }),
        403,
      ],
      [new UndischargedObligation({ subjectId, obligationIds: ["ob-1"] }), 403],
      [new AttributeResolveError({ attribute: "clearance", cause: "down" }), 502],
      [new RelationshipResolveError({ relation: "owner", resourceId, cause: "down" }), 502],
      [new DecisionHistoryUnavailable({ event: "check", cause: "down" }), 502],
      [new CustomPredicateError({ name: "isBusinessHours", reason: "down" }), 502],
      [new SignatureHistoryUnavailable({ subjectId, resourceId, cause: "down" }), 502],
      [new MissingAction({ expected: "read" }), 500],
      [new MissingResource({ attribute: "clearance" }), 500],
      [new MissingResourceId({ relation: "owner" }), 500],
      [new PolicyTooDeep({ maxDepth: 64 }), 500],
    ];

    for (const [error, status] of cases) {
      expect(toResponse(error).status).toBe(status);
    }
  });

  it("answers an EnforcementError with an empty body, and logs nothing", () => {
    const error = everyHttpEnforcementFailure.AccessDenied();
    let response: unknown;
    const logs = collectLogs(
      Effect.sync(() => {
        response = toResponse(error);
      }),
    );
    expect(logs).toEqual([]);
    expect(response).toMatchObject({ status: 403, body: { _tag: "Empty" } });
  });

  it("answers SubjectExtractionFailed with its tag-only JSON 502, and never the reason", () => {
    const response = toResponse(new SubjectExtractionFailed({ reason: "token service unreachable" }));
    expect(response.status).toBe(502);
    expect(JSON.stringify(response.body)).not.toContain("token service unreachable");
    expect(response.body).toMatchObject({ _tag: "Uint8Array", contentType: "application/json" });
  });
});

describe("classifyHttpEnforcementFailure", () => {
  it("agrees with every wire entry's class, and calls an extraction failure an outage", () => {
    for (const tag of HTTP_ENFORCEMENT_TAGS) {
      expect(classifyHttpEnforcementFailure(everyHttpEnforcementFailure[tag]())).toBe(
        ENFORCEMENT_ERROR_WIRE[tag].class,
      );
    }
    expect(classifyHttpEnforcementFailure(new SubjectExtractionFailed({ reason: "down" }))).toBe("outage");
  });
});

describe("logDenial", () => {
  it("logs an AccessDenied's stable code, subject and reason, exactly", () => {
    const error = new AccessDenied({
      subjectId: makeSubjectId("bob"),
      policyTag: "HasPermission",
      reason: "subject lacks permission 'document:read'",
      trace: {
        policyTag: "HasPermission",
        allowed: false,
        reason: "subject lacks permission 'document:read'",
        children: [],
        obligations: [],
      },
    });

    const logs = collectLogs(logDenial(error));

    expect(logs).toEqual([
      [`qadi/http: request denied (ACL001) — subject "bob": subject lacks permission 'document:read'`],
    ]);
  });

  it("logs an UndischargedObligation's stable code, subject and every obligation id, comma-joined", () => {
    // Two ids, deliberately: `.join(", ")` and `.join("")` only disagree once
    // there is more than one element to join.
    const error = new UndischargedObligation({
      subjectId: makeSubjectId("alice"),
      obligationIds: ["log-delete", "notify-owner"],
    });

    const logs = collectLogs(logDenial(error));

    expect(logs).toEqual([
      [`qadi/http: request denied (ACL010) — subject "alice": undischarged obligation(s) log-delete, notify-owner`],
    ]);
  });
});

describe("logDenial and span events", () => {
  // effect's default `tracerLogger` copies a log line onto the current span as an event,
  // which an OTel exporter ships; a request span is current when a denial is logged.
  const eventsWhileLogging = (error: AccessDenied | UndischargedObligation) => {
    const spans: Array<Tracer.Span> = [];
    Effect.runSync(
      logDenial(error).pipe(
        Effect.withSpan("request"),
        Effect.provide(collectingTracer(spans)),
        Effect.provideService(References.MinimumLogLevel, "Debug"),
      ),
    );
    return spans.flatMap((s) => (s instanceof Tracer.NativeSpan ? s.events : []));
  };

  it("puts no AccessDenied reason on the request span under the default loggers", () => {
    const reason = "subject lacks permission 'document:read'";
    const error = new AccessDenied({
      subjectId: makeSubjectId("bob"),
      policyTag: "HasPermission",
      reason,
      trace: { policyTag: "HasPermission", allowed: false, reason, children: [], obligations: [] },
    });

    expect(eventsWhileLogging(error)).toEqual([]);
  });

  it("puts no UndischargedObligation line on the request span under the default loggers", () => {
    const error = new UndischargedObligation({
      subjectId: makeSubjectId("alice"),
      obligationIds: ["log-delete"],
    });

    expect(eventsWhileLogging(error)).toEqual([]);
  });
});

describe("the redacted *Response schemas", () => {
  const resourceId = makeResourceId("doc-1");
  const subjectId = makeSubjectId("alice");

  it("RelationshipResolveErrorResponse encodes the tag and the safe fields, never `cause`", () => {
    const error = new RelationshipResolveError({ relation: "owner", resourceId, cause: "connection refused" });
    const encoded = Schema.encodeSync(RelationshipResolveErrorResponse)(error);
    expect(encoded).toEqual({ _tag: "RelationshipResolveError", relation: "owner", resourceId });
  });

  it("DecisionHistoryUnavailableResponse encodes the tag and `event`, never `cause`", () => {
    const error = new DecisionHistoryUnavailable({ event: "check", cause: "store down" });
    const encoded = Schema.encodeSync(DecisionHistoryUnavailableResponse)(error);
    expect(encoded).toEqual({ _tag: "DecisionHistoryUnavailable", event: "check" });
  });

  it("CustomPredicateErrorResponse encodes the tag and `name`, never `reason`", () => {
    const error = new CustomPredicateError({ name: "isBusinessHours", reason: "threw: TypeError boom" });
    const encoded = Schema.encodeSync(CustomPredicateErrorResponse)(error);
    expect(encoded).toEqual({ _tag: "CustomPredicateError", name: "isBusinessHours" });
  });

  it("SignatureHistoryUnavailableResponse encodes the tag, subjectId and resourceId, never `cause`", () => {
    const error = new SignatureHistoryUnavailable({ subjectId, resourceId, cause: "store down" });
    const encoded = Schema.encodeSync(SignatureHistoryUnavailableResponse)(error);
    expect(encoded).toEqual({ _tag: "SignatureHistoryUnavailable", subjectId, resourceId });
  });

  it("AttributeResolveErrorResponse encodes the tag and `attribute`, never `cause`", () => {
    const error = new AttributeResolveError({ attribute: "clearance", cause: "postgres://user:pw@db" });
    const encoded = Schema.encodeSync(AttributeResolveErrorResponse)(error);
    expect(encoded).toEqual({ _tag: "AttributeResolveError", attribute: "clearance" });
  });
});

/**
 * Characterization of the whole closed domain (ARCH-04 T1). Both tables below
 * are read off `everyHttpEnforcementFailure`, whose mapped type makes a
 * missing tag a compile error, so these tests cannot silently stop covering a
 * tag. The *expected* values are written out by hand, never derived from the
 * code under test: they are BEH-QD-177's table and the disclosure review's
 * per-tag field lists.
 */
const wireSchemaByTag = {
  AccessDenied: AccessDeniedRefused,
  UndischargedObligation: UndischargedObligationRefused,
  AttributeResolveError: AttributeResolveErrorResponse,
  RelationshipResolveError: RelationshipResolveErrorResponse,
  DecisionHistoryUnavailable: DecisionHistoryUnavailableResponse,
  CustomPredicateError: CustomPredicateErrorResponse,
  SignatureHistoryUnavailable: SignatureHistoryUnavailableResponse,
  MissingAction: MissingActionResponse,
  MissingResource: MissingResourceResponse,
  MissingResourceId: MissingResourceIdResponse,
  PolicyTooDeep: PolicyTooDeepResponse,
  SubjectExtractionFailed: SubjectExtractionRefused,
} as const;

describe("the two routing shapes", () => {
  it("answer the same status for every tag", () => {
    const tags = [
      "AccessDenied",
      "UndischargedObligation",
      "AttributeResolveError",
      "RelationshipResolveError",
      "DecisionHistoryUnavailable",
      "CustomPredicateError",
      "SignatureHistoryUnavailable",
      "MissingAction",
      "MissingResource",
      "MissingResourceId",
      "PolicyTooDeep",
    ] as const;
    for (const tag of tags) {
      const status = toResponse(everyHttpEnforcementFailure[tag]()).status;
      expect(httpApiStatusOf(wireSchemaByTag[tag]), tag).toBe(status);
    }
    expect(httpApiStatusOf(wireSchemaByTag.SubjectExtractionFailed)).toBe(502);
  });
});

describe("ENFORCEMENT_ERROR_WIRE", () => {
  // Hand-written, independent of every table under test: BEH-QD-177.
  const expectedStatus = {
    AccessDenied: 403,
    UndischargedObligation: 403,
    AttributeResolveError: 502,
    RelationshipResolveError: 502,
    DecisionHistoryUnavailable: 502,
    CustomPredicateError: 502,
    SignatureHistoryUnavailable: 502,
    MissingAction: 500,
    MissingResource: 500,
    MissingResourceId: 500,
    PolicyTooDeep: 500,
    SubjectExtractionFailed: 502,
  } as const;

  for (const tag of HTTP_ENFORCEMENT_TAGS) {
    it(`${tag}: status, annotation and class all agree`, () => {
      const entry = ENFORCEMENT_ERROR_WIRE[tag];
      expect(entry.status).toBe(expectedStatus[tag]);
      expect(httpApiStatusOf(entry.schema)).toBe(entry.status);
      expect(HTTP_STATUS_BY_CLASS[entry.class]).toBe(entry.status);
    });
  }

  it("holds exactly the twelve tags, in the declared OpenAPI order", () => {
    expect(Object.keys(ENFORCEMENT_ERROR_WIRE)).toEqual([
      "AccessDenied",
      "UndischargedObligation",
      "SubjectExtractionFailed",
      "AttributeResolveError",
      "RelationshipResolveError",
      "DecisionHistoryUnavailable",
      "CustomPredicateError",
      "SignatureHistoryUnavailable",
      "MissingAction",
      "MissingResource",
      "MissingResourceId",
      "PolicyTooDeep",
    ]);
    expect(new Set(HTTP_ENFORCEMENT_TAGS)).toEqual(new Set(Object.keys(ENFORCEMENT_ERROR_WIRE)));
    expect(HTTP_ENFORCEMENT_TAGS).toHaveLength(12);
    expect(HTTP_ENFORCEMENT_ERROR_SCHEMAS).toHaveLength(12);
  });

  it("each entry's class is what classifyEnforcementError says for its real error", () => {
    for (const tag of HTTP_ENFORCEMENT_TAGS) {
      const entry = ENFORCEMENT_ERROR_WIRE[tag];
      if (tag !== "SubjectExtractionFailed") {
        expect(classifyEnforcementError(everyHttpEnforcementFailure[tag]()), tag).toBe(entry.class);
      }
    }
    expect(ENFORCEMENT_ERROR_WIRE.SubjectExtractionFailed.class).toBe("outage");
  });

  for (const tag of HTTP_ENFORCEMENT_TAGS) {
    it(`${tag}: projecting then encoding leaks none of the sensitive values`, () => {
      const entry = ENFORCEMENT_ERROR_WIRE[tag];
      const projected = projectHttpEnforcementFailure(everyHttpEnforcementFailure[tag]());
      const json = JSON.stringify(Schema.encodeUnknownSync(entry.schema)(projected));
      expect(json).toContain(tag);
      for (const leaked of ["postgres://", "trace", "TypeError", "obligationIds", "token service"]) {
        expect(json, `${tag} leaked ${leaked}`).not.toContain(leaked);
      }
    });
  }

  it("SignatureHistoryUnavailable's projection carries resourceId only when the error had one", () => {
    const subjectId = makeSubjectId("u-1");
    const scoped = projectHttpEnforcementFailure(
      new SignatureHistoryUnavailable({ subjectId, resourceId: makeResourceId("doc-1"), cause: "down" }),
    );
    const unscoped = projectHttpEnforcementFailure(new SignatureHistoryUnavailable({ subjectId, cause: "down" }));
    expect(scoped).toEqual({ _tag: "SignatureHistoryUnavailable", subjectId, resourceId: "doc-1" });
    expect(unscoped).toEqual({ _tag: "SignatureHistoryUnavailable", subjectId });
    expect("resourceId" in unscoped).toBe(false);
  });

  it("the DecisionHistoryUnavailable projection and body carry its event", () => {
    // `JSON.parse` returns `any`, so the request needs no `as`; the port builds its
    // own error.
    const error = decisionHistoryPort.failure(
      [JSON.parse('{"subjectId":"alice","event":"approved"}')],
      "store down",
    );
    const named = { _tag: "DecisionHistoryUnavailable", event: "approved" };
    expect(projectHttpEnforcementFailure(error)).toEqual(named);
    expect(Schema.encodeSync(DecisionHistoryUnavailableResponse)(error)).toEqual(named);
  });

  it(
    "the SignatureHistoryUnavailable projection and response body carry no \
subject id when the error has none",
    () => {
      // `JSON.parse` returns `any`, which is what an untyped JavaScript caller
      // hands over (no `as`); a symbol is the one value it cannot carry.
      const refused = JSON.parse("{}");
      refused.subjectId = Symbol("alice");
      const error = signatureHistoryPort.failure([refused], "store down");
      const bare = { _tag: "SignatureHistoryUnavailable" };
      const encoded = Schema.encodeSync(SignatureHistoryUnavailableResponse)(error);
      expect(projectHttpEnforcementFailure(error)).toEqual(bare);
      expect(encoded).toEqual(bare);
      // `toEqual` reads a member stated `undefined` as absent, so the key is checked too.
      expect("subjectId" in projectHttpEnforcementFailure(error)).toBe(false);
      expect("subjectId" in encoded).toBe(false);
    },
  );

  it(
    "the DecisionHistoryUnavailable projection and response body carry no \
event when the error has none",
    () => {
      // `JSON.parse` returns `any`, which is what an untyped JavaScript caller
      // hands over (no `as`); a symbol is the one value it cannot carry.
      const refused = JSON.parse('{"subjectId":"alice"}');
      refused.event = Symbol("approved");
      const error = decisionHistoryPort.failure([refused], "store down");
      const bare = { _tag: "DecisionHistoryUnavailable" };
      const encoded = Schema.encodeSync(DecisionHistoryUnavailableResponse)(error);
      expect(projectHttpEnforcementFailure(error)).toEqual(bare);
      expect(encoded).toEqual(bare);
      // `toEqual` reads a member stated `undefined` as absent, so the key is checked too.
      expect("event" in projectHttpEnforcementFailure(error)).toBe(false);
      expect("event" in encoded).toBe(false);
    },
  );

  it("a MissingResourceId body decodes to the error without a relation", () => {
    const decoded = Schema.decodeUnknownSync(MissingResourceIdResponse)({
      _tag: "MissingResourceId",
    });
    expect(decoded).toBeInstanceOf(MissingResourceId);
    expect(Object.hasOwn(decoded, "relation")).toBe(false);
  });

  it("the projection of a real AccessDenied drops the trace before the encoder", () => {
    const projected = projectHttpEnforcementFailure(everyHttpEnforcementFailure.AccessDenied());
    expect(Object.keys(projected).sort()).toEqual(["_tag", "policyTag", "reason", "subjectId"]);
    expect("trace" in projected).toBe(false);
  });
});

describe("every HttpApi wire schema encodes only its declared fields", () => {
  const expectedKeys = {
    AccessDenied: ["_tag", "policyTag", "reason", "subjectId"],
    UndischargedObligation: ["_tag"],
    AttributeResolveError: ["_tag", "attribute"],
    RelationshipResolveError: ["_tag", "relation", "resourceId"],
    DecisionHistoryUnavailable: ["_tag", "event"],
    CustomPredicateError: ["_tag", "name"],
    SignatureHistoryUnavailable: ["_tag", "resourceId", "subjectId"],
    MissingAction: ["_tag", "expected"],
    MissingResource: ["_tag", "attribute"],
    MissingResourceId: ["_tag", "relation"],
    PolicyTooDeep: ["_tag", "maxDepth"],
    SubjectExtractionFailed: ["_tag"],
  } as const;

  const everyTag = [
    "AccessDenied",
    "UndischargedObligation",
    "AttributeResolveError",
    "RelationshipResolveError",
    "DecisionHistoryUnavailable",
    "CustomPredicateError",
    "SignatureHistoryUnavailable",
    "MissingAction",
    "MissingResource",
    "MissingResourceId",
    "PolicyTooDeep",
    "SubjectExtractionFailed",
  ] as const;

  for (const tag of everyTag) {
    it(`${tag}: exact key set, and none of the sensitive values`, () => {
      const encoded = Schema.encodeUnknownSync(wireSchemaByTag[tag])(everyHttpEnforcementFailure[tag]());
      expect(Object.keys(encoded).sort()).toEqual([...expectedKeys[tag]]);
      const json = JSON.stringify(encoded);
      for (const leaked of ["postgres://", "trace", "TypeError", "obligationIds", "token service"]) {
        expect(json, `${tag} leaked ${leaked}`).not.toContain(leaked);
      }
    });
  }
});

/**
 * A denial whose deny rule could not get an answer carries the mark on its trace (ADR-QD-214).
 * `AccessDenied` is the schema that carries the trace, so the mark rides through it and back; the
 * body `@qadi/http` answers is `AccessDeniedPublic`, which has no trace and so no mark.
 */
describe("an AccessDenied whose trace is undetermined (ADR-QD-214)", () => {
  const table = rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))], {
    combining: "DenyOverrides",
  });
  const denial = Effect.runSync(
    Effect.flip(assert(table, { resource: { id: "r1" } })).pipe(
      Effect.provide(qadiTestLayer(subjectWith({ roles: ["member"] }))),
    ),
  );

  it("is an AccessDenied whose trace root carries the mark", () => {
    expect(denial).toBeInstanceOf(AccessDenied);
    if (!(denial instanceof AccessDenied)) return;
    expect(denial.trace.undetermined).toBe(true);
    expect(denial.trace.reason).toBe("rules[0] could not be established");
  });

  it("encodes with the mark and decodes back with it", () => {
    if (!(denial instanceof AccessDenied)) return expect.unreachable("not an AccessDenied");
    const encoded = Schema.encodeSync(AccessDenied)(denial);
    expect(JSON.stringify(encoded)).toContain('"undetermined":true');
    expect(Schema.decodeUnknownSync(AccessDenied)(encoded).trace.undetermined).toBe(true);
  });

  it("answers a body with no trace: the public projection and the wire schema carry no mark", () => {
    if (!(denial instanceof AccessDenied)) return expect.unreachable("not an AccessDenied");
    expect(Object.hasOwn(toAccessDeniedPublic(denial), "trace")).toBe(false);
    const body = Schema.encodeSync(AccessDeniedRefused)(denial);
    expect(Object.keys(body).sort()).toEqual(["_tag", "policyTag", "reason", "subjectId"]);
    expect(JSON.stringify(body)).not.toContain("undetermined");
  });
});
