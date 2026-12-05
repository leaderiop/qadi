/**
 * A sink's redaction: what a record may carry to the audience that sink serves.
 *
 * One closed value, declared per sink and applied where a record reaches it, so a devtools
 * viewer without clearance for customer data and an audit store that needs all of it can
 * share one evaluation (ADR-QD-235, BEH-QD-906). `resource` is an allowlist, never a
 * denylist: a field a host forgot to name is erased, so a resource that grows a field cannot
 * leak it.
 *
 * Pure and Effect-free, so its hardest rules are provable without plumbing. The delivery
 * function that applies it to a sink is `SinkEmit.ts`'s; this module only turns one record
 * into the record an audience may see.
 *
 * **An erased id is absent and counted, never hashed** (ADR-QD-235). An unkeyed hash of a
 * low-entropy id is reversible by enumeration, so nothing here produces one.
 */
import * as Brand from "effect/Brand";
import * as Data from "effect/Data";
import * as Equal from "effect/Equal";
import * as Match from "effect/Match";
import * as Result from "effect/Result";
import * as Struct from "effect/Struct";
import { makeDecision } from "./Decision.ts";
import type { Decision, Trace } from "./Decision.ts";
import { Decided, DecisionRecord, Failed, ObligationRecord, Withheld } from "./DecisionRecord.ts";
import type { DecisionRecordOutcome, SinkRecord, WithheldKept } from "./DecisionRecord.ts";
import {
  AttributeResolveError,
  CustomPredicateError,
  DecisionHistoryUnavailable,
  RelationshipResolveError,
  SignatureHistoryUnavailable,
} from "./Errors.ts";
import type { EvaluationError } from "./Errors.ts";
import { parseFieldPath, project } from "./FieldPath.ts";
import { makeResourceId } from "./Identity.ts";
import type { ResourceId } from "./Identity.ts";
import type { Policy } from "./Policy.ts";
import { resourceIdOf } from "./Resource.ts";
import type { Resource } from "./Resource.ts";
import { ResourceProjection, resourceKeyProjection } from "./ResourceProjection.ts";
import type { ErasedSchema } from "./SinkRecordFields.ts";
import { MAX_DECODE_DEPTH } from "./UntrustedDecode.ts";

/**
 * What of a record's resource a sink may see.
 *
 * - `Whole`: all of it.
 * - `IdOnly`: its string `id` and nothing else.
 * - `Paths`: exactly the listed field paths (an allowlist), and `id` only if it is listed.
 *   `Paths([])` keeps no field and erases the id.
 *
 * Closed: a fourth case is a compile error in every `$match` over it.
 */
export type ResourceRedaction = Data.TaggedEnum<{
  Whole: {};
  IdOnly: {};
  Paths: { readonly paths: ReadonlyArray<string> };
}>;

/** Constructors, guards and `$match` for {@link ResourceRedaction}. */
export const ResourceRedaction = Data.taggedEnum<ResourceRedaction>();

/**
 * What a sink may see of the subject's attributes.
 *
 * A record carries `subjectId` only, never attributes, so in this release `Dropped` governs
 * host-authored text (replaced whole, ADR-QD-235) and names what every later exit that can
 * carry attributes (an export, the MCP server) must leave out.
 */
export type SubjectAttributesRedaction = "Kept" | "Dropped";

/**
 * One audience's redaction: what its sink may see of a record.
 *
 * Branded, so only {@link redaction} and {@link NO_REDACTION} make one. A structurally equal value a
 * host writes by hand type-checks nowhere a `Redaction` is asked, so it cannot skip the construction
 * checks or the defensive copy of an allowlist's paths (ADR-QD-235).
 */
export type Redaction = Brand.Branded<
  {
    readonly resource: ResourceRedaction;
    readonly subjectAttributes: SubjectAttributesRedaction;
  },
  "Redaction"
>;

/** Module-private: a `Redaction` is built only in this file, by `NO_REDACTION` and `redaction`. */
const brandRedaction = Brand.nominal<Redaction>();

/** What a projection took out of a record, by class: the type of a record's `erased` key. */
export type Erased = typeof ErasedSchema.Type;

/**
 * No redaction: `Whole` and `Kept`, today's behaviour and what an undeclared redaction means.
 *
 * `redactRecord(NO_REDACTION, record)` returns the record itself, so a host that declares
 * nothing sees no change.
 */
export const NO_REDACTION: Redaction = brandRedaction(
  Object.freeze({
    resource: ResourceRedaction.Whole(),
    subjectAttributes: "Kept",
  }),
);

/**
 * The text a projection leaves in place of a string it took out: a typed placeholder in a
 * string position, so a reader sees that something was removed rather than an empty value.
 */
export const ERASED_TEXT = "[erased]" as const;

const checkPath = (path: string, seen: Set<string>): void => {
  if (path === "") throw new Error("redaction: a path is empty");
  if (parseFieldPath(path).includes("")) {
    throw new Error(`redaction: path '${path}' has an empty segment`);
  }
  if (seen.has(path)) throw new Error(`redaction: path '${path}' is listed twice`);
  seen.add(path);
};

/**
 * Builds a {@link Redaction}, throwing at construction for a configuration that can never be
 * right: an empty path, an empty segment (`"a..b"`, `".a"`) or a duplicate path.
 *
 * Throws as `decisionStreamRoute` does for a reauth interval that can never be right. Both
 * parts default to the no-redaction member, so `redaction()` is {@link NO_REDACTION}'s
 * behaviour.
 */
export const redaction = (options?: {
  readonly resource?: ResourceRedaction;
  readonly subjectAttributes?: SubjectAttributesRedaction;
}): Redaction => {
  const resource = options?.resource ?? ResourceRedaction.Whole();
  ResourceRedaction.$match(resource, {
    Whole: () => undefined,
    IdOnly: () => undefined,
    Paths: ({ paths }) => {
      const seen = new Set<string>();
      for (const path of paths) checkPath(path, seen);
    },
  });
  return brandRedaction(
    Object.freeze({
      resource: ResourceRedaction.$match(resource, {
        Whole: () => resource,
        IdOnly: () => resource,
        // A copy, so a host that edits its array later cannot widen an allowlist.
        Paths: ({ paths }) => ResourceRedaction.Paths({ paths: Object.freeze([...paths]) }),
      }),
      subjectAttributes: options?.subjectAttributes ?? "Kept",
    }),
  );
};

/** True when `redaction` takes nothing out of any record: `Whole` and `Kept`. */
const isIdentity = (self: Redaction): boolean =>
  self.subjectAttributes === "Kept" && self.resource._tag === "Whole";

/**
 * True exactly when the redaction takes a resource's `id` out: `Paths` that does not list it.
 *
 * Asked of the allowlist itself, by projecting `{ id: "" }`, so `"*"`, `"**"` and a dot-path
 * mean here what they mean to the projection that follows.
 */
export const erasesResourceId = (self: Redaction): boolean =>
  ResourceRedaction.$match(self.resource, {
    Whole: () => false,
    IdOnly: () => false,
    Paths: ({ paths }) => !Object.hasOwn(project({ id: "" }, paths), "id"),
  });

/**
 * A copy of `value` as fresh plain data, throwing for what cannot be one.
 *
 * Throws past {@link MAX_DECODE_DEPTH} and for a cycle, so a hostile kept value reaches the
 * minimal record rather than a sink. An object that is neither an array nor plain (a
 * `Date`, a class instance) is kept by reference: it is a value the allowlist chose to keep.
 */
const plainCopy = (value: unknown, depth: number, ancestors: Set<object>): unknown => {
  if (typeof value !== "object" || value === null) return value;
  if (depth > MAX_DECODE_DEPTH) throw new Error("redaction: a kept value nests too deeply");
  if (ancestors.has(value)) throw new Error("redaction: a kept value holds a cycle");
  if (Array.isArray(value)) {
    ancestors.add(value);
    try {
      return value.map((item: unknown) => plainCopy(item, depth + 1, ancestors));
    } finally {
      ancestors.delete(value);
    }
  }
  const proto: unknown = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return value;
  ancestors.add(value);
  try {
    return Object.fromEntries(
      Object.keys(value).map((key) => [key, plainCopy(Reflect.get(value, key), depth + 1, ancestors)]),
    );
  } finally {
    ancestors.delete(value);
  }
};

/** A resource cut to its allowlist, and what the cut took out. */
interface ResourceCut {
  readonly resource: Resource;
  /** Top-level keys removed or reduced, in the resource's own key order. */
  readonly erasedKeys: ReadonlyArray<string>;
  /** 1 when the resource's string id was present and is gone. */
  readonly resourceId: number;
}

/**
 * `original` cut to `policy`, as fresh plain data, with the top-level keys the cut removed
 * or reduced.
 *
 * A key is reduced when the projection kept it but not structurally equal to the original's own
 * value, which is how a nested path or a bare `"*"` shows up. Structural, not by reference: a
 * projection builds a fresh object for a key it keeps partly, so a reference check would count
 * a resource that was already projected as reduced again (BEH-QD-910, stated once).
 */
const cutResource = (policy: ResourceRedaction, original: Resource): ResourceCut => {
  if (policy._tag === "Whole") return { resource: original, erasedKeys: [], resourceId: 0 };
  const id = resourceIdOf(original);
  const kept: Record<string, unknown> = ResourceRedaction.$match(policy, {
    Whole: () => original,
    IdOnly: () => (id === undefined ? {} : { id }),
    Paths: ({ paths }) => project(original, paths),
  });
  const erasedKeys = Object.keys(original).filter(
    (key) => !Object.hasOwn(kept, key) || !Equal.equals(kept[key], original[key]),
  );
  return {
    resource: Object.fromEntries(
      Object.keys(kept).map((key) => [key, plainCopy(kept[key], 1, new Set())]),
    ),
    erasedKeys,
    resourceId: id !== undefined && !Object.hasOwn(kept, "id") ? 1 : 0,
  };
};

/** What one projection has changed so far, counted by class. Local to one call. */
interface Tally {
  resourceFields: number;
  resourceId: number;
  text: number;
}

/**
 * `erased` from a tally and the policy-read paths, or `undefined` when nothing was erased:
 * absence says so. `paths` is sorted by code unit, so equal inputs give identical bytes.
 */
const erasedOf = (tally: Tally, paths: ReadonlyArray<string>): Erased | undefined =>
  tally.resourceFields === 0 && tally.resourceId === 0 && tally.text === 0
    ? undefined
    : {
        ...(tally.resourceFields === 0 ? {} : { resourceFields: tally.resourceFields }),
        ...(tally.resourceId === 0 ? {} : { resourceId: tally.resourceId }),
        ...(tally.text === 0 ? {} : { text: tally.text }),
        ...(paths.length === 0 ? {} : { paths: [...new Set(paths)].sort() }),
      };

/**
 * Two statements of what was erased as one: counts add, `paths` union (sorted by code unit,
 * without duplicates) and `total` holds when either has it.
 *
 * What a record already carrying `erased` (from an upstream sink or peer) keeps when this
 * projection adds its own, so every erasure is stated once however many sinks it passed
 * through (BEH-QD-910).
 */
export const unionErased = (a: Erased | undefined, b: Erased | undefined): Erased | undefined => {
  if (a === undefined) return b;
  if (b === undefined) return a;
  const paths = [...new Set([...(a.paths ?? []), ...(b.paths ?? [])])].sort();
  const sum = (x: number | undefined, y: number | undefined): number => (x ?? 0) + (y ?? 0);
  const resourceFields = sum(a.resourceFields, b.resourceFields);
  const resourceId = sum(a.resourceId, b.resourceId);
  const text = sum(a.text, b.text);
  return {
    ...(resourceFields === 0 ? {} : { resourceFields }),
    ...(resourceId === 0 ? {} : { resourceId }),
    ...(text === 0 ? {} : { text }),
    ...(paths.length === 0 ? {} : { paths }),
    ...(a.total === true || b.total === true ? { total: true as const } : {}),
  };
};

/**
 * `text` with every occurrence of the erased id's text replaced by {@link ERASED_TEXT}, counting
 * the position once if it changed.
 *
 * Over-redaction is the safe direction: a short id such as `a` is replaced wherever it occurs.
 * `idText` is absent for an id the redaction keeps, and for an empty one, which an empty pattern
 * would otherwise "replace" between every character.
 */
const scrubText = (text: string, idText: string | undefined, tally: Tally): string => {
  if (idText === undefined) return text;
  const scrubbed = text.split(idText).join(ERASED_TEXT);
  if (scrubbed !== text) tally.text += 1;
  return scrubbed;
};

/** Host-authored text replaced whole; a position already erased, or absent, is not counted again. */
const eraseHostText = (value: string, tally: Tally): string => {
  if (value === ERASED_TEXT) return value;
  tally.text += 1;
  return ERASED_TEXT;
};

/** {@link eraseHostText} for a `cause`, which is whatever the host threw or returned. */
const eraseHostCause = (value: unknown, tally: Tally): unknown => {
  if (value === undefined || value === ERASED_TEXT) return value;
  tally.text += 1;
  return ERASED_TEXT;
};

/**
 * An error's `resourceId` position when the redaction erases the id, counted once.
 *
 * `RelationshipResolveError`'s is required, so it keeps a string position and carries the typed
 * placeholder rather than disappearing.
 */
const eraseErrorResourceId = (id: ResourceId, tally: Tally): ResourceId => {
  if (id === ERASED_TEXT) return id;
  tally.resourceId += 1;
  return makeResourceId(ERASED_TEXT);
};

/**
 * `error` with its host-authored text replaced whole and, when the redaction erases the id, its
 * `resourceId` removed. The `_tag`, port, attribute, relation and event names are kept.
 *
 * Returns `error` itself when nothing changed, so a projected record projected again is the same
 * value.
 */
const redactError = (error: EvaluationError, idErased: boolean, tally: Tally): EvaluationError => {
  const before = tally.text + tally.resourceId;
  const rebuilt = Match.value(error).pipe(
    Match.tagsExhaustive({
      AttributeResolveError: (e) =>
        new AttributeResolveError({ attribute: e.attribute, cause: eraseHostCause(e.cause, tally) }),
      RelationshipResolveError: (e) =>
        new RelationshipResolveError({
          relation: e.relation,
          resourceId: idErased ? eraseErrorResourceId(e.resourceId, tally) : e.resourceId,
          cause: eraseHostCause(e.cause, tally),
        }),
      DecisionHistoryUnavailable: (e) =>
        new DecisionHistoryUnavailable({
          ...(e.event === undefined ? {} : { event: e.event }),
          cause: eraseHostCause(e.cause, tally),
        }),
      CustomPredicateError: (e) =>
        new CustomPredicateError({ name: e.name, reason: eraseHostText(e.reason, tally) }),
      SignatureHistoryUnavailable: (e) => {
        const dropsId = idErased && e.resourceId !== undefined;
        if (dropsId) tally.resourceId += 1;
        return new SignatureHistoryUnavailable({
          ...(e.subjectId === undefined ? {} : { subjectId: e.subjectId }),
          ...(e.resourceId === undefined || dropsId ? {} : { resourceId: e.resourceId }),
          cause: eraseHostCause(e.cause, tally),
        });
      },
      // No host text: a policy-authored name or a number.
      MissingAction: (e) => e,
      MissingResource: (e) => e,
      MissingResourceId: (e) => e,
      PolicyTooDeep: (e) => e,
    }),
  );
  return tally.text + tally.resourceId === before ? error : rebuilt;
};

/** `node` and its children with the erased id replaced in every `reason`. */
const redactTrace = (node: Trace, idText: string, tally: Tally, depth: number): Trace => {
  if (depth > MAX_DECODE_DEPTH) throw new Error("redaction: a trace nests too deeply");
  const reason = node.reason === undefined ? undefined : scrubText(node.reason, idText, tally);
  return {
    ...node,
    ...(reason === undefined ? {} : { reason }),
    children: node.children.map((child) => redactTrace(child, idText, tally, depth + 1)),
  };
};

/**
 * `decision` with the erased id replaced in its denial reason and in every trace node's reason.
 *
 * Rebuilt through `makeDecision`, so the verdict, `visibleFields`, `obligations` and `reason` are
 * still the trace root's (INV-QD-170). The denial's own `reason` is a position beside the root
 * node's, counted separately.
 */
const redactDecision = (decision: Decision, idText: string | undefined, tally: Tally): Decision => {
  if (idText === undefined) return decision;
  const before = tally.text;
  const rebuilt = makeDecision(
    {
      evaluationId: decision.evaluationId,
      subjectId: decision.subjectId,
      durationMillis: decision.durationMillis,
    },
    redactTrace(decision.trace, idText, tally, 0),
  );
  if (tally.text === before) return decision;
  if (rebuilt._tag === "Deny" && decision._tag === "Deny" && rebuilt.reason !== decision.reason) {
    tally.text += 1;
  }
  return rebuilt;
};

const redactOutcome = (
  outcome: DecisionRecordOutcome,
  idText: string | undefined,
  idErased: boolean,
  tally: Tally,
): DecisionRecordOutcome =>
  Match.value(outcome).pipe(
    Match.tagsExhaustive({
      Decided: (decided) => {
        const decision = redactDecision(decided.decision, idText, tally);
        return decision === decided.decision ? decided : new Decided({ decision });
      },
      Failed: (failed) => {
        const error = redactError(failed.error, idErased, tally);
        return error === failed.error ? failed : new Failed({ error });
      },
      Withheld: (withheld) => withheld,
    }),
  );

/**
 * The erased top-level keys the record's own policy reads, and no others.
 *
 * A path name is itself a disclosure, so a name is the exception: the policy body already
 * discloses the keys it reads, so naming those reveals nothing new. Guarded on its own, so a
 * policy that cannot be folded gives counts only and can never be the projection's failure.
 */
const namedErasedKeys = (policy: Policy, erasedKeys: ReadonlyArray<string>): ReadonlyArray<string> =>
  erasedKeys.length === 0
    ? []
    : Result.getOrElse(
        Result.try(() =>
          ResourceProjection.$match(resourceKeyProjection(policy), {
            None: (): ReadonlyArray<string> => [],
            Whole: (): ReadonlyArray<string> => [],
            Paths: ({ keys }) => erasedKeys.filter((key) => keys.includes(key)),
          }),
        ),
        (): ReadonlyArray<string> => [],
      );

/** The resource id's text when a replacement could use it: present and not empty. */
const usableIdText = (resource: Resource | undefined): string | undefined => {
  const id = resourceIdOf(resource);
  return id === undefined || id === "" ? undefined : id;
};

const redactDecisionRecord = (self: Redaction, record: DecisionRecord): DecisionRecord => {
  const idErased = erasesResourceId(self);
  const tally: Tally = { resourceFields: 0, resourceId: 0, text: 0 };
  const idText = idErased ? usableIdText(record.resource) : undefined;
  const cut = record.resource === undefined ? undefined : cutResource(self.resource, record.resource);
  const outcome = redactOutcome(record.outcome, idText, idErased, tally);
  tally.resourceFields += cut?.erasedKeys.length ?? 0;
  tally.resourceId += cut?.resourceId ?? 0;
  const erased = unionErased(
    record.erased,
    erasedOf(tally, namedErasedKeys(record.policy, cut?.erasedKeys ?? [])),
  );
  return new DecisionRecord({
    ...record,
    ...(cut === undefined ? {} : { resource: cut.resource }),
    outcome,
    ...(erased === undefined ? {} : { erased }),
  });
};

/** An obligation record loses its `resourceId` when the redaction erases the resource id. */
const redactObligationRecord = (self: Redaction, record: ObligationRecord): ObligationRecord => {
  if (record.resourceId === undefined || !erasesResourceId(self)) return record;
  const erased = unionErased(record.erased, { resourceId: 1 });
  return new ObligationRecord({
    ...Struct.omit(record, ["resourceId"]),
    ...(erased === undefined ? {} : { erased }),
  });
};

/** The one fact a minimal record keeps of an outcome, read from Qadi-minted tags alone. */
const keptOf: (outcome: DecisionRecordOutcome) => WithheldKept = Match.type<DecisionRecordOutcome>().pipe(
  Match.tagsExhaustive({
    Decided: (decided) => decided.decision._tag,
    Failed: (failed) => failed.error._tag,
    Withheld: (withheld) => withheld.kept,
  }),
);

/**
 * The record a failed projection delivers: only what Qadi minted, never the original and never
 * nothing (ADR-QD-235, BEH-QD-909).
 *
 * A decision keeps `evaluationId`, `at`, `subjectId`, the span ids and `policyRef` where they
 * were stamped, the policy **by reference** (this builder never reads into it) and a `Withheld`
 * outcome with `kept`. An obligation keeps its identity keys and outcome. Both state
 * `erased: { total: true }` and carry no other key: no resource, no action, no text, no trace.
 */
export const minimalRecord: (record: SinkRecord) => SinkRecord = Match.type<SinkRecord>().pipe(
  Match.tagsExhaustive({
    Decision: (record) =>
      new DecisionRecord({
        evaluationId: record.evaluationId,
        at: record.at,
        subjectId: record.subjectId,
        policy: record.policy,
        ...(record.traceId === undefined ? {} : { traceId: record.traceId }),
        ...(record.spanId === undefined ? {} : { spanId: record.spanId }),
        ...(record.policyRef === undefined ? {} : { policyRef: record.policyRef }),
        erased: { total: true },
        outcome: new Withheld({ kept: keptOf(record.outcome) }),
      }),
    Obligations: (record) =>
      new ObligationRecord({
        evaluationId: record.evaluationId,
        at: record.at,
        outcome: record.outcome,
        obligationIds: record.obligationIds,
        ...(record.subjectId === undefined ? {} : { subjectId: record.subjectId }),
        ...(record.traceId === undefined ? {} : { traceId: record.traceId }),
        ...(record.spanId === undefined ? {} : { spanId: record.spanId }),
        erased: { total: true },
      }),
  }),
);

/**
 * `record` projected by `self`, or, when the projection throws (a getter or proxy that throws, a
 * cycle, any defect), the {@link minimalRecord} as the failure.
 *
 * The failure value is the record to deliver: a caller reports that the projection failed, with
 * a fixed message that names no record content, and still hands over the failure's value, so the
 * sink's count stays right and nothing is silent (INV-QD-468).
 */
export const tryRedact = (self: Redaction, record: SinkRecord): Result.Result<SinkRecord, SinkRecord> =>
  isIdentity(self)
    ? Result.succeed(record)
    : Result.try({
        try: () =>
          Match.value(record).pipe(
            Match.tagsExhaustive({
              Decision: (decision) => redactDecisionRecord(self, decision),
              Obligations: (obligations) => redactObligationRecord(self, obligations),
            }),
          ),
        catch: () => minimalRecord(record),
      });

/**
 * `record` as an audience with this redaction may see it: total, so it returns a record for every
 * input.
 *
 * Returns the record itself for {@link NO_REDACTION}. The policy body and `subjectId` are never
 * touched (ADR-QD-235), and a projection that fails yields the minimal record.
 */
export const redactRecord = (self: Redaction, record: SinkRecord): SinkRecord =>
  Result.merge(tryRedact(self, record));

/**
 * A port-call row with its `resourceId` dropped when the redaction erases the resource id, and
 * the row itself otherwise.
 *
 * Total: a redaction whose allowlist cannot be read fails closed, so the id is dropped and the
 * diagnostics read never throws on it.
 *
 * What the dock shows and the diagnostics route serves, projected by the same value through the
 * same module as a record (BEH-QD-908). A row is a flat object of span-value primitives
 * (INV-QD-044), so the resource id is the one erasable position it can carry.
 */
export const redactPortRow = <Row extends object>(self: Redaction, row: Row): Row => {
  const erases = Result.getOrElse(Result.try(() => erasesResourceId(self)), () => true);
  if (!erases || !("resourceId" in row)) return row;
  const copy = { ...row };
  Reflect.deleteProperty(copy, "resourceId");
  return copy;
};
