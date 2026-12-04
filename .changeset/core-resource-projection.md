---
"@qadi/core": minor
---

`@qadi/core` now exports `resourceKeyProjection(policy)`, which says which part of a resource can change a policy's decision, and `projectResource(projection, resource)`, which cuts a resource to it. The projection, `ResourceProjection`, is a closed `None`, `Paths` or `Whole`: `Paths` holds the top-level keys the policy reads, unique and in code-unit order, a nested path such as `owner.id` projects its whole top-level key `owner`, and a leaf that asks a port about one resource adds `id`. A `HasCustom` and a `ResourceRef` with the empty path project `Whole`. A present resource that holds none of the keys projects to `{}`, and an absent one stays `undefined`. Evaluating with the projected resource gives the same decision as evaluating with the whole one, so a caller can key a decision, and send a resource, by only what the policy reads.
