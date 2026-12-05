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
