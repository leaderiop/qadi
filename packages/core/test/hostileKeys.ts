/**
 * Host values a port request key must refuse or read once, shared by the in-process rows and the
 * child process of `PortKeyAbort.test.ts`; built without `as`, so a `Proxy` is typed by its target.
 */

/** What a lying `Set` or `Map` counted: its `size` reads, iterations begun, `next` calls and `return` calls. */
export interface IterationCounts {
  sizes: number;
  iterated: number;
  nexts: number;
  returns: number;
}

/** An array whose `length` answers `length` and which holds nothing. */
export const claimedLength = (length: number): Array<unknown> =>
  new Proxy<Array<unknown>>([], {
    get: (target, key, receiver) => (key === "length" ? length : Reflect.get(target, key, receiver)),
  });

/** `members` behind a proxy that counts each read of its `length`. */
export const lengthReads = (
  members: Array<unknown>,
): { readonly array: Array<unknown>; readonly reads: { count: number } } => {
  const reads = { count: 0 };
  const array = new Proxy<Array<unknown>>(members, {
    get: (target, key, receiver) => {
      if (key === "length") reads.count++;
      return Reflect.get(target, key, receiver);
    },
  });
  return { array, reads };
};

/** An empty array whose `length` answers `small` for its first `smallReads` reads, then `huge`. */
export const lengthTrap = (small: number, smallReads: number, huge: number): Array<unknown> => {
  let reads = 0;
  return new Proxy<Array<unknown>>([], {
    get: (target, key, receiver) => {
      if (key !== "length") return Reflect.get(target, key, receiver);
      reads++;
      return reads <= smallReads ? small : huge;
    },
  });
};

/**
 * `members` behind a proxy whose `length` is an object with a `valueOf`: each coercion is counted and
 * answers `answer(coercion)`, with the first coercion numbered 1.
 */
export const coercingLength = (
  members: Array<unknown>,
  answer: (coercion: number) => number,
): { readonly array: Array<unknown>; readonly coercions: { count: number } } => {
  const coercions = { count: 0 };
  const length = {
    valueOf: (): number => {
      coercions.count++;
      return answer(coercions.count);
    },
  };
  const array = new Proxy<Array<unknown>>(members, {
    get: (target, key, receiver) => (key === "length" ? length : Reflect.get(target, key, receiver)),
  });
  return { array, coercions };
};

/** An iterator over `0 … count - 1` (endless for `Infinity`) that counts what the host asks of it. */
const countedIterator = <A>(
  count: number,
  counts: IterationCounts,
  item: (index: number) => A,
): IterableIterator<A> => {
  let index = 0;
  const iterator: IterableIterator<A> = {
    next: () => {
      if (index >= count) return { done: true, value: undefined };
      counts.nexts++;
      return { done: false, value: item(index++) };
    },
    return: () => {
      counts.returns++;
      return { done: true, value: undefined };
    },
    [Symbol.iterator]: () => iterator,
  };
  return iterator;
};

/** Gives `target` an own `size` that answers `size` and an own iterator over `members` items. */
const lie = <A>(
  target: object,
  size: number,
  members: number,
  item: (index: number) => A,
): IterationCounts => {
  const counts: IterationCounts = { sizes: 0, iterated: 0, nexts: 0, returns: 0 };
  Object.defineProperty(target, "size", {
    get: () => {
      counts.sizes++;
      return size;
    },
  });
  Object.defineProperty(target, Symbol.iterator, {
    value: () => {
      counts.iterated++;
      return countedIterator(members, counts, item);
    },
  });
  return counts;
};

/** A `Set` that claims `size` members and yields `members` of them (endless for `Infinity`). */
export const lyingSet = (
  size: number,
  members: number,
): { readonly set: Set<number>; readonly counts: IterationCounts } => {
  const set = new Set<number>();
  return { set, counts: lie(set, size, members, (index) => index) };
};

/** A `Map` that claims `size` entries and yields `entries` of them (endless for `Infinity`). */
export const lyingMap = (
  size: number,
  entries: number,
): { readonly map: Map<number, number>; readonly counts: IterationCounts } => {
  const map = new Map<number, number>();
  return { map, counts: lie(map, size, entries, (index): [number, number] => [index, index]) };
};

/**
 * An array claiming `length` elements, whose first answers the next level, `depth` levels in all.
 *
 * Each level is built lazily when its parent's first element is read.
 */
export const arrayClaimChain = (depth: number, length: number): Array<unknown> => {
  const level = (at: number): Array<unknown> =>
    new Proxy<Array<unknown>>([], {
      get: (target, key, receiver) => {
        if (key === "length") return length;
        if (key === "0") return at + 1 < depth ? level(at + 1) : undefined;
        return Reflect.get(target, key, receiver);
      },
    });
  return level(0);
};

/**
 * An object claiming `keys` keys, whose first answers the next level, `depth` levels in all; every
 * other key answers `1`. `entered` counts the levels whose keys were listed.
 */
export const objectClaimChain = (
  depth: number,
  keys: number,
): { readonly root: object; readonly entered: { count: number } } => {
  const entered = { count: 0 };
  const names = Array.from({ length: keys }, (_, index) => `k${index}`);
  const level = (at: number): object => {
    let listed = false;
    return new Proxy<object>(
      {},
      {
        ownKeys: () => {
          if (!listed) entered.count++;
          listed = true;
          return names;
        },
        get: (target, key, receiver) => {
          if (key === "k0") return at + 1 < depth ? level(at + 1) : 1;
          return typeof key === "string" ? 1 : Reflect.get(target, key, receiver);
        },
      },
    );
  };
  return { root: level(0), entered };
};

/**
 * A `Set` that claims `members` members and yields that many, the first the next level, `depth` levels
 * in all. `entered` counts the levels whose iteration began.
 */
export const setClaimChain = (
  depth: number,
  members: number,
): { readonly root: Set<unknown>; readonly entered: { count: number } } => {
  const entered = { count: 0 };
  const level = (at: number): Set<unknown> => {
    const set = new Set<unknown>();
    Object.defineProperty(set, "size", { get: () => members });
    Object.defineProperty(set, Symbol.iterator, {
      value: function* (): Generator<unknown> {
        entered.count++;
        yield at + 1 < depth ? level(at + 1) : 1;
        for (let index = 1; index < members; index++) yield index;
      },
    });
    return set;
  };
  return { root: level(0), entered };
};
