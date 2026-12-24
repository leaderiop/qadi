---
title: Persisting policies
description: Store a policy as JSON and read it back safely, name policies in a catalog, and know what a stored decision record's version means.
---

A [policy](/docs/reference/glossary/#policy) is data. Every node is a plain tagged object, so it can live in a database or a config store and be read back
at startup or on a change. [Roles](/docs/reference/glossary/#role) are the other half and they live in code: a stored policy names a role as text
(`hasRole("editor")`) and the role definition, with the [permissions](/docs/reference/glossary/#permission) it grants, stays in your source. Change what an
editor may do by changing the role; change who is asked by changing the policy.

## Write and read JSON

`toJson` encodes a policy to a JSON string and `fromJson` decodes one. Decoding is the check: text that arrives from a
store is untrusted, and `fromJson` is the one door it goes through.

```typescript
import * as Effect from "effect/Effect";
import { allOf, fromJson, hasPermission, hasRole, permission, toJson } from "@qadi/core";

const canPublish = allOf([hasRole("editor"), hasPermission(permission("article", "publish"))]);

export const roundTrip = Effect.gen(function* () {
  const text = yield* toJson(canPublish);
  return yield* fromJson(text);
});
```

`toJson` succeeding does not promise that `fromJson` will accept the result. Encoding does not re-check a role name or
a bound that decoding checks, so a policy built from a name with a segment the grammar refuses encodes fine and is
refused on the way back. Decode what you store once, when you write it, and you find out then.

## What a bad value is refused as

`fromJson` refuses in a fixed order and each refusal is a typed failure, never a thrown error:

1. text that is not JSON is a `PolicyNotJson`, carrying the parser's own message;
2. JSON nested deeper than the decode bound (`MAX_DECODE_DEPTH`) is a `PolicyDecodeTooDeep`, carrying `maxDepth`. The
   depth is checked before the decoder recurses, so a payload nested tens of thousands of levels deep cannot exhaust
   the stack;
3. anything the strict decode rejects, such as an unknown tag or an unrecognised field inside a valid one, is a
   `SchemaError`. An unknown field is refused and not dropped.

```typescript
import * as Effect from "effect/Effect";
import { fromJson } from "@qadi/core";

export const load = (stored: string) =>
  fromJson(stored).pipe(
    Effect.catchTag(["PolicyNotJson", "PolicyDecodeTooDeep"], (refusal) =>
      Effect.fail(`the stored policy is unusable: ${refusal._tag}`),
    ),
  );
```

A policy that does not decode is a configuration fault. Keep the policy you had or refuse the request. Never substitute
an allow, and do not substitute a default that you have not read. The same rule as for an outage in
[Error handling](/docs/guides/error-handling/) holds here: a check that could not be set up is not an answer.

`fromJsonValue` and `toJsonValue` are the same pair over an already-parsed JSON value, for a store whose driver parses
for you. The depth guard runs first there too.

## Name policies in a catalog

Storing a whole policy beside every record repeats it. `definePolicies` declares your policies once, by name, and gives
back a reference to store instead. A reference is the name and a hash of the policy's canonical form, so a reference to a
policy that has since changed no longer resolves:

```typescript
import { definePolicies, hasRole, hasPermission, permission, allOf } from "@qadi/core";

export const catalog = definePolicies({
  canEdit: hasRole("editor"),
  canPublish: allOf([hasRole("editor"), hasPermission(permission("article", "publish"))]),
});

export const reference = catalog.ref("canPublish");
// A string such as "canPublish#1a2b3c4d": the name, then the hash of the policy as declared.
export const policy = catalog.resolve(reference);
// An Option: the policy for a known name whose hash still matches, and none otherwise.
```

`ref` accepts only the catalog's own names, so a misspelled one does not compile, and `resolve` answers none for an
unknown name or a stale hash. A caller that gets none treats it as a refusal.

## Stored decision records are versioned

Policies carry no version, but the records a [sink](/docs/reference/glossary/#sink) stores about a [decision](/docs/reference/glossary/#decision) do. A record encoded with `encodeSinkRecord`, the form a
sink writes out of the process, carries `WIRE_VERSION`, and `decodeSinkRecord` reads only the versions in
`WIRE_VERSIONS`. A record from a version the reader does not know is refused as `UnsupportedVersion` and is not guessed
at. A change to what a record carries is a new version, so an old reader refuses a new record by its version and not by
tripping over an extra key.

```typescript
import { WIRE_VERSION, WIRE_VERSIONS } from "@qadi/core";

export const writes: 1 = WIRE_VERSION;
export const reads: readonly [1] = WIRE_VERSIONS;
```
