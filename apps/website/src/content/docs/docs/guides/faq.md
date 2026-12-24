---
title: FAQ
description: Short answers to the questions teams ask first about Qadi, namely authentication, Effect, stability, the license, failures, stored policies and the browser.
---

Each answer is short and points to the page that says more.

## Does Qadi authenticate users?

No. Authentication, proving who a person or a service is, is not Qadi's job. Qadi authorizes a [subject](/docs/reference/glossary/#subject) you supply: you
establish who is asking from a session, a token or a certificate, build the subject from that, and Qadi decides what it
may do. The subject is an argument of the call (the Promise facade) or a [layer](/docs/reference/glossary/#layer) you provide (Effect), and never something
Qadi looks up. [`@qadi/http`](/docs/packages/http/) is where a request's credentials become a subject on the server.

For a visitor you have not identified, Qadi ships an `anonymous` subject. It is an ordinary subject: a [policy](/docs/reference/glossary/#policy) answers
`Deny` for it unless the policy admits it ([Quickstart](/docs/)).

## Do I need to know Effect to use Qadi?

No Effect knowledge is needed to call Qadi from application code. [`@qadi/promise`](/docs/packages/promise/) answers with
Promises: `check` resolves a boolean, `decide` resolves an `Allow` or a `Deny`, and you never write a `Layer` or a
generator. The [Quickstart](/docs/) has the same program in both styles.

`effect` is still a required peer dependency of every Qadi library package, the facade included, because the evaluator is
written with it. You install it beside Qadi and it does not appear in your own code. If you do use Effect, the whole
API is available to you as Effects, [services](/docs/reference/glossary/#service) and layers.

## Is Qadi stable enough to depend on?

Qadi is pre-1.0. The packages share one version, and while the major number is 0 a minor release may break the API. Each
release that does is written up on [Upgrading](/docs/reference/upgrading/), with what changed and how to migrate. Pin the
version you tested, read that page before you update, and keep your policies in tests ([Testing](/docs/guides/testing/)) so a
change in behavior shows up in your suite and not in production.

## What license is Qadi under?

MIT. The same license covers every package in the repository, and you may use it in commercial and closed-source
applications under its terms. The full text is in the repository's `LICENSE` file.

## Is a failed lookup a denial?

No. A refusal from the policy is a `Deny`, or an `AccessDenied` in the error channel of an enforcing call. A check that
could not be made, such as an attribute store that did not answer, is an `EvaluationError`. Treating an outage as a
denial would send whoever is debugging it to the [permissions](/docs/reference/glossary/#permission) table instead of the broken service, so Qadi never does.
[Error handling](/docs/guides/error-handling/) shows how to tell the two apart and how to map each to a response.

## Where do I keep my policies?

A policy is a plain value, so it can live in code, or be stored as JSON and read back through `fromJson`, which refuses
anything malformed or too deeply nested. [Roles](/docs/reference/glossary/#role) live in code either way. [Persisting policies](/docs/guides/persisting-policies/)
shows both, and how to name policies in a catalog.

## Is hiding a button in the browser enough?

No. A [decision](/docs/reference/glossary/#decision) in the browser decides what to draw: whether to show a button, a field or a page. It does not decide
what the server will do, because a person can send any request. Enforce on the server, where the check runs against
the record you load there on every request, and use the browser's decisions only to avoid showing what would be refused.
[`@qadi/http`](/docs/packages/http/) guards a route and re-evaluates it per request, and
[`@qadi/react`](/docs/packages/react/) and [`@qadi/effect-ui`](/docs/packages/effect-ui/) draw from decisions.

## Can I list only the rows a user may see?

Yes. `toPredicate` compiles a policy into a filter over rows you have not loaded, and `@qadi/predicate-sql` or
`@qadi/predicate-prisma` turns that into a query, so the database does the filtering. A policy that cannot be
translated fails rather than being approximated. [Multi-tenancy](/docs/guides/multi-tenancy/) shows the SQL result and
[Predicates](/docs/concepts/predicates/) says what translates.

## Does Qadi make my checks fast?

It makes them cheap to reason about, and it gives you the mechanisms that keep them cheap: [short-circuiting](/docs/reference/glossary/#short-circuiting), a decision
cache, batch calls and bounded stores. It states no speed, because a number measured elsewhere says little about your
hardware and workload. [Performance and caching](/docs/guides/performance/) names the mechanisms and the command that
measures them on your machine.

## I already have checks in my code or another library. How do I move?

One route at a time. There is a guide for each starting point:
[hand-rolled checks](/docs/guides/migrating-from-hand-rolled-checks/), [CASL](/docs/guides/migrating-from-casl/) and
[OPA](/docs/guides/migrating-from-opa/). Each maps what you know to its Qadi equivalent with a worked example.
