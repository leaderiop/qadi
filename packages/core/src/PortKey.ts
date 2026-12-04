/**
 * The request key: one text per value that two values share exactly when
 * `Equal.equals` says they are equal, or a typed refusal.
 *
 * Every port description writes its `key` as `requestKey` over a tuple of
 * its arguments (ADR-QD-094), which is `canonicalKey` under a budget. The JSON
 * text this replaced collided requests the evaluator tells apart — a `Date` and its ISO string, `NaN` and `null`,
 * `{ a: undefined }` and `{}`, a `Set` and the array of its members — so a
 * replay could answer one question with another's capture (ARCH-65).
 *
 * **The domain**, and how the key agrees with `Equal.equals` on it:
 *
 * - `undefined`, `null`, booleans, strings and bigints, by value.
 * - Numbers by value, with `-0` keyed as `0` and `NaN` as itself, distinct
 *   from `null` and `±Infinity`: `Equal` has `-0` equal to `0` and `NaN` to
 *   `NaN`.
 * - A `Date` by its time; every invalid `Date` keys alike, as `Equal` has them. One
 *   whose own `getTime`, or for a valid one its own `toISOString`, answers other than
 *   its intrinsic time is refused: `Equal` reads both, so its key could claim an
 *   equality `Equal` denies, and a `getTime` that is not a number could write the
 *   delimiters of the tokens after it.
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
 * {@link walkKey} can refuse one that would pass a stated length. It succeeds only
 * when the whole text is at most `limit` UTF-16 code units, and then returns the same
 * text `canonicalKey` does; it can also refuse a text that fits, when a container
 * claims more children than the limit before its members are read (the size pre-check
 * below), though the members it holds would fit. While it walks it counts each
 * visited value's least contribution to that text: a leaf's token length, 2 for a
 * container, and for a key its JSON name less the two quotes, plus 1, so a name's
 * escapes are counted. A key spends its own length plus 1 before its name is written,
 * and the escapes after, so no name is built for a key whose own length the budget has
 * no room for. The count is at most the final length and at least the
 * number of visits, so a refusal costs O(limit) reads. Before it
 * builds a frame or a token it checks a size it already holds against what
 * remains: an array's `length`, a `Set`'s `size`, twice a `Map`'s `size`, an
 * object's own-key count, a string's or a `RegExp`'s length. That is what keeps a
 * 1,000,000-element array, or a string as long, from being allocated before the
 * refusal.
 *
 * Each walk and copy has a stated cost. The size pre-check is O(1) per container. An
 * array's `length` is read once and coerced once, then taken as `ToLength` takes it (a
 * bigint is `Unreadable`, as `ToLength` throws on one), and its frame is lazy, so a
 * length that changes or coerces anew after that read is not read again and no list of
 * children is built; a length past 2^32 - 1, which no array has, is `Unreadable`. An
 * object's own keys are listed once. That cannot make the key agree with `Equal` for a
 * proxy whose `ownKeys` answers differently on each call: the key is the walk's one
 * answer, and `Equal` lists again, so it need not see the same keys. That is a named
 * residual of ADR-QD-221. A `Set` or `Map` is copied through its own iterator with
 * `Iterable.take`, at most `remaining + 1` `next()` calls for a `Set` and
 * `floor(remaining / 2) + 1` for a `Map` (the size check before it has refused when
 * `spent + 2` passes the limit, so a set or map that reports a small size and never
 * ends is cut off); the copy is checked against the budget again, so what it found is
 * counted, not what it claimed, and a `Map`'s copied entries are read by index. The
 * walk also counts the child slots of every container it has entered, O(1) per
 * container, and refuses once they pass the limit, so a chain of containers that each
 * claim many children is refused within the budget.
 *
 * A container's close concatenates its children's texts rather than joining them,
 * and an object sorts its entries by their names alone, so neither copies a child's
 * text, and a nest of arrays and objects closes in time linear in its text. A `Set`
 * or `Map` must sort its members' texts, and comparing two texts that share a first
 * code unit copies each into one flat string, so a nest of them costs
 * O(limit × the depth of that nest): measured, a nest of `Set{child, Set{}}` 65,000
 * deep refuses in about 2.4 s. A JSON-decoded value holds no `Set` or `Map`, so only
 * host code that builds them meets it. Apart from that, a refusal costs O(limit)
 * reads, allocations and time. One more cost stays O(the value's own size) and is the
 * accepted residual of ADR-QD-221, closed as holding by design: one own-key listing per
 * visited object, which a proxy that fabricates its keys can make abort the process.
 * The walk allocates nothing a host value's claim chooses except inside a host trap or
 * getter, which runs the host's own code: no runtime-neutral API detects a proxy or
 * bounds a listing, and `structuredClone`, which refuses a proxy, copies every value it
 * is handed and reads each getter again. A bigint's text is not
 * written when its size alone proves it too long for the room left ({@link decimalLongerThan}),
 * so a huge one costs one shift, and never the conversion that takes minutes.
 *
 * `canonicalKey` is this walk with no budget, which skips every check.
 * {@link requestKey} is this walk under {@link PORT_KEY_BOUND}, the key every port
 * request takes (ADR-QD-221): a host value too large to key is a
 * {@link KeyRefusal.TooLarge}, and, apart from the residual named above, never an
 * abort, a hang or an allocation the value's own size chooses.
 */
import * as Equal from "effect/Equal";
import * as Iterable from "effect/Iterable";
import * as Result from "effect/Result";
import type { WirePath } from "./JsonRefusal.ts";
import { KeyRefusal } from "./PortDescription.ts";
import type { UnkeyableKind } from "./PortDescription.ts";
import { thrownMessage } from "./ThrownMessage.ts";

/**
 * One child of a container: where it sits, how to read it when its turn comes, the least its
 * segment adds to the text (an object key's own length and its colon; nothing for an index), and
 * what writing the segment adds on top, asked only once `written` is paid for.
 */
type Child = readonly [segment: string | number, read: () => unknown, written: number, escapes: () => number];

/** The `escapes` of a segment the text does not write: an index or a member. */
const unwritten = (): number => 0;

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
  children: Iterable<Child>,
  close: (tokens: ReadonlyArray<string>) => string,
): KeyFrame => ({ container, children: children[Symbol.iterator](), close, tokens: [] });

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

/**
 * `tokens` joined by `,`, by concatenation.
 *
 * `Array.prototype.join` copies every token into one flat string, so a nest of containers would copy
 * each sub-text once per level above it; concatenating keeps each child's text where it is.
 */
const joined = (tokens: ReadonlyArray<string>): string =>
  tokens.reduce((text, token, index) => (index === 0 ? token : `${text},${token}`), "");

/**
 * Code-unit order of two flat strings, the order `toSorted()` gives with no comparator.
 *
 * Exported for its test alone: this module is package-private, and the name is not in the barrel.
 */
export const byCodeUnit = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Each of `keys` in own-key order, its JSON name written and kept in `names` only once the walk has
 * paid for its own length, so no name is built that the budget has no room for.
 */
function* keyedChildren(container: object, keys: ReadonlyArray<string>, names: Array<string>): Generator<Child> {
  for (const key of keys) {
    // Its own length and its colon first, then what its escapes add: in all, its name less the two quotes, plus one.
    yield [key, () => Reflect.get(container, key), key.length + 1, () => {
      const name = JSON.stringify(key);
      names.push(name);
      return name.length - 2 - key.length;
    }];
  }
}

/**
 * `keys`, the container's own string keys, non-enumerable included, closed as sorted `"k":v` entries.
 *
 * The entries are sorted by name alone: a JSON name is prefix-free and the keys are distinct, so the
 * order of the names is the order of the whole `"k":v` texts, and no child's text is compared.
 */
const objectFrame = (container: object, keys: ReadonlyArray<string>): KeyFrame => {
  const names: Array<string> = [];
  return frame(container, keyedChildren(container, keys, names), (tokens) => {
    const sorted = names.map((name, index) => ({ name, index })).toSorted((a, b) => byCodeUnit(a.name, b.name));
    return `{${joined(sorted.map(({ name, index }) => `${name}:${tokens[index]}`))}}`;
  });
};

/** The first `length` indices of `container`, each read when its turn comes, so no list of children is allocated. */
function* indices(container: ReadonlyArray<unknown>, length: number): Generator<Child> {
  for (let index = 0; index < length; index++) yield [index, () => container[index], 0, unwritten];
}

/** Indices only, a hole read as `undefined`; `length` is the one read the walk made of `container.length`. */
const arrayFrame = (container: ReadonlyArray<unknown>, length: number): KeyFrame =>
  frame(container, indices(container, length), (tokens) => `[${joined(tokens)}]`);

/** `members`, the copy the walk took of the set's members. */
const setFrame = (container: ReadonlySet<unknown>, members: ReadonlyArray<unknown>): KeyFrame =>
  frame(
    container,
    members.map((member, index): Child => [index, () => member, 0, unwritten]),
    (tokens) => `S{${joined(tokens.toSorted())}}`,
  );

/** Each entry is two children, its key then its value, closed as `k=v`; `entries` is the walk's copy. */
const mapFrame = (
  container: ReadonlyMap<unknown, unknown>,
  entries: ReadonlyArray<readonly [unknown, unknown]>,
): KeyFrame =>
  frame(
    container,
    // By index, as a real entry is read: destructuring would run an entry's own iterator and its `return()`.
    entries.flatMap((entry, index): Array<Child> => {
      const key = entry[0];
      const value = entry[1];
      return [
        [index, () => key, 0, unwritten],
        [index, () => value, 0, unwritten],
      ];
    }),
    (tokens) =>
      `M{${joined(
        tokens.flatMap((token, index) => (index % 2 === 1 ? [`${tokens[index - 1]}=${token}`] : [])).toSorted(),
      )}}`,
  );

/** The most elements an array can have. */
const MAX_ARRAY_LENGTH = 2 ** 32 - 1;

/**
 * The length a claimed `length` gives an array, as `ToLength` takes it: a fraction is cut, and one
 * at or under zero, or `NaN`, is none.
 */
const toLength = (claimed: number): number =>
  Math.max(0, Math.min(Math.floor(claimed) || 0, Number.MAX_SAFE_INTEGER));

/**
 * Whether the decimal text of `n`, its sign included, is proved longer than `limit` code units by `n`'s size alone.
 *
 * Writing a bigint's text takes time in the size of the bigint, minutes at the largest an engine holds, so the
 * walk and the question encoder ask this before they write one. A magnitude of at least 10^`limit` has more than
 * `limit` digits, and a power of two at or past 10^`limit` is found with one shift, so no power of ten is built.
 * The bound is one-sided: `true` is always right, and `false` proves nothing, so a bigint between 10^`limit` and
 * that power of two (for a negative one, up to and including it) is written, a text of a few hundred thousand digits
 * at the limits a key has, and the walk's own count refuses it if it is too long. The bound takes the whole limit and
 * not the room left after what the walk has spent, so that count decides every refusal the bound does not.
 *
 * Package-private: exported for `Question.ts` and for its test, and not in the barrel.
 */
export const decimalLongerThan = (n: bigint, limit: number): boolean => {
  if (limit < 1) return true;
  // 2^bits is at least 10^limit; the one added absorbs the rounding of the product.
  const bits = Math.ceil(limit * Math.log2(10)) + 1;
  // No bigint has that many bits: a `limit` past this is not one anyone set, and `NaN` has no size.
  if (!Number.isSafeInteger(bits)) return false;
  // Shifted right, a magnitude under 2^bits leaves 0, or -1 for a negative, so only a larger one leaves anything else.
  const high = n >> BigInt(bits);
  return high !== 0n && high !== -1n;
};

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
 * `canonicalKey`; with one, it succeeds only when the text is at most
 * `budget.limit`, and otherwise refuses with `budget.overflow` or with the
 * reason `canonicalKey` gives. It may also refuse a container whose claimed
 * length or size is over the limit though its members would fit, so a text that
 * fits is not always keyed. See the module comment for what the budget counts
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
  /**
   * The child slots of every container entered so far.
   *
   * Each slot writes at least one code unit, so more slots than the limit means a text over it.
   */
  let held = 0;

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

  /** Counts `slots` more child slots held, and refuses once they pass the limit. */
  const hold = (slots: number): Result.Result<never, E> | undefined => {
    held += slots;
    return budget !== undefined && held > budget.limit ? Result.fail(budget.overflow([...path])) : undefined;
  };

  /**
   * How many members to copy out of a `Set` (`per` 1) or a `Map` (`per` 2).
   *
   * A `NaN` or negative `size` can pass the size check when `spent + 2` is past the limit; the
   * cap is then at or below zero, `Iterable.take` copies none, and the check after the copy refuses.
   */
  const copyCap = (per: number): number =>
    budget === undefined ? Infinity : Math.floor((budget.limit - spent - 2) / per) + 1;

  const unkeyable = (kind: UnkeyableKind, brand: string) =>
    Result.fail(KeyRefusal.Unkeyable({ path: [...path], kind, brand }));

  /** A leaf's token, a container's frame to walk, or why the value has no key. */
  const classify = (child: unknown): Result.Result<string | KeyFrame, KeyRefusal | E> => {
    if (child === undefined) return Result.succeed("u");
    if (child === null) return Result.succeed("n");
    if (typeof child === "boolean") return Result.succeed(child ? "t" : "f");
    if (typeof child === "number") return Result.succeed(`d${String(child)};`);
    if (typeof child === "bigint") {
      // A bigint longer than the whole limit cannot fit whatever has been spent, so its text is not written.
      return budget !== undefined && decimalLongerThan(child, budget.limit)
        ? Result.fail(budget.overflow([...path]))
        : Result.succeed(`b${String(child)};`);
    }
    if (typeof child === "string") {
      return exceeds(child.length + 3) ?? Result.succeed(`s${JSON.stringify(child)}`);
    }
    if (typeof child === "symbol") return unkeyable("symbol", "Symbol");
    if (typeof child === "function") return unkeyable("function", "Function");
    if (onPath.has(child)) return Result.fail(KeyRefusal.Circular({ path: [...path] }));
    // `Equal` reads a Date, a RegExp, an array, a Set and a Map alike whatever
    // their subclass, so the key does too; it checks the first two before an
    // `Equal` implementation of the value's own.
    if (child instanceof Date) {
      // `Equal` hashes a valid Date's own `toISOString` and compares its own `getTime`, so both must agree with
      // its intrinsic time; the intrinsic read throws for a receiver that is not a Date, which is `Unreadable`.
      const time = Date.prototype.getTime.call(child);
      const agrees =
        Object.is(child.getTime(), time) &&
        (Number.isNaN(time) || child.toISOString() === Date.prototype.toISOString.call(child));
      return agrees ? Result.succeed(`D${String(time)};`) : unkeyable("instance", brandOf(child));
    }
    if (child instanceof RegExp) {
      return (
        exceeds(child.source.length + child.flags.length + 3) ??
        Result.succeed(`R${JSON.stringify(String(child))}`)
      );
    }
    if (Equal.isEqual(child)) return unkeyable("instance", brandOf(child));
    // Each element, member or entry is at least one code unit, and a container two.
    if (Array.isArray(child)) {
      // Unary plus is `ToNumber`, which throws on a bigint as `ToLength` does; `Number(...)` would convert one.
      const length = toLength(+child.length);
      const refused = exceeds(2 + length);
      if (refused !== undefined) return refused;
      // What `Array.from({ length })` throws for a length no array can have, where a lazy walk would not end.
      if (length > MAX_ARRAY_LENGTH) return Result.fail(unreadable(path, new RangeError("Invalid array length")));
      return hold(length) ?? Result.succeed(arrayFrame(child, length));
    }
    if (child instanceof Set) {
      const size = child.size;
      const refused = exceeds(2 + size);
      if (refused !== undefined) return refused;
      const members = Array.from(Iterable.take(child, copyCap(1)));
      return (
        exceeds(2 + members.length) ??
        hold(members.length) ??
        // `Equal` compares `size` first, so members that are not that many are a key for a container it tells apart.
        (members.length === size ? Result.succeed(setFrame(child, members)) : unkeyable("instance", brandOf(child)))
      );
    }
    if (child instanceof Map) {
      const size = child.size;
      const refused = exceeds(2 + 2 * size);
      if (refused !== undefined) return refused;
      const entries = Array.from(Iterable.take(child, copyCap(2)));
      // A real entry is an array; anything else would key as `undefined=undefined`.
      if (!entries.every((entry) => Array.isArray(entry))) {
        return Result.fail(unreadable(path, new TypeError("a Map entry is not an array")));
      }
      return (
        exceeds(2 + 2 * entries.length) ??
        hold(2 * entries.length) ??
        (entries.length === size ? Result.succeed(mapFrame(child, entries)) : unkeyable("instance", brandOf(child)))
      );
    }
    const proto: unknown = Object.getPrototypeOf(child);
    if (proto !== Object.prototype && proto !== null) return unkeyable("instance", brandOf(child));
    // One listing: two would let a proxy answer the symbol check and the key differently.
    const keys: Array<string> = [];
    for (const key of Reflect.ownKeys(child)) {
      if (typeof key !== "string") return unkeyable("symbol-key", brandOf(child));
      keys.push(key);
    }
    return exceeds(2 + keys.length) ?? hold(keys.length) ?? Result.succeed(objectFrame(child, keys));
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
        const [segment, read, written, escapes] = step.value;
        path.push(segment);
        next = spend(written) ?? spend(escapes()) ?? visit(read());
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
 * The key's reference definition, unbudgeted: the law and format tests compare
 * against it and no request path calls it, because a request key walks under
 * {@link PORT_KEY_BOUND} (see {@link requestKey}). Never throws and never
 * overflows the stack, but it is not total on a lying container: with no budget it
 * walks every element an array claims, up to 2^32 - 1 of them, and every member a
 * `Set` or `Map` yields, so one that claims billions or never ends may not finish.
 * See the module comment for the domain, the format and its agreement with
 * `Equal.equals`.
 */
export const canonicalKey = (value: unknown): Result.Result<string, KeyRefusal> =>
  walkKey<never>(value, [], undefined);

/**
 * The most UTF-16 code units a port's request key may have; a request whose key
 * would be longer is refused with {@link KeyRefusal.TooLarge} (ADR-QD-221).
 *
 * Not a setting, and not in the barrel. A port request is built from one
 * question's parts and holds one copy of them and no policy, so it keys at most as
 * long as the question key (the measured worst case is 50 code units under it); the
 * bound is four times `QUESTION_KEY_BOUND` for margin, as a power of two.
 */
export const PORT_KEY_BOUND = 262144;

const portBudget: KeyBudget<KeyRefusal> = {
  limit: PORT_KEY_BOUND,
  overflow: (path) => KeyRefusal.TooLarge({ path, limit: PORT_KEY_BOUND }),
};

/**
 * The key every port request takes: `value`'s key, or why it has none, refusing
 * past {@link PORT_KEY_BOUND} code units in O(the bound) reads, apart from the
 * residual the module comment names.
 *
 * It is {@link walkKey} under `PORT_KEY_BOUND`, never a second walker, and within
 * the bound it returns the text {@link canonicalKey} does. Never throws.
 */
export const requestKey = (value: unknown): Result.Result<string, KeyRefusal> =>
  walkKey<KeyRefusal>(value, [], portBudget);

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
 * The record of guarded reads a fixture judgement builds for an ask that takes `M`: one key
 * per member of `M`, an optional member included.
 *
 * A judgement's record `satisfies` it, so a key dropped from the record, or a member added to
 * the ask's `Pick` and not read there, is a missing property where the record is built. An
 * optional member would otherwise let both compile, because a value that lacks it still fits
 * the `Pick`, and the ask would then read `undefined` where the leaf holds a value.
 */
export type GuardedMembers<M> = { readonly [K in keyof M]-?: unknown };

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
