---
title: Migrating from OPA
description: Map Open Policy Agent's Rego rules, REST queries and partial evaluation to Qadi policies, decisions and toPredicate, with each statement about OPA linked to the page of its docs it came from.
---

Open Policy Agent (OPA) and Qadi both separate the rule from the code that enforces it, but they put the [decision](/docs/reference/glossary/#decision) in
different places. This guide maps Rego rules, the way a service asks OPA, and OPA's data filtering to their Qadi
equivalents. Every statement about OPA ends with the page of OPA's documentation it came from, the version that
documentation was built for and the date it was read, so you can check it against the version you run. Rego is shown in
`text` fences and is not compiled here; Qadi code is complete and compiled.

## Where the decision runs

OPA describes itself as a lightweight, general-purpose [policy](/docs/reference/glossary/#policy) engine that can be co-located with your service, which you
can integrate as a sidecar, a host-level daemon or a library, and that your software offloads decisions to by executing queries
([OPA 1.23.3 docs: Philosophy](https://www.openpolicyagent.org/docs/philosophy), read 2026-12-19). Outside Go, the
integration page says to deploy OPA as a host-level daemon or sidecar container and query it over HTTP
([OPA 1.23.3 docs: Integrating OPA](https://www.openpolicyagent.org/docs/integration), read 2026-12-19). Qadi is the
other shape: a library that runs in your process, in any JavaScript runtime. There is no daemon to deploy, no network
hop per decision and no second service to keep available. It is also not a daemon that a service in another language
can query over HTTP, so if several [services](/docs/reference/glossary/#service) in other languages need the same decisions, see how the two compare on
[Compare](/compare/).

## Rego rules and Qadi policies

| In OPA | In Qadi |
| ------ | ------- |
| A rule body is the AND of its expressions ([OPA 1.23.3 docs: Policy Language](https://www.openpolicyagent.org/docs/policy-language), read 2026-12-19) | `allOf([...])` |
| A rule defined more than once is the OR of its definitions ([OPA 1.23.3 docs: Policy Language](https://www.openpolicyagent.org/docs/policy-language), read 2026-12-19) | `anyOf([...])` |
| `default allow := false` ([OPA 1.23.3 docs: HTTP APIs](https://www.openpolicyagent.org/docs/http-api-authorization), read 2026-12-19) | Every default denies: a [rule table](/docs/reference/glossary/#rule-table) in which no row applies answers `Deny`, and so does an empty one ([Rule tables](/docs/concepts/rule-tables/)) |
| The query's `input` document, with the user, the method and the path ([OPA 1.23.3 docs: HTTP APIs](https://www.openpolicyagent.org/docs/http-api-authorization), read 2026-12-19) | The [subject](/docs/reference/glossary/#subject) (`fromRoles`, `makeSubject`), the resource and the action, each supplied to the call |
| `POST /v1/data/<path>` with `{ "input": ... }`, one decision per rule ([OPA 1.23.3 docs: Integrating OPA](https://www.openpolicyagent.org/docs/integration), read 2026-12-19) | `decide`, `check` or `enforce` on a policy value, called in process |
| A partially evaluated policy yielding a SQL filter ([OPA 1.23.3 docs: Data Filtering with OPA](https://www.openpolicyagent.org/docs/filtering), read 2026-12-19) | `toPredicate`, compiled by `@qadi/predicate-sql` or `@qadi/predicate-prisma` |

OPA's own HTTP authorization example is a Rego rule that lets a user read their own salary, with the default decision a
refusal ([OPA 1.23.3 docs: HTTP APIs](https://www.openpolicyagent.org/docs/http-api-authorization), read 2026-12-19). The
integration page extends the same shape with an administrator
([OPA 1.23.3 docs: Integrating OPA](https://www.openpolicyagent.org/docs/integration), read 2026-12-19):

```text
package example.authz

default allow := false

allow if {
    input.method == "GET"
    input.path == ["salary", input.subject.user]
}

allow if is_admin

is_admin if "admin" in input.subject.groups
```

The two `allow` definitions are an OR, the first with two ANDed expressions, and the administrator check is a named
helper. In Qadi the helper is a [role](/docs/reference/glossary/#role), the method is the action, and the path's user is an attribute of the resource
compared with the subject's id:

```typescript
import * as Effect from "effect/Effect";
import {
  EvaluationServicesNone,
  allOf,
  anyOf,
  check,
  currentSubjectLayer,
  eq,
  fromRoles,
  hasAction,
  hasResourceAttribute,
  hasRole,
  role,
  subjectId,
} from "@qadi/core";

export const salaryPolicy = anyOf([
  hasRole("admin"),
  allOf([hasAction("read"), hasResourceAttribute("employee", eq(subjectId()))]),
]);

const salary = { id: "salary-alice", employee: "alice" };
const admin = role({ name: "admin", permissions: [] });

const as = (id: string, roles: ReadonlyArray<typeof admin>) =>
  Effect.provide(currentSubjectLayer(fromRoles({ id, roles })));

export const aliceReadsHers = check(salaryPolicy, { resource: salary, action: "read" }).pipe(
  as("alice", []),
  Effect.provide(EvaluationServicesNone),
);
// Succeeds with true.

export const bobReadsHers = check(salaryPolicy, { resource: salary, action: "read" }).pipe(
  as("bob", []),
  Effect.provide(EvaluationServicesNone),
);
// Succeeds with false; `as("bob", [admin])` would succeed with true.
```

What the service asks differs too. A service asks OPA by sending the whole `input` document to a rule's path, and reads
back the rule's value. A Qadi caller asks `check` for a boolean, or `decide` for an `Allow` or `Deny` that carries the
reason, the visible fields and any [obligations](/docs/reference/glossary/#obligation). A [resolver](/docs/reference/glossary/#resolver) that could not answer is neither: it is an `EvaluationError`
and never a `Deny`, and [Error handling](/docs/guides/error-handling/) says how to handle it.

## Partial evaluation and toPredicate

OPA's data filtering page separates evaluation, which asks whether a subject may act on a resource, from search, which
asks which values make the answer an allow. It derives a SQL filter by partially evaluating a policy against input it
knows and leaving the rest unknown ([OPA 1.23.3 docs: Data Filtering with OPA](https://www.openpolicyagent.org/docs/filtering), read 2026-12-19).
Its example lets a director see the employees of their own department, with the employee's department unknown and the
user's known:

```text
# METADATA
# scope: package
# compile:
#   unknowns: [input.employees]
package filters

include if {
    input.user.role == "director"
    input.employees.department == input.user.department
}
```

The page shows `WHERE employees.department = 'engineering'` as the filter for a director of engineering
([OPA 1.23.3 docs: Data Filtering with OPA](https://www.openpolicyagent.org/docs/filtering), read 2026-12-19). Qadi
reaches the same shape without a separate compile step or a list of unknowns. The policy you check one record with is
the one you compile: the subject's side of a comparison folds to a value, the resource's side stays a column, and a
condition on the subject alone is decided up front and drops out of the filter:

```typescript
import * as Effect from "effect/Effect";
import {
  allOf,
  currentSubjectLayer,
  eq,
  exists,
  fromRoles,
  hasAttribute,
  hasResourceAttribute,
  literal,
  subject,
  toPredicate,
} from "@qadi/core";
import { compileSql } from "@qadi/predicate-sql";

const include = allOf([
  hasAttribute("role", eq(literal("director"))),
  hasAttribute("department", exists()),
  hasResourceAttribute("department", eq(subject("department"))),
]);

const alice = fromRoles({
  id: "alice",
  roles: [],
  attributes: { role: "director", department: "engineering" },
});

export const where = toPredicate(include).pipe(
  Effect.flatMap((predicate) => compileSql(predicate, { dialect: "postgres" })),
  Effect.provide(currentSubjectLayer(alice)),
);
// Succeeds with a fragment such as { text: '"department" = $1', params: ["engineering"] }.
```

The `exists()` line refuses a director whose `department` is `null`: `eq` compares `null` like any other value, so
without it that director would be given every row whose department is `NULL`.

The value travels as a parameter and is never written into the SQL text. A policy that cannot be translated fails with
`PolicyNotTranslatable` rather than being approximated ([Predicates](/docs/concepts/predicates/)).

## What does not carry over

OPA's policy language is general: its documentation says it applies to API requests, infrastructure-as-code files and
configuration data, and its docs list Kubernetes, CI/CD pipelines and API gateways among its uses
([OPA 1.23.3 docs: Policy Language](https://www.openpolicyagent.org/docs/policy-language), read 2026-12-19;
[OPA 1.23.3 docs: Open Policy Agent](https://www.openpolicyagent.org/docs), read 2026-12-19). Qadi is about one thing,
authorizing a subject's action on an application's resources, and does not read an arbitrary document. If part of what
you use OPA for is admission control or configuration checks, keep OPA for that part and move only the application
authorization.

OPA's documentation separates authorization from authentication: how people or machines prove who they are
([OPA 1.23.3 docs: Philosophy](https://www.openpolicyagent.org/docs/philosophy), read 2026-12-19). Qadi draws the same
line, and decides on a subject you have already established. The [FAQ](/docs/guides/faq/#does-qadi-authenticate-users) says more.
