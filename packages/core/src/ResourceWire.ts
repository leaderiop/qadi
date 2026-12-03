/**
 * A resource as canonical, bounded JSON, or the reason it has none.
 *
 * A query key and a wire row must be identical for identical resources, and a
 * missing field must never become `null`, so this walk writes keys in UTF-16
 * code-unit order, omits an `undefined` property, writes `-0` as `0` and refuses
 * every value JSON would change or drop: a `Date`, a non-plain object, a
 * function, symbol or bigint, an `undefined` array element, a non-finite number,
 * a cycle, and nesting past what a reader's decode admits (ADR-QD-143). It never
 * throws: an object whose inspection throws (a getter, a proxy trap) is refused
 * `Unreadable`. Its work is bounded as well as its depth: past `RESOURCE_WIRE_NODE_BOUND` values,
 * or an array that claims more elements than that, it refuses `TooLarge`, so a sparse or lying
 * array cannot stall the caller. An object that reports endlessly many own keys is the one
 * residual, since `Object.keys` materializes them before the walk can count.
 *
 * It does not reuse the port wire's hazard walk, which accepts a valid
 * `Date` and keeps `-0`, and it does not widen `EncodeRefusal`: a resource's
 * refusal is its own closed union, so a reader matches it with
 * `Match.tagsExhaustive`. Every container is rebuilt with `Object.fromEntries`,
 * which defines an own data property, so a `__proto__` key stays data and never
 * changes a prototype. Integer-like keys keep the order JavaScript gives them,
 * which is the same for equal resources.
 *
 * Holds no counted token of `UNTRUSTED_DECODE_BUDGET`: it reads nothing untrusted
 * and decodes nothing. No `"use client"`: this must also run under a server render.
 */
import * as Data from "effect/Data";
import * as Match from "effect/Match";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type { UnrepresentableKind, WirePath } from "./JsonRefusal.ts";
import type { Resource } from "./Resource.ts";
import { thrownMessage } from "./ThrownMessage.ts";
import { MAX_DECODE_DEPTH } from "./UntrustedDecode.ts";

/**
 * Why a resource has no wire form.
 *
 * - `Circular`: an object is its own ancestor at `path`.
 * - `TooDeep`: a value sits deeper than `maxDepth`, the bound a reader's decode enforces.
 * - `TooLarge`: the resource holds more than `limit` values, or an array claims more elements than that.
 * - `NonFinite`: `NaN` or `Infinity` or `-Infinity`.
 * - `Unrepresentable`: a function, a symbol, a bigint, or `undefined` as an array element.
 * - `Date`: a `Date`, which JSON would turn into text the reader cannot tell from a string.
 * - `Instance`: an object that is not plain; `brand` is its `Object.prototype.toString` brand.
 * - `Unreadable`: inspecting the value threw, a getter or a proxy trap for example.
 *
 * Closed, so a new reason is a compile error at every reader.
 */
export type ResourceWireRefusal = Data.TaggedEnum<{
  Circular: { readonly path: WirePath };
  TooDeep: { readonly path: WirePath; readonly maxDepth: number };
  TooLarge: { readonly path: WirePath; readonly limit: number };
  NonFinite: { readonly path: WirePath };
  Unrepresentable: { readonly path: WirePath; readonly kind: UnrepresentableKind };
  Date: { readonly path: WirePath };
  Instance: { readonly path: WirePath; readonly brand: string };
  Unreadable: { readonly path: WirePath; readonly message: string };
}>;

/** Constructors and guards for {@link ResourceWireRefusal}. */
export const ResourceWireRefusal = Data.taggedEnum<ResourceWireRefusal>();

/** A resource's wire form: a record of JSON values. */
export const ResourceWire = Schema.JsonObject;
export type ResourceWire = typeof ResourceWire.Type;

type Json = Schema.Json;
type Refusal = ResourceWireRefusal;

/**
 * The most values (every node of the walk, containers included) a resource may hold.
 *
 * Not a setting, and not in the barrel: it bounds the work one resource costs a caller, the way
 * `PORT_KEY_BOUND` does for a request key.
 */
const RESOURCE_WIRE_NODE_BOUND = 262144;

/**
 * The depth a resource may reach inside a decisions request.
 *
 * A resource sits three levels into a request (`rows`, the row, `resource`), and the answering
 * side's decoder guards the whole envelope at `MAX_DECODE_DEPTH`, so a resource deeper than this
 * would encode here and be refused `TooDeep` there, which refuses the whole batch for one row. It
 * lives here, not beside `DECISIONS_MAX_ROWS`, because `DecisionsWire.ts` imports this module.
 * Not in the barrel: a refusal's `maxDepth` reports it.
 */
export const RESOURCE_WIRE_MAX_DEPTH = MAX_DECODE_DEPTH - 3;

/** The walk's running count of values, shared by every level of one `encodeResourceWire` call. */
interface Spent {
  nodes: number;
}

/** What inspecting one object found, read once so a throwing trap is caught once. */
type Container = Data.TaggedEnum<{
  Date: object;
  Array: { readonly length: number };
  Plain: { readonly keys: ReadonlyArray<string> };
  Instance: { readonly brand: string };
}>;
const Container = Data.taggedEnum<Container>();

const attempt = <A>(path: WirePath, read: () => A): Result.Result<A, Refusal> =>
  Result.try({
    try: read,
    catch: (thrown) => ResourceWireRefusal.Unreadable({ path, message: thrownMessage(thrown) }),
  });

const classify = (value: object): Container => {
  if (value instanceof Date) return Container.Date();
  if (Array.isArray(value)) return Container.Array({ length: value.length });
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null
    ? Container.Plain({ keys: Object.keys(value).sort() })
    : Container.Instance({ brand: Object.prototype.toString.call(value).slice(8, -1) });
};

/** Each key's value, walked in order: an `undefined` is skipped for an object and refused for an array. */
const collect = <K extends string | number>(
  keys: ReadonlyArray<K>,
  value: object,
  path: WirePath,
  ancestors: ReadonlyArray<object>,
  spent: Spent,
  refuseUndefined: boolean,
): Result.Result<ReadonlyArray<readonly [K, Json]>, Refusal> => {
  const entries: Array<readonly [K, Json]> = [];
  for (const key of keys) {
    const at = [...path, key];
    const item = attempt(at, () => Reflect.get(value, key));
    if (Result.isFailure(item)) return Result.fail(item.failure);
    if (item.success === undefined) {
      if (refuseUndefined) {
        return Result.fail(ResourceWireRefusal.Unrepresentable({ path: at, kind: "undefined-element" }));
      }
      continue;
    }
    const child = walk(item.success, at, [...ancestors, value], spent);
    if (Result.isFailure(child)) return Result.fail(child.failure);
    entries.push([key, child.success]);
  }
  return Result.succeed(entries);
};

const walkObject = (
  value: object,
  path: WirePath,
  ancestors: ReadonlyArray<object>,
  spent: Spent,
): Result.Result<Json, Refusal> => {
  if (ancestors.includes(value)) return Result.fail(ResourceWireRefusal.Circular({ path }));
  const container = attempt(path, () => classify(value));
  if (Result.isFailure(container)) return Result.fail(container.failure);
  return Match.value(container.success).pipe(
    Match.tagsExhaustive({
      Date: () => Result.fail(ResourceWireRefusal.Date({ path })),
      Instance: ({ brand }) => Result.fail(ResourceWireRefusal.Instance({ path, brand })),
      Array: ({ length }) =>
        length > RESOURCE_WIRE_NODE_BOUND
          ? Result.fail(ResourceWireRefusal.TooLarge({ path, limit: RESOURCE_WIRE_NODE_BOUND }))
          : Result.map(
              collect(Array.from({ length }, (_, index) => index), value, path, ancestors, spent, true),
              (entries) => entries.map(([, item]) => item),
            ),
      Plain: ({ keys }) =>
        Result.map(collect(keys, value, path, ancestors, spent, false), (entries) => Object.fromEntries(entries)),
    }),
  );
};

const walk = (
  value: unknown,
  path: WirePath,
  ancestors: ReadonlyArray<object>,
  spent: Spent,
): Result.Result<Json, Refusal> => {
  if (path.length > RESOURCE_WIRE_MAX_DEPTH) {
    return Result.fail(ResourceWireRefusal.TooDeep({ path, maxDepth: RESOURCE_WIRE_MAX_DEPTH }));
  }
  spent.nodes += 1;
  if (spent.nodes > RESOURCE_WIRE_NODE_BOUND) {
    return Result.fail(ResourceWireRefusal.TooLarge({ path, limit: RESOURCE_WIRE_NODE_BOUND }));
  }
  if (value === null || typeof value === "boolean" || typeof value === "string") return Result.succeed(value);
  if (typeof value === "number") {
    return Number.isFinite(value)
      ? Result.succeed(Object.is(value, -0) ? 0 : value)
      : Result.fail(ResourceWireRefusal.NonFinite({ path }));
  }
  if (typeof value === "object") return walkObject(value, path, ancestors, spent);
  const kind: UnrepresentableKind =
    typeof value === "function" ? "function" : typeof value === "symbol" ? "symbol" : typeof value === "bigint" ? "bigint" : "undefined-element";
  return Result.fail(ResourceWireRefusal.Unrepresentable({ path, kind }));
};

const isJsonObject = (json: Json): json is ResourceWire =>
  typeof json === "object" && json !== null && !Array.isArray(json);

/**
 * A resource as canonical JSON, or the reason it has none. Never throws.
 *
 * Keys come out in code-unit order, an `undefined` property is omitted, `-0` is
 * written as `0`, and anything JSON cannot carry unchanged is refused at its path
 * (see {@link ResourceWireRefusal}). Nesting is bounded by `RESOURCE_WIRE_MAX_DEPTH`, the
 * depth a reader's decode admits for a resource inside a request, counting from the resource itself, and the number
 * of values by `RESOURCE_WIRE_NODE_BOUND`.
 */
export const encodeResourceWire = (resource: Resource): Result.Result<ResourceWire, ResourceWireRefusal> =>
  Result.flatMap(walk(resource, [], [], { nodes: 0 }), (json) =>
    isJsonObject(json) ? Result.succeed(json) : Result.fail(ResourceWireRefusal.Instance({ path: [], brand: "Array" })),
  );
