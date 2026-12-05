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
import * as Data from "effect/Data";
import * as Match from "effect/Match";
import { DecisionRecord } from "./DecisionRecord.ts";
import type { SinkRecord } from "./DecisionRecord.ts";
import { parseFieldPath, project } from "./FieldPath.ts";
import { isPlainObject } from "./JsonShape.ts";
import { resourceIdOf } from "./Resource.ts";
import type { Resource } from "./Resource.ts";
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

/** One audience's redaction: what its sink may see of a record. */
export interface Redaction {
  readonly resource: ResourceRedaction;
  readonly subjectAttributes: SubjectAttributesRedaction;
}

/** What a projection took out of a record, by class: the shape of a record's `erased` key. */
export type Erased = typeof ErasedSchema.Type;

/**
 * No redaction: `Whole` and `Kept`, today's behaviour and what an undeclared redaction means.
 *
 * `redactRecord(NO_REDACTION, record)` returns the record itself, so a host that declares
 * nothing sees no change.
 */
export const NO_REDACTION: Redaction = Object.freeze({
  resource: ResourceRedaction.Whole(),
  subjectAttributes: "Kept",
});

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
  return Object.freeze({
    resource: ResourceRedaction.$match(resource, {
      Whole: () => resource,
      IdOnly: () => resource,
      // A copy, so a host that edits its array later cannot widen an allowlist.
      Paths: ({ paths }) => ResourceRedaction.Paths({ paths: Object.freeze([...paths]) }),
    }),
    subjectAttributes: options?.subjectAttributes ?? "Kept",
  });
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
  if (!isPlainObject(value) || (proto !== Object.prototype && proto !== null)) return value;
  ancestors.add(value);
  try {
    return Object.fromEntries(
      Object.keys(value).map((key) => [key, plainCopy(value[key], depth + 1, ancestors)]),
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
 * A key is reduced when the projection kept it but not by reference to the original's own
 * value, which is how a nested path or a bare `"*"` shows up.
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
    (key) => !Object.hasOwn(kept, key) || !Object.is(kept[key], original[key]),
  );
  return {
    resource: Object.fromEntries(
      Object.keys(kept).map((key) => [key, plainCopy(kept[key], 1, new Set())]),
    ),
    erasedKeys,
    resourceId: id !== undefined && !Object.hasOwn(kept, "id") ? 1 : 0,
  };
};

/** `erased` from counts, or `undefined` when nothing was erased: absence says so. */
const erasedOf = (counts: {
  readonly resourceFields: number;
  readonly resourceId: number;
  readonly text: number;
  readonly paths: ReadonlyArray<string>;
}): Erased | undefined =>
  counts.resourceFields === 0 && counts.resourceId === 0 && counts.text === 0
    ? undefined
    : {
        ...(counts.resourceFields === 0 ? {} : { resourceFields: counts.resourceFields }),
        ...(counts.resourceId === 0 ? {} : { resourceId: counts.resourceId }),
        ...(counts.text === 0 ? {} : { text: counts.text }),
        ...(counts.paths.length === 0 ? {} : { paths: counts.paths }),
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

const redactDecisionRecord = (self: Redaction, record: DecisionRecord): DecisionRecord => {
  if (record.resource === undefined) return record;
  const cut = cutResource(self.resource, record.resource);
  const erased = unionErased(
    record.erased,
    erasedOf({
      resourceFields: cut.erasedKeys.length,
      resourceId: cut.resourceId,
      text: 0,
      paths: [],
    }),
  );
  return new DecisionRecord({
    ...record,
    resource: cut.resource,
    ...(erased === undefined ? {} : { erased }),
  });
};

/**
 * `record` as an audience with this redaction may see it.
 *
 * Returns the record itself for {@link NO_REDACTION}. The policy body and `subjectId` are
 * never touched (ADR-QD-235).
 */
export const redactRecord = (self: Redaction, record: SinkRecord): SinkRecord =>
  isIdentity(self)
    ? record
    : Match.value(record).pipe(
        Match.tagsExhaustive({
          Decision: (decision) => redactDecisionRecord(self, decision),
          Obligations: (obligations) => obligations,
        }),
      );
