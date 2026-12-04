import { assert, describe, it } from "@effect/vitest";
import * as FastCheck from "fast-check";
import type { Containment } from "../src/FieldPath.ts";
import { compareFieldPaths, parseFieldPath, project, shapeOf } from "../src/FieldPath.ts";

/** Narrows a projected value so a deep assertion can walk into it without `as`. */
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

describe("parseFieldPath", () => {
  it("splits on dots", () => {
    assert.deepStrictEqual(parseFieldPath("address.street"), ["address", "street"]);
  });

  it("a bare name is a single segment", () => {
    assert.deepStrictEqual(parseFieldPath("title"), ["title"]);
  });

  it("a malformed double-dot produces an empty segment, not an error", () => {
    assert.deepStrictEqual(parseFieldPath("a..b"), ["a", "", "b"]);
  });

  it("an empty spec is a single empty segment", () => {
    assert.deepStrictEqual(parseFieldPath(""), [""]);
  });
});

describe("shapeOf", () => {
  // Asserted directly: several mutations here survive through
  // `compareFieldPaths`'s result alone (see the comment above `shapeOf`).
  it("a trailing * is the path above it, reaching one level", () => {
    assert.deepStrictEqual(shapeOf("a.b.*"), { path: ["a", "b"], reach: 1 });
  });

  it("a trailing ** is the path above it, reaching without bound", () => {
    assert.deepStrictEqual(shapeOf("a.b.**"), { path: ["a", "b"], reach: Number.POSITIVE_INFINITY });
  });

  it("a literal terminal keeps its whole path, unbounded beneath itself", () => {
    assert.deepStrictEqual(shapeOf("a.b"), { path: ["a", "b"], reach: Number.POSITIVE_INFINITY });
  });
});

describe("compareFieldPaths", () => {
  it("two bare literals at the same path are Equal", () => {
    assert.strictEqual(compareFieldPaths("title", "title"), "Equal");
  });

  it("a literal and its own '**' are Equal — containment-equivalent", () => {
    assert.strictEqual(compareFieldPaths("address", "address.**"), "Equal");
  });

  it("two '*' at the same path are Equal", () => {
    assert.strictEqual(compareFieldPaths("address.*", "address.*"), "Equal");
  });

  it("at the same path, '*' is always the narrower side (ALessB / BLessA)", () => {
    // "*" caps an object at {}, matches a scalar exactly — never discloses
    // more than the unbounded spec at the same point, whatever the data is.
    assert.strictEqual(compareFieldPaths("address.*", "address.**"), "ALessB");
    assert.strictEqual(compareFieldPaths("address.**", "address.*"), "BLessA");
  });

  it("an unbounded ancestor always contains a deeper spec's whole subtree (BLessA)", () => {
    // "address.**"/"address" fully expand everything beneath address —
    // including all of "address.street"'s own subtree, unconditionally —
    // so the deeper spec is always the (narrower) subset, regardless of its
    // own reach.
    assert.strictEqual(compareFieldPaths("address.**", "address.street"), "BLessA");
    assert.strictEqual(compareFieldPaths("address", "address.street.zip"), "BLessA");
    assert.strictEqual(compareFieldPaths("address", "address.contact.*"), "BLessA");
  });

  it("the mirror of an unbounded ancestor's containment is ALessB", () => {
    assert.strictEqual(compareFieldPaths("address.street", "address.**"), "ALessB");
  });

  it("a bounded '*' ancestor vs. a deeper spec is Incomparable — genuinely data-shape-dependent, not a simplification", () => {
    // "address.*" discloses `street` capped but ALSO every sibling of street
    // that "address.street" never mentions; "address.street" fully expands
    // street but shows no siblings at all. Which discloses more depends on
    // whether street's value is itself an object or a scalar — the specs
    // alone can't say, so this is Incomparable at any depth past "*", not
    // just beyond one level.
    assert.strictEqual(compareFieldPaths("address.*", "address.street"), "Incomparable");
    assert.strictEqual(compareFieldPaths("address.street", "address.*"), "Incomparable");
    assert.strictEqual(compareFieldPaths("contact.*", "contact.employer"), "Incomparable");
  });

  it("a bounded '*' ancestor vs. a spec two levels down is also Incomparable", () => {
    assert.strictEqual(compareFieldPaths("address.*", "address.street.zip"), "Incomparable");
    assert.strictEqual(compareFieldPaths("address.street.zip", "address.*"), "Incomparable");
  });

  it("diverging paths of any kind are Incomparable", () => {
    assert.strictEqual(compareFieldPaths("address", "contact"), "Incomparable");
    assert.strictEqual(compareFieldPaths("address.street", "address.city"), "Incomparable");
    assert.strictEqual(compareFieldPaths("address.*", "contact.*"), "Incomparable");
  });

  it("same-length diverging paths are Incomparable, not treated as a prefix", () => {
    assert.strictEqual(compareFieldPaths("a.b", "a.c"), "Incomparable");
  });

  // EK-03 (100-persona audit): `shapeOf`/`compareShapes`'s own doc comment
  // admits several mutations "resistant to detection through
  // `compareFieldPaths`'s external result alone — verified by hand against a
  // wide set of inputs, not assumed." These two properties are checked over
  // hundreds of generated specs rather than a fixed example table, replacing
  // "verified by hand" with something a mutation-testing run can actually
  // exercise. Both are true of `compareFieldPaths` by construction and hold
  // regardless of `shapeOf`'s internals, which is exactly what makes them
  // strong at catching a corrupted shape: a mutant that still passes every
  // fixed example above but breaks reflexivity or the mirror relation below
  // is now observable.
  describe("mutation-resistant properties (generated specs)", () => {
    const segment = FastCheck.constantFrom("a", "b", "*", "**");
    const spec = FastCheck.array(segment, { minLength: 1, maxLength: 4 }).map((segments) =>
      segments.join("."),
    );

    it("is reflexive: a spec compared against itself is always Equal", () => {
      for (const s of FastCheck.sample(spec, { numRuns: 300, seed: 1029 })) {
        assert.strictEqual(compareFieldPaths(s, s), "Equal");
      }
    });

    it("mirrors under swapped operands: ALessB/BLessA trade places, Equal/Incomparable don't move", () => {
      const mirror: Record<Containment, Containment> = {
        Equal: "Equal",
        ALessB: "BLessA",
        BLessA: "ALessB",
        Incomparable: "Incomparable",
      };
      for (const [a, b] of FastCheck.sample(FastCheck.tuple(spec, spec), {
        numRuns: 300,
        seed: 1029,
      })) {
        assert.strictEqual(compareFieldPaths(b, a), mirror[compareFieldPaths(a, b)]);
      }
    });
  });
});

describe("project", () => {
  it("a bare literal grants the whole subtree — backward compatible with the flat behavior", () => {
    const data = { id: "1", address: { street: "Main St", city: "NYC" } };
    assert.deepStrictEqual(project(data, ["id", "address"]), data);
  });

  it("'**' is containment-equivalent to a bare literal", () => {
    const data = { contact: { email: "a@b.com", employer: { name: "Acme", id: 9 } } };
    assert.deepStrictEqual(project(data, ["contact"]), project(data, ["contact.**"]));
  });

  it("'**' through a non-empty path prefix grants a scalar leaf whole", () => {
    // Unlike root-level `["**"]`, which short-circuits at `projectAt`'s very
    // first check before ever recursing, `"contact.email.**"` has to descend
    // through `contact` first, exercising the recursive `"**"` branch that
    // hands a child value back to `projectAt` (issue #67).
    const data = { contact: { email: "a@b.com" } };
    assert.deepStrictEqual(project(data, ["contact.email.**"]), data);
  });

  it("a literal one segment deeper grants only that subtree", () => {
    const data = { contact: { email: "a@b.com", employer: { name: "Acme", id: 9 } } };
    assert.deepStrictEqual(project(data, ["contact.employer"]), {
      contact: { employer: { name: "Acme", id: 9 } },
    });
  });

  it("'*' grants exactly one level: an object-valued child shows present but empty", () => {
    const data = {
      contact: { email: "a@b.com", phone: "555", employer: { name: "Acme", id: 9 } },
    };
    assert.deepStrictEqual(project(data, ["contact.*"]), {
      contact: { email: "a@b.com", phone: "555", employer: {} },
    });
  });

  it("'*' grants a scalar-valued child whole, since there is nothing further to redact", () => {
    const data = { contact: { email: "a@b.com" } };
    assert.deepStrictEqual(project(data, ["contact.*"]), { contact: { email: "a@b.com" } });
  });

  it("'*' grants an array-valued child whole — arrays are never descended into", () => {
    const data = { contact: { tags: ["vip", "eu"] } };
    assert.deepStrictEqual(project(data, ["contact.*"]), { contact: { tags: ["vip", "eu"] } });
  });

  it("root-level '*' shows every top-level key, object children empty", () => {
    const data = { id: "1", address: { street: "Main St" }, count: 3 };
    assert.deepStrictEqual(project(data, ["*"]), { id: "1", address: {}, count: 3 });
  });

  it("root-level '**' grants everything", () => {
    const data = { id: "1", address: { street: "Main St", city: "NYC" } };
    assert.deepStrictEqual(project(data, ["**"]), data);
  });

  it("a field absent from the record is skipped silently", () => {
    const data = { id: "1" };
    assert.deepStrictEqual(project(data, ["id", "missing"]), { id: "1" });
  });

  it("a malformed double-dot path silently matches nothing", () => {
    const data = { a: { b: "x" } };
    assert.deepStrictEqual(project(data, ["a..b"]), {});
  });

  it("an empty spec list projects to nothing", () => {
    assert.deepStrictEqual(project({ id: "1" }, []), {});
  });

  it("two specs on the same key merge — deeper wins over a sibling '*'", () => {
    const data = { contact: { email: "a@b.com", employer: { name: "Acme" } } };
    assert.deepStrictEqual(project(data, ["contact.employer"]), {
      contact: { employer: { name: "Acme" } },
    });
  });

  it("a sibling '*' grant for a key survives when a deeper spec on that SAME key descends into a scalar", () => {
    // The defect this pins: `"contact.employer.name"` descends into
    // `employer`, which here is a scalar rather than an object, so that
    // spec's own projection fails (`OMIT`). Without composing that failure
    // with the sibling `"contact.*"` grant, `employer` vanished from the
    // result entirely instead of falling back to what `"*"` alone would have
    // shown — a whole scalar, per the "nothing further to redact" rule above.
    const data = { contact: { email: "a@b.com", employer: "Acme" } };
    assert.deepStrictEqual(project(data, ["contact.*", "contact.employer.name"]), {
      contact: { email: "a@b.com", employer: "Acme" },
    });
  });

  it("a sibling '*' grant for a key survives when a deeper spec on that SAME key matches nothing", () => {
    // The object-valued mirror of the case above: `employer` IS a plain
    // object here, but `"contact.employer.title"` names a key it doesn't
    // have, so that spec's own projection is also `OMIT` (an empty result,
    // not a non-object). The sibling `"*"` must still cap `employer` at `{}`
    // — present but empty, exactly as an object-valued child reached only by
    // `"*"` always is — rather than dropping the key outright.
    const data = { contact: { email: "a@b.com", employer: { name: "Acme", id: 9 } } };
    assert.deepStrictEqual(project(data, ["contact.*", "contact.employer.title"]), {
      contact: { email: "a@b.com", employer: {} },
    });
  });

  it("two independent specs at different top-level keys both apply", () => {
    const data = { id: "1", title: "T", secret: "S" };
    assert.deepStrictEqual(project(data, ["id", "title"]), { id: "1", title: "T" });
  });

  it("a spec expecting more depth than the data has degrades to omission, not a crash", () => {
    // "contact.email.foo" — email is a string, not an object, so descending
    // into "foo" hits a non-object mid-path. The field spec disagrees with
    // the data's actual shape; the correct behavior is silent omission, the
    // same as any other absent field, never a thrown error.
    const data = { contact: { email: "a@b.com", phone: "555" } };
    assert.deepStrictEqual(project(data, ["contact.email.foo", "contact.phone"]), {
      contact: { phone: "555" },
    });
  });

  it("a spec expecting depth into a literal null degrades to omission, not a crash", () => {
    // typeof null === "object" in JS — isPlainObject must check `!== null`
    // explicitly, not rely on the typeof check alone, or this throws inside
    // Object.hasOwn instead of degrading gracefully.
    const data = { a: null };
    assert.deepStrictEqual(project(data, ["a.b"]), {});
  });

  it("a non-terminal '*'/'**' is a literal segment, not a wildcard", () => {
    // Wildcards are only meaningful as the LAST segment. "a.*.b" and
    // "a.**.b" look for a real key literally named "*"/"**" one level into
    // `a` — which this data doesn't have — so both project to nothing.
    const data = { a: { x: "1", y: "2" } };
    assert.deepStrictEqual(project(data, ["a.*.b"]), {});
    assert.deepStrictEqual(project(data, ["a.**.b"]), {});
  });

  it("a data key literally named '*' is still capped by a '*' spec, not disclosed via the filter", () => {
    // The wildcard-exclusion filter that keeps "*"/"**" tails out of the
    // deeper-spec grouping must not accidentally let a *literal* key named
    // "*" bypass the one-level cap by colliding with the token itself.
    const data = { contact: { "*": { secret: "deep" }, email: "a@b.com" } };
    assert.deepStrictEqual(project(data, ["contact.*"]), {
      contact: { "*": {}, email: "a@b.com" },
    });
  });

  it("two deeper specs sharing a prefix both contribute under the same key", () => {
    const data = { contact: { email: "a@b.com", phone: "555", fax: "000" } };
    assert.deepStrictEqual(project(data, ["contact.email", "contact.phone"]), {
      contact: { email: "a@b.com", phone: "555" },
    });
  });

  it("a data object with its own '__proto__' key (from JSON.parse) does not pollute the result's prototype", () => {
    // JSON.parse gives an object a genuine OWN "__proto__" property without
    // ever touching its real prototype — this is exactly the shape untrusted
    // resource data arrives in. A "*" spec walks every own key including this
    // one; `out[key] = …` on an ordinary `{}` would invoke the inherited
    // `__proto__` setter instead of storing a value, so nothing here may end
    // up with `polluted` reachable off a plain object's own prototype.
    const data: Record<string, unknown> = JSON.parse(
      '{"id":"1","__proto__":{"polluted":true}}',
    );
    const result = project(data, ["*"]);
    // `*` redacts an object-valued child to `{}` one level down — the same
    // rule any other key gets, not a `__proto__`-specific carve-out. Built
    // with a computed key: `{ "__proto__": {} }` as a literal sets ITS OWN
    // prototype instead of creating an own property, the same special case
    // this test exists to prove `project`'s result never falls into.
    assert.deepStrictEqual(result, { id: "1", ["__proto__"]: {} });
    assert.isTrue(Object.hasOwn(result, "__proto__"));
    const probe: Record<string, unknown> = {};
    assert.isUndefined(probe["polluted"]);
  });

  it("keeps an own key holding undefined and skips an inherited name", () => {
    // Own is present even when the value is `undefined`; a name only the
    // prototype chain supplies is absent (INV-QD-352, pinned before `projectAt`
    // reads through `Operand.ts`).
    assert.deepStrictEqual(Object.keys(project({ a: undefined, b: 1 }, ["a"])), ["a"]);
    assert.deepStrictEqual(Object.keys(project({ b: 1 }, ["constructor", "b"])), ["b"]);
  });

  it("a field spec with more dot-segments than the call stack has frames does not overflow it", () => {
    // The finding this pins (issue #66): `projectAt` used real function-call
    // recursion, one frame per matching segment, over two inputs a policy
    // author controls — a `fields` spec, which `parseFieldPath` splits with no
    // length cap, and the resource it descends. A spec with enough dot-segments
    // against a correspondingly deep resource raised a raw `RangeError` out of
    // the *enforcement* path, crashing the evaluating process rather than
    // failing the one decision closed. 20,000 is comfortably past Node's
    // default frame budget: the pre-fix implementation threw here, the
    // explicit-stack walk projects the value.
    const depth = 20_000;
    let data: Record<string, unknown> = { leaf: "visible" };
    for (let i = 0; i < depth; i++) data = { a: data };
    const spec = `${Array.from({ length: depth }, () => "a").join(".")}.leaf`;

    const result = project(data, [spec]);

    // The projection is not merely non-throwing — it is the whole correct
    // answer, `depth` levels of a single `a` key with `leaf` at the bottom.
    let node: unknown = result;
    let levels = 0;
    while (isRecord(node) && Object.keys(node).length === 1 && Object.hasOwn(node, "a")) {
      node = node["a"];
      levels += 1;
    }
    assert.strictEqual(levels, depth);
    assert.deepStrictEqual(node, { leaf: "visible" });
    // 60 s, not Vitest's default 5. At 20,000 levels this took about two
    // seconds in a plain run on a busy machine and over five under Stryker's
    // instrumentation on the same one, so there the default timeout, not the
    // code, decided the result: Stryker's dry run failed on it, and a mutation
    // run scored eight of `FieldPath.ts`'s survivors as killed by it
    // (ADR-QD-098). The precedent is `Explanation.test.ts`'s 100k-deep tests.
  }, 60_000);

  it("a deep spec whose terminal matches nothing omits, unwinding every frame it pushed", () => {
    // The failing-closed mirror of the case above, at the same depth: the walk
    // descends all 20,000 levels and only then finds the terminal segment
    // absent, so `OMIT` has to propagate back up through every frame — an
    // empty projection at each level erasing the key that reached it. Failing
    // closed at depth must be exactly as stack-safe as succeeding at depth.
    const depth = 20_000;
    let data: Record<string, unknown> = { leaf: "visible" };
    for (let i = 0; i < depth; i++) data = { a: data };
    const spec = `${Array.from({ length: depth }, () => "a").join(".")}.absent`;

    assert.deepStrictEqual(project(data, [spec]), {});
    // The same depth as the case above, for the same reason the same timeout.
  }, 60_000);
});
