# Landing samples

This file mirrors the homepage's multi-line code samples. `node scripts/check-website-doc-examples.mjs`
compiles each fence below against the package roots and requires the text between
`// landing-sample: <name>` and `// landing-sample: end` to equal the tokens rendered from
`landing-content.js`. Everything outside the markers is a prelude the page does not show.

```typescript
import * as Effect from "effect/Effect";
import {
  EvaluationServicesNone,
  allOf,
  currentSubjectLayer,
  enforceProjected,
  fromRoles,
  hasPermission,
  hasRole,
  permission,
  role,
} from "@qadi/core";

const readDoc = permission("doc", "read");
const editor = role({ name: "editor", permissions: [readDoc] });

declare const loadDocument: (id: string) => Effect.Effect<{
  readonly id: string;
  readonly title: string;
  readonly internalNotes: string;
}>;

// landing-sample: hero
// 1 · compose a policy from matchers
const canReadTitle = allOf([
  hasRole("editor"),
  hasPermission(readDoc, { fields: ["id", "title"] }),
]);

// 2 · guard any Effect with it
const program = loadDocument("doc-1").pipe(
  enforceProjected(canReadTitle),
  // 3 · dependencies arrive as Layers
  Effect.provide(currentSubjectLayer(
    fromRoles({ id: "u1", roles: [editor] })
  )),
  Effect.provide(EvaluationServicesNone),
);

// 4 → { id: "doc-1", title: "…" }   internalNotes is not returned
// landing-sample: end
```

```typescript
import { permission, role } from "@qadi/core";

const readDoc = permission("doc", "read");
const writeDoc = permission("doc", "write");

// landing-sample: roles
const editor   = role({ name: "editor", permissions: [readDoc, writeDoc] });
const reviewer = role({ name: "reviewer", permissions: [writeDoc] });
const admin    = role({ name: "admin", inherits: [editor, reviewer] });
// landing-sample: end
```

The panel in section 02 is one policy on three surfaces: the route, the component and the SQL condition all read
`editOwnDraft`, the playground preset `author-edits-own-draft`.

```typescript
import * as Effect from "effect/Effect";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import {
  allOf,
  eq,
  hasResourceAttribute,
  hasRole,
  permission,
  subjectId,
  toPredicate,
} from "@qadi/core";
import { addGuardedRoute } from "@qadi/http";
import { compileSql } from "@qadi/predicate-sql";

declare const draft: { readonly id: string; readonly authorId: string };

// landing-sample: surface-policy
const editOwnDraft = allOf([
  hasRole("author"),
  hasResourceAttribute("authorId", eq(subjectId())),
]);
// landing-sample: end

// landing-sample: surface-route
addGuardedRoute(
  "PUT",
  "/drafts/:id",
  permission("draft", "edit"),
  editOwnDraft,
  () => Effect.succeed(draft),
)(() =>
  Effect.succeed(
    HttpServerResponse.text("saved"),
  ),
);
// landing-sample: end

// landing-sample: surface-sql
const where = toPredicate(editOwnDraft, {
  action: "edit",
}).pipe(
  Effect.flatMap((predicate) =>
    compileSql(predicate, {
      dialect: "postgres",
    })
  ),
);
// landing-sample: end
```

```tsx
import { Can } from "@qadi/react";
import { allOf, eq, hasResourceAttribute, hasRole, subjectId } from "@qadi/core";

declare const draft: { readonly id: string; readonly authorId: string };
const editOwnDraft = allOf([
  hasRole("author"),
  hasResourceAttribute("authorId", eq(subjectId())),
]);

// landing-sample: surface-can
<Can
  policy={editOwnDraft}
  resource={draft}
>
  <button>Edit draft</button>
</Can>;
// landing-sample: end
```

The Promise path in section 04: a caller who does not use Effect gets the same evaluator, and `check` resolves to a
verdict while a failure rejects.

```typescript
import { EvaluationServicesNone, hasRole, makeSubject } from "@qadi/core";
import { makeQadi } from "@qadi/promise";

// landing-sample: promise
const qadi = makeQadi(EvaluationServicesNone);
const user = makeSubject({ id: "u1", roles: ["editor"] });
await qadi.check(user, hasRole("editor"));
// landing-sample: end
```
