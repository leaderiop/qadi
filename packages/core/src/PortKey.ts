/**
 * The request key: one text per value that two values share exactly when
 * `Equal.equals` says they are equal, or a typed refusal.
 *
 * Every port description writes its `key` as `canonicalKey` over a tuple of
 * its arguments (ADR-QD-094). The JSON text this replaced collided requests
 * the evaluator tells apart — a `Date` and its ISO string, `NaN` and `null`,
 * `{ a: undefined }` and `{}`, a `Set` and the array of its members — so a
 * replay could answer one question with another's capture (ARCH-65).
 *
 * **The domain**, and how the key agrees with `Equal.equals` on it:
 *
 * - `undefined`, `null`, booleans, strings and bigints, by value.
 * - Numbers by value, with `-0` keyed as `0` and `NaN` as itself, distinct
 *   from `null` and `±Infinity`: `Equal` has `-0` equal to `0` and `NaN` to
 *   `NaN`.
 * - A `Date` by its time; every invalid `Date` keys alike, as `Equal` has them.
 * - A `RegExp` by its source and flags (`String(x)`), which is what `Equal`
 *   compares.
 * - An array by its indices only: a hole keys as `undefined`, and an extra own
 *   property is ignored, as `Equal` ignores it.
 * - A plain or null-prototype object by every own string key, non-enumerable
 *   included, in sorted order: `Equal` reads them all and ignores order. An
 *   `undefined`-valued key is present, not absent.
 * - A `Set` as the sorted multiset of its members' keys, a `Map` as the sorted
 *   multiset of its entries' keys: `Equal` matches members one-to-one, so two
 *   distinct `{ a: 1 }` members count twice.
 * - A subclass of `Date`, `RegExp`, `Array`, `Set` or `Map` keys as its base
 *   class, because `Equal` compares it as one (measured on `effect@4.1.2`).
 * - A shared, acyclic reference is fine and is keyed at each place it occurs.
 *
 * **Outside the domain** is a {@link KeyRefusal}, never a throw: a cycle
 * (`Equal` is coinductive there, and text is finite), a function or a symbol
 * (`Equal` compares them by identity), an object with a symbol key, a getter
 * or proxy trap that throws, a value implementing `Equal` itself, and every
 * other object. Such a class instance is refused rather than keyed because
 * `Equal` compares one over its own *and prototype* keys, which has
 * `new Number(1)` equal to `new Number(2)` and a `Uint8Array` equal to an
 * `Int8Array` of the same bytes; no text key can agree with that and stay
 * sound. That covers boxed primitives, binary data, `Error`, `Promise` and
 * Effect data types. One limit the key cannot see: an object opted out with
 * `Equal.byReference` is keyed by its structure, because the opt-out is
 * recorded inside `effect`.
 *
 * **The format**: every value is one self-delimiting token, so tokens joined by
 * `,` stay unambiguous — `u`, `n`, `t`, `f`; `d<number>;`; `b<bigint>;`;
 * `s<JSON string>`; `D<time>;`; `R<JSON string>`; `[a,b]`; `{"k":v}`;
 * `S{a,b}`; `M{k=v}`. Sorting is by UTF-16 code unit.
 *
 * The walk keeps its own stack of frames rather than recursing, so a value
 * nested 100,000 deep keys without a `RangeError` (the style of `JsonHazard.ts`'s
 * `wireHazard`). Package-private: not in the barrel.
 *
 * **The budget** (ADR-QD-216). A shared, acyclic sub-tree is keyed at each place it
 * occurs, so a value's text can be exponentially longer than the value, and
 * {@link walkKey} can refuse one that would pass a stated length. It succeeds
 * exactly when the whole text is at most `limit` UTF-16 code units, and then
 * returns the same text `canonicalKey` does. While it walks it counts each
 * visited value's least contribution to that text: a leaf's token length, 2 for a
 * container, a key name's length plus 1. The count is at most the final length
 * and at least the number of visits, so a refusal costs O(limit) reads. Before it
 * builds a frame or a token it checks a size it already holds against what
 * remains: an array's `length`, a `Set`'s `size`, twice a `Map`'s `size`, an
 * object's own-key count, a string's or a `RegExp`'s length. That is what keeps a
 * 1,000,000-element array, or a string as long, from being allocated before the
 * refusal (the frames are not made lazy, because a lazy `Set` iterator would read
 * the live value during the walk). Two costs stay O(the value's own size): one
 * own-key listing per visited object, and a bigint's decimal conversion.
 * `canonicalKey` is this walk with no budget, which skips every check.
 */
import * as Equal from "effect/Equal";
import * as Result from "effect/Result";
import type { WirePath } from "./JsonRefusal.ts";
import { KeyRefusal } from "./PortDescription.ts";
import type { UnkeyableKind } from "./PortDescription.ts";
import { thrownMessage } from "./ThrownMessage.ts";

/** One child of a container: where it sits, and how to read it when its turn comes. */
type Child = readonly [segment: string | number, read: () => unknown];

/** A container the walk has entered and not yet closed. */
interface KeyFrame {
  readonly container: object;
  readonly children: Iterator<Child>;
  /** The container's token from its children's tokens, in reading order. */
  readonly close: (tokens: ReadonlyArray<string>) => string;
  readonly tokens: Array<string>;
}

const frame = (
  container: object,
  children: ReadonlyArray<Child>,
  close: (tokens: ReadonlyArray<string>) => string,
): KeyFrame => ({ container, children: children.values(), close, tokens: [] });

/**
 * The constructor's name, or the `Object.prototype.toString` brand without one.
 *
 * A name is taken only when it is a string: a class may declare a `name` that is a
 * symbol or an object, and a refusal's sentence interpolates the brand.
 */
const brandOf = (value: object): string => {
  const ctor: unknown = Reflect.get(value, "constructor");
  const name: unknown =
    typeof ctor === "function" ? Reflect.get(ctor, "name") : undefined;
  return typeof name === "string" && name !== ""
    ? name
    : Object.prototype.toString.call(value).slice(8, -1);
};

/** `keys`, the container's own string keys, non-enumerable included, closed as sorted `"k":v` entries. */
const objectFrame = (container: object, keys: ReadonlyArray<string>): KeyFrame =>
  frame(
    container,
    keys.map((key): Child => [key, () => Reflect.get(container, key)]),
    (tokens) => `{${tokens.map((token, index) => `${JSON.stringify(keys[index])}:${token}`).toSorted().join(",")}}`,
  );

/** Indices only, a hole read as `undefined`. */
const arrayFrame = (container: ReadonlyArray<unknown>): KeyFrame =>
  frame(
    container,
    Array.from({ length: container.length }, (_, index): Child => [index, () => container[index]]),
    (tokens) => `[${tokens.join(",")}]`,
  );

const setFrame = (container: ReadonlySet<unknown>): KeyFrame =>
  frame(
    container,
    Array.from(container, (member, index): Child => [index, () => member]),
    (tokens) => `S{${tokens.toSorted().join(",")}}`,
  );

/** Each entry is two children, its key then its value, closed as `k=v`. */
const mapFrame = (container: ReadonlyMap<unknown, unknown>): KeyFrame =>
  frame(
    container,
    Array.from(container).flatMap(([key, value], index): Array<Child> => [
      [index, () => key],
      [index, () => value],
    ]),
    (tokens) =>
      `M{${tokens
        .flatMap((token, index) => (index % 2 === 1 ? [`${tokens[index - 1]}=${token}`] : []))
        .toSorted()
        .join(",")}}`,
  );

/** The refusal a throw at `path` is. `path` is copied, because a walk moves it on. */
const unreadable = (path: WirePath, error: unknown): KeyRefusal =>
  KeyRefusal.Unreadable({ path: [...path], message: thrownMessage(error) });

/**
 * A length the whole key may not pass, and the refusal that passing it is.
 *
 * `limit` is in UTF-16 code units, the unit `String.prototype.length` counts.
 * `overflow` is given the path of the value the walk was at, as a fresh array.
 */
export interface KeyBudget<E> {
  readonly limit: number;
  readonly overflow: (path: WirePath) => E;
}

/**
 * The request key of `value`, or the first reason it has none, with an optional
 * length budget.
 *
 * `root` is where `value` sits in whatever the caller is keying a part of, so a
 * refusal names the path in the whole. Without a `budget` this is exactly
 * `canonicalKey`; with one, it succeeds exactly when the text is at most
 * `budget.limit`, and otherwise refuses with `budget.overflow` or with the
 * reason `canonicalKey` gives. See the module comment for what the budget counts
 * and checks. Never throws and never overflows the stack.
 */
export const walkKey = <E>(
  value: unknown,
  root: WirePath,
  budget: KeyBudget<E> | undefined,
): Result.Result<string, KeyRefusal | E> => {
  const onPath = new Set<object>();
  const stack: Array<KeyFrame> = [];
  /** Where the value being read sits: the root, then one segment per open container. */
  const path: Array<string | number> = [...root];
  /** The least the text can be, from what the walk has visited so far. */
  let spent = 0;

  /** The overflow, when `least` more code units than `spent` would pass the limit. */
  const exceeds = (least: number): Result.Result<never, E> | undefined =>
    budget !== undefined && spent + least > budget.limit
      ? Result.fail(budget.overflow([...path]))
      : undefined;

  /** `exceeds`, then counts `least` as spent. */
  const spend = (least: number): Result.Result<never, E> | undefined => {
    const refused = exceeds(least);
    spent += least;
    return refused;
  };

  const unkeyable = (kind: UnkeyableKind, brand: string) =>
    Result.fail(KeyRefusal.Unkeyable({ path: [...path], kind, brand }));

  /** A leaf's token, a container's frame to walk, or why the value has no key. */
  const classify = (child: unknown): Result.Result<string | KeyFrame, KeyRefusal | E> => {
    if (child === undefined) return Result.succeed("u");
    if (child === null) return Result.succeed("n");
    if (typeof child === "boolean") return Result.succeed(child ? "t" : "f");
    if (typeof child === "number") return Result.succeed(`d${String(child)};`);
    if (typeof child === "bigint") return Result.succeed(`b${String(child)};`);
    if (typeof child === "string") {
      return exceeds(child.length + 3) ?? Result.succeed(`s${JSON.stringify(child)}`);
    }
    if (typeof child === "symbol") return unkeyable("symbol", "Symbol");
    if (typeof child === "function") return unkeyable("function", "Function");
    if (onPath.has(child)) return Result.fail(KeyRefusal.Circular({ path: [...path] }));
    // `Equal` reads a Date, a RegExp, an array, a Set and a Map alike whatever
    // their subclass, so the key does too; it checks the first two before an
    // `Equal` implementation of the value's own.
    if (child instanceof Date) return Result.succeed(`D${String(child.getTime())};`);
    if (child instanceof RegExp) {
      return (
        exceeds(child.source.length + child.flags.length + 3) ??
        Result.succeed(`R${JSON.stringify(String(child))}`)
      );
    }
    if (Equal.isEqual(child)) return unkeyable("instance", brandOf(child));
    // Each element, member or entry is at least one code unit, and a container two.
    if (Array.isArray(child)) return exceeds(2 + child.length) ?? Result.succeed(arrayFrame(child));
    if (child instanceof Set) return exceeds(2 + child.size) ?? Result.succeed(setFrame(child));
    if (child instanceof Map) return exceeds(2 + 2 * child.size) ?? Result.succeed(mapFrame(child));
    const proto: unknown = Object.getPrototypeOf(child);
    if (proto !== Object.prototype && proto !== null) return unkeyable("instance", brandOf(child));
    if (Object.getOwnPropertySymbols(child).length > 0) return unkeyable("symbol-key", brandOf(child));
    const keys = Object.getOwnPropertyNames(child);
    return exceeds(2 + keys.length) ?? Result.succeed(objectFrame(child, keys));
  };

  /** `classify`, with what its answer is worth counted against the budget. */
  const visit = (child: unknown): Result.Result<string | KeyFrame, KeyRefusal | E> => {
    const seen = classify(child);
    if (Result.isFailure(seen)) return seen;
    return spend(typeof seen.success === "string" ? seen.success.length : 2) ?? seen;
  };

  /** Folds each finished token into its parent, until the root's token is the key. */
  const walk = (): Result.Result<string, KeyRefusal | E> => {
    let next = visit(value);
    for (;;) {
      if (Result.isFailure(next)) return Result.fail(next.failure);
      const found = next.success;
      let top: KeyFrame;
      if (typeof found === "string") {
        const parent = stack[stack.length - 1];
        if (parent === undefined) {
          // What was counted is at most the text, so the text is checked once more.
          return budget !== undefined && found.length > budget.limit
            ? Result.fail(budget.overflow([...path]))
            : Result.succeed(found);
        }
        parent.tokens.push(found);
        path.pop();
        top = parent;
      } else {
        onPath.add(found.container);
        stack.push(found);
        top = found;
      }
      const step = top.children.next();
      if (step.done === true) {
        onPath.delete(top.container);
        stack.pop();
        next = Result.succeed(top.close(top.tokens));
      } else {
        const [segment, read] = step.value;
        path.push(segment);
        // Only an object's children are named by a string: its key is written too.
        next = (typeof segment === "string" ? spend(segment.length + 1) : undefined) ?? visit(read());
      }
    }
  };

  return Result.try({
    try: walk,
    catch: (error) => unreadable(path, error),
  }).pipe(Result.flatMap((walked) => walked));
};

/**
 * The request key of `value`, or the first reason it has none.
 *
 * Never throws and never overflows the stack; see the module comment for the
 * domain, the format and its agreement with `Equal.equals`.
 */
export const canonicalKey = (value: unknown): Result.Result<string, KeyRefusal> =>
  walkKey<never>(value, [], undefined);

/**
 * `read()`, or the refusal that its throw is.
 *
 * The one place a fixture's rows and a site's fields are read from a value a caller
 * may have built wrongly: a getter that throws, a proxy whose trap throws, a `null`
 * or `undefined` row. The throw becomes a {@link KeyRefusal.Unreadable} naming
 * `path` and carrying what was thrown, which `describeKeyRefusal` writes as a
 * sentence, so a fixture's lookup and a fixture judgement refuse such a value as
 * they refuse one the key cannot read, and neither throws (BEH-QD-410). It is the
 * one guarded read callers use, so none outside this module writes a `try`;
 * `canonicalKey` guards its own walk, whose path is live where this copies it, and
 * `thrownMessage` guards its own renderings.
 */
export const readGuarded = <A>(
  path: WirePath,
  read: () => A,
): Result.Result<A, KeyRefusal> =>
  Result.try({ try: read, catch: (error) => unreadable(path, error) });

/**
 * `rows` as an array of its elements, or the refusal that reading the list is.
 *
 * The list is the first thing a fixture reads from its caller, before any row:
 * a revoked proxy, a `length` or an index getter that throws, a value that is not
 * iterable. All of it happens inside the one guarded read, so a bad list is
 * refused the way a bad row is, and the caller then maps the copy it holds.
 */
export const readRows = <A>(
  path: WirePath,
  rows: ReadonlyArray<A>,
): Result.Result<Array<A>, KeyRefusal> => readGuarded(path, () => [...rows]);
