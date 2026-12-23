import "server-only";
/**
 * The three ports, wired the way a real deployment wires them.
 *
 * Kept apart from `layer.ts` because `EvaluationPortsLayer` is a type the
 * devtools simulator's `Live` source wants on its own: it is *exactly* the ports
 * an evaluation may reach, with `CurrentSubject` and `EvaluationId` excluded by
 * the type rather than by convention, so a panel cannot reach the subject a
 * request would use.
 *
 * `attributeResolverRetrying` and `attributeResolverBounded` are here rather
 * than omitted for realism: the Services screen reads retry counts off
 * `qadi_port_retries_total`, and a resolver that can never retry makes that
 * column permanently zero and permanently uninformative.
 */
import * as Layer from "effect/Layer";
import * as Schedule from "effect/Schedule";
import {
  attributeResolverBounded,
  attributeResolverRetrying,
  attributeResolverTimingOut,
  AttributeResolver,
  decisionHistoryFromEvents,
  decisionHistoryTimingOut,
  portsLayer,
  relationshipResolverFromEdges,
} from "@qadi/core";
import type { AttributeResolverShape, SubjectId } from "@qadi/core";
import * as Effect from "effect/Effect";
import type { EvaluationPortsLayer } from "@qadi/devtools";
import { articles } from "../domain/articles.ts";
import { userById } from "../domain/subjects.ts";
import { standingOf } from "./revocations.ts";

/**
 * Subject attributes, from the "identity provider".
 *
 * Named, because an unnamed port makes the Services screen say *wired* and
 * nothing else — and the whole reason `AttributeResolverShape.name` exists is
 * that "wired" is not an answer to "wired to what".
 */
const attributes: Layer.Layer<AttributeResolver> = Layer.succeed(AttributeResolver, {
  name: "newsroom directory",
  resolve: (subjectId: SubjectId, attribute: string) =>
    Effect.sync(() =>
      // `standing` is the one attribute this directory does not hold statically:
      // it is what `/edge/divergent` revokes between a render and a re-check, so
      // it has to be read at the moment of the question rather than baked into
      // the subject.
      attribute === "standing"
        ? standingOf(subjectId)
        : Object.hasOwn(userById(subjectId).subject.attributes, attribute)
          ? userById(subjectId).subject.attributes[attribute]
          : undefined
    ),
} satisfies AttributeResolverShape);

/**
 * Who wrote what.
 *
 * Edges rather than a database, because the point is the *shape* of a
 * relationship question — subject, relation, resource id, optional depth — and a
 * query builder in the way would only obscure it.
 */
const relationships = relationshipResolverFromEdges(
  articles.map((article) => ({
    subjectId: article.authorId,
    relation: "author-of",
    resourceId: article.id,
  })),
);

/**
 * What has already happened.
 *
 * Exactly one article has been through legal review, which is what makes the publish
 * rule table interesting. `the-harbour-contract`'s embargo has lifted, so only a
 * subject with no review of it fails there, on the review row. `the-tender` fails
 * the embargo row for everyone and the review row for everyone.
 */
const history = decisionHistoryFromEvents([
  { subjectId: "leila", event: "legal-review", resourceId: "the-harbour-contract" },
  { subjectId: "hakim", event: "legal-review", resourceId: "the-harbour-contract" },
]);

/**
 * The ports, timing out, retrying and bounded.
 *
 * `Schedule.recurs(2)` on a resolver that cannot fail looks like theatre and is
 * not: `attributeResolverRetrying` wraps every call whether or not it retries,
 * and it is the wrapper that reports to `qadi_port_retries_total`. Wiring it
 * here is what makes the Services screen's retry column mean "none happened"
 * rather than "nothing counts them".
 *
 * `attributeResolverTimingOut` innermost, closest to `attributes` itself —
 * so a fixed 5-second deadline bounds each individual attempt, and a retry
 * (this schedule allows two) gets its own fresh deadline rather than sharing
 * one across the whole sequence — and beneath `attributeResolverBounded`, so
 * a call that never settles still fails and releases its permit like any
 * other failure instead of wedging every subsequent `resolve()` behind an
 * exhausted semaphore. `standingOf`/`userById` never actually hang, so this
 * is unexercised by this newsroom's own traffic — wired for the same reason
 * `attributeResolverRetrying` is above: so the composition this library
 * recommends for a real remote resolver is the one this example actually
 * shows, not just the one its doc comments describe.
 *
 * `history` gets a deadline too, now that every port has the full wrapper set:
 * a hung audit log would otherwise hold the request open, and a decision that
 * cannot be made in time should fail as `DecisionHistoryUnavailable` rather
 * than not at all.
 *
 * `portsLayer` names only the ports this host wires. The two it does not —
 * `CustomPredicate` and `SignatureHistory` — sit at their fail-closed
 * defaults: no policy here reaches for `hasCustom` (every rule is expressible
 * with the built-in matchers) or `hasSignature`.
 */
// docs-excerpt: ports
export const ports: EvaluationPortsLayer = portsLayer({
  AttributeResolver: attributes.pipe(
    attributeResolverTimingOut("5 seconds"),
    attributeResolverRetrying(Schedule.recurs(2)),
    attributeResolverBounded(8),
    // `8` is a literal, always-valid permit count — `InvalidBoundedPermits`
    // can only fire here on a typo in this file, never on live traffic, so
    // `Layer.orDie` is the construction-time equivalent of the type system
    // catching it: this is wiring, not an evaluation or enforcement path,
    // which is what AGENTS.md §4's `orDie` ban actually guards.
    Layer.orDie,
  ),
  RelationshipResolver: relationships,
  DecisionHistory: history.pipe(decisionHistoryTimingOut("5 seconds")),
});
// docs-excerpt: end
