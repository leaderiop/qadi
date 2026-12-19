---
title: Migrating from hand-rolled checks
description: Move an `if (user.role === ...)` check to a Qadi policy one route at a time, and see where the role, the permission, the resource and the failure path each end up.
---

A hand-rolled check is an `if` in a handler. It works, it is easy to read the first time, and it has no second place to
look when someone asks "who can edit a draft?": the answer is every handler that happens to mention drafts. This guide
moves one such check to a [policy](/docs/reference/glossary/#policy) and says where each part of it goes. You change one route at a time, and nothing else
in the application needs to know.

## The shape you have

The check usually reads the user, reads the resource, compares, and throws when the comparison fails:

```ts
async function updateDraft(user: User, draft: Draft, patch: Patch) {
  if (user.role !== "editor" && user.id !== draft.authorId) {
    throw new ForbiddenError("not allowed to edit this draft");
  }
  return save(draft, patch);
}
```

Three things are tangled there: who the caller is (`user.role`, `user.id`), what the rule says (an editor, or the
draft's own author), and what happens on failure (a thrown error nobody has classified).

## The same rule as a policy

The rule becomes a value. [Roles](/docs/reference/glossary/#role) and the resource's attributes are named in it, and nothing runs until you ask:

```typescript
import {
  anyOf,
  eq,
  hasResourceAttribute,
  hasRole,
  subjectId,
} from "@qadi/core";

export const canEditDraft = anyOf([
  hasRole("editor"),
  hasResourceAttribute("authorId", eq(subjectId())),
]);
```

`hasResourceAttribute("authorId", eq(subjectId()))` says what `user.id !== draft.authorId` said, with the [subject](/docs/reference/glossary/#subject)'s id on
one side and the resource's field on the other. [Matchers](/docs/concepts/matchers/) lists the other comparisons.

Then ask it where the `if` was. `check` answers with a boolean, and `enforce` wraps the work so it runs only when the
policy allows:

```typescript
import * as Effect from "effect/Effect";
import {
  EvaluationServicesNone,
  anyOf,
  check,
  currentSubjectLayer,
  enforce,
  eq,
  fromRoles,
  hasResourceAttribute,
  hasRole,
  role,
  subjectId,
} from "@qadi/core";

const canEditDraft = anyOf([hasRole("editor"), hasResourceAttribute("authorId", eq(subjectId()))]);

const editor = role({ name: "editor", permissions: [] });
const draft = { id: "d-1", authorId: "u-2" };
const save = Effect.succeed("saved");

const asUser = Effect.provide(currentSubjectLayer(fromRoles({ id: "u-1", roles: [editor] })));

// The `if`, as a boolean.
export const allowed = check(canEditDraft, { resource: draft }).pipe(
  asUser,
  Effect.provide(EvaluationServicesNone),
);

// The `if` and the `throw`, as one guard around the work.
export const updateDraft = save.pipe(
  enforce(canEditDraft, { resource: draft }),
  asUser,
  Effect.provide(EvaluationServicesNone),
);
```

The handler no longer holds the rule. The route that edits a draft and the one that deletes it can both name
`canEditDraft`, and a change to who may edit is one change in one place.

## What moves where

| In your code | In Qadi |
| ------------ | ------- |
| `user.role === "editor"` | `hasRole("editor")`, with the role defined once through `role({ name, permissions })` |
| A [permission](/docs/reference/glossary/#permission) string such as `"doc:read"` | `permission("doc", "read")`, held by a role and tested with `hasPermission` |
| A field of the record you loaded | `hasResourceAttribute("field", matcher)`, with the record passed as `resource` |
| `user.id === draft.authorId` | `eq(subjectId())` against the resource's attribute |
| `a && b`, `a \|\| b` | `allOf([a, b])`, `anyOf([a, b])` |
| `throw new ForbiddenError()` | `AccessDenied` in the error channel of `enforce`, or `false` from `check` |
| The user object itself | The subject, built with `fromRoles` or `makeSubject` and supplied per request |

The subject is supplied, not looked up. Qadi does not authenticate: it takes the subject you already established from a
session or a token and decides on it ([the FAQ](/docs/guides/faq/#does-qadi-authenticate-users) says more).

## The failure path

A hand-rolled `throw` mixes two different things: the user may not, and the check could not be made. A policy keeps them
apart. A refusal is an `AccessDenied` or a `false`. A failure, such as a [resolver](/docs/reference/glossary/#resolver) that could not reach its store, is an
`EvaluationError` and is never reported as a refusal. Map each to its own response, and do not catch both and return
"forbidden": [Error handling](/docs/guides/error-handling/) shows why, and how to map each to an HTTP status.

## Moving gradually

Keep the old `if` beside the new check for one release when you cannot yet trust the policy. Log when the two
disagree and fix the policy, since the old code is the specification you are migrating from. [Testing](/docs/guides/testing/)
shows how to pin a policy's answers for a table of subjects and resources, so the table you write for the old check
becomes the test for the new one.

When a rule starts to ask a store, such as "is the user a member of this project?", it stops being a comparison on the
objects in hand. [Services & Resolvers](/docs/concepts/services-resolvers/) covers how that question is answered, and why
an unwired answer denies.
